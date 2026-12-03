/* ruler.js – Lineal und Strecke: ein Gegenstand (Balken) oder eine gezeichnete Strecke und ein verschiebbares Lineal mit cm- und mm-Teilung.
   Alle Längen in Millimetern. Der Maßstab (Bildschirmpunkte je Zentimeter) kommt aus der Kalibrierung des Geräts
   (LA.Ruler.scale); ohne Kalibrierung gilt ein üblicher Wert, und die Zentimeter sind „Bildschirm-Zentimeter“.
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const KEY = 'ruler_scale', DEFAULT = 38, MIN = 24, MAX = 80;
  let cached = null;

  class Ruler {
    static get DEFAULT() { return DEFAULT; }
    /** Maßstab des Geräts: { px: Bildschirmpunkte je cm, calibrated } */
    static get scale() { if (cached) return cached; let v = null; try { v = LA.storage.load(KEY); } catch (e) { v = null; } const px = v && Number(v.px); cached = px >= MIN && px <= MAX ? { px, calibrated: true } : (LA.Measure && LA.Measure.scale.calibrated ? { px: LA.Measure.scale.px, calibrated: true } : { px: DEFAULT, calibrated: false }); return cached; }      // eigene (E4) oder gemeinsame Kalibrierung (Q6)
    /** Kalibrierung speichern (je Gerät) · null setzt zurück */
    static setScale(px) { cached = null;
      try { if (px == null) LA.storage.remove(KEY); else LA.storage.save(KEY, { px: Math.max(MIN, Math.min(MAX, Math.round(px * 10) / 10)) }); } catch (e) { /* ohne Speicher gilt der Wert bis zum Schließen */ } if (px != null && !Ruler.scale.calibrated) cached = { px: Math.max(MIN, Math.min(MAX, px)), calibrated: true }; if (LA.Measure) { LA.Measure.setScale(px); cached = null; }      // gilt auch für F7–F9 (Q6), danach neu lesen
      return Ruler.scale; }
    /** Länge als Text: 74 → „7 cm 4 mm“, 70 → „7 cm“, 4 → „4 mm“ */
    static fmt(mm) { const c = Math.floor(mm / 10), r = mm % 10; return c && r ? c + ' cm ' + r + ' mm' : c ? c + ' cm' : r + ' mm'; }
    /** Umrechnen in Millimeter */
    static toMm(n, unit) { return n * { mm: 1, cm: 10, m: 1000, km: 1000000 }[unit]; }

    /** options: { obj: Länge des Gegenstands in mm (oder null), mode:'measure' (Lineal verschieben) | 'draw' (Strecke am Lineal zeichnen) | 'show',
          need: Länge in mm, die mindestens auf das Lineal passen muss,
          zero: Startlage des Lineals in mm (0 = Nullpunkt am Anfang des Gegenstands, −10 = die 1 liegt am Anfang), fine:true (mm-Schritte), grow:true (ohne Kalibrierung mit dem Platz wachsen), bare:true (nur der Gegenstand, noch ohne Lineal), cm: Länge des Lineals (sonst passend zur Breite),
          width: verfügbare Breite in Bildschirmpunkten, interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ obj: null, mode: 'measure', zero: 0, fine: true, cm: null, width: 600, interactive: true }, options);
      this.handlers = {}; this.animToken = 0;
      this.size();
      this.zero = this.o.zero; this.draw = 0; this.hl = false; this.drag = null;
      this.host = LA.h('div', { class: 'rl' });
      this.wrap = LA.h('div', { class: 'rl-wrap' });
      this.svg = document.createElementNS(NS, 'svg'); this.svg.setAttribute('class', 'rl-svg');
      this.bar = LA.h('div', { class: 'rl-bar' });
      this.note = LA.h('p', { class: 'rl-note' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.wrap.append(this.svg); this.host.append(this.wrap, this.bar, this.note, this.live); container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      this.svg.addEventListener('pointerdown', e => this.down(e));
      this.svg.addEventListener('pointermove', e => this.move(e));
      const end = () => { this.drag = null; };
      this.svg.addEventListener('pointerup', end); this.svg.addEventListener('pointercancel', end);
      this.render();
      Ruler.last = this;
    }
    /** Maßstab und Länge des Lineals aus der verfügbaren Breite. Passt die nötige Länge (need, mm) nicht, wird verkleinert – dann sind die Zentimeter nicht echt. */
    size() { const sc = Ruler.scale, o = this.o, need = o.need ? Math.ceil(o.need / 10) + 1 : 0; let px = sc.px; if (o.grow && !sc.calibrated) px = Math.max(sc.px, Math.min(72, Math.floor((o.width - 130) / (need || 14)))); if (need && (o.width - 72) / need < px) px = Math.max(16, Math.floor((o.width - 72) / need * 10) / 10); this.px = px; this.real = sc.calibrated && px === sc.px; this.cm = o.cm || Math.max(need, 3, Math.min(20, Math.floor((o.width - 72) / px))); }
    /** an eine neue Breite anpassen */
    fit(width) { if (!width || width === this.o.width) return; this.o.width = width; this.size(); this.render(); }
    /** größte Länge, die auf dieses Lineal passt (mm) */
    get maxMm() { return (this.cm - 1) * 10; }
    render() {
      const o = this.o, px = this.px, mm = px / 10, act = o.interactive, k = Math.max(1, Math.min(1.8, px / 38)), fs = Math.round(15 * k), x0 = 24, ext = Math.round(fs * 2.4) + 8, W = x0 * 2 + this.cm * px + ext, top = 14, objH = Math.round(22 * k), ry = top + objH + 16, rh = Math.round(24 * k + fs + 14), H = ry + rh + 8;
      const rx = x0 + (o.mode === 'draw' ? 0 : this.zero * mm);
      let s = '';
      if (o.mode !== 'draw' && o.obj != null) s += `<rect class="rl-obj${this.hl ? ' is-hl' : ''}" x="${x0}" y="${top}" width="${(o.obj * mm).toFixed(2)}" height="${objH}" rx="5"/><line class="rl-edge" x1="${x0}" y1="${top - 6}" x2="${x0}" y2="${ry}"/><line class="rl-edge" x1="${(x0 + o.obj * mm).toFixed(2)}" y1="${top - 6}" x2="${(x0 + o.obj * mm).toFixed(2)}" y2="${ry}"/>`;
      if (o.mode === 'draw') s += `<line class="rl-line" x1="${x0}" y1="${top + objH}" x2="${(x0 + this.draw * mm).toFixed(2)}" y2="${top + objH}"/><circle class="rl-dot" cx="${x0}" cy="${top + objH}" r="5"/><circle class="rl-handle" cx="${(x0 + this.draw * mm).toFixed(2)}" cy="${top + objH}" r="11"/>`;
      // Lineal
      if (!o.bare) s += `<g class="rl-ruler${act && o.mode === 'measure' ? ' is-move' : ''}"><rect x="${(rx - 10).toFixed(2)}" y="${ry}" width="${(this.cm * px + 20 + ext).toFixed(2)}" height="${rh}" rx="6"/>`;
      if (!o.bare) for (let i = 0; i <= this.cm * 10; i++) { const x = (rx + i * mm).toFixed(2), big = i % 10 === 0, mid = i % 5 === 0; if (!o.fine && !big) continue; s += `<line x1="${x}" y1="${ry}" x2="${x}" y2="${ry + Math.round((big ? 20 : mid ? 14 : 9) * k)}"/>`; if (big) s += `<text x="${x}" y="${ry + Math.round(22 * k) + fs}" font-size="${fs}" text-anchor="middle">${i / 10}</text>`; }
      if (!o.bare) s += `<text class="rl-unit" x="${(rx + this.cm * px + ext + 4).toFixed(2)}" y="${ry + Math.round(22 * k) + fs}" font-size="${Math.round(fs * 0.8)}" text-anchor="end">cm</text></g>`;
      this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`); this.svg.style.width = W + 'px'; this.svg.style.height = H + 'px';
      this.svg.innerHTML = s; this.svg.setAttribute('role', 'img'); this.svg.setAttribute('aria-label', LA.t(o.mode === 'draw' ? 'rl.aria.draw' : 'rl.aria', { r: Ruler.fmt(Math.max(0, o.mode === 'draw' ? this.draw : this.reading())) }));
      this.geo = { x0, mm, ry, rh, top, objH };
      const btn = (label, aria, fn, dis) => { const b = LA.h('button', { type: 'button', class: 'btn rl-btn', 'aria-label': aria, text: label, onclick: fn }); b.disabled = !!dis; return b; };
      const parts = [];
      if (act && o.mode !== 'show') { const k = o.mode === 'draw' ? 'rl.end' : 'rl.ruler', step = n => () => this.nudge(n); parts.push(btn('◀◀', LA.t(k + '.l10'), step(-10)), ...(o.fine ? [btn('◀', LA.t(k + '.l1'), step(-1)), btn('▶', LA.t(k + '.r1'), step(1))] : []), btn('▶▶', LA.t(k + '.r10'), step(10))); }
      this.bar.replaceChildren(...parts); this.bar.hidden = !parts.length;
      this.note.textContent = this.real ? '' : LA.t('rl.notreal'); this.note.hidden = this.real;
      this.host.classList.toggle('is-static', !act);
    }
    /** Ablesung am rechten Ende des Gegenstands (mm auf dem Lineal) */
    reading() { return this.o.obj == null ? 0 : this.o.obj - this.zero; }
    pos(e) { const r = this.svg.getBoundingClientRect(); return (e.clientX - r.left) * (this.svg.viewBox.baseVal.width / r.width); }
    down(e) { if (!this.o.interactive || this.o.mode === 'show' || (e.pointerType === 'mouse' && e.button !== 0)) return; const x = this.pos(e); this.drag = { x, zero: this.zero, draw: this.draw }; if (this.o.mode === 'draw') this.setDraw(Math.round((x - this.geo.x0) / this.geo.mm)); try { this.svg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } e.preventDefault(); }
    move(e) { if (!this.drag) return; const d = (this.pos(e) - this.drag.x) / this.geo.mm; if (this.o.mode === 'draw') this.setDraw(Math.round((this.pos(e) - this.geo.x0) / this.geo.mm)); else this.setZero(Math.round(this.drag.zero + d)); }
    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { zero: this.zero, draw: this.draw }; }
    setState(state) { this.animToken++; if (state.zero != null) this.zero = state.zero; if (state.draw != null) this.draw = state.draw; this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    getValue() { return { zero: this.zero, reading: this.reading(), draw: this.draw, aligned: this.zero === 0, cm: this.cm, px: this.px, calibrated: this.real }; }
    setInteractive(on) { this.o.interactive = !!on; this.drag = null; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    highlight(on) { this.hl = !!on; this.render(); }
    /** Lösung zeigen. steps: {zero: mm} Lineal schrittweise dorthin · {draw: mm} Strecke schrittweise ziehen · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          for (const k of ['zero', 'draw']) if (st[k] != null) while (this[k] !== st[k]) { if (token !== this.animToken) return; const d = st[k] - this[k]; this[k] += Math.abs(d) > 5 ? Math.sign(d) * 5 : d; this.render(); await LA.wait(st.ms || 40); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }
    /* ----- Handlungen ----- */
    setZero(mm) { const lim = this.cm * 10; this.zero = Math.max(-lim + 10, Math.min(lim - 10, mm)); this.render(); this.emit('change', this.getValue()); }
    setDraw(mm) { this.draw = Math.max(0, Math.min(this.cm * 10, this.o.fine ? mm : Math.round(mm / 10) * 10)); this.render(); this.emit('change', this.getValue()); }
    nudge(mm) { if (!this.o.interactive) return; const focus = document.activeElement, idx = [...this.bar.children].indexOf(focus); if (this.o.mode === 'draw') this.setDraw(this.draw + mm); else this.setZero(this.zero + mm); if (idx >= 0 && this.bar.children[idx]) this.bar.children[idx].focus({ preventScroll: true }); this.live.textContent = Ruler.fmt(Math.max(0, this.o.mode === 'draw' ? this.draw : this.reading())); }
  }
  LA.Ruler = Ruler;
})(typeof globalThis !== 'undefined' ? globalThis : this);
