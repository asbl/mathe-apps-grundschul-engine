/* Generator- und Prüffunktions-Tests für C9 Quadratzahlen und Potenzen: node apps/c9_potenzen/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const codes = Object.keys(manifest.errorCodes);
const solve = (mode, t) => (M[mode].solve ? M[mode].solve(t) : t.solution);

for (const mode of manifest.modes) for (const level of mode.levels) for (const lp of ['F', 'S', 'Fuchs']) {
  test(`${mode.id} Stufe ${level} ${lp}: Lösung stimmt, Texte ohne Platzhalter, Werte im Bereich`, () => {
    const rng = LA.rng.mulberry32(level * 31 + lp.length);
    for (let i = 0; i < 2000; i++) {
      const t = M[mode.id].generate(level, lp, rng), d = t.data;
      assert.ok(M[mode.id].check(t, solve(mode.id, t)).ok, 'Musterlösung: ' + t.prompt);
      for (const s of [t.prompt, ...t.hints.map(x => x.text)]) assert.ok(!/[{}]|undefined|NaN/.test(s), s);
      if (mode.id === 'quadrat') { assert.strictEqual(d.q, d.n * d.n); assert.ok(level === 1 ? d.n <= 12 : d.n >= 11 && d.n <= 30); }
      if (mode.id === 'berechnen') { assert.strictEqual(d.val, d.a ** d.k); assert.ok(d.val <= (level === 1 ? 125 : 1000000)); }
      if (mode.id === 'vergleichen') { const l = d.L[0] ** d.L[1], r = d.R[0] ** d.R[1]; assert.strictEqual(t.solution, l < r ? '<' : l > r ? '>' : '='); }
      if (mode.id === 'richtig') assert.strictEqual(typeof t.solution, 'boolean');
    }
  });
}
test('Potenz-Erkennung: Wert stimmt mit der Aussage überein', () => {
  const rng = LA.rng.mulberry32(9);
  for (let i = 0; i < 3000; i++) {
    const s = LA.app.aussage(2, 'S', rng);
    if (s.text.startsWith('10') && s.text.includes(' = ') && !s.text.includes('·')) {
      const [l, r] = s.text.split(' = '), e = [...l.slice(2)].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('');
      assert.strictEqual(s.ok, Number(LA.unfmt(r)) === 10 ** Number(e), s.text);
    }
  }
});
test('Fehlertypen', () => {
  assert.strictEqual(LA.app.potCode(2, 5, 10), 'BASIS_MAL_EXPONENT');
  assert.strictEqual(LA.app.potCode(3, 4, 27), 'EXPONENT_FALSCH');
  assert.strictEqual(LA.app.potCode(2, 3, 9), 'VERTAUSCHT');
  assert.strictEqual(LA.app.potCode(10, 4, 100000), 'NULLEN_FALSCH');
  const t = Object.assign(M.schreiben.generate(1, 'S', LA.rng.mulberry32(1)), {}); const d = t.data;
  if (d.a !== d.k) assert.strictEqual(M.schreiben.check(t, [d.k, d.a]).errorCode, 'VERTAUSCHT');
  const q = M.quadrat.generate(1, 'S', LA.rng.mulberry32(3));
  const wrong = q.data.basis ? q.data.q / 2 : 2 * q.data.n;
  if (Number.isInteger(wrong) && wrong !== q.solution) assert.strictEqual(M.quadrat.check(q, wrong).errorCode, 'QUADRAT_VERDOPPELT');
});
test('alle verwendeten Fehlercodes stehen im Manifest', () => {
  const rng = LA.rng.mulberry32(5), used = new Set();
  for (let i = 0; i < 2000; i++) { const s = LA.app.aussage(2, 'S', rng); if (s.fehler) used.add(s.fehler); }
  for (const c of used) assert.ok(codes.includes(c), c);
});
test('Hochzahlen', () => { assert.strictEqual(LA.app.pot(10, 6), '10⁶'); assert.strictEqual(LA.app.sup(12), '¹²'); });
console.log(`\n${n} Tests bestanden (C9 Potenzen).`);
