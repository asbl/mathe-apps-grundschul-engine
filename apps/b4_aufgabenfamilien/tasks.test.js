/* Generator- und Prüffunktions-Tests für B4 Aufgabenfamilien (T13.1, T13.2): node apps/b4_aufgabenfamilien/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const ZR = { 1: 10, 2: 20, 3: 100, 4: 1000, 5: 10000, 6: 1000000 };
const calc = (x, op, y) => (op === '+' ? x + y : x - y);
/* unabhängig: alle verschiedenen Plus- und Minusaufgaben mit den drei Zahlen */
const family = (a, b, s) => [...new Set([`${a} + ${b} = ${s}`, `${b} + ${a} = ${s}`, `${s} − ${a} = ${b}`, `${s} − ${b} = ${a}`])];
const nums = (level, lp, a, b, s) => { int(a, 1, ZR[level]); int(b, 1, ZR[level]); int(s, 2, ZR[level]); assert.strictEqual(a + b, s); if (level === 2) assert.ok(s > 10); if (level === 4) assert.ok(a % 10 === 0 && b % 10 === 0); if (level >= 5) { const u = level === 5 ? 100 : 10000; assert.ok(a % u === 0 && b % u === 0, 'glatte Zahlen der Stufe'); } const dv = { 3: 1, 4: 10, 5: 100, 6: 10000 }[level]; if (lp === 'F' && level >= 3) assert.ok(a % (10 * dv) === 0); if (lp === 'Fuchs' && level >= 3 && a !== b) assert.ok((a / dv) % 10 + (b / dv) % 10 >= 10, 'Fuchs: mit Übergang'); };

