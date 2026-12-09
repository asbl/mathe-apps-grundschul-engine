/* Generator- und Prüffunktions-Tests für C12 Potenzfunktionen: node apps/c12_potenzfunktionen/tasks.test.js
   Jede Lösung wird unabhängig nachgerechnet; kein Ablenker darf in Wahrheit richtig sein. */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js'].forEach(f => require(path.join(root, 'core', f)));
require(path.join(root, 'core', 'components', 'plot.js'));
require('./app.js');
const LA = globalThis.LA, MO = LA.app.modes;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const codes = Object.keys(manifest.errorCodes);

/** „y = −½(x + 3)² − 1“ → Funktion x ↦ y */
const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function fn(term) {
  let s = term.replace(/^y = /, '').replace(/½/g, '(1/2)').replace(/¼/g, '(1/4)').replace(/¾/g, '(3/4)');
  s = s.replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^(' + [...m].map(c => (c === '⁻' ? '-' : SUPS.indexOf(c))).join('') + ')');
  s = s.replace(/ − /g, ' - ').replace(/−/g, '-1*').replace(/·/g, '*').replace(/(\d),(\d)/g, '$1.$2');
  s = s.replace(/([0-9x)])(?=[x(])/g, '$1*').replace(/\^/g, '**');
  // a/x^n und a/(x − d)^n: Nenner mit Potenz zusammenhalten
  s = s.replace(/\/(\(x [-+] \d+\)(\*\*\(\d+\))?|x(\*\*\(\d+\))?)/g, '/($1)');
  return new Function('x', '"use strict"; return (' + s + ');');
}
const XS = [-2.7, -1.3, -0.4, 0.6, 1.7, 2.9, 4.3];
const sameFn = (f, g) => XS.every(x => { const p = f(x), q = g(x); return (!isFinite(p) && !isFinite(q)) || Math.abs(p - q) < 1e-9 * Math.max(1, Math.abs(p)); });

test('Termauswertung', () => {
  assert.strictEqual(fn('y = −½(x + 3)² − 1')(-1), -3);
  assert.strictEqual(fn('y = 2/(x − 1)² + 1')(2), 3);
  assert.strictEqual(fn('y = ¼x⁻²')(2), 1 / 16);
  assert.strictEqual(fn('y = −1/(x + 2) − 3')(-1), -4);
  assert.strictEqual(LA.app.fterm({ a: -0.5, n: 2, d: -3, e: -1 }), 'y = −½(x + 3)² − 1');
  assert.strictEqual(LA.app.fterm({ a: 2, n: -2, d: 1, e: 1 }, true), 'y = 2/(x − 1)² + 1');
  assert.strictEqual(LA.app.fterm({ a: 1, n: -1 }, true), 'y = 1/x');
});

const ratio = l => l.match(/n = (\d+), a [=≈] ([\d,]+)/).slice(1).map(z => Number(z.replace(',', '.')));
const xsOf = l => { const out = []; for (const m of l.matchAll(/x = (±?)(\d+)/g)) { out.push(Number(m[2])); if (m[1]) out.push(-Number(m[2])); } return out.sort((a, b) => a - b); };
function roots(f, g) {      // Nullstellen von f − g auf [−12, 12] (ohne Polstelle 0)
  const out = [], d = x => f(x) - g(x);
  for (let i = -1200; i < 1200; i++) {
    const a = i / 100 + 0.0031, b = (i + 1) / 100 + 0.0031, fa = d(a), fb = d(b);
    if (isFinite(fa) && isFinite(fb) && Math.sign(fa) !== Math.sign(fb) && Math.abs(fa - fb) < 1e4 && !(a < 0 && b > 0 && (!isFinite(f(0)) || !isFinite(g(0))))) out.push(Math.round((a + b) / 2));
  }
  if (isFinite(d(0)) && Math.abs(d(0)) < 1e-12 && !out.includes(0)) out.push(0);
  return [...new Set(out)].sort((a, b) => a - b);
}

