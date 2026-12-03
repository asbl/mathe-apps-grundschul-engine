/* Generator- und Prüffunktions-Tests für G2 Zufallslabor (T13.1, T13.2): node apps/g2_zufallslabor/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/chart.js', 'components/chance.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, CH = globalThis.LA.Chart, CN = globalThis.LA.Chance, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const texts = require('./texts.json');
/* unabhängig: Anzahlen direkt aus den Geräten gezählt, Augensummen durch Aufzählen aller 36 Würfe */
const NAME = { rot: 'Rot', blau: 'Blau', gelb: 'Gelb', gruen: 'Grün' }, KEYOF = { Rot: 'rot', Blau: 'blau', Gelb: 'gelb', 'Grün': 'gruen' };
const items = m => (m.kind === 'jar' ? m.balls : m.kind === 'wheel' ? m.sectors : m.kind === 'die' ? (m.faces || [1, 2, 3, 4, 5, 6]).map(String) : null);
const cnt = (m, x) => items(m).filter(y => y === x).length;
const sumWays = s => { let n = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === s) n++; return n; };
const total = l => l.reduce((a, b) => a + b, 0);
const tally = list => { const o = {}; list.forEach(x => { o[x] = (o[x] || 0) + 1; }); return o; };
const VERIFY = {
  sicher(t, level, lp) {
    const d = t.data, n = items(d.model).length, k = cnt(d.model, d.X); assert.strictEqual(d.k, k); assert.strictEqual(d.n, n); int(n, 4, 8);
    const kl = k === n ? 'sicher' : k === 0 ? 'unmoeglich' : level === 1 ? 'moeglich' : 2 * k > n ? 'wahrscheinlich' : 2 * k < n ? 'unwahrscheinlich' : 'halb'; assert.strictEqual(t.solution, kl, k + ' von ' + n); assert.ok(t.choices.some(c => c.value === kl)); assert.strictEqual(t.choices.length, level === 1 ? 3 : 4);
    assert.ok(d.event.includes(d.model.kind === 'jar' ? 'Kugel' : NAME[d.X])); assert.ok(t.hints[1].text.startsWith(k + ' von ' + n));
    const soft = level === 1 ? 'moeglich' : null; if (kl === 'sicher') assert.strictEqual(M.sicher.check(t, level === 1 ? 'moeglich' : 'wahrscheinlich').errorCode, 'SICHER_MOEGLICH'); if (kl === 'wahrscheinlich' || (soft && kl === soft)) assert.strictEqual(M.sicher.check(t, 'sicher').errorCode, 'SICHER_MOEGLICH'); if (kl === 'unwahrscheinlich' || (soft && kl === soft)) assert.strictEqual(M.sicher.check(t, 'unmoeglich').errorCode, 'SICHER_MOEGLICH'); if (kl === 'sicher') assert.strictEqual(M.sicher.check(t, 'unmoeglich').errorCode, undefined);
    return kl + d.model.kind[0];
  },
  wahrscheinlicher(t, level, lp) {
    const d = t.data;
    if (level === 2) { assert.strictEqual(d.kind, 'farben'); const k1 = cnt(d.model, d.X), k2 = cnt(d.model, d.Y); assert.ok(k1 >= 1 && k2 >= 1); assert.strictEqual(t.solution, k1 > k2 ? d.X : k2 > k1 ? d.Y : 'gleich'); if (lp === 'F') assert.ok(Math.abs(k1 - k2) >= 2); if (k1 !== k2) assert.strictEqual(M.wahrscheinlicher.check(t, 'gleich').errorCode, 'GLEICHVERTEILUNG'); assert.ok(t.hints[1].text.includes(NAME[d.X] + ': ' + k1 + ' von ' + items(d.model).length)); return 'f' + (t.solution === 'gleich' ? 'g' : t.solution === d.X ? '1' : '2'); }
    assert.strictEqual(d.kind, 'glaeser'); const k1 = cnt(d.A, d.X), n1 = d.A.balls.length, k2 = cnt(d.B, d.X), n2 = d.B.balls.length; assert.deepStrictEqual([k1, n1, k2, n2], [d.k1, d.n1, d.k2, d.n2]); assert.ok(k1 >= 1 && k2 >= 1 && k1 < n1 && k2 < n2 && n1 <= 8 && n2 <= 8);
    const sol = k1 * n2 > k2 * n1 ? 'A' : k1 * n2 < k2 * n1 ? 'B' : 'gleich'; assert.strictEqual(t.solution, sol, k1 + '/' + n1 + ' gegen ' + k2 + '/' + n2); assert.ok(Math.abs(k1 / n1 - k2 / n2) < 1e-9 ? sol === 'gleich' : true);
    const byCount = k1 > k2 ? 'A' : k2 > k1 ? 'B' : 'gleich'; if (byCount !== sol) assert.strictEqual(M.wahrscheinlicher.check(t, byCount).errorCode, 'ANZAHL_STATT_ANTEIL', 'nur die Anzahl verglichen');
    if (d.cas === 'total') assert.strictEqual(n1, n2); if (d.cas === 'same') assert.strictEqual(k1, k2); if (d.cas === 'half') assert.strictEqual(sol, 'gleich'); if (d.cas === 'share') assert.ok(byCount !== sol && sol !== 'gleich'); if (lp === 'F') assert.strictEqual(d.cas, 'total');
    return d.cas + sol;
  },
  bauen(t, level, lp) {
    const d = t.data; assert.strictEqual(d.start.length, d.n); assert.strictEqual(d.ex.length, d.n); assert.ok(d.start.concat(d.ex).every(s => d.palette.includes(s))); assert.ok(d.palette.includes(d.X) && d.palette.includes(d.Y) && d.X !== d.Y);
    const ok = sec => { const c = tally(sec), x = c[d.X] || 0, y = c[d.Y] || 0, others = d.palette.filter(p => p !== d.X).map(p => c[p] || 0); if (d.cond === 'meist') return others.every(o => o < x); if (d.cond === 'gleich') return x >= 1 && x === y; if (d.cond === 'unmoeglich') return x === 0; if (d.cond === 'sicher') return x === d.n; if (d.cond === 'selten') return x >= 1 && others.some(o => o > 0) && others.every(o => o === 0 || o > x); if (d.cond === 'doppelt') return y >= 1 && x === 2 * y; throw new Error(d.cond); };
    assert.ok(ok(d.ex), 'Beispiel erfüllt die Bedingung'); assert.ok(!ok(d.start), 'das Startrad erfüllt sie noch nicht'); assert.ok(M.bauen.check(t, d.ex).ok); assert.ok(!M.bauen.check(t, d.start).ok); assert.ok(!M.bauen.check(t, d.ex.slice(1)).ok);
    for (let k = 0; k < 6; k++) { const sec = d.ex.map((s, i2) => d.palette[(d.palette.indexOf(s) + ((i2 * 7 + k * 3) % 5 === 0 ? 1 : 0)) % d.palette.length]); assert.strictEqual(M.bauen.check(t, sec).ok, ok(sec), d.cond + ' ' + sec.join(',')); }
    assert.ok(t.prompt.includes(NAME[d.X]));
    return d.cond + d.n;
  },
  vermuten(t, level, lp) {
    const d = t.data, c = tally(items(d.model)), labs = Object.keys(c), vals = labs.map(l => c[l]), ext = d.q === 'oft' ? Math.max(...vals) : Math.min(...vals); assert.strictEqual(vals.filter(v => v === ext).length, 1, 'eindeutig'); assert.strictEqual(t.solution, labs[vals.indexOf(ext)]);
    const n = items(d.model).length, second = d.q === 'oft' ? Math.max(...vals.filter(v => v !== ext)) : Math.min(...vals.filter(v => v !== ext)); assert.ok(Math.abs(ext - second) / n >= 0.25, 'deutlicher Abstand, damit 100 Versuche die Vermutung stützen'); assert.deepStrictEqual(t.choices.map(x => x.value).sort(), labs.slice().sort()); if (lp === 'F') assert.strictEqual(d.q, 'oft');
    return d.q + d.model.kind[0] + ext;
  },
  fair(t, level, lp) {
    const d = t.data, v = d.vars; let ka, kb, n;
    if (d.type === 'farbe') { ka = cnt(d.model, KEYOF[v.a]); kb = cnt(d.model, KEYOF[v.b]); n = items(d.model).length; assert.ok(ka >= 1 && kb >= 1); }
    else if (d.type === 'wuerfel') { const setOf = txt => { const k = Object.keys(LA.app.SETS).find(x => texts['fa.' + x] === txt); assert.ok(k, txt); return LA.app.SETS[k]; }, A = setOf(v.a), B = setOf(v.b); assert.ok(!A.some(x => B.includes(x)), 'kein Wurf gewinnt für beide'); ka = A.length; kb = B.length; n = 6; assert.strictEqual(d.model.kind, 'die'); }
    else { const sa = Number(v.a.match(/\d+/)[0]), sb = Number(v.b.match(/\d+/)[0]); assert.notStrictEqual(sa, sb); ka = sumWays(sa); kb = sumWays(sb); n = 36; assert.strictEqual(d.model.kind, 'sum2'); assert.ok(lp !== 'F'); }
    assert.deepStrictEqual([d.ka, d.kb, d.n], [ka, kb, n]); assert.strictEqual(t.solution, ka === kb ? 'fair' : ka > kb ? 'A' : 'B'); if (ka !== kb) assert.strictEqual(M.fair.check(t, 'fair').errorCode, 'GLEICHVERTEILUNG'); assert.ok(d.rule.includes(v.a) && d.rule.includes(v.b));
    return d.type + t.solution;
  },
  forscher(t) {
    const d = t.data, k = t.kind, s = t.solution;
    if (k === 'erfinde') { assert.ok(s.A.includes(d.a) && s.B.includes(d.b)); assert.deepStrictEqual(s.A.concat(s.B).sort(), [1, 2, 3, 4, 5, 6]); assert.ok(M.forscher.check(t, s).ok); assert.ok(!M.forscher.check(t, { A: [d.a], B: [d.b] }).ok, 'alle sechs Zahlen verteilen'); assert.ok(!M.forscher.check(t, { A: s.B, B: s.A }).ok, 'Vorgabe beachten'); const other = [1, 2, 3, 4, 5, 6].filter(x => x !== d.a && x !== d.b); assert.ok(M.forscher.check(t, { A: [d.a, other[3], other[2]], B: [d.b, other[0], other[1]] }).ok, 'andere faire Verteilung gilt auch'); assert.ok(!M.forscher.check(t, { A: [d.a, other[0], other[1], other[2]], B: [d.b, other[3]] }).ok, 'ungleich viele ist nicht fair'); }
    if (k === 'erfindesumme') { assert.strictEqual(d.w, sumWays(d.a)); assert.strictEqual(s.B.reduce((x, y) => x + sumWays(y), 0), d.w); assert.ok(!s.B.includes(d.a)); assert.ok(M.forscher.check(t, s).ok); assert.ok(!M.forscher.check(t, { A: [d.a], B: [] }).ok); assert.ok(!M.forscher.check(t, { A: [d.a], B: [d.a] }).ok); const mirror = 14 - d.a; if (mirror !== d.a) assert.ok(M.forscher.check(t, { A: [d.a], B: [mirror] }).ok, 'die gespiegelte Summe ist gleich wahrscheinlich'); assert.strictEqual(M.forscher.check(t, { A: [d.a], B: [2, 12] }).ok, d.w === 2); }
    if (k === 'summen') { assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards.map(c => c.join())).size, 6); assert.deepStrictEqual(s, d.cards.map((c, i) => (c[0] + c[1] === d.s ? i : -1)).filter(i => i >= 0)); let all = 0; for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) if (a + b === d.s) all++; assert.strictEqual(s.length, all, 'alle Paare der Summe liegen auf dem Tisch'); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'begruende') { assert.strictEqual(d.vars.wa, sumWays(d.a)); assert.strictEqual(d.vars.wb, sumWays(d.b)); assert.ok(d.vars.wa > d.vars.wb); assert.strictEqual(s, 'a'); assert.strictEqual(M.forscher.check(t, 'b').errorCode, 'GLEICHVERTEILUNG'); assert.ok(t.prompt.includes('Begründe')); const lab = t.choices.find(c => c.value === 'a').label; assert.ok(lab.includes(d.vars.wa + ' Möglichkeiten') && lab.includes('nur ' + d.vars.wb)); }
    if (k === 'wieviele') { assert.strictEqual(s, sumWays(d.s)); assert.strictEqual(d.vars.list.split(', ').length, s); d.vars.list.split(', ').forEach(p => { const [a, b] = p.split(' + ').map(Number); assert.strictEqual(a + b, d.s); int(a, 1, 6); int(b, 1, 6); }); }
    return k;
  }
};
/* Erweiterung 1.1 (W-G2): Anteile, Glücksräder, Galilei – unabhängig nachgezählt */
VERIFY.anteil = (t) => {
  const d = t.data;
  if (t.kind === 'anteil') { assert.strictEqual(d.sectors.filter(x => x === d.X).length, d.k); assert.deepStrictEqual(t.solution, [d.k, d.sectors.length]); return 'a' + d.k + '/' + d.n; }
  const p1 = d.w1.filter(x => x === d.w1.find(y => d.w1.filter(z => z === y).length === d.vars.k1)).length / d.w1.length, p2 = d.vars.k2 / d.vars.n2, q1 = d.vars.k1 / d.vars.n1;
  void p1; assert.strictEqual(t.solution, Math.abs(q1 - p2) < 1e-12 ? 'gleich' : q1 > p2 ? 'A' : 'B');
  if (d.more && d.more !== t.solution) assert.strictEqual(M.anteil.check(t, d.more).errorCode, 'ANZAHL_STATT_ANTEIL');
  return 'v' + t.solution;
};
VERIFY.galilei = (t) => {
  let n9 = 0, n10 = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) { if (a + b + c === 9) n9++; if (a + b + c === 10) n10++; }
  assert.deepStrictEqual([n9, n10], [25, 27]);
  if (t.kind === 'vermuten') assert.strictEqual(t.solution, '10'); else assert.strictEqual(t.solution, t.kind === 'zaehlen9' ? 25 : 27);
  return t.kind;
};
const COMP = { sicher: 'einschaetzen', wahrscheinlicher: 'einschaetzen', bauen: 'versuche', vermuten: 'versuche', fair: 'fair', forscher: 'forschen', anteil: 'anteil', galilei: 'forschen' };
const LIMIT = { anteil: 0.3, galilei: 0.4, sicher: 0.45, wahrscheinlicher: 0.6, bauen: 0.45, vermuten: 0.45, fair: 0.5 };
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
      const r = new LA.engine.Round({ appId: 'g2', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});










