/* calendar.js – Kalender: eigene Kalenderrechnung (Schaltjahre, Wochentage, Tageszählung), Monatsblatt und Jahreskreis.
   Datum als { y, m, d } mit m = 1…12. Wochentage 0 = Montag … 6 = Sonntag.
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  /** Jahreszeit eines Monats (nach ganzen Monaten): Frühling März–Mai, Sommer Juni–August, Herbst September–November, Winter Dezember–Februar */
  const SEASON = m => (m >= 3 && m <= 5 ? 'fruehling' : m >= 6 && m <= 8 ? 'sommer' : m >= 9 && m <= 11 ? 'herbst' : 'winter');

  class Calendar {
    static get DAYS() { return DAYS.slice(); }
    static get SHORT() { return SHORT.slice(); }
    static get MONTHS() { return MONTHS.slice(); }
    static season(m) { return SEASON(m); }
    static isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
    static daysIn(y, m) { return m === 2 ? (Calendar.isLeap(y) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31; }
    static valid(dt) { return Number.isInteger(dt.y) && Number.isInteger(dt.m) && Number.isInteger(dt.d) && dt.m >= 1 && dt.m <= 12 && dt.d >= 1 && dt.d <= Calendar.daysIn(dt.y, dt.m); }
    /** laufende Tagesnummer: Tage seit dem 1. Januar 2000 (dort 0) */
    static num(dt) { let n = 0; if (dt.y >= 2000) for (let y = 2000; y < dt.y; y++) n += Calendar.isLeap(y) ? 366 : 365; else for (let y = dt.y; y < 2000; y++) n -= Calendar.isLeap(y) ? 366 : 365; for (let m = 1; m < dt.m; m++) n += Calendar.daysIn(dt.y, m); return n + dt.d - 1; }
    static fromNum(n) { let y = 2000; while (n < 0) { y--; n += Calendar.isLeap(y) ? 366 : 365; } while (n >= (Calendar.isLeap(y) ? 366 : 365)) { n -= Calendar.isLeap(y) ? 366 : 365; y++; } let m = 1; while (n >= Calendar.daysIn(y, m)) { n -= Calendar.daysIn(y, m); m++; } return { y, m, d: n + 1 }; }
    /** Wochentag 0 = Montag … 6 = Sonntag (der 1. Januar 2000 war ein Samstag) */
    static weekday(dt) { return (((Calendar.num(dt) + 5) % 7) + 7) % 7; }
    static add(dt, days) { return Calendar.fromNum(Calendar.num(dt) + days); }
    /** Tage von a bis b (b später → positiv) */
    static diff(a, b) { return Calendar.num(b) - Calendar.num(a); }
    static same(a, b) { return !!a && !!b && a.y === b.y && a.m === b.m && a.d === b.d; }
    /** „14. März 2025“ · short: „14.3.“ */
    static fmt(dt, short) { return short ? dt.d + '.' + dt.m + '.' : dt.d + '. ' + MONTHS[dt.m - 1] + (dt.y ? ' ' + dt.y : ''); }

    /** options: { y, m, marks:[{ y, m, d }] hervorgehobene Tage, today: Datum mit „heute“, pick:false (Tage antippbar), small:false, interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ y: 2025, m: 1, marks: [], today: null, pick: false, small: false, interactive: true }, options);
      this.handlers = {}; this.animToken = 0; this.sel = null; this.hl = null;
      this.host = LA.h('div', { class: 'cl' + (this.o.small ? ' cl-small' : '') });
      this.wrap = LA.h('div', { class: 'cl-wrap' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.host.append(this.wrap, this.live); container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      this.render();
      Calendar.last = this;
    }
    render() {
      const o = this.o, h = LA.h, act = o.interactive && o.pick, first = Calendar.weekday({ y: o.y, m: o.m, d: 1 }), n = Calendar.daysIn(o.y, o.m);
      const head = h('div', { class: 'cl-head', text: MONTHS[o.m - 1] + ' ' + o.y });
      const grid = h('div', { class: 'cl-grid', role: 'group', 'aria-label': MONTHS[o.m - 1] + ' ' + o.y });
      SHORT.forEach((s, i) => grid.append(h('span', { class: 'cl-dow' + (i >= 5 ? ' is-we' : ''), 'aria-label': DAYS[i], text: s })));
      for (let i = 0; i < first; i++) grid.append(h('span', { class: 'cl-empty' }));
      for (let d = 1; d <= n; d++) {
        const dt = { y: o.y, m: o.m, d }, wd = (first + d - 1) % 7, cls = 'cl-day' + (wd >= 5 ? ' is-we' : '') + (o.marks.some(x => Calendar.same(x, dt)) ? ' is-mark' : '') + (Calendar.same(o.today, dt) ? ' is-today' : '') + (Calendar.same(this.sel, dt) ? ' is-sel' : '') + (this.hl && this.hl.has(d) ? ' is-hl' : '');
        const label = DAYS[wd] + ', ' + Calendar.fmt(dt);
        grid.append(act ? h('button', { type: 'button', class: cls, 'aria-label': label, 'aria-pressed': String(Calendar.same(this.sel, dt)), 'data-d': d, text: String(d), onclick: () => this.pick(d) }) : h('span', { class: cls, 'aria-label': label, 'data-d': d, text: String(d) }));
      }
      this.wrap.replaceChildren(head, grid);
      this.host.classList.toggle('is-static', !act);
    }
    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { y: this.o.y, m: this.o.m, sel: this.sel ? Object.assign({}, this.sel) : null }; }
    setState(state) { this.animToken++; if (state.y) this.o.y = state.y; if (state.m) this.o.m = state.m; if ('sel' in state) this.sel = state.sel; this.hl = null; this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    getValue() { return { y: this.o.y, m: this.o.m, sel: this.sel ? Object.assign({}, this.sel) : null }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Tage des Monats hervorheben (Liste von Tageszahlen) · null = aus */
    highlight(list) { this.hl = list && list.length ? new Set(list) : null; this.render(); }
    /** Lösung zeigen. steps: {days:[…]} Tage nacheinander hervorheben · {sel: Tag} · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.days) { this.hl = new Set(); for (const d of st.days) { if (token !== this.animToken) return; this.hl.add(d); this.render(); await LA.wait(st.ms || 160); } }
          if (st.sel) { this.sel = { y: this.o.y, m: this.o.m, d: st.sel }; this.render(); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }
    pick(d) { if (!this.o.interactive || !this.o.pick) return; const dt = { y: this.o.y, m: this.o.m, d }; this.sel = Calendar.same(this.sel, dt) ? null : dt; this.hl = null; this.render(); const el = this.wrap.querySelector('[data-d="' + d + '"]'); if (el && el.focus) el.focus({ preventScroll: true }); this.live.textContent = this.sel ? Calendar.fmt(dt) : ''; this.emit('change', this.getValue()); this.emit('pick', this.sel); }

    /** Jahreskreis: zwölf Monate im Kreis, nach Jahreszeiten gefärbt. opts: { pick: fn(m) Monate antippbar, sel: gewählter Monat, mark: hervorgehobener Monat }. Liefert das Element (mit .update(opts)). */
    static circle(opts) {
      const box = LA.h('div', { class: 'cl-circle' }), svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '-110 -110 220 220'); svg.setAttribute('class', 'cl-csvg');
      const pt = (r, a) => (r * Math.sin(a)).toFixed(2) + ',' + (-r * Math.cos(a)).toFixed(2);
      const draw = o => {
        svg.innerHTML = ''; svg.setAttribute('role', o.pick ? 'group' : 'img'); svg.setAttribute('aria-label', 'Jahreskreis');
        for (let m = 1; m <= 12; m++) {
          const a0 = (m - 1) * Math.PI / 6, a1 = m * Math.PI / 6, mid = (a0 + a1) / 2, gEl = document.createElementNS(NS, 'g');
          gEl.setAttribute('class', 'cl-seg cl-' + SEASON(m) + (o.sel === m ? ' is-sel' : '') + (o.mark === m ? ' is-mark' : ''));
          gEl.innerHTML = `<path d="M${pt(104, a0)} A104,104 0 0 1 ${pt(104, a1)} L${pt(34, a1)} A34,34 0 0 0 ${pt(34, a0)} Z"/><text x="${(70 * Math.sin(mid)).toFixed(1)}" y="${(-70 * Math.cos(mid) + 4).toFixed(1)}" text-anchor="middle">${MONTHS[m - 1].slice(0, 3)}</text>`;
          if (o.pick) { gEl.setAttribute('role', 'button'); gEl.setAttribute('tabindex', '0'); gEl.setAttribute('aria-label', MONTHS[m - 1]); gEl.setAttribute('aria-pressed', String(o.sel === m)); gEl.addEventListener('click', () => o.pick(m)); gEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.pick(m); } }); }
          else gEl.setAttribute('aria-label', MONTHS[m - 1]);
          svg.append(gEl);
        }
      };
      box.append(svg); box.update = o => draw(Object.assign({}, opts, o)); draw(opts || {});
      return box;
    }
  }
  LA.Calendar = Calendar;
})(typeof globalThis !== 'undefined' ? globalThis : this);