for (const mode of manifest.modes) for (const level of mode.levels) for (const lp of ['F', 'S', 'Fuchs']) {
  test(`${mode.id} Stufe ${level} ${lp}: Lösung stimmt, Ablenker falsch, Texte ohne Platzhalter`, () => {
    const rng = LA.rng.mulberry32(level * 31 + lp.length + mode.id.length * 7);
    for (let i = 0; i < 2000; i++) {
      const t = MO[mode.id].generate(level, lp, rng), d = t.data;
      assert.ok(MO[mode.id].check(t, t.solution).ok, 'Musterlösung: ' + t.prompt);
      const texts = [t.prompt, ...t.hints.map(x => x.text), MO[mode.id].praise(t), MO[mode.id].label(t)];
      for (const s of texts) assert.ok(!/[{}]|undefined|NaN|Infinity/.test(s.replace('{0}', '')), s);
      if (mode.id === 'sachkontext') {
        const K = LA.app.KONTEXTE.find(k => k.id === d.K);
        assert.ok(Math.abs(K.f(d.x) - d.y) < 1e-9 && Math.abs(t.solution - (d.inverse ? d.x : d.y)) < 1e-9);
        if (d.inverse) assert.ok(Math.abs(K.inv(d.y) - d.x) < 1e-9);
        continue;
      }
      const labels = t.choices.map(c => c.label);
      assert.strictEqual(new Set(labels).size, labels.length, 'doppelte Auswahl: ' + labels);
      assert.ok(labels.length >= 2 && labels.includes(t.solution));
      if (mode.id !== 'eigenschaften') assert.strictEqual(labels.length, lp === 'F' ? 3 : 4, 'Anzahl: ' + d.plain + ' ' + labels);
      for (const l of labels) if (l !== t.solution) { const c = MO[mode.id].check(t, l); assert.ok(!c.ok); if (c.errorCode) assert.ok(codes.includes(c.errorCode), c.errorCode); }
      if (mode.id === 'zuordnen' || mode.id === 'verschieben') {
        const f = LA.app.fval(d.f);
        assert.ok(sameFn(fn(t.solution), f), 'Term passt nicht zum Graphen: ' + t.solution);
        for (const w of d.wrongs) assert.ok(!sameFn(fn(w), f), 'Ablenker ist richtig: ' + w);
      }
      if (mode.id === 'eigenschaften') {
        const f = LA.app.fval(d.f), { a, n: e } = d.f, q = d.plain.split(': ').pop();
        const ys = Array.from({ length: 400 }, (_, k) => f(-5 + k / 40 + 0.0013));
        if (q === 'sym') assert.strictEqual(t.solution, (Math.abs(f(1.3) - f(-1.3)) < 1e-12) ? 'achsensymmetrisch zur y-Achse' : 'punktsymmetrisch zum Ursprung');
        if (q === 'def') assert.strictEqual(t.solution, isFinite(f(0)) ? 'D = ℝ' : 'D = ℝ \\ {0}');
        if (q === 'wert') { const neg = ys.some(y => y < 0), pos = ys.some(y => y > 0), zero = isFinite(f(0)); assert.strictEqual(t.solution, pos && neg ? (zero ? 'W = ℝ' : 'W = ℝ \\ {0}') : pos ? (zero ? 'W: y ≥ 0' : 'W: y > 0') : (zero ? 'W: y ≤ 0' : 'W: y < 0'), d.plain); }
        if (q === 'mono') { const pos = t.prompt.includes('x > 0'), x = pos ? 1.5 : -1.5; assert.strictEqual(t.solution, f(x + 0.1) > f(x) ? 'steigend' : 'fallend', d.plain); }
      }
      if (mode.id === 'schnitt') {
        const f = x => x ** d.m / d.q, g = x => d.s * x ** d.k, r = roots(f, g);
        assert.deepStrictEqual(xsOf(t.solution), r, d.plain + ' → ' + t.solution);
        for (const w of d.wrongs) assert.notDeepStrictEqual(xsOf(w), r, 'Ablenker ist richtig: ' + w);
      }
      if (mode.id === 'bestimmen') {
        const fits = l => { const [nn, aa] = ratio(l); return Math.abs(aa * d.x1 ** nn - d.y1) < 1e-9 && Math.abs(aa * d.x2 ** nn - d.y2) < 1e-9; };
        assert.ok(fits(t.solution)); for (const w of d.wrongs) assert.ok(!fits(w), 'Ablenker passt: ' + w);
      }
      if (mode.id === 'wirkung') {
        const val = l => { if (l.endsWith('%')) return 1 + Number(l.replace(/[+ %\u202F]/g, '').replace('−', '-').replace(',', '.')) / 100; const z = l.match(/mit (1\/)?([\d,]+)/); const v = Number(z[2].replace(',', '.')); return z[1] ? 1 / v : v; };
        const fac = d.p != null ? (1 + d.p / 100) ** d.n : d.k ** d.n;
        assert.ok(Math.abs(val(t.solution) - fac) < 1e-9, t.solution + ' statt ' + fac);
        for (const w of d.wrongs) assert.ok(Math.abs(val(w) - fac) > 1e-9, 'Ablenker ist richtig: ' + w);
      }
    }
  });
}
test('Fehlertypen bei typischen Antworten', () => {
  const find = (mode, level, pred) => { const rng = LA.rng.mulberry32(3); for (let i = 0; i < 5000; i++) { const t = MO[mode].generate(level, 'S', rng); if (pred(t)) return t; } throw new Error('nicht gefunden: ' + mode); };
  let t = find('verschieben', 1, x => x.data.wrongs.some(w => x.data.codes[w] === 'VERSCHIEBUNG_X'));
  assert.strictEqual(MO.verschieben.check(t, t.data.wrongs.find(w => t.data.codes[w] === 'VERSCHIEBUNG_X')).errorCode, 'VERSCHIEBUNG_X');
  t = find('sachkontext', 1, x => x.data.K === 'fall' && !x.data.inverse);
  assert.strictEqual(MO.sachkontext.check(t, 25 * t.data.x * t.data.x).errorCode, 'FAKTOR_MITQUADRIERT');
  t = find('sachkontext', 2, x => x.data.K === 'fall' && x.data.inverse);
  assert.strictEqual(MO.sachkontext.check(t, t.data.y / 5).errorCode, 'WURZEL_VERGESSEN');
  t = find('schnitt', 2, x => x.data.withZero);
  assert.ok(t.data.wrongs.some(w => t.data.codes[w] === 'NULL_VERLOREN'));
  t = find('sachkontext', 2, x => x.data.K === 'sicht' && !x.data.inverse && !Number.isInteger(x.solution));
  assert.ok(MO.sachkontext.check(t, String(t.solution).replace('.', ',')).ok, 'Komma-Eingabe');
});
console.log(`\n${n} Tests bestanden (C12 Potenzfunktionen).`);
