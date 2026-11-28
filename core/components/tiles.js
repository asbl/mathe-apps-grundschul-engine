/* tiles.js – Legeplättchen auf dem Kästchenraster: Quadrat, Dreieck (halbes Quadrat), Winkelstein, Tangram-Teile, 12 Pentominos.
   Jedes Kästchen besteht aus vier Vierteldreiecken (oben, rechts, unten, links). Ein Plättchen ist eine Menge solcher Viertel;
   Drehen (90°) und Wenden bilden Viertel auf Viertel ab. Geprüft wird über die Abdeckung der Viertel (Rasterisierung),
   Lösungen sucht ein allgemeiner Löser (exakte Überdeckung) – nichts ist fest hinterlegt.
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const CEN = [[0.5, 1 / 6], [5 / 6, 0.5], [0.5, 5 / 6], [1 / 6, 0.5]];                 // Schwerpunkte der Viertel N, O, S, W
  const inPoly = (px, py, poly) => { let inside = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside; } return inside; };
  /** Vieleck mit ganzzahligen Ecken (Kanten waagerecht, senkrecht oder diagonal) → Viertel [x, y, q] */
  const raster = poly => { const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), out = []; for (let y = Math.min(...ys); y < Math.max(...ys); y++) for (let x = Math.min(...xs); x < Math.max(...xs); x++) for (let q = 0; q < 4; q++) if (inPoly(x + CEN[q][0], y + CEN[q][1], poly)) out.push([x, y, q]); return out; };
  const cells = list => list.reduce((a, c) => a.concat([0, 1, 2, 3].map(q => [c[0], c[1], q])), []);
  const cmp = (a, b) => a[1] - b[1] || a[0] - b[0] || a[2] - b[2];
  const norm = qs => { const mx = Math.min(...qs.map(q => q[0])), my = Math.min(...qs.map(q => q[1])); return qs.map(q => [q[0] - mx, q[1] - my, q[2]]).sort(cmp); };
  const DEF = {
    sq: { q: cells([[0, 0]]), color: '#f6c453' }, tri: { q: raster([[0, 0], [1, 0], [0, 1]]), color: '#7cc6a4' }, win: { q: cells([[0, 0], [0, 1], [1, 1]]), color: '#8fb8ee' },
    tL: { q: raster([[0, 0], [4, 0], [2, 2]]), color: '#e98b7b' }, tM: { q: raster([[0, 0], [2, 0], [0, 2]]), color: '#f6c453' }, tS: { q: raster([[0, 0], [2, 0], [1, 1]]), color: '#7cc6a4' },
    tQ: { q: raster([[1, 0], [2, 1], [1, 2], [0, 1]]), color: '#8fb8ee' }, tP: { q: raster([[0, 0], [2, 0], [3, 1], [1, 1]]), color: '#c9a3e6' }
  };
  const PENT = { F: '10 20 01 11 12', I: '00 01 02 03 04', L: '00 01 02 03 13', N: '10 11 02 12 03', P: '00 10 01 11 02', T: '00 10 20 11 12', U: '00 20 01 11 21', V: '00 01 02 12 22', W: '00 01 11 12 22', X: '10 01 11 21 12', Y: '10 01 11 12 13', Z: '00 10 11 12 22' };
  const PCOL = ['#e98b7b', '#f6c453', '#7cc6a4', '#8fb8ee', '#c9a3e6', '#f2a65a', '#9bd0d9', '#d8c06a', '#b7d98b', '#e7a1c4', '#a9b4e8', '#c8b29a'];
  Object.keys(PENT).forEach((k, i) => { DEF['p' + k] = { q: cells(PENT[k].split(' ').map(s => [Number(s[0]), Number(s[1])])), color: PCOL[i] }; });
  for (const k of Object.keys(DEF)) DEF[k].q = norm(DEF[k].q);
  const ORI = {};
  const key = (x, y, q) => (y * 64 + x) * 4 + q;                                         // Schlüssel eines Viertels (x, y < 64)
  const unkey = k => [(k >> 2) % 64, Math.floor((k >> 2) / 64), k & 3];

  class Tiles {
    static get TYPES() { return Object.keys(DEF); }
    static get PENTOMINOS() { return Object.keys(PENT).map(k => 'p' + k); }
    static get TANGRAM() { return ['tL', 'tL', 'tM', 'tS', 'tS', 'tQ', 'tP']; }
    static color(type) { return DEF[type].color; }
    static raster(poly) { return raster(poly); }
    static key(x, y, q) { return key(x, y, q); }
    static unkey(k) { return unkey(k); }
    /** Viertel eines Plättchens in einer Lage (rot 0–3 Vierteldrehungen im Uhrzeigersinn, flip gewendet), auf (0,0) geschoben */
    static shape(type, rot, flip) {
      const id = type + ':' + ((rot % 4) + 4) % 4 + (flip ? 'f' : ''); if (ORI[id]) return ORI[id];
      let qs = DEF[type].q.map(q => (flip ? [-q[0] - 1, q[1], q[2] === 1 ? 3 : q[2] === 3 ? 1 : q[2]] : q.slice()));
      for (let i = 0; i < ((rot % 4) + 4) % 4; i++) qs = qs.map(q => [-q[1] - 1, q[0], (q[2] + 1) % 4]);
      qs = norm(qs); const s = { q: qs, w: Math.max(...qs.map(q => q[0])) + 1, h: Math.max(...qs.map(q => q[1])) + 1, sig: qs.map(q => q.join(',')).join(';') };
      return (ORI[id] = s);
    }
    /** alle verschiedenen Lagen eines Plättchens */
    static orientations(type, allowFlip) { const seen = new Set(), out = []; for (const flip of (allowFlip === false ? [false] : [false, true])) for (let rot = 0; rot < 4; rot++) { const s = Tiles.shape(type, rot, flip); if (!seen.has(s.sig)) { seen.add(s.sig); out.push({ rot, flip, s }); } } return out; }
    /** Schlüssel der Viertel eines gelegten Plättchens */
    static keys(p) { return Tiles.shape(p.type, p.rot || 0, !!p.flip).q.map(q => key(q[0] + p.x, q[1] + p.y, q[2])); }
    /** Fläche in Kästchen (4 Viertel = 1 Kästchen) */
    static area(keys) { return keys.length / 4; }
    /** Maske aus ganzen Kästchen */
    static cellMask(list) { return cells(list).map(q => key(q[0], q[1], q[2])).sort((a, b) => a - b); }
    /** Umfang einer Figur aus ganzen Kästchen (in Kästchenlängen) */
    static perimeter(list) { const s = new Set(list.map(c => c[0] + ',' + c[1])); let p = 0; for (const [x, y] of list) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!s.has((x + dx) + ',' + (y + dy))) p++; return p; }
    /** hängen die Kästchen über Kanten zusammen? */
    static connected(list) { if (!list.length) return false; const s = new Set(list.map(c => c[0] + ',' + c[1])), seen = new Set([list[0][0] + ',' + list[0][1]]), todo = [list[0]]; while (todo.length) { const [x, y] = todo.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + dx) + ',' + (y + dy); if (s.has(k) && !seen.has(k)) { seen.add(k); todo.push([x + dx, y + dy]); } } } return seen.size === s.size; }
    /** kleine feste Zeichnung einer Figur aus Kästchen (ohne Bedienung) */
    static mini(list, opts) { const o = Object.assign({ s: 22, grid: true, color: '#f6c453' }, opts), w = Math.max(...list.map(c => c[0])) + 1, h = Math.max(...list.map(c => c[1])) + 1, S = o.s, set = new Set(list.map(c => c[0] + ',' + c[1])); let d = '', body = '';
      for (const [x, y] of list) { body += `<rect x="${x * S}" y="${y * S}" width="${S}" height="${S}" fill="${o.color}" stroke="${o.grid ? '#7a6a2a' : o.color}" stroke-width="${o.grid ? 1 : 1.5}"/>`; [[0, -1, 0, 0, 1, 0], [1, 0, 1, 0, 1, 1], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1]].forEach(e => { if (!set.has((x + e[0]) + ',' + (y + e[1]))) d += `M${(x + e[2]) * S} ${(y + e[3]) * S}L${(x + e[4]) * S} ${(y + e[5]) * S}`; }); }
      return `<svg class="tl-mini" viewBox="-2 -2 ${w * S + 4} ${h * S + 4}" width="${w * S + 4}" height="${h * S + 4}" aria-hidden="true">${body}<path d="${d}" fill="none" stroke="#22262a" stroke-width="2.5" stroke-linecap="round"/></svg>`; }
    /** Löser: Maske (Schlüsselliste) mit genau diesen Plättchen lückenlos und ohne Überlappung belegen → Lagen [{type, rot, flip, x, y}] oder null */
    static solve(mask, types, opts) {
      const o = Object.assign({ flip: true, limit: 200000 }, opts), target = mask.slice().sort((a, b) => a - b), free = new Set(target), used = types.map(() => false), out = []; let steps = 0;
      if (types.reduce((a, t) => a + DEF[t].q.length, 0) !== target.length) return null;
      const oris = types.map(t => Tiles.orientations(t, o.flip));
      const rec = () => {
        let first = -1; for (const k of target) if (free.has(k)) { first = k; break; }
        if (first < 0) return true;
        if (++steps > o.limit) return false;
        const [fx, fy, fq] = unkey(first), tried = new Set();
        for (let i = 0; i < types.length; i++) {
          if (used[i] || tried.has(types[i])) continue; tried.add(types[i]);
          for (const or of oris[i]) {
            const q0 = or.s.q[0]; if (q0[2] !== fq) continue;
            const dx = fx - q0[0], dy = fy - q0[1]; if (dx < 0 && or.s.q.some(q => q[0] + dx < 0)) continue;
            const ks = or.s.q.map(q => key(q[0] + dx, q[1] + dy, q[2])); if (or.s.q.some(q => q[0] + dx < 0 || q[0] + dx > 63) || !ks.every(k => free.has(k))) continue;
            ks.forEach(k => free.delete(k)); used[i] = true; out.push({ type: types[i], rot: or.rot, flip: or.flip, x: dx, y: dy, i });
            if (rec()) return true;
            out.pop(); used[i] = false; ks.forEach(k => free.add(k));
          }
        }
        return false;
      };
      return rec() ? out.slice().sort((a, b) => a.i - b.i).map(p => ({ type: p.type, rot: p.rot, flip: p.flip, x: p.x, y: p.y })) : null;
    }
    /** passt irgendein Plättchen der Liste noch auf das Brett (w × h) mit den belegten Schlüsseln? */
    static canPlace(w, h, taken, types) { const t = taken instanceof Set ? taken : new Set(taken); for (const type of types) for (const or of Tiles.orientations(type, true)) for (let y = 0; y + or.s.h <= h; y++) for (let x = 0; x + or.s.w <= w; x++) if (or.s.q.every(q => !t.has(key(q[0] + x, q[1] + y, q[2])))) return { type, rot: or.rot, flip: or.flip, x, y }; return null; }

    /** options: { w, h (Brett in Kästchen), target: [Schlüssel] | null (Umriss), grid:true (Kästchenlinien zeigen), pieces: [Typ, …] (Vorrat),
          minRows: Mindesthöhe der Zeichnung in Kästchen, Vorratsteile mit fixed:true liegen fest, paint: n | 0 (statt Vorrat: Kästchen antippen legt ein Quadrat, höchstens n), flip:true (Wenden erlaubt), trayCols: Breite des Vorrats, interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ w: 6, h: 6, target: null, grid: true, pieces: [], paint: 0, flip: true, trayCols: 0, interactive: true }, options);
      this.handlers = {}; this.animToken = 0; this.sel = -1; this.drag = null; this.hl = null;
      this.pieces = this.o.pieces.map(p => (typeof p === 'string' ? { type: p, rot: 0, flip: false, x: null, y: null } : Object.assign({ rot: 0, flip: false, x: null, y: null }, p)));
      this.host = LA.h('div', { class: 'tl' });
      this.wrap = LA.h('div', { class: 'tl-wrap' });
      this.fig = LA.h('div', { class: 'tl-fig' });
      this.bar = LA.h('div', { class: 'tl-bar' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.wrap.append(this.fig); this.host.append(this.wrap, this.bar, this.live); container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      this.fig.addEventListener('pointerdown', e => this.down(e));
      this.fig.addEventListener('pointermove', e => this.move(e));
      const up = e => this.up(e);
      this.fig.addEventListener('pointerup', up); this.fig.addEventListener('pointercancel', () => { this.drag = null; this.render(); });
      this.layout(); this.render();
      Tiles.last = this;
    }
    /** Vorrat unter dem Brett in Reihen anordnen (Platz je Plättchen nach seiner größten Ausdehnung) */
    layout() {
      const o = this.o, cols = Math.max(o.w, o.trayCols || 0); let x = 0, y = o.h + 1, rowH = 0; this.home = [];
      this.pieces.forEach((p, i) => { if (p.fixed) { this.home[i] = { x: 0, y: 0, box: 1 }; return; } const s0 = Tiles.shape(p.type, 0, false), box = Math.max(s0.w, s0.h); if (x + box > cols && x > 0) { x = 0; y += rowH + 0.5; rowH = 0; } this.home[i] = { x, y, box }; x += box + 0.5; rowH = Math.max(rowH, box); });
      this.cols = cols; this.rows = Math.max(o.minRows || 0, this.pieces.some(p => !p.fixed) && !o.paint ? y + rowH : o.h);
      this.ox = (cols - o.w) / 2;
    }
    posOf(i) { const p = this.pieces[i]; if (this.drag && this.drag.i === i) return { x: this.drag.x, y: this.drag.y }; if (p.x != null) return { x: p.x + this.ox, y: p.y }; const s = Tiles.shape(p.type, p.rot, p.flip), hm = this.home[i]; return { x: hm.x + (hm.box - s.w) / 2, y: hm.y + (hm.box - s.h) / 2 }; }
    taken(except) { const t = new Set(); this.pieces.forEach((p, i) => { if (i !== except && p.x != null) for (const k of Tiles.keys(p)) t.add(k); }); return t; }
    fits(i, x, y, rot, flip) { const p = this.pieces[i], s = Tiles.shape(p.type, rot != null ? rot : p.rot, flip != null ? flip : p.flip); if (x < 0 || y < 0 || x + s.w > this.o.w || y + s.h > this.o.h) return false; const t = this.taken(i); return s.q.every(q => !t.has(key(q[0] + x, q[1] + y, q[2]))); }
    render() {
      const o = this.o, S = 40, f = n => (n * S).toFixed(1), W = this.cols * S, H = this.rows * S, ox = this.ox;
      const tri = (x, y, q) => { const a = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], c = [x + 0.5, y + 0.5], p = [a[q], a[(q + 1) % 4], c]; return p.map(v => f(v[0]) + ',' + f(v[1])).join(' '); };
      let s = `<svg class="tl-svg" viewBox="0 0 ${W} ${H}" style="max-width:${(W * 1.5).toFixed(0)}px" role="img" aria-label="${LA.t('tl.aria', { n: this.pieces.filter(p => p.x != null).length })}">`;
      s += `<rect class="tl-board" x="${f(ox)}" y="0" width="${f(o.w)}" height="${f(o.h)}"/>`;
      if (o.target) for (const k of o.target) { const [x, y, q] = unkey(k); s += `<polygon class="tl-target${this.hl ? ' is-hl' : ''}" points="${tri(x + ox, y, q)}"/>`; }
      if (o.grid) { for (let x = 0; x <= o.w; x++) s += `<line class="tl-grid" x1="${f(x + ox)}" y1="0" x2="${f(x + ox)}" y2="${f(o.h)}"/>`; for (let y = 0; y <= o.h; y++) s += `<line class="tl-grid" x1="${f(ox)}" y1="${f(y)}" x2="${f(ox + o.w)}" y2="${f(y)}"/>`; }
      if (o.target) s += this.outline(o.target.map(unkey), ox, 0, 'tl-edge');
      const order = this.pieces.map((_, i) => i).sort((a, b) => (a === this.sel) - (b === this.sel) || ((this.drag && this.drag.i === a) ? 1 : 0) - ((this.drag && this.drag.i === b) ? 1 : 0));
      for (const i of order) {
        const p = this.pieces[i], sh = Tiles.shape(p.type, p.rot, p.flip), pos = this.posOf(i);
        s += `<g class="tl-piece${p.fixed ? ' is-fixed' : ''}${i === this.sel ? ' is-sel' : ''}${p.x == null ? ' is-tray' : ''}" data-i="${i}">` + sh.q.map(q => `<polygon points="${tri(q[0] + pos.x, q[1] + pos.y, q[2])}" fill="${DEF[p.type].color}" stroke="${DEF[p.type].color}"/>`).join('') + this.outline(sh.q, pos.x, pos.y, 'tl-out') + '</g>';
      }
      this.fig.innerHTML = s + '</svg>';
      const act = o.interactive, p = this.sel >= 0 ? this.pieces[this.sel] : null, btn = (cls, label, fn, dis) => { const b = LA.h('button', { type: 'button', class: 'btn tl-btn ' + cls, text: label, onclick: fn }); b.disabled = !!dis; return b; };
      const parts = [];
      if (act && !o.paint && this.pieces.length) { parts.push(btn('tl-rot', LA.t('tl.rot'), () => this.rotate(), !p)); if (o.flip) parts.push(btn('tl-flip', LA.t('tl.flip'), () => this.flip(), !p)); parts.push(btn('tl-home', LA.t('tl.home'), () => this.toTray(), !p || p.x == null)); }
      if (act && o.paint) parts.push(btn('tl-clear', LA.t('tl.clear'), () => this.clear(), !this.pieces.length));
      this.bar.replaceChildren(...parts); this.bar.hidden = !parts.length;
      this.host.classList.toggle('is-static', !act);
    }
    /** Randlinien einer Viertelmenge: alle Kanten, die nur einmal vorkommen */
    outline(qs, dx, dy, cls) {
      const S = 40, edges = new Map(), add = (a, b) => { const k = a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]) ? a + '|' + b : b + '|' + a; edges.set(k, (edges.get(k) || 0) + 1); };
      for (const [x, y, q] of qs) { const a = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], c = [x + 0.5, y + 0.5]; add(a[q], a[(q + 1) % 4]); add(a[q], c); add(a[(q + 1) % 4], c); }
      let d = ''; for (const [k, n] of edges) if (n === 1) { const [a, b] = k.split('|').map(v => v.split(',').map(Number)); d += `M${((a[0] + dx) * S).toFixed(1)} ${((a[1] + dy) * S).toFixed(1)}L${((b[0] + dx) * S).toFixed(1)} ${((b[1] + dy) * S).toFixed(1)}`; }
      return `<path class="${cls}" d="${d}"/>`;
    }
    pt(e) { const svg = this.fig.firstChild, m = svg.getScreenCTM(); if (!m) return { x: -1, y: -1 }; const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: q.x / 40, y: q.y / 40 }; }
    /** Bildschirmpunkt der Mitte eines Brettkästchens (für Tests und Zeigehilfen) */
    screen(x, y) { const svg = this.fig.firstChild, q = new DOMPoint((x + 0.5 + this.ox) * 40, (y + 0.5) * 40).matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; }
    /** Bildschirmpunkt der Mitte eines Plättchens */
    screenOf(i) { const s = Tiles.shape(this.pieces[i].type, this.pieces[i].rot, this.pieces[i].flip), pos = this.posOf(i), c = s.q[Math.floor(s.q.length / 2)], svg = this.fig.firstChild, q = new DOMPoint((pos.x + c[0] + [0.5, 5 / 6, 0.5, 1 / 6][c[2]]) * 40, (pos.y + c[1] + [1 / 6, 0.5, 5 / 6, 0.5][c[2]]) * 40).matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; }
    down(e) {
      if (!this.o.interactive || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const pt = this.pt(e), gEl = e.target.closest ? e.target.closest('.tl-piece') : null, cx = Math.floor(pt.x - this.ox), cy = Math.floor(pt.y);
      if (this.o.paint) { if (cx >= 0 && cy >= 0 && cx < this.o.w && cy < this.o.h) this.toggle(cx, cy); return; }
      if (gEl && !this.pieces[Number(gEl.getAttribute('data-i'))].fixed) { const i = Number(gEl.getAttribute('data-i')), pos = this.posOf(i); this.sel = i; this.drag = { i, x: pos.x, y: pos.y, dx: pt.x - pos.x, dy: pt.y - pos.y, sx: pt.x, sy: pt.y, moved: false }; try { this.fig.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } e.preventDefault(); this.render(); return; }
      if (this.sel >= 0 && cx >= 0 && cy >= 0 && cx < this.o.w && cy < this.o.h) this.place(this.sel, cx, cy);   // Antippen: gewähltes Plättchen hierher legen
    }
    move(e) { const d = this.drag; if (!d) return; const pt = this.pt(e); if (Math.abs(pt.x - d.sx) + Math.abs(pt.y - d.sy) > 0.25) d.moved = true; d.x = pt.x - d.dx; d.y = pt.y - d.dy; this.render(); }
    up() {
      const d = this.drag; if (!d) return; this.drag = null;
      if (d.moved) { const x = Math.round(d.x - this.ox), y = Math.round(d.y); if (this.fits(d.i, x, y)) { const p = this.pieces[d.i]; p.x = x; p.y = y; this.changed('place'); return; } if (d.y > this.o.h - 0.3 && this.pieces[d.i].x != null) { this.pieces[d.i].x = this.pieces[d.i].y = null; this.changed('home'); return; } }
      this.render();
    }
    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { pieces: this.pieces.map(p => Object.assign({}, p)), sel: this.sel }; }
    setState(state) { this.animToken++; if (state.pieces) { this.pieces = state.pieces.map(p => Object.assign({ rot: 0, flip: false, x: null, y: null }, p)); this.layout(); } this.sel = state.sel != null ? state.sel : -1; this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    getValue() {
      const covered = new Set(); let overlap = 0; const placed = this.pieces.filter(p => p.x != null);
      for (const p of placed) for (const k of Tiles.keys(p)) { if (covered.has(k)) overlap++; covered.add(k); }
      const tg = this.o.target ? new Set(this.o.target) : null, mask = [...covered].sort((a, b) => a - b); let inside = 0; if (tg) for (const k of mask) if (tg.has(k)) inside++;
      const cellsOn = placed.filter(p => p.type === 'sq').map(p => [p.x, p.y]);
      return { mask, placed: placed.length, left: this.pieces.length - placed.length, overlap, outside: tg ? mask.length - inside : 0, missing: tg ? tg.size - inside : 0, exact: !!tg && !overlap && inside === tg.size && mask.length === tg.size, area: mask.length / 4, cells: cellsOn, perimeter: Tiles.perimeter(cellsOn), connected: Tiles.connected(cellsOn) };
    }
    setInteractive(on) { this.o.interactive = !!on; this.drag = null; if (!on) this.sel = -1; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    highlight(on) { this.hl = !!on; this.render(); }
    /** Lösung zeigen. steps: {clear:true} · {place:[{type, rot, flip, x, y}]} nacheinander legen · {cells:[[x,y]]} Quadrate legen · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.clear) { if (this.o.paint) this.pieces = []; else this.pieces.forEach(p => { if (!p.fixed) p.x = p.y = null; }); this.sel = -1; this.render(); }
          if (st.cells) for (const c of st.cells) { if (token !== this.animToken) return; this.pieces.push({ type: 'sq', rot: 0, flip: false, x: c[0], y: c[1] }); this.render(); await LA.wait(st.ms || 120); }
          if (st.place) for (const pl of st.place) { if (token !== this.animToken) return; const i = this.pieces.findIndex(p => p.type === pl.type && p.x == null && !p.fixed); if (i < 0) continue; Object.assign(this.pieces[i], { rot: pl.rot, flip: pl.flip, x: pl.x, y: pl.y }); this.render(); await LA.wait(st.ms || 320); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }
    /* ----- Handlungen ----- */
    changed(kind) { this.render(); const v = this.getValue(); this.live.textContent = LA.t('tl.aria', { n: v.placed }); this.emit('change', v); this.emit('gesture', { kind }); }
    select(i) { if (!this.o.interactive) return; this.sel = i; this.render(); }
    /** Plättchen i mit seiner linken oberen Ecke auf das Kästchen (x, y) legen; passt es dort nicht ganz, wird in der Nähe eingerastet (Toleranz 1 Kästchen) */
    place(i, x, y) {
      if (!this.o.interactive || i < 0 || i >= this.pieces.length) return false;
      for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [-1, -1], [1, 0], [0, 1]]) if (this.fits(i, x + dx, y + dy)) { const p = this.pieces[i]; p.x = x + dx; p.y = y + dy; this.sel = i; this.changed('place'); return true; }
      return false;
    }
    rotate() { const i = this.sel; if (!this.o.interactive || i < 0) return false; const p = this.pieces[i], rot = (p.rot + 1) % 4; if (p.x != null && !this.fits(i, p.x, p.y, rot)) { p.x = p.y = null; } p.rot = rot; this.changed('rotate'); return true; }
    flip() { const i = this.sel; if (!this.o.interactive || i < 0 || !this.o.flip) return false; const p = this.pieces[i]; if (p.x != null && !this.fits(i, p.x, p.y, p.rot, !p.flip)) { p.x = p.y = null; } p.flip = !p.flip; this.changed('flip'); return true; }
    toTray() { const i = this.sel; if (!this.o.interactive || i < 0 || this.pieces[i].x == null) return false; this.pieces[i].x = this.pieces[i].y = null; this.changed('home'); return true; }
    /** Malmodus: Quadrat auf einem Kästchen legen oder wegnehmen */
    toggle(x, y) { if (!this.o.interactive || !this.o.paint) return false; const i = this.pieces.findIndex(p => p.x === x && p.y === y); if (i >= 0) this.pieces.splice(i, 1); else if (this.pieces.length < this.o.paint) this.pieces.push({ type: 'sq', rot: 0, flip: false, x, y }); else return false; this.changed('toggle'); return true; }
    clear() { if (!this.o.interactive) return false; if (this.o.paint) this.pieces = []; else this.pieces.forEach(p => { if (!p.fixed) p.x = p.y = null; }); this.sel = -1; this.changed('clear'); return true; }
  }
  LA.Tiles = Tiles;
})(typeof globalThis !== 'undefined' ? globalThis : this);
