/* Generator- und Prüffunktions-Tests für G1 Strichliste und Diagramm (T13.1, T13.2): node apps/g1_diagramme/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/chart.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, CH = globalThis.LA.Chart, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const texts = require('./texts.json');
/* unabhängig: Summen, Differenzen und Skalen werden hier noch einmal aus den Daten gerechnet */
const total = l => l.reduce((a, b) => a + b, 0);
const catsOk = (cats, n) => { assert.strictEqual(cats.length, n); assert.strictEqual(new Set(cats.map(c => c.name)).size, n); assert.strictEqual(new Set(cats.map(c => c.color)).size, n); };
const fits = (values, step, rows) => values.forEach(v => { assert.ok(Number.isInteger(v) && v >= 0 && v <= step * rows, 'Wert ' + v + ' passt auf die Achse bis ' + step * rows); });
const smallest = (m, rows) => [1, 2, 5, 10].find(s => m <= s * rows);
const VERIFY = {
  zaehlen(t, level, lp) {
    const d = t.data, n = d.kinds.length; int(n, 3, 4); assert.strictEqual(new Set(d.kinds).size, n);
    assert.deepStrictEqual(t.solution, d.kinds.map(k => d.items.filter(it => it.k === k).length), 'Anzahl aus dem Bild gezählt'); assert.strictEqual(d.items.length, total(t.solution));
    assert.strictEqual(new Set(d.items.map(it => it.x + ',' + it.y)).size, d.items.length, 'kein Feld doppelt belegt'); d.items.forEach(it => { int(it.x, 0, 7); int(it.y, 0, 4); assert.ok(Math.abs(it.dx) <= 8 && Math.abs(it.dy) <= 7); });
    t.solution.forEach(c => int(c, 2, 9)); if (lp !== 'F') assert.strictEqual(new Set(t.solution).size, n, 'verschiedene Anzahlen');
    assert.ok(M.zaehlen.check(t, t.solution.map(String)).ok); const one = t.solution.slice(); one[0]++; assert.strictEqual(M.zaehlen.check(t, one).errorCode, 'EINS_DANEBEN'); const two = t.solution.slice(); two[0] += 2; assert.strictEqual(M.zaehlen.check(t, two).errorCode, undefined); assert.ok(!M.zaehlen.check(t, t.solution.map(() => '')).ok);
    return n + ':' + (total(t.solution) % 4);
  },
  uebertragen(t, level, lp) {
    const d = t.data, n = d.cats.length; catsOk(d.cats, n); fits(d.values, d.step, d.rows); assert.deepStrictEqual(t.solution, d.values); assert.strictEqual(d.step, level === 2 && lp !== 'F' ? 2 : 1); assert.strictEqual(d.nums, lp === 'F');
    d.values.forEach(v => { assert.ok(v >= d.snap && v % d.snap === 0); }); if (d.step === 2 && lp === 'S') d.values.forEach(v => assert.strictEqual(v % 2, 0));
    const one = d.values.slice(); one[1] += d.values[1] + d.snap <= d.step * d.rows ? d.snap : -d.snap; const linesAll = d.values.map(v => Math.min(v * d.step, d.step * d.rows)); if (d.step === 1 || one.join() !== linesAll.join()) assert.strictEqual(M.uebertragen.check(t, one).errorCode, 'EINS_DANEBEN');
    if (d.step > 1) { const lines = d.values.map(v => Math.min(v * d.step, d.step * d.rows)); if (lines.join() !== d.values.join()) assert.strictEqual(M.uebertragen.check(t, lines).errorCode, 'SKALA_SCHRITT', 'Linien gezählt statt Zahlen gelesen'); }
    assert.ok(!M.uebertragen.check(t, d.values.map(() => 0)).ok);
    return 's' + d.step + n + (total(d.values) % 3);
  },
  lesen(t, level, lp) {
    const d = t.data, vs = d.values, n = d.cats.length; catsOk(d.cats, n); fits(vs, d.step, d.rows); assert.strictEqual(new Set(vs).size, n, 'alle Werte verschieden'); assert.ok(level === 1 ? d.step === 1 : level === 2 ? [2, 5].includes(d.step) : [5, 10].includes(d.step));
    const nameOf = v => d.cats[vs.indexOf(v)].name;
    if (d.kind === 'wert') { assert.strictEqual(t.solution, vs[d.i]); assert.ok(d.q.includes('„' + d.cats[d.i].name + '“')); }
    if (d.kind === 'meisten') assert.strictEqual(t.solution, nameOf(Math.max(...vs)));
    if (d.kind === 'wenigsten') assert.strictEqual(t.solution, nameOf(Math.min(...vs)));
    if (d.kind === 'mehr') { assert.strictEqual(t.solution, vs[d.i] - vs[d.j], 'Differenz aus den Daten'); assert.ok(t.solution > 0); assert.ok(d.q.includes('„' + d.cats[d.i].name + '“ mehr als „' + d.cats[d.j].name + '“')); }
    if (d.kind === 'gesamt') assert.strictEqual(t.solution, total(vs), 'Summe aus den Daten');
    if (typeof t.solution === 'number') { assert.ok(String(t.solution).length <= t.maxLen); if (d.step > 1 && t.solution % d.step === 0) assert.strictEqual(M.lesen.check(t, t.solution / d.step).errorCode, 'SKALA_SCHRITT'); assert.strictEqual(M.lesen.check(t, t.solution + 1).errorCode, 'EINS_DANEBEN'); assert.ok(t.hints[1].text.includes(String(t.solution))); }
    else assert.deepStrictEqual(t.choices.map(c => c.value), d.cats.map(c => c.name));
    if (lp === 'F') assert.ok(['wert', 'meisten'].includes(d.kind));
    return d.kind + d.step + ':' + (typeof t.solution === 'number' ? t.solution % 3 : d.i);
  },
  fehler(t, level, lp) {
    const d = t.data, n = d.cats.length; catsOk(d.cats, n); fits(d.values, d.step, d.rows); fits(d.shown, d.step, d.rows);
    const diff = d.values.map((v, i) => (v !== d.shown[i] ? i : -1)).filter(i => i >= 0); assert.deepStrictEqual(diff, [d.i], 'genau eine Säule ist falsch'); assert.strictEqual(t.solution, d.cats[d.i].name); assert.strictEqual(Math.abs(d.values[d.i] - d.shown[d.i]) % d.step, 0);
    assert.ok(t.hints[1].text.includes(String(d.values[d.i])) && t.hints[1].text.includes(String(d.shown[d.i])));
    return 'i' + d.i + (d.shown[d.i] > d.values[d.i] ? '+' : '-');
  },
  skala(t, level, lp) {
    const d = t.data, n = d.cats.length; catsOk(d.cats, n); const m = Math.max(...d.values); assert.strictEqual(d.max, m);
    assert.strictEqual(t.solution, smallest(m, 10), 'kleinster Schritt, bei dem der größte Wert auf 10 Linien passt'); assert.notStrictEqual(d.start, t.solution); assert.ok([1, 2, 5, 10].includes(d.start));
    for (const s of [1, 2, 5, 10]) assert.strictEqual(M.skala.check(t, s).ok, s === t.solution); assert.ok(t.hints[1].text.includes('bis ' + t.solution * 10));
    return 's' + t.solution;
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'skalen') { assert.strictEqual(new Set(d.steps).size, 2); d.steps.forEach(s => { fits(d.values, s, 10); d.values.forEach(v => assert.strictEqual(v % s, 0, 'auf beiden Achsen ablesbar')); }); assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Begründe')); const a = t.choices.find(c => c.value === 'a').label; d.steps.forEach(s => assert.ok(a.includes(s + 'er'))); }
    if (k === 'gleich') { assert.strictEqual(d.cards.length, 4); const asMap = c => JSON.stringify(c.cats.map((x, i) => [x.name, c.values[i]]).sort()), want = JSON.stringify(d.cats.map((x, i) => [x.name, d.values[i]]).sort()); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (asMap(c) === want ? i : -1)).filter(i => i >= 0), 'passend heißt: dieselben Werte je Kategorie'); int(t.solution.length, 2, 3); d.cards.forEach(c => fits(c.values, c.step, c.step === 1 ? 10 : 10)); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'fehlend') { assert.strictEqual(t.solution, d.vars.t - total(d.values.filter((_, i) => i !== d.i))); assert.strictEqual(d.vars.t, total(d.values)); fits(d.values, d.step, 10); assert.ok(d.story.includes(String(d.vars.t)) && d.story.includes(d.cats[d.i].name)); }
    if (k === 'doppelt') { assert.strictEqual(t.solution, 2 * d.x - d.k); assert.ok(t.solution >= 1); fits([d.x], d.step, 10); assert.strictEqual(d.x % d.step, 0); assert.ok(d.story.includes('doppelt') && d.story.includes(d.k + ' weniger')); }
    if (k === 'aussage') { assert.strictEqual(d.st.length, 5); const vs = d.values, byName = nm => vs[d.cats.findIndex(c => c.name === nm)], names = s => (s.match(/„([^“]+)“/g) || []).map(x => x.slice(1, -1)), num = s => Number((s.match(/\d+/) || [])[0]);
      const truth = d.st.map(s => { const tx = s.text, nn = names(tx); if (/die meisten/.test(tx)) return byName(nn[0]) === Math.max(...vs); if (/mehr als/.test(tx)) return byName(nn[0]) - byName(nn[1]) === num(tx); if (/Zusammen/.test(tx)) return total(vs) === num(tx); if (/gleich viele/.test(tx)) return byName(nn[0]) === byName(nn[1]); if (/doppelt/.test(tx)) return byName(nn[0]) === 2 * byName(nn[1]); throw new Error(tx); });
      assert.deepStrictEqual(d.st.map(s => s.ok), truth, 'Wahrheit jedes Satzes aus den Daten nachgerechnet'); assert.deepStrictEqual(t.solution, truth.map((x, i) => (x ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 2, 3); assert.ok(t.prompt.includes('Finde alle')); }
    return k;
  }
};
/* Erweiterung 1.1 (W-G1): kritisch lesen, Runden, gerecht verteilen */
VERIFY.kritisch = (t) => {
  const d = t.data, r = d.vals[1] / d.vals[0];
  if (t.kind === 'abgeschnitten') { assert.ok(d.base > 0 && r < 1.5, 'Unterschied klein, Achse abgeschnitten'); }
  if (t.kind === 'ungleich') { const steps = d.ticks.slice(1).map((x, i) => x - d.ticks[i]); assert.ok(new Set(steps).size > 1, 'ungleiche Schritte'); }
  if (t.kind === 'bild') assert.strictEqual(r, 2);
  if (t.kind === 'fair') { assert.strictEqual(d.base, 0); assert.strictEqual(r, 2); }
  assert.strictEqual(t.solution, t.kind === 'fair' ? 'stimmt' : 'taeuscht');
  if (t.kind !== 'fair') assert.strictEqual(M.kritisch.check(t, 'stimmt').errorCode, 'DIAGRAMM_TAEUSCHT');
  return t.kind;
};
VERIFY.grosswerte = (t) => { const d = t.data; assert.strictEqual(d.r, Math.round(d.x / d.place) * d.place); assert.ok(d.x <= 1000000); if (d.down !== d.r) assert.strictEqual(M.grosswerte.check(t, d.down).errorCode, 'RUNDEN_ABGESCHNITTEN'); return t.kind + Math.floor(d.x / 10000) % 4; };
VERIFY.mittel = (t) => { const d = t.data, sum = d.vals.reduce((a, b) => a + b, 0); assert.strictEqual(sum % d.vals.length, 0); assert.strictEqual(t.solution, sum / d.vals.length); return 'm' + t.solution; };
const COMP = { zaehlen: 'erfassen', uebertragen: 'darstellen', lesen: 'lesen', fehler: 'lesen', skala: 'darstellen', forscher: 'forschen', kritisch: 'kritisch', grosswerte: 'lesen', mittel: 'mittel' };
const LIMIT = { kritisch: 0.3, grosswerte: 0.36, mittel: 0.2, lesen: 0.6, skala: 0.4, uebertragen: 0.4, fehler: 0.4, zaehlen: 0.4 };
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
      const r = new LA.engine.Round({ appId: 'g1', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});









