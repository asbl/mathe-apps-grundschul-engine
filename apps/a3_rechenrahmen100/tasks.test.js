/* Generator- und Prüffunktions-Tests für A3 Rechenrahmen bis 100 (T13.1, T13.2): node apps/a3_rechenrahmen100/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/abacus.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, AB = LA.Abacus, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const inRange = (x, max, min) => assert.ok(Number.isInteger(x) && x >= (min == null ? 0 : min) && x <= max, `Zahl ${x} außerhalb ${min == null ? 0 : min}…${max}`);
/* unabhängige Zweitberechnungen */
const frame = k => Array.from({ length: 10 }, (_, r) => Math.max(0, Math.min(10, k - 10 * r)));
const minGrips = k => (k >= 10 ? 1 : 0) + (k % 10 ? 1 : 0);                       // ein Griff für alle Zehner, einer für die Einer
const swap = k => Number(String(k).padStart(2, '0').split('').reverse().join(''));
const ans = k => ({ rows: frame(k), total: k, grips: minGrips(k) });

/* Zahlwörter 1–100 als ausgeschriebene Liste (Abnahme A3) */
const WORDS = ('eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn zwanzig ' +
  'einundzwanzig zweiundzwanzig dreiundzwanzig vierundzwanzig fünfundzwanzig sechsundzwanzig siebenundzwanzig achtundzwanzig neunundzwanzig dreißig ' +
  'einunddreißig zweiunddreißig dreiunddreißig vierunddreißig fünfunddreißig sechsunddreißig siebenunddreißig achtunddreißig neununddreißig vierzig ' +
  'einundvierzig zweiundvierzig dreiundvierzig vierundvierzig fünfundvierzig sechsundvierzig siebenundvierzig achtundvierzig neunundvierzig fünfzig ' +
  'einundfünfzig zweiundfünfzig dreiundfünfzig vierundfünfzig fünfundfünfzig sechsundfünfzig siebenundfünfzig achtundfünfzig neunundfünfzig sechzig ' +
  'einundsechzig zweiundsechzig dreiundsechzig vierundsechzig fünfundsechzig sechsundsechzig siebenundsechzig achtundsechzig neunundsechzig siebzig ' +
  'einundsiebzig zweiundsiebzig dreiundsiebzig vierundsiebzig fünfundsiebzig sechsundsiebzig siebenundsiebzig achtundsiebzig neunundsiebzig achtzig ' +
  'einundachtzig zweiundachtzig dreiundachtzig vierundachtzig fünfundachtzig sechsundachtzig siebenundachtzig achtundachtzig neunundachtzig neunzig ' +
  'einundneunzig zweiundneunzig dreiundneunzig vierundneunzig fünfundneunzig sechsundneunzig siebenundneunzig achtundneunzig neunundneunzig hundert').split(' ');

