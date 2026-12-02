/* Generator- und Prüffunktions-Tests für A1 Plättchenfeld (T13.1, T13.2): node apps/a1_plaettchenfeld/tasks.test.js
   Je Rundenmodus × Stufe × Lernprofil 10 000 Aufgaben: Zahlenraum, Nichtnegativität, Lösung (unabhängige Zweitberechnung),
   Verteilung (keine Ergebnisklasse > 30 %), didaktische Constraints der Stufe, Texte ohne offene Platzhalter. */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/tokenfield.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, TF = LA.TokenField, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const zr = id => manifest.levels.find(l => l.id === id).zr;
const FIELD = { 1: '5', 2: '10', 3: '10', 4: '20', 5: '20', 6: '20', 7: '20', 8: 'strip', 9: 'strip' };
const count = cells => cells.filter(Boolean).length;
const inRange = (x, max, min) => assert.ok(Number.isInteger(x) && x >= (min == null ? 0 : min) && x <= max, `Zahl ${x} außerhalb ${min == null ? 0 : min}…${max}`);

/* Unabhängige Zweitberechnung und didaktische Constraints je Modus. Liefert die Ergebnisklasse für die Verteilungsprüfung. */
const VERIFY = {
  lege(t, level) {
    const d = t.data; inRange(d.n, zr(level), 1);
    assert.strictEqual(d.field, FIELD[level]); assert.strictEqual(t.solution, d.n);
    if (level === 4) assert.ok(d.n >= 6, 'Stufe 4: Zahlen ab 6 im Zwanzigerfeld');
    return d.n;
  },
  wieviele(t, level) {
    const d = t.data; inRange(d.n, zr(level), 1);
    assert.strictEqual(t.solution, d.n);
    if (level === 3 || level === 5) { assert.ok(d.random && d.cells.length === TF.dims(FIELD[level]).size); assert.strictEqual(count(d.cells), d.n); assert.ok(d.cells.every(c => c === 0 || c === d.color)); }
    else assert.ok(!d.random && d.cells === null, 'strukturierte Stufe ohne Zufallslage');
    return d.n;
  },
  blitz(t, level) { assert.ok(t.data.blitz && !t.data.random, 'Blitzblick nur mit strukturierten Feldern'); return VERIFY.wieviele(t, level); },
  zerlegen(t, level, lp) {
    const { r, b, n: sum, variant } = t.data;
    inRange(r, zr(level), 1); inRange(b, zr(level), 1); assert.strictEqual(r + b, sum); inRange(sum, zr(level), 2);
    if (level === 4) assert.ok(sum >= 11, 'Stufe 4: Summe im zweiten Zehner');
    if (lp === 'F' || level === 1) assert.strictEqual(variant, 'plus', 'Tauschaufgaben nicht im F-Profil / Fünferfeld');
    if (variant === 'tausch') { assert.notStrictEqual(r, b); assert.deepStrictEqual(t.solution, [[r, b, sum], [b, r, sum]]); assert.ok(M.zerlegen.check(t, [[b, r, sum], [r, b, sum]]).ok); assert.strictEqual(M.zerlegen.check(t, [[r, b, sum], [r, b, sum]]).errorCode, 'TAUSCH'); }
    else { assert.deepStrictEqual(t.solution, [[r, b, sum]]); assert.ok(M.zerlegen.check(t, [[b, r, sum]]).ok, 'Tauschaufgabe beschreibt das Feld auch'); }
    return variant + ':' + r + '+' + b;
  },
  freunde(t, level, lp) {
    const d = t.data, T = level === 4 ? 20 : 10;
    assert.strictEqual(d.target, T); assert.strictEqual(d.n + t.solution, T); inRange(t.solution, 10, 1); inRange(d.n, T - 1, 1);
    assert.strictEqual(d.phase, lp === 'F' ? 1 : lp === 'Fuchs' ? 3 : d.phase); assert.ok([1, 2, 3].includes(d.phase));
    if (lp === 'S') assert.ok(d.phase === 2 || d.phase === 3);
    return t.solution;
  },
  plusminus(t, level) {
    const { a, b, op, s } = t.data;
    inRange(a, 20, 1); inRange(b, 20, 1);
    const want = op === '+' ? a + b : a - b;
    assert.strictEqual(s, want); assert.strictEqual(t.solution, want); inRange(want, 20, 0);
    const crossing = op === '+' ? (a < 10 && a + b > 10) : (a > 10 && a - b < 10);       // Zehnerübergang: die 10 liegt echt zwischen Start und Ziel
    assert.strictEqual(crossing, level === 7, `${a} ${op} ${b}: Zehnerübergang passt nicht zur Stufe ${level}`);
    assert.strictEqual(t.data.cross, crossing);
    if (crossing) { const d = op === '+' ? 10 - a : a - 10; assert.strictEqual(t.data.d, d); assert.strictEqual(t.data.rest, b - d); assert.ok(t.data.rest >= 1 && d >= 1); }
    if (op === '+') assert.strictEqual(t.swapKey, b + '+' + a);
    return op + want;
  },
  doppel(t, level) { const d = t.data; inRange(d.n, level === 4 ? 10 : 5, 1); assert.strictEqual(t.solution, d.n + d.n); inRange(t.solution, zr(level), 2); return t.solution; },
  passt(t, level) {
    const { r, b, n: sum, x, y, z, fits, type } = t.data;
    assert.strictEqual(r + b, sum); for (const v of [r, b, x, y]) inRange(v, zr(level), 1); inRange(z, zr(level), 1); inRange(sum, zr(level), 2);
    const really = z === sum && ((x === r && y === b) || (x === b && y === r));
    assert.strictEqual(fits, really, 'fits stimmt nicht mit Feld und Aufgabe überein');
    assert.deepStrictEqual(t.solution, fits ? { says: true } : { says: false, term: [r, b, sum] });
    if (type === 'tausch') { assert.ok(x === b && y === r && r !== b); assert.strictEqual(M.passt.check(t, { says: false, term: [r, b, sum] }).errorCode, 'TAUSCH'); }
    if (type === 'summand') assert.strictEqual(x + y, z, 'falscher Summand: Aufgabe ist in sich richtig gerechnet');
    if (type === 'sum') assert.strictEqual(Math.abs(z - sum), 1);
    if (!fits) { assert.ok(!M.passt.check(t, { says: true }).ok); assert.ok(M.passt.check(t, { says: false, term: [b, r, sum] }).ok); assert.ok(!M.passt.check(t, { says: false, term: [x, y, z] }).ok); }
    return type;
  },
  forscher(t, level) {
    const d = t.data, max = zr(level), k = t.kind;
    if (k === 'alle') { let c = 0; for (let r = 1; r < d.n; r++) if (d.n - r >= 1) c++; assert.strictEqual(t.solution, c); inRange(d.n, max, 3); }
    if (k === 'warum') { assert.strictEqual(t.choices.filter(c => c.value === 'a').length, 1); assert.strictEqual(t.choices.length, 3); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3); assert.ok(t.choices.some(c => c.value === (d.n % 2 ? 'ungerade' : 'gerade'))); }
    if (k === 'gleich') { const sol = d.nums.filter(x => { for (let top = 0; top <= x; top++) if (top === x - top) return true; return false; }); assert.deepStrictEqual(t.solution, sol); assert.ok(d.nums.length >= 6 && d.nums.every(x => x >= 1 && x <= max)); assert.ok(sol.length >= 2); }
    if (k === 'geht') { const can = d.n % 2 === 0; assert.strictEqual(t.solution, can ? 'ja' : 'nein'); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, t.choices.length); assert.ok(t.choices.length === 3); inRange(d.n, max, 3); }
    if (k === 'anders') { inRange(d.n, max, 4); assert.strictEqual(d.r + d.b, d.n); assert.ok(d.r >= 1 && d.b >= 1); assert.ok(!M.forscher.check(t, { cells: TF.layout(d.field, d.r, d.b) }).ok, 'gleiche Aufteilung darf nicht gelten'); assert.ok(!M.forscher.check(t, { cells: TF.layout(d.field, d.n, 0) }).ok, 'eine Farbe darf nicht gelten'); }
    assert.ok(['II', 'III'].includes(t.meta.ab));
    return k;
  },
  bilder(t, level, lp) {
    const d = t.data; inRange(d.n, 10, 1); assert.strictEqual(d.cards.length, lp === 'F' ? 4 : 6);
    assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (c.n === d.n ? i : -1)).filter(i => i >= 0)); inRange(t.solution.length, 3, 2);
    assert.strictEqual(new Set(d.cards.filter(c => c.n === d.n).map(c => c.kind)).size, t.solution.length, 'richtige Karten in verschiedenen Darstellungen');
    assert.strictEqual(new Set(d.cards.map(c => c.kind + c.n)).size, d.cards.length);
    for (const c of d.cards) { inRange(c.n, 10, 1); assert.ok(Math.abs(c.n - d.n) <= 2); }
    assert.ok(!M.bilder.check(t, t.solution.slice(1)).ok);
    return 'n' + d.n;
  }
};
const COMP = { bilder: 'darstellen20', lege: 'darstellen20', wieviele: 'anzahl20', blitz: 'anzahl20', zerlegen: 'zerlegen', freunde: 'zehnerfreunde', plusminus: 'plusminus', doppel: 'plusminus', passt: 'zerlegen', forscher: 'forschen' };
const pools = {};

