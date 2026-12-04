/* Generator- und Prüffunktions-Tests für B3 Rechenstrich (T13.1, T13.2): node apps/b3_rechenstrich/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/numberline.js', 'components/openline.js', 'components/placevalue.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, OL = LA.OpenLine, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const inRange = (x, max, min) => assert.ok(Number.isInteger(x) && x >= (min == null ? 0 : min) && x <= max, `Zahl ${x} außerhalb ${min == null ? 0 : min}…${max}`);

/** unabhängige Prüfung der Aufgabe einer Stufe */
function taskOk(t, level) {
  const plus = t.op === '+', ua = t.a % 10, ub = t.b % 10;
  assert.ok(plus || t.op === '−'); assert.strictEqual(t.r, plus ? t.a + t.b : t.a - t.b);
  if (level >= 9) {                                         // W-B3 Klasse 4: große Zahlen
    const top = { 9: 10000, 10: 100000, 11: 1000000 }[level], big = top / 10, u = { 9: 10, 10: 100, 11: 10000 }[level];
    inRange(t.a, top - 1, big + 1); inRange(t.r, top - 1, 1); assert.ok(t.a % u === 0 && t.b % u === 0, 'glatte Zahlen der Stufe'); assert.ok(t.a % (10 * u) !== 0);
    return t.op + (Math.floor(t.a / big) !== Math.floor(t.r / big) ? 'x' : '');
  }
  const max = level === 7 ? 999 : 99;
  inRange(t.a, max, 1); inRange(t.b, max, 1); inRange(t.r, max, level === 2 ? 0 : 1);
  const cross = plus ? ua + ub > 10 : ua < ub;
  if (level === 1) { assert.strictEqual(ub, 0); assert.ok(ua !== 0 && t.b >= 10); }
  if (level === 2) { assert.ok(t.b <= 9 && (plus ? ua + ub <= 9 : ua >= ub), 'ohne Übergang'); }
  if (level === 3) { assert.ok(t.b <= 9 && cross, 'mit Übergang'); }
  if (level === 4) { assert.ok(t.b >= 11 && ub !== 0 && (plus ? ua + ub <= 9 : ua >= ub), 'ZE ± ZE ohne Übergang'); }
  if (level === 5) { assert.ok(t.b >= 11 && cross, 'ZE ± ZE mit Übergang'); }
  if (level === 7) { assert.ok(t.a >= 100 && t.b >= 100); }
  if (level === 8) { assert.ok([8, 9].includes(ub) && t.b >= 18 && t.b <= 49, 'zweite Zahl knapp unter einem Zehner'); }
  return t.op;
}
/** unabhängige Prüfung eines Wegs: jeder Sprung stimmt, Start und Ziel passen */
function wayOk(w, start, end) {
  let c = w.start; assert.strictEqual(w.start, start);
  for (const j of w.jumps) { assert.ok(j.sign === 1 || j.sign === -1); assert.ok(j.size > 0); assert.strictEqual(c + j.sign * j.size, j.to, 'Sprung stimmt'); c = j.to; }
  assert.strictEqual(c, end, 'Weg endet am Ergebnis');
}
const lineOk = text => { text = String(text).replace(/(\d)\u202F(?=\d{3})/g, '$1'); const m = /^(\d+)((?: [+−]\d+ → \d+)+)$/.exec(text); if (!m) return null; let c = +m[1], ok = true; for (const s of m[2].trim().split(/ (?=[+−])/)) { const q = /^([+−])(\d+) → (\d+)$/.exec(s); if (c + (q[1] === '+' ? 1 : -1) * +q[2] !== +q[3]) ok = false; c = +q[3]; } return { ok, start: +m[1], end: c, jumps: m[2].trim().split(/ (?=[+−])/).length }; };

