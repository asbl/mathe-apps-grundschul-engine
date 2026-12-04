/* Generator- und Prüffunktions-Tests für A5 Zahlenstrahl (T13.1, T13.2): node apps/a5_zahlenstrahl/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/numberline.js', 'components/zahlbilder.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, NL = LA.NumberLine, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const zr = id => manifest.levels.find(l => l.id === id).zr;
const inRange = (x, max, min) => assert.ok(Number.isInteger(x) && x >= (min == null ? 0 : min) && x <= max, `Zahl ${x} außerhalb ${min == null ? 0 : min}…${max}`);
/* unabhängige Angaben zum Strahl je Stufe: [kleinste Zahl, größte Zahl, Strichabstand, beschriftete Zahlen im Abstand] */
const LINE = { 1: [0, 10, 1, 5], 2: [0, 20, 1, 5], 3: [0, 100, 1, 10], 4: [0, 100, 1, 50], 5: [0, 1000, 10, 100], 8: [0, 10000, 100, 1000], 9: [0, 100000, 1000, 10000], 10: [0, 1000000, 10000, 100000] };
const lineOf = (level, d) => (level === 6 ? [d.cfg.min, d.cfg.min + 20, 1, 10] : level === 11 ? [d.cfg.min, d.cfg.min + 20 * d.step, d.step, 10 * d.step] : LINE[level]);

