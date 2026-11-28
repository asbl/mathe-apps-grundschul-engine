/* abacus.js – Rechenrahmen: Stangen mit je 10 Kugeln (5 + 5 im Farbwechsel). rows = 1, 2 (Zwanziger) oder 10 (Hunderter).
   Voreinstellung: Die Kugeln starten rechts, gezählt werden die Kugeln links (direction 'rtl'); umstellbar auf 'ltr'.
   Gesten: Kugel ziehen = sie schiebt alle Kugeln zwischen sich und dem Ziel mit (Kugeln überlappen nie, rasten ein) ·
           Kugel antippen = sie und alle Kugeln vor ihr wechseln die Seite.
   Jede zusammenhängende Schiebebewegung zählt als ein Griff (stats.grips, Ereignis 'gesture').
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const D = 54, NS = 'http://www.w3.org/2000/svg';
  /** Maße: Zwanziger-Rahmen großzügig, Hunderter-Rahmen dicht (Stangen eng untereinander wie beim echten Rahmen). */
  const geom = rows => { const big = rows > 2, GAP = big ? 92 : 120, PADX = big ? 24 : 34, PADY = big ? 16 : 22, ROWH = big ? 58 : 84; return { D, GAP, PADX, PADY, ROWH, W: 2 * PADX + 10 * D + GAP, H: 2 * PADY + rows * ROWH }; };

  class Abacus {
    /* ---------- Rechnen ohne DOM ---------- */
    static total(rows) { return rows.reduce((a, b) => a + b, 0); }
    /** Übliche Darstellung einer Zahl: erst volle Stangen, dann der Rest auf der nächsten Stange. */
    static canonical(n, rows) { const out = []; for (let r = 0; r < rows; r++) { out.push(Math.max(0, Math.min(10, n))); n -= 10; } return out; }
    static isCanonical(rows) { const c = Abacus.canonical(Abacus.total(rows), rows.length); return rows.every((v, i) => v === c[i]); }
    /** Gut lesbar: nur volle und leere Stangen und höchstens eine angefangene (z. B. 47 + 30 als 4 volle, 7, 3 volle Stangen). */
    static isReadable(rows) { return rows.filter(v => v > 0 && v < 10).length <= 1; }
    /** Kleinste Zahl von Griffen von einem Zustand zum anderen: jede Stange, die sich ändert, braucht einen Griff. */
    static idealGrips(from, to) { let n = 0; for (let r = 0; r < to.length; r++) if ((from[r] || 0) !== to[r]) n++; return n; }
    static gripsFor(n, rows) { return Abacus.idealGrips(new Array(rows).fill(0), Abacus.canonical(n, rows)); }
    static geom(rows) { return geom(rows); }
    /** Griffe mit Zehner-Griff (Hunderter-Rahmen): alle Stangen, die ganz voll werden, ein Griff; alle, die ganz leer werden, ein Griff;
        jede Stange mit Teilmenge ein eigener Griff. */
    static idealSweep(from, to) {
      let full = 0, empty = 0, part = 0;
      for (let r = 0; r < to.length; r++) { const a = from[r] || 0, b = to[r]; if (a === b) continue; if (b === 10) full = 1; else if (b === 0) empty = 1; else part++; }
      return full + empty + part;
    }
    static gripsSweep(n, rows) { return Abacus.idealSweep(new Array(rows).fill(0), Abacus.canonical(n, rows)); }
    static beadColor(r, i, swapLower) { const first = i < 5; return (swapLower && r >= 5 ? !first : first) ? 0 : 1; }
    /** SVG-Markup eines Rahmens in Ruhe (für Bildkarten). counted = gezählte Kugeln je Stange. */
    static picture(counted, opts) {
      opts = opts || {};
      const rows = counted.length, G = geom(rows), col = opts.colors || ['#d0312d', '#3f72af'], rtl = opts.direction !== 'ltr';
      let s = `<rect class="ab-frame" x="8" y="6" width="${G.W - 16}" height="${G.H - 12}" rx="14"/>`;
      for (let r = 0; r < rows; r++) {
        const y = G.PADY + G.ROWH / 2 + r * G.ROWH, left = rtl ? counted[r] : 10 - counted[r];
        s += `<line class="ab-rod" x1="14" x2="${G.W - 14}" y1="${y}" y2="${y}"/>`;
        for (let i = 0; i < 10; i++) {
          const c = Abacus.beadColor(r, i, opts.swapLower), x = G.PADX + D / 2 + i * D + (i < left ? 0 : G.GAP);
          s += `<g class="ab-bead ab-c${c + 1}" transform="translate(${x} ${y})"><circle r="${D / 2 - 1.5}" fill="${col[c]}" stroke="rgba(0,0,0,.45)" stroke-width="2.5"/>` + (c === 1 ? `<circle r="${D / 2 - 11}" fill="none" stroke="#fff" stroke-width="3.5"/>` : '') + '</g>';
        }
      }
      if (rows === 10) s += `<line class="ab-mid" x1="18" x2="${G.W - 18}" y1="${G.PADY + 5 * G.ROWH}" y2="${G.PADY + 5 * G.ROWH}"/>`;
      return `<svg xmlns="${NS}" class="ab-svg ab-pic" viewBox="0 0 ${G.W} ${G.H}" aria-hidden="true">${s}</svg>`;
    }

    /** options: { rows, direction:'rtl'|'ltr', colors:[c1,c2], colorNames, interactive, swapLower (Hunderter: Stangen 6–10 blau/rot),
        sweep (senkrechtes Ziehen schiebt ganze Stangen: Zehner-Griff) } */
    constructor(container, options) {
      this.o = Object.assign({ rows: 2, direction: 'rtl', colors: ['#d0312d', '#3f72af'], colorNames: ['rot', 'blau'], interactive: true, swapLower: false }, options);
      this.handlers = {};
      this.g = geom(this.o.rows);
      this.left = new Array(this.o.rows).fill(this.o.direction === 'rtl' ? 0 : 10);      // Kugeln auf der linken Seite je Stange
      this.gestures = new Map();
      this.cursor = 0;
      this.animToken = 0;
      this.resetStats();
      this.host = LA.h('div', { class: 'ab' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      const svg = this.svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'ab-svg');
      svg.setAttribute('role', 'group');
      svg.setAttribute('aria-label', LA.t('ab.label'));
      this.host.style.setProperty('--ab-w', (this.g.W / D * (this.o.beadRem || 3.1)) + 'rem');     // größte Breite; Apps dürfen sie per CSS weiter begrenzen
      this.host.append(svg, this.live);
      container.append(this.host);
      this.cover_ = new LA.Cover(this.host);
      svg.addEventListener('pointerdown', e => this.onDown(e));
      svg.addEventListener('pointermove', e => this.onMove(e));
      svg.addEventListener('pointerup', e => this.onUp(e));
      svg.addEventListener('pointercancel', e => this.onUp(e, true));
      svg.addEventListener('keydown', e => this.onKey(e));
      svg.addEventListener('contextmenu', e => e.preventDefault());
      this.build();
      Abacus.last = this;                                   // zuletzt erzeugter Rahmen (für Tests)
    }
    get rows() { return this.o.rows; }
    get rtl() { return this.o.direction === 'rtl'; }
    colorOf(r, i) { return Abacus.beadColor(r, i, this.o.swapLower); }
    restX(i, left) { return this.g.PADX + D / 2 + i * D + (left ? 0 : this.g.GAP); }
    rowY(r) { return this.g.PADY + this.g.ROWH / 2 + r * this.g.ROWH; }
    onLeft(r, i) { return i < this.left[r]; }

    build() {
      const { W, H, ROWH, PADY } = this.g, counts = this.showCounts || this.showTens ? 62 : 0;
      this.svg.setAttribute('viewBox', `${-counts} 0 ${W + 2 * counts} ${H}`);
      this.svg.style.aspectRatio = (W + 2 * counts) + ' / ' + H;
      this.svg.setAttribute('tabindex', this.o.interactive ? '0' : '-1');
      let s = `<rect class="ab-frame" x="8" y="6" width="${W - 16}" height="${H - 12}" rx="14"/>`;
      for (let r = 0; r < this.rows; r++) s += `<line class="ab-rod" x1="14" x2="${W - 14}" y1="${this.rowY(r)}" y2="${this.rowY(r)}"/>`;
      if (this.rows === 10) s += `<line class="ab-mid" x1="18" x2="${W - 18}" y1="${PADY + 5 * ROWH}" y2="${PADY + 5 * ROWH}"/>`;
      s += '<g class="ab-hl"></g><g class="ab-beads">';
      for (let r = 0; r < this.rows; r++) for (let i = 0; i < 10; i++) {
        const c = this.colorOf(r, i);
        s += `<g class="ab-bead ab-c${c + 1}" data-r="${r}" data-i="${i}"><circle r="${D / 2 - 1.5}" fill="${this.o.colors[c]}" stroke="rgba(0,0,0,.45)" stroke-width="2.5"/>` +
          (c === 1 ? `<circle r="${D / 2 - 11}" fill="none" stroke="#fff" stroke-width="3.5"/>` : '') + '</g>';
      }
      s += '</g><g class="ab-counts"></g><rect class="ab-cursor" x="10" width="' + (W - 20) + '" height="' + (ROWH - 4) + '" rx="12"/>';
      this.svg.innerHTML = s;
      this.beads = Array.from({ length: this.rows }, (_, r) => Array.from({ length: 10 }, (_, i) => this.svg.querySelector(`.ab-bead[data-r="${r}"][data-i="${i}"]`)));
      this.render();
    }
    place(r, i, x) { this.beads[r][i].setAttribute('transform', `translate(${x} ${this.rowY(r)})`); }
    render() {
      for (let r = 0; r < this.rows; r++) for (let i = 0; i < 10; i++) this.place(r, i, this.restX(i, this.onLeft(r, i)));
      const cur = this.svg.querySelector('.ab-cursor');
      cur.setAttribute('y', this.rowY(this.cursor) - this.g.ROWH / 2 + 2);
      const v = this.getValue(), box = this.svg.querySelector('.ab-counts'), W = this.g.W;
      box.innerHTML = this.showCounts ? Array.from({ length: this.rows }, (_, r) =>
        `<text class="ab-count" x="-31" y="${this.rowY(r) + 12}">${this.left[r]}</text><text class="ab-count" x="${W + 31}" y="${this.rowY(r) + 12}">${10 - this.left[r]}</text>`).join('')
        : this.showTens ? Array.from({ length: this.rows }, (_, r) => `<text class="ab-count ab-ten${this.counted(r) === 10 ? ' is-full' : ''}" x="${this.rtl ? -31 : W + 31}" y="${this.rowY(r) + 12}">${(r + 1) * 10}</text>`).join('') : '';
      this.svg.classList.toggle('is-static', !this.o.interactive);
      this.live.textContent = LA.t('ab.live', { total: v.total, rows: v.rows.join(', ') });
    }

    /* ----- Schnittstelle T3.1 ----- */
    counted(r) { return this.rtl ? this.left[r] : 10 - this.left[r]; }
    getState() { return { rows: Array.from({ length: this.rows }, (_, r) => this.counted(r)), direction: this.o.direction }; }
    /** state.rows = gezählte Kugeln je Stange. animate: Stangen nacheinander schieben. */
    setState(state, opts) {
      const target = state.rows.slice(0, this.rows);
      if (opts && opts.animate) return this.animateSolution(target.map((to, row) => ({ row, to })).filter(s => s.to !== this.counted(s.row)));
      this.animToken++;
      target.forEach((k, r) => { this.left[r] = this.rtl ? k : 10 - k; });
      this.render();
      this.emit('change', this.getValue());
      return Promise.resolve();
    }
    getValue() {
      const rows = Array.from({ length: this.rows }, (_, r) => this.counted(r));
      const total = Abacus.total(rows);
      return { total, rows, other: rows.map(k => 10 - k), otherTotal: this.rows * 10 - total };
    }
    setInteractive(on) { this.o.interactive = !!on; this.svg.setAttribute('tabindex', on ? '0' : '-1'); this.svg.classList.toggle('is-static', !on); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Hervorheben: 'five' = Farbwechsel nach 5 pulsiert · 'row0', 'row1' … = ganze Stange · '' = aus */
    highlight(selector, style) {
      const box = this.svg.querySelector('.ab-hl'), cls = 'ab-ring ' + (style || 'pulse');
      let s = '';
      const ring = (r, a, b) => { const xa = this.restX(a, this.onLeft(r, a)), xb = this.restX(b, this.onLeft(r, b)); s += `<rect class="${cls}" x="${xa - D / 2 - 2}" y="${this.rowY(r) - D / 2 - 4}" width="${xb - xa + D + 4}" height="${D + 8}" rx="${D / 2 + 4}"/>`; };
      // die fünf roten Kugeln jeder Stange (bzw. die roten, die noch nicht geschoben sind)
      if (selector === 'five') {
        const empty = this.left.every((k, r) => this.counted(r) === 0);
        for (let r = 0; r < this.rows; r++) {
          const k = this.counted(r), a = this.rtl ? 0 : 5, first = i => (this.rtl ? i : 9 - i);          // die ersten fünf gezählten Kugeln
          if (k >= 5) ring(r, Math.min(first(0), first(4)), Math.max(first(0), first(4)));
          else if (k > 0) ring(r, Math.min(first(0), first(k - 1)), Math.max(first(0), first(k - 1)));
          else if (empty && r === 0) ring(r, a, a + 4);
        }
      }
      const m = /^row(\d+)$/.exec(selector || '');
      if (m && +m[1] < this.rows) s += `<rect class="${cls}" x="12" y="${this.rowY(+m[1]) - this.g.ROWH / 2 + 2}" width="${this.g.W - 24}" height="${this.g.ROWH - 4}" rx="12"/>`;
      // 'tens' = alle vollen Stangen (die Zehner) als Block, 'ones' = die angefangene Stange (die Einer)
      const full = this.left.map((x, r) => this.counted(r) === 10), nFull = full.filter(Boolean).length, part = this.left.findIndex((x, r) => this.counted(r) > 0 && this.counted(r) < 10);
      if (selector === 'tens' && nFull) { const r0 = full.indexOf(true), r1 = full.lastIndexOf(true); s += `<rect class="${cls} ab-z" x="12" y="${this.rowY(r0) - this.g.ROWH / 2 + 2}" width="${this.g.W - 24}" height="${(r1 - r0 + 1) * this.g.ROWH - 4}" rx="12"/>`; }
      if ((selector === 'tens' || selector === 'ones') && part >= 0) s += `<rect class="${cls} ab-e" x="12" y="${this.rowY(part) - this.g.ROWH / 2 + 2}" width="${this.g.W - 24}" height="${this.g.ROWH - 4}" rx="12"/>`;
      this.hlSel = selector;
      box.innerHTML = s;
    }
    /** Lösungsweg vorspielen: steps = [{ row, to }] – je Schritt eine Stange auf „to“ gezählte Kugeln schieben (zählt nicht als Griff). */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.svg.isConnected) return;
          if (st.pause) { await LA.wait(st.pause); continue; }
          this.left[st.row] = this.rtl ? st.to : 10 - st.to;
          this.svg.classList.add('is-anim');
          this.render();
          this.emit('change', this.getValue());
          await LA.wait(520);
        }
        if (token === this.animToken) { this.svg.classList.remove('is-anim'); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Werkzeuge ----- */
    resetStats() { this.stats = { grips: 0, log: [] }; }
    reset() { this.animToken++; this.left.fill(this.rtl ? 0 : 10); this.resetStats(); this.render(); this.highlight(''); this.emit('change', this.getValue()); }
    setDirection(dir) { const rows = this.getState().rows; this.o.direction = dir === 'ltr' ? 'ltr' : 'rtl'; this.setState({ rows }); }
    setShowCounts(on) { this.showCounts = !!on; const v = this.getState(); this.build(); this.setState(v); }
    /** Stangen beschriften (10, 20, … 100) – Hilfe für das Ablesen der Zehner */
    setShowTens(on) { this.showTens = !!on; const v = this.getState(), st = this.stats; this.build(); this.setState(v); this.stats = st; }

    /** Stange r auf newLeft Kugeln links stellen; zählt als ein Griff, wenn sich etwas ändert. */
    commit(r, newLeft, merge, sameGrip) {
      newLeft = LA.clamp(newLeft, 0, 10);
      const before = this.counted(r);
      if (newLeft === this.left[r]) { this.render(); return false; }
      this.left[r] = newLeft;
      const after = this.counted(r), last = this.stats.log[this.stats.log.length - 1];
      if (merge && last && last.row === r) last.to = after;                        // Tastatur: mehrere Tastendrücke = ein Griff
      else { if (!sameGrip) this.stats.grips++; this.stats.log.push({ row: r, from: before, to: after, grip: this.stats.grips }); }   // sameGrip: Zehner-Griff über mehrere Stangen
      this.svg.classList.add('is-anim');
      this.render();
      if (this.hlSel) this.highlight('');
      this.emit('change', this.getValue());
      this.emit('gesture', { kind: 'grip', row: r, from: before, to: after, stats: this.stats });
      return true;
    }

    /* ----- Zeiger ----- */
    point(e) { const m = this.svg.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: p.x, y: p.y }; }
    onDown(e) {
      if (!this.o.interactive || this.covered || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const p = this.point(e);
      if (!p) return;
      const r = Math.floor((p.y - this.g.PADY) / this.g.ROWH);
      if (r < 0 || r >= this.rows) return;
      let j = -1, best = D * 0.62;
      for (let i = 0; i < 10; i++) { const d = Math.abs(p.x - this.restX(i, this.onLeft(r, i))); if (d < best) { best = d; j = i; } }
      if (j < 0 && !this.o.sweep) return;
      e.preventDefault();
      try { this.svg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
      this.animToken++;
      this.cursor = r;
      this.svg.classList.remove('is-anim');
      const jj = Math.max(j, 0);
      this.gestures.set(e.pointerId, { r, j, startLeft: this.left[r], offset: p.x - this.restX(jj, this.onLeft(r, jj)), x0: e.clientX, y0: e.clientY, moved: false, xj: this.restX(jj, this.onLeft(r, jj)),
        px: p.x, toLeft: p.x > this.g.W / 2, swept: 0 });
    }
    onMove(e) {
      const gs = this.gestures.get(e.pointerId);
      if (!gs) return;
      const p = this.point(e);
      if (!p) return;
      const dx = e.clientX - gs.x0, dy = e.clientY - gs.y0;
      if (Math.hypot(dx, dy) > 6) gs.moved = true;
      if (!gs.moved) return;
      // Zehner-Griff: senkrechtes Ziehen schiebt jede überstrichene Stange ganz (rechts begonnen → nach links, links begonnen → nach rechts)
      if (this.o.sweep && !gs.mode && Math.hypot(dx, dy) > 10) gs.mode = Math.abs(dy) > Math.abs(dx) * 1.2 ? 'sweep' : 'bead';
      if (gs.mode === 'sweep') {
        const cur = LA.clamp(Math.floor((p.y - this.g.PADY) / this.g.ROWH), 0, this.rows - 1), a = Math.min(gs.r, cur), b = Math.max(gs.r, cur);
        for (let row = a; row <= b; row++) if (this.commit(row, gs.toLeft ? 10 : 0, false, gs.swept > 0)) gs.swept++;
        return;
      }
      if (gs.j < 0 || (this.o.sweep && !gs.mode)) return;
      const { r, j } = gs, base = i => this.restX(i, i < gs.startLeft);
      const xj = gs.xj = LA.clamp(p.x - gs.offset, this.restX(j, true), this.restX(j, false));
      // Kugeln folgen dem Finger und schieben ihre Nachbarn mit; sie überlappen nie
      for (let i = 0; i < 10; i++) this.place(r, i, i === j ? xj : i < j ? Math.min(base(i), xj - (j - i) * D) : Math.max(base(i), xj + (i - j) * D));
    }
    onUp(e, cancelled) {
      const gs = this.gestures.get(e.pointerId);
      if (!gs) return;
      this.gestures.delete(e.pointerId);
      const { r, j, startLeft } = gs;
      if (cancelled || gs.mode === 'sweep' || j < 0) return this.render();
      if (!gs.moved) return this.commit(r, j < startLeft ? j : j + 1);            // antippen: Kugel und alle vor ihr wechseln die Seite
      const goLeft = gs.xj < this.restX(j, true) + this.g.GAP / 2;
      this.commit(r, goLeft ? Math.max(startLeft, j + 1) : Math.min(startLeft, j));
    }
    /* ----- Tastatur: ↑/↓ Stange wählen, ←/→ eine Kugel schieben, Pos1/Ende ganze Stange ----- */
    onKey(e) {
      if (!this.o.interactive || this.covered) return;
      const r = this.cursor, now = Date.now();
      const push = d => {
        const merge = this.lastKey && this.lastKey.r === r && this.lastKey.d === Math.sign(d) && now - this.lastKey.t < 1500;
        if (this.commit(r, this.left[r] + d, merge)) this.lastKey = { r, d: Math.sign(d), t: now };
        e.preventDefault();
      };
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { this.cursor = LA.clamp(r + (e.key === 'ArrowUp' ? -1 : 1), 0, this.rows - 1); this.lastKey = null; this.render(); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') push(1);
      else if (e.key === 'ArrowRight') push(-1);
      else if (e.key === 'Home') push(10);
      else if (e.key === 'End') push(-10);
    }
  }
  Abacus.GEOM = geom(2);
  LA.Abacus = Abacus;
})(typeof globalThis !== 'undefined' ? globalThis : this);
