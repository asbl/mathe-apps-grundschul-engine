/* report.js – optionale Meldung an den Online-Material-Server (z. B. material.it-teaching.de).

   Aktiv nur mit Code: #code=XXXX-XXXX im URL-Fragment. Der Code wird sofort aus der Adresse
   entfernt (history.replaceState) und in sessionStorage gelegt; ab dann gilt er seitenübergreifend
   für dieselbe Sitzung. Ohne Code oder ohne https-Endpunkt bleibt alles wie bisher (localStorage /
   SCORM unverändert) — report() ist dann ein No-Op.

   Gesendet werden: Aufgaben-Events (LA.log-Satz aus engine.js + set/stunde aus der URL),
   Runden-Zusammenfassungen (engine.Round.summary) und Sitzungs-Start. Der Code landet nie in
   URL-Query oder Logs: fetch schickt ihn als Header X-Code, der pagehide-Beacon im JSON-Body
   (sendBeacon erlaubt keine Header); der Server liest beides und loggt keine Bodies.

   Queue in localStorage (max. 5000, älteste werden verworfen), Batchversand alle 2 s,
   Nachsenden bei „online" und als Beacon bei pagehide. Der Server dedupliziert über die
   Event-IDs (id), weil ein Beacon nicht bestätigt wird. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const CODE_RE = /^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/;   // Crockford Base32 ohne I L O U
  const QUEUE_KEY = 'om-report-queue';
  const MAX_QUEUE = 5000, BATCH = 200, FLUSH_MS = 2000;

  function storageGet(k) { try { return g.localStorage ? g.localStorage.getItem(k) : null; } catch (e) { return null; } }
  function storageSet(k, v) { try { if (g.localStorage) g.localStorage.setItem(k, v); } catch (e) { /* voll/privat: Queue nur im Speicher */ } }

  const report = {
    code: null,
    endpoint: null,
    queue: null,
    sending: false,
    _timer: null,

    init() {
      if (report.code) return;
      let code = null;
      const hash = (g.location && g.location.hash) || '';
      const m = /(?:^|[#&])code=([0-9A-Za-z-]+)/.exec(hash);
      if (m) {
        code = m[1].toUpperCase();
        if (CODE_RE.test(code)) {
          try { g.sessionStorage && g.sessionStorage.setItem('om-code', code); } catch (e) { /* egal */ }
          try { g.history && g.history.replaceState && g.history.replaceState(null, '', (g.location.pathname || '/') + (g.location.search || '')); } catch (e) { /* egal */ }
        } else code = null;
      }
      if (!code) { try { code = (g.sessionStorage && g.sessionStorage.getItem('om-code')) || null; } catch (e) { code = null; } }
      if (code && CODE_RE.test(code)) report.code = code;
      const b = (LA.data && LA.data.build) || {};
      if (b.report) report.endpoint = String(b.report);                            // Server-Build kann den Endpunkt fest vorgeben
      else if (g.location && g.location.protocol === 'https:') report.endpoint = g.location.origin + '/api/events';
      else if (g.location && g.location.protocol === 'http:' && /^(localhost|127\.0\.0\.1|\[::1\])/.test(g.location.hostname || ''))
        report.endpoint = g.location.origin + '/api/events';                        // lokale Entwicklung (nie produktiv: http sonst inaktiv)
      if (!report.active) return;
      let q = null;
      try { q = JSON.parse(storageGet(QUEUE_KEY) || '[]'); } catch (e) { q = []; }
      report.queue = Array.isArray(q) ? q : [];
      if (g.addEventListener) {
        g.addEventListener('pagehide', () => report._beacon());
        g.addEventListener('online', () => report.flush());
      }
      report.flush();
    },

    /** Nur https (lokal http://localhost für Entwicklung) und nie im SCORM-Paket. */
    get active() {
      const b = (LA.data && LA.data.build) || {};
      const okScheme = report.endpoint && (report.endpoint.indexOf('https://') === 0
        || (report.endpoint.indexOf('http://') === 0 && /\/\/(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(report.endpoint)));
      return !!(report.code && okScheme && !b.scorm);
    },

    /** set/stunde aus der URL (vom Zeitstrahl an die App angehängt) — nie der Code. */
    params() {
      const q = new URLSearchParams(g.location ? g.location.search : '');
      return { set: q.get('set'), stunde: q.get('stunde') };
    },

    task(entry) { report._enqueue('task', entry); },
    round(summary) { report._enqueue('round', summary); },
    session(kind) { report._enqueue('session', { kind }); },

    _enqueue(type, data) {
      if (!report.active || !report.queue) return;
      const p = report.params();
      report.queue.push({ v: 1, id: 'e' + Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36),
        ts: Math.floor(Date.now() / 1000), type: type, set: p.set, stunde: p.stunde, data: data });
      if (report.queue.length > MAX_QUEUE) report.queue.splice(0, report.queue.length - MAX_QUEUE);
      storageSet(QUEUE_KEY, JSON.stringify(report.queue));
      report._schedule();
    },
    _schedule() {
      if (report._timer || !g.setTimeout) return;
      report._timer = g.setTimeout(() => { report._timer = null; report.flush(); }, FLUSH_MS);
    },
    async flush() {
      if (!report.active || !report.queue || !report.queue.length || report.sending) return;
      report.sending = true;
      try {
        while (report.queue.length) {
          const batch = report.queue.slice(0, BATCH);
          const res = await g.fetch(report.endpoint, { method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Code': report.code },
            body: JSON.stringify({ events: batch }) });
          if (!res || !res.ok) break;                              // offline/Fehler: Queue bleibt stehen
          report.queue.splice(0, batch.length);
          storageSet(QUEUE_KEY, JSON.stringify(report.queue));
        }
      } catch (e) { /* offline: nächster Versuch bei „online"/pagehide/Neustart */ }
      report.sending = false;
    },
    /** pagehide: sendBeacon erlaubt keine Header — der Code steht im Body, nie in der URL. */
    _beacon() {
      if (!report.active || !report.queue || !report.queue.length || !g.navigator || !g.navigator.sendBeacon) return;
      try {
        g.navigator.sendBeacon(report.endpoint, new Blob([JSON.stringify({ code: report.code, events: report.queue.slice(0, BATCH) })], { type: 'application/json' }));
      } catch (e) { /* egal */ }
    }
  };
  LA.report = report;
})(typeof globalThis !== 'undefined' ? globalThis : this);
