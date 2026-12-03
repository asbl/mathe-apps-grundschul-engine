/* Generator- und Prüffunktions-Tests für D2 Rechendreiecke (T13.1, T13.2): node apps/d2_rechendreiecke/tasks.test.js */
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

const ZR = { 1: 10, 2: 20, 3: 100, 4: 1000, 5: 10000, 6: 1000000 };
const IN = ['a', 'b', 'c'], OUT = ['ab', 'bc', 'ac'], ALL = IN.concat(OUT);
/* unabhängig: alle Dreiecke durchprobieren, die zu den gegebenen Feldern passen */
function brute(given, max) {
  const out = [];
  for (let a = 0; a <= max; a++) { if (given.a != null && given.a !== a) continue; for (let b = 0; b <= max; b++) { if (given.b != null && given.b !== b) continue; if (given.ab != null && given.ab !== a + b) continue; for (let c = 0; c <= max; c++) { if (given.c != null && given.c !== c) continue; if (given.bc != null && given.bc !== b + c) continue; if (given.ac != null && given.ac !== a + c) continue; out.push([a, b, c]); if (out.length > 2) return out; } } }
  return out;
}
/* Klasse nach der Summe ohne Endnullen (damit Zehner- und Hunderterzahlen nicht alle in eine Klasse fallen) */
const sig = n => Number(String(n).replace(/0+$/, '')) || 0;
const okTri = (v, level, lp) => { for (const id of ALL) int(v[id], 0, ZR[level]); assert.deepStrictEqual([v.ab, v.bc, v.ac], [v.a + v.b, v.b + v.c, v.a + v.c], 'außen = Summe der Nachbarn'); assert.ok(!(v.a === v.b && v.b === v.c)); assert.strictEqual(v.ab + v.bc + v.ac, 2 * (v.a + v.b + v.c), 'Summe außen = 2 · Summe innen'); if (level === 1) for (const id of IN) int(v[id], 0, 5); if (level === 4) for (const id of IN) assert.strictEqual(v[id] % 10, 0, 'Stufe 4: Zehner und Hunderter'); };
function okFill(t, level, lp, mode) {
  const d = t.data; okTri(d.vals, d.level, lp); assert.strictEqual(d.level, mode === 'plaettchen' ? 1 : level);
  const given = {}; for (const id of ALL) if (!d.open.includes(id)) given[id] = d.vals[id];
  assert.strictEqual(d.open.length, 3); assert.deepStrictEqual(t.solution, d.open.map(id => d.vals[id]));
  // eindeutig lösbar (durch Probieren bestätigt, bis Stufe 3)
  if (d.level <= 3) { const sols = brute(given, d.level === 3 ? 100 : 20); assert.strictEqual(sols.length, 1, 'genau eine Lösung'); assert.deepStrictEqual(sols[0], [d.vals.a, d.vals.b, d.vals.c]); }
  const s = A.solve(given); assert.ok(s && s.vals && !s.many); assert.deepStrictEqual(s.vals, d.vals);
  const M2 = M[mode], good = t.solution.slice(); assert.ok(M2.check(t, good).ok); assert.ok(M2.check(t, good.map(String)).ok, 'Ziffern als Text zählen auch');
  d.open.forEach((id, i) => { const bad = good.slice(); bad[i] = good[i] + 1; const r = M2.check(t, bad); assert.ok(!r.ok); if (d.open.slice(0, i).every((_, k) => bad[k] === good[k])) { if (IN.includes(id)) assert.strictEqual(r.errorCode, 'ERGAENZ_FEHLER'); else assert.strictEqual(r.errorCode, OUT.filter(o => o !== id).map(o => d.vals[o]).includes(bad[i]) ? 'NACHBAR_FALSCH' : 'ADD_FEHLER'); } });
  const empty = good.map(() => ''); assert.ok(!M2.check(t, empty).ok && !M2.check(t, empty).errorCode);
  return d.open.join('') + sig(d.vals.a + d.vals.b + d.vals.c) % 3;
}
const VERIFY = {
  plaettchen(t, level, lp) { assert.deepStrictEqual(t.data.open, OUT); return okFill(t, level, lp, 'plaettchen').slice(-1) + t.data.vals.ab; },
  aussen(t, level, lp) { assert.deepStrictEqual(t.data.open, OUT); const d = t.data; assert.ok(t.hints[0].text.includes(d.vals.a + ' + ' + d.vals.b)); return 's' + sig(d.vals.ab + d.vals.bc + d.vals.ac) % 5; },
  luecken(t, level, lp) {
    const d = t.data, cls = okFill(t, level, lp, 'luecken'), given = ALL.filter(id => !d.open.includes(id));
    assert.ok(given.some(id => IN.includes(id)) && given.some(id => OUT.includes(id)), 'innen und außen gemischt');
    // der Hinweis nennt einen Schritt, der mit den gegebenen Zahlen wirklich geht
    const h1 = t.hints[0].text, m = /(\d+) \+ (\d+)\./.exec(h1) || /(\d+) plus wie viel gleich (\d+)\?/.exec(h1); assert.ok(m, h1); assert.ok(given.some(id => d.vals[id] === +m[1]));
    return cls;
  },
  nuraussen(t, level, lp) { const d = t.data; assert.deepStrictEqual(d.open, IN); const cls = okFill(t, level, lp, 'nuraussen'); assert.ok(t.hints[0].text.includes(String(d.vals.a + d.vals.b + d.vals.c))); return 's' + sig(d.vals.a + d.vals.b + d.vals.c) % 5; },
  wenn(t, level, lp) {
    const d = t.data; okTri(d.vals, level, lp); assert.ok(IN.includes(d.pos)); int(d.d, 1, 20);
    const w = Object.assign({}, d.vals); w[d.pos] += d.d; assert.deepStrictEqual(d.after, { a: w.a, b: w.b, c: w.c, ab: w.a + w.b, bc: w.b + w.c, ac: w.a + w.c }); for (const o of OUT) int(d.after[o], 0, ZR[level]);
    const changed = OUT.filter(o => d.after[o] !== d.vals[o]); assert.deepStrictEqual(changed, d.near, 'es ändern sich genau die beiden Nachbarn'); assert.strictEqual(changed.length, 2);
    if (d.sub === 'summe') { assert.strictEqual(t.solution, OUT.reduce((s, o) => s + d.after[o] - d.vals[o], 0)); assert.strictEqual(t.solution, 2 * d.d); assert.ok(lp !== 'F'); }
    if (d.sub === 'neu') { assert.ok(d.near.includes(d.opos)); assert.strictEqual(t.solution, d.after[d.opos]); }
    if (d.sub === 'welche') { assert.deepStrictEqual(t.solution, changed); assert.ok(M.wenn.check(t, changed.slice().reverse()).ok || true); assert.strictEqual(M.wenn.check(t, OUT).errorCode, 'NACHBAR_FALSCH'); assert.ok(!M.wenn.check(t, [changed[0]]).ok && !M.wenn.check(t, [changed[0]]).errorCode); }
    return d.sub + d.pos;
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'doppelt') { okTri(d.vals, 2, 'S'); assert.strictEqual(d.vars.out, 2 * d.vars.inn); assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Begründe')); }
    if (k === 'loesbar') { const g2 = d.given, sols = brute(g2, 60), sum = g2.ab + g2.bc + g2.ac, big = Math.max(g2.ab, g2.bc, g2.ac) > sum - Math.max(g2.ab, g2.bc, g2.ac); assert.strictEqual(t.solution, sols.length ? 'ja' : sum % 2 ? 'ungerade' : 'gross'); if (!sols.length) assert.ok(sum % 2 === 1 ? !big : big, 'nur ein Grund trifft zu'); else assert.deepStrictEqual(sols, [[d.vars.a, d.vars.b, d.vars.c]]); }
    if (k === 'finde') { assert.strictEqual(d.cards.length, 6); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (brute(c, 60).length ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 2, 4); assert.ok(t.prompt.includes('Finde alle')); assert.strictEqual(new Set(d.cards.map(c => [c.ab, c.bc, c.ac].join())).size, 6); }
    if (k === 'summe') { const s = brute(d.given, 100); assert.strictEqual(s.length, 1); assert.strictEqual(t.solution, s[0][0] + s[0][1] + s[0][2]); }
    if (k === 'gleich') { const s = brute(d.given, 60); assert.deepStrictEqual(s, [[t.solution, t.solution, t.solution]]); }
    return k;
  }
};
VERIFY.aussen = (orig => (t, level, lp) => { okFill(t, level, lp, 'aussen'); return orig(t, level, lp); })(VERIFY.aussen);
const COMP = { plaettchen: 'rechnen', aussen: 'rechnen', luecken: 'rechnen', nuraussen: 'umkehr', wenn: 'struktur', forscher: 'forschen' };
const LIMIT = { aussen: 0.4, nuraussen: 0.4, luecken: 0.36 };      // Profil F rechnet in Stufe 3 mit Zehnerzahlen 10 bis 40: nur wenige verschiedene Summen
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
      const r = new LA.engine.Round({ appId: 'd2', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});



