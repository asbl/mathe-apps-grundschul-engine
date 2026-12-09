/* Generator- und Prüffunktions-Tests für C10 Rechengesetze: node apps/c10_rechengesetze/tasks.test.js */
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
const solve = (mode, t) => (M[mode].solve ? M[mode].solve(t) : t.solution);
const evalTerm = s => Function('"use strict";return (' + s.replace(/·/g, '*').replace(/−/g, '-') + ')')();

for (const mode of manifest.modes) for (const level of mode.levels) for (const lp of ['F', 'S', 'Fuchs']) {
  test(`${mode.id} Stufe ${level} ${lp}: Lösung stimmt, Texte ohne Platzhalter`, () => {
    const rng = LA.rng.mulberry32(level * 17 + lp.length);
    for (let i = 0; i < 2000; i++) {
      const t = M[mode.id].generate(level, lp, rng), d = t.data;
      assert.ok(M[mode.id].check(t, solve(mode.id, t)).ok, 'Musterlösung: ' + t.prompt);
      for (const s of [t.prompt, ...t.hints.map(x => x.text)]) assert.ok(!/[{}]|undefined|NaN/.test(s), s);
      if (mode.id === 'nachbar') { assert.strictEqual(d.q, d.p + d.delta * d.len); assert.strictEqual(d.q, d.a2 * d.b2); assert.notStrictEqual(d.len, d.other); }
      if (mode.id === 'partner') assert.strictEqual(d.a * d.b, d.z);
      if (mode.id === 'geschickt') { assert.strictEqual(d.f.reduce((x, y) => x * y, 1), d.p); assert.strictEqual(d.f[d.pair[0]] * d.f[d.pair[1]], d.z); assert.notStrictEqual(d.pair[0], d.pair[1]); }
      if (mode.id === 'gesetz') { const [l, r] = d.text.split(' = '); assert.strictEqual(evalTerm(l), evalTerm(r), d.text); }
      if (mode.id === 'zusammenfassen') assert.strictEqual(evalTerm(d.term), d.p, d.term);
    }
  });
}
test('Fehlertypen', () => {
  const t = M.nachbar.generate(1, 'S', LA.rng.mulberry32(2)), d = t.data;
  assert.strictEqual(M.nachbar.check(t, d.p + d.delta).errorCode, 'NUR_EINS');
  assert.strictEqual(M.nachbar.check(t, d.p + d.delta * d.other).errorCode, 'FALSCHER_STREIFEN');
  const p = M.partner.generate(1, 'S', LA.rng.mulberry32(3));
  assert.strictEqual(M.partner.check(p, p.data.z - p.data.a).errorCode, 'PLUS_STATT_MAL');
  const g = M.geschickt.generate(1, 'S', LA.rng.mulberry32(4));
  assert.strictEqual(M.geschickt.check(g, { n: g.data.z, found: true }).errorCode, 'FAKTOR_VERGESSEN');
  assert.deepStrictEqual(M.geschickt.check(g, { n: g.data.p, found: true }).obs, ['PAAR_GEFUNDEN']);
  const z = M.zusammenfassen.generate(1, 'S', LA.rng.mulberry32(5));
  assert.strictEqual(M.zusammenfassen.check(z, z.data.s).errorCode, 'SUMME_GENOMMEN');
});
console.log(`\n${n} Tests bestanden (C10 Rechengesetze).`);
