/* Generator- und Prüffunktions-Tests für F8 Fläche und Umfang (T13.1, T13.2, Abnahme F8): node apps/f8_flaeche_umfang/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes, A = LA.app;
const N = 3000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };

/* unabhängig: Umfang = 4 · Anzahl − 2 · (Paare benachbarter Kästchen) */
function perimRef(cells) {
  const s = new Set(cells.map(c => c.join(','))); let pairs = 0;
  for (const [x, y] of cells) { if (s.has((x + 1) + ',' + y)) pairs++; if (s.has(x + ',' + (y + 1))) pairs++; }
  return 4 * cells.length - 2 * pairs;
}
const fig = t => {
  const c = t.data.cells; assert.ok(A.connected(c), 'zusammenhängend'); assert.strictEqual(A.holes(c), 0, 'ohne Loch');
  assert.strictEqual(new Set(c.map(x => x.join(','))).size, c.length, 'keine doppelten Kästchen');
  assert.strictEqual(A.perimeter(c), perimRef(c)); assert.ok(A.distinct(c), 'Diagnose eindeutig');
};
const VERIFY = {
  auslegen(t, level) { fig(t); assert.strictEqual(t.solution, t.data.cells.length); assert.strictEqual(M.auslegen.check(t, t.data.P).errorCode, 'FLAECHE_UMFANG'); return level === 4 ? t.kind + (t.solution % 3) : 'a' + t.solution % 6; },
  rand(t, level) {
    fig(t); const c = t.data.cells; assert.strictEqual(t.solution, perimRef(c));
    assert.strictEqual(M.rand.check(t, c.length).errorCode, 'FLAECHE_UMFANG'); assert.strictEqual(M.rand.check(t, A.borderCells(c)).errorCode, A.borderCells(c) === c.length ? 'FLAECHE_UMFANG' : 'RAND_KAESTCHEN'); assert.strictEqual(M.rand.check(t, t.solution + A.convexCorners(c)).errorCode, 'ECKE_DOPPELT');
    return level === 4 ? t.kind + (t.solution % 4) : 'p' + t.solution;
  },
  situation(t) { assert.strictEqual(M.situation.check(t, t.solution === 'u' ? 'f' : 'u').errorCode, 'FLAECHE_UMFANG'); return t.data.s; },
  rechteck(t) { const d = t.data; assert.strictEqual(t.solution, d.w * d.h); assert.strictEqual(M.rechteck.check(t, 2 * (d.w + d.h)).errorCode, 'FLAECHE_UMFANG'); return 'r' + d.w + 'x' + (d.h % 3); },
  gleich(t) { const d = t.data; assert.strictEqual(d.a.length, d.b.length, 'gleiche Fläche'); const pa = perimRef(d.a), pb = perimRef(d.b); assert.strictEqual(t.solution, pa > pb ? 'a' : pb > pa ? 'b' : 'g'); return t.solution; },
  wasPassiert(t) {
    const d = t.data, c = (x, y) => (x > y ? 'groesser' : x < y ? 'kleiner' : 'gleich');
    assert.strictEqual(t.solution, d.ask === 'u' ? c(perimRef(d.after), perimRef(d.before)) : c(d.after.length, d.before.length));
    if (d.op === 'eckeWeg' && d.ask === 'u') assert.strictEqual(t.solution, 'gleich', 'Ecke wegnehmen: Umfang bleibt gleich');
    return t.kind;
  },
  schaetzen(t) { assert.ok(t.choices.some(c => c.value === t.solution) && new Set(t.choices.map(c => c.value)).size === 3); return t.data.o; },
  einheit(t) { if (t.data.kind === 'f') assert.strictEqual(M.einheit.check(t, t.data.u).errorCode, 'EINHEIT_QUADRAT'); return t.kind + (t.data.vars.w % 3); },
  forscher(t) {
    if (t.kind === 'mehr') return 'mehr';
    if (t.kind === 'loch') { const c = t.data.cells; assert.ok(A.holes(c) === 1); assert.strictEqual(t.solution, perimRef(c)); return 'loch'; }
    const P = t.data.vars.p; let best = 0; for (let l = 1; l < P / 2; l++) best = Math.max(best, l * (P / 2 - l)); assert.strictEqual(t.solution, best, 'größte Fläche durch Probieren'); return 'zaun' + P;
  }
};
const LIMIT = { rand: 0.36, situation: 0.3, gleich: 0.5, wasPassiert: 0.2, forscher: 0.45, auslegen: 0.3 };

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
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= (LIMIT[meta.id] || 0.30), `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 240)})`);
      const a = LA.rng.mulberry32(5), c = LA.rng.mulberry32(5);
      for (let i = 0; i < 200; i++) assert.strictEqual(mode.generate(level, lp, a).key, mode.generate(level, lp, c).key, 'nicht deterministisch');
    });
  }
}

test('Abnahme F8: Fläche und Umfang beliebiger Polyominos (auch mit Löchern), Randweg der Ameise', () => {
  const rng = LA.rng.mulberry32(11);
  for (let i = 0; i < 3000; i++) {
    // beliebige Kästchenmengen, auch mit Löchern und nicht zusammenhängend
    const cells = []; const w = rng.int(1, 7), hh = rng.int(1, 6);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (rng.chance(0.65)) cells.push([x, y]);
    if (!cells.length) continue;
    assert.strictEqual(A.area(cells), cells.length);
    assert.strictEqual(A.perimeter(cells), perimRef(cells));
    const loops = A.boundaryLoops(cells), len = loops.reduce((s, L) => s + L.length - 1, 0);
    assert.strictEqual(len, perimRef(cells), 'Ameise läuft genau den Umfang ab');
    for (const L of loops) assert.deepStrictEqual(L[0], L[L.length - 1], 'Randweg geschlossen');
  }
  // Rahmen 5 × 5 mit 3 × 3-Loch: außen 20, Loch 12
  const ring = A.rect(5, 5).filter(([x, y]) => !(x >= 1 && x <= 3 && y >= 1 && y <= 3));
  assert.strictEqual(A.holes(ring), 1); assert.strictEqual(A.perimeter(ring), 32); assert.strictEqual(A.area(ring), 16);
  // Ecke wegnehmen: Umfang bleibt gleich; Mitte einer Seite: + 2
  const r = A.rect(4, 3);
  assert.strictEqual(A.perimeter(r.filter(c => !(c[0] === 3 && c[1] === 0))), A.perimeter(r));
  assert.strictEqual(A.perimeter(r.filter(c => !(c[0] === 1 && c[1] === 0))), A.perimeter(r) + 2);
  // Rechteck: Randkästchen 2(a+b) − 4, konvexe Ecken 4
  assert.strictEqual(A.borderCells(A.rect(5, 4)), 14); assert.strictEqual(A.convexCorners(A.rect(5, 4)), 4);
});

console.log(n + ' Tests bestanden (f8_flaeche_umfang).');
