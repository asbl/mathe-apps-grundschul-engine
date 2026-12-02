/* Generator- und Prüffunktions-Tests für A4 Zahlenhaus (T13.1, T13.2): node apps/a4_zahlenhaus/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/tokenfield.js', 'components/numberhouse.js', 'components/shakebox.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, NH = LA.NumberHouse, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const inRange = (x, max, min) => assert.ok(Number.isInteger(x) && x >= (min == null ? 0 : min) && x <= max, `Zahl ${x} außerhalb ${min == null ? 0 : min}…${max}`);
/* unabhängige Angabe: erlaubte Hauszahlen je Stufe */
const HOUSE = { 1: [2, 5], 2: [6, 10], 3: [10, 10], 4: [11, 20], 5: [20, 20], 6: [2, 5] };
const house = (x, level) => inRange(x, HOUSE[level][1], HOUSE[level][0]);
const sums = (floors, x) => floors.every(f => f[0] + f[1] === x && f[0] >= 0 && f[1] >= 0);
const uniq = list => new Set(list.map(String)).size === list.length;
LA.app.setTausch(false);

const VERIFY = {
  schuetteln(t, level) {
    const d = t.data; house(d.n, level); assert.strictEqual(d.a + d.b, d.n); inRange(d.a, d.n);
    assert.ok(d.house.length >= 1 && d.house.length <= 3 && sums(d.house, d.n) && uniq(d.house), 'Haus: 1 bis 3 verschiedene richtige Stockwerke');
    const inHouse = d.house.some(f => f[0] === d.a), swapIn = d.house.some(f => f[0] === d.b && d.a !== d.b);
    if (t.kind === 'neu') { assert.ok(!inHouse && !swapIn, 'neu: weder die Zerlegung noch ihre Tauschzerlegung steht im Haus'); assert.deepStrictEqual(t.solution, [d.a, d.b]); }
    if (t.kind === 'dup') { assert.ok(inHouse); assert.strictEqual(t.solution, 'dup'); }
    if (t.kind === 'tausch') { assert.ok(!inHouse && swapIn && d.a !== d.b); assert.deepStrictEqual(t.solution, [d.a, d.b], 'Einstellung „eigene Zerlegung“: eintragen'); }
    assert.ok(!M.schuetteln.check(t, t.kind === 'dup' ? [d.a, d.b] : 'dup').ok);
    return t.kind;
  },
  haus(t, level, lp) {
    const d = t.data; house(d.n, level); assert.strictEqual(d.a + d.b, d.n); inRange(d.a, d.n);
    if (level === 4) assert.ok(d.a === 10 || d.b === 10, 'Stufe 4: die 10 ist ein Teil');
    assert.strictEqual(t.solution, d.side === 'a' ? d.a : d.b); assert.strictEqual(d.g, d.n - t.solution);
    assert.strictEqual(d.floors.length, lp === 'F' ? 2 : 3);
    const ask = d.floors[d.at]; assert.strictEqual(ask[d.side], null); assert.strictEqual(ask[d.side === 'a' ? 'b' : 'a'], d.g);
    const rest = d.floors.filter((f, i) => i !== d.at).map(f => [f.a, f.b]);
    assert.ok(sums(rest, d.n) && uniq(rest) && rest.every(f => f[0] !== d.a), 'übrige Stockwerke stimmen und verraten die Lösung nicht');
    return level === 4 ? d.side + (d.a === 10) + d.n % 4 : d.side + t.solution % 4;
  },
  versteckt(t, level) {
    const d = t.data; house(d.n, level); assert.strictEqual(d.a + d.b, d.n); inRange(d.a, d.n);
    assert.strictEqual(t.solution, d.side === 'rechts' ? d.b : d.a); assert.strictEqual(d.g + t.solution, d.n);
    assert.ok(t.prompt.includes(String(d.n)) && t.prompt.includes(d.side === 'rechts' ? 'Links sind ' + d.a : 'Rechts sind ' + d.b));
    return d.side[0] + t.solution % 4;
  },
  ordnen(t, level, lp) {
    const d = t.data; house(d.n, level);
    const m = Math.min(d.n + 1, lp === 'F' ? 4 : lp === 'Fuchs' ? 6 : 5);
    assert.strictEqual(d.run.length, m); assert.ok(sums(d.run, d.n));
    d.run.forEach((f, i) => { if (i) assert.strictEqual(f[0], d.run[i - 1][0] + 1, 'Reihe ohne Lücke'); });
    if (t.kind === 'sort') {
      assert.deepStrictEqual(d.order.map(f => f[0]).sort((x, y) => x - y), d.run.map(f => f[0]));
      assert.ok(!NH.isSorted(d.order.map(f => ({ a: f[0], b: f[1] }))), 'Stockwerke liegen ungeordnet vor');
      assert.ok(M.ordnen.check(t, t.solution.slice().reverse()).ok, 'auch absteigend geordnet zählt');
      assert.strictEqual(M.ordnen.check(t, d.order.map(f => f[0])).errorCode, 'UNVOLLST');
      return 's' + d.n + '-' + d.order[0][0];                    // Klasse: Hauszahl und oberstes Stockwerk
    }
    assert.deepStrictEqual(t.solution, d.run[d.gi]); if (m >= 3) assert.ok(d.gi > 0 && d.gi < m - 1, 'Lücke liegt innen');
    return 'f' + d.n + '-' + d.a;
  },
  falsch(t, level, lp) {
    const d = t.data; house(d.n, level);
    assert.strictEqual(d.floors.length, Math.min(d.n + 1, lp === 'F' ? 3 : 4));
    const bad = d.floors.map((f, i) => (f.a + f.b !== d.n ? i : -1)).filter(i => i >= 0);
    assert.deepStrictEqual(bad, [d.wi], 'genau ein falsches Stockwerk'); assert.strictEqual(t.solution, d.wi);
    assert.ok(uniq(d.floors.map(f => f.a)) && d.floors.every(f => f.a >= 0 && f.b >= 0 && f.a <= d.n));
    assert.ok(Math.abs(d.w - d.b) <= 2 && d.w !== d.b); assert.strictEqual(d.a + d.b, d.n);
    if (level === 4) assert.ok(d.floors.some(f => f.a === 10));
    assert.ok(!M.falsch.check(t, null).ok && !M.falsch.check(t, (d.wi + 1) % d.floors.length).ok);
    return 'w' + d.wi + (d.w > d.b ? '+' : '−');             // Klasse: Platz des falschen Stockwerks und Richtung des Fehlers
  },
  blitz(t, level) {
    const d = t.data; assert.strictEqual(d.n, level === 3 ? 10 : 20); inRange(d.a, d.n); assert.strictEqual(t.solution, d.n - d.a);
    assert.strictEqual(t.prompt, d.a + ' + _ = ' + d.n);
    return 'b' + d.a;
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    const count = x => { let c = 0; for (let a = 0; a <= x; a++) for (let b = 0; b <= x; b++) if (a + b === x) c++; return c; };
    if (k === 'anzahl') { assert.strictEqual(t.solution, count(d.n)); assert.ok(d.vars.x !== d.vars.y && d.vars.x + d.vars.y === d.n); }
    if (k === 'warum') { assert.strictEqual(t.solution, 'a'); assert.strictEqual(d.vars.s, count(d.n)); assert.deepStrictEqual(t.choices.map(c => c.value).sort(), ['a', 'b', 'c']); assert.ok(t.prompt.includes('Begründung')); }
    if (k === 'finde') {
      assert.strictEqual(d.nums.length, 7); assert.ok(uniq(d.nums));
      assert.deepStrictEqual(t.solution, d.nums.filter(x => x <= d.n && (d.n - x) % 2 === 0)); assert.ok(t.solution.length >= 2 && t.solution.length <= 3);
      assert.ok(d.nums.includes(d.n + 2), 'Falle: Zahl größer als die Hauszahl'); assert.ok(t.prompt.includes('alle'));
      assert.ok(!M.forscher.check(t, t.solution.slice(1)).ok && !M.forscher.check(t, d.nums).ok);
    }
    if (k === 'drei') { assert.strictEqual(d.a + d.b + t.solution, d.n); assert.ok(d.a >= 1 && d.b >= 1 && t.solution >= 1); }
    if (k === 'dreianz') { let c = 0; for (let b = 0; b <= d.n; b++) for (let e = 0; e <= d.n; e++) if (1 + b + e === d.n) c++; assert.strictEqual(t.solution, c); }
    return k;
  }
};
const COMP = { schuetteln: 'zerlegen', haus: 'zerlegen', versteckt: 'zerlegen', ordnen: 'system', falsch: 'system', blitz: 'freunde', forscher: 'forschen' };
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
      const limit = meta.id === 'schuetteln' ? 0.62 : 0.30;      // Schütteln: neue Zerlegungen sollen überwiegen (Klassen: neu / doppelt / Tausch)
      assert.ok(max <= limit, `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 200)})`);
      pools[meta.id + level + lp] = keys.size;
      const a = LA.rng.mulberry32(5), c = LA.rng.mulberry32(5);
      for (let i = 0; i < 300; i++) assert.strictEqual(mode.generate(level, lp, a).key, mode.generate(level, lp, c).key, 'nicht deterministisch');
    });
  }
}

