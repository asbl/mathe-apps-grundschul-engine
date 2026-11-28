/* combi.js – Kombinier-Baukasten: Möglichkeiten zusammenstellen und sammeln. Doppelte werden erkannt („Hast du schon.“),
   Vollständigkeit wird durch Aufzählen aller Möglichkeiten geprüft – nichts ist hinterlegt.
   Aufgabentypen (spec):
     { type:'produkt', slots:[{ name, options:[{id, label, color}] }] }            je Platz eine Auswahl (Kleidung)
     { type:'folge', items:[{id, label, color}], k, rep:false, ordered:true }       k aus n, mit/ohne Wiederholung, mit/ohne Reihenfolge
   look: 'kleidung' | 'waffel' | 'becher' | 'zahl' | 'turm' bestimmt nur die Zeichnung.
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const optsOf = (spec, pos) => (spec.type === 'produkt' ? spec.slots[pos].options : spec.items);
  const idx = (spec, pos, id) => optsOf(spec, pos).findIndex(o => o.id === id);

  class Combi {
    /** Anzahl der Plätze */
    static size(spec) { return spec.type === 'produkt' ? spec.slots.length : spec.k; }
    /** Normalform: ohne Reihenfolge werden die Teile sortiert (so sind „Vanille–Schoko“ und „Schoko–Vanille“ dasselbe) */
    static norm(spec, combo) { return spec.type === 'folge' && spec.ordered === false ? combo.slice().sort((a, b) => idx(spec, 0, a) - idx(spec, 0, b)) : combo.slice(); }
    static key(spec, combo) { return Combi.norm(spec, combo).join('-'); }
    static same(spec, a, b) { return Combi.key(spec, a) === Combi.key(spec, b); }
    /** ist die Zusammenstellung erlaubt (vollständig, bekannte Teile, Wiederholung nur wenn erlaubt)? */
    static valid(spec, combo) { if (!Array.isArray(combo) || combo.length !== Combi.size(spec)) return false; if (combo.some((id, p) => idx(spec, p, id) < 0)) return false; return spec.type === 'produkt' || spec.rep || new Set(combo).size === combo.length; }
    /** alle Möglichkeiten in systematischer Reihenfolge (aufgezählt, nicht berechnet) */
    static all(spec) {
      const n = Combi.size(spec), out = [], seen = new Set();
      const rec = (pos, acc) => { if (pos === n) { if (Combi.valid(spec, acc)) { const k = Combi.key(spec, acc); if (!seen.has(k)) { seen.add(k); out.push(Combi.norm(spec, acc)); } } return; } for (const o of optsOf(spec, pos)) { acc.push(o.id); rec(pos + 1, acc); acc.pop(); } };
      rec(0, []); return out;
    }
    static count(spec) { return Combi.all(spec).length; }
    static label(spec, combo) { return Combi.norm(spec, combo).map((id, p) => optsOf(spec, p)[idx(spec, p, id)].label).join(spec.look === 'zahl' ? '' : ' – '); }
    /** kleine Zeichnung einer Zusammenstellung (oder eines einzelnen Teils: part = Platznummer) */
    static draw(spec, combo, s, part) {
      const S = s || 44, look = spec.look, col = (id, p) => { const o = optsOf(spec, p)[idx(spec, p, id)]; return o ? o.color : '#fff'; }, st = 'stroke="#22262a" stroke-width="1.6" stroke-linejoin="round"';
      const shirt = c => `<path d="M${S * 0.3} ${S * 0.06} L${S * 0.05} ${S * 0.22} L${S * 0.16} ${S * 0.42} L${S * 0.27} ${S * 0.36} V${S * 0.74} H${S * 0.73} V${S * 0.36} L${S * 0.84} ${S * 0.42} L${S * 0.95} ${S * 0.22} L${S * 0.7} ${S * 0.06} Q${S * 0.5} ${S * 0.2} ${S * 0.3} ${S * 0.06} Z" fill="${c}" ${st}/>`;
      const pants = (c, y) => `<path d="M${S * 0.27} ${y} H${S * 0.73} L${S * 0.78} ${y + S * 0.7} H${S * 0.56} L${S * 0.5} ${y + S * 0.26} L${S * 0.44} ${y + S * 0.7} H${S * 0.22} Z" fill="${c}" ${st}/>`;
      const svg = (w, hh, body) => `<svg class="cb-svg" viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" aria-hidden="true">${body}</svg>`;
      if (look === 'kleidung') {
        const three = spec.slots.length === 3, role = p => (three ? ['hat', 'shirt', 'pants'][p] : ['shirt', 'pants'][p]), hat = (c, y) => `<path d="M${S * 0.24} ${y + S * 0.34} Q${S * 0.5} ${y - S * 0.12} ${S * 0.76} ${y + S * 0.34} Z" fill="${c}" ${st}/><path d="M${S * 0.14} ${y + S * 0.34} H${S * 0.86}" stroke="#22262a" stroke-width="2.4" stroke-linecap="round"/>`;
        if (part != null) { const r = role(part), c = col(combo[0], part); return r === 'hat' ? svg(S, S * 0.5, hat(c, S * 0.06)) : r === 'shirt' ? svg(S, S * 0.8, shirt(c)) : svg(S, S * 0.8, pants(c, S * 0.05)); }
        if (three) return svg(S, S * 1.9, hat(col(combo[0], 0), S * 0.02) + `<g transform="translate(0 ${S * 0.4})">` + shirt(col(combo[1], 1)) + pants(col(combo[2], 2), S * 0.76) + '</g>');
        return svg(S, S * 1.5, shirt(col(combo[0], 0)) + pants(col(combo[1], 1), S * 0.76));
      }
      if (look === 'waffel' || look === 'becher') {
        const r = S * 0.2;
        if (part != null) return svg(S * 0.56, S * 0.56, `<circle cx="${S * 0.28}" cy="${S * 0.28}" r="${r * 1.2}" fill="${col(combo[0], 0)}" ${st}/>`);
        const n = combo.length;
        if (look === 'waffel') { const H = S * 0.62 + n * r * 1.5; return svg(S, H, `<path d="M${S * 0.3} ${H - S * 0.56} L${S * 0.5} ${H - 2} L${S * 0.7} ${H - S * 0.56} Z" fill="#d9a15a" ${st}/>` + combo.map((id, i) => `<circle cx="${S * 0.5}" cy="${H - S * 0.6 - i * r * 1.5}" r="${r}" fill="${col(id, 0)}" ${st}/>`).join('')); }
        const W = Math.max(S, n * r * 1.9 + S * 0.3); return svg(W, S * 0.9, combo.map((id, i) => `<circle cx="${W / 2 + (i - (n - 1) / 2) * r * 1.8}" cy="${S * 0.3}" r="${r}" fill="${col(id, 0)}" ${st}/>`).join('') + `<path d="M${W * 0.1} ${S * 0.38} H${W * 0.9} L${W * 0.76} ${S * 0.84} H${W * 0.24} Z" fill="#cfe6f5" ${st}/>`);
      }
      if (look === 'turm') { const q = S * 0.42, list = part != null ? [combo[0]] : combo; return svg(q + 4, list.length * q + 4, list.map((id, i) => `<rect x="2" y="${2 + (list.length - 1 - i) * q}" width="${q}" height="${q}" fill="${col(id, 0)}" ${st}/>`).join('')); }
      return `<span class="cb-num">${Combi.label(spec, combo)}</span>`;
    }

    /** options: { spec, fixed:[Zusammenstellungen, die schon in der Sammlung liegen], tool:'tabelle' | 'baum' | null (dauerhaft sichtbare Ordnungshilfe), tools:true (Knöpfe für Tabelle/Baum), interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ spec: null, fixed: [], tool: null, tools: true, interactive: true }, options);
      this.handlers = {}; this.animToken = 0; this.spec = this.o.spec; this.n = Combi.size(this.spec);
      this.fixed = this.o.fixed.map(c => Combi.norm(this.spec, c)); this.added = []; this.build = Array(this.n).fill(null); this.tool = this.o.tool; this.msg = ''; this.flash = null;
      this.host = LA.h('div', { class: 'cb cb-' + this.spec.look });
      this.wrap = LA.h('div', { class: 'cb-wrap' });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.host.append(this.wrap, this.live); container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      this.render();
      Combi.last = this;
    }
    get found() { return this.fixed.concat(this.added); }
    has(combo) { const k = Combi.key(this.spec, combo); return this.found.some(c => Combi.key(this.spec, c) === k); }
    mini(combo, size) { const k = Combi.key(this.spec, combo), fixed = this.fixed.some(c => Combi.key(this.spec, c) === k), el = LA.h('span', { class: 'cb-mini ' + (fixed ? 'is-fixed' : 'is-own') + (this.flash === k ? ' is-flash' : ''), role: 'img', 'aria-label': Combi.label(this.spec, combo), 'data-k': k }); el.innerHTML = Combi.draw(this.spec, combo, size || 36); return el; }
    render() {
      const sp = this.spec, act = this.o.interactive, n = this.n;
      // links: Auswahl und Bauplatz
      const chip = (o, pos) => { const used = sp.type === 'folge' && !sp.rep && this.build.includes(o.id), on = sp.type === 'produkt' && this.build[pos] === o.id, b = LA.h('button', { type: 'button', class: 'btn cb-opt' + (on ? ' is-sel' : ''), 'aria-label': (sp.type === 'produkt' ? sp.slots[pos].name + ' ' : '') + o.label, 'aria-pressed': String(on), 'data-o': (sp.type === 'produkt' ? pos + ':' : '') + o.id, onclick: () => this.pick(o.id, pos) }); b.innerHTML = Combi.draw(sp, [o.id], 36, sp.type === 'produkt' ? pos : 0) + (sp.look === 'zahl' ? '' : '<span class="cb-optl"></span>'); if (sp.look !== 'zahl') b.lastChild.textContent = o.label; b.disabled = !act || used; return b; };
      const choose = sp.type === 'produkt' ? LA.h('div', { class: 'cb-slots' }, sp.slots.map((sl, pos) => LA.h('div', { class: 'cb-row', role: 'group', 'aria-label': sl.name }, LA.h('b', { class: 'cb-rowname', text: sl.name }), sl.options.map(o => chip(o, pos))))) : LA.h('div', { class: 'cb-row cb-pool', role: 'group' }, sp.items.map(o => chip(o, 0)));
      const cur = this.build.filter(x => x != null), clear = LA.h('button', { type: 'button', class: 'btn cb-clear', text: LA.t('cb.clear'), onclick: () => this.clear() }); clear.disabled = !act || !cur.length;
      const places = LA.h('div', { class: 'cb-build', role: 'img', 'aria-label': LA.t('cb.build', { k: cur.length, n }) }, this.build.map((id, pos) => { const el = LA.h('span', { class: 'cb-place' + (id == null ? ' is-empty' : '') }); if (id != null) el.innerHTML = Combi.draw(sp, [id], 36, sp.type === 'produkt' ? pos : 0); return el; }));
      const tb = (id, label) => LA.h('button', { type: 'button', class: 'btn cb-tool' + (this.tool === id ? ' is-sel' : ''), 'aria-pressed': String(this.tool === id), 'data-tool': id, text: label, onclick: () => { this.tool = this.tool === id ? null : id; this.render(); } });
      const tools = this.o.tools ? LA.h('div', { class: 'cb-tools' }, n === 2 ? tb('tabelle', LA.t('cb.table')) : null, tb('baum', LA.t('cb.tree'))) : null;
      const left = LA.h('div', { class: 'cb-left' }, choose, LA.h('div', { class: 'cb-bench' }, places, clear), tools);
      // rechts: Sammlung – als Streifen oder geordnet als Tabelle oder Baum
      const found = this.found, body = this.tool === 'tabelle' && n === 2 ? this.tableEl() : this.tool ? this.treeEl() : LA.h('div', { class: 'cb-strip' }, found.map(c => this.mini(c)));
      const right = LA.h('div', { class: 'cb-coll', role: 'group', 'aria-label': LA.t('cb.coll', { n: found.length }) }, LA.h('div', { class: 'cb-head' }, LA.h('b', { class: 'cb-count', text: LA.t('cb.count', { n: found.length }) }), LA.h('span', { class: 'cb-msg', 'aria-live': 'polite', text: this.msg })), body);
      this.wrap.replaceChildren(left, right);
      this.host.classList.toggle('is-static', !act);
    }
    /** Tabelle: erster Platz in den Zeilen, zweiter in den Spalten */
    tableEl() {
      const sp = this.spec, A = optsOf(sp, 0), B = optsOf(sp, 1), head = (o, pos) => { const th = LA.h('th', {}); th.innerHTML = Combi.draw(sp, [o.id], 28, sp.type === 'produkt' ? pos : 0); th.setAttribute('aria-label', o.label); return th; };
      return LA.h('table', { class: 'cb-table' }, LA.h('tbody', {}, LA.h('tr', {}, LA.h('th', {}), B.map(o => head(o, 1))), A.map(a => LA.h('tr', {}, head(a, 0), B.map(b => { const c = [a.id, b.id], ok = Combi.valid(sp, c), mirror = ok && sp.type === 'folge' && sp.ordered === false && idx(sp, 0, a.id) > idx(sp, 0, b.id); const td = LA.h('td', { class: !ok ? 'is-no' : mirror ? 'is-mirror' : this.has(c) ? 'is-found' : 'is-open' }); if (ok && !mirror && this.has(c)) td.append(this.mini(c, 28)); else if (!ok) td.textContent = '–'; else if (mirror) td.textContent = '='; return td; })))));
    }
    /** Baum: nach dem ersten Teil geordnet */
    treeEl() { const sp = this.spec, first = optsOf(sp, 0), found = this.found; return LA.h('div', { class: 'cb-tree' }, first.map(o => { const mine = found.filter(c => c[0] === o.id).sort((a, b) => Combi.all(sp).findIndex(x => Combi.key(sp, x) === Combi.key(sp, a)) - Combi.all(sp).findIndex(x => Combi.key(sp, x) === Combi.key(sp, b))), root = LA.h('span', { class: 'cb-root', role: 'img', 'aria-label': o.label }); root.innerHTML = Combi.draw(sp, [o.id], 30, 0); return LA.h('div', { class: 'cb-branch' }, root, LA.h('span', { class: 'cb-arrow', text: '→' }), LA.h('span', { class: 'cb-leaves' }, mine.map(c => this.mini(c, 28)))); })); }
    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { added: this.added.map(c => c.slice()), build: this.build.slice(), tool: this.tool }; }
    setState(state) { this.animToken++; if (state.added) this.added = state.added.map(c => Combi.norm(this.spec, c)); if (state.build) this.build = state.build.slice(); if ('tool' in state) this.tool = state.tool; this.msg = ''; this.flash = null; this.render(); this.emit('change', this.getValue()); return Promise.resolve(); }
    getValue() { const keys = this.found.map(c => Combi.key(this.spec, c)).sort(); return { found: keys, added: this.added.map(c => Combi.key(this.spec, c)), count: keys.length }; }
    setInteractive(on) { this.o.interactive = !!on; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Ordnungshilfe einblenden: 'tabelle' | 'baum' | null */
    highlight(tool) { this.tool = tool || null; this.render(); }
    /** Lösung zeigen. steps: {add:[Zusammenstellungen]} nacheinander in die Sammlung legen · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => { for (const st of steps || []) { if (token !== this.animToken || !this.host.isConnected) return; if (st.pause) await LA.wait(st.pause); if (st.add) for (const c of st.add) { if (token !== this.animToken) return; if (!this.has(c)) { this.added.push(Combi.norm(this.spec, c)); this.flash = Combi.key(this.spec, c); this.render(); await LA.wait(st.ms || 200); } } } if (token === this.animToken) { this.flash = null; this.render(); this.emit('change', this.getValue()); this.emit('done', this.getValue()); } };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }
    /* ----- Handlungen ----- */
    /** Teil wählen; ist die Zusammenstellung vollständig, wandert sie in die Sammlung (oder wird als doppelt gemeldet) */
    pick(id, pos) {
      if (!this.o.interactive) return null;
      const sp = this.spec; this.msg = ''; this.flash = null;
      if (sp.type === 'produkt') this.build[pos] = this.build[pos] === id ? null : id; else { const free = this.build.indexOf(null); if (free < 0 || (!sp.rep && this.build.includes(id))) return null; this.build[free] = id; }
      let result = null;
      if (this.build.every(x => x != null)) result = this.add(this.build.slice()); else this.render();
      if (result == null) { const el = this.wrap.querySelector('[data-o="' + (sp.type === 'produkt' ? pos + ':' : '') + id + '"]'); if (el && el.focus && !el.disabled) el.focus({ preventScroll: true }); }
      return result;
    }
    /** vollständige Zusammenstellung in die Sammlung legen → 'neu' | 'doppelt' | 'ungueltig' */
    add(combo) {
      const sp = this.spec; let result;
      if (!Combi.valid(sp, combo)) result = 'ungueltig';
      else if (this.has(combo)) { result = 'doppelt'; this.msg = LA.t(sp.type === 'folge' && sp.ordered === false && !this.found.some(c => c.join('-') === combo.join('-')) ? 'cb.dup.order' : 'cb.dup'); this.flash = Combi.key(sp, combo); }
      else { result = 'neu'; this.added.push(Combi.norm(sp, combo)); this.msg = LA.t('cb.new'); this.flash = Combi.key(sp, combo); }
      this.build = Array(this.n).fill(null); this.render(); this.live.textContent = this.msg;
      this.emit('add', { result, combo: Combi.norm(sp, combo), key: Combi.key(sp, combo) }); this.emit('change', this.getValue());
      return result;
    }
    clear() { if (!this.o.interactive) return; this.build = Array(this.n).fill(null); this.msg = ''; this.flash = null; this.render(); }
  }
  LA.Combi = Combi;
})(typeof globalThis !== 'undefined' ? globalThis : this);
