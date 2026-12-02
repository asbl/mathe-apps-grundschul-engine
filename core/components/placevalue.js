/* placevalue.js – Stellenwertmaterial (Einerwürfel, Zehnerstangen, Hunderterplatten in 2D-Draufsicht, Tausenderwürfel als
   3D-Würfel) und Stellentafel H | Z | E (W-A8: bis HT, optional M) mit Plättchen. Ab ZT gibt es nur noch Plättchen in der Stellentafel. Beide Ansichten zeigen denselben Zustand und liegen nebeneinander (synchron in jeder Situation).
   Bedienung: je Stellenwert „+“ legt ein Teil dazu, „−“ nimmt eines weg; auch das Antippen des Feldes legt ein Teil.
              Bündeln: 10 Einer → 1 Zehner, 10 Zehner → 1 Hunderter. Entbündeln (Wechseln): 1 Zehner → 10 Einer, 1 Hunderter → 10 Zehner.
              Stellentafel: Plättchen von einer Spalte in eine andere ziehen (verschieben).
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const NS = 'http://www.w3.org/2000/svg';
  const VAL = { m: 1000000, ht: 100000, zt: 10000, t: 1000, h: 100, z: 10, e: 1 };
  const UP = { e: 'z', z: 'h', h: 't', t: 'zt', zt: 'ht', ht: 'm' }, DOWN = { m: 'ht', ht: 'zt', zt: 't', t: 'h', h: 'z', z: 'e' };
  const MAXN = { h: 10, z: 30, e: 30, t: 20, zt: 20, ht: 20, m: 9 };
  /** Spalten je Variante (places): ZE · HZE (bisher) · THZE · ZT · HT · M (W-A8) */
  const PLACES = { ZE: ['z', 'e'], HZE: ['h', 'z', 'e'], THZE: ['t', 'h', 'z', 'e'], ZT: ['zt', 't', 'h', 'z', 'e'], HT: ['ht', 'zt', 't', 'h', 'z', 'e'], M: ['m', 'ht', 'zt', 't', 'h', 'z', 'e'] };
  const LETTER = { m: 'M', ht: 'HT', zt: 'ZT', t: 'T', h: 'H', z: 'Z', e: 'E' };
  const keysOf = places => PLACES[places] || PLACES.HZE;
  const big = places => keysOf(places).length > 3;
  /** größte Anzahl je Spalte: Hunderter wie bisher 10, in den großen Tafeln 20 (damit ein Tausender gewechselt werden kann) */
  const maxOf = (k, places) => (k === 'h' && big(places) ? 20 : MAXN[k]);
  const blank = places => { const o = { h: 0, z: 0, e: 0 }; for (const k of keysOf(places)) o[k] = 0; return o; };

  class PlaceValue {
    /* ---------- Rechnen ohne DOM ---------- */
    static total(s) { let n = 0; for (const k in VAL) n += (s[k] || 0) * VAL[k]; return n; }
    static pieces(s) { let n = 0; for (const k in VAL) n += s[k] || 0; return n; }
    /** vollständig gebündelt: höchstens 9 Teile je Stellenwert (die oberste Spalte darf mehr haben) */
    static bundled(s) { return ['e', 'z', 'h', 't', 'zt', 'ht'].every(k => (s[k] || 0) <= 9 || !(UP[k] in s)) && (s.e || 0) <= 9 && (s.z || 0) <= 9; }
    /** Zustand mit möglichst wenig Teilen (alles gebündelt) */
    static canonical(n, places) {
      if (!big(places)) { const h = places === 'ZE' ? 0 : Math.floor(n / 100); return { h, z: Math.floor((n - 100 * h) / 10), e: n % 10 }; }
      const ks = keysOf(places), out = blank(places); let rest = n;
      ks.forEach((k, i) => { out[k] = i === 0 ? Math.floor(rest / VAL[k]) : Math.floor(rest / VAL[k]) % 10; rest -= out[k] * VAL[k]; });
      return out;
    }
    /** „Aufräumen“: so lange bündeln, bis höchstens 9 Teile je Spalte liegen (bei ZE bleiben Zehner Zehner) */
    static tidy(s, places) {
      if (!big(places)) {
        let { h, z, e } = Object.assign({ h: 0, z: 0, e: 0 }, s);
        z += Math.floor(e / 10); e %= 10;
        if (places !== 'ZE') { h += Math.floor(z / 10); z %= 10; }
        return { h, z, e };
      }
      const ks = keysOf(places).slice().reverse(), out = Object.assign(blank(places), s);
      ks.forEach((k, i) => { if (i < ks.length - 1) { out[ks[i + 1]] += Math.floor(out[k] / 10); out[k] %= 10; } });
      return out;
    }
    static bundle(s, from, places) { const to = UP[from], out = Object.assign(blank(places), s); if (!to || !(to in out) || out[from] < 10 || out[to] >= maxOf(to, places)) return null; out[from] -= 10; out[to] += 1; return out; }
    static unbundle(s, from, places) { const to = DOWN[from], out = Object.assign(blank(places), s); if (!to || out[from] < 1 || out[to] + 10 > maxOf(to, places)) return null; out[from] -= 1; out[to] += 10; return out; }
    /** Schreibweise „3 Z 17 E“ (große Tafeln: „1 ZT 0 T 4 H 0 Z 5 E“) */
    static text(s, places) {
      if (big(places)) return keysOf(places).map(k => (s[k] || 0) + ' ' + LETTER[k]).join(' ');
      const p = []; if (places !== 'ZE') p.push((s.h || 0) + ' H'); p.push((s.z || 0) + ' Z', (s.e || 0) + ' E'); return p.join(' ');
    }

    /** options: { places:'ZE'|'HZE'|'THZE'|'ZT'|'HT'|'M', view:'both'|'material'|'table', colors:{h,z,e}, interactive:true, exchange:true (Bündeln/Wechseln erlaubt),
          controls:true (Knöpfe + und −), move:false (Plättchen in der Stellentafel verschieben) } */
    constructor(container, options) {
      this.o = Object.assign({ places: 'HZE', view: 'both', colors: { h: '#3f9a5a', z: '#d0312d', e: '#3f72af' }, interactive: true, exchange: true, controls: true, move: false }, options);
      this.o.colors = Object.assign({ t: '#7a5bb5', zt: '#d9822b', ht: '#b8478a', m: '#5c4a32' }, this.o.colors);
      this.handlers = {};
      this.s = blank(this.o.places);
      this.animToken = 0;
      this.resetStats();
      this.host = LA.h('div', { class: 'pv-comp pv-' + this.o.places.toLowerCase() + ' pv-view-' + this.o.view });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.matBox = LA.h('div', { class: 'pv-mat' });
      this.tabBox = LA.h('div', { class: 'pv-tab' });
      this.body = LA.h('div', { class: 'pv-body' }, this.o.view !== 'table' ? this.matBox : null, this.o.view !== 'material' ? this.tabBox : null);
      this.host.append(this.body, this.live);
      container.append(this.host);
      this.cover_ = new LA.Cover(this.body);
      this.render();
      PlaceValue.last = this;
    }
    get keys() { return keysOf(this.o.places).slice(); }
    /** Spalten mit Material (ab ZT nur noch Plättchen in der Stellentafel) */
    get matKeys() { return this.keys.filter(k => ['t', 'h', 'z', 'e'].includes(k)); }

    /* ----- Zeichnen ----- */
    /** Material eines Stellenwerts als SVG: Würfel in Zehnerreihen (5 + 5), Stangen stehend in Zehnerreihen, Platten in Fünferreihen */
    static materialSvg(key, n, color, big) {
      const c = big ? 15 : 9, gap5 = c * 0.7;
      let s = '', w = 0, hgt = 0;
      const stroke = 'rgba(0,0,0,.5)';
      if (key === 'e') {
        const rows = Math.max(1, Math.ceil(n / 10)), step = c + 3;
        for (let i = 0; i < n; i++) { const col = i % 10, r = Math.floor(i / 10); s += `<rect class="pv-piece" x="${col * step + (col >= 5 ? gap5 : 0)}" y="${r * (step + 3)}" width="${c}" height="${c}" fill="${color}" stroke="${stroke}" stroke-width="1"/>`; }
        w = 10 * step + gap5; hgt = rows * (step + 3);
      } else if (key === 'z') {
        const rows = Math.max(1, Math.ceil(n / 10)), step = c + 5;
        for (let i = 0; i < n; i++) {
          const col = i % 10, r = Math.floor(i / 10), x = col * step + (col >= 5 ? gap5 : 0), y = r * (10 * c + 10);
          s += `<g class="pv-piece"><rect x="${x}" y="${y}" width="${c}" height="${10 * c}" fill="${color}" stroke="${stroke}" stroke-width="1"/>`;
          for (let k = 1; k < 10; k++) s += `<line x1="${x}" x2="${x + c}" y1="${y + k * c}" y2="${y + k * c}" stroke="${stroke}" stroke-width=".8"/>`;      // 10 sichtbare Würfel
          s += '</g>';
        }
        w = 10 * step + gap5; hgt = rows * (10 * c + 10);
      } else if (key === 't') {                              // Tausenderwürfel: schräg gezeichnet, Vorderseite mit 10 × 10 Kästchen
        const f = 3.2 * c, d = f * 0.42, step = f + d + 6, rows = Math.max(1, Math.ceil(n / 5)), g = f / 10;
        for (let i = 0; i < n; i++) {
          const x = (i % 5) * step, y = Math.floor(i / 5) * (f + d + 6) + d;
          s += `<g class="pv-piece"><path d="M${x} ${y}l${d} ${-d}h${f}l${-d} ${d}z" fill="${color}" stroke="${stroke}" stroke-width="1" style="filter:brightness(1.25)"/><path d="M${x + f} ${y}l${d} ${-d}v${f}l${-d} ${d}z" fill="${color}" stroke="${stroke}" stroke-width="1" style="filter:brightness(.75)"/><rect x="${x}" y="${y}" width="${f}" height="${f}" fill="${color}" stroke="${stroke}" stroke-width="1"/>`;
          for (let k = 1; k < 10; k++) s += `<path d="M${x + k * g} ${y}v${f}M${x} ${y + k * g}h${f}" stroke="${stroke}" stroke-width=".4"/>`;
          s += '</g>';
        }
        w = 5 * step; hgt = rows * (f + d + 6);
      } else {
        const rows = Math.max(1, Math.ceil(n / 5)), step = 10 * c + 8;
        for (let i = 0; i < n; i++) {
          const x = (i % 5) * step, y = Math.floor(i / 5) * step;
          s += `<g class="pv-piece"><rect x="${x}" y="${y}" width="${10 * c}" height="${10 * c}" fill="${color}" stroke="${stroke}" stroke-width="1"/>`;
          for (let k = 1; k < 10; k++) s += `<path d="M${x + k * c} ${y}v${10 * c}M${x} ${y + k * c}h${10 * c}" stroke="${stroke}" stroke-width=".6"/>`;
          s += '</g>';
        }
        w = 5 * step; hgt = rows * step;
      }
      // Breite in Einheiten --pv-u: alle Stellenwerte haben denselben Maßstab (eine Stange ist so lang wie 10 Würfel)
      return `<svg xmlns="${NS}" class="pv-svg" viewBox="-2 -2 ${w + 4} ${Math.max(hgt, key === 'e' ? c : 10 * c) + 4}" style="width:calc(${w + 4} * var(--pv-u, 1px))" aria-hidden="true">${s}</svg>`;
    }
    /** Plättchen einer Spalte der Stellentafel: Fünferreihen */
    static dotsSvg(n, color) {
      const r = 13, step = 32;
      let s = '';
      for (let i = 0; i < n; i++) s += `<circle class="pv-dot" data-i="${i}" cx="${16 + (i % 5) * step}" cy="${16 + Math.floor(i / 5) * step}" r="${r}" fill="${color}" stroke="rgba(0,0,0,.5)" stroke-width="2"/>`;
      return `<svg xmlns="${NS}" class="pv-svg pv-dots" viewBox="0 0 ${5 * step} ${Math.max(2, Math.ceil(n / 5)) * step}" aria-hidden="true">${s}</svg>`;
    }
    render() {
      const names = {}, L = LETTER, big = this.o.places === 'ZE', act = this.o.interactive;
      for (const k of this.keys) names[k] = LA.t('pv.' + k);
      // Tastaturbedienung: der Fokus bleibt auf dem Knopf, auch wenn neu gezeichnet wird
      const fa = g.document ? document.activeElement : null, fz = fa && this.host.contains(fa) ? fa.closest('[data-k]') : null;
      const fk = fz ? [fz.dataset.k, (String(fa.className).match(/pv-(plus|minus|bundle|unbundle|pic|cell)/) || [])[0]] : null;
      const btn = (cls, text, label, fn, off) => { const b = LA.h('button', { type: 'button', class: 'pv-btn ' + cls, 'aria-label': label, text, disabled: off || !act }); b.addEventListener('click', fn); return b; };
      // Kopfzeile eines Stellenwerts: „−“, Buchstabe, Anzahl, „+“ (die Anzahl lässt sich mit counts:false ausblenden)
      const head = k => LA.h('div', { class: 'pv-head', style: 'background:' + this.o.colors[k], title: names[k] },
        this.o.controls ? btn('pv-minus', '−', LA.t('pv.remove', { name: names[k] }), () => this.remove(k), this.s[k] < 1) : null,
        LA.h('span', { class: 'pv-letter', text: L[k] }), this.o.counts !== false ? LA.h('span', { class: 'pv-count', text: String(this.s[k]) }) : null,
        this.o.controls ? btn('pv-plus', '+', LA.t('pv.add', { name: names[k] }), () => this.add(k), this.s[k] >= maxOf(k, this.o.places)) : null);
      // Material: je Stellenwert ein Feld mit „−“ und „+“, darunter Bündeln (10 → 1 nach links) und Wechseln (1 → 10 nach rechts)
      if (this.o.view !== 'table') {
        const zones = this.matKeys.map(k => {
          const zone = LA.h('div', { class: 'pv-zone pv-zone-' + k + (this.hl === k ? ' is-hl' : ''), 'data-k': k });
          const tap = act && this.o.controls;               // Antippen des Feldes legt ein Teil dazu
          const pic = tap ? LA.h('button', { type: 'button', class: 'pv-pic', 'aria-label': LA.t('pv.add', { name: names[k] }) }) : LA.h('div', { class: 'pv-pic' });
          pic.innerHTML = PlaceValue.materialSvg(k, this.s[k], this.o.colors[k], big);
          if (tap) pic.addEventListener('click', () => this.add(k));
          zone.append(head(k));
          if (this.o.exchange) {
            const ex = LA.h('div', { class: 'pv-ex' });
            if (UP[k] && this.keys.includes(UP[k])) ex.append(btn('pv-bundle' + (this.s[k] >= 10 ? ' is-ready' : ''), LA.t('pv.bundle'), LA.t('pv.bundle.aria', { from: names[k], to: names[UP[k]] }), () => this.bundle(k), !PlaceValue.bundle(this.s, k, this.o.places)));
            if (DOWN[k] && this.keys.includes(DOWN[k])) ex.append(btn('pv-unbundle', LA.t('pv.unbundle'), LA.t('pv.unbundle.aria', { from: names[k], to: names[DOWN[k]] }), () => this.unbundle(k), !PlaceValue.unbundle(this.s, k, this.o.places)));
            zone.append(ex);
          }
          zone.append(pic);
          return zone;
        });
        this.matBox.replaceChildren(...zones);
      }
      // Stellentafel
      if (this.o.view !== 'material') {
        const table = LA.h('div', { class: 'pv-table pv-n' + this.keys.length, role: 'group', 'aria-label': LA.t('pv.table') });
        for (const k of this.keys) {
          const col = LA.h('div', { class: 'pv-col pv-col-' + k + (this.hl === k ? ' is-hl' : ''), 'data-k': k });
          const tap = act && this.o.controls && this.o.view === 'table';      // neben dem Material ist die Stellentafel nur Anzeige
          const cell = tap ? LA.h('button', { type: 'button', class: 'pv-cell', 'aria-label': LA.t('pv.add', { name: names[k] }) }) : LA.h('div', { class: 'pv-cell' });
          cell.innerHTML = PlaceValue.dotsSvg(this.s[k], this.o.colors[k]);
          if (tap) cell.addEventListener('click', () => { if (this.dragged) { this.dragged = false; return; } this.add(k); });
          if (this.o.move) cell.addEventListener('pointerdown', e => this.dotDown(e, k));
          col.append(this.o.view === 'table' ? head(k) : LA.h('div', { class: 'pv-head', style: 'background:' + this.o.colors[k], title: names[k] }, LA.h('span', { class: 'pv-letter', text: L[k] })), cell);
          table.append(col);
        }
        this.tabBox.replaceChildren(table);
      }
      if (fk && fk[1]) { const el = this.host.querySelector('[data-k="' + fk[0] + '"] .' + fk[1]); if (el && !el.disabled) el.focus(); }
      this.host.classList.toggle('is-static', !act);
      this.live.textContent = LA.t('pv.live', { text: PlaceValue.text(this.s, this.o.places), n: PlaceValue.total(this.s) });
    }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return Object.assign({}, this.s); }
    setState(state, opts) {
      const target = Object.assign(blank(this.o.places), state);
      if (opts && opts.animate) return this.animateSolution([{ set: target }]);
      this.animToken++;
      this.s = target;
      this.render();
      this.emit('change', this.getValue());
      return Promise.resolve();
    }
    getValue() { return Object.assign({ total: PlaceValue.total(this.s), pieces: PlaceValue.pieces(this.s), bundled: PlaceValue.bundled(this.s) }, this.s); }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Hervorheben: 'h' | 'z' | 'e' (Feld und Spalte dieses Stellenwerts) · '' = aus */
    highlight(selector) { this.hl = selector || null; this.render(); }
    /** Lösungsweg vorspielen. steps: {set:{h,z,e}} · {add:{z:1}} · {bundle:'e'} · {unbundle:'z'} · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if (st.set) {                                      // Teil für Teil auf- bzw. abbauen
            for (const k of this.keys) while (this.s[k] !== st.set[k]) { if (token !== this.animToken) return; this.s[k] += this.s[k] < st.set[k] ? 1 : -1; this.render(); this.flash(k); await LA.wait(Math.abs(st.set[k] - this.s[k]) > 12 ? 30 : 90); }
            for (const k of ['h', 'z', 'e']) if (!this.keys.includes(k)) this.s[k] = st.set[k] || 0;
            for (const k of this.keys) if (st.set[k] == null) this.s[k] = 0;
          }
          if (st.add) for (const k of Object.keys(st.add)) for (let i = 0; i < st.add[k]; i++) { if (token !== this.animToken) return; this.s[k]++; this.render(); this.flash(k); await LA.wait(110); }
          if (st.bundle) { await this.exchangeAnim(st.bundle, UP[st.bundle], PlaceValue.bundle(this.s, st.bundle, this.o.places), token); await LA.wait(250); }
          if (st.unbundle) { await this.exchangeAnim(st.unbundle, DOWN[st.unbundle], PlaceValue.unbundle(this.s, st.unbundle, this.o.places), token); await LA.wait(250); }
          if (st.shift) await this.shiftAnim(st.shift, token);
        }
        if (token === this.animToken) { this.render(); this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    resetStats() { this.stats = { adds: 0, removes: 0, bundles: 0, unbundles: 0, moves: 0 }; }
    flash(k) { for (const el of this.host.querySelectorAll('[data-k="' + k + '"]')) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } }
    changed(kind, k) { this.render(); if (k) this.flash(k); this.emit('change', this.getValue()); this.emit('gesture', { kind, key: k, stats: this.stats }); }
    add(k) { if (!this.o.interactive || this.busy || this.s[k] >= maxOf(k, this.o.places)) return false; this.s[k]++; this.stats.adds++; this.changed('add', k); return true; }
    remove(k) { if (!this.o.interactive || this.busy || this.s[k] < 1) return false; this.s[k]--; this.stats.removes++; this.changed('remove', k); return true; }
    clear() { this.animToken++; this.s = blank(this.o.places); this.hl = null; this.resetStats(); this.render(); this.emit('change', this.getValue()); }
    /** Bündeln: 10 Teile verschmelzen zu einem Teil des nächsten Stellenwerts (Animation unter 1 s) */
    bundle(from) {
      const next = PlaceValue.bundle(this.s, from, this.o.places);
      if (!this.o.interactive || this.busy || !next) return Promise.resolve(false);
      this.stats.bundles++;
      return this.exchangeAnim(from, UP[from], next, ++this.animToken).then(() => { this.emit('change', this.getValue()); this.emit('gesture', { kind: 'bundle', key: from, stats: this.stats }); return true; });
    }
    /** Entbündeln (Wechseln): ein Teil zerfällt in 10 Teile des kleineren Stellenwerts */
    unbundle(from) {
      const next = PlaceValue.unbundle(this.s, from, this.o.places);
      if (!this.o.interactive || this.busy || !next) return Promise.resolve(false);
      this.stats.unbundles++;
      return this.exchangeAnim(from, DOWN[from], next, ++this.animToken).then(() => { this.emit('change', this.getValue()); this.emit('gesture', { kind: 'unbundle', key: from, stats: this.stats }); return true; });
    }
    async exchangeAnim(from, to, next, token) {
      if (!next) return;
      this.busy = true;
      const t0 = g.performance ? performance.now() : 0;
      for (const el of this.host.querySelectorAll('[data-k="' + from + '"]')) el.classList.add('is-merge');
      await LA.wait(380);
      if (token === this.animToken && this.host.isConnected) { this.s = next; this.render(); this.flash(to); await LA.wait(280); }
      this.busy = false;
      this.lastExchangeMs = g.performance ? performance.now() - t0 : 0;
      if (this.host.isConnected) this.render();
    }
    /** Alles bündeln, bis höchstens 9 Teile je Spalte liegen („Aufräumen“) */
    async tidy() {
      if (!big(this.o.places)) { while (this.o.interactive && (PlaceValue.bundle(this.s, 'e') || (this.o.places !== 'ZE' && PlaceValue.bundle(this.s, 'z')))) await this.bundle(PlaceValue.bundle(this.s, 'e') ? 'e' : 'z'); return; }
      for (;;) { const k = this.keys.slice().reverse().find(x => PlaceValue.bundle(this.s, x, this.o.places)); if (!this.o.interactive || !k) return; await this.bundle(k); }
    }
    /** Stufenzahlen (W-A8): alle Plättchen wandern um n Spalten (n > 0 nach links = mal 10, 100, 1000; n < 0 nach rechts = durch) */
    static shifted(s, n, places) {
      const ks = keysOf(places), out = blank(places);
      for (const k of ks) { const i = ks.indexOf(k) - n; if (!s[k]) continue; if (i < 0 || i >= ks.length) return null; out[ks[i]] = s[k]; }
      return out;
    }
    async shiftAnim(n, token) {
      const next = PlaceValue.shifted(this.s, n, this.o.places);
      if (!next) return;
      this.busy = true;
      this.host.style.setProperty('--pv-shift', String(-n));
      this.host.classList.add('is-shifting');
      await LA.wait(700);
      this.host.classList.remove('is-shifting');
      if (token === this.animToken && this.host.isConnected) { this.s = next; this.render(); for (const k of this.keys) if (this.s[k]) this.flash(k); }
      this.busy = false;
    }
    /** Plättchen in der Stellentafel von einer Spalte in eine andere verschieben */
    move(from, to) {
      if (!this.o.interactive || from === to || this.s[from] < 1 || this.s[to] >= maxOf(to, this.o.places) || !this.keys.includes(to)) return false;
      this.s[from]--; this.s[to]++; this.stats.moves++;
      this.lastMove = { from, to, diff: VAL[to] - VAL[from] };
      this.changed('move', to);
      return true;
    }
    dotDown(e, k) {
      if (!this.o.interactive || this.s[k] < 1 || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const ghost = LA.h('div', { class: 'pv-ghost', style: 'background:' + this.o.colors[k] });
      let moved = false;
      const place = ev => { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; };
      const move = ev => { if (ev.pointerId !== e.pointerId) return; if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) > 8) { moved = true; document.body.append(ghost); } if (moved) place(ev); };
      const up = ev => {
        if (ev.pointerId !== e.pointerId) return;
        g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
        ghost.remove();
        if (!moved) return;
        this.dragged = true;
        setTimeout(() => { this.dragged = false; }, 0);
        const el = document.elementFromPoint(ev.clientX, ev.clientY), col = el && el.closest ? el.closest('.pv-col') : null;
        if (col && this.host.contains(col)) this.move(k, col.dataset.k);
      };
      g.addEventListener('pointermove', move); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    }
  }
  PlaceValue.VAL = VAL; PlaceValue.MAXN = MAXN; PlaceValue.PLACES = PLACES; PlaceValue.LETTER = LETTER; PlaceValue.keysOf = keysOf;
  LA.PlaceValue = PlaceValue;
})(typeof globalThis !== 'undefined' ? globalThis : this);
