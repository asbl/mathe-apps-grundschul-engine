/* Generator- und Prüffunktions-Tests für F7 Geodreieck-Werkstatt (T13.1, T13.2, Abnahme F7): node apps/f7_geodreieck/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/measure.js', 'components/geodreieck.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes, A = LA.app, MS = LA.Measure, GD = LA.Geodreieck;
const N = 3000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const S = (ax, ay, bx, by) => ({ a: { x: ax, y: ay }, b: { x: bx, y: by } });
const inSheet = p => p.x >= 0 && p.x <= 150 && p.y >= 0 && p.y <= 95;

const VERIFY = {
  strecke(t) { assert.ok(t.data.L >= 25 && t.data.L <= 110 && t.data.L % 5 === 0); return 'L' + t.data.L; },
  begriff(t) { assert.ok(['strecke', 'gerade', 'halbgerade'].includes(t.solution)); return t.solution; },
  senkrecht(t) { const d = t.data; assert.ok(inSheet(d.P)); assert.ok(t.kind === 'auf' ? MS.distToLine(d.P, d.gl) < 0.2 : MS.distToLine(d.P, d.gl) >= 11); return t.kind + d.gl.w % 45; },
  parallel(t) { const d = t.data; if (d.P) assert.ok(inSheet(d.P)); else assert.ok([10, 20, 30].includes(d.dist)); return t.kind + d.gl.w; },
  erkennen(t) { const d = t.data, b = MS.between(d.s1, d.s2); assert.ok(t.solution === 'senkrecht' ? Math.abs(b - 90) < 0.5 : t.solution === 'parallel' ? b < 0.5 : b > 20 && b < 71); return t.solution; },
  viereck(t) { const d = t.data; assert.ok(t.kind === 'quadrat' ? d.a === d.b : d.a !== d.b); assert.ok(30 + d.a <= 150 && 20 + d.b <= 95); return t.kind + (d.a % 20); },
  muster(t) { const d = t.data; assert.ok(d.want.every(s => inSheet(s.a) && inSheet(s.b))); assert.ok(!M.muster.check(t, { segments: d.want.slice(1) }).ok); return 'u' + d.u; },
  forscher(t) { if (t.kind === 'senk2') { assert.strictEqual(t.solution, 'a'); return 'senk2'; } const k = t.data.n; let s = 0; for (let i = 1; i < k; i++) s += i; assert.strictEqual(t.solution, s); return 'n' + k; }
};
const LIMIT = { begriff: 0.4, erkennen: 0.4, forscher: 0.7, muster: 0.3, senkrecht: 0.36 };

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

test('Diagnose: LAENGE, NULLPUNKT_GEO, NICHT_SENKRECHT, NICHT_PARALLEL, Toleranzen einstellbar', () => {
  assert.ok(A.judgeStrecke(65, { segments: [S(10, 10, 75.8, 10)] }).ok, '± 1 mm');
  assert.strictEqual(A.judgeStrecke(65, { segments: [S(10, 10, 77, 10)] }).errorCode, 'LAENGE');
  assert.strictEqual(A.judgeStrecke(35, { segments: [S(10, 10, 45 + 70, 10)] }).errorCode, 'NULLPUNKT_GEO', 'vom Rand −7 statt von 0');
  assert.strictEqual(A.judgeStrecke(25, { segments: [S(10, 10, 55, 10)] }).errorCode, 'NULLPUNKT_GEO', '7 − 2,5 cm');
  A.setSetting('toleranzMm', 2); assert.ok(A.judgeStrecke(65, { segments: [S(10, 10, 77, 10)] }).ok); A.setSetting('toleranzMm');
  const g = S(0, 50, 100, 50), P = { x: 40, y: 30 };
  assert.ok(A.judgeSenk(g, P, { segments: [S(40, 10, 40, 60)] }).ok);
  const tilt = w => { const r = (90 + w) * Math.PI / 180; return S(40 - Math.cos(r) * 30, 30 - Math.sin(r) * 30, 40 + Math.cos(r) * 30, 30 + Math.sin(r) * 30); };
  assert.ok(A.judgeSenk(g, P, { segments: [tilt(1.8)] }).ok);
  assert.strictEqual(A.judgeSenk(g, P, { segments: [tilt(3)] }).errorCode, 'NICHT_SENKRECHT', 'Abweichung > 2°');
  A.setSetting('toleranzGrad', 5); assert.ok(A.judgeSenk(g, P, { segments: [tilt(3)] }).ok); A.setSetting('toleranzGrad');
  assert.ok(!A.judgeSenk(g, P, { segments: [S(60, 10, 60, 60)] }).ok, 'nicht durch P');
  assert.ok(A.judgePar(g, null, 20, { segments: [S(10, 30, 90, 30)] }).ok);
  assert.strictEqual(A.judgePar(g, null, 20, { segments: [S(10, 30, 90, 35)] }).errorCode, 'NICHT_PARALLEL');
  assert.strictEqual(A.judgePar(g, null, 20, { segments: [S(10, 27, 90, 27)] }).errorCode, 'LAENGE');
  assert.ok(A.judgeRect(60, 30, { segments: [S(0, 0, 60, 0), S(60, 0, 60, 30), S(60, 30, 0, 30), S(0, 30, 0, 0)] }).ok);
  assert.strictEqual(A.judgeRect(60, 30, { segments: [S(0, 0, 60, 0), S(60, 0, 66, 30), S(66, 30, 6, 30), S(6, 30, 0, 0)] }).errorCode, 'NICHT_SENKRECHT', 'Parallelogramm');
  assert.strictEqual(A.judgeRect(60, 30, { segments: [S(0, 0, 63, 0), S(63, 0, 63, 30), S(63, 30, 0, 30), S(0, 30, 0, 0)] }).errorCode, 'LAENGE');
  assert.strictEqual(M.begriff.check({ solution: 'gerade' }, 'strecke').errorCode, 'BEGRIFF');
});

test('Geodreieck: Lage, Spitze, Einrasten an Kante, Mittellinie und Parallelen-Linie', () => {
  const f = GD.frame({ x: 50, y: 50, angle: 0 });
  assert.deepStrictEqual(f.ends.map(p => [Math.round(p.x), Math.round(p.y)]), [[-20, 50], [120, 50]]);
  assert.deepStrictEqual([Math.round(f.apex.x), Math.round(f.apex.y)], [50, -20], 'Spitze zeigt nach oben');
  assert.ok(GD.inside({ x: 50, y: 50, angle: 0 }, { x: 50, y: 30 }) && !GD.inside({ x: 50, y: 50, angle: 0 }, { x: 50, y: 60 }));
  const g = S(0, 60, 150, 60);
  const k = GD.snapTo({ x: 70, y: 61.5, angle: 3 }, [g], 2.5, 4); assert.strictEqual(k.line, 'kante'); assert.ok(Math.abs(k.y - 60) < 1e-9 && Math.abs(k.angle) < 1e-9);
  const m = GD.snapTo({ x: 41.5, y: 80, angle: 2 }, [S(40, 0, 40, 90)], 2.5, 4); assert.strictEqual(m.line, 'mitte'); assert.ok(Math.abs(m.x - 40) < 1e-9 && Math.abs(m.angle) < 1e-9, JSON.stringify(m));
  const p = GD.snapTo({ x: 70, y: 79, angle: 0 }, [g], 2.5, 4); assert.strictEqual(p.line, 'parallele'); assert.ok(Math.abs(p.y - 80) < 1e-9, 'Parallelen-Linie 2 cm über der Kante liegt auf g');
  assert.strictEqual(GD.snapTo({ x: 70, y: 30, angle: 20 }, [g], 2.5, 4), null, 'weit weg: kein Einrasten');
});

console.log(n + ' Tests bestanden (f7_geodreieck).');