const VERIFY = {
  freunde(t, level) {
    const d = t.data, want = { 1: [10], 3: [100], 4: [1000], 5: [1000, 10000], 6: [100000, 1000000] }[level];
    assert.ok(want.includes(d.T)); assert.strictEqual(d.a + d.b, d.T); assert.strictEqual(t.solution, d.b); assert.ok(d.a > 0 && d.b > 0);
    assert.strictEqual(d.a % LA.app.STEP[d.T], 0); assert.strictEqual(M.freunde.check(t, String(d.T)).errorCode, 'ERG_ALS_ZIEL');
    return 't' + d.T + ':' + Math.floor(10 * d.a / d.T);
  },
  familie(t, level, lp) {
    const d = t.data; nums(level, lp, d.a, d.b, d.s);
    const all = family(d.a, d.b, d.s), got = d.given.concat(d.miss).map(x => `${x[0]} ${x[1]} ${x[2]} = ${x[3]}`);
    assert.deepStrictEqual(got.slice().sort(), all.slice().sort(), 'gegebene und fehlende Aufgaben bilden genau die Familie');
    if (t.kind === 'gleich') { assert.strictEqual(d.a, d.b); assert.strictEqual(all.length, 2, 'Abnahme: gleiche Summanden → nur zwei Aufgaben'); assert.strictEqual(d.miss.length, 1); assert.ok(t.prompt.includes('nur zwei')); }
    else { assert.ok(d.a !== d.b); assert.strictEqual(all.length, 4); assert.strictEqual(d.miss.length, 2); }
    for (const x of d.given.concat(d.miss)) assert.strictEqual(calc(x[0], x[1], x[2]), x[3]);
    assert.deepStrictEqual(t.solution, d.miss.map(x => [x[2], x[3]]));
    const wrong = t.solution.map(r => r.slice()); wrong[wrong.length - 1] = [d.s, d.a + d.s];
    assert.strictEqual(M.familie.check(t, wrong).errorCode, 'UMKEHR_FALSCH');
    return t.kind[0] + String(d.a)[0];      // nach der ersten Ziffer (im F-Profil sind ab Stufe 3 alle Zahlen glatte Zehner)
  },
  pfeil(t, level, lp) {
    const d = t.data; assert.strictEqual(calc(d.x, d.op, d.k), d.y); assert.strictEqual(calc(d.y, d.rop, d.k), d.x); assert.ok(d.op !== d.rop);
    for (const q of [d.x, d.k, d.y]) int(q, 1, ZR[level]);
    if (t.kind === 'umkehr') { assert.deepStrictEqual(t.solution, [[d.k, d.x]]); assert.strictEqual(M.pfeil.check(t, [[d.k, calc(d.y, d.op, d.k)]]).errorCode, 'UMKEHR_FALSCH'); }
    else { assert.strictEqual(t.solution, d.x); assert.strictEqual(M.pfeil.check(t, calc(d.y, d.op, d.k)).errorCode, 'UMKEHR_FALSCH'); }
    return t.kind[0] + d.op;
  },
  ergaenzen(t, level, lp) {
    const d = t.data; nums(level, lp, d.a, d.b, d.s); assert.strictEqual(t.solution, d.b);
    assert.strictEqual(M.ergaenzen.check(t, d.s).errorCode, 'ERG_ALS_ZIEL');
    const v = d.vars, z = Number(LA.unfmt(v.z)); if (t.hints[0].text.includes('Gehe erst')) assert.ok(z > d.a && z < d.s && z % ({ 4: 100, 5: 1000, 6: 100000 }[level] || 10) === 0);
    if (d.s >= 10000) assert.ok(/\u202F/.test(t.prompt), 'Q1: große Zahlen mit schmalem Leerzeichen');
    return 'b' + String(d.b)[0];
  },
  unterschied(t, level, lp) {
    const d = t.data; int(d.a, 2, ZR[level]); int(d.b, 1, ZR[level]); assert.ok(d.a > d.b); assert.strictEqual(d.d, d.a - d.b); assert.strictEqual(t.solution, d.d);
    assert.ok(d.vars.n1 !== d.vars.n2);
    assert.strictEqual(M.unterschied.check(t, d.a + d.b).errorCode, 'UNTERSCHIED_SUMME');
    return 'd' + String(d.d)[0];
  },
  fremd(t, level, lp) {
    const d = t.data; nums(level, lp, d.a, d.b, d.s); assert.ok(d.a !== d.b);
    const all = family(d.a, d.b, d.s), labels = t.choices.map(c => c.label);
    assert.strictEqual(labels.length, 4); assert.strictEqual(new Set(labels).size, 4); assert.strictEqual(new Set(t.choices.map(c => c.value)).size, 4);
    const out = t.choices.filter(c => !all.includes(c.label));
    assert.strictEqual(out.length, 1, 'genau eine Aufgabe gehört nicht dazu'); assert.strictEqual(out[0].value, 'x'); assert.strictEqual(out[0].label, d.vars.x);
    const x = d.intr; assert.strictEqual(calc(x[0], x[1], x[2]), x[3], 'der Eindringling ist richtig gerechnet'); for (const q of [x[0], x[2], x[3]]) int(q, 1, ZR[level]);
    return 'p' + t.choices.findIndex(c => c.value === 'x');
  },
  geschichte(t, level, lp) {
    const d = t.data; nums(level, lp, d.a, d.b, d.s);
    assert.strictEqual(d.task, d.plus ? `${d.a} + ${d.b} = ${d.s}` : `${d.s} − ${d.b} = ${d.a}`);
    const labels = t.choices.map(c => c.label), good = t.choices.find(c => c.value === 'a').label;
    assert.strictEqual(new Set(labels).size, 3);
    const two = x => (x.match(/\d+/g) || []).map(Number);
    assert.deepStrictEqual(two(good), d.plus ? [d.a, d.b] : [d.s, d.b], 'die richtige Geschichte hat die Zahlen der Aufgabe in derselben Rolle');
    assert.ok(d.plus ? good.includes('dazu') : good.includes('gibt') || good.includes('mehr'));
    for (const c of t.choices.filter(c => c.value !== 'a')) assert.ok(!(two(c.label)[0] === two(good)[0] && two(c.label)[1] === two(good)[1] && c.label.includes('dazu') === good.includes('dazu')), 'Ablenker passt nicht');
    if (lp === 'F') assert.ok(!good.includes('mehr'));
    return (d.plus ? 'p' : 'm') + t.choices.findIndex(c => c.value === 'a');
  },
  forscher(t) {
    const d = t.data, k = t.kind, v = d.vars, fam3 = q => { const s = q.slice().sort((x, y) => x - y); return s[0] + s[1] === s[2]; };
    if (k === 'zwei') { assert.strictEqual(t.solution, 'a'); assert.strictEqual(v.s, 2 * v.a); assert.ok(t.prompt.includes('Warum')); assert.strictEqual(family(v.a, v.a, v.s).length, 2); }
    if (k === 'anzahl') { assert.strictEqual(t.solution, family(d.a, d.b, d.s).length); assert.ok([2, 4].includes(t.solution)); }
    if (k === 'finde') { assert.strictEqual(d.triples.length, 6); assert.deepStrictEqual(t.solution, d.triples.map((q, i) => (fam3(q) ? i : -1)).filter(i => i >= 0)); assert.ok(t.solution.length >= 2 && t.solution.length <= 4); assert.ok(t.prompt.includes('Finde alle')); assert.strictEqual(new Set(d.triples.map(String)).size, 6); for (const q of d.triples) for (const x of q) int(x, 1, 22); }
    if (k === 'doppelt') { assert.strictEqual(d.triples.length, 6); assert.ok(d.triples.every(fam3), 'alle Karten sind Familien'); assert.deepStrictEqual(t.solution, d.triples.map((q, i) => (family(q[0], q[1], q[2]).length === 2 ? i : -1)).filter(i => i >= 0)); assert.ok(t.solution.length >= 2 && t.solution.length <= 4); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'dritte') { assert.strictEqual(d.nums.length, 6); assert.strictEqual(new Set(d.nums).size, 6); assert.deepStrictEqual(t.solution, d.nums.filter(x => fam3([d.a, d.b, x]))); assert.strictEqual(t.solution.length, 2); assert.ok(t.prompt.includes('Finde alle')); }
    return k;
  }
};
const COMP = { freunde: 'ergaenzen', familie: 'familie', pfeil: 'familie', ergaenzen: 'ergaenzen', unterschied: 'unterschied', fremd: 'familie', geschichte: 'geschichte', forscher: 'forschen' };
/* Klassen mit von Natur aus wenigen Werten: begründete Grenzen */
const LIMIT = { familie: 0.36 /* F-Profil ab Stufe 3 rechnet nur mit glatten Zehnern */, pfeil: 0.30, fremd: 0.30, ergaenzen: 0.36, unterschied: 0.36 };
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
          for (const m of x.replace(/(\d)\u202F(?=\d{3})/g, '$1').match(/\d+ [+−] \d+ = \d+(?! \+)/g) || []) { const q = /(\d+) ([+−]) (\d+) = (\d+)/.exec(m); assert.strictEqual(q[2] === '+' ? +q[1] + +q[3] : +q[1] - +q[3], +q[4], 'Rechnung im Text: ' + x); }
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
      const r = new LA.engine.Round({ appId: 'b4', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});


