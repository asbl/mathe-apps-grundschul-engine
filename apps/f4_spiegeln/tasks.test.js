/* Generator- und Prüffunktions-Tests für F4 Spiegeln und Symmetrie (T13.1, T13.2): node apps/f4_spiegeln/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/mirrorgrid.js', 'components/measure.js', 'components/geodreieck.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, MG = LA.MirrorGrid, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

/* ---------- unabhängige Rechnung: Muster als Menge gefärbter Punkte (Mittelpunkte der Kästchen), Spiegeln und Drehen als Abbildung der Punkte ---------- */
const pts = a => { const out = []; a.forEach((r, y) => r.forEach((c, x) => { if (c) out.push([x + 0.5, y + 0.5, c]); })); return out; };
const setOf = list => list.map(p => p.join(',')).sort().join(' ');
/* Spiegeln an der Linie x = at (senkrecht) oder y = at (waagerecht) */
const flipV = (list, at) => list.map(([x, y, c]) => [2 * at - x, y, c]);
const flipH = (list, at) => list.map(([x, y, c]) => [x, 2 * at - y, c]);
const flipD = list => list.map(([x, y, c]) => [y, x, c]);
const isAxis = (a, type, at) => setOf(pts(a)) === setOf(type === 'v' ? flipV(pts(a), at) : flipH(pts(a), at));
/* Figur an den linken oberen Rand schieben, Farben behalten */
const norm = list => { const mx = Math.min(...list.map(p => p[0])), my = Math.min(...list.map(p => p[1])); return setOf(list.map(([x, y, c]) => [x - mx, y - my, c])); };
const box = list => [Math.min(...list.map(p => p[0])) - 0.5, Math.max(...list.map(p => p[0])) + 0.5, Math.min(...list.map(p => p[1])) - 0.5, Math.max(...list.map(p => p[1])) + 0.5];
/* Achsen einer Figur: senkrecht und waagerecht durch die Mitte des umgebenden Rechtecks, schräg nur bei quadratischem Umriss */
const achsen = a => { const l = pts(a); if (!l.length) return []; const [x0, x1, y0, y1] = box(l), out = [], sq = x1 - x0 === y1 - y0; if (setOf(l) === setOf(flipV(l, (x0 + x1) / 2))) out.push('v'); if (setOf(l) === setOf(flipH(l, (y0 + y1) / 2))) out.push('h'); if (sq && norm(l) === norm(flipD(l))) out.push('d'); if (sq && norm(l) === norm(flipV(flipH(flipD(l), 0), 0))) out.push('e'); return out; };
const turn = list => list.map(([x, y, c]) => [-y, x, c]);
const beziehung = (a, b) => { let l = pts(a); const nb = norm(pts(b)); let t = false, f = false; for (let i = 0; i < 4; i++) { if (norm(l) === nb) t = true; if (norm(flipV(l, 0)) === nb) f = true; l = turn(l); } return { turn: t, flip: f }; };
const cnt = a => pts(a).length;
const regionOk = (type, cols, rows, x, y) => (type === 'v' ? x < cols / 2 : type === 'h' ? y < rows / 2 : type === 'd' ? x < y : x < cols / 2 && y < rows / 2);
/* Faltschnitt unabhängig: Jedes Kästchen des aufgeklappten Blatts wird wirklich gefaltet (an der Faltlinie gespiegelt), bis es im gefalteten Stück liegt */
const faltung = (cut, folds) => { const hh = cut.length, w = cut[0].length, W = 2 * w, H = folds === 2 ? 2 * hh : hh, out = []; for (let y = 0; y < H; y++) { const row = []; for (let x = 0; x < W; x++) { let cx = x + 0.5, cy = y + 0.5; if (cx < w) cx = 2 * w - cx; if (folds === 2 && cy < hh) cy = 2 * hh - cy; row.push(cut[Math.floor(cy - (folds === 2 ? hh : 0))][Math.floor(cx - w)]); } out.push(row); } return out; };
const VERIFY = {
  ergaenzen(t, level, lp) {
    const d = t.data, F = lp === 'F', n = cnt(d.given);
    assert.ok(level === 1 ? d.type === 'v' : level === 2 ? (F ? d.type === 'h' : ['v', 'h'].includes(d.type)) : (F ? ['v', 'h'].includes(d.type) : ['d', 'both'].includes(d.type)), 'Achse zur Stufe');
    assert.deepStrictEqual([d.cols, d.rows], d.type === 'd' ? [6, 6] : level === 1 && F ? [6, 4] : [8, 6]); assert.deepStrictEqual([d.given[0].length, d.given.length], [d.cols, d.rows]);
    int(n, 3, 9); d.given.forEach((r, y) => r.forEach((c, x) => { if (c) { assert.ok(regionOk(d.type, d.cols, d.rows, x, y), 'Vorgabe liegt auf der gegebenen Seite'); assert.ok(d.colors.includes(c)); } }));
    assert.deepStrictEqual(d.colors, level === 1 || (level === 2 && F) ? [1] : [1, 2]); if (d.colors.length === 2) assert.strictEqual(new Set(pts(d.given).map(p => p[2])).size, 2, 'beide Farben kommen vor');
    // Lösung: Vorgabe und ihr Spiegelbild (Punkt für Punkt gespiegelt)
    const l = pts(d.given), want = d.type === 'v' ? l.concat(flipV(l, d.cols / 2)) : d.type === 'h' ? l.concat(flipH(l, d.rows / 2)) : d.type === 'd' ? l.concat(flipD(l)) : l.concat(flipV(l, d.cols / 2), flipH(l, d.rows / 2), flipH(flipV(l, d.cols / 2), d.rows / 2));
    assert.strictEqual(setOf(pts(d.full)), setOf(want), 'Lösung ist das Spiegelbild'); assert.strictEqual(cnt(d.full), (d.type === 'both' ? 4 : 2) * n);
    const chk = cells => M.ergaenzen.check(t, { cells });
    assert.ok(!chk(d.given).ok);
    let copyKey = null;
    if (d.type === 'v' || d.type === 'h') {
      const copy = MG.copy(d.given); d.given.forEach((r, y) => r.forEach((c, x) => { if (c) copy[d.type === 'v' ? y : y + d.rows / 2][d.type === 'v' ? x + d.cols / 2 : x] = c; }));
      assert.notStrictEqual(MG.key(copy), MG.key(d.full), 'Abmalen und Spiegeln unterscheiden sich'); assert.strictEqual(chk(copy).errorCode, 'SPIEGEL_VERSCHOBEN'); copyKey = MG.key(copy);
    }
    if (d.colors.length === 2) { const sw = MG.copy(d.full); d.full.forEach((r, y) => r.forEach((c, x) => { if (c && !d.given[y][x]) sw[y][x] = 3 - c; })); assert.strictEqual(chk(sw).errorCode, MG.key(sw) === copyKey ? 'SPIEGEL_VERSCHOBEN' : 'SPIEGEL_FARBE'); }   // bei spiegelgleicher Form ist „Farben vertauscht“ dasselbe wie „abgemalt“
    const less = MG.copy(d.full); outer: for (let y = 0; y < d.rows; y++) for (let x = 0; x < d.cols; x++) if (less[y][x] && !d.given[y][x]) { less[y][x] = 0; break outer; } assert.ok(!chk(less).ok && !chk(less).errorCode);
    return d.type + n + ':' + pts(d.given).filter(p => (d.type === 'v' ? p[0] === d.cols / 2 - 0.5 : d.type === 'h' ? p[1] === d.rows / 2 - 0.5 : false)).length;
  },
  symmetrisch(t, level, lp) {
    const d = t.data; assert.ok(cnt(d.grid) >= 5); assert.ok(d.grid[0].every(c => !c) && d.grid[d.grid.length - 1].every(c => !c) && d.grid.every(r => !r[0] && !r[r.length - 1]), 'Rand um die Figur');
    if (level === 1) {
      assert.ok(['v', 'h'].includes(d.type)); int(d.pos2, 1, 2 * (d.type === 'v' ? d.grid[0].length : d.grid.length) - 1);
      assert.strictEqual(d.yes, isAxis(d.grid, d.type, d.pos2 / 2), 'Achsenprüfung durch Spiegeln der Punkte bestätigt'); assert.strictEqual(t.solution, d.yes ? 'ja' : 'nein'); assert.strictEqual(d.bad.length === 0, d.yes);
      assert.strictEqual(M.symmetrisch.check(t, d.yes ? 'nein' : 'ja').errorCode, d.yes ? 'ACHSE_NICHT_ERKANNT' : 'ACHSE_FALSCH_JA');
      return (d.yes ? 'ja' : 'nein') + d.type + (d.name.length === 1 ? 'B' : 'F') + d.name.charCodeAt(0) % 3;
    }
    assert.ok(d.move && d.sols.length >= 1); for (const s of d.sols) { assert.ok(isAxis(d.grid, s.type, s.pos2 / 2)); assert.ok(M.symmetrisch.check(t, s).ok); }
    assert.ok(!isAxis(d.grid, d.start.type, d.start.pos2 / 2) && !M.symmetrisch.check(t, d.start).ok, 'Startlage ist keine Achse');
    const s0 = d.sols[0]; assert.strictEqual(M.symmetrisch.check(t, { type: s0.type, pos2: s0.pos2 + 1 }).errorCode, 'ACHSE_VERSCHOBEN');
    // jede andere Linie wird genau dann angenommen, wenn sie wirklich Achse ist
    for (const type of ['v', 'h']) for (let p = 1; p < 2 * (type === 'v' ? d.grid[0].length : d.grid.length); p++) assert.strictEqual(M.symmetrisch.check(t, { type, pos2: p }).ok, isAxis(d.grid, type, p / 2));
    return d.start.type + d.sols.map(s => s.type).join('') + d.name.charCodeAt(0) % 3;
  },
  gespiegelt(t, level, lp) {
    const d = t.data, r = beziehung(d.A, d.B), n = cnt(d.A); int(n, { F: 4, S: 5, Fuchs: 6 }[lp], { F: 5, S: 6, Fuchs: 7 }[lp]); assert.strictEqual(cnt(d.B), n);
    assert.ok(!(r.turn && r.flip), 'Figur und Spiegelbild lassen sich unterscheiden'); assert.strictEqual(t.solution, r.turn ? 'gedreht' : r.flip ? 'gespiegelt' : 'anders'); assert.notStrictEqual(norm(pts(d.A)), norm(pts(d.B)), 'Figur 2 sieht anders aus als Figur 1');
    assert.deepStrictEqual(t.choices.map(c => c.value), lp === 'Fuchs' ? ['gespiegelt', 'gedreht', 'anders'] : ['gespiegelt', 'gedreht']); if (lp !== 'Fuchs') assert.notStrictEqual(t.solution, 'anders');
    if (t.solution !== 'anders') assert.strictEqual(M.gespiegelt.check(t, t.solution === 'gedreht' ? 'gespiegelt' : 'gedreht').errorCode, 'SPIEGELN_DREHEN');
    assert.strictEqual(d.A.length, d.A[0].length); assert.strictEqual(d.B.length, d.B[0].length);
    return t.solution + n;
  },
  bildspiegel(t) {
    const d = t.data; assert.ok(A.BILDER[d.sym] && manifest.symbole.includes(d.sym)); assert.strictEqual(d.order.length, 3); assert.ok(d.order.includes('a')); assert.strictEqual(new Set(d.order).size, 3);
    for (const k of d.order) { const r = M.bildspiegel.check(t, k); assert.strictEqual(r.ok, k === 'a'); if (k === 'gleich') assert.strictEqual(r.errorCode, 'SPIEGEL_VERSCHOBEN'); if (k === 'gedreht') assert.strictEqual(r.errorCode, 'SPIEGELN_DREHEN'); }
    assert.ok(!M.bildspiegel.check(t, null).ok);
    return 'p' + d.order.indexOf('a') + d.order.filter(k => k !== 'a').sort().join('');
  },
  faltschnitt(t, level, lp) {
    const d = t.data, s0 = level === 4; assert.strictEqual(d.folds, level === 3 ? 2 : 1); assert.deepStrictEqual([d.cut[0].length, d.cut.length], d.folds === 2 || s0 ? [3, 3] : [4, 4]); const n = cnt(d.cut); if (s0) int(n, 2, 3); else int(n, { F: 2, S: 3, Fuchs: 4 }[lp], { F: 3, S: 4, Fuchs: 5 }[lp]);
    const want = faltung(d.cut, d.folds); assert.strictEqual(MG.key(d.opts.a), MG.key(want), 'Abnahme: aufgeklapptes Papier wie beim wirklichen Falten'); assert.strictEqual(cnt(d.opts.a), n * (d.folds === 2 ? 4 : 2));
    // an jeder Faltlinie symmetrisch
    assert.ok(isAxis(d.opts.a, 'v', d.cut[0].length)); if (d.folds === 2) assert.ok(isAxis(d.opts.a, 'h', d.cut.length));
    assert.strictEqual(d.order.length, 3); assert.ok(d.order.includes('a')); assert.strictEqual(new Set(d.order.map(k => MG.key(d.opts[k]))).size, 3, 'drei verschiedene Bilder');
    for (const k of d.order) { const r = M.faltschnitt.check(t, k); assert.strictEqual(r.ok, k === 'a'); if (k !== 'a') assert.strictEqual(r.errorCode, k === 'kopie' ? 'FALTSCHNITT_KOPIERT' : 'FALTSCHNITT_EINE_LAGE'); }
    assert.ok(!M.faltschnitt.check(t, null).ok); assert.ok(t.prompt.includes(d.folds === 2 ? 'zweimal' : 'einmal'));
    return 'p' + d.order.indexOf('a') + n;
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'achsen') { assert.strictEqual(achsen(d.ex).length, d.n, 'Beispiel hat genau so viele Achsen'); assert.ok(M.forscher.check(t, { cells: d.ex, count: cnt(d.ex) }).ok); assert.ok(!M.forscher.check(t, { cells: MG.empty(6, 6), count: 0 }).ok); const lone = MG.empty(6, 6); lone[0][0] = 1; assert.ok(!M.forscher.check(t, { cells: lone, count: 1 }).ok, 'ein einzelnes Kästchen zählt nicht'); const f = MG.parse(['#.....', '##....', '#.....', '......', '......', '......']); assert.strictEqual(M.forscher.check(t, { cells: f, count: 4 }).ok, d.n === 1); }
    if (k === 'buchstaben') { assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards).size, 6); assert.deepStrictEqual(t.solution, d.cards.map((l, i) => (achsen(MG.parse(A.LETTERS[l])).includes(d.which) ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 2, 4); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'anzahl') { assert.strictEqual(t.solution, achsen(d.grid).length); assert.ok([0, 1, 2, 4].includes(t.solution)); }
    if (k === 'doppelt') { const l = pts(d.given), want = l.concat(flipV(l, 3), flipH(l, 3), flipH(flipV(l, 3), 3)); assert.strictEqual(setOf(pts(d.opts.a)), setOf(want)); assert.strictEqual(new Set(d.order.map(o => MG.key(d.opts[o]))).size, 3); assert.ok(isAxis(d.opts.a, 'v', 3) && isAxis(d.opts.a, 'h', 3)); assert.ok(!(isAxis(d.opts.kopie, 'v', 3) && isAxis(d.opts.kopie, 'h', 3))); }
    if (k === 'warum') {
      assert.ok(!isAxis(d.grid, 'v', d.pos2 / 2), 'die Linie ist keine Achse'); assert.strictEqual(d.pos2, d.grid[0].length, 'Linie in der Mitte des Gitters'); assert.ok(t.prompt.includes('Begründe'));
      const real = []; for (let p = 1; p < 2 * d.grid[0].length; p++) if (isAxis(d.grid, 'v', p / 2)) real.push(p);
      if (d.why === 'zelle') { assert.strictEqual(real.length, 0, 'keine Achse an anderer Stelle'); assert.strictEqual(d.bad.length, 1); const fix = MG.copy(d.grid); fix[d.bad[0][1]][d.bad[0][0]] = 0; assert.ok(isAxis(fix, 'v', d.pos2 / 2), 'ohne das eine Kästchen wäre die Linie eine Achse'); }
      else { assert.deepStrictEqual(real, [d.real]); assert.notStrictEqual(d.real, d.pos2); }
      assert.deepStrictEqual(t.choices.map(c => c.value).sort(), ['doch', 'mitte', 'zelle']);
    }
    return k;
  }
};
/* Erweiterung 1.1 (W-F4): Drehen (Kästchen unabhängig gedreht), Drehsymmetrie, Spiegeln an schrägen Achsen (Spiegelpunkt unabhängig berechnet) */
const rot90 = g => { const n = g.length, o = g.map(r => r.map(() => 0)); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (g[y][x]) o[x][n - 1 - y] = g[y][x]; return o; };
const rotK = (g, k) => { let q = g; for (let i = 0; i < k; i++) q = rot90(q); return q; };
const eqG = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const orG = (a, b) => a.map((r, y) => r.map((v, x) => v || b[y][x]));
VERIFY.drehen = (t, level, lp) => {
  const d = t.data; assert.ok(d.given.every((r, y) => r.every((v, x) => !v || (x < 4 && y < 4))), 'Figur im Viertel links oben');
  assert.ok(eqG(d.full, orG(d.given, rotK(d.given, d.k))), 'Bild = Drehung im Uhrzeigersinn um die Mitte');
  if (lp === 'F') assert.ok(d.k <= 2);
  const chk = g => M.drehen.check(t, { cells: g }).errorCode;
  for (const k of [1, 2, 3]) if (k !== d.k) assert.strictEqual(chk(orG(d.given, rotK(d.given, k))), k === 4 - d.k ? 'DREHRICHTUNG' : 'DREHWINKEL');
  const mv = d.given.map(r => r.slice().reverse()); assert.strictEqual(chk(orG(d.given, mv)), eqG(orG(d.given, mv), d.full) ? undefined : 'SPIEGELN_DREHEN');
  return 'k' + d.k + 'w' + LA.MirrorGrid.crop(d.given)[0].length;
};
VERIFY.drehsym = (t) => {
  const d = t.data;
  if (t.kind === 'unterschied') {
    // gedreht: das Bild ist eine Drehung der Vorlage; gespiegelt: nur ein Spiegelbild (keine Drehung) – unabhängig geprüft
    const sq = g => { const n = Math.max(g.length, g[0].length), o = Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => (g[y] && g[y][x]) || 0)); return o; };
    const crop = g => { const ys = g.map((r, y) => (r.some(Boolean) ? y : -1)).filter(y => y >= 0), xs = g[0].map((_, x) => (g.some(r => r[x]) ? x : -1)).filter(x => x >= 0); return g.slice(ys[0], ys[ys.length - 1] + 1).map(r => r.slice(xs[0], xs[xs.length - 1] + 1)); };
    const turned = [1, 2, 3].some(k => eqG(crop(rotK(sq(d.base), k)), crop(d.img)));
    assert.strictEqual(t.solution, turned ? 'gedreht' : 'gespiegelt');
    assert.strictEqual(M.drehsym.check(t, turned ? 'gespiegelt' : 'gedreht').errorCode, 'SPIEGELN_DREHEN');
    return t.solution;
  }
  const sol = eqG(d.full, rotK(d.full, 1)) ? 'viertel' : eqG(d.full, rotK(d.full, 2)) ? 'halb' : 'keine';
  assert.strictEqual(t.solution, sol, 'Drehsymmetrie nachgeprüft');
  if (sol === 'keine') { assert.ok(d.mirror, 'Falle: spiegelsymmetrisch'); assert.strictEqual(M.drehsym.check(t, 'halb').errorCode, 'SPIEGELN_DREHEN'); }
  return sol;
};
VERIFY.schraeg = (t, level, lp) => {
  const d = t.data, A = d.axis, ux = A.b.x - A.a.x, uy = A.b.y - A.a.y, L = Math.hypot(ux, uy);
  d.pts.forEach((p, i) => {
    const q = d.imgs[i], mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    assert.ok(Math.abs((mx - A.a.x) * uy - (my - A.a.y) * ux) / L < 1e-6, 'Mitte liegt auf der Achse');
    assert.ok(Math.abs((q.x - p.x) * ux + (q.y - p.y) * uy) < 1e-6, 'Verbindung senkrecht zur Achse');
    if (d.grid45) assert.ok(Math.abs(q.x / 5 - Math.round(q.x / 5)) < 1e-9 && Math.abs(q.y / 5 - Math.round(q.y / 5)) < 1e-9, '45°: Spiegelpunkt auf dem Karo');
  });
  const chk = pts => M.schraeg.check(t, { points: pts }).errorCode;
  // Abstand verdoppelt: auf der Senkrechten, aber zu weit
  const far = d.imgs.map((q, i) => ({ x: q.x + (q.x - d.pts[i].x) * 0.5, y: q.y + (q.y - d.pts[i].y) * 0.5 }));
  assert.strictEqual(chk(far), 'SPIEGEL_ABSTAND');
  if (lp === 'F') assert.ok(d.grid45 && d.pts.length === 2);
  return 'w' + d.w + 'p' + (d.pts[0].x / 5) % 4;
};
const COMP = { bildspiegel: 'spiegelbild', ergaenzen: 'spiegelbild', symmetrisch: 'achsen', gespiegelt: 'drehen', faltschnitt: 'faltschnitt', forscher: 'forschen', drehen: 'drehpunkt', drehsym: 'drehpunkt', schraeg: 'spiegelbild' };
const LIMIT = { drehsym: 0.36, drehen: 0.36, schraeg: 0.3 };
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
      const r = new LA.engine.Round({ appId: 'f4', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});



