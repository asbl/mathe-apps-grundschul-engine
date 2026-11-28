/* Generator- und Prüffunktions-Tests für A2 Rechenrahmen bis 20 (T13.1, T13.2): node apps/a2_rechenrahmen20/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/abacus.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, AB = LA.Abacus, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const zr = id => manifest.levels.find(l => l.id === id).zr;
const inRange = (x, max, min) => assert.ok(Number.isInteger(x) && x >= (min == null ? 0 : min) && x <= max, `Zahl ${x} außerhalb ${min == null ? 0 : min}…${max}`);
/* unabhängige Zweitberechnungen */
const crossing = (a, b, op) => (op === '+' ? a < 10 && a + b > 10 : a > 10 && a - b < 10);
const frame = k => [Math.min(k, 10), Math.max(0, k - 10)];                 // übliche Darstellung im Zwanziger-Rahmen
const minGrips = (a, b) => (frame(a)[0] !== frame(b)[0] ? 1 : 0) + (frame(a)[1] !== frame(b)[1] ? 1 : 0);
const ans = rows => ({ rows, other: rows.map(k => 10 - k), grips: 1, log: [] });

function pm(t, level, wantCross) {
  const { a, b, op, s } = t.data;
  inRange(a, 20, 1); inRange(b, 20, 1);
  const want = op === '+' ? a + b : a - b;
  assert.strictEqual(s, want); inRange(want, 20, 0);
  if (wantCross != null) assert.strictEqual(crossing(a, b, op), wantCross, `${a} ${op} ${b}: Zehnerübergang passt nicht zur Stufe ${level}`);
  assert.strictEqual(t.data.cross, crossing(a, b, op));
  if (t.data.cross) { const d = op === '+' ? 10 - a : a - 10; assert.deepStrictEqual([t.data.d, t.data.rest], [d, b - d]); assert.ok(d >= 1 && b - d >= 1); }
  return op + want;
}
const VERIFY = {
  stelle(t, level) {
    const d = t.data; inRange(d.n, zr(level), 1); assert.strictEqual(d.rows, level === 1 ? 1 : 2); assert.strictEqual(t.solution, d.n);
    assert.strictEqual(d.ideal, d.n > 10 ? 2 : 1, 'Idealgriffe: bis 10 ein Griff, darüber zwei');
    assert.ok(!M.stelle.check(t, ans(d.rows === 1 ? [10 - d.n] : frame(20 - d.n))).ok || d.n * 2 === d.rows * 10);
    return d.n;
  },
  wieviele(t, level, lp) {
    const d = t.data; inRange(d.n, zr(level), 1); assert.strictEqual(t.solution, d.n);
    if (lp === 'F') assert.ok(!d.flash, 'kein Blitzblick im F-Profil');
    return d.n;
  },
  plusminus(t, level) { const c = pm(t, level, level === 4); assert.strictEqual(t.solution, t.data.s); assert.strictEqual(t.data.ideal, minGrips(t.data.a, t.data.s)); assert.strictEqual(t.data.ideal, level === 4 ? 2 : 1); return c; },
  sagmir(t, level) {
    const c = pm(t, level, level === 4), d = t.data, from = frame(d.a);
    assert.strictEqual(t.choices.length, 3, 'drei Anweisungen: ' + t.key);
    assert.strictEqual(new Set(t.choices.map(x => x.label)).size, 3);
    assert.strictEqual(t.choices.filter(x => x.value === 'ok').length, 1);
    for (const ch of t.choices) {
      const rows = from.slice(); for (const st of ch.steps) { inRange(st.to, 10, 0); rows[st.row] = st.to; }
      assert.strictEqual(rows[0] + rows[1], ch.total);
      const good = ch.total === d.s && rows[0] === frame(d.s)[0];
      assert.strictEqual(ch.value === 'ok', good, `Anweisung „${ch.label}“ falsch eingestuft (${t.key})`);
      if (ch.value === 'rod') assert.ok(ch.total === d.s && rows[0] !== frame(d.s)[0], 'Summe stimmt, aber Stange nicht voll/leer');
      if (ch.value === 'op') assert.strictEqual(ch.total, d.op === '+' ? d.a - d.b : d.a + d.b);
    }
    return c;
  },
  augenzu(t, level) { const c = pm(t, level, level === 5 ? null : level === 4); assert.strictEqual(t.data.p4, level === 5); return c; },
  doppelt(t) { const d = t.data; inRange(d.n, 10, 1); assert.strictEqual(d.m, d.fast ? d.n + 1 : d.n); assert.strictEqual(t.solution, d.n + d.m); inRange(t.solution, 20, 2); return t.kind + (t.solution > 10 ? 'g' : 'k') + (d.n % 3); },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'griffe') { inRange(d.n, 20, 1); assert.strictEqual(t.solution, minGrips(0, d.n)); assert.deepStrictEqual(t.choices.map(c => c.value), [1, 2, 3]); }
    if (k === 'ein') { assert.deepStrictEqual(t.solution, d.nums.filter(x => x <= 10)); assert.ok(t.solution.length >= 1 && t.solution.length < d.nums.length, 'Auswahl enthält Zahlen mit 1 und mit 2 Griffen'); assert.ok(d.nums.every(x => x >= 1 && x <= 20)); }
    if (k === 'warum') { inRange(d.n, 19, 11); assert.strictEqual(t.choices.filter(c => c.value === 'a').length, 1); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3); }
    if (k === 'von') { inRange(d.a, 20, 0); inRange(d.b, 20, 1); assert.notStrictEqual(d.a, d.b); assert.strictEqual(t.solution, minGrips(d.a, d.b)); assert.ok(t.solution >= 1 && t.solution <= 2); assert.deepStrictEqual(d.start, frame(d.a)); }
    if (k === 'gleich') { inRange(d.n, 20, 2); assert.strictEqual(d.n % 2, 0); assert.ok(!M.forscher.check(t, ans(frame(d.n))).ok || d.n === 20, 'übliche Darstellung gilt nicht (außer 20)'); assert.ok(M.forscher.check(t, ans([d.n / 2, d.n / 2])).ok); }
    return k;
  }
};
const COMP = { stelle: 'einstellen20', wieviele: 'ablesen20', plusminus: 'rechnen20', sagmir: 'rechnen20', augenzu: 'vorstellung20', doppelt: 'rechnen20', forscher: 'forschen' };
const pools = {};

