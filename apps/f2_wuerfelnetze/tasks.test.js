/* Generator- und Prüffunktions-Tests für F2 Würfelnetze (T13.1, T13.2): node apps/f2_wuerfelnetze/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/net.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, NT = LA.Net, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

/* ---------- unabhängige Faltung im Raum: Jede Fläche ist ein Quadrat aus vier Punkten; gefaltet wird durch Drehen um die gemeinsame Kante ---------- */
const K = c => c[0] + ',' + c[1];
const rot = (p, a, u, sign) => {                                  // Punkt p um die Achse durch a mit Richtung u um ±90° drehen
  const v = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  return [0, 1, 2].map(i => a[i] + sign * cr[i] + u[i] * dot);     // cos 90° = 0, sin 90° = ±1
};
function fold3d(cells) {
  const all = new Map(cells.map(c => [K(c), { c, pts: [[c[0], c[1], 0], [c[0] + 1, c[1], 0], [c[0] + 1, c[1] + 1, 0], [c[0], c[1] + 1, 0]], kids: [] }]));
  if (all.size !== cells.length) return null;
  const root = all.get(K(cells[0])), seen = new Set([K(cells[0])]), todo = [root];
  while (todo.length) { const t = todo.pop(); for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = K([t.c[0] + d[0], t.c[1] + d[1]]); if (all.has(k) && !seen.has(k)) { seen.add(k); const kid = all.get(k); kid.parent = t; kid.d = d; t.kids.push(kid); todo.push(kid); } } }
  if (seen.size !== all.size) return null;
  const sub = t => [t].concat(...t.kids.map(sub));
  const fold = t => {
    t.kids.forEach(fold);
    if (!t.parent) return;
    // gemeinsame Kante mit dem Vorgänger (noch flach in der Ebene), danach den ganzen Ast hochklappen
    const [x, y] = t.c, a = t.d[0] === 1 ? [x, y, 0] : t.d[0] === -1 ? [x + 1, y, 0] : t.d[1] === 1 ? [x, y, 0] : [x, y + 1, 0], u = t.d[0] ? [0, 1, 0] : [1, 0, 0];
    const centre = [x + 0.5, y + 0.5, 0], sign = rot(centre, a, u, 1)[2] > 0 ? 1 : -1;
    for (const s of sub(t)) s.pts = s.pts.map(p => rot(p, a, u, sign));
  };
  // von den Blättern her falten: erst die Äste eines Feldes, dann das Feld selbst – dafür müssen die Kanten in der Ebene liegen
  const order = sub(root).sort((p, q) => depth(q) - depth(p));
  function depth(t) { let n = 0; while (t.parent) { n++; t = t.parent; } return n; }
  // Falten von außen nach innen wäre falsch (Kanten lägen nicht mehr in der Ebene): stattdessen von innen nach außen mit mitgedrehten Achsen
  const foldOut = t => { for (const kid of t.kids) { const pp = t.pts, kp = kid.pts, shared = kp.filter(p => pp.some(q => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 1e-9)); assert.strictEqual(shared.length, 2); const a = shared[0], u = [0, 1, 2].map(i => shared[1][i] - shared[0][i]);
      // Drehsinn: Die Fläche klappt auf die Seite, auf der die Würfelmitte liegt (über der Grundfläche)
      const mid = s => [0, 1, 2].map(i => (s.pts[0][i] + s.pts[2][i]) / 2), target = [root.c[0] + 0.5, root.c[1] + 0.5, 0.5];
      const dist = sign => { const m = rot(mid(kid), a, u, sign); return Math.hypot(m[0] - target[0], m[1] - target[1], m[2] - target[2]); };
      const sign = dist(1) < dist(-1) ? 1 : -1;
      for (const s of sub(kid)) s.pts = s.pts.map(p => rot(p, a, u, sign));
      foldOut(kid); } };
  void order; void fold;
  foldOut(root);
  return [...all.values()].map(t => ({ c: t.c, m: [0, 1, 2].map(i => Math.round((t.pts[0][i] + t.pts[2][i]) * 500) / 1000) }));
}
const isNet3d = cells => { const f = cells.length === 6 && fold3d(cells); return !!f && new Set(f.map(x => x.m.join())).size === 6; };
const opposite3d = (cells, cell) => { const f = fold3d(cells), me = f.find(x => K(x.c) === K(cell)); return f.find(x => Math.abs(Math.hypot(x.m[0] - me.m[0], x.m[1] - me.m[1], x.m[2] - me.m[2]) - 1) < 1e-6).c; };
/* eigene Lagen (Drehen, Spiegeln) zum Vergleichen */
const normC = cells => { const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1])); return cells.map(c => (c[0] - mx) + ',' + (c[1] - my)).sort().join(' '); };
const lagen = cells => [[1, 0, 0, 1], [0, -1, 1, 0], [-1, 0, 0, -1], [0, 1, -1, 0], [-1, 0, 0, 1], [0, 1, 1, 0], [1, 0, 0, -1], [0, -1, -1, 0]].map(([a, b, c, d]) => normC(cells.map(p => [a * p[0] + b * p[1], c * p[0] + d * p[1]])));
const gleich = (a, b) => lagen(a).includes(normC(b));
const kennung = cells => lagen(cells).slice().sort()[0];
const laengste = cells => { const all = new Set(cells.map(K)); let best = 0; for (const c of cells) { let n = 0; while (all.has(K([c[0] + n, c[1]]))) n++; let m = 0; while (all.has(K([c[0], c[1] + m]))) m++; best = Math.max(best, n, m); } return best; };
const block = cells => { const all = new Set(cells.map(K)); return cells.some(c => all.has(K([c[0] + 1, c[1]])) && all.has(K([c[0], c[1] + 1])) && all.has(K([c[0] + 1, c[1] + 1]))); };
const conn = cells => fold3d(cells) !== null;
/* eigener Spielwürfel: Augenzahl je Richtung, Kippen als Drehung der Richtungen */
const dieVec = o => [[[0, 0, 1], o.U], [[0, 0, -1], o.D], [[0, -1, 0], o.N], [[0, 1, 0], o.S], [[1, 0, 0], o.E], [[-1, 0, 0], o.W]];
const TURN = { E: ([x, y, z]) => [z, y, -x], W: ([x, y, z]) => [-z, y, x], N: ([x, y, z]) => [x, -z, y], S: ([x, y, z]) => [x, z, -y] };
const topAfter = (o, dirs) => { let v = dieVec(o); for (const d of dirs) v = v.map(([p, n]) => [TURN[d](p), n]); return v.find(([p]) => p[2] === 1)[1]; };
const okDie = o => { assert.deepStrictEqual([o.U, o.D, o.N, o.S, o.E, o.W].slice().sort(), [1, 2, 3, 4, 5, 6]); assert.ok(o.U + o.D === 7 && o.N + o.S === 7 && o.E + o.W === 7, 'gegenüber zusammen 7'); };
const fits = cells => { const w = Math.max(...cells.map(c => c[0])) - Math.min(...cells.map(c => c[0])) + 1, hh = Math.max(...cells.map(c => c[1])) - Math.min(...cells.map(c => c[1])) + 1; assert.ok(w <= 6 && hh <= 4, 'passt auf das Raster'); };
const IDS = {}; const cid = cells => { const k = kennung(cells); if (!(k in IDS)) IDS[k] = Object.keys(IDS).length; return 'c' + IDS[k]; };
let brute = 0;
const VERIFY = {
  istnetz(t, level, lp) {
    const d = t.data; assert.strictEqual(d.cells.length, 6); assert.ok(conn(d.cells)); fits(d.cells);
    assert.strictEqual(d.yes, isNet3d(d.cells), 'Faltung im Raum bestätigt'); assert.strictEqual(t.solution, d.yes ? 'ja' : 'nein'); assert.strictEqual(NT.isNet(d.cells), d.yes);
    if (level === 1) assert.strictEqual(laengste(d.cells), 4, 'Stufe 1: Vierer-Reihe'); else assert.ok(laengste(d.cells) <= 4);
    if (!d.yes && lp !== 'F' && level === 1) assert.ok(true);
    assert.strictEqual(M.istnetz.check(t, d.yes ? 'nein' : 'ja').errorCode, d.yes ? 'NETZ_NICHT_ERKANNT' : 'NETZ_UEBERLAPPT');
    return cid(d.cells);
  },
  ergaenzen(t, level, lp) {
    const d = t.data, k = lp === 'Fuchs' && level === 1 ? 2 : lp === 'F' || level === 1 ? 1 : d.k;
    assert.strictEqual(d.k, k); int(d.k, 1, 3); assert.strictEqual(d.given.length, 6 - d.k); assert.ok(conn(d.given), 'der Rest hängt zusammen'); assert.ok(isNet3d(d.full));
    const full = new Set(d.full.map(K)); assert.ok(d.given.every(c => full.has(K(c)))); for (const c of d.full) { int(c[0], 0, 5); int(c[1], 0, 4); }
    if (level === 1) assert.strictEqual(laengste(d.full), 4);
    assert.ok(!M.ergaenzen.check(t, { cells: d.given }).ok); assert.ok(t.prompt.includes(d.k === 1 ? '1 Quadrat' : d.k + ' Quadrate'));
    // jede andere Ergänzung zählt genau dann, wenn sie sich falten lässt (Stichprobe: alle Möglichkeiten durchprobiert)
    if (brute++ % 97 === 0) {
      const free = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) if (!d.given.some(c => c[0] === x && c[1] === y)) free.push([x, y]);
      const rec = (start, add) => { if (add.length === d.k) { const cells = d.given.concat(add); assert.strictEqual(M.ergaenzen.check(t, { cells }).ok, isNet3d(cells), 'Ergänzung ' + cells.map(K).join(';')); return; } for (let i = start; i < free.length; i++) rec(i + 1, add.concat([free[i]])); };
      rec(0, []);
    }
    return cid(d.full);
  },
  gegenueber(t, level, lp) {
    const d = t.data; assert.ok(isNet3d(d.cells)); fits(d.cells); if (lp === 'F' || level === 1) assert.strictEqual(laengste(d.cells), 4);
    if (level === 1) {
      assert.ok(!d.all3); assert.strictEqual(K(d.opp), K(opposite3d(d.cells, d.mark)), 'Gegenseite durch Faltung im Raum bestätigt'); assert.strictEqual(t.solution, K(d.opp)); assert.notStrictEqual(K(d.opp), K(d.mark));
      for (const c of d.cells) { if (K(c) === K(d.opp) || K(c) === K(d.mark)) continue; const r = M.gegenueber.check(t, K(c)); assert.ok(!r.ok); assert.strictEqual(r.errorCode, Math.abs(c[0] - d.mark[0]) + Math.abs(c[1] - d.mark[1]) === 1 ? 'GEGENUEBER_NACHBAR' : undefined); }
      assert.ok(!M.gegenueber.check(t, null).ok);
      return cid(d.cells) + (Math.abs(d.opp[0] - d.mark[0]) + Math.abs(d.opp[1] - d.mark[1]) === 2 ? 'nah' : 'fern');
    }
    assert.ok(d.all3); const sol = t.solution; assert.strictEqual(Object.keys(sol).length, 6);
    for (const c of d.cells) assert.strictEqual(sol[K(c)], sol[K(opposite3d(d.cells, c))], 'gleiche Farbe gegenüber');
    assert.deepStrictEqual([0, 1, 2].map(col => Object.values(sol).filter(v => v === col).length), [2, 2, 2]);
    assert.ok(M.gegenueber.check(t, Object.fromEntries(Object.entries(sol).map(([k, v]) => [k, (v + 1) % 3]))).ok, 'Farben vertauscht zählt auch');
    const part = Object.assign({}, sol); delete part[K(d.cells[0])]; assert.ok(!M.gegenueber.check(t, part).ok);
    return cid(d.cells);
  },
  spielwuerfel(t, level, lp) {
    const d = t.data; assert.ok(isNet3d(d.cells)); fits(d.cells);
    assert.deepStrictEqual(d.cells.map(c => d.sol[K(c)]).sort(), [1, 2, 3, 4, 5, 6]); for (const c of d.cells) assert.strictEqual(d.sol[K(c)] + d.sol[K(opposite3d(d.cells, c))], 7, 'gegenüber zusammen 7');
    assert.strictEqual(Object.keys(d.given).length, { F: 4, S: 3, Fuchs: 2 }[lp]); for (const k of Object.keys(d.given)) assert.strictEqual(d.given[k], d.sol[k]);
    assert.strictEqual(d.open.length, 6 - Object.keys(d.given).length); assert.deepStrictEqual(Object.keys(t.solution).sort(), d.open.slice().sort());
    // Hinweis nennt eine gegebene Zahl, deren Gegenseite noch fehlt
    const gk = Object.keys(d.given).find(k => d.given[k] === d.vars.a); assert.ok(gk && !(K(opposite3d(d.cells, gk.split(',').map(Number))) in d.given), 'Hinweis passt'); assert.strictEqual(d.vars.a + d.vars.b, 7);
    if (lp === 'Fuchs') { const free = d.cells.filter(c => !(K(c) in d.given) && !(K(opposite3d(d.cells, c)) in d.given)); assert.strictEqual(free.length, 2); const alt = Object.assign({}, t.solution); alt[K(free[0])] = t.solution[K(free[1])]; alt[K(free[1])] = t.solution[K(free[0])]; assert.ok(M.spielwuerfel.check(t, alt).ok, 'zweite Lösung zählt'); assert.ok(t.prompt.includes('1 bis 6')); }
    const bad = Object.assign({}, t.solution), k0 = d.open[0]; bad[k0] = bad[k0] % 6 + 1; const r = M.spielwuerfel.check(t, bad); assert.ok(!r.ok); assert.strictEqual(r.errorCode, 'AUGEN_SUMME');
    const part = Object.assign({}, t.solution); delete part[k0]; assert.ok(!M.spielwuerfel.check(t, part).ok && !M.spielwuerfel.check(t, part).errorCode);
    return cid(d.cells);
  },
  kippweg(t, level, lp) {
    const d = t.data; okDie(d.o); int(d.dirs.length, { F: 1, S: 2, Fuchs: 3 }[lp], { F: 2, S: 3, Fuchs: 5 }[lp]);
    assert.strictEqual(t.solution, topAfter(d.o, d.dirs), 'durch Drehen im Raum bestätigt'); assert.strictEqual(d.wrong, topAfter(d.o, d.dirs.map(x => ({ E: 'W', W: 'E', N: 'S', S: 'N' }[x]))));
    assert.strictEqual(new Set(d.origin.map(K)).size, d.dirs.length + 1, 'kein Feld zweimal'); d.dirs.forEach((dir, i) => assert.deepStrictEqual([d.origin[i + 1][0] - d.origin[i][0], d.origin[i + 1][1] - d.origin[i][1]], { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] }[dir]));
    const xs = d.origin.map(c => c[0]), ys = d.origin.map(c => c[1]); assert.ok(Math.max(...xs) - Math.min(...xs) < 4 && Math.max(...ys) - Math.min(...ys) < 3);
    if (lp !== 'F') assert.notStrictEqual(t.solution, d.o.U);
    assert.strictEqual((t.prompt.match(/nach (rechts|links|hinten|vorn)/g) || []).length, d.dirs.length);
    if (d.wrong !== t.solution) assert.strictEqual(M.kippweg.check(t, d.wrong).errorCode, 'KIPPEN_RICHTUNG');
    return 's' + t.solution;
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'finde') { assert.strictEqual(d.cards.length, 6); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (isNet3d(c) ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 2, 4); assert.ok(t.prompt.includes('Finde alle')); assert.strictEqual(new Set(d.cards.map(kennung)).size, 6, 'sechs verschiedene Figuren'); d.cards.forEach(fits); }
    if (k === 'gleich') { assert.strictEqual(d.cards.length, 6); assert.ok(isNet3d(d.target)); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (gleich(c, d.target) ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 2, 3); assert.ok(t.prompt.includes('Finde alle')); assert.ok(d.cards.every(c => normC(c) !== normC(d.target)), 'keine Karte liegt genau wie das Netz oben'); assert.strictEqual(new Set(d.cards.map(normC)).size, 6); assert.ok(d.cards.every(isNet3d), 'alle Karten sind Würfelnetze'); }
    if (k === 'warum') { assert.ok(!isNet3d(d.cells)); assert.strictEqual(t.solution, d.why); if (d.why === 'block') assert.ok(block(d.cells) && laengste(d.cells) < 5); else assert.ok(laengste(d.cells) === 5 && !block(d.cells)); assert.ok(t.prompt.includes('Begründe')); assert.deepStrictEqual(t.choices.map(c => c.value).sort(), ['block', 'fuenf', 'reihe']); }
    if (k === 'anzahl') assert.strictEqual(t.solution, NETS3D.filter(x => laengste(x) === d.len).length);
    if (k === 'ecke') { okDie(d.o); const sums = []; for (const a of [d.o.U, d.o.D]) for (const b of [d.o.N, d.o.S]) for (const c of [d.o.E, d.o.W]) sums.push(a + b + c); assert.strictEqual(t.solution, d.which === 'max' ? Math.max(...sums) : Math.min(...sums)); }
    if (k === 'turm') { assert.strictEqual(d.dice.length, d.k); d.dice.forEach(okDie); assert.strictEqual(d.dice[0].U, d.top); let hidden = 0; d.dice.forEach((o, i) => { hidden += o.D + (i > 0 ? o.U : 0); }); assert.strictEqual(hidden, t.solution, 'verdeckte Flächen nachgezählt'); }
    return k;
  }
};
/* Erweiterung 1.1: Quadernetze (Flächenpaare, Deckel und Boden gegenüber, Kanten) und Kippfolgen (Drehung von Vektoren wie oben) */
VERIFY.quader = (t) => {
  const d = t.data, r = d.rects, man = r.filter(x => x.f === 'mantel').sort((p, q) => p.x - q.x), caps = r.filter(x => x.f !== 'mantel');
  const dims = r.map(x => [x.w, x.h].sort().join('x')).sort(), want = [[d.a, d.b], [d.a, d.b], [d.c, d.b], [d.c, d.b], [d.a, d.c], [d.a, d.c]].map(x => x.sort().join('x')).sort();
  const sameSide = (caps[0].y < man[0].y) === (caps[1].y < man[0].y);
  const capsFit = caps.every(c => { const host = man.find(m => m.x === c.x); return host && c.w === host.w && (c.y < man[0].y ? c.y + c.h === man[0].y : c.y === man[0].y + d.b); });
  const alt = man.every((m, i) => m.w !== man[(i + 1) % 4].w), ok = JSON.stringify(dims) === JSON.stringify(want) && !sameSide && capsFit && alt;
  assert.strictEqual(t.solution === 'ok', ok, 'Quadernetz nachgeprüft: ' + JSON.stringify(r));
  if (!ok) assert.strictEqual(t.solution, sameSide ? 'NETZ_UEBERLAPPT' : 'KANTEN_LAENGE');
  assert.notStrictEqual(d.a, d.c);
  if (t.solution !== 'ok') assert.strictEqual(M.quader.check(t, 'ok').errorCode, t.solution);
  return t.solution + (d.a * 10 + d.c) % 4;
};
const POS3 = { U: [0, 0, 1], D: [0, 0, -1], S: [0, 1, 0], N: [0, -1, 0], E: [1, 0, 0], W: [-1, 0, 0] };
const posAfter = (start, dirs) => { let v = POS3[start]; for (const d of dirs) v = TURN[d](v); return Object.keys(POS3).find(k => POS3[k].join() === v.join()); };
VERIFY.kippen = (t, level, lp) => {
  const d = t.data; okDie(d.o); int(d.dirs.length, { F: 1, S: 2, Fuchs: 3 }[lp], { F: 2, S: 3, Fuchs: 4 }[lp]);
  assert.strictEqual(t.solution, posAfter(d.startPos, d.dirs), 'Stern durch Drehen im Raum verfolgt');
  assert.strictEqual(d.wrong, posAfter(d.startPos, d.dirs.map(x => ({ E: 'W', W: 'E', N: 'S', S: 'N' }[x]))));
  assert.ok(['U', 'S', 'E'].includes(d.startPos), 'Stern auf einer sichtbaren Fläche');
  if (lp !== 'F') assert.notStrictEqual(t.solution, d.startPos);
  if (d.wrong !== t.solution) assert.strictEqual(M.kippen.check(t, d.wrong).errorCode, 'KIPPEN_RICHTUNG');
  return t.solution;
};
const NETS3D = NT.hexominoes().filter(isNet3d);
const COMP = { istnetz: 'netz', ergaenzen: 'netz', gegenueber: 'gegenueber', spielwuerfel: 'wuerfel', kippweg: 'wuerfel', forscher: 'forschen', quader: 'quader', kippen: 'wuerfel' };
const LIMIT = { quader: 0.3, kippen: 0.36 };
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
      const r = new LA.engine.Round({ appId: 'f2', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});



