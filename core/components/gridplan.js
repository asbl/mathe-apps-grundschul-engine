/* gridplan.js – Gitterplan mit Feldnamen (A1 oben links; Buchstaben nach rechts, Zahlen nach unten), Gegenständen, Hindernissen,
   Start, Ziel und einer Figur, die nach einem Pfeilcode läuft. Links und rechts gelten aus Sicht des Kindes vor dem Bildschirm.
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const STEP = { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] }, ARROW = { r: '→', l: '←', u: '↑', d: '↓' };
  const K = c => c[0] + ',' + c[1];

  class GridPlan {
    static get ARROW() { return Object.assign({}, ARROW); }
    static get STEP() { return { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] }; }
    /** Feldname: (0,0) → „A1“, (3,1) → „D2“ */
    static name(x, y) { return String.fromCharCode(65 + x) + (y + 1); }
    static arrows(code) { return code.map(c => ARROW[c]).join(' '); }
    /** Pfeilcode ablaufen. plan: { w, h, blocks:[[x,y]] } → { end, ok (nirgends angestoßen), path:[Felder ab Start], bump: Nummer des Schritts, der anstößt, oder −1 } */
    static walk(plan, start, code) {
      const blocks = new Set((plan.blocks || []).map(K)), path = [start.slice()]; let p = start.slice();
      for (let i = 0; i < code.length; i++) { const s = STEP[code[i]], q = [p[0] + s[0], p[1] + s[1]]; if (q[0] < 0 || q[1] < 0 || q[0] >= plan.w || q[1] >= plan.h || blocks.has(K(q))) return { end: p, ok: false, path, bump: i }; p = q; path.push(q); }
      return { end: p, ok: true, path, bump: -1 };
    }
    /** kürzeste Weglänge und Anzahl kürzester Wege (Breitensuche) → { dist (−1: kein Weg), count } */
    static shortest(plan, a, b) {
      const blocks = new Set((plan.blocks || []).map(K)), dist = new Map([[K(a), 0]]), cnt = new Map([[K(a), 1]]); let layer = [a];
      while (layer.length) { const next = []; for (const p of layer) for (const d of Object.keys(STEP)) { const q = [p[0] + STEP[d][0], p[1] + STEP[d][1]], k = K(q); if (q[0] < 0 || q[1] < 0 || q[0] >= plan.w || q[1] >= plan.h || blocks.has(k)) continue; if (!dist.has(k)) { dist.set(k, dist.get(K(p)) + 1); cnt.set(k, 0); next.push(q); } if (dist.get(k) === dist.get(K(p)) + 1) cnt.set(k, cnt.get(k) + cnt.get(K(p))); } layer = next; }
      return dist.has(K(b)) ? { dist: dist.get(K(b)), count: cnt.get(K(b)) } : { dist: -1, count: 0 };
    }

    /** options: { w, h, labels:true (Feldnamen am Rand), items:[{x, y, name, color}], blocks:[[x,y]], start:[x,y] | null (Figur), goal:[x,y] | null,
          pick:false (Feld antippen wählt es), token: { name, color } (das gewählte Feld zeigt diesen Gegenstand), interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ w: 6, h: 6, labels: true, items: [], blocks: [], start: null, goal: null, pick: false, token: null, interactive: true }, options);
      this.handlers = {}; this.animToken = 0;
      this.sel = null; this.fig = this.o.start ? this.o.start.slice() : null; this.trail = []; this.hl = new Set(); this.bump = false; this.marks = {};
      this.host = LA.h('div', { class: 'gp' });
      this.wrap = LA.h('div', { class: 'gp-wrap' });
      this.grid = LA.h('div', { class: 'gp-grid', role: 'group', 'aria-label': LA.t('gp.aria') });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.wrap.append(this.grid); this.host.append(this.wrap, this.live); container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      this.render();
      GridPlan.last = this;
    }
    render() {
      const o = this.o, act = o.interactive && o.pick, out = [], blocks = new Set(o.blocks.map(K)), trail = new Set(this.trail.map(K));
      this.grid.style.gridTemplateColumns = (o.labels ? 'auto ' : '') + 'repeat(' + o.w + ', var(--gp-s))';
      if (o.labels) { out.push(LA.h('span', { class: 'gp-corner' })); for (let x = 0; x < o.w; x++) out.push(LA.h('span', { class: 'gp-lab', text: String.fromCharCode(65 + x) })); }
      for (let y = 0; y < o.h; y++) {
        if (o.labels) out.push(LA.h('span', { class: 'gp-lab gp-row', text: String(y + 1) }));
        for (let x = 0; x < o.w; x++) {
          const k = x + ',' + y, it = o.items.find(i => i.x === x && i.y === y), isSel = this.sel && this.sel[0] === x && this.sel[1] === y, isFig = this.fig && this.fig[0] === x && this.fig[1] === y, isGoal = o.goal && o.goal[0] === x && o.goal[1] === y, isStart = o.start && o.start[0] === x && o.start[1] === y;
          const cls = 'gp-cell' + (blocks.has(k) ? ' is-block' : '') + (isSel ? ' is-sel' : '') + (this.hl.has(k) ? ' is-hl' : '') + (trail.has(k) ? ' is-trail' : '') + (isGoal ? ' is-goal' : '') + (isStart ? ' is-start' : '') + (this.marks[k] ? ' is-mark' : '');
          const kids = [];
          if (it) kids.push(LA.h('span', { class: 'gp-item', style: 'background:' + (it.color || '#ffe9a8'), text: it.name }));
          if (isSel && o.token) kids.push(LA.h('span', { class: 'gp-item gp-token', style: 'background:' + (o.token.color || '#bde0fe'), text: o.token.name }));
          if (isGoal) kids.push(LA.h('span', { class: 'gp-goal', 'aria-hidden': 'true' }));
          if (this.marks[k]) kids.push(LA.h('span', { class: 'gp-markt', text: this.marks[k] }));
          if (isFig) kids.push(LA.h('span', { class: 'gp-fig' + (this.bump ? ' is-bump' : ''), 'aria-hidden': 'true' }));
          const label = GridPlan.name(x, y) + (it ? ': ' + it.name : '') + (blocks.has(k) ? ': ' + LA.t('gp.block') : '') + (isFig ? ': ' + LA.t('gp.fig') : '') + (isGoal ? ': ' + LA.t('gp.goal') : '');
          if (act && !blocks.has(k) && !it) out.push(LA.h('button', { type: 'button', class: cls, 'aria-label': label, 'aria-pressed': String(!!isSel), 'data-c': k, onclick: () => this.pick(x, y) }, kids));
          else out.push(LA.h('span', { class: cls, role: 'img', 'aria-label': label, 'data-c': k }, kids));
        }
      }
      this.grid.replaceChildren(...out);
      this.host.classList.toggle('is-static', !act);
    }
    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { sel: this.sel ? this.sel.slice() : null, fig: this.fig ? this.fig.slice() : null, trail: this.trail.map(c => c.slice()), marks: Object.assign({}, this.marks) }; }
    setState(state) { this.animToken++; if ('sel' in state) this.sel = state.sel ? state.sel.slice() : null; if ('fig' in state) this.fig = state.fig ? state.fig.slice() : null; if (state.trail) this.trail = state.trail.map(c => c.slice()); if (state.marks) this.marks = Object.assign({}, state.marks); this.bump = false; this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    getValue() { return { sel: this.sel ? this.sel.slice() : null, name: this.sel ? GridPlan.name(this.sel[0], this.sel[1]) : null, fig: this.fig ? this.fig.slice() : null }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Felder hervorheben: Liste von [x, y] · null = aus */
    highlight(cells) { this.hl = new Set((cells || []).map(K)); this.render(); }
    /** Lösung zeigen. steps: {sel:[x,y]} Feld wählen · {code:[…]} Figur vom Start aus laufen lassen · {pause:ms} */
    animateSolution(steps) {
      const run = async () => { for (const st of steps || []) { if (!this.host.isConnected) return; if (st.pause) await LA.wait(st.pause); if (st.sel) { this.sel = st.sel.slice(); this.render(); } if (st.code) await this.run(st.code, st.ms); } this.emit('done', this.getValue()); };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }
    /* ----- Handlungen ----- */
    pick(x, y) { if (!this.o.interactive || !this.o.pick) return; const same = this.sel && this.sel[0] === x && this.sel[1] === y; this.sel = same ? null : [x, y]; this.render(); const b = this.grid.querySelector('[data-c="' + x + ',' + y + '"]'); if (b && b.focus) b.focus({ preventScroll: true }); this.live.textContent = same ? '' : GridPlan.name(x, y); this.emit('pick', this.getValue()); this.emit('change', this.getValue()); }
    /** Figur vom Start aus Schritt für Schritt laufen lassen; stößt sie an, bleibt sie stehen und wackelt. Liefert das Ergebnis von walk(). */
    async run(code, ms) {
      const token = ++this.animToken, r = GridPlan.walk(this.o, this.o.start, code);
      this.fig = this.o.start.slice(); this.trail = [this.o.start.slice()]; this.bump = false; this.render();
      for (let i = 1; i < r.path.length; i++) { await LA.wait(ms || 220); if (token !== this.animToken || !this.host.isConnected) return r; this.fig = r.path[i].slice(); this.trail.push(r.path[i].slice()); this.render(); }
      if (!r.ok) { await LA.wait(ms || 220); if (token !== this.animToken) return r; this.bump = true; this.render(); }
      this.live.textContent = GridPlan.name(r.end[0], r.end[1]);
      return r;
    }
    /** Figur zurück auf den Start */
    reset() { this.animToken++; this.fig = this.o.start ? this.o.start.slice() : null; this.trail = []; this.bump = false; this.render(); }
  }
  LA.GridPlan = GridPlan;
})(typeof globalThis !== 'undefined' ? globalThis : this);