function onLine(t, level) {
  const d = t.data, [lo, hi, u, lab] = lineOf(level, d);
  assert.deepStrictEqual([d.cfg.min, d.cfg.max, d.cfg.unit], [lo, hi, u], 'Strahl passt zur Stufe');
  if (level === 6) { assert.strictEqual(lo % 10, 0); inRange(lo, 980, 100); }
  if (level === 11) { assert.ok([1, 10, 100, 1000, 10000].includes(d.step)); assert.ok(lo > 0 && lo % (10 * d.step) === 0 && hi <= 1000000, 'Ausschnitt ohne Nullpunkt, höchstens bis 1 000 000'); }
  if (level >= 8 && level <= 11) {                       // Fehlercodes große Zahlen (unabhängig nachgerechnet)
    const mod = t.answerType === 'number' ? (a => M.ablesen.check(t, a)) : (a => M.setzen.check(t, { pos: a }));
    assert.strictEqual(mod(d.n + u).errorCode, 'Z±1');
    const sn = String(d.n), zi = sn.indexOf('0', 1);
    if (zi > 0) assert.strictEqual(mod(Number(sn.slice(0, zi) + sn.slice(zi + 1))).errorCode, 'STELLE_FEHLT', 'Null-Stelle vergessen: ' + sn);
    if (t.answerType !== 'number') { assert.ok(mod(d.n + u / 2).ok, 'Toleranz: halbe Schrittweite'); assert.ok(!mod(d.n + u).ok); }
    for (const x of [d.vars.n, d.vars.base]) if (Number(LA.unfmt(x)) >= 10000) assert.ok(/\u202F/.test(x), 'Q1: große Zahl mit schmalem Leerzeichen');
  }
  inRange(d.n, hi - u, lo + u); assert.strictEqual(d.n % u, 0, 'Zahl liegt auf einem Strich');
  assert.ok(d.n % lab !== 0, 'Zahl ist am Strahl nicht beschriftet');
  assert.strictEqual(d.base, d.n - d.n % lab); assert.strictEqual(d.base + d.rest, d.n);
  const hops = LA.app.hopsTo(d.base, d.n, u);
  assert.strictEqual(hops.length ? hops[hops.length - 1][1] : d.base, d.n, 'Sprünge der Hilfe enden auf der Zahl');
  hops.forEach((h, i) => { assert.ok(h[1] > h[0] && (h[1] - h[0]) % u === 0); if (i) assert.strictEqual(h[0], hops[i - 1][1]); });
  return hi <= 20 ? d.n : level === 11 ? 's' + d.step + (d.n / u) % 3 : (d.n / u) % 7;
}
const VERIFY = {
  ablesen(t, level) { assert.strictEqual(t.solution, t.data.n); return onLine(t, level); },
  setzen(t, level) {
    if (level === 12) { const d = t.data; inRange(d.n, 10, 1); assert.ok(d.pic && d.cfg.mode === 'row' && d.cfg.max === 10 && d.cfg.labels === 'major', 'Zahlenreihe bis 10, alle Zahlen beschriftet'); assert.strictEqual(t.solution, d.n); return d.n; }
    assert.strictEqual(t.solution, t.data.n); assert.ok(!M.setzen.check(t, { pos: null }).ok, 'ohne gesetztes Kärtchen nicht richtig'); return onLine(t, level); },
  nachbarn(t, level) {
    const d = t.data, max = zr(level); inRange(d.n, max - 1, 1);
    const step = t.kind === 'zahl' ? 1 : t.kind === 'zehner' ? 10 : 100;
    const lo = step === 1 ? d.n - 1 : Math.floor(d.n / step) * step, hi = step === 1 ? d.n + 1 : lo + step;
    assert.deepStrictEqual(t.solution, [[lo, hi]]); assert.ok(lo < d.n && d.n < hi && lo >= 0 && hi <= max);
    if (level <= 3) assert.notStrictEqual(t.kind, 'hunderter');
    return t.kind + (t.kind === 'hunderter' ? Math.floor(d.n / 10) % 5 : d.n % 5);
  },
  nachbarng(t, level) {
    const d = t.data, max = zr(level), step = { tausender: 1000, zehntausender: 10000, hunderttausender: 100000 }[t.kind];
    inRange(d.n, max - 1, step + 1); assert.ok(d.n % step !== 0);
    const lo = Math.floor(d.n / step) * step; assert.deepStrictEqual(t.solution, [[lo, lo + step]]);
    if (level === 8) assert.strictEqual(t.kind, 'tausender'); if (level === 9) assert.notStrictEqual(t.kind, 'hunderttausender');
    assert.strictEqual(M.nachbarng.check(t, [[lo + step, lo]]).errorCode, 'NACHBAR_RICHTUNG');
    if (step > 1000) { const s2 = step / 10, l2 = Math.floor(d.n / s2) * s2; if (l2 !== lo && l2 < d.n) assert.strictEqual(M.nachbarng.check(t, [[l2, l2 + s2]]).errorCode, 'SKALA_GROSS'); }
    if (lo > 0) assert.strictEqual(M.nachbarng.check(t, [[lo / 10, lo + step]]).errorCode, 'STELLE_FEHLT');
    return t.kind + (Math.floor(d.n / step) % 5);      // nach dem unteren Nachbarn
  },
  ordnen(t, level) {
    const d = t.data, [lo, hi, u] = level === 12 ? [1, 10, 1] : LINE[level], k = d.vals.length;
    if (level === 12) { assert.ok(d.pic && (k === 3 || k === 4), 'drei oder vier Bildkarten'); const s = t.solution; for (let i = 1; i < k; i++) assert.ok(s[i] - s[i - 1] >= 2, 'Bildkarten überlappen nicht'); }
    else assert.strictEqual(k, 5);
    assert.strictEqual(new Set(d.vals).size, k);
    for (const v of d.vals) { inRange(v, hi, lo); assert.strictEqual(v % u, 0); }
    assert.deepStrictEqual(t.solution, d.vals.slice().sort((x, y) => x - y));
    const s = t.solution; for (let i = 1; i < k; i++) assert.ok((s[i] - s[i - 1]) / (hi - lo) >= 0.065, 'Kärtchen liegen weit genug auseinander');
    return s.reduce((p, q) => p + q, 0) / u % 7;                 // Klasse: Kartensatz (Summe), nicht die kleinste Zahl
  },
  schritte(t, level, lp) {
    const d = t.data, [lo, hi] = LINE[level];
    assert.strictEqual(d.seq.length, 5);
    for (let i = 1; i < 5; i++) assert.strictEqual(d.seq[i] - d.seq[i - 1], d.dir * d.step, 'gleiche Schritte');
    for (const v of d.seq) inRange(v, hi, lo);
    assert.ok({ 1: [2], 2: [2], 3: [5, 10], 5: [50, 100] }[level].includes(d.step));
    assert.deepStrictEqual(t.solution, [d.seq.slice(2)]); assert.strictEqual(t.kind, d.dir > 0 ? 'vor' : 'rueck');
    return d.step + t.kind + (d.seq[0] % 3);
  },
  springen(t, level, lp) {
    const d = t.data, max = zr(level);
    inRange(d.a, max, 1); inRange(d.b, max, 1);
    const want = d.op === '+' ? d.a + d.b : d.a - d.b; assert.strictEqual(d.s, want); inRange(want, max, 0); assert.strictEqual(t.solution, want);
    if (level === 5) assert.ok(d.a % 10 === 0 && d.b % 10 === 0, 'bis 1000: Zehnerzahlen');
    let cur = d.a;
    for (const [x, y] of d.parts) { assert.strictEqual(x, cur); assert.ok(d.op === '+' ? y > x : y < x); inRange(y, max, 0); cur = y; }
    assert.strictEqual(cur, want, 'Teilsprünge enden am Ergebnis'); assert.ok(d.parts.length >= 1 && d.parts.length <= 3);
    assert.strictEqual(d.p3, lp === 'Fuchs'); assert.strictEqual(t.answerType, d.p3 ? 'number' : 'component');
    if (!d.p3) { assert.ok(M.springen.check(t, { jumps: [{ from: d.a, to: want }] }).ok, 'ein direkter Sprung zählt auch'); assert.ok(!M.springen.check(t, { jumps: [] }).ok); }
    return d.op + (want / d.u % 5);
  },
  schaetzen(t, level, lp) {
    const d = t.data; assert.ok(d.R === 100 || d.R === 1000); if (lp === 'F') assert.strictEqual(d.R, 100);
    inRange(d.n, d.R * 0.95, d.R * 0.05);
    assert.ok(M.schaetzen.check(t, { pos: 0 }).ok, 'Schätzen wird nicht als falsch gewertet'); assert.ok(!M.schaetzen.check(t, { pos: null }).ok);
    return d.R + ':' + (d.n % 6);
  },
  raetsel(t, level) {
    const d = t.data, step = level === 5 ? 10 : 1, max = level === 3 ? 100 : 1000;
    inRange(d.n, max, 1);
    const all = []; for (let x = 0; x <= max; x += step) if (d.clues.every(c => LA.app.fits(x, c))) all.push(x);
    assert.deepStrictEqual(all, [d.n], 'Rätsel hat genau eine Lösung: ' + d.texts.join(' '));
    assert.ok(d.clues.length >= 2 && d.clues.length <= 4); assert.strictEqual(d.texts.length, d.clues.length);
    assert.ok(d.cfg.min <= d.A && d.cfg.max >= d.B, 'der Strahl zeigt den gesuchten Bereich');
    return d.n % 7;
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    assert.ok([2, 5, 10, 20, 25, 50, 100].includes(d.d)); inRange(d.cfg.max, 1000, 0); inRange(d.p, 1000, 0);
    assert.strictEqual(d.q - d.p, d.m * d.d); assert.ok(d.m >= 2, 'die Schrittgröße ist nicht direkt ablesbar');
    assert.strictEqual((d.cfg.max - d.cfg.min) % d.d, 0); assert.deepStrictEqual(d.cfg.labels, [d.p, d.q]);
    if (k === 'pfeil') { assert.strictEqual(t.solution, d.cfg.min + d.k * d.d); assert.ok(t.solution !== d.p && t.solution !== d.q); }
    if (k === 'schritt') assert.strictEqual(t.solution, (d.q - d.p) / d.m);
    if (k === 'warum') { assert.notStrictEqual(d.d, 10, '„immer 10“ darf nicht stimmen'); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3); assert.strictEqual(t.solution, 'a'); }
    if (k === 'finde') { assert.deepStrictEqual(t.solution, d.nums.filter(x => (x - d.cfg.min) % d.d === 0 && x >= d.cfg.min && x <= d.cfg.max)); assert.ok(t.solution.length === 4 && d.nums.length === 7); }
    if (k === 'mitte') { assert.strictEqual(t.solution * 2, d.p + d.q); assert.deepStrictEqual([d.p, d.q], [d.cfg.min, d.cfg.max]); }
    return k;
  }
};
const COMP = { nachbarng: 'nachbarn', ablesen: 'lage', setzen: 'lage', nachbarn: 'nachbarn', ordnen: 'nachbarn', schritte: 'schritte', springen: 'schritte', schaetzen: 'schaetzen', raetsel: 'schaetzen', forscher: 'forschen' };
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
        assert.strictEqual(t.meta.competence, COMP[meta.id]); assert.strictEqual(t.wide, true);
        const sol = mode.solve(t), r = mode.check(t, sol);
        assert.ok(r.ok, 'check lehnt die Musterlösung ab: ' + t.key);
        const texts = [t.prompt, mode.label(t), r.praise || mode.praise(t)].concat(t.hints.map(h => h.text), (t.choices || []).map(c => c.label), (t.data.texts || []));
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
    if (!meta.profiles.includes(lp)) continue;
    for (let seed = 1; seed <= 100; seed++) {
      const r = new LA.engine.Round({ appId: 'a5', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, prev = null, i = 0;
      while ((t = r.next())) {
        if (!t.rep && prev && t.swapKey) assert.notStrictEqual(prev.key, t.swapKey, 'Tauschaufgabe direkt hintereinander');
        keys.push(t.key); prev = t;
        if (!t.rep && i++ % 4 === 1) r.help();
        r.submit(M[meta.id].solve(t));
      }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});

test('Nachbarn: beide Formen in jedem Lernweg, Lernweg F mit Hilfe am Strahl', () => {
  for (const lp of ['F', 'S', 'Fuchs']) for (const level of [2, 3, 5]) {
    const rng = LA.rng.mulberry32(7), kinds = new Set(), helps = new Set();
    for (let i = 0; i < 300; i++) { const t = M.nachbarn.generate(level, lp, rng); kinds.add(t.kind); helps.add(t.kind + ':' + t.data.help); }
    assert.ok(kinds.has('zahl') && kinds.has('zehner'), lp + ' Stufe ' + level + ': Nachbarzahlen und Nachbarzehner');
    if (level === 5) assert.ok(kinds.has('hunderter'));
    if (lp === 'F') {
      assert.ok(helps.has('zehner:flags'), 'F: Fragezeichen an den Nachbarzehnern');
      assert.ok(helps.has('zahl:gap'), 'F: Nachbarzahlen fehlen in der Beschriftung');
      const rng2 = LA.rng.mulberry32(11);
      for (let i = 0; i < 200; i++) {
        const t = M.nachbarn.generate(level, lp, rng2), c = t.data.cfg;
        assert.ok(c.min <= t.data.lo && t.data.hi <= c.max, 'Ausschnitt enthält beide Nachbarn');
        if (t.kind === 'zahl') assert.ok(!c.labels.includes(t.data.lo) && !c.labels.includes(t.data.hi) && c.labels.includes(t.data.n), 'nur die Nachbarn fehlen');
        if (level > 2) assert.strictEqual((c.max - c.min) / c.unit, 20, '20 Schritte, gut lesbar');
        assert.ok(c.labels.includes(t.data.n) && (t.data.n - c.min) % c.unit === 0, 'die Zahl steht beschriftet am Strich');
        if (t.kind !== 'zahl') assert.ok(c.labels.includes(t.data.lo) && c.labels.includes(t.data.hi), 'Nachbarzehner unter den Fragezeichen beschriftet');
      }
    } else assert.ok([...helps].every(x => x.endsWith(':null')), lp + ': ohne zusätzliche Hilfe');
  }
});

test('Prüffunktionen: Fehlertypen', () => {
  const find = (mode, level, lp, pred) => { const rng = LA.rng.mulberry32(99); for (let i = 0; i < 400000; i++) { const t = M[mode].generate(level, lp, rng); if (pred(t)) return t; } throw new Error('nicht erzeugbar: ' + mode); };
  const code = r => (r.ok ? true : r.errorCode || null);
  // Ablesen: Skalenwert falsch gedeutet (jeder Strich = 1 statt 10)
  let t = find('ablesen', 5, 'S', x => x.data.n === 340);
  assert.deepStrictEqual([340, 304, 350, 330, 520].map(a => code(M.ablesen.check(t, a))), [true, 'SKALA', 'Z±1', 'Z±1', null]);
  t = find('ablesen', 4, 'S', x => x.data.n === 70);
  assert.deepStrictEqual([70, 52, 71, 60].map(a => code(M.ablesen.check(t, a))), [true, 'SKALA', 'Z±1', null]);
  t = find('ablesen', 3, 'S', x => x.data.n === 47);
  assert.deepStrictEqual([47, 46, 48, 74].map(a => code(M.ablesen.check(t, a))), [true, 'Z±1', 'Z±1', null]);
  // Setzen
  t = find('setzen', 5, 'S', x => x.data.n === 340);
  assert.deepStrictEqual([340, 350, 700].map(p => code(M.setzen.check(t, { pos: p }))), [true, 'Z±1', 'SKALA']);
  t = find('setzen', 4, 'S', x => x.data.n === 52);
  assert.strictEqual(code(M.setzen.check(t, { pos: 70 })), 'SKALA', '52 auf den zweiten langen Strich nach 50 gesetzt');
  // Nachbarn
  t = find('nachbarn', 3, 'S', x => x.kind === 'zehner' && x.data.n === 47);
  assert.deepStrictEqual([[40, 50], [50, 40], [46, 48], [4, 5], [50, 60], [30, 50]].map(x => code(M.nachbarn.check(t, [x]))), [true, 'NACHBAR_RICHTUNG', 'SKALA', 'SKALA', 'GROESSER_KLEINER', null]);
  t = find('nachbarn', 2, 'S', x => x.kind === 'zahl' && x.data.n === 13);
  assert.deepStrictEqual([[12, 14], [14, 12], [12, 15], [11, 14]].map(x => code(M.nachbarn.check(t, [x]))), [true, 'NACHBAR_RICHTUNG', 'Z±1', 'Z±1']);
  t = find('nachbarn', 5, 'S', x => x.kind === 'hunderter' && x.data.n > 340 && x.data.n < 350);
  assert.deepStrictEqual([[300, 400], [340, 350]].map(x => code(M.nachbarn.check(t, [x]))), [true, null]);
  t = find('nachbarn', 2, 'F', x => x.kind === 'zehner' && x.data.n === 14);
  assert.deepStrictEqual([[10, 20], [13, 15], [20, 10]].map(x => code(M.nachbarn.check(t, [x]))), [true, 'SKALA', 'NACHBAR_RICHTUNG']);
  // Ordnen
  t = find('ordnen', 3, 'S', () => true);
  const v = t.data.vals, marks = f => ({ marks: Object.fromEntries(v.map((x, i) => ['c' + i, f(x, i)])) }), sorted = t.solution;
  assert.strictEqual(code(M.ordnen.check(t, marks(x => x))), true);
  assert.strictEqual(code(M.ordnen.check(t, marks(x => sorted[4 - sorted.indexOf(x)]))), 'GROESSER_KLEINER', 'Reihenfolge umgekehrt');
  assert.strictEqual(code(M.ordnen.check(t, marks((x, i) => (i === 0 ? x + 1 : x)))), 'Z±1');
  assert.strictEqual(code(M.ordnen.check(t, { marks: { c0: v[0] } })), null, 'nicht alle Kärtchen gesetzt');
  // Schritte
  t = find('schritte', 3, 'S', x => x.data.step === 10 && x.data.dir === 1 && x.data.seq[0] === 20);
  assert.deepStrictEqual([[40, 50, 60], [20, 10, 0], [31, 41, 51], [130, 140, 150], [41, 50, 60], [40, 50, 70]].map(x => code(M.schritte.check(t, [x]))), [true, 'NACHBAR_RICHTUNG', 'SKALA', 'SKALA', 'Z±1', null]);
  // Springen
  t = find('springen', 3, 'S', x => x.key === 'sp47+30');
  const J = (...p) => ({ jumps: p.map(x => ({ from: x[0], to: x[1] })) });
  assert.strictEqual(M.springen.check(t, J([47, 77])).praise, 'Richtig. 47 + 30 = 77. Du bist mit einem Sprung angekommen.');
  assert.ok(M.springen.check(t, J([47, 57], [57, 67], [67, 77])).praise.includes('mit 3 Sprüngen'), 'jeder richtige Weg zählt');
  assert.deepStrictEqual([J([47, 17]), J([47, 50]), J([47, 78]), J([40, 70]), J([47, 57], [60, 80]), J([47, 60])].map(x => code(M.springen.check(t, x))), ['GROESSER_KLEINER', 'SKALA', 'Z±1', null, null, null]);
  t = find('springen', 3, 'Fuchs', x => x.data.op === '−');
  assert.deepStrictEqual([code(M.springen.check(t, t.solution)), code(M.springen.check(t, t.data.a + t.data.b))], [true, 'GROESSER_KLEINER']);
  // Schätzen: Rückmeldung nennt die Abweichung, nie „falsch“
  t = find('schaetzen', 7, 'F', x => x.data.n === 70);
  assert.deepStrictEqual([70, 72, 78, 30].map(p => M.schaetzen.check(t, { pos: p }).praise), ['Genau getroffen!', 'Fast genau! Nur 2 daneben.', 'Gut geschätzt. Du warst 8 daneben.', 'Du warst 40 daneben. Schau: Hier liegt 70.']);
  // Rätsel
  t = find('raetsel', 6, 'S', x => x.data.clues.some(c => c.t === 'gt'));
  const gt = t.data.clues.find(c => c.t === 'gt');
  assert.deepStrictEqual([code(M.raetsel.check(t, t.solution)), code(M.raetsel.check(t, gt.x)), code(M.raetsel.check(t, t.data.A - 5))], [true, 'GROESSER_KLEINER', 'GROESSER_KLEINER']);
  // Forscher
  t = find('forscher', 6, 'Fuchs', x => x.kind === 'schritt' && x.data.d === 20 && x.data.m === 3);
  assert.deepStrictEqual([20, 60, 10, 21, 30].map(a => code(M.forscher.check(t, a))), [true, 'SKALA', 'SKALA', 'Z±1', null]);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['NACHBAR_RICHTUNG', 'SKALA', 'Z±1', 'GROESSER_KLEINER', 'SKALA_GROSS', 'STELLE_FEHLT'].includes(c));
});

