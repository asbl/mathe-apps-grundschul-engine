/* openline.js – Rechenstrich: leerer Strich mit Startzahl, Sprungbögen nach rechts (+) und links (−), Beschriftung der Bögen
   und Zielzahlen. Die Bögen sind nur angedeutet proportional (größerer Sprung = breiterer Bogen), nicht maßstäblich.
   Bögen lassen sich mit dem Finger ziehen (nach rechts oder links) oder über Knöpfe der App anlegen; Zahlen kommen vom Ziffernblock.
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const PAD = 60;

  class OpenLine {
    /* ---------- Rechnen ohne DOM ---------- */
    /** Breite eines Bogens: wächst mit der Größe des Sprungs, aber nicht maßstäblich (1 → 72, 10 → 108, 100 → 144) */
    static width(size) { return Math.round(72 + 36 * Math.log10(Math.max(1, Math.abs(size || 10)))); }
    /** x-Stellen der Punkte: Start bei 0, jeder Sprung nach rechts (+) oder links (−) */
    static layout(jumps) {
      const xs = [0];
      jumps.forEach((j, i) => {
        let w = OpenLine.width(j.size);
        if (i > 0 && jumps[i - 1].sign !== j.sign) w = Math.min(w, Math.round(0.45 * Math.abs(xs[i] - xs[i - 1])));      // Rücksprung: landet zwischen den beiden letzten Punkten
        xs.push(xs[i] + j.sign * w);
      });
      return xs;
    }
    /** Prüft einen Weg: jeder Sprung muss stimmen (vorher ± Sprung = Zielzahl). Ergebnis: { ok, bad: Index des ersten falschen Sprungs, end, sum } */
    static check(start, jumps) {
      let cur = start, bad = -1, sum = 0;
      jumps.forEach((j, i) => { if (bad < 0 && (j.size == null || j.to == null || cur + j.sign * j.size !== j.to)) bad = i; cur = j.to; sum += j.sign * (j.size || 0); });
      return { ok: start != null && bad < 0, bad, end: jumps.length ? jumps[jumps.length - 1].to : start, sum };
    }
    /** Weg als Text: „47 +30 → 77 +5 → 82“ */
    static text(start, jumps) { const f = v => (typeof v === 'number' ? LA.fmt(v) : String(v)); return f(start) + jumps.map(j => ' ' + (j.sign > 0 ? '+' : '−') + f(j.size) + ' → ' + f(j.to)).join(''); }
    /** Weg aus einer Liste von Sprüngen (mit Vorzeichen) ab start – für Lösungen und Bilder */
    static path(start, steps) { let cur = start; return steps.map(d => { cur += d; return { sign: d < 0 ? -1 : 1, size: Math.abs(d), to: cur }; }); }

    /** options: { start: Zahl | null, jumps:[{sign, size, to}] (null = Lücke), mode:'none'|'fill'|'draw', maxJumps:5, interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ start: null, jumps: [], mode: 'none', maxJumps: 5, interactive: true }, options);
      this.handlers = {};
      this.start = this.o.start;
      this.jumps = this.o.jumps.map(j => Object.assign({}, j));
      this.fixed = new Set();                               // vorgegebene Zahlen: keine Lücken
      if (this.start != null) this.fixed.add('start');
      this.jumps.forEach((j, i) => { if (j.size != null) this.fixed.add('s' + i); if (j.to != null) this.fixed.add('t' + i); });
      this.active = null; this.hl = null; this.marks = {};
      this.animToken = 0;
      this.stats = { drawn: 0, undone: 0 };
      this.host = LA.h('div', { class: 'ol ol-' + this.o.mode });
      this.pic = LA.h('div', { class: 'ol-pic' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.host.append(this.pic, this.live);
      container.append(this.host);
      this.cover_ = new LA.Cover(this.pic);
      this.pic.addEventListener('pointerdown', e => this.onDown(e));
      this.render();
      OpenLine.last = this;
    }
    /** Lücken in Lesereihenfolge: Start, dann je Sprung Beschriftung und Zielzahl */
    slotIds() { const ids = []; if (!this.fixed.has('start')) ids.push('start'); this.jumps.forEach((j, i) => { if (!this.fixed.has('s' + i)) ids.push('s' + i); if (!this.fixed.has('t' + i)) ids.push('t' + i); }); return ids; }
    valueOf(id) { if (id === 'start') return this.start; const j = this.jumps[+id.slice(1)]; return j ? (id[0] === 's' ? j.size : j.to) : null; }

    render() {
      const act = this.o.interactive && this.o.mode !== 'none', xs = OpenLine.layout(this.jumps), slotMode = this.o.mode !== 'none';
      const min = Math.min(...xs), max = Math.max(...xs), W = Math.max(max - min + 2 * PAD, 240), X = x => x - min + PAD;
      // Beschriftungen dürfen sich nicht überdecken (z. B. bei einem Rücksprung): jede bekommt die erste freie Zeile
      const longest = Math.max(1, ...[this.start].concat(this.jumps.map(j => j.to), this.jumps.map(j => j.size)).filter(v => v != null).map(v => LA.fmt(v).length));
      const need = Math.max(slotMode ? 80 : 50, longest * 17), rows = (list, x) => { let r = 0; while (list.some(o => o.r === r && Math.abs(o.x - x) < need)) r++; list.push({ x, r }); return r; };
      const numRows = [], sizeRows = [], geo = this.jumps.map((j, i) => { const a = X(xs[i]), b = X(xs[i + 1]), w = Math.abs(b - a); return { a, b, w, h: Math.min(64, 30 + w * 0.22) }; });
      const startRow = rows(numRows, X(xs[0])), toRow = geo.map(q => rows(numRows, q.b)), sizeRow = geo.map(q => rows(sizeRows, (q.a + q.b) / 2));
      const step = slotMode ? 66 : 30;                      // Zeilenabstand: Lücken sind höher als Zahlen
      const BASE = 104 + step * Math.max(0, ...sizeRow), H = BASE + 66 + step * Math.max(startRow, ...toRow, 0);
      const numY = r => BASE + 36 + step * r, sizeY = (q, r) => (r === 0 ? BASE - q.h - 22 : BASE - 86 - step * r);
      let s = `<line x1="14" y1="${BASE}" x2="${W - 14}" y2="${BASE}" stroke="#2f3437" stroke-width="4" stroke-linecap="round"/>`;
      this.jumps.forEach((j, i) => {
        const q = geo[i], top = BASE - q.h, col = this.marks[i] === 'again' ? '#e08a00' : this.hl === i ? '#e08a00' : j.sign > 0 ? '#3f72af' : '#c2410c';
        s += `<path class="ol-arc" d="M${q.a} ${BASE}Q${(q.a + q.b) / 2} ${2 * top - BASE} ${q.b} ${BASE}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"${j.sign < 0 ? ' stroke-dasharray="9 6"' : ''}/>`;
        s += `<path d="M${q.b} ${BASE}l${j.sign > 0 ? -12 : 12} -5l${j.sign > 0 ? 5 : -5} -9z" fill="${col}"/>`;
      });
      xs.forEach(x => { s += `<circle cx="${X(x)}" cy="${BASE}" r="6" fill="#2f3437"/>`; });
      this.pic.style.setProperty('--ol-w', W);
      this.pic.innerHTML = `<svg xmlns="${NS}" class="ol-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">${s}</svg>`;
      // Zahlen und Lücken als HTML über dem Bild (gleiche Stellen wie im Bild)
      const put = (id, x, y, text, label, cls) => {
        const slot = !this.fixed.has(id) && slotMode, v = this.valueOf(id), shown = v == null ? '' : text(v);
        const el = slot ? LA.h('button', { type: 'button', class: 'ol-slot ' + cls + (this.active === id ? ' is-active' : ''), 'data-id': id, 'aria-label': label, disabled: !act, text: shown }) : LA.h('span', { class: 'ol-num ' + cls, 'data-id': id, text: shown });
        el.style.left = (x / W * 100) + '%'; el.style.top = (y / H * 100) + '%';
        if (slot) el.addEventListener('click', () => this.setActive(id));
        this.pic.append(el);
      };
      put('start', X(xs[0]), numY(startRow), v => LA.fmt(v), LA.t('ol.start'), 'ol-at');
      this.jumps.forEach((j, i) => {
        const q = geo[i];
        put('s' + i, (q.a + q.b) / 2, sizeY(q, sizeRow[i]), v => (j.sign > 0 ? '+' : '−') + LA.fmt(v), LA.t(j.sign > 0 ? 'ol.size.plus' : 'ol.size.minus', { i: i + 1 }), 'ol-size' + (j.sign > 0 ? '' : ' ol-minus'));
        put('t' + i, q.b, numY(toRow[i]), v => LA.fmt(v), LA.t('ol.to', { i: i + 1 }), 'ol-at');
      });
      this.host.classList.toggle('is-static', !act);
      this.live.textContent = this.start == null ? LA.t('ol.live.empty') : LA.t('ol.live', { text: OpenLine.text(this.start, this.jumps.filter(j => j.size != null && j.to != null)) });
    }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { start: this.start, jumps: this.jumps.map(j => ({ sign: j.sign, size: j.size, to: j.to })) }; }
    setState(state) {
      this.animToken++;
      if ('start' in state) this.start = state.start;
      if (state.jumps) this.jumps = state.jumps.map(j => Object.assign({}, j));
      this.marks = {}; if (this.active && !this.slotIds().includes(this.active)) this.active = null;
      this.render(); this.emit('change', this.getValue());
      return Promise.resolve();
    }
    getValue() {
      const st = this.getState(), c = OpenLine.check(st.start, st.jumps);
      return Object.assign(st, { complete: st.start != null && st.jumps.every(j => j.size != null && j.to != null), valid: c.ok, bad: c.bad, end: c.end, sum: c.sum, count: st.jumps.length });
    }
    setInteractive(on) { this.o.interactive = !!on; if (!on) this.active = null; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Sprung hervorheben (Index) · null = aus */
    highlight(i) { this.hl = i == null || i === '' ? null : i; this.render(); }
    /** Sprung kennzeichnen: 'again' | '' */
    mark(i, kind) { if (kind) this.marks[i] = kind; else delete this.marks[i]; this.render(); }
    /** Lösungsweg vorspielen. steps: {start: Zahl} · {jump:{sign,size,to}} Bogen für Bogen · {fill:{id: Zahl}} Lücke füllen · {clear:true} · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.clear) { this.jumps = []; this.marks = {}; this.render(); }
          if (st.start != null) { this.start = st.start; this.render(); await LA.wait(200); }
          if (st.jump) { this.jumps.push(Object.assign({}, st.jump)); this.render(); await LA.wait(st.ms || 450); }
          if (st.fill) { for (const id in st.fill) this.set(id, st.fill[id]); this.render(); await LA.wait(st.ms || 250); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    set(id, v) { if (id === 'start') this.start = v; else { const j = this.jumps[+id.slice(1)]; if (j) j[id[0] === 's' ? 'size' : 'to'] = v; } }
    /** Lücke für die Eingabe wählen */
    setActive(id) { if (!this.o.interactive || this.o.mode === 'none') return; this.active = id; this.render(); this.emit('focus', { id, text: this.valueOf(id) == null ? '' : String(this.valueOf(id)) }); }
    /** Zahl in die gewählte Lücke schreiben ('' leert sie) */
    write(text) { if (!this.active) return; this.set(this.active, text === '' ? null : parseInt(text, 10)); this.marks = {}; this.render(); this.emit('change', this.getValue()); }
    /** erste leere Lücke (oder null) */
    firstEmpty() { return this.slotIds().find(id => this.valueOf(id) == null) || null; }
    /** neuen Sprung anlegen: sign +1 nach rechts, −1 nach links; danach ist seine Beschriftung zum Eintragen gewählt */
    addJump(sign) {
      if (!this.o.interactive || this.o.mode !== 'draw' || this.jumps.length >= this.o.maxJumps) return false;
      this.jumps.push({ sign: sign < 0 ? -1 : 1, size: null, to: null });
      this.stats.drawn++; this.marks = {};
      this.active = 's' + (this.jumps.length - 1);
      this.render();
      this.emit('focus', { id: this.active, text: '' }); this.emit('change', this.getValue());
      return true;
    }
    /** Rückgängig: letzten Sprung entfernen */
    undo() {
      if (!this.o.interactive || this.o.mode !== 'draw' || !this.jumps.length) return false;
      this.jumps.pop(); this.stats.undone++; this.marks = {};
      this.active = this.firstEmpty();
      this.render();
      this.emit('focus', { id: this.active, text: '' }); this.emit('change', this.getValue());
      return true;
    }
    /** Bogen mit dem Finger ziehen: waagrecht nach rechts oder links (mindestens 28 px) */
    onDown(e) {
      if (!this.o.interactive || this.o.mode !== 'draw' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.target.closest && e.target.closest('.ol-slot')) return;
      const x0 = e.clientX, id = e.pointerId;
      const up = ev => {
        if (ev.pointerId !== id) return;
        g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', cancel);
        const dx = ev.clientX - x0;
        if (Math.abs(dx) >= 28) this.addJump(dx > 0 ? 1 : -1);
      };
      const cancel = ev => { if (ev.pointerId === id) { g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', cancel); } };
      g.addEventListener('pointerup', up); g.addEventListener('pointercancel', cancel);
    }
  }
  LA.OpenLine = OpenLine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
