/* money.js – Rechengeld: Münzen (1 ct bis 2 €) und Scheine (5 € bis 100 €) schematisch, ohne Motive echter Banknoten.
   Theke (gelegtes Geld) und Geldbörse (Vorrat: ein Knopf je Wert). Antippen in der Börse legt ein Stück auf die Theke,
   Antippen auf der Theke nimmt es zurück – oder tauscht es im Tauschmodus in kleinere Stücke.
   Alle Beträge sind ganze Cent (keine Gleitkommazahlen).
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const DENOMS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
  /** in kleinere Stücke tauschen: 2 € → 1 € + 1 €, 50 ct → 20 + 20 + 10 … */
  const SPLIT = { 2: [1, 1], 5: [2, 2, 1], 10: [5, 5], 20: [10, 10], 50: [20, 20, 10], 100: [50, 50], 200: [100, 100], 500: [200, 200, 100], 1000: [500, 500], 2000: [1000, 1000], 5000: [2000, 2000, 1000], 10000: [5000, 5000] };

  class Money {
    /* ---------- Rechnen ohne DOM (alles in Cent) ---------- */
    static get DENOMS() { return DENOMS.slice(); }
    /** Betrag als Text mit Komma und zwei Nachkommastellen: 305 → „3,05 €“ (ohne Gleitkomma) */
    static fmt(c) { const n = Math.abs(Math.round(c)), e = Math.floor(n / 100), r = n % 100; return (c < 0 ? '−' : '') + e + ',' + (r < 10 ? '0' : '') + r + ' €'; }
    /** kurze Form je nach Größe: 45 → „45 ct“, 700 → „7 €“, 345 → „3,45 €“ */
    static short(c) { return c < 100 ? c + ' ct' : c % 100 === 0 ? c / 100 + ' €' : Money.fmt(c); }
    /** Beschriftung eines Stücks */
    static label(d) { return d < 100 ? d + ' ct' : d / 100 + ' €'; }
    static isNote(d) { return d >= 500; }
    static sum(list) { return list.reduce((a, b) => a + b, 0); }
    /** Betrag mit möglichst wenigen Stücken (größte zuerst; im Euro-System immer die kleinste Anzahl) */
    static fewest(c, denoms) { const ds = (denoms || DENOMS).slice().sort((a, b) => b - a), out = []; let rest = c; for (const d of ds) while (rest >= d) { out.push(d); rest -= d; } return rest === 0 ? out : null; }
    static split(d) { return SPLIT[d] ? SPLIT[d].slice() : null; }
    /** Anzahl der Möglichkeiten, einen Betrag nur mit den Werten ds zu legen (Reihenfolge egal) */
    static ways(c, ds) { const w = new Array(c + 1).fill(0); w[0] = 1; for (const d of ds) for (let x = d; x <= c; x++) w[x] += w[x - d]; return w[c]; }
    /** alle Möglichkeiten als Anzahlen je Wert: ways(50, [10, 20]) → [[5, 0], [3, 1], [1, 2]] */
    static allWays(c, ds) { const out = [], rec = (i, rest, acc) => { if (i === ds.length) { if (rest === 0) out.push(acc.slice()); return; } for (let k = Math.floor(rest / ds[i]); k >= 0; k--) { acc.push(k); rec(i + 1, rest - k * ds[i], acc); acc.pop(); } }; rec(0, c, []); return out; }

    /** options: { tray:[Stücke in Cent], purse:[Werte, die die Börse anbietet] | null, max: höchstens so viele Stücke auf der Theke,
          exchange:false (Tauschknopf zeigen), bundle:false (Bündelknopf zeigen), fixed:false (Stücke auf der Theke lassen sich nicht wegnehmen), interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ tray: [], purse: null, max: 24, exchange: false, bundle: false, fixed: false, interactive: true }, options);
      this.handlers = {};
      this.tray = this.o.tray.slice(); this.mode = 'take'; this.hl = null;
      this.animToken = 0;
      this.host = LA.h('div', { class: 'mo' });
      this.trayEl = LA.h('div', { class: 'mo-tray' });
      this.tools = LA.h('div', { class: 'mo-tools' });
      this.purseEl = LA.h('div', { class: 'mo-purse', role: 'group', 'aria-label': LA.t('mo.purse') });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.wrap = LA.h('div', { class: 'mo-wrap' }, this.trayEl);
      this.host.append(this.wrap, this.tools, this.purseEl, this.live);
      container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      this.render();
      Money.last = this;
    }
    /** ein Stück zeichnen (Münze rund, Schein rechteckig) */
    static piece(d, tag, attrs) {
      const kind = d >= 500 ? 'note' : d >= 100 ? 'euro' : d >= 10 ? 'gold' : 'copper';
      const el = LA.h(tag || 'span', Object.assign({ class: 'mo-piece mo-' + kind + ' mo-v' + d }, attrs), LA.h('span', { class: 'mo-val', text: d < 100 ? String(d) : String(d / 100) }), LA.h('span', { class: 'mo-unit', text: d < 100 ? 'ct' : '€' }));
      return el;
    }

    render() {
      const o = this.o, act = o.interactive, sorted = this.tray.map((d, i) => ({ d, i })).sort((a, b) => b.d - a.d || a.i - b.i);
      this.trayEl.setAttribute('role', 'group'); this.trayEl.setAttribute('aria-label', LA.t('mo.tray', { n: this.tray.length }));
      const canTap = act && (!o.fixed || this.mode === 'swap');
      this.trayEl.replaceChildren(...sorted.map(p => {
        const lab = Money.label(p.d);
        const el = canTap ? Money.piece(p.d, 'button', { type: 'button', 'aria-label': LA.t(this.mode === 'swap' ? 'mo.swapit' : 'mo.takeit', { v: lab }) }) : Money.piece(p.d, 'span', { role: 'img', 'aria-label': lab });
        if (canTap) { el.addEventListener('click', () => (this.mode === 'swap' ? this.swap(p.i) : this.remove(p.i))); if (this.mode === 'swap' && !SPLIT[p.d]) el.disabled = true; }
        if (this.hl && this.hl.has(p.i)) el.classList.add('is-hl');
        return el;
      }));
      this.trayEl.classList.toggle('is-empty', !this.tray.length);
      const tools = [];
      if (act && o.exchange) tools.push(LA.h('button', { type: 'button', class: 'btn mo-tool mo-swap', 'aria-pressed': String(this.mode === 'swap'), text: LA.t('mo.swap'), onclick: () => { this.mode = this.mode === 'swap' ? 'take' : 'swap'; this.render(); } }));
      if (act && o.bundle) tools.push(LA.h('button', { type: 'button', class: 'btn mo-tool mo-bundle', text: LA.t('mo.bundle'), onclick: () => this.bundle() }));
      if (act && (o.purse || o.exchange) && !o.fixed) tools.push(LA.h('button', { type: 'button', class: 'btn mo-tool mo-clear', text: LA.t('mo.clear'), onclick: () => this.clear() }));
      this.tools.replaceChildren(...tools); this.tools.hidden = !tools.length;
      const purse = act && o.purse ? o.purse.slice().sort((a, b) => a - b) : [];
      this.purseEl.replaceChildren(...purse.map(d => { const b = Money.piece(d, 'button', { type: 'button', 'aria-label': LA.t('mo.addit', { v: Money.label(d) }) }); b.disabled = this.tray.length >= o.max; b.addEventListener('click', () => this.add(d)); return b; }));
      this.purseEl.hidden = !purse.length;
      this.host.classList.toggle('is-static', !act);
      this.host.classList.toggle('is-swap', this.mode === 'swap');
    }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { tray: this.tray.slice(), mode: this.mode }; }
    setState(state) { this.animToken++; if (state.tray) this.tray = state.tray.slice(); if (state.mode) this.mode = state.mode; this.hl = null; this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    getValue() { return { pieces: this.tray.slice().sort((a, b) => b - a), total: Money.sum(this.tray), count: this.tray.length }; }
    setInteractive(on) { this.o.interactive = !!on; if (!on) this.mode = 'take'; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Stücke auf der Theke hervorheben (Liste von Plätzen in der Legereihenfolge) · null = aus */
    highlight(list) { this.hl = list && list.length ? new Set(list) : null; this.render(); }
    /** Lösungsweg vorspielen. steps: {add:[Werte]} nacheinander legen · {clear:true} · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.clear) { this.tray = []; this.render(); }
          if (st.add) for (const d of st.add) { if (token !== this.animToken) return; this.tray.push(d); this.render(); this.live.textContent = Money.label(d); await LA.wait(st.ms || 260); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    changed(kind) { this.hl = null; this.render(); this.live.textContent = LA.t('mo.live', { n: this.tray.length }); this.emit('change', this.getValue()); this.emit('gesture', { kind }); }
    add(d) { if (!this.o.interactive || this.tray.length >= this.o.max) return false; this.tray.push(d); this.changed('add'); return true; }
    remove(i) { if (!this.o.interactive || this.o.fixed || i < 0 || i >= this.tray.length) return false; this.tray.splice(i, 1); this.changed('remove'); return true; }
    /** ein Stück in kleinere tauschen (der Betrag bleibt gleich) */
    swap(i) { const d = this.tray[i], s = SPLIT[d]; if (!this.o.interactive || !s || this.tray.length - 1 + s.length > this.o.max) return false; this.tray.splice(i, 1, ...s); this.changed('swap'); return true; }
    /** bündeln: denselben Betrag mit möglichst wenigen Stücken legen */
    bundle() { if (!this.o.interactive) return false; const f = Money.fewest(Money.sum(this.tray), this.o.purse || undefined); if (!f) return false; this.tray = f; this.changed('bundle'); return true; }
    clear() { this.animToken++; if (this.o.fixed) return; this.tray = []; this.mode = 'take'; this.changed('clear'); }
  }
  LA.Money = Money;
})(typeof globalThis !== 'undefined' ? globalThis : this);