const VERIFY = {
  strahl(t, level) { const d = t.data, c = taskOk(d.t, level); wayOk(d.w, d.t.a, d.t.r); assert.strictEqual(t.wide, true); return c + d.w.jumps.length; },
  schritt(t, level, lp) {
    const d = t.data, c = taskOk(d.t, level); wayOk(d.w, d.t.a, d.t.r);
    assert.ok(d.w.jumps.length >= 1 && d.w.jumps.length <= 4);
    assert.ok(d.w.jumps.every(j => j.sign === (d.t.op === '+' ? 1 : -1)), 'alle Sprünge in Rechenrichtung');
    const sizes = d.w.jumps.map(j => j.size); for (let i = 1; i < sizes.length; i++) assert.ok(String(sizes[i]).length <= String(sizes[i - 1]).length, 'erst die großen Stellen');
    assert.deepStrictEqual(sizes, LA.app.stdSteps(d.t, 'F').map(Math.abs), 'Bögen in jedem Lernweg: Einer am Zehner geteilt');
    assert.strictEqual(d.open, lp !== 'F', 'S und Fuchs: Sprünge selbst beschriften');
    assert.ok(!M.schritt.check(t, { start: d.t.a, jumps: d.w.jumps.map(j => ({ sign: j.sign, size: j.size, to: j.to + 1 })) }).ok);
    return c + sizes.length;
  },
  meinweg(t, level) { const d = t.data, c = taskOk(d.t, level); wayOk(d.w, d.t.a, d.t.r); return c + d.t.r % 3; },
  geschickt(t, level) {
    const d = t.data, c = taskOk(d.t, level); wayOk(d.w, d.t.a, d.t.r);
    assert.strictEqual(d.w.jumps.length, 2); assert.strictEqual(d.w.jumps[0].size % 10, 0, 'erst der glatte Zehner'); assert.ok(d.w.jumps[1].size <= 2 && d.w.jumps[1].sign === -d.w.jumps[0].sign, 'dann die kleine Korrektur zurück');
    return c + d.w.jumps[1].size;
  },
  ergaenzen(t) {
    const d = t.data; inRange(d.a, 98, 11); inRange(d.z, 99, 12); assert.ok(d.z > d.a && d.s === d.z - d.a);
    wayOk(d.w, d.a, d.z); assert.strictEqual(t.solution.ans, d.s);
    assert.ok(d.w.jumps.every(j => j.sign === 1) && d.w.jumps[0].to % 10 === 0, 'erster Sprung zum nächsten Zehner');
    assert.strictEqual(d.term, t.kind === 'plus' ? `${d.a} + _ = ${d.z}` : `${d.z} − ${d.a} = _`);
    assert.ok(!M.ergaenzen.check(t, Object.assign({}, t.solution, { ans: d.z })).ok);
    return t.kind + d.s % 4;                                 // Klasse: Aufgabenart und Ergebnis
  },
  passt(t, level) {
    const d = t.data, c = taskOk(d.t, level); assert.strictEqual(d.ways.length, 3);
    const good = d.ways.map((w, i) => { try { wayOk(w, d.t.a, d.t.r); return i; } catch (e) { return -1; } }).filter(i => i >= 0);
    assert.deepStrictEqual(t.solution, good, 'richtige Wege unabhängig nachgerechnet'); assert.ok(good.length >= 1 && good.length <= 2);
    assert.strictEqual(new Set(d.ways.map(w => JSON.stringify(w))).size, 3, 'drei verschiedene Wege');
    assert.ok(!M.passt.check(t, [0, 1, 2]).ok && !M.passt.check(t, []).ok);
    return c + good.join('');
  },
  forscher(t) {
    const d = t.data, k = t.kind, v = d.vars;
    if (k === 'finde') { for (const it of d.items) { const l = lineOk(it.label); assert.ok(l, it.label); assert.strictEqual(it.ok, l.ok && l.start === d.t.a && l.end === d.t.r); } assert.strictEqual(t.solution.length, 2); assert.strictEqual(d.items.length, 4); assert.ok(t.prompt.includes('alle')); }
    if (k === 'kurz') { const ls = t.choices.map(c => Object.assign(lineOk(c.label), { v: c.value })), right = ls.filter(l => l.ok && l.end === d.t.r); assert.ok(right.length === 2); assert.strictEqual(right.sort((x, y) => x.jumps - y.jumps)[0].v, 'a'); assert.ok(right[0].jumps < right[1].jumps); }
    if (k === 'warum') { assert.strictEqual(v.a + v.b, v.a2 + v.b2); assert.strictEqual(v.a2 % 100, 0); assert.ok(t.prompt.includes('Warum')); }
    if (k === 'gleich') { assert.strictEqual(v.a + v.b, v.a2 + t.solution); assert.strictEqual(v.a2 % 100, 0); }
    if (k === 'hilf') { assert.strictEqual(v.a + v.rund - t.solution, v.a + v.b); assert.strictEqual(v.rund % 100, 0); inRange(t.solution, 3, 1); }
    if (d.t) inRange(d.t.a + d.t.b, 999, 200);
    return k;
  }
};
const COMP = { strahl: 'schritte', schritt: 'schritte', meinweg: 'wege', passt: 'wege', geschickt: 'wege', ergaenzen: 'ergaenzen', forscher: 'forschen' };
const LIMIT = { strahl: 0.52, schritt: 0.52, geschickt: 0.36, ergaenzen: 0.36, passt: 0.36 };      // Stufen mit nur einem Sprung: Klassen sind Plus und Minus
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
        if (t.answerType === 'number') { assert.ok(String(t.solution).length <= t.maxLen); assert.ok(!mode.check(t, t.solution + 1).ok); }
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= (LIMIT[meta.id] || 0.30), `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 200)})`);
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
      const r = new LA.engine.Round({ appId: 'b3', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});

