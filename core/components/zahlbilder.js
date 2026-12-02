/* zahlbilder.js – Zahldarstellungen bis 10 (A10; wiederverwendbar für B8 und W-A1).
   Alle Bilder sind SVG und skalieren mit dem Platz.

   LA.Zahlbild.dice(n)        Würfelbild 0–6; 7–10 als Zehner-Würfelbild: zwei Würfel 5 + (n − 5), wie im Heft
   LA.Zahlbild.hands(n)       Fingerbild mit zwei Händen (Kraft der Fünf: erst die linke Hand voll, dann rechts)
   LA.Zahlbild.eggs(n)        Eierkarton 2 × 5
   LA.Zahlbild.strip(n)       Rechenstreifen mit 10 Feldern, Farbwechsel nach 5
   LA.Zahlbild.digit(n)       Zahlkarte
   LA.Zahlbild.make(kind, n)  eine der Darstellungen nach Namen ('dice'|'hands'|'eggs'|'strip'|'digit')
   new LA.Hands(container, { value: [l, r], edit: true, onChange: ([l, r]) => … })
                              Fingerbild zum Antippen: jeder Finger hebt oder senkt sich; getValue() → [links, rechts]
   LA.Zahlbild.scene(items, opts)
                              Bildmenge als SVG: items = [{ x, y, s }] in einem Feld 100 × opts.h; opts.src = Bildadresse
                              (Symbol von symbole.urff.app) oder null (dann eigener schlichter Kreis); opts.tap(i, el) macht Bilder antippbar
   LA.Zahlbild.layout(n, kind, rng, opts)
                              Positionen für eine Bildmenge: 'row' (Fünfergruppen), 'dice' (Würfelbild-Anordnung), 'scatter' (verstreut, ohne Überlappung)
   Die Positions- und Prüffunktionen laufen ohne DOM (Node-Tests). */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const KINDS = ['dice', 'hands', 'eggs', 'strip', 'digit'];

  /* Augen auf dem Würfel (3 × 3-Raster) */
  const P = { tl: [27, 27], tr: [73, 27], ml: [27, 50], c: [50, 50], mr: [73, 50], bl: [27, 73], br: [73, 73] };
  const PIPS = { 0: [], 1: ['c'], 2: ['tl', 'br'], 3: ['tl', 'c', 'br'], 4: ['tl', 'tr', 'bl', 'br'], 5: ['tl', 'tr', 'c', 'bl', 'br'], 6: ['tl', 'tr', 'ml', 'mr', 'bl', 'br'] };
  /** Würfel, aus denen ein Würfelbild besteht: bis 6 einer, darüber 5 und der Rest */
  const diceParts = n => (n <= 6 ? [n] : [5, n - 5]);
  /** Hat das Würfelbild eine Mitte (Auge in der Mitte)? Bis 6 die ungeraden Zahlen; 7–10 immer, denn die Fünf hat eine Mitte */
  const hasMiddle = n => diceParts(n).some(k => PIPS[k].includes('c'));
  /** Finger je Hand: erst die linke Hand voll */
  const handParts = n => [Math.min(5, n), Math.max(0, n - 5)];

  function svgEl(viewBox, cls, label) {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', viewBox); s.setAttribute('class', 'zb ' + cls);
    if (label) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); } else s.setAttribute('aria-hidden', 'true');
    return s;
  }
  function dieSvg(k, x) { return `<g transform="translate(${x},0)"><rect class="zb-die" x="4" y="4" width="92" height="92" rx="16"/>` + PIPS[k].map(p => `<circle class="zb-pip" cx="${P[p][0]}" cy="${P[p][1]}" r="9"/>`).join('') + '</g>'; }
  function dice(n) {
    const parts = diceParts(n), s = svgEl(`0 0 ${parts.length * 110 - 10} 100`, 'zb-dice', 'Würfelbild ' + n);
    s.innerHTML = parts.map((k, i) => dieSvg(k, i * 110)).join('');
    return s;
  }

  /* Hand: Handfläche und fünf Finger (Daumen seitlich). up = Anzahl gehobener Finger (vom Daumen an) oder Liste je Finger */
  const FINGERS = [{ x: 6, y: 50, w: 15, h: 34, r: -38 }, { x: 22, y: 12, w: 14, h: 46 }, { x: 38, y: 6, w: 14, h: 52 }, { x: 54, y: 10, w: 14, h: 48 }, { x: 70, y: 20, w: 13, h: 40 }];
  function handSvg(up, x, mirror, edit, side) {
    const on = Array.isArray(up) ? up : [0, 1, 2, 3, 4].map(i => i < up);
    const t = mirror ? `translate(${x + 90},0) scale(-1,1)` : `translate(${x},0)`;
    const f = FINGERS.map((d, i) => {
      const hh = on[i] ? d.h : d.h * 0.2, yy = on[i] ? d.y : d.y + d.h - hh;          // eingeklappt: nur der Knöchel
      const rot = d.r ? ` transform="rotate(${d.r} ${d.x + d.w / 2} ${d.y + d.h})"` : '';
      return `<g class="zb-finger${on[i] ? ' is-up' : ''}" data-side="${side}" data-f="${i}"${edit ? ` role="button" tabindex="0" aria-pressed="${!!on[i]}" aria-label="${side === 0 ? 'linke' : 'rechte'} Hand, Finger ${i + 1}"` : ''}${rot}>` +
        `<rect class="zb-hit" x="${d.x - 3}" y="${d.y - 4}" width="${d.w + 6}" height="${d.h + 8}" fill="transparent"/>` +
        `<rect class="zb-f" x="${d.x}" y="${yy}" width="${d.w}" height="${hh + 8}" rx="${d.w / 2}"/></g>`;
    }).join('');
    return `<g transform="${t}"><rect class="zb-palm" x="18" y="52" width="68" height="52" rx="18"/>${f}</g>`;
  }
  function hands(n, opts) {
    const [l, r] = Array.isArray(n) ? n : handParts(n), o = opts || {};
    const s = svgEl('0 0 222 108', 'zb-hands', o.edit ? null : 'Fingerbild ' + (l + r));
    // Handrücken, wie das Kind die eigenen Hände sieht: Daumen innen
    s.innerHTML = handSvg(Array.isArray(o.fingers) ? o.fingers[0] : l, 0, true, o.edit, 0) + handSvg(Array.isArray(o.fingers) ? o.fingers[1] : r, 128, false, o.edit, 1);
    return s;
  }
  function eggs(n) {
    const s = svgEl('0 0 250 104', 'zb-eggs', 'Eierkarton mit ' + n + (n === 1 ? ' Ei' : ' Eiern'));
    let out = '<rect class="zb-box" x="2" y="2" width="246" height="100" rx="10"/>';
    for (let i = 0; i < 10; i++) {
      const cx = 27 + (i % 5) * 49, cy = 28 + Math.floor(i / 5) * 48;
      out += `<circle class="zb-cup" cx="${cx}" cy="${cy}" r="20"/>` + (i < n ? `<ellipse class="zb-egg" cx="${cx}" cy="${cy}" rx="14" ry="18"/>` : '');
    }
    s.innerHTML = out;
    return s;
  }
  function strip(n) {
    const s = svgEl('0 0 304 34', 'zb-strip', 'Rechenstreifen mit ' + n + ' Feldern');
    let out = '';
    for (let i = 0; i < 10; i++) out += `<rect class="zb-cell${i < n ? (i < 5 ? ' is-a' : ' is-b') : ''}" x="${2 + i * 30}" y="2" width="30" height="30"/>`;
    s.innerHTML = out + '<line class="zb-mid" x1="152" y1="0" x2="152" y2="34"/>';
    return s;
  }
  function digit(n) {
    const s = svgEl('0 0 100 100', 'zb-digit', 'Zahl ' + n);
    s.innerHTML = `<rect class="zb-card" x="4" y="4" width="92" height="92" rx="12"/><text x="50" y="72" text-anchor="middle" class="zb-num">${n}</text>`;
    return s;
  }
  const make = (kind, n) => ({ dice, hands, eggs, strip, digit })[kind](n);

  /* ---------- Bildmengen ---------- */
  /** Positionen [{x, y, s}] im Feld 100 × H; s = Bildgröße */
  function layout(n, kind, rng, opts) {
    const o = Object.assign({ h: 60, size: 15, jitter: 0 }, opts), out = [];
    if (kind === 'row') {                                           // Fünfergruppen, bei mehr als 5 zwei Reihen
      const perRow = n > 5 ? 5 : n, rows = Math.ceil(n / 5) || 1, s = Math.min(o.size, 96 / (perRow * 1.25 || 1), o.h / (rows * 1.3)), gapX = s * 1.25, top = (o.h - rows * s * 1.3) / 2;
      for (let i = 0; i < n; i++) { const r = Math.floor(i / 5), c = i % 5; out.push({ x: 50 - (perRow * gapX) / 2 + c * gapX + gapX / 2, y: top + r * s * 1.3 + s / 2, s }); }
      return out;
    }
    if (kind === 'dice') {                                          // wie Würfelaugen, 7–10 auf zwei Würfelflächen
      const parts = diceParts(n), s = o.size, w = parts.length === 1 ? 50 : 46;
      parts.forEach((k, j) => { const cx = parts.length === 1 ? 50 : 26 + j * 48; for (const p of PIPS[k]) out.push({ x: cx + (P[p][0] - 50) * w / 100 * 1.15, y: o.h / 2 + (P[p][1] - 50) * o.h / 100 * 1.15, s }); });
      return out;
    }
    // verstreut: zufällige Plätze mit Mindestabstand; gelingt es nicht, neu beginnen (höchstens 30-mal), sonst Fünferreihen
    for (let attempt = 0; attempt < 30; attempt++) {
      out.length = 0;
      for (let tries = 0; out.length < n && tries < 600; tries++) {
        const s = o.sizes ? o.sizes[out.length] : o.size;
        const p = { x: s / 2 + 2 + rng.next() * (100 - s - 4), y: s / 2 + 2 + rng.next() * (o.h - s - 4), s };
        if (out.every(q => Math.hypot(q.x - p.x, q.y - p.y) > (q.s + p.s) / 2 + 1.5)) out.push(p);
      }
      if (out.length === n) return out.map(p => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, s: p.s }));
    }
    return layout(n, 'row', rng, o);
  }
  /** Bildmenge als SVG. opts: { h, src, label, tap(i, g), cls } */
  function scene(items, opts) {
    const o = Object.assign({ h: 60 }, opts), s = svgEl('0 0 100 ' + o.h, 'zb-scene ' + (o.cls || ''), o.tap ? null : o.label || items.length + ' Bilder');
    const els = items.map((it, i) => {
      const gEl = document.createElementNS(NS, 'g');
      gEl.setAttribute('class', 'zb-item');
      gEl.setAttribute('data-i', String(i));
      gEl.style.transform = `translate(${it.x}px, ${it.y}px)`;
      const inner = o.src
        ? `<image href="${o.src}" x="${-it.s / 2}" y="${-it.s / 2}" width="${it.s}" height="${it.s}" preserveAspectRatio="xMidYMid meet"/>`
        : `<circle class="zb-dot" r="${it.s * 0.42}"/><circle class="zb-shine" cx="${-it.s * 0.14}" cy="${-it.s * 0.14}" r="${it.s * 0.1}"/>`;
      gEl.innerHTML = `<rect class="zb-hit" x="${-it.s / 2}" y="${-it.s / 2}" width="${it.s}" height="${it.s}" fill="transparent"/>` + inner +
        `<g class="zb-mark"><circle class="zb-trace" cx="${it.s * 0.36}" cy="${-it.s * 0.36}" r="${Math.max(2.2, it.s * 0.13)}"/><path class="zb-cross" d="M${-it.s * 0.4} ${-it.s * 0.4}L${it.s * 0.4} ${it.s * 0.4}M${it.s * 0.4} ${-it.s * 0.4}L${-it.s * 0.4} ${it.s * 0.4}"/></g>`;
      if (o.tap) {
        gEl.setAttribute('role', 'button'); gEl.setAttribute('tabindex', '0');
        if (o.itemLabel) gEl.setAttribute('aria-label', o.itemLabel(i));
        const go = e => { e.preventDefault(); o.tap(i, gEl); };
        gEl.addEventListener('click', go);
        gEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(e); });
      }
      s.append(gEl);
      return gEl;
    });
    s.items = els;
    /** Bilder an neue Plätze bewegen (mit Übergang, CSS) */
    s.moveTo = pos => pos.forEach((p, i) => { if (els[i]) els[i].style.transform = `translate(${p.x}px, ${p.y}px)`; });
    return s;
  }

  /* ---------- Fingerbild zum Antippen ---------- */
  class Hands {
    constructor(container, opts) {
      this.o = Object.assign({ value: [0, 0], edit: true }, opts);
      this.f = [0, 1].map(s => [0, 1, 2, 3, 4].map(i => i < this.o.value[s]));
      this.el = document.createElement('div');
      this.el.className = 'zb-handbox' + (this.o.edit ? ' is-edit' : '');
      container.append(this.el);
      this.render();
      Hands.last = this;
    }
    render() {
      this.el.replaceChildren(hands([0, 0], { edit: this.o.edit && !this.locked, fingers: this.f }));
      this.el.setAttribute('aria-label', 'Fingerbild: ' + this.count() + ' Finger');
      if (!this.o.edit || this.locked) return;
      for (const fg of this.el.querySelectorAll('.zb-finger')) {
        const go = e => { e.preventDefault(); this.toggle(+fg.dataset.side, +fg.dataset.f); };
        fg.addEventListener('click', go);
        fg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(e); });
      }
    }
    toggle(side, i) {
      if (this.locked) return;
      this.f[side][i] = !this.f[side][i];
      this.render();
      const fg = this.el.querySelector(`.zb-finger[data-side="${side}"][data-f="${i}"]`);
      if (fg) fg.focus();
      if (this.o.onChange) this.o.onChange(this.getValue());
    }
    getValue() { return this.f.map(h => h.filter(Boolean).length); }
    count() { return this.getValue().reduce((a, b) => a + b, 0); }
    setValue([l, r]) { this.f = [l, r].map(n => [0, 1, 2, 3, 4].map(i => i < n)); this.render(); }
    lock(on) { this.locked = on !== false; this.render(); }
    destroy() { this.el.remove(); }
  }

  LA.Zahlbild = { KINDS, dice, hands, eggs, strip, digit, make, scene, layout, diceParts, handParts, hasMiddle, PIPS };
  LA.Hands = Hands;
})(typeof globalThis !== 'undefined' ? globalThis : this);
