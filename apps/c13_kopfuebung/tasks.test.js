/* Generator- und Prüffunktions-Tests für C13 Kopfübung: node apps/c13_kopfuebung/tasks.test.js */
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

for (const mode of manifest.modes) for (const level of mode.levels) for (const lp of ['F', 'S', 'Fuchs']) {
  test(`${mode.id} Stufe ${level} ${lp}: Lösung stimmt, Texte ohne Platzhalter, Fehlercodes im Manifest`, () => {
    const rng = LA.rng.mulberry32(level * 17 + lp.length);
    for (let i = 0; i < 2000; i++) {
      const t = M[mode.id].generate(level, lp, rng);
      assert.ok(M[mode.id].check(t, t.solution).ok, 'Musterlösung: ' + t.prompt);
      assert.ok(Number.isFinite(t.solution) && t.solution >= 0, 'nichtnegative Lösung: ' + t.prompt);
      assert.strictEqual(t.comma, !Number.isInteger(t.solution));
      for (const s of [t.prompt, t.data.term, ...t.hints.map(x => x.text)]) assert.ok(!/[{}]|undefined|NaN|Infinity/.test(s), s);
      for (const w of t.data.wrong) {
        assert.ok(codes.includes(w.c), w.c);
        assert.notStrictEqual(w.v, t.solution, 'falsche Antwort darf nicht die Lösung sein: ' + t.prompt);
        const r = M[mode.id].check(t, w.v);
        assert.strictEqual(r.ok, false); assert.strictEqual(r.errorCode, w.c);
        assert.ok(r.tip && !/[{}]|undefined/.test(r.tip), r.tip);
      }
      assert.strictEqual(M[mode.id].check(t, t.solution + 12345).ok, false);
      const lob = M[mode.id].praise(t); assert.ok(!/[?{}]|undefined/.test(lob) && /\d/.test(lob), 'Lob mit Lösung: ' + lob);
      assert.ok(!/10\d{2}\./.test(t.hints[1].text) || t.data.type !== 'zehnerpotenz', 'Hochzahl hochgestellt: ' + t.hints[1].text);
    }
  });
}
test('Beispiele: Funktionswerte', () => {
  const rng = LA.rng.mulberry32(3), seen = new Set();
  for (let i = 0; i < 3000; i++) { const t = LA.app.funktion(2, 'S', rng); seen.add(t.data.def.split(' = ')[1][0]); const m = /^(\w)\((.+?)\) = (.+)$/.exec(t.data.def); assert.ok(m); }
  assert.ok(seen.size > 3);
});
test('Funktionswert 10ˣ und Quadrat mit Fehlertypen', () => {
  const rng = LA.rng.mulberry32(11);
  let q = 0, z = 0;
  for (let i = 0; i < 4000; i++) {
    const t = LA.app.funktion(2, 'S', rng);
    if (/²$/.test(t.data.def)) { q++; const x = Number(/\((.+?)\) =/.exec(t.data.term)[1].replace(',', '.')); assert.strictEqual(t.solution, x * x); assert.strictEqual(M.funktion.check(t, 2 * x).errorCode, 'QUADRAT_VERDOPPELT'); }
    if (/10[ˣᵃ]$/.test(t.data.def)) { z++; const x = Number(/\((.+?)\) =/.exec(t.data.term)[1].replace(',', '.')); assert.strictEqual(t.solution, 10 ** x); assert.strictEqual(M.funktion.check(t, 10 * x).errorCode, 'BASIS_MAL_EXPONENT'); }
  }
  assert.ok(q > 50 && z > 50);
});
test('Umkehren: Stufe 1 nur plus, mal, minus; Gegenprobe stimmt', () => {
  const rng = LA.rng.mulberry32(5);
  for (let i = 0; i < 2000; i++) {
    const t = LA.app.umkehren(1, 'S', rng), m = /= (.+)$/.exec(t.data.def)[1], a = t.solution, y = Number(LA.unfmt(t.data.y));
    const f = m.includes('+') ? a + Number(m.split('+')[1]) : m.includes('−') ? a - Number(m.split('−')[1]) : Number(m.replace('a', '')) * a;
    assert.strictEqual(f, y);
  }
});
test('Zehnerpotenzen: Zahl und Wort passen zum Exponenten', () => {
  const rng = LA.rng.mulberry32(8);
  for (let i = 0; i < 1000; i++) {
    const t = LA.app.zehnerpotenz(2, 'S', rng), given = t.data.given.replace(/\s/g, '');
    if (/^1\d*$/.test(given)) assert.strictEqual(given.length - 1, t.solution);
  }
});
test('Dezimalaufgaben haben Komma-Eingabe; Komma-Fehler wird erkannt (Komma-Eingabe als Text)', () => {
  const rng = LA.rng.mulberry32(21); let c = 0, k = 0;
  for (let i = 0; i < 3000; i++) {
    const t = LA.app.kopfpotenz(2, 'S', rng);
    if (!t.comma) continue;
    c++;
    const w = t.data.wrong.find(x => x.c === 'KOMMA_FALSCH');
    if (w) { k++; assert.strictEqual(M.kopfpotenz.check(t, String(w.v).replace('.', ',')).errorCode, 'KOMMA_FALSCH'); }
    assert.ok(M.kopfpotenz.check(t, String(t.solution).replace('.', ',')).ok);
  }
  assert.ok(c > 100 && k > 20);
});
test('Hochzahlen', () => { assert.strictEqual(LA.app.sup(10), '¹⁰'); });
console.log(`\n${n} Tests bestanden (C13 Kopfübung).`);
