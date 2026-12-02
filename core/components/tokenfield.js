/* tokenfield.js – Plättchenfeld: Fünferfeld (1×5), Zehnerfeld (2×5), Zwanzigerfeld (2×10 mit Lücke nach jeder 5. Spalte),
   Doppel-Zehnerfeld (zwei getrennte 2×5). Wendeplättchen in zwei Farben; die zweite Farbe trägt zusätzlich einen Ring.
   Gesten: leeres Feld antippen = legen · Plättchen antippen = wenden · lange drücken oder nach außen wischen = entfernen ·
           über mehrere Felder ziehen = füllen („mit einem Griff“) · im Streichmodus: antippen = durchstreichen.
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const C = 64, PAD = 12, R = 24;
  const GAP = { '5': 0, '10': 0, '20': 20, 'd10': 48, strip: 20, strip2: 20 };       // strip: Rechenstreifen 1 × 10, strip2: zwei Streifen (W-A1)
  const NS = 'http://www.w3.org/2000/svg';

  class TokenField {
    /* ---------- Rechnen ohne DOM (auch für Generatoren und Tests) ---------- */
    static dims(field) { return { cols: field === '5' || field === '10' ? 5 : 10, rows: field === '5' || field === 'strip' ? 1 : 2, size: field === '5' ? 5 : field === '10' || field === 'strip' ? 10 : 20 }; }
    /** Füllreihenfolge: 'row' = erst die obere Reihe, 'frame' = erst das erste Zehnerfeld (2×5-Block). */
    static order(field, rule) {
      const { cols, rows } = TokenField.dims(field), out = [];
      if (rule === 'frame' && cols === 10) { for (let b = 0; b < 2; b++) for (let r = 0; r < rows; r++) for (let c = 0; c < 5; c++) out.push(r * 10 + b * 5 + c); return out; }
      for (let i = 0; i < cols * rows; i++) out.push(i);
      return out;
    }
    static defaultRule(field, rule) { return field === 'd10' ? 'frame' : (rule === 'frame' ? 'frame' : 'row'); }
    /** Feldbelegung: red rote, dann blue blaue Plättchen; mode 'struct' in Füllreihenfolge, 'random' beliebig verteilt. */
    static layout(field, red, blue, opts) {
      opts = opts || {};
      const { size } = TokenField.dims(field), cells = new Array(size).fill(0);
      let ord = TokenField.order(field, TokenField.defaultRule(field, opts.rule));
      if (opts.mode === 'random') ord = opts.rng.shuffle(ord).slice(0, red + blue).sort((a, b) => a - b);
      for (let i = 0; i < red + blue && i < size; i++) cells[ord[i]] = i < red ? 1 : 2;
      return cells;
    }
    static count(cells, crossed) {
      let red = 0, blue = 0, x = 0;
      cells.forEach((c, i) => { if (c === 1) red++; if (c === 2) blue++; if (c && crossed && crossed[i]) x++; });
      return { total: red + blue, red, blue, crossed: x, rest: red + blue - x };
    }
    /** Liegen die Plättchen strukturiert (lückenlos in Reihen- oder Zehnerfeld-Reihenfolge)? */
    static isStructured(field, cells) {
      const n = cells.filter(Boolean).length;
      return ['row', 'frame'].some(rule => TokenField.order(field, rule).slice(0, n).every(i => cells[i]));
    }
    /** Jede Reihe von links gefüllt (für Verdoppeln: oben und unten gleich)? */
    static rowCounts(field, cells) { const { cols, rows } = TokenField.dims(field); return Array.from({ length: rows }, (_, r) => cells.slice(r * cols, r * cols + cols).filter(Boolean).length); }
    static geometry(field) {
      const { cols, rows } = TokenField.dims(field), gap = GAP[field];
      const x = c => PAD + c * C + (c >= 5 ? gap : 0), y = r => PAD + r * C;
      return { cols, rows, gap, x, y, w: 2 * PAD + cols * C + (cols > 5 ? gap : 0), h: 2 * PAD + rows * C };
    }
    /** SVG-Markup des Feldes (Rahmen, Zellen, Plättchen) – auch für Bildkarten (Memory, Vorlagen). */
    static markup(field, cells, opts) {
      opts = opts || {};
      const G = TokenField.geometry(field), col = opts.colors || ['#d0312d', '#3f72af'], crossed = opts.crossed || [];
      let s = '';
      const blocks = G.cols > 5 ? [[0, 5], [5, 5]] : [[0, 5]];
      if (field === 'd10') for (const [c0] of blocks) s += `<rect class="tf-frame" x="${G.x(c0) - 5}" y="${PAD - 5}" width="${5 * C + 10}" height="${G.rows * C + 10}" rx="12"/>`;
      else s += `<rect class="tf-frame" x="${PAD - 5}" y="${PAD - 5}" width="${G.w - 2 * PAD + 10}" height="${G.rows * C + 10}" rx="12"/>`;
      for (let i = 0; i < G.cols * G.rows; i++) {
        const cx = G.x(i % G.cols), cy = G.y(Math.floor(i / G.cols));
        s += `<rect class="tf-cell${field === 'strip' || field === 'strip2' ? (i % 10 < 5 ? ' is-a' : ' is-b') : ''}" data-i="${i}" x="${cx + 3}" y="${cy + 3}" width="${C - 6}" height="${C - 6}" rx="9"/>`;      // Rechenstreifen: Farbwechsel nach 5
      }
      for (let i = 0; i < cells.length; i++) if (cells[i]) s += TokenField.tokenMarkup(G, i, cells[i], col, crossed[i]);
      return s;
    }
    static tokenMarkup(G, i, color, col, crossed) {
      const cx = G.x(i % G.cols) + C / 2, cy = G.y(Math.floor(i / G.cols)) + C / 2;
      return `<g class="tf-tok tf-c${color}${crossed ? ' is-x' : ''}" data-i="${i}" transform="translate(${cx} ${cy})"><circle r="${R}" fill="${col[color - 1]}" stroke="rgba(0,0,0,.45)" stroke-width="2.5"/>` +
        (color === 2 ? `<circle r="${R - 9}" fill="none" stroke="#fff" stroke-width="3.5"/>` : '') +
        (crossed ? `<path class="tf-x" d="M${-R - 3} ${R + 3}L${R + 3} ${-R - 3}"/>` : '') + '</g>';
    }
    static picture(field, cells, opts) {
      const G = TokenField.geometry(field);
      return `<svg xmlns="${NS}" class="tf-svg tf-pic" viewBox="0 0 ${G.w} ${G.h}" aria-hidden="true">${TokenField.markup(field, cells, opts)}</svg>`;
    }

    /* ---------- Komponente ---------- */
    /** options: { field, colors:[c1,c2], colorNames:[…], interactive, fillRule:'free'|'row'|'frame', mode:'place'|'cross', color:1|2, maxWidthRem } */
    constructor(container, options) {
      this.o = Object.assign({ field: '20', colors: ['#d0312d', '#3f72af'], colorNames: ['rot', 'blau'], interactive: true, fillRule: 'free', mode: 'place', color: 1 }, options);
      this.handlers = {};
      this.gestures = new Map();
      this.cursor = 0;
      this.host = LA.h('div', { class: 'tf' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      container.append(this.host);
      this.setField(this.o.field, true);
    }
    get field() { return this.o.field; }

    setField(field, silent) {
      this.o.field = field;
      const { size } = TokenField.dims(field);
      this.cells = new Array(size).fill(0);
      this.crossed = new Array(size).fill(false);
      this.G = TokenField.geometry(field);
      this.resetStats();
      this.host.replaceChildren();
      const svg = this.svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'tf-svg');
      svg.setAttribute('viewBox', `0 0 ${this.G.w} ${this.G.h}`);
      svg.setAttribute('tabindex', this.o.interactive ? '0' : '-1');
      svg.setAttribute('role', 'group');
      svg.setAttribute('aria-label', LA.t('tf.label'));
      this.host.style.maxWidth = (this.G.w / C * (this.o.cellRem || 3.4)) + 'rem';
      this.host.append(svg, this.live);
      this.cover_ = new LA.Cover(this.host);
      svg.addEventListener('pointerdown', e => this.onDown(e));
      svg.addEventListener('pointermove', e => this.onMove(e));
      svg.addEventListener('pointerup', e => this.onUp(e));
      svg.addEventListener('pointercancel', e => this.onUp(e, true));
      svg.addEventListener('keydown', e => this.onKey(e));
      svg.addEventListener('contextmenu', e => e.preventDefault());
      this.render();
      if (!silent) this.emit('change', this.getValue());
    }

    render() {
      const hl = this.hl || '';
      this.svg.innerHTML = TokenField.markup(this.o.field, this.cells, { colors: this.o.colors, crossed: this.crossed }) + hl +
        `<rect class="tf-cursor" x="${this.G.x(this.cursor % this.G.cols) + 1}" y="${this.G.y(Math.floor(this.cursor / this.G.cols)) + 1}" width="${C - 2}" height="${C - 2}" rx="10"/>`;
      this.svg.classList.toggle('is-static', !this.o.interactive);
      const v = this.getValue(), n = this.o.colorNames;
      this.live.textContent = LA.t(v.total === 1 ? 'tf.live1' : 'tf.live', { total: v.total, red: v.red, blue: v.blue, c1: n[0], c2: n[1] }) + (v.crossed ? ' ' + LA.t('tf.live.x', { x: v.crossed }) : '');
    }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { field: this.o.field, cells: this.cells.slice(), crossed: this.crossed.slice() }; }
    setState(state, opts) {
      if (state.field && state.field !== this.o.field) this.setField(state.field, true);
      const target = state.cells.slice(), tx = (state.crossed || []).slice();
      if (!(opts && opts.animate)) { this.cells = target; this.crossed = target.map((c, i) => !!(c && tx[i])); this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
      // animiert: Plättchen nacheinander legen
      const steps = [];
      this.cells = this.cells.map((c, i) => (target[i] ? c : 0));
      for (const i of TokenField.order(this.o.field, TokenField.defaultRule(this.o.field, this.o.fillRule))) if (target[i] && this.cells[i] !== target[i]) steps.push({ cells: [i], color: target[i] });
      return this.animateSolution(steps).then(() => { this.crossed = target.map((c, i) => !!(c && tx[i])); this.render(); this.emit('change', this.getValue()); });
    }
    getValue() { return TokenField.count(this.cells, this.crossed); }
    setInteractive(on) { this.o.interactive = !!on; this.svg.setAttribute('tabindex', on ? '0' : '-1'); this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Hervorheben für Hilfen: 'group5' (Fünferblöcke), 'rows' (Zehnerreihen), 'empty' (leere Felder), 'row0'/'row1', '' = aus */
    highlight(selector, style) {
      const G = this.G, rects = [], cls = 'tf-hl ' + (style || 'pulse');
      const box = (c0, r0, cn, rn) => rects.push(`<rect class="${cls}" x="${G.x(c0) - 1}" y="${G.y(r0) - 1}" width="${G.x(c0 + cn - 1) + C - G.x(c0) + 2}" height="${rn * C + 2}" rx="12"/>`);
      if (selector === 'group5') for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols; c += 5) box(c, r, 5, 1);
      if (selector === 'rows') for (let r = 0; r < G.rows; r++) rects.push(`<rect class="${cls}" x="${G.x(0) - 1}" y="${G.y(r) - 1}" width="${G.x(G.cols - 1) + C - G.x(0) + 2}" height="${C + 2}" rx="12"/>`);
      if (selector === 'row0' || selector === 'row1') { const r = +selector.slice(3); if (r < G.rows) rects.push(`<rect class="${cls}" x="${G.x(0) - 1}" y="${G.y(r) - 1}" width="${G.x(G.cols - 1) + C - G.x(0) + 2}" height="${C + 2}" rx="12"/>`); }
      if (selector === 'empty') this.cells.forEach((c, i) => { if (!c) box(i % G.cols, Math.floor(i / G.cols), 1, 1); });
      this.hl = rects.join('');
      this.render();
    }
    /** Lösungsweg vorspielen. steps: [{cells:[i…], color:1|2}] legen · {cross:[i…]} streichen · {clear:true} leeren · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.svg.isConnected) return;
          if (st.clear) { this.cells.fill(0); this.crossed.fill(false); this.render(); }
          for (const i of st.cells || []) { if (token !== this.animToken) return; this.cells[i] = st.color || 1; this.crossed[i] = false; this.render(); this.pop(i); await LA.wait(st.fast ? 40 : 110); }
          for (const i of st.cross || []) { if (token !== this.animToken) return; this.crossed[i] = true; this.render(); await LA.wait(110); }
          if (st.pause) await LA.wait(st.pause);
        }
        this.emit('change', this.getValue());
        this.emit('done', this.getValue());
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Werkzeuge ----- */
    setColor(c) { this.o.color = c === 2 ? 2 : 1; }
    setMode(mode) { this.o.mode = mode === 'cross' ? 'cross' : 'place'; this.svg.classList.toggle('is-cross', this.o.mode === 'cross'); }
    setFillRule(rule) { this.o.fillRule = rule; }
    setColors(colors, names) { this.o.colors = colors; if (names) this.o.colorNames = names; this.render(); }
    flipAll() { this.cells = this.cells.map(c => (c ? 3 - c : 0)); this.svg.classList.add('flip-all'); this.render(); this.emit('change', this.getValue()); }
    clear() { this.animToken++; this.cells.fill(0); this.crossed.fill(false); this.resetStats(); this.hl = ''; this.render(); this.emit('change', this.getValue()); }
    resetStats() { this.stats = { taps: 0, drags: 0, dragCells: 0, flips: 0, removes: 0, crosses: 0 }; this.animToken = this.animToken || 0; }
    pop(i) { const el = this.svg.querySelector('.tf-tok[data-i="' + i + '"]'); if (el) el.classList.add('pop'); }

    /** Darf nach der Füllregel auf Feld i gelegt werden? row: erst die obere Reihe · frame: erst das erste Zehnerfeld */
    allowed(i) {
      const rule = this.o.fillRule, { cols, rows } = this.G;
      if (rule === 'row' && rows === 2 && i >= cols) return this.cells.slice(0, cols).every(Boolean);
      if (rule === 'frame' && cols === 10 && i % 10 >= 5) return this.cells.every((c, k) => k % 10 >= 5 || c);
      return true;
    }
    place(i, gs) {
      if (this.cells[i]) return false;
      if (!this.allowed(i)) { if (gs && !gs.ruleSaid) { gs.ruleSaid = true; this.emit('rule', this.o.fillRule); } return false; }
      this.cells[i] = this.o.color;
      this.render(); this.pop(i);
      this.emit('change', this.getValue());
      return true;
    }
    remove(i) { if (!this.cells[i]) return; this.cells[i] = 0; this.crossed[i] = false; this.stats.removes++; this.render(); this.emit('change', this.getValue()); this.emit('gesture', { kind: 'remove', stats: this.stats }); }
    flip(i) { if (!this.cells[i]) return; this.cells[i] = 3 - this.cells[i]; this.stats.flips++; this.render(); const el = this.svg.querySelector('.tf-tok[data-i="' + i + '"]'); if (el) el.classList.add('flip'); this.emit('change', this.getValue()); this.emit('gesture', { kind: 'flip', stats: this.stats }); }
    cross(i) { if (!this.cells[i]) return false; this.crossed[i] = !this.crossed[i]; this.stats.crosses++; this.render(); this.emit('change', this.getValue()); return true; }

    /* ----- Zeiger (Maus, Stift, Finger; mehrere Finger gleichzeitig) ----- */
    point(e) {
      const m = this.svg.getScreenCTM();
      if (!m) return null;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      return { x: p.x, y: p.y };
    }
    cellAt(p) {
      const G = this.G;
      for (let i = 0; i < G.cols * G.rows; i++) { const x = G.x(i % G.cols), y = G.y(Math.floor(i / G.cols)); if (p.x >= x && p.x < x + C && p.y >= y && p.y < y + C) return i; }
      return null;
    }
    inside(p, margin) { return p.x > -margin && p.y > -margin && p.x < this.G.w + margin && p.y < this.G.h + margin; }
    onDown(e) {
      if (!this.o.interactive || this.covered || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const p = this.point(e), i = p && this.cellAt(p);
      if (i == null) return;
      e.preventDefault();
      try { this.svg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
      this.svg.classList.remove('flip-all');
      this.cursor = i;
      const gs = { start: i, cells: [], x0: e.clientX, y0: e.clientY, moved: false };
      this.gestures.set(e.pointerId, gs);
      if (this.o.mode === 'cross') { gs.kind = 'cross'; if (this.cross(i)) gs.cells.push(i); }
      else if (!this.cells[i]) { gs.kind = 'fill'; if (this.place(i, gs)) gs.cells.push(i); }
      else {
        gs.kind = 'token';
        gs.timer = setTimeout(() => { gs.kind = 'done'; this.remove(i); }, 550);       // langes Drücken entfernt
      }
    }
    onMove(e) {
      const gs = this.gestures.get(e.pointerId);
      if (!gs) return;
      const p = this.point(e);
      if (!p) return;
      if (Math.hypot(e.clientX - gs.x0, e.clientY - gs.y0) > 8) gs.moved = true;
      const i = this.cellAt(p);
      if (gs.kind === 'fill' && i != null && !gs.cells.includes(i)) { if (this.place(i, gs)) gs.cells.push(i); }
      else if (gs.kind === 'cross' && i != null && !gs.cells.includes(i)) { if (this.cross(i)) gs.cells.push(i); }
      else if (gs.kind === 'token' && gs.moved) {
        clearTimeout(gs.timer);
        const el = this.svg.querySelector('.tf-tok[data-i="' + gs.start + '"]');      // Plättchen folgt dem Finger
        if (el) { el.setAttribute('transform', `translate(${p.x} ${p.y})`); el.classList.add('is-drag'); el.classList.toggle('is-out', !this.inside(p, 6)); }
      }
    }
    onUp(e, cancelled) {
      const gs = this.gestures.get(e.pointerId);
      if (!gs) return;
      this.gestures.delete(e.pointerId);
      clearTimeout(gs.timer);
      const p = this.point(e);
      if (gs.kind === 'fill' && gs.cells.length) {
        if (gs.cells.length > 1) { this.stats.drags++; this.stats.dragCells += gs.cells.length; } else this.stats.taps++;
        this.emit('gesture', { kind: gs.cells.length > 1 ? 'drag' : 'tap', cells: gs.cells.length, stats: this.stats });
      } else if (gs.kind === 'cross' && gs.cells.length) this.emit('gesture', { kind: 'cross', cells: gs.cells.length, stats: this.stats });
      else if (gs.kind === 'token') {
        if (!gs.moved && !cancelled) this.flip(gs.start);                              // antippen = wenden
        else if (p && !this.inside(p, 6) && !cancelled) this.remove(gs.start);         // nach außen wischen = entfernen
        else {
          const i = p && this.cellAt(p);
          if (i != null && !this.cells[i] && !cancelled && this.allowed(i)) { this.cells[i] = this.cells[gs.start]; this.cells[gs.start] = 0; this.crossed[i] = this.crossed[gs.start]; this.crossed[gs.start] = false; this.emit('change', this.getValue()); }
          this.render();
        }
      }
    }
    /* ----- Tastatur: Pfeile bewegen den Rahmen, Leertaste/Enter legt oder wendet, Entf entfernt ----- */
    onKey(e) {
      if (!this.o.interactive || this.covered) return;
      const { cols, rows } = this.G, i = this.cursor;
      const move = d => { this.cursor = LA.clamp(i + d, 0, cols * rows - 1); this.render(); e.preventDefault(); };
      if (e.key === 'ArrowRight') return move(1);
      if (e.key === 'ArrowLeft') return move(-1);
      if (e.key === 'ArrowDown' && i + cols < cols * rows) return move(cols);
      if (e.key === 'ArrowUp' && i - cols >= 0) return move(-cols);
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault(); e.stopPropagation();
        if (this.o.mode === 'cross') this.cross(i);
        else if (this.cells[i]) this.flip(i);
        else if (this.place(i, {})) { this.stats.taps++; this.emit('gesture', { kind: 'tap', cells: 1, stats: this.stats }); }
      }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); this.remove(i); }
    }
  }
  LA.TokenField = TokenField;
})(typeof globalThis !== 'undefined' ? globalThis : this);