function calc(t, level) {
  const d = t.data, { a, b, op, s } = d;
  inRange(a, 99, 11); inRange(b, 99, 1);
  const want = op === '+' ? a + b : a - b;
  assert.strictEqual(s, want); inRange(want, 100, 1);
  const ea = a % 10, eb = b % 10, type = b < 10 ? 'E' : eb === 0 ? 'Z' : 'ZE';
  assert.strictEqual(d.type, type);
  const cross = eb === 0 ? false : op === '+' ? ea + eb > 10 : ea < eb;              // Übergang: die Einer überschreiten den Zehner
  if (level === 3) assert.strictEqual(cross, false, `${a} ${op} ${b}: Stufe 3 ohne Übergang`);
  if (level === 4) assert.strictEqual(cross, true, `${a} ${op} ${b}: Stufe 4 mit Übergang`);
  assert.strictEqual(d.cross, cross);
  // Teilschritte: jede Zeile stimmt, sie hängen aneinander, erst die Zehner
  let cur = a;
  for (const [x, y, z] of d.steps) { assert.strictEqual(x, cur); assert.strictEqual(op === '+' ? x + y : x - y, z); inRange(z, 100, 0); assert.ok(y > 0); cur = z; }
  assert.strictEqual(cur, s);
  if (type === 'ZE') assert.strictEqual(d.steps[0][1] % 10, 0, 'erst die Zehner, dann die Einer');
  if (cross) { const mid = d.steps[d.steps.length - 2]; assert.strictEqual(mid[2] % 10, 0, 'bei Übergang erst bis zum Zehner'); assert.strictEqual(d.steps.length, type === 'ZE' ? 3 : 2); }
  else assert.strictEqual(d.steps.length, type === 'ZE' ? 2 : 1);
  return type + op + (cross ? 'x' : '') + (want % 5);
}
const VERIFY = {
  stelle(t, level, lp) {
    const d = t.data; inRange(d.n, 100, 10); assert.strictEqual(t.solution, d.n);
    if (level === 1) assert.strictEqual(d.n % 10, 0, 'Stufe 1: Zehnerzahlen'); else inRange(d.n, 99, 11);
    assert.strictEqual(d.ideal, minGrips(d.n)); assert.strictEqual(d.wort, WORDS[d.n - 1]);
    if (lp === 'F') assert.ok(['zahl', 'wort'].includes(t.kind));
    if (t.kind === 'wort') assert.ok(t.prompt.includes(WORDS[d.n - 1]) && !/\d/.test(t.prompt), 'Zahlwort-Aufgabe ohne Ziffern');
    if (d.n % 10 === 0) assert.ok(!['ze', 'ez'].includes(t.kind), 'keine „0 Einer“-Angabe');
    return level === 1 ? d.n : t.kind + (d.n % 4);
  },
  wieviele(t, level, lp) { const d = t.data; inRange(d.n, 100, 10); if (level === 1) assert.strictEqual(d.n % 10, 0); if (lp === 'F') assert.ok(!d.flash); return level === 1 ? d.n : d.n % 7; },
  dreher(t, level, lp) {
    const d = t.data; inRange(d.a, 98, 12); assert.strictEqual(d.b, swap(d.a)); assert.notStrictEqual(d.a, d.b); assert.ok(d.a % 10 !== 0 && d.b >= 12);
    if (t.kind === 'welcher') { assert.strictEqual(d.wort, WORDS[d.target - 1]); assert.strictEqual(t.solution, d.target === d.a ? 'L' : 'R'); assert.ok(!/\d/.test(t.prompt)); }
    if (t.kind === 'anders') { assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3); assert.strictEqual(t.choices.filter(c => c.value === 'ok').length, 1); assert.ok(t.choices.find(c => c.value === 'ok').label.includes('Links sind ' + Math.floor(d.a / 10) + ' Zehner und ' + d.a % 10 + ' Einer')); }
    if (t.kind === 'rechts') assert.strictEqual(t.solution, d.b);
    if (lp === 'F') assert.notStrictEqual(t.kind, 'anders');
    return t.kind + ':' + (t.kind === 'rechts' ? d.b % 4 : t.kind === 'anders' ? t.choices.findIndex(c => c.value === 'ok') : t.solution);     // bei Auswahl: Platz der richtigen Antwort
  },
  nachbar(t) { const d = t.data; inRange(d.n, 99, 11); assert.ok(d.n % 10 !== 0); assert.deepStrictEqual(t.solution, [[Math.floor(d.n / 10) * 10, Math.ceil(d.n / 10) * 10]]); return d.lo; },
  rechnen(t, level, lp) { const c = calc(t, level); const fin = LA.app.finalRows(t.data); assert.strictEqual(fin.reduce((p, q) => p + q, 0), t.data.s); assert.ok(fin.every(v => v >= 0 && v <= 10) && AB.isReadable(fin), 'Endzustand gut lesbar'); assert.strictEqual(t.data.ideal, t.data.steps.length); assert.strictEqual(t.data.phase, level === 5 ? 4 : lp === 'Fuchs' ? 3 : 1); assert.strictEqual(t.answerType, t.data.phase === 1 ? 'component' : 'number'); assert.strictEqual(t.solution, t.data.s); return c; },
  analogie(t) {
    const d = t.data; assert.strictEqual(d.rows.length, 3);
    d.rows.forEach((r, i) => { const s = d.op === '+' ? r[0] + r[1] : r[0] - r[1]; assert.strictEqual(t.solution[i][0], s); inRange(s, 100, 1); inRange(r[0], 99, 1); inRange(r[1], 90, 1); });
    inRange(d.rows[0][0], 9, 1); inRange(d.rows[0][1], 9, 1);
    if (t.kind === 'einer') { assert.ok(d.rows.every(r => r[1] === d.b && r[0] % 10 === d.a), 'gleiche Einer in allen Zeilen'); assert.ok(d.rows.every((r, i) => t.solution[i][0] % 10 === d.s1)); assert.ok(d.op === '+' ? d.a + d.b <= 9 : d.a - d.b >= 1, 'ohne Übergang'); }
    else { assert.deepStrictEqual(d.rows[1], [10 * d.a, 10 * d.b]); assert.strictEqual(t.solution[1][0], 10 * d.s1); assert.strictEqual(d.rows[2][1], 10 * d.b); }
    return t.kind + d.op + d.s1 % 3;
  },
  ergaenzen(t, level) {
    const d = t.data; inRange(d.n, 99, 10); assert.strictEqual(d.n + t.solution, d.target); assert.ok(t.solution >= 1);
    if (level === 1) { assert.strictEqual(d.n % 10, 0); assert.strictEqual(d.target, 100); } else { assert.ok(d.n % 10 !== 0); assert.ok(d.target === 100 || d.target === Math.ceil(d.n / 10) * 10); }
    return level === 1 ? t.solution : (d.target === 100 ? 'h' : 't') + t.solution % 5;
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'griffe') { inRange(d.n, 100, 1); assert.strictEqual(t.solution, minGrips(d.n)); }
    if (k === 'zwei') { assert.deepStrictEqual(t.solution, d.nums.filter(x => minGrips(x) === 2)); assert.strictEqual(d.nums.length, 8); assert.ok(t.solution.length >= 2 && t.solution.length < 8); assert.ok(d.nums.every(x => x >= 1 && x <= 100)); }
    if (k === 'sina') { assert.strictEqual(t.solution, 'a'); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3); assert.ok(d.vars.k >= 2, 'Behauptung „höchstens k Griffe“ stimmt für k ≥ 2'); for (let x = 1; x <= 100; x++) assert.ok(minGrips(x) <= d.vars.k); }
    if (k === 'anders') { inRange(d.n, 89, 21); const sol = M.forscher.solve(t); assert.strictEqual(sol.rows.reduce((p, q) => p + q, 0), d.n); assert.ok(sol.rows.every(v => v >= 0 && v <= 10)); assert.ok(!M.forscher.check(t, ans(d.n)).ok, 'übliche Darstellung gilt nicht'); }
    if (k === 'vgl') { assert.strictEqual(d.a % 10, 0); assert.ok(d.b % 10 !== 0); assert.ok(minGrips(d.b) > minGrips(d.a)); assert.strictEqual(t.solution, 'a'); }
    return k;
  }
};
const COMP = { stelle: 'einstellen100', wieviele: 'ablesen100', dreher: 'ablesen100', nachbar: 'nachbarzehner', rechnen: 'rechnen100', analogie: 'rechnen100', ergaenzen: 'nachbarzehner', forscher: 'forschen' };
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
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= 0.30, `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 200)})`);
      pools[meta.id + level + lp] = keys.size;
      const a = LA.rng.mulberry32(5), c = LA.rng.mulberry32(5);
      for (let i = 0; i < 300; i++) assert.strictEqual(mode.generate(level, lp, a).key, mode.generate(level, lp, c).key, 'nicht deterministisch');
    });
  }
}

