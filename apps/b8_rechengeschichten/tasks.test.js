/* Generator-, Prüf- und Szenentests für B8 Rechenbilder und Rechengeschichten (T13.1, T13.2, Abnahme B8): node apps/b8_rechengeschichten/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
const texts = require('./texts.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), texts), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/zahlbilder.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes, A = LA.app, MINUS = A.MINUS;
const N = 6000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);
const MAX = { 1: 6, 2: 6, 3: 10, 4: 10, 5: 10, 6: 20 };
const eq = (a, op, b, c) => ({ a, op, b, c });

const VERIFY = {
  passiert(t, level) {
    const d = t.data; assert.strictEqual(d.c, d.op === '+' ? d.a + d.b : d.a - d.b); int(d.a, 1, MAX[level]); int(d.c, 0, MAX[level]); int(d.b, 1, MAX[level]);
    if (level === 1) assert.strictEqual(d.op, '+'); if (level === 2) assert.strictEqual(d.op, MINUS); assert.ok(A.SCENES[d.type].max >= Math.max(d.a, d.c));
    if (d.op === MINUS) { assert.strictEqual(M.passiert.check(t, eq(d.b, MINUS, d.a, d.c)).errorCode, d.a === d.b ? undefined : 'REIHENFOLGE'); assert.strictEqual(M.passiert.check(t, eq(d.a, '+', d.b, d.a + d.b)).errorCode, 'OP_FALSCH'); }
    else { assert.ok(M.passiert.check(t, eq(d.b, '+', d.a, d.c)).ok, 'Plus getauscht ist richtig'); assert.strictEqual(M.passiert.check(t, eq(d.c, MINUS, d.b, d.a)).errorCode, 'OP_FALSCH'); }
    assert.ok(!M.passiert.check(t, eq(d.a, d.op, d.b, d.c + 1)).ok); assert.ok(!M.passiert.check(t, {}).ok);
    assert.ok(t.spoken.includes(String(d.a)) && t.spoken.includes(String(d.b)), 'Vorlesetext erzählt die Szene');
    return d.op + d.c;
  },
  zeichen(t, level, lp) {
    const d = t.data; assert.strictEqual(t.solution, d.op); assert.ok(t.prompt.includes('Plus oder minus?'));
    const wrong = d.op === '+' ? MINUS : '+';
    assert.strictEqual(M.zeichen.check(t, wrong).errorCode, d.decoy ? 'SCHLUESSELWORT' : 'OP_FALSCH');
    if (d.decoy === 'plusweniger') { assert.strictEqual(d.op, '+'); assert.ok(/weniger/.test(t.prompt), 'Signalwort „weniger“ in einer Plusgeschichte'); }
    if (d.decoy === 'minusnoch') { assert.strictEqual(d.op, MINUS); assert.ok(/ noch /.test(t.prompt), 'Signalwort „noch“ in einer Minusgeschichte'); }
    if (!d.decoy) assert.ok(!/weniger| noch /.test(t.prompt));
    return d.op + (d.decoy ? 'd' : '') + d.type;
  },
  rueckwaerts(t, level) {
    const d = t.data; assert.strictEqual(d.op, '+'); assert.deepStrictEqual(t.solution, eq(d.c, MINUS, d.b, d.a)); int(d.c, 2, MAX[level]);
    assert.strictEqual(M.rueckwaerts.check(t, eq(d.a, '+', d.b, d.c)).errorCode, 'UMKEHR_FALSCH', 'Vorwärtsaufgabe ist nicht die Umkehraufgabe');
    if (d.a !== d.b) assert.strictEqual(M.rueckwaerts.check(t, eq(d.b, MINUS, d.c, d.a)).errorCode, 'REIHENFOLGE');
    return 'c' + d.c;
  },
  stellen(t) {
    const d = t.data, s = t.solution; assert.strictEqual(s.before, d.a); assert.strictEqual(s.add + s.leave, d.b); int(Math.max(d.a, d.c), 1, 10);
    if (d.op === '+') assert.strictEqual(M.stellen.check(t, { before: d.a, add: 0, leave: d.b }).errorCode, 'OP_FALSCH');
    else assert.strictEqual(M.stellen.check(t, { before: d.a, add: d.b, leave: 0 }).errorCode, 'OP_FALSCH');
    assert.ok(!M.stellen.check(t, { before: d.a + 1, add: s.add, leave: s.leave }).ok);
    return d.op + d.c;
  },
  erzaehlen(t, level, lp) {
    const d = t.data, ids = d.blocks.map(b => b.id).sort();
    assert.ok(ids.includes('start') && ids.includes('act') && ids.includes('q') && ids.includes('act_op'));
    for (const b of d.blocks) assert.ok(b.text && b.spoken && !/[{}]/.test(b.text), 'Baustein mit Text und Vorlesetext');
    assert.strictEqual(M.erzaehlen.check(t, ['start', 'act_op', 'q']).errorCode, 'OP_FALSCH');
    if (ids.includes('start_b')) assert.strictEqual(M.erzaehlen.check(t, ['start_b', 'act', 'q']).errorCode, 'REIHENFOLGE');
    assert.ok(!M.erzaehlen.check(t, ['act', 'start', 'q']).ok, 'Reihenfolge der Sätze zählt'); assert.ok(!M.erzaehlen.check(t, ['start', 'act']).ok);
    const start = d.blocks.find(b => b.id === 'start').text; assert.ok(start.includes(String(d.a)));
    if (d.a === 1) assert.ok(/ 1 (Auto|Kind|Ente|Vogel|Muffin)\b/.test(start), 'Einzahl: ' + start);
    return d.op + d.type;
  },
  zusammen(t) { const d = t.data; assert.strictEqual(d.op, '+'); assert.ok(M.zusammen.check(t, eq(d.b, '+', d.a, d.c)).ok); assert.strictEqual(M.zusammen.check(t, eq(d.c, MINUS, d.a, d.b)).errorCode, 'OP_FALSCH'); return d.kind + d.c % 3; },
  mehr(t, level, lp) {
    const d = t.data; assert.strictEqual(d.d, d.big - d.small); int(d.big, 3, MAX[level]); int(d.small, 1, d.big - 1); assert.ok(d.d <= (lp === 'F' ? 3 : 6));
    assert.ok(M.mehr.check(t, eq(d.small, '+', d.d, d.big)).ok, 'Ergänzungsaufgabe ist richtig'); assert.ok(M.mehr.check(t, eq(d.d, '+', d.small, d.big)).ok);
    assert.strictEqual(M.mehr.check(t, eq(d.big, '+', d.small, d.big + d.small)).errorCode, 'VERGLEICH_ADDIERT');
    assert.strictEqual(M.mehr.check(t, eq(d.small, MINUS, d.big, d.d)).errorCode, 'REIHENFOLGE');
    return d.kind[0] + d.d;
  },
  erfinder(t) {
    const d = t.data;
    if (t.kind === 'familie') {
      assert.ok(d.c <= 10); const want = new Set([`${d.a} + ${d.b} = ${d.c}`, `${d.b} + ${d.a} = ${d.c}`, `${d.c} − ${d.a} = ${d.b}`, `${d.c} − ${d.b} = ${d.a}`]);
      assert.deepStrictEqual(new Set(t.solution.map(A.eqText)), want); assert.strictEqual(t.solution.length, want.size);
      assert.ok(!M.erfinder.check(t, t.solution.slice(1)).ok, 'eine Aufgabe fehlt'); assert.ok(!M.erfinder.check(t, t.solution.concat([t.solution[0]])).ok, 'doppelt');
      return 'f' + d.c;
    }
    assert.strictEqual(d.cards.length, 4); assert.strictEqual(t.solution.length, 2); for (const i of t.solution) assert.ok(['vergleich', 'bus', 'backen'].includes(d.cards[i].id));
    return 'o' + d.cards.map(c => c.id[0]).sort().join('');
  }
};
const COMP = { passiert: null, zeichen: 'operation', rueckwaerts: 'umkehr', stellen: 'plus', erzaehlen: 'operation', zusammen: 'plus', mehr: 'minus', erfinder: 'forschen' };
const LIMIT = { zeichen: 0.36, zusammen: 0.36, erfinder: 0.6, rueckwaerts: 0.3 };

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
        if (COMP[meta.id]) assert.strictEqual(t.meta.competence, COMP[meta.id]); else assert.ok(['plus', 'minus'].includes(t.meta.competence));
        const sol = mode.solve(t), r = mode.check(t, sol);
        assert.ok(r.ok, 'check lehnt die Musterlösung ab: ' + t.key);
        const all = [t.prompt, t.spoken, mode.label(t), r.praise || mode.praise(t)].concat(t.hints.map(x => x.text), t.hints.map(x => x.spoken));
        for (const x of all) assert.ok(typeof x === 'string' && x.length > 0 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`);
        assert.ok(!/\b1 (Autos|Kinder|Enten|Vögel|Muffins)\b/.test(all.join(' ')), 'Einzahl bei 1 (' + t.key + ')');
        assert.deepStrictEqual(t.hints.map(x => x.stage), [1, 2]);
        if (mode.brief) assert.ok(String(mode.brief(sol, t)).length > 0);
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= (LIMIT[meta.id] || 0.3), `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 240)})`);
      const a = LA.rng.mulberry32(5), c = LA.rng.mulberry32(5);
      for (let i = 0; i < 300; i++) assert.strictEqual(mode.generate(level, lp, a).key, mode.generate(level, lp, c).key, 'nicht deterministisch');
    });
  }
}

test('Szenen: Vorher a, Nachher c, Animation ≤ 3 s, Plätze im Bild und ohne Überlappung', () => {
  for (const type of Object.keys(A.SCENES)) {
    const S = A.SCENES[type];
    for (const m of [6, 10, 20].filter(x => x <= S.max)) {
      const sl = S.slots(m); assert.ok(sl.length >= m, type + ': genug Plätze für ' + m);
      for (const p of sl) assert.ok(p.x > 4 && p.x < 196 && p.y > 4 && p.y < 106, type + ': Platz im Bild');
      for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) assert.ok(Math.hypot(sl[i].x - sl[j].x, sl[i].y - sl[j].y) >= S.size * (m > 10 ? 0.8 : 1) * 0.85, type + ': Plätze überlappen (' + i + ', ' + j + ')');
    }
    for (let a = 1; a <= Math.min(S.max, 20); a++) for (let b = 1; b <= 9; b++) for (const op of ['+', MINUS]) {
      if (op === '+' && a + b > S.max) continue; if (op === MINUS && b >= a) continue;
      const pl = A.plan({ type, a, op, b }), c = op === '+' ? a + b : a - b;
      assert.strictEqual(A.visibleAt(pl, 0), a, `${type} ${a}${op}${b}: vorher ${a}`); assert.strictEqual(A.visibleAt(pl, 1), c, `${type} ${a}${op}${b}: nachher ${c}`);
      assert.ok(pl.total <= 3000, 'Animation höchstens 3 s');
      for (const it of pl.items) { const s0 = A.itemAt(it, 0), s1 = A.itemAt(it, 1); if (s0.o > 0.5) assert.ok(s0.x >= 0 && s0.x <= 200, 'vorher im Bild'); if (s1.o > 0.5) assert.ok(s1.x >= 0 && s1.x <= 200, 'nachher im Bild'); }
    }
  }
});

test('Film rückwärts ist exakt invers (Zustände in umgekehrter Reihenfolge, Endzustand = Anfang)', () => {
  const rng = LA.rng.mulberry32(11);
  for (let k = 0; k < 300; k++) {
    const type = rng.pick(Object.keys(A.SCENES)), op = rng.pick(['+', MINUS]), a = rng.int(2, 6), b = rng.int(1, op === MINUS ? a - 1 : 4), pl = A.plan({ type, a, op, b });
    const ts = [0]; let t = 0; while (t < 1) { t = Math.min(1, t + rng.next() * 0.07); ts.push(t); }
    const fw = ts.map(x => pl.items.map(it => A.itemAt(it, x)));
    const bw = ts.slice().reverse().map(x => pl.items.map(it => A.itemAt(it, x)));
    assert.deepStrictEqual(bw, fw.slice().reverse(), 'rückwärts dieselben Bilder in umgekehrter Folge');
    assert.deepStrictEqual(pl.items.map(it => A.itemAt(it, 0)), fw[0], 'zurück am Anfang = Vorher');
  }
});

test('Aufgabenfamilie und Gleichungstext', () => {
  assert.deepStrictEqual(A.familyOf(2, 5).map(A.eqText), ['2 + 5 = 7', '5 + 2 = 7', '7 − 2 = 5', '7 − 5 = 2']);
  assert.deepStrictEqual(A.familyOf(3, 3).map(A.eqText), ['3 + 3 = 6', '6 − 3 = 3'], 'gleiche Zahlen: zwei Aufgaben');
  assert.strictEqual(A.checkEq({ a: 6, op: MINUS, b: 2, c: 4 }, { a: 6, op: MINUS, b: 2, c: 4 }).ok, true);
});

test('Forscher: beide Aufgabenarten; Varianten behalten die Art', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 200; i++) { const t = M.erfinder.generate(5, 'Fuchs', rng); kinds.add(t.kind); t.level = 5; assert.strictEqual(M.erfinder.variant(t, rng, 'Fuchs').kind, t.kind); }
  assert.deepStrictEqual([...kinds].sort(), ['familie', 'ohneweg']);
});

test('Manifest: Bilder freigegeben, Vorlesetexte, Fehlercodes', () => {
  const sm = require(path.join(root, 'assets', 'symbole', 'manifest.json'));
  for (const s of manifest.symbole) assert.ok(sm[s] && sm[s].approved === true, 'Bild freigegeben: ' + s);
  for (const m of manifest.modes) assert.ok(m.spoken, 'Vorlesetext für die Kachel ' + m.id);
  assert.deepStrictEqual(Object.keys(manifest.errorCodes).sort(), ['OP_FALSCH', 'REIHENFOLGE', 'SCHLUESSELWORT', 'UMKEHR_FALSCH', 'VERGLEICH_ADDIERT']);
  for (const type of Object.keys(A.SCENES)) for (const k of ['start', 'add', 'remove', 'q', 'qnoch', 'decoy']) assert.ok(texts['sc.' + type + '.' + k], 'Text ' + type + '.' + k);
});

console.log(n + ' Tests bestanden (b8_rechengeschichten).');