test('Zahlenstrahl: Striche, Einrasten, Sprünge', () => {
  assert.strictEqual(NL.unitFor(100), 1); assert.strictEqual(NL.unitFor(1000), 10); assert.strictEqual(NL.unitFor(20), 1); assert.strictEqual(NL.unitFor(110), 1); assert.strictEqual(NL.unitFor(111), 10);
  const t100 = NL.ticks(0, 100, 1);
  assert.strictEqual(t100.length, 101);
  assert.deepStrictEqual([0, 5, 7, 10, 50].map(x => t100[x].kind), ['major', 'mid', 'minor', 'major', 'major'], 'lange Striche an Zehnern, mittellange an Fünfern');
  const t1000 = NL.ticks(0, 1000, 10);
  assert.deepStrictEqual([0, 5, 3, 10].map(x => t1000[x].kind), ['major', 'mid', 'minor', 'major'], 'bis 1000: lange Striche an Hundertern, mittellange an Fünfzigern');
  assert.deepStrictEqual(NL.ticks(340, 360, 1).filter(x => x.kind === 'major').map(x => x.v), [340, 350, 360]);
  assert.deepStrictEqual(NL.plainTicks(200, 300, 20).map(x => x.v), [200, 220, 240, 260, 280, 300]);
  assert.deepStrictEqual([NL.snap(47.4, 1, 0, 100), NL.snap(344, 10, 0, 1000), NL.snap(-3, 1, 0, 100), NL.snap(1007, 10, 0, 1000)], [47, 340, 0, 1000]);
  assert.deepStrictEqual(NL.path([{ from: 47, to: 77 }, { from: 77, to: 82 }]), { start: 47, end: 82, sum: 35, chained: true });
  assert.strictEqual(NL.path([{ from: 47, to: 77 }, { from: 70, to: 82 }]).chained, false);
  assert.deepStrictEqual([NL.jumpLabel({ from: 47, to: 77 }), NL.jumpLabel({ from: 72, to: 68 })], ['+30', '−4']);
  assert.deepStrictEqual(LA.app.hopsTo(300, 380, 10), [[300, 350], [350, 360], [360, 370], [370, 380]]);
  assert.deepStrictEqual(LA.app.hopsTo(50, 77, 1).map(h => h[1] - h[0]), [10, 10, 5, 1, 1]);
});

test('W-A5 Stufe 12 (s0): Bildkarten bis 10 – erste Stufe, vorgelesen, nur bei Setzen und Ordnen', () => {
  const lv = LA.engine.orderedLevels(manifest);
  assert.strictEqual(lv[0].id, 12); assert.strictEqual(lv[0].vorlesen, true);
  assert.deepStrictEqual(manifest.modes.filter(m => m.levels.includes(12)).map(m => m.id), ['setzen', 'ordnen']);
  const rng = LA.rng.mulberry32(8), seen = new Set();
  for (let i = 0; i < 3000; i++) seen.add(M.setzen.generate(12, 'F', rng).data.n);
  assert.deepStrictEqual([...seen].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 'alle Zahlen 1 bis 10 kommen vor');
});

console.log(n + ' Tests bestanden (a5_zahlenstrahl).');