test('Abnahme F4: Achsenprüfung algorithmisch – Buchstaben und Bilder gegen die bekannte Liste und gegen eine zweite Rechnung', () => {
  const V = 'AHIMOTUVWXY', H = 'BCDEHIKOX';
  for (const l of Object.keys(A.LETTERS)) {
    const a = MG.parse(A.LETTERS[l]); assert.deepStrictEqual([a[0].length, a.length], [5, 7]);
    assert.deepStrictEqual(MG.axes(a), [V.includes(l) ? 'v' : null, H.includes(l) ? 'h' : null].filter(Boolean), 'Achsen von ' + l); assert.deepStrictEqual(MG.axes(a), achsen(a));
  }
  // N, S und Z haben keine Spiegelachse, sehen aber nach einer halben Drehung gleich aus
  for (const l of 'NSZ') { const a = MG.parse(A.LETTERS[l]); assert.deepStrictEqual(MG.axes(a), []); assert.ok(MG.equal(MG.rotate(a, 2), a)); }
  const known = { haus: 'v', baum: 'v', herz: 'v', pfeilrechts: 'h', pfeilhoch: 'v', fahne: '', kreuz: 'vhde', schluessel: 'h', fisch: 'h', falter: 'vh', stiefel: '', tasse: '', raute: 'vhde', kreuzschraeg: 'vhde', vorfahrt: 'v', treppe: 'e', wimpel: '' };
  assert.deepStrictEqual(Object.keys(A.PICS).sort(), Object.keys(known).sort());
  for (const [name, ax] of Object.entries(known)) { const a = MG.parse(A.PICS[name]); assert.strictEqual(MG.axes(a).join(''), ax, 'Achsen von ' + name); assert.deepStrictEqual(MG.axes(a), achsen(a)); }
  // Zufallsmuster: symAbout, symmetric und axes gegen das Spiegeln der Punkte
  const rng = LA.rng.mulberry32(7);
  for (let i = 0; i < 4000; i++) {
    const cols = rng.int(2, 7), rows = rng.int(2, 7), a = MG.empty(cols, rows).map(r => r.map(() => (rng.chance(0.4) ? rng.int(1, 2) : 0)));
    if (rng.chance(0.5)) for (let y = 0; y < rows; y++) for (let x = 0; x < cols / 2; x++) a[y][cols - 1 - x] = a[y][x];       // die Hälfte der Muster ist spiegelgleich
    for (const type of ['v', 'h']) for (let p = 0; p <= 2 * (type === 'v' ? cols : rows); p++) assert.strictEqual(MG.symAbout(a, type, p), cnt(a) ? isAxis(a, type, p / 2) : true);
    assert.strictEqual(MG.symmetric(a, 'v'), isAxis(a, 'v', cols / 2)); assert.strictEqual(MG.symmetric(a, 'h'), isAxis(a, 'h', rows / 2));
    assert.deepStrictEqual(MG.axes(a), achsen(a));
    assert.ok(MG.equal(MG.mirror(MG.mirror(a, 'v'), 'v'), a) && MG.equal(MG.rotate(a, 4), a) && MG.equal(MG.rotate(MG.rotate(a, 1), 3), a));
    assert.strictEqual(setOf(pts(MG.mirror(a, 'v'))), setOf(flipV(pts(a), cols / 2))); assert.strictEqual(setOf(pts(MG.mirror(a, 'h'))), setOf(flipH(pts(a), rows / 2)));
    if (cols === rows) { assert.strictEqual(setOf(pts(MG.mirror(a, 'd'))), setOf(flipD(pts(a)))); assert.ok(MG.equal(MG.mirror(MG.mirror(a, 'e'), 'e'), a)); }
    const b = MG.rotate(a, rng.int(0, 3)), c = MG.mirror(a, 'h'); if (cnt(a)) { assert.deepStrictEqual([MG.relation(a, b).turn, MG.relation(a, c).flip], [true, true]); const r = MG.relation(a, c), q = beziehung(a, c); assert.deepStrictEqual([r.turn, r.flip], [q.turn, q.flip]); }
  }
  assert.strictEqual(setOf(pts(MG.rotate([[1, 0], [0, 0]], 1))), setOf([[1.5, 0.5, 1]]), 'Vierteldrehung nach rechts: links oben wird rechts oben');
});

