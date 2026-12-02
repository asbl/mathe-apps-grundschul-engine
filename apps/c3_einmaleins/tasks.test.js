/* Generator- und Prüffunktions-Tests für C3 Einmaleins-Tafel (T13.1, T13.2): node apps/c3_einmaleins/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/dotfield.js', 'components/multable.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, MT = LA.MulTable, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const inRange = (x, max, min) => assert.ok(Number.isInteger(x) && x >= (min == null ? 0 : min) && x <= max, `Zahl ${x} außerhalb ${min == null ? 0 : min}…${max}`);
/* unabhängige Angabe der Freigabe: Reihen je Stufe (aufbauend), Quadrate ab Stufe 2 */
const ROWS = { 1: [2, 5, 10], 2: [2, 5, 10], 3: [2, 5, 10, 4, 8], 4: [2, 5, 10, 4, 8, 3, 6], 5: [2, 5, 10, 4, 8, 3, 6, 9, 7] };
const NEWROWS = { 1: [2, 5, 10], 3: [4, 8], 4: [3, 6], 5: [9, 7] };
const allowed = (r, c, level) => { const L = Math.min(level, 5); return ROWS[L].includes(r) || ROWS[L].includes(c) || (L >= 2 && r === c); };
const isNew = (r, c, level) => (level === 2 ? r === c : NEWROWS[level].includes(r) || NEWROWS[level].includes(c));
const basic = (d, level, fn) => { inRange(d.r, 10, 1); inRange(d.c, 10, 1); assert.strictEqual(d.p, d.r * d.c); assert.ok((fn || allowed)(d.r, d.c, level), `${d.r} · ${d.c} ist auf Stufe ${level} noch nicht freigegeben`); };
const cells = p => { const out = []; for (let r = 1; r <= 10; r++) for (let c = 1; c <= 10; c++) if (r * c === p) out.push(r + ':' + c); return out; };

