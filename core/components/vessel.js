/* vessel.js – Gefäße für Hohlmaße (E7): Messbecher, Flasche, Tasse, Eimer, Gläser, Schale als SVG.
   Jedes Gefäß hat ein Profil (halbe Breite über der Höhe, drehsymmetrisch gedacht) und daraus eine Volumen-Höhe-Tabelle:
   Querschnitt ∝ Breite², Volumen = Summe der Scheiben. Füllstände sind so auch bei nicht-zylindrischen Gefäßen plausibel
   (eine Flasche füllt sich im Hals schneller). Ablesen am Meniskus vereinfacht: waagerechte Linie.

   const v = LA.Vessel.make('flasche', 1500); LA.Vessel.heightFor(v, 750) → 0…1; LA.Vessel.volumeAt(v, 0.5) → ml
   const view = new LA.Vessel.View(box, { kind: 'becher', cap: 1000, ml: 300, scale: { step: 50, label: 100 }, w: 140, h: 220, name: 'A' });
   view.set(ml, animate) · view.ml · view.el */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const N = 240;                                   // Scheiben der Volumen-Höhe-Tabelle
  /** Profile: [Höhe 0…1 von unten, halbe Breite 0…1]; Seitenverhältnis Breite : Höhe des Rahmens */
  const SHAPES = {
    becher: { p: [[0, 0.82], [1, 0.92]], aspect: 0.7 },
    zylinder: { p: [[0, 0.9], [1, 0.9]], aspect: 0.6 },
    glas: { p: [[0, 0.5], [1, 0.5]], aspect: 0.3 },                         // hoch und schmal
    schale: { p: [[0, 0.45], [0.35, 0.85], [1, 1]], aspect: 1.5 },          // breit und flach
    tasse: { p: [[0, 0.72], [1, 0.9]], aspect: 0.95 },
    eimer: { p: [[0, 0.7], [1, 1]], aspect: 0.95 },
    flasche: { p: [[0, 0.85], [0.6, 0.85], [0.78, 0.3], [1, 0.26]], aspect: 0.42 },
    kegel: { p: [[0, 0.12], [1, 1]], aspect: 0.9 }
  };
  const halfAt = (prof, y) => { for (let i = 1; i < prof.length; i++) { const [y0, w0] = prof[i - 1], [y1, w1] = prof[i]; if (y <= y1 || i === prof.length - 1) { const t = y1 === y0 ? 0 : Math.max(0, Math.min(1, (y - y0) / (y1 - y0))); return w0 + (w1 - w0) * t; } } return prof[0][1]; };

  const V = {
    SHAPES,
    make(kind, cap) {
      const s = SHAPES[kind] || SHAPES.becher, table = [0];
      let sum = 0;
      for (let i = 0; i < N; i++) { const w = halfAt(s.p, (i + 0.5) / N); sum += w * w; table.push(sum); }
      return { kind, cap, aspect: s.aspect, profile: s.p, table: table.map(x => x / sum * cap) };
    },
    /** Volumen bis zur Höhe y (0…1) */
    volumeAt(v, y) { const f = Math.max(0, Math.min(1, y)) * N, i = Math.floor(f); return i >= N ? v.cap : v.table[i] + (v.table[i + 1] - v.table[i]) * (f - i); },
    /** Höhe (0…1) für ml */
    heightFor(v, ml) {
      const m = Math.max(0, Math.min(v.cap, ml)); let lo = 0, hi = N;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (v.table[mid] <= m) lo = mid; else hi = mid; }
      const a = v.table[lo], b = v.table[lo + 1] == null ? a : v.table[lo + 1];
      return (lo + (b > a ? (m - a) / (b - a) : 0)) / N;
    },
    halfAt
  };

  class View {
    constructor(container, opts) {
      this.o = Object.assign({ kind: 'becher', cap: 1000, ml: 0, scale: null, w: 140, h: 220, name: '', color: '#5aa9e6' }, opts);
      this.v = V.make(this.o.kind, this.o.cap);
      this.ml = this.o.ml;
      this.svg = document.createElementNS(NS, 'svg');
      const pad = 26, labW = this.o.scale ? 64 : 8;
      this.box = { pad, labW, W: this.o.w, H: this.o.h };
      this.svg.setAttribute('viewBox', `${-labW} ${-pad} ${this.o.w + labW + 8} ${this.o.h + pad + 10}`);
      this.svg.setAttribute('width', this.o.w + labW + 8); this.svg.setAttribute('height', this.o.h + pad + 10);
      this.svg.setAttribute('class', 'vs vs-' + this.o.kind); this.svg.setAttribute('role', 'img');
      this.el = LA.h('figure', { class: 'vs-fig' }, this.svg, this.o.name ? LA.h('figcaption', { class: 'vs-name', text: this.o.name }) : null);
      container.append(this.el);
      this.render();
    }
    /** x-Koordinaten des Gefäßrandes in Höhe y (0 unten … 1 oben) */
    edge(y) { const W = this.box.W, hw = V.halfAt(this.v.profile, y) * W / 2; return [W / 2 - hw, W / 2 + hw]; }
    Y(y) { return this.box.H * (1 - y); }
    render() {
      const W = this.box.W, H = this.box.H, n = 40, left = [], right = [];
      for (let i = 0; i <= n; i++) { const y = i / n, [a, b] = this.edge(y); left.push([a, this.Y(y)]); right.push([b, this.Y(y)]); }
      const outline = 'M' + left.map(p => p.map(x => x.toFixed(1)).join(' ')).join('L') + 'L' + right.slice().reverse().map(p => p.map(x => x.toFixed(1)).join(' ')).join('L');
      const lvl = V.heightFor(this.v, this.ml), wl = [], wr = [];
      for (let i = 0; i <= n; i++) { const y = Math.min(lvl, i / n * lvl), [a, b] = this.edge(y); wl.push([a, this.Y(y)]); wr.push([b, this.Y(y)]); }
      const water = this.ml > 0 ? 'M' + wl.map(p => p.map(x => x.toFixed(1)).join(' ')).join('L') + 'L' + wr.slice().reverse().map(p => p.map(x => x.toFixed(1)).join(' ')).join('L') + 'Z' : '';
      let s = `<path class="vs-water" d="${water}" fill="${this.o.color}"/>`;
      if (this.ml > 0) { const [a, b] = this.edge(lvl); s += `<line class="vs-level" x1="${a.toFixed(1)}" y1="${this.Y(lvl).toFixed(1)}" x2="${b.toFixed(1)}" y2="${this.Y(lvl).toFixed(1)}"/>`; }
      s += `<path class="vs-glass" d="${outline}"/>`;
      const sc = this.o.scale;
      if (sc) {
        for (let m = sc.step; m <= this.o.cap + 1e-9; m += sc.step) {
          const y = V.heightFor(this.v, m), [a] = this.edge(y), big = Math.abs(m / sc.label - Math.round(m / sc.label)) < 1e-9;
          s += `<line class="vs-tick${big ? ' is-big' : ''}" x1="${a.toFixed(1)}" y1="${this.Y(y).toFixed(1)}" x2="${(a + (big ? 22 : 12)).toFixed(1)}" y2="${this.Y(y).toFixed(1)}"/>`;
          if (big) s += `<text class="vs-lab" x="${(a - 6).toFixed(1)}" y="${this.Y(y).toFixed(1)}">${sc.fmt ? sc.fmt(m) : LA.fmt(m)}</text>`;
        }
        if (sc.unit) s += `<text class="vs-unit" x="${(W / 2).toFixed(1)}" y="${(-8).toFixed(1)}">${sc.unit}</text>`;
      }
      this.svg.innerHTML = s;
      this.svg.setAttribute('aria-label', (this.o.name ? this.o.name + ': ' : '') + LA.t('vs.aria', { kind: LA.t('vs.kind.' + this.o.kind) }));
    }
    set(ml, animate) {
      const to = Math.max(0, Math.min(this.o.cap, ml));
      if (!animate || LA.reducedMotion || typeof requestAnimationFrame !== 'function') { this.ml = to; this.render(); return Promise.resolve(); }
      const from = this.ml, t0 = performance.now(), dur = 700, token = (this.token = (this.token || 0) + 1);
      return new Promise(res => {
        const step = now => { if (token !== this.token) return res(); const t = Math.min(1, (now - t0) / dur); this.ml = from + (to - from) * t; this.render(); if (t < 1) requestAnimationFrame(step); else { this.ml = to; this.render(); res(); } };
        requestAnimationFrame(step);
      });
    }
    destroy() { this.token = (this.token || 0) + 1; this.el.remove(); }
  }
  V.View = View;
  LA.Vessel = V;
})(typeof globalThis !== 'undefined' ? globalThis : this);
