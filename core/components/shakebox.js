/* shakebox.js – Schüttelbox: Box mit n Plättchen und Trennwand. Schütteln verteilt die Plättchen zufällig nach links und rechts.
   Eine Seite (oder die ganze Box) kann abgedeckt werden. Schütteln per Knopf der App oder – falls vorhanden – per Bewegungssensor.
   W-A4: statt Plättchen auch Bilder (symbole.urff.app, ein Gegenstand pro Bild): Optionen img (Bildadresse) und word (Mehrzahl fürs Vorlesen).
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const W = 400, H = 190, HALF = 190, COLS = 5, ROWS = 4;      // je Hälfte 5 × 4 Plätze: bis zu 20 Plättchen auf einer Seite

  class ShakeBox {
    /** Plätze (0…19) für k Plättchen in einer Hälfte: zufällig verteilt, nicht geordnet (kein Abzählen in Reihen) */
    static places(k, rng) { const all = []; for (let i = 0; i < COLS * ROWS; i++) all.push(i); return rng.shuffle(all).slice(0, k).sort((a, b) => a - b); }
    /** zufällige Zerlegung: linke Anzahl 0…n */
    static split(n, rng) { return rng.int(0, n); }

    /** options: { n, left:null (noch nicht geschüttelt), color, rng, interactive:true, motion:true (Bewegungssensor nutzen),
                   img:null (Bild statt Plättchen), word:null (z. B. „Äpfel“ statt „Plättchen“ in der Ansage) } */
    constructor(container, options) {
      this.o = Object.assign({ n: 5, left: null, color: '#d0312d', rng: LA.rng.fair, interactive: true, motion: true, img: null, word: null }, options);
      this.handlers = {};
      this.n = this.o.n; this.left = this.o.left; this.hidden = { left: false, right: false }; this.hl = null;
      this.pos = { left: [], right: [] };
      this.shakes = 0;
      this.host = LA.h('div', { class: 'sb' + (this.o.img ? ' sb-pics' : '') });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.pic = LA.h('div', { class: 'sb-pic' });
      this.host.append(this.pic, this.live);
      container.append(this.host);
      if (this.left != null) this.place();
      this.render();
      this.onMotion = e => {
        const a = e.accelerationIncludingGravity || e.acceleration; if (!a || a.x == null) return;
        const v = [a.x, a.y, a.z], last = this.lastAcc; this.lastAcc = v;
        if (!last) return;
        const d = Math.abs(v[0] - last[0]) + Math.abs(v[1] - last[1]) + Math.abs(v[2] - last[2]);
        const now = Date.now();
        if (d > 28 && now - (this.lastShake || 0) > 900) { this.lastShake = now; this.emit('motion', {}); }
      };
      if (this.o.motion && g.addEventListener && 'DeviceMotionEvent' in g) g.addEventListener('devicemotion', this.onMotion);
      ShakeBox.last = this;
    }
    /** iOS verlangt eine Erlaubnis für den Bewegungssensor; aufrufen bei einem Tipp des Kindes. Ohne Sensor passiert nichts. */
    static askMotion() { try { const D = g.DeviceMotionEvent; if (D && typeof D.requestPermission === 'function') D.requestPermission().catch(() => {}); } catch (e) { /* kein Sensor */ } }

    place() { this.pos = { left: ShakeBox.places(this.left, this.o.rng), right: ShakeBox.places(this.n - this.left, this.o.rng) }; }
    render() {
      const r = 15, cw = (HALF - 20) / COLS, ch = (H - 30) / ROWS;
      const dots = (list, x0) => list.map(p => { const c = p % COLS, row = Math.floor(p / COLS), jx = ((p * 7) % 5 - 2) * 1.6, jy = ((p * 11) % 5 - 2) * 1.6, cx = x0 + 10 + cw * (c + 0.5) + jx, cy = 15 + ch * (row + 0.5) + jy;
        if (this.o.img) return `<image class="sb-dot sb-img" href="${this.o.img}" x="${cx - 17}" y="${cy - 17}" width="34" height="34" preserveAspectRatio="xMidYMid meet"/>`;
        return `<circle class="sb-dot" cx="${x0 + 10 + cw * (c + 0.5) + jx}" cy="${15 + ch * (row + 0.5) + jy}" r="${r}" fill="${this.o.color}" stroke="rgba(0,0,0,.55)" stroke-width="2"/>`; }).join('');
      const lid = (side, x0) => (this.hidden[side] ? `<g class="sb-lid sb-lid-${side}"><rect x="${x0 + 4}" y="4" width="${HALF + 2}" height="${H - 8}" rx="8" fill="#8a9299" stroke="#2f3437" stroke-width="3"/><text x="${x0 + 5 + HALF / 2}" y="${H / 2 + 16}" text-anchor="middle" font-size="48" font-weight="700" fill="#fff">?</text></g>` : '');
      const hl = side => (this.hl === side ? `<rect class="sb-hl" x="${side === 'left' ? 6 : W / 2 + 6}" y="6" width="${HALF - 2}" height="${H - 12}" rx="7" fill="none" stroke="#e08a00" stroke-width="6"/>` : '');
      this.pic.innerHTML = `<svg xmlns="${NS}" class="sb-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">
        <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="12" fill="#f4ead2" stroke="#2f3437" stroke-width="4"/>
        ${this.left == null ? `<text x="${W / 2}" y="${H / 2 + 14}" text-anchor="middle" font-size="40" font-weight="700" fill="#8a7a55">${this.n}</text>` : (this.hidden.left ? '' : dots(this.pos.left, 0)) + (this.hidden.right ? '' : dots(this.pos.right, W / 2))}      /* verdeckte Plättchen stehen gar nicht erst im Bild */
        ${this.left == null ? '' : `<rect x="${W / 2 - 4}" y="2" width="8" height="${H - 4}" fill="#2f3437"/>`}
        ${hl('left')}${hl('right')}${lid('left', 0)}${lid('right', W / 2 - 4)}
      </svg>`;
      this.host.classList.toggle('is-unshaken', this.left == null);
      const part = side => (this.hidden[side] ? LA.t('sb.hidden') : String(side === 'left' ? this.left : this.n - this.left));
      const live = this.left == null ? LA.t('sb.live.closed', { n: this.n }) : LA.t('sb.live', { n: this.n, left: part('left'), right: part('right') });
      this.live.textContent = this.o.word ? live.replace('Plättchen', this.o.word) : live;
    }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { n: this.n, left: this.left, hidden: Object.assign({}, this.hidden) }; }
    setState(state) {
      if ('n' in state) this.n = state.n;
      if ('left' in state) { this.left = state.left; if (this.left != null) this.place(); }
      if (state.hidden) this.hidden = Object.assign({ left: false, right: false }, state.hidden);
      this.render(); this.emit('change', this.getValue());
      return Promise.resolve();
    }
    getValue() { return { n: this.n, left: this.left, right: this.left == null ? null : this.n - this.left, shaken: this.left != null, shakes: this.shakes }; }
    setInteractive(on) { this.o.interactive = !!on; }
    /** Abdecken: 'left' | 'right' | true (beide Seiten) | false (alles offen) */
    cover(side) { this.hidden = side === true ? { left: true, right: true } : side ? { left: side === 'left', right: side === 'right' } : { left: false, right: false }; this.render(); return Promise.resolve(); }
    get covered() { return this.hidden.left || this.hidden.right; }
    /** Hervorheben: 'left' | 'right' · '' = aus */
    highlight(side) { this.hl = side || null; this.render(); }
    /** Lösungsweg: {reveal:true} deckt auf · {shake:left} schüttelt zu einer bestimmten Zerlegung · {pause:ms} */
    async animateSolution(steps) {
      for (const st of steps || []) {
        if (!this.host.isConnected) return;
        if (st.pause) await LA.wait(st.pause);
        if (st.shake != null) await this.shake(st.shake, true);
        if (st.reveal) { this.cover(false); this.host.classList.remove('sb-pop'); void this.host.offsetWidth; this.host.classList.add('sb-pop'); await LA.wait(250); }
      }
      this.emit('done', this.getValue());
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { if (g.removeEventListener) g.removeEventListener('devicemotion', this.onMotion); this.host.remove(); this.handlers = {}; }

    /* ----- Handlung ----- */
    /** Schütteln: Die Box wackelt kurz, danach liegen links `left` Plättchen (ohne Angabe: zufällig). */
    async shake(left, force) {
      if ((!this.o.interactive && !force) || this.busy) return null;
      this.busy = true;
      this.host.classList.add('is-shaking');
      await LA.wait(420);
      this.host.classList.remove('is-shaking');
      this.left = left == null ? ShakeBox.split(this.n, this.o.rng) : left;
      this.place(); this.shakes++;
      this.busy = false;
      if (!this.host.isConnected) return null;
      this.render();
      const v = this.getValue();
      this.emit('shake', v); this.emit('change', v);
      return v;
    }
  }
  LA.ShakeBox = ShakeBox;
})(typeof globalThis !== 'undefined' ? globalThis : this);