test('Abnahme B3: jeder mathematisch richtige Weg wird anerkannt (30 vorgegebene Wege)', () => {
  const J = LA.app.judge, P = (start, steps) => ({ start, jumps: OL.path(start, steps) });
  const T = (op, a, b) => ({ op, a, b, r: op === '+' ? a + b : a - b });
  const good = [
    [T('+', 47, 28), [20, 8]], [T('+', 47, 28), [8, 20]], [T('+', 47, 28), [3, 20, 5]], [T('+', 47, 28), [30, -2]], [T('+', 47, 28), [28]], [T('+', 47, 28), [10, 10, 8]], [T('+', 47, 28), [3, 25]], [T('+', 47, 28), [20, 3, 5]],
    [T('+', 47, 29), [30, -1]], [T('+', 47, 29), [20, 9]], [T('+', 47, 29), [3, 26]], [T('+', 47, 29), [-1, 30]], [T('+', 36, 7), [4, 3]], [T('+', 36, 7), [7]], [T('+', 36, 7), [10, -3]],
    [T('−', 82, 29), [-30, 1]], [T('−', 82, 29), [-20, -9]], [T('−', 82, 29), [-2, -20, -7]], [T('−', 82, 29), [-9, -20]], [T('−', 82, 29), [-29]], [T('−', 82, 29), [-20, -2, -7]], [T('−', 82, 29), [1, -30]],
    [T('−', 63, 8), [-3, -5]], [T('−', 63, 8), [-10, 2]], [T('−', 63, 8), [-8]],
    [T('+', 398, 245), [2, 243]], [T('+', 398, 245), [200, 40, 5]], [T('+', 398, 245), [245]], [T('−', 643, 198), [-200, 2]], [T('−', 643, 198), [-100, -90, -8]]
  ];
  assert.strictEqual(good.length, 30);
  for (const [t, steps] of good) { const w = P(t.a, steps), j = J(t, w.start, w.jumps); assert.ok(j.ok, `anerkannt: ${t.a} ${t.op} ${t.b} mit ${steps.join(', ')}`); assert.strictEqual(j.count, steps.length); }
  // falsche Wege mit Fehlertyp
  const bad = [
    [T('+', 47, 29), P(47, [30, 1]), 'HILFSAUFG_KORREKTUR'], [T('−', 82, 29), P(82, [-30, -1]), 'HILFSAUFG_KORREKTUR'], [T('−', 82, 29), P(82, [20, 9]), 'RICHTUNG'], [T('+', 47, 28), P(47, [-20, -8]), 'RICHTUNG'],
    [T('+', 47, 28), P(47, [10, 8]), 'Z±10'], [T('+', 47, 28), P(47, [20, 9]), null], [T('+', 47, 28), P(48, [20, 7]), null], [T('+', 47, 28), { start: 47, jumps: [] }, null],
    [T('+', 47, 28), { start: 47, jumps: [{ sign: 1, size: 20, to: 68 }, { sign: 1, size: 8, to: 75 }] }, 'SPRUNG_FALSCH'], [T('+', 47, 28), { start: 47, jumps: [{ sign: 1, size: 20, to: 67 }, { sign: 1, size: 8, to: null }] }, 'SPRUNG_FALSCH']
  ];
  for (const [t, w, code] of bad) { const j = J(t, w.start, w.jumps); assert.ok(!j.ok); assert.strictEqual(j.code || null, code, `${t.a} ${t.op} ${t.b}: ${JSON.stringify(w.jumps.map(x => x.sign * x.size))}`); }
});