test('Abnahme G1: Skalen mit Schritten > 1 korrekt beschriftet; Fünferbündel', () => {
  assert.deepStrictEqual(CH.ticks(1, 5), [0, 1, 2, 3, 4, 5]); assert.deepStrictEqual(CH.ticks(2, 5), [0, 2, 4, 6, 8, 10]); assert.deepStrictEqual(CH.ticks(5, 4), [0, 5, 10, 15, 20]); assert.deepStrictEqual(CH.ticks(10, 10), [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
  for (const s of CH.STEPS) for (let rows = 1; rows <= 12; rows++) { const tk = CH.ticks(s, rows); assert.strictEqual(tk.length, rows + 1); tk.forEach((v, i) => assert.strictEqual(v, i * s)); }
  for (let m = 1; m <= 100; m++) { assert.strictEqual(CH.bestStep(m, 10), smallest(m, 10)); for (const s of CH.STEPS) assert.strictEqual(CH.rowsFor(m, s), Math.ceil(m / s)); }
  assert.deepStrictEqual([CH.bestStep(10, 10), CH.bestStep(11, 10), CH.bestStep(20, 10), CH.bestStep(21, 10), CH.bestStep(50, 10), CH.bestStep(51, 10)], [1, 2, 2, 5, 5, 10]);
  for (let n = 0; n <= 40; n++) { const b = CH.bundles(n); assert.strictEqual(b.bundles * 5 + b.rest, n); assert.ok(b.rest >= 0 && b.rest < 5); }
  assert.deepStrictEqual([CH.bundles(4), CH.bundles(5), CH.bundles(13)], [{ bundles: 0, rest: 4 }, { bundles: 1, rest: 0 }, { bundles: 2, rest: 3 }]);
  assert.deepStrictEqual(Object.keys(manifest.errorCodes), ['EINS_DANEBEN', 'SKALA_SCHRITT', 'DIAGRAMM_TAEUSCHT', 'RUNDEN_ABGESCHNITTEN', 'MITTEL_SUMME']);
});

test('Abnahme G1: Gesamtsummen und Differenzen werden aus den Daten berechnet', () => {
  const rng = LA.rng.mulberry32(21); let sums = 0, diffs = 0;
  for (let i = 0; i < 4000; i++) { const t = M.lesen.generate(rng.int(1, 3), 'S', rng), d = t.data; if (d.kind === 'gesamt') { assert.strictEqual(t.solution, total(d.values)); assert.ok(d.vars.way.endsWith('= ' + total(d.values))); assert.strictEqual(total(d.vars.sum.split(' + ').map(Number)), t.solution); sums++; } if (d.kind === 'mehr') { assert.strictEqual(t.solution, d.values[d.i] - d.values[d.j]); assert.strictEqual(d.vars.way, d.values[d.i] + ' − ' + d.values[d.j] + ' = ' + t.solution); diffs++; } }
  assert.ok(sums > 300 && diffs > 600, sums + ' / ' + diffs);
  const src = require('fs').readFileSync(require('path').join(__dirname, 'app.js'), 'utf8'); assert.ok(/sol = sum\(vs\)/.test(src) && /sol = vs\[i\] - vs\[j\]/.test(src), 'Summe und Differenz stehen als Rechnung im Quelltext');
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(3, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['aussage', 'doppelt', 'fehlend', 'gleich', 'skalen']);
});

console.log(n + ' Tests bestanden (g1_diagramme).');
