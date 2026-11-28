/* chart.js – Säulen- und Kästchendiagramm mit Achsenskalierung (1er-, 2er-, 5er-, 10er-Schritte) und Strichliste mit Fünferbündeln.
   Die Säulenhöhen lassen sich einstellen (Antippen oder Ziehen in der Spalte, dazu Knöpfe „weniger“/„mehr“ je Säule).
   Für Zufallsserien (G2) gibt es setValues() als schnellen Weg ohne Neuaufbau.
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const STEPS = [1, 2, 5, 10];

  class Chart {
    static get STEPS() { return STEPS.slice(); }
    /** Beschriftung der Achse: ticks(5, 4) → [0, 5, 10, 15, 20] */
    static ticks(step, rows) { return Array.from({ length: rows + 1 }, (_, i) => i * step); }
    /** kleinster Schritt, bei dem der größte Wert auf eine Achse mit rows Zeilen passt */
    static bestStep(maxValue, rows, steps) { for (const s of steps || STEPS) if (Math.ceil(maxValue / s) <= rows) return s; return (steps || STEPS).slice(-1)[0] * Math.ceil(maxValue / ((steps || STEPS).slice(-1)[0] * rows)); }
    /** Zeilen, die der größte Wert bei diesem Schritt braucht */
    static rowsFor(maxValue, step) { return Math.max(1, Math.ceil(maxValue / step)); }
    /** Strichliste: n → { bundles: volle Fünferbündel, rest: einzelne Striche } */
    static bundles(n) { return { bundles: Math.floor(n / 5), rest: n % 5 }; }
    /** Strichliste zeichnen (der 5. Strich liegt quer über den vier anderen) */
    static tally(n, opts) {
      const o = Object.assign({ h: 30 }, opts), b = Chart.bundles(n), H = o.h, gw = H * 1.25, sw = H * 0.26; let x = 3, s = '';
      for (let i = 0; i < b.bundles; i++) { for (let k = 0; k < 4; k++) s += `<line x1="${(x + k * sw).toFixed(1)}" y1="3" x2="${(x + k * sw).toFixed(1)}" y2="${H - 3}"/>`; s += `<line class="ch-cross" x1="${(x - sw * 0.5).toFixed(1)}" y1="${(H * 0.72).toFixed(1)}" x2="${(x + 3.5 * sw).toFixed(1)}" y2="${(H * 0.28).toFixed(1)}"/>`; x += gw + sw * 0.6; }
      for (let k = 0; k < b.rest; k++) s += `<line x1="${(x + k * sw).toFixed(1)}" y1="3" x2="${(x + k * sw).toFixed(1)}" y2="${H - 3}"/>`;
      const W = Math.max(H * 0.5, x + Math.max(0, b.rest - 1) * sw + 5), el = LA.h('span', { class: 'ch-tally', role: 'img', 'aria-label': LA.t('ch.tally', { n, b: b.bundles, r: b.rest }), 'data-n': String(n) });
      el.innerHTML = `<svg viewBox="0 0 ${W.toFixed(1)} ${H}" width="${W.toFixed(1)}" height="${H}" aria-hidden="true">${s}</svg>`; return el;
    }

    /** options: { cats:[{name, color}], values:[…], step:1, rows: Zeilen der Achse (sonst passend), box:false (Kästchendiagramm), edit:false (Säulen einstellbar),
          snap: kleinste Änderung beim Einstellen (sonst step), title, mini:false (klein, ohne Knöpfe), short:false (Namen auf zwei Buchstaben kürzen), interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ cats: [], values: null, step: 1, rows: 0, box: false, edit: false, snap: 0, title: '', mini: false, interactive: true }, options);
      this.handlers = {}; this.animToken = 0; this.hl = -1; this.wrong = -1;
      this.values = (this.o.values || this.o.cats.map(() => 0)).slice();
      this.host = LA.h('div', { class: 'ch' + (this.o.mini ? ' ch-mini' : '') + (this.o.box ? ' ch-box' : '') + (this.o.edit ? ' ch-edit' : '') });
      this.wrap = LA.h('div', { class: 'ch-wrap' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.host.append(this.wrap, this.live); container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      this.render();
      Chart.last = this;
    }
    get rows() { return this.o.rows || Chart.rowsFor(Math.max(1, ...this.values), this.o.step); }
    get max() { return this.rows * this.o.step; }
    render() {
      const o = this.o, rows = this.rows, act = o.interactive && o.edit;
      this.host.style.setProperty('--ch-rows', String(rows));
      const axis = LA.h('div', { class: 'ch-axis', 'aria-hidden': 'true' }, Chart.ticks(o.step, rows).map((v, i) => LA.h('span', { class: 'ch-tick', style: 'bottom:calc(' + i + ' * var(--ch-r))', text: String(v) })));
      this.bars = [];
      const cols = o.cats.map((c, i) => {
        const bar = LA.h('div', { class: 'ch-bar', style: 'background-color:' + (c.color || '#2f7fd0') }), col = LA.h('div', { class: 'ch-col' + (i === this.hl ? ' is-hl' : '') + (i === this.wrong ? ' is-wrong' : ''), 'data-i': String(i), role: 'img' }, bar);
        this.bars.push({ bar, col });
        if (act) { const set = e => { const r = col.getBoundingClientRect(), snap = o.snap || o.step, v = Math.max(0, Math.min(this.max, Math.round((r.bottom - e.clientY) / r.height * this.max / snap) * snap)); this.setValue(i, v); }; let down = false; col.addEventListener('pointerdown', e => { down = true; try { col.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } set(e); e.preventDefault(); }); col.addEventListener('pointermove', e => { if (down) set(e); }); const up = () => { down = false; }; col.addEventListener('pointerup', up); col.addEventListener('pointercancel', up); }
        return col;
      });
      const names = LA.h('div', { class: 'ch-names' }, o.cats.map((c, i) => LA.h('div', { class: 'ch-name' }, LA.h('span', { text: o.short ? c.name.slice(0, 2) : c.name }), act ? LA.h('span', { class: 'ch-pm' }, LA.h('button', { type: 'button', class: 'btn ch-btn ch-less', 'aria-label': LA.t('ch.less', { c: c.name }), text: '−', onclick: () => this.setValue(i, this.values[i] - (o.snap || o.step)) }), LA.h('button', { type: 'button', class: 'btn ch-btn ch-more', 'aria-label': LA.t('ch.more', { c: c.name }), text: '+', onclick: () => this.setValue(i, this.values[i] + (o.snap || o.step)) })) : null)));
      const plot = LA.h('div', { class: 'ch-plot' }, axis, LA.h('div', { class: 'ch-cols' }, cols));
      this.wrap.replaceChildren(...(o.title ? [LA.h('div', { class: 'ch-title', text: o.title })] : []), plot, LA.h('div', { class: 'ch-foot' }, LA.h('span', { class: 'ch-axis ch-axis-pad', 'aria-hidden': 'true' }), names));
      this.host.classList.toggle('is-static', !act);
      this.paint();
    }
    /** nur die Säulenhöhen neu setzen */
    paint() { const max = this.max; this.bars.forEach((b, i) => { const v = this.values[i]; b.bar.style.height = (Math.min(v, max) / max * 100).toFixed(3) + '%'; b.bar.classList.toggle('is-over', v > max); b.col.setAttribute('aria-label', this.o.cats[i].name + ': ' + v); b.col.setAttribute('data-v', String(v)); }); }
    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { values: this.values.slice(), step: this.o.step, rows: this.o.rows }; }
    setState(state) { this.animToken++; if (state.values) this.values = state.values.slice(); if (state.step) this.o.step = state.step; if (state.rows != null) this.o.rows = state.rows; if (state.cats) this.o.cats = state.cats; this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    getValue() { return { values: this.values.slice(), step: this.o.step, rows: this.rows, max: this.max, total: this.values.reduce((a, b) => a + b, 0) }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Säule hervorheben (Nummer) · −1 = aus; wrong markiert eine Säule gestrichelt */
    highlight(i, wrong) { this.hl = i == null ? -1 : i; if (wrong != null) this.wrong = wrong; this.render(); }
    /** Lösung zeigen. steps: {values:[…]} Säulen nacheinander einstellen · {step:n} Skala wechseln · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.step) { this.o.step = st.step; this.render(); }
          if (st.values) for (let i = 0; i < st.values.length; i++) { if (token !== this.animToken) return; this.values[i] = st.values[i]; this.paint(); await LA.wait(st.ms || 220); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }
    /* ----- Handlungen ----- */
    setValue(i, v) { if (!this.o.interactive || !this.o.edit) return false; const nv = Math.max(0, Math.min(this.max, v)); if (nv === this.values[i]) return false; this.values[i] = nv; this.paint(); this.live.textContent = this.o.cats[i].name + ': ' + nv; this.emit('change', this.getValue()); return true; }
    /** schnelle Aktualisierung für laufende Zählungen: Werte setzen, Achse bei Bedarf vergrößern */
    setValues(values, autoStep) { this.values = values.slice(); if (autoStep) { const rows = this.o.rows || 10, mx = Math.max(1, ...values), step = Chart.bestStep(mx, rows); if (step !== this.o.step) { this.o.step = step; this.render(); return; } } this.paint(); }
  }
  LA.Chart = Chart;
})(typeof globalThis !== 'undefined' ? globalThis : this);
