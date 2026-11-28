/* cubes.js – Würfelgebäude in Schrägbild-Ansicht (eigene Isometrie in SVG, keine Bibliothek).
   Ein Gebäude ist ein Bauplan: Höhenzahlen auf einem Raster (heights[y][x], y = 0 ist die hintere Reihe, die letzte Reihe ist vorn; x = 0 ist links).
   Sichtbar sind die Deckflächen, die Vorderseite und die rechte Seite. Antippen eines Feldes setzt einen Würfel auf den Turm,
   im Wegnehm-Modus (oder durch langes Drücken) kommt der oberste Würfel weg. Drehen in 90°-Schritten.
   Verdeckung korrekt durch Zeichnen von hinten nach vorn (Maler-Algorithmus).
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const W = 26, H = 13, Z = 26;                             // halbe Breite, halbe Tiefe und Höhe eines Würfels im Bild

  class Cubes {
    /* ---------- Rechnen ohne DOM ---------- */
    static empty(n) { return Array.from({ length: n }, () => new Array(n).fill(0)); }
    static copy(h) { return h.map(r => r.slice()); }
    static count(h) { return h.reduce((s, r) => s + r.reduce((a, b) => a + b, 0), 0); }
    /** um 90° drehen (von oben gesehen im Uhrzeigersinn) */
    static rotate(h) { const n = h.length, m = h[0].length; return Array.from({ length: m }, (_, y) => Array.from({ length: n }, (_, x) => h[n - 1 - x][y])); }
    /** links und rechts spiegeln */
    static mirror(h) { return h.map(r => r.slice().reverse()); }
    /** leere Ränder abschneiden */
    static crop(h) {
      const ys = h.map((r, y) => (r.some(v => v) ? y : -1)).filter(y => y >= 0), xs = [];
      for (let x = 0; x < (h[0] || []).length; x++) if (h.some(r => r[x])) xs.push(x);
      if (!ys.length) return [];
      return h.slice(ys[0], ys[ys.length - 1] + 1).map(r => r.slice(xs[0], xs[xs.length - 1] + 1));
    }
    static key(h) { return Cubes.crop(h).map(r => r.join(',')).join('/'); }
    /** dasselbe Gebäude, auch wenn es gedreht steht (4 Drehungen, Lage auf dem Raster egal) */
    static same(a, b) { let r = Cubes.copy(b); const k = Cubes.key(a); for (let i = 0; i < 4; i++) { if (Cubes.key(r) === k) return true; r = Cubes.rotate(r); } return false; }
    /** eindeutiger Schlüssel eines Gebäudes unabhängig von der Drehung */
    static canon(h) { let r = Cubes.copy(h), best = null; for (let i = 0; i < 4; i++) { const k = Cubes.key(r); if (best == null || k < best) best = k; r = Cubes.rotate(r); } return best; }
    /** Ansicht von vorn: Höhe je Spalte, von links nach rechts */
    static front(h) { const out = []; for (let x = 0; x < h[0].length; x++) out.push(Math.max(...h.map(r => r[x]))); return out; }
    /** Ansicht von rechts: Höhe je Reihe; links im Bild ist die vordere Reihe */
    static right(h) { return h.map(r => Math.max(...r)).reverse(); }
    /** Ansicht von oben: belegte Felder (1) */
    static top(h) { return h.map(r => r.map(v => (v ? 1 : 0))); }
    /** Ist der Punkt (x, y, z) im Raum von einem Würfel belegt? */
    static solid(h, x, y, z) { const yy = Math.floor(y), xx = Math.floor(x); return z >= 0 && yy >= 0 && xx >= 0 && yy < h.length && xx < h[0].length && h[yy][xx] > z; }
    /** Sieht die Kamera den Punkt? Der Blick geht schräg von vorn-rechts-oben; im Bild liegen Punkte entlang (1, 1, 1) übereinander. */
    static seen(h, x, y, z) { const lim = h.length + h[0].length + 8; for (let t = 0.03; t < lim; t += 0.05) if (Cubes.solid(h, x + t, y + t, z + t)) return false; return true; }
    /** Ist vom Würfel im Turm (y, x) auf Höhe z im Schrägbild etwas zu sehen?
        Im Bild besteht jede Fläche aus zwei Dreiecken, die nur als Ganzes verdeckt werden; geprüft wird je ein Punkt im Inneren jedes Dreiecks
        (nie auf der Grenzlinie – dort ginge der Blick zwischen zwei verdeckenden Würfeln hindurch). */
    static cubeSeen(h, y, x, z) {
      const a = 0.27, b = 0.73, c = 0.7;
      return Cubes.seen(h, x + a, y + b, z + 1.001) || Cubes.seen(h, x + b, y + a, z + 1.001)            // Deckfläche: geteilt entlang der Diagonale von hinten links nach vorn rechts
        || Cubes.seen(h, x + a, y + 1.001, z + c) || Cubes.seen(h, x + c, y + 1.001, z + a)              // Vorderseite: geteilt entlang der Diagonale
        || Cubes.seen(h, x + 1.001, y + a, z + c) || Cubes.seen(h, x + 1.001, y + c, z + a);             // rechte Seite
    }
    /** Zahl der Würfel, von denen im Schrägbild mindestens ein Stück zu sehen ist */
    static visible(h) { let c = 0; for (let y = 0; y < h.length; y++) for (let x = 0; x < h[0].length; x++) for (let z = 0; z < h[y][x]; z++) if (Cubes.cubeSeen(h, y, x, z)) c++; return c; }
    /** zusammenhängend? (Würfeltürme berühren sich an Seiten) */
    static connected(h) {
      const cells = []; h.forEach((r, y) => r.forEach((v, x) => { if (v) cells.push(y + ':' + x); }));
      if (!cells.length) return false;
      const seen = new Set([cells[0]]), todo = [cells[0]];
      while (todo.length) { const [y, x] = todo.pop().split(':').map(Number); for (const [dy, dx] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (y + dy) + ':' + (x + dx); if (cells.includes(k) && !seen.has(k)) { seen.add(k); todo.push(k); } } }
      return seen.size === cells.length;
    }

    /** options: { heights:[[…]], size: Rastergröße (wenn heights fehlt), max: höchster Turm, mode:'build'|'none', xray:false, turn:false (Drehknöpfe),
          tools:true (Knöpfe Bauen/Wegnehmen/Leeren), front:true (Beschriftung „vorn“), small:false, interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ heights: null, size: 3, max: 4, mode: 'build', xray: false, turn: false, tools: true, front: true, small: false, interactive: true }, options);
      this.handlers = {};
      this.h = this.o.heights ? Cubes.copy(this.o.heights) : Cubes.empty(this.o.size);
      this.take = false; this.xray = !!this.o.xray; this.hl = null; this.turns = 0; this.animToken = 0;
      this.host = LA.h('div', { class: 'cu' + (this.o.small ? ' cu-small' : '') });
      this.face = LA.h('div', { class: 'cu-face' });
      this.svg = document.createElementNS(NS, 'svg'); this.svg.setAttribute('class', 'cu-svg');
      this.face.append(this.svg);
      this.bar = LA.h('div', { class: 'cu-bar' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.host.append(this.face, this.bar, this.live);
      container.append(this.host);
      this.cover_ = new LA.Cover(this.face);
      this.render();
      Cubes.last = this;
    }
    /** Bildpunkt einer Raumecke */
    static pt(x, y, z, n) { return [(x - y) * W + n * W, (x + y) * H - z * Z]; }

    render() {
      const o = this.o, h = this.h, n = h.length, m = h[0].length, act = o.interactive && o.mode === 'build', top = (o.mode === 'build' ? Math.max(o.max, ...h.flat()) : Math.max(1, ...h.flat())) * Z;
      const P = (x, y, z) => { const p = Cubes.pt(x, y, z, n); return (p[0] + 4).toFixed(1) + ',' + (p[1] + top + 6).toFixed(1); };
      const poly = (pts, fill, extra) => `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="#22262a" stroke-width="1.6" stroke-linejoin="round"${extra || ''}/>`;
      let s = '';
      // Bodenfelder (antippbar), von hinten nach vorn
      const esc = t => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      // Tastatur: Jedes Bodenfeld ist ein Knopf (Eingabe/Leertaste = antippen, Entf/Rück = Würfel wegnehmen)
      const key = (y, x) => (act ? ` tabindex="0" role="button" aria-label="${esc(LA.t('cu.cell', { r: y + 1, c: x + 1, h: h[y][x] }))}"` : '');
      const focus = act && this.svg.contains(document.activeElement) ? document.activeElement.dataset : null;
      for (let y = 0; y < n; y++) for (let x = 0; x < m; x++) s += poly([P(x, y, 0), P(x + 1, y, 0), P(x + 1, y + 1, 0), P(x, y + 1, 0)], '#eef1f4', ` class="cu-cell" data-y="${y}" data-x="${x}"` + key(y, x));
      // „vorn“ steht unter der vorderen Kante (links unten im Bild)
      if (o.front) s += `<text x="${(m * W / 2 - 4).toFixed(1)}" y="${((n + m) * H + top + 18).toFixed(1)}" font-size="13" font-weight="700" fill="#5d6165" text-anchor="middle">vorn</text>`;
      // Würfel: Reihen von hinten nach vorn, in der Reihe von links nach rechts, im Turm von unten nach oben (Maler-Algorithmus)
      for (let y = 0; y < n; y++) for (let x = 0; x < m; x++) for (let z = 0; z < h[y][x]; z++) {
        const hl = this.hl && this.hl.has(y + ':' + x), op = this.xray ? ' fill-opacity=".28"' : '', d = ` data-y="${y}" data-x="${x}"`;
        s += poly([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], hl ? '#f2b705' : '#e8a13a', op + d + ' class="cu-side"');
        s += poly([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)], hl ? '#c99600' : '#b9741b', op + d + ' class="cu-side"');
        s += poly([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], hl ? '#ffe27a' : '#f7cf8a', op + d + ' class="cu-top"');
      }
      const wpx = (n + m) * W + 8, hpx = (n + m) * H + top + 26;
      this.svg.setAttribute('viewBox', `0 0 ${wpx} ${hpx}`);
      this.svg.style.setProperty('--cu-ratio', String(wpx / hpx));
      this.svg.innerHTML = s;
      this.svg.setAttribute('role', act ? 'group' : 'img'); this.svg.setAttribute('aria-label', LA.t('cu.aria', { n: Cubes.count(h) }));
      if (act) for (const el of this.svg.querySelectorAll('.cu-cell, .cu-top, .cu-side')) this.bind(el);
      if (focus && focus.y != null) { const el = this.svg.querySelector(`.cu-cell[data-y="${focus.y}"][data-x="${focus.x}"]`); if (el) el.focus(); }
      // Knöpfe
      const btn = (key, cls, fn, pressed) => { const b = LA.h('button', { type: 'button', class: 'btn cu-btn ' + cls, text: LA.t(key), onclick: fn }); if (pressed != null) b.setAttribute('aria-pressed', String(pressed)); return b; };
      const parts = [];
      if (act && o.tools) parts.push(btn('cu.add', 'cu-add', () => { this.take = false; this.render(); }, !this.take), btn('cu.take', 'cu-take', () => { this.take = true; this.render(); }, this.take), btn('cu.clear', 'cu-clear', () => this.clear()));
      if (o.turn) parts.push(btn('cu.turn', 'cu-turn', () => this.turn(1)));
      this.bar.replaceChildren(...parts); this.bar.hidden = !parts.length;
      this.host.classList.toggle('is-static', !act);
    }
    /** Antippen und langes Drücken an einer Fläche */
    bind(el) {
      const y = +el.dataset.y, x = +el.dataset.x;
      let timer = null, long = false;
      el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button !== 0) return; long = false; timer = setTimeout(() => { long = true; this.remove(y, x); }, 550); });
      const stop = () => clearTimeout(timer);
      el.addEventListener('pointerup', e => { stop(); if (!long) this.tap(y, x); e.preventDefault(); });
      el.addEventListener('pointerleave', stop); el.addEventListener('pointercancel', stop);
      if (el.classList.contains('cu-cell')) el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.tap(y, x); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.remove(y, x); } });
    }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { heights: Cubes.copy(this.h), xray: this.xray, turns: this.turns }; }
    setState(state) { this.animToken++; if (state.heights) this.h = Cubes.copy(state.heights); if ('xray' in state) this.xray = !!state.xray; this.hl = null; this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    getValue() { return { heights: Cubes.copy(this.h), count: Cubes.count(this.h), front: Cubes.front(this.h), right: Cubes.right(this.h), turns: this.turns }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Türme hervorheben: Liste von „y:x“ · null = aus */
    highlight(list) { this.hl = list && list.length ? new Set(list) : null; this.render(); }
    /** Lösungsweg vorspielen. steps: {heights} Würfel für Würfel aufbauen · {xray:true|false} · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if ('xray' in st) { this.xray = !!st.xray; this.render(); }
          if (st.heights) { const goal = st.heights; this.h = Cubes.empty(goal.length).map((r, y) => goal[y].map(() => 0)); this.render(); for (let y = 0; y < goal.length; y++) for (let x = 0; x < goal[y].length; x++) for (let z = 0; z < goal[y][x]; z++) { if (token !== this.animToken) return; this.h[y][x]++; this.render(); await LA.wait(st.ms || 90); } }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    changed() { this.render(); this.live.textContent = LA.t('cu.aria', { n: Cubes.count(this.h) }); this.emit('change', this.getValue()); }
    /** Feld antippen: Würfel auf den Turm setzen (im Wegnehm-Modus: obersten Würfel wegnehmen) */
    tap(y, x) { if (!this.o.interactive || this.o.mode !== 'build') return; if (this.take) return this.remove(y, x); if (this.h[y][x] >= this.o.max) return; this.h[y][x]++; this.changed(); }
    remove(y, x) { if (!this.o.interactive || this.o.mode !== 'build' || !this.h[y][x]) return; this.h[y][x]--; this.changed(); }
    /** Gebäude um 90° drehen (k Vierteldrehungen) */
    turn(k) { for (let i = 0; i < ((k % 4) + 4) % 4; i++) this.h = Cubes.rotate(this.h); this.turns = (this.turns + k + 400) % 4; this.changed(); this.emit('turn', this.turns); }
    setXray(on) { this.xray = !!on; this.render(); }
    clear() { this.animToken++; this.h = this.h.map(r => r.map(() => 0)); this.hl = null; this.take = false; this.changed(); }
  }
  LA.Cubes = Cubes;
})(typeof globalThis !== 'undefined' ? globalThis : this);
