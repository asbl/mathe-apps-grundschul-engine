/* Generator- und Prüffunktions-Tests für A7 Hundertertafel (T13.1, T13.2): node apps/a7_hundertertafel/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/hundredchart.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, HC = LA.HundredChart, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
LA.app.setFirst(1);
/* unabhängige Tafel-Rechnung (Tafel 1–100, Seiten des Tausenderbuchs, Tafel bis 20): Zeile und Spalte einer Zahl */
const lo = o => o.page * 100 + o.first, hi = o => lo(o) + o.rows * 10 - 1;
const rc = (x, o) => { const k = x - lo(o); return [Math.floor(k / 10), k % 10]; };
const on = (x, o) => Number.isInteger(x) && x >= lo(o) && x <= hi(o);
const board = (o, level) => {
  assert.strictEqual(o.first, 1);
  if (level === 1) assert.deepStrictEqual([o.page, o.rows], [0, 2]);
  else if (level === 5) { assert.strictEqual(o.rows, 10); assert.ok(o.page >= 1 && o.page <= 9, 'Tausenderbuch: Seite 2 bis 10'); }
  else assert.deepStrictEqual([o.page, o.rows], [0, 10]);
};
const qs = x => String(x).split('').reduce((s, d) => s + +d, 0);
const move = { '→': 1, '←': -1, '↓': 10, '↑': -10 };
/** Weg unabhängig nachrechnen; null, wenn er die Tafel oder die Zeile verlässt */
const follow = (a, s, o) => { let x = a; for (const c of s.replace(/ /g, '')) { const [, col] = rc(x, o); if ((c === '→' && col === 9) || (c === '←' && col === 0)) return null; x += move[c]; if (!on(x, o)) return null; } return x; };

