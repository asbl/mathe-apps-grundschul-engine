/* Generator- und Prüffunktions-Tests für A8 Stellenwert (T13.1, T13.2): node apps/a8_stellenwert/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/placevalue.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, PV = LA.PlaceValue, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const inRange = (x, max, min) => assert.ok(Number.isInteger(x) && x >= (min == null ? 0 : min) && x <= max, `Zahl ${x} außerhalb ${min == null ? 0 : min}…${max}`);
const MAX = { 1: 20, 2: 100, 3: 999, 4: 999 };
const places = level => (level <= 2 ? 'ZE' : 'HZE');
/* unabhängige Rechnung: Wert eines Zustands, Ziffern einer Zahl */
const val = s => 100 * s.h + 10 * s.z + s.e;
const dig = x => String(x).padStart(3, '0').split('').map(Number);
const qs = x => dig(x).reduce((a, b) => a + b, 0);
const fits = s => { for (const k of ['h', 'z', 'e']) inRange(s[k], PV.MAXN[k]); };

/* W-A8: große Stellentafeln (Stufe 5 bis T, 6 bis ZT, 7 bis HT) – unabhängig über die Ziffernfolge geprüft */
const BKEYS = { 5: ['t', 'h', 'z', 'e'], 6: ['zt', 't', 'h', 'z', 'e'], 7: ['ht', 'zt', 't', 'h', 'z', 'e'] }, BVAL = { ht: 1e5, zt: 1e4, t: 1e3, h: 100, z: 10, e: 1 };
const bval = s => Object.keys(BVAL).reduce((a, k) => a + (s[k] || 0) * BVAL[k], 0);
const BMAX = { 5: 9999, 6: 99999, 7: 999999 };
const BIGV = {
  material(t, level, lp) {
    const d = t.data; assert.strictEqual(d.places, { 5: 'THZE', 6: 'ZT', 7: 'HT' }[level]); inRange(d.n, BMAX[level], (BMAX[level] + 1) / 10 + 1);
    assert.strictEqual(bval(d.c), d.n); for (const k of BKEYS[level]) inRange(d.c[k], 9, 0);
    assert.deepStrictEqual(BKEYS[level].map(k => d.c[k]).join(''), String(d.n), 'Stellentafel zeigt die Ziffern');
    assert.ok(M.material.check(t, d.c).ok); const wrong = Object.assign({}, d.c); wrong.e = (wrong.e + 1) % 10; assert.ok(!M.material.check(t, wrong).ok);
    if (t.kind === 'wort') assert.ok(t.prompt.includes(LA.speech.zahlwort(d.n)));
    return t.kind + d.n % 5;
  },
  geheim(t, level) {
    const d = t.data, parts = d.code.split(' '), got = {};
    for (const p of parts) { const m = p.match(/^([1-9])(HT|ZT|T|H|Z|E)$/); assert.ok(m, 'Schreibweise ' + p); assert.ok(!(m[2] in got)); got[m[2]] = +m[1]; }
    const n = Object.keys(got).reduce((a, k) => a + got[k] * BVAL[k.toLowerCase()], 0); assert.strictEqual(n, d.n); assert.strictEqual(t.solution, d.n);
    inRange(d.n, BMAX[level], (BMAX[level] + 1) / 10); const z = String(d.n).split('').filter(c => c === '0').length; inRange(z, 2, 1);
    const noZero = Number(String(d.n).replace(/0/g, '')); assert.strictEqual(M.geheim.check(t, noZero).errorCode, 'NULL_FEHLT');
    return 'z' + z + d.n % 3;
  },
  verschieben(t, level) {
    const d = t.data, ks = BKEYS[level]; assert.ok(ks.includes(d.from) && ks.includes(d.to) && d.from !== d.to);
    assert.strictEqual(bval(d.start), d.n0); assert.strictEqual(t.solution, d.n0 - BVAL[d.from] + BVAL[d.to]); assert.strictEqual(bval(d.end), t.solution); inRange(t.solution, BMAX[level], 1);
    assert.strictEqual(M.verschieben.check(t, 2 * d.n0 - t.solution).errorCode, 'STELLE_VERTAUSCHT');
    return t.kind + t.solution % 4;
  },
  stufen(t, level, lp) {
    const d = t.data, ks = BKEYS[level];
    assert.ok([10, 100, 1000].includes(d.f)); if (lp === 'F') assert.ok(d.f <= 100);
    assert.strictEqual(d.mal ? d.a * d.f : d.a / d.f, d.n); assert.ok(Number.isInteger(d.n)); inRange(d.n, BMAX[level], 1); inRange(d.a, BMAX[level], 10);
    assert.strictEqual(bval(d.s0), d.a); assert.strictEqual(bval(d.s1), d.n);
    const k = String(d.f).length - 1; for (const key of ks) { const i = ks.indexOf(key); if (d.s0[key]) assert.strictEqual(d.s1[ks[i - (d.mal ? k : -k)]], d.s0[key], 'jedes Plättchen rückt ' + k + ' Spalten'); }
    if (t.kind === 'ansage') { assert.strictEqual(t.solution, (d.mal ? 'l' : 'r') + k); assert.strictEqual(t.choices.length, 3); assert.strictEqual(new Set(t.choices.map(c => c.value)).size, 3); assert.strictEqual(M.stufen.check(t, (d.mal ? 'r' : 'l') + k).errorCode, 'STELLE_VERTAUSCHT'); }
    else { assert.strictEqual(t.solution, d.n); assert.strictEqual(M.stufen.check(t, d.mal ? d.n / 10 : d.n * 10).errorCode, 'NULL_FEHLT'); }
    return t.kind + (d.mal ? 'm' : 'd') + k;
  },
  forscher(t, level) {
    const d = t.data; assert.strictEqual(t.kind, 'million');
    // unabhängig: alle Zahlen im Bereich mit Quersumme k (ein Plättchen je Einheit einer Ziffer) zählen
    const lo = d.top === 'ht' ? 100000 : 10000; let c = 0; for (let x = lo; x < 2 * lo; x++) { let q = 0, y = x; while (y) { q += y % 10; y = Math.floor(y / 10); } if (q === d.k) c++; }
    assert.strictEqual(t.solution, c, 'Anzahl durch Abzählen aller Zahlen');
    return d.top + d.k;
  }
};
const VERIFY = {
  buendeln(t, level) {
    const d = t.data; fits(d.start); assert.strictEqual(d.places, places(level));
    if (t.kind === 'weg') {
      assert.strictEqual(level, 4);
      const [, z, e] = dig(d.from);
      assert.strictEqual(val(d.start), d.from); assert.ok(PV.bundled(d.start));
      assert.ok(e < d.b && z > 0, 'Wegnehmen geht nur mit Wechseln'); inRange(d.b, 9, 2);
      assert.strictEqual(t.solution, d.from - d.b); inRange(t.solution, 999, 1);
      assert.ok(!M.buendeln.check(t, { n: d.from, state: d.start }).ok);
      return 'weg' + d.b % 4;
    }
    assert.ok(d.start.e >= 10 || d.start.z >= 10, 'es gibt etwas zu bündeln');
    if (d.places === 'ZE') assert.strictEqual(d.start.h, 0);
    assert.strictEqual(t.solution, val(d.start)); inRange(t.solution, MAX[level], 10);
    assert.strictEqual(val(d.tidy), t.solution); assert.ok(d.tidy.e <= 9 && (d.places === 'ZE' ? d.tidy.z <= 10 : d.tidy.z <= 9));
    if (level === 4) assert.ok(dig(t.solution)[1] === 0 || dig(t.solution)[2] === 0, 'Stufe 4: Nullstelle');
    assert.ok(d.start.z <= 19 && d.start.h <= 5, 'passt ohne Scrollen');
    const r = M.buendeln.check(t, { n: t.solution, state: d.start });
    assert.ok(r.ok && r.obs.includes('NICHT_GEBUENDELT'), 'richtig, aber nicht gebündelt → Beobachtung');
    return 'b' + (level === 1 ? t.solution : t.solution % 6);            // bis 20: jede Zahl ist eine eigene Ergebnisklasse
  },
  material(t, level, lp) {
    const d = t.data; assert.strictEqual(t.solution, d.n); assert.strictEqual(d.places, places(level));
    inRange(d.n, MAX[level], { 1: 11, 2: 21, 3: 101, 4: 101 }[level]);
    const [, z, e] = dig(d.n);
    if (level === 3) assert.ok(z > 0 && e > 0); if (level === 4) assert.ok(z === 0 || e === 0, 'Stufe 4: Nullstelle');
    assert.strictEqual(val(d.c), d.n); assert.ok(PV.bundled(d.c)); if (d.places === 'ZE') assert.strictEqual(d.c.h, 0);
    if (lp === 'F') assert.strictEqual(t.kind, 'zahl', 'F: kein Zahlwort');
    if (t.kind === 'wort') assert.ok(t.prompt.includes(LA.speech.zahlwort(d.n)) && !t.prompt.includes(String(d.n)));
    assert.ok(!M.material.check(t, { h: 0, z: 0, e: 0 }).ok);
    return t.kind + (level === 1 ? d.n : d.n % 7);
  },
  geheim(t, level) {
    const d = t.data, [h, z, e] = dig(d.n); assert.strictEqual(t.solution, d.n); inRange(d.n, MAX[level], 10);
    const zeros = (z === 0) + (e === 0);
    if (level === 2) assert.ok(h === 0 && z > 0); if (level === 3) assert.ok(h > 0 && zeros === 0); if (level === 4) assert.ok(h > 0 && zeros === 1, 'Stufe 4: genau eine Nullstelle');
    const parts = d.code.split(' '), got = { H: 0, Z: 0, E: 0 };
    for (const p of parts) { assert.ok(/^[1-9][HZE]$/.test(p), 'Schreibweise ' + p); assert.strictEqual(got[p[1]], 0, 'jeder Stellenwert höchstens einmal'); got[p[1]] = +p[0]; }
    assert.strictEqual(100 * got.H + 10 * got.Z + got.E, d.n, 'Geheimschrift ergibt die Zahl');
    assert.strictEqual(d.zero, zeros > 0);
    const sortedCode = parts.slice().sort((a, b) => 'HZE'.indexOf(a[1]) - 'HZE'.indexOf(b[1])).join(' ');
    assert.strictEqual(t.meta.ab, sortedCode === d.code ? 'I' : 'II');
    return (sortedCode === d.code ? 'g' : 'u') + d.n % 7;
  },
  arten(t, level) {
    const d = t.data; inRange(d.n, MAX[level], 21); assert.strictEqual(d.reps.length, 3);
    assert.strictEqual(new Set(d.reps.map(r => [r.h, r.z, r.e].join())).size, 3, 'drei verschiedene Darstellungen');
    for (const r of d.reps) { assert.strictEqual(val(r), d.n); fits(r); if (level === 2) assert.strictEqual(r.h, 0); }
    assert.ok(!M.arten.check(t, { reps: [d.reps[0], d.reps[0], d.reps[1]] }).ok, 'zweimal dieselbe Art zählt nicht');
    assert.ok(!M.arten.check(t, { reps: [d.reps[0], d.reps[1], { h: 0, z: 0, e: 1 }] }).ok);
    return d.n % 7;
  },
  verschieben(t, level) {
    const d = t.data, keys = level === 2 ? ['z', 'e'] : ['h', 'z', 'e'];
    assert.ok(keys.includes(d.from) && keys.includes(d.to) && d.from !== d.to);
    fits(d.start); fits(d.end); assert.ok(d.start[d.from] >= 1);
    assert.strictEqual(val(d.start), d.n0); assert.strictEqual(t.solution, d.n0 - PV.VAL[d.from] + PV.VAL[d.to]); assert.strictEqual(val(d.end), t.solution);
    inRange(t.solution, MAX[level], 1); assert.strictEqual(t.kind, t.solution > d.n0 ? 'up' : 'down');
    assert.strictEqual(d.vars.diff, Math.abs(t.solution - d.n0)); assert.ok([9, 90, 99].includes(d.vars.diff));
    return t.kind + t.solution % 4;
  },
  mal10(t) {
    const d = t.data;
    if (t.kind === 'mal') { assert.strictEqual(t.solution, d.a * 10); inRange(d.a, 99, 2); } else { assert.strictEqual(t.solution * 10, d.a); inRange(t.solution, 99, 2); }
    assert.strictEqual(val(d.s0), d.a); assert.strictEqual(val(d.s1), t.solution); assert.ok(PV.bundled(d.s0) && PV.bundled(d.s1));
    assert.deepStrictEqual(t.kind === 'mal' ? [d.s1.h, d.s1.z, d.s1.e] : [d.s0.h, d.s0.z, d.s0.e], t.kind === 'mal' ? [d.s0.z, d.s0.e, 0] : [d.s1.z, d.s1.e, 0], 'jedes Teil rückt eine Stelle');
    return t.kind + Math.min(d.a, t.solution) % 4;
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'gross' || k === 'klein') {
      inRange(d.k, 9, 2);
      let best = null; for (let x = 0; x <= 999; x++) if (qs(x) === d.k && (best === null || (k === 'gross' ? x > best : x < best))) best = x;
      assert.strictEqual(t.solution, best, 'größte/kleinste Zahl durch Probieren aller Zahlen'); assert.strictEqual(val(d.target), best);
    }
    if (k === 'anzahl') { let c = 0; const all = []; for (let x = 0; x <= 999; x++) if (qs(x) === d.k) { c++; all.push(x); } assert.strictEqual(t.solution, c); assert.deepStrictEqual(d.all.slice().sort((a, b) => a - b), all); }
    if (k === 'warum') {
      assert.strictEqual(t.solution, 'a'); assert.deepStrictEqual(t.choices.map(c => c.value).sort(), ['a', 'b', 'c']);
      assert.strictEqual(d.vars.diff, PV.VAL[d.move[1]] - PV.VAL[d.move[0]]); assert.ok(d.vars.diff > 0 && d.start[d.move[0]] >= 1);
      assert.ok(t.prompt.includes('Warum'));
    }
    if (k === 'finde') {
      assert.strictEqual(d.nums.length, 7); assert.strictEqual(new Set(d.nums).size, 7);
      assert.deepStrictEqual(t.solution, d.nums.filter(x => qs(x) === d.k)); assert.strictEqual(t.solution.length, 3);
      assert.ok(!M.forscher.check(t, t.solution.slice(1)).ok && !M.forscher.check(t, d.nums).ok, 'nur alle richtigen zählen');
      assert.ok(t.prompt.includes('alle'));
    }
    return k;
  }
};
const COMP = { stufen: 'veraendern', buendeln: 'buendeln', material: 'darstellen', arten: 'darstellen', geheim: 'schreibweise', verschieben: 'veraendern', mal10: 'veraendern', forscher: 'forschen' };
const pools = {};