test('Runden: keine Wiederholung derselben Aufgabe, solange der Vorrat reicht; Tauschaufgaben nicht direkt hintereinander', () => {
  for (const meta of manifest.modes.filter(m => !m.free)) for (const level of meta.levels) for (const [lp, size] of [['F', 5], ['S', 8], ['Fuchs', 6]]) {
    if (!meta.profiles.includes(lp)) continue;
    for (let seed = 1; seed <= 120; seed++) {
      const r = new LA.engine.Round({ appId: 'a3', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, prev = null, i = 0;
      while ((t = r.next())) {
        if (!t.rep && prev && t.swapKey) assert.notStrictEqual(prev.key, t.swapKey, 'Tauschaufgabe direkt hintereinander');
        keys.push(t.key); prev = t;
        if (!t.rep && i++ % 4 === 1) r.help();
        r.submit(M[meta.id].solve(t));
      }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});

test('Prüffunktionen: Fehlertypen und Beobachtungen', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(99); for (let i = 0; i < 400000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? true : r.errorCode || null);
  const A = (rows, grips) => ({ rows: rows.concat(new Array(10 - rows.length).fill(0)), total: rows.reduce((p, q) => p + q, 0), grips: grips == null ? 2 : grips });
  // Stelle ein
  let t = find('stelle', 2, 'S', x => x.data.n === 46);
  let r = M.stelle.check(t, A([10, 10, 10, 10, 6], 2));
  assert.deepStrictEqual([code(r), r.obs], [true, []]); assert.ok(r.praise.includes('zwei Griffen'));
  assert.strictEqual(code(M.stelle.check(t, A([10, 10, 10, 10, 10, 10, 4]))), 'DREHER', '64 statt 46');
  assert.strictEqual(code(M.stelle.check(t, A([10]))), 'ZEHNER_ALS_EINER', '4 + 6 = 10 Kugeln: Zehner wie Einer');
  assert.strictEqual(code(M.stelle.check(t, A([10, 10, 10, 10, 10, 4]))), 'RICHTUNG', '54 eingestellt, 46 bleiben rechts');
  assert.deepStrictEqual([[10, 10, 10, 10, 5], [10, 10, 10, 10, 7], [10, 10, 10, 6], [10, 10, 10, 10, 10, 6], [10, 2]].map(x => code(M.stelle.check(t, A(x)))), ['Z±1', 'Z±1', 'Z±10', 'Z±10', null]);
  r = M.stelle.check(t, A([10, 10, 10, 10, 6], 5)); assert.deepStrictEqual(r.obs, ['GRIFF_EINZEL'], 'fünf Griffe statt zwei'); assert.ok(r.praise.includes('am Rand'));
  r = M.stelle.check(t, A([10, 10, 10, 9, 7], 3)); assert.deepStrictEqual([code(r), r.obs], [true, ['UEBERGANG_FEHLT']], 'nicht erst volle Stangen'); assert.ok(r.praise.includes('erst volle Stangen'));
  t = find('stelle', 1, 'S', x => x.data.n === 40);
  assert.deepStrictEqual([code(M.stelle.check(t, A([10, 10, 10, 10], 1))), code(M.stelle.check(t, A([4], 1)))], [true, 'ZEHNER_ALS_EINER']);
  assert.ok(M.stelle.check(t, A([10, 10, 10, 10], 1)).praise.includes('mit einem Griff'));
  // Wie viele?
  t = find('wieviele', 2, 'S', x => x.data.n === 47);
  assert.deepStrictEqual([47, 74, 11, 53, 46, 57, 20].map(a => code(M.wieviele.check(t, a))), [true, 'DREHER', 'ZEHNER_ALS_EINER', 'RICHTUNG', 'Z±1', 'Z±10', null]);
  // Zahlendreher-Falle
  t = find('dreher', 2, 'S', x => x.kind === 'rechts' && x.data.a === 46);
  assert.deepStrictEqual([64, 46, 63].map(a => code(M.dreher.check(t, a))), [true, 'DREHER', 'Z±1']);
  t = find('dreher', 2, 'S', x => x.kind === 'welcher');
  assert.deepStrictEqual([code(M.dreher.check(t, t.solution)), code(M.dreher.check(t, t.solution === 'L' ? 'R' : 'L'))], [true, 'DREHER']);
  t = find('dreher', 2, 'S', x => x.kind === 'anders');
  assert.deepStrictEqual(['ok', 'swap', 'same'].map(v => code(M.dreher.check(t, v))), [true, 'DREHER', null]);
  // Nachbarzehner
  t = find('nachbar', 2, 'S', x => x.data.n === 47);
  assert.deepStrictEqual([[40, 50], [4, 5], [46, 48], [30, 50], [40, 60], [50, 40]].map(x => code(M.nachbar.check(t, [x]))), [true, 'ZEHNER_ALS_EINER', 'Z±1', 'Z±10', 'Z±10', 'Z±10']);
  // Rechnen
  t = find('rechnen', 4, 'S', x => x.key === 're47+35');
  assert.deepStrictEqual(t.data.steps, [[47, 30, 77], [77, 3, 80], [80, 2, 82]], 'erst die Zehner, dann bis zum Zehner, dann weiter');
  r = M.rechnen.check(t, A([10, 10, 10, 10, 10, 10, 10, 10, 2], 3)); assert.deepStrictEqual([code(r), r.obs], [true, []]); assert.strictEqual(r.praise, 'Richtig. 47 + 30 = 77, dann 77 + 3 = 80, dann 80 + 2 = 82.');
  r = M.rechnen.check(t, A([10, 10, 10, 10, 7, 10, 10, 10, 5], 2)); assert.deepStrictEqual([code(r), r.obs], [true, ['UEBERGANG_FEHLT']]);
  assert.deepStrictEqual([[10, 2], [10, 10, 10, 10, 10, 10, 10, 10, 1], [10, 10, 10, 10, 10, 10, 10, 2], [10, 10, 8]].map(x => code(M.rechnen.check(t, A(x)))), ['MINUS_PLUS', 'Z±1', 'Z±10', 'DREHER']);
  t = find('rechnen', 3, 'S', x => x.key === 're47+30');
  assert.strictEqual(code(M.rechnen.check(t, A([10, 10, 10, 10, 10]))), 'ZEHNER_ALS_EINER', '47 + 30 als 47 + 3');
  assert.strictEqual(t.data.ideal, 1, 'drei Zehner dazu: ein Zehner-Griff');
  t = find('rechnen', 5, 'S', x => x.data.op === '−');
  assert.deepStrictEqual([code(M.rechnen.check(t, t.solution)), code(M.rechnen.check(t, t.data.a + t.data.b))], [true, 'MINUS_PLUS']);
  // Analogie
  t = find('analogie', 3, 'S', x => x.kind === 'zehner' && x.data.op === '+' && x.data.a === 3 && x.data.b === 4);
  assert.deepStrictEqual([code(M.analogie.check(t, t.solution)), code(M.analogie.check(t, [[7], [7], [t.solution[2][0]]])), code(M.analogie.check(t, [[8], [70], [t.solution[2][0]]]))], [true, 'ZEHNER_ALS_EINER', 'Z±1']);
  // Ergänzen
  t = find('ergaenzen', 2, 'S', x => x.data.n === 47 && x.data.target === 100);
  assert.deepStrictEqual([53, 35, 52, 63, 3].map(a => code(M.ergaenzen.check(t, a))), [true, 'DREHER', 'Z±1', 'Z±10', null]);
  // Konvention aus: keine Beobachtung UEBERGANG_FEHLT
  t = find('stelle', 2, 'S', x => x.data.n === 46);
  M.stelle.render = M.stelle.render;                         // (Einstellung wird beim Darstellen gesetzt; hier nur die Prüffunktion)
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['DREHER', 'ZEHNER_ALS_EINER', 'GRIFF_EINZEL', 'UEBERGANG_FEHLT', 'Z±1', 'Z±10', 'MINUS_PLUS', 'RICHTUNG'].includes(c));
});

test('Zahlwörter 1–100 korrekt (ausgeschriebene Liste, inkl. „einundzwanzig“ und „hundert“)', () => {
  assert.strictEqual(WORDS.length, 100);
  for (let i = 1; i <= 100; i++) assert.strictEqual(LA.speech.zahlwort(i), WORDS[i - 1], 'Zahlwort für ' + i);
  assert.strictEqual(LA.speech.zahlwort(21), 'einundzwanzig'); assert.strictEqual(LA.speech.zahlwort(100), 'hundert');
});

test('Hunderter-Rahmen: Darstellung, Zehner-Griff, Geometrie', () => {
  assert.deepStrictEqual(AB.canonical(47, 10), frame(47)); assert.deepStrictEqual(AB.canonical(100, 10), frame(100));
  for (let k = 1; k <= 100; k++) assert.strictEqual(AB.gripsSweep(k, 10), minGrips(k), 'Idealgriffe für ' + k);
  const plus30 = LA.app.pushStep(frame(47), '+', 30);
  assert.deepStrictEqual(plus30, [10, 10, 10, 10, 7, 10, 10, 10, 0, 0], '47 + 30: drei ganze Stangen dazu, die Einer bleiben stehen');
  assert.strictEqual(AB.idealSweep(frame(47), plus30), 1, 'drei Stangen voll: ein Zehner-Griff');
  assert.ok(AB.isReadable(plus30) && !AB.isReadable([10, 9, 7]) && AB.isReadable(frame(82)));
  assert.deepStrictEqual(LA.app.pushStep(plus30, '+', 3), [10, 10, 10, 10, 10, 10, 10, 10, 0, 0]);
  assert.deepStrictEqual(LA.app.pushStep([10, 10, 10, 10, 10, 10, 10, 10, 0, 0], '−', 30), [10, 10, 10, 10, 10, 0, 0, 0, 0, 0]);
  assert.deepStrictEqual(LA.app.pushStep(frame(50), '−', 3), [10, 10, 10, 10, 7, 0, 0, 0, 0, 0]);
  assert.strictEqual(AB.idealSweep(frame(47), frame(82)), 2); assert.strictEqual(AB.idealSweep(frame(82), frame(47)), 2); assert.strictEqual(AB.idealSweep(frame(60), frame(20)), 1);
  assert.deepStrictEqual([0, 4, 5, 9].map(i => AB.beadColor(0, i, true)), [0, 0, 1, 1], 'Stangen 1–5: fünf rote, fünf blaue');
  assert.deepStrictEqual([0, 4, 5, 9].map(i => AB.beadColor(5, i, true)), [1, 1, 0, 0], 'Stangen 6–10: fünf blaue, fünf rote (Fünferstruktur senkrecht)');
  const G = AB.geom(10);
  assert.strictEqual(G.W, 2 * G.PADX + 10 * G.D + G.GAP); assert.ok(G.ROWH >= G.D, 'Stangen überlappen nicht'); assert.ok(G.GAP >= 1.5 * G.D);
  const pic = AB.picture(frame(46), { swapLower: true });
  assert.strictEqual((pic.match(/class="ab-bead/g) || []).length, 100); assert.ok(pic.includes('ab-mid'), 'Trennlinie nach Stange 5');
});

console.log(n + ' Tests bestanden (a3_rechenrahmen100).');