test('Schütteln: die linke Anzahl ist gleichmäßig verteilt (keine Zerlegung über 30 %)', () => {
  for (const level of [1, 2]) {
    const rng = LA.rng.mulberry32(7), c = {};
    for (let i = 0; i < N; i++) { const t = M.schuetteln.generate(level, 'S', rng), k = t.data.n + ':' + t.data.a; c[k] = (c[k] || 0) + 1; }
    assert.ok(Math.max(...Object.values(c)) / N <= 0.3);
  }
});

test('Runden: keine Wiederholung derselben Aufgabe, solange der Vorrat reicht', () => {
  for (const meta of manifest.modes.filter(m => !m.free)) for (const level of meta.levels) for (const [lp, size] of [['F', 5], ['S', 8], ['Fuchs', 6]]) {
    if (!meta.profiles.includes(lp)) continue;
    for (let seed = 1; seed <= 100; seed++) {
      const r = new LA.engine.Round({ appId: 'a4', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});

test('Prüffunktionen: Fehlertypen', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(99); for (let i = 0; i < 600000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? true : r.errorCode || null);
  // Schütteln
  let t = find('schuetteln', 2, 'S', x => x.kind === 'neu' && x.data.n === 8 && x.data.a === 3);
  assert.deepStrictEqual([[3, 5], [5, 3], [3, 4], 'dup'].map(a => code(M.schuetteln.check(t, a))), [true, null, 'TEIL_GANZES', 'DOPPELT']);
  assert.strictEqual(M.schuetteln.check(t, [3, 5]).praise, 'Richtig. 8 = 3 + 5. Das Stockwerk ist neu.');
  t = find('schuetteln', 2, 'S', x => x.kind === 'dup');
  assert.deepStrictEqual(['dup', [t.data.a, t.data.b]].map(a => code(M.schuetteln.check(t, a))), [true, 'DOPPELT'], 'doppelte Zerlegung wird nicht als neu gewertet');
  // Tauschzerlegung: Einstellung entscheidet
  t = find('schuetteln', 2, 'S', x => x.kind === 'tausch');
  assert.deepStrictEqual(['dup', [t.data.a, t.data.b]].map(a => code(M.schuetteln.check(t, a))), ['DOPPELT', true], 'eigene Zerlegung: eintragen');
  LA.app.setTausch(true);
  const t2 = find('schuetteln', 2, 'S', x => x.kind === 'tausch');
  assert.strictEqual(t2.key, t.key);
  assert.deepStrictEqual(['dup', [t2.data.a, t2.data.b]].map(a => code(M.schuetteln.check(t2, a))), [true, 'DOPPELT'], 'gleiche Zerlegung: steht schon im Haus');
  assert.ok(M.schuetteln.check(t2, 'dup').praise.includes('Tauschzerlegung'));
  LA.app.setTausch(false);
  // Haus
  t = find('haus', 2, 'S', x => x.data.n === 9 && x.data.a === 4 && x.data.side === 'b');
  assert.deepStrictEqual([5, 9, 13, 6, 4, 2].map(a => code(M.haus.check(t, a))), [true, 'TEIL_GANZES', 'TEIL_GANZES', 'Z±1', 'Z±1', null]);
  t = find('haus', 3, 'S', x => x.data.a === 7 && x.data.side === 'b');
  assert.deepStrictEqual([3, 4, 10, 1].map(a => code(M.haus.check(t, a))), [true, 'ZEHNERFREUND', 'TEIL_GANZES', 'ZEHNERFREUND']);
  assert.strictEqual(M.haus.praise(t), 'Richtig. 7 und 3 sind Zehnerfreunde.');
  t = find('haus', 5, 'S', x => x.data.a === 13 && x.data.side === 'b');
  assert.deepStrictEqual([7, 6].map(a => code(M.haus.check(t, a))), [true, 'ZEHNERFREUND']); assert.ok(M.haus.praise(t).includes('Zwanzigerfreunde'));
  // Versteckt
  t = find('versteckt', 2, 'S', x => x.data.n === 8 && x.data.a === 3 && x.data.side === 'rechts');
  assert.deepStrictEqual([5, 8, 11, 4, 1].map(a => code(M.versteckt.check(t, a))), [true, 'TEIL_GANZES', 'TEIL_GANZES', 'Z±1', null]);
  // Ordnen: Lücke
  t = find('ordnen', 2, 'S', x => x.kind === 'fehlt' && x.data.n === 8);
  const d = t.data, other = d.run.find(f => f[0] !== d.a), out = NH.splits(8).find(s => !d.run.some(f => f[0] === s[0]));
  assert.deepStrictEqual([[d.a, d.b], [d.a, d.b + 1], other, out].map(a => code(M.ordnen.check(t, a))), [true, 'TEIL_GANZES', 'DOPPELT', 'UNVOLLST']);
  // Falsches Fenster
  t = find('falsch', 2, 'S', () => true);
  assert.deepStrictEqual([t.data.wi, (t.data.wi + 1) % 4, null].map(a => code(M.falsch.check(t, a))), [true, 'TEIL_GANZES', null]);
  // Blitz
  t = find('blitz', 3, 'S', x => x.data.a === 7);
  assert.deepStrictEqual([3, 4, 10, 17].map(a => code(M.blitz.check(t, a))), [true, 'ZEHNERFREUND', 'TEIL_GANZES', 'TEIL_GANZES']);
  // Forscher
  t = find('forscher', 2, 'Fuchs', x => x.kind === 'anzahl' && x.data.n === 10);
  assert.deepStrictEqual([11, 10, 9, 5].map(a => code(M.forscher.check(t, a))), [true, 'UNVOLLST', 'UNVOLLST', null]);
  t = find('forscher', 2, 'Fuchs', x => x.kind === 'warum');
  assert.deepStrictEqual(['a', 'b', 'c'].map(a => code(M.forscher.check(t, a))), [true, null, 'UNVOLLST']);
  t = find('forscher', 2, 'Fuchs', x => x.kind === 'drei' && x.data.n === 10 && x.data.a === 2 && x.data.b === 3);
  assert.deepStrictEqual([5, 8, 7, 10, 6].map(a => code(M.forscher.check(t, a))), [true, 'TEIL_GANZES', 'TEIL_GANZES', 'TEIL_GANZES', 'Z±1']);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['TEIL_GANZES', 'DOPPELT', 'UNVOLLST', 'ZEHNERFREUND', 'Z±1'].includes(c));
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(2, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['anzahl', 'drei', 'dreianz', 'finde', 'warum']);
});

test('Zahlenhaus und Schüttelbox: Rechnen', () => {
  assert.deepStrictEqual(NH.splits(3), [[0, 3], [1, 2], [2, 1], [3, 0]]);
  for (let x = 0; x <= 20; x++) assert.strictEqual(NH.splits(x).length, x + 1);
  assert.deepStrictEqual([NH.key(3, 4), NH.key(4, 3), NH.key(4, 3, true), NH.key(3, 4, true)], ['3|4', '4|3', '3|4', '3|4']);
  const fl = [{ a: 3, b: 4 }, { a: 0, b: 7 }];
  assert.deepStrictEqual([NH.has(fl, 3, 4), NH.has(fl, 4, 3), NH.has(fl, 4, 3, true), NH.has(fl, 7, 0, true), NH.has(fl, 5, 2, true)], [true, false, true, true, false]);
  assert.strictEqual(NH.missing(7, fl).length, 6); assert.strictEqual(NH.missing(7, fl, true).length, 4, 'Tausch gleich: 7|0 und 4|3 fehlen nicht mehr');
  const F = (...a) => a.map(x => ({ a: x, b: 9 - x }));
  assert.deepStrictEqual([NH.isSorted(F(2, 3, 4)), NH.isSorted(F(4, 3, 2)), NH.isSorted(F(2, 4, 3)), NH.isSorted(F(2, 4, 6)), NH.isSorted(F(5))], [true, true, false, false, true]);
  assert.deepStrictEqual(NH.wrong(9, [{ a: 4, b: 5 }, { a: 3, b: 5 }, { a: null, b: 2 }]), [1]);
  const SB = LA.ShakeBox, rng = LA.rng.mulberry32(1), c = new Array(11).fill(0);
  for (let i = 0; i < 11000; i++) { const l = SB.split(10, rng); c[l]++; const p = SB.places(l, rng); assert.strictEqual(new Set(p).size, l); assert.ok(p.every(x => x >= 0 && x < 20)); }
  assert.ok(Math.min(...c) > 800 && Math.max(...c) < 1200, 'jede Zerlegung der 10 kommt beim Schütteln etwa gleich oft');
  assert.strictEqual(SB.places(20, rng).length, 20, 'bis zu 20 Plättchen auf einer Seite');
});

test('W-A4: Stufe 6 mit Bildern – vor Stufe 1, vorgelesen, ein Gegenstand pro Bild, Texte ohne „Plättchen“', () => {
  const lv = LA.engine.orderedLevels(manifest);
  assert.deepStrictEqual(lv.map(l => l.id), [6, 1, 2, 3, 4, 5], 'Stufe 6 steht vor Stufe 1');
  assert.strictEqual(lv[0].vorlesen, true);
  for (const id of manifest.symbole) assert.ok(LA.app.BILD[id], 'Mehrzahl für ' + id);
  assert.deepStrictEqual(manifest.symbole.slice().sort(), Object.keys(LA.app.BILD).sort());
  const ord = manifest.modes.find(m => m.id === 'ordnen');
  assert.ok(!ord.levels.includes(6), 'kein Ordnen in Stufe 6');
  for (const m of ['schuetteln', 'versteckt']) {
    const rng = LA.rng.mulberry32(66), seen = new Set();
    for (let i = 0; i < 2000; i++) {
      const t = M[m].generate(6, 'F', rng), w = LA.app.BILD[t.data.sym];
      assert.ok(w, 'Bild gewählt'); seen.add(t.data.sym);
      for (const x of [t.prompt].concat(t.hints.map(h => h.text))) assert.ok(!/Plättchen/.test(x), 'Bildtext ohne Plättchen: ' + x);
      if (m === 'versteckt' || t.hints[0].text.includes('Zähle')) assert.ok((t.prompt + t.hints[0].text).includes(w), 'Gegenstand wird genannt');
    }
    assert.strictEqual(seen.size, manifest.symbole.length, 'alle Bilder kommen vor');
    const t1 = M[m].generate(1, 'F', LA.rng.mulberry32(3));
    assert.ok(!t1.data.sym, 'Stufe 1 bleibt bei Plättchen');
  }
});

test('W-A4: Ordnen nie mit Hauszahl 2 (zu wenig Zerlegungen)', () => {
  const rng = LA.rng.mulberry32(2);
  for (const lp of ['F', 'S', 'Fuchs']) for (let i = 0; i < 3000; i++) assert.ok(M.ordnen.generate(1, lp, rng).data.n >= 3);
});

test('Leitner-Kartei für den Blitz: sofort und schnell → weiter, falsch → Fach 1', () => {
  const L = new LA.engine.Leitner(), k = LA.app.cardKey(10, 7);
  L.add(k, 100);
  assert.deepStrictEqual([L.answer(k, true, true, 100), L.answer(k, true, false, 101), L.answer(k, true, true, 102), L.answer(k, false, false, 104)], [2, 2, 3, 1]);
  assert.strictEqual(k, 'a4:10:7'); assert.ok(LA.app.FAST_MS <= 3000);
});

console.log(n + ' Tests bestanden (a4_zahlenhaus).');