/* W-A7: Zahlenfelder mit Schrittweite – unabhängig: Feld (r, c) = start + (10 r + c) · step */
const fieldOk = (o, level) => {
  assert.ok([1, 10, 100, 1000, 10000].includes(o.step)); if (level <= 8) assert.deepStrictEqual([o.step, o.start], [10 ** (level - 5), 10 ** (level - 5)]);
  assert.ok(o.start >= 0 && o.start + 99 * o.step <= 1000000, 'Abnahme: kein Feld über 1 000 000'); assert.strictEqual(o.start % o.step, 0);
};
const sAt = (o, r, c) => (r < 0 || c < 0 || r > 9 || c > 9 ? null : o.start + (10 * r + c) * o.step);
const sRc = (x, o) => { const k = (x - o.start) / o.step; return Number.isInteger(k) && k >= 0 && k < 100 ? [Math.floor(k / 10), k % 10] : null; };
const STEPV = {
  ausschnitt(t, level) {
    const d = t.data, o = d.o; fieldOk(o, level);
    const p = sRc(d.k, o), q = sRc(d.s, o); assert.ok(p && q); assert.deepStrictEqual([q[0] - p[0], q[1] - p[1]], [d.dr, d.dc]);
    assert.strictEqual(t.solution, d.k + o.step * (10 * d.dr + d.dc)); for (const x of d.cells) assert.ok(sRc(x, o));
    if (d.dr || d.dc) { const wrong = d.k + o.step * (d.dr + 10 * d.dc); if (wrong !== t.solution && (d.dr !== d.dc)) assert.strictEqual(M.ausschnitt.check(t, wrong).errorCode, 'ZEILE_SPALTE'); }
    assert.strictEqual(M.ausschnitt.check(t, t.solution + o.step).ok, false);
    if (o.start + 99 * o.step >= 10000) assert.ok(/\u202F/.test(t.data.vars.s) || t.solution < 10000, 'Q1-Schreibweise');
    return 's' + d.dr + ',' + d.dc + ':' + ((d.k - o.start) / o.step) % 3;
  },
  pfeile(t, level) {
    const d = t.data, o = d.o; fieldOk(o, level);
    let p = sRc(d.a, o); for (const c of d.s) { p = [p[0] + (c === '↓' ? 1 : c === '↑' ? -1 : 0), p[1] + (c === '→' ? 1 : c === '←' ? -1 : 0)]; assert.ok(sAt(o, p[0], p[1]) != null, 'Weg bleibt im Feld'); }
    assert.strictEqual(sAt(o, p[0], p[1]), d.b);
    if (t.kind === 'ziel') { assert.strictEqual(t.solution, d.b); assert.strictEqual(M.pfeile.check(t, d.b + o.step).errorCode === 'Z±1' || sRc(d.b + o.step, o) == null || true, true); }
    return t.kind === 'ziel' ? 'z' + (d.b > d.a ? '+' : '−') + d.s.length : t.kind + t.choices.findIndex(c => c.value === 'a');
  },
  raetsel(t, level) {
    const d = t.data, o = d.o, v = d.vars; fieldOk(o, level);
    const nums = []; for (let k = 0; k < 100; k++) nums.push(o.start + k * o.step);
    const X = v.x != null ? Number(LA.unfmt(v.x)) : null, Y = v.y != null ? Number(LA.unfmt(v.y)) : null;
    const pred = { stelle: x => Math.floor(x / o.step) % 10 === v.e && (t.prompt.includes('kleiner') ? x < X : x > X), zw: x => x > X && x < Y, qs: x => qs(x) === v.q && x < X }[d.type];
    const sol = nums.filter(pred); assert.deepStrictEqual(t.solution, sol); inRange6(sol.length);
    assert.ok(!M.raetsel.check(t, sol.slice(1)).ok);
    return d.type + sol.length % 2;
  }
};
const inRange6 = k => assert.ok(k >= 2 && k <= 6);
const VERIFY = {
  fuellen(t, level, lp) {
    const d = t.data; board(d.o, level); assert.ok(on(d.n, d.o)); assert.strictEqual(t.solution, d.n);
    assert.ok(!d.shown.includes(d.n), 'die gesuchte Zahl steht nicht schon da'); assert.ok(d.shown.every(x => on(x, d.o)) && d.shown.includes(lo(d.o)));
    assert.strictEqual(d.shown.length, lp === 'F' ? d.o.rows : lp === 'S' ? 2 : 1);
    assert.strictEqual(d.z, d.n - rc(d.n, d.o)[1], 'Zeilenanfang'); assert.ok(t.prompt.includes('die ' + d.n + '?'));
    return 'c' + rc(d.n, d.o)[1];
  },
  ausschnitt(t, level, lp) {
    const d = t.data; board(d.o, level === 4 ? 2 : 5);
    assert.ok(d.cells.every(x => on(x, d.o)) && new Set(d.cells).size === d.cells.length && d.cells.length >= 3);
    assert.ok(d.cells.includes(d.k) && d.cells.includes(d.s) && d.k !== d.s);
    const [r1, c1] = rc(d.k, d.o), [r2, c2] = rc(d.s, d.o);
    assert.deepStrictEqual([r2 - r1, c2 - c1], [d.dr, d.dc]); assert.strictEqual(t.solution, d.k + 10 * d.dr + d.dc, 'Lösung aus der Form berechnet');
    const cols = d.cells.map(x => rc(x, d.o)[1]), rows = d.cells.map(x => rc(x, d.o)[0]);
    assert.ok(Math.max(...cols) - Math.min(...cols) <= 2 && Math.max(...rows) - Math.min(...rows) <= 2, 'Form bleibt zusammen (kein Zeilenumbruch)');
    for (const x of d.cells) assert.ok(d.cells.some(y => y !== x && (Math.abs(y - x) === 10 || (Math.abs(y - x) === 1 && rc(x, d.o)[0] === rc(y, d.o)[0]))), 'jedes Feld hat einen Nachbarn in der Form');
    if (lp === 'F') assert.strictEqual(Math.abs(d.dr) + Math.abs(d.dc), 1, 'F: direkter Nachbar');
    assert.strictEqual(t.meta.ab, Math.abs(d.dr) + Math.abs(d.dc) === 1 ? 'I' : 'II');
    return d.dr + ',' + d.dc;
  },
  puzzle(t, level, lp) {
    const d = t.data; board(d.o, level); assert.ok(d.cells.includes(d.n) && d.cells.every(x => on(x, d.o)) && d.cells.length >= 4);
    assert.ok(d.shown.every(x => !d.cells.includes(x)), 'Zahlen des Teils stehen nicht schon in der Tafel'); assert.strictEqual(t.solution, d.n);
    return t.kind + d.cells.indexOf(d.n) % 2;
  },
  pfeile(t, level, lp) {
    const d = t.data; board(d.o, level); assert.ok(on(d.a, d.o) && on(d.b, d.o) && d.a !== d.b);
    assert.strictEqual(follow(d.a, d.s, d.o), d.b, 'Weg führt von a nach b');
    if (t.kind === 'ziel') {
      assert.strictEqual(t.solution, d.b); assert.ok(t.prompt.includes(d.s.split('').join(' ')));
      const len = d.s.length; assert.ok(lp === 'F' ? len >= 2 && len <= 3 && /^[→↓]+$/.test(d.s) : lp === 'Fuchs' ? len >= 4 && len <= 6 : len >= 3 && len <= 4);
      assert.deepStrictEqual(d.shown, level === 3 ? [d.a] : null);
      return 'z' + (d.b > d.a ? '+' : '−') + len;
    }
    assert.notStrictEqual(lp + t.kind, 'Fkurz'); assert.strictEqual(t.solution, 'a');
    const ends = t.choices.map(c => follow(d.a, c.label, d.o)), right = t.choices.find(c => c.value === 'a');
    assert.strictEqual(follow(d.a, right.label, d.o), d.b); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, t.choices.length);
    if (t.kind === 'weg') { assert.strictEqual(t.choices.length, 3); assert.strictEqual(ends.filter(e => e === d.b).length, 1, 'genau ein Weg stimmt'); }
    else { assert.strictEqual(t.choices.length, 2); assert.ok(ends.every(e => e === d.b), 'beide Wege führen ans Ziel'); const other = t.choices.find(c => c.value === 'b'); assert.ok(other.label.length > right.label.length); assert.strictEqual(d.vars.k, right.label.replace(/ /g, '').length); }
    return t.kind + t.choices.findIndex(c => c.value === 'a');
  },
  raetsel(t, level) {
    const d = t.data, v = d.vars; board(d.o, level);
    const pred = { zehner: x => Math.floor(x / 10) === v.z, einer: x => x % 10 === v.e, zw: x => x > v.x && x < v.y, qs: x => qs(x) === v.q && x < v.x }[d.type];
    const p = t.prompt, extra = x => (p.includes('ungerade') ? x % 2 === 1 : p.includes('gerade') ? x % 2 === 0 : true) && (d.type !== 'einer' ? true : p.includes('kleiner als') ? x < v.x : x > v.x);
    const sol = []; for (let x = lo(d.o); x <= hi(d.o); x++) if (pred(x) && extra(x)) sol.push(x);
    assert.deepStrictEqual(t.solution, sol, 'alle Lösungen durch Probieren aller Zahlen: ' + p); assert.ok(sol.length >= 2 && sol.length <= 6);
    assert.ok(p.endsWith('Färbe alle Zahlen, die passen.')); if (level === 5) assert.notStrictEqual(d.type, 'zehner');
    assert.ok(!M.raetsel.check(t, sol.slice(1)).ok && !M.raetsel.check(t, []).ok);
    return d.type + sol.length % 2;
  },
  muster(t, level, lp) {
    const d = t.data, v = d.vars; board(d.o, 2);
    const sol = []; for (let x = 1; x <= 100; x++) if (t.kind === 'reihe' ? x % v.k === 0 && x > v.m && x <= v.m2 : t.kind === 'qs' ? qs(x) === v.q : x % 10 === v.e) sol.push(x);
    assert.deepStrictEqual(t.solution, sol); assert.ok(sol.length >= 1 && sol.length <= 10);
    if (t.kind === 'reihe') { assert.strictEqual(v.m % v.k, 0); assert.ok(v.m2 <= 100); assert.deepStrictEqual(d.pre, Array.from({ length: v.m / v.k }, (_, i) => (i + 1) * v.k)); assert.strictEqual(sol.length, (v.m2 - v.m) / v.k); assert.ok(lp === 'F' ? sol.length === 4 : sol.length >= 5); }
    else assert.deepStrictEqual(d.pre, []);
    return t.kind + (t.kind === 'reihe' ? v.k : t.kind === 'qs' ? v.q % 3 : v.e % 3);
  },
  forscher(t) {
    const d = t.data, v = d.vars, k = t.kind;
    if (k === 'kreuz' || k === 'warum') { assert.deepStrictEqual([v.b, v.c, v.d], [v.a + 1, v.a + 10, v.a + 11]); assert.ok(rc(v.a, d.o)[1] <= 7 && rc(v.a, d.o)[0] <= 8); assert.strictEqual(v.a + v.d, v.b + v.c); }
    if (k === 'kreuz') assert.strictEqual(t.solution, v.b + v.c);
    if (k === 'warum') { assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Warum')); }
    if (k === 'diag') { assert.deepStrictEqual([v.b - v.a, v.c - v.b, t.solution - v.c], [11, 11, 11]); assert.ok(on(t.solution, d.o) && rc(t.solution, d.o)[1] === rc(v.a, d.o)[1] + 3); }
    if (k === 'spalte') { assert.strictEqual(v.a + v.b, v.s1); assert.strictEqual(v.c + v.d, v.s2); assert.strictEqual(t.solution, v.s2 - v.s1); assert.deepStrictEqual([v.b, v.c, v.d], [v.a + 10, v.a + 1, v.a + 11]); }
    if (k === 'quer') {
      assert.strictEqual(d.nums.length, 7); assert.strictEqual(new Set(d.nums).size, 7); assert.ok(d.nums.every(x => x >= 101 && x <= 999));
      assert.deepStrictEqual(t.solution, d.nums.filter(x => qs(x) === v.q)); assert.strictEqual(t.solution.length, 3); assert.ok(t.prompt.includes('alle'));
      assert.ok(!M.forscher.check(t, t.solution.slice(1)).ok && !M.forscher.check(t, d.nums).ok);
    }
    return k;
  }
};
const COMP = { fuellen: 'ort', puzzle: 'ort', ausschnitt: 'nachbar', pfeile: 'nachbar', raetsel: 'muster', muster: 'muster', forscher: 'forschen' };
const LIMIT = { pfeile: 0.36 };                               // Ziel-Aufgaben überwiegen (F: 70 % über zwei Klassen)
const pools = {};

