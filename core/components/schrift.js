/* schrift.js – Ziffern schreiben (A11): Ziffernformen als Strichbahnen, Schreibfeld mit Lineatur, Nachspur-Prüfung
   und eine eigene Ziffernerkennung (Punktwolken-Vergleich nach $P, Vatavu/Anthony/Wobbrock 2012) – ohne Netz, ohne KI-Dienst.

   Koordinaten: eine Ziffer steht zwischen Oberlinie (y = 0) und Grundlinie (y = 1); x läuft von 0 bis etwa 0,7.
   Ziffernformen sind schulintern wählbar (X6): { one: 'aufstrich'|'strich', seven: 'ohne'|'mit', four: 'offen'|'geschlossen' }.

   LA.Schrift.strokes(d, forms)            Musterbahn der Ziffer d (Liste von Strichen, je Strich Punkte [x, y])
   LA.Schrift.recognize(strokes, opts)     → { digit, mirrored, score, ranking }  (Ziffer 0–9 oder null, wenn nichts passt)
   LA.Schrift.trace(strokes, d, opts)      → { ok, error: 'STARTPUNKT'|'RICHTUNG_SCHREIB'|'FORM'|null, cover, inside }
   new LA.Schreibfeld(container, { digit, forms, guide: 'arrows'|'start'|'lines'|'none', pen, left, onChange })
       .getStrokes() · .clear() · .undo() · .animate(ms) · .setGuide(g) · .lock() */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const DEF_FORMS = { one: 'aufstrich', seven: 'ohne', four: 'offen' };

  /* ---------- Bahnen ---------- */
  const rad = a => (a * Math.PI) / 180;
  /** Bogen um (cx, cy) mit Radien rx, ry von Winkel a0 nach a1 (Grad, 0 = rechts, 90 = unten; steigend = im Uhrzeigersinn) */
  function arc(cx, cy, rx, ry, a0, a1, n) {
    const k = n || Math.max(8, Math.round(Math.abs(a1 - a0) / 8)), out = [];
    for (let i = 0; i <= k; i++) { const a = rad(a0 + ((a1 - a0) * i) / k); out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
    return out;
  }
  const line = (...pts) => pts.map(p => p.slice());
  /** quadratische Kurve von a über die Steuerstelle c nach b */
  const bez = (a, c, b, n) => Array.from({ length: (n || 16) + 1 }, (_, i) => { const t = i / (n || 16), u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
  const join = (...parts) => parts.reduce((all, p) => all.concat(all.length && dist(all[all.length - 1], p[0]) < 1e-6 ? p.slice(1) : p), []);
  /** Musterbahnen je Ziffer und Form */
  const SHAPES = {
    0: () => [arc(0.35, 0.5, 0.3, 0.5, -90, -450, 48)],
    '1aufstrich': () => [line([0.1, 0.33], [0.45, 0], [0.45, 1])],
    '1strich': () => [line([0.4, 0], [0.4, 1])],
    2: () => [join(arc(0.35, 0.28, 0.28, 0.26, 200, 375), line([0.62, 0.35], [0.04, 1], [0.7, 1]))],
    3: () => [join(arc(0.32, 0.25, 0.27, 0.24, 205, 450), arc(0.32, 0.745, 0.32, 0.255, 270, 515))],
    '4offen': () => [line([0.36, 0], [0.03, 0.68], [0.72, 0.68]), line([0.54, 0.34], [0.54, 1])],
    '4geschlossen': () => [line([0.5, 0], [0.02, 0.68], [0.72, 0.68]), line([0.5, 0], [0.5, 1])],
    5: () => [join(line([0.14, 0], [0.1, 0.44]), arc(0.34, 0.69, 0.31, 0.29, 210, 500)), line([0.14, 0], [0.66, 0])],
    6: () => [join(arc(0.44, 0.56, 0.4, 0.56, 296, 180), arc(0.36, 0.73, 0.32, 0.27, 180, -180))],
    '7ohne': () => [line([0.02, 0], [0.68, 0], [0.24, 1])],
    '7mit': () => [line([0.02, 0], [0.68, 0], [0.24, 1]), line([0.2, 0.52], [0.6, 0.52])],
    8: () => [join(arc(0.35, 0.245, 0.25, 0.245, -30, -270), arc(0.35, 0.745, 0.31, 0.255, 270, 630), arc(0.35, 0.245, 0.25, 0.245, 90, -30))],
    9: () => [join(arc(0.34, 0.29, 0.29, 0.28, -15, -345), line([0.63, 0.22], [0.6, 1]))]
  };
  const key = (d, f) => (d === 1 ? '1' + f.one : d === 4 ? '4' + f.four : d === 7 ? '7' + f.seven : String(d));
  function strokes(d, forms) { const f = Object.assign({}, DEF_FORMS, forms); return SHAPES[key(d, f)]().map(s => s.map(p => p.slice())); }
  /** weitere verbreitete Schreibweisen, nur für die Erkennung (Kinder schreiben nicht alle nach der Vorlage) */
  const ALT = {
    7: [() => [join(line([0.02, 0], [0.68, 0]), bez([0.68, 0], [0.32, 0.4], [0.3, 1]))]],
    5: [() => [line([0.14, 0], [0.12, 0.42], [0.5, 0.42], [0.65, 0.6], [0.62, 0.9], [0.4, 1], [0.05, 0.92]), line([0.14, 0], [0.66, 0])]],
    6: [() => [join(line([0.55, 0], [0.08, 0.7]), arc(0.36, 0.75, 0.29, 0.25, 180, -180))]],
    8: [() => [arc(0.35, 0.25, 0.22, 0.25, -90, -450), arc(0.35, 0.75, 0.28, 0.25, -90, -450)]],
    9: [() => [join(arc(0.32, 0.27, 0.26, 0.27, 0, -360), line([0.58, 0.27], [0.58, 1]))]]
  };
  /** alle Formvarianten einer Ziffer (für die Erkennung) */
  const variants = d => (d === 1 ? ['1aufstrich', '1strich'] : d === 4 ? ['4offen', '4geschlossen'] : d === 7 ? ['7ohne', '7mit'] : [String(d)]).map(k => SHAPES[k]()).concat((ALT[d] || []).map(f => f()));

  /* ---------- Geometrie ---------- */
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  const pathLen = pts => pts.reduce((s, p, i) => (i ? s + dist(pts[i - 1], p) : 0), 0);
  /** gleichmäßig n Punkte entlang einer Bahn */
  function resample(pts, n) {
    if (pts.length < 2) return Array.from({ length: n }, () => (pts[0] || [0, 0]).slice());
    const L = pathLen(pts), step = L / (n - 1), out = [pts[0].slice()];
    let acc = 0, prev = pts[0];
    for (let i = 1; i < pts.length; i++) {
      let cur = pts[i], d = dist(prev, cur);
      while (acc + d >= step && d > 0 && out.length < n) {
        const t = (step - acc) / d, q = [prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])];
        out.push(q); prev = q; d = dist(prev, cur); acc = 0;
      }
      acc += d; prev = cur;
    }
    while (out.length < n) out.push(pts[pts.length - 1].slice());
    return out;
  }
  /** Punktwolke aus allen Strichen: N Punkte, verteilt nach Strichlänge */
  function cloud(strokesIn, N) {
    const ss = strokesIn.filter(s => s.length), total = ss.reduce((s, x) => s + Math.max(pathLen(x), 1e-6), 0), out = [];
    ss.forEach((s, i) => { const k = i === ss.length - 1 ? N - out.length : Math.max(2, Math.round((N * Math.max(pathLen(s), 1e-6)) / total)); out.push(...resample(s, Math.max(1, k))); });
    return out.slice(0, N);
  }
  /** Lage und Größe vereinheitlichen (Schwerpunkt in 0, größere Ausdehnung = 1) */
  function normalize(pts) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, cx = 0, cy = 0;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); cx += x; cy += y; }
    const s = Math.max(x1 - x0, y1 - y0) || 1; cx /= pts.length; cy /= pts.length;
    return pts.map(([x, y]) => [(x - cx) / s, (y - cy) / s]);
  }
  const mirror = pts => pts.map(([x, y]) => [-x, y]);

  /* ---------- Erkennung ($P) ---------- */
  const N = 40;
  function cloudDist(a, b, start) {
    const n = a.length, used = new Array(n).fill(false);
    let sum = 0, i = start;
    do {
      let best = Infinity, idx = -1;
      for (let j = 0; j < n; j++) if (!used[j]) { const d = (a[i][0] - b[j][0]) ** 2 + (a[i][1] - b[j][1]) ** 2; if (d < best) { best = d; idx = j; } }
      used[idx] = true;
      sum += (1 - ((i - start + n) % n) / n) * Math.sqrt(best);
      i = (i + 1) % n;
    } while (i !== start);
    return sum;
  }
  function greedy(a, b) {
    const step = Math.floor(Math.pow(a.length, 0.5));
    let min = Infinity;
    for (let i = 0; i < a.length; i += step) min = Math.min(min, cloudDist(a, b, i), cloudDist(b, a, i));
    return min;
  }
  let TEMPLATES = null;
  function templates() {
    if (TEMPLATES) return TEMPLATES;
    TEMPLATES = [];
    for (let d = 0; d <= 9; d++) for (const v of variants(d)) {
      const c = normalize(cloud(v, N));
      TEMPLATES.push({ d, pts: c, mirrored: false, k: v.length });
      if (![0, 8].includes(d)) TEMPLATES.push({ d, pts: mirror(c), mirrored: true, k: v.length });
    }
    return TEMPLATES;
  }
  /** Ziffer erkennen. opts.minLen: kürzeste sinnvolle Gesamtlänge (in Ziffernhöhen) */
  function recognize(strokesIn, opts) {
    const o = Object.assign({ minLen: 0.25 }, opts), ss = (strokesIn || []).filter(s => s.length > 1);
    if (!ss.length || ss.reduce((s, x) => s + pathLen(x), 0) < o.minLen) return { digit: null, mirrored: false, score: 0, ranking: [] };
    const c = normalize(cloud(ss, N)), best = {};
    for (const t of templates()) {
      // andere Strichzahl als die Vorlage: kleiner Abschlag (4 und 5 meist mit zwei Strichen, 3 und 9 mit einem)
      const dd = greedy(c, t.pts) * (1 + 0.15 * Math.min(2, Math.abs(ss.length - t.k))), k = t.d + (t.mirrored ? 'm' : '');
      if (best[k] == null || dd < best[k]) best[k] = dd;
    }
    const ranking = Object.entries(best).map(([k, dd]) => ({ d: +k[0], mirrored: k.length > 1, dist: dd })).sort((a, b) => a.dist - b.dist);
    let top = ranking[0];
    // gespiegelt nur, wenn deutlich besser als jede richtig herum geschriebene Ziffer (sonst zählt die normale Lesart)
    if (top.mirrored) { const plain = ranking.find(r => !r.mirrored); if (plain && plain.dist <= top.dist * 1.12) top = plain; }
    const score = Math.max(0, 1 - top.dist / 18);
    return { digit: score > 0.05 ? top.d : null, mirrored: top.mirrored, score, ranking: ranking.slice(0, 5) };
  }

  /* ---------- Nachspuren prüfen ---------- */
  /** Bahn eines Kindes mit der Musterbahn vergleichen. opts: { forms, tol (Toleranz in Ziffernhöhen), both (beide Richtungen erlaubt, z. B. 0 für Linkshänder) } */
  function trace(strokesIn, d, opts) {
    const o = Object.assign({ tol: 0.13, both: false }, opts), tpl = strokes(d, o.forms), ss = (strokesIn || []).filter(s => s.length > 1 && pathLen(s) > 0.04);
    if (ss.length < tpl.length) return { ok: false, error: ss.length ? 'FORM' : 'FORM', cover: 0, inside: 0 };
    let error = null, coverSum = 0, insideSum = 0;
    // Striche zuordnen: je Musterstrich der passendste Kindstrich (Reihenfolge darf abweichen)
    const used = new Set();
    for (const T of tpl) {
      const Tr = resample(T, 48);
      let bestI = -1, bestD = Infinity;
      ss.forEach((S, i) => { if (used.has(i)) return; const Sr = resample(S, 48), dd = Sr.reduce((s, p) => s + nearest(Tr, p).d, 0) / 48; if (dd < bestD) { bestD = dd; bestI = i; } });
      used.add(bestI);
      const S = resample(ss[bestI], 48);
      const inside = S.filter(p => nearest(Tr, p).d <= o.tol).length / S.length, cover = Tr.filter(p => nearest(S, p).d <= o.tol).length / Tr.length;
      coverSum += cover; insideSum += inside;
      // Richtung: Fortschritt entlang der Musterbahn
      const idx = S.map(p => nearest(Tr, p).i);
      let up = 0, down = 0;
      for (let i = 1; i < idx.length; i++) { if (idx[i] > idx[i - 1]) up++; else if (idx[i] < idx[i - 1]) down++; }
      const closed = dist(T[0], T[T.length - 1]) < 0.08;
      const reversed = closed ? signedArea(S) * signedArea(Tr) < 0 : down > up * 1.5;
      if (!error && reversed && !(o.both && closed)) error = 'RICHTUNG_SCHREIB';
      if (!error && !closed && dist(S[0], Tr[0]) > Math.max(o.tol * 1.6, 0.18) && !reversed) error = 'STARTPUNKT';
      if (!error && closed && dist(S[0], Tr[0]) > Math.max(o.tol * 2, 0.25)) error = 'STARTPUNKT';
    }
    const cover = coverSum / tpl.length, inside = insideSum / tpl.length;
    if (cover < 0.8 || inside < 0.8) error = 'FORM';                       // erst die Form; Startpunkt und Richtung zählen nur bei passender Form
    return { ok: !error, error, cover, inside };
  }
  function nearest(pts, p) { let d = Infinity, i = -1; pts.forEach((q, j) => { const e = dist(p, q); if (e < d) { d = e; i = j; } }); return { d, i }; }
  function signedArea(pts) { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
  /** Anzahl der Striche einer Ziffer in der gewählten Form */
  const strokeCount = (d, forms) => strokes(d, forms).length;

  /* ---------- Schreibfeld ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const VB = { x: -0.35, y: -0.18, w: 1.4, h: 1.75 };          // Lineatur: Oberlinie 0, Mittellinie 0,5, Grundlinie 1, Unterlinie 1,5
  const pathD = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(3) + ' ' + p[1].toFixed(3)).join('');
  class Schreibfeld {
    constructor(container, opts) {
      this.o = Object.assign({ digit: null, forms: DEF_FORMS, guide: 'arrows', pen: false, left: false, width: 1 }, opts);
      this.strokes = []; this.cur = null; this.locked = false;
      const vb = Object.assign({}, VB, { w: VB.w * this.o.width });
      this.vb = vb;
      const svg = this.svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
      svg.setAttribute('class', 'sf' + (this.o.left ? ' is-left' : ''));
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', 'Schreibfeld' + (this.o.digit != null ? ' für die Ziffer ' + this.o.digit : ''));
      svg.innerHTML = `<rect class="sf-band" x="${vb.x}" y="0.5" width="${vb.w}" height="0.5"/>` +
        [0, 0.5, 1, 1.5].map((y, i) => `<line class="sf-line${i === 2 ? ' is-base' : ''}" x1="${vb.x}" y1="${y}" x2="${vb.x + vb.w}" y2="${y}"/>`).join('') +
        '<g class="sf-guide"></g><g class="sf-ink"></g><g class="sf-anim"></g>';
      this.guideG = svg.querySelector('.sf-guide'); this.ink = svg.querySelector('.sf-ink'); this.animG = svg.querySelector('.sf-anim');
      this.el = document.createElement('div');
      this.el.className = 'sf-box';
      this.el.append(svg);
      container.append(this.el);
      this.setGuide(this.o.guide);
      this.bind();
      Schreibfeld.last = this;
    }
    /** Lage der Ziffer im Feld (bei zwei Ziffern, z. B. 10, nebeneinander) */
    offset(i) { return (this.o.width - 1) * 0.5 * (i ? 1 : -1) * (this.o.digitCount > 1 ? 1 : 0); }
    setGuide(guide) {
      this.o.guide = guide;
      this.guideG.replaceChildren();
      if (this.o.digit == null || guide === 'none' || guide === 'lines') return;
      const tpl = strokes(this.o.digit, this.o.forms);
      if (guide === 'arrows' || guide === 'shape') for (const s of tpl) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', pathD(s)); p.setAttribute('class', 'sf-tpl'); this.guideG.append(p); }
      if (guide === 'arrows') tpl.forEach((s, k) => {
        // Richtungspfeil nach einem Drittel des Strichs, Nummer am Anfang
        // Pfeil neben der Bahn (nicht vom Finger verdeckt), in Schreibrichtung
        const r = resample(s, 30), at = pathLen(s) > 0.9 ? [5, 19] : [5];
        for (const i of at) {
          const a = r[i - 1], b = r[i + 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(ang), ny = Math.cos(ang), m = r[i];
          const side = (m[0] + nx * 0.13 > 0.8 || m[0] + nx * 0.13 < -0.1 || m[1] + ny * 0.13 < -0.1) ? -1 : 1;
          const ar = document.createElementNS(NS, 'path');
          ar.setAttribute('d', 'M-0.11 0 L0.07 0 M-0.01 -0.07 L0.08 0 L-0.01 0.07'); ar.setAttribute('class', 'sf-arrow');
          ar.setAttribute('transform', `translate(${(m[0] + side * nx * 0.13).toFixed(3)} ${(m[1] + side * ny * 0.13).toFixed(3)}) rotate(${(ang * 180 / Math.PI).toFixed(1)})`); this.guideG.append(ar);
        }
        if (tpl.length > 1) { const t = document.createElementNS(NS, 'text'); const same = k && dist(s[0], tpl[0][0]) < 0.08, off = (this.o.left ? 0.1 : -0.1) * (same ? -1.2 : 1); t.setAttribute('x', s[0][0] + off); t.setAttribute('y', s[0][1] - 0.04 + (same ? 0.02 : 0)); t.setAttribute('class', 'sf-num'); t.textContent = String(k + 1); this.guideG.append(t); }
      });
      if (guide === 'arrows' || guide === 'start' || guide === 'shape') tpl.forEach((s, k) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', s[0][0]); c.setAttribute('cy', s[0][1]); c.setAttribute('r', k ? 0.035 : 0.05); c.setAttribute('class', 'sf-start' + (k ? ' is-second' : '')); this.guideG.append(c); });
    }
    point(e) {
      const m = this.svg.getScreenCTM();
      if (!m) return [0, 0];
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      return [p.x, p.y];
    }
    bind() {
      const svg = this.svg;
      svg.style.touchAction = 'none';
      const accept = e => {
        if (this.locked) return false;
        if (this.o.pen && e.pointerType && e.pointerType !== 'pen') return false;   // Stiftmodus: Finger und Handballen zählen nicht
        if (!this.o.pen && e.isPrimary === false) return false;                       // zweiter Finger (z. B. Handballen) zählt nicht
        return true;
      };
      svg.addEventListener('pointerdown', e => {
        if (!accept(e) || this.cur) return;
        e.preventDefault();
        try { svg.setPointerCapture(e.pointerId); } catch (x) { /* ältere Browser */ }
        this.pid = e.pointerId;
        this.cur = [this.point(e)];
        this.curEl = document.createElementNS(NS, 'path');
        this.curEl.setAttribute('class', 'sf-stroke');
        this.ink.append(this.curEl);
        this.drawCur();
      });
      svg.addEventListener('pointermove', e => {
        if (!this.cur || e.pointerId !== this.pid) return;
        const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        for (const x of (evs.length ? evs : [e])) { const p = this.point(x), last = this.cur[this.cur.length - 1]; if (dist(p, last) > 0.004) this.cur.push(p); }
        this.drawCur();
      });
      const end = e => {
        if (!this.cur || e.pointerId !== this.pid) return;
        const s = this.cur; this.cur = null;
        if (s.length === 1) s.push([s[0][0] + 0.002, s[0][1] + 0.002]);      // Punkt
        this.strokes.push(s);
        if (this.o.onChange) this.o.onChange(this.getStrokes());
      };
      svg.addEventListener('pointerup', end);
      svg.addEventListener('pointercancel', end);
    }
    drawCur() { this.curEl.setAttribute('d', pathD(this.cur.length > 1 ? this.cur : [this.cur[0], [this.cur[0][0] + 0.001, this.cur[0][1]]])); }
    getStrokes() { return this.strokes.map(s => s.map(p => p.slice())); }
    setStrokes(ss) { this.strokes = ss.map(s => s.map(p => p.slice())); this.redraw(); if (this.o.onChange) this.o.onChange(this.getStrokes()); }
    redraw() { this.ink.replaceChildren(...this.strokes.map(s => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'sf-stroke'); p.setAttribute('d', pathD(s)); return p; })); }
    clear() { this.strokes = []; this.cur = null; this.redraw(); if (this.o.onChange) this.o.onChange([]); }
    undo() { this.strokes.pop(); this.redraw(); if (this.o.onChange) this.o.onChange(this.getStrokes()); }
    lock(on) { this.locked = on !== false; this.el.classList.toggle('is-locked', this.locked); }
    mark(kind) { this.el.classList.remove('fb-ok', 'fb-again'); if (kind) this.el.classList.add('fb-' + kind); }
    /** Ziffer langsam vorschreiben (Strich für Strich); done() danach */
    animate(ms, done) {
      this.animG.replaceChildren();
      if (this.o.digit == null) return;
      const tpl = strokes(this.o.digit, this.o.forms), total = tpl.reduce((s, x) => s + pathLen(x), 0), per = (ms || 2400) / total;
      let t = 0;
      if (this.animTimers) this.animTimers.forEach(clearTimeout);
      this.animTimers = [];
      const reduce = g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches;
      tpl.forEach(s => {
        const p = document.createElementNS(NS, 'path'), L = pathLen(s), dur = L * per;
        p.setAttribute('d', pathD(s)); p.setAttribute('class', 'sf-anim-path');
        p.style.strokeDasharray = String(L + 0.01); p.style.strokeDashoffset = reduce ? '0' : String(L + 0.01);
        this.animG.append(p);
        if (!reduce) this.animTimers.push(setTimeout(() => { p.style.transition = `stroke-dashoffset ${dur}ms linear`; p.style.strokeDashoffset = '0'; }, t + 30));
        t += dur + 250;
      });
      this.animTimers.push(setTimeout(() => { this.animated = (this.animated || 0) + 1; if (done) done(); }, reduce ? 50 : t + 60));
    }
    clearAnim() { if (this.animTimers) this.animTimers.forEach(clearTimeout); this.animG.replaceChildren(); }
    destroy() { this.clearAnim(); this.el.remove(); }
  }

  LA.Schrift = { DEF_FORMS, strokes, variants, recognize, trace, strokeCount, resample, normalize, cloud, mirror, pathLen, arc, VB, SHAPES };
  LA.Schreibfeld = Schreibfeld;
})(typeof globalThis !== 'undefined' ? globalThis : this);
