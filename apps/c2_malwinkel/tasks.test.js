/* Generator- und Prüffunktions-Tests für C2 Punktefeld mit Malwinkel (T13.1, T13.2): node apps/c2_malwinkel/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/dotfield.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, DF = LA.DotField, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const inRange = (x, max, min) => assert.ok(Number.isInteger(x) && x >= (min == null ? 0 : min) && x <= max, `Zahl ${x} außerhalb ${min == null ? 0 : min}…${max}`);
/* unabhängige Angabe: Faktoren der Reihen je Stufe */
const ROWS = { 1: [2, 5, 10], 3: [4, 8], 4: [3, 6], 5: [9, 7] };
const onLevel = (r, c, level) => {
  inRange(r, 10, 1); inRange(c, 10, 1);
  if (ROWS[level]) assert.ok(ROWS[level].includes(r) || ROWS[level].includes(c), `Stufe ${level}: ${r} · ${c} gehört zu einer Reihe der Stufe`);
  if (level === 2) assert.strictEqual(r, c, 'Quadrataufgabe');
};
const eqOk = s => { const m = /(\d+) · (\d+) = (\d+)/.exec(s); return m ? +m[1] * +m[2] === +m[3] : null; };

const VERIFY = {
  zeige(t, level) { const d = t.data; onLevel(d.r, d.c, level); assert.deepStrictEqual(t.solution, { r: d.r, c: d.c }); assert.ok(t.prompt.includes(d.r + ' · ' + d.c)); assert.ok(!M.zeige.check(t, { r: 1, c: 1 }).ok || (d.r === 1 && d.c === 1)); return 'r' + d.r; },
  siehst(t, level, lp) {
    const d = t.data, v = d.vars;
    if (level === 7) { assert.strictEqual(d.unit, 10); inRange(d.r, 9, 2); inRange(d.c, 9, 2); assert.strictEqual(v.cu, d.c * 10); } else { onLevel(d.r, d.c, level); assert.strictEqual(d.unit, 1); }
    assert.deepStrictEqual(t.solution, [d.r, v.cu, d.r * v.cu]); if (lp === 'F' || level === 7) assert.strictEqual(t.kind, 'bild');
    return t.kind + d.r;                                     // Klasse: Art und Zahl der Reihen
  },
  kern(t, level) {
    const d = t.data; inRange(d.c, 9, 2); assert.ok([3, 4, 6, 7, 8, 9].includes(d.r)); if (ROWS[level]) assert.ok(ROWS[level].includes(d.r));
    const core = l => { const m = /^(\d+) · (\d+)$/.exec(l); return { k: +m[1], c: +m[2] }; };
    const inside = t.choices.filter(ch => { const x = core(ch.label); return [1, 2, 5, 10].includes(x.k) && x.k <= d.r && x.c === d.c; });
    assert.deepStrictEqual(inside.map(ch => ch.value), ['a'], 'genau eine Kernaufgabe liegt ganz im Feld'); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3);
    assert.strictEqual(d.vars.kp + d.vars.rest * d.c, d.r * d.c);
    return 'r' + d.r + t.choices.findIndex(c => c.value === 'a') % 2;
  },
  zerlegen(t, level) {
    const d = t.data, s = t.solution; inRange(d.c, 10, 2); inRange(d.r, 9, 3); if (ROWS[level]) assert.ok(ROWS[level].includes(d.r));
    const [a, pa, b, pb, total] = s.vals; assert.strictEqual(a + b, d.r); assert.ok(a >= 1 && b >= 1); assert.deepStrictEqual([pa, pb, total], [a * d.c, b * d.c, d.r * d.c]); assert.strictEqual(pa + pb, total);
    assert.deepStrictEqual(s.split, { dir: 'h', at: a }); assert.ok(DF.validSplit(d.r, d.c, s.split), 'Linie liegt zwischen zwei Reihen im Winkel');
    assert.ok(!M.zerlegen.check(t, { vals: s.vals, split: null }).ok, 'ohne Linie nicht fertig');
    return 'c' + d.c % 5;
  },
  nachbar(t, level, lp) {
    const d = t.data; assert.ok([[3, 2], [6, 5], [4, 5], [9, 10]].some(x => x[0] === d.r && x[1] === d.k)); assert.strictEqual(Math.abs(d.r - d.k), 1);
    if (ROWS[level] && lp !== 'F') assert.ok(ROWS[level].includes(d.c)); if (lp === 'F') assert.strictEqual(t.kind, 'plus'); assert.ok(d.c !== d.k && d.c !== d.r);
    assert.deepStrictEqual(t.solution, [d.c, d.r * d.c]); assert.strictEqual(d.k * d.c + (t.kind === 'plus' ? 1 : -1) * d.c, d.r * d.c);
    assert.strictEqual(M.nachbar.check(t, [d.k, d.r * d.c]).errorCode, 'NACHBAR_FALSCH');
    return 'r' + d.r + 'c' + d.c % 5;
  },
  augenzu(t, level) {
    const d = t.data, v = d.vars; inRange(d.r, 9, 6); if (ROWS[level]) assert.ok(ROWS[level].includes(d.c));
    assert.strictEqual(d.k, 5); assert.deepStrictEqual(t.solution, [(d.r - 5) * d.c, d.r * d.c]); assert.strictEqual(v.kp + v.pb, v.p); assert.ok(t.prompt.includes('5 · ' + d.c + ' = ' + 5 * d.c));
    return 'r' + d.r;
  },
  reihe(t, level) {
    const d = t.data, v = d.vars; assert.ok([3, 4, 6, 7, 8, 9].includes(d.r), 'gefragt sind die Aufgaben ohne Blitz');
    if (level === 7) { assert.strictEqual(d.unit, 10); inRange(d.c, 9, 2); } else assert.ok(ROWS[level].includes(d.c));
    assert.strictEqual(t.solution, d.r * d.c * d.unit); assert.ok([1, 2, 5, 10].includes(d.k));
    assert.strictEqual(v.kp + (t.kind === 'plus' ? 1 : -1) * v.dp, v.p, 'Hilfe: Blitz-Aufgabe plus oder minus führt zum Ergebnis');
    return 'r' + d.r;
  },
  forscher(t) {
    const d = t.data, k = t.kind, v = d.vars, count = p => { let c = 0; for (let r = 1; r <= 10; r++) for (let cc = 1; cc <= 10; cc++) if (r * cc === p) c++; return c; };
    if (k === 'einmal') { assert.strictEqual(d.nums.length, 7); assert.deepStrictEqual(t.solution, d.nums.filter(x => count(x) === 1)); assert.strictEqual(t.solution.length, 3); assert.ok(t.prompt.includes('alle')); assert.ok(!M.forscher.check(t, d.nums).ok); }
    if (k === 'warum') { assert.strictEqual(count(v.p), 1); assert.strictEqual(v.q * v.q, v.p); assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Warum')); }
    if (k === 'end') { const ends = new Set(); for (let i = 1; i <= 10; i++) ends.add(i * v.c % 10); assert.deepStrictEqual(t.solution, [...ends].sort((a, b) => a - b)); assert.ok(t.solution.length < 10); }
    if (k === 'quadrat') { assert.strictEqual(t.solution, v.a * v.b); assert.strictEqual(v.qq - 1, t.solution); assert.deepStrictEqual([v.a, v.b], [v.q - 1, v.q + 1]); }
    if (k === 'oft') { assert.strictEqual(t.solution, count(v.p)); assert.ok(t.solution >= 2); for (const x of v.list.split(', ')) { const m = /^(\d+) · (\d+)$/.exec(x); assert.strictEqual(+m[1] * +m[2], v.p); } }
    return k;
  }
};
const COMP = { zeige: 'feld', siehst: 'feld', kern: 'ableiten', zerlegen: 'ableiten', nachbar: 'ableiten', augenzu: 'ableiten', reihe: 'reihen', forscher: 'forschen' };
const LIMIT = { nachbar: 0.36, augenzu: 0.36, zeige: 0.36, kern: 0.36, zerlegen: 0.36, siehst: 0.36 };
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
        for (const x of texts) { assert.ok(typeof x === 'string' && x.length > 0 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`); for (const m of x.match(/\d+ · \d+ = \d+(?!\d| ·)/g) || []) assert.ok(eqOk(m), 'Rechnung im Text stimmt: ' + m + ' (' + x + ')'); }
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
      const r = new LA.engine.Round({ appId: 'c2', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});

test('Abnahme C2: Teilaufgaben und Gesamtsumme stimmen in allen Kombinationen 1–10 × 1–10', () => {
  let checked = 0;
  for (let r = 1; r <= 10; r++) for (let c = 1; c <= 10; c++) {
    assert.deepStrictEqual(DF.parts(r, c, null), [[r, c]]); assert.strictEqual(DF.product(r, c), r * c);
    for (let at = 0; at <= 10; at++) for (const dir of ['h', 'v']) {
      const split = { dir, at }, valid = at >= 1 && at <= (dir === 'h' ? r : c) - 1;
      assert.strictEqual(DF.validSplit(r, c, split), valid, 'Linie nur zwischen zwei Reihen bzw. Spalten im Winkel');
      const parts = DF.parts(r, c, split);
      if (!valid) { assert.deepStrictEqual(parts, [[r, c]]); continue; }
      assert.strictEqual(parts.length, 2); assert.strictEqual(parts[0][0] * parts[0][1] + parts[1][0] * parts[1][1], r * c, `${r} · ${c} zerlegt bei ${dir}${at}`);
      if (dir === 'h') assert.deepStrictEqual(parts, [[at, c], [r - at, c]]); else assert.deepStrictEqual(parts, [[r, at], [r, c - at]]);
      checked++;
    }
  }
  assert.strictEqual(checked, 2 * 10 * 45);
  assert.ok(!DF.validSplit(7, 8, { dir: 'h', at: 2.5 }) && !DF.validSplit(7, 8, { dir: 'x', at: 2 }) && !DF.validSplit(7, 8, null));
  // in der Übung: jede richtige Zerlegung von 7 · 8 zählt
  const rng = LA.rng.mulberry32(2); let t; do { t = M.zerlegen.generate(6, 'S', rng); } while (t.data.r !== 7 || t.data.c !== 8);
  for (let a = 1; a <= 6; a++) assert.ok(M.zerlegen.check(t, { vals: [a, a * 8, 7 - a, (7 - a) * 8, 56], split: { dir: 'h', at: a } }).ok, '7 · 8 = ' + a + ' · 8 + ' + (7 - a) + ' · 8');
});

test('Malwinkel rastet auf Punkte ein', () => {
  for (let i = 0; i < 10; i++) for (const off of [-12, 0, 12]) assert.deepStrictEqual(DF.snap(DF.center(i) + off, DF.center(9 - i) - off), { row: 9 - i, col: i });
  assert.deepStrictEqual([DF.snap(-50, -50), DF.snap(9999, 9999)], [{ row: 0, col: 0 }, { row: 9, col: 9 }]);
  assert.ok(DF.center(5) - DF.center(4) > DF.center(4) - DF.center(3), 'Fünferlücke');
  assert.deepStrictEqual(DF.tasksFor(24), [[3, 8], [4, 6], [6, 4], [8, 3]]); assert.deepStrictEqual(DF.tasksFor(49), [[7, 7]]); assert.deepStrictEqual(DF.tasksFor(11), []);
});

test('Prüffunktionen: Fehlertypen', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(99); for (let i = 0; i < 600000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? true : r.errorCode || null), is = (r, c) => x => x.data.r === r && x.data.c === c;
  assert.deepStrictEqual([13, 35, 49, 48, 36, 40].map(a => LA.app.prodError(6, 7, a) || null), ['ADDIERT_FAKTOREN', 'REIHE_VERSPRUNG', 'REIHE_VERSPRUNG', 'REIHE_VERSPRUNG', 'REIHE_VERSPRUNG', null]);
  let t = find('zeige', 6, 'S', is(4, 6));
  assert.deepStrictEqual([{ r: 4, c: 6 }, { r: 6, c: 4 }, { r: 5, c: 6 }, { r: 4, c: 5 }, { r: 3, c: 8 }].map(a => code(M.zeige.check(t, a))), [true, true, 'REIHE_VERSPRUNG', 'REIHE_VERSPRUNG', null]);
  assert.deepStrictEqual(M.zeige.check(t, { r: 6, c: 4 }).obs, ['TAUSCH']);
  t = find('siehst', 6, 'F', is(6, 7));
  assert.deepStrictEqual([[6, 7, 42], [7, 6, 42], [6, 7, 13], [6, 7, 35], [6, 7, 41], [5, 7, 35]].map(a => code(M.siehst.check(t, a))), [true, true, 'ADDIERT_FAKTOREN', 'REIHE_VERSPRUNG', null, 'REIHE_VERSPRUNG']);
  t = find('siehst', 7, 'S', is(3, 4));
  assert.deepStrictEqual([t.solution, code(M.siehst.check(t, [3, 40, 120])), code(M.siehst.check(t, [3, 4, 12])), code(M.siehst.check(t, [3, 40, 43]))], [[3, 40, 120], true, null, 'ADDIERT_FAKTOREN']);
  t = find('nachbar', 6, 'S', is(6, 7));
  assert.deepStrictEqual([[7, 42], [6, 41], [5, 40], [7, 49], [7, 43]].map(a => code(M.nachbar.check(t, a))), [true, 'NACHBAR_FALSCH', 'NACHBAR_FALSCH', 'REIHE_VERSPRUNG', null]);
  t = find('nachbar', 6, 'S', is(9, 7));
  assert.deepStrictEqual([[7, 63], [9, 61], [10, 60]].map(a => code(M.nachbar.check(t, a))), [true, 'NACHBAR_FALSCH', 'NACHBAR_FALSCH']);
  t = find('zerlegen', 6, 'S', is(7, 8));
  const Z = (vals, at) => code(M.zerlegen.check(t, { vals, split: at ? { dir: 'h', at } : null }));
  assert.deepStrictEqual([Z([5, 40, 2, 16, 56], 5), Z([5, 40, 3, 24, 64], 5), Z([5, 40, 2, 16, 56], 4), Z([5, 40, 2, 16, 56], 0), Z([5, 13, 2, 16, 56], 5), Z([5, 40, 2, 24, 56], 5), Z([5, 40, 2, 16, 48], 5)],
    [true, 'ZERL_FALSCH', 'ZERL_FALSCH', null, 'ADDIERT_FAKTOREN', 'REIHE_VERSPRUNG', 'REIHE_VERSPRUNG']);
  t = find('augenzu', 6, 'S', is(7, 8));
  assert.deepStrictEqual([[16, 56], [10, 56], [16, 48], [24, 56]].map(a => code(M.augenzu.check(t, a))), [true, 'ADDIERT_FAKTOREN', 'REIHE_VERSPRUNG', 'REIHE_VERSPRUNG']);
  t = find('reihe', 5, 'S', is(6, 7));
  assert.deepStrictEqual([42, 35, 13, 44].map(a => code(M.reihe.check(t, a))), [true, 'REIHE_VERSPRUNG', 'ADDIERT_FAKTOREN', null]);
  assert.strictEqual(t.hints[1].text, '5 · 7 = 35. Dazu 1 · 7 = 7: 42.');
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['NACHBAR_FALSCH', 'REIHE_VERSPRUNG', 'ADDIERT_FAKTOREN', 'ZERL_FALSCH'].includes(c));
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(6, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['einmal', 'end', 'oft', 'quadrat', 'warum']);
});

console.log(n + ' Tests bestanden (c2_malwinkel).');
