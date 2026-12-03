/* Rechen-Tests für D6 Forscher-Labor (Abnahme D6): node apps/d6_forscher_labor/tasks.test.js
   Jede Station rechnet alle Beispiele korrekt (Vergleich mit bekannten Ergebnissen und unabhängigen Rechnungen). */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/reasons.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, A = LA.app;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };

test('Spiegelzahlen: zweistellig durch 9, dreistellig durch 99 teilbar', () => {
  for (let x = 10; x <= 99; x++) assert.strictEqual(A.spiegel(x) % 9, 0);
  for (let x = 100; x <= 999; x++) assert.strictEqual(A.spiegel(x) % 99, 0, x);
  assert.strictEqual(A.rev(120), 21); assert.strictEqual(A.spiegel(62), 36);
});
test('Kaprekar: 495 nach höchstens 6 Schritten, 6174 nach höchstens 7 Schritten; gleiche Ziffern → 0 (Sonderfall)', () => {
  let max3 = 0, max4 = 0;
  for (let x = 100; x <= 999; x++) { const s = String(x); if (new Set(s).size === 1) { assert.strictEqual(A.kaprekar(x, 3).slice(-1)[0], 0); continue; } const k = A.kSteps(x, 3); assert.ok(k != null && k <= 6, 'x=' + x); max3 = Math.max(max3, k); }
  for (let x = 1000; x <= 9999; x++) { const s = String(x); if (new Set(s).size === 1) { assert.strictEqual(A.kaprekar(x, 4).slice(-1)[0], 0); continue; } const k = A.kSteps(x, 4); assert.ok(k != null && k <= 7, 'x=' + x); max4 = Math.max(max4, k); }
  assert.deepStrictEqual([max3, max4], [6, 7]);
  assert.deepStrictEqual(A.kaprekar(3524, 4), [3524, 3087, 8352, 6174, 6174]);
});
test('Zauberzahl 142 857: Vielfache 1–6 sind Drehungen, mal 7 = 999 999', () => {
  const rot = s => { const out = new Set(); for (let i = 0; i < 6; i++) out.add(s.slice(i) + s.slice(0, i)); return out; };
  const R = rot('142857'); for (let k = 1; k <= 6; k++) assert.ok(R.has(String(A.zauber(k))), 'k=' + k);
  assert.strictEqual(A.zauber(7), 999999);
});
test('Gauß-Summen und Quadrate im Gitter (gegen Aufzählen)', () => {
  for (let m = 1; m <= 50; m++) { let s = 0; for (let i = 1; i <= m; i++) s += i; assert.strictEqual(A.gauss(m), s); }
  for (let m = 1; m <= 8; m++) { let c = 0; for (let k = 1; k <= m; k++) for (let x = 0; x + k <= m; x++) for (let y = 0; y + k <= m; y++) c++; assert.strictEqual(A.quadrate(m), c); }
  assert.strictEqual(A.quadrate(8), 204);
});
test('Summen aufeinanderfolgender Zahlen: bis 50 gehen genau die Zweierpotenzen nicht', () => {
  const no = []; for (let m = 1; m <= 50; m++) { const f = A.folgen(m); f.forEach(([a, b]) => { let s = 0; for (let i = a; i <= b; i++) s += i; assert.strictEqual(s, m); }); if (!f.length) no.push(m); }
  assert.deepStrictEqual(no, [1, 2, 4, 8, 16, 32]);
});
test('Türme von Hanoi: Mindestzüge 2^n − 1 (Lösung durch Suche bestätigt)', () => {
  for (let k = 1; k <= 6; k++) {
    // Breitensuche über alle Zustände (Stab jeder Scheibe)
    const start = '0'.repeat(k), goal = '2'.repeat(k), seen = new Map([[start, 0]]), q = [start];
    while (q.length) { const s = q.shift(); if (s === goal) break; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { if (a === b) continue; const ia = s.indexOf(String(a)); if (ia < 0) continue; const ib = s.indexOf(String(b)); if (ib >= 0 && ib < ia) continue; const t = s.slice(0, ia) + b + s.slice(ia + 1); if (!seen.has(t)) { seen.set(t, seen.get(s) + 1); q.push(t); } } }
    assert.strictEqual(seen.get(goal), A.hanoiMin(k), 'n=' + k);
  }
});
test('Invariante: Parität des Rests = Parität der Summe 1 … n (Zufallsspiele)', () => {
  const rng = LA.rng.mulberry32(3);
  for (let r = 0; r < 500; r++) { const m = rng.int(3, 12); let a = Array.from({ length: m }, (_, i) => i + 1); while (a.length > 1) { const i = rng.int(0, a.length - 1); let j = rng.int(0, a.length - 2); if (j >= i) j++; const d = Math.abs(a[i] - a[j]); a = a.filter((_, k) => k !== i && k !== j).concat([d]); } assert.strictEqual(a[0] % 2, A.invParity(m)); }
});
test('Logicals: Hinweise führen genau zur hinterlegten Lösung', () => {
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  // Hinweise als Bedingungen (Kind i bekommt Ding p[i])
  const C = [p => p[0] !== 0 && p[0] !== 2 && p[1] !== 1 && p[2] !== 0, p => p[1] === 0 && p[0] !== 0 && p[0] !== 1 && p[2] !== 2, p => p[1] === 2 && p[2] !== 1 && p[2] !== 2 && p[0] !== 0];
  A.LOGICALS.forEach((L, i) => { const sols = perms.filter(C[i]); assert.strictEqual(sols.length, 1, 'eindeutig: Rätsel ' + (i + 1)); assert.deepStrictEqual(sols[0], L.sol); });
});
test('Systematik-Erkennung und Zahlenräume der Stationen', () => {
  assert.ok(A.systematic([10, 11, 12])); assert.ok(A.systematic([5, 10, 15])); assert.ok(!A.systematic([12, 47, 13]));
  assert.ok(A.zauber(7) <= 1000000 && A.gauss(30) <= 1000);
  for (const m of manifest.modes) { assert.ok(m.free && A.modes[m.id] && A.modes[m.id].free, m.id); assert.deepStrictEqual(m.profiles, ['Fuchs']); assert.strictEqual(m.unlock, 'fuerAlle'); }
  // für alle freischaltbar: Kern-Filter
  const S = { modesOff: [], app: {} }; assert.strictEqual(LA.engine.modesFor(manifest, 'S', S).length, 0); S.app.fuerAlle = true; assert.strictEqual(LA.engine.modesFor(manifest, 'S', S).length, manifest.modes.length);
});

console.log(n + ' Tests bestanden (d6_forscher_labor).');
