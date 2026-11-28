/* multable.js – Einmaleins-Tafel 10 × 10 mit Kopfzeile und Kopfspalte (1 bis 10). Felder zeigen das Ergebnis oder sind leer,
   lassen sich antippen (ein Feld oder mehrere) und in Stufen färben (Sammelbild: hell = geübt, kräftig = sicher).
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  class MulTable {
    /* ---------- Rechnen ohne DOM ---------- */
    static key(r, c) { return r + ':' + c; }
    static parse(key) { const p = String(key).split(':').map(Number); return { r: p[0], c: p[1] }; }
    /** alle Felder (Schlüssel) mit dem Ergebnis p */
    static cellsFor(p) { const out = []; for (let r = 1; r <= 10; r++) for (let c = 1; c <= 10; c++) if (r * c === p) out.push(MulTable.key(r, c)); return out; }
    /** Tauschfeld: 6 · 7 ↔ 7 · 6 */
    static mirror(key) { const k = MulTable.parse(key); return MulTable.key(k.c, k.r); }
    static sort(keys) { return keys.slice().sort((a, b) => { const x = MulTable.parse(a), y = MulTable.parse(b); return x.r - y.r || x.c - y.c; }); }

    /** options: { mode:'none'|'pick'|'multi', shown:'all'|'none'|[Schlüssel] (Felder mit sichtbarem Ergebnis), levels:{Schlüssel: 1|2|3} (Färbung), interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ mode: 'none', shown: 'all', levels: {}, interactive: true }, options);
      this.handlers = {};
      this.shown = this.o.shown === 'all' ? null : new Set(this.o.shown === 'none' ? [] : this.o.shown);
      this.levels = Object.assign({}, this.o.levels); this.selected = []; this.hl = new Set(); this.marks = {};
      this.animToken = 0;
      this.host = LA.h('div', { class: 'mt' });
      this.grid = LA.h('div', { class: 'mt-grid', role: 'grid' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.wrap = LA.h('div', { class: 'mt-wrap' }, this.grid);
      this.host.append(this.wrap, this.live);
      container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      this.render();
      MulTable.last = this;
    }

    render() {
      const o = this.o, act = o.interactive && o.mode !== 'none';
      const fa = g.document ? document.activeElement : null, fk = fa && this.grid.contains(fa) ? fa.dataset.k : null;
      const cells = [LA.h('span', { class: 'mt-head mt-corner', 'aria-hidden': 'true', text: '·' })];
      for (let c = 1; c <= 10; c++) cells.push(LA.h('span', { class: 'mt-head', role: 'columnheader', text: String(c) }));
      for (let r = 1; r <= 10; r++) {
        cells.push(LA.h('span', { class: 'mt-head', role: 'rowheader', text: String(r) }));
        for (let c = 1; c <= 10; c++) {
          const k = MulTable.key(r, c), vis = this.shown == null || this.shown.has(k), sel = this.selected.includes(k), lv = this.levels[k];
          const cls = 'mt-cell' + (lv ? ' mt-l' + lv : '') + (sel ? ' is-sel' : '') + (this.hl.has(k) ? ' is-hl' : '') + (this.marks[k] ? ' is-' + this.marks[k] : '') + (vis ? '' : ' is-blank') + (r === c ? ' mt-diag' : '');
          const label = LA.t('mt.cell', { r, c }) + (vis ? ' = ' + r * c : '');
          let el;
          if (act) { el = LA.h('button', { type: 'button', class: cls, 'data-k': k, 'aria-label': label, 'aria-pressed': String(sel), text: vis ? String(r * c) : '' }); el.addEventListener('click', () => this.tap(k)); }
          else el = LA.h('span', { class: cls, 'data-k': k, role: 'gridcell', 'aria-label': label, text: vis ? String(r * c) : '' });
          cells.push(el);
        }
      }
      this.grid.replaceChildren(...cells);
      if (fk) { const el = this.grid.querySelector('button[data-k="' + fk + '"]'); if (el) el.focus(); }
      this.host.classList.toggle('is-static', !act);
      this.live.textContent = LA.t('mt.live', { n: this.selected.length });
    }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { selected: this.selected.slice(), shown: this.shown ? [...this.shown] : null, levels: Object.assign({}, this.levels) }; }
    setState(state) {
      this.animToken++;
      if ('selected' in state) this.selected = (state.selected || []).slice();
      if ('shown' in state) this.shown = state.shown == null ? null : new Set(state.shown);
      if ('levels' in state) this.levels = Object.assign({}, state.levels);
      this.marks = {};
      this.render(); this.emit('change', this.getValue());
      return Promise.resolve();
    }
    getValue() { return { selected: MulTable.sort(this.selected), picked: this.selected.length ? this.selected[this.selected.length - 1] : null }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Felder hervorheben: Liste von Schlüsseln · [] oder null = aus */
    highlight(keys) { this.hl = new Set(keys == null || keys === '' ? [] : [].concat(keys)); this.render(); }
    /** Feld kennzeichnen: 'ok' | 'again' | '' */
    mark(key, kind) { if (kind) this.marks[key] = kind; else delete this.marks[key]; this.render(); }
    /** Lösungsweg vorspielen. steps: {show:[Schlüssel]} Ergebnisse einblenden · {select:[Schlüssel]} · {hl:[Schlüssel]} · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.show) for (const k of st.show) { if (token !== this.animToken) return; if (this.shown) this.shown.add(k); this.render(); await LA.wait(st.ms || 160); }
          if (st.select) { this.selected = st.select.slice(); this.render(); await LA.wait(200); }
          if (st.hl) { this.hl = new Set(st.hl); this.render(); await LA.wait(200); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    /** Feld antippen: 'pick' wählt genau ein Feld, 'multi' mehrere */
    tap(k) {
      const o = this.o;
      if (!o.interactive || o.mode === 'none') return;
      if (o.mode === 'pick') this.selected = this.selected[0] === k ? [] : [k];
      else this.selected = this.selected.includes(k) ? this.selected.filter(x => x !== k) : this.selected.concat(k);
      this.marks = {}; this.hl.delete(k);
      this.render();
      this.emit('pick', { key: k, value: this.getValue() }); this.emit('change', this.getValue());
    }
    reveal(keys) { if (this.shown) for (const k of [].concat(keys)) this.shown.add(k); this.render(); }
    setLevels(levels) { this.levels = Object.assign({}, levels); this.render(); }
    clear() { this.animToken++; this.selected = []; this.hl = new Set(); this.marks = {}; this.render(); this.emit('change', this.getValue()); }
  }
  LA.MulTable = MulTable;
})(typeof globalThis !== 'undefined' ? globalThis : this);
