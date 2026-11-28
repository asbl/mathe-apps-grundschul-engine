/* Generator- und Prüffunktions-Tests für B2 Aufgaben-Werkstatt (T13.1, T13.2): node apps/b2_aufgabenwerkstatt/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/plustable.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, PT = LA.PlusTable, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);
const ZR = { 1: 10, 2: 20, 3: 100 };
/* unabhängig: Nachbaraufgabe = ein Summand gleich, der andere um 1 anders */
const nb = (p, q) => (p[0] === q[0] && Math.abs(p[1] - q[1]) === 1) || (p[1] === q[1] && Math.abs(p[0] - q[0]) === 1);
const core = (a, b) => a === b || a + b === 10 || a === 10 || b === 10;
const sumCells = (k, max) => { const out = []; for (let r = 0; r <= max; r++) for (let c = 0; c <= max; c++) if (r + c === k) out.push(r + ':' + c); return out; };

const VERIFY = {
  doppel(t, level, lp) {
    const d = t.data;
    if (t.kind === 'doppel') { assert.strictEqual(t.solution, 2 * d.n); int(t.solution, 2, ZR[level]); assert.strictEqual(d.k * d.unit, d.n); int(d.k, 1, 10); }
    if (t.kind === 'halb') { assert.strictEqual(t.solution * 2, d.n); int(d.n, 2, ZR[level]); assert.strictEqual(d.n % 2, 0, 'Abnahme: Halbieren nur gerader Zahlen'); assert.strictEqual(d.k * d.unit, d.n); int(d.k, 2, 20); }
    if (t.kind === 'gerecht') { assert.ok(level === 2 && lp !== 'F', 'ungerade Zahlen nur in Stufe 2 und nur als „geht nicht gerecht“'); assert.strictEqual(t.solution, d.n % 2 ? 'nein' : 'ja'); assert.strictEqual(M.doppel.check(t, d.n % 2 ? 'ja' : 'nein').errorCode, d.n % 2 ? 'HALB_UNGERADE' : undefined); }
    if (level === 3) assert.ok(d.n % 10 === 0 && d.unit === 10);
    if (level === 1) assert.ok(d.n <= 10);
    return t.kind[0] + (t.kind === 'gerecht' ? d.n % 2 : d.k);
  },
  helfer(t, level, lp) {
    const d = t.data; assert.strictEqual(d.r, d.a + d.b); assert.strictEqual(t.solution, d.r); int(d.r, 2, ZR[level]);
    if (level === 2) assert.ok(d.r > 10); assert.ok(!core(d.a, d.b), 'Zielaufgabe ist keine Kernaufgabe');
    assert.strictEqual(d.cards.length, 3); assert.strictEqual(new Set(d.cards.map(c => c.join('+'))).size, 3);
    const good = d.cards.map((c, i) => (nb(c, [d.a, d.b]) ? i : -1)).filter(i => i >= 0);
    assert.deepStrictEqual(d.goodIdx, good); assert.ok(good.length >= 1 && good.length <= 2);
    for (const i of good) assert.ok(core(d.cards[i][0], d.cards[i][1]), 'Helfer ist eine Kernaufgabe');
    d.cards.forEach((c, i) => { if (!good.includes(i)) { assert.ok(!nb(c, [d.a, d.b]) && !nb([c[1], c[0]], [d.a, d.b]) && c[0] + c[1] !== d.r, 'Ablenker hilft wirklich nicht'); int(c[0] + c[1], 2, ZR[level]); } });
    assert.ok(!M.helfer.check(t, { n: d.r, helper: null }).ok, 'ohne Helferaufgabe nicht fertig');
    const bad = d.cards.findIndex((c, i) => !good.includes(i)); assert.ok(!M.helfer.check(t, { n: d.r, helper: bad }).ok);
    const hc = d.cards[good[0]], hs = hc[0] + hc[1]; assert.strictEqual(Math.abs(hs - d.r), 1);
    assert.strictEqual(M.helfer.check(t, { n: 2 * hs - d.r, helper: good[0] }).errorCode, 'NACHBAR_RICHTUNG');
    return 'r' + d.r;
  },
  leiter(t, level, lp) {
    const d = t.data, b = d.base, f = (x, y) => (d.op === '+' ? x + y : x - y);
    assert.strictEqual(f(b[0], b[1]), b[2]); int(b[0], 1, 9); int(b[1], 1, 8); int(b[2], 1, 9);
    assert.ok(d.rows.length >= 1 && d.rows.length <= 3);
    for (const r of d.rows) { assert.strictEqual(f(r[0], r[1]), r[2]); int(r[0], 1, ZR[level]); int(r[2], 1, ZR[level]); assert.ok((r[1] === b[1] && r[0] % 10 === b[0] % 10 && r[2] % 10 === b[2] % 10) || (r[0] === 10 * b[0] && r[1] === 10 * b[1] && r[2] === 10 * b[2]), 'Analogie zur kleinen Aufgabe'); }
    if (lp === 'F') assert.strictEqual(d.op, '+');
    assert.deepStrictEqual(t.solution, d.rows.map(r => [r[2]]));
    assert.strictEqual(M.leiter.check(t, d.rows.map((r, i) => [i ? r[2] : r[2] + 1])).errorCode, 'ANALOGIE_NICHT');
    return d.op + b[2];
  },
  tafel(t, level) {
    const d = t.data; int(d.a, 0, 10); int(d.b, 0, 10); assert.strictEqual(d.s, d.a + d.b); assert.strictEqual(t.solution, d.a + ':' + d.b);
    if (level === 1) { assert.ok(core(d.a, d.b), 'Stufe 1: Kernaufgaben zuerst'); assert.deepStrictEqual(d.shown, []); }
    else { assert.ok(!core(d.a, d.b)); assert.ok(d.shown.every(k => { const x = PT.parse(k); return core(x.r, x.c); }) && d.shown.length === LA.app.coreKeys(10).length && !d.shown.includes(t.solution)); }
    assert.ok(!M.tafel.check(t, d.b + ':' + (d.a + 1)).ok && !M.tafel.check(t, null).ok);
    return 'z' + d.a;      // nach Zeilen (unter den Kernaufgaben haben alle Zehnerfreunde das Ergebnis 10)
  },
  muster(t, level, lp) {
    const d = t.data, v = d.vars; assert.strictEqual(d.max, level === 1 ? 5 : 10);
    if (t.kind === 'ergebnis') { assert.deepStrictEqual(d.cells, sumCells(v.k, d.max)); assert.ok(d.cells.length >= 3); assert.strictEqual(v.lo + v.hi, v.k); assert.ok(v.hi <= d.max); }
    if (t.kind === 'doppel') assert.deepStrictEqual(d.cells, Array.from({ length: d.max + 1 }, (_, i) => i + ':' + i));
    if (t.kind === 'nachbar') { assert.ok(lp !== 'F'); assert.ok(d.cells.length >= 2 && d.cells.every(k => { const x = PT.parse(k); return nb([x.r, x.c], [v.a, v.b]) && x.r >= 0 && x.c >= 0 && x.r <= d.max && x.c <= d.max; })); let c = 0; for (let r = 0; r <= d.max; r++) for (let q = 0; q <= d.max; q++) if (nb([r, q], [v.a, v.b])) c++; assert.strictEqual(d.cells.length, c); }
    assert.deepStrictEqual(t.solution, PT.sort(d.cells));
    assert.ok(!M.muster.check(t, d.cells.slice(1)).ok);
    return t.kind[0] + (t.kind === 'ergebnis' ? v.k : '');
  },
  leuchtturm(t, level, lp) {
    const d = t.data; assert.strictEqual(d.z, ZR[level]); assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards.map(c => c.join('+'))).size, 6);
    for (const c of d.cards) { int(c[0], 1, 99); int(c[1], 1, 99); if (level === 3) assert.ok(c[0] % 10 === 0 && c[1] % 10 === 0); }
    const sol = d.cards.map((c, i) => (c[0] + c[1] === d.z ? i : -1)).filter(i => i >= 0);
    assert.deepStrictEqual(t.solution, sol); assert.ok(sol.length >= 2 && sol.length <= 4, 'zwei bis vier Leuchttürme');
    assert.ok(!M.leuchtturm.check(t, sol.slice(1)).ok && !M.leuchtturm.check(t, [0, 1, 2, 3, 4, 5]).ok);
    return 'g' + sol.join('');
  },
  netz(t) {
    const d = t.data, k = t.kind, v = d.vars;
    if (k === 'finde') { assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards.map(c => c.join('+'))).size, 6); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (nb(c, [d.a, d.b]) ? i : -1)).filter(i => i >= 0)); assert.ok(t.solution.length >= 2); assert.ok(t.prompt.includes('Finde alle')); for (const c of d.cards) { int(c[0], 0, 10); int(c[1], 0, 10); } }
    if (k === 'zahl') { let c = 0; for (let r = 0; r <= 10; r++) for (let q = 0; q <= 10; q++) if (nb([r, q], [d.a, d.b])) c++; assert.strictEqual(t.solution, c); int(c, 2, 4); }
    if (k === 'warum') { assert.strictEqual(t.solution, 'a'); assert.strictEqual(v.c, v.b + 1); assert.ok(t.prompt.includes('Warum')); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3); }
    if (k === 'diag') { assert.strictEqual(t.solution, sumCells(d.k, 10).length); assert.strictEqual(v.lo + v.hi, d.k); assert.ok(v.hi <= 10 && v.lo >= 0); }
    if (k === 'weg') { assert.strictEqual(t.solution, Math.abs(d.a - d.c) + Math.abs(d.b - d.d)); assert.ok(t.solution >= 2); }
    return k;
  }
};
const COMP = { doppel: 'doppel', helfer: 'ableiten', leiter: 'analogie', tafel: 'tafel', muster: 'tafel', leuchtturm: 'tafel', netz: 'forschen' };
/* Klassen mit von Natur aus wenigen Werten: begründete Grenzen */
const LIMIT = { 'muster': 0.36 /* drei bis vier Arten, „Verdopplungen“ ist eine einzige Aufgabe je Stufe */, 'leiter': 0.32 };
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
        for (const x of texts) {
          assert.ok(typeof x === 'string' && x.length > 0 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`);
          for (const m of x.match(/\d+ [+−] \d+ = \d+(?! \+)/g) || []) { const q = /(\d+) ([+−]) (\d+) = (\d+)/.exec(m); assert.strictEqual(q[2] === '+' ? +q[1] + +q[3] : +q[1] - +q[3], +q[4], 'Rechnung im Text: ' + x); }
        }
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
        if (mode.brief) assert.ok(String(mode.brief(sol, t)).length > 0);
        if (t.answerType === 'number') { assert.ok(String(t.solution).length <= t.maxLen); assert.ok(!mode.check(t, t.solution + 1).ok); }
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= (LIMIT[meta.id] || 0.30), `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 240)})`);
      pools[meta.id + level + lp] = keys.size;
      const a = LA.rng.mulberry32(5), c = LA.rng.mulberry32(5);
      for (let i = 0; i < 300; i++) assert.strictEqual(mode.generate(level, lp, a).key, mode.generate(level, lp, c).key, 'nicht deterministisch');
    });
  }
}

test('Runden: keine Wiederholung derselben Aufgabe, solange der Vorrat reicht', () => {
  for (const meta of manifest.modes.filter(m => !m.free)) for (const level of meta.levels) for (const [lp, size] of [['F', 5], ['S', 8], ['Fuchs', 6]]) {
    if (!meta.profiles.includes(lp)) continue;
    for (let seed = 1; seed <= 100; seed++) {
      const r = new LA.engine.Round({ appId: 'b2', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});

test('Abnahme B2: 1+1-Tafel bis 10 + 10 vollständig und korrekt', () => {
  let cnt = 0;
  for (let k = 0; k <= 20; k++) { const cells = PT.cellsFor(k); assert.deepStrictEqual(cells, sumCells(k, 10)); cnt += cells.length; for (const key of cells) { const x = PT.parse(key); assert.strictEqual(x.r + x.c, k); } }
  assert.strictEqual(cnt, 121, 'alle 121 Aufgaben von 0 + 0 bis 10 + 10, jede genau einmal');
  assert.deepStrictEqual([PT.core(5, 5), PT.core(6, 4), PT.core(10, 3), PT.core(3, 10), PT.core(6, 7), PT.core(0, 0)], ['doppel', 'freund', 'zehn', 'zehn', null, 'doppel']);
  assert.deepStrictEqual([PT.neighbours('5:5').sort(), PT.neighbours('0:0').sort(), PT.neighbours('10:4').length, PT.mirror('6:7')], [['4:5', '5:4', '5:6', '6:5'], ['0:1', '1:0'], 3, '7:6']);
  assert.strictEqual(LA.app.coreKeys(10).length, 11 + 10 + 20 - 2, 'Verdopplungen, Zehnerfreunde, Aufgaben mit 10 (ohne doppelt Gezählte)');
});

test('Prüffunktionen: Fehlertypen', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(77); for (let i = 0; i < 400000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? true : r.errorCode || null);
  let t = find('doppel', 2, 'S', x => x.kind === 'doppel' && x.data.n === 7);
  assert.deepStrictEqual([14, 7, 8, 9, 15, 13, 24, 5].map(a => code(M.doppel.check(t, a))), [true, 'DOPPEL_FALSCH', 'DOPPEL_FALSCH', 'DOPPEL_FALSCH', 'DOPPEL_FALSCH', 'DOPPEL_FALSCH', 'Z±10', null]);
  t = find('doppel', 2, 'S', x => x.kind === 'halb' && x.data.n === 16);
  assert.deepStrictEqual([8, 32, 16, 9, 18, 3].map(a => code(M.doppel.check(t, a))), [true, 'DOPPEL_FALSCH', 'DOPPEL_FALSCH', 'DOPPEL_FALSCH', 'Z±10', null]);
  t = find('doppel', 3, 'S', x => x.kind === 'halb' && x.data.n === 80);
  assert.deepStrictEqual([40, 160, 50, 41].map(a => code(M.doppel.check(t, a))), [true, 'DOPPEL_FALSCH', 'DOPPEL_FALSCH', 'Z±1']);
  t = find('doppel', 2, 'S', x => x.kind === 'gerecht' && x.data.n === 7);
  assert.deepStrictEqual([code(M.doppel.check(t, 'nein')), code(M.doppel.check(t, 'ja')), t.hints[1].text], [true, 'HALB_UNGERADE', '7 = 3 + 3 + 1. Eins bleibt übrig. Das geht nicht gerecht.']);
  t = find('helfer', 2, 'S', x => x.data.a === 7 && x.data.b === 8 && x.data.goodIdx.length === 2);
  const i7 = t.data.cards.findIndex(c => c[0] === 7 && c[1] === 7), i8 = t.data.cards.findIndex(c => c[0] === 8 && c[1] === 8);
  assert.ok(i7 >= 0 && i8 >= 0, '7 + 7 und 8 + 8 helfen bei 7 + 8');
  assert.deepStrictEqual([{ n: 15, helper: i7 }, { n: 15, helper: i8 }, { n: 13, helper: i7 }, { n: 17, helper: i8 }, { n: 16, helper: i8 }, { n: 15, helper: null }, 15].map(a => code(M.helfer.check(t, a))), [true, true, 'NACHBAR_RICHTUNG', 'NACHBAR_RICHTUNG', 'Z±1', null, null]);
  assert.deepStrictEqual([M.helfer.check(t, { n: 15, helper: i7 }).praise, M.helfer.check(t, { n: 15, helper: i8 }).praise], ['Richtig. 7 + 7 = 14, und 1 mehr sind 15.', 'Richtig. 8 + 8 = 16, und 1 weniger sind 15.']);
  t = find('leiter', 3, 'S', x => x.data.op === '+' && x.data.base[0] === 3 && x.data.base[1] === 4);
  assert.deepStrictEqual([t.data.rows, code(M.leiter.check(t, [[17], [70]])), code(M.leiter.check(t, [[27], [70]])), code(M.leiter.check(t, [[17], [7]])), code(M.leiter.check(t, [[18], [70]])), code(M.leiter.check(t, [[17], [80]]))], [[[13, 4, 17], [30, 40, 70]], true, 'Z±10', 'ANALOGIE_NICHT', 'ANALOGIE_NICHT', 'ANALOGIE_NICHT']);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['DOPPEL_FALSCH', 'HALB_UNGERADE', 'NACHBAR_RICHTUNG', 'ANALOGIE_NICHT', 'Z±1', 'Z±10'].includes(c));
});

test('Nachbar-Memory: jede Karte hat im Satz genau eine Nachbaraufgabe', () => {
  for (const set of LA.app.SETS) {
    const cards = set.flat(); assert.strictEqual(cards.length, 12); assert.strictEqual(new Set(cards.map(c => c.join('+'))).size, 12);
    for (const pair of set) assert.ok(nb(pair[0], pair[1]) && LA.app.isPair(pair[0], pair[1]));
    for (const c of cards) assert.strictEqual(cards.filter(q => nb(c, q)).length, 1, 'eindeutiger Partner für ' + c.join(' + '));
  }
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.netz.generate(2, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['diag', 'finde', 'warum', 'weg', 'zahl']);
});

console.log(n + ' Tests bestanden (b2_aufgabenwerkstatt).');