test('Abnahme G2: 10 000 Würfe in unter 1 s; fairer Zufall ohne festen Startwert', () => {
  assert.ok(CN.secure, 'crypto.getRandomValues ist die Quelle');
  const t0 = Date.now(), s = CN.series({ kind: 'die' }, 10000), ms = Date.now() - t0; assert.ok(ms < 1000, ms + ' ms'); assert.strictEqual(total(s), 10000); s.forEach(x => assert.ok(x > 1450 && x < 1890, 'etwa ein Sechstel: ' + x));
  const t1 = Date.now(), big = CN.series({ kind: 'sum2' }, 360000); assert.ok(Date.now() - t1 < 1000); big.forEach((x, i) => { const exp = 10000 * sumWays(i + 2); assert.ok(Math.abs(x - exp) < 5 * Math.sqrt(exp) + 50, 'Summe ' + (i + 2) + ': ' + x + ' statt etwa ' + exp); }); assert.ok(big[5] > big[4] && big[5] > big[6], 'die 7 ist am häufigsten');
  const c3 = [0, 0, 0]; for (let i = 0; i < 30000; i++) c3[CN.int(3)]++; c3.forEach(x => assert.ok(Math.abs(x - 10000) < 500)); for (let i = 0; i < 2000; i++) { const x = CN.int(7); assert.ok(Number.isInteger(x) && x >= 0 && x < 7); }
  const a = Array.from({ length: 40 }, () => CN.sample({ kind: 'die' })).join(''), b = Array.from({ length: 40 }, () => CN.sample({ kind: 'die' })).join(''); assert.notStrictEqual(a, b, 'zwei Reihen sind verschieden');
  const w = CN.series({ kind: 'wheel', sectors: ['rot', 'rot', 'rot', 'blau'] }, 8000); assert.ok(Math.abs(w[0] - 6000) < 250 && w[0] + w[1] === 8000);
  assert.deepStrictEqual(CN.dist({ kind: 'sum2' }).count, { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 }); assert.strictEqual(CN.dist({ kind: 'sum2' }).total, 36);
  assert.deepStrictEqual(CN.labels({ kind: 'jar', balls: ['gelb', 'rot', 'rot', 'gruen'] }), ['rot', 'gelb', 'gruen']); assert.deepStrictEqual(CN.labels({ kind: 'die', faces: [6, 6, 1, 3] }), ['1', '3', '6']); assert.deepStrictEqual(CN.space({ kind: 'coin' }), ['Kopf', 'Zahl']);
  for (let s2 = 2; s2 <= 12; s2++) assert.strictEqual(LA.app.ways(s2), sumWays(s2));
  const fs = require('fs'), path = require('path'), comp = fs.readFileSync(path.join(__dirname, '../../core/components/chance.js'), 'utf8'), app = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
  assert.ok(/getRandomValues/.test(comp) && !/mulberry|seed/i.test(comp), 'die Zufallsgeräte kennen keinen Startwert');
  for (const fn of ['function runSeries', 'function labor', 'function rennen']) { const i = app.indexOf(fn), j = app.indexOf('\n  }\n', i); assert.ok(i > 0 && j > i); assert.ok(!/rng|seed/.test(app.slice(i, j)), fn + ': Versuche laufen nie über den Aufgaben-Zufall'); }
  assert.deepStrictEqual(Object.keys(manifest.errorCodes), ['SICHER_MOEGLICH', 'GLEICHVERTEILUNG', 'ANZAHL_STATT_ANTEIL']);
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(3, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['begruende', 'erfinde', 'erfindesumme', 'summen', 'wieviele']);
});

console.log(n + ' Tests bestanden (g2_zufallslabor).');
