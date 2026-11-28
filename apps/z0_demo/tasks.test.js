/* Generator- und Prüffunktions-Tests der Demo-App (T13.1, T13.2): node apps/z0_demo/tasks.test.js
   Je Modus × Stufe × Lernprofil 10 000 Aufgaben: Zahlenraum, Nichtnegativität, Lösung (unabhängige Zweitberechnung),
   Verteilung (keine Ergebnisklasse > 30 %), didaktische Constraints der Stufe, Texte ohne offene Platzhalter. */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };

/* Unabhängige Zweitberechnung: Zahlwort → Zahl über eigene Tabellen (nutzt speech.zahlwort nicht). */
const ONES = { null: 0, ein: 1, eins: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12,
  dreizehn: 13, vierzehn: 14, fünfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19 };
const TENS = { zwanzig: 20, dreißig: 30, vierzig: 40, fünfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 };
function parseWord(w) {
  if (w === 'hundert') return 100;
  if (w in ONES) return ONES[w];
  if (w in TENS) return TENS[w];
  const m = w.match(/^(.+)und(.+)$/);
  assert.ok(m && m[1] in ONES && m[2] in TENS, 'Zahlwort nicht lesbar: ' + w);
  return ONES[m[1]] + TENS[m[2]];
}
const OPS = { wort: b => b, nach: b => b + 1, vor: b => b - 1, zehnmehr: b => b + 10, zehnweniger: b => b - 10,
  dreher: b => Number(String(b).split('').reverse().join('')) };

for (const modeMeta of manifest.modes) {
  const mode = LA.app.modes[modeMeta.id];
  for (const level of manifest.levels) {
    for (const lp of modeMeta.profiles) {
      test(`Generator ${modeMeta.id} · Stufe ${level.id} (${level.title}) · Profil ${lp}: ${N} Aufgaben`, () => {
        const rng = LA.rng.mulberry32(1000 * level.id + lp.length);
        const results = {}, kinds = {};
        for (let i = 0; i < N; i++) {
          const t = mode.generate(level.id, lp, rng);
          const b = parseWord(t.data.wort), s = OPS[t.kind](b);
          assert.strictEqual(t.data.n, b, 'Zahlwort passt nicht zur Zahl');
          assert.strictEqual(t.solution, s, `Lösung falsch: ${t.key}`);
          assert.ok(Number.isInteger(s) && s >= 0 && s <= level.zr, `Ergebnis ${s} außerhalb des Zahlenraums bis ${level.zr}`);
          assert.ok(b >= 0 && b <= level.zr, `Ausgangszahl ${b} außerhalb des Zahlenraums`);
          assert.strictEqual(t.answerType, 'number');
          assert.strictEqual(t.key, t.kind + '-' + b);
          assert.ok(mode.check(t, s).ok, 'check lehnt die richtige Lösung ab');
          assert.ok(!mode.check(t, s + 3).ok);
          // Texte: vorhanden, keine offenen Platzhalter, kurze Sätze
          const texts = [t.prompt, t.say, mode.praise(t), mode.label(t)].concat(t.hints.map(h => h.text));
          for (const x of texts) assert.ok(x && !/[{}]|undefined|NaN/.test(x) && !x.includes('.'.repeat(2)), 'Text fehlerhaft: ' + x);
          assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
          assert.ok(t.hints.every(h => h.action && h.action.show));
          assert.ok(['zahlwort', 'zahlbeziehung'].includes(t.meta.competence));
          // didaktische Constraints
          if (lp !== 'Fuchs') assert.strictEqual(t.kind, 'wort', 'Forscher-Aufgabe außerhalb des Fuchs-Profils');
          if (level.id === 3) assert.strictEqual(b % 10, 0, 'Stufe 3: nur Zehnerzahlen');
          if (level.id === 4 && t.kind === 'wort') assert.ok(b > 20 && b % 10 !== 0, 'Stufe 4: Zehner und Einer');
          if (t.kind === 'dreher') { assert.ok(b % 10 !== 0 && b % 11 !== 0); assert.notStrictEqual(s, b); }
          if (t.kind === 'wort') assert.strictEqual(t.meta.ab, 'I'); else assert.strictEqual(t.meta.ab, 'II');
          results[s] = (results[s] || 0) + 1; kinds[t.kind] = (kinds[t.kind] || 0) + 1;
        }
        const max = Math.max(...Object.values(results)) / N;
        assert.ok(max <= 0.30, `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} %`);
        if (lp === 'Fuchs') { assert.ok(Object.keys(kinds).length >= 3, 'Fuchs: zu wenig Aufgabenarten'); assert.ok(kinds.wort / N < 0.35); }
        // deterministisch bei gleichem Seed
        const a = LA.rng.mulberry32(77), c = LA.rng.mulberry32(77);
        for (let i = 0; i < 200; i++) assert.strictEqual(mode.generate(level.id, lp, a).key, mode.generate(level.id, lp, c).key);
      });
    }
  }
}

