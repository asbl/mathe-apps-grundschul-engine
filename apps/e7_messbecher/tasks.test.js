/* Generator- und Prüffunktions-Tests für E7 Messbecher (T13.1, T13.2, Abnahme E7): node apps/e7_messbecher/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/vessel.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes, A = LA.app, VS = LA.Vessel;
const N = 4000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };

/* unabhängige Breitensuche für die Umfüll-Rätsel */
function bfs(a, b, z) {
  const seen = new Set(['0,0']); let layer = [[0, 0]], d = 0;
  while (layer.length) {
    if (layer.some(([x, y]) => x === z || y === z)) return d;
    const next = [];
    for (const [x, y] of layer) {
      const t1 = Math.min(x, b - y), t2 = Math.min(y, a - x);
      for (const s of [[a, y], [x, b], [0, y], [x, 0], [x - t1, y + t1], [x + t2, y - t2]]) { const k = s.join(); if (!seen.has(k)) { seen.add(k); next.push(s); } }
    }
    layer = next; d++;
  }
  return -1;
}
const VERIFY = {
  vergleich(t) { const d = t.data; assert.strictEqual(t.solution, d.a > d.b ? 'A' : d.b > d.a ? 'B' : 'gleich'); if (t.solution !== 'gleich' && t.solution !== d.higher) assert.strictEqual(M.vergleich.check(t, d.higher).errorCode, 'FORM_STATT_INHALT'); return t.solution + (t.solution !== d.higher ? 'falle' : ''); },
  ablesen(t, level) {
    const d = t.data; assert.strictEqual(d.ml % d.sc.read, 0); assert.ok(d.ml > 0 && d.ml < d.cap);
    assert.strictEqual(t.solution, level === 2 ? d.ml / 1000 : d.ml);
    if (level === 4) assert.ok([50, 10].includes(d.sc.step)); if (level === 3) assert.strictEqual(d.sc.step, 100);
    if (d.wrongStep != null && d.wrongStep !== d.ml) assert.strictEqual(M.ablesen.check(t, d.wrongStep).errorCode, 'SKALA_HM');
    return 's' + d.sc.step + 'm' + (d.ml / d.sc.read) % 7;
  },
  abfuellen(t) { const d = t.data; assert.ok(M.abfuellen.check(t, d.ml + d.tol).ok && !M.abfuellen.check(t, d.ml + d.sc.step).ok, 'Toleranz halber Skalenschritt'); return 's' + d.sc.step + 'c' + d.cap + 'n' + d.ml / d.sc.step; },
  umwandeln(t) {
    const d = t.data;
    if (t.kind === 'l2ml') { assert.strictEqual(t.solution, d.ml); assert.strictEqual(M.umwandeln.check(t, d.ml / 10).errorCode, 'UMWANDLUNG_NULLEN'); }
    else if (t.kind === 'ml2l') assert.strictEqual(t.solution * 1000, d.ml);
    else { const val = Number(String(t.solution).replace(',', '.').replace('½', '0.5').replace('¼', '0.25').replace('¾', '0.75')); assert.ok(Math.abs(val * 1000 - d.ml) < 1e-6); assert.strictEqual(new Set(t.choices.map(c => c.value)).size, 3); }
    return t.kind + (d.ml % 1000 ? 'k' : 'g') + Math.floor(d.ml / 1000) % 3;
  },
  stuetz(t) { assert.ok(t.choices.some(c => c.value === t.solution)); assert.strictEqual(new Set(t.choices.map(c => c.value)).size, 3); assert.strictEqual(M.stuetz.check(t, t.data.wrongUnit).errorCode, 'EINHEIT'); return t.data.o; },
  sach(t) {
    const v = t.data.vars, num = x => Number(String(x).replace(/\s/g, '').replace(',', '.'));
    const sol = { glaeser: () => num(v.fl) * 1000 / num(v.gl), tassen: () => v.n * num(v.t), rest: () => num(v.fl) * 1000 - num(v.dr), flaschen: () => v.n * num(v.f), tropf: () => v.d * v.m }[t.kind]();
    assert.strictEqual(t.solution, sol); assert.ok(Number.isInteger(sol) && sol > 0);
    return t.kind;
  },
  umfuell(t) { const d = t.data; assert.strictEqual(d.path.length - 1, bfs(d.a, d.b, d.z), 'kürzester Weg (unabhängig)'); assert.ok(d.path[d.path.length - 1].includes(d.z)); assert.ok(!M.umfuell.check(t, [0, 0]).ok); return d.a + '/' + d.b + '/' + d.z; }
};
const LIMIT = { vergleich: 0.36, umwandeln: 0.45, umfuell: 0.2, stuetz: 0.2, sach: 0.3, abfuellen: 0.3 };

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

test('Abnahme E7: Füllstände plausibel – Volumen-Höhe-Tabelle je Gefäß (zylindrisch und nicht-zylindrisch)', () => {
  for (const kind of Object.keys(VS.SHAPES)) {
    const v = VS.make(kind, 1000);
    assert.strictEqual(v.table[0], 0); assert.ok(Math.abs(v.table[v.table.length - 1] - 1000) < 1e-6, 'voll = Fassungsvermögen');
    for (let i = 1; i < v.table.length; i++) assert.ok(v.table[i] > v.table[i - 1], 'streng steigend: mehr Wasser = höher');
    for (const ml of [0, 1, 50, 333, 500, 999, 1000]) assert.ok(Math.abs(VS.volumeAt(v, VS.heightFor(v, ml)) - ml) < 0.5, kind + ': Höhe ↔ Volumen umkehrbar bei ' + ml);
    // unabhängig: Volumen bis zur halben Höhe durch numerische Integration von Breite²
    let num = 0, den = 0; for (let i = 0; i < 10000; i++) { const y = (i + 0.5) / 10000, w = VS.halfAt(v.profile, y); den += w * w; if (y < 0.5) num += w * w; }
    assert.ok(Math.abs(VS.volumeAt(v, 0.5) - 1000 * num / den) < 2, kind + ': halbe Höhe');
  }
  const z = VS.make('zylinder', 1000); assert.ok(Math.abs(VS.heightFor(z, 250) - 0.25) < 1e-6, 'Zylinder: linear');
  const f = VS.make('flasche', 1000); assert.ok(VS.heightFor(f, 950) - VS.heightFor(f, 900) > VS.heightFor(f, 150) - VS.heightFor(f, 100), 'Flasche: im Hals steigt das Wasser schneller');
  const k = VS.make('kegel', 1000); assert.ok(VS.heightFor(k, 500) > 0.5, 'Trichterglas: halb voll liegt oberhalb der halben Höhe');
});

console.log(n + ' Tests bestanden (e7_messbecher).');
