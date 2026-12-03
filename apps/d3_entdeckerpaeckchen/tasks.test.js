/* Generator- und Prüffunktions-Tests für D3 Entdeckerpäckchen (T13.1, T13.2): node apps/d3_entdeckerpaeckchen/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const texts = require('./texts.json');
const ZR = { 1: 20, 2: 100, 3: 1000, 4: 10000, 5: 1000000 };
const SG = { '+': '+', '-': '−' };
const co = (op, a, b) => (op === '+' ? a + b : a - b);
/* unabhängig: Päckchen Aufgabe für Aufgabe aufbauen */
const build = R => { const out = []; let a = R.a0, b = R.b0; for (let i = 0; i < R.n; i++) { out.push({ a, b, r: co(R.op, a, b) }); a += R.da; b += R.db; } return out; };
const okRule = (R, level) => { const t = build(R); assert.strictEqual(R.n, 5); assert.ok(R.da !== 0 || R.db !== 0, 'es gibt ein Muster'); for (const x of t) { int(x.a, 0, ZR[level]); int(x.b, 0, ZR[level]); int(x.r, 0, ZR[level]); } assert.deepStrictEqual(A.pack(R), t); for (let i = 1; i < 5; i++) assert.strictEqual(t[i].r - t[i - 1].r, A.dr(R), 'Ergebnis ändert sich gleichmäßig'); return t; };
const word = d => (d > 0 ? 'größer' : d < 0 ? 'kleiner' : 'gleich');
/* Lückensatz gegen das Päckchen prüfen: jede Aussage wird an den Zahlen nachgemessen */
const okSentence = (s, t) => { const parts = s.split('. ').map(x => x.replace(/\.$/, '')); assert.strictEqual(parts.length, 3); [['Die erste Zahl', 'a'], ['Die zweite Zahl', 'b'], ['Das Ergebnis', 'r']].forEach(([who, k], i) => { const d = t[1][k] - t[0][k]; assert.ok(parts[i].startsWith(who), parts[i]); if (d === 0) assert.ok(/bleibt gleich$/.test(parts[i])); else assert.ok(new RegExp('wird immer um ' + Math.abs(d) + ' ' + word(d) + '$').test(parts[i]), parts[i] + ' / ' + d); }); };
const kette = (a, b, n) => { const c = [a, b]; for (let i = 2; i < n; i++) c.push(c[i - 1] + c[i - 2]); return c; };
let KN = 0;
const VERIFY = {
  fortsetzen(t, level, lp) {
    const d = t.data, p = okRule(d.R, level); assert.deepStrictEqual(t.solution, [p[0].r, p[1].r, p[2].r, p[3].a, p[3].b, p[3].r]);
    const s = t.solution, chk = a => M.fortsetzen.check(t, a);
    assert.ok(chk(s.map(String)).ok); const w = s.slice(); w[1] += 1; assert.strictEqual(chk(w).errorCode, 'RECHENFEHLER');
    const own = s.slice(); own[3] = p[3].a + 1; own[5] = co(d.R.op, own[3], own[4]); assert.strictEqual(chk(own).errorCode, 'MUSTER_NICHT_FORTGESETZT');
    const r2 = s.slice(); r2[5] += 1; assert.strictEqual(chk(r2).errorCode, 'RECHENFEHLER'); assert.ok(!chk(['', '', '', '', '', '']).errorCode);
    return d.R.op + word(A.dr(d.R));
  },
  regel(t, level, lp) {
    const d = t.data, p = okRule(d.R, level); okSentence(d.vars.sentence, p); assert.ok(t.hints[1].text === d.vars.sentence, 'Abnahme: Lückensatz stimmt mit dem Muster überein');
    const want = k => { const x = p[1][k] - p[0][k]; return [x > 0 ? 'up' : x < 0 ? 'down' : 'same', Math.abs(x)]; };
    assert.deepStrictEqual(t.solution, { a: want('a'), b: want('b'), r: want('r') });
    for (const k of ['a', 'b', 'r']) if (t.solution[k][0] !== 'same') assert.ok(d.amounts.includes(t.solution[k][1]), 'Baustein für den Betrag vorhanden'); int(d.amounts.length, 3, 6);
    const flip = JSON.parse(JSON.stringify(t.solution)); let did = false; for (const k of ['a', 'b', 'r']) if (flip[k][0] !== 'same' && !did) { flip[k][0] = flip[k][0] === 'up' ? 'down' : 'up'; did = true; } assert.strictEqual(M.regel.check(t, flip).errorCode, 'REGEL_RICHTUNG');
    const r2 = JSON.parse(JSON.stringify(t.solution)); r2.r = r2.r[0] === 'same' ? ['up', d.amounts[0]] : ['same', null]; assert.strictEqual(M.regel.check(t, r2).errorCode, 'REGEL_ERGEBNIS');
    const s2 = JSON.parse(JSON.stringify(t.solution)); for (const k of ['a', 'b', 'r']) if (s2[k][0] === 'same') s2[k][1] = 7; assert.ok(M.regel.check(t, s2).ok); assert.ok(!M.regel.check(t, { a: [null, null], b: [null, null], r: [null, null] }).ok);
    return d.R.op + word(A.dr(d.R)) + (d.R.da && d.R.db ? '2' : '1');
  },
  stoerer(t, level, lp) {
    const d = t.data, p = okRule(d.R, level); int(d.j, 2, 4); assert.strictEqual(t.solution, d.j);
    d.tasks.forEach((x, i) => { assert.strictEqual(x.r, co(d.R.op, x.a, x.b), 'jede Aufgabe ist richtig gerechnet'); int(x.a, 0, ZR[level]); int(x.b, 0, ZR[level]); int(x.r, 0, ZR[level]); if (i !== d.j) assert.deepStrictEqual(x, p[i]); });
    assert.ok(d.tasks[d.j].a !== p[d.j].a || d.tasks[d.j].b !== p[d.j].b); assert.ok(t.hints[1].text.includes(p[d.j].a + ' ' + SG[d.R.op] + ' ' + p[d.j].b + ' = ' + p[d.j].r));
    for (let i = 0; i < 5; i++) assert.strictEqual(M.stoerer.check(t, i).ok, i === d.j);
    return 'j' + d.j + d.R.op;
  },
  wenn(t, level, lp) {
    const d = t.data;
    if (d.kind === 'kette') { assert.ok(level >= 2 && lp !== 'F'); const c0 = kette(d.a, d.b, d.n), c1 = kette(d.a + (d.which === 1 ? 1 : 0), d.b + (d.which === 2 ? 1 : 0), d.n); assert.deepStrictEqual([d.c0, d.c1], [c0, c1]); assert.strictEqual(t.solution, c1[d.n - 1] - c0[d.n - 1]); assert.strictEqual(t.solution, { '41': 1, '42': 2, '51': 2, '52': 3 }['' + d.n + d.which]); return 'k' + d.n + d.which; }
    const r = co(d.op, d.a, d.b), r2 = co(d.op, d.a + d.x, d.b + d.y); assert.deepStrictEqual([d.r, d.r2, d.d], [r, r2, r2 - r]); for (const v of [d.a, d.b, r, d.a + d.x, d.b + d.y, r2]) int(v, 0, ZR[level]);
    assert.strictEqual(t.solution, String(r2 - r)); assert.strictEqual(t.choices.length, 3); assert.strictEqual(new Set(t.choices.map(c => c.value)).size, 3); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3);
    const lab = t.choices.find(c => c.value === t.solution).label; assert.ok(r2 === r ? lab === 'Es bleibt gleich.' : lab === 'Es wird um ' + Math.abs(r2 - r) + ' ' + word(r2 - r) + '.');
    assert.ok(t.prompt.includes('Was passiert mit dem Ergebnis?')); if (d.x) assert.ok(t.prompt.includes('erste Zahl wird um ' + Math.abs(d.x) + ' ' + word(d.x))); if (d.y) assert.ok(t.prompt.includes('zweite' + (d.x ? '' : ' Zahl wird') + ' um ' + Math.abs(d.y) + ' ' + word(d.y)) || t.prompt.includes('zweite Zahl wird um ' + Math.abs(d.y) + ' ' + word(d.y)));
    return 'p' + d.op + word(r2 - r);
  },
  erfinden(t, level, lp) {
    const d = t.data, ex = d.example; okRule(ex, level); assert.strictEqual(ex.op, d.op); assert.strictEqual(A.dr(ex), d.want);
    assert.ok(M.erfinden.check(t, ex).ok); assert.ok(!M.erfinden.check(t, d.start).ok, 'ohne Veränderung ist es kein Muster');
    // eine andere eigene Lösung zählt; eine Regel außerhalb des Zahlenraums nicht
    const alt = { a0: Math.round(ZR[level] / 2), b0: Math.round(ZR[level] / 4), da: d.op === '+' ? d.want + 1 : 1, db: d.op === '+' ? -1 : 1 - d.want }; if (alt.da || alt.db) assert.strictEqual(M.erfinden.check(t, alt).ok, build(Object.assign({ op: d.op, n: 5 }, alt)).every(x => x.a >= 0 && x.b >= 0 && x.r >= 0 && Math.max(x.a, x.b, x.r) <= ZR[level]));
    assert.ok(!M.erfinden.check(t, { a0: 0, b0: ZR[level], da: -1, db: d.op === '+' ? d.want + 1 : -1 - d.want }).ok);
    assert.ok(d.want === 0 ? t.prompt.includes('gleich bleibt') : t.prompt.includes('um ' + Math.abs(d.want) + ' ' + word(d.want)));
    return d.op + word(d.want);
  },
  kette(t, level, lp) {
    const d = t.data; assert.strictEqual(d.n, level === 1 || lp === 'F' ? 4 : 5); int(d.z, 3, ZR[level]); const c = kette(d.example[0], d.example[1], d.n); assert.strictEqual(c[d.n - 1], d.z);
    // jede passende Kette zählt, keine andere (volles Raster als Stichprobe bei jeder 40. Aufgabe)
    if (KN++ % 40 === 0) { let sols = 0; for (let a = 0; a <= d.z; a++) for (let b = 0; b <= d.z; b++) { const good = kette(a, b, d.n)[d.n - 1] === d.z; if (good) sols++; if ((a + b) % 7 === 0 || good) assert.strictEqual(M.kette.check(t, [String(a), String(b)]).ok, good); } assert.ok(sols >= 1); } assert.strictEqual(M.kette.check(t, [d.example[0] + 1, d.example[1]]).errorCode, 'KETTE_ZIEL'); assert.ok(!M.kette.check(t, ['', '']).errorCode);
    return 'z' + d.z % 5;
  },
  zug(t, level, lp) {
    const d = t.data; let x = d.s; for (const o of d.ops) { x = o.op === '+' ? x + o.n : o.op === '-' ? x - o.n : x * o.n; int(x, 0, ZR[level]); } assert.strictEqual(x, d.z); assert.strictEqual(t.solution, d.s); int(d.ops.length, 2, 3);
    let f = d.z; for (const o of d.ops) f = o.op === '+' ? f + o.n : o.op === '-' ? f - o.n : f * o.n; assert.strictEqual(d.wrong, f); assert.notStrictEqual(f, d.s); assert.strictEqual(M.zug.check(t, f).errorCode, 'ZUG_VORWAERTS');
    // Hilfe 2: jede Rückwärts-Zeile stimmt
    for (const part of d.vars.back.split(', ')) { const m = /^(\d+) ([+−:]) (\d+) = (\d+)$/.exec(part); assert.ok(m, part); assert.strictEqual(m[2] === '+' ? +m[1] + +m[3] : m[2] === '−' ? +m[1] - +m[3] : +m[1] / +m[3], +m[4]); }
    assert.ok(d.vars.back.endsWith('= ' + d.s));
    return 'n' + d.ops.length + d.ops[0].op + d.ops[d.ops.length - 1].op;      // Klasse: Zahl der Wagen, erste und letzte Rechenart
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'finde') { assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards.map(c => c.join())).size, 6); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (kette(c[0], c[1], 4)[3] === d.z ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 2, 4); assert.ok(t.prompt.includes('Finde alle')); for (const c of d.cards) assert.ok(c[0] >= 0 && c[1] >= 0); }
    if (k === 'anzahl') { let n2 = 0; for (let a = 0; a <= d.z; a++) for (let b = 0; b <= d.z; b++) if (kette(a, b, 4)[3] === d.z) n2++; assert.strictEqual(t.solution, n2); }
    if (k === 'warum') { assert.strictEqual(co(d.op, d.a, d.b), co(d.op, d.a2, d.b2), 'beide Aufgaben haben dasselbe Ergebnis'); assert.ok(d.b2 >= 0 && co(d.op, d.a, d.b) >= 0); assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Begründe')); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3); }
    if (k === 'max') { let best = -1; for (let a = 0; a <= d.z; a++) for (let b = 0; b <= d.z; b++) if (kette(a, b, 5)[4] === d.z) best = Math.max(best, b); assert.strictEqual(t.solution, best); assert.strictEqual(kette(d.a, best, 5)[4], d.z); }
    if (k === 'schritt') { assert.strictEqual(t.solution, Math.abs(d.x + d.y)); assert.ok(t.solution > 0); }
    return k;
  }
};
/* Erweiterung 1.1 (W-D3): Summen aufeinanderfolgender Zahlen, Gauß – unabhängig nachgerechnet */
VERIFY.summen = (t) => {
  const v = t.data.vars;
  if (t.kind === 'zwei') { const ok = x => { for (let n = 1; n < x; n++) if (n + n + 1 === x) return true; return false; }; t.choices.forEach(c => assert.strictEqual(ok(Number(c.value)), c.value === t.solution, c.value)); }
  if (t.kind === 'drei') assert.strictEqual(t.solution + t.solution + 1 + t.solution + 2, v.z);
  if (t.kind === 'gauss') { let s = 0; for (let i = 1; i <= v.n; i++) s += i; assert.strictEqual(t.solution, s); }
  return t.kind;
};
const COMP = { fortsetzen: 'muster', regel: 'regel', stoerer: 'muster', wenn: 'regel', erfinden: 'regel', kette: 'ketten', zug: 'ketten', forscher: 'forschen', summen: 'forschen' };
const LIMIT = { summen: 0.4, fortsetzen: 0.45, regel: 0.4, stoerer: 0.4, wenn: 0.45, erfinden: 0.4, zug: 0.45 };      // wenige Klassen (Rechenart × Richtung des Ergebnisses)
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
      const r = new LA.engine.Round({ appId: 'd3', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});




