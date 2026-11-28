/* geoboard.js – Geobrett: n × n Nägel, farbige Gummis. Ein Gummi ist eine Folge von Nägeln [x, y] (x nach rechts, y nach unten);
   ein geschlossener Gummi ist eine Figur. Bedienung: Nägel nacheinander antippen (oder von Nagel zu Nagel ziehen),
   der erste Nagel schließt die Figur. Rechnen ohne Bildschirm: Fläche (in Kästchen), Ecken, Formen, Vergleich bis auf
   Verschieben, Drehen, Spiegeln.
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const COLORS = ['#d9480f', '#1c6fb8', '#2b8a3e', '#8a3fb0'];
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const eq = (a, b) => a[0] === b[0] && a[1] === b[1];
  const onSeg = (a, b, p) => cross(a, b, p) === 0 && Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1]);

  class Geoboard {
    /* ---------- Rechnen ohne DOM ---------- */
    static get COLORS() { return COLORS.slice(); }
    /** doppelte Fläche (immer eine ganze Zahl), Vorzeichen nach Umlaufsinn */
    static area2s(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
    static area2(p) { return Math.abs(Geoboard.area2s(p)); }
    /** Fläche in Kästchen (kann auf ,5 enden) */
    static area(p) { return Geoboard.area2(p) / 2; }
    /** Ecken: Nägel auf gerader Strecke zählen nicht */
    static corners(p) { let q = p.filter((v, i) => !eq(v, p[(i + 1) % p.length])); let changed = true; while (changed && q.length > 2) { changed = false; for (let i = 0; i < q.length; i++) { const a = q[(i + q.length - 1) % q.length], b = q[i], c = q[(i + 1) % q.length]; if (cross(a, b, c) === 0) { q = q.filter((_, k) => k !== i); changed = true; break; } } } return q; }
    /** Schneiden oder berühren sich zwei Strecken? */
    static hit(a, b, c, d) { const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d); if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true; return onSeg(c, d, a) || onSeg(c, d, b) || onSeg(a, b, c) || onSeg(a, b, d); }
    /** einfache Figur: mindestens drei Ecken, Fläche größer als 0, keine Seite kreuzt oder berührt eine andere */
    static simple(p) {
      // Gummi, der auf derselben Linie zurückläuft (Zacke ohne Fläche), ist keine Figur
      let r = p.filter((v, i) => !eq(v, p[(i + 1) % p.length]));
      for (let again = true; again && r.length > 2;) { again = false; for (let i = 0; i < r.length; i++) { const a = r[(i + r.length - 1) % r.length], b = r[i], c = r[(i + 1) % r.length]; if (cross(a, b, c) !== 0) continue; if ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) <= 0) return false; r = r.filter((_, k) => k !== i); again = true; break; } }
      const q = Geoboard.corners(p), n = q.length;
      if (n < 3 || Geoboard.area2(q) === 0) return false;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { if (j === i + 1 || (i === 0 && j === n - 1)) continue; if (Geoboard.hit(q[i], q[(i + 1) % n], q[j], q[(j + 1) % n])) return false; }
      return true;
    }
    static len2(a, b) { return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; }
    /** Zahl der rechten Winkel an den Ecken */
    static rightAngles(p) { const q = Geoboard.corners(p), n = q.length; let r = 0; for (let i = 0; i < n; i++) { const a = q[(i + n - 1) % n], b = q[i], c = q[(i + 1) % n]; if ((a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1]) === 0) r++; } return r; }
    /** Form bestimmen – auch für schräg stehende Figuren. Liefert null (keine Figur) oder
        { n Ecken, name: dreieck|quadrat|rechteck|viereck|fuenfeck|sechseck|vieleck, right: rechte Winkel, equal: alle Seiten gleich lang, tilted: keine Seite waagerecht oder senkrecht } */
    static classify(p) {
      if (!Geoboard.simple(p)) return null;
      const q = Geoboard.corners(p), n = q.length, sides = q.map((v, i) => Geoboard.len2(v, q[(i + 1) % n])), right = Geoboard.rightAngles(q), equal = sides.every(s => s === sides[0]);
      const tilted = q.every((v, i) => { const w = q[(i + 1) % n]; return v[0] !== w[0] && v[1] !== w[1]; });
      const name = n === 3 ? 'dreieck' : n === 4 ? (right === 4 ? (equal ? 'quadrat' : 'rechteck') : 'viereck') : n === 5 ? 'fuenfeck' : n === 6 ? 'sechseck' : 'vieleck';
      return { n, name, right, equal, tilted, area2: Geoboard.area2(q) };
    }
    /** Vierteldrehung nach rechts (im Uhrzeigersinn auf dem Bildschirm), k-mal */
    static rotate(p, k) { let q = p; for (let i = 0; i < ((((k == null ? 1 : k) % 4) + 4) % 4); i++) q = q.map(v => [-v[1] || 0, v[0]]); return q; }
    /** Spiegeln: 'v' an der senkrechten Achse x = at · 'h' an der waagerechten Achse y = at · 'd' an der Diagonale (x und y tauschen) */
    static mirror(p, axis, at) { return p.map(v => (axis === 'h' ? [v[0], 2 * at - v[1]] : axis === 'd' ? [v[1], v[0]] : [2 * (at || 0) - v[0], v[1]])); }
    static shift(p, dx, dy) { return p.map(v => [v[0] + dx, v[1] + dy]); }
    /** Kennung einer Figur: Ecken im Umlauf, Start bei der kleinsten Ecke, fester Umlaufsinn. shift: nach links oben geschoben */
    static key(p, shift) {
      let q = Geoboard.corners(p);
      if (shift) { const mx = Math.min(...q.map(v => v[0])), my = Math.min(...q.map(v => v[1])); q = q.map(v => [v[0] - mx, v[1] - my]); }
      if (Geoboard.area2s(q) < 0) q = q.slice().reverse();
      let best = 0; for (let i = 1; i < q.length; i++) if (q[i][1] < q[best][1] || (q[i][1] === q[best][1] && q[i][0] < q[best][0])) best = i;
      return q.slice(best).concat(q.slice(0, best)).map(v => v.join(',')).join(' ');
    }
    /** Vergleich. how: 'exact' dieselben Nägel · 'shift' auch verschoben · 'turn' auch gedreht · 'all' auch gespiegelt */
    static same(a, b, how) {
      if (how === 'exact') return Geoboard.key(a) === Geoboard.key(b);
      const k = Geoboard.key(a, true), list = how === 'shift' ? [b] : [0, 1, 2, 3].map(i => Geoboard.rotate(b, i));
      if (how === 'all') for (const r of list.slice()) list.push(Geoboard.mirror(r, 'v', 0));
      return list.some(r => Geoboard.key(r, true) === k);
    }
    /** Kennung, die für alle Lagen gleich ist (how wie bei same) */
    static canon(p, how) { const list = how === 'shift' ? [p] : [0, 1, 2, 3].map(i => Geoboard.rotate(p, i)); if (how === 'all' || !how) for (const r of list.slice()) list.push(Geoboard.mirror(r, 'v', 0)); return list.map(r => Geoboard.key(r, true)).sort()[0]; }
    /** auf das Brett schieben (kleinste Koordinaten 0) */
    static norm(p) { const mx = Math.min(...p.map(v => v[0])), my = Math.min(...p.map(v => v[1])); return p.map(v => [v[0] - mx, v[1] - my]); }
    static fits(p, n) { return p.every(v => v[0] >= 0 && v[1] >= 0 && v[0] < n && v[1] < n); }
    /** Fläche als Text: 4 → „4 Kästchen“, 4,5 → „4½ Kästchen“, 0,5 → „½ Kästchen“ */
    static fmtArea(a2) { const n = Math.floor(a2 / 2), half = a2 % 2 === 1; return (half ? (n ? n : '') + '½' : String(n)) + ' ' + LA.t('gb.unit'); }

    /** options: { n:5 Nägel je Reihe, bands:[{pts, closed, color}], fixed:[…] Gummis, die bleiben, axis:{ type:'v'|'h'|'d', at }, single:false (nur eine eigene Figur),
          tools:true (Zurück, Alles weg), colors:false (Farbwahl zeigen), color:0, small:false, interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ n: 5, bands: [], fixed: [], axis: null, single: false, tools: true, colors: false, color: 0, small: false, interactive: true }, options);
      this.handlers = {}; this.animToken = 0;
      this.bands = this.o.bands.map(b => ({ pts: b.pts.map(v => v.slice()), closed: !!b.closed, color: b.color || 0 }));
      this.open = this.bands.findIndex(b => !b.closed); this.sel = -1; this.color = this.o.color; this.hl = null; this.drag = null;
      this.host = LA.h('div', { class: 'gb' + (this.o.small ? ' gb-small' : '') });
      this.face = LA.h('div', { class: 'gb-face' });
      this.svg = document.createElementNS(NS, 'svg'); this.svg.setAttribute('class', 'gb-svg');
      this.bar = LA.h('div', { class: 'gb-bar' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.face.append(this.svg); this.host.append(this.face, this.bar, this.live); container.append(this.host);
      this.cover_ = new LA.Cover(this.face);
      this.svg.addEventListener('pointerdown', e => this.down(e));
      this.svg.addEventListener('pointermove', e => this.move(e));
      this.svg.addEventListener('pointerup', e => this.up(e));
      this.svg.addEventListener('pointercancel', () => { this.drag = null; this.render(); });
      this.svg.addEventListener('keydown', e => { const t = e.target; if (t.dataset && t.dataset.x != null && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.tap(+t.dataset.x, +t.dataset.y); } });
      this.render();
      Geoboard.last = this;
    }
    get S() { return 40; }                                           // Abstand der Nägel im Bild
    xy(v) { return [(v[0] + 0.5) * this.S, (v[1] + 0.5) * this.S]; }
    render() {
      const o = this.o, n = o.n, S = this.S, act = o.interactive, size = n * S;
      const pts = b => b.pts.map(v => this.xy(v).join(',')).join(' ');
      const focus = act && this.svg.contains(document.activeElement) ? document.activeElement.dataset : null;
      let s = `<rect x="1" y="1" width="${size - 2}" height="${size - 2}" rx="10" fill="#f3e3c3" stroke="#8a6a3a" stroke-width="2"/>`;
      if (o.axis) { const a = o.axis, at = (a.at + 0.5) * S; s += a.type === 'h' ? `<line class="gb-axis" x1="4" y1="${at}" x2="${size - 4}" y2="${at}"/>` : a.type === 'd' ? `<line class="gb-axis" x1="6" y1="6" x2="${size - 6}" y2="${size - 6}"/>` : `<line class="gb-axis" x1="${at}" y1="4" x2="${at}" y2="${size - 4}"/>`; }
      const draw = (b, i, fixed) => {
        const col = COLORS[b.color % COLORS.length], cls = 'gb-band' + (fixed ? ' gb-fixed' : '') + (!fixed && i === this.sel ? ' is-sel' : '') + (this.hl && !fixed && this.hl.has(i) ? ' is-hl' : '');
        if (b.closed) return `<polygon class="${cls}" data-band="${fixed ? '' : i}" points="${pts(b)}" fill="${col}" fill-opacity=".22" stroke="${col}"/>`;
        return b.pts.length > 1 ? `<polyline class="${cls}" points="${pts(b)}" fill="none" stroke="${col}"/>` : '';
      };
      o.fixed.forEach((b, i) => { s += draw(b, i, true); });
      this.bands.forEach((b, i) => { s += draw(b, i, false); });
      const cur = this.open >= 0 ? this.bands[this.open] : null;
      if (this.drag && this.drag.to) { const a = this.xy(this.drag.from); s += `<line class="gb-rubber" x1="${a[0]}" y1="${a[1]}" x2="${this.drag.to[0]}" y2="${this.drag.to[1]}" stroke="${COLORS[this.color % COLORS.length]}"/>`; }
      // Tippfläche um jeden Nagel; bis 5 × 5 bleibt in der Mitte jedes Kästchens Platz, um einen Gummi anzutippen
      const hitR = n >= 6 ? S / 2 - 0.5 : S * 0.42;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const c = this.xy([x, y]), first = cur && eq(cur.pts[0], [x, y]), last = cur && eq(cur.pts[cur.pts.length - 1], [x, y]);
        s += `<circle class="gb-peg${first ? ' is-first' : ''}${last ? ' is-last' : ''}" cx="${c[0]}" cy="${c[1]}" r="${first || last ? 5.5 : 4}"/>`;
        if (act) s += `<circle class="gb-hit" data-x="${x}" data-y="${y}" cx="${c[0]}" cy="${c[1]}" r="${hitR}" tabindex="0" role="button" aria-label="${LA.t('gb.peg', { r: y + 1, c: x + 1 })}"/>`;
      }
      this.svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
      this.svg.innerHTML = s;
      this.svg.setAttribute('role', act ? 'group' : 'img'); this.svg.setAttribute('aria-label', LA.t('gb.aria', { n, f: this.figures().length }));
      if (focus && focus.x != null) { const el = this.svg.querySelector(`.gb-hit[data-x="${focus.x}"][data-y="${focus.y}"]`); if (el) el.focus(); }
      const btn = (key, cls, fn, dis) => { const b = LA.h('button', { type: 'button', class: 'btn gb-btn ' + cls, text: LA.t(key), onclick: fn }); b.disabled = !!dis; return b; };
      const parts = [];
      if (act && o.colors) parts.push(LA.h('div', { class: 'gb-colors', role: 'group', 'aria-label': LA.t('gb.color') }, COLORS.map((c, i) => LA.h('button', { type: 'button', class: 'gb-color', style: 'background:' + c, 'aria-label': LA.t('gb.color.' + i), 'aria-pressed': String(i === this.color), onclick: () => this.setColor(i) }))));
      if (act && o.colors) { const closed = this.bands.map((b, i) => (b.closed ? i : -1)).filter(i => i >= 0); const pick = btn('gb.pick', 'gb-pick', () => { const at = closed.indexOf(this.sel); this.sel = at + 1 < closed.length ? closed[at + 1] : -1; this.render(); this.emit('select', { band: this.sel }); }, !closed.length || this.open >= 0); pick.setAttribute('aria-pressed', String(this.sel >= 0)); parts.push(pick); }
      if (act && o.tools) parts.push(btn('gb.undo', 'gb-undo', () => this.undo(), !this.bands.length), btn(this.sel >= 0 ? 'gb.del' : 'gb.clear', 'gb-clear', () => (this.sel >= 0 ? this.removeBand(this.sel) : this.clear()), !this.bands.length));
      this.bar.replaceChildren(...parts); this.bar.hidden = !parts.length;
      this.host.classList.toggle('is-static', !act);
    }
    peg(e) { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.classList && el.classList.contains('gb-hit') && this.svg.contains(el) ? [+el.dataset.x, +el.dataset.y] : null; }
    down(e) {
      if (!this.o.interactive || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const p = this.peg(e);
      if (!p) { const band = e.target && e.target.dataset ? e.target.dataset.band : ''; if (band !== '' && band != null && this.open < 0) { this.sel = this.sel === +band ? -1 : +band; this.render(); this.emit('select', { band: this.sel }); } return; }
      const cur = this.open >= 0 ? this.bands[this.open] : null;
      if (!(cur && eq(cur.pts[cur.pts.length - 1], p))) this.tap(p[0], p[1]);
      this.drag = { from: p, to: null, moved: false };
      e.preventDefault();
    }
    move(e) { if (!this.drag) return; const r = this.svg.getBoundingClientRect(), k = (this.o.n * this.S) / r.width; this.drag.to = [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; this.drag.moved = true; if (this.open >= 0) this.render(); }
    up(e) { if (!this.drag) return; const from = this.drag.from, p = this.peg(e); this.drag = null; if (p && !eq(p, from) && this.open >= 0) this.tap(p[0], p[1]); else this.render(); }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { bands: this.bands.map(b => ({ pts: b.pts.map(v => v.slice()), closed: b.closed, color: b.color })), color: this.color }; }
    setState(state) { this.animToken++; if (state.bands) { this.bands = state.bands.map(b => ({ pts: b.pts.map(v => v.slice()), closed: !!b.closed, color: b.color || 0 })); this.open = this.bands.findIndex(b => !b.closed); this.sel = -1; } if (state.color != null) this.color = state.color; this.hl = null; this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    /** geschlossene Gummis als Figuren */
    figures() { return this.bands.filter(b => b.closed).map(b => b.pts.map(v => v.slice())); }
    getValue() { return { bands: this.getState().bands, figures: this.figures(), open: this.open >= 0 ? this.bands[this.open].pts.map(v => v.slice()) : null }; }
    setInteractive(on) { this.o.interactive = !!on; this.drag = null; this.sel = -1; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** eigene Gummis hervorheben (Liste von Nummern) · null = aus */
    highlight(list) { this.hl = list && list.length ? new Set(list) : null; this.render(); }
    /** Lösung vorspannen. steps: {band:{pts, color}} Nagel für Nagel spannen und schließen · {clear:true} · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.clear) { this.bands = []; this.open = -1; this.sel = -1; this.render(); }
          if (st.band) { const b = { pts: [], closed: false, color: st.band.color || 0 }; this.bands.push(b); for (const v of st.band.pts) { if (token !== this.animToken) return; b.pts.push(v.slice()); this.render(); await LA.wait(st.ms || 320); } b.closed = true; this.open = -1; this.render(); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    changed(kind) { this.hl = null; this.render(); this.live.textContent = LA.t('gb.aria', { n: this.o.n, f: this.figures().length }); this.emit('change', this.getValue()); if (kind) this.emit(kind, this.getValue()); }
    /** Nagel antippen: Gummi beginnen, weiterspannen oder (am ersten Nagel) schließen */
    tap(x, y) {
      const o = this.o; if (!o.interactive || x < 0 || y < 0 || x >= o.n || y >= o.n) return;
      const p = [x, y]; this.sel = -1;
      if (this.open < 0) { if (o.single) this.bands = []; this.bands.push({ pts: [p], closed: false, color: this.color }); this.open = this.bands.length - 1; return this.changed(); }
      const b = this.bands[this.open];
      if (eq(b.pts[0], p)) { if (b.pts.length < 3) return; b.closed = true; this.open = -1; return this.changed('closed'); }
      if (b.pts.some(v => eq(v, p))) return;
      b.pts.push(p); this.changed();
    }
    /** letzten Nagel zurücknehmen (oder die letzte Figur wieder öffnen) */
    undo() { if (!this.o.interactive || !this.bands.length) return; this.sel = -1; if (this.open < 0) { this.open = this.bands.length - 1; this.bands[this.open].closed = false; } else { const b = this.bands[this.open]; b.pts.pop(); if (!b.pts.length) { this.bands.splice(this.open, 1); this.open = -1; } } this.changed(); }
    removeBand(i) { if (!this.o.interactive || i < 0 || i >= this.bands.length) return; this.bands.splice(i, 1); this.sel = -1; this.open = this.bands.findIndex(b => !b.closed); this.changed(); }
    setColor(i) { this.color = i; if (this.sel >= 0) { this.bands[this.sel].color = i; return this.changed(); } if (this.open >= 0) this.bands[this.open].color = i; this.render(); this.emit('change', this.getValue()); }
    clear() { this.animToken++; this.bands = []; this.open = -1; this.sel = -1; this.changed(); }
    /** Figur direkt setzen (für Tests und Lösungen) */
    setFigure(pts, color) { if (this.o.single) this.bands = this.bands.filter(b => false); this.bands.push({ pts: pts.map(v => v.slice()), closed: true, color: color == null ? this.color : color }); this.open = -1; this.changed('closed'); }
  }
  LA.Geoboard = Geoboard;
})(typeof globalThis !== 'undefined' ? globalThis : this);
