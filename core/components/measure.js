/* measure.js – gemeinsames Mess-Modul (Q6) für E4, F7, F8, F9: Zeichenblatt mit Karo-, Punkt- oder leerem Raster,
   Kalibrierung auf echte Zentimeter (je Gerät, gilt für alle Apps), Längen- und Winkelmessung, Einrasten an
   Rasterpunkten (abschaltbar), Rückgängig/Wiederholen.
   Alle Koordinaten in Millimetern. Ohne Kalibrierung gilt ein üblicher Maßstab: „Bildschirm-cm“ (Hinweis wie in E4).

   const sheet = new LA.Measure.Sheet(box, { grid: 'karo', widthMm: 160, heightMm: 100, tool: 'line', snap: true });
   sheet.on('change', objs => …); sheet.undo(); sheet.redo(); sheet.getValue() → { points, segments }
   LA.Measure.dist(a, b) · angle(a, b, c) · direction(seg) · isPerpendicular(s1, s2, tolDeg) · isParallel(s1, s2, tolDeg) */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const DEVICE_KEY = 'ggs-lernapps:device:scale', E4_KEY = 'ggs-lernapps:v1:e4:ruler_scale';
  const DEFAULT = 38, MIN = 24, MAX = 80;           // Bildschirmpunkte je cm (wie E4)
  const CARD_MM = 85.6;                             // Breite einer Bankkarte/Schülerausweis (ISO 7810 ID-1)
  let cached = null;

  const store = () => { try { return g.localStorage || null; } catch (e) { return null; } };

  const M = {
    DEFAULT, CARD_MM,
    /** Maßstab des Geräts { px (je cm), calibrated }. Liest die gemeinsame Kalibrierung, sonst die aus E4. */
    get scale() {
      if (cached) return cached;
      let px = null;
      const s = store();
      for (const k of [DEVICE_KEY, E4_KEY]) {
        try { const v = s && JSON.parse(s.getItem(k) || 'null'); if (v && Number(v.px) >= MIN && Number(v.px) <= MAX) { px = Number(v.px); break; } } catch (e) { /* weiter */ }
      }
      cached = px ? { px, calibrated: true } : { px: DEFAULT, calibrated: false };
      return cached;
    },
    /** Kalibrierung speichern (Bildschirmpunkte je cm); null setzt zurück. Gilt für alle Apps auf diesem Gerät. */
    setScale(px) {
      cached = null;
      const s = store();
      try {
        if (px == null) { if (s) s.removeItem(DEVICE_KEY); }
        else {
          px = Math.max(MIN, Math.min(MAX, Math.round(px * 10) / 10));
          if (s) s.setItem(DEVICE_KEY, JSON.stringify({ px, date: new Date().toISOString().slice(0, 10) }));
          else cached = { px, calibrated: true };
        }
      } catch (e) { if (px != null) cached = { px, calibrated: true }; }
      return M.scale;
    },
    mmToPx: mm => mm * M.scale.px / 10,

    /* ---------- Geometrie (rein rechnerisch, in Node testbar) ---------- */
    dist: (a, b) => Math.hypot(b.x - a.x, b.y - a.y),
    /** Richtung einer Strecke in Grad, 0 ≤ w < 180 (Geraden haben keine Pfeilrichtung). */
    direction(s) { let w = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x) * 180 / Math.PI; w = ((w % 180) + 180) % 180; return w; },
    /** Winkel bei b zwischen den Schenkeln b→a und b→c, 0–180°. */
    angle(a, b, c) {
      const u = Math.atan2(a.y - b.y, a.x - b.x), v = Math.atan2(c.y - b.y, c.x - b.x);
      let w = Math.abs(u - v) * 180 / Math.PI; if (w > 180) w = 360 - w; return w;
    },
    /** Kleinster Winkel zwischen zwei Geraden (0–90°). */
    between(s1, s2) { const d = Math.abs(M.direction(s1) - M.direction(s2)) % 180; return Math.min(d, 180 - d); },
    isPerpendicular: (s1, s2, tol) => Math.abs(M.between(s1, s2) - 90) <= (tol == null ? 2 : tol),
    isParallel: (s1, s2, tol) => M.between(s1, s2) <= (tol == null ? 2 : tol),
    /** Abstand eines Punktes von der Geraden durch s. */
    distToLine(p, s) { const L = M.dist(s.a, s.b); return L ? Math.abs((s.b.x - s.a.x) * (s.a.y - p.y) - (s.a.x - p.x) * (s.b.y - s.a.y)) / L : M.dist(p, s.a); },
    /** Länge lesbar: 65 mm → „6,5 cm“, 60 → „6 cm“. */
    fmtLen(mm) { const r = Math.round(mm); return r % 10 === 0 ? r / 10 + ' cm' : String(r / 10).replace('.', ',') + ' cm'; },
    /** Rasterweite in mm: Karo 5 mm, Punkt 10 mm, blanko 1 mm (nur ganze mm). */
    gridStep: grid => (grid === 'karo' ? 5 : grid === 'punkt' ? 10 : 1),
    snap(p, grid, on) { const st = on ? M.gridStep(grid) : 1; return { x: Math.round(p.x / st) * st, y: Math.round(p.y / st) * st }; }
  };

  /** Zeichenblatt. Werkzeuge: 'line' (Strecke ziehen), 'point' (Punkt setzen, A, B, C …), 'none' (nur anzeigen). */
  class Sheet {
    constructor(container, opts) {
      this.o = Object.assign({ grid: 'karo', widthMm: 160, heightMm: 100, tool: 'line', snap: true, showLengths: true, interactive: true }, opts);
      this.objs = { points: [], segments: [] };
      this.past = []; this.future = []; this.listeners = {};
      const h = LA.h;
      this.svg = document.createElementNS(NS, 'svg');
      this.svg.setAttribute('class', 'ms-sheet');
      this.svg.setAttribute('role', 'img');
      this.note = h('p', { class: 'ms-note', hidden: M.scale.calibrated, text: 'Bildschirm-cm: Dieses Gerät ist noch nicht auf echte Zentimeter eingestellt.' });
      this.live = h('p', { class: 'sr-only', 'aria-live': 'polite' });
      this.el = h('div', { class: 'ms-wrap' }, this.svg, this.note, this.live);
      container.append(this.el);
      if (this.o.interactive) this.bind();
      this.render();
    }
    on(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); return this; }
    emit(ev, v) { for (const fn of this.listeners[ev] || []) fn(v); }
    get px() { return M.scale.px / 10; }                     // Bildschirmpunkte je mm
    setTool(t) { this.o.tool = t; }
    setSnap(on) { this.o.snap = !!on; }
    setGrid(gr) { this.o.grid = gr; this.render(); }

    /* Änderungen mit Rückgängig/Wiederholen */
    commit(fn) { this.past.push(JSON.stringify(this.objs)); if (this.past.length > 100) this.past.shift(); this.future = []; fn(this.objs); this.changed(); }
    undo() { if (!this.past.length) return false; this.future.push(JSON.stringify(this.objs)); this.objs = JSON.parse(this.past.pop()); this.changed(); return true; }
    redo() { if (!this.future.length) return false; this.past.push(JSON.stringify(this.objs)); this.objs = JSON.parse(this.future.pop()); this.changed(); return true; }
    clear() { this.commit(o => { o.points = []; o.segments = []; }); }
    changed() { this.render(); this.emit('change', this.getValue()); }
    addPoint(p, name) { const n = name || String.fromCharCode(65 + this.objs.points.length % 26); this.commit(o => o.points.push({ x: p.x, y: p.y, name: n })); return n; }
    addSegment(a, b, extra) { this.commit(o => o.segments.push(Object.assign({ a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y } }, extra || {}))); }
    setValue(v) { this.objs = JSON.parse(JSON.stringify({ points: v.points || [], segments: v.segments || [] })); this.past = []; this.future = []; this.render(); }
    getValue() { return JSON.parse(JSON.stringify(this.objs)); }

    toMm(ev) {
      const r = this.svg.getBoundingClientRect();
      return { x: (ev.clientX - r.left) / this.px, y: (ev.clientY - r.top) / this.px };
    }
    bind() {
      let start = null, id = null;
      this.svg.addEventListener('pointerdown', ev => {
        if (id != null || this.o.tool === 'none') return;
        const p = M.snap(this.toMm(ev), this.o.grid, this.o.snap);
        if (this.o.tool === 'point') { const n = this.addPoint(p); this.live.textContent = 'Punkt ' + n; return; }
        if (this.o.tool !== 'line') return;
        id = ev.pointerId; start = p; this.svg.setPointerCapture && this.svg.setPointerCapture(id);
        this.draft = { a: p, b: p }; this.render();
        ev.preventDefault();
      });
      this.svg.addEventListener('pointermove', ev => {
        if (ev.pointerId !== id) return;
        this.draft = { a: start, b: M.snap(this.toMm(ev), this.o.grid, this.o.snap) }; this.render();
      });
      const end = ev => {
        if (ev.pointerId !== id) return;
        id = null;
        const d = this.draft; this.draft = null;
        if (d && M.dist(d.a, d.b) >= 2) { this.addSegment(d.a, d.b); this.live.textContent = 'Strecke ' + M.fmtLen(M.dist(d.a, d.b)); }
        else this.render();
      };
      this.svg.addEventListener('pointerup', end);
      this.svg.addEventListener('pointercancel', end);
    }

    render() {
      const o = this.o, k = this.px, W = o.widthMm * k, H = o.heightMm * k;
      this.svg.setAttribute('width', W.toFixed(1)); this.svg.setAttribute('height', H.toFixed(1));
      this.svg.setAttribute('viewBox', '0 0 ' + o.widthMm + ' ' + o.heightMm);
      this.note.hidden = M.scale.calibrated;
      let s = '<rect class="ms-paper" x="0" y="0" width="' + o.widthMm + '" height="' + o.heightMm + '"/>';
      const st = M.gridStep(o.grid);
      if (o.grid === 'karo') {
        let d = '';
        for (let x = st; x < o.widthMm; x += st) d += 'M' + x + ' 0V' + o.heightMm;
        for (let y = st; y < o.heightMm; y += st) d += 'M0 ' + y + 'H' + o.widthMm;
        s += '<path class="ms-grid" d="' + d + '"/>';
      } else if (o.grid === 'punkt') {
        for (let x = st; x < o.widthMm; x += st) for (let y = st; y < o.heightMm; y += st) s += '<circle class="ms-dot" cx="' + x + '" cy="' + y + '" r=".6"/>';
      }
      const seg = (q, cls) => '<line class="' + cls + '" x1="' + q.a.x + '" y1="' + q.a.y + '" x2="' + q.b.x + '" y2="' + q.b.y + '"/>' +
        (q.name ? '<text class="ms-name ms-gname" x="' + (q.b.x - 6) + '" y="' + (q.b.y - 2.5) + '">' + LA.esc(q.name) + '</text>' : '') +
        (o.showLengths && !q.noLen && M.dist(q.a, q.b) >= 4 ? '<text class="ms-len" x="' + ((q.a.x + q.b.x) / 2 + 2) + '" y="' + ((q.a.y + q.b.y) / 2 - 2) + '">' + M.fmtLen(M.dist(q.a, q.b)) + '</text>' : '');
      for (const q of this.objs.segments) s += seg(q, 'ms-seg' + (q.given ? ' is-given' : ''));
      if (this.draft) s += seg(this.draft, 'ms-seg is-draft');
      for (const p of this.objs.points) s += '<circle class="ms-pt" cx="' + p.x + '" cy="' + p.y + '" r="1.2"/><text class="ms-name" x="' + (p.x + 2) + '" y="' + (p.y - 2) + '">' + LA.esc(p.name) + '</text>';
      this.svg.innerHTML = s;
      this.svg.setAttribute('aria-label', 'Zeichenblatt: ' + this.objs.segments.length + ' Strecken, ' + this.objs.points.length + ' Punkte');
    }
    destroy() { this.el.remove(); }
  }
  M.Sheet = Sheet;

  /** Kalibrierung für die Lehrkraft: Eine Karte (Bankkarte, Schülerausweis) an den Bildschirm halten und die Leiste
      gleich lang ziehen. onDone(scale) nach dem Speichern. */
  M.calibrator = function (container, onDone) {
    const h = LA.h;
    let px = M.scale.px;
    const bar = h('div', { class: 'ms-cal-bar' });
    const out = h('output', { class: 'ms-cal-out' });
    const draw = () => { bar.style.width = (px * CARD_MM / 10).toFixed(1) + 'px'; out.textContent = String(Math.round(px * 10) / 10).replace('.', ',') + ' Bildpunkte je cm'; };
    const step = d => { px = Math.max(MIN, Math.min(MAX, px + d)); draw(); };
    const box = h('div', { class: 'ms-cal adult' },
      h('p', { text: 'Eine Karte im Scheckkartenformat (Bankkarte, Schülerausweis) an den Bildschirm halten. Die Leiste so lang machen wie die Karte breit ist.' }),
      bar,
      h('div', { class: 't-row' },
        h('button', { type: 'button', class: 'btn', text: '−', 'aria-label': 'kürzer', onclick: () => step(-0.5) }),
        h('button', { type: 'button', class: 'btn', text: '+', 'aria-label': 'länger', onclick: () => step(0.5) }),
        out,
        h('button', { type: 'button', class: 'btn btn-primary', text: 'Speichern', onclick: () => { const sc = M.setScale(px); if (onDone) onDone(sc); } }),
        h('button', { type: 'button', class: 'btn', text: 'Zurücksetzen', onclick: () => { M.setScale(null); px = M.scale.px; draw(); if (onDone) onDone(M.scale); } })));
    draw();
    container.append(box);
    return { el: box, get px() { return px; }, set px(v) { px = v; draw(); } };
  };

  M._reset = () => { cached = null; };
  LA.Measure = M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
