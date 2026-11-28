/* clock.js – Lernuhr: Analoguhr mit gekoppelten Zeigern (der Minutenzeiger nimmt den Stundenzeiger mit, wie bei der echten Uhr).
   Stundenzeiger kurz und dick, Minutenzeiger lang und dünn, Ziffern 1–12, optional innen 13–24 und außen die Fünfer-Minuten.
   Stellen: Minutenzeiger ziehen (ein Finger) oder Knöpfe „Stunde/Minuten vor und zurück“. Zeiten sind Minuten seit Mitternacht (0…1439).
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const DAY = 1440, HALF = 720;
  const mod = (a, n) => ((a % n) + n) % n;
  const pad = n => (n < 10 ? '0' : '') + n;
  const HOURS = ['zwölf', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf'];

  class Clock {
    /* ---------- Rechnen ohne DOM ---------- */
    static get DAY() { return DAY; }
    static norm(t) { return mod(Math.round(t), DAY); }
    static valid(t) { return Number.isInteger(t) && t >= 0 && t < DAY; }
    /** „14:05 Uhr“ – Stunden 0…23, Minuten zweistellig */
    static fmt(t) { const x = Clock.norm(t); return Math.floor(x / 60) + ':' + pad(x % 60) + ' Uhr'; }
    static hm(t) { const x = Clock.norm(t); return { h: Math.floor(x / 60), m: x % 60 }; }
    /** Zeigerwinkel in Grad (0 = oben, im Uhrzeigersinn) */
    static angles(t) { const x = Clock.norm(t); return { hour: mod(x, HALF) / HALF * 360, minute: (x % 60) * 6 }; }
    /** Sprechweise für volle, halbe und Viertelstunden. style: 'nach' (viertel nach zwei · halb drei · viertel vor drei) | 'ost' (viertel drei · halb drei · drei viertel drei) */
    static say(t, style) {
      const { h, m } = Clock.hm(t), name = k => HOURS[mod(k, 12)];
      if (m === 0) return name(h) === 'eins' ? 'ein Uhr' : name(h) + ' Uhr';
      if (m === 30) return 'halb ' + name(h + 1);
      if (m === 15) return style === 'ost' ? 'viertel ' + name(h + 1) : 'viertel nach ' + name(h);
      if (m === 45) return style === 'ost' ? 'drei viertel ' + name(h + 1) : 'viertel vor ' + name(h + 1);
      return m < 30 ? m + ' Minuten nach ' + name(h) : (60 - m) + ' Minuten vor ' + name(h + 1);
    }
    /** Dauer als Text: 95 → „1 h 35 min“ */
    static span(min) { const h = Math.floor(min / 60), m = min % 60; return h && m ? h + ' h ' + m + ' min' : h ? h + ' h' : m + ' min'; }
    /** gleiche Zeigerstellung? (Analoguhr unterscheidet Vormittag und Nachmittag nicht) */
    static sameFace(a, b) { return mod(a, HALF) === mod(b, HALF); }

    /** options: { time: Minuten seit Mitternacht, step: Raster der Minuten beim Stellen (60, 30, 15, 5, 1), ring24:false (innen 13–24),
          minutes:false (außen 5, 10 … 60), digital:false (Digitalanzeige), daynight:false (Sonne/Mond), buttons:true (Knöpfe zum Stellen),
          raw:null | {hour, minute} (Zeiger frei in Grad – nur für Bilder falsch gestellter Uhren), small:false, interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ time: 0, step: 5, ring24: false, minutes: false, digital: false, daynight: false, buttons: true, raw: null, small: false, interactive: true }, options);
      this.handlers = {};
      this.t = Clock.norm(this.o.time); this.hl = null; this.animToken = 0; this.moves = 0;
      this.host = LA.h('div', { class: 'ck' + (this.o.small ? ' ck-small' : '') });
      this.face = LA.h('div', { class: 'ck-face' });
      this.svg = document.createElementNS(NS, 'svg');
      this.svg.setAttribute('class', 'ck-svg'); this.svg.setAttribute('viewBox', '0 0 240 240');
      this.face.append(this.svg);
      this.dig = LA.h('output', { class: 'ck-digital', 'aria-live': 'polite' });
      this.bar = LA.h('div', { class: 'ck-bar' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.host.append(this.face, this.dig, this.bar, this.live);
      container.append(this.host);
      this.cover_ = new LA.Cover(this.face);
      this.svg.addEventListener('pointerdown', e => this.onDown(e));
      this.svg.addEventListener('keydown', e => this.onKey(e));
      this.render();
      Clock.last = this;
    }

    render() {
      const o = this.o, act = o.interactive && !o.raw, a = o.raw || Clock.angles(this.t), C = 120, { h } = Clock.hm(this.t), night = h < 6 || h >= 20;
      const pt = (deg, r) => { const q = (deg - 90) * Math.PI / 180; return [C + r * Math.cos(q), C + r * Math.sin(q)]; };
      const R = o.minutes ? 96 : 110;
      let s = `<circle cx="${C}" cy="${C}" r="${R + 6}" fill="${o.daynight ? (night ? '#dfe6f5' : '#fff8dc') : '#fff'}" stroke="#2f3437" stroke-width="5"/>`;
      for (let i = 0; i < 60; i++) { const big = i % 5 === 0, p = pt(i * 6, R + 2), q = pt(i * 6, R - (big ? 9 : 4)); s += `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="#2f3437" stroke-width="${big ? 3 : 1.2}"/>`; }
      for (let k = 1; k <= 12; k++) {
        const p = pt(k * 30, R - 23); s += `<text x="${p[0].toFixed(1)}" y="${(p[1] + 7).toFixed(1)}" text-anchor="middle" font-size="20" font-weight="700" fill="#22262a">${k}</text>`;
        if (o.ring24) { const q = pt(k * 30, R - 47); s += `<text x="${q[0].toFixed(1)}" y="${(q[1] + 4.5).toFixed(1)}" text-anchor="middle" font-size="13.5" font-weight="700" fill="#3f72af">${k === 12 ? 24 : k + 12}</text>`; }
        if (o.minutes) { const m = pt(k * 30, R + 17); s += `<text x="${m[0].toFixed(1)}" y="${(m[1] + 4.5).toFixed(1)}" text-anchor="middle" font-size="13.5" font-weight="700" fill="#b3261e">${k === 12 ? 60 : k * 5}</text>`; }
      }
      if (o.daynight) s += night ? `<path d="M${C + 8} ${C + 34}a11 11 0 1 1 -12 -15a9 9 0 0 0 12 15z" fill="#5b6f99"/>` : `<circle cx="${C}" cy="${C + 36}" r="9" fill="#f2b705"/>`;
      const hp = pt(a.hour, R * 0.5), mp = pt(a.minute, R * 0.82);
      s += `<line class="ck-hour" x1="${C}" y1="${C}" x2="${hp[0].toFixed(1)}" y2="${hp[1].toFixed(1)}" stroke="#22262a" stroke-width="10" stroke-linecap="round"/>`;
      s += `<line class="ck-minute" x1="${C}" y1="${C}" x2="${mp[0].toFixed(1)}" y2="${mp[1].toFixed(1)}" stroke="#b3261e" stroke-width="5" stroke-linecap="round"/>`;
      if (act) s += `<circle class="ck-grip" cx="${mp[0].toFixed(1)}" cy="${mp[1].toFixed(1)}" r="13" fill="#b3261e" fill-opacity=".18" stroke="#b3261e" stroke-width="2"/>`;
      if (this.hl) s += `<circle cx="${C}" cy="${C}" r="${R + 6}" fill="none" stroke="#e08a00" stroke-width="5" stroke-dasharray="8 6"/>`;
      s += `<circle cx="${C}" cy="${C}" r="7" fill="#22262a"/>`;
      this.svg.innerHTML = s;
      const label = o.raw ? LA.t('ck.aria.raw') : LA.t('ck.aria', { time: Clock.fmt(mod(this.t, HALF) === 0 ? HALF : mod(this.t, HALF)) });
      this.svg.setAttribute('role', act ? 'slider' : 'img'); this.svg.setAttribute('aria-label', label); this.svg.setAttribute('tabindex', act ? '0' : '-1');
      if (act) { this.svg.setAttribute('aria-valuemin', '0'); this.svg.setAttribute('aria-valuemax', String(DAY - 1)); this.svg.setAttribute('aria-valuenow', String(this.t)); this.svg.setAttribute('aria-valuetext', Clock.fmt(this.t)); }
      this.dig.hidden = !o.digital || !!o.raw; this.dig.textContent = Clock.fmt(this.t);
      const btn = (key, d) => LA.h('button', { type: 'button', class: 'btn ck-btn', text: LA.t(key), onclick: () => this.step(d) });
      this.bar.hidden = !(act && o.buttons);
      if (act && o.buttons && !this.bar.childNodes.length) this.bar.append(LA.h('div', { class: 'ck-grp' }, btn('ck.h.minus', -60), btn('ck.h.plus', 60)), o.step < 60 ? LA.h('div', { class: 'ck-grp' }, btn('ck.m.minus', -1), btn('ck.m.plus', 1)) : null);
      this.host.classList.toggle('is-static', !act);
    }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { time: this.t }; }
    setState(state) { this.animToken++; if ('time' in state) this.t = Clock.norm(state.time); if ('raw' in state) this.o.raw = state.raw; this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    getValue() { return { time: this.t, face: mod(this.t, HALF), h: Clock.hm(this.t).h, m: Clock.hm(this.t).m, moves: this.moves }; }
    setInteractive(on) { this.o.interactive = !!on; this.bar.replaceChildren(); this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    highlight(on) { this.hl = on ? true : null; this.render(); }
    /** Lösungsweg vorspielen. steps: {to: Zeit} die Zeiger laufen dorthin · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if ('to' in st) { const goal = Clock.norm(st.to); let d = mod(goal - this.t, DAY); if (d > HALF) d -= DAY; const n = Math.min(24, Math.max(1, Math.abs(d))), from = this.t; for (let i = 1; i <= n; i++) { if (token !== this.animToken) return; this.t = Clock.norm(from + Math.round(d * i / n)); this.render(); await LA.wait(st.ms || 35); } this.t = goal; this.render(); }
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    setTime(t) { this.t = Clock.norm(t); this.render(); this.emit('change', this.getValue()); }
    /** vor- oder zurückstellen: ±60 = eine Stunde, ±1 = ein Rasterschritt der Minuten */
    step(d) { if (!this.o.interactive || this.o.raw) return; this.moves++; this.setTime(this.t + (Math.abs(d) === 60 ? d : d * this.o.step)); this.live.textContent = Clock.fmt(this.t); }
    /** Minutenzeiger auf einen Winkel ziehen: Die Minuten rasten ein; läuft der Zeiger über die 12, geht die Stunde mit */
    dragTo(deg) {
      const st = this.o.step >= 60 ? 60 : this.o.step, m = mod(Math.round(deg / 6 / st) * st, 60), cur = this.t % 60;
      let d = m - cur; if (d > 30) d -= 60; if (d < -30) d += 60;
      if (this.o.step >= 60) { const hh = mod(Math.round(deg / 30), 12), base = this.t - mod(this.t, HALF); if (hh * 60 !== mod(this.t, HALF)) { this.t = Clock.norm(base + hh * 60); this.render(); this.emit('change', this.getValue()); } return; }      // volle Stunden: der Zeiger wählt die Stunde
      if (d) { this.t = Clock.norm(this.t + d); this.render(); this.emit('change', this.getValue()); }
    }
    angleOf(e) { const m = this.svg.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return mod(Math.atan2(p.y - 120, p.x - 120) * 180 / Math.PI + 90, 360); }
    onDown(e) {
      if (!this.o.interactive || this.o.raw || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const a0 = this.angleOf(e); if (a0 == null) return;
      e.preventDefault(); this.moves++;
      const id = e.pointerId; this.dragTo(a0);
      const move = ev => { if (ev.pointerId !== id) return; const a = this.angleOf(ev); if (a != null) this.dragTo(a); };
      const up = ev => { if (ev.pointerId !== id) return; g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); this.live.textContent = Clock.fmt(this.t); };
      g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    }
    onKey(e) {
      if (!this.o.interactive || this.o.raw) return;
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 60, PageDown: -60 }[e.key];
      if (d) { e.preventDefault(); this.step(this.o.step >= 60 && Math.abs(d) === 1 ? d * 60 : d); }
    }
  }
  LA.Clock = Clock;
})(typeof globalThis !== 'undefined' ? globalThis : this);
