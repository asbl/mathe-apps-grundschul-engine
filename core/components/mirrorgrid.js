/* mirrorgrid.js – Kästchengitter mit Spiegelachse. Ein Muster ist ein Feld grid[y][x] mit 0 (leer) oder einer Farbe 1 bis 3.
   Achsen: 'v' senkrecht, 'h' waagerecht, 'd' Diagonale von links oben nach rechts unten, 'e' Diagonale von rechts oben nach links unten,
   'both' senkrecht und waagerecht zugleich. Alle Achsenprüfungen werden gerechnet (nichts ist als „symmetrisch“ hinterlegt).
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const SYM = ['', '', '●', '▲'];

  class MirrorGrid {
    /* ---------- Rechnen ohne DOM ---------- */
    static empty(cols, rows) { return Array.from({ length: rows }, () => new Array(cols).fill(0)); }
    static copy(a) { return a.map(r => r.slice()); }
    static equal(a, b) { return a.length === b.length && a.every((r, y) => r.length === b[y].length && r.every((v, x) => v === b[y][x])); }
    static count(a) { return a.reduce((s, r) => s + r.filter(Boolean).length, 0); }
    /** Bild aus Zeilen mit # (gefüllt) und . (leer); Ziffern 1 bis 3 sind Farben */
    static parse(lines, color) { return lines.map(l => [...l].map(ch => (ch === '#' ? (color || 1) : ch >= '1' && ch <= '3' ? +ch : 0))); }
    /** Spiegelbild eines Feldes im ganzen Gitter (Achse durch die Mitte) */
    static cell(type, cols, rows, x, y) { return type === 'v' ? [cols - 1 - x, y] : type === 'h' ? [x, rows - 1 - y] : type === 'd' ? [y, x] : [rows - 1 - y, cols - 1 - x]; }
    /** ganzes Muster an der Achse durch die Mitte spiegeln (Diagonalen nur bei quadratischem Gitter) */
    static mirror(a, type) { const rows = a.length, cols = a[0].length, out = MirrorGrid.empty(type === 'd' || type === 'e' ? rows : cols, type === 'd' || type === 'e' ? cols : rows); for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const [mx, my] = MirrorGrid.cell(type, cols, rows, x, y); out[my][mx] = a[y][x]; } return out; }
    /** Vierteldrehung nach rechts */
    static rotate(a, k) { let q = a; for (let i = 0; i < ((((k == null ? 1 : k) % 4) + 4) % 4); i++) { const rows = q.length, cols = q[0].length, out = MirrorGrid.empty(rows, cols); for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) out[x][rows - 1 - y] = q[y][x]; q = out; } return q; }
    /** auf den belegten Ausschnitt zuschneiden */
    static crop(a) { let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1; a.forEach((r, y) => r.forEach((v, x) => { if (v) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } })); return x1 < 0 ? [[0]] : a.slice(y0, y1 + 1).map(r => r.slice(x0, x1 + 1)); }
    /** Ist das Muster im ganzen Gitter symmetrisch zur Achse durch die Mitte? */
    static symmetric(a, type) { if ((type === 'd' || type === 'e') && a.length !== a[0].length) return false; if (type === 'both') return MirrorGrid.symmetric(a, 'v') && MirrorGrid.symmetric(a, 'h'); return MirrorGrid.equal(a, MirrorGrid.mirror(a, type)); }
    /** Ist die Linie eine Spiegelachse? type 'v' (Linie bei x = pos2 / 2, gemessen in Kästchen vom linken Rand) oder 'h' (y = pos2 / 2).
        Jedes gefärbte Kästchen braucht ein gleich gefärbtes Spiegelbild im Gitter. */
    static symAbout(a, type, pos2) { const rows = a.length, cols = a[0].length; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { if (!a[y][x]) continue; const mx = type === 'v' ? pos2 - 1 - x : x, my = type === 'h' ? pos2 - 1 - y : y; if (mx < 0 || my < 0 || mx >= cols || my >= rows || a[my][mx] !== a[y][x]) return false; } return true; }
    /** alle Spiegelachsen der Figur (am belegten Ausschnitt gemessen): Teilmenge von v, h, d, e */
    static axes(a) { const c = MirrorGrid.crop(a); return MirrorGrid.count(c) ? ['v', 'h', 'd', 'e'].filter(t => MirrorGrid.symmetric(c, t)) : []; }
    /** Lage der Achse einer Figur im Gitter als pos2 (für symAbout), oder null */
    static axisPos(a, type) { const rows = a.length, cols = a[0].length; for (let p = 1; p < 2 * (type === 'v' ? cols : rows); p++) if (MirrorGrid.symAbout(a, type, p)) return p; return null; }
    /** dieselbe Figur (zugeschnitten) nach Drehen? how: 'turn' Drehungen · 'flip' Spiegelbild und dessen Drehungen */
    static relation(a, b) { const ca = MirrorGrid.crop(a), cb = MirrorGrid.crop(b), turns = [0, 1, 2, 3].map(k => MirrorGrid.rotate(ca, k)), flips = [0, 1, 2, 3].map(k => MirrorGrid.rotate(MirrorGrid.mirror(ca, 'v'), k)); return { same: MirrorGrid.equal(ca, cb), turn: turns.some(t => MirrorGrid.equal(t, cb)), flip: flips.some(t => MirrorGrid.equal(t, cb)) }; }
    /** Kennung eines Musters */
    static key(a) { return a.map(r => r.join('')).join('/'); }

    /** options: { cols, rows, cells: Muster, axis: null | { type:'v'|'h'|'d'|'e'|'both', pos2 } (ohne pos2 durch die Mitte),
          edit: 'none' | 'all' | 'left' | 'right' | 'top' | 'bottom' | 'upper' (über der Diagonale) | 'lower' | 'q' (alle außer dem Viertel links oben),
          live: false (Zauberspiegel: jedes gefärbte Kästchen erscheint sofort gespiegelt), colors: [1] wählbare Farben, palette: true,
          tools: true (Alles weg), small: false, interactive: true } */
    constructor(container, options) {
      this.o = Object.assign({ cols: 8, rows: 6, cells: null, axis: null, edit: 'none', live: false, colors: [1], palette: true, tools: true, small: false, interactive: true }, options);
      this.handlers = {}; this.animToken = 0;
      this.cells = this.o.cells ? MirrorGrid.copy(this.o.cells) : MirrorGrid.empty(this.o.cols, this.o.rows);
      this.o.rows = this.cells.length; this.o.cols = this.cells[0].length;
      this.base = MirrorGrid.copy(this.cells);                        // vorgegebene Kästchen (bleiben beim Leeren)
      this.color = this.o.colors[0]; this.hl = null;
      this.host = LA.h('div', { class: 'mg' + (this.o.small ? ' mg-small' : '') });
      this.wrap = LA.h('div', { class: 'mg-wrap' });
      this.grid = LA.h('div', { class: 'mg-grid' });
      this.svg = document.createElementNS(NS, 'svg'); this.svg.setAttribute('class', 'mg-axis'); this.svg.setAttribute('aria-hidden', 'true');
      this.bar = LA.h('div', { class: 'mg-bar' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.wrap.append(this.grid, this.svg); this.host.append(this.wrap, this.bar, this.live); container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      this.render();
      MirrorGrid.last = this;
    }
    /** darf das Kind dieses Kästchen färben? */
    can(x, y) {
      const o = this.o, e = o.edit, c = o.cols, r = o.rows;
      if (e === 'none') return false; if (e === 'all') return true;
      if (e === 'left') return x < c / 2; if (e === 'right') return x >= c / 2; if (e === 'top') return y < r / 2; if (e === 'bottom') return y >= r / 2;
      if (e === 'upper') return x > y; if (e === 'lower') return x < y; if (e === 'q') return !(x < c / 2 && y < r / 2);
      return false;
    }
    render() {
      const o = this.o, act = o.interactive && o.edit !== 'none', kids = [];
      this.grid.style.setProperty('--mg-cols', o.cols);
      this.grid.setAttribute('role', 'group'); this.grid.setAttribute('aria-label', LA.t('mg.aria', { c: o.cols, r: o.rows, n: MirrorGrid.count(this.cells) }));
      const focus = act && this.grid.contains(document.activeElement) ? document.activeElement.dataset : null;
      for (let y = 0; y < o.rows; y++) for (let x = 0; x < o.cols; x++) {
        const v = this.cells[y][x], tap = act && this.can(x, y);
        const el = tap ? LA.h('button', { type: 'button', 'aria-label': LA.t(v ? 'mg.cell.on' : 'mg.cell.off', { r: y + 1, c: x + 1, f: v ? LA.t('mg.color.' + v) : '' }), 'aria-pressed': String(!!v), onclick: () => this.tap(x, y) }) : LA.h('span', {});
        el.className = 'mg-cell' + (v ? ' is-on mg-c' + v : '') + (tap ? '' : ' is-fixed') + (this.hl && this.hl.has(x + ',' + y) ? ' is-hl' : '');
        el.dataset.x = x; el.dataset.y = y;
        if (v && SYM[v]) el.append(LA.h('span', { class: 'mg-sym', 'aria-hidden': 'true', text: SYM[v] }));
        kids.push(el);
      }
      this.grid.replaceChildren(...kids);
      if (focus && focus.x != null) { const el = this.grid.querySelector(`button[data-x="${focus.x}"][data-y="${focus.y}"]`); if (el) el.focus({ preventScroll: true }); }
      // Achse
      const a = o.axis, c = o.cols, r = o.rows; let s = '';
      const line = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
      if (a) { const p = a.pos2 != null ? a.pos2 / 2 : null; if (a.type === 'v' || a.type === 'both') s += line(p != null && a.type === 'v' ? p : c / 2, -0.15, p != null && a.type === 'v' ? p : c / 2, r + 0.15); if (a.type === 'h' || a.type === 'both') s += line(-0.15, p != null && a.type === 'h' ? p : r / 2, c + 0.15, p != null && a.type === 'h' ? p : r / 2); if (a.type === 'd') s += line(-0.1, -0.1, c + 0.1, r + 0.1); if (a.type === 'e') s += line(c + 0.1, -0.1, -0.1, r + 0.1); }
      this.svg.setAttribute('viewBox', `0 0 ${c} ${r}`); this.svg.innerHTML = s;
      // Farben und Knöpfe
      const parts = [];
      if (act && o.palette && o.colors.length > 1) parts.push(LA.h('div', { class: 'mg-colors', role: 'group', 'aria-label': LA.t('mg.color') }, o.colors.map(col => LA.h('button', { type: 'button', class: 'mg-color mg-c' + col, 'aria-label': LA.t('mg.color.' + col), 'aria-pressed': String(col === this.color), onclick: () => { this.color = col; this.render(); } }, SYM[col] ? LA.h('span', { 'aria-hidden': 'true', text: SYM[col] }) : null))));
      if (act && o.tools) parts.push(LA.h('button', { type: 'button', class: 'btn mg-btn mg-clear', text: LA.t('mg.clear'), onclick: () => this.clear() }));
      this.bar.replaceChildren(...parts); this.bar.hidden = !parts.length;
      this.host.classList.toggle('is-static', !act);
    }
    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { cells: MirrorGrid.copy(this.cells), color: this.color, axis: this.o.axis ? Object.assign({}, this.o.axis) : null }; }
    setState(state) { this.animToken++; if (state.cells) this.cells = MirrorGrid.copy(state.cells); if (state.color) this.color = state.color; if ('axis' in state) this.o.axis = state.axis; this.hl = null; this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    getValue() { return { cells: MirrorGrid.copy(this.cells), count: MirrorGrid.count(this.cells), axis: this.o.axis ? Object.assign({}, this.o.axis) : null }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Kästchen hervorheben (Liste von [x, y]) · null = aus */
    highlight(list) { this.hl = list && list.length ? new Set(list.map(c => c[0] + ',' + c[1])) : null; this.render(); }
    /** Lösung vorspielen. steps: {cells: Muster} fehlende Kästchen nacheinander färben · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.cells) { const goal = st.cells; for (let y = 0; y < goal.length; y++) for (let x = 0; x < goal[y].length; x++) if (this.cells[y][x] !== goal[y][x]) { if (token !== this.animToken) return; this.cells[y][x] = goal[y][x]; this.hl = new Set([x + ',' + y]); this.render(); await LA.wait(st.ms || 140); } }
        }
        if (token === this.animToken) { this.hl = null; this.render(); this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    /** Kästchen antippen: färben; dieselbe Farbe noch einmal löscht */
    tap(x, y) {
      const o = this.o; if (!o.interactive || !this.can(x, y)) return;
      const v = this.cells[y][x] === this.color ? 0 : this.color;
      this.cells[y][x] = v;
      if (o.live && o.axis) for (const [mx, my] of this.images(x, y)) this.cells[my][mx] = v;
      this.hl = null; this.render();
      this.live.textContent = LA.t(v ? 'mg.cell.on' : 'mg.cell.off', { r: y + 1, c: x + 1, f: v ? LA.t('mg.color.' + v) : '' });
      this.emit('change', this.getValue()); this.emit('paint', { x, y, color: v });
    }
    /** Spiegelbilder eines Kästchens an der eingestellten Achse (bei zwei Achsen drei Bilder) */
    images(x, y) { const o = this.o, t = o.axis.type, c = o.cols, r = o.rows; if (t === 'both') return [[c - 1 - x, y], [x, r - 1 - y], [c - 1 - x, r - 1 - y]]; return [MirrorGrid.cell(t, c, r, x, y)]; }
    setAxis(axis) { this.o.axis = axis; this.render(); this.emit('axis', axis); }
    /** eigene Kästchen löschen (vorgegebene bleiben; im Zauberspiegel wird alles leer) */
    clear() { this.animToken++; this.cells = this.cells.map((row, y) => row.map((v, x) => (this.o.live || this.can(x, y) ? 0 : this.base[y][x]))); this.hl = null; this.render(); this.emit('change', this.getValue()); }
  }
  LA.MirrorGrid = MirrorGrid;
})(typeof globalThis !== 'undefined' ? globalThis : this);
