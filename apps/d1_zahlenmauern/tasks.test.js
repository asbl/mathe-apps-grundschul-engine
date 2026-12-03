/* Generator- und Prüffunktions-Tests für D1 Zahlenmauern (T13.1, T13.2): node apps/d1_zahlenmauern/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const ZR = { 1: 20, 2: 100, 3: 100, 4: 1000, 5: 100, 6: 10000, 7: 1000000, 8: 10 };
/* unabhängig: Mauer von unten nach oben rechnen */
const up = (base, minus) => { const rows = [base]; while (rows[rows.length - 1].length > 1) { const p = rows[rows.length - 1], n = []; for (let i = 0; i + 1 < p.length; i++) n.push(minus ? Math.abs(p[i] - p[i + 1]) : p[i] + p[i + 1]); rows.push(n); } return rows; };
const wallOk = (d, level) => {
  const rows = up(d.base, d.minus); assert.deepStrictEqual(d.rows, rows);
  assert.strictEqual(d.b, d.base.length); assert.strictEqual(d.b, level === 3 || level === 4 ? 4 : d.b);
  for (const x of rows.flat()) int(x, d.minus ? 1 : 0, ZR[level]);      // Abnahme: Zahlenraumgrenze für ALLE Steine
  assert.strictEqual(d.top, rows[rows.length - 1][0]); assert.strictEqual(!!d.minus, level === 5);
  return rows;
};
/* alle Mauern (ganze Zahlen 0…max), die zu gegebenen Steinen passen – durch Probieren */
const countSolutions = (b, given, max) => { let n = 0; const rec = base => { if (base.length === b) { const rows = up(base); if (Object.keys(given).every(id => { const [r, i] = id.split(':').map(Number); return rows[r][i] === given[id]; })) n++; return; } for (let x = 0; x <= max && n < 2; x++) { const g0 = given['0:' + base.length]; if (g0 != null && g0 !== x) continue; rec(base.concat(x)); } }; rec([]); return n; };
const VERIFY = {
  hoch(t, level, lp) {
    const d = t.data, rows = wallOk(d, level);
    assert.deepStrictEqual(d.open, A.ids(d.b).filter(id => !id.startsWith('0:')));
    assert.deepStrictEqual(t.solution, rows.slice(1).flat());
    const w = t.solution.slice(); w[0] = d.minus ? d.base[0] + d.base[1] : Math.abs(d.base[0] - d.base[1]);
    if (w[0] !== t.solution[0]) assert.strictEqual(M.hoch.check(t, w).errorCode, 'RICHTUNG');
    const v = t.solution.slice(); v[v.length - 1] += 1; assert.strictEqual(M.hoch.check(t, v).errorCode, 'ADD_FEHLER');
    return 'm' + (d.base[0] + 2 * d.base[1] + 3 * d.base[2]) % 7;      // gleichmäßig über die Grundsteine (Decksteine häufen sich bei kleinem Zahlenraum)
  },
  luecken(t, level, lp) {
    const d = t.data, rows = wallOk(d, level);
    assert.strictEqual(d.given.length, d.b); assert.strictEqual(new Set(d.given.concat(d.open)).size, A.ids(d.b).length);
    assert.ok(d.given.some(id => !id.startsWith('0:')), 'mindestens eine Lücke unten');
    assert.ok(A.unique(d.given, d.b), 'Abnahme: eindeutig lösbar (Rang)');
    assert.deepStrictEqual(t.solution, d.open.map(id => { const [r, i] = id.split(':').map(Number); return rows[r][i]; }));
    if (lp === 'F') assert.strictEqual(d.open.filter(id => id.startsWith('0:')).length, 1, 'F-Profil: genau eine Lücke unten');
    return 'm' + (d.base[0] + 2 * d.base[1] + 3 * d.base[2]) % 7;
  },
  wenn(t, level, lp) {
    const d = t.data; wallOk(d, level);
    const base2 = d.base.slice(); base2[d.j] += d.dd; const top2 = up(base2).pop()[0];
    assert.strictEqual(t.solution, top2 - d.top, 'Veränderung durch Nachrechnen bestätigt'); assert.strictEqual(d.w * d.dd, t.solution);
    assert.ok(top2 <= ZR[level], 'auch die veränderte Mauer bleibt im Zahlenraum'); assert.strictEqual(Number(String(d.vars.top2).replace(/\D/g, '')), top2);
    return 'w' + d.w + 'd' + d.dd;
  },
  ziel(t, level, lp) {
    const d = t.data; int(d.z, 8, 100); assert.strictEqual(d.b, level === 3 ? 4 : 3);
    assert.strictEqual(d.ex.length, d.b); assert.ok(d.ex.every(x => Number.isInteger(x) && x >= 0)); assert.strictEqual(up(d.ex).pop()[0], d.z, 'Beispiel-Lösung stimmt');
    assert.ok(d.many && t.prompt.includes('viele Lösungen'), 'Abnahme: bewusst mehrdeutig, und so gekennzeichnet');
    const other = d.ex.slice(); if (other[0] > 0) { other[0]--; other[d.b - 1]++; assert.ok(M.ziel.check(t, other).ok, 'jede passende Mauer zählt'); }
    assert.ok(!M.ziel.check(t, d.ex.map((x, i) => (i ? x : x + 1))).ok);
    return 'z' + d.z % 7;
  },
  alle(t, level, lp) {
    const d = t.data; assert.strictEqual(d.set.length, 3); assert.strictEqual(new Set(d.set).size, 3); int(d.z, 4, ZR[level]);
    const sols = []; for (const a of d.set) for (const b of d.set) for (const c of d.set) if (up([a, b, c]).pop()[0] === d.z) sols.push([a, b, c].join(' | '));
    assert.deepStrictEqual(t.solution, sols.sort()); assert.ok(sols.length >= 2 && sols.length <= 4);
    assert.ok(t.prompt.includes('Finde alle')); assert.ok(!M.alle.check(t, sols.slice(1)).ok);
    return 'n' + d.z % 7;
  },
  forscher(t) {
    const d = t.data, k = t.kind, v = d.vars;
    if (k === 'deck3' || k === 'deck4') { assert.strictEqual(d.base.length, k === 'deck3' ? 3 : 4); assert.strictEqual(t.solution, up(d.base).pop()[0]); assert.strictEqual(M.forscher.check(t, d.base.reduce((a, b) => a + b, 0)).errorCode, 'ADD_FEHLER'); assert.ok(t.prompt.includes('ohne die Mauer zu bauen')); }
    if (k === 'warum') { assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Warum')); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3); }
    if (k === 'gerade') { assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards.map(String)).size, 6); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (up(c).pop()[0] % 2 === 0 ? i : -1)).filter(i => i >= 0)); assert.ok(t.solution.length >= 2 && t.solution.length <= 4); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'wachs') { const base = [5, 5, 5, 5], b2 = base.slice(); b2[d.j] += d.dd; assert.strictEqual(t.solution, up(b2).pop()[0] - up(base).pop()[0]); }
    return k;
  }
};
const COMP = { hoch: 'rechnen', luecken: 'ergaenzen', wenn: 'untersuchen', ziel: 'untersuchen', alle: 'untersuchen', forscher: 'forschen' };
/* kleine Zahlenräume: wenige mögliche Decksteine bzw. Veränderungen */
const LIMIT = { hoch: 0.42, luecken: 0.36, wenn: 0.36, ziel: 0.36, alle: 0.36 };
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
          for (const m of x.match(/(?<![+·] )\b\d+ · \d+ = \d+\b(?! [+·])/g) || []) { const q = /(\d+) · (\d+) = (\d+)/.exec(m); assert.strictEqual(+q[1] * +q[2], +q[3], 'Rechnung im Text: ' + x); }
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
      const r = new LA.engine.Round({ appId: 'd1', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});


