/* balance.js – Balkenwaage mit zwei Schalen. Auf den Schalen liegen Gegenstände (mit hinterlegtem Gewicht) und Gewichtsstücke (1 g … 1 kg).
   Die Waage neigt sich proportional zur Differenz, begrenzt auf einen größten Winkel. Alle Gewichte sind ganze Gramm.
   Gewichtsstücke kommen über Knöpfe auf eine Schale; „Zurück“ nimmt das letzte Stück wieder herunter.
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const PIECES = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000], MAXA = 13;
  const sum = list => list.reduce((a, it) => a + it.g, 0);

  class Balance {
    static get PIECES() { return PIECES.slice(); }
    /** Gewicht als Text: 1050 → „1 kg 50 g“, 1000 → „1 kg“, 150 → „150 g“ */
    static fmt(n) { const k = Math.floor(n / 1000), r = n % 1000; return k && r ? k + ' kg ' + r + ' g' : k ? k + ' kg' : r + ' g'; }
    /** Neigung in Grad (positiv: rechte Schale unten), proportional zur Differenz (gemessen an der leichteren Seite) und begrenzt */
    static tilt(left, right) { const d = right - left; if (!d) return 0; const ref = Math.min(left, right) / 2; return Math.sign(d) * (ref > 0 ? Math.max(1.5, MAXA * Math.min(1, Math.abs(d) / ref)) : MAXA); }
    /** Gewicht mit möglichst wenigen Stücken aus dem Satz (jedes Stück beliebig oft) – kleinste Anzahl, per Tabelle berechnet */
    static fewest(n, set) { const ds = (set || PIECES).slice().sort((a, b) => b - a), best = new Array(n + 1).fill(null); best[0] = []; for (let x = 1; x <= n; x++) for (const d of ds) if (d <= x && best[x - d] && (!best[x] || best[x - d].length + 1 < best[x].length)) best[x] = best[x - d].concat(d); return best[n] ? best[n].slice().sort((a, b) => b - a) : null; }
    /** alle Gewichte, die sich mit den Stücken (jedes höchstens einmal, alle auf einer Schale) legen lassen */
    static sums(set) { let s = new Set([0]); for (const d of set) s = new Set([...s, ...[...s].map(x => x + d)]); s.delete(0); return [...s].sort((a, b) => a - b); }

    /** options: { left:[Dinge], right:[Dinge], palette:[Gramm] | null (Gewichtsstücke zum Auflegen), side:'right' (Schale für die Stücke), max: höchstens so viele Stücke,
          hold:false (Waage wird festgehalten und bleibt gerade), interactive:true }
        Ding: { g, name? (Gegenstand; ohne Namen ein Gewichtsstück), size:1..3, color? } */
    constructor(container, options) {
      this.o = Object.assign({ left: [], right: [], palette: null, side: 'right', max: 6, hold: false, interactive: true }, options);
      this.handlers = {}; this.animToken = 0;
      this.left = this.o.left.map(x => Object.assign({}, x)); this.right = this.o.right.map(x => Object.assign({}, x));
      this.added = 0; this.hl = null; this.angle = this.target(); this.raf = 0;
      this.host = LA.h('div', { class: 'bl' });
      this.wrap = LA.h('div', { class: 'bl-wrap' });
      this.fig = LA.h('div', { class: 'bl-fig' });
      this.bar = LA.h('div', { class: 'bl-bar', role: 'group', 'aria-label': LA.t('bl.pieces') });
      this.tools = LA.h('div', { class: 'bl-tools' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.wrap.append(this.fig); this.host.append(this.wrap, this.bar, this.tools, this.live); container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      this.render();
      Balance.last = this;
    }
    target() { return this.o.hold ? 0 : Balance.tilt(sum(this.left), sum(this.right)); }
    /** Größe eines Dings auf der Schale */
    static box(it) { if (!it.name) { const w = it.g >= 1000 ? 54 : it.g >= 100 ? 50 : it.g >= 10 ? 44 : 36; return { w, h: it.g >= 500 ? 38 : it.g >= 50 ? 32 : 27 }; } const s = it.size || 2, w = Math.max([44, 66, 100][s - 1], it.name.length * 9.4 + 12); return { w, h: [30, 44, 66][s - 1] }; }
    draw() {
      const a = this.angle * Math.PI / 180, px = 260, py = 58, arm = 168, drop = 148, pw = 88, f = n => n.toFixed(1);
      const pan = (items, sgn, side) => {
        const ex = px + sgn * arm * Math.cos(a), ey = py + sgn * arm * Math.sin(a), y = ey + drop;
        let s = `<line class="bl-str" x1="${f(ex)}" y1="${f(ey)}" x2="${f(ex - pw)}" y2="${f(y)}"/><line class="bl-str" x1="${f(ex)}" y1="${f(ey)}" x2="${f(ex + pw)}" y2="${f(y)}"/><path class="bl-pan${this.hl === side ? ' is-hl' : ''}" d="M${f(ex - pw - 6)} ${f(y)} H${f(ex + pw + 6)} Q${f(ex)} ${f(y + 30)} ${f(ex - pw - 6)} ${f(y)} Z"/>`;
        const rows = [[]]; let wsum = 0;
        for (const it of items) { const b = Balance.box(it); if (wsum + b.w > pw * 2 - 4 && rows[rows.length - 1].length) { rows.push([]); wsum = 0; } rows[rows.length - 1].push({ it, b }); wsum += b.w + 4; }
        let base = y;
        for (const row of rows) {
          const tw = row.reduce((q, r) => q + r.b.w + 4, -4), hmax = Math.max(0, ...row.map(r => r.b.h)); let x = ex - tw / 2;
          for (const { it, b } of row) {
            const top = base - b.h;
            if (it.name) s += `<rect class="bl-obj" x="${f(x)}" y="${f(top)}" width="${f(b.w)}" height="${b.h}" rx="${it.round ? b.h / 2 : 7}" fill="${it.color || '#8ecae6'}"/><text class="bl-txt" x="${f(x + b.w / 2)}" y="${f(top + b.h / 2 + 5.5)}" text-anchor="middle">${it.name}</text>`;
            else s += `<path class="bl-w" d="M${f(x + 5)} ${f(top)} H${f(x + b.w - 5)} L${f(x + b.w)} ${f(base)} H${f(x)} Z"/><text class="bl-txt bl-wt" x="${f(x + b.w / 2)}" y="${f(top + b.h / 2 + 5.5)}" text-anchor="middle">${it.g >= 1000 ? it.g / 1000 + ' kg' : it.g + (b.w >= 44 ? ' g' : '')}</text>`;
            x += b.w + 4;
          }
          base -= hmax + 2;
        }
        return s;
      };
      const bx = arm * Math.cos(a), by = arm * Math.sin(a);
      return `<svg class="bl-svg" viewBox="0 0 520 300" role="img" aria-label="${LA.t(this.o.hold ? 'bl.aria.hold' : this.angle === 0 ? 'bl.aria.eq' : this.angle > 0 ? 'bl.aria.right' : 'bl.aria.left')}">`
        + `<path class="bl-stand" d="M252 ${py} H268 L274 284 H246 Z"/><rect class="bl-base" x="190" y="282" width="140" height="12" rx="5"/>`
        + `<line class="bl-beam" x1="${f(px - bx)}" y1="${f(py - by)}" x2="${f(px + bx)}" y2="${f(py + by)}"/><circle class="bl-pivot" cx="${px}" cy="${py}" r="9"/>`
        + (this.o.hold ? `<path class="bl-hold" d="M${px - 20} ${py - 26} h40 v14 h-40 z"/><text class="bl-txt" x="${px}" y="${py - 32}" text-anchor="middle">${LA.t('bl.hold')}</text>` : `<line class="bl-needle" x1="${px}" y1="${py}" x2="${f(px - 34 * Math.sin(a))}" y2="${f(py - 34 * Math.cos(a))}"/>`)
        + pan(this.left, -1, 'left') + pan(this.right, 1, 'right') + '</svg>';
    }
    render() {
      const o = this.o, act = o.interactive, side = this[o.side];
      this.fig.innerHTML = this.draw();
      const pieces = act && o.palette ? o.palette.slice().sort((a, b) => a - b) : [];
      this.bar.replaceChildren(...pieces.map(d => { const b = LA.h('button', { type: 'button', class: 'btn bl-piece', 'aria-label': LA.t('bl.add', { v: Balance.fmt(d) }), text: Balance.fmt(d), onclick: () => this.add(d) }); b.disabled = this.added >= o.max; return b; }));
      this.bar.hidden = !pieces.length;
      const tools = [];
      if (pieces.length) { const u = LA.h('button', { type: 'button', class: 'btn bl-tool bl-undo', text: LA.t('bl.undo'), onclick: () => this.undo() }), c = LA.h('button', { type: 'button', class: 'btn bl-tool bl-clear', text: LA.t('bl.clear'), onclick: () => this.clear() }); u.disabled = c.disabled = !this.added; tools.push(u, c); }
      this.tools.replaceChildren(...tools); this.tools.hidden = !tools.length;
      this.host.classList.toggle('is-static', !act);
      void side;
    }
    /** Neigung weich zum neuen Wert führen */
    settle() {
      const to = this.target(), from = this.angle, token = ++this.animToken, raf = g.requestAnimationFrame;
      if (!raf || Math.abs(to - from) < 0.05 || (g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches)) { this.angle = to; this.render(); return; }
      const t0 = Date.now(), step = () => { if (token !== this.animToken || !this.host.isConnected) return; const p = Math.min(1, (Date.now() - t0) / 350), e = 1 - Math.pow(1 - p, 3); this.angle = p >= 1 ? to : from + (to - from) * e; this.fig.innerHTML = this.draw(); if (p < 1) raf(step); };
      this.render(); raf(step);
    }
    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { left: this.left.map(x => Object.assign({}, x)), right: this.right.map(x => Object.assign({}, x)), added: this.added, hold: this.o.hold }; }
    setState(state) { if (state.left) this.left = state.left.map(x => Object.assign({}, x)); if (state.right) this.right = state.right.map(x => Object.assign({}, x)); if (state.added != null) this.added = state.added; if (state.hold != null) this.o.hold = state.hold; this.animToken++; this.angle = this.target(); this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    getValue() { const l = sum(this.left), r = sum(this.right), side = this[this.o.side]; return { left: l, right: r, balanced: l === r, tilt: this.target(), pieces: side.slice(side.length - this.added).map(x => x.g).sort((a, b) => b - a), count: this.added }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Schale hervorheben: 'left' | 'right' | null */
    highlight(side) { this.hl = side || null; this.render(); }
    /** Lösung zeigen. steps: {clear:true} · {add:[Gramm]} nacheinander auflegen · {release:true} Waage loslassen · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.solToken || (this.solToken = 1);
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.solToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.clear) { this[this.o.side].splice(this[this.o.side].length - this.added, this.added); this.added = 0; this.settle(); }
          if (st.release) { this.o.hold = false; this.settle(); }
          if (st.add) for (const d of st.add) { if (token !== this.solToken) return; this[this.o.side].push({ g: d }); this.added++; this.settle(); this.live.textContent = Balance.fmt(d); await LA.wait(st.ms || 300); }
        }
        if (token === this.solToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.solToken = (this.solToken || 0) + 1; this.host.remove(); this.handlers = {}; }
    /* ----- Handlungen ----- */
    changed(kind) { this.settle(); const v = this.getValue(); this.live.textContent = LA.t(v.balanced ? 'bl.aria.eq' : v.tilt > 0 ? 'bl.aria.right' : 'bl.aria.left'); this.emit('change', v); this.emit('gesture', { kind }); }
    add(d) { if (!this.o.interactive || this.added >= this.o.max) return false; this[this.o.side].push({ g: d }); this.added++; this.changed('add'); return true; }
    undo() { if (!this.o.interactive || !this.added) return false; this[this.o.side].pop(); this.added--; this.changed('undo'); return true; }
    clear() { if (!this.o.interactive || !this.added) return false; const s = this[this.o.side]; s.splice(s.length - this.added, this.added); this.added = 0; this.changed('clear'); return true; }
    release() { this.o.hold = false; this.settle(); this.emit('change', this.getValue()); }
  }
  LA.Balance = Balance;
})(typeof globalThis !== 'undefined' ? globalThis : this);
