/* recorder.js – Sprachaufnahme für Begründungen (Q8, KANN-Funktion).
   Nur wenn die Lehrkraft es einschaltet (Einstellung „recordings“, Voreinstellung aus, X6).
   Höchstens 30 Sekunden; die Aufnahme bleibt auf dem Gerät (IndexedDB), ist im Lehrkraftbereich anhörbar und löschbar
   und wird NICHT exportiert und nicht über SCORM übertragen. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const DB = 'ggs-lernapps-aufnahmen', STORE = 'rec', MAX_MS = 30000;

  function open() {
    return new Promise((res, rej) => {
      if (!g.indexedDB) return rej(new Error('kein IndexedDB'));
      const r = g.indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { const s = r.result.createObjectStore(STORE, { keyPath: 'id' }); s.createIndex('app_pid', ['app', 'pid']); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  const tx = (mode, fn) => open().then(db => new Promise((res, rej) => {
    const t = db.transaction(STORE, mode), st = t.objectStore(STORE);
    const out = fn(st);
    t.oncomplete = () => { db.close(); res(out && 'result' in out ? out.result : out); };
    t.onerror = () => { db.close(); rej(t.error); };
  }));

  const recorder = {
    MAX_MS,
    /** Technisch möglich (Mikrofon, MediaRecorder, IndexedDB)? */
    get supported() { return !!(g.MediaRecorder && g.navigator && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && g.indexedDB); },
    /** Für Kinder sichtbar: eingeschaltet und möglich; nie im SCORM-Paket mit Lernplattform-Verbindung nötig, aber dort ebenfalls lokal. */
    get enabled() { return recorder.supported && !!(LA.profiles.root && LA.profiles.settings.recordings); },

    save(rec) { return tx('readwrite', st => st.put(rec)); },
    list(app, pid) {
      return tx('readonly', st => st.index('app_pid').getAll([app, pid])).then(list => (list || []).sort((a, b) => a.t - b.t));
    },
    remove(id) { return tx('readwrite', st => st.delete(id)); },
    removeAll(app, pid) { return recorder.list(app, pid).then(l => Promise.all(l.map(r => recorder.remove(r.id)))); },

    /** Knopf „Erklären (aufnehmen)“: tippen = Aufnahme beginnt, nochmal tippen oder nach 30 s = Ende.
        meta: { mode, task, q } – wozu die Erklärung gehört. onSaved(rec) nach dem Speichern. */
    button(meta, onSaved) {
      const h = LA.h;
      const b = h('button', { type: 'button', class: 'btn rec-btn' });
      const label = on => LA.symLabel(b, on ? 'Aufnahme beenden' : 'Erklären (aufnehmen)', on ? 'stop' : 'mic');
      let mr = null, chunks = [], t0 = 0, timer = null, stream = null;
      const stop = () => { if (mr && mr.state === 'recording') mr.stop(); };
      label(false);
      b.addEventListener('click', async () => {
        if (mr && mr.state === 'recording') return stop();
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
        catch (e) { LA.shell.toast('Das Mikrofon ist nicht erlaubt.'); return; }
        chunks = []; mr = new MediaRecorder(stream); t0 = Date.now();
        mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
        mr.onstop = () => {
          clearTimeout(timer); b.classList.remove('is-rec'); label(false);
          for (const tr of stream.getTracks()) tr.stop();
          const s = LA.shell.session;
          const rec = { id: 'r' + Date.now().toString(36), app: LA.data.manifest.id, pid: s ? s.profile.id : 'gast', t: Date.now(), ms: Date.now() - t0,
            mode: meta && meta.mode, task: meta && meta.task, q: meta && meta.q, blob: new Blob(chunks, { type: mr.mimeType || 'audio/webm' }) };
          recorder.save(rec).then(() => { LA.shell.toast('Deine Erklärung ist gespeichert.'); if (onSaved) onSaved(rec); }, () => LA.shell.toast('Die Aufnahme konnte nicht gespeichert werden.'));
        };
        mr.start();
        b.classList.add('is-rec'); label(true);
        timer = setTimeout(stop, MAX_MS);
        if (LA.shell.cleanups) LA.shell.cleanups.push(stop);          // Aufgabe verlassen: Aufnahme endet
      });
      return b;
    },

    /** Abschnitt im Lehrkraftbereich (Auswertung): Aufnahmen eines Kindes anhören und löschen. */
    teacherSection(box, pid) {
      const h = LA.h;
      if (!recorder.supported) return;
      const sec = h('div', { class: 't-rec' }, h('h3', { text: 'Sprachaufnahmen (Begründungen)' }));
      const body = h('div');
      sec.append(h('p', { class: 't-mute', text: 'Die Aufnahmen bleiben auf diesem Gerät. Sie werden nicht exportiert und nicht an eine Lernplattform übertragen.' }), body);
      box.append(sec);
      const draw = () => recorder.list(LA.data.manifest.id, pid).then(list => {
        body.replaceChildren();
        if (!list.length) return body.append(h('p', { text: LA.profiles.settings.recordings ? 'Noch keine Aufnahmen.' : 'Keine Aufnahmen. (Sprachaufnahmen sind unter „Einstellungen“ ausgeschaltet.)' }));
        for (const r of list) {
          const url = URL.createObjectURL(r.blob);
          const mo = (LA.data.manifest.modes.find(m => m.id === r.mode) || {}).title || r.mode || '';
          body.append(h('div', { class: 't-row t-rec-item' },
            h('span', { text: new Date(r.t).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) + ' · ' + mo + (r.q ? ' · ' + r.q : '') + ' · ' + Math.round(r.ms / 1000) + ' s' }),
            h('audio', { controls: true, src: url, preload: 'none' }),
            h('button', { type: 'button', class: 'btn btn-small', text: 'Löschen', onclick: () => recorder.remove(r.id).then(draw) })));
        }
        body.append(h('button', { type: 'button', class: 'btn btn-small', text: 'Alle Aufnahmen dieses Kindes löschen', onclick: () => recorder.removeAll(LA.data.manifest.id, pid).then(draw) }));
      }, () => body.replaceChildren(h('p', { text: 'Aufnahmen können in diesem Browser nicht gelesen werden.' })));
      draw();
    }
  };
  LA.recorder = recorder;
})(typeof globalThis !== 'undefined' ? globalThis : this);
