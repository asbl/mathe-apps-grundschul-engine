/* scheme.js – Rechenschema für schriftliches Rechnen auf Karopapier: Zahlen stellengerecht untereinander, kleine Übertragszeile,
   Strich, Ergebniszeile. Jede Zelle fasst genau eine Ziffer. Mit Komma (Geld) steht das Komma automatisch untereinander.
   Spalten zählen von rechts: 0 = Einer (bzw. letzte Nachkommastelle).
   Schnittstelle nach T3.1: getState, setState, getValue, setInteractive, cover, highlight, animateSolution, on, destroy. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};

  class Scheme {
    /* ---------- Rechnen ohne DOM ---------- */
    /** Ziffern einer Zahl von rechts: digits(347) → [7, 4, 3] */
    static digits(n) { return String(Math.abs(n)).split('').reverse().map(Number); }
    /** schriftliche Addition: { sum, cols:[Spaltensummen mit Übertrag], carry:[Übertrag IN Spalte i], res:[Ergebnisziffern von rechts] } */
    static add(nums) {
      const ds = nums.map(Scheme.digits), w = Math.max(...ds.map(d => d.length)), carry = [0], cols = [], res = [];
      for (let i = 0; i < w; i++) { const s = ds.reduce((a, d) => a + (d[i] || 0), 0) + carry[i]; cols.push(s); res.push(s % 10); carry.push(Math.floor(s / 10)); }
      if (carry[w]) res.push(carry[w]);
      return { sum: nums.reduce((a, b) => a + b, 0), cols, carry, res, width: w };
    }
    /** Zahl aus Ziffern von rechts ('' zählt nicht) – null, wenn Lücken zwischen Ziffern stehen oder nichts eingetragen ist */
    static number(cells) {
      let hi = cells.length - 1; while (hi >= 0 && cells[hi] === '') hi--;
      if (hi < 0) return null;
      let n = 0; for (let i = hi; i >= 0; i--) { if (cells[i] === '') return null; n = n * 10 + Number(cells[i]); }
      return n;
    }
    /** Fehlertyp eines falschen Ergebnisses der Addition (Ziffern von rechts, '' = leer) */
    static judgeAdd(nums, cells) {
      const t = Scheme.add(nums), ds = nums.map(Scheme.digits), val = Scheme.number(cells);
      if (val === t.sum) return null;
      // 13 in eine Spalte „hineingeschrieben“: Die Spaltensummen stehen einfach nebeneinander (47 + 38 → 715)
      const raw = []; for (let i = 0; i < t.width; i++) raw.push(ds.reduce((a, d) => a + (d[i] || 0), 0));
      if (raw.some(x => x >= 10) && val === Number(raw.slice().reverse().join(''))) return 'EINS_ALS_ZEHN';
      let forgot = 0, wrongCol = 0, other = 0;
      for (let i = 0; i < Math.max(t.res.length, cells.length); i++) {
        const want = t.res[i] == null ? '' : String(t.res[i]), got = cells[i] == null ? '' : String(cells[i]);
        if (got === want || (want === '' && got === '0') || (got === '' && want === '0' && i >= t.res.length)) continue;
        const cin = t.carry[i] || 0, base = i < t.width ? raw[i] : 0;
        if (cin && (got === String(base % 10) || (i >= t.width && got === ''))) forgot++;          // Übertrag nicht mitgerechnet
        else if (!cin && i > 0 && got === String((base + 1) % 10)) wrongCol++;                              // Übertrag in einer Spalte ohne Übertrag
        else other++;
      }
      if (other) return undefined;
      if (forgot && !wrongCol) return 'UEBERTRAG_VERGESSEN';
      if (wrongCol) return 'UEBERTRAG_FALSCH_SPALTE';
      return undefined;
    }

    /** schriftliche Subtraktion a − b (a ≥ b): { diff, width, top, bot, res:[Ergebnisziffern von rechts], borrow:[Spalte i reicht nicht: Wechseln bzw. Übertrag nötig] } */
    static sub(a, b) {
      const top = Scheme.digits(a), bd = Scheme.digits(b), res = [], borrow = []; let c = 0;
      for (let i = 0; i < top.length; i++) { const t = top[i] - c, u = bd[i] || 0; if (t < u) { res.push(t + 10 - u); borrow.push(true); c = 1; } else { res.push(t - u); borrow.push(false); c = 0; } }
      return { diff: a - b, width: top.length, top, bot: top.map((_, i) => bd[i] || 0), res, borrow };
    }
    /** Abziehen mit Entbündeln: die neuen Werte über dem Minuenden je Spalte ('' = unverändert). 523 − 178 → ['13', '11', '4'] · 500 − 237 → ['10', '9', '4'] */
    static exchange(a, b) {
      const t = Scheme.sub(a, b), w = t.top.slice(), ch = w.map(() => false);
      for (let i = 0; i < t.width; i++) { if (w[i] >= t.bot[i]) continue; let j = i + 1; while (w[j] === 0) j++; w[j]--; ch[j] = true; for (let k = j - 1; k > i; k--) { w[k] = 9; ch[k] = true; } w[i] += 10; ch[i] = true; }
      return w.map((v, i) => (ch[i] ? String(v) : ''));
    }
    /** Ergänzen mit Erweitern: Übertrag IN Spalte i (steht klein unter dem Subtrahenden) */
    static carrySub(a, b) { const t = Scheme.sub(a, b), c = ['']; t.borrow.forEach(x => c.push(x ? '1' : '')); return c.slice(0, t.width + 1); }
    /** Fehlertyp eines falschen Ergebnisses der Subtraktion (Ziffern von rechts, '' = leer). method: 'abziehen' | 'ergaenzen' */
    static judgeSub(a, b, cells, method) {
      const t = Scheme.sub(a, b), val = Scheme.number(cells);
      if (val === t.diff) return null;
      if (val == null) return undefined;
      const num = ds => Number(ds.slice().reverse().join('')), got = i => Number(cells[i] === '' || cells[i] == null ? 0 : cells[i]);
      // unten minus oben: in jeder Spalte die kleinere von der größeren Ziffer abgezogen
      if (t.borrow.some(Boolean) && val === num(t.top.map((x, i) => Math.abs(x - t.bot[i])))) return 'KLEIN_VON_GROSS';
      const wrong = []; for (let i = 0; i < Math.max(t.width, cells.length); i++) if (got(i) !== (t.res[i] || 0)) wrong.push(i);
      // nur an den Nullen des Minuenden verrechnet
      if (wrong.length && wrong.every(i => t.top[i] === 0)) return 'NULL_PROBLEM';
      // Wechseln bzw. Übertrag vergessen: Die Spalte links von einem Wechsel ist um 1 zu groß
      if (wrong.length && wrong.every(i => i > 0 && i < t.width && t.borrow[i - 1] && got(i) === (t.res[i] + 1) % 10)) return method === 'ergaenzen' ? 'UEBERTRAG_VERGESSEN' : 'ENTBUENDELN_VERGESSEN';
      return undefined;
    }

    /** options: { rows:[Zeichenketten je Zahl, rechtsbündig; '_' = Lücke zum Eintragen], op:'+'|'−', width: Spaltenzahl (sonst längste Zahl + 1),
          dec: Nachkommastellen (0 oder 2), carry:'unten'|'oben'|'none', exchange:false (Wechselzeile über der ersten Zahl: bis zu zwei Ziffern je Zelle,
          die Ziffer darunter wird durchgestrichen), edit:{ res:true, carry:true, ex:true }, interactive:true } */
    constructor(container, options) {
      this.o = Object.assign({ rows: [], op: '+', dec: 0, carry: 'unten', interactive: true }, options);
      this.o.edit = Object.assign({ res: true, carry: true, ex: true }, (options || {}).edit);
      this.handlers = {};
      const lens = this.o.rows.map(r => r.length);
      this.w = this.o.width || Math.max(...lens, 1) + 1;
      // Zeilen: Ziffer je Spalte von rechts; fest (vorgegeben) oder offen (Lücke)
      this.rows = this.o.rows.map(r => { const cells = new Array(this.w).fill(''), open = new Array(this.w).fill(false), chars = r.split('').reverse(); chars.forEach((ch, i) => { if (ch === '_') open[i] = true; else if (ch !== ' ') cells[i] = ch; }); return { cells, open }; });
      this.res = new Array(this.w).fill(''); this.car = new Array(this.w).fill(''); this.ex = new Array(this.w).fill('');
      this.active = null; this.hlCol = null; this.marks = {}; this.locked = new Set();
      this.animToken = 0;
      this.host = LA.h('div', { class: 'sc' });
      this.grid = LA.h('div', { class: 'sc-grid', role: 'group', 'aria-label': LA.t('sc.aria') });
      this.live = LA.h('span', { class: 'sr-only', 'aria-live': 'polite' });
      this.wrap = LA.h('div', { class: 'sc-wrap' }, this.grid);
      this.host.append(this.wrap, this.live);
      container.append(this.host);
      this.cover_ = new LA.Cover(this.wrap);
      this.render();
      Scheme.last = this;
    }
    /** alle Zellen, die das Kind füllen kann, in Schreibreihenfolge */
    order() {
      const out = [];
      this.rows.forEach((r, ri) => { for (let i = this.w - 1; i >= 0; i--) if (r.open[i]) out.push('r' + ri + ':' + i); });
      if (this.o.edit.res) for (let i = 0; i < this.w; i++) out.push('res:' + i);
      return out.filter(id => !this.locked.has(id));
    }
    cellGet(id) { const [k, i] = id.split(':'); return k === 'res' ? this.res[i] : k === 'car' ? this.car[i] : k === 'ex' ? this.ex[i] : this.rows[+k.slice(1)].cells[i]; }
    cellSet(id, v) { const [k, i] = id.split(':'); if (k === 'res') this.res[i] = v; else if (k === 'car') this.car[i] = v; else if (k === 'ex') this.ex[i] = v; else this.rows[+k.slice(1)].cells[i] = v; }
    editable(id) { const [k, i] = id.split(':'); if (this.locked.has(id)) return false; return k === 'res' ? this.o.edit.res : k === 'car' ? this.o.edit.carry && +i >= 1 : k === 'ex' ? this.o.edit.ex && this.rows[0] && this.rows[0].cells[i] !== '' : this.rows[+k.slice(1)].open[i]; }

    render() {
      const o = this.o, act = o.interactive, w = this.w, h = LA.h, names = ['E', 'Z', 'H', 'T', 'ZT'];
      const colName = i => (o.dec ? (i < o.dec ? LA.t('sc.col.dec', { n: o.dec - i }) : names[i - o.dec]) : names[i]) || '';
      const row = (cls, kind, get, sign) => {
        const cells = [h('span', { class: 'sc-sign', 'aria-hidden': sign ? null : 'true', text: sign || '' })];
        for (let i = w - 1; i >= 0; i--) {
          const id = kind + ':' + i, v = get(i), ed = act && this.editable(id);
          const c = 'sc-cell sc-' + cls + (cls === 'num' && kind === 'r0' && o.exchange && this.ex[i] !== '' ? ' is-struck' : '') + (this.active === id ? ' is-active' : '') + (this.hlCol === i ? ' is-col' : '') + (this.marks[id] ? ' is-' + this.marks[id] : '') + (ed ? ' is-open' : '') + (v === '' ? ' is-empty' : '');
          const label = LA.t(cls === 'carry' ? 'sc.cell.carry' : cls === 'ex' ? 'sc.cell.ex' : cls === 'res' ? 'sc.cell.res' : 'sc.cell.num', { col: colName(i) }) + (v !== '' ? ': ' + v : '');
          let el;
          if (ed) { el = h('button', { type: 'button', class: c, 'data-id': id, 'aria-label': label, 'aria-pressed': String(this.active === id) }, h('span', { class: 'sc-digit', text: v })); el.addEventListener('click', () => this.setActive(id)); }
          else el = h('span', { class: c, 'data-id': id, role: 'img', 'aria-label': label }, h('span', { class: 'sc-digit', text: v }));
          cells.push(el);
          if (o.dec && i === o.dec) cells.push(h('span', { class: 'sc-comma sc-' + cls, 'aria-hidden': 'true', text: cls === 'carry' || cls === 'ex' ? '' : this.hasDigits(kind) ? ',' : '' }));
        }
        return h('div', { class: 'sc-row sc-row-' + cls }, cells);
      };
      const carryRow = () => row('carry', 'car', i => this.car[i]);
      const parts = [];
      if (o.exchange) parts.push(row('ex', 'ex', i => this.ex[i]));
      if (o.carry === 'oben') parts.push(carryRow());
      this.rows.forEach((r, ri) => parts.push(row('num', 'r' + ri, i => r.cells[i], ri === this.rows.length - 1 && this.rows.length > 1 ? o.op : '')));
      if (o.carry === 'unten') parts.push(carryRow());
      parts.push(h('div', { class: 'sc-line', 'aria-hidden': 'true' }));
      parts.push(row('res', 'res', i => this.res[i]));
      this.grid.replaceChildren(...parts);
      this.grid.style.setProperty('--sc-n', String(w + 1));
      this.host.classList.toggle('is-static', !act);
      this.host.classList.toggle('has-comma', !!o.dec);
    }
    /** Zeile mit Komma zeigen? Ergebnis- und Zahlzeilen immer, sobald etwas darin steht (Komma steht automatisch untereinander) */
    hasDigits(kind) { return kind !== 'car'; }

    /* ----- Schnittstelle T3.1 ----- */
    getState() { return { res: this.res.slice(), car: this.car.slice(), ex: this.ex.slice(), rows: this.rows.map(r => r.cells.slice()), active: this.active }; }
    setState(state) {
      this.animToken++;
      if (state.res) this.res = state.res.slice();
      if (state.car) this.car = state.car.slice();
      if (state.ex) this.ex = state.ex.slice();
      if (state.rows) state.rows.forEach((cells, i) => { if (this.rows[i]) this.rows[i].cells = cells.slice(); });
      if ('active' in state) this.active = state.active;
      this.marks = {};
      this.render(); this.emit('change', this.getValue());
      return Promise.resolve();
    }
    getValue() { return { res: this.res.slice(), car: this.car.slice(), ex: this.ex.slice(), rows: this.rows.map(r => r.cells.slice()), number: Scheme.number(this.res), active: this.active }; }
    setInteractive(on) { this.o.interactive = !!on; if (!on) this.active = null; this.render(); }
    cover(on, opts) { return this.cover_.set(on, opts); }
    get covered() { return this.cover_.on; }
    /** Spalte hervorheben (Zahl) · null = aus */
    highlight(col) { this.hlCol = col == null || col === '' ? null : col; this.render(); }
    mark(id, kind) { if (kind) this.marks[id] = kind; else delete this.marks[id]; this.render(); }
    /** Lösungsweg vorspielen. steps: {col:i} Spalte hervorheben · {set:{id:Ziffer,…}} Zellen füllen · {pause:ms} */
    animateSolution(steps) {
      const token = ++this.animToken;
      const run = async () => {
        for (const st of steps || []) {
          if (token !== this.animToken || !this.host.isConnected) return;
          if (st.pause) await LA.wait(st.pause);
          if ('col' in st) this.hlCol = st.col;
          if (st.set) for (const id in st.set) this.cellSet(id, String(st.set[id]));
          this.render();
          await LA.wait(st.ms || 350);
        }
        if (token === this.animToken) { this.emit('change', this.getValue()); this.emit('done', this.getValue()); }
      };
      return run();
    }
    on(event, handler) { (this.handlers[event] = this.handlers[event] || []).push(handler); return this; }
    emit(event, data) { for (const fn of this.handlers[event] || []) fn(data, this); }
    destroy() { this.animToken++; this.host.remove(); this.handlers = {}; }

    /* ----- Handlungen ----- */
    setActive(id) { if (!this.o.interactive || (id && !this.editable(id))) return; this.active = id; if (id) { this.hlCol = +id.split(':')[1]; } this.render(); this.emit('active', id); const el = id && this.grid.querySelector('[data-id="' + id + '"]'); if (el && g.document && document.activeElement !== el) el.focus({ preventScroll: true }); }
    /** Ziffer in die aktive Zelle schreiben – eine Zelle fasst genau eine Ziffer; danach rückt die Eingabe weiter */
    put(d) {
      if (!this.o.interactive || !this.active) return false;
      const ch = String(d).slice(-1);
      if (!/^[0-9]$/.test(ch)) return false;
      const id = this.active;
      // Wechselzeile: nach einer 1 darf eine zweite Ziffer folgen (10 bis 19), sonst ersetzt die neue Ziffer die alte
      if (id.startsWith('ex:')) { const old = this.cellGet(id); this.cellSet(id, old === '1' ? old + ch : ch); delete this.marks[id]; this.render(); this.emit('change', this.getValue()); this.emit('active', id); return true; }
      this.cellSet(id, ch); delete this.marks[id];
      this.emit('change', this.getValue());
      this.advance(id);
      return true;
    }
    erase() { if (!this.o.interactive || !this.active) return; this.cellSet(this.active, ''); delete this.marks[this.active]; this.render(); this.emit('change', this.getValue()); }
    /** nächste Zelle: Ergebnis von rechts nach links, Zahlen von links nach rechts; nach einem Übertrag in die Ergebniszelle derselben Spalte */
    advance(id) {
      const [k, i] = id.split(':');
      if (k === 'car') return this.setActive(this.o.edit.res && !this.locked.has('res:' + i) ? 'res:' + i : id);
      const ord = this.order(), at = ord.indexOf(id), next = ord[at + 1];
      // am Ende der Reihenfolge bleibt die Zelle aktiv (Ergebnis: letzte Spalte links)
      this.setActive(next && (k !== 'res' || next.startsWith('res')) ? next : next || id);
    }
    /** Zellen sperren (z. B. schon geprüfte Spalten) */
    lock(ids) { for (const id of ids) this.locked.add(id); if (this.active && this.locked.has(this.active)) this.active = null; this.render(); }
    clear() { this.animToken++; this.res.fill(''); this.car.fill(''); this.ex.fill(''); this.rows.forEach(r => r.open.forEach((op, i) => { if (op) r.cells[i] = ''; })); this.marks = {}; this.locked = new Set(); this.active = null; this.hlCol = null; this.render(); this.emit('change', this.getValue()); }
  }
  LA.Scheme = Scheme;
})(typeof globalThis !== 'undefined' ? globalThis : this);