test('Abnahme D3: Muster aus Regeln, Lückensätze stimmen mit dem Muster überein', () => {
  const rng = LA.rng.mulberry32(6);
  for (const level of [1, 2, 3]) for (const kind of ['const', 'one', 'both']) for (let i = 0; i < 1500; i++) {
    const R = A.rule(level, 'S', rng, kind), t = okRule(R, level); okSentence(A.sentence(R), t);
    if (kind === 'const') assert.ok(t.every(x => x.r === t[0].r) && R.da !== 0, 'Konstanz: Ergebnis bleibt gleich, die Zahlen ändern sich');
    if (kind === 'one') assert.ok((R.da === 0) !== (R.db === 0)); if (kind === 'both') assert.ok(R.da && R.db && A.dr(R) !== 0);
  }
  assert.strictEqual(A.sentence({ op: '+', a0: 12, b0: 30, da: 2, db: -2, n: 5 }), 'Die erste Zahl wird immer um 2 größer. Die zweite Zahl wird immer um 2 kleiner. Das Ergebnis bleibt gleich.');
  assert.strictEqual(A.sentence({ op: '-', a0: 50, b0: 10, da: 0, db: 5, n: 5 }), 'Die erste Zahl bleibt gleich. Die zweite Zahl wird immer um 5 größer. Das Ergebnis wird immer um 5 kleiner.');
});

