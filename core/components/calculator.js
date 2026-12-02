/* calculator.js – einfacher Taschenrechner (Q9, K4-2/K4-12) mit großen Tasten und Zahlengruppierung nach Q1.
   Je Aufgabe ein- und ausschaltbar; ein Protokoll hält fest, ob und wofür er benutzt wurde (für den Lehrkraftbereich
   und Fehlercodes wie RECHNER_UNGEPRUEFT in B7).

   const calc = new LA.Calculator(box, { enabled: true, onUse: entry => … });
   calc.enable(false) · calc.reset() · calc.usage() → { used, count, entries:[{ expr, result }] }
   LA.Calculator.compute(a, op, b) – reine Rechenfunktion (in Node testbar) */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const LIMIT = 999999999;

  /** a op b mit ganzen Zahlen; Division mit höchstens 4 Nachkommastellen; null bei Fehler (durch 0, zu groß, negativ ok). */
  function compute(a, op, b) {
    let r;
    if (op === '+') r = a + b;
    else if (op === '−') r = a - b;
    else if (op === '·') r = a * b;
    else if (op === ':') { if (b === 0) return null; r = Math.round(a / b * 10000) / 10000; }
    else return null;
    return Math.abs(r) > LIMIT ? null : r;
  }
  const show = n => (n == null ? 'Fehler' : Number.isInteger(n) ? LA.fmt(n) : LA.fmt(String(n).replace('.', ',')));

  class Calculator {
    constructor(container, opts) {
      this.o = Object.assign({ enabled: true }, opts);
      this.log = [];
      this.reset(true);
      const h = LA.h;
      this.disp = h('output', { class: 'calc-display', 'aria-live': 'polite', 'aria-label': 'Anzeige des Rechners' });
      this.keys = h('div', { class: 'calc-keys' });
      const key = (label, fn, cls, aria) => { const b = h('button', { type: 'button', class: 'calc-key ' + (cls || ''), text: label, 'aria-label': aria || label, onclick: () => { if (this.enabled) fn(); } }); this.keys.append(b); return b; };
      for (const row of [['7', '8', '9', ':'], ['4', '5', '6', '·'], ['1', '2', '3', '−'], ['C', '0', '=', '+']]) {
        for (const k of row) {
          if (/\d/.test(k)) key(k, () => this.digit(k));
          else if (k === 'C') key(k, () => this.reset(), 'calc-c', 'Löschen');
          else if (k === '=') key(k, () => this.equals(), 'calc-eq', 'ist gleich');
          else key(k, () => this.op(k), 'calc-op', { ':': 'geteilt durch', '·': 'mal', '−': 'minus', '+': 'plus' }[k]);
        }
      }
      this.el = h('div', { class: 'calculator' }, h('div', { class: 'calc-head', text: 'Rechner' }), this.disp, this.keys);
      container.append(this.el);
      this.enable(this.o.enabled);
    }
    enable(on) { this.enabled = !!on; if (this.el) { this.el.classList.toggle('is-off', !on); for (const b of this.keys.children) b.disabled = !on; } this.render(); }
    reset(silent) { this.a = null; this.opr = null; this.cur = ''; this.result = null; this.top = ''; if (!silent) this.render(); }
    digit(d) { if (this.result != null && !this.opr) { this.a = null; this.result = null; this.top = ''; } if (this.cur.length >= 9) return; this.cur = (this.cur === '0' ? '' : this.cur) + d; this.render(); }
    op(o) {
      if (this.cur === '' && this.result != null) this.a = this.result;
      else if (this.cur !== '') { if (this.opr && this.a != null) this.equals(true); else this.a = Number(this.cur); }
      if (this.a == null) return;
      this.opr = o; this.cur = ''; this.result = null; this.top = show(this.a) + ' ' + o; this.render();
    }
    equals(chain) {
      if (this.opr == null || this.a == null || this.cur === '') return;
      const b = Number(this.cur), r = compute(this.a, this.opr, b);
      const entry = { expr: show(this.a) + ' ' + this.opr + ' ' + show(b), result: r };
      this.log.push(entry);
      if (this.o.onUse) this.o.onUse(entry);
      this.a = r; this.result = r; this.cur = ''; this.top = entry.expr + ' =';
      if (!chain) this.opr = null;
      if (r == null) { this.a = null; this.opr = null; }
      this.render();
    }
    get value() { return this.cur !== '' ? Number(this.cur) : this.result; }
    usage() { return { used: this.log.length > 0, count: this.log.length, entries: this.log.slice() }; }
    render() {
      if (!this.disp) return;
      const main = this.cur !== '' ? LA.fmt(this.cur) : this.top.endsWith('=') ? show(this.result) : this.a != null ? show(this.a) : '0';
      this.disp.innerHTML = '<span class="calc-expr">' + LA.esc(this.top) + '</span><span class="calc-main">' + LA.esc(this.enabled ? main : 'aus') + '</span>';
    }
    destroy() { this.el.remove(); }
  }
  Calculator.compute = compute;
  Calculator.show = show;
  LA.Calculator = Calculator;
})(typeof globalThis !== 'undefined' ? globalThis : this);
