/* Generator- und Prüffunktions-Tests für F9 Maßstab und Pläne (T13.1, T13.2, Abnahme F9): node apps/f9_massstab/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/measure.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes, A = LA.app;
const N = 3000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const twoDec = x => Number.isFinite(x) && Math.abs(x * 100 - Math.round(x * 100)) < 1e-9;
const CM = { cm: 1, m: 100, km: 100000 };

const scaleVerify = (t, level) => {
  const d = t.data, B = A.bb(d.want);
  assert.ok(d.orig.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y)) && d.want.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y)), 'Gitterpunkte');
  assert.ok(B.w <= 12 && B.h <= 12, 'passt ins Gitter');
  if (level === 1) assert.strictEqual(d.k, 2);
  // verschoben, andere Startecke, anderer Umlaufsinn, Zwischenpunkt auf einer Kante: weiter richtig
  const moved = d.want.map(([x, y]) => [x + 3, y + 1]).reverse(), rot = moved.slice(2).concat(moved.slice(0, 2));
  const mid = rot.slice(); mid.splice(1, 0, [(rot[0][0] + rot[1][0]) / 2, (rot[0][1] + rot[1][1]) / 2]);
  assert.ok(A.judgeScale(d.orig, d.f, rot).ok && A.judgeScale(d.orig, d.f, Number.isInteger(mid[1][0]) && Number.isInteger(mid[1][1]) ? mid : rot).ok);
  if (d.f > 1) { const one = A.scale(d.orig, d.f, 1); if (!A.samePoly(one, d.want)) assert.strictEqual(A.judgeScale(d.orig, d.f, one).errorCode, 'NUR_EINE_RICHTUNG'); }
  return t.kind;
};
const VERIFY = {
  vergroessern: scaleVerify, verkleinern: scaleVerify,
  detektiv(t) { const d = t.data, r = A.judgeScale(d.base, 2, d.shown); assert.strictEqual(r.ok ? 'ok' : r.errorCode, t.solution, 'Prüffunktion erkennt den gezeigten Fehler'); return t.solution; },
  umrechnen(t, level) {
    const p = t.data.p, r = typeof p.m === 'number' ? p.m : 0.5;
    assert.ok(Math.abs(p.plan * r - p.real * CM[p.realU]) < 1e-9, 'Plan · Maßstab = Wirklichkeit');
    assert.ok(Number.isInteger(t.solution) && twoDec(p.real) && twoDec(p.plan), 'ganze Zahlen bzw. höchstens zwei Nachkommastellen');
    if (level === 3) assert.ok([10, 100, '2:1'].includes(p.m)); else assert.ok(p.m >= 1000 && p.m <= 100000);
    if (t.data.wrongDir !== t.solution) assert.strictEqual(M.umrechnen.check(t, t.data.wrongDir).errorCode, 'MASSSTAB_UMGEKEHRT');
    for (const w of t.data.wrongUnit) assert.strictEqual(M.umrechnen.check(t, w).errorCode, 'EINHEIT');
    return t.kind + (p.plan % 3);
  },
  messen(t) { const p = t.data.p; assert.ok(p.pts.every(q => q[1] >= 8 && q[1] <= 54), 'Plan passt aufs Blatt'); assert.ok(Number.isInteger(t.solution)); assert.strictEqual(t.solution, Math.round(p.lenMm / 10 * p.m / 100)); assert.ok(Math.abs(p.lenMm / 5 - Math.round(p.lenMm / 5)) < 1e-9, 'ganze oder halbe cm'); return t.kind + p.m; },
  moebel(t) { const d = t.data; assert.ok(Object.values(d.opts).every(([a, b]) => a * 10 <= 60 && b * 10 <= 60)); const w = Object.values(d.opts).reduce((s, [a]) => s + a * 10 + 10, 8); assert.ok(w <= 150, 'passt aufs Blatt'); return t.kind + d.m; },
  forscher(t) {
    if (t.kind === 'falten') { const hm = Number(String(t.data.vars.h).replace(/\D/g, '')); let k = 0, th = 0.1; while (th < hm * 1000) { th *= 2; k++; } assert.strictEqual(t.solution, k, 'Faltungen nachgerechnet'); return 'f' + hm; }
    assert.strictEqual(t.solution, t.data.vars.k ** 2); return 'q' + t.data.vars.k;
  }
};
const LIMIT = { detektiv: 0.4, forscher: 0.45, moebel: 0.3, messen: 0.45, vergroessern: 0.3, verkleinern: 0.3 };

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
        for (const x of [t.prompt].concat(t.hints.map(h => h.text))) for (const m of x.match(/\d[\d  ]*\d|\d/g) || []) if (Number(m.replace(/\D/g, '')) >= 10000) assert.ok(/\d \d{3}/.test(m), 'Q1: ' + x);
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= (LIMIT[meta.id] || 0.30), `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 240)})`);
      const a = LA.rng.mulberry32(5), c = LA.rng.mulberry32(5);
      for (let i = 0; i < 200; i++) assert.strictEqual(mode.generate(level, lp, a).key, mode.generate(level, lp, c).key, 'nicht deterministisch');
    });
  }
}

test('Diagnose Vergrößern: richtig, nur eine Richtung, addiert statt multipliziert', () => {
  const r = A.SHAPES.rechteck;   // 3 × 2
  assert.ok(A.judgeScale(r, 2, [[0, 0], [6, 0], [6, 4], [0, 4]]).ok);
  assert.strictEqual(A.judgeScale(r, 2, [[0, 0], [6, 0], [6, 2], [0, 2]]).errorCode, 'NUR_EINE_RICHTUNG');
  assert.strictEqual(A.judgeScale(r, 2, [[0, 0], [5, 0], [5, 4], [0, 4]]).errorCode, 'ADDIERT_STATT_MULT');
  assert.strictEqual(A.judgeScale(A.scale(r, 2), 0.5, [[0, 0], [3, 0], [3, 2], [0, 2]]).ok, true, 'Verkleinern');
  assert.ok(!A.judgeScale(r, 2, [[0, 0], [6, 0], [6, 4]]).ok, 'Dreieck ist kein Rechteck');
});

console.log(n + ' Tests bestanden (f9_massstab).');