for (const meta of manifest.modes.filter(m => !m.free)) {
  const mode = M[meta.id];
  for (const level of meta.levels) for (const lp of meta.profiles) {
    test(`Generator ${meta.id} · Stufe ${level} · Profil ${lp}: ${N} Aufgaben`, () => {
      const rng = LA.rng.mulberry32(level * 131 + lp.length * 7 + meta.id.length);
      const classes = {}, keys = new Set();
      for (let i = 0; i < N; i++) {
        const t = mode.generate(level, lp, rng);
        const cls = VERIFY[meta.id](t, level, lp);
        classes[cls] = (classes[cls] || 0) + 1; keys.add(t.key);
        assert.strictEqual(t.meta.competence, COMP[meta.id]);
        const sol = mode.solve(t), r = mode.check(t, sol);
        assert.ok(r.ok, 'check lehnt die Musterlösung ab: ' + t.key);
        const texts = [t.prompt, mode.label(t), r.praise || mode.praise(t)].concat(t.hints.map(h => h.text), (t.choices || []).map(c => c.label));
        for (const x of texts) assert.ok(typeof x === 'string' && x.length > 1 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`);
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
        if (mode.brief) assert.ok(String(mode.brief(sol, t)).length > 0);
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= 0.30, `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 200)})`);
      pools[meta.id + level + lp] = keys.size;
      const a = LA.rng.mulberry32(5), c = LA.rng.mulberry32(5);
      for (let i = 0; i < 300; i++) assert.strictEqual(mode.generate(level, lp, a).key, mode.generate(level, lp, c).key, 'nicht deterministisch');
    });
  }
}

test('Runden: keine Wiederholung derselben Aufgabe, solange der Vorrat reicht; Tauschaufgaben nicht direkt hintereinander', () => {
  for (const meta of manifest.modes.filter(m => !m.free)) for (const level of meta.levels) for (const [lp, size] of [['F', 5], ['S', 8], ['Fuchs', 6]]) {
    if (!meta.profiles.includes(lp)) continue;
    for (let seed = 1; seed <= 150; seed++) {
      const r = new LA.engine.Round({ appId: 'a2', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, prev = null, i = 0;
      while ((t = r.next())) {
        if (!t.rep && prev && t.swapKey) assert.notStrictEqual(prev.key, t.swapKey, 'Tauschaufgabe direkt hintereinander');
        keys.push(t.key); prev = t;
        if (!t.rep && i++ % 4 === 1) r.help();
        r.submit(M[meta.id].solve(t));
      }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
      assert.strictEqual(r.summary().total, size);
    }
  }
});

test('Prüffunktionen: Fehlertypen und Beobachtungen', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(99); for (let i = 0; i < 300000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? true : r.errorCode || null);
  const A = (rows, grips) => ({ rows, other: rows.map(k => 10 - k), grips: grips == null ? 1 : grips, log: [] });
  // Stelle ein
  let t = find('stelle', 2, 'S', x => x.data.n === 13);
  let r = M.stelle.check(t, A([10, 3], 2));
  assert.deepStrictEqual([code(r), r.obs, r.ideal], [true, [], true]); assert.ok(r.praise.includes('zwei Griffen'));
  r = M.stelle.check(t, A([10, 3], 4)); assert.deepStrictEqual([r.obs, r.ideal], [[], false]); assert.ok(r.praise.includes('weniger Griffen'));
  assert.deepStrictEqual(M.stelle.check(t, A([10, 3], 5)).obs, ['GRIFF_EINZEL'], '≥ 3 Griffe mehr als ideal');
  r = M.stelle.check(t, A([7, 6], 2)); assert.deepStrictEqual([code(r), r.obs], [true, ['UEBERGANG_FEHLT']]); assert.ok(r.praise.includes('erst die obere Stange voll'));
  assert.strictEqual(code(M.stelle.check(t, A([7, 0], 1))), 'RICHTUNG', '7 eingestellt, 13 bleiben auf der anderen Seite');
  assert.deepStrictEqual([[10, 2], [10, 4], [5, 0]].map(x => code(M.stelle.check(t, A(x)))), ['Z±1', 'Z±1', null]);
  t = find('stelle', 1, 'F', x => x.data.n === 7);
  assert.ok(M.stelle.check(t, A([7], 1)).praise.includes('mit einem Griff'));
  assert.deepStrictEqual([code(M.stelle.check(t, A([3], 1))), code(M.stelle.check(t, A([8], 1)))], ['RICHTUNG', 'Z±1']);
  assert.deepStrictEqual(M.stelle.check(t, A([7], 7)).obs, ['GRIFF_EINZEL']);
  // Wie viele?
  t = find('wieviele', 2, 'S', x => x.data.n === 13);
  assert.deepStrictEqual([13, 7, 12, 14, 3].map(a => code(M.wieviele.check(t, a))), [true, 'RICHTUNG', 'Z±1', 'Z±1', null]);
  // Plus und Minus
  t = find('plusminus', 4, 'S', x => x.key === '6+7');
  r = M.plusminus.check(t, A([10, 3], 2)); assert.deepStrictEqual([code(r), r.obs], [true, []]); assert.ok(r.praise.includes('6 + 4 + 3 = 13'));
  r = M.plusminus.check(t, A([6, 7], 1)); assert.deepStrictEqual([code(r), r.obs], [true, ['UEBERGANG_FEHLT']], 'Zehner nicht gefüllt');
  assert.deepStrictEqual([[10, 2], [1, 0], [10, 5]].map(x => code(M.plusminus.check(t, A(x)))), ['Z±1', 'MINUS_PLUS', null]);
  t = find('plusminus', 4, 'S', x => x.key === '13−5');
  assert.deepStrictEqual([code(M.plusminus.check(t, A([8, 0], 2))), M.plusminus.check(t, A([5, 3], 1)).obs, code(M.plusminus.check(t, A([10, 8])))], [true, ['UEBERGANG_FEHLT'], 'MINUS_PLUS']);
  // Sag mir, was ich tun soll
  t = find('sagmir', 4, 'S', x => x.data.a === 8 && x.data.b === 5 && x.data.op === '+');
  assert.deepStrictEqual(t.choices.map(c => c.label).sort(), ['Alle 5 unten dazu.', 'Erst 2 oben dazu, dann 3 unten dazu.', 'Erst 2 oben dazu, dann 4 unten dazu.']);
  assert.deepStrictEqual(['ok', 'rod', 'sum'].map(v => code(M.sagmir.check(t, v))), [true, 'UEBERGANG_FEHLT', 'Z±1']);
  t = find('sagmir', 4, 'S', x => x.data.a === 13 && x.data.b === 5 && x.data.op === '−');
  assert.ok(t.choices.some(c => c.label === 'Erst 3 unten weg, dann 2 oben weg.' && c.value === 'ok'));
  t = find('sagmir', 3, 'S', x => x.data.a === 14 && x.data.b === 3 && x.data.op === '+');
  assert.ok(t.choices.some(c => c.label === 'Schiebe 3 unten dazu.' && c.value === 'ok') && t.choices.some(c => c.value === 'op'));
  assert.strictEqual(code(M.sagmir.check(t, 'op')), 'MINUS_PLUS');
  // Augen zu, Doppelt
  t = find('augenzu', 4, 'S', x => x.data.a === 8 && x.data.b === 5 && x.data.op === '+');
  assert.deepStrictEqual([13, 3, 12, 20].map(a => code(M.augenzu.check(t, a))), [true, 'MINUS_PLUS', 'Z±1', null]);
  t = find('doppelt', 2, 'S', x => x.kind === 'fast' && x.data.n === 6);
  assert.deepStrictEqual([13, 12, 14, 6].map(a => code(M.doppelt.check(t, a))), [true, 'Z±1', 'Z±1', null]);
  // Forscher
  t = find('forscher', 2, 'Fuchs', x => x.kind === 'von' && x.data.a === 8 && x.data.b === 13);
  assert.strictEqual(t.solution, 2);
  t = find('forscher', 2, 'Fuchs', x => x.kind === 'von' && x.data.a === 12 && x.data.b === 15);
  assert.strictEqual(t.solution, 1);
  t = find('forscher', 2, 'Fuchs', x => x.kind === 'gleich' && x.data.n === 12);
  assert.deepStrictEqual([[6, 6], [10, 2], [6, 5], [5, 5]].map(x => code(M.forscher.check(t, A(x)))), [true, null, 'Z±1', null]);
});

test('Rechenrahmen: übliche Darstellung, Idealgriffe (50 Fälle), Geometrie', () => {
  assert.deepStrictEqual(AB.canonical(13, 2), [10, 3]); assert.deepStrictEqual(AB.canonical(7, 2), [7, 0]); assert.deepStrictEqual(AB.canonical(20, 2), [10, 10]); assert.deepStrictEqual(AB.canonical(7, 1), [7]);
  assert.deepStrictEqual(AB.canonical(47, 10), [10, 10, 10, 10, 7, 0, 0, 0, 0, 0]);
  assert.ok(AB.isCanonical([10, 3]) && !AB.isCanonical([7, 6]) && AB.isCanonical([0, 0]) && !AB.isCanonical([0, 1]));
  for (let k = 1; k <= 20; k++) assert.strictEqual(AB.gripsFor(k, 2), k <= 10 ? 1 : 2, 'Idealgriffe für ' + k);
  assert.strictEqual(AB.gripsFor(8, 2), 1); assert.strictEqual(AB.gripsFor(13, 2), 2); assert.strictEqual(AB.gripsFor(19, 2), 2);
  const rng = LA.rng.mulberry32(7);
  for (let i = 0; i < 50; i++) { const a = rng.int(0, 20), b = rng.int(0, 20); assert.strictEqual(AB.idealGrips(AB.canonical(a, 2), AB.canonical(b, 2)), minGrips(a, b), a + ' → ' + b); }
  assert.strictEqual(AB.idealGrips([7, 6], [10, 3]), 2);
  const G = AB.GEOM;
  assert.ok(G.GAP >= 2 * G.D, 'deutliche Lücke zwischen geschobenen und nicht geschobenen Kugeln');
  assert.strictEqual(G.W, 2 * G.PADX + 10 * G.D + G.GAP, 'zehn Kugeln und die Lücke passen genau auf die Stange (Kugeln überlappen nie)');
});

console.log(n + ' Tests bestanden (a2_rechenrahmen20).');