test('Abnahme D1: Lückenmauern sind eindeutig lösbar (durch Probieren aller Mauern bestätigt)', () => {
  const rng = LA.rng.mulberry32(21);
  // Probieren im Bereich der möglichen Grundsteine (Stufe 1 bis 20, Stufe 2 bis 40, Vierer-Mauer bis 20)
  for (const [level, count, max] of [[1, 150, 20], [2, 40, 40], [3, 12, 20]]) for (let i = 0; i < count; i++) {
    const t = M.luecken.generate(level, ['F', 'S', 'Fuchs'][i % 3], rng), d = t.data, given = {};
    for (const id of d.given) { const [r, k] = id.split(':').map(Number); given[id] = d.rows[r][k]; }
    assert.strictEqual(countSolutions(d.b, given, max), 1, 'genau eine Mauer passt: ' + t.key);
  }
  // Rangprüfung: Deckstein + ein Grundstein reichen nicht, drei Grundsteine schon
  assert.deepStrictEqual([A.unique(['2:0', '0:0'], 3), A.unique(['0:0', '0:1', '0:2'], 3), A.unique(['2:0', '1:0', '1:1'], 3), A.unique(['2:0', '1:0', '0:0'], 3), A.unique(['3:0', '2:0', '2:1', '1:1'], 4)], [false, true, false, true, false]);
  assert.strictEqual(countSolutions(3, { '2:0': 10, '0:0': 2 }, 10) > 1, true, 'Deckstein + ein Grundstein: mehrdeutig (Mauerbauer)');
});

