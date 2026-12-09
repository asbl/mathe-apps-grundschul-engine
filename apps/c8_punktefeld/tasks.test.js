/* Generator- und Prüffunktions-Tests für C8 Punktefeld: node apps/c8_punktefeld/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes;
const N = 3000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const RANGE = { 1: [12, 19], 2: [21, 49], 3: [51, 99] };
const codes = Object.keys(manifest.errorCodes);

for (const mode of manifest.modes) {
  for (const level of mode.levels) for (const lp of ['F', 'S', 'Fuchs']) {
    test(`${mode.id} Stufe ${level} ${lp}: Aufgaben im Bereich, Lösung stimmt, Hilfen ohne Platzhalter`, () => {
      const rng = LA.rng.mulberry32(level * 7 + lp.length);
      for (let i = 0; i < N; i++) {
        const t = M[mode.id].generate(level, lp, rng), d = t.data, [lo, hi] = RANGE[level];
        assert.ok(d.n >= lo && d.n <= hi && d.n % 10 !== 0, 'n=' + d.n);
        assert.ok(d.a >= 3 && d.a <= (lp === 'F' ? 6 : 9), 'a=' + d.a);
        assert.strictEqual(d.p, d.a * d.n);
        assert.strictEqual(d.pt + d.pe, d.p, 'zerlegen ergibt das Produkt');
        assert.strictEqual(d.pm - d.pk, d.p, 'ergänzen ergibt das Produkt');
        if (mode.id === 'ergaenzen') assert.ok(d.k === 1 || d.k === 2, 'ein oder zwei Spalten zu viel');
        if (mode.id === 'zerlegen' && lp === 'F') assert.ok(d.e <= 6);
        for (const hi2 of t.hints) assert.ok(!/[{}]/.test(hi2.text) && !/undefined|NaN/.test(hi2.text), hi2.text);
        assert.ok(!/[{}]/.test(t.prompt), t.prompt);
        assert.ok(M[mode.id].check(t, M[mode.id].solve(t)).ok, 'Musterlösung wird angenommen');
      }
    });
  }
}

const task = (mode, a, nn) => { const v = LA.app.vars(a, nn); return Object.assign(M[mode].generate(2, 'S', LA.rng.mulberry32(1)), { data: Object.assign(v, { best: v.e <= 2 ? 'zerlegen' : 'ergaenzen' }) }); };

test('zerlegen: jede Linie wird angenommen, Zehner-Zerlegung besonders gelobt', () => {
  const t = task('zerlegen', 9, 18);
  for (let x = 1; x < 18; x++) assert.ok(M.zerlegen.check(t, { v: [9 * x, 9 * (18 - x), 162], x }).ok, 'x=' + x);
  assert.ok(M.zerlegen.check(t, { v: [90, 72, 162], x: 10 }).praise.includes('geschickt'));
  assert.ok(!M.zerlegen.check(t, { v: [36, 126, 162], x: 4 }).praise.includes('geschickt'));
});
test('zerlegen: Fehlertypen', () => {
  const t = task('zerlegen', 9, 18);
  assert.strictEqual(M.zerlegen.check(t, { v: [90, 8, 98], x: 10 }).errorCode, 'TEILPRODUKT_FEHLT');
  assert.strictEqual(M.zerlegen.check(t, { v: [90, 70, 160], x: 10 }).errorCode, 'TEILPRODUKT_FALSCH');
  assert.strictEqual(M.zerlegen.check(t, { v: [90, 72, 161], x: 10 }).errorCode, undefined, 'nur Summe falsch: kein Code');
  assert.ok(!M.zerlegen.check(t, { v: [0, 162, 162], x: 0 }).ok, 'ohne Linie nie richtig');
});
test('ergaenzen: Fehlertypen aus Diagnosebogen Nr. 2 d', () => {
  const t = task('ergaenzen', 9, 18);
  assert.ok(M.ergaenzen.check(t, { v: [180, 18, 162], e: 2 }).ok);
  assert.ok(M.ergaenzen.check(t, { v: [171, 9, 162], e: 1 }).ok, 'auch 9 · 19 − 9 ist ein Weg');
  assert.strictEqual(M.ergaenzen.check(t, { v: [180, 2, 178], e: 2 }).errorCode, 'NUR_SPALTEN_ABGEZOGEN');
  assert.strictEqual(M.ergaenzen.check(t, { v: [180, 18, 178], e: 2 }).errorCode, 'NUR_SPALTEN_ABGEZOGEN');
  assert.strictEqual(M.ergaenzen.check(t, { v: [180, 18, 198], e: 2 }).errorCode, 'PLUS_STATT_MINUS');
  assert.strictEqual(M.ergaenzen.check(t, { v: [170, 18, 152], e: 2 }).errorCode, 'TEILPRODUKT_FALSCH');
});
test('waehlen: Weg wird beobachtet, Fehlertypen', () => {
  const t = task('waehlen', 8, 49);
  assert.deepStrictEqual(M.waehlen.check(t, { n: 392, cut: 0, ext: 1 }).obs, ['WEG_ERGAENZT']);
  assert.deepStrictEqual(M.waehlen.check(t, { n: 392, cut: 40, ext: 0 }).obs, ['WEG_ZERLEGT']);
  assert.deepStrictEqual(M.waehlen.check(t, { n: 392, cut: 0, ext: 0 }).obs, ['WEG_OHNE_FELD']);
  assert.strictEqual(M.waehlen.check(t, { n: 400 - 1, cut: 0, ext: 1 }).errorCode, 'NUR_SPALTEN_ABGEZOGEN');
  assert.strictEqual(M.waehlen.check(t, { n: 408, cut: 0, ext: 1 }).errorCode, 'PLUS_STATT_MINUS');
  assert.strictEqual(M.waehlen.check(t, { n: 329, cut: 40, ext: 0 }).errorCode, 'TEILPRODUKT_FEHLT');
});
test('alle Fehler- und Beobachtungscodes stehen im Manifest', () => {
  const used = new Set();
  for (const mode of manifest.modes) for (const level of mode.levels) {
    const rng = LA.rng.mulberry32(level);
    for (let i = 0; i < 400; i++) {
      const t = M[mode.id].generate(level, 'S', rng), d = t.data;
      const tries = mode.id === 'waehlen' ? [{ n: d.pm - d.k, cut: 0, ext: d.k }, { n: d.p, cut: d.t, ext: 0 }]
        : mode.id === 'zerlegen' ? [{ v: [d.pt, d.e, d.pt + d.e], x: d.t }] : [{ v: [d.pm, d.k, d.pm - d.k], e: d.k }];
      for (const a of tries) { const c = M[mode.id].check(t, a); if (c.errorCode) used.add(c.errorCode); (c.obs || []).forEach(o => used.add(o)); }
    }
  }
  for (const c of used) assert.ok(codes.includes(c), c);
});
test('Spaltenraster: Grenzen steigen streng, Lücke nach 5 und 10', () => {
  for (let b = 1; b < 100; b++) assert.ok(LA.app.bound(b) > LA.app.bound(b - 1));
  assert.ok(LA.app.colX(10) - LA.app.colX(9) > LA.app.colX(5) - LA.app.colX(4));
  assert.ok(LA.app.colX(5) - LA.app.colX(4) > LA.app.colX(4) - LA.app.colX(3));
});

console.log(`\n${n} Tests bestanden (C8 Punktefeld).`);