test('Abnahme B4: Sonderfall gleiche Summanden – nur zwei verschiedene Aufgaben', () => {
  assert.deepStrictEqual(LA.app.tasksOf(5, 5, 10), [[5, '+', 5, 10], [10, '−', 5, 5]]);
  assert.deepStrictEqual(LA.app.tasksOf(3, 4, 7), [[3, '+', 4, 7], [4, '+', 3, 7], [7, '−', 3, 4], [7, '−', 4, 3]]);
  for (let a = 1; a <= 30; a++) for (let b = 1; b <= 30; b++) { const ts = LA.app.tasksOf(a, b, a + b).map(x => `${x[0]} ${x[1]} ${x[2]} = ${x[3]}`); assert.deepStrictEqual(ts.slice().sort(), family(a, b, a + b).slice().sort()); assert.strictEqual(ts.length, a === b ? 2 : 4); assert.strictEqual(new Set(ts).size, ts.length); }
  const rng = LA.rng.mulberry32(11); let eqN = 0;
  for (let i = 0; i < 4000; i++) { const t = M.familie.generate(1 + i % 4, ['F', 'S', 'Fuchs'][i % 3], rng); if (t.kind === 'gleich') { eqN++; assert.strictEqual(t.solution.length, 1); assert.deepStrictEqual(t.solution[0], [t.data.a, t.data.a]); assert.ok(M.familie.check(t, [[t.data.a, t.data.a]]).ok); assert.ok(M.familie.praise(t).includes('Mehr Aufgaben gibt es hier nicht')); } }
  assert.ok(eqN > 300, 'der Sonderfall kommt regelmäßig vor');
  assert.deepStrictEqual([LA.app.isFamily([3, 8, 5]), LA.app.isFamily([5, 5, 10]), LA.app.isFamily([3, 5, 9])], [true, true, false]);
});