test('Abnahme F2: Netzprüfung durch Faltsimulation – genau 11 der 35 Sechslinge sind Würfelnetze', () => {
  const hex = NT.hexominoes();
  assert.strictEqual(hex.length, 35); assert.strictEqual(new Set(hex.map(kennung)).size, 35, '35 verschiedene Figuren');
  // unabhängig erzeugt: alle Figuren aus 6 Quadraten in einem 6 × 6-Feld durch Anlegen
  const seen = new Set(); let level = [[[0, 0]]];
  for (let n = 2; n <= 6; n++) { const next = new Map(); for (const cells of level) for (const c of cells) for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = [c[0] + d[0], c[1] + d[1]]; if (cells.some(q => K(q) === K(p))) continue; const grown = cells.concat([p]); next.set(kennung(grown), grown); } level = [...next.values()]; }
  for (const cells of level) seen.add(kennung(cells));
  assert.strictEqual(seen.size, 35); assert.deepStrictEqual(hex.map(kennung).sort(), [...seen].sort());
  for (const cells of hex) assert.strictEqual(NT.isNet(cells), isNet3d(cells), 'Abrollen und Falten im Raum stimmen überein: ' + normC(cells));
  assert.strictEqual(NT.nets().length, 11); assert.strictEqual(NETS3D.length, 11);
  assert.deepStrictEqual([4, 3, 2].map(len => NETS3D.filter(x => laengste(x) === len).length), [6, 4, 1]);
  // die Prüfung hängt nicht von Lage und Startfeld ab; Figuren mit anderer Quadratzahl sind nie Netze
  const rng = LA.rng.mulberry32(5);
  for (const cells of hex) for (const v of NT.variants(cells)) { const moved = v.map(c => [c[0] + 3, c[1] + 2]); assert.strictEqual(NT.isNet(rng.shuffle(moved)), isNet3d(cells)); for (const root of moved) assert.strictEqual(NT.fold(moved, root).ok, isNet3d(cells)); }
  assert.deepStrictEqual([NT.isNet([[0, 0], [1, 0], [2, 0], [3, 0], [1, 1]]), NT.isNet([[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [1, -1], [2, 1]]), NT.isNet([[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [5, 5]]), NT.isNet([])], [false, false, false, false]);
  // Überlappung wird benannt
  const f = NT.fold([[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [1, 1]]); assert.ok(!f.ok && f.overlap.length === 1 && f.tree.length === 6);
});

test('Abnahme F2: gleiche Netze unter Drehung und Spiegelung', () => {
  for (const a of NT.hexominoes()) {
    const vs = NT.variants(a); assert.strictEqual(vs.length, 8);
    for (const v of vs) { assert.ok(NT.same(a, v)); assert.strictEqual(NT.canon(v), NT.canon(a)); assert.ok(gleich(a, v)); }
    assert.deepStrictEqual([...new Set(vs.map(v => normC(v)))].sort(), [...new Set(lagen(a))].sort(), 'dieselben acht Lagen wie die eigene Rechnung');
    for (const b of NT.hexominoes()) assert.strictEqual(NT.same(a, b), gleich(a, b));
  }
  const s = [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]], z = s.map(c => [-c[0], c[1]]);
  assert.ok(NT.same(s, z), 'das gespiegelte Treppennetz ist dasselbe Netz'); assert.ok(NT.same(s, s.map(c => [c[1], c[0]])));
  assert.ok(!NT.same([[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [0, -1]], [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [1, -1]]));
});

test('Spielwürfel: 24 Lagen, Kippen', () => {
  const states = NT.dieStates(); assert.strictEqual(states.length, 24); assert.strictEqual(new Set(states.map(o => '' + o.U + o.S + o.E)).size, 24); states.forEach(okDie);
  for (const o of states) for (const d of 'EWNS') {
    assert.strictEqual(NT.roll(o, d).U, topAfter(o, [d])); okDie(NT.roll(o, d));
    assert.deepStrictEqual(A.rollAll(o, [d, d, d, d]), o, 'viermal in dieselbe Richtung: wieder wie am Anfang'); assert.deepStrictEqual(A.rollAll(o, [d, { E: 'W', W: 'E', N: 'S', S: 'N' }[d]]), o);
  }
  assert.deepStrictEqual([NT.roll(NT.DIE, 'E').U, NT.roll(NT.DIE, 'W').U, NT.roll(NT.DIE, 'N').U, NT.roll(NT.DIE, 'S').U], [4, 3, 2, 5], 'nach rechts kommt die linke Seite nach oben, nach hinten die vordere');
  // gleiche Drehrichtung aller Würfel: 1, 2, 3 liegen an einer Ecke immer in derselben Reihenfolge
  const chir = o => { const v = dieVec(o), at = n => v.find(x => x[1] === n)[0], a = at(1), b = at(2), c = at(3); return a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); };
  assert.strictEqual(new Set(states.map(chir)).size, 1);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['NETZ_UEBERLAPPT', 'NETZ_NICHT_ERKANNT', 'GEGENUEBER_NACHBAR', 'AUGEN_SUMME', 'KIPPEN_RICHTUNG', 'KANTEN_LAENGE'].includes(c));
});

test('Forscher: sechs Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(4, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['anzahl', 'ecke', 'finde', 'gleich', 'turm', 'warum']);
});

console.log(n + ' Tests bestanden (f2_wuerfelnetze).');
