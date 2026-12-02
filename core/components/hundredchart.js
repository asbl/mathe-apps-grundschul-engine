/* hundredchart.js – Hundertertafel (1–100 oder 0–99), Tafel bis 20 und Tausenderbuch (10 Seiten zum Blättern).
   Felder antippen: auswählen, einfärben oder nur ansehen. Zahlen lassen sich ausblenden (leere Tafel), Ausschnitte
   (Kreuz, Treppe, L, Quadrat …) zeigen nur einen Teil der Tafel. Wege aus Pfeilen (→ +1, ↓ +10, ← −1, ↑ −10) werden eingezeichnet.
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const STEP = { '→': [0, 1], '←': [0, -1], '↓': [1, 0], '↑': [-1, 0] };
  const SHAPES = {
    kreuz: [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]],
    treppe: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]],
    winkel: [[0, 0], [1, 0], [2, 0], [2, 1]],
    quadrat: [[0, 0], [0, 1], [1, 0], [1, 1]],
    rechteck: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]],
    stange: [[0, 0], [1, 0], [2, 0]],
    zeile: [[0, 0], [0, 1], [0, 2]]
  };

  class HundredChart {
    /* ---------- Rechnen ohne DOM ---------- */
    /** o: { first: 1 (Tafel 1–100) | 0 (Tafel 0–99), page: 0…9 (Tausenderbuch), rows: 10 | 2,
          start, step (W-A7 Zahlenfeld mit Schrittweite: → = + step, ↓ = + 10 · step; ohne start wie bisher) } */
    static cfg(o) { return Object.assign({ first: 1, page: 0, rows: 10, step: 1 }, o); }
    static base(o) { o = HundredChart.cfg(o); return o.start != null ? o.start : o.page * 100 + o.first; }
    static min(o) { return HundredChart.base(o); }
    static max(o) { o = HundredChart.cfg(o); return HundredChart.base(o) + (o.rows * 10 - 1) * o.step; }
    static numAt(r, c, o) { o = HundredChart.cfg(o); return r < 0 || c < 0 || c > 9 || r >= o.rows ? null : HundredChart.base(o) + (r * 10 + c) * o.step; }
    static pos(n, o) { o = HundredChart.cfg(o); const k = (n - HundredChart.base(o)) / o.step; return !Number.isInteger(k) || k < 0 || k >= o.rows * 10 ? null : { r: Math.floor(k / 10), c: k % 10 }; }
    /** Seite des Tausenderbuchs, auf der n steht */
    static pageOf(n, first) { return Math.floor((n - (first == null ? 1 : first)) / 100); }
    /** Nachbarn in der Tafel: links, rechts, oben, unten (null am Rand) */
    static neighbors(n, o) { const p = HundredChart.pos(n, o); if (!p) return null; const at = (dr, dc) => HundredChart.numAt(p.r + dr, p.c + dc, o); return { l: at(0, -1), r: at(0, 1), u: at(-1, 0), d: at(1, 0) }; }
    /** Weg aus Pfeilen ab n: Liste aller besuchten Zahlen (mit Start) oder null, wenn der Weg die Tafel verlässt */
    static walk(n, arrows, o) {
      let p = HundredChart.pos(n, o); if (!p) return null;
      const out = [n];
      for (const a of arrows) { const s = STEP[a]; if (!s) continue; p = { r: p.r + s[0], c: p.c + s[1] }; const v = HundredChart.numAt(p.r, p.c, o); if (v == null) return null; out.push(v); }
      return out;
    }
    /** kürzester Weg von a nach b: erst waagrecht, dann senkrecht */
    static route(a, b, o) { const p = HundredChart.pos(a, o), q = HundredChart.pos(b, o); if (!p || !q) return null; return (q.c >= p.c ? '→' : '←').repeat(Math.abs(q.c - p.c)) + (q.r >= p.r ? '↓' : '↑').repeat(Math.abs(q.r - p.r)); }
    /** Zahlen eines Ausschnitts, dessen Bezugsfeld [0, 0] auf n liegt – oder null, wenn er nicht ganz in die Tafel passt */
    static shapeCells(shape, n, o) {
      const p = HundredChart.pos(n, o), cells = SHAPES[shape] || shape; if (!p) return null;
      const out = cells.map(([dr, dc]) => ({ dr, dc, n: HundredChart.numAt(p.r + dr, p.c + dc, o) }));
      return out.every(x => x.n != null) ? out : null;
    }
    static digitSum(n) { return String(n).split('').reduce((s, d) => s + Number(d), 0); }
    /** Zahlendreher einer zweistelligen Zahl (47 → 74), sonst null */
    static reversed(n) { const s = String(n); return s.length === 2 && s[0] !== s[1] && s[1] !== '0' ? Number(s[1] + s[0]) : null; }

    /** options: { first, page, rows, labels:'all'|'none'|[Zahlen, die zu sehen sind], mode:'none'|'pick'|'multi'|'paint', color:1…4,
          mask:null|[Zahlen] (Ausschnitt: nur diese Felder), pages:false (Blättern im Tausenderbuch), interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ first: 1, page: 0, rows: 10, labels: 'all', mode: 'none', color: 1, mask: null, pages: false, interactive: true }, options);
      this.handlers = {};
      this.colors = {}; this.selected = []; this.locked = new Set(); this.hl = new Set(); this.path = null; this.texts = {}; this.ask = null;
      this.shown = this.o.labels === 'all' ? null : new Set(this.o.labels === 'none' ? [] : this.o.labels);
      this.animToken = 0;
      this.host = LA.h('div', { class: 'hc' });
      this.grid = LA.h('div', { class: 'hc-grid', role: 'grid' });
      this.nav = LA.h('div', { class: 'hc-nav' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.wrap = LA.h('div', { class: 'hc-wrap' }, this.grid);
      this.host.append(this.wrap, this.nav, this.live);
      container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      if (this.o.pages) this.swipe();
      this.render();
      HundredChart.last = this;
    }
    get cfg() { const c = { first: this.o.first, page: this.o.page, rows: this.o.rows }; if (this.o.start != null) Object.assign(c, { start: this.o.start, step: this.o.step || 1 }); return c; }
    visible(n) { return this.shown == null || this.shown.has(n) || this.texts[n] != null; }

    render() {
      const o = this.o, act = o.interactive && o.mode !== 'none', mask = o.mask ? new Set(o.mask) : null;
      const fa = g.document ? document.activeElement : null, fn = fa && this.grid.contains(fa) ? fa.dataset.n : null;
      let rows = [], cols = [];
      for (let r = 0; r < o.rows; r++) for (let c = 0; c < 10; c++) { const n = HundredChart.numAt(r, c, o); if (!mask || mask.has(n)) { rows.push(r); cols.push(c); } }
      const r0 = mask ? Math.min(...rows) : 0, r1 = mask ? Math.max(...rows) : o.rows - 1, c0 = mask ? Math.min(...cols) : 0, c1 = mask ? Math.max(...cols) : 9;
      this.grid.style.setProperty('--hc-cols', c1 - c0 + 1);
      this.grid.classList.toggle('hc-mask', !!mask); this.grid.classList.toggle('hc-big', o.page > 0 || HundredChart.max(o) > 100);
      const mx = HundredChart.max(o); this.grid.classList.toggle('hc-k4', mx >= 10000); this.grid.classList.toggle('hc-k5', mx >= 100000);      // W-A7: fünf- und sechsstellige Zahlen kleiner
      const cells = [];
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const n = HundredChart.numAt(r, c, o);
        if (mask && !mask.has(n)) { cells.push(LA.h('span', { class: 'hc-gap', 'aria-hidden': 'true' })); continue; }
        const sel = this.selected.includes(n), col = this.colors[n], vis = this.visible(n), text = this.texts[n] != null ? String(this.texts[n]) : vis ? LA.fmt(n) : (this.ask === n ? '?' : '');
        const cls = 'hc-cell' + (col ? ' hc-c' + col : '') + (sel ? ' is-sel' : '') + (this.locked.has(n) ? ' is-locked' : '') + (this.hl.has(n) ? ' is-hl' : '') + (vis ? '' : ' is-blank') + (this.ask === n ? ' is-ask' : '') +
          (c === 4 ? ' hc-mid' : '') + (r === 4 && o.rows === 10 ? ' hc-half' : '') + (this.path && this.path.includes(n) ? ' is-path' + (this.path[0] === n ? ' is-start' : '') + (this.path[this.path.length - 1] === n ? ' is-end' : '') : '');
        const label = vis ? LA.fmt(n) : LA.t('hc.blank', { r: r + 1, c: c + 1 });
        let el;
        if (act) {
          el = LA.h('button', { type: 'button', class: cls, 'data-n': n, 'aria-label': label + (col ? ', ' + LA.t('hc.colored') : ''), 'aria-pressed': String(sel || !!col), disabled: this.locked.has(n), text });
          el.addEventListener('click', () => this.tap(n));
        } else el = LA.h('span', { class: cls, 'data-n': n, role: 'gridcell', 'aria-label': label, text });
        if (mx >= 10000 && text.includes(LA.NNBSP)) { const [hi, lo] = text.split(LA.NNBSP); el.textContent = ''; el.classList.add('hc-two'); el.append(LA.h('span', { text: hi }), LA.h('span', { text: lo })); }      // 340 900: Tausender oben, Rest unten
        cells.push(el);
      }
      this.grid.replaceChildren(...cells);
      if (this.path && this.path.length > 1) for (let i = 0; i < this.path.length - 1; i++) {      // Pfeil im Feld zeigt zum nächsten Feld des Weges
        const a = HundredChart.pos(this.path[i], o), b = HundredChart.pos(this.path[i + 1], o), el = this.grid.querySelector('[data-n="' + this.path[i] + '"]');
        if (a && b && el) el.dataset.arrow = b.c > a.c ? '→' : b.c < a.c ? '←' : b.r > a.r ? '↓' : '↑';
      }
      if (fn != null) { const el = this.grid.querySelector('button[data-n="' + fn + '"]:not(:disabled)'); if (el) el.focus(); }
      if (o.pages) {
        const b = (cls, text, label, to) => { const x = LA.h('button', { type: 'button', class: 'hc-page ' + cls, 'aria-label': label, text, disabled: to < 0 || to > 9 }); x.addEventListener('click', () => this.setPage(to)); return x; };
        this.nav.replaceChildren(b('hc-prev', '‹', LA.t('hc.prev'), o.page - 1), LA.h('span', { class: 'hc-range', text: LA.fmt(HundredChart.min(o)) + ' – ' + LA.fmt(HundredChart.max(o)) }), b('hc-next', '›', LA.t('hc.next'), o.page + 1));
      } else this.nav.replaceChildren();
      this.host.classList.toggle('is-static', !act);
      this.live.textContent = LA.t('hc.live', { a: HundredChart.min(o), b: HundredChart.max(o), n: this.selected.length + Object.keys(this.colors).length });
    }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { page: this.o.page, colors: Object.assign({}, this.colors), selected: this.selected.slice(), shown: this.shown ? [...this.shown] : null, texts: Object.assign({}, this.texts) }; }
    setState(state) {
      this.animToken++;
      if (state.page != null) this.o.page = state.page;
      if ('colors' in state) this.colors = Object.assign({}, state.colors);
      if ('selected' in state) this.selected = (state.selected || []).slice();
      if ('shown' in state) this.shown = state.shown == null ? null : new Set(state.shown);
      if ('texts' in state) this.texts = Object.assign({}, state.texts);
      this.render(); this.emit('change', this.getValue());
      return Promise.resolve();
    }
    getValue() { return { page: this.o.page, selected: this.selected.slice().sort((a, b) => a - b), picked: this.selected.length ? this.selected[this.selected.length - 1] : null, colored: Object.keys(this.colors).map(Number).sort((a, b) => a - b), colors: Object.assign({}, this.colors) }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Felder hervorheben: Liste von Zahlen · [] oder null = aus */
    highlight(list) { this.hl = new Set(list == null || list === '' ? [] : [].concat(list)); this.render(); }
    /** Lösungsweg vorspielen. steps: {show:[n]} Zahlen einblenden · {color:[n], c:2} färben · {select:[n]} · {path:[n…]} Weg Feld für Feld · {page:p} · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.page != null) { this.o.page = st.page; this.render(); await LA.wait(250); }
          if (st.show) for (const n of st.show) { if (token !== this.animToken) return; if (this.shown) this.shown.add(n); this.render(); await LA.wait(st.ms || 120); }
          if (st.color) for (const n of st.color) { if (token !== this.animToken) return; this.colors[n] = st.c || 1; this.render(); await LA.wait(st.ms || 90); }
          if (st.select) { this.selected = st.select.slice(); this.render(); await LA.wait(200); }
          if (st.path) for (let i = 1; i <= st.path.length; i++) { if (token !== this.animToken) return; this.path = st.path.slice(0, i); this.render(); await LA.wait(st.ms || 260); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    /** Feld antippen: 'pick' wählt genau ein Feld, 'multi' mehrere, 'paint' färbt mit der aktuellen Farbe (nochmal tippen: Farbe weg) */
    tap(n) {
      const o = this.o;
      if (!o.interactive || this.locked.has(n)) return;
      if (o.mode === 'pick') this.selected = this.selected[0] === n ? [] : [n];
      else if (o.mode === 'multi') this.selected = this.selected.includes(n) ? this.selected.filter(x => x !== n) : this.selected.concat(n);
      else if (o.mode === 'paint') { if (this.colors[n] === o.color) delete this.colors[n]; else this.colors[n] = o.color; }
      this.hl.delete(n);
      this.render();
      this.emit('pick', { n, value: this.getValue() }); this.emit('change', this.getValue());
    }
    setColor(c) { this.o.color = c; }
    setMode(mode) { this.o.mode = mode; this.render(); }
    /** ganze Zeile (r) oder Spalte (c) einfärben; ist sie schon ganz gefärbt, wird die Farbe entfernt */
    paintLine(kind, i) {
      const list = []; for (let k = 0; k < (kind === 'row' ? 10 : this.o.rows); k++) list.push(kind === 'row' ? HundredChart.numAt(i, k, this.o) : HundredChart.numAt(k, i, this.o));
      const all = list.every(n => this.colors[n] === this.o.color);
      for (const n of list) { if (all) delete this.colors[n]; else this.colors[n] = this.o.color; }
      this.render(); this.emit('change', this.getValue());
    }
    clear() { this.animToken++; this.colors = {}; this.selected = []; this.hl = new Set(); this.path = null; this.locked = new Set(); this.render(); this.emit('change', this.getValue()); }
    /** Zahlen zeigen oder verstecken: 'all' | 'none' | Liste */
    setLabels(labels) { this.shown = labels === 'all' ? null : new Set(labels === 'none' ? [] : labels); this.render(); }
    reveal(list) { if (this.shown) for (const n of [].concat(list)) this.shown.add(n); this.render(); }
    /** Felder sperren (Ausschlussprinzip): gesperrte Felder sind grau und nicht antippbar */
    lock(list) { for (const n of list) this.locked.add(n); this.selected = this.selected.filter(n => !this.locked.has(n)); this.render(); this.emit('change', this.getValue()); }
    setPath(path) { this.path = path && path.length ? path.slice() : null; this.render(); }
    setText(n, text) { if (text == null || text === '') delete this.texts[n]; else this.texts[n] = text; this.render(); }
    setAsk(n) { this.ask = n; this.render(); }
    setMask(mask) { this.o.mask = mask; this.render(); }
    /** Tausenderbuch: Seite 0 (1–100) bis 9 (901–1000) */
    setPage(p) { if (p < 0 || p > 9 || p === this.o.page) return false; const dir = p > this.o.page ? 'next' : 'prev'; this.o.page = p; this.render(); this.grid.classList.remove('hc-turn-next', 'hc-turn-prev'); void this.grid.offsetWidth; this.grid.classList.add('hc-turn-' + dir); this.emit('page', { page: p }); this.emit('change', this.getValue()); return true; }
    /** Blättern per Wischen (waagrecht, mindestens 60 px und deutlich flacher als hoch) */
    swipe() {
      let s = null;
      this.wrap.addEventListener('pointerdown', e => { s = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
      const end = e => {
        if (!s || e.pointerId !== s.id) return;
        const dx = e.clientX - s.x, dy = e.clientY - s.y; s = null;
        if (Math.abs(dx) >= 60 && Math.abs(dx) > 2 * Math.abs(dy)) { this.swiped = true; setTimeout(() => { this.swiped = false; }, 0); this.setPage(this.o.page + (dx < 0 ? 1 : -1)); }
      };
      this.wrap.addEventListener('pointerup', end); this.wrap.addEventListener('pointercancel', () => { s = null; });
      this.wrap.addEventListener('click', e => { if (this.swiped) { e.stopPropagation(); e.preventDefault(); } }, true);      // Wischen färbt kein Feld
    }
  }
  HundredChart.SHAPES = SHAPES; HundredChart.STEP = STEP;
  LA.HundredChart = HundredChart;
})(typeof globalThis !== 'undefined' ? globalThis : this);
