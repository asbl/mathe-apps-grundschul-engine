/* Generator- und Prüffunktions-Tests für D4 Zauberquadrate (T13.1, T13.2): node apps/d4_zauberquadrate/tasks.test.js */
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

/* unabhängig: Zauberquadrat-Eigenschaft über Zeilen, Spalten, Diagonalen als Koordinaten */
const at = (q, r, c) => q[3 * r + c];
const zauber = q => { if (q.length !== 9 || q.some(x => !Number.isInteger(x))) return false; const s = at(q, 0, 0) + at(q, 0, 1) + at(q, 0, 2); for (let i = 0; i < 3; i++) { if (at(q, i, 0) + at(q, i, 1) + at(q, i, 2) !== s) return false; if (at(q, 0, i) + at(q, 1, i) + at(q, 2, i) !== s) return false; } return at(q, 0, 0) + at(q, 1, 1) + at(q, 2, 2) === s && at(q, 0, 2) + at(q, 1, 1) + at(q, 2, 0) === s; };
const numOf = ds => Number(ds.join(''));
const allPerms = ds => { if (ds.length <= 1) return [ds.slice()]; const out = []; for (let i = 0; i < ds.length; i++) for (const p of allPerms(ds.slice(0, i).concat(ds.slice(i + 1)))) out.push([ds[i]].concat(p)); return out; };
/* alle Zauberquadrate, die zu den gegebenen Feldern passen (Zahlen 0 bis max), durch Probieren von Mitte und zwei Feldern */
function completions(given, max) {
  const out = new Set();
  for (let c = 0; c <= max; c++) { if (given[4] != null && given[4] !== c) continue; for (let x = 0; x <= max; x++) { if (given[0] != null && given[0] !== x) continue; for (let y = 0; y <= max; y++) { if (given[1] != null && given[1] !== y) continue; const z = 3 * c - x - y, q = [x, y, z, 0, c, 0, 0, 0, 0]; q[8] = 2 * c - x; q[7] = 2 * c - y; q[6] = 2 * c - z; q[3] = 3 * c - x - q[6]; q[5] = 3 * c - z - q[8]; if (q.some(v => v < 0) || !zauber(q)) continue; if (given.every((g, i) => g == null || g === q[i])) { out.add(q.join()); if (out.size > 2) return out; } } } }
  return out;
}
let CN = 0;
const VERIFY = {
  fuellen(t, level, lp) {
    const d = t.data; assert.ok(zauber(d.q)); assert.strictEqual(new Set(d.q).size, 9); for (const x of d.q) int(x, 1, { 1: 20, 2: 100, 3: 10000, 4: 1000000 }[level]); if (level >= 3) assert.ok(d.q.every(x => x % (level === 3 ? 100 : 10000) === 0), 'Stufenzahlen'); assert.strictEqual(d.s, d.q[0] + d.q[1] + d.q[2]); assert.strictEqual(d.s, 3 * d.q[4], 'Zauberzahl = 3 · Mitte');
    assert.strictEqual(d.open.length, lp === 'F' ? d.open.length : lp === 'S' ? 4 : 5); int(d.open.length, 2, 5); assert.strictEqual(d.showSum, lp !== 'Fuchs');
    d.given.forEach((x, i) => assert.strictEqual(x, d.open.includes(i) ? null : d.q[i])); assert.deepStrictEqual(t.solution, d.open.map(i => d.q[i]));
    if (!d.showSum) assert.ok(A.LINES.some(l => l.every(i => d.given[i] != null)), 'ohne Zauberzahl steht eine volle Linie da');
    // genau eine Lösung (Stichprobe durch Probieren)
    if (level <= 2 && CN++ % 60 === 0) { const sols = completions(d.given, level === 1 ? 40 : 160); assert.ok(d.showSum ? [...sols].filter(s => { const q = s.split(',').map(Number); return q[0] + q[1] + q[2] === d.s; }).length === 1 : sols.size === 1, 'eindeutig lösbar'); }
    assert.ok(M.fuellen.check(t, t.solution.map(String)).ok); const w = t.solution.slice(); w[0] += 1; assert.strictEqual(M.fuellen.check(t, w).errorCode, 'ZAUBER_SUMME'); assert.ok(!M.fuellen.check(t, t.solution.map(() => '')).errorCode);
    assert.ok(t.hints[0].text.includes('bis ' + (level >= 3 ? LA.fmt(d.s) : d.s)));
    return 'k' + d.open.length + 'm' + (level >= 3 ? d.q[4] / (level === 3 ? 100 : 10000) : d.q[4]) % 4;
  },
  legen(t, level, lp) {
    const d = t.data; assert.ok(zauber(d.example)); assert.deepStrictEqual(d.example.slice().sort(), [1, 2, 3, 4, 5, 6, 7, 8, 9]); assert.strictEqual(d.example[4], 5);
    assert.strictEqual(d.given.filter(x => x != null).length, { F: 3, S: 1, Fuchs: 0 }[lp]); d.given.forEach((x, i) => assert.ok(x == null || x === d.example[i]));
    // jede Drehung und Spiegelung, die zu den Vorgaben passt, zählt
    let q = [2, 7, 6, 9, 5, 1, 4, 3, 8], n2 = 0; for (let i = 0; i < 8; i++) { if (i === 4) q = [q[2], q[1], q[0], q[5], q[4], q[3], q[8], q[7], q[6]]; q = [q[6], q[3], q[0], q[7], q[4], q[1], q[8], q[5], q[2]]; const fits = d.given.every((x, k) => x == null || x === q[k]); assert.strictEqual(M.legen.check(t, { q }).ok, fits); if (fits) n2++; } assert.ok(n2 >= 1);
    assert.strictEqual(M.legen.check(t, { q: [1, 2, 3, 4, 5, 6, 7, 8, 9] }).errorCode, lp === 'Fuchs' ? 'ZAUBER_SUMME' : 'ZAUBER_SUMME'); assert.strictEqual(M.legen.check(t, { q: [5, 5, 5, 5, 5, 5, 5, 5, 5] }).errorCode, 'ZAUBER_DOPPELT'); assert.ok(!M.legen.check(t, { q: d.given }).ok || lp === 'X');
    return 'e' + d.example[0];
  },
  wenn(t, level, lp) {
    const d = t.data; assert.ok(zauber(d.q)); assert.strictEqual(d.s, 3 * d.q[4]);
    if (d.kind === 'plus') { assert.ok(zauber(d.after)); assert.deepStrictEqual(d.after, d.q.map(x => x + d.k)); assert.strictEqual(t.solution, d.after[0] + d.after[1] + d.after[2]); }
    if (d.kind === 'mal') { assert.ok(zauber(d.after) && lp !== 'F'); assert.strictEqual(t.solution, d.after[2] + d.after[4] + d.after[6]); assert.deepStrictEqual(d.after, d.q.map(x => 2 * x)); }
    if (d.kind === 'mitte') { assert.strictEqual(t.solution, d.q[4]); assert.ok(t.prompt.includes(String(d.s))); }
    int(t.solution, 1, 999);
    return d.kind + t.solution % 5;      // Zauberzahlen sind Vielfache von 3 – daher Rest bei 5
  },
  groesste(t, level, lp) {
    const d = t.data, n2 = d.ds.length; assert.strictEqual(n2, level === 1 ? (lp === 'F' ? 2 : 3) : (lp === 'F' ? 3 : 4)); for (const x of d.ds) int(x, 0, 9);
    const all = allPerms(d.ds).filter(p => p[0] !== 0).map(numOf), want = d.max ? Math.max(...all) : Math.min(...all); assert.strictEqual(numOf(t.solution), want); assert.strictEqual(t.solution.length, n2);
    assert.ok(M.groesste.check(t, t.solution).ok); assert.notDeepStrictEqual(d.ds, t.solution, 'Karten liegen nicht schon richtig');
    const rev = t.solution.slice().reverse(); if (numOf(rev) !== want || rev[0] === 0) assert.strictEqual(M.groesste.check(t, rev).errorCode, rev[0] === 0 ? 'NULL_VORN' : 'STELLENWERT');
    if (d.ds.includes(0) && !d.max) { const z = d.ds.slice().sort((x, y) => x - y); assert.strictEqual(M.groesste.check(t, z).errorCode, 'NULL_VORN'); assert.ok(t.hints[0].text.includes('nicht mit 0')); }
    assert.ok(!M.groesste.check(t, t.solution.slice(1)).ok);
    return (d.max ? 'max' : 'min') + t.solution[0] % 3;
  },
  ziel(t, level, lp) {
    const d = t.data, hf = d.half; assert.strictEqual(hf, lp === 'F' ? 2 : 3); assert.strictEqual(new Set(d.ds).size, 2 * hf);
    let bestD = Infinity; for (const p of allPerms(d.ds)) { if (p[0] === 0 || p[hf] === 0) continue; bestD = Math.min(bestD, Math.abs(numOf(p.slice(0, hf)) + numOf(p.slice(hf)) - d.t)); }
    assert.strictEqual(d.best.dist, bestD, 'beste Summe durch Probieren aller Möglichkeiten'); assert.strictEqual(Math.abs(d.best.x + d.best.y - d.t), bestD); assert.strictEqual(d.best.s, d.best.x + d.best.y);
    const r = M.ziel.check(t, t.solution); assert.ok(r.ok && r.praise.includes('Näher an ' + d.t + ' geht es nicht'));
    // weit daneben zählt nicht; Null vorn wird benannt
    const sorted = d.ds.slice().sort((x, y) => y - x), far = Math.abs(numOf(sorted.slice(0, hf)) + numOf(sorted.slice(hf)) - d.t); if (sorted[hf] !== 0) assert.strictEqual(M.ziel.check(t, sorted).ok, far <= bestD + d.tol);
    if (d.ds.includes(0)) { const z = [0].concat(d.ds.filter(x => x !== 0)); assert.strictEqual(M.ziel.check(t, z).errorCode, 'NULL_VORN'); }
    return 't' + d.t + (bestD === 0 ? 'x' : '');
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'mitte') { assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Begründe')); }
    if (k === 'anzahl') { const all = new Set(allPerms(d.ds).filter(p => p[0] !== 0).map(numOf)); assert.strictEqual(t.solution, all.size); assert.ok([3, 4, 6].includes(all.size)); assert.deepStrictEqual(d.all, [...all].sort((x, y) => x - y)); }
    if (k === 'finde') { assert.strictEqual(d.cards.length, 4); assert.deepStrictEqual(t.solution, d.cards.map((q, i) => (zauber(q) ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 1, 3); assert.ok(t.prompt.includes('Finde alle')); for (const q of d.cards) assert.strictEqual(new Set(q).size, 9); }
    if (k === 'zahl') { let s = 0; for (let x = d.a; x <= d.a + 8; x++) s += x; assert.strictEqual(t.solution, s / 3); }
    if (k === 'ecke') { const corners = new Set(); for (const p of allPerms([1, 2, 3, 4, 5, 6, 7, 8, 9].slice(0, 0))) void p; let q = [2, 7, 6, 9, 5, 1, 4, 3, 8]; for (let i = 0; i < 8; i++) { if (i === 4) q = [q[2], q[1], q[0], q[5], q[4], q[3], q[8], q[7], q[6]]; q = [q[6], q[3], q[0], q[7], q[4], q[1], q[8], q[5], q[2]]; [0, 2, 6, 8].forEach(c => corners.add(q[c])); } assert.deepStrictEqual(t.solution, [...corners].sort()); assert.ok(t.prompt.includes('Finde alle')); }
    return k;
  }
};
/* Erweiterung 1.1 (W-D4): Ziffernkarten-Produkt – bestes Produkt durch Probieren aller Anordnungen */
VERIFY.malkarten = (t) => {
  const ds = t.data.ds; let best = null;
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) for (let e = 0; e < 4; e++) { if (new Set([a, b, c, e]).size < 4) continue; const p = (10 * ds[a] + ds[b]) * (10 * ds[c] + ds[e]); if (best == null || (t.kind === 'gross' ? p > best : p < best)) best = p; }
  assert.strictEqual(t.data.best, best); const sol = t.solution; assert.strictEqual((10 * sol[0] + sol[1]) * (10 * sol[2] + sol[3]), best);
  assert.strictEqual(M.malkarten.check(t, [sol[1], sol[0], sol[2], sol[3]]).errorCode, (10 * sol[1] + sol[0]) * (10 * sol[2] + sol[3]) === best ? undefined : 'PRODUKT_NICHT_BEST');
  assert.ok(best <= 10000);
  return t.kind + ds[3];
};
const COMP = { fuellen: 'zauber', legen: 'zauber', wenn: 'struktur', groesste: 'ziffern', ziel: 'ziffern', forscher: 'forschen', malkarten: 'karten' };
const LIMIT = { legen: 0.3, ziel: 0.4, groesste: 0.4, malkarten: 0.3 };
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
      const r = new LA.engine.Round({ appId: 'd4', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});




test('Abnahme D4: Prüfung der Zauberquadrat-Eigenschaft für beliebige Quadrate', () => {
  const rng = LA.rng.mulberry32(5);
  for (let i = 0; i < 20000; i++) {
    const q = rng.chance(0.5) ? A.square(rng.int(-5, 40), rng.int(-9, 9), rng.int(-9, 9)) : Array.from({ length: 9 }, () => rng.int(0, 12));
    if (rng.chance(0.3)) q[rng.int(0, 8)] += rng.pick([-1, 1]);
    assert.strictEqual(A.isMagic(q), zauber(q), q.join(' '));
  }
  // alle 8 Zauberquadrate aus 1 bis 9 – und nur sie – durch Probieren aller Anordnungen
  let found = 0; for (const p of allPerms([1, 2, 3, 4, 5, 6, 7, 8, 9])) { const m = zauber(p); if (m) found++; if (m !== A.isMagic(p)) assert.fail(p.join(' ')); }
  assert.strictEqual(found, 8);
  assert.deepStrictEqual([A.isMagic([2, 7, 6, 9, 5, 1, 4, 3, 8]), A.isMagic([5, 5, 5, 5, 5, 5, 5, 5, 5]), A.isMagic([2, 7, 6, 9, 5, 1, 4, 3]), A.isMagic([2, 7, 6, 9, 5, 1, 4, 3, null]), A.isMagic([1, 2, 3, 4, 5, 6, 7, 8, 9])], [true, true, false, false, false]);
});

test('Editor: eindeutig, mehrdeutig, unmöglich – gegen das Durchprobieren; Code ZQ-…', () => {
  const rng = LA.rng.mulberry32(9);
  for (let i = 0; i < 1500; i++) {
    const q = A.square(rng.int(6, 9), rng.int(0, 3), rng.int(0, 3)), given = q.map(x => (rng.chance(0.45) ? x + (rng.chance(0.06) ? 1 : 0) : null));      // Zahlen ab 0
    const sols = completions(given, 60), s = A.solve(given);
    if (sols.size === 0) assert.strictEqual(s, null, given.join()); else if (sols.size === 1) assert.strictEqual(s && s.vals && s.vals.join(), [...sols][0], given.join()); else assert.ok(s && s.many, given.join());
    const code = A.encode(given); assert.ok(/^ZQ(-(\d+|x)){9}$/.test(code)); assert.deepStrictEqual(A.decode(code), given); assert.deepStrictEqual(A.decode(' ' + code.toLowerCase() + ' '), given);
  }
  assert.deepStrictEqual([A.judge([null, 9, null, null, 5, null, null, null, 8]), A.judge([null, null, null, null, 5, null, null, null, null]), A.judge([2, 7, 6, 9, 5, 1, 4, 3, 8]), A.judge([2, 7, 7, null, null, null, null, null, null]) === 'bad', A.decode('ZQ-x-9-x-x-5'), A.decode('RD-3-x-x-8-x-7')], ['ok', 'few', 'full', true, null, null]);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['ZAUBER_SUMME', 'ZAUBER_DOPPELT', 'STELLENWERT', 'NULL_VORN', 'PRODUKT_NICHT_BEST'].includes(c));
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(2, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['anzahl', 'ecke', 'finde', 'mitte', 'zahl']);
});

console.log(n + ' Tests bestanden (d4_zauberquadrate).');
