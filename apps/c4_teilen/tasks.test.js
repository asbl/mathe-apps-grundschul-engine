/* Generator- und Prüffunktions-Tests für C4 Aufteilen und Verteilen (T13.1, T13.2): node apps/c4_teilen/tasks.test.js */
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

const ZR = { 1: 30, 2: 30, 3: 100, 4: 100, 5: 1000 , 6: 999, 7: 810 };
/* unabhängig: Division mit Rest */
const div = (n, k) => ({ q: Math.floor(n / k), r: n % k });
const base = (t, level, lp, kind) => {
  const d = t.data, x = div(d.n, d.k);
  int(d.n, 2, ZR[level]); int(d.k, 2, level === 7 ? 90 : 10); assert.strictEqual(d.q, x.q); assert.strictEqual(d.r, x.r);
  assert.ok(d.r < d.k, 'Abnahme: Rest ist nie ≥ Divisor'); assert.strictEqual(d.r > 0, level === 4 || level === 6, 'Rest nur in Stufe 4 und 6');
  if (level === 7) assert.ok(d.k % 10 === 0 && d.r === 0, 'Stufe 7: durch Zehnerzahlen ohne Rest');
  if (level === 1) assert.ok(d.k <= 3); if (level === 5) assert.ok(d.n % 10 === 0 && d.q % 10 === 0);
  if (kind === 'v') assert.ok(d.k <= 6 && d.n <= 40, 'höchstens 6 Teller, 40 Dinge'); if (kind === 'a') assert.ok(d.q <= 6 && d.n <= 40, 'höchstens 6 Tüten');
  if (lp === 'F' && kind) assert.ok(d.n <= 25);
  return d;
};
const matVerify = kind => (t, level, lp) => {
  const d = base(t, level, lp, kind);
  assert.deepStrictEqual(t.solution, [d.r ? [d.q, d.r] : [d.q]]);
  if (d.r) { assert.strictEqual(LA.app.judge(d, [d.q - 1, d.r + d.k]).errorCode, 'REST_ZU_GROSS'); assert.ok(t.prompt.includes('übrig')); }
  if (d.k !== d.q && !d.r) assert.strictEqual(LA.app.judge(d, [d.k]).errorCode, 'GRUPPEN_VS_GROESSE');
  assert.ok(t.prompt.includes(String(d.n)) && t.prompt.includes(String(d.k)));
  return kind + 'q' + d.q;      // nach dem Ergebnis (Stufe 1 hat nur 2 oder 3 Teller)
};
const VERIFY = {
  verteilen: matVerify('v'), aufteilen: matVerify('a'),
  zuordnen(t, level, lp) {
    const d = t.data; int(d.n, 4, 100); assert.strictEqual(d.r, 0); assert.strictEqual(d.q * d.k, d.n);
    assert.ok(['v', 'a'].includes(t.kind) && t.solution === t.kind);
    assert.deepStrictEqual(t.choices.map(c => c.value).sort(), ['a', 'v']);
    assert.ok(d.story.includes(String(d.n)) && d.story.includes(String(d.k)));
    // Verteilen: bekannt ist die Zahl der Empfänger · Aufteilen: bekannt ist die Gruppengröße
    assert.ok(t.kind === 'v' ? /an \d+ Kinder|Freunde teilen/.test(d.story) : /In jede Tüte kommen|In jeder Gruppe sind/.test(d.story), d.story);
    assert.strictEqual(M.zuordnen.check(t, t.kind === 'v' ? 'a' : 'v').errorCode, 'GRUPPEN_VS_GROESSE');
    return t.kind + t.choices[0].value;
  },
  denmal(t, level, lp) {
    const d = base(t, level, lp);
    assert.deepStrictEqual(t.solution, [[d.q], [d.q]]);
    assert.strictEqual(M.denmal.check(t, [[d.q], [d.n]]).errorCode, 'UMKEHR_FALSCH');
    return 'k' + d.k;
  },
  rest(t, level, lp) {
    const d = t.data;
    if (level === 6) { assert.strictEqual(t.kind, 'rechne'); int(d.n, 100, 999); assert.ok(d.q >= 12); }
    if (t.kind === 'rechne') { const x = div(d.n, d.k); assert.ok(x.r > 0 && x.r < d.k); assert.deepStrictEqual(t.solution, [[x.q, x.r]]); assert.strictEqual(d.vars.m, x.q * d.k); assert.strictEqual(M.rest.check(t, [[x.q - 1, x.r + d.k]]).errorCode, 'REST_ZU_GROSS'); return 'r' + d.k; }
    assert.ok(d.r > 0 && d.r < d.k, 'Abnahme: Rest < Divisor'); assert.strictEqual(d.nums.length, 6); assert.strictEqual(new Set(d.nums).size, 6);
    assert.deepStrictEqual(t.solution, d.nums.filter(x => x % d.k === d.r)); assert.ok(t.solution.length >= 2 && t.solution.length <= 3); assert.ok(d.nums.every(x => x > d.k));
    return 'w' + d.k;
  },
  forscher(t, level) {
    const d = t.data, k = t.kind, v = d.vars;
    if (level === 6) assert.ok(k === 'regel' || k === 'teilbar');
    if (k === 'regel') { assert.strictEqual(t.solution, 'a'); assert.strictEqual(t.choices.length, 3); assert.strictEqual(d.group, d.t === '3' || d.t === '9' ? 'qs' : 'end'); return k + d.group; }
    if (k === 'teilbar') { const want = [2, 3, 5, 9, 10].filter(x => d.n % x === 0); assert.deepStrictEqual(t.solution, want); assert.strictEqual(v.qs, String(d.n).split('').reduce((a, b) => a + +b, 0)); if (want.length) assert.ok(!M.forscher.check(t, want.slice(1)).ok); return k + want.length; }
    if (k === 'teiler') { assert.strictEqual(d.nums.length, 6); assert.strictEqual(new Set(d.nums).size, 6); assert.deepStrictEqual(t.solution, d.nums.filter(x => x % d.a === 0 && x % d.b === 0)); assert.ok(t.solution.length >= 2 && t.solution.length <= 3); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'warum') { const list = []; for (let x = 1; x <= d.max; x++) if (x % 2 === 0 && x % 3 === 0 && x % 4 === 0) list.push(x); assert.strictEqual(v.list, list.join(', ')); assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Warum')); }
    if (k === 'anzahl') { let c = 0; for (let x = 1; x <= d.max; x++) if (x % d.a === 0 && x % d.b === 0) c++; assert.strictEqual(t.solution, c); assert.ok(c >= 1); assert.strictEqual(v.list.split(', ').length, c); }
    if (k === 'reste') { assert.deepStrictEqual(t.solution, Array.from({ length: d.k }, (_, i) => i)); assert.ok(d.nums.includes(d.k), 'der Divisor selbst steht als Falle dabei'); assert.ok(t.prompt.includes('Finde alle')); assert.strictEqual(M.forscher.check(t, t.solution.concat([d.k])).errorCode, 'REST_ZU_GROSS'); }
    if (k === 'max') { assert.strictEqual(t.solution, d.k - 1); assert.deepStrictEqual(div(v.n, d.k), { q: v.q, r: d.k - 1 }); assert.strictEqual(M.forscher.check(t, d.k).errorCode, 'REST_ZU_GROSS'); }
    return k;
  }
};
const COMP = { verteilen: 'vorstellung', aufteilen: 'vorstellung', zuordnen: 'zuordnen', denmal: 'denmal', rest: 'rest', forscher: 'forschen' };
/* Stufe 1 verteilt nur auf 2 oder 3 Teller: Klasse = Teller + groß/klein */
const LIMIT = { verteilen: 0.36, aufteilen: 0.30, zuordnen: 0.30, denmal: 0.36 /* F-Profil: wenige Reihen */, rest: 0.36 };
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
          for (const m of x.match(/\d+ · \d+ (\+ \d+ )?= \d+/g) || []) { const q = /(\d+) · (\d+) (?:\+ (\d+) )?= (\d+)/.exec(m); assert.strictEqual(+q[1] * +q[2] + (+q[3] || 0), +q[4], 'Rechnung im Text: ' + x); }
          for (const m of x.match(/\d+ : \d+ = \d+( Rest \d+)?/g) || []) { const q = /(\d+) : (\d+) = (\d+)(?: Rest (\d+))?/.exec(m), r = +q[4] || 0; assert.ok(+q[3] * +q[2] + r === +q[1] && r < +q[2], 'Division im Text (Abnahme: Rest < Divisor): ' + x); }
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
      const r = new LA.engine.Round({ appId: 'c4', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});


test('Abnahme C4: beide Grundvorstellungen gleich häufig, Rest nie ≥ Divisor', () => {
  for (const level of [2, 3, 4]) for (const lp of ['F', 'S', 'Fuchs']) {
    const rng = LA.rng.mulberry32(level * 17 + lp.length), c = { v: 0, a: 0 };
    for (let i = 0; i < 20000; i++) c[M.zuordnen.generate(level, lp, rng).kind]++;
    assert.ok(Math.abs(c.v - c.a) / 20000 < 0.03, `Aufteilen und Verteilen gleich häufig (Stufe ${level}, ${lp}): ${c.v} / ${c.a}`);
  }
  // in Runden: beide kommen vor
  for (let seed = 1; seed <= 50; seed++) { const r = new LA.engine.Round({ appId: 'c4', modeId: 'zuordnen', mode: M.zuordnen, level: 3, lp: 'S', size: 8, rng: LA.rng.mulberry32(seed) }); const kinds = new Set(); let t; while ((t = r.next())) { kinds.add(t.kind); r.submit(M.zuordnen.solve(t)); } assert.strictEqual(kinds.size, 2, 'Runde ' + seed + ' enthält beide Grundvorstellungen'); }
  const rng = LA.rng.mulberry32(5);
  for (let i = 0; i < 20000; i++) { const d = LA.app.gen(4, ['F', 'S', 'Fuchs'][i % 3], rng, 'vac'[i % 3]); assert.ok(d.r >= 1 && d.r < d.k && d.q * d.k + d.r === d.n); }
});

test('Prüffunktionen: Fehlertypen', () => {
  const code = r => (r.ok ? true : r.errorCode || null), J = LA.app.judge;
  const d = { n: 14, k: 4, q: 3, r: 2 };
  assert.deepStrictEqual([[3, 2], [2, 6], [1, 10], [4, 2], [3, 3], [2, 2], [3, undefined]].map(a => code(J(d, a))), [true, 'REST_ZU_GROSS', 'REST_ZU_GROSS', 'GRUPPEN_VS_GROESSE', null, 'Z±1', null]);
  const e = { n: 12, k: 3, q: 4, r: 0 };
  assert.deepStrictEqual([[4], [3], [5], [9]].map(a => code(J(e, a))), [true, 'GRUPPEN_VS_GROESSE', 'Z±1', null]);
  const t = M.denmal.generate(3, 'S', LA.rng.mulberry32(1)); Object.assign(t.data, { n: 42, k: 6, q: 7, r: 0 });
  assert.deepStrictEqual([[[7], [7]], [[7], [42]], [[7], [6]], [[36], [36]], [[8], [8]], [[8], [7]]].map(a => code(M.denmal.check(t, a))), [true, 'UMKEHR_FALSCH', 'UMKEHR_FALSCH', 'UMKEHR_FALSCH', 'Z±1', 'UMKEHR_FALSCH']);
  assert.deepStrictEqual([LA.app.lcm(2, 3), LA.app.lcm(2, 4), LA.app.lcm(4, 6), LA.app.lcm(3, 5)], [6, 4, 12, 15]);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['REST_ZU_GROSS', 'GRUPPEN_VS_GROESSE', 'UMKEHR_FALSCH', 'Z±1'].includes(c));
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(4, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['anzahl', 'max', 'reste', 'teiler', 'warum']);
});

console.log(n + ' Tests bestanden (c4_teilen).');
