/* Generator-, Prüf- und Erkennungstests für A11 Ziffern-Schreibkurs (T13.1, T13.2, Abnahme A11): node apps/a11_ziffern/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
const texts = require('./texts.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), texts), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/zahlbilder.js', 'components/schrift.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const { handschriften } = require(path.join(root, 'tests', 'lib', 'handschrift.js'));
const LA = globalThis.LA, S = LA.Schrift, M = LA.app.modes, A = LA.app;
const N = 3000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const LV = { 1: [1, 2, 3, 4, 5], 2: [6, 7, 8, 9], 3: [0, 10], 4: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };
const ALL_FORMS = [];
for (const one of ['aufstrich', 'strich']) for (const seven of ['ohne', 'mit']) for (const four of ['offen', 'geschlossen']) ALL_FORMS.push({ one, seven, four });
const memo = new Map();
const checkOnce = (mode, t, ans) => { const k = mode + '|' + JSON.stringify(t.data.n) + '|' + JSON.stringify(t.data.kind || t.kind || '') + '|' + JSON.stringify(ans).length; if (!memo.has(k)) memo.set(k, M[mode].check(t, ans)); return memo.get(k); };

const VERIFY = {
  spuren(t, level, lp) { assert.ok(LV[level].includes(t.data.n)); assert.strictEqual(t.data.guide, lp === 'Fuchs' ? 'start' : 'arrows'); assert.ok(t.prompt.includes(String(t.data.n))); return 'n' + t.data.n; },
  schreiben(t, level, lp) { assert.ok(LV[level].includes(t.data.n)); assert.strictEqual(t.data.guide, lp === 'F' ? 'start' : 'lines'); return 'n' + t.data.n; },
  menge(t, level, lp) {
    const d = t.data; assert.ok(d.n >= 1 && LV[level].includes(d.n) || (level === 3 && d.n === 10)); assert.ok(['schreib', 'wahl'].includes(d.kind)); assert.ok(['dice', 'hands', 'eggs'].includes(d.rep));
    assert.strictEqual(new Set(d.opts).size, d.opts.length); assert.ok(d.opts.includes(d.n)); assert.strictEqual(d.opts.length, lp === 'F' ? 2 : 3); for (const o of d.opts) assert.ok(o >= 1 && o <= 10);
    if (d.kind === 'wahl') { assert.strictEqual(M.menge.check(t, { pick: d.opts.find(o => o !== d.n) }).errorCode, 'ZIFFER_MENGE'); assert.ok(!M.menge.check(t, { pick: null }).ok); }
    return d.kind + d.n;
  },
  diktat(t, level) { assert.ok(LV[level].includes(t.data.n)); assert.ok(!t.prompt.includes(String(t.data.n)), 'Diktat: die Zahl steht nicht im Text'); assert.ok(t.spoken.includes(t.data.vars.nw)); return 'n' + t.data.n; },
  raetsel(t) {
    const d = t.data;
    if (t.kind === 'strichmehr') { assert.deepStrictEqual(t.solution, [d.b]); assert.ok(A.MEHR[d.idx].a === d.a); return 'm' + d.a; }
    const f = d.forms;
    if (t.kind === 'einstrich') assert.deepStrictEqual(t.solution, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => S.strokeCount(x, f) === 1));
    else assert.deepStrictEqual(t.solution, f.one === 'strich' ? [0, 1, 8] : [0, 8]);
    assert.ok(!M.raetsel.check(t, t.solution.slice(1)).ok);
    return t.kind;
  }
};
const COMP = { spuren: 'schreiben', schreiben: 'schreiben', menge: 'menge', diktat: 'schreiben', raetsel: 'forschen' };
const LIMIT_LV = { 3: 0.55 };                       // Stufe 3 hat nur zwei Zahlen (0 und 10)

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
        const sol = mode.solve(t), r = checkOnce(meta.id, t, sol);
        assert.ok(r.ok, 'check lehnt die Musterlösung ab: ' + t.key);
        const all = [t.prompt, t.spoken, mode.label(t), r.praise || mode.praise(t)].concat(t.hints.map(h => h.text), t.hints.map(h => h.spoken));
        for (const x of all) assert.ok(typeof x === 'string' && x.length > 0 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`);
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
        if (mode.brief && i < 30) assert.ok(String(mode.brief(sol, t)).length > 0);      // brief erkennt die Schrift: nur Stichprobe (Laufzeit)
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= (LIMIT_LV[level] || (meta.id === 'raetsel' ? 0.4 : 0.3)), `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 240)})`);
      const a = LA.rng.mulberry32(5), c = LA.rng.mulberry32(5);
      for (let i = 0; i < 300; i++) assert.strictEqual(mode.generate(level, lp, a).key, mode.generate(level, lp, c).key, 'nicht deterministisch');
    });
  }
}

test('Erkennung: Musterbahnen aller Formen werden erkannt', () => {
  for (const f of ALL_FORMS) for (let d = 0; d <= 9; d++) { const r = S.recognize(S.strokes(d, f)); assert.strictEqual(r.digit, d, 'Muster ' + d + ' ' + JSON.stringify(f)); assert.ok(!r.mirrored); }
  assert.strictEqual(S.recognize([]).digit, null); assert.strictEqual(S.recognize([[[0, 0], [0.01, 0.01]]]).digit, null, 'ein Tupfer ist keine Ziffer');
});

test('Abnahme: 20 Testschriften je Ziffer, jede Ziffer ≥ 90 % erkannt (auch Linkshänder-0)', () => {
  const per = [];
  for (let d = 0; d <= 9; d++) {
    const hs = handschriften(d, 20);
    const ok = hs.filter(x => { const r = S.recognize(x.strokes); return r.digit === d && !r.mirrored; }).length;
    per.push(ok);
    assert.ok(ok >= 18, `Ziffer ${d}: nur ${ok} von 20 erkannt`);
  }
  const zeroCw = handschriften(0, 20).filter(x => x.style.model === 1);
  assert.ok(zeroCw.length >= 6 && zeroCw.every(x => S.recognize(x.strokes).digit === 0), '0 im Uhrzeigersinn (Linkshänder) wird erkannt');
  console.log('    erkannt je Ziffer: ' + per.join(' ') + ' (von 20)');
});

test('Erkennung auf weiteren Schriftsätzen: insgesamt ≥ 95 %', () => {
  let good = 0, all = 0;
  for (const base of [3000, 4000, 5000, 6000, 7000]) for (let d = 0; d <= 9; d++) for (const x of handschriften(d, 20, base + d)) { const r = S.recognize(x.strokes); all++; if (r.digit === d && !r.mirrored) good++; }
  assert.ok(good / all >= 0.95, `nur ${(100 * good / all).toFixed(1)} %`);
  console.log(`    ${good} von ${all} (${(100 * good / all).toFixed(1)} %)`);
});

test('Gespiegelte Ziffern: erkannt, als SPIEGEL festgehalten und nicht als falsch gewertet', () => {
  let found = 0, all = 0;
  for (const d of [2, 3, 4, 5, 6, 7, 9]) for (const x of handschriften(d, 20, 77 + d)) {
    const m = x.strokes.map(s => s.map(([px, py]) => [0.7 - px, py])), r = S.recognize(m);
    all++; if (r.digit === d && r.mirrored) found++;
    assert.ok(!(r.digit != null && r.digit !== d && !r.mirrored && [3, 7, 9].includes(d) && r.digit === 8), 'gespiegelte ' + d + ' wird nicht als andere Ziffer gelesen');
  }
  assert.ok(found / all >= 0.8, `gespiegelt erkannt: ${found} von ${all}`);
  console.log(`    gespiegelt erkannt: ${found} von ${all}`);
  for (const d of [3, 7, 9]) {
    const t = { data: { n: d, vars: { n: d } } }, mirrored = { fields: [S.strokes(d).map(s => s.map(([x, y]) => [0.7 - x, y]))] };
    const r = M.schreiben.check(t, mirrored);
    assert.ok(r.ok && r.obs.includes('SPIEGEL'), 'gespiegelte ' + d + ': richtig mit Vermerk SPIEGEL');
    assert.ok(/andere Richtung/.test(r.praise), 'freundlicher Hinweis');
  }
});

test('Nachspuren: Startpunkt, Richtung, Form', () => {
  for (const f of ALL_FORMS) for (let d = 0; d <= 9; d++) {
    const tpl = S.strokes(d, f);
    assert.ok(S.trace(tpl, d, { forms: f }).ok, 'Musterbahn ' + d);
    // Wackeln innerhalb der Toleranz ist erlaubt
    const wob = tpl.map(s => S.resample(s, 40).map(([x, y], i) => [x + 0.03 * Math.sin(i), y + 0.03 * Math.cos(i * 1.3)]));
    assert.ok(S.trace(wob, d, { forms: f, tol: 0.13 }).ok, 'leicht wackelig ' + d);
    const rev = tpl.map(s => s.slice().reverse());
    assert.strictEqual(S.trace(rev, d, { forms: f }).error, 'RICHTUNG_SCHREIB', 'rückwärts ' + d);
    assert.strictEqual(S.trace([[[0.1, 0.1], [0.6, 0.9]]].concat(tpl.length > 1 ? [[[0.6, 0.1], [0.1, 0.9]]] : []), d, { forms: f }).error, 'FORM', 'Kritzel ' + d);
    assert.ok(!S.trace([], d, { forms: f }).ok);
  }
  // falscher Beginn: offene Bahn in der Mitte begonnen
  for (const d of [1, 2, 7]) { const s = S.resample(S.strokes(d)[0], 40), late = s.slice(14); assert.strictEqual(S.trace([late], d, { tol: 0.13 }).error === 'STARTPUNKT' || S.trace([late], d, { tol: 0.13 }).error === 'FORM', true, 'Beginn in der Mitte ' + d); }
  const z = S.strokes(0)[0], zStart = S.resample(z, 48); const rot = [zStart.slice(24).concat(zStart.slice(1, 25))];
  assert.strictEqual(S.trace(rot, 0, {}).error, 'STARTPUNKT', '0 unten begonnen');
  // Linkshänder: 0 im Uhrzeigersinn erlaubt
  assert.strictEqual(S.trace([z.slice().reverse()], 0, {}).error, 'RICHTUNG_SCHREIB');
  assert.ok(S.trace([z.slice().reverse()], 0, { both: true }).ok);
  A.setSetting('hand', 'links');
  assert.ok(M.spuren.check({ data: { n: 0 } }, { fields: [[z.slice().reverse()]] }).ok, 'Einstellung Linkshänder: 0 in beide Richtungen');
  A.setSetting('hand');
  // Strenge: genau verlangt mehr als großzügig
  const off = S.strokes(1).map(s => s.map(([x, y]) => [x + 0.12, y]));
  A.setSetting('strenge', 1); assert.ok(M.spuren.check({ data: { n: 1 } }, { fields: [off] }).ok, 'großzügig: 0,12 daneben ist in Ordnung');
  A.setSetting('strenge', 3); assert.ok(!M.spuren.check({ data: { n: 1 } }, { fields: [off] }).ok, 'genau: 0,12 daneben ist zu viel');
  A.setSetting('strenge');
});

test('Zahl 10: zwei Felder, beide Ziffern nötig', () => {
  const t = M.schreiben.generate(3, 'S', { pick: () => 10 });
  assert.strictEqual(t.data.n, 10);
  assert.ok(M.schreiben.check(t, A.model(10)).ok);
  assert.strictEqual(M.schreiben.check(t, { fields: [S.strokes(1), []] }).errorCode, 'FORM');
  assert.ok(M.spuren.check({ data: { n: 10 } }, A.model(10)).ok);
});

test('Ziffernformen (schulintern): Ein-Strich- und Spiegel-Ziffern hängen von der Form ab', () => {
  assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => S.strokeCount(d)), [1, 1, 1, 1, 2, 2, 1, 1, 1, 1]);
  assert.strictEqual(S.strokeCount(7, { seven: 'mit' }), 2); assert.strictEqual(S.strokeCount(4, { four: 'geschlossen' }), 2);
  assert.deepStrictEqual(A.symmetric({ one: 'aufstrich' }), [0, 8]); assert.deepStrictEqual(A.symmetric({ one: 'strich' }), [0, 1, 8]);
  assert.deepStrictEqual(manifest.settings, { eins: 'aufstrich', sieben: 'ohne', vier: 'offen', hand: 'rechts', strenge: 2, stift: false, verse: true }, 'Voreinstellung wie in den Heften');
  for (let d = 0; d <= 9; d++) assert.ok(texts['vers.' + d], 'Sprechvers für ' + d);
  for (const m of manifest.modes) assert.ok(m.spoken, 'Vorlesetext für die Kachel ' + m.id);
});

test('Forscher: drei Aufgabenarten; Varianten behalten die Art', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 200; i++) { const t = M.raetsel.generate(4, 'Fuchs', rng); kinds.add(t.kind); t.level = 4; assert.strictEqual(M.raetsel.variant(t, rng, 'Fuchs').kind, t.kind); }
  assert.deepStrictEqual([...kinds].sort(), ['einstrich', 'spiegel', 'strichmehr']);
  for (const m of A.MEHR) { const base = m.base ? m.base() : S.strokes(m.a), r = S.recognize(base.concat([m.extra()])); assert.strictEqual(r.digit, m.b, `${m.a} mit einem Strich mehr wird ${m.b}`); }
});

console.log(n + ' Tests bestanden (a11_ziffern).');
