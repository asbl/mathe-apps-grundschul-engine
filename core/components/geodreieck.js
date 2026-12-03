/* geodreieck.js – virtuelles Geodreieck (F7, auch für W-F4) als Ebene über einem Zeichenblatt (LA.Measure.Sheet).
   Alle Maße in Millimetern. Beschriftung wie beim echten Werkzeug: lange Kante mit Skala −7 … 0 … 7 cm (0 in der Mitte),
   Mittelsenkrechte vom Nullpunkt zur Spitze, Parallelen-Linien zur langen Kante im Abstand 5 mm.
   Bedienung: ein Finger verschiebt · zwei Finger drehen und verschieben (ohne Sprung) · Drehgriff an der Spitze (Maus, ein Finger) ·
   Anlegen rastet an vorhandenen Linien ein (Kante, Mittellinie, Parallelen-Linien; abschaltbar) ·
   Bleistift zeichnet nur entlang der langen Kante (ziehen dicht an der Kante).

   const geo = new LA.Geodreieck(sheet, { x: 80, y: 60, angle: 0, snap: true });
   geo.setPose({ x, y, angle }) · geo.pose · geo.setPencil(true|false) · geo.on('change'|'draw', fn) · geo.destroy()
   LA.Geodreieck.frame(pose) → { c, u (Richtung der Kante), n (Richtung zur Spitze), ends, apex } – rein rechnerisch */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const HALF = 70, HEIGHT = 70;                    // halbe Kantenlänge (7 cm) und Höhe bis zur Spitze
  const rad = d => d * Math.PI / 180;
  const add = (p, v, k) => ({ x: p.x + v.x * k, y: p.y + v.y * k });

  class Geodreieck {
    /** Lage: Nullpunkt (x, y) in mm, Winkel der langen Kante in Grad (0 = waagerecht, Spitze zeigt nach oben) */
    static frame(pose) {
      const a = rad(pose.angle), u = { x: Math.cos(a), y: Math.sin(a) }, n = { x: Math.sin(a), y: -Math.cos(a) };
      const c = { x: pose.x, y: pose.y };
      return { c, u, n, ends: [add(c, u, -HALF), add(c, u, HALF)], apex: add(c, n, HEIGHT) };
    }
    /** Punkt p auf die Gerade der langen Kante projizieren: Lage t (mm ab Nullpunkt) und Abstand d (positiv zur Spitze) */
    static local(pose, p) { const f = Geodreieck.frame(pose), v = { x: p.x - f.c.x, y: p.y - f.c.y }; return { t: v.x * f.u.x + v.y * f.u.y, d: v.x * f.n.x + v.y * f.n.y }; }
    static inside(pose, p) { const q = Geodreieck.local(pose, p); return q.d >= 0 && q.d <= HEIGHT && Math.abs(q.t) <= HALF - q.d; }
    /** Einrasten: liegt eine Linie des Dreiecks (lange Kante, Mittellinie, Parallele im Abstand k · 5 mm) fast auf einer Strecke s,
        wird die Lage so gedreht und verschoben, dass sie genau darauf liegt. Ergebnis: neue Lage oder null */
    static snapTo(pose, segs, tolMm, tolDeg) {
      let best = null;
      for (const s of segs) {
        const dir = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x) * 180 / Math.PI;
        for (const kind of ['kante', 'mitte']) {
          const target = kind === 'kante' ? dir : dir + 90;
          // nächstgelegener gleichwertiger Winkel (Kante hat keine Pfeilrichtung, aber die Spitze soll auf derselben Seite bleiben)
          let da = ((target - pose.angle) % 180 + 540) % 180; if (da > 90) da -= 180;
          if (Math.abs(da) > tolDeg) continue;
          const np = Object.assign({}, pose, { angle: pose.angle + da }), f = Geodreieck.frame(np);
          const L = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y); if (!L) continue;
          if (kind === 'kante') {
            // Abstand der Strecke von der Kante bzw. einer Parallelen-Linie (Vielfache von 5 mm im Dreieck)
            const da0 = (s.a.x - f.c.x) * f.n.x + (s.a.y - f.c.y) * f.n.y, k = Math.max(0, Math.min(HEIGHT - 5, Math.round(da0 / 5) * 5)), off = da0 - k;
            if (Math.abs(off) > tolMm) continue;
            const cand = { x: np.x + f.n.x * off, y: np.y + f.n.y * off, angle: np.angle, line: k ? 'parallele' : 'kante', d: Math.abs(off) + Math.abs(da) * 0.2 };
            if (!best || cand.d < best.d) best = cand;
          } else {
            const off = (s.a.x - f.c.x) * f.u.x + (s.a.y - f.c.y) * f.u.y;      // Mittellinie durch den Nullpunkt
            if (Math.abs(off) > tolMm) continue;
            const cand = { x: np.x + f.u.x * off, y: np.y + f.u.y * off, angle: np.angle, line: 'mitte', d: Math.abs(off) + Math.abs(da) * 0.2 };
            if (!best || cand.d < best.d) best = cand;
          }
        }
      }
      return best ? { x: best.x, y: best.y, angle: best.angle, line: best.line } : null;
    }

    constructor(sheet, opts) {
      this.sheet = sheet;
      this.o = Object.assign({ x: 80, y: 60, angle: 0, snap: true, tolMm: 2.5, tolDeg: 4, pencil: false }, opts);
      this.pose = { x: this.o.x, y: this.o.y, angle: this.o.angle };
      this.handlers = {};
      this.pointers = new Map();
      this.svg = document.createElementNS(NS, 'svg');
      this.svg.setAttribute('class', 'geo-layer');
      this.svg.setAttribute('aria-label', LA.t ? 'Geodreieck' : 'Geodreieck');
      sheet.el.style.position = 'relative';
      sheet.el.insertBefore(this.svg, sheet.svg.nextSibling);
      this.svg.addEventListener('pointerdown', e => this.down(e));
      this.svg.addEventListener('pointermove', e => this.move(e));
      this.svg.addEventListener('pointerup', e => this.up(e));
      this.svg.addEventListener('pointercancel', e => this.up(e));
      this.render();
      Geodreieck.last = this;
    }
    on(ev, fn) { (this.handlers[ev] = this.handlers[ev] || []).push(fn); return this; }
    emit(ev, v) { for (const fn of this.handlers[ev] || []) fn(v, this); }
    setPose(p) { Object.assign(this.pose, p); this.render(); this.emit('change', Object.assign({}, this.pose)); }
    setPencil(on) { this.o.pencil = !!on; this.render(); }
    setSnap(on) { this.o.snap = !!on; }
    toMm(e) { const r = this.sheet.svg.getBoundingClientRect(), k = this.sheet.px; return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; }

    /* ----- Zeiger: Verschieben, Drehen mit zwei Fingern, Drehgriff, Bleistift an der Kante ----- */
    down(e) {
      const p = this.toMm(e), q = Geodreieck.local(this.pose, p), part = e.target.dataset ? e.target.dataset.part : null;
      try { this.svg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
      e.preventDefault();
      if (part === 'kante' && this.o.pencil && this.pointers.size === 0) {
        this.pen = { id: e.pointerId, t0: Math.max(-HALF, Math.min(HALF, q.t)), t1: Math.max(-HALF, Math.min(HALF, q.t)) }; this.render(); return;
      }
      this.pointers.set(e.pointerId, { p, start: p, t: Date.now() });
      if (part === 'griff') { this.rot = { id: e.pointerId, a0: this.pose.angle, w0: Math.atan2(p.y - this.pose.y, p.x - this.pose.x) * 180 / Math.PI }; return; }
      this.gesture = this.snapshot();
    }
    snapshot() {
      const ps = [...this.pointers.values()].map(x => x.p);
      if (ps.length >= 2) { const [a, b] = ps; return { pose: Object.assign({}, this.pose), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, w: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI, two: true }; }
      return { pose: Object.assign({}, this.pose), mid: ps[0], two: false };
    }
    move(e) {
      const p = this.toMm(e);
      if (this.pen && e.pointerId === this.pen.id) { const q = Geodreieck.local(this.pose, p); this.pen.t1 = Math.max(-HALF, Math.min(HALF, q.t)); this.render(); return; }
      const ptr = this.pointers.get(e.pointerId); if (!ptr) return;
      ptr.p = p;
      if (this.rot && this.rot.id === e.pointerId) { const w = Math.atan2(p.y - this.pose.y, p.x - this.pose.x) * 180 / Math.PI; this.pose.angle = this.rot.a0 + (w - this.rot.w0); this.render(); this.emit('change', Object.assign({}, this.pose)); return; }
      const g0 = this.gesture; if (!g0) return;
      const ps = [...this.pointers.values()].map(x => x.p);
      if (g0.two && ps.length >= 2) {
        // Drehen um den Mittelpunkt der Finger, Verschieben mit ihm: kein Sprung, weil alles relativ zum Beginn der Geste gerechnet wird
        const [a, b] = ps, mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, w = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI, dw = w - g0.w, r = rad(dw);
        const vx = g0.pose.x - g0.mid.x, vy = g0.pose.y - g0.mid.y;
        this.pose.x = mid.x + vx * Math.cos(r) - vy * Math.sin(r); this.pose.y = mid.y + vx * Math.sin(r) + vy * Math.cos(r); this.pose.angle = g0.pose.angle + dw;
      } else if (!g0.two && ps.length === 1) { this.pose.x = g0.pose.x + (ps[0].x - g0.mid.x); this.pose.y = g0.pose.y + (ps[0].y - g0.mid.y); }
      this.render(); this.emit('change', Object.assign({}, this.pose));
    }
    up(e) {
      if (this.pen && e.pointerId === this.pen.id) {
        const f = Geodreieck.frame(this.pose), a = add(f.c, f.u, this.pen.t0), b = add(f.c, f.u, this.pen.t1);
        this.pen = null;
        if (Math.abs(b.x - a.x) + Math.abs(b.y - a.y) >= 2) { const r1 = v => Math.round(v * 10) / 10; this.sheet.addSegment({ x: r1(a.x), y: r1(a.y) }, { x: r1(b.x), y: r1(b.y) }); this.emit('draw', this.sheet.getValue()); }
        this.render(); return;
      }
      const was = this.pointers.get(e.pointerId);
      this.pointers.delete(e.pointerId);
      if (this.rot && this.rot.id === e.pointerId) this.rot = null;
      // kurzes Antippen ohne Bewegung: an die Seite weitergeben (z. B. Punkt setzen), wenn gewünscht (Option onTap)
      if (this.o.onTap && was && this.pointers.size === 0 && !this.rot && Math.hypot(was.p.x - was.start.x, was.p.y - was.start.y) < 1.2 && Date.now() - was.t < 600) { this.pose = this.gesture ? this.gesture.pose : this.pose; this.gesture = null; this.render(); this.o.onTap(was.start); return; }
      if (this.pointers.size === 0) {
        this.gesture = null;
        if (this.o.snap) { const s = Geodreieck.snapTo(this.pose, this.sheet.getValue().segments, this.o.tolMm, this.o.tolDeg); if (s) { this.pose = { x: s.x, y: s.y, angle: s.angle }; this.snapped = s.line; this.emit('snap', s.line); } else this.snapped = null; }
        this.render(); this.emit('change', Object.assign({}, this.pose));
      } else this.gesture = this.snapshot();      // ein Finger dazu oder weg: neu ansetzen, ohne Sprung
    }

    render() {
      const sv = this.sheet.svg, f = Geodreieck.frame(this.pose), P = p => p.x.toFixed(2) + ',' + p.y.toFixed(2);
      this.svg.setAttribute('viewBox', sv.getAttribute('viewBox'));
      this.svg.setAttribute('width', sv.getAttribute('width')); this.svg.setAttribute('height', sv.getAttribute('height'));
      let s = `<polygon class="geo-body" data-part="body" points="${P(f.ends[0])} ${P(f.ends[1])} ${P(f.apex)}"/>`;
      // Parallelen-Linien (alle 5 mm), Mittelsenkrechte
      for (let k = 5; k < HEIGHT - 4; k += 5) { const w = HALF - k, a = add(add(f.c, f.n, k), f.u, -w + 2), b = add(add(f.c, f.n, k), f.u, w - 2); s += `<line class="geo-par${k % 10 ? '' : ' is-cm'}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`; }
      const m2 = add(f.c, f.n, HEIGHT - 6); s += `<line class="geo-mid" x1="${f.c.x}" y1="${f.c.y}" x2="${m2.x}" y2="${m2.y}"/>`;
      // Skala an der langen Kante: −7 … 0 … 7 cm
      for (let t = -HALF + 1; t <= HALF - 1; t++) { const len = t % 10 === 0 ? 4 : t % 5 === 0 ? 2.8 : 1.6, a = add(f.c, f.u, t), b = add(a, f.n, len); s += `<line class="geo-tick" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`; if (t % 10 === 0) { const q = add(add(f.c, f.u, t), f.n, 7); s += `<text class="geo-num${t ? '' : ' is-zero'}" x="${q.x}" y="${q.y}" transform="rotate(${this.pose.angle} ${q.x} ${q.y})">${Math.abs(t / 10)}</text>`; } }
      // Kante für den Bleistift (Streifen außen an der langen Kante), Drehgriff an der Spitze
      const e0 = add(f.ends[0], f.n, -6), e1 = add(f.ends[1], f.n, -6);
      s += `<polygon class="geo-edge${this.o.pencil ? ' is-pencil' : ''}" data-part="kante" points="${P(f.ends[0])} ${P(f.ends[1])} ${P(e1)} ${P(e0)}"/>`;
      const gp = add(f.c, f.n, HEIGHT - 14); s += `<circle class="geo-grip" data-part="griff" cx="${gp.x}" cy="${gp.y}" r="5"/><path class="geo-griparrow" d="M${gp.x - 3} ${gp.y}a3 3 0 1 1 3 3" />`;
      if (this.pen) { const a = add(f.c, f.u, this.pen.t0), b = add(f.c, f.u, this.pen.t1); s += `<line class="geo-penline" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`; }
      this.svg.innerHTML = s;
      LA.app && (LA.app.geo = { x: this.pose.x, y: this.pose.y, angle: this.pose.angle, snapped: this.snapped || null });
    }
    destroy() { this.svg.remove(); this.handlers = {}; }
  }
  Geodreieck.HALF = HALF; Geodreieck.HEIGHT = HEIGHT;
  LA.Geodreieck = Geodreieck;
})(typeof globalThis !== 'undefined' ? globalThis : this);