test('Abnahme F4: Faltschnitt – Ergebnis bei einfacher und doppelter Faltung', () => {
  const rng = LA.rng.mulberry32(9);
  for (let i = 0; i < 3000; i++) {
    const w = rng.int(1, 4), hh = rng.int(1, 4), cut = MG.empty(w, hh).map(r => r.map(() => (rng.chance(0.35) ? 1 : 0)));
    for (const folds of [1, 2]) {
      const u = A.unfold(cut, folds, 'a'); assert.strictEqual(MG.key(u), MG.key(faltung(cut, folds)));
      assert.deepStrictEqual([u[0].length, u.length], [2 * w, folds === 2 ? 2 * hh : hh]); assert.strictEqual(cnt(u), cnt(cut) * (folds === 2 ? 4 : 2));
      assert.ok(MG.symmetric(u, 'v')); if (folds === 2) assert.ok(MG.symmetric(u, 'h') && MG.equal(MG.rotate(u, 2), u), 'doppelt gefaltet: zwei Achsen, also auch punktsymmetrisch');
      // das gefaltete Stück liegt rechts (unten): dort ist der Schnitt unverändert
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) assert.strictEqual(u[folds === 2 ? y + hh : y][x + w], cut[y][x]);
      // Faltkante links: Das Kästchen direkt links der Kante ist das Spiegelbild des ersten Kästchens rechts davon
      for (let y = 0; y < hh; y++) assert.strictEqual(u[folds === 2 ? y + hh : y][w - 1], cut[y][0]);
      assert.strictEqual(cnt(A.unfold(cut, folds, 'einlage')), cnt(cut)); assert.strictEqual(cnt(A.unfold(cut, folds, 'kopie')), cnt(u));
      if (folds === 2) assert.strictEqual(cnt(A.unfold(cut, folds, 'halb')), 2 * cnt(cut));
    }
  }
  assert.deepStrictEqual(A.unfold([[1, 0], [0, 0]], 2, 'a'), [[0, 0, 0, 0], [0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0]], 'Schnitt an beiden Faltkanten: ein Loch in der Mitte');
  assert.deepStrictEqual(A.unfold([[0, 1], [0, 0]], 2, 'a'), [[0, 0, 0, 0], [1, 0, 0, 1], [1, 0, 0, 1], [0, 0, 0, 0]]);
  assert.deepStrictEqual(A.unfold([[1, 0]], 1, 'a'), [[0, 1, 1, 0]]);
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(3, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['achsen', 'anzahl', 'buchstaben', 'doppelt', 'warum']);
  assert.deepStrictEqual([A.axesText(['v']), A.axesText(['v', 'h']), A.axesText(['v', 'h', 'd', 'e']), A.axesText(['d']), A.axesText(['d', 'e'])], ['senkrecht', 'senkrecht und waagerecht', 'senkrecht, waagerecht und zweimal schräg', 'schräg', 'zweimal schräg']);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['SPIEGEL_VERSCHOBEN', 'SPIEGEL_ABSTAND', 'SPIEGEL_FARBE', 'ACHSE_FALSCH_JA', 'ACHSE_NICHT_ERKANNT', 'ACHSE_VERSCHOBEN', 'SPIEGELN_DREHEN', 'FALTSCHNITT_KOPIERT', 'FALTSCHNITT_EINE_LAGE', 'DREHRICHTUNG', 'DREHWINKEL'].includes(c));
});

console.log(n + ' Tests bestanden (f4_spiegeln).');
