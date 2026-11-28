/* Generator- und Prüffunktions-Tests für C1 Malaufgaben verstehen (T13.1, T13.2): node apps/c1_malaufgaben/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/groups.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, GR = LA.Groups, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const inRange = (x, max, min) => assert.ok(Number.isInteger(x) && x >= (min == null ? 0 : min) && x <= max, `Zahl ${x} außerhalb ${min == null ? 0 : min}…${max}`);
const sum = a => a.reduce((x, y) => x + y, 0);
const same = a => a.length > 0 && a.every(x => x === a[0]);
const kn = (d, lp, maxN) => { inRange(d.k, lp === 'F' ? 4 : 5, 2); inRange(d.n, maxN || (lp === 'F' ? 5 : lp === 'Fuchs' ? 8 : 6), 2); assert.notStrictEqual(d.k, d.n, 'Gruppenzahl und Gruppengröße verschieden'); };
/** alle Texte einer Aufgabe, die das Kind sehen kann */
const allTexts = (t, mode) => { const sol = mode.solve(t), r = mode.check(t, sol); return [t.prompt, r.praise || mode.praise(t)].concat(t.hints.map(h => h.text), (t.choices || []).map(c => c.label), t.data.story || [], (t.data.rows || []).flat(), t.data.vars ? Object.values(t.data.vars).map(String) : []); };

const VERIFY = {
  gleich(t, level, lp) {
    const d = t.data; inRange(d.k, 5, 2); inRange(d.n, 6, 2);
    assert.strictEqual(d.start.length, d.k); assert.strictEqual(sum(d.start), d.k * d.n, 'Gesamtzahl lässt sich gleich verteilen'); assert.ok(!same(d.start), 'ungleich verteilt'); assert.ok(d.start.every(x => x >= 0 && x <= 10));
    assert.deepStrictEqual(t.solution, { groups: new Array(d.k).fill(d.n), pool: 0 });
    assert.strictEqual(M.gleich.check(t, { groups: d.start, pool: 0 }).errorCode, 'UNGLEICH_GRUPPEN');
    assert.ok(!M.gleich.check(t, { groups: new Array(d.k).fill(d.n - 1), pool: d.k }).ok, 'Vorrat muss leer sein');
    return d.k + 'x' + d.n % 3;
  },
  gruppen(t, level, lp) { const d = t.data; kn(d, lp); assert.deepStrictEqual(t.solution.groups, new Array(d.k).fill(d.n)); assert.ok(t.prompt.includes(d.k + ' ') && t.prompt.includes('je ' + d.n + ' ')); return 'k' + d.k; },
  legen(t, level, lp) { const d = t.data; kn(d, lp); assert.deepStrictEqual(t.solution.groups, new Array(d.k).fill(d.n)); assert.ok(t.prompt.includes(d.k + ' mal ' + d.n)); return 'k' + d.k; },
  bild(t, level, lp) { const d = t.data; kn(d, lp); assert.deepStrictEqual(t.solution, [d.k, d.n, d.k * d.n]); assert.deepStrictEqual(d.rows, [['_', 'mal', '_', '=', '_']]); assert.ok(['teller', 'kette', 'feld'].includes(d.view)); return d.view + d.k % 2; },
  passt(t, level, lp) {
    const d = t.data; kn(d, lp, 5);
    const term = /^(\d+) (mal|\+) (\d+)$/.exec(d.vars.mal); assert.ok(term, d.vars.mal);
    const fits = term[2] === 'mal' && same(d.groups) && d.groups.length === +term[1] && d.groups[0] === +term[3];
    assert.strictEqual(t.solution, fits ? 'ja' : 'nein', 'unabhängig entschieden: ' + d.vars.mal + ' zu ' + d.groups.join(','));
    if (t.kind === 'ungleich') { assert.ok(!same(d.groups)); assert.strictEqual(sum(d.groups), d.k * d.n, 'gleiche Gesamtzahl, aber ungleiche Gruppen'); assert.strictEqual(M.passt.check(t, 'ja').errorCode, 'UNGLEICH_GRUPPEN'); }
    if (t.kind === 'plus') { assert.strictEqual(level, 4); assert.strictEqual(M.passt.check(t, 'ja').errorCode, 'ADDIERT_FAKTOREN'); }
    assert.strictEqual(!!d.story, level === 4); if (d.story) assert.ok(d.story.includes(d.groups.length + ' ') && same(d.groups));
    return t.kind;
  },
  geschichte(t, level, lp) {
    const d = t.data; kn(d, lp); assert.ok(d.vars.story.includes('Es gibt ' + d.k + ' ') && d.vars.story.includes('sind ' + d.n + ' '));
    if (t.kind === 'term') {
      const right = t.choices.filter(c => { const m = /^(\d+) mal (\d+)$/.exec(c.label); return m && +m[1] === d.k && +m[2] === d.n; });
      assert.deepStrictEqual(right.map(c => c.value), ['a']); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3);
      assert.strictEqual(M.geschichte.check(t, 'b').errorCode, 'ADDIERT_FAKTOREN');
    } else assert.deepStrictEqual(t.solution, [d.k, d.n, d.k * d.n]);
    return t.kind + d.k % 2;
  },
  tausch(t, level, lp) { const d = t.data; kn(d, lp); assert.deepStrictEqual(t.solution, [d.n, d.k]); assert.ok(!M.tausch.check(t, [d.k, d.n]).ok, 'ungedrehte Aufgabe zählt nicht'); return 'n' + d.n; },
  forscher(t) {
    const d = t.data, k = t.kind, div = x => { let c = 0; for (let i = 1; i <= x; i++) if (x % i === 0) c++; return c; };
    if (k === 'arten') { assert.strictEqual(t.solution, div(d.total)); assert.ok(t.solution >= 3); assert.strictEqual(d.vars.list.split(', ').length, t.solution); for (const w of d.vars.list.split(', ')) { const m = /^(\d+) mal (\d+)$/.exec(w); assert.strictEqual(+m[1] * +m[2], d.total); } }
    if (k === 'warum') { assert.strictEqual(div(d.total), 2, 'Primzahl'); assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Warum')); }
    if (k === 'finde') { assert.strictEqual(d.nums.length, 7); assert.strictEqual(new Set(d.nums).size, 7); assert.deepStrictEqual(t.solution, d.nums.filter(x => x % d.k === 0)); assert.strictEqual(t.solution.length, 3); assert.ok(t.prompt.includes('alle')); assert.ok(!M.forscher.check(t, t.solution.slice(1)).ok && !M.forscher.check(t, d.nums).ok); }
    if (k === 'je') assert.strictEqual(d.k * t.solution, d.total);
    if (k === 'mehr') { const v = d.vars; assert.deepStrictEqual([v.wa, v.wb], [div(v.a), div(v.b)]); assert.notStrictEqual(v.wa, v.wb); assert.strictEqual(t.solution, v.wa > v.wb ? v.a : v.b); assert.ok(!M.forscher.check(t, v.wa > v.wb ? v.b : v.a).ok); }
    return k;
  }
};
const COMP = { gleich: 'gruppen', gruppen: 'gruppen', legen: 'gruppen', bild: 'term', passt: 'term', tausch: 'term', geschichte: 'geschichte', forscher: 'forschen' };
const LIMIT = { gruppen: 0.36, legen: 0.36, passt: 0.42, tausch: 0.36, geschichte: 0.36, bild: 0.36, gleich: 0.36 };      // kleine Zahlräume: wenige Klassen (z. B. 3 Gruppenzahlen im F-Profil)
const pools = {};

