/* chance.js – Zufallsgeräte: Kugelglas, Glücksrad (Felder einfärbbar), Würfel (auch Sonderwürfel), zwei Würfel (Augensumme), Münze.
   Der Zufall kommt aus crypto.getRandomValues (fair, ohne festen Startwert); ganze Zahlen ohne Schieflage durch Verwerfen.
   Ein Modell beschreibt gleich wahrscheinliche Einzelausgänge: { kind:'jar', balls:[…Farben] } · { kind:'wheel', sectors:[…Farben] }
   · { kind:'die', faces:[…] } · { kind:'sum2' } · { kind:'coin' }.
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const COL = { rot: ['Rot', '#e4572e', 'rote'], blau: ['Blau', '#2f7fd0', 'blaue'], gelb: ['Gelb', '#f2c230', 'gelbe'], gruen: ['Grün', '#4c9f50', 'grüne'] };
  const ORDER = ['rot', 'blau', 'gelb', 'gruen'];
  const cryptoObj = g.crypto && g.crypto.getRandomValues ? g.crypto : null;
  const buf = new Uint32Array(4096); let bufPos = 4096;
  /** nächste 32-Bit-Zufallszahl */
  const next32 = () => { if (bufPos >= buf.length) { if (cryptoObj) cryptoObj.getRandomValues(buf); else for (let i = 0; i < buf.length; i++) buf[i] = Math.floor(Math.random() * 4294967296); bufPos = 0; } return buf[bufPos++]; };
  const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };

  class Chance {
    static get COLORS() { return JSON.parse(JSON.stringify(COL)); }
    static get ORDER() { return ORDER.slice(); }
    static get secure() { return !!cryptoObj; }
    /** ganze Zufallszahl 0 … n−1, alle gleich wahrscheinlich (Verwerfen statt Modulo-Schieflage) */
    static int(n) { const lim = Math.floor(4294967296 / n) * n; let x; do x = next32(); while (x >= lim); return x % n; }
    /** alle gleich wahrscheinlichen Einzelausgänge eines Modells (als Beschriftungen) */
    static space(m) { if (m.kind === 'jar') return m.balls.slice(); if (m.kind === 'wheel') return m.sectors.slice(); if (m.kind === 'die') return (m.faces || [1, 2, 3, 4, 5, 6]).map(String); if (m.kind === 'coin') return ['Kopf', 'Zahl']; const out = []; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) out.push(String(a + b)); return out; }
    /** mögliche Ergebnisse in fester Reihenfolge (Farben wie in ORDER, Zahlen aufsteigend) */
    static labels(m) { const s = [...new Set(Chance.space(m))]; return s.every(x => ORDER.includes(x)) ? ORDER.filter(x => s.includes(x)) : s.every(x => /^\d+$/.test(x)) ? s.sort((a, b) => a - b) : s; }
    /** Verteilung: { total, count: { Ergebnis: Anzahl der Einzelausgänge } } */
    static dist(m) { const sp = Chance.space(m), count = {}; for (const x of sp) count[x] = (count[x] || 0) + 1; return { total: sp.length, count }; }
    /** ein Versuch */
    static sample(m) { if (m.kind === 'sum2') return String(Chance.int(6) + Chance.int(6) + 2); const sp = Chance.space(m); return sp[Chance.int(sp.length)]; }
    /** Serie von n Versuchen → Häufigkeiten je Ergebnis (in der Reihenfolge von labels) */
    static series(m, n) { const labs = Chance.labels(m), idx = {}, out = labs.map(() => 0); labs.forEach((l, i) => { idx[l] = i; }); if (m.kind === 'sum2') { for (let i = 0; i < n; i++) out[Chance.int(6) + Chance.int(6)]++; return out; } const sp = Chance.space(m).map(x => idx[x]), k = sp.length; for (let i = 0; i < n; i++) out[sp[Chance.int(k)]]++; return out; }
    static colorName(c) { return COL[c] ? COL[c][0] : String(c); }
    static colorHex(c) { return COL[c] ? COL[c][1] : '#d9dde1'; }
    /** Würfelbild als SVG-Text */
    static dieSvg(v, size, fill) { const s = size || 44, u = s / 4, n = Number(v); return `<svg class="cn-die" viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" role="img" aria-label="${v}"><rect x="1.5" y="1.5" width="${s - 3}" height="${s - 3}" rx="${s * 0.18}" fill="${fill || '#fff'}" stroke="#22262a" stroke-width="2"/>` + (PIPS[n] ? PIPS[n].map(p => `<circle cx="${u * (p[0] + 1)}" cy="${u * (p[1] + 1)}" r="${s * 0.085}" fill="#22262a"/>`).join('') : `<text x="${s / 2}" y="${s * 0.68}" text-anchor="middle" font-size="${s * 0.5}" font-weight="700">${v}</text>`) + '</svg>'; }

    /** options: { model, edit:false (Glücksrad: Feld antippen wechselt die Farbe), palette:[Farben zum Einfärben], size, interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ model: { kind: 'die' }, edit: false, palette: ORDER.slice(0, 3), size: 220, interactive: true }, options);
      this.handlers = {}; this.animToken = 0; this.last = null; this.angle = 0; this.hlLabel = null; this.pair = null;
      this.model = JSON.parse(JSON.stringify(this.o.model));
      this.host = LA.h('div', { class: 'cn cn-' + this.model.kind });
      this.wrap = LA.h('div', { class: 'cn-wrap' });
      this.fig = LA.h('div', { class: 'cn-fig' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.wrap.append(this.fig); this.host.append(this.wrap, this.live); container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      this.fig.addEventListener('click', e => { const el = e.target.closest ? e.target.closest('[data-i]') : null; if (el) this.cycle(Number(el.getAttribute('data-i'))); });
      this.fig.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const el = e.target.closest ? e.target.closest('[data-i]') : null; if (el) { e.preventDefault(); this.cycle(Number(el.getAttribute('data-i'))); } });
      this.render();
      Chance.last = this;
    }
    render() {
      const m = this.model, S = this.o.size, act = this.o.interactive && this.o.edit; let s = '';
      if (m.kind === 'wheel') {
        const n = m.sectors.length, R = S / 2 - 8, c = S / 2;
        s = `<svg class="cn-svg" viewBox="0 0 ${S} ${S + 14}" width="${S}" height="${S + 14}" role="group" aria-label="${LA.t('cn.wheel', { n })}"><g transform="translate(0 14)"><g class="cn-rot" style="transform:rotate(${this.angle}deg);transform-origin:${c}px ${c}px">`;
        m.sectors.forEach((col, i) => { const a0 = 2 * Math.PI * i / n - Math.PI / 2, a1 = 2 * Math.PI * (i + 1) / n - Math.PI / 2, p = a => (c + R * Math.cos(a)).toFixed(2) + ' ' + (c + R * Math.sin(a)).toFixed(2); s += `<path class="cn-sec${this.hlLabel === col ? ' is-hl' : ''}" data-i="${i}" d="M${c} ${c} L${p(a0)} A${R} ${R} 0 0 1 ${p(a1)} Z" fill="${Chance.colorHex(col)}"${act ? ` tabindex="0" role="button" aria-label="${LA.t('cn.sector', { i: i + 1, c: Chance.colorName(col) })}"` : ''}/>`; });
        s += `</g><circle cx="${c}" cy="${c}" r="${S * 0.05}" fill="#22262a"/></g><polygon class="cn-pointer" points="${c - 11},2 ${c + 11},2 ${c},26"/></svg>`;
      } else if (m.kind === 'jar') {
        const n = m.balls.length, per = n > 8 ? 5 : 4, r = S * 0.085, w = S * 0.74, x0 = (S - w) / 2, bottom = S - 12;
        s = `<svg class="cn-svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" role="img" aria-label="${LA.t('cn.jar', { n })}"><path class="cn-glass" d="M${x0 + 14} 14 H${x0 + w - 14} V${S * 0.2} Q${x0 + w} ${S * 0.26} ${x0 + w} ${S * 0.38} V${bottom - 12} Q${x0 + w} ${bottom} ${x0 + w - 12} ${bottom} H${x0 + 12} Q${x0} ${bottom} ${x0} ${bottom - 12} V${S * 0.38} Q${x0} ${S * 0.26} ${x0 + 14} ${S * 0.2} Z"/>`;
        m.balls.forEach((col, i) => { const row = Math.floor(i / per), k = i % per, inRow = Math.min(per, n - row * per), cx = S / 2 + (k - (inRow - 1) / 2) * (r * 2.25), cy = bottom - 10 - r - row * (r * 2.15); s += `<circle class="cn-ball${this.last === col && this.lastIdx === i ? ' is-drawn' : ''}${this.hlLabel === col ? ' is-hl' : ''}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${Chance.colorHex(col)}"/>`; });
        s += '</svg>';
      } else if (m.kind === 'coin') s = `<svg class="cn-svg" viewBox="0 0 ${S} ${S}" width="${S * 0.6}" height="${S * 0.6}" role="img" aria-label="${this.last || LA.t('cn.coin')}"><circle cx="${S / 2}" cy="${S / 2}" r="${S * 0.42}" fill="#f2c230" stroke="#8a6a1a" stroke-width="6"/><text x="${S / 2}" y="${S * 0.58}" text-anchor="middle" font-size="${S * 0.2}" font-weight="700">${this.last || '?'}</text></svg>`;
      else if (m.kind === 'sum2') { const p = this.pair || [null, null]; s = '<div class="cn-dice">' + Chance.dieSvg(p[0] || '?', S * 0.4, '#ffd9cf') + Chance.dieSvg(p[1] || '?', S * 0.4, '#d6e6fb') + '</div>'; }
      else s = '<div class="cn-dice">' + Chance.dieSvg(this.last || '?', S * 0.45) + '</div>' + (m.faces ? '<div class="cn-faces" role="img" aria-label="' + LA.t('cn.faces', { f: m.faces.join(', ') }) + '">' + m.faces.map(f => Chance.dieSvg(f, 30)).join('') + '</div>' : '');
      this.fig.innerHTML = s;
      this.host.classList.toggle('is-static', !act);
    }
    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { model: JSON.parse(JSON.stringify(this.model)), last: this.last }; }
    setState(state) { this.animToken++; if (state.model) this.model = JSON.parse(JSON.stringify(state.model)); if ('last' in state) this.last = state.last; this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    getValue() { return { model: JSON.parse(JSON.stringify(this.model)), last: this.last, dist: Chance.dist(this.model) }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** alle Felder oder Kugeln eines Ergebnisses hervorheben · null = aus */
    highlight(label) { this.hlLabel = label || null; this.render(); }
    /** Lösung zeigen. steps: {model:{…}} Gerät so einstellen · {pause:ms} */
    animateSolution(steps) { const run = async () => { for (const st of steps || []) { if (!this.host.isConnected) return; if (st.pause) await LA.wait(st.pause); if (st.model) { this.model = JSON.parse(JSON.stringify(st.model)); this.render(); } } this.emit('change', this.getValue()); this.emit('done', this.getValue()); }; return run(); }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }
    /* ----- Handlungen ----- */
    /** Glücksrad: Feld i bekommt die nächste Farbe der Palette */
    cycle(i) { if (!this.o.interactive || !this.o.edit || this.model.kind !== 'wheel') return false; const pal = this.o.palette, k = pal.indexOf(this.model.sectors[i]); this.model.sectors[i] = pal[(k + 1) % pal.length]; this.render(); const el = this.fig.querySelector('[data-i="' + i + '"]'); if (el && el.focus) el.focus({ preventScroll: true }); this.live.textContent = LA.t('cn.sector', { i: i + 1, c: Chance.colorName(this.model.sectors[i]) }); this.emit('change', this.getValue()); return true; }
    /** ein Versuch mit kurzer Bewegung; liefert das Ergebnis */
    async try() {
      const m = this.model, token = ++this.animToken, quick = g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let out;
      if (m.kind === 'wheel') { const n = m.sectors.length, i = Chance.int(n), within = (Chance.int(60) + 20) / 100; out = m.sectors[i]; const target = 360 * 3 - (i + within) * 360 / n; this.angle = Math.ceil(this.angle / 360) * 360 + target; this.render(); const rot = this.fig.querySelector('.cn-rot'); if (rot && !quick) { rot.style.transition = 'none'; rot.style.transform = 'rotate(' + (this.angle - target) + 'deg)'; void rot.getBoundingClientRect(); rot.style.transition = 'transform .7s cubic-bezier(.2,.7,.2,1)'; rot.style.transform = 'rotate(' + this.angle + 'deg)'; await LA.wait(720); } }
      else if (m.kind === 'jar') { const i = Chance.int(m.balls.length); out = m.balls[i]; this.lastIdx = i; }
      else if (m.kind === 'sum2') { const a = Chance.int(6) + 1, b = Chance.int(6) + 1; if (!quick) for (let k = 0; k < 4; k++) { this.pair = [Chance.int(6) + 1, Chance.int(6) + 1]; this.render(); await LA.wait(60); if (token !== this.animToken) return null; } this.pair = [a, b]; out = String(a + b); }
      else { out = Chance.sample(m); if (m.kind === 'die' && !quick) for (let k = 0; k < 4; k++) { this.last = Chance.sample(m); this.render(); await LA.wait(60); if (token !== this.animToken) return null; } }
      if (token !== this.animToken) return null;
      this.last = out; if (m.kind !== 'wheel') this.render();
      this.live.textContent = Chance.colorName(out); this.emit('result', { outcome: out, pair: this.pair });
      return out;
    }
  }
  LA.Chance = Chance;
})(typeof globalThis !== 'undefined' ? globalThis : this);