const drillCheck = fn => (t, level, lp) => {
  const d = t.data; basic(d, level, fn); assert.strictEqual(t.solution, d.p);
  if (lp === 'F') { assert.strictEqual(t.answerType, 'choice'); const vals = t.choices.map(c => c.value); assert.strictEqual(vals.length, 4); assert.strictEqual(new Set(vals).size, 4); assert.ok(vals.includes(d.p) && vals.every(x => x > 0)); assert.deepStrictEqual(vals, vals.slice().sort((a, b) => a - b)); }
  else assert.strictEqual(t.answerType, 'number');
  if (d.k != null) assert.ok([1, 2, 5, 10].includes(d.vars.k) && d.vars.kp === d.vars.k * d.c, 'Ableitungshilfe nutzt eine Kernaufgabe');
  return 'r' + d.r;
};
const VERIFY = {
  zehner(t) {
    const q = t.data.q, [, type, r, c] = t.data.card.split(':').map((x, i) => (i >= 2 ? +x : x));
    const want = { rz: [r, 10 * c, 10 * r * c, '·'], zr: [10 * r, c, 10 * r * c, '·'], zz: [10 * r, 10 * c, 100 * r * c, '·'], div: [10 * r * c, 10 * c, r, ':'] }[type];
    assert.deepStrictEqual([q.a, q.b, q.p, q.op], want); assert.strictEqual(t.solution, q.op === '·' ? q.a * q.b : q.a / q.b);
    assert.strictEqual(M.zehner.check(t, String(t.solution * 10)).errorCode, 'NULLEN_FALSCH');
    return type + (r * c) % 3;
  },
  stufen(t) {
    const q = t.data.q, [, type, a] = t.data.card.split(':'), f = Number(type.slice(1));
    assert.strictEqual(t.solution, type[0] === 'm' ? Number(a) * f : Number(a)); assert.strictEqual(q.op === '·' ? q.a * q.b : q.a / q.b, t.solution);
    assert.strictEqual(M.stufen.check(t, String(t.solution * 10)).errorCode, 'NULLEN_FALSCH');
    return type;
  },
  blitz: drillCheck(allowed),
  reihe: drillCheck(isNew),
  umkehr(t, level) {
    const d = t.data; basic(d, level); assert.strictEqual(t.solution, d.r); if (level === 6) assert.strictEqual(t.kind, 'geteilt');
    assert.strictEqual(M.umkehr.check(t, d.p).errorCode, 'UMKEHR_FALSCH');
    return t.kind[0] + d.r;
  },
  puzzle(t, level, lp) {
    const d = t.data; basic(d, level); assert.ok(d.r > 1 && d.c > 1);
    assert.deepStrictEqual(d.cells, cells(d.p)); assert.ok(d.cells.includes(t.solution));
    assert.ok(d.shown.every(k => { const x = MT.parse(k); return x.r * x.c !== d.p; }), 'kein vorgegebenes Feld verrät das Ergebnis');
    for (const k of d.cells) assert.ok(M.puzzle.check(t, k).ok, 'jedes Feld mit dem Ergebnis zählt (auch die Tauschaufgabe)');
    assert.ok(!M.puzzle.check(t, null).ok);
    return 'p' + d.p % 7;
  },
  detektiv(t, level) {
    const d = t.data; assert.deepStrictEqual(t.solution, cells(d.p)); assert.ok(d.cells.length >= 2 && d.cells.length <= 4);
    assert.ok(d.cells.some(k => { const x = MT.parse(k); return allowed(x.r, x.c, level); }));
    assert.ok(!M.detektiv.check(t, d.cells.slice(1)).ok && !M.detektiv.check(t, []).ok);
    return 'p' + d.p;
  },
  forscher(t) {
    const d = t.data, k = t.kind, v = d.vars;
    if (k === 'gerade') { assert.ok(d.nums.every(x => x % d.c === 0 && x <= 10 * d.c) && new Set(d.nums).size === d.nums.length && d.nums.length >= 5); assert.deepStrictEqual(t.solution, d.nums.filter(x => x % 2 === 0)); assert.ok(t.solution.length >= 1); assert.ok(t.prompt.includes('alle')); }
    if (k === 'warum') { assert.strictEqual(t.solution, 'a'); assert.strictEqual(v.y - v.x, 9); assert.ok(t.prompt.includes('Warum')); }
    if (k === 'quer') { assert.strictEqual(v.p, 9 * v.r); assert.strictEqual(v.z + v.e, t.solution); assert.strictEqual(t.solution, 9); }
    if (k === 'halb') { let c = 0; for (let r = 1; r <= v.n; r++) for (let cc = r; cc <= v.n; cc++) c++; assert.strictEqual(t.solution, c); assert.strictEqual(v.n + v.h, c); }
    if (k === 'ungerade') { let c = 0; for (let i = 1; i <= 10; i++) if ((i * d.c) % 2) c++; assert.strictEqual(t.solution, c); }
    return k;
  }
};
const COMP = { zehner: 'zehner', stufen: 'zehner', blitz: 'auswendig', reihe: 'auswendig', umkehr: 'umkehr', puzzle: 'struktur', detektiv: 'struktur', forscher: 'forschen' };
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
        for (const x of texts) { assert.ok(typeof x === 'string' && x.length > 0 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`); for (const m of x.replace(/(\d)\u202F(?=\d{3})/g, '$1').match(/\d+ · \d+ = \d+(?!\d| ·)/g) || []) { const q = /(\d+) · (\d+) = (\d+)/.exec(m); assert.strictEqual(+q[1] * +q[2], +q[3], 'Rechnung im Text: ' + x); } }
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
        if (mode.brief) assert.ok(String(mode.brief(sol, t)).length > 0);
        if (t.answerType === 'number') { assert.ok(String(t.solution).length <= t.maxLen); assert.ok(!mode.check(t, t.solution + 1).ok); }
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= 0.30, `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 200)})`);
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
      const r = new LA.engine.Round({ appId: 'c3', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});

test('Freigabe wie in den Heften: 2/5/10 → Quadrate → 4/8 → 3/6 → 9/7', () => {
  const size = l => LA.app.pool(l).length;
  for (let l = 1; l <= 5; l++) { for (const [r, c] of LA.app.pool(l)) assert.ok(allowed(r, c, l)); let cnt = 0; for (let r = 1; r <= 10; r++) for (let c = 1; c <= 10; c++) if (allowed(r, c, l)) cnt++; assert.strictEqual(size(l), cnt, 'Stufe ' + l + ': genau die freigegebenen Aufgaben'); }
  assert.ok(size(1) < size(2) && size(2) < size(3) && size(3) < size(4) && size(4) < size(5));
  assert.strictEqual(size(5), 100, 'ab Stufe 5 sind alle 100 Aufgaben freigegeben');
  assert.deepStrictEqual(LA.app.newTasks(2).map(t => t[0] * t[1]), [1, 4, 9, 16, 25, 36, 49, 64, 81, 100]);
  assert.strictEqual(new Set(LA.app.pool(5).map(t => t.join(':'))).size, size(5), 'keine Aufgabe doppelt');
});

test('Abnahme C3: Leitner-Logik, Zeitgrenze (im F-Profil standardmäßig aus), Tauschaufgaben gemeinsam', () => {
  const S = LA.app.setSetting;
  assert.deepStrictEqual([LA.app.limit('S'), LA.app.limit('Fuchs'), LA.app.limit('F')], [4000, 4000, null], 'F-Profil: keine Zeitgrenze');
  S('zeit', 6); assert.strictEqual(LA.app.limit('S'), 6000); S('zeitF', true); assert.strictEqual(LA.app.limit('F'), 6000, 'Zeitgrenze im F-Profil nur, wenn eingeschaltet'); S('zeit'); S('zeitF');
  // Kartei über die Aufzeichnung der App (mit nachgebildeter Sitzung)
  const pdata = { leitner: null }, saved = [];
  LA.shell = { session: { pdata }, save: () => saved.push(JSON.stringify(pdata.leitner)) };
  const card = k => pdata.leitner.cards[k], task = (r, c) => ({ data: { r, c } }), now = Date.now();
  LA.app.record('m', task(6, 7), { result: 'ok' }, 'S', now - 1000);
  assert.deepStrictEqual([card('m:6:7').b, card('m:7:6').b, card('m:6:7').t], [2, 2, 1], 'schnell und richtig: ein Fach weiter, Tauschaufgabe gemeinsam');
  LA.app.record('m', task(6, 7), { result: 'ok' }, 'S', now - 9000);
  assert.strictEqual(card('m:6:7').b, 2, 'richtig, aber langsam: Karte bleibt');
  LA.app.record('m', task(6, 7), { result: 'ok' }, 'F', now - 9000);
  assert.strictEqual(card('m:6:7').b, 3, 'F-Profil: ohne Zeitgrenze zählt richtig als schnell');
  const same = task(6, 7); LA.app.record('m', same, { result: 'again' }, 'S', now); LA.app.record('m', same, { result: 'ok' }, 'S', now);
  assert.deepStrictEqual([card('m:6:7').b, card('m:7:6').b], [1, 1], 'falsch: zurück in Fach 1 (nur die erste Antwort einer Aufgabe zählt)');
  S('tausch', false);
  LA.app.record('m', task(3, 8), { result: 'ok' }, 'S', now - 500);
  assert.deepStrictEqual([card('m:3:8').b, card('m:8:3')], [2, undefined], 'Einstellung aus: Tauschaufgabe bleibt eigene Karte');
  S('tausch');
  LA.app.record('d', task(6, 7), { result: 'ok' }, 'S', now - 500);
  assert.strictEqual(card('d:6:7').b, 2, 'Geteilt-Karten liegen getrennt in der Kartei');
  assert.ok(saved.length === 6 && saved.every(x => x.includes('cards')), 'jede Antwort wird gespeichert (Tafel bleibt zwischen Sitzungen erhalten)');
  // Färbung der Tafel
  assert.deepStrictEqual([0, 1, 2, 3, 4, 5].map(LA.app.shade), [0, 1, 1, 2, 3, 3], 'hell = geübt, kräftig = sicher');
  const lv = LA.app.levelsFrom(pdata.leitner, true);
  assert.deepStrictEqual([lv['6:7'], lv['7:6'], lv['3:8'], lv['8:3'], lv['2:2']], [1, 1, 1, undefined, undefined], 'nur geübte Malaufgaben färben ein Feld');
  const L = new LA.engine.Leitner(pdata.leitner), d0 = LA.engine.Leitner.day();
  assert.deepStrictEqual([1, 2, 3, 4, 5].map(b => { L.cards.x = { b: b - 1 || 1, d: 0 }; if (b === 1) return (L.answer('x', false, false, d0), L.cards.x.d - d0); L.answer('x', true, true, d0); return L.cards.x.d - d0; }), [1, 2, 4, 8, 16], 'Wiedervorlage: täglich, nach 2, 4, 8 und 16 Tagen');
  // W-C3 Abnahme: eigene Kästen für Zehnereinmaleins und Stufenzahlen; das kleine Einmaleins bleibt unverändert
  const before = JSON.stringify(Object.fromEntries(Object.entries(pdata.leitner.cards).filter(([k]) => /^[md]:/.test(k))));
  const rz = LA.rng.mulberry32(3);
  for (let i = 0; i < 40; i++) for (const id of ['zehner', 'stufen']) { const t = M[id].generate(i % 2 ? 7 : 8, 'S', rz); M[id].render = M[id].render; M[id].onResult(t, { result: i % 3 ? 'ok' : 'again' }, { lp: 'S' }); }
  const after = JSON.stringify(Object.fromEntries(Object.entries(pdata.leitner.cards).filter(([k]) => /^[md]:/.test(k))));
  assert.strictEqual(after, before, 'Fortschritt im kleinen Einmaleins unverändert');
  assert.ok(Object.keys(pdata.leitner.cards).some(k => k.startsWith('z:')) && Object.keys(pdata.leitner.cards).some(k => k.startsWith('s:')), 'Zehnereinmaleins und Stufenzahlen haben eigene Karten');
  assert.ok(Object.keys(pdata.leitner.cards).filter(k => /^[zs]:/.test(k)).every(k => !/^[md]:/.test(k)));
  delete LA.shell;
});

test('Prüffunktionen: Fehlertypen', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(99); for (let i = 0; i < 600000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? true : r.errorCode || null), is = (r, c) => x => x.data.r === r && x.data.c === c;
  let t = find('blitz', 5, 'S', is(6, 7));
  assert.deepStrictEqual([42, 48, 36, 49, 35, 13, 40].map(a => code(M.blitz.check(t, a))), [true, 'REIHE_VERWECHSELT', 'REIHE_VERWECHSELT', 'REIHE_VERWECHSELT', 'REIHE_VERWECHSELT', null, null]);
  assert.strictEqual(t.hints[0].text, 'Nutze eine leichte Aufgabe: 5 · 7 = 35. Dann noch 1 · 7 dazu.');
  t = find('blitz', 5, 'S', is(9, 7));
  assert.strictEqual(t.hints[0].text, 'Nutze eine leichte Aufgabe: 10 · 7 = 70. Dann 1 · 7 weg.');
  // lange Antwortzeit, die zum kleineren Faktor passt → Beobachtung ZAEHLT_REIHE (nicht im F-Profil)
  t = find('blitz', 5, 'S', is(6, 7));
  M.blitz.lp = 'S'; M.blitz.t0 = Date.now() - 500; assert.deepStrictEqual([M.blitz.check(t, 42).obs, M.blitz.check(t, 42).praise], [[], 'Blitzschnell! 6 · 7 = 42.']);
  M.blitz.t0 = Date.now() - 12000; assert.deepStrictEqual([M.blitz.check(t, 42).obs, M.blitz.check(t, 42).praise], [['ZAEHLT_REIHE'], 'Richtig. 6 · 7 = 42.']);
  M.blitz.lp = 'F'; assert.deepStrictEqual([M.blitz.check(t, 42).obs, M.blitz.check(t, 42).praise], [[], 'Richtig. 6 · 7 = 42.'], 'F-Profil: keine Zeitwertung');
  M.blitz.t0 = 0; M.blitz.lp = undefined;
  t = find('umkehr', 5, 'S', x => x.kind === 'geteilt' && is(6, 7)(x));
  assert.deepStrictEqual([t.prompt.length > 0, t.solution, ...[6, 42, 7, 35, 5, 9].map(a => code(M.umkehr.check(t, a)))], [true, 6, true, 'UMKEHR_FALSCH', 'UMKEHR_FALSCH', 'UMKEHR_FALSCH', 'REIHE_VERWECHSELT', null]);
  t = find('puzzle', 5, 'S', x => x.data.p === 42);
  assert.deepStrictEqual(['6:7', '7:6', '6:8', '5:7', '3:3', null].map(a => code(M.puzzle.check(t, a))), [true, true, 'REIHE_VERWECHSELT', 'REIHE_VERWECHSELT', null, null]);
  assert.ok(M.puzzle.check(t, '6:7').praise.includes('Das Ergebnis steht auch bei 7 · 6'));
  t = find('detektiv', 5, 'S', x => x.data.p === 24);
  assert.deepStrictEqual([t.solution, code(M.detektiv.check(t, ['3:8', '4:6', '6:4', '8:3'])), code(M.detektiv.check(t, ['3:8', '4:6', '6:4', '8:4'])), code(M.detektiv.check(t, ['3:8', '8:3']))], [['3:8', '4:6', '6:4', '8:3'], true, 'REIHE_VERWECHSELT', null]);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['REIHE_VERWECHSELT', 'ZAEHLT_REIHE', 'UMKEHR_FALSCH', 'NULLEN_FALSCH'].includes(c));
});

test('Einmaleins-Tafel: Felder, Tauschfeld, Ergebnisse', () => {
  assert.deepStrictEqual([MT.key(6, 7), MT.parse('6:7'), MT.mirror('6:7'), MT.cellsFor(24), MT.cellsFor(49), MT.cellsFor(11)], ['6:7', { r: 6, c: 7 }, '7:6', ['3:8', '4:6', '6:4', '8:3'], ['7:7'], []]);
  assert.deepStrictEqual(MT.sort(['8:3', '3:8', '10:1', '2:5']), ['2:5', '3:8', '8:3', '10:1']);
  for (let p = 1; p <= 100; p++) assert.deepStrictEqual(MT.cellsFor(p), cells(p));
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(5, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['gerade', 'halb', 'quer', 'ungerade', 'warum']);
});

console.log(n + ' Tests bestanden (c3_einmaleins).');
