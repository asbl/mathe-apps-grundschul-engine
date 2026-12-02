/* Generator- und Prüffunktions-Tests für A12 Große Zahlen und Runden (T13.1, T13.2, Abnahme A12): node apps/a12_runden/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/numberline.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes, A = LA.app;
const N = 6000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const num = s => Number(String(s).replace(/[\s ]/g, ''));

/* unabhängig: Runden über die Ziffern (Ziffer rechts der Rundungsstelle ≥ 5 → auf) */
function rnd(x, p) {
  const s = String(x).padStart(8, '0'), k = s.length - String(p).length + 1, head = Number(s.slice(0, k)), next = Number(s[k]);
  return (head + (next >= 5 ? 1 : 0)) * p;
}
const STELLE = { 10: 'Zehner', 100: 'Hunderter', 1000: 'Tausender', 10000: 'Zehntausender', 100000: 'Hunderttausender' };
const LV = { 1: [10, 101, 999], 2: [100, 1001, 9999], 3: [1000, 10001, 99999], 4: [null, 100001, 999999] };
const inLv = (x, level) => { const [, lo, hi] = LV[level]; assert.ok(Number.isInteger(x) && x >= lo && x <= hi, x + ' liegt in Stufe ' + level); };

const VERIFY = {
  kugel(t, level) {
    const d = t.data; inLv(d.n, level); if (LV[level][0]) assert.strictEqual(d.p, LV[level][0]);
    assert.strictEqual(d.lo, Math.floor(d.n / d.p) * d.p); assert.strictEqual(d.hi, d.lo + d.p); assert.strictEqual(d.r, rnd(d.n, d.p));
    assert.strictEqual(t.solution, d.r === d.lo ? 'lo' : 'hi');
    if (d.n - d.lo === d.p / 2) { assert.strictEqual(t.solution, 'hi', 'genau in der Mitte rollt die Kugel nach rechts'); assert.strictEqual(M.kugel.check(t, 'lo').errorCode, 'RUND_MITTE'); }
    return t.kind + t.solution;
  },
  runde(t, level) {
    const d = t.data; inLv(d.n, level); if (LV[level][0]) assert.strictEqual(d.p, LV[level][0]); else assert.ok([10, 100, 1000, 10000, 100000].includes(d.p));
    assert.strictEqual(t.solution, rnd(d.n, d.p)); assert.ok(t.prompt.includes(STELLE[d.p]));
    const down = Math.floor(d.n / d.p) * d.p;
    if (t.solution !== down && d.n - down !== d.p / 2) assert.strictEqual(M.runde.check(t, String(down)).errorCode, 'RUND_ABSCHNEIDEN');
    if (d.n - down === d.p / 2) assert.strictEqual(M.runde.check(t, String(down)).errorCode, 'RUND_MITTE');
    const keep = t.solution + d.n % d.p; if (d.n % d.p) assert.strictEqual(M.runde.check(t, String(keep)).errorCode, 'RUND_NULLEN', 'Stellen rechts nicht auf 0: ' + d.n + ' → ' + keep);
    return t.kind + Math.floor((d.n % d.p) / (d.p / 10));      // nach der entscheidenden Ziffer
  },
  bereich(t) {
    const d = t.data, [[lo, hi]] = t.solution;
    // eindeutige Grenzen: durch Probieren aller Zahlen rund um r
    const all = []; for (let x = d.r - d.p; x <= d.r + d.p; x++) if (rnd(x, d.p) === d.r) all.push(x);
    assert.deepStrictEqual([lo, hi], [all[0], all[all.length - 1]], 'Bereich durch Probieren bestätigt'); assert.strictEqual(all.length, d.p);
    assert.strictEqual(M.bereich.check(t, [[lo, hi + 1]]).errorCode, 'RUND_MITTE'); assert.strictEqual(M.bereich.check(t, [[d.r, d.r + d.p - 1]]).errorCode, 'RUND_ABSCHNEIDEN');
    assert.ok(hi <= 1000000 && lo > 0);
    return 'p' + d.p + ':' + (d.r / d.p) % 5;
  },
  detektiv(t, level) {
    const d = t.data; inLv(d.n, level); const right = rnd(d.n, d.p);
    assert.strictEqual(t.solution, d.claim === right ? 'ja' : 'nein'); assert.ok(d.claim <= 1000000);
    if (d.type === 'RUND_KETTE') { let x = d.n; for (let q = 10; q <= d.p; q *= 10) x = rnd(x, q); assert.strictEqual(d.claim, x); assert.notStrictEqual(x, right); }
    if (t.solution === 'nein') assert.strictEqual(M.detektiv.check(t, 'ja').errorCode, d.type, 'wer den Fehler übersieht, bekommt dessen Fehlercode');
    return t.solution + (t.solution === 'nein' ? d.type : '');
  },
  sache(t) {
    const d = t.data;
    if (t.kind === 'wann') { assert.ok(['zeitung', 'schaetzen', 'erzaehlen'].includes(t.solution)); assert.strictEqual(t.choices.length, 3); return 'wann'; }
    assert.strictEqual(t.solution, rnd(d.n, d.p)); assert.ok(t.prompt.includes(STELLE[d.p]));
    return t.kind;
  },
  ueberschlag(t, level) {
    const d = t.data, p = { 2: 100, 3: 1000, 4: 10000 }[level]; assert.strictEqual(d.p, p);
    const s = d.plus ? rnd(d.a, p) + rnd(d.b, p) : rnd(d.a, p) - rnd(d.b, p); assert.strictEqual(t.solution, s); assert.ok(s > 0 && s <= 1000000);
    assert.ok(!M.ueberschlag.check(t, String(d.plus ? d.a + d.b : d.a - d.b)).ok || (d.plus ? d.a + d.b : d.a - d.b) === s, 'genau gerechnet ist kein Überschlag');
    return t.kind + (s / p) % 3;
  },
  galerie(t) {
    const d = t.data, g = A.GALERIE.find(x => x[0] === d.id); assert.strictEqual(d.c, g[1]); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3);
    for (const c of t.choices) assert.ok(num(c.label.replace('etwa ', '')) <= 1000000, 'Zahlenraum bis 1 000 000');
    return d.id;
  },
  forscher(t) {
    const d = t.data;
    if (t.kind === 'sekunden') { const want = { 1000: 'min17', 100000: 'tag1', 1000000: 'tag12' }[d.n]; assert.strictEqual(t.solution, want); assert.strictEqual(t.choices.length, 3); return 'sek' + d.n; }
    const ok = []; for (let x = d.lo - 2 * d.p1; x <= d.hi + 2 * d.p1; x++) if (rnd(x, d.p1) === d.a && rnd(x, d.p2) === d.b) ok.push(x);
    assert.deepStrictEqual(t.solution, [[ok[0], ok[ok.length - 1]]], 'kleinste und größte Zahl durch Probieren');
    return 'dp' + d.p1;
  }
};
const COMP = { kugel: 'runden', runde: 'runden', detektiv: 'runden', bereich: 'bereich', forscher: 'bereich', sache: 'anwenden', ueberschlag: 'anwenden', galerie: 'groesse' };
const LIMIT = { kugel: 0.5, sache: 0.36, forscher: 0.36, galerie: 0.2 };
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
          if (x !== mode.label(t)) for (const m of x.match(/\d[\d ]*/g) || []) if (num(m) >= 10000) assert.ok(/\d \d{3}/.test(m), 'Q1: große Zahl mit schmalem Leerzeichen: ' + x);
        }
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
        if (t.answerType === 'number') { assert.ok(String(t.solution).length <= t.maxLen); assert.ok(!mode.check(t, String(t.solution + 1)).ok); }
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
    for (let seed = 1; seed <= 60; seed++) {
      const r = new LA.engine.Round({ appId: 'a12', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});

test('Abnahme A12: Kettenrunden-Fehler wird erkannt und erklärt; Mitte wird aufgerundet (X6)', () => {
  assert.deepStrictEqual([A.round(4449, 100), A.chain(4449, 100), A.roundError(4449, 100, 4500)], [4400, 4500, 'RUND_KETTE']);
  assert.deepStrictEqual([A.round(45000, 10000), A.round(44999, 10000), A.round(250, 100), A.round(249, 100)], [50000, 40000, 300, 200]);
  assert.deepStrictEqual([A.roundError(45678, 1000, 46678), A.roundError(45678, 1000, 45000), A.roundError(45678, 1000, 45700), A.roundError(4500, 1000, 4000)], ['RUND_NULLEN', 'RUND_ABSCHNEIDEN', 'RUND_STELLE', 'RUND_MITTE']);
  const why = require('./texts.json')['why.RUND_KETTE']; assert.ok(why && why.includes('{kette}') && /nur einmal/.test(why), 'Erklärung zum Kettenrunden vorhanden');
  for (let x = 1; x <= 99999; x += 7) for (const p of [10, 100, 1000]) assert.strictEqual(A.round(x, p), rnd(x, p));
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['RUND_STELLE', 'RUND_ABSCHNEIDEN', 'RUND_NULLEN', 'RUND_MITTE', 'RUND_KETTE'].includes(c));
});

console.log(n + ' Tests bestanden (a12_runden).');