for (const meta of manifest.modes.filter(m => !m.free)) {
  const mode = M[meta.id];
  for (const level of meta.levels) for (const lp of meta.profiles) {
    if (meta.timed && lp === 'F') continue;
    test(`Generator ${meta.id} · Stufe ${level} · Profil ${lp}: ${N} Aufgaben`, () => {
      const rng = LA.rng.mulberry32(level * 131 + lp.length * 7 + meta.id.length);
      const classes = {}, keys = new Set();
      for (let i = 0; i < N; i++) {
        const t = mode.generate(level, lp, rng);
        const cls = VERIFY[meta.id](t, level, lp);
        classes[cls] = (classes[cls] || 0) + 1; keys.add(t.key);
        assert.strictEqual(t.meta.competence, COMP[meta.id]);
        const sol = mode.solve(t);
        const r = mode.check(t, sol);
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
    if (!meta.profiles.includes(lp) || (meta.timed && lp === 'F')) continue;
    for (let seed = 1; seed <= 150; seed++) {
      const r = new LA.engine.Round({ appId: 'a1', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, prev = null, i = 0;
      while ((t = r.next())) {
        if (!t.rep && prev && t.swapKey) assert.notStrictEqual(prev.key, t.swapKey, 'Tauschaufgabe direkt hintereinander');
        keys.push(t.key); prev = t;
        if (!t.rep && i++ % 4 === 1) r.help();
        r.submit(M[meta.id].solve(t));
      }
      const main = keys.slice(0, size);
      assert.ok(new Set(main).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
      assert.strictEqual(r.summary().total, size);
    }
  }
});

test('Prüffunktionen: Fehlertypen und Beobachtungen', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(99); for (let i = 0; i < 200000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? true : r.errorCode || null);
  // Lege die Zahl
  let t = find('lege', 4, 'S', x => x.data.n === 13);
  assert.strictEqual(code(M.lege.check(t, { cells: TF.layout('20', 13, 0), gesture: { taps: 0, drags: 2 } })), true);
  assert.deepStrictEqual(M.lege.check(t, { cells: TF.layout('20', 13, 0), gesture: { taps: 0, drags: 2 } }).obs, []);
  assert.deepStrictEqual(M.lege.check(t, { cells: TF.layout('20', 13, 0, { rule: 'frame' }), gesture: { drags: 3 } }).obs, [], 'Zehnerfeld-weise gelegt gilt auch als strukturiert');
  assert.deepStrictEqual(M.lege.check(t, { cells: TF.layout('20', 13, 0), gesture: { taps: 13, drags: 0 } }).obs, ['ZAEHLT']);
  const scattered = TF.layout('20', 13, 0, { mode: 'random', rng: LA.rng.mulberry32(3) });
  assert.deepStrictEqual(M.lege.check(t, { cells: scattered, gesture: { taps: 2, drags: 3 } }).obs, ['STRUKT_IGN']);
  assert.ok(M.lege.check(t, { cells: scattered, gesture: {} }).praise.includes('ohne Lücken'));
  assert.strictEqual(code(M.lege.check(t, { cells: TF.layout('20', 12, 0), gesture: {} })), 'Z±1');
  assert.strictEqual(code(M.lege.check(t, { cells: TF.layout('20', 14, 0), gesture: {} })), 'Z±1');
  assert.strictEqual(code(M.lege.check(t, { cells: TF.layout('20', 3, 0), gesture: {} })), null);
  assert.strictEqual(code(M.lege.check(t, { cells: TF.layout('20', 10, 3), gesture: { drags: 2 } })), true, 'zwei Farben sind erlaubt');
  t = find('lege', 1, 'F', x => x.data.n === 4);
  assert.deepStrictEqual(M.lege.check(t, { cells: [1, 1, 1, 1, 0], gesture: { taps: 4, drags: 0 } }).obs, [], 'bis 5 ist einzelnes Legen kein Zählen-Befund');
  // Wie viele?
  t = find('wieviele', 4, 'S', x => x.data.n === 13);
  assert.deepStrictEqual([13, 12, 14, 3, 31].map(a => code(M.wieviele.check(t, a))), [true, 'Z±1', 'Z±1', null, null]);
  // Zerlegen
  t = find('zerlegen', 4, 'S', x => x.data.r === 7 && x.data.b === 5 && x.kind === 'plus');
  assert.deepStrictEqual([[[7, 5, 12]], [[5, 7, 12]], [[7, 5, 13]], [[8, 5, 13]], [[7, 5, 2]], [[12, 5, 7]]].map(a => code(M.zerlegen.check(t, a))), [true, true, 'Z±1', 'Z±1', null, null]);
  // Zehnerfreunde
  t = find('freunde', 2, 'S', x => x.data.n === 7);
  assert.deepStrictEqual([3, 2, 4, 7, 10].map(a => code(M.freunde.check(t, a))), [true, 'Z±1', 'Z±1', 'ERG_FALSCH', 'ERG_FALSCH']);
  t = find('freunde', 4, 'Fuchs', x => x.data.n === 14);
  assert.deepStrictEqual([6, 16, 5].map(a => code(M.freunde.check(t, a))), [true, 'ERG_FALSCH', 'Z±1']);
  // Plus und Minus
  t = find('plusminus', 7, 'S', x => x.key === '8+5');
  assert.deepStrictEqual([13, 3, 12, 14, 23, 9].map(a => code(M.plusminus.check(t, a))), [true, 'MINUS_PLUS', 'Z±1', 'Z±1', 'Z±10', null]);
  assert.ok(M.plusminus.praise(t).includes('10 voll gemacht'));
  t = find('plusminus', 7, 'S', x => x.key === '13−5');
  assert.deepStrictEqual([8, 18, 7, 9].map(a => code(M.plusminus.check(t, a))), [true, 'MINUS_PLUS', 'Z±1', 'Z±1']);
  assert.deepStrictEqual([t.data.d, t.data.rest], [3, 2]);
  // Verdoppeln
  t = find('doppel', 4, 'S', x => x.data.n === 6);
  assert.deepStrictEqual([12, 11, 13, 6].map(a => code(M.doppel.check(t, a))), [true, 'Z±1', 'Z±1', null]);
  // Passt das?
  t = find('passt', 4, 'S', x => x.kind === 'fit');
  assert.deepStrictEqual([code(M.passt.check(t, { says: true })), code(M.passt.check(t, { says: false, term: [1, 1, 2] }))], [true, null]);
  t = find('passt', 4, 'S', x => x.kind === 'sum');
  assert.strictEqual(code(M.passt.check(t, { says: false, term: [t.data.r, t.data.b, t.data.n + 1] })), 'Z±1');
  // Forscher
  t = find('forscher', 2, 'Fuchs', x => x.kind === 'alle' && x.data.n === 8);
  assert.deepStrictEqual([7, 8, 6, 9, 4].map(a => code(M.forscher.check(t, a))), [true, 'Z±1', 'Z±1', null, null]);
  t = find('forscher', 2, 'Fuchs', x => x.kind === 'gleich');
  assert.strictEqual(code(M.forscher.check(t, t.solution.slice(1))), null);
  assert.strictEqual(code(M.forscher.check(t, t.data.nums)), null);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['Z±1', 'Z±10', 'ZAEHLT', 'STRUKT_IGN', 'TAUSCH', 'ERG_FALSCH', 'MINUS_PLUS'].includes(c));
});

test('Plättchenfeld: Belegung, Füllreihenfolge, Struktur', () => {
  assert.deepStrictEqual(TF.dims('5'), { cols: 5, rows: 1, size: 5 });
  assert.deepStrictEqual(TF.dims('20'), { cols: 10, rows: 2, size: 20 });
  assert.deepStrictEqual(TF.layout('10', 5, 2), [1, 1, 1, 1, 1, 2, 2, 0, 0, 0]);
  assert.deepStrictEqual(TF.layout('20', 10, 3).join(''), '11111111112220000000');
  assert.deepStrictEqual(TF.layout('20', 7, 0, { rule: 'frame' }).join(''), '11111000001100000000', 'erst das erste Zehnerfeld: 5 oben, 2 unten links');
  assert.deepStrictEqual(TF.layout('d10', 12, 0).join(''), '11111110001111100000', 'Doppel-Zehnerfeld füllt immer zehnerfeldweise');
  assert.deepStrictEqual(TF.count([1, 2, 2, 0, 1], [true, false, false, false, false]), { total: 4, red: 2, blue: 2, crossed: 1, rest: 3 });
  assert.ok(TF.isStructured('20', TF.layout('20', 13, 0)) && TF.isStructured('20', TF.layout('20', 13, 0, { rule: 'frame' })));
  assert.ok(!TF.isStructured('20', [1, 0, 1].concat(new Array(17).fill(0))));
  assert.deepStrictEqual(TF.rowCounts('20', TF.layout('20', 10, 3)), [10, 3]);
  const G = TF.geometry('20'), G10 = TF.geometry('10'), GD = TF.geometry('d10');
  assert.ok(G.x(5) - G.x(4) > G.x(4) - G.x(3), 'Zwanzigerfeld: sichtbare Lücke nach der 5. Spalte');
  assert.strictEqual(G10.x(4) - G10.x(3), G10.x(1) - G10.x(0));
  assert.ok(GD.gap > G.gap, 'Doppel-Zehnerfeld: zwei getrennte Felder');
  const rng = LA.rng.mulberry32(1);
  for (let i = 0; i < 500; i++) { const k = rng.int(0, 20), c = TF.layout('20', k, 0, { mode: 'random', rng }); assert.strictEqual(c.filter(Boolean).length, k); }
  assert.ok(/<svg[^>]+tf-pic/.test(TF.picture('10', TF.layout('10', 3, 2))) && (TF.picture('10', TF.layout('10', 3, 2)).match(/tf-tok/g) || []).length === 5);
});

test('W-A1: Rechenstreifen und Zehnerfeld zeigen dieselbe Farbaufteilung; neue Stufen vor Stufe 1', () => {
  for (let k = 1; k <= 10; k++) { const c = LA.app.splitCells(k); assert.deepStrictEqual(c.filter(x => x === 1).length, Math.min(5, k)); assert.deepStrictEqual(c.filter(x => x === 2).length, Math.max(0, k - 5)); }
  assert.deepStrictEqual(TF.dims('strip'), { cols: 10, rows: 1, size: 10 }); assert.deepStrictEqual(TF.dims('strip2'), { cols: 10, rows: 2, size: 20 });
  assert.deepStrictEqual(LA.engine.orderedLevels(manifest).map(l => l.id), [8, 9, 1, 2, 3, 4, 5, 6, 7], 'Rechenstreifen-Stufen zuerst, alte IDs unverändert');
  for (let k = 1; k <= 10; k++) assert.ok(TF.isStructured('strip', TF.layout('strip', k, 0)));
});

console.log(n + ' Tests bestanden (a1_plaettchenfeld).');
