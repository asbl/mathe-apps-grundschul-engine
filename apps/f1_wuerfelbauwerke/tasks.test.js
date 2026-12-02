/* Generator- und Prüffunktions-Tests für F1 Würfelbauwerke (T13.1, T13.2): node apps/f1_wuerfelbauwerke/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/cubes.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, CU = LA.Cubes, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

/* unabhängige Hilfen: Gebäude als Würfelmenge */
const cubesOf = h => { const out = []; h.forEach((r, y) => r.forEach((v, x) => { for (let z = 0; z < v; z++) out.push([x, y, z]); })); return out; };
const total = h => cubesOf(h).length;
const norm = cs => { const mx = Math.min(...cs.map(c => c[0])), my = Math.min(...cs.map(c => c[1])); return cs.map(c => [c[0] - mx, c[1] - my, c[2]].join(',')).sort().join('|'); };
/* Drehung um die senkrechte Achse an der Würfelmenge (nicht am Bauplan) */
const turn = cs => cs.map(([x, y, z]) => [-y, x, z]);
const sameBuilding = (a, b) => { let cs = cubesOf(b); const k = norm(cubesOf(a)); for (let i = 0; i < 4; i++) { if (norm(cs) === k) return true; cs = turn(cs); } return false; };
const conn = h => { const cs = cubesOf(h).filter(c => c[2] === 0).map(c => c[0] + ',' + c[1]); if (!cs.length) return false; const seen = new Set([cs[0]]), todo = [cs[0]]; while (todo.length) { const [x, y] = todo.pop().split(',').map(Number); for (const k of [(x + 1) + ',' + y, (x - 1) + ',' + y, x + ',' + (y + 1), x + ',' + (y - 1)]) if (cs.includes(k) && !seen.has(k)) { seen.add(k); todo.push(k); } } return seen.size === cs.length; };
const frontOf = h => h[0].map((_, x) => Math.max(...h.map(r => r[x])));
const rightOf = h => h.map(r => Math.max(...r)).reverse();
const strip = a => { const b = a.slice(); while (b.length && !b[0]) b.shift(); while (b.length && !b[b.length - 1]) b.pop(); return b; };
const okBuilding = (h, level, lp) => { const n = total(h); int(n, 3, 14); assert.ok(conn(h), 'zusammenhängend'); for (const v of h.flat()) int(v, 0, 3); assert.ok(h.length === h[0].length && [3, 4].includes(h.length)); if (level === 1) { assert.ok(h.slice(0, -1).every(r => r.every(v => !v)), 'Stufe 1: nur eine Reihe'); assert.strictEqual(CU.visible(h), n, 'Stufe 1: nichts verdeckt'); } if (level === 2) assert.ok(h.slice(0, -2).every(r => r.every(v => !v)), 'Stufe 2: zwei Reihen'); return n; };
const VERIFY = {
  koerper(t) {
    const d = t.data, its = d.items.map(id => A.THINGS.find(x => x.id === id));
    assert.ok(its.every(Boolean) && A.KT.includes(t.solution) && t.solution === d.type);
    assert.deepStrictEqual(d.order.slice().sort(), A.KT.slice().sort(), 'drei Karten: je ein Körper');
    if (t.kind === 'welcher') { assert.strictEqual(its.length, 1); assert.strictEqual(its[0].type, t.solution); assert.ok(its[0].sym || its[0].d !== its[0].type, 'Alltagsgegenstand, nicht der Musterkörper'); }
    else { assert.deepStrictEqual(its.map(x => x.type), d.order, 'die Karten zeigen je einen Körper'); if (t.kind === 'rollt') assert.strictEqual(t.solution, 'kugel'); }
    for (const o of A.KT) if (o !== t.solution) assert.ok(!M.koerper.check(t, o).ok);
    for (const x of its) if (x.sym) assert.ok(manifest.symbole.includes(x.sym));
    return t.kind + d.order.indexOf(t.solution);
  },
  nachbauen(t, level, lp) {
    const d = t.data, n = okBuilding(d.target, level, lp); assert.strictEqual(d.vars.n, n);
    assert.ok(M.nachbauen.check(t, { heights: d.target }).ok);
    const r = CU.rotate(d.target); assert.ok(sameBuilding(r, d.target) && M.nachbauen.check(t, { heights: r }).ok, 'Abnahme: gedrehtes Gebäude zählt');
    const less = CU.copy(d.target), y = less.findIndex(row => row.some(v => v)), x = less[y].findIndex(v => v); less[y][x]--; assert.ok(!M.nachbauen.check(t, { heights: less }).ok);
    return 'n' + n % 5;
  },
  wieviele(t, level, lp) {
    const d = t.data, n = okBuilding(d.target, level === 5 ? 3 : level, lp); assert.strictEqual(d.n, n); assert.strictEqual(t.solution, n); assert.ok(d.vis <= n && d.vis >= 1);
    if (level === 1 || (lp === 'F' && level !== 5)) assert.strictEqual(d.vis, n, 'keine verdeckten Würfel'); if (level === 5) assert.ok(d.vis < n, 'Stufe 5: mit verdeckten Würfeln');
    if (d.vis < n) { assert.strictEqual(M.wieviele.check(t, d.vis).errorCode, 'VERDECKT_VERGESSEN'); assert.ok(t.prompt.includes('verdeckt')); }
    return 'n' + n % 5;
  },
  planschreiben(t, level, lp) {
    const d = t.data; okBuilding(d.target, 3, lp); assert.ok(!sameBuilding(CU.mirror(d.target), d.target), 'Gebäude ist nicht spiegelgleich');
    assert.ok(M.planschreiben.check(t, { heights: d.target }).ok); assert.strictEqual(M.planschreiben.check(t, { heights: CU.mirror(d.target) }).errorCode, 'BAUPLAN_GESPIEGELT');
    assert.ok(!M.planschreiben.check(t, { heights: CU.rotate(d.target) }).ok, 'der Bauplan hat eine feste Lage (vorn)');
    return 'n' + total(d.target) % 5;
  },
  nachplan(t, level, lp) {
    const d = t.data; okBuilding(d.target, 3, lp);
    assert.ok(M.nachplan.check(t, { heights: d.target }).ok && M.nachplan.check(t, { heights: CU.rotate(CU.rotate(d.target)) }).ok); assert.strictEqual(M.nachplan.check(t, { heights: CU.mirror(d.target) }).errorCode, 'BAUPLAN_GESPIEGELT');
    return 'n' + total(d.target) % 5;
  },
  welcherplan(t, level, lp) {
    const d = t.data; okBuilding(d.target, 3, lp); assert.deepStrictEqual(d.order.slice().sort(), ['a', 'b', 'c']);
    assert.ok(sameBuilding(d.plans.a, d.target)); assert.ok(!sameBuilding(d.plans.b, d.target) && sameBuilding(CU.mirror(d.plans.b), d.target), 'b ist das Spiegelbild'); assert.ok(!sameBuilding(d.plans.c, d.target) && Math.abs(total(d.plans.c) - total(d.target)) === 1, 'c hat einen Würfel mehr oder weniger');
    if (level === 3) assert.ok(A.eqH(d.plans.a, d.target), 'Stufe 3: Plan liegt wie das Gebäude'); else assert.ok(!A.eqH(d.plans.a, d.target) && t.prompt.includes('gedreht'), 'Stufe 5: Plan gedreht');
    assert.strictEqual(M.welcherplan.check(t, 'b').errorCode, 'BAUPLAN_GESPIEGELT');
    return 'p' + d.order.indexOf('a') + total(d.target) % 3;
  },
  ansichten(t, level, lp) {
    const d = t.data; okBuilding(d.target, 4, lp);
    const want = { front: frontOf(d.target), right: rightOf(d.target), back: frontOf(d.target).slice().reverse(), left: rightOf(d.target).slice().reverse() };
    assert.deepStrictEqual(d.views.a, strip(want[d.side]), 'Ansicht ' + d.side); assert.deepStrictEqual(d.views.b, strip(want[d.side === 'front' || d.side === 'back' ? 'right' : 'front']), 'b ist die Ansicht der anderen Seite');
    assert.strictEqual(new Set(['a', 'b', 'c'].map(k => d.views[k].join(','))).size, 3, 'drei verschiedene Ansichten'); if (level === 4) assert.ok(['front', 'right'].includes(d.side));
    assert.strictEqual(M.ansichten.check(t, 'b').errorCode, 'ANSICHT_SEITE');
    return d.side + d.order.indexOf('a');
  },
  mitn(t, level, lp) {
    const d = t.data, min = d.f.reduce((a, b) => a + b, 0); assert.ok(d.f.length >= 2 && d.f.length <= 3 && d.f.every(x => x >= 1 && x <= 3)); assert.ok(d.n > min && d.n <= min + 3);
    assert.strictEqual(total(d.ex), d.n); assert.deepStrictEqual(strip(frontOf(d.ex)), d.f, 'Beispiel hat die Vorderansicht'); assert.ok(d.ex.flat().every(v => v <= 3));
    // eine andere Lösung zählt auch; zu wenige Würfel nicht
    const alt = CU.empty(3); d.f.forEach((v, x) => { alt[1][x] = v; }); let left = d.n - min; for (let x = 0; x < d.f.length && left; x++) { const add = Math.min(left, d.f[x]); alt[0][x] = add; left -= add; }
    if (!left) assert.ok(M.mitn.check(t, { heights: alt }).ok, 'andere Lösung zählt');
    const bare = CU.empty(3); d.f.forEach((v, x) => { bare[2][x] = v; }); assert.ok(!M.mitn.check(t, { heights: bare }).ok);
    return 'f' + d.f.join('');
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'anzahl') assert.strictEqual(t.solution, BUILDINGS[d.n], 'durch eigenes Abzählen bestätigt');
    if (k === 'minmax') { assert.strictEqual(Math.max(...d.f), Math.max(...d.s)); assert.strictEqual(t.solution, d.which === 'min' ? A.viewMin(d.f, d.s) : A.viewMax(d.f, d.s)); assert.ok(A.viewMin(d.f, d.s) < A.viewMax(d.f, d.s)); }
    if (k === 'treppe') { let s = 0; for (let i = 1; i <= d.k; i++) s += i; assert.strictEqual(t.solution, s); }
    if (k === 'warum') { assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Warum')); }
    if (k === 'finde') { assert.strictEqual(d.cards.length, 6); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (sameBuilding(c, d.target) ? i : -1)).filter(i => i >= 0)); assert.ok(t.solution.length >= 2 && t.solution.length <= 3); assert.ok(t.prompt.includes('Finde alle')); assert.ok(d.cards.every(c => !A.eqH(c, d.target)), 'keine Karte ist der Plan selbst'); }
    return k;
  }
};
/* Anzahl verschiedener Gebäude aus n Würfeln: unabhängig abgezählt über Würfelmengen */
const BUILDINGS = {};
for (const n of [2, 3, 4]) { const seen = new Set(), g2 = CU.empty(n), rec = (cell, left) => { if (!left) { if (conn(g2)) { let cs = cubesOf(g2), best = null; for (let i = 0; i < 4; i++) { const k = norm(cs); if (best == null || k < best) best = k; cs = turn(cs); } seen.add(best); } return; } if (cell >= n * n) return; const y = Math.floor(cell / n), x = cell % n; for (let v = 0; v <= left; v++) { g2[y][x] = v; rec(cell + 1, left - v); } g2[y][x] = 0; }; rec(0, n); BUILDINGS[n] = seen.size; }
const COMP = { koerper: 'koerper', nachbauen: 'bauen', wieviele: 'zaehlen', planschreiben: 'bauplan', nachplan: 'bauplan', welcherplan: 'bauplan', ansichten: 'ansichten', mitn: 'ansichten', forscher: 'forschen' };
const LIMIT = { nachbauen: 0.36, wieviele: 0.36, planschreiben: 0.36, nachplan: 0.36, welcherplan: 0.30, ansichten: 0.30, mitn: 0.30 };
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
      const r = new LA.engine.Round({ appId: 'f1', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});