for (const meta of manifest.modes.filter(m => !m.free)) {
  const mode = M[meta.id];
  for (const level of meta.levels) for (const lp of meta.profiles) {
    test(`Generator ${meta.id} · Stufe ${level} · Profil ${lp}: ${N} Aufgaben`, () => {
      const rng = LA.rng.mulberry32(level * 131 + lp.length * 7 + meta.id.length);
      const classes = {}, keys = new Set();
      for (let i = 0; i < N; i++) {
        const t = mode.generate(level, lp, rng);
        const cls = (level >= 5 || (meta.id === 'forscher' && level === 7) ? BIGV : VERIFY)[meta.id](t, level, lp);
        classes[cls] = (classes[cls] || 0) + 1; keys.add(t.key);
        assert.strictEqual(t.meta.competence, COMP[meta.id]);
        const sol = mode.solve(t), r = mode.check(t, sol);
        assert.ok(r.ok, 'check lehnt die Musterlösung ab: ' + t.key);
        const texts = [t.prompt, mode.label(t), r.praise || mode.praise(t)].concat(t.hints.map(h => h.text), (t.choices || []).map(c => c.label));
        for (const x of texts) assert.ok(typeof x === 'string' && x.length > 1 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`);
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
        if (mode.brief) assert.ok(String(mode.brief(sol, t)).length > 0);
        if (t.answerType === 'number') { assert.ok(String(t.solution).length <= t.maxLen); assert.ok(!mode.check(t, mode.collect ? mode.collect(t.solution + 1, t) : t.solution + 1).ok); }
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= 0.30, `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 200)})`);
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
      const r = new LA.engine.Round({ appId: 'a8', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});

test('Forscher: fünf Aufgabenarten, zwei mit „Begründe“ bzw. „Finde alle“', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(3, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['anzahl', 'finde', 'gross', 'klein', 'warum']);
  assert.deepStrictEqual(LA.app.withDots(2).sort((a, b) => a - b), [2, 11, 20, 101, 110, 200]);
});

test('Prüffunktionen: Fehlertypen', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(99); for (let i = 0; i < 600000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? true : r.errorCode || null);
  // allgemein: Nullstelle, vertauschte Stellen
  assert.deepStrictEqual([42, 420, 204, 240, 403, 412, 402].map(a => LA.app.placeError(402, a) || null), ['NULL_FEHLT', 'STELLE_VERTAUSCHT', 'STELLE_VERTAUSCHT', 'STELLE_VERTAUSCHT', 'Z±1', 'Z±10', null]);
  assert.deepStrictEqual([74, 46, 37, 5].map(a => LA.app.placeError(47, a) || null), ['STELLE_VERTAUSCHT', 'Z±1', 'Z±10', null]);
  // Bündeln: 3 Z 17 E → 317
  let t = find('buendeln', 2, 'S', x => x.data.start.z === 3 && x.data.start.e === 17);
  const B = (a, st) => M.buendeln.check(t, { n: a, state: st || t.data.start });
  assert.deepStrictEqual([47, 317, 74, 48, 57, 20].map(a => code(B(a))), [true, 'NICHT_GEBUENDELT', 'STELLE_VERTAUSCHT', 'Z±1', 'Z±10', null]);
  assert.deepStrictEqual([B(47).obs, B(47, { h: 0, z: 4, e: 7 }).obs], [['NICHT_GEBUENDELT'], []], 'Zahl richtig, Material nicht gebündelt → Beobachtung');
  assert.strictEqual(B(47, { h: 0, z: 4, e: 7 }).praise, 'Richtig. Gebündelt sind es 4 Z 7 E. Das ist 47.');
  t = find('buendeln', 3, 'S', x => x.data.start.h === 1 && x.data.start.z === 14 && x.data.start.e === 1);
  assert.deepStrictEqual([241, 1141].map(a => code(M.buendeln.check(t, { n: a, state: null }))), [true, 'NICHT_GEBUENDELT']);
  t = find('buendeln', 4, 'S', x => x.kind === 'weg' && x.data.from === 52 && x.data.b === 7);
  assert.deepStrictEqual([45, 55, 46].map(a => code(M.buendeln.check(t, { n: a, state: null }))), [true, 'Z±10', 'Z±1']);
  assert.strictEqual(t.hints[0].text, 'Du hast nur 2 Einer. Wechsle 1 Zehner in 10 Einer. Dann nimm 7 weg.');
  // Material
  t = find('material', 3, 'S', x => x.data.n === 135);
  const Mt = s => M.material.check(t, s);
  assert.deepStrictEqual([{ h: 1, z: 3, e: 5 }, { h: 1, z: 2, e: 15 }, { h: 0, z: 13, e: 5 }, { h: 5, z: 3, e: 1 }, { h: 1, z: 3, e: 6 }, { h: 0, z: 0, e: 0 }].map(s => code(Mt(s))), [true, true, true, 'STELLE_VERTAUSCHT', 'Z±1', null]);
  assert.deepStrictEqual([Mt({ h: 1, z: 3, e: 5 }).obs, Mt({ h: 1, z: 2, e: 15 }).obs], [[], ['NICHT_GEBUENDELT']]);
  t = find('material', 1, 'S', x => x.data.n === 14);
  assert.deepStrictEqual([M.material.check(t, { h: 0, z: 0, e: 14 }).obs, M.material.check(t, { h: 0, z: 1, e: 4 }).obs], [['ZAEHLT_WUERFEL'], []], '14 einzelne Würfel statt Stange → Beobachtung');
  t = find('material', 4, 'S', x => x.data.n === 402);
  assert.deepStrictEqual([{ h: 4, z: 0, e: 2 }, { h: 0, z: 4, e: 2 }, { h: 4, z: 2, e: 0 }].map(s => code(M.material.check(t, s))), [true, 'NULL_FEHLT', 'STELLE_VERTAUSCHT']);
  // Geheimschrift
  t = find('geheim', 4, 'S', x => x.data.code === '2E 4H');
  assert.deepStrictEqual([402, 42, 24, 204, 420, 401].map(a => code(M.geheim.check(t, a))), [true, 'NULL_FEHLT', 'STELLE_VERTAUSCHT', 'STELLE_VERTAUSCHT', 'STELLE_VERTAUSCHT', 'Z±1']);
  assert.strictEqual(M.geheim.praise(t), 'Richtig. 4 H 2 E ist 402. Die Null hält den Platz frei.');
  t = find('geheim', 2, 'S', x => x.data.code === '7E 4Z');
  assert.deepStrictEqual([47, 74].map(a => code(M.geheim.check(t, a))), [true, 'STELLE_VERTAUSCHT']);
  // Verschieben: falsche Richtung
  t = find('verschieben', 3, 'S', x => x.data.from === 'e' && x.data.to === 'z');
  assert.deepStrictEqual([t.solution, t.data.n0 - 9, t.solution + 1, t.data.n0].map(a => code(M.verschieben.check(t, a))), [true, 'STELLE_VERTAUSCHT', 'Z±1', null]);
  assert.ok(M.verschieben.praise(t).includes('um 9 größer'));
  // Mal 10
  t = find('mal10', 3, 'S', x => x.kind === 'mal' && x.data.a === 45);
  assert.deepStrictEqual([450, 45, 4500, 540, 405].map(a => code(M.mal10.check(t, a))), [true, 'NULL_FEHLT', 'NULL_FEHLT', 'STELLE_VERTAUSCHT', 'STELLE_VERTAUSCHT']);
  t = find('mal10', 3, 'S', x => x.kind === 'durch' && x.data.a === 450);
  assert.deepStrictEqual([45, 450, 4500].map(a => code(M.mal10.check(t, a))), [true, 'NULL_FEHLT', 'NULL_FEHLT']);
  // Forscher
  t = find('forscher', 3, 'Fuchs', x => x.kind === 'gross' && x.data.k === 4);
  assert.deepStrictEqual([400, 4, 40, 310].map(a => code(M.forscher.check(t, a))), [true, 'STELLE_VERTAUSCHT', 'STELLE_VERTAUSCHT', null]);
  t = find('forscher', 3, 'Fuchs', x => x.kind === 'warum');
  assert.deepStrictEqual(['a', 'b', 'c'].map(a => code(M.forscher.check(t, a))), [true, null, null]);
});

test('Stellenwertmaterial: Bündeln, Wechseln, Aufräumen', () => {
  assert.strictEqual(PV.total({ h: 1, z: 14, e: 23 }), 263); assert.strictEqual(PV.pieces({ h: 1, z: 14, e: 23 }), 38);
  assert.deepStrictEqual(PV.tidy({ h: 1, z: 14, e: 23 }, 'HZE'), { h: 2, z: 6, e: 3 });
  assert.deepStrictEqual(PV.tidy({ h: 0, z: 9, e: 10 }, 'ZE'), { h: 0, z: 10, e: 0 }, 'ZE: 100 bleibt 10 Zehner');
  assert.deepStrictEqual(PV.bundle({ h: 0, z: 3, e: 17 }, 'e'), { h: 0, z: 4, e: 7 }); assert.strictEqual(PV.bundle({ h: 0, z: 3, e: 9 }, 'e'), null);
  assert.deepStrictEqual(PV.bundle({ h: 0, z: 12, e: 0 }, 'z'), { h: 1, z: 2, e: 0 }); assert.strictEqual(PV.bundle({ h: 1, z: 2, e: 0 }, 'h'), null);
  assert.deepStrictEqual(PV.unbundle({ h: 1, z: 3, e: 5 }, 'z'), { h: 1, z: 2, e: 15 }); assert.deepStrictEqual(PV.unbundle({ h: 1, z: 3, e: 5 }, 'h'), { h: 0, z: 13, e: 5 });
  assert.strictEqual(PV.unbundle({ h: 0, z: 0, e: 5 }, 'z'), null); assert.strictEqual(PV.unbundle({ h: 0, z: 3, e: 25 }, 'z'), null, 'kein Platz für 10 weitere Einer');
  assert.deepStrictEqual([PV.canonical(402), PV.canonical(100, 'ZE')], [{ h: 4, z: 0, e: 2 }, { h: 0, z: 10, e: 0 }]);
  assert.deepStrictEqual([PV.bundled({ h: 1, z: 9, e: 9 }), PV.bundled({ h: 0, z: 3, e: 10 })], [true, false]);
  assert.deepStrictEqual([PV.text({ h: 0, z: 3, e: 17 }, 'ZE'), PV.text({ h: 4, z: 0, e: 2 }, 'HZE')], ['3 Z 17 E', '4 H 0 Z 2 E']);
  for (let x = 0; x <= 999; x++) { let s = { h: 0, z: 0, e: 0 }; s = PV.canonical(x); assert.strictEqual(PV.total(s), x); assert.ok(PV.bundled(s)); for (const k of ['z', 'h']) { const u = PV.unbundle(s, k); if (u) { assert.strictEqual(PV.total(u), x, 'Wechseln ändert den Wert nicht'); assert.deepStrictEqual(PV.bundle(u, k === 'z' ? 'e' : 'z'), s); } } }
});

console.log(n + ' Tests bestanden (a8_stellenwert).');