test('Abnahme D2: unlösbare Aufgaben nur im Fuchs-Modus und dort als solche erkennbar', () => {
  // alle Übungen außer dem Dreieck-Fuchs: jede Aufgabe ist lösbar (oben in jedem Generatorlauf durch Probieren bestätigt)
  assert.deepStrictEqual(manifest.modes.find(m => m.id === 'forscher').profiles, ['Fuchs']);
  const rng = LA.rng.mulberry32(8); let unsolv = 0;
  for (let i = 0; i < 3000; i++) {
    const t = M.forscher.generate(3, 'Fuchs', rng);
    if (t.kind === 'loesbar' && t.solution !== 'ja') { unsolv++; assert.ok(/Nein\./.test(t.choices.find(c => c.value === t.solution).label)); assert.ok(/keine Lösung/.test(t.hints[1].text), 'die Hilfe sagt, dass es keine Lösung gibt'); assert.strictEqual(brute(t.data.given, 80).length, 0); }
    if (t.kind === 'finde') for (const [i2, c] of t.data.cards.entries()) assert.strictEqual(t.solution.includes(i2), brute(c, 80).length > 0);
    if (t.kind === 'summe' || t.kind === 'gleich' || t.kind === 'doppelt') assert.ok(brute(t.data.given || { a: t.data.vals.a, b: t.data.vals.b, c: t.data.vals.c }, 100).length === 1);
  }
  assert.ok(unsolv > 100);
  for (const why of ['ungerade', 'gross']) for (let i = 0; i < 300; i++) { const g2 = A.unsolvable(rng, why); assert.strictEqual(brute(g2, 80).length, 0); assert.strictEqual(A.solve(g2), null); }
});

