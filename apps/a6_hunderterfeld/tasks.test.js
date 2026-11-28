/* Generator- und Prüffunktions-Tests für A6 Hunderterfeld (T13.1, T13.2): node apps/a6_hunderterfeld/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/pointfield.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, PF = LA.PointField, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);
const count = cells => cells.filter(Boolean).length;
const rects = p => { const out = []; for (let r = 1; r <= 10; r++) for (let c = 1; c <= 10; c++) if (r * c === p) out.push([r, c]); return out; };
const rev = x => Number(String(x).split('').reverse().join(''));

const VERIFY = {
  zeigen(t, level, lp) {
    const d = t.data; int(d.n, 10, 100); assert.strictEqual(t.solution, d.n);
    if (level === 1) assert.strictEqual(d.n % 10, 0); else { assert.ok(d.n % 10 !== 0); if (lp === 'F') assert.ok(d.n < 60); }
    assert.strictEqual(d.vars.z * 10 + d.vars.e, d.n);
    return 'z' + d.vars.z;
  },
  wieviele(t, level, lp) {
    const d = t.data; int(d.n, 1, 100); assert.strictEqual(count(d.cells), d.n); assert.strictEqual(t.solution, d.n);
    if (lp === 'F' || level === 1) assert.strictEqual(t.kind, 'strukt');
    if (t.kind === 'streu') assert.ok(d.n <= 24); else assert.ok(PF.isStructured(d.cells), 'strukturiert: volle Zeilen von oben');
    if (level === 1) assert.strictEqual(d.n % 10, 0);
    return t.kind[0] + Math.floor(d.n / 10);
  },
  bis100(t, level, lp) {
    const d = t.data, v = d.vars; int(d.n, 1, 99); assert.strictEqual(d.n + t.solution, 100);
    assert.strictEqual(d.n + v.e2 + 10 * v.z2, 100); assert.ok(v.e2 >= 0 && v.e2 <= 9 && (d.n + v.e2) % 10 === 0);
    if (lp === 'F') assert.strictEqual(d.n % 5, 0);
    return 's' + Math.floor(t.solution / 10);
  },
  rechnen(t, level, lp) {
    const d = t.data; int(d.a, 11, 99); int(d.b, 2, 39);
    const plus = t.kind === 'plus', cross = plus ? d.a % 10 + d.b % 10 >= 10 : d.b % 10 > d.a % 10;
    assert.strictEqual(d.r, plus ? d.a + d.b : d.a - d.b); int(d.r, 1, 100); assert.strictEqual(t.solution, d.r);
    if (lp === 'F') assert.ok(!cross, 'F-Profil: ohne Überschreiten'); if (lp === 'Fuchs') assert.ok(cross, 'Fuchs: mit Überschreiten');
    const blue = M.rechnen.blueCells(t); assert.strictEqual(blue.length, d.b);
    assert.ok(plus ? blue[0] === d.a && blue[blue.length - 1] === d.r - 1 : blue[0] === d.r && blue[blue.length - 1] === d.a - 1, 'blaue Punkte schließen an die roten an');
    assert.strictEqual(d.vars.bz * 10 + d.vars.be, d.b);
    return t.kind[0] + Math.floor(d.r / 20);
  },
  zerlegen(t, level, lp) {
    const d = t.data; int(d.n, 12, 99);
    assert.strictEqual(d.ex.length, 3); for (const p of d.ex) assert.ok(p[0] > 0 && p[1] > 0 && p[0] + p[1] === d.n);
    assert.strictEqual(M.zerlegen.valid(t, d.ex), 3, 'drei verschiedene Beispiele');
    assert.ok(!M.zerlegen.check(t, d.ex.slice(0, 2)).ok && !M.zerlegen.check(t, []).ok);
    assert.ok(!M.zerlegen.check(t, [d.ex[0], d.ex[1], [d.ex[1][1], d.ex[1][0]]]).ok, 'vertauschte Farben sind keine neue Art');
    return 'n' + d.n % 5;      // gleichmäßig über den Zahlenbereich (das F-Profil hat nur drei Zehnerbereiche)
  },
  forscher(t) {
    const d = t.data, k = t.kind, v = d.vars;
    if (k === 'blatt') { assert.deepStrictEqual(d.covers, rects(d.p)); assert.strictEqual(t.solution, d.covers.length); assert.ok(t.solution >= 2 && t.solution <= 4); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'warum') { assert.strictEqual(rects(d.p).length, 0); assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Warum')); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3); for (let q = 2; q < d.p; q++) assert.ok(d.p % q !== 0, 'Hilfe 2 stimmt nur für Primzahlen'); }
    if (k === 'finde') { assert.strictEqual(d.nums.length, 6); assert.strictEqual(new Set(d.nums).size, 6); assert.deepStrictEqual(t.solution, d.nums.filter(x => rects(x).length > 0)); assert.ok(t.solution.length >= 2 && t.solution.length <= 4); assert.ok(t.prompt.includes('alle')); }
    if (k === 'rest') { assert.strictEqual(t.solution, 100 - d.r * d.c); assert.strictEqual(v.v + v.s, 100); }
    if (k === 'lang') { assert.strictEqual(t.solution * d.r, v.p); int(t.solution, 2, 10); }
    return k;
  }
};
const COMP = { zeigen: 'darstellen', wieviele: 'darstellen', bis100: 'ergaenzen', rechnen: 'rechnen', zerlegen: 'rechnen', forscher: 'forschen' };
const LIMIT = { wieviele: 0.62 };      // Stufe 1 und F-Profil zeigen nur strukturierte Bilder: Klasse = Art + Zehner
const pools = {};

for (const meta of manifest.modes) {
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
          for (const m of x.match(/\d+ [+−] \d+ = \d+/g) || []) { const q = /(\d+) ([+−]) (\d+) = (\d+)/.exec(m); assert.strictEqual(q[2] === '+' ? +q[1] + +q[3] : +q[1] - +q[3], +q[4], 'Rechnung im Text: ' + x); }
        }
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
        if (mode.brief) assert.ok(String(mode.brief(sol, t)).length > 0);
        if (t.answerType === 'number') { assert.ok(String(t.solution).length <= t.maxLen); assert.ok(!mode.check(t, t.solution + 1).ok); }
      }
      const max = Math.max(...Object.values(classes)) / N, lim = level === 1 || lp === 'F' ? LIMIT[meta.id] || 0.30 : 0.30;
      assert.ok(max <= (meta.id === 'wieviele' && level === 2 ? 0.30 : lim), `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 200)})`);
      pools[meta.id + level + lp] = keys.size;
      const a = LA.rng.mulberry32(5), c = LA.rng.mulberry32(5);
      for (let i = 0; i < 300; i++) assert.strictEqual(mode.generate(level, lp, a).key, mode.generate(level, lp, c).key, 'nicht deterministisch');
    });
  }
}

test('Runden: keine Wiederholung derselben Aufgabe, solange der Vorrat reicht', () => {
  for (const meta of manifest.modes) for (const level of meta.levels) for (const [lp, size] of [['F', 5], ['S', 8], ['Fuchs', 6]]) {
    if (!meta.profiles.includes(lp)) continue;
    for (let seed = 1; seed <= 100; seed++) {
      const r = new LA.engine.Round({ appId: 'a6', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});

test('Hunderterfeld: Zählen, Struktur, Einrasten, Lücken nach 5', () => {
  assert.deepStrictEqual(PF.count(PF.layout(38, 25)), { total: 63, c1: 38, c2: 25 });
  for (let k = 0; k <= 100; k++) { assert.ok(PF.isStructured(PF.layout(k))); assert.strictEqual(count(PF.layout(k)), k); }
  const c = PF.layout(37); c[36] = 0; c[99] = 1; assert.ok(!PF.isStructured(c), '37 Punkte mit Lücke sind nicht strukturiert');
  const rng = LA.rng.mulberry32(1); for (let k = 1; k <= 30; k++) assert.strictEqual(count(PF.scatter(k, rng)), k);
  for (let r = 0; r < 10; r++) for (let col = 0; col < 10; col++) { const p = PF.center(r, col); assert.deepStrictEqual(PF.snap(p.x + 5, p.y - 5), { row: r, col }); }
  assert.strictEqual(PF.snap(PF.head(4).x, PF.head(4).y).col, -1, 'Zeilenkopf');
  const dx = col => PF.center(0, col + 1).x - PF.center(0, col).x, dy = r => PF.center(r + 1, 0).y - PF.center(r, 0).y;
  assert.ok(dx(4) > dx(3) && dx(3) === dx(5) && dy(4) > dy(3) && dy(3) === dy(5), 'Lücke nach der 5. Spalte und nach der 5. Zeile');
  assert.deepStrictEqual([37, 40, 5, 100].map(PF.idealMoves), [4, 4, 1, 10]);
});

test('Prüffunktionen: Fehlertypen und Wertung der Struktur', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(77); for (let i = 0; i < 400000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? (r.obs && r.obs.length ? r.obs[0] : true) : r.errorCode || null);
  const val = (total, structured, taps) => ({ total, structured, stats: { taps: taps || 0, rects: 0, rows: 0 } });
  let t = find('zeigen', 2, 'S', x => x.data.n === 37);
  assert.deepStrictEqual([val(37, true), val(37, false), val(37, true, 37), val(37, true, 7), val(73, true), val(36, true), val(47, true), val(30, true)].map(a => code(M.zeigen.check(t, a))), [true, 'STRUKT_IGN', 'ZAEHLT', true, 'DREHER', 'Z±1', 'Z±10', null]);
  assert.deepStrictEqual([M.zeigen.check(t, val(37, true)).praise, M.zeigen.check(t, val(37, false)).praise], ['Richtig. 3 volle Zeilen und 7 Punkte sind 37.', 'Richtig, das sind 37. Mit vollen Zeilen sieht man es schneller: 3 Zeilen und 7 Punkte.']);
  t = find('wieviele', 2, 'S', x => x.data.n === 64 && x.kind === 'strukt');
  assert.deepStrictEqual([64, 46, 65, 54, 60].map(a => code(M.wieviele.check(t, a))), [true, 'DREHER', 'Z±1', 'Z±10', null]);
  t = find('bis100', 3, 'S', x => x.data.n === 37);
  assert.deepStrictEqual([63, 73, 62, 37].map(a => code(M.bis100.check(t, a))), [true, 'Z±10', 'Z±1', null]);
  assert.strictEqual(t.hints[0].text, 'Erst bis zum nächsten Zehner: Es fehlen 3. Dann die leeren Zeilen: 6 Zehner.');
  t = find('rechnen', 4, 'S', x => x.kind === 'plus' && x.data.a === 38 && x.data.b === 25);
  assert.deepStrictEqual([63, { n: 63, blue: 0 }, 36, 53, 64, 13].map(a => code(M.rechnen.check(t, a))), [true, true, 'DREHER', 'Z±10', 'Z±1', null]);
  assert.deepStrictEqual([M.rechnen.collect(63, t), M.rechnen.collect({ n: 63, blue: 25 }, t)], [{ n: 63, blue: null }, { n: 63, blue: 25 }]);
  t = find('zerlegen', 2, 'S', x => x.data.n === 64);
  const kept = [];
  assert.deepStrictEqual([M.zerlegen.keep(t, kept, 60, 3), M.zerlegen.keep(t, kept, 64, 0), M.zerlegen.keep(t, kept, 60, 4), M.zerlegen.keep(t, kept, 4, 60), M.zerlegen.keep(t, kept, 50, 14), M.zerlegen.keep(t, kept, 32, 32)], ['Das sind 63, nicht 64.', 'Nimm beide Farben.', null, 'Diese Art hast du schon.', null, null]);
  assert.strictEqual(M.zerlegen.check(t, kept).praise, 'Richtig. Dreimal 64: 60 + 4, 50 + 14, 32 + 32.');
  assert.deepStrictEqual([LA.app.reverse(37), LA.app.reverse(40), LA.app.reverse(44), LA.app.reverse(7)], [73, null, null, null]);
  assert.deepStrictEqual([LA.app.covers(45), LA.app.covers(24).length, LA.app.covers(11), LA.app.covers(100)], [[[5, 9], [9, 5]], 4, [], [[10, 10]]]);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['ZAEHLT', 'DREHER', 'STRUKT_IGN', 'Z±1', 'Z±10'].includes(c));
});

test('Forscher: fünf Aufgabenarten, zwei mit „Finde alle“ und eine Begründung', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(2, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['blatt', 'finde', 'lang', 'rest', 'warum']);
});

console.log(n + ' Tests bestanden (a6_hunderterfeld).');