test('Abnahme F1: Vergleich drehinvariant (4 Drehungen), Spiegelbilder sind verschieden', () => {
  const rng = LA.rng.mulberry32(17);
  for (let i = 0; i < 3000; i++) {
    const n = 3 + i % 2, h = CU.empty(n).map(r => r.map(() => (rng.chance(0.45) ? rng.int(1, 3) : 0))); if (!total(h)) continue;
    let r = h; for (let k = 0; k < 4; k++) { assert.ok(CU.same(h, r), 'jede Vierteldrehung ist dasselbe Gebäude'); assert.strictEqual(CU.canon(r), CU.canon(h)); r = CU.rotate(r); }
    assert.ok(A.eqH(r, h), 'vier Vierteldrehungen ergeben wieder den Plan');
    const m = CU.mirror(h); assert.strictEqual(CU.same(h, m), sameBuilding(h, m), 'Spiegelbild: gleich nur, wenn es durch Drehen entsteht');
    // gegen die unabhängige Prüfung an Würfelmengen
    const o = CU.empty(n).map(row => row.map(() => (rng.chance(0.45) ? rng.int(1, 3) : 0))); if (total(o)) assert.strictEqual(CU.same(h, o), sameBuilding(h, o));
    assert.strictEqual(CU.count(h), total(h)); assert.deepStrictEqual(CU.front(h), frontOf(h)); assert.deepStrictEqual(CU.right(h), rightOf(h)); assert.strictEqual(CU.connected(h), conn(h));
  }
  assert.deepStrictEqual([CU.same([[1, 2], [0, 1]], [[1, 0], [2, 1]]), CU.same([[2, 1, 0], [0, 1, 0]], [[0, 1, 2], [0, 1, 0]]), CU.same([[1, 1]], [[1], [1]]), CU.same([[1, 1]], [[2]])], [true, false, true, false]);
  // verschobene Lage auf dem Raster zählt als gleich
  assert.ok(CU.same([[0, 0, 0], [0, 2, 1], [0, 0, 0]], [[2, 1, 0], [0, 0, 0], [0, 0, 0]]));
});

