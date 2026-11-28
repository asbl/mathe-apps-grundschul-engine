/* dotfield.js – Hunderterpunktfeld (10 × 10 mit Fünferlücken) mit Malwinkel: Der Winkel deckt alles außerhalb ab, sichtbar bleiben
   r Reihen mit je c Punkten. Der Winkel rastet auf die Punkte ein (ziehen, antippen oder Pfeiltasten). Eine Zerlegungslinie liegt immer
   zwischen zwei Reihen oder zwei Spalten und teilt das Feld farbig in zwei Teilaufgaben. Drehen vertauscht Reihen und Spalten (Tauschaufgabe).
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const STEP = 36, GAP = 12, PAD = 22, R = 13;
  const pos = i => PAD + i * STEP + (i >= 5 ? GAP : 0) + STEP / 2;      // Mitte von Punkt i (0…9), Fünferlücke nach dem fünften
  const edge = k => (k <= 0 ? PAD - 4 : k >= 10 ? pos(9) + STEP / 2 + 4 : (pos(k - 1) + pos(k)) / 2);      // Grenze nach k Punkten
  const SIZE = edge(10) + PAD - 4;

  class DotField {
    /* ---------- Rechnen ohne DOM ---------- */
    static product(r, c) { return r * c; }
    /** Teilaufgaben einer Zerlegung: split = {dir:'h', at:k} teilt die Reihen (k oben), {dir:'v', at:k} die Spalten (k links) */
    static parts(r, c, split) {
      if (!split || !DotField.validSplit(r, c, split)) return [[r, c]];
      return split.dir === 'h' ? [[split.at, c], [r - split.at, c]] : [[r, split.at], [r, c - split.at]];
    }
    /** Linie liegt zwischen zwei Reihen bzw. Spalten innerhalb des Winkels */
    static validSplit(r, c, split) { return !!split && Number.isInteger(split.at) && split.at >= 1 && split.at <= (split.dir === 'h' ? r : c) - 1 && (split.dir === 'h' || split.dir === 'v'); }
    /** alle Aufgaben r · c (1…10) mit diesem Ergebnis */
    static tasksFor(p) { const out = []; for (let r = 1; r <= 10; r++) for (let c = 1; c <= 10; c++) if (r * c === p) out.push([r, c]); return out; }
    /** Punkt (Reihe, Spalte, 0-basiert) zu einer Stelle im Bild – eingerastet */
    static snap(x, y) { const near = v => { let best = 0; for (let i = 1; i < 10; i++) if (Math.abs(pos(i) - v) < Math.abs(pos(best) - v)) best = i; return best; }; return { row: near(y), col: near(x) }; }
    static get SIZE() { return SIZE; }
    static center(i) { return pos(i); }

    /** options: { r, c (Malwinkel), split:null|{dir,at}, mode:'angle' (Winkel stellen)|'split' (Linie setzen)|'none', splitDir:'h'|'v',
          unit:1|10 (Zehnerstreifen statt Punkte), interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ r: 10, c: 10, split: null, mode: 'none', splitDir: 'h', unit: 1, interactive: true }, options);
      this.handlers = {};
      this.r = this.o.r; this.c = this.o.c; this.split = this.o.split; this.hl = null;
      this.animToken = 0;
      this.stats = { moves: 0, turns: 0 };
      this.host = LA.h('div', { class: 'df' });
      this.box = LA.h('div', { class: 'df-box' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.host.append(this.box, this.live);
      container.append(this.host);
      this.svg = document.createElementNS(NS, 'svg');
      this.svg.setAttribute('class', 'df-svg'); this.svg.setAttribute('viewBox', `0 0 ${SIZE} ${SIZE}`);
      this.box.append(this.svg);
      this.cover_ = new LA.Cover(this.box);
      this.svg.addEventListener('pointerdown', e => this.onDown(e));
      this.svg.addEventListener('keydown', e => this.onKey(e));
      this.render();
      DotField.last = this;
    }

    render() {
      const o = this.o, act = o.interactive && o.mode !== 'none', parts = DotField.validSplit(this.r, this.c, this.split) ? this.split : null;
      const colA = '#d0312d', colB = '#3f72af', colOut = '#d9dde1';
      let s = `<rect x="2" y="2" width="${SIZE - 4}" height="${SIZE - 4}" rx="12" fill="#fff" stroke="#9aa2a8" stroke-width="2"/>`;
      for (let row = 0; row < 10; row++) for (let col = 0; col < 10; col++) {
        const inside = row < this.r && col < this.c, second = parts && (parts.dir === 'h' ? row >= parts.at : col >= parts.at);
        const hlOn = inside && this.hl && row < this.hl.r && col < this.hl.c, fill = !inside ? colOut : hlOn ? '#e08a00' : second ? colB : colA;
        if (o.unit === 10) s += `<rect class="df-dot${inside ? ' is-in' : ''}" x="${pos(col) - 15}" y="${pos(row) - 9}" width="30" height="18" rx="4" fill="${fill}" stroke="rgba(0,0,0,${inside ? .55 : .12})" stroke-width="1.5"/>` + (inside ? `<text x="${pos(col)}" y="${pos(row) + 5}" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">10</text>` : '');
        else s += `<circle class="df-dot${inside ? ' is-in' : ''}" cx="${pos(col)}" cy="${pos(row)}" r="${R}" fill="${fill}" stroke="rgba(0,0,0,${inside ? .55 : .12})" stroke-width="1.5"/>`;
      }
      // Malwinkel: L-förmiger Rahmen an der unteren und rechten Kante des sichtbaren Feldes
      if (this.r > 0 && this.c > 0) {
        const x = edge(this.c), y = edge(this.r);
        s += `<path class="df-angle" d="M${PAD - 10} ${y}H${x}V${PAD - 10}" fill="none" stroke="#2f3437" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
        if (act && o.mode === 'angle') s += `<circle class="df-handle" cx="${x}" cy="${y}" r="15" fill="#fff" stroke="#2f3437" stroke-width="4"/>`;
        if (parts) s += parts.dir === 'h' ? `<line class="df-split" x1="${PAD - 10}" x2="${x}" y1="${edge(parts.at)}" y2="${edge(parts.at)}" stroke="#2f3437" stroke-width="4" stroke-dasharray="8 6"/>`
          : `<line class="df-split" y1="${PAD - 10}" y2="${y}" x1="${edge(parts.at)}" x2="${edge(parts.at)}" stroke="#2f3437" stroke-width="4" stroke-dasharray="8 6"/>`;
      }
      this.svg.innerHTML = s;
      this.svg.setAttribute('tabindex', act ? '0' : '-1');
      this.svg.setAttribute('role', 'img');
      const ps = DotField.parts(this.r, this.c, this.split);
      this.svg.setAttribute('aria-label', LA.t(ps.length > 1 ? 'df.aria.split' : 'df.aria', { r: this.r, c: this.c, p: this.r * this.c * o.unit, a: ps[0][0] + ' · ' + ps[0][1] * o.unit, b: ps[1] ? ps[1][0] + ' · ' + ps[1][1] * o.unit : '' }));
      this.host.classList.toggle('is-static', !act);
      this.live.textContent = this.svg.getAttribute('aria-label');
    }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { r: this.r, c: this.c, split: this.split ? Object.assign({}, this.split) : null }; }
    setState(state) {
      this.animToken++;
      if (state.r != null) this.r = state.r;
      if (state.c != null) this.c = state.c;
      if ('split' in state) this.split = state.split ? Object.assign({}, state.split) : null;
      if (!DotField.validSplit(this.r, this.c, this.split)) this.split = null;
      this.render(); this.emit('change', this.getValue());
      return Promise.resolve();
    }
    getValue() { const split = DotField.validSplit(this.r, this.c, this.split) ? Object.assign({}, this.split) : null; return { r: this.r, c: this.c, product: this.r * this.c * this.o.unit, split, parts: DotField.parts(this.r, this.c, split) }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Teilfeld hervorheben (Kernaufgabe): { r, c } leuchtet oben links · null = aus */
    highlight(part) { this.hl = part && part.r ? { r: part.r, c: part.c } : null; this.render(); }
    /** Lösungsweg vorspielen. steps: {set:{r,c}} Winkel schrittweise stellen · {split:{dir,at}} Linie · {rotate:true} · {hl:{r,c}} · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.set) { while (this.r !== st.set.r || this.c !== st.set.c) { if (token !== this.animToken) return; this.r += Math.sign(st.set.r - this.r); this.c += Math.sign(st.set.c - this.c); if (!DotField.validSplit(this.r, this.c, this.split)) this.split = null; this.render(); await LA.wait(70); } }
          if ('split' in st) { this.split = st.split; this.render(); await LA.wait(350); }
          if ('hl' in st) { this.hl = st.hl; this.render(); await LA.wait(350); }
          if (st.rotate) { this.turn(); await LA.wait(400); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    /** Malwinkel stellen: r Reihen, c Spalten (je 1…10) */
    setAngle(r, c) {
      r = Math.max(1, Math.min(10, r)); c = Math.max(1, Math.min(10, c));
      if (r === this.r && c === this.c) return false;
      this.r = r; this.c = c; this.stats.moves++;
      if (!DotField.validSplit(r, c, this.split)) this.split = null;
      this.render(); this.emit('change', this.getValue());
      return true;
    }
    /** Zerlegungslinie setzen (nur zwischen zwei Reihen bzw. Spalten im Winkel); dieselbe Linie noch einmal: Linie weg */
    setSplit(dir, at) {
      const next = { dir, at };
      if (!DotField.validSplit(this.r, this.c, next)) return false;
      this.split = this.split && this.split.dir === dir && this.split.at === at ? null : next;
      this.render(); this.emit('change', this.getValue());
      return true;
    }
    clearSplit() { this.split = null; this.render(); this.emit('change', this.getValue()); }
    setSplitDir(dir) { this.o.splitDir = dir === 'v' ? 'v' : 'h'; }
    setMode(mode) { this.o.mode = mode; this.render(); }
    /** Drehen um 90°: Reihen und Spalten tauschen (Tauschaufgabe) */
    turn() {
      const r = this.r; this.r = this.c; this.c = r; this.stats.turns++;
      if (this.split) this.split = { dir: this.split.dir === 'h' ? 'v' : 'h', at: this.split.at };
      this.render();
      this.box.classList.remove('df-turn'); void this.box.offsetWidth; this.box.classList.add('df-turn');
      this.emit('change', this.getValue()); this.emit('turn', this.getValue());
    }
    point(e) { const m = this.svg.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: p.x, y: p.y }; }
    apply(p) {
      const s = DotField.snap(p.x, p.y);
      if (this.o.mode === 'angle') return this.setAngle(s.row + 1, s.col + 1);
      return false;
    }
    onDown(e) {
      const o = this.o;
      if (!o.interactive || o.mode === 'none' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const p = this.point(e); if (!p) return;
      if (o.mode === 'split') {                             // antippen: Linie unter der Reihe bzw. rechts der Spalte des Punktes
        const s = DotField.snap(p.x, p.y);
        if (s.row < this.r && s.col < this.c) this.setSplit(o.splitDir, o.splitDir === 'h' ? s.row + 1 : s.col + 1);
        return;
      }
      e.preventDefault();
      this.apply(p);
      const id = e.pointerId;
      const move = ev => { if (ev.pointerId !== id) return; const q = this.point(ev); if (q) this.apply(q); };
      const up = ev => { if (ev.pointerId !== id) return; g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); };
      g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    }
    /** Tastatur: Pfeile verstellen den Winkel bzw. verschieben die Linie, Entf löscht die Linie */
    onKey(e) {
      const o = this.o;
      if (!o.interactive || o.mode === 'none') return;
      const d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
      if (o.mode === 'angle' && d) { e.preventDefault(); this.setAngle(this.r + d[0], this.c + d[1]); }
      if (o.mode === 'split') {
        if (d) { e.preventDefault(); const cur = this.split && this.split.dir === o.splitDir ? this.split.at : 0, at = cur + (o.splitDir === 'h' ? d[0] : d[1]); if (DotField.validSplit(this.r, this.c, { dir: o.splitDir, at })) { this.split = { dir: o.splitDir, at }; this.render(); this.emit('change', this.getValue()); } }
        if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.clearSplit(); }
      }
    }
  }
  LA.DotField = DotField;
})(typeof globalThis !== 'undefined' ? globalThis : this);
