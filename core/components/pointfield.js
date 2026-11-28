/* pointfield.js – Hunderterfeld: 10 × 10 Punkte mit Lücke nach der 5. Spalte und nach der 5. Zeile.
   Markieren in zwei Farben: einzelne Punkte antippen, ein Rechteck mit einem Finger aufziehen, eine ganze Zeile über den Zeilenkopf.
   Ein Abdeckblatt (L-förmig oder rechteckig) lässt nur r Zeilen mit je c Punkten sehen und kann verschoben werden.
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const STEP = 36, GAP = 12, PADL = 46, PAD = 16, R = 13;
  const px = c => PADL + c * STEP + (c >= 5 ? GAP : 0) + STEP / 2;
  const py = r => PAD + r * STEP + (r >= 5 ? GAP : 0) + STEP / 2;
  const edgeX = k => (k <= 0 ? PADL - 4 : k >= 10 ? px(9) + STEP / 2 + 4 : (px(k - 1) + px(k)) / 2);
  const edgeY = k => (k <= 0 ? PAD - 4 : k >= 10 ? py(9) + STEP / 2 + 4 : (py(k - 1) + py(k)) / 2);
  const W = edgeX(10) + PAD - 4, H = edgeY(10) + PAD - 4;
  const COL = ['#e3e7ea', '#d0312d', '#3f72af'];

  class PointField {
    /* ---------- Rechnen ohne DOM ---------- */
    static empty() { return new Array(100).fill(0); }
    static count(cells) { let a = 0, b = 0; for (const c of cells) { if (c === 1) a++; if (c === 2) b++; } return { total: a + b, c1: a, c2: b }; }
    /** strukturierte Darstellung: volle Zeilen von oben, dann der Rest von links – erst n1 Punkte in Farbe 1, dann n2 in Farbe 2 */
    static layout(n1, n2) { const cells = PointField.empty(); for (let i = 0; i < Math.min(100, n1 + (n2 || 0)); i++) cells[i] = i < n1 ? 1 : 2; return cells; }
    /** markierte Punkte liegen lückenlos von oben links (volle Zeilen, dann der Rest von links)? */
    static isStructured(cells) { const n = PointField.count(cells).total; return cells.every((c, i) => (c > 0) === (i < n)); }
    /** zufällig verstreute Markierung von n Punkten */
    static scatter(n, rng) { const cells = PointField.empty(), idx = rng.shuffle(cells.map((_, i) => i)).slice(0, n); for (const i of idx) cells[i] = 1; return cells; }
    /** Punkt (Zeile, Spalte) zu einer Stelle im Bild – eingerastet; row −1 = Zeilenkopf */
    static snap(x, y) {
      const near = (f, v) => { let best = 0; for (let i = 1; i < 10; i++) if (Math.abs(f(i) - v) < Math.abs(f(best) - v)) best = i; return best; };
      return { row: near(py, y), col: x < PADL - 6 ? -1 : near(px, x) };
    }
    static center(row, col) { return { x: px(col), y: py(row) }; }
    static head(row) { return { x: PADL / 2 - 4, y: py(row) }; }
    /** Zahl der Handgriffe, mit denen sich n Punkte geschickt markieren lassen: je volle Zeile einer, ein Rechteck für den Rest */
    static idealMoves(n) { return Math.floor(n / 10) + (n % 10 ? 1 : 0); }

    /** options: { cells:[100 × 0|1|2], mode:'mark'|'sheet'|'none', color:1|2|0 (0 = radieren), sheet:null|{r,c} (sichtbar bleiben r Zeilen mit je c Punkten),
          lock:[Indizes, die nicht verändert werden], interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ cells: null, mode: 'none', color: 1, sheet: null, lock: [], interactive: true }, options);
      this.handlers = {};
      this.cells = this.o.cells ? this.o.cells.slice() : PointField.empty();
      this.sheet = this.o.sheet ? Object.assign({}, this.o.sheet) : null;
      this.lock = new Set(this.o.lock); this.hl = null; this.drag = null;
      this.animToken = 0;
      this.resetStats();
      this.host = LA.h('div', { class: 'pf' });
      this.box = LA.h('div', { class: 'pf-box' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.host.append(this.box, this.live);
      container.append(this.host);
      this.svg = document.createElementNS(NS, 'svg');
      this.svg.setAttribute('class', 'pf-svg'); this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      this.box.append(this.svg);
      this.cover_ = new LA.Cover(this.box);
      this.cursor = 0;
      this.svg.addEventListener('pointerdown', e => this.onDown(e));
      this.svg.addEventListener('keydown', e => this.onKey(e));
      this.render();
      PointField.last = this;
    }
    resetStats() { this.stats = { taps: 0, rects: 0, rows: 0 }; }

    render() {
      const o = this.o, act = o.interactive && o.mode !== 'none', sh = this.sheet;
      let s = `<rect x="${PADL - 12}" y="2" width="${W - PADL + 10}" height="${H - 4}" rx="12" fill="#fff" stroke="#9aa2a8" stroke-width="2"/>`;
      if (o.mode === 'mark') for (let r = 0; r < 10; r++) s += `<g class="pf-head" data-r="${r}"><rect x="2" y="${py(r) - 15}" width="${PADL - 18}" height="30" rx="7" fill="#eef1f4" stroke="#9aa2a8" stroke-width="1.5"/><path d="M${9} ${py(r)}h${PADL - 34}m-7 -6l7 6l-7 6" fill="none" stroke="#5d6165" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
      const sel = this.drag ? this.rect(this.drag.a, this.drag.b) : null;
      for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
        const i = r * 10 + c, v = this.cells[i], hidden = sh && !(r < sh.r && c < sh.c), inSel = sel && r >= sel.r0 && r <= sel.r1 && c >= sel.c0 && c <= sel.c1;
        if (hidden) continue;
        s += `<circle class="pf-dot${v ? ' is-on pf-c' + v : ''}${inSel ? ' is-sel' : ''}${this.hl && this.hl.has(i) ? ' is-hl' : ''}" data-i="${i}" cx="${px(c)}" cy="${py(r)}" r="${R}" fill="${COL[v]}" stroke="${inSel ? '#e08a00' : this.hl && this.hl.has(i) ? '#e08a00' : 'rgba(0,0,0,' + (v ? .55 : .2) + ')'}" stroke-width="${inSel || (this.hl && this.hl.has(i)) ? 4 : 1.5}"/>`;
      }
      if (sh) {                                             // Abdeckblatt: alles außer r × c oben links
        const x = edgeX(sh.c), y = edgeY(sh.r), x1 = W - 4, y1 = H - 4, x0 = PADL - 10;
        s += `<path class="pf-sheet" d="M${x} 4H${x1}V${y1}H${x0}V${y}H${x}Z" fill="#8a9299" stroke="#2f3437" stroke-width="3" stroke-linejoin="round"/>`;
        if (act && o.mode === 'sheet') s += `<circle class="pf-handle" cx="${x}" cy="${y}" r="15" fill="#fff" stroke="#2f3437" stroke-width="4"/>`;
      }
      if (act && o.mode === 'mark' && this.kb) { const p = PointField.center(Math.floor(this.cursor / 10), this.cursor % 10); s += `<rect class="pf-cursor" x="${p.x - 17}" y="${p.y - 17}" width="34" height="34" rx="8" fill="none" stroke="#1d4ed8" stroke-width="3"/>`; }
      this.svg.innerHTML = s;
      this.svg.setAttribute('tabindex', act ? '0' : '-1');
      this.svg.setAttribute('role', 'img');
      const n = PointField.count(this.cells);
      const label = sh ? LA.t('pf.aria.sheet', { r: sh.r, c: sh.c, p: sh.r * sh.c }) : LA.t('pf.aria', { n: n.total, a: n.c1, b: n.c2 });
      this.svg.setAttribute('aria-label', label);
      this.host.classList.toggle('is-static', !act);
      this.live.textContent = label;
    }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { cells: this.cells.slice(), sheet: this.sheet ? Object.assign({}, this.sheet) : null }; }
    setState(state) {
      this.animToken++;
      if (state.cells) this.cells = state.cells.slice();
      if ('sheet' in state) this.sheet = state.sheet ? Object.assign({}, state.sheet) : null;
      if (state.lock) this.lock = new Set(state.lock);
      this.render(); this.emit('change', this.getValue());
      return Promise.resolve();
    }
    getValue() { const n = PointField.count(this.cells); return Object.assign(n, { cells: this.cells.slice(), structured: PointField.isStructured(this.cells), sheet: this.sheet ? Object.assign({}, this.sheet) : null, visible: this.sheet ? this.sheet.r * this.sheet.c : 100, stats: Object.assign({}, this.stats) }); }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Punkte hervorheben: Liste von Indizes · null = aus */
    highlight(list) { this.hl = list && list.length ? new Set(list) : null; this.render(); }
    /** Lösungsweg vorspielen. steps: {rows:[Zeilen], color} ganze Zeilen · {cells:[Indizes], color} · {clear:true} · {sheet:{r,c}} · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.clear) { this.cells = PointField.empty(); for (const i of this.lock) this.cells[i] = this.o.cells ? this.o.cells[i] : 0; this.render(); }
          if (st.rows) for (const r of st.rows) { if (token !== this.animToken) return; for (let c = 0; c < 10; c++) this.cells[r * 10 + c] = st.color || 1; this.render(); await LA.wait(st.ms || 140); }
          if (st.cells) { for (const i of st.cells) this.cells[i] = st.color == null ? 1 : st.color; this.render(); await LA.wait(st.ms || 260); }
          if (st.sheet) { this.sheet = Object.assign({}, st.sheet); this.render(); await LA.wait(300); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    setColor(c) { this.o.color = c; }
    setMode(mode) { this.o.mode = mode; this.render(); }
    put(i, v) { if (this.lock.has(i)) return false; this.cells[i] = v; return true; }
    changed(kind) { this.render(); this.emit('change', this.getValue()); this.emit('gesture', { kind, stats: this.stats }); }
    /** einen Punkt antippen: in der gewählten Farbe markieren; derselbe Punkt in derselben Farbe: Markierung weg */
    tap(i) { if (!this.o.interactive) return; this.put(i, this.cells[i] === this.o.color ? 0 : this.o.color); this.stats.taps++; this.changed('tap'); }
    /** ganze Zeile markieren (ist sie schon ganz in der Farbe markiert: Markierung weg) */
    markRow(r) { if (!this.o.interactive) return; const all = [...Array(10)].every((_, c) => this.cells[r * 10 + c] === this.o.color); for (let c = 0; c < 10; c++) this.put(r * 10 + c, all ? 0 : this.o.color); this.stats.rows++; this.changed('row'); }
    rect(a, b) { return { r0: Math.min(a.row, b.row), r1: Math.max(a.row, b.row), c0: Math.min(a.col, b.col), c1: Math.max(a.col, b.col) }; }
    /** Rechteck zwischen zwei Punkten markieren */
    markRect(a, b) { if (!this.o.interactive) return; const q = this.rect(a, b); for (let r = q.r0; r <= q.r1; r++) for (let c = q.c0; c <= q.c1; c++) this.put(r * 10 + c, this.o.color); this.stats.rects++; this.changed('rect'); }
    clear() { this.animToken++; for (let i = 0; i < 100; i++) if (!this.lock.has(i)) this.cells[i] = 0; this.hl = null; this.resetStats(); this.render(); this.emit('change', this.getValue()); }
    /** Abdeckblatt verschieben: sichtbar bleiben r Zeilen mit je c Punkten */
    setSheet(r, c) { r = Math.max(1, Math.min(10, r)); c = Math.max(1, Math.min(10, c)); if (this.sheet && this.sheet.r === r && this.sheet.c === c) return false; this.sheet = { r, c }; this.render(); this.emit('change', this.getValue()); return true; }
    point(e) { const m = this.svg.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: p.x, y: p.y }; }
    onDown(e) {
      const o = this.o;
      if (!o.interactive || o.mode === 'none' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const p = this.point(e); if (!p) return;
      e.preventDefault(); this.kb = false;
      const id = e.pointerId, s = PointField.snap(p.x, p.y);
      if (o.mode === 'sheet') {
        const apply = q => { const z = PointField.snap(q.x, q.y); this.setSheet(z.row + 1, Math.max(0, z.col) + 1); };
        apply(p);
        const move = ev => { if (ev.pointerId === id) { const q = this.point(ev); if (q) apply(q); } };
        const up = ev => { if (ev.pointerId !== id) return; g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); };
        g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
        return;
      }
      if (s.col < 0) { this.markRow(s.row); return; }       // Zeilenkopf
      this.drag = { a: s, b: s };
      const move = ev => { if (ev.pointerId !== id) return; const q = this.point(ev); if (!q) return; const z = PointField.snap(q.x, q.y); z.col = Math.max(0, z.col); if (z.row !== this.drag.b.row || z.col !== this.drag.b.col) { this.drag.b = z; this.render(); } };
      const up = ev => {
        if (ev.pointerId !== id) return;
        g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
        const d = this.drag; this.drag = null;
        if (!d || ev.type === 'pointercancel') { this.render(); return; }
        if (d.a.row === d.b.row && d.a.col === d.b.col) this.tap(d.a.row * 10 + d.a.col); else this.markRect(d.a, d.b);
      };
      g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    }
    /** Tastatur: Pfeile bewegen den Rahmen (bzw. das Blatt), Leertaste/Enter markiert den Punkt, Z markiert die Zeile */
    onKey(e) {
      const o = this.o;
      if (!o.interactive || o.mode === 'none') return;
      const d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
      if (o.mode === 'sheet') { if (d && this.sheet) { e.preventDefault(); this.setSheet(this.sheet.r + d[0], this.sheet.c + d[1]); } return; }
      this.kb = true;
      let r = Math.floor(this.cursor / 10), c = this.cursor % 10;
      if (d) { e.preventDefault(); r = Math.max(0, Math.min(9, r + d[0])); c = Math.max(0, Math.min(9, c + d[1])); this.cursor = r * 10 + c; this.render(); }
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.tap(this.cursor); }
      else if (e.key === 'z' || e.key === 'Z') { e.preventDefault(); this.markRow(r); }
    }
  }
  LA.PointField = PointField;
})(typeof globalThis !== 'undefined' ? globalThis : this);
