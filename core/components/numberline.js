/* numberline.js – Zahlenreihe (Kästchen 0–20), Zahlenstrahl mit Strichen (bis 100, bis 1000), Ausschnittstrahl, leerer Strahl.
   Lange Striche an Zehnern bzw. Hundertern, mittellange an Fünfern bzw. Fünfzigern. Zoom und Verschieben (Pinch, Ziehen, Mausrad);
   beim Zoomen erscheinen feinere Striche (100er → 10er → 1er).
   Werkzeuge (option tool): 'none' · 'pick' (Kärtchen/Marke setzen) · 'cards' (mehrere Kärtchen) · 'jump' (Sprungbögen ziehen) · 'pan' (verschieben)
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg', W = 1000, PAD = 44, YL = 150, H = 215;

  class NumberLine {
    /* ---------- Rechnen ohne DOM ---------- */
    /** Strichabstand (1, 10, 100 …) für einen Ausschnitt: so fein, wie es bei „maxTicks“ Strichen lesbar bleibt. */
    static unitFor(span, maxTicks) { let u = 1; while (span / u > (maxTicks || 110)) u *= 10; return u; }
    /** Striche eines Ausschnitts: [{v, kind: 'major'|'mid'|'minor'}] – major = 10·u, mid = 5·u */
    static ticks(a, b, u) {
      const out = [];
      for (let v = Math.ceil(a / u) * u; v <= b + 1e-9; v += u) out.push({ v, kind: v % (10 * u) === 0 ? 'major' : v % (5 * u) === 0 ? 'mid' : 'minor' });
      return out;
    }
    /** gleich lange Striche im Abstand u ab a (für Ausschnitte mit unbekannter Skala) */
    static plainTicks(a, b, u) {
      const out = [];
      for (let v = a; v <= b + 1e-9; v += u) out.push({ v, kind: 'mid' });
      return out;
    }
    static snap(v, step, min, max) { return Math.max(min, Math.min(max, Math.round(v / step) * step)); }
    /** Sprünge als Kette: Start, Ziel, Summe; chained = jeder Sprung beginnt, wo der vorige endet */
    static path(jumps) {
      if (!jumps.length) return { start: null, end: null, sum: 0, chained: true };
      let chained = true;
      for (let i = 1; i < jumps.length; i++) if (jumps[i].from !== jumps[i - 1].to) chained = false;
      return { start: jumps[0].from, end: jumps[jumps.length - 1].to, sum: jumps.reduce((s, j) => s + (j.to - j.from), 0), chained };
    }
    static jumpLabel(j) { const d = j.to - j.from; return (d >= 0 ? '+' : '−') + Math.abs(d); }

    /** options: { mode:'row'|'line', min, max, unit (Strichabstand; ohne Angabe passend zum Ausschnitt), labels:'major'|'ends'|'none'|[Zahlen],
          ticks:true|false, tool, snap, zoom:false, interactive:true, figure:'eule-grau'|… (Figur, die springt), view:[a,b] } */
    constructor(container, options) {
      this.o = Object.assign({ mode: 'line', min: 0, max: 100, labels: 'major', ticks: true, tool: 'none', zoom: false, interactive: true }, options);
      this.handlers = {};
      this.view = (this.o.view || [this.o.min, this.o.max]).slice();
      this.marks = {};            // id → Wert (gesetzte Kärtchen)
      this.cards = [];            // [{id, label, pic?, picAspect?}] für das Werkzeug 'cards'/'pick'; pic = SVG-Text einer Bildkarte (W-A5), picAspect = Breite/Höhe
      this.active = null;
      this.jumps = [];
      this.pointerMark = null;    // Pfeil „Welche Zahl?“
      this.figureAt = null;
      this.extraLabels = false;
      this.pointers = new Map();
      this.animToken = 0;
      this.stats = { places: 0, jumps: 0, removes: 0 };
      this.host = LA.h('div', { class: 'nl' });
      this.tray = LA.h('div', { class: 'nl-tray' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      const svg = this.svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'nl-svg');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('role', 'group');
      svg.setAttribute('aria-label', LA.t('nl.label'));
      this.box = LA.h('div', { class: 'nl-box' }, svg);
      this.host.append(this.box, this.tray, this.live);
      container.append(this.host);
      this.cover_ = new LA.Cover(this.box);
      svg.addEventListener('pointerdown', e => this.onDown(e));
      svg.addEventListener('pointermove', e => this.onMove(e));
      svg.addEventListener('pointerup', e => this.onUp(e));
      svg.addEventListener('pointercancel', e => this.onUp(e, true));
      svg.addEventListener('wheel', e => this.onWheel(e), { passive: false });
      svg.addEventListener('keydown', e => this.onKey(e));
      svg.addEventListener('contextmenu', e => e.preventDefault());
      this.cursor = this.o.min;
      this.render();
      NumberLine.last = this;
    }

    /* ----- Geometrie ----- */
    get row() { return this.o.mode === 'row'; }
    get unit() { return this.row ? 1 : (this.o.unit && this.view[1] - this.view[0] === this.o.max - this.o.min ? this.o.unit : Math.max(this.o.minUnit || 1, NumberLine.unitFor(this.view[1] - this.view[0]))); }
    get snapStep() { return this.o.snap || this.unit; }
    /** Zahlenreihe: jede Zahl hat ein Kästchen, die Zahl sitzt in der Mitte */
    x(v) {
      const [a, b] = this.view;
      if (this.row) { const n = b - a + 1, w = (W - 2 * PAD) / n; return PAD + (v - a + 0.5) * w; }
      return PAD + (v - a) / (b - a) * (W - 2 * PAD);
    }
    valueAt(px) {
      const [a, b] = this.view;
      if (this.row) { const n = b - a + 1, w = (W - 2 * PAD) / n; return a + (px - PAD) / w - 0.5; }
      return a + (px - PAD) / (W - 2 * PAD) * (b - a);
    }
    labelled(v, kind) {
      const L = this.o.labels, [a, b] = this.view;
      if (this.extraLabels && this.labW && !this.row && (kind === 'major' || kind === 'mid')) {      // Hilfe bei großen Zahlen: so viel beschriften, wie Platz ist
        const px = (W - 2 * PAD) / ((b - a) / this.unit);
        return kind === 'mid' ? 5 * px >= this.labW : this.labEvery <= 1 || Math.round(v / (10 * this.unit)) % this.labEvery === 0;
      }
      if (this.extraLabels && (this.row || kind === 'major' || kind === 'mid')) return true;      // Hilfe: Zwischenstriche beschriften (Zahlenreihe: alle Zahlen)
      if (L === 'none') return false;
      if (Array.isArray(L)) return L.includes(v);
      if (L === 'ends') return v === this.o.min || v === this.o.max;
      if (this.o.zoom && kind !== 'major') {                 // gezoomt: feinere Beschriftung, wenn Platz ist
        const px = (W - 2 * PAD) / ((b - a) / this.unit);
        if (this.labW) return kind === 'mid' ? 5 * px >= this.labW : px >= this.labW;      // große Zahlen (W-A5): Platz nach Beschriftungsbreite
        return kind === 'mid' ? px >= 17 : px >= 46;
      }
      if (this.labEvery > 1 && kind === 'major') return Math.round(v / (10 * this.unit)) % this.labEvery === 0;       // große Zahlen: nur jede 2. bzw. 5. Hauptmarke
      return kind === 'major';
    }

    render() {
      const [a, b] = this.view, u = this.unit;
      let s = '';
      if (this.row) {
        const n = b - a + 1, w = (W - 2 * PAD) / n, hgt = Math.min(w, 64);
        for (let v = a; v <= b; v++) {
          const cls = v % 10 === 0 ? ' is-ten' : v % 5 === 0 ? ' is-five' : '';
          s += `<rect class="nl-cell${cls}" data-v="${v}" x="${this.x(v) - w / 2 + 1}" y="${YL - hgt / 2}" width="${w - 2}" height="${hgt}" rx="6"/>`;
          if (this.labelled(v, v % 10 === 0 ? 'major' : v % 5 === 0 ? 'mid' : 'minor') || this.o.labels === 'major') s += `<text class="nl-num nl-rownum" x="${this.x(v)}" y="${YL + 9}" style="font-size:${Math.min(30, w * 0.62)}px">${v}</text>`;
        }
      } else {
        // W-A5: ab fünfstelligen Zahlen wird nach der Breite der Beschriftung ausgedünnt, damit sich nichts überlappt (Abnahme)
        this.labW = this.labEvery = 0;
        if (Math.max(Math.abs(a), Math.abs(b)) >= 10000) {
          this.labW = LA.fmt(Math.round(b)).length * 17 + 14;
          const majorPx = (W - 2 * PAD) / ((b - a) / (10 * u));
          this.labEvery = [1, 2, 5, 10].find(k => majorPx * k >= this.labW) || 10;
        }
        s += `<line class="nl-axis" x1="${PAD - 26}" x2="${W - PAD + 18}" y1="${YL}" y2="${YL}"/><path class="nl-arrow" d="M${W - PAD + 30} ${YL}l-16 -9v18z"/>`;
        const tight = (W - 2 * PAD) / ((b - a) / u) * 5 < 64 && !this.o.plainTicks;
        if (this.o.ticks) for (const t of (this.o.plainTicks ? NumberLine.plainTicks(this.o.min, b, this.o.unit) : NumberLine.ticks(a, b, u))) {
          const len = t.kind === 'major' ? 24 : t.kind === 'mid' ? 16 : 9, x = this.x(t.v);
          s += `<line class="nl-tick nl-${t.kind}" x1="${x}" x2="${x}" y1="${YL - len}" y2="${YL + len}"/>`;
          // eng stehende Zwischenbeschriftung (z. B. Fünfziger am Strahl bis 1000) steht über dem Strahl, damit sich nichts überlappt
          if (this.labelled(t.v, t.kind)) s += `<text class="nl-num${t.kind === 'major' ? '' : ' nl-small'}" x="${x}" y="${t.kind !== 'major' && tight ? YL - 30 : YL + 52}">${LA.fmt(t.v)}</text>`;
        } else for (const v of (Array.isArray(this.o.labels) ? this.o.labels : [this.o.min, this.o.max])) {
          const x = this.x(v);
          s += `<line class="nl-tick nl-major" x1="${x}" x2="${x}" y1="${YL - 24}" y2="${YL + 24}"/><text class="nl-num" x="${x}" y="${YL + 52}">${LA.fmt(v)}</text>`;
        }
      }
      // Sprungbögen: größerer Sprung = breiterer und höherer Bogen
      this.jumps.forEach((j, i) => {
        const x1 = this.x(j.from), x2 = this.x(j.to), dx = Math.abs(x2 - x1), top = YL - 30 - Math.min(92, 26 + dx * 0.3), y0 = YL - (this.row ? 34 : 6);
        s += `<g class="nl-jump${j.preview ? ' is-preview' : ''}${j.to < j.from ? ' is-back' : ''}" data-j="${i}"><path class="nl-arc-hit" d="M${x1} ${y0}Q${(x1 + x2) / 2} ${2 * top - y0} ${x2} ${y0}"/><path class="nl-arc" d="M${x1} ${y0}Q${(x1 + x2) / 2} ${2 * top - y0} ${x2} ${y0}"/>` +
          `<path class="nl-arc-tip" d="M${x2} ${y0}l${x2 >= x1 ? -11 : 11} -15l${x2 >= x1 ? 15 : -15} 3z"/><text class="nl-jlabel" x="${(x1 + x2) / 2}" y="${top - 6}">${NumberLine.jumpLabel(j)}</text></g>`;
      });
      // gesetzte Kärtchen und Marken
      for (const id of Object.keys(this.marks)) {
        const c = this.cards.find(k => k.id === id) || { label: '' }, x = this.x(this.marks[id]), y = YL - (this.row ? 46 : 30), lab = typeof c.label === 'number' ? LA.fmt(c.label) : String(c.label), w = Math.max(44, 18 + lab.length * 17);
        if (c.pic) {                                         // Bildkarte: Bild statt Zahl auf der Fahne
          const ph = 54, pw = ph * (c.picAspect || 1), bw = pw + 10;
          s += `<g class="nl-flag is-pic${this.active === id ? ' is-active' : ''}${c.cls ? ' ' + c.cls : ''}" data-id="${id}"><line x1="${x}" x2="${x}" y1="${y}" y2="${YL - (this.row ? 30 : 0)}"/><rect x="${x - bw / 2}" y="${y - ph - 10}" width="${bw}" height="${ph + 10}" rx="8"/>` +
            c.pic.replace('<svg ', `<svg x="${x - pw / 2}" y="${y - ph - 5}" width="${pw}" height="${ph}" `) + '</g>';
          continue;
        }
        s += `<g class="nl-flag${this.active === id ? ' is-active' : ''}${c.cls ? ' ' + c.cls : ''}" data-id="${id}"><line x1="${x}" x2="${x}" y1="${y}" y2="${YL - (this.row ? 30 : 0)}"/><rect x="${x - w / 2}" y="${y - 40}" width="${w}" height="40" rx="8"/><text x="${x}" y="${y - 11}">${lab}</text></g>`;
      }
      if (this.pointerMark != null) { const x = this.x(this.pointerMark); s += `<g class="nl-pointer"><path d="M${x} ${YL - (this.row ? 36 : 28)}l-13 -26h26z"/><text x="${x}" y="${YL - (this.row ? 70 : 62)}">?</text></g>`; }
      if (this.hl != null) { const x = this.x(this.hl); s += `<circle class="nl-hl" cx="${x}" cy="${YL}" r="20"/>`; }
      s += '<g class="nl-figure mascot" data-state="neutral"></g><rect class="nl-cursor" y="' + (YL - 34) + '" width="24" height="68" rx="8"/>';
      this.svg.innerHTML = s;
      this.svg.classList.toggle('is-static', !this.o.interactive || this.o.tool === 'none');
      this.svg.setAttribute('tabindex', this.o.interactive && this.o.tool !== 'none' ? '0' : '-1');
      this.svg.querySelector('.nl-cursor').setAttribute('x', this.x(LA.clamp(this.cursor, a, b)) - 12);
      this.drawFigure();
      this.renderTray();
      const v = this.getValue();
      this.live.textContent = LA.t('nl.live', { marks: Object.values(v.marks).join(', ') || '–', jumps: this.jumps.filter(j => !j.preview).map(NumberLine.jumpLabel).join(' ') || '–' });
    }
    renderTray() {
      const open = this.cards.filter(c => !(c.id in this.marks));
      this.tray.replaceChildren(...open.map(c => {
        const b = LA.h('button', { type: 'button', class: 'nl-card' + (c.pic ? ' is-pic' : '') + (this.active === c.id ? ' is-active' : ''), text: c.pic ? null : String(c.label), html: c.pic || null, 'aria-label': c.pic ? c.picLabel || String(c.label) : null, 'data-id': c.id, 'aria-pressed': String(this.active === c.id) });
        // Ziehen aus der Ablage: Bewegung und Loslassen werden am Fenster verfolgt (die Ablage wird beim Setzen neu aufgebaut)
        b.addEventListener('pointerdown', e => {
          if (!this.o.interactive || this.dragCard) return;
          e.preventDefault();
          this.active = c.id;
          for (const x of this.tray.children) x.classList.toggle('is-active', x === b);
          const drag = this.dragCard = { id: c.id, pid: e.pointerId, moved: false };
          const move = ev => { if (ev.pointerId === drag.pid) this.cardMove(ev); };
          const up = ev => { if (ev.pointerId !== drag.pid) return; g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); this.dragCard = null; if (drag.moved) this.finishPlace(); };
          g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
        });
        return b;
      }));
      this.tray.hidden = !open.length;
    }
    /** Kärtchen aus der Ablage auf den Strahl ziehen */
    cardMove(e) {
      const p = this.point(e);
      if (!p || p.y < -40 || p.y > H + 30) return;
      this.dragCard.moved = true;
      this.setMark(this.dragCard.id, NumberLine.snap(this.valueAt(p.x), this.snapStep, this.view[0], this.view[1]), true);
    }
    drawFigure() {
      const gEl = this.svg.querySelector('.nl-figure');
      if (this.figureAt == null || !this.o.figure) { gEl.innerHTML = ''; return; }
      const raw = (LA.data.assets.mascots || {})[this.o.figure] || '', inner = raw.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
      const fx = this.figX != null ? this.figX : this.x(this.figureAt), fy = this.figY != null ? this.figY : 0;
      gEl.innerHTML = `<svg x="${fx - 30}" y="${YL - (this.row ? 34 : 8) - 52 - fy}" width="60" height="52" viewBox="-16 0 152 132">${inner}</svg>`;
    }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { marks: Object.assign({}, this.marks), jumps: this.jumps.filter(j => !j.preview).map(j => ({ from: j.from, to: j.to })), view: this.view.slice() }; }
    setState(state) {
      this.animToken++;
      this.marks = Object.assign({}, state.marks || {});
      this.jumps = (state.jumps || []).map(j => ({ from: j.from, to: j.to }));
      if (state.view) this.view = state.view.slice();
      this.render();
      this.emit('change', this.getValue());
      return Promise.resolve();
    }
    getValue() { const jumps = this.jumps.filter(j => !j.preview).map(j => ({ from: j.from, to: j.to })); return { marks: Object.assign({}, this.marks), jumps, path: NumberLine.path(jumps), view: this.view.slice() }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Hervorheben: 'labels' = Zwischenstriche beschriften · Zahl = Stelle auf dem Strahl markieren · '' = aus */
    highlight(selector) {
      if (selector === 'labels') this.extraLabels = true;
      else if (selector === '' || selector == null) { this.extraLabels = false; this.hl = null; }
      else this.hl = Number(selector);
      this.render();
    }
    /** Lösungsweg vorspielen. steps: {hop:[von, bis]} Figur springt und zeichnet den Bogen · {mark:{id, value}} Kärtchen setzen ·
        {figure: Zahl} Figur hinstellen · {point: Zahl} Stelle markieren · {pause: ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.svg.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.figure != null) { this.figureAt = st.figure; this.render(); }
          if (st.point != null) { this.hl = st.point; this.render(); }
          if (st.mark) { this.marks[st.mark.id] = st.mark.value; this.render(); await LA.wait(350); }
          if (st.hop) {
            const [from, to] = st.hop, x1 = this.x(from), x2 = this.x(to), dur = LA.reducedMotion() ? 0 : 520, t0 = performance.now();
            this.figureAt = from;
            if (dur) await new Promise(done => {
              const frame = now => {
                const k = Math.min(1, (now - t0) / dur);
                if (token !== this.animToken || !this.svg.isConnected) return done();
                this.figX = x1 + (x2 - x1) * k; this.figY = Math.sin(Math.PI * k) * 46;
                this.drawFigure();
                if (k < 1) requestAnimationFrame(frame); else done();
              };
              requestAnimationFrame(frame);
            });
            this.figX = this.figY = null; this.figureAt = to;
            if (st.arc !== false) this.jumps.push({ from, to });
            this.render();
            await LA.wait(180);
          }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Werkzeuge ----- */
    setTool(tool) { this.o.tool = tool; this.render(); }
    setCards(cards) { this.cards = cards.map(c => Object.assign({}, c, { id: String(c.id) })); this.active = this.cards.length ? this.cards[0].id : null; this.marks = {}; this.render(); }
    setPointer(v) { this.pointerMark = v; this.render(); }
    setFigure(v) { this.figureAt = v; this.render(); }
    setMark(id, value, silent) {
      this.marks[id] = value;
      this.active = id;
      this.cursor = value;
      this.render();
      if (!silent) this.finishPlace();
    }
    finishPlace() { this.stats.places++; const next = this.cards.find(c => !(c.id in this.marks)); if (next) { this.active = next.id; this.render(); } this.emit('change', this.getValue()); this.emit('gesture', { kind: 'place', stats: this.stats }); }
    removeMark(id) { delete this.marks[id]; this.active = id; this.render(); this.emit('change', this.getValue()); }
    addJump(from, to) { if (from === to) return false; this.jumps = this.jumps.filter(j => !j.preview); this.jumps.push({ from, to }); this.stats.jumps++; this.render(); this.emit('change', this.getValue()); this.emit('gesture', { kind: 'jump', stats: this.stats }); return true; }
    removeJump(i) { this.jumps.splice(i, 1); this.stats.removes++; this.render(); this.emit('change', this.getValue()); this.emit('gesture', { kind: 'remove', stats: this.stats }); }
    undo() { const real = this.jumps.filter(j => !j.preview); if (!real.length) return; this.jumps = real.slice(0, -1); this.stats.removes++; this.render(); this.emit('change', this.getValue()); }
    clear() { this.animToken++; this.jumps = []; this.marks = {}; this.hl = null; this.active = this.cards.length ? this.cards[0].id : null; this.render(); this.emit('change', this.getValue()); }
    /** Ausschnitt setzen (Zoom/Verschieben); bleibt im Zahlenraum, mindestens 10 breit */
    setView(a, b) {
      const { min, max } = this.o, minSpan = Math.min(max - min, this.o.minSpan || 10);
      let span = LA.clamp(b - a, minSpan, max - min);
      a = LA.clamp(a, min, max - span);
      this.view = [a, a + span];
      if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.render(); this.emit('view', this.view.slice()); });
    }
    /** Zoomen um einen festen Punkt (Finger-Mittelpunkt, Mauszeiger): erst die Breite begrenzen, dann um den Punkt legen, damit er stehen bleibt */
    zoomBy(factor, center) { const [a, b] = this.view, c = center == null ? (a + b) / 2 : center, span = this.spanClamp((b - a) / factor), k = (c - a) / (b - a); this.setView(c - k * span, c - k * span + span); }
    spanClamp(span) { const { min, max } = this.o; return LA.clamp(span, Math.min(max - min, this.o.minSpan || 10), max - min); }

    /** Welcher Bogen liegt unter dem Punkt? (oberhalb des Strahls, nahe an der Bogenlinie oder ihrer Beschriftung) – sonst -1 */
    jumpAt(p) {
      const y0 = YL - (this.row ? 34 : 6);
      if (p.y > y0 - 14) return -1;                          // am Strahl selbst beginnt ein neuer Sprung
      for (let i = this.jumps.length - 1; i >= 0; i--) {
        const j = this.jumps[i]; if (j.preview) continue;
        const x1 = this.x(j.from), x2 = this.x(j.to), top = YL - 30 - Math.min(92, 26 + Math.abs(x2 - x1) * 0.3), cy = 2 * top - y0;
        if (Math.abs(p.x - (x1 + x2) / 2) < 40 && p.y > top - 40 && p.y < top + 6) return i;      // Beschriftung
        for (let k = 0; k <= 16; k++) { const t = k / 16, bx = (1 - t) * (1 - t) * x1 + 2 * t * (1 - t) * (x1 + x2) / 2 + t * t * x2, by = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * cy + t * t * y0; if (Math.hypot(p.x - bx, p.y - by) < 22) return i; }
      }
      return -1;
    }

    /* ----- Zeiger ----- */
    point(e) { const m = this.svg.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: p.x, y: p.y }; }
    snapAt(p) { return NumberLine.snap(this.valueAt(p.x), this.snapStep, this.view[0], this.view[1]); }
    onDown(e) {
      if (!this.o.interactive || this.covered || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const p = this.point(e), tool = this.o.tool;
      if (!p || tool === 'none') return;
      e.preventDefault();
      try { this.svg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
      this.animToken++;
      const gs = { x0: p.x, cx: e.clientX, v0: this.snapAt(p), view: this.view.slice(), moved: false };
      this.pointers.set(e.pointerId, gs);
      if (this.o.zoom && this.pointers.size === 2) { const [p1, p2] = [...this.pointers.values()]; this.pinch = { d: Math.abs(p1.cx - p2.cx) || 1, view: this.view.slice(), c: this.valueAt((p1.x0 + p2.x0) / 2) }; return; }
      const t = e.target.closest ? e.target.closest('.nl-flag') : null;
      if (tool === 'jump') {
        const hit = this.jumpAt(p);
        if (hit >= 0) { gs.hitJump = hit; return; }
        gs.kind = 'jump';
      } else if (tool === 'pick' || tool === 'cards') {
        if (t && t.classList.contains('nl-flag')) this.active = t.dataset.id;       // gesetztes Kärtchen wieder aufnehmen
        if (this.active == null) return;
        gs.kind = 'place';
        this.setMark(this.active, gs.v0, true);
      } else if (tool === 'pan') gs.kind = 'pan';
    }
    onMove(e) {
      const gs = this.pointers.get(e.pointerId);
      if (!gs) return;
      const p = this.point(e);
      if (!p) return;
      gs.cxNow = e.clientX;
      if (Math.abs(p.x - gs.x0) > 6) gs.moved = true;
      if (this.pinch && this.pointers.size >= 2) {
        const [p1, p2] = [...this.pointers.values()], d = Math.abs((p1.cxNow != null ? p1.cxNow : p1.cx) - (p2.cxNow != null ? p2.cxNow : p2.cx)) || 1;
        const [a, b] = this.pinch.view, span = this.spanClamp((b - a) * this.pinch.d / d), c = this.pinch.c;
        return this.setView(c - (c - a) / (b - a) * span, c - (c - a) / (b - a) * span + span);
      }
      if (gs.kind === 'place') this.setMark(this.active, this.snapAt(p), true);
      else if (gs.kind === 'jump' && gs.moved) { this.jumps = this.jumps.filter(j => !j.preview); const to = this.snapAt(p); if (to !== gs.v0) this.jumps.push({ from: gs.v0, to, preview: true }); this.render(); }
      else if (gs.kind === 'pan' && this.o.zoom) { const [a, b] = gs.view, dv = (p.x - gs.x0) / (W - 2 * PAD) * (this.view[1] - this.view[0]); this.setView(this.view[0] - dv, this.view[0] - dv + (b - a)); gs.x0 = p.x; }
    }
    onUp(e, cancelled) {
      const gs = this.pointers.get(e.pointerId);
      if (!gs) return;
      this.pointers.delete(e.pointerId);
      if (this.pinch) { if (this.pointers.size < 2) this.pinch = null; return; }
      const p = this.point(e);
      if (gs.hitJump != null && !gs.moved && !cancelled) return this.removeJump(gs.hitJump);          // Bogen antippen = löschen
      if (gs.kind === 'place' && !cancelled) this.finishPlace();
      if (gs.kind === 'jump') { const prev = this.jumps.find(j => j.preview); this.jumps = this.jumps.filter(j => !j.preview); if (prev && !cancelled && p) this.addJump(prev.from, this.snapAt(p)); else this.render(); }
    }
    onWheel(e) {
      if (!this.o.zoom || !this.o.interactive) return;
      e.preventDefault();
      const p = this.point(e);
      this.zoomBy(e.deltaY < 0 ? 1.25 : 0.8, p ? this.valueAt(p.x) : null);
    }
    /* ----- Tastatur: ←/→ bewegen den Rahmen, Leertaste/Enter setzt das Kärtchen bzw. beginnt/beendet einen Sprung, Entf löscht ----- */
    onKey(e) {
      if (!this.o.interactive || this.covered || this.o.tool === 'none') return;
      const step = this.snapStep * (e.shiftKey ? 10 : 1), [a, b] = this.view;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { this.cursor = LA.clamp(NumberLine.snap(this.cursor, this.snapStep, a, b) + (e.key === 'ArrowRight' ? step : -step), a, b); this.render(); e.preventDefault(); return; }
      if (e.key === '+' || e.key === '-') { if (this.o.zoom) this.zoomBy(e.key === '+' ? 1.25 : 0.8, this.cursor); return; }
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault(); e.stopPropagation();
        if (this.o.tool === 'jump') { if (this.keyFrom == null) this.keyFrom = this.cursor; else { this.addJump(this.keyFrom, this.cursor); this.keyFrom = null; } }
        else if (this.active != null && (this.o.tool === 'pick' || this.o.tool === 'cards')) this.setMark(this.active, this.cursor);
      }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); if (this.o.tool === 'jump') this.undo(); else if (this.active != null) this.removeMark(this.active); }
    }
  }
  NumberLine.GEOM = { W, PAD, YL, H };
  LA.NumberLine = NumberLine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
