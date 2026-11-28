/* net.js – Würfelnetze: Quadrate auf einem Karoraster, Faltprüfung durch Abrollen eines Würfels, 3D-Faltung (CSS), Spielwürfel.
   Ein Netz ist eine Liste von Feldern [x, y] (x nach rechts, y nach unten). Geprüft wird durch Simulation, nicht über eine Liste:
   Ein Würfel rollt über die Felder; jedes Feld bekommt die Würfelseite, die dort unten liegt. Sechs verschiedene Seiten = Würfelnetz.
   Würfelseiten 0 bis 5; gegenüber liegen 0–5, 1–4, 2–3 (Summe 5).
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const DIRS = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] };
  const K = c => c[0] + ',' + c[1];
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  let HEX = null, NETS = null;

  class Net {
    /* ---------- Rechnen ohne DOM ---------- */
    static get DIRS() { return DIRS; }
    static key(c) { return K(c); }
    /** Würfel kippen. o = { U oben, D unten, N hinten, S vorn, E rechts, W links } */
    static roll(o, d) {
      if (d === 'E') return { U: o.W, E: o.U, D: o.E, W: o.D, N: o.N, S: o.S };
      if (d === 'W') return { U: o.E, W: o.U, D: o.W, E: o.D, N: o.N, S: o.S };
      if (d === 'N') return { U: o.S, N: o.U, D: o.N, S: o.D, E: o.E, W: o.W };
      return { U: o.N, S: o.U, D: o.S, N: o.D, E: o.E, W: o.W };
    }
    /** nach links oben schieben und ordnen */
    static norm(cells) { const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1])); return cells.map(c => [c[0] - mx, c[1] - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); }
    static str(cells) { return Net.norm(cells).map(K).join(';'); }
    /** die acht Lagen (4 Drehungen, jeweils auch gespiegelt) */
    static variants(cells) { const out = []; let c = cells; for (let i = 0; i < 4; i++) { c = c.map(p => [-p[1], p[0]]); out.push(Net.norm(c), Net.norm(c.map(p => [-p[0], p[1]]))); } return out; }
    /** Kennung, die für alle acht Lagen gleich ist */
    static canon(cells) { return Net.variants(cells).map(v => v.map(K).join(';')).sort()[0]; }
    /** dasselbe Netz, auch gedreht oder gespiegelt? */
    static same(a, b) { return a.length === b.length && Net.canon(a) === Net.canon(b); }
    static connected(cells) { if (!cells.length) return false; const all = new Set(cells.map(K)), seen = new Set([K(cells[0])]), todo = [cells[0]]; while (todo.length) { const c = todo.pop(); for (const d of Object.values(DIRS)) { const n = [c[0] + d[0], c[1] + d[1]], k = K(n); if (all.has(k) && !seen.has(k)) { seen.add(k); todo.push(n); } } } return seen.size === all.size; }
    /** Faltung simulieren. Liefert { ok, faces:{Feld: Seite}, tree:[{cell, parent, dir, depth}], overlap:[Felder, deren Seite schon belegt ist] } */
    static fold(cells, root) {
      const all = new Map(cells.map(c => [K(c), c])), r = root && all.has(K(root)) ? root : Net.norm(cells.slice())[0] && cells.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0])[0];
      const faces = {}, tree = [], overlap = [], used = new Set();
      if (!r) return { ok: false, faces, tree, overlap };
      const todo = [{ cell: r, o: { D: 0, U: 5, N: 1, S: 4, E: 2, W: 3 }, parent: null, dir: null, depth: 0 }], seen = new Set([K(r)]);
      while (todo.length) {
        const t = todo.shift(), k = K(t.cell);
        faces[k] = t.o.D; tree.push({ cell: t.cell, parent: t.parent, dir: t.dir, depth: t.depth });
        if (used.has(t.o.D)) overlap.push(k); else used.add(t.o.D);
        for (const d of ['E', 'S', 'W', 'N']) { const n = [t.cell[0] + DIRS[d][0], t.cell[1] + DIRS[d][1]], nk = K(n); if (all.has(nk) && !seen.has(nk)) { seen.add(nk); todo.push({ cell: all.get(nk), o: Net.roll(t.o, d), parent: t.cell, dir: d, depth: t.depth + 1 }); } }
      }
      return { ok: cells.length === 6 && all.size === 6 && tree.length === 6 && !overlap.length, faces, tree, overlap };
    }
    static isNet(cells) { return Net.fold(cells).ok; }
    /** das Feld, das nach dem Falten gegenüber liegt (oder null) */
    static opposite(cells, cell) { const f = Net.fold(cells).faces, me = f[K(cell)]; const hit = cells.find(c => f[K(c)] === 5 - me); return hit || null; }
    /** die drei Paare gegenüberliegender Felder eines Netzes */
    static pairs(cells) { const f = Net.fold(cells).faces; return [0, 1, 2].map(a => [cells.find(c => f[K(c)] === a), cells.find(c => f[K(c)] === 5 - a)]); }
    static adjacent(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1; }
    /** längste gerade Reihe (waagerecht oder senkrecht) */
    static longest(cells) { const all = new Set(cells.map(K)); let best = 0; for (const c of cells) for (const d of [[1, 0], [0, 1]]) { let n = 0; while (all.has(K([c[0] + n * d[0], c[1] + n * d[1]]))) n++; best = Math.max(best, n); } return best; }
    /** enthält ein großes Quadrat aus vier Feldern? */
    static block(cells) { const all = new Set(cells.map(K)); return cells.some(c => all.has(K([c[0] + 1, c[1]])) && all.has(K([c[0], c[1] + 1])) && all.has(K([c[0] + 1, c[1] + 1]))); }
    /** alle Figuren aus sechs Quadraten (35, gedrehte und gespiegelte zählen einmal), durch Anlegen erzeugt */
    static hexominoes() {
      if (HEX) return HEX;
      let level = new Map([[Net.canon([[0, 0]]), [[0, 0]]]]);
      for (let n = 2; n <= 6; n++) { const next = new Map(); for (const cells of level.values()) { const all = new Set(cells.map(K)); for (const c of cells) for (const d of Object.values(DIRS)) { const p = [c[0] + d[0], c[1] + d[1]]; if (all.has(K(p))) continue; const grown = Net.norm(cells.concat([p])), k = Net.canon(grown); if (!next.has(k)) next.set(k, k.split(';').map(s => s.split(',').map(Number))); } } level = next; }
      return (HEX = [...level.values()]);
    }
    /** alle Würfelnetze: die Sechslinge, die die Faltprüfung bestehen */
    static nets() { return NETS || (NETS = Net.hexominoes().filter(Net.isNet)); }
    /** Feld als Bauplatz verschieben */
    static shift(cells, dx, dy) { return cells.map(c => [c[0] + dx, c[1] + dy]); }
    static size(cells) { const n = Net.norm(cells); return [Math.max(...n.map(c => c[0])) + 1, Math.max(...n.map(c => c[1])) + 1]; }

    /* ---------- Bausteine der Darstellung ---------- */
    /** Würfelaugen */
    static pips(n) { const el = LA.h('span', { class: 'nt-pips', role: 'img', 'aria-label': LA.t('nt.pips', { n }) }); for (let i = 0; i < 9; i++) el.append(LA.h('i', { class: (PIPS[n] || []).includes(i) ? 'is-on' : '' })); return el; }
    /** Inhalt eines Feldes nach Markierung: { pips, color (0–2), text } */
    static fill(el, mark) {
      if (!mark) return el;
      if (mark.color != null) { el.classList.add('nt-c' + mark.color); el.append(LA.h('span', { class: 'nt-sym', 'aria-hidden': 'true', text: ['●', '▲', '■'][mark.color] })); }
      if (mark.pips) el.append(Net.pips(mark.pips));
      if (mark.text) el.append(LA.h('span', { class: 'nt-txt', text: mark.text }));
      if (mark.hl) el.classList.add('is-hl');
      return el;
    }
    /** 3D-Faltung: verschachtelte Flächen, jede hängt an der gemeinsamen Kante ihres Vorgängers. Liefert { el, fold(on), folded, ok, destroy } */
    static scene(container, cells, marks) {
      const norm = Net.norm(cells), src = cells.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]), shift = [src[0][0] - norm[0][0], src[0][1] - norm[0][1]];
      const all = new Set(norm.map(K)), nb = c => Object.values(DIRS).filter(d => all.has(K([c[0] + d[0], c[1] + d[1]]))).length;
      const root = norm.slice().sort((a, b) => nb(b) - nb(a))[0], f = Net.fold(norm, root), [w, hh] = Net.size(norm);
      const el = LA.h('div', { class: 'nt-scene', role: 'img', 'aria-label': LA.t(f.ok ? 'nt.scene.ok' : 'nt.scene.no'), style: `--nt-w:${w};--nt-h:${hh}` }), cam = LA.h('div', { class: 'nt-cam' });
      const byKey = {};
      for (const t of f.tree) {
        const k = K(t.cell), face = LA.h('div', { class: 'nt-face' + (t.dir ? ' nt-f-' + t.dir : ' nt-root') + (f.overlap.includes(k) ? ' is-overlap' : ''), style: t.parent ? `transition-delay:${(t.depth - 1) * 0.35}s` : `left:calc(${t.cell[0]} * var(--nt-s));top:calc(${t.cell[1]} * var(--nt-s))` });
        Net.fill(face, marks && marks[K([t.cell[0] + shift[0], t.cell[1] + shift[1]])]);
        byKey[k] = face; (t.parent ? byKey[K(t.parent)] : cam).append(face);
      }
      if (marks && Object.values(marks).some(m => m && m.color != null)) el.classList.add('has-color');
      el.append(cam); container.append(el);
      const api = { el, ok: f.ok, folded: false, fold(on) { api.folded = on !== false; el.classList.toggle('is-folded', api.folded); return api; }, destroy() { el.remove(); } };
      return api;
    }
    /** Spielwürfel als 3D-Körper: zu sehen sind oben, vorn und rechts. o = { U, D, N, S, E, W } mit Augenzahlen */
    static die(container, o, small) {
      const el = LA.h('div', { class: 'nt-die' + (small ? ' nt-diesmall' : '') }), cube = LA.h('div', { class: 'nt-cube' });
      const api = { el, o: null, set(n) { api.o = n; cube.replaceChildren(...['U', 'S', 'E', 'N', 'W', 'D'].map(s => { const face = LA.h('div', { class: 'nt-dface nt-d' + s }); face.append(Net.pips(n[s])); return face; })); el.setAttribute('role', 'img'); el.setAttribute('aria-label', LA.t('nt.die', { u: n.U, s: n.S, e: n.E })); return api; }, destroy() { el.remove(); } };
      el.append(cube); container.append(el);
      return api.set(o);
    }
    /** Spielwürfel in Grundstellung (oben 1, vorn 2, rechts 3; gegenüber zusammen 7) und alle 24 Lagen */
    static get DIE() { return { U: 1, D: 6, S: 2, N: 5, E: 3, W: 4 }; }
    static dieStates() { const seen = new Map(), todo = [Net.DIE]; while (todo.length) { const o = todo.pop(), k = o.U + '' + o.S + o.E; if (seen.has(k)) continue; seen.set(k, o); for (const d of 'ENWS') todo.push(Net.roll(o, d)); } return [...seen.values()]; }

    /** options: { cells, cols, rows, edit:false (Felder legen/entfernen), pick:false (Feld antippen meldet 'pick'), max:6, fixed:[Felder, die bleiben],
          marks:{ 'x,y': { pips, color, text, hl } }, crop:false (nur den belegten Ausschnitt zeigen), small:false, interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ cells: [], cols: 6, rows: 5, edit: false, pick: false, max: 6, fixed: [], marks: {}, crop: false, small: false, interactive: true }, options);
      this.handlers = {}; this.cells = this.o.cells.map(c => c.slice()); this.marks = Object.assign({}, this.o.marks); this.hl = null; this.animToken = 0;
      this.host = LA.h('div', { class: 'nt' + (this.o.small ? ' nt-small' : '') });
      this.wrap = LA.h('div', { class: 'nt-wrap' });
      this.grid = LA.h('div', { class: 'nt-grid' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.wrap.append(this.grid); this.host.append(this.wrap, this.live); container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      this.render();
      Net.last = this;
    }
    has(x, y) { return this.cells.some(c => c[0] === x && c[1] === y); }
    render() {
      const o = this.o, act = o.interactive && (o.edit || o.pick), fixed = new Set(o.fixed.map(K));
      let x0 = 0, y0 = 0, cols = o.cols, rows = o.rows;
      if (o.crop && this.cells.length) { x0 = Math.min(...this.cells.map(c => c[0])); y0 = Math.min(...this.cells.map(c => c[1])); cols = Math.max(...this.cells.map(c => c[0])) - x0 + 1; rows = Math.max(...this.cells.map(c => c[1])) - y0 + 1; }
      this.grid.style.setProperty('--nt-cols', cols);
      this.grid.setAttribute('role', 'group'); this.grid.setAttribute('aria-label', LA.t('nt.aria', { n: this.cells.length }));
      const kids = [];
      for (let y = y0; y < y0 + rows; y++) for (let x = x0; x < x0 + cols; x++) {
        const on = this.has(x, y), k = x + ',' + y, mark = this.marks[k], tap = act && (o.edit ? !fixed.has(k) : on);
        const el = tap ? LA.h('button', { type: 'button', 'aria-label': LA.t(on ? 'nt.cell.on' : 'nt.cell.off', { r: y - y0 + 1, c: x - x0 + 1 }) + (mark && mark.pips ? ', ' + LA.t('nt.pips', { n: mark.pips }) : ''), 'aria-pressed': o.edit ? String(on) : null, onclick: () => this.tap(x, y) }) : LA.h('span', {});
        el.className = 'nt-cell' + (on ? ' is-on' : o.crop ? ' is-void' : '') + (fixed.has(k) && on ? ' is-fixed' : '') + (this.hl && this.hl.has(k) ? ' is-hl' : '');
        el.dataset.x = x; el.dataset.y = y;
        if (on) Net.fill(el, mark);
        kids.push(el);
      }
      this.grid.replaceChildren(...kids);
      this.host.classList.toggle('is-static', !act);
    }
    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { cells: this.cells.map(c => c.slice()), marks: JSON.parse(JSON.stringify(this.marks)) }; }
    setState(state) { this.animToken++; if (state.cells) this.cells = state.cells.map(c => c.slice()); if (state.marks) this.marks = Object.assign({}, state.marks); this.hl = null; this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    getValue() { return { cells: this.cells.map(c => c.slice()).sort((a, b) => a[1] - b[1] || a[0] - b[0]), count: this.cells.length, isNet: Net.isNet(this.cells), marks: JSON.parse(JSON.stringify(this.marks)) }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Felder hervorheben (Liste von [x, y]) · null = aus */
    highlight(list) { this.hl = list && list.length ? new Set(list.map(K)) : null; this.render(); }
    /** Lösung vorspielen. steps: {cells:[…]} Felder nacheinander legen · {marks:{…}} Markierungen setzen · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.cells) for (const c of st.cells) { if (token !== this.animToken) return; if (!this.has(c[0], c[1])) { this.cells.push(c.slice()); this.hl = new Set([K(c)]); this.render(); await LA.wait(st.ms || 350); } }
          if (st.marks) { Object.assign(this.marks, st.marks); this.render(); }
        }
        if (token === this.animToken) { this.hl = null; this.render(); this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    tap(x, y) {
      const o = this.o; if (!o.interactive) return;
      if (o.pick) { if (this.has(x, y)) this.emit('pick', { x, y, key: x + ',' + y }); return; }
      if (!o.edit || o.fixed.some(c => c[0] === x && c[1] === y)) return;
      const focus = this.grid.contains(document.activeElement);
      if (this.has(x, y)) this.cells = this.cells.filter(c => !(c[0] === x && c[1] === y)); else { if (this.cells.length >= o.max) { this.live.textContent = LA.t('nt.full', { n: o.max }); this.emit('full', {}); return; } this.cells.push([x, y]); }
      this.hl = null; this.render();
      if (focus) { const el = this.grid.querySelector(`[data-x="${x}"][data-y="${y}"]`); if (el) el.focus(); }
      this.live.textContent = LA.t('nt.aria', { n: this.cells.length }); this.emit('change', this.getValue());
    }
    setMarks(marks) { this.marks = Object.assign({}, marks); this.render(); }
    clear() { this.animToken++; const keep = new Set(this.o.fixed.map(K)); this.cells = this.cells.filter(c => keep.has(K(c))); this.hl = null; this.render(); this.emit('change', this.getValue()); }
  }
  LA.Net = Net;
})(typeof globalThis !== 'undefined' ? globalThis : this);