test('Abnahme F1: Verdeckung – sichtbare Würfel und Zeichenreihenfolge von hinten nach vorn', () => {
  assert.deepStrictEqual([[[3]], [[1, 1], [1, 1]], [[2, 2], [2, 2]], [[1, 0], [0, 3]], [[1, 1], [3, 3]], [[3, 3, 3], [3, 3, 3], [3, 3, 3]], [[1, 2, 3], [0, 3, 0], [0, 3, 0]]].map(CU.visible), [3, 4, 7, 3, 7, 19, 9]);
  // unabhängig: vom Bild aus gerechnet – für viele Bildpunkte wird der vorderste Würfel auf dem Sehstrahl gesucht
  const rng = LA.rng.mulberry32(23);
  const seenFromScreen = h => {
    const n = h.length, m = h[0].length, solid = (x, y, z) => { const yy = Math.floor(y), xx = Math.floor(x); return z >= 0 && yy >= 0 && xx >= 0 && yy < n && xx < m && h[yy][xx] > z; }, hits = {};
    for (let sx = -n - 4; sx <= m + 4; sx += 0.09) for (let sy = -5; sy <= (n + m) / 2 + 1; sy += 0.045) {
      const x0 = sy + sx / 2, y0 = sy - sx / 2;                 // Punkt auf dem Boden, der an dieser Bildstelle liegt
      for (let k = 12; k >= -2; k -= 0.02) if (solid(x0 + k, y0 + k, k)) { const key = Math.floor(x0 + k) + ',' + Math.floor(y0 + k) + ',' + Math.floor(k); hits[key] = (hits[key] || 0) + 1; break; }
    }
    // ein sichtbares Dreieck hat rund 240 Bildpunkte; einzelne Treffer auf Grenzlinien zählen nicht
    return Object.values(hits).filter(c => c >= 100).length;
  };
  for (let i = 0; i < 60; i++) { const h = CU.empty(3).map(r => r.map(() => rng.int(0, 3))); if (!total(h)) continue; assert.strictEqual(CU.visible(h), seenFromScreen(h), 'sichtbare Würfel für Bauplan ' + CU.key(h)); }
  // Maler-Algorithmus: Die Komponente zeichnet Reihen von hinten nach vorn, Türme von unten nach oben (Quelltext-Reihenfolge)
  const src = require('fs').readFileSync(path.join(root, 'core', 'components', 'cubes.js'), 'utf8'), loopLine = /for \(let y = 0; y < n; y\+\+\) for \(let x = 0; x < m; x\+\+\) for \(let z = 0; z < h\[y\]\[x\]; z\+\+\) \{/.exec(src);
  assert.ok(loopLine, 'Zeichenschleife: hinten → vorn, links → rechts, unten → oben');
  // Bildpunkte: ein Würfel weiter vorn oder weiter rechts liegt im Bild tiefer, ein höherer Würfel liegt höher
  const p = CU.pt(1, 1, 0, 3); assert.ok(CU.pt(1, 2, 0, 3)[1] > p[1] && CU.pt(2, 1, 0, 3)[1] > p[1] && CU.pt(1, 1, 1, 3)[1] < p[1] && CU.pt(2, 1, 0, 3)[0] > p[0] && CU.pt(1, 2, 0, 3)[0] < p[0]);
  assert.deepStrictEqual(CU.pt(1, 1, 1, 3), CU.pt(0, 0, 0, 3), 'Würfel schräg dahinter liegt im Bild an derselben Stelle (wird verdeckt)');
});

test('Ansichten: kleinste und größte Würfelzahl (durch Probieren aller Baupläne bestätigt)', () => {
  const cases = [[[2, 1], [2, 1]], [[3, 1], [3, 3]], [[1, 2], [2, 2]], [[3, 2, 1], [3, 1]], [[2, 2], [2, 1, 1]], [[1, 3], [3, 2, 1]]];
  for (const [f, s] of cases) {
    let lo = Infinity, hi = -1; const m = f.length, n = s.length, grid = Array.from({ length: n }, () => new Array(m).fill(0)), top = Math.max(...f);
    const rec = cell => { if (cell === n * m) { if (frontOf(grid).join() === f.join() && rightOf(grid).join() === s.join()) { const t = total(grid); lo = Math.min(lo, t); hi = Math.max(hi, t); } return; } const y = Math.floor(cell / m), x = cell % m; for (let v = 0; v <= top; v++) { grid[y][x] = v; rec(cell + 1); } grid[y][x] = 0; };
    rec(0);
    assert.deepStrictEqual([A.viewMin(f, s), A.viewMax(f, s)], [lo, hi], 'Ansichten ' + f + ' / ' + s);
  }
  assert.deepStrictEqual([BUILDINGS[2], BUILDINGS[3], A.countBuildings(2), A.countBuildings(3), A.countBuildings(4)], [2, 4, 2, 4, BUILDINGS[4]]);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['VERDECKT_VERGESSEN', 'BAUPLAN_GESPIEGELT', 'ANSICHT_SEITE'].includes(c));
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(5, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['anzahl', 'finde', 'minmax', 'treppe', 'warum']);
});

console.log(n + ' Tests bestanden (f1_wuerfelbauwerke).');
