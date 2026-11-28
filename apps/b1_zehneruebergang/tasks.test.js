/* Generator- und Prüffunktions-Tests für B1 Zehnerübergang (T13.1, T13.2): node apps/b1_zehneruebergang/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/tokenfield.js', 'components/abacus.js', 'components/numberline.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const inRange = (x, max, min) => assert.ok(Number.isInteger(x) && x >= (min == null ? 0 : min) && x <= max, `Zahl ${x} außerhalb ${min == null ? 0 : min}…${max}`);
const calc = s => { const m = /^(\d+) ([+−]) (\d+) = (\d+)$/.exec(s); assert.ok(m, 'Rechnung lesbar: ' + s); return { ok: +m[1] + (m[2] === '+' ? 1 : -1) * +m[3] === +m[4], p: +m[1], o: m[2], s: +m[3], r: +m[4] }; };

/** unabhängige Prüfung eines Wegs über den Zehner */
function crossing(pl, level) {
  const sign = pl.op === '+' ? 1 : -1;
  assert.ok(pl.op === '+' || pl.op === '−');
  assert.strictEqual(pl.r, pl.a + sign * pl.b); assert.strictEqual(pl.x + pl.y, pl.b, 'Zerlegung der zweiten Zahl');
  assert.strictEqual(pl.a + sign * pl.x, pl.t); assert.strictEqual(pl.t % 10, 0, 'Zwischenhalt ist ein Zehner');
  assert.ok(pl.x >= 1 && pl.y >= 1, 'echter Übergang: beide Teile mindestens 1'); inRange(pl.b, 9, 2);
  assert.ok(Math.floor(pl.a / 10) !== Math.floor(pl.r / 10) || pl.r % 10 === 0 ? pl.r !== pl.t : false, 'Ergebnis liegt hinter dem Zehner');
  if (level === 6) { inRange(pl.a, 99, 12); inRange(pl.r, 99, 3); assert.ok(pl.a % 10 !== 0); }
  else { inRange(pl.a, 18, 2); inRange(pl.r, 18, 2); assert.strictEqual(pl.t, 10); }
  if (level === 2 || level === 3) assert.strictEqual(pl.op, '+'); if (level === 4) assert.strictEqual(pl.op, '−');
  return pl.op + pl.x;
}
const VERIFY = {
  zeig(t, level) { const pl = t.data.pl, c = crossing(pl, level); assert.strictEqual(t.solution, pl.r); assert.ok(!M.zeig.check(t, { total: pl.t }).ok && !M.zeig.check(t, { total: null }).ok); return c; },
  zerlege(t, level) {
    const pl = t.data.pl;
    if (level === 1) { inRange(pl.a, 9, 1); assert.strictEqual(pl.a + t.solution, 10); assert.strictEqual(t.data.term, pl.a + ' + _ = 10'); return 'z' + pl.a; }
    const c = crossing(pl, level); assert.deepStrictEqual(t.solution, { x: pl.x, y: pl.y }); return c;
  },
  schritt(t, level, lp) {
    const pl = t.data.pl, c = crossing(pl, level), f = t.data.form;
    assert.deepStrictEqual(Object.keys(t.solution), f === 'kopf' ? ['r'] : f === 'vor' ? ['t', 'r'] : ['x', 'y', 't', 'r']);
    assert.strictEqual(f === 'vor', level === 2); if (f === 'kopf') assert.ok(lp === 'Fuchs' && level >= 5);
    assert.strictEqual(t.solution.r, pl.r); if (t.solution.t != null) assert.strictEqual(t.solution.t, pl.t);
    return c;
  },
  augenzu(t, level) { const pl = t.data.pl, c = crossing(pl, level); assert.deepStrictEqual(t.solution, { t: pl.t, r: pl.r }); return c; },
  wie(t, level) {
    const pl = t.data.pl, c = crossing(pl, level), s = t.solution;
    assert.deepStrictEqual([s.p1, s.r1, s.p2, s.r2], [pl.a, pl.t, pl.t, pl.r]); assert.ok(t.prompt.includes(pl.a + ' ' + pl.op + ' ' + pl.b));
    return c;
  },
  kette(t, level) {
    const l = t.data.list; assert.strictEqual(l.length, 3);
    l.forEach((q, i) => { crossing(q, level); assert.strictEqual(q.a, l[0].a); assert.strictEqual(q.b, l[0].b + i, 'zweite Zahl wird immer 1 größer'); });
    assert.deepStrictEqual(t.solution, { r1: l[0].r, r2: l[1].r, r3: l[2].r });
    for (const s of t.hints[1].text.split(', ')) assert.ok(calc(s).ok);
    return l[0].op + l[0].a;
  },
  bruecke(t, level) {
    const pl = t.data.pl, st = t.data.stones;
    if (level === 1) { assert.strictEqual(pl.a + pl.x, 10); inRange(pl.a, 9, 1); } else crossing(pl, level);
    assert.strictEqual(t.solution, pl.x); assert.ok(st.includes(pl.x) && new Set(st).size === st.length && st.length >= 3 && st.length <= 4 && st.every(v => v >= 1 && v <= 9));
    assert.deepStrictEqual(t.choices.map(c => c.value), st);
    return 'pos' + st.indexOf(pl.x);
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'wege') {
      const pl = d.pl; assert.strictEqual(pl.r, pl.a + pl.b);
      for (const it of d.items) {
        const lines = it.label.split(' · ').map(calc), fine = lines.every(l => l.ok) && lines[1].p === lines[0].r && lines[1].r === pl.r;
        assert.strictEqual(it.ok, fine, 'Weg unabhängig nachgerechnet: ' + it.label);
        assert.strictEqual(LA.app.judgePath(pl, lines).ok, it.ok, 'Wegprüfung der App stimmt überein: ' + it.label);
      }
      assert.deepStrictEqual(t.solution, d.items.filter(it => it.ok).map(it => it.value)); assert.ok(t.solution.length >= 2 && d.items.length - t.solution.length === 2);
      assert.strictEqual(new Set(d.items.map(it => it.label)).size, d.items.length); assert.ok(t.prompt.includes('alle'));
    }
    if (k === 'ueber') {
      assert.strictEqual(d.items.length, 6);
      for (const it of d.items) { const m = /^(\d) \+ (\d)$/.exec(it.label); assert.strictEqual(it.ok, +m[1] + +m[2] > 10); }
      assert.strictEqual(t.solution.length, 3); assert.ok(t.prompt.includes('alle'));
      assert.ok(!M.forscher.check(t, t.solution.slice(1)).ok && !M.forscher.check(t, [0, 1, 2, 3, 4, 5]).ok);
    }
    if (k === 'geschickt') { assert.strictEqual(t.solution, 'a'); assert.deepStrictEqual(t.choices.map(c => c.value).sort(), ['a', 'b', 'c']); assert.ok(d.v === 'neun' ? d.pl.a === 9 : d.pl.b === d.pl.a + 1); assert.ok(t.prompt.includes('Begründung')); }
    if (k === 'doppel') { assert.strictEqual(2 * d.pl.a + t.solution, d.pl.r); inRange(t.solution, 2, 1); }
    if (k === 'gleich') { assert.strictEqual(d.pl.a + d.pl.b, 10 + t.solution); assert.ok(t.solution >= 1); }
    return k;
  }
};
const COMP = { zeig: 'schritte', schritt: 'schritte', augenzu: 'schritte', zerlege: 'zerlegen', bruecke: 'zerlegen', wie: 'strategie', kette: 'strategie', forscher: 'forschen' };
const LIMIT = { kette: 0.36, bruecke: 0.36 };                 // Kette: vier Startzahlen · Brücke: drei oder vier Plätze für den richtigen Stein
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
        for (const x of texts) assert.ok(typeof x === 'string' && x.length > 0 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`);
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
        if (mode.brief) assert.ok(String(mode.brief(sol, t)).length > 0);
        if (t.answerType === 'number') { assert.ok(String(t.solution).length <= t.maxLen); assert.ok(!mode.check(t, t.solution + 1).ok); }
        if (t.data.fill) assert.deepStrictEqual(t.data.fill, t.solution, 'gezeigte Lösung = Musterlösung');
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
      const r = new LA.engine.Round({ appId: 'b1', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});

test('Abnahme B1: jede richtige Strategie wird anerkannt (7 + 8 über 10, als 7 + 7 + 1, als 8 + 8 − 1)', () => {
  const J = LA.app.judgePath, pl = LA.app.plan('+', 7, 8), L = (...x) => x.map(l => ({ p: l[0], o: l[1], s: l[2], r: l[3] }));
  assert.deepStrictEqual(pl, { op: '+', a: 7, b: 8, t: 10, x: 3, y: 5, r: 15, w: 'plus' });
  const good = { zehn: L([7, '+', 3, 10], [10, '+', 5, 15]), doppel: L([7, '+', 7, 14], [14, '+', 1, 15]), 'doppel ': L([8, '+', 8, 16], [16, '−', 1, 15]), 'zehn ': L([8, '+', 2, 10], [10, '+', 5, 15]),
    anders: L([7, '+', 10, 17], [17, '−', 2, 15]), direkt: L([7, '+', 8, 15]), 'direkt ': L([8, '+', 7, 15]), 'anders ': L([7, '+', 5, 12], [12, '+', 3, 15]) };
  for (const [kind, lines] of Object.entries(good)) { const j = J(pl, lines); assert.ok(j.ok, 'anerkannt: ' + JSON.stringify(lines)); assert.strictEqual(j.kind, kind.trim()); }
  const bad = [[L([7, '+', 3, 10], [10, '+', 5, 16]), 'ERG±1'], [L([7, '+', 3, 11], [11, '+', 4, 15]), 'ERG±1'], [L([7, '+', 3, 10], [11, '+', 4, 15]), null], [L([1, '+', 14, 15]), 'ZERL_FALSCH'], [L([9, '+', 1, 10], [10, '+', 5, 15]), 'ZERL_FALSCH'],
    [L([7, '+', 3, 10], [10, '+', 4, 14]), 'ERG±1'], [L([7, '+', 3, 10], [10, '+', 8, 18]), null], [L([7, '+', 7, 14], [14, '−', 1, 13]), null]];
  for (const [lines, code] of bad) { const j = J(pl, lines); assert.ok(!j.ok, 'abgelehnt: ' + JSON.stringify(lines)); assert.strictEqual(j.code || null, code); }
  const mi = LA.app.plan('−', 13, 5);
  assert.deepStrictEqual([mi.t, mi.x, mi.y, mi.r], [10, 3, 2, 8]);
  assert.ok(J(mi, L([13, '−', 3, 10], [10, '−', 2, 8])).ok); assert.ok(J(mi, L([13, '−', 10, 3], [3, '+', 5, 8])).ok, '13 − 10 + 5 ist auch ein richtiger Weg');
  assert.strictEqual(J(mi, L([13, '+', 5, 18])).code, 'MINUS_RICHTUNG'); assert.ok(!J(mi, L([5, '+', 3, 8])).ok);
  // in der Übung: Antwortformat des Rechenblatts
  const rng = LA.rng.mulberry32(4); let t; do { t = M.wie.generate(3, 'S', rng); } while (t.data.pl.a !== 7 || t.data.pl.b !== 8);
  const A = (l1, l2) => Object.assign({ p1: l1[0], o1: l1[1], s1: l1[2], r1: l1[3] }, l2 ? { p2: l2[0], o2: l2[1], s2: l2[2], r2: l2[3] } : { p2: null, o2: '+', s2: null, r2: null });
  assert.deepStrictEqual([A([7, '+', 3, 10], [10, '+', 5, 15]), A([7, '+', 7, 14], [14, '+', 1, 15]), A([8, '+', 8, 16], [16, '−', 1, 15]), A([7, '+', 8, 15])].map(a => { const r = M.wie.check(t, a); return [r.ok, r.obs[0]]; }),
    [[true, 'WEG_ZEHN'], [true, 'WEG_DOPPEL'], [true, 'WEG_DOPPEL'], [true, 'WEG_DIREKT']]);
  assert.strictEqual(M.wie.check(t, A([7, '+', 7, 14], [14, '+', 1, 15])).praise, 'Richtig. Du verdoppelst: 7 + 7 = 14, 14 + 1 = 15.');
});

test('Prüffunktionen: Fehlertypen', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(99); for (let i = 0; i < 600000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? true : r.errorCode || null), is = (a, b) => x => x.data.pl.a === a && x.data.pl.b === b;
  let t = find('zerlege', 3, 'S', is(8, 5));
  assert.deepStrictEqual([{ x: 2, y: 3 }, { x: 3, y: 2 }, { x: 2, y: 4 }, { x: 1, y: 4 }].map(a => code(M.zerlege.check(t, a))), [true, 'ZEHNERFREUND', 'ZERL_FALSCH', 'ZEHNERFREUND']);
  t = find('zerlege', 1, 'S', x => x.data.pl.a === 7);
  assert.deepStrictEqual([3, 4, 10].map(a => code(M.zerlege.check(t, a))), [true, 'ZEHNERFREUND', 'ZEHNERFREUND']);
  t = find('schritt', 3, 'S', is(8, 5));
  const S = (x, y, tt, r) => code(M.schritt.check(t, { x, y, t: tt, r }));
  assert.deepStrictEqual([S(2, 3, 10, 13), S(2, 4, 10, 13), S(3, 2, 10, 13), S(2, 3, 11, 13), S(2, 3, 10, 14), S(2, 3, 10, 12), S(2, 3, 10, 20)], [true, 'ZERL_FALSCH', 'ZEHNERFREUND', 'ZWISCHEN_10', 'ERG±1', 'ERG±1', null]);
  t = find('schritt', 4, 'S', is(13, 5));
  assert.deepStrictEqual([{ x: 3, y: 2, t: 10, r: 8 }, { x: 3, y: 2, t: 10, r: 18 }, { x: 3, y: 2, t: 10, r: 12 }, { x: 3, y: 2, t: 10, r: 7 }].map(a => code(M.schritt.check(t, a))), [true, 'MINUS_RICHTUNG', 'MINUS_RICHTUNG', 'ERG±1']);
  t = find('schritt', 2, 'S', is(8, 5));
  assert.deepStrictEqual([{ t: 10, r: 13 }, { t: 13, r: 13 }].map(a => code(M.schritt.check(t, a))), [true, 'ZWISCHEN_10']);
  t = find('schritt', 6, 'S', x => is(47, 8)(x) && x.data.pl.op === '+');
  assert.deepStrictEqual([t.solution, code(M.schritt.check(t, { x: 3, y: 5, t: 50, r: 55 })), code(M.schritt.check(t, { x: 3, y: 5, t: 40, r: 55 }))], [{ x: 3, y: 5, t: 50, r: 55 }, true, 'ZWISCHEN_10']);
  t = find('augenzu', 3, 'S', is(8, 5));
  assert.deepStrictEqual([{ t: 10, r: 13 }, { t: 8, r: 13 }, { t: 10, r: 14 }].map(a => code(M.augenzu.check(t, a))), [true, 'ZWISCHEN_10', 'ERG±1']);
  t = find('zeig', 4, 'S', is(13, 5));
  assert.deepStrictEqual([8, 18, 9, 10, null].map(v => code(M.zeig.check(t, { total: v }))), [true, 'MINUS_RICHTUNG', 'ERG±1', null, null]);
  t = find('kette', 3, 'S', x => x.data.pl.a === 9 && x.data.pl.b === 5);
  assert.deepStrictEqual([[14, 15, 16], [14, 15, 17], [14, 14, 14]].map(v => code(M.kette.check(t, { r1: v[0], r2: v[1], r3: v[2] }))), [true, 'ERG±1', null]);
  t = find('bruecke', 3, 'S', x => is(8, 5)(x) && x.data.stones.includes(3) && x.data.stones.includes(1));
  assert.deepStrictEqual([2, 3, 1].map(a => code(M.bruecke.check(t, a))), [true, 'ZERL_FALSCH', 'ZEHNERFREUND']);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['ZERL_FALSCH', 'ZEHNERFREUND', 'ZWISCHEN_10', 'ERG±1', 'MINUS_RICHTUNG'].includes(c));
});

test('Schrittprotokoll folgt dem Stand am Material', () => {
  const P = LA.app.protocol, pl = LA.app.plan('+', 8, 5), mi = LA.app.plan('−', 13, 5);
  assert.deepStrictEqual([8, 9, 10, 12, 13, 14, null].map(v => P(pl, v)), [[], ['8 + 1 = 9'], ['8 + 2 = 10'], ['8 + 2 = 10', '10 + 2 = 12'], ['8 + 2 = 10', '10 + 3 = 13'], ['8 + 2 = 10', '10 + 4 = 14'], []]);
  assert.deepStrictEqual([13, 11, 10, 8].map(v => P(mi, v)), [[], ['13 − 2 = 11'], ['13 − 3 = 10'], ['13 − 3 = 10', '10 − 2 = 8']]);
  for (const s of P(pl, 13).concat(P(mi, 8))) assert.ok(calc(s).ok);
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(5, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['doppel', 'geschickt', 'gleich', 'ueber', 'wege']);
});

console.log(n + ' Tests bestanden (b1_zehneruebergang).');