test('Zählzahlen und Mauerrechnung', () => {
  assert.deepStrictEqual([A.weights(3), A.weights(4), A.weights(5)], [[1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]);
  assert.deepStrictEqual([A.build([3, 5, 2]), A.build([9, 4, 6], true), A.ids(3), A.coef('1:1', 3), A.coef('2:0', 3), A.coef('2:1', 4)], [[[3, 5, 2], [8, 7], [15]], [[9, 4, 6], [5, 2], [3]], ['0:0', '0:1', '0:2', '1:0', '1:1', '2:0'], [0, 1, 1], [1, 2, 1], [0, 1, 2, 1]]);
  const rng = LA.rng.mulberry32(2);
  for (let i = 0; i < 2000; i++) { const b = 3 + i % 3, base = Array.from({ length: b }, () => rng.int(0, 30)), rows = A.build(base); assert.deepStrictEqual(rows, up(base)); assert.strictEqual(rows[b - 1][0], base.reduce((s, x, j) => s + x * A.weights(b)[j], 0), 'Deckstein = Grundsteine mal Zählzahlen'); }
});

test('Mauerbauer: Code, Lösbarkeit, Kontrolle', () => {
  assert.deepStrictEqual([A.encode({ '0:0': 12, '0:1': 5, '0:2': 8 }), A.encode({ '2:0': 20, '0:1': 4 }), A.encode({})], ['ZM-3-12-5-8', 'ZM-3-x-4-x-x-x-20', 'ZM-3']);
  assert.deepStrictEqual([A.decode('ZM-3-12-5-8'), A.decode(' zm-3-x-4-x-x-x-20 '), A.decode('ZM-3'), A.decode('ZM-4-1-2'), A.decode('ZM-3-1-2-3-4-5-6-7'), A.decode('ZM-3-1234'), A.decode('hallo')], [{ '0:0': 12, '0:1': 5, '0:2': 8 }, { '0:1': 4, '2:0': 20 }, {}, null, null, null, null]);
  const rng = LA.rng.mulberry32(6);
  for (let i = 0; i < 500; i++) { const rows = A.build([rng.int(0, 40), rng.int(0, 40), rng.int(0, 40)]), vals = {}; for (const id of rng.shuffle(A.ids(3)).slice(0, rng.int(1, 5))) { const [r, k] = id.split(':').map(Number); vals[id] = rows[r][k]; } assert.deepStrictEqual(A.decode(A.encode(vals)), vals, 'Code hin und zurück'); const s = A.solvable(vals); assert.ok(s, 'lösbar'); for (const id in vals) { const [r, k] = id.split(':').map(Number); assert.strictEqual(s[r][k], vals[id]); } assert.deepStrictEqual(s, up(s[0])); }
  assert.deepStrictEqual([!!A.solvable({ '2:0': 5, '0:1': 4 }), !!A.solvable({ '1:0': 3, '0:0': 5 }), !!A.solvable({ '2:0': 20, '0:1': 4 }), !!A.solvable({ '2:0': 10, '1:0': 4, '1:1': 5 }), !!A.solvable({ '1:0': 7, '1:1': 2, '0:1': 5 })], [false, false, true, false, false]);
  assert.deepStrictEqual([A.complete({ '0:0': 1, '0:1': 2, '0:2': 3, '1:0': 3, '1:1': 5, '2:0': 8 }), A.complete({ '0:0': 1, '0:1': 2, '0:2': 3, '1:0': 3, '1:1': 5, '2:0': 9 }), A.complete({ '0:0': 1, '0:1': 2, '0:2': 3, '1:0': 3, '1:1': 5 })], [true, false, false]);
});

test('Prüffunktionen: Fehlertypen', () => {
  const code = r => (r.ok ? true : r.errorCode || null);
  const t = M.luecken.generate(1, 'S', LA.rng.mulberry32(1));
  Object.assign(t.data, { b: 3, base: [3, 5, 2], rows: [[3, 5, 2], [8, 7], [15]], given: ['0:0', '1:0', '2:0'], open: ['0:1', '0:2', '1:1'] }); t.solution = [5, 2, 7];
  assert.deepStrictEqual([[5, 2, 7], [11, 2, 7], [4, 2, 7], [5, 2, 23], [5, 2, 6], [5, 3, 7]].map(a => code(M.luecken.check(t, a))), [true, 'RICHTUNG', 'ERGAENZ_FEHLER', 'RICHTUNG', 'ADD_FEHLER', 'ERGAENZ_FEHLER']);
  const kept = [], a = M.alle.generate(1, 'S', LA.rng.mulberry32(1)); Object.assign(a.data, { set: [2, 5, 8], z: 20 });
  assert.deepStrictEqual([M.alle.keep(a, kept, [2, 5, 2]), M.alle.keep(a, kept, [2, 5, 8]), M.alle.keep(a, kept, [2, 5, 8]), M.alle.keep(a, kept, [8, 2, 8]), kept], ['Bei dieser Mauer ist der Deckstein 14, nicht 20.', null, 'Diese Mauer hast du schon.', null, ['2 | 5 | 8', '8 | 2 | 8']]);
  assert.deepStrictEqual(A.solutions([2, 5, 8], 20).map(w => w.join('')), ['258', '282', '555', '828', '852']);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['ADD_FEHLER', 'ERGAENZ_FEHLER', 'RICHTUNG'].includes(c));
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(3, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['deck3', 'deck4', 'gerade', 'wachs', 'warum']);
});

console.log(n + ' Tests bestanden (d1_zahlenmauern).');
