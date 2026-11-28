/* towers.js – Steckwürfeltürme zum Vergleichen: mehrere Türme nebeneinander, jeder aus gleich großen Würfeln; nach je fünf Würfeln
   ist eine Kerbe (Fünferstruktur). Türme stehen aufrecht ('up') oder liegen als Reihen untereinander ('row', dann auch versetzt).
   Bauen: „+“ setzt einen Würfel auf, „−“ nimmt den obersten weg; der oberste Würfel lässt sich auch direkt antippen (wegnehmen).
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  class Towers {
    /** Vergleich zweier Anzahlen als Zeichen */
    static sign(a, b) { return a < b ? '<' : a > b ? '>' : '='; }
    /** options: { heights:[…], colors:[0–3 je Turm], names:[Beschriftung je Turm], max:10, edit:[true/false je Turm] | false,
          layout:'up'|'row', offset:[Versatz je Turm in Würfeln, nur 'row'], small:false, interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ heights: [0, 0], colors: [0, 1], names: null, max: 10, edit: false, layout: 'up', offset: null, small: false, interactive: true }, options);
      this.handlers = {}; this.animToken = 0; this.h = this.o.heights.slice(); this.hl = null;
      this.host = LA.h('div', { class: 'tw tw-' + this.o.layout + (this.o.small ? ' tw-small' : '') });
      this.wrap = LA.h('div', { class: 'tw-wrap' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.host.append(this.wrap, this.live); container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      this.render();
      Towers.last = this;
    }
    canEdit(i) { const e = this.o.edit; return this.o.interactive && !!(Array.isArray(e) ? e[i] : e); }
    name(i) { return this.o.names ? this.o.names[i] : LA.t('tw.tower', { i: i + 1 }); }
    render() {
      const o = this.o, h = LA.h;
      this.wrap.style.setProperty('--tw-max', String(o.max));
      this.wrap.replaceChildren(...this.h.map((n, i) => {
        const ed = this.canEdit(i), cubes = [];
        for (let k = 0; k < n; k++) {
          const top = k === n - 1, cls = 'tw-cube tw-c' + (o.colors[i] % 4) + (k % 5 === 4 && !top ? ' tw-five' : '') + (this.hl && this.hl.has(i + ':' + k) ? ' is-hl' : '');
          // der oberste Würfel ist ein Knopf mit mindestens 48 px Tippfläche (der Würfel selbst bleibt so groß wie die anderen)
          cubes.push(ed && top ? h('button', { type: 'button', class: 'tw-top', 'aria-label': LA.t('tw.take', { name: this.name(i) }), onclick: () => this.remove(i) }, h('span', { class: cls })) : h('span', { class: cls }));
        }
        const stack = h('div', { class: 'tw-stack', role: 'img', 'aria-label': LA.t('tw.aria', { name: this.name(i), n }), style: o.layout === 'row' && o.offset ? 'margin-left:calc(' + (o.offset[i] || 0) + ' * var(--tw-s))' : null }, cubes);
        const tools = ed ? h('div', { class: 'tw-tools' }, h('button', { type: 'button', class: 'btn tw-btn tw-minus', 'aria-label': LA.t('tw.take', { name: this.name(i) }), text: '−', disabled: n <= 0, onclick: () => this.remove(i) }), h('button', { type: 'button', class: 'btn tw-btn tw-plus', 'aria-label': LA.t('tw.add', { name: this.name(i) }), text: '+', disabled: n >= o.max, onclick: () => this.add(i) })) : null;
        return h('div', { class: 'tw-col', 'data-i': i }, stack, o.names ? h('div', { class: 'tw-name', text: o.names[i] }) : null, tools);
      }));
      this.host.classList.toggle('is-static', !this.h.some((_, i) => this.canEdit(i)));
    }
    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { heights: this.h.slice() }; }
    setState(state) { this.animToken++; if (state.heights) this.h = state.heights.slice(); this.hl = null; this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    getValue() { return { heights: this.h.slice(), sign: this.h.length === 2 ? Towers.sign(this.h[0], this.h[1]) : null }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Würfel hervorheben: Liste von [Turm, Würfel von unten ab 0] · null = aus */
    highlight(list) { this.hl = list && list.length ? new Set(list.map(c => c[0] + ':' + c[1])) : null; this.render(); }
    /** Lösung vorspielen. steps: {heights:[…]} Würfel für Würfel angleichen · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.heights) for (let i = 0; i < st.heights.length; i++) while (this.h[i] !== st.heights[i]) { if (token !== this.animToken) return; this.h[i] += this.h[i] < st.heights[i] ? 1 : -1; this.render(); await LA.wait(st.ms || 260); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }
    /* ----- Handlungen ----- */
    changed(i) { this.hl = null; this.render(); this.live.textContent = LA.t('tw.aria', { name: this.name(i), n: this.h[i] }); this.emit('change', this.getValue()); }
    add(i) { if (!this.canEdit(i) || this.h[i] >= this.o.max) return false; this.h[i]++; this.changed(i); const b = this.wrap.querySelector(`.tw-col[data-i="${i}"] .tw-plus`); if (b && !b.disabled) b.focus({ preventScroll: true }); return true; }
    remove(i) { if (!this.canEdit(i) || this.h[i] <= 0) return false; this.h[i]--; this.changed(i); return true; }
  }
  LA.Towers = Towers;
})(typeof globalThis !== 'undefined' ? globalThis : this);