test('Prüffunktionen: Fehlertypen', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(77); for (let i = 0; i < 400000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? true : r.errorCode || null);
  let t = find('familie', 2, 'S', x => x.kind === 'vier' && x.data.a === 7 && x.data.b === 5);
  assert.deepStrictEqual([t.data.given, t.data.miss], [[[7, '+', 5, 12], [12, '−', 7, 5]], [[5, '+', 7, 12], [12, '−', 5, 7]]]);
  assert.deepStrictEqual([[[7, 12], [5, 7]], [[7, 12], [7, 5]], [[7, 12], [5, 17]], [[7, 13], [5, 7]], [[7, 12]]].map(a => code(M.familie.check(t, a))), [true, 'UMKEHR_FALSCH', 'UMKEHR_FALSCH', null, 'UMKEHR_FALSCH']);
  assert.strictEqual(M.familie.praise(t), 'Richtig. Die Familie ist vollständig: 7 + 5 = 12, 5 + 7 = 12, 12 − 7 = 5, 12 − 5 = 7.');
  t = find('pfeil', 2, 'S', x => x.kind === 'start' && x.data.op === '+' && x.data.k === 5 && x.data.y === 12);
  assert.deepStrictEqual([7, 17, 12, 5, 8, 9].map(a => code(M.pfeil.check(t, a))), [true, 'UMKEHR_FALSCH', 'UMKEHR_FALSCH', 'UMKEHR_FALSCH', 'Z±1', null]);
  t = find('pfeil', 2, 'S', x => x.kind === 'umkehr' && x.data.op === '−' && x.data.x === 12 && x.data.k === 5);
  assert.deepStrictEqual([[[5, 12]], [[5, 2]], [[7, 12]], [[5, 13]]].map(a => code(M.pfeil.check(t, a))), [true, 'UMKEHR_FALSCH', 'UMKEHR_FALSCH', 'Z±1']);
  t = find('ergaenzen', 3, 'S', x => x.data.a === 37 && x.data.s === 62);
  assert.deepStrictEqual([[25, 62, 99, 35, 26, 30].map(a => code(M.ergaenzen.check(t, a))), t.hints[0].text], [[true, 'ERG_ALS_ZIEL', 'ERG_ALS_ZIEL', 'Z±10', 'Z±1', null], 'Gehe erst von 37 bis 40. Dann von 40 bis 62.']);
  t = find('unterschied', 2, 'S', x => x.data.a === 12 && x.data.b === 5);
  assert.deepStrictEqual([7, 17, 8, 5].map(a => code(M.unterschied.check(t, a))), [true, 'UNTERSCHIED_SUMME', 'Z±1', null]);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['UMKEHR_FALSCH', 'UNTERSCHIED_SUMME', 'ERG_ALS_ZIEL', 'Z±1', 'Z±10'].includes(c));
});

test('Familien-Quartett: drei Familien mit je vier verschiedenen Aufgaben, keine Karte doppelt', () => {
  for (const set of LA.app.QSETS) {
    assert.strictEqual(set.length, 3);
    const cards = set.flatMap(f => { assert.strictEqual(f[0] + f[1], f[2]); assert.ok(f[0] !== f[1] && f[2] <= 20); return family(f[0], f[1], f[2]); });
    assert.strictEqual(cards.length, 12); assert.strictEqual(new Set(cards).size, 12);
    assert.strictEqual(new Set(set.flat()).size, 9, 'keine Zahl kommt in zwei Familien vor');
  }
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(2, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['anzahl', 'doppelt', 'dritte', 'finde', 'zwei']);
});

console.log(n + ' Tests bestanden (b4_aufgabenfamilien).');