test('Runden: keine doppelte Aufgabe in einer Runde, Wiederholungen in veränderter Form (je 500 Runden)', () => {
  const mode = LA.app.modes.tippen;
  for (const level of manifest.levels) for (const [lp, size] of [['F', 5], ['S', 8], ['Fuchs', 6]]) {
    for (let seed = 1; seed <= 500; seed++) {
      const r = new LA.engine.Round({ appId: 'z0', modeId: 'tippen', mode, level: level.id, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) {
        if (!t.rep) assert.ok(!keys.includes(t.key), `doppelt in Runde: ${t.key} (Stufe ${level.id}, ${lp})`);
        keys.push(t.key);
        if (!t.rep && i++ % 3 === 0) { r.submit(-5); r.submit(-5); r.submit(t.solution); }      // jede dritte Aufgabe mit Hilfe
        else r.submit(t.solution);
      }
      const main = r.entries.filter(e => !e.rep), reps = r.entries.filter(e => e.rep);
      assert.strictEqual(main.length, size);
      assert.strictEqual(reps.length, Math.ceil(size / 3));
      const helped = main.filter(e => e.hint > 0).map(e => e.task);
      for (const e of reps) assert.ok(!helped.includes(e.task), 'Wiederholung ist dieselbe Aufgabe: ' + e.task);
      assert.strictEqual(r.summary().total, size);
    }
  }
});

test('Prüffunktion: Fehlertypen', () => {
  const mode = LA.app.modes.tippen;
  const mk = (level, kind, b) => { const r = { int: () => 0, chance: () => true, pick: a => a[0] }; let t; for (let seed = 1; seed < 200000; seed++) { t = mode.generate(level, kind === 'wort' ? 'S' : 'Fuchs', LA.rng.mulberry32(seed)); if (t.kind === kind && t.data.n === b) return t; } throw new Error('nicht erzeugbar: ' + kind + ' ' + b); };
  const table = [
    // Stufe, Art, Ausgangszahl, Antwort, erwartet (true = richtig, Text = Fehlercode, null = falsch ohne Code)
    [4, 'wort', 47, 47, true], [4, 'wort', 47, 74, 'DREHER'], [4, 'wort', 47, 740, 'WIE_GESPROCHEN'], [4, 'wort', 47, 407, 'WIE_GESPROCHEN'],
    [4, 'wort', 47, 46, 'Z±1'], [4, 'wort', 47, 48, 'Z±1'], [4, 'wort', 47, 57, 'Z±10'], [4, 'wort', 47, 37, 'Z±10'], [4, 'wort', 47, 12, null],
    [4, 'wort', 21, 12, 'DREHER'], [4, 'wort', 98, 89, 'DREHER'],
    [2, 'wort', 13, 31, 'DREHER'], [2, 'wort', 13, 3, 'Z±10'], [2, 'wort', 12, 21, 'DREHER'], [2, 'wort', 11, 11, true], [2, 'wort', 17, 71, 'DREHER'],
    [3, 'wort', 40, 4, 'ZEHNER_ALS_EINER'], [3, 'wort', 40, 14, null], [3, 'wort', 40, 50, 'Z±10'], [3, 'wort', 100, 10, 'ZEHNER_ALS_EINER'], [3, 'wort', 100, 100, true],
    [1, 'wort', 7, 8, 'Z±1'], [1, 'wort', 7, 6, 'Z±1'], [1, 'wort', 7, 70, null],
    [4, 'nach', 29, 30, true], [4, 'nach', 29, 28, 'NACHBAR_RICHTUNG'], [4, 'nach', 29, 29, 'Z±1'], [4, 'nach', 29, 40, 'Z±10'],
    [4, 'vor', 30, 29, true], [4, 'vor', 30, 31, 'NACHBAR_RICHTUNG'], [4, 'vor', 30, 92, 'DREHER'],
    [4, 'zehnmehr', 47, 57, true], [4, 'zehnmehr', 47, 48, null], [4, 'zehnmehr', 47, 75, 'DREHER'], [4, 'zehnmehr', 47, 67, 'Z±10'],
    [4, 'dreher', 47, 74, true], [4, 'dreher', 47, 47, null], [4, 'dreher', 47, 73, 'Z±1'],
    [3, 'zehnweniger', 50, 40, true], [3, 'zehnweniger', 50, 60, null], [3, 'zehnweniger', 50, 4, 'ZEHNER_ALS_EINER']
  ];
  for (const [level, kind, b, answer, want] of table) {
    const res = mode.check(mk(level, kind, b), answer);
    const got = res.ok ? true : res.errorCode || null;
    assert.strictEqual(got, want, `${kind} ${b} → ${answer}: erwartet ${want}, erhalten ${got}`);
    if (typeof want === 'string') assert.ok(want in manifest.errorCodes, 'Fehlercode fehlt im Manifest: ' + want);
  }
});

test('Zahlwort-Teile: Einer und Zehner für die Hilfe', () => {
  const parts = n => LA.app.wordParts(n).map(p => p.text + (p.role ? ':' + p.digit + p.role : '')).join('|');
  assert.strictEqual(parts(47), 'sieben:7E|und|vierzig:4Z');
  assert.strictEqual(parts(21), 'ein:1E|und|zwanzig:2Z');
  assert.strictEqual(parts(13), 'drei:3E|zehn:1Z');
  assert.strictEqual(parts(16), 'sech:6E|zehn:1Z');
  assert.strictEqual(parts(30), 'dreißig:3Z');
  assert.strictEqual(parts(12), 'zwölf');
  assert.strictEqual(parts(100), 'hundert:1H');
  for (let i = 1; i <= 100; i++) assert.strictEqual(LA.app.wordParts(i).map(p => p.text).join(''), LA.speech.zahlwort(i));
});

console.log(n + ' Tests bestanden (z0_demo).');
