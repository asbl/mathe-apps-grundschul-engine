/* groups.js – Gruppen für das Malnehmen: Teller, Tüten oder Kisten mit Gegenständen, Perlenkette mit Farbwechsel nach jeder Gruppe,
   Punktefeld (Reihen × Spalten, drehbar). Alle Ansichten zeigen denselben Zustand: eine Liste von Gruppengrößen.
   Bedienung: je Gruppe „+“ und „−“ (mit Vorrat) oder zwei Zähler für gleiche Gruppen (Anzahl der Gruppen, Größe jeder Gruppe).
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const MAXG = 6, MAXN = 10;
  const ITEM = {
    apfel: (x, y) => `<circle cx="${x}" cy="${y + 1}" r="9" fill="#d0312d" stroke="#7f1d1d" stroke-width="1.5"/><path d="M${x} ${y - 8}q3 -5 7 -4" fill="none" stroke="#3f7a2f" stroke-width="2.5" stroke-linecap="round"/>`,
    ei: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="7.5" ry="10" fill="#f6ecd2" stroke="#8a7a55" stroke-width="1.5"/>`,
    perle: (x, y, c) => `<circle cx="${x}" cy="${y}" r="9" fill="${c || '#3f72af'}" stroke="rgba(0,0,0,.55)" stroke-width="1.5"/>`,
    bonbon: (x, y) => `<path d="M${x - 14} ${y - 6}l7 6l-7 6zM${x + 14} ${y - 6}l-7 6l7 6z" fill="#e58ab0" stroke="#8a2d55" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="8" fill="#f3a6c4" stroke="#8a2d55" stroke-width="1.5"/>`
  };
  const BOX = {
    teller: `<ellipse cx="70" cy="46" rx="66" ry="40" fill="#fff" stroke="#5d6165" stroke-width="3"/><ellipse cx="70" cy="46" rx="52" ry="30" fill="none" stroke="#c9ced3" stroke-width="2"/>`,
    tuete: `<path d="M12 14h116l-8 74H20z" fill="#f4ead2" stroke="#8a7a55" stroke-width="3" stroke-linejoin="round"/><path d="M12 14l10 10h96l10 -10" fill="none" stroke="#8a7a55" stroke-width="2"/>`,
    kiste: `<rect x="6" y="14" width="128" height="70" rx="5" fill="#e9d3ac" stroke="#8a6a35" stroke-width="3"/><path d="M6 36h128M6 62h128" stroke="#c4a877" stroke-width="2"/>`
  };

  class Groups {
    /* ---------- Rechnen ohne DOM ---------- */
    static total(groups) { return groups.reduce((a, b) => a + b, 0); }
    /** alle Gruppen gleich groß (und mindestens eine Gruppe mit mindestens einem Gegenstand)? */
    static equal(groups) { return groups.length > 0 && groups[0] > 0 && groups.every(n => n === groups[0]); }
    /** Schreibweise: 'plus' → „4 + 4 + 4“ · 'mal' → „3 mal 4“ · 'punkt' → „3 · 4“ */
    static term(k, n, style) { return style === 'plus' ? new Array(k).fill(n).join(' + ') : style === 'punkt' ? k + ' · ' + n : k + ' mal ' + n; }
    /** alle Arten, total Dinge in gleiche Gruppen zu legen: [Anzahl der Gruppen, Größe] */
    static ways(total) { const out = []; for (let k = 1; k <= total; k++) if (total % k === 0) out.push([k, total / k]); return out; }
    static get MAXG() { return MAXG; }
    static get MAXN() { return MAXN; }

    /** options: { groups:[…], view:'teller'|'kette'|'feld', box:'teller'|'tuete'|'kiste', item:'apfel'|'ei'|'perle'|'bonbon',
          controls:'none'|'each' (je Gruppe + und −, mit Vorrat pool)|'equal' (Zähler: Gruppen, je Gruppe), pool: Zahl|null, rotated:false, interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ groups: [], view: 'teller', box: 'teller', item: 'apfel', controls: 'none', pool: null, rotated: false, interactive: true, maxG: MAXG, maxN: MAXN }, options);
      this.handlers = {};
      this.groups = this.o.groups.slice();
      this.pool = this.o.pool; this.rotated = !!this.o.rotated; this.hl = null;
      this.animToken = 0;
      this.stats = { moves: 0 };
      this.host = LA.h('div', { class: 'gr gr-' + this.o.view });
      this.pic = LA.h('div', { class: 'gr-pic' });
      this.ctrl = LA.h('div', { class: 'gr-ctrl' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.host.append(this.pic, this.ctrl, this.live);
      container.append(this.host);
      this.cover_ = new LA.Cover(this.pic);
      this.render();
      Groups.last = this;
    }
    names() { return { box: LA.t('gr.box.' + this.o.box), item: LA.t('gr.item.' + this.o.item) }; }

    /* ----- Zeichnen ----- */
    static itemsSvg(n, item, color) {
      let s = '';
      const rows = Math.ceil(n / 5) || 1;
      for (let i = 0; i < n; i++) { const r = Math.floor(i / 5), inRow = Math.min(5, n - r * 5), x = 70 - (inRow - 1) * 11 + (i % 5) * 22, y = 48 - (rows - 1) * 11 + r * 22; s += ITEM[item](x, y, color); }
      return s;
    }
    static boxSvg(n, box, item) { return `<svg xmlns="${NS}" class="gr-svg" viewBox="0 0 140 96" aria-hidden="true">${BOX[box]}${Groups.itemsSvg(n, item)}</svg>`; }
    static chainSvg(groups) {
      const cols = ['#d0312d', '#3f72af'], total = Groups.total(groups), W = Math.max(120, total * 22 + (groups.length - 1) * 8 + 40);
      let s = `<line x1="6" y1="24" x2="${W - 6}" y2="24" stroke="#5d6165" stroke-width="3"/>`, x = 26;
      groups.forEach((n, gi) => { for (let i = 0; i < n; i++) { s += ITEM.perle(x, 24, cols[gi % 2]); x += 22; } x += 8; });
      return `<svg xmlns="${NS}" class="gr-svg gr-chain" viewBox="0 0 ${W} 48" style="width:calc(${W} * var(--gr-u, 1px))" aria-hidden="true">${s}</svg>`;
    }
    static fieldSvg(groups, rotated) {
      const rows = rotated ? Math.max(0, ...groups) : groups.length, cols = rotated ? groups.length : Math.max(0, ...groups), W = Math.max(1, cols) * 30 + 12, H = Math.max(1, rows) * 30 + 12;
      let s = `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="8" fill="#fff" stroke="#9aa2a8" stroke-width="2"/>`;
      groups.forEach((n, gi) => { for (let i = 0; i < n; i++) { const r = rotated ? i : gi, c = rotated ? gi : i; s += `<circle class="gr-dot" cx="${21 + c * 30}" cy="${21 + r * 30}" r="11" fill="${gi % 2 ? '#3f72af' : '#d0312d'}" stroke="rgba(0,0,0,.55)" stroke-width="1.5"/>`; } });
      return `<svg xmlns="${NS}" class="gr-svg gr-field${rotated ? ' is-rotated' : ''}" viewBox="0 0 ${W} ${H}" style="width:calc(${W} * var(--gr-u, 1px))" aria-hidden="true">${s}</svg>`;
    }
    render() {
      const o = this.o, act = o.interactive, nm = this.names();
      const fa = g.document ? document.activeElement : null, fk = fa && this.host.contains(fa) && fa.dataset.k ? fa.dataset.k : null;
      const btn = (key, cls, text, label, fn, off) => { const b = LA.h('button', { type: 'button', class: 'gr-btn ' + cls, 'data-k': key, 'aria-label': label, text, disabled: off || !act }); b.addEventListener('click', fn); return b; };
      if (o.view === 'teller') {
        this.pic.replaceChildren(...this.groups.map((n, i) => {
          const el = LA.h('div', { class: 'gr-box' + (this.hl === i ? ' is-hl' : ''), role: 'img', 'aria-label': LA.t('gr.box.aria', { i: i + 1, n, item: nm.item }) });
          el.innerHTML = Groups.boxSvg(n, o.box, o.item);
          const wrap = LA.h('div', { class: 'gr-cell' }, el);
          if (o.controls === 'each') wrap.append(LA.h('div', { class: 'gr-pm' },
            btn('m' + i, 'gr-minus', '−', LA.t('gr.take', { i: i + 1 }), () => this.take(i), n < 1),
            LA.h('span', { class: 'gr-n', text: String(n) }),
            btn('p' + i, 'gr-plus', '+', LA.t('gr.put', { i: i + 1 }), () => this.put(i), n >= MAXN || (this.pool != null && this.pool < 1))));
          return wrap;
        }));
      } else this.pic.innerHTML = o.view === 'kette' ? Groups.chainSvg(this.groups) : Groups.fieldSvg(this.groups, this.rotated);
      const parts = [];
      if (o.controls === 'each' && this.pool != null) { const p = LA.h('div', { class: 'gr-pool', role: 'img', 'aria-label': LA.t('gr.pool.aria', { n: this.pool, item: nm.item }) }, LA.h('span', { class: 'gr-pool-t', text: LA.t('gr.pool') })); const pic = LA.h('span', { class: 'gr-pool-pic' }); pic.innerHTML = `<svg xmlns="${NS}" class="gr-svg" viewBox="0 0 ${Math.max(1, this.pool) * 22 + 6} 26" style="width:calc(${Math.max(1, this.pool) * 22 + 6} * var(--gr-u, 1px))" aria-hidden="true">${Array.from({ length: this.pool }, (_, i) => ITEM[o.item](14 + i * 22, 13)).join('')}</svg>`; p.append(pic); parts.push(p); }
      if (o.controls === 'equal') {
        const k = this.groups.length, n = k ? this.groups[0] : 0;
        const stepper = (key, label, v, dec, inc, min, max) => LA.h('div', { class: 'gr-step' }, LA.h('span', { class: 'gr-step-t', text: label }),
          btn(key + 'm', 'gr-minus', '−', label + ': ' + LA.t('gr.less'), dec, v <= min), LA.h('span', { class: 'gr-n', text: String(v) }), btn(key + 'p', 'gr-plus', '+', label + ': ' + LA.t('gr.more'), inc, v >= max));
        parts.push(stepper('k', LA.t('gr.count', { box: nm.box }), k, () => this.setEqual(k - 1, n), () => this.setEqual(k + 1, n || 1), 0, o.maxG),
          stepper('n', LA.t('gr.each', { box: nm.box }), n, () => this.setEqual(k, n - 1), () => this.setEqual(k || 1, n + 1), 0, o.maxN));
      }
      this.ctrl.replaceChildren(...parts);
      if (fk) { const el = this.host.querySelector('[data-k="' + fk + '"]:not(:disabled)'); if (el) el.focus(); }
      this.host.classList.toggle('is-static', !act);
      this.live.textContent = LA.t('gr.live', { k: this.groups.length, box: nm.box, list: this.groups.join(', ') || '0', total: Groups.total(this.groups) });
    }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { groups: this.groups.slice(), pool: this.pool, rotated: this.rotated, view: this.o.view }; }
    setState(state) {
      this.animToken++;
      if (state.groups) this.groups = state.groups.slice();
      if ('pool' in state) this.pool = state.pool;
      if ('rotated' in state) this.rotated = !!state.rotated;
      if (state.view) { this.o.view = state.view; this.host.className = 'gr gr-' + state.view; }
      this.render(); this.emit('change', this.getValue());
      return Promise.resolve();
    }
    getValue() { const gr = this.groups.slice(); return { groups: gr, k: gr.length, n: Groups.equal(gr) ? gr[0] : null, equal: Groups.equal(gr), total: Groups.total(gr), pool: this.pool, rotated: this.rotated }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Gruppe hervorheben (Index) · null = aus */
    highlight(i) { this.hl = i == null || i === '' ? null : i; this.render(); }
    /** Lösungsweg vorspielen. steps: {groups:[…]} Zustand setzen · {add:[…]} Gruppe für Gruppe anlegen · {move:[von, nach]} · {rotate:true} · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.groups) { this.groups = st.groups.slice(); if ('pool' in st) this.pool = st.pool; this.render(); await LA.wait(300); }
          if (st.add) for (const n of st.add) { if (token !== this.animToken) return; this.groups.push(n); this.render(); await LA.wait(st.ms || 320); }
          if (st.move) { this.groups[st.move[0]]--; this.groups[st.move[1]]++; this.render(); await LA.wait(st.ms || 260); }
          if (st.rotate) { this.rotated = !this.rotated; this.render(); await LA.wait(400); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    changed() { this.stats.moves++; this.render(); this.emit('change', this.getValue()); }
    /** einen Gegenstand aus Gruppe i nehmen (kommt in den Vorrat) */
    take(i) { if (!this.o.interactive || !(this.groups[i] > 0)) return false; this.groups[i]--; if (this.pool != null) this.pool++; this.changed(); return true; }
    /** einen Gegenstand in Gruppe i legen (aus dem Vorrat, falls es einen gibt) */
    put(i) { if (!this.o.interactive || this.groups[i] >= MAXN || (this.pool != null && this.pool < 1)) return false; this.groups[i]++; if (this.pool != null) this.pool--; this.changed(); return true; }
    /** k gleiche Gruppen mit je n Gegenständen */
    setEqual(k, n) { if (!this.o.interactive) return false; k = Math.max(0, Math.min(this.o.maxG, k)); n = Math.max(0, Math.min(this.o.maxN, n)); this.groups = new Array(k).fill(k ? n : 0); this.changed(); return true; }
    /** Punktefeld drehen: aus Reihen werden Spalten */
    rotate() { this.rotated = !this.rotated; this.render(); this.pic.classList.remove('gr-turn'); void this.pic.offsetWidth; this.pic.classList.add('gr-turn'); this.emit('change', this.getValue()); this.emit('rotate', this.getValue()); }
    setView(view) { this.o.view = view; this.host.className = 'gr gr-' + view; this.render(); this.emit('change', this.getValue()); }
  }
  LA.Groups = Groups;
})(typeof globalThis !== 'undefined' ? globalThis : this);