test('Einstellung Rechenart: nur Plus, nur Minus, beides', () => {
  for (const [r, ops] of [['plus', ['+']], ['minus', ['−']], ['beides', ['+', '−']]]) {
    LA.app.force({ rechenart: r });
    const rng = LA.rng.mulberry32(3), seen = new Set();
    for (const id of ['strahl', 'schritt', 'meinweg', 'passt', 'geschickt']) for (let i = 0; i < 200; i++) seen.add(M[id].generate(id === 'geschickt' ? 8 : 3, 'S', rng).data.t.op);
    for (let i = 0; i < 200; i++) seen.add(M.ergaenzen.generate(6, 'S', rng).kind === 'plus' ? '+' : '−');
    for (let i = 0; i < 100; i++) seen.add(M.schritt.generate(10, 'S', rng).data.t.op);
    assert.deepStrictEqual([...seen].sort(), ops.slice().sort(), r);
  }
  LA.app.force({});
});

test('Prüffunktionen: Fehlertypen in den Übungen', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(99); for (let i = 0; i < 600000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? true : r.errorCode || null), is = (op, a, b) => x => x.data.t.op === op && x.data.t.a === a && x.data.t.b === b;
  const A = (start, tos, w) => ({ start, jumps: w.jumps.map((j, i) => ({ sign: j.sign, size: j.size, to: tos[i] })) });
  let t = find('schritt', 5, 'F', is('+', 47, 28));
  assert.deepStrictEqual(t.data.w.jumps.map(j => j.sign * j.size), [20, 3, 5], 'F-Profil: Einer am Zehner geteilt');
  assert.deepStrictEqual([[67, 70, 75], [27, 70, 75], [57, 70, 75], [67, 70, 76], [67, 70, 65], [68, 70, 75]].map(x => code(M.schritt.check(t, A(47, x, t.data.w)))), [true, 'RICHTUNG', 'Z±10', 'SPRUNG_FALSCH', 'RICHTUNG', 'SPRUNG_FALSCH']);
  // S: gleiche Bögen, Sprung und Zielzahl offen – jeder richtige Weg über die drei Bögen zählt
  t = find('schritt', 5, 'S', is('+', 47, 28));
  assert.strictEqual(t.data.open, true);
  assert.deepStrictEqual(t.data.w.jumps.map(j => j.sign * j.size), [20, 3, 5]);
  const O = list => ({ start: 47, jumps: list.map(([size, to]) => ({ sign: 1, size, to })) });
  assert.deepStrictEqual([[[20, 67], [3, 70], [5, 75]], [[20, 67], [4, 71], [4, 75]], [[20, 67], [3, 70], [4, 74]], [[20, 67], [3, 70], [5, 76]], [[20, 77], [3, 80], [5, 85]], [[20, 27], [3, 30], [5, 35]], [[null, 67], [3, 70], [5, 75]]].map(x => code(M.schritt.check(t, O(x)))),
    [true, true, 'SPRUNG_FALSCH', 'SPRUNG_FALSCH', 'Z±10', 'RICHTUNG', 'SPRUNG_FALSCH']);
  assert.ok(M.schritt.check(t, O([[20, 67], [3, 70], [5, 75]])).praise.includes('47 +20 → 67'), 'Lob nennt den eigenen Weg');
  t = find('schritt', 3, 'S', is('+', 47, 8));
  assert.deepStrictEqual(t.data.w.jumps.map(j => j.sign * j.size), [3, 5], 'S: ZE + E über den Zehner mit Zwischenschritt');
  assert.ok(t.hints[0].text.includes('bis zum nächsten Zehner') && t.hints[0].text.includes('50'));
  t = find('schritt', 3, 'F', is('−', 63, 8));
  assert.deepStrictEqual(t.data.w.jumps.map(j => j.sign * j.size), [-3, -5]);
  t = find('schritt', 7, 'S', x => x.data.t.b % 100 === 0);
  assert.strictEqual(t.data.w.jumps.length, 1, 'glatte Hunderter: ein Sprung');
  t = find('geschickt', 8, 'S', is('+', 47, 29));
  const G = steps => M.geschickt.check(t, { start: 47, jumps: OL.path(47, steps) });
  assert.deepStrictEqual([code(G([30, -1])), code(G([30, 1])), code(G([20, 9])), code(G([3, 20, 6]))], [true, 'HILFSAUFG_KORREKTUR', true, true]);
  assert.deepStrictEqual([G([30, -1]).praise, G([3, 20, 6]).obs], ['Richtig und geschickt: 47 +30 → 77 −1 → 76. Nur 2 Sprünge.', ['VIELE_SPRUENGE']]);
  assert.ok(G([3, 20, 6]).praise.includes('Es geht auch mit 2 Sprüngen: 47 +30 → 77 −1 → 76'));
  t = find('ergaenzen', 6, 'S', x => x.kind === 'plus' && x.data.a === 38 && x.data.z === 75);
  const E = (steps, ans) => code(M.ergaenzen.check(t, { start: 38, jumps: OL.path(38, steps), ans }));
  assert.deepStrictEqual([E([2, 30, 5], 37), E([30, 7], 37), E([37], 37), E([2, 30, 5], 75), E([2, 30, 5], 47), E([2, 20, 5], 27), E([2, 30, 6], 38), E([2, 30, 5], 36)], [true, true, true, 'ERG_ALS_ZIEL', 'Z±10', 'Z±10', null, null]);
  t = find('passt', 5, 'S', x => x.solution.length === 1);
  const wrongIdx = [0, 1, 2].find(i => !t.solution.includes(i));
  assert.deepStrictEqual([t.solution, [wrongIdx], t.solution.concat(wrongIdx).sort()].map(a => code(M.passt.check(t, a))), [true, 'SPRUNG_FALSCH', 'SPRUNG_FALSCH']);
  t = find('forscher', 7, 'Fuchs', x => x.kind === 'gleich');
  assert.deepStrictEqual([t.solution, t.data.t.b + t.data.t.c, t.solution + 10].map(a => code(M.forscher.check(t, a))), [true, 'HILFSAUFG_KORREKTUR', 'Z±10']);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['SPRUNG_FALSCH', 'RICHTUNG', 'Z±10', 'ERG_ALS_ZIEL', 'HILFSAUFG_KORREKTUR'].includes(c));
});

