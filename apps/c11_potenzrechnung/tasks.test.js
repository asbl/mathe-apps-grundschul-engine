/* Generator- und Prüffunktions-Tests für C11 Potenzen, Wurzeln und Gleichungen: node apps/c11_potenzrechnung/tasks.test.js
   Jede Aufgabe wird unabhängig nachgerechnet: Aufgabe (Text fürs Protokoll) und richtige Antwort haben denselben Wert,
   jeder Ablenker einen anderen – sonst wäre eine „falsche“ Antwort in Wahrheit richtig. */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, MO = LA.app.modes;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const codes = Object.keys(manifest.errorCodes);

/** Ausdruck in Schulschreibweise → Zahl (Variablen x, y, a, b mit festen Werten) */
const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function value(src, vars) {
  let s = String(src).replace(/[  ]/g, '');
  s = s.replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^(' + [...m].map(c => (c === '⁻' ? '-' : SUPS.indexOf(c))).join('') + ')');
  s = s.replace(/√(\d+)/g, 'SQ($1)').replace(/∛(\d+)/g, 'CB($1)').replace(/∜(\d+)/g, 'QU($1)');
  s = s.replace(/ − /g, ' - ').replace(/−/g, '-1*').replace(/·/g, '*').replace(/:/g, '/').replace(/(\d),(\d)/g, '$1.$2');
  s = s.replace(/([0-9a-z)])(?=[a-z(A-Z])/g, '$1*');
  s = s.replace(/\^/g, '**');
  const fn = new Function('x', 'y', 'a', 'b', 'SQ', 'CB', 'QU', '"use strict"; return (' + s + ');');
  return fn(vars.x, vars.y, vars.a, vars.b, Math.sqrt, Math.cbrt, v => v ** 0.25);
}
const VARS = [{ x: 1.37, y: 0.73, a: 1.21, b: 0.87 }, { x: 0.61, y: 1.9, a: 2.3, b: 1.4 }];
const close = (p, q) => Math.abs(p - q) <= 1e-9 * Math.max(1, Math.abs(p), Math.abs(q));
const same = (s1, s2) => VARS.every(v => close(value(s1, v), value(s2, v)));

test('Formelauswertung', () => {
  const v = VARS[0];
  assert.ok(close(value('−4²', v), -16)); assert.ok(close(value('(−4)²', v), 16)); assert.ok(close(value('(−4)⁻³', v), -1 / 64));
  assert.ok(close(value('7,2 · 10⁻⁵', v), 0.000072)); assert.ok(close(value('0,000 072', v), 0.000072));
  assert.ok(close(value('√3 · √12', v), 6)); assert.ok(close(value('∛54 : ∛2', v), 3)); assert.ok(close(value('125^(2/3)', v), 25));
  assert.ok(close(value('81^(-0,75)', v), 1 / 27)); assert.ok(close(value('y³/x⁹', v), v.y ** 3 / v.x ** 9)); assert.ok(close(value('(2x²)³ · x⁻⁸', v), 8 / v.x ** 2));
  assert.ok(close(value('(3/4)⁻¹', v), 4 / 3)); assert.ok(close(value('(x²y⁻³)⁻²', v), v.y ** 6 / v.x ** 4)); assert.ok(close(value('1/(x²y³)', v), 1 / (v.x ** 2 * v.y ** 3)));
});