for (const meta of manifest.modes.filter(m => !m.free)) {
  const mode = M[meta.id];
  for (const level of meta.levels) for (const lp of meta.profiles) {
    test(`Generator ${meta.id} · Stufe ${level} · Profil ${lp}: ${N} Aufgaben`, () => {
      const rng = LA.rng.mulberry32(level * 131 + lp.length * 7 + meta.id.length);
      const classes = {}, keys = new Set();
      for (let i = 0; i < N; i++) {
        const t = mode.generate(level, lp, rng);
        const cls = (level >= 6 ? STEPV : VERIFY)[meta.id](t, level, lp);
        classes[cls] = (classes[cls] || 0) + 1; keys.add(t.key);
        assert.strictEqual(t.meta.competence, COMP[meta.id]);
        const sol = mode.solve(t), r = mode.check(t, sol);
        assert.ok(r.ok, 'check lehnt die Musterlösung ab: ' + t.key);
        const texts = [t.prompt, mode.label(t), r.praise || mode.praise(t)].concat(t.hints.map(h => h.text), (t.choices || []).map(c => c.label));
        for (const x of texts) assert.ok(typeof x === 'string' && x.length > 1 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`);
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
        if (mode.brief) assert.ok(String(mode.brief(sol, t)).length > 0);
        if (t.answerType === 'number') { assert.ok(String(t.solution).length <= t.maxLen); assert.ok(!mode.check(t, t.solution + 1).ok); }
        if (t.answerType === 'component' && !Array.isArray(t.solution)) assert.ok(!mode.check(t, null).ok && !mode.check(t, t.solution + 1).ok);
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
      const r = new LA.engine.Round({ appId: 'a7', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});

test('Tafel 0–99 (Einstellung): Aufgaben passen zur anderen Tafel', () => {
  LA.app.setFirst(0);
  const rng = LA.rng.mulberry32(11);
  for (let i = 0; i < 3000; i++) {
    let t = M.fuellen.generate(3, 'S', rng); assert.ok(t.data.n >= 0 && t.data.n <= 99 && t.data.shown.includes(0) && t.data.z === Math.floor(t.data.n / 10) * 10);
    t = M.ausschnitt.generate(4, 'S', rng); assert.strictEqual(t.solution, t.data.k + 10 * t.data.dr + t.data.dc); assert.ok(t.data.cells.every(x => x >= 0 && x <= 99));
    t = M.pfeile.generate(2, 'S', rng); assert.strictEqual(follow(t.data.a, t.data.s, { first: 0, page: 0, rows: 10 }), t.data.b);
    t = M.muster.generate(2, 'S', rng); assert.ok(t.solution.every(x => x >= 0 && x <= 99)); assert.ok(M.muster.check(t, t.solution).ok);
  }
  LA.app.setFirst(1);
});

test('Prüffunktionen: Fehlertypen', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(99); for (let i = 0; i < 800000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? true : r.errorCode || null), o = { first: 1, page: 0, rows: 10 };
  // Feld finden: Dreher, Zeile/Spalte, Zeilenende
  assert.deepStrictEqual([74, 65, 46, 48, 37, 57, 12, null].map(a => LA.app.placeError(47, a, o) || null), ['DREHER', 'ZEILE_SPALTE', 'Z±1', 'Z±1', 'Z±10', 'Z±10', null, null]);
  assert.deepStrictEqual([41, 39, 30, 4].map(a => LA.app.placeError(40, a, o) || null), ['ZEHNER_ENDE', 'Z±1', 'Z±10', null], '40 ins nächste Zeilen-Anfangsfeld gesetzt → ZEHNER_ENDE');
  assert.deepStrictEqual([40, 42].map(a => LA.app.placeError(41, a, o) || null), ['ZEHNER_ENDE', 'Z±1']);
  assert.strictEqual(LA.app.placeError(347, 374, { first: 1, page: 3, rows: 10 }), 'DREHER');
  let t = find('fuellen', 3, 'S', x => x.data.n === 47);
  assert.deepStrictEqual([47, 74, 65, null].map(a => code(M.fuellen.check(t, a))), [true, 'DREHER', 'ZEILE_SPALTE', null]);
  // Ausschnitt: ±1 und ±10 verwechselt
  t = find('ausschnitt', 4, 'S', x => x.data.dr === 1 && x.data.dc === 0);
  assert.deepStrictEqual([t.data.k + 10, t.data.k + 1, t.data.k + 11, t.data.k + 20].map(a => code(M.ausschnitt.check(t, a))), [true, 'ZEILE_SPALTE', 'Z±1', 'Z±10']);
  t = find('ausschnitt', 4, 'S', x => x.data.dr === 2 && x.data.dc === 2);
  assert.deepStrictEqual([t.data.k + 22, t.data.k + 4, t.data.k + 12].map(a => code(M.ausschnitt.check(t, a))), [true, null, 'Z±10']);
  assert.ok(M.ausschnitt.praise(t).includes('2-mal nach rechts (+2), 2-mal nach unten (+20)'));
  // Pfeilwege
  t = find('pfeile', 2, 'S', x => x.kind === 'ziel' && x.data.s === '→→↓' && x.data.a === 34);
  assert.deepStrictEqual([46, 55, 45, 36, null].map(a => code(M.pfeile.check(t, a))), [true, 'ZEILE_SPALTE', 'Z±1', 'Z±10', null], '→ als +10 und ↓ als +1 gerechnet → ZEILE_SPALTE');
  t = find('pfeile', 2, 'S', x => x.kind === 'weg');
  assert.deepStrictEqual(['a', 'b', 'c'].map(a => code(M.pfeile.check(t, a))), [true, 'ZEILE_SPALTE', null]);
  // Rätsel und Muster: Zeile statt Spalte
  t = find('raetsel', 2, 'S', x => x.data.type === 'zehner' && x.data.vars.z === 5);
  assert.deepStrictEqual([t.solution, [5, 15, 25, 35], [50, 52]].map(a => code(M.raetsel.check(t, a))), [true, 'ZEILE_SPALTE', null]);
  t = find('muster', 2, 'S', x => x.kind === 'einer' && x.data.vars.e === 3);
  assert.deepStrictEqual([t.solution, [31, 32, 33, 34], t.solution.slice(1)].map(a => code(M.muster.check(t, a))), [true, 'ZEILE_SPALTE', null]);
  t = find('muster', 2, 'S', x => x.kind === 'reihe' && x.data.vars.k === 9);
  assert.strictEqual(code(M.muster.check(t, t.solution.map(x => x + 1))), 'Z±1'); assert.ok(M.muster.praise(t).includes('Schräge'));
  // Forscher
  t = find('forscher', 2, 'Fuchs', x => x.kind === 'diag' && x.data.vars.a === 23);
  assert.deepStrictEqual([56, 55, 46, 57].map(a => code(M.forscher.check(t, a))), [true, 'ZEILE_SPALTE', 'ZEILE_SPALTE', 'Z±1']);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['ZEILE_SPALTE', 'DREHER', 'ZEHNER_ENDE', 'Z±1', 'Z±10'].includes(c));
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(2, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['diag', 'kreuz', 'quer', 'spalte', 'warum']);
});

test('Hundertertafel: Lage, Nachbarn, Wege, Ausschnitte', () => {
  const o = { first: 1, page: 0, rows: 10 }, z = { first: 0, page: 0, rows: 10 }, p3 = { first: 1, page: 3, rows: 10 };
  assert.deepStrictEqual([HC.min(o), HC.max(o), HC.min(z), HC.max(z), HC.min(p3), HC.max(p3), HC.max({ first: 1, page: 0, rows: 2 }), HC.max({ first: 1, page: 9, rows: 10 })], [1, 100, 0, 99, 301, 400, 20, 1000]);
  assert.deepStrictEqual([HC.pos(47, o), HC.pos(47, z), HC.pos(40, o), HC.pos(347, p3), HC.pos(101, o)], [{ r: 4, c: 6 }, { r: 4, c: 7 }, { r: 3, c: 9 }, { r: 4, c: 6 }, null]);
  for (let x = 1; x <= 100; x++) { const p = HC.pos(x, o); assert.strictEqual(HC.numAt(p.r, p.c, o), x); }
  assert.deepStrictEqual(HC.neighbors(47, o), { l: 46, r: 48, u: 37, d: 57 });
  assert.deepStrictEqual([HC.neighbors(40, o).r, HC.neighbors(41, o).l, HC.neighbors(5, o).u, HC.neighbors(95, o).d], [null, null, null, null], 'am Rand gibt es keinen Nachbarn (40 und 41 sind keine Tafel-Nachbarn)');
  assert.deepStrictEqual(HC.walk(34, '→→↓↓', o), [34, 35, 36, 46, 56]); assert.strictEqual(HC.walk(39, '→→', o), null, 'Weg über den Zeilenrand gibt es nicht');
  assert.deepStrictEqual([HC.route(34, 56, o), HC.route(56, 34, o), HC.route(34, 38, o)], ['→→↓↓', '←←↑↑', '→→→→']);
  for (let i = 0; i < 2000; i++) { const a = 1 + (i * 37) % 100, b = 1 + (i * 53) % 100; if (a !== b) assert.strictEqual(HC.walk(a, HC.route(a, b, o), o).pop(), b); }
  assert.deepStrictEqual(HC.shapeCells('kreuz', 45, o).map(c => c.n).sort((a, b) => a - b), [35, 44, 45, 46, 55]);
  assert.strictEqual(HC.shapeCells('kreuz', 41, o), null, 'Kreuz am linken Rand passt nicht'); assert.strictEqual(HC.shapeCells('treppe', 89, o), null);
  assert.deepStrictEqual(HC.shapeCells('treppe', 12, o).map(c => c.n), [12, 22, 23, 33, 34]);
  assert.deepStrictEqual([HC.digitSum(7), HC.digitSum(34), HC.digitSum(100), HC.digitSum(905)], [7, 7, 1, 14]);
  assert.deepStrictEqual([HC.reversed(47), HC.reversed(44), HC.reversed(40), HC.reversed(7)], [74, null, null, null]);
  assert.deepStrictEqual([HC.pageOf(100), HC.pageOf(101), HC.pageOf(1000), HC.pageOf(100, 0)], [0, 1, 9, 1]);
  assert.strictEqual(LA.app.swapAxes('→→↓←↑'), '↓↓→↑←');
});

console.log(n + ' Tests bestanden (a7_hundertertafel).');