test('Rechenstrich: Wege, Bogenbreiten, Beschriftung', () => {
  assert.deepStrictEqual(OL.path(47, [30, 5]), [{ sign: 1, size: 30, to: 77 }, { sign: 1, size: 5, to: 82 }]);
  assert.deepStrictEqual(OL.path(82, [-30, 1]), [{ sign: -1, size: 30, to: 52 }, { sign: 1, size: 1, to: 53 }]);
  assert.strictEqual(OL.text(47, OL.path(47, [30, -1])), '47 +30 → 77 −1 → 76');
  assert.deepStrictEqual(OL.check(47, OL.path(47, [30, 5])), { ok: true, bad: -1, end: 82, sum: 35 });
  assert.deepStrictEqual([OL.check(47, [{ sign: 1, size: 30, to: 78 }]).bad, OL.check(null, []).ok, OL.check(47, []).ok, OL.check(47, [{ sign: 1, size: null, to: 77 }]).bad], [0, false, true, 0]);
  assert.ok(OL.width(1) < OL.width(10) && OL.width(10) < OL.width(100) && OL.width(100) < 2.5 * OL.width(1), 'größerer Sprung = breiterer Bogen, aber nicht maßstäblich');
  const xs = OL.layout(OL.path(47, [30, 5]));
  assert.ok(xs[0] === 0 && xs[1] > 0 && xs[2] > xs[1] && xs[1] - xs[0] > xs[2] - xs[1]);
  const back = OL.layout(OL.path(47, [30, -1]));
  assert.ok(back[2] < back[1] && back[2] > back[0], 'Rücksprung landet zwischen den beiden letzten Punkten');
  assert.ok(OL.layout(OL.path(82, [-30]))[1] < 0, 'Minus geht nach links');
  assert.deepStrictEqual(LA.app.notes({ getState: () => ({ start: 47, jumps: [{ sign: 1, size: 30, to: 77 }, { sign: -1, size: 1, to: 76 }, { sign: 1, size: null, to: null }] }) }), ['47 + 30 = 77', '77 − 1 = 76']);
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(7, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['finde', 'gleich', 'hilf', 'kurz', 'warum']);
});

console.log(n + ' Tests bestanden (b3_rechenstrich).');
