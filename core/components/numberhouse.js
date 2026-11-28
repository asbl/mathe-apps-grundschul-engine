/* numberhouse.js – Zahlenhaus: Dach mit Hauszahl, Stockwerke mit zwei Fenstern (Zerlegungen a | b).
   Stockwerke lassen sich antippen (Auswahl) oder sortieren (ziehen oder Pfeilknöpfe).
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  class NumberHouse {
    /* ---------- Rechnen ohne DOM ---------- */
    /** alle Zerlegungen von n in zwei Teile, geordnet: [0, n], [1, n − 1], …, [n, 0] */
    static splits(n) { const out = []; for (let a = 0; a <= n; a++) out.push([a, n - a]); return out; }
    /** Schlüssel einer Zerlegung; tausch = true: 3 | 4 und 4 | 3 gelten als dieselbe Zerlegung */
    static key(a, b, tausch) { return tausch ? Math.min(a, b) + '|' + Math.max(a, b) : a + '|' + b; }
    static has(floors, a, b, tausch) { return floors.some(f => NumberHouse.key(f.a, f.b, tausch) === NumberHouse.key(a, b, tausch)); }
    /** geordnet: die linke Zahl wird von Stockwerk zu Stockwerk immer um 1 größer oder immer um 1 kleiner */
    static isSorted(floors) {
      if (floors.length < 2) return true;
      const d = floors[1].a - floors[0].a;
      return Math.abs(d) === 1 && floors.every((f, i) => i === 0 || f.a - floors[i - 1].a === d);
    }
    /** Zerlegungen von n, die im Haus noch fehlen */
    static missing(n, floors, tausch) { return NumberHouse.splits(n).filter(s => !NumberHouse.has(floors, s[0], s[1], tausch)); }
    /** Stockwerke mit falscher Summe (Indizes) */
    static wrong(n, floors) { return floors.map((f, i) => (f.a != null && f.b != null && f.a + f.b !== n ? i : -1)).filter(i => i >= 0); }

    /** options: { n, floors:[{a,b}] (null = leeres Fenster), sortable:false, select:false, interactive:true, max: höchste Zahl der Stockwerke (für die Höhe) } */
    constructor(container, options) {
      this.o = Object.assign({ n: null, floors: [], sortable: false, select: false, interactive: true }, options);
      this.handlers = {};
      this.n = this.o.n;
      this.floors = this.o.floors.map(f => Object.assign({}, f));
      this.selected = null; this.hl = null; this.marks = {};
      this.animToken = 0;
      this.host = LA.h('div', { class: 'nh' + (this.o.sortable ? ' nh-sortable' : '') });
      this.roof = LA.h('div', { class: 'nh-roof' });
      this.body = LA.h('div', { class: 'nh-body', role: 'list' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.host.append(this.roof, this.body, this.live);
      container.append(this.host);
      this.cover_ = new LA.Cover(this.body);
      this.render();
      NumberHouse.last = this;
    }

    render() {
      const act = this.o.interactive;
      const fa = g.document ? document.activeElement : null, fz = fa && this.body.contains(fa) ? fa.closest('.nh-floor') : null;
      const fk = fz ? [this.floors.indexOf(fz._floor), (String(fa.className).match(/nh-(up|down|pick)/) || [])[0]] : null;
      this.roof.innerHTML = '<svg viewBox="0 0 200 70" class="nh-roof-svg" aria-hidden="true"><path d="M100 4 196 66H4Z" fill="#c8553d" stroke="#2f3437" stroke-width="3" stroke-linejoin="round"/></svg>';
      this.roof.append(LA.h('span', { class: 'nh-n', text: this.n == null ? '?' : String(this.n) }));
      this.body.replaceChildren(...this.floors.map((f, i) => {
        const cls = 'nh-floor' + (this.selected === i ? ' is-sel' : '') + (this.hl === i ? ' is-hl' : '') + (this.marks[i] ? ' is-' + this.marks[i] : '') + (f.fresh ? ' is-new' : '');
        const win = (v, side) => LA.h('span', { class: 'nh-win nh-' + side + (v == null ? ' is-empty' : '') + (f.ask === side ? ' is-ask' : ''), text: v == null ? (f.ask === side ? '?' : '') : String(v) });
        const row = LA.h('div', { class: cls, role: 'listitem', 'data-i': i });
        row._floor = f;
        const text = LA.t('nh.floor', { a: f.a == null ? LA.t('nh.empty') : f.a, b: f.b == null ? LA.t('nh.empty') : f.b });
        if (this.o.select) {
          const b = LA.h('button', { type: 'button', class: 'nh-pick', 'aria-pressed': String(this.selected === i), 'aria-label': text, disabled: !act }, win(f.a, 'a'), win(f.b, 'b'));
          b.addEventListener('click', () => this.select(i));
          row.append(b);
        } else {
          row.setAttribute('aria-label', text);
          if (this.o.sortable) {
            const up = LA.h('button', { type: 'button', class: 'nh-move nh-up', 'aria-label': LA.t('nh.up', { a: f.a, b: f.b }), text: '▲', disabled: !act || i === 0 });
            const down = LA.h('button', { type: 'button', class: 'nh-move nh-down', 'aria-label': LA.t('nh.down', { a: f.a, b: f.b }), text: '▼', disabled: !act || i === this.floors.length - 1 });
            up.addEventListener('click', () => this.move(i, i - 1)); down.addEventListener('click', () => this.move(i, i + 1));
            const grip = LA.h('div', { class: 'nh-grip' }, win(f.a, 'a'), win(f.b, 'b'));
            if (act) grip.addEventListener('pointerdown', e => this.dragStart(e, row, f));
            row.append(up, grip, down);
          } else row.append(win(f.a, 'a'), win(f.b, 'b'));
        }
        return row;
      }));
      if (fk && fk[0] >= 0 && fk[1]) { const el = this.body.children[fk[0]] && this.body.children[fk[0]].querySelector('.' + fk[1] + ':not(:disabled)'); if (el) el.focus(); }
      this.host.classList.toggle('is-static', !act);
      this.live.textContent = LA.t('nh.live', { n: this.n == null ? '?' : this.n, floors: this.floors.map(f => (f.a == null ? '_' : f.a) + ' ' + (f.b == null ? '_' : f.b)).join(', ') });
    }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { n: this.n, floors: this.floors.map(f => ({ a: f.a, b: f.b })), selected: this.selected }; }
    setState(state) {
      this.animToken++;
      if ('n' in state) this.n = state.n;
      if (state.floors) this.floors = state.floors.map(f => Object.assign({}, f));
      this.selected = state.selected == null ? null : state.selected;
      this.marks = {};
      this.render();
      this.emit('change', this.getValue());
      return Promise.resolve();
    }
    getValue() { return { n: this.n, floors: this.floors.map(f => ({ a: f.a, b: f.b })), order: this.floors.map(f => f.a), selected: this.selected, sorted: NumberHouse.isSorted(this.floors) }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Stockwerk hervorheben (Index) · null = aus */
    highlight(i) { this.hl = i == null || i === '' ? null : i; this.render(); }
    /** Stockwerk kennzeichnen: 'ok' | 'again' | '' */
    mark(i, kind) { if (kind) this.marks[i] = kind; else delete this.marks[i]; this.render(); }
    /** Lösungsweg vorspielen. steps: {floors:[…]} (Haus ersetzen) · {add:{a,b}} (Stockwerk anbauen) · {set:{i,a,b}} · {hl:i} · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.floors) { this.floors = st.floors.map(f => Object.assign({}, f)); this.render(); await LA.wait(300); }
          if (st.add) { this.floors.push(Object.assign({ fresh: true }, st.add)); this.render(); await LA.wait(st.ms || 260); }
          if (st.set) { Object.assign(this.floors[st.set.i], { a: st.set.a, b: st.set.b, fresh: true }); this.render(); await LA.wait(st.ms || 260); }
          if ('hl' in st) { this.hl = st.hl; this.render(); await LA.wait(200); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    addFloor(a, b) { this.floors.push({ a, b, fresh: true }); this.render(); this.emit('change', this.getValue()); }
    select(i) { if (!this.o.interactive) return; this.selected = this.selected === i ? null : i; this.marks = {}; this.render(); this.emit('select', this.getValue()); this.emit('change', this.getValue()); }
    move(from, to) {
      if (!this.o.interactive || to < 0 || to >= this.floors.length || from === to) return false;
      const [f] = this.floors.splice(from, 1); this.floors.splice(to, 0, f);
      this.moves = (this.moves || 0) + 1; this.marks = {};
      this.render(); this.emit('change', this.getValue());
      return true;
    }
    /** Ziehen: das Stockwerk folgt dem Finger; über der Mitte eines Nachbarn tauschen die beiden den Platz */
    dragStart(e, row, floor) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      const y0 = e.clientY;
      let active = false;
      const el = () => [...this.body.children].find(x => x._floor === floor);
      const move = ev => {
        if (ev.pointerId !== e.pointerId) return;
        if (!active && Math.abs(ev.clientY - y0) < 6) return;
        active = true;
        const rows = [...this.body.children], i = this.floors.indexOf(floor);
        const over = rows.findIndex(r => { const b = r.getBoundingClientRect(); return ev.clientY >= b.top && ev.clientY <= b.bottom; });
        if (over >= 0 && over !== i) this.move(i, over);
        const me = el(); if (me) me.classList.add('is-drag');
      };
      const up = ev => {
        if (ev.pointerId !== e.pointerId) return;
        g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
        const me = el(); if (me) me.classList.remove('is-drag');
      };
      g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    }
  }
  LA.NumberHouse = NumberHouse;
})(typeof globalThis !== 'undefined' ? globalThis : this);