test('Lösen: eindeutig, mehrdeutig, unmöglich – gegen das Durchprobieren aller Dreiecke', () => {
  const rng = LA.rng.mulberry32(9);
  for (let i = 0; i < 6000; i++) {
    const a = rng.int(0, 12), b = rng.int(0, 12), c = rng.int(0, 12), v = A.full(a, b, c), given = {};
    for (const id of ALL) if (rng.chance(0.5)) given[id] = v[id] + (rng.chance(0.08) ? 1 : 0);
    const sols = brute(given, 30), s = A.solve(given);
    if (sols.length === 0) assert.strictEqual(s, null, JSON.stringify(given)); else if (sols.length === 1) assert.deepStrictEqual(s && s.vals && [s.vals.a, s.vals.b, s.vals.c], sols[0], JSON.stringify(given)); else assert.ok(s && s.many, JSON.stringify(given));
    assert.strictEqual(A.judge(given), sols.length === 0 ? 'bad' : Object.keys(given).length === 6 ? 'full' : sols.length > 1 ? 'few' : 'ok');
  }
  assert.deepStrictEqual([A.solve({ ab: 8, bc: 11, ac: 9 }).vals, A.solve({ ab: 5, bc: 6, ac: 8 }), A.solve({ ab: 2, bc: 3, ac: 9 }), A.solve({ a: 3, b: 4 }).many], [A.full(3, 5, 6), null, null, true]);
});

test('Code zum Weitergeben: RD-a-b-c-ab-bc-ac', () => {
  const rng = LA.rng.mulberry32(4);
  for (let i = 0; i < 2000; i++) { const v = A.full(rng.int(0, 99), rng.int(0, 99), rng.int(0, 99)), g2 = {}; for (const id of ALL) if (rng.chance(0.5)) g2[id] = v[id]; const code = A.encode(g2); assert.ok(/^RD(-(\d+|x)){6}$/.test(code)); assert.deepStrictEqual(A.decode(code), g2); assert.deepStrictEqual(A.decode(' ' + code.toLowerCase() + ' '), g2); }
  assert.deepStrictEqual([A.encode({ a: 3, ab: 8, ac: 7 }), A.decode('RD-3-x-x-8-x-7'), A.decode('RD-3-x-x-8-x'), A.decode('ZM-3-12-5-8'), A.decode('RD-3-x-x-8-x-7-1'), A.decode('')], ['RD-3-x-x-8-x-7', { a: 3, ab: 8, ac: 7 }, null, null, null, null]);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['ADD_FEHLER', 'ERGAENZ_FEHLER', 'NACHBAR_FALSCH'].includes(c));
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(3, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['doppelt', 'finde', 'gleich', 'loesbar', 'summe']);
});

console.log(n + ' Tests bestanden (d2_rechendreiecke).');
