/* Generator- und Prüffunktions-Tests für D5 Gleich-Werkstatt (T13.1, T13.2, Abnahme D5): node apps/d5_gleich_werkstatt/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/balance.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes;
const N = 4000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };

/* unabhängig: eine Seite „3 + 5 − 2“ ausrechnen (auch mit Q1-Gruppierung) */
const side = s => { const t = s.replace(/[  ]/g, '').replace(/−/g, '-'); assert.ok(/^-?\d+([+-]\d+)*$/.test(t), 'Term: ' + s); return t.match(/[+-]?\d+/g).reduce((a, x) => a + Number(x), 0); };
const holds = eq => { const [l, r] = eq.split(' = '); return side(l) === side(r); };
const VERIFY = {
  waage(t) { const d = t.data; assert.ok(d.r0 < LA.app.val(d.l)); assert.deepStrictEqual(t.solution, { L: LA.app.val(d.l), R: LA.app.val(d.l) }); assert.strictEqual(M.waage.check(t, { L: LA.app.val(d.l) + 1, R: d.r0 }).errorCode, 'WAAGE_SEITE'); return 'L' + LA.app.val(d.l) + 'f' + (d.vars.fehlt % 2); },
  waagegleichung(t, level) {
    assert.ok(holds(t.solution), 'passende Gleichung stimmt'); assert.strictEqual(new Set(t.choices.map(c => c.value)).size, 3);
    for (const c of t.choices) if (c.value !== t.solution) assert.ok(!holds(c.value), 'Ablenker stimmt nicht: ' + c.value);
    assert.strictEqual(M.waagegleichung.check(t, t.data.op).errorCode, 'GLEICH_ERGIBT');
    assert.ok(t.data.e.s <= ({ 1: 10, 2: 10, 3: 20 })[level]);
    return 's' + t.data.e.s % 5;
  },
  stimmt(t) { assert.strictEqual(holds(t.data.t), t.solution === 'wahr', 'wahr/falsch nachgerechnet: ' + t.data.t); return t.kind; },
  platzhalter(t, level) {
    const d = t.data, eq = d.t.replace('__', String(d.sol)), wrong = d.t.replace('__', String(d.ergibt));
    assert.ok(holds(eq), 'Lösung eingesetzt stimmt: ' + eq); assert.ok(!holds(wrong), '„ergibt“-Antwort stimmt nicht');
    assert.strictEqual(M.platzhalter.check(t, d.ergibt).errorCode, 'GLEICH_ERGIBT');
    if (level === 6) assert.ok(d.e.s <= 1000); else assert.ok(d.e.s <= ({ 2: 10, 3: 20 })[level]);
    return d.side + d.idx + (d.sol % 2);
  },
  ketten(t) { const d = t.data; d.cards.forEach((c, i) => assert.strictEqual(side(c) === d.s, t.solution.includes(i), c)); return t.kind + d.s % 3; },
  symbol(t, level) {
    const d = t.data;
    if (level === 4) { const k = d.eqs[0].split(' + ').length; assert.strictEqual(k * t.solution, Number(d.eqs[0].split(' = ')[1])); }
    else { let sols = 0; const s1 = Number(d.eqs[0].split(' = ')[1]), s2 = Number(d.eqs[1].split(' = ')[1]); for (let x = 0; x <= 30; x++) for (let y = 0; y <= 30; y++) if (2 * x === s1 && x + y === s2) { sols++; assert.strictEqual(y, t.solution); } assert.strictEqual(sols, 1, 'eindeutig lösbar'); }
    assert.strictEqual(M.symbol.check(t, d.wrong).errorCode, 'SYMBOL_FALSCH');
    return 'v' + t.solution % 5;
  },
  gewichte(t) { const d = t.data; assert.strictEqual(d.x + d.k, d.tot); assert.ok(d.tot <= 1000); return 'k' + d.k + 'x' + (d.x / 10) % 3; },
  forscher(t) { if (t.kind === 'anzahl') { let c = 0; for (let x = 0; x <= t.data.s; x++) for (let y = 0; y <= t.data.s; y++) if (x + y === t.data.s) c++; assert.strictEqual(t.solution, c); } else assert.strictEqual(t.solution, 'a'); if (t.kind === 'ben') assert.strictEqual(M.forscher.check(t, 'b').errorCode, 'GLEICH_KETTE'); return t.kind; }
};
const LIMIT = { waagegleichung: 0.3, stimmt: 0.25, forscher: 0.45, gewichte: 0.3, waage: 0.3 };

for (const meta of manifest.modes.filter(m => !m.free)) {
  const mode = M[meta.id];
  for (const level of meta.levels) for (const lp of meta.profiles) {
    test(`Generator ${meta.id} · Stufe ${level} · Profil ${lp}: ${N} Aufgaben`, () => {
      const rng = LA.rng.mulberry32(level * 131 + lp.length * 7 + meta.id.length);
      const classes = {};
      for (let i = 0; i < N; i++) {
        const t = mode.generate(level, lp, rng);
        const cls = VERIFY[meta.id](t, level, lp);
        classes[cls] = (classes[cls] || 0) + 1;
        const sol = mode.solve(t), r = mode.check(t, sol);
        assert.ok(r.ok, 'check lehnt die Musterlösung ab: ' + t.key);
        const texts = [t.prompt, mode.label(t), r.praise || mode.praise(t)].concat(t.hints.map(h => h.text), (t.choices || []).map(c => c.label));
        for (const x of texts) assert.ok(typeof x === 'string' && x.length > 0 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`);
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
        if (level === 1) assert.ok(t.spoken, 'Stufe 1 wird vorgelesen');
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= (LIMIT[meta.id] || 0.30), `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 240)})`);
      const a = LA.rng.mulberry32(5), c = LA.rng.mulberry32(5);
      for (let i = 0; i < 200; i++) assert.strictEqual(mode.generate(level, lp, a).key, mode.generate(level, lp, c).key, 'nicht deterministisch');
    });
  }
}

test('Abnahme D5: GLEICH_ERGIBT wird zuverlässig erkannt (3 + 5 = __ + 4 → 8)', () => {
  const rng = LA.rng.mulberry32(9); let seen = 0;
  for (let i = 0; i < 3000; i++) {
    const t = M.platzhalter.generate(rng.pick([2, 3, 6]), 'S', rng);
    assert.strictEqual(M.platzhalter.check(t, t.data.ergibt).errorCode, 'GLEICH_ERGIBT'); seen++;
    assert.ok(!M.platzhalter.check(t, t.solution + 1).errorCode || t.solution + 1 === t.data.ergibt);
  }
  assert.ok(seen === 3000);
});

console.log(n + ' Tests bestanden (d5_gleich_werkstatt).');
