/* Generator- und Prüffunktions-Tests für F5 Legen und Auslegen (T13.1, T13.2): node apps/f5_legen/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/tiles.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, TL = globalThis.LA.Tiles, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const texts = require('./texts.json');
/* unabhängig: Umfang über Randkanten, Zusammenhang über Suche, Quadrate über Ecken, Flächen über die Gaußsche Trapezformel */
const K = c => c[0] + ',' + c[1];
const per = cells => { const s = new Set(cells.map(K)); let p = 0; for (const [x, y] of cells) p += 4 - [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(d => s.has((x + d[0]) + ',' + (y + d[1]))).length; return p; };
const conn = cells => { const s = new Set(cells.map(K)), seen = new Set([K(cells[0])]), todo = [cells[0]]; while (todo.length) { const [x, y] = todo.pop(); for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + d[0]) + ',' + (y + d[1]); if (s.has(k) && !seen.has(k)) { seen.add(k); todo.push([x + d[0], y + d[1]]); } } } return seen.size === s.size && s.size === cells.length; };
const squares = cells => { const s = new Set(cells.map(K)); let n = 0; for (const [x, y] of cells) for (let k = 1; k <= 6; k++) { let ok = true; for (let j = 0; j < k && ok; j++) for (let i = 0; i < k; i++) if (!s.has((x + i) + ',' + (y + j))) { ok = false; break; } if (ok) n++; else break; } return n; };
const shoelace = poly => Math.abs(poly.reduce((a, p, i) => { const q = poly[(i + 1) % poly.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const cover = (sol, target) => { const seen = new Set(); for (const p of sol) for (const k of TL.keys(p)) { assert.ok(!seen.has(k), 'Plättchen überlappen sich'); seen.add(k); } assert.deepStrictEqual([...seen].sort((a, b) => a - b), target, 'Lösung deckt den Umriss genau ab'); };
const inBoard = (target, w, h) => target.forEach(k => { const [x, y] = TL.unkey(k); assert.ok(x >= 0 && y >= 0 && x < w && y < h, 'im Brett'); });
const areaOf = type => TL.shape(type, 0, false).q.length / 4;
const layChecks = (m, t) => { const d = t.data; assert.ok(m.check(t, { mask: d.target.slice(), overlap: 0 }).ok); assert.ok(!m.check(t, { mask: d.target.slice(), overlap: 1 }).ok, 'Überlappung gilt nicht'); assert.ok(!m.check(t, { mask: d.target.slice(1), overlap: 0 }).ok, 'Lücke gilt nicht'); assert.ok(!m.check(t, { mask: d.target.concat(TL.key(0, 30, 0)), overlap: 0 }).ok, 'Überstand gilt nicht'); assert.ok(!m.check(t, { mask: [], overlap: 0 }).ok); };
const VERIFY = {
  formen(t, level, lp) {
    const d = t.data, kinds = d.forms.map(f => f.k);
    for (const f of d.forms) assert.ok(A.FK.includes(f.k));
    if (t.kind === 'ecken') { assert.strictEqual(t.solution, { kreis: 0, dreieck: 3, viereck: 4 }[d.k]); assert.ok(!M.formen.check(t, t.solution === 3 ? 4 : 3).ok); return 'e' + d.k; }
    if (t.kind === 'muster') {
      const u = { AB: 2, ABC: 3, AAB: 3, ABB: 3 }[d.typ]; assert.strictEqual(d.forms.length, 6);
      for (let i = u; i < 6; i++) assert.strictEqual(d.forms[i].k, d.forms[i - u].k, 'Muster wiederholt sich');
      assert.strictEqual(d.opts.a.k, d.forms[6 - u].k, 'richtige Fortsetzung'); assert.strictEqual(new Set(['a', 'b', 'c'].map(o => d.opts[o].k)).size, 3, 'drei verschiedene Formen zur Wahl');
      assert.ok(!M.formen.check(t, 'b').ok && !M.formen.check(t, 'c').ok); return 'm' + d.order.indexOf('a');
    }
    assert.deepStrictEqual(t.solution, kinds.map((k, i) => (k === d.k ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 2, lp === 'F' ? 3 : 4); assert.strictEqual(kinds.length, lp === 'F' ? 6 : 8);
    assert.ok(!M.formen.check(t, t.solution.slice(1)).ok, 'nicht alle gefunden'); assert.ok(!M.formen.check(t, t.solution.concat(kinds.findIndex(k => k !== d.k))).ok, 'eine falsche Form dabei');
    assert.ok(M.formen.check(t, t.solution.slice().reverse()).ok, 'Reihenfolge egal');
    return 'f' + d.k;
  },
  umriss(t, level, lp) {
    const d = t.data, types = d.sol.map(p => p.type); cover(d.sol, d.target); inBoard(d.target, d.w, d.h); layChecks(M.umriss, t);
    assert.strictEqual(d.target.length / 4, types.reduce((a, x) => a + areaOf(x), 0));
    if (level === 1) { assert.ok(types.every(x => x === 'sq' || x === 'tri')); int(types.length, 3, 7); const tri = types.filter(x => x === 'tri').length; int(tri, lp === 'F' ? 0 : 1, 2); } else { assert.ok(types.filter(x => x === 'win').length >= 2 && types.every(x => x === 'sq' || x === 'win')); int(types.length, 2, 5); }
    const cells = [...new Set(d.target.map(k => { const q = TL.unkey(k); return q[0] + ',' + q[1]; }))].map(s => s.split(',').map(Number)); assert.ok(conn(cells), 'Umriss hängt zusammen');
    assert.ok(TL.solve(d.target, types, { flip: false }), 'mit den Plättchen lösbar');
    return level + ':' + types.length + (types.includes('tri') ? 't' + types.filter(x => x === 'tri').length : '') + ':' + (d.target.reduce((x, y) => x + y, 0) % 7);
  },
  wieviele(t, level, lp) {
    const d = t.data; assert.strictEqual(new Set(d.cells.map(K)).size, d.cells.length); assert.strictEqual(t.solution, d.cells.length); assert.ok(conn(d.cells)); d.cells.forEach(c => { int(c[0], 0, 5); int(c[1], 0, 4); });
    int(t.solution, 3, 14); assert.strictEqual(d.per, per(d.cells)); assert.strictEqual(d.grid, lp === 'F');
    if (d.per !== t.solution) assert.strictEqual(M.wieviele.check(t, d.per).errorCode, 'UMFANG_FLAECHE'); assert.ok(!M.wieviele.check(t, t.solution + 1).ok);
    return 'n' + t.solution;
  },
  groesser(t, level, lp) {
    const d = t.data, a = d.A.length, b = d.B.length; assert.ok(conn(d.A) && conn(d.B)); assert.strictEqual(new Set(d.A.map(K)).size, a); assert.strictEqual(new Set(d.B.map(K)).size, b);
    assert.strictEqual(t.solution, a > b ? 'A' : b > a ? 'B' : 'gleich'); assert.ok(Math.abs(a - b) <= 3); if (lp === 'F') assert.ok(Math.abs(a - b) >= 2);
    assert.deepStrictEqual(t.choices.map(c => c.value), ['A', 'B', 'gleich']); assert.ok(t.hints[1].text.includes('A hat ' + a + ' ') && t.hints[1].text.includes('B hat ' + b + ' '));
    return t.solution + (a % 2);
  },
  quadrate(t, level, lp) {
    const d = t.data; assert.strictEqual(t.solution, squares(d.cells)); assert.ok(t.solution > d.cells.length, 'es gibt auch größere Quadrate'); assert.strictEqual(M.quadrate.check(t, d.cells.length).errorCode, 'NUR_EINZELNE');
    int(d.cells.length, d.w * d.h - 1, d.w * d.h); assert.ok(conn(d.cells)); assert.strictEqual(d.counts.reduce((x, y) => x + y, 0), t.solution); assert.strictEqual(d.counts[0], d.cells.length);
    assert.ok(t.hints[1].text.includes('Zusammen sind es ' + t.solution)); if (lp === 'F') assert.strictEqual(d.cells.length, d.w * d.h);
    return d.w + 'x' + d.h + (d.cells.length < d.w * d.h ? 'c' : '');
  },
  tangram(t, level, lp) {
    const d = t.data; assert.strictEqual(d.target.length, 64, 'Fläche 16 Kästchen'); cover(d.sol, d.target); inBoard(d.target, d.w, d.h); layChecks(M.tangram, t);
    assert.deepStrictEqual(d.sol.map(p => p.type).sort(), TL.TANGRAM.slice().sort(), 'alle sieben Teile'); assert.strictEqual(d.pre, lp === 'F' ? 4 : lp === 'S' && level === 2 ? 2 : 0); assert.ok(LA.app.FIG[d.name]); if (lp === 'F') assert.strictEqual(d.rot, 0);
    assert.strictEqual(shoelace(LA.app.FIG[d.name][1]), 16);
    return d.name + (level === 3 ? '' : d.rot % 2);
  },
  pentomino(t, level, lp) {
    const d = t.data; assert.strictEqual(d.w, 5); int(d.h, 3, 4); assert.strictEqual(d.target.length, d.w * d.h * 4); cover(d.sol, d.target); inBoard(d.target, d.w, d.h); layChecks(M.pentomino, t);
    assert.strictEqual(d.types.length, d.h); assert.strictEqual(new Set(d.types).size, d.h, 'jedes Pentomino nur einmal'); assert.ok(d.types.every(x => TL.PENTOMINOS.includes(x))); assert.deepStrictEqual(d.sol.map(p => p.type).sort(), d.types.slice().sort());
    assert.strictEqual(d.pre, lp === 'F' ? 1 : 0);
    return d.h + d.types.join('');
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'gross' || k === 'klein') {
      assert.strictEqual(d.p, k === 'gross' ? EXT[d.n].max : EXT[d.n].min, 'Grenze stimmt mit der vollständigen Suche überein'); assert.strictEqual(d.ex.length, d.n); assert.ok(conn(d.ex)); assert.strictEqual(per(d.ex), d.p); d.ex.forEach(c => { int(c[0], 0, 6); int(c[1], 0, 5); });
      assert.ok(M.forscher.check(t, { cells: d.ex }).ok); assert.ok(!M.forscher.check(t, { cells: d.ex.slice(1) }).ok, 'zu wenige Quadrate'); const far = d.ex.slice(0, -1).concat([[6, 5]]); if (!conn(far)) assert.ok(!M.forscher.check(t, { cells: far }).ok, 'nicht zusammenhängend');
      const other = k === 'gross' ? Array.from({ length: d.n }, (_, i) => [1 + i % Math.ceil(Math.sqrt(d.n)), Math.floor(i / Math.ceil(Math.sqrt(d.n)))]) : null; if (other && per(other) !== d.p) assert.ok(!M.forscher.check(t, { cells: other }).ok, 'kleinerer Umfang gilt nicht');
    }
    if (k === 'begruende') { assert.strictEqual(d.A.length, d.B.length); assert.ok(conn(d.A) && conn(d.B)); assert.notStrictEqual(per(d.A), per(d.B)); const a = t.choices.find(c => c.value === 'a').label; assert.ok(a.includes(String(per(d.A))) && a.includes(String(per(d.B)))); assert.strictEqual(M.forscher.check(t, 'b').errorCode, 'UMFANG_FLAECHE'); assert.ok(t.prompt.includes('Begründe')); assert.ok(d.story.includes(d.A.length + ' Quadrate')); }
    if (k === 'alle') { assert.strictEqual(d.figs.length, 6); assert.strictEqual(new Set(d.figs.map(f => f.map(K).join(';'))).size, 6); d.figs.forEach(f => assert.ok(conn(f))); assert.deepStrictEqual(t.solution, d.figs.map((f, i) => ((d.crit === 'umfang' ? per(f) : f.length) === d.value ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 2, 4); assert.ok(t.prompt.includes('Finde alle') && t.prompt.includes(String(d.value))); }
    if (k === 'umfang') { assert.strictEqual(t.solution, per(d.cells)); assert.ok(conn(d.cells)); assert.notStrictEqual(d.cells.length, t.solution); assert.strictEqual(M.forscher.check(t, d.cells.length).errorCode, 'UMFANG_FLAECHE'); }
    return k;
  }
};
/* vollständige Suche: größter und kleinster Umfang aller zusammenhängenden Figuren aus n Quadraten (n ≤ 9), darüber die bekannten Formeln */
const EXT = {};
{ let layer = new Map([['0,0', [[0, 0]]]]);
  for (let n = 1; n <= 9; n++) {
    let mx = 0, mn = 99; for (const cells of layer.values()) { const p = per(cells); mx = Math.max(mx, p); mn = Math.min(mn, p); } EXT[n] = { max: mx, min: mn };
    if (n === 9) break;
    const next = new Map(); for (const cells of layer.values()) { const s = new Set(cells.map(K)); for (const [x, y] of cells) for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = [x + d[0], y + d[1]]; if (s.has(K(c))) continue; const all = cells.concat([c]), ax = Math.min(...all.map(q => q[0])), ay = Math.min(...all.map(q => q[1])), nm = all.map(q => [q[0] - ax, q[1] - ay]).sort((a, b) => a[1] - b[1] || a[0] - b[0]), key = nm.map(K).join(';'); if (!next.has(key)) next.set(key, nm); } } layer = next;
  }
  for (let n = 1; n <= 9; n++) { assert.strictEqual(EXT[n].max, 2 * n + 2); assert.strictEqual(EXT[n].min, 2 * Math.ceil(2 * Math.sqrt(n))); }
  for (const n of [10, 12]) EXT[n] = { max: 2 * n + 2, min: 2 * Math.ceil(2 * Math.sqrt(n)) }; }
/* Erweiterung 1.1 (W-F5): Parkett (Winkel an einer Ecke: 360° teilbar durch den Innenwinkel bzw. Vierecke/Dreiecke immer) und Zerschneiden */
const INNEN = { quadrat: 90, rechteck: 90, dreieck: 60, sechseck: 120, fuenfeck: 108, achteck: 135 };
VERIFY.parkett = (t) => {
  const f = t.data.form, tiles = f === 'kreis' ? false : f in INNEN ? 360 % INNEN[f] === 0 : ['parallelogramm', 'trapez'].includes(f);
  assert.strictEqual(t.solution, tiles ? 'ja' : 'nein', 'Parkett nachgeprüft: ' + f);
  assert.strictEqual(M.parkett.check(t, tiles ? 'nein' : 'ja').errorCode, 'PARKETT');
  return f;
};
VERIFY.zerschneiden = (t) => {
  const d = t.data; int(d.b, 3, 6); int(d.h, 2, 4); assert.ok(d.sh >= 1 && d.sh < d.b);
  if (t.kind === 'schnitt') { assert.strictEqual(t.solution, 'hoehe'); assert.strictEqual(M.zerschneiden.check(t, 'diagonale').errorCode, 'SCHNITT_FALSCH'); return 'schnitt' + d.order.indexOf('hoehe'); }
  // Fläche: Parallelogramm mit der Schuhbandformel = Grundseite · Höhe
  const P = [[0, d.h], [d.b, d.h], [d.b + d.sh, 0], [d.sh, 0]], A = Math.abs(P.reduce((s, a, i) => { const b = P[(i + 1) % 4]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  assert.strictEqual(t.solution, A);
  assert.strictEqual(M.zerschneiden.check(t, 2 * (d.b + d.h)).errorCode, 'UMFANG_FLAECHE');
  return 'f' + A % 5;
};
const COMP = { formen: 'formen', umriss: 'auslegen', wieviele: 'flaeche', groesser: 'flaeche', quadrate: 'zaehlen', tangram: 'auslegen', pentomino: 'auslegen', forscher: 'forschen', parkett: 'parkett', zerschneiden: 'zerlegen' };
const LIMIT = { groesser: 0.45, quadrate: 0.6, tangram: 0.4, pentomino: 0.5, umriss: 0.5, parkett: 0.2, zerschneiden: 0.36 };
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
      const r = new LA.engine.Round({ appId: 'f5', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});







test('Abnahme F5: Prüfung über Flächenabdeckung (Rasterisierung)', () => {
  const polys = { tri: [[0, 0], [1, 0], [0, 1]], tL: [[0, 0], [4, 0], [2, 2]], tM: [[0, 0], [2, 0], [0, 2]], tS: [[0, 0], [2, 0], [1, 1]], tQ: [[1, 0], [2, 1], [1, 2], [0, 1]], tP: [[0, 0], [2, 0], [3, 1], [1, 1]] };
  for (const k of Object.keys(polys)) assert.strictEqual(areaOf(k), shoelace(polys[k]), k + ': Viertel-Raster = Fläche des Vielecks');
  assert.strictEqual(TL.TANGRAM.reduce((a, x) => a + areaOf(x), 0), 16); for (const p of TL.PENTOMINOS) assert.strictEqual(areaOf(p), 5); assert.strictEqual(TL.PENTOMINOS.length, 12);
  assert.deepStrictEqual(TL.PENTOMINOS.map(p => TL.orientations(p).length), [8, 2, 8, 8, 8, 4, 4, 4, 4, 1, 8, 4], 'Zahl der Lagen je Pentomino');
  for (const type of TL.TYPES) for (const o of TL.orientations(type)) { assert.strictEqual(o.s.q.length, TL.shape(type, 0, false).q.length, 'Drehen und Wenden erhält die Fläche'); assert.strictEqual(new Set(o.s.q.map(q => q.join(','))).size, o.s.q.length); assert.ok(o.s.q.every(q => q[0] >= 0 && q[1] >= 0)); }
  const a = TL.keys({ type: 'tri', rot: 0, flip: false, x: 2, y: 1 }), b = TL.keys({ type: 'tri', rot: 2, flip: false, x: 2, y: 1 });
  assert.deepStrictEqual(a.concat(b).sort((x, y) => x - y), TL.cellMask([[2, 1]]), 'zwei Dreiecke ergeben genau ein Quadrat');
  assert.strictEqual(TL.perimeter([[0, 0], [1, 0], [0, 1], [1, 1]]), 8); assert.strictEqual(TL.perimeter([[0, 0], [1, 0], [2, 0]]), 8); assert.ok(!TL.connected([[0, 0], [1, 1]])); assert.ok(TL.connected([[0, 0], [0, 1], [1, 1]]));
  assert.deepStrictEqual(LA.app.countSquares([[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]]), [9, 4, 1]);
});

test('Abnahme F5: Pentomino- und Tangram-Lösungen sind nicht hinterlegt – der Löser findet sie', () => {
  const box = (w, h) => { const c = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) c.push([x, y]); return TL.cellMask(c); };
  let solvable = 0, sets = 0; const P = TL.PENTOMINOS;
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) { sets++; const s = TL.solve(box(5, 3), [P[i], P[j], P[k]]); if (s) { solvable++; cover(s, box(5, 3)); assert.deepStrictEqual(s.map(p => p.type), [P[i], P[j], P[k]]); } }
  assert.strictEqual(sets, 220); assert.ok(solvable >= 5 && solvable < 60, solvable + ' lösbare Dreiergruppen für 3 mal 5');
  assert.strictEqual(TL.solve(box(5, 3), ['pI', 'pX', 'pV']), null, 'unlösbare Auswahl wird erkannt'); assert.strictEqual(TL.solve(box(5, 3), ['pP', 'pU']), null, 'falsche Fläche');
  const s5 = TL.solve(box(5, 5), ['pL', 'pP', 'pU', 'pV', 'pY'].sort()) || TL.solve(box(5, 5), ['pF', 'pL', 'pP', 'pT', 'pY']); if (s5) cover(s5, box(5, 5));
  const src = require('fs').readFileSync(require('path').join(__dirname, 'app.js'), 'utf8') + require('fs').readFileSync(require('path').join(__dirname, '../../core/components/tiles.js'), 'utf8');
  assert.ok(!/sol\s*[:=]\s*\[\s*\{\s*type/.test(src), 'keine fest eingetragenen Lösungen im Quelltext');
  for (const name of Object.keys(LA.app.FIG)) { const m = TL.raster(LA.app.FIG[name][1]).map(q => TL.key(q[0], q[1], q[2])).sort((x, y) => x - y), s = TL.solve(m, TL.TANGRAM); assert.ok(s, name + ' ist mit den sieben Teilen legbar'); cover(s, m); }
  assert.ok(TL.canPlace(8, 8, [], ['pX'])); assert.strictEqual(TL.canPlace(2, 2, [], P), null); assert.strictEqual(TL.canPlace(5, 1, TL.cellMask([[2, 0]]), ['pI']), null);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['NUR_EINZELNE', 'UMFANG_FLAECHE', 'PARKETT', 'SCHNITT_FALSCH'].includes(c));
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(3, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['alle', 'begruende', 'gross', 'klein', 'umfang']);
});

console.log(n + ' Tests bestanden (f5_legen).');