for (const mode of manifest.modes) for (const level of mode.levels) for (const lp of ['F', 'S', 'Fuchs']) {
  test(`${mode.id} Stufe ${level} ${lp}: Lösung stimmt, Ablenker falsch, Texte ohne Platzhalter`, () => {
    const rng = LA.rng.mulberry32(level * 31 + lp.length + mode.id.length * 7);
    for (let i = 0; i < 2000; i++) {
      const t = MO[mode.id].generate(level, lp, rng), d = t.data;
      assert.ok(MO[mode.id].check(t, t.solution).ok, 'Musterlösung: ' + t.prompt);
      for (const s of [t.prompt, ...t.hints.map(x => x.text), d.ok]) assert.ok(!/[{}]|undefined|NaN|Infinity/.test(s), s);
      const labels = t.choices.map(c => c.label);
      assert.strictEqual(new Set(labels).size, labels.length, 'doppelte Auswahl: ' + labels);
      assert.ok(labels.includes(t.solution));
      assert.strictEqual(labels.length, lp === 'F' ? 3 : 4, 'Anzahl der Auswahlen: ' + d.plain + ' ' + labels);
      for (const l of labels) { const c = MO[mode.id].check(t, l); if (l !== t.solution) { assert.ok(!c.ok); if (c.errorCode) assert.ok(codes.includes(c.errorCode), c.errorCode); } }
      if (mode.id === 'gleichung') {
        if (d.plain.startsWith('√') || d.plain.startsWith('∜')) { assert.ok(close(value(d.plain, VARS[0]), Number(t.solution))); continue; }
        const [lhs, rhs] = d.plain.split(' = '), R = value(rhs, VARS[0]), f = x => value(lhs, { x });
        const sols = t.solution.startsWith('x = ±') ? [1, -1].map(s => s * Number(t.solution.slice(5))) : t.solution.startsWith('x = ') ? [value(t.solution.slice(4), VARS[0])] : [];
        for (const x of sols) assert.ok(close(f(x), R), d.plain + ' bei ' + x);
        if (!sols.length) assert.ok(f(0) > R, 'keine Lösung: ' + d.plain);
        if (sols.length === 1) assert.ok(!close(f(-sols[0]), R), 'zweite Lösung übersehen: ' + d.plain);
        continue;
      }
      assert.ok(same(d.plain, t.solution), `${d.plain} = ${t.solution}?`);
      for (const w of d.wrongs) {
        if (d.codes[w] === 'NICHT_NORMIERT') { const c = value(w.split(' · ')[0], VARS[0]); assert.ok(c >= 10 || c < 1, 'normiert: ' + w); continue; }   // gleicher Wert, falsche Form
        assert.ok(!same(d.plain, w), `Ablenker ist richtig: ${d.plain} = ${w}`);
      }
      if (mode.id === 'zehner') { const c = value(t.solution.split(' · ')[0], VARS[0]); assert.ok(c >= 1 && c < 10, 'Lösung nicht normiert: ' + t.solution); }
    }
  });
}
test('Schreibweisen', () => {
  const A = LA.app;
  assert.strictEqual(A.frac(-2, 6), '−1/3'); assert.strictEqual(A.frac(8, 2), '4');
  assert.strictEqual(A.mono(8, -2), '8/x²'); assert.strictEqual(A.mono(3, 0), '3'); assert.strictEqual(A.mono(1, 5), 'x⁵');
  assert.strictEqual(A.mono2(-9, 3), 'y³/x⁹'); assert.strictEqual(A.mono2(-2, -3), '1/(x²y³)'); assert.strictEqual(A.mono2(2, 1), 'x²y');
  assert.strictEqual(A.plain(72, -6), '0,000 072'); assert.strictEqual(A.plain(45, 3), '45 000');
  assert.deepStrictEqual(A.sci(72, -6), { m: '7,2', E: -5 }); assert.deepStrictEqual(A.sci(160, 5), { m: '1,6', E: 7 });
  assert.strictEqual(A.rootSign(5), '⁵√');
});
test('Fehlertypen bei typischen Antworten', () => {
  const find = (mode, level, pred) => { const rng = LA.rng.mulberry32(3); for (let i = 0; i < 5000; i++) { const t = MO[mode].generate(level, 'S', rng); if (pred(t)) return t; } throw new Error('nicht gefunden'); };
  let t = find('negativ', 1, x => x.data.plain === '5⁻²' && x.choices.some(c => c.label === '−25'));
  assert.strictEqual(MO.negativ.check(t, '−25').errorCode, 'NEG_EXP_ALS_MINUS');
  t = find('gleichung', 1, x => /^x⁴ = \d+$/.test(x.data.plain));
  assert.strictEqual(MO.gleichung.check(t, t.solution.replace('±', '')).errorCode, 'MINUS_LOESUNG_FEHLT');
  t = find('regeln', 1, x => / · /.test(x.data.plain) && x.data.wrongs.some(w => x.data.codes[w] === 'EXP_MULTIPLIZIERT'));
  assert.ok(t);
});
console.log(`\n${n} Tests bestanden (C11 Potenzen, Wurzeln und Gleichungen).`);