test('Code zum Weitergeben: EP-P-12-5-2-m1', () => {
  const rng = LA.rng.mulberry32(4);
  for (let i = 0; i < 2000; i++) { const R = A.rule(rng.int(1, 3), 'S', rng), code = A.encode(R); assert.ok(/^EP-[PM](-m?\d+){4}$/.test(code), code); assert.deepStrictEqual(A.decode(code), R); assert.deepStrictEqual(A.decode(' ' + code.toLowerCase() + ' '), R); }
  assert.deepStrictEqual([A.encode({ op: '+', a0: 12, b0: 5, da: 2, db: -1, n: 5 }), A.decode('EP-P-12-5-2-m1'), A.decode('EP-M-50-10-0-5').op, A.decode('EP-P-12-5-0-0'), A.decode('EP-P-3-5-m2-0'), A.decode('RD-3-x-x-8-x-7'), A.decode('')], ['EP-P-12-5-2-m1', { op: '+', a0: 12, b0: 5, da: 2, db: -1, n: 5 }, '-', null, null, null, null]);
  assert.deepStrictEqual([A.chain(3, 4, 4), A.chain(2, 5, 5)], [[3, 4, 7, 11], [2, 5, 7, 12, 19]]);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['RECHENFEHLER', 'MUSTER_NICHT_FORTGESETZT', 'REGEL_RICHTUNG', 'REGEL_ERGEBNIS', 'ZUG_VORWAERTS', 'KETTE_ZIEL'].includes(c));
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(2, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['anzahl', 'finde', 'max', 'schritt', 'warum']);
});

console.log(n + ' Tests bestanden (d3_entdeckerpaeckchen).');