for (const meta of manifest.modes.filter(m => !m.free)) {
  const mode = M[meta.id];
  for (const level of meta.levels) for (const lp of meta.profiles) {
    test(`Generator ${meta.id} · Stufe ${level} · Profil ${lp}: ${N} Aufgaben`, () => {
      LA.app.setPoint(false);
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
        for (const x of texts) assert.ok(typeof x === 'string' && x.length > 0 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`);
        for (const x of allTexts(t, mode)) assert.ok(!String(x).includes('·'), 'Malpunkt vor der Freischaltung: ' + x);
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
        if (mode.brief) assert.ok(String(mode.brief(sol, t)).length > 0);
        if (t.answerType === 'number') { assert.ok(String(t.solution).length <= t.maxLen); assert.ok(!mode.check(t, t.solution + 1).ok); }
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= (LIMIT[meta.id] || 0.30), `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 200)})`);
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
      const r = new LA.engine.Round({ appId: 'c1', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});

test('Abnahme C1: Malpunkt erscheint vor der Freischaltung nirgends, danach ab Stufe 3', () => {
  const rng = LA.rng.mulberry32(21);
  LA.app.setPoint(false);
  for (const lv of [1, 2, 3, 4]) assert.strictEqual(LA.app.style(lv), 'mal');
  assert.strictEqual(LA.app.mal(3, 4, 3), '3 mal 4');
  for (const k of Object.keys(require('./texts.json'))) assert.ok(!require('./texts.json')[k].includes('·'), 'Text ' + k + ' enthält einen Malpunkt');
  LA.app.setPoint(true);
  assert.deepStrictEqual([1, 2, 3, 4].map(lv => LA.app.style(lv)), ['mal', 'mal', 'punkt', 'punkt']);
  assert.strictEqual(LA.app.mal(3, 4, 3), '3 · 4');
  let seen = 0;
  for (let i = 0; i < 2000; i++) {
    for (const [mode, lv] of [['bild', 3], ['legen', 3], ['passt', 3], ['tausch', 3], ['geschichte', 4]]) {
      const t = M[mode].generate(lv, 'S', rng), texts = allTexts(t, M[mode]).join(' ');
      if (texts.includes('·')) seen++;
      assert.ok(M[mode].check(t, M[mode].solve(t)).ok);
      if (mode === 'bild') assert.deepStrictEqual(t.data.rows, [['_', '·', '_', '=', '_']]);
    }
    for (const [mode, lv] of [['bild', 2], ['legen', 2], ['passt', 2], ['tausch', 2]]) assert.ok(!allTexts(M[mode].generate(lv, 'S', rng), M[mode]).join(' ').includes('·'), 'Stufe 2 bleibt bei „mal“');
  }
  assert.ok(seen > 5000, 'mit Freischaltung steht der Malpunkt in den Aufgaben ab Stufe 3');
  LA.app.setPoint(false);
});

test('Prüffunktionen: Fehlertypen', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(99); for (let i = 0; i < 600000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? true : r.errorCode || null), is = (k, nn) => x => x.data.k === k && x.data.n === nn;
  let t = find('gruppen', 1, 'S', is(3, 5));
  assert.deepStrictEqual([[5, 5, 5], [3, 3, 3, 3, 3], [5, 5, 4], [5, 5], []].map(gr => code(M.gruppen.check(t, { groups: gr }))), [true, 'FAKTOR_ROLLE', 'UNGLEICH_GRUPPEN', null, null]);
  t = find('legen', 2, 'S', is(3, 4));
  const L = gr => M.legen.check(t, { groups: gr });
  assert.deepStrictEqual([code(L([4, 4, 4])), code(L([3, 3, 3, 3])), L([3, 3, 3, 3]).obs, code(L([4, 4, 3]))], [true, true, ['FAKTOR_ROLLE'], 'UNGLEICH_GRUPPEN']);
  assert.ok(L([3, 3, 3, 3]).praise.includes('4 mal 3') && L([3, 3, 3, 3]).praise.includes('3 Gruppen mit je 4'), 'Tausch gilt: richtig, mit Hinweis auf die Sprechweise');
  t = find('bild', 2, 'S', is(3, 4));
  const B = a => M.bild.check(t, a);
  assert.deepStrictEqual([code(B([3, 4, 12])), code(B([4, 3, 12])), B([4, 3, 12]).obs, code(B([3, 4, 7])), code(B([3, 4, 11])), code(B([4, 4, 12]))], [true, true, ['FAKTOR_ROLLE'], 'ADDIERT_FAKTOREN', null, null]);
  assert.strictEqual(B([3, 4, 12]).praise, 'Richtig. 4 + 4 + 4 = 12. Das ist 3 mal 4 = 12.');
  t = find('geschichte', 4, 'S', x => x.kind === 'bau' && is(3, 4)(x));
  assert.deepStrictEqual([[3, 4, 12], [4, 3, 12], [3, 4, 7]].map(a => code(M.geschichte.check(t, a))), [true, true, 'ADDIERT_FAKTOREN']);
  assert.deepStrictEqual(M.geschichte.check(t, [4, 3, 12]).obs, ['FAKTOR_ROLLE']);
  t = find('passt', 2, 'S', x => x.kind === 'zahl');
  assert.deepStrictEqual(['nein', 'ja'].map(a => code(M.passt.check(t, a))), [true, null]);
  t = find('forscher', 2, 'Fuchs', x => x.kind === 'arten' && x.data.total === 12);
  assert.deepStrictEqual([t.solution, t.data.vars.list], [6, '1 mal 12, 2 mal 6, 3 mal 4, 4 mal 3, 6 mal 2, 12 mal 1']);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['UNGLEICH_GRUPPEN', 'FAKTOR_ROLLE', 'ADDIERT_FAKTOREN'].includes(c));
});

test('Gruppen: Rechnen', () => {
  assert.deepStrictEqual([GR.total([4, 4, 4]), GR.equal([4, 4, 4]), GR.equal([4, 5, 3]), GR.equal([]), GR.equal([0, 0])], [12, true, false, false, false]);
  assert.deepStrictEqual([GR.term(3, 4, 'plus'), GR.term(3, 4, 'mal'), GR.term(3, 4, 'punkt')], ['4 + 4 + 4', '3 mal 4', '3 · 4']);
  assert.deepStrictEqual(GR.ways(12), [[1, 12], [2, 6], [3, 4], [4, 3], [6, 2], [12, 1]]); assert.deepStrictEqual(GR.ways(13), [[1, 13], [13, 1]]);
  for (let x = 1; x <= 40; x++) for (const [k, nn] of GR.ways(x)) assert.strictEqual(k * nn, x);
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(2, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['arten', 'finde', 'je', 'mehr', 'warum']);
});

console.log(n + ' Tests bestanden (c1_malaufgaben).');
