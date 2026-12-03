/* Generator- und Prüffunktions-Tests für E6 Sachaufgaben-Werkstatt (T13.1, T13.2): node apps/e6_sachaufgaben/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js'].forEach(f => require(path.join(root, 'core', f)));
require('./data.js');
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const MAX = { 1: 20, 2: 100, 3: 100, 4: 100, 5: 1000 };
/* unabhängig: Rechnung je Typ */
const CALC = { P: (a, b) => a + b, M: (a, b) => a - b, V: (a, b) => a - b, W: (a, b) => a + b, U: (a, b) => a - b, E: (a, b) => b - a, X: (a, b) => a * b, D: (a, b) => a / b, Z: (a, b, c) => a + b - c, Y: (a, b, c) => a * b + c, K: (a, b, c) => c - a - b };
const sit = (s, level, lp) => {
  assert.ok(CALC[s.type], 'Typ ' + s.type); assert.strictEqual(s.r, CALC[s.type](s.a, s.b, s.c), 'hinterlegte Lösung stimmt');
  for (const x of s.nums) int(x, 1, 1000); int(s.r, 1, MAX[level] || 1000); assert.ok(Number.isInteger(s.r));
  assert.ok(typeof s.way === 'string' && s.way.length > 3 && typeof s.wrong === 'string' && s.wrong.length > 3, 'Rechenweg und Fehlvorstellung hinterlegt');
  for (const t of [s.text, s.q, s.ans]) assert.ok(t && !/\{\w\}/.test(t), 'alle Platzhalter gefüllt: ' + t);
  assert.ok(s.ans.includes('___') && /\?$/.test(s.q));
  if (!s.table) for (const x of s.nums) assert.ok(new RegExp('(^|\\D)' + x + '(\\D|$)').test(s.text), 'Zahl ' + x + ' steht im Text: ' + s.text);      // Infotafel: Preise stehen in der Tabelle
  if (s.unit) assert.ok(s.ans.includes('___ ' + s.unit), 'Einheit steht im Antwortsatz');
  if (s.id) { if (level === 1) assert.ok(!s.unit && 'PMVE'.includes(s.type)); if (level === 3) assert.ok('ZY'.includes(s.type)); if (level === 5) assert.ok(!!s.unit); }
  if ('WU'.includes(s.type)) { assert.ok(s.key != null && s.key !== s.r); assert.ok(new RegExp(s.type === 'W' ? 'weniger|kleiner|kürzer|leichter' : 'mehr|größer|länger|schwerer').test(s.text), 'irreführendes Signalwort im Text'); }
  if (s.step) assert.ok(s.step.r1 !== s.r);
  return s;
};
const VERIFY = {
  zuordnen(t, level, lp) {
    const s = sit(t.data.s, level, lp), labels = t.choices.map(c => c.label);
    assert.ok(labels.length >= 2 && labels.length <= 3 && new Set(labels).size === labels.length);
    assert.strictEqual(t.choices.find(c => c.value === 'a').label, s.term);
    const ev = x => { const q = /^(\d+) ([+−·:]) (\d+)$/.exec(x); return { '+': +q[1] + +q[3], '−': +q[1] - +q[3], '·': +q[1] * +q[3], ':': +q[1] / +q[3] }[q[2]]; };
    assert.strictEqual(ev(s.term), s.r); for (const c of t.choices) if (c.value !== 'a') assert.ok(ev(c.label) !== s.r && ev(c.label) >= 0, 'Ablenker ergibt etwas anderes: ' + c.label);
    return s.type;
  },
  wichtig(t, level, lp) {
    const d = t.data, s = sit(d.s, level, lp); assert.ok(s.x != null && !s.nums.includes(s.x) && s.x !== s.r);
    assert.strictEqual(d.tokens.length, s.nums.length + 1); assert.deepStrictEqual(t.solution.map(i => d.tokens[i]).slice().sort((a, b) => a - b), s.nums.slice().sort((a, b) => a - b));
    assert.ok(d.tokens.includes(s.x) && !t.solution.map(i => d.tokens[i]).includes(s.x), 'die überflüssige Zahl gehört nicht zur Lösung');
    const text = d.parts.map(p => (p.text != null ? p.text : p.n)).join(''); assert.ok(text.includes(s.q) && !/[⟦⟧{}]/.test(text), text);
    assert.strictEqual(M.wichtig.check(t, d.tokens.map((_, i) => i)).errorCode, 'ALLE_ZAHLEN');
    return s.type;
  },
  frage(t, level, lp) {
    const s = sit(t.data.s, level, lp), labels = t.choices.map(c => c.label); assert.strictEqual(new Set(labels).size, 3);
    assert.strictEqual(t.choices.find(c => c.value === 'a').label, s.q); for (const l of labels) assert.ok(/\?$/.test(l) && !/\{\w\}/.test(l));
    return s.type;
  },
  fra(t, level, lp) {
    const d = t.data, s = sit(d.s, level, lp);
    assert.deepStrictEqual(t.solution, { n: s.r, unit: s.unit || null });
    if (s.unit) { assert.strictEqual(d.units.length, 3); assert.ok(d.units.includes(s.unit) && new Set(d.units).size === 3); assert.strictEqual(M.fra.check(t, { n: s.r, unit: null }).errorCode, 'EINHEIT_FEHLT'); assert.strictEqual(M.fra.check(t, { n: s.r, unit: d.units.find(u => u !== s.unit) }).errorCode, 'EINHEIT_FEHLT'); }
    if (s.key != null) assert.strictEqual(M.fra.check(t, { n: s.key, unit: s.unit || null }).errorCode, 'SCHLUESSELWORT');
    if (s.step) assert.strictEqual(M.fra.check(t, { n: s.step.r1, unit: s.unit || null }).errorCode, 'ANTWORT_FEHLT');
    if (level === 4) { assert.strictEqual(s.table.length, 4); assert.strictEqual(new Set(s.table.map(x => x.p)).size, 4); for (const x of s.nums) if (s.type !== 'X' || x !== s.a) assert.ok(s.table.some(r => r.p === x) || x === s.c, 'Zahl aus der Preisliste'); assert.strictEqual(s.unit, '€'); }
    assert.ok(d.vars.answer.includes(String(s.r)) && !d.vars.answer.includes('___'));
    return s.type + (s.unit ? 'u' : '');
  },
  zwei(t, level, lp) {
    const s = sit(t.data.s, 3, lp); assert.ok(s.step);
    if (t.kind === 'zuerst') { assert.strictEqual(s.type, 'Y'); assert.strictEqual(t.choices.find(c => c.value === 'a').label, s.a + ' · ' + s.b); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3); }
    else { assert.strictEqual(t.solution, s.r); assert.strictEqual(M.zwei.check(t, s.step.r1).errorCode, 'ANTWORT_FEHLT'); }
    return t.kind[0] + s.type;
  },
  skizze(t, level, lp) {
    const d = t.data, s = sit(d.s, level, lp); assert.deepStrictEqual(d.order.slice().sort(), ['diff', 'ganz', 'teil']);
    assert.strictEqual(t.solution, { P: 'ganz', W: 'ganz', M: 'teil', U: 'teil', V: 'diff' }[s.type]); assert.ok(s.type !== 'E', 'Ergänzen kommt hier nicht vor (zwei Skizzen würden passen)');
    return s.type;
  },
  kapitaen(t, level, lp) {
    const d = t.data, s = sit(d.s, level, lp); assert.strictEqual(t.solution, d.nein ? 'nein' : 'ja'); assert.ok(/\?$/.test(d.q));
    if (d.nein) { assert.ok(d.q !== s.q); const m = /(?:ist|von|hat) ([A-Z][a-z]+)\?$/.exec(d.q); if (m && !['Busfahrer'].includes(m[1])) assert.ok(s.text.includes(m[1]), 'Name der Frage kommt in der Geschichte vor: ' + d.q + ' / ' + s.text); assert.ok(!/\d/.test(d.q), 'unlösbare Frage ohne Zahlen'); assert.ok(!new RegExp('Jahre alt').test(s.text), 'kein Alter im Text'); } else assert.strictEqual(d.q, s.q);
    return (d.nein ? 'n' : 'j') + s.type;
  },
  erfinden(t) {
    const d = t.data; int(d.a, 12, 60); int(d.b, 3, d.a - 4); assert.deepStrictEqual(d.rows.map(r => r.length), [2, 3, 2]);
    assert.deepStrictEqual(t.solution, ['a', d.plus ? 'plus' : 'minus', 'ok']); assert.ok(d.vars.story.includes(String(d.a)) && d.vars.story.includes(String(d.b)));
    assert.strictEqual(M.erfinden.check(t, ['a', d.plus ? 'minus' : 'plus', 'ok']).errorCode, 'SCHLUESSELWORT'); assert.strictEqual(M.erfinden.check(t, ['a', d.plus ? 'plus' : 'minus', 'no']).errorCode, 'ANTWORT_FEHLT');
    return (d.plus ? 'p' : 'm') + d.a % 5;
  },
  fermi(t) {
    const d = t.data, k = t.kind, F = A.FERMI[d.ti], r = F.f.reduce((p, x) => p * x[1], 1);
    if (k === 'rechne') { assert.strictEqual(t.solution, r); int(r, 10, 99999); }
    if (k === 'annahme' || k === 'bereich') { assert.strictEqual(t.solution, 'a'); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3); }
    if (k === 'warum') { assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Warum')); }
    if (k === 'finde') { assert.strictEqual(d.items.length, 6); assert.deepStrictEqual(t.solution, d.items.map((it, i) => (it.ok ? i : -1)).filter(i => i >= 0)); assert.strictEqual(t.solution.length, 3); assert.ok(t.prompt.includes('Finde alle')); }
    return k;
  }
};
/* Erweiterung 1.1 (W-E6): unabhängig nachgerechnet */
VERIFY.gross = (t) => {
  const n = t.data.n, R = { lkw: n.a * n.b, wasser: n.a - n.b, kartoffeln: n.a / n.b, auto: (n.a - n.b) / n.c, zug: n.a * n.b, saft: n.a * 1000 / 250, stadt: n.a - n.b, flug: 2 * n.a * n.b }[t.kind];
  assert.strictEqual(n.r, R); assert.ok(Number.isInteger(R) && R > 0 && R <= 1000000, 'bis 1 000 000');
  for (const x of [t.data.text, t.data.q, t.data.ans]) assert.ok(!/[{}]|undefined|NaN/.test(x), x);
  for (const x of [t.data.text]) for (const m of x.match(/\d[\d  ]*\d|\d/g) || []) if (Number(m.replace(/\D/g, '')) >= 10000) assert.ok(/\d \d{3}/.test(m), 'Q1: ' + x);
  if (n.unit) assert.strictEqual(M.gross.check(t, { n: n.r, unit: null }).errorCode, 'EINHEIT_FEHLT');
  if (n.step != null) assert.strictEqual(M.gross.check(t, { n: n.step, unit: n.unit }).errorCode, 'ANTWORT_FEHLT');
  return t.kind + n.r % 3;
};
VERIFY.tabelle = (t) => { const d = t.data; assert.deepStrictEqual(t.solution, [d.u, d.n1 * d.u]); if (d.n0 * d.u + (d.n1 - d.n0) !== d.n1 * d.u) assert.strictEqual(M.tabelle.check(t, [d.u, d.n0 * d.u + (d.n1 - d.n0)]).errorCode, 'ZUORDNUNG_ADDITIV'); return t.kind + (d.n1 % 3); };
VERIFY.rueckwaerts = (t) => {
  const d = t.data; let x = d.end; const inv = { add: (a, k) => a - k, sub: (a, k) => a + k, mul: (a, k) => a / k, div: (a, k) => a * k };
  for (const [o, k] of d.ops.slice().reverse()) x = inv[o](x, k);
  assert.strictEqual(t.solution, x, 'rückwärts gerechnet');
  if (d.fwd != null && d.fwd !== x) assert.strictEqual(M.rueckwaerts.check(t, d.fwd).errorCode, 'VORWAERTS');
  return t.kind + d.ops.length + 's' + t.solution % 4;
};
VERIFY.fehlt = (t) => { assert.strictEqual(new Set(t.choices.map(c => c.value)).size, 3); return t.kind; };
VERIFY.widerspruch = (t) => {
  const v = t.data.vars, ok = { klasse: v.m + v.j === v.t, geld: v.g - v.a - v.b === v.r, zeit: v.s + v.d === v.e, alter: v.a - v.b === v.c, kugeln: v.r + v.b === v.t }[t.kind];
  assert.strictEqual(t.solution, ok ? 'ja' : 'nein', 'Widerspruch nachgerechnet'); return t.kind + t.solution;
};
const COMP = { zuordnen: 'verstehen', wichtig: 'verstehen', frage: 'verstehen', fra: 'loesen', zwei: 'loesen', skizze: 'verstehen', kapitaen: 'verstehen', erfinden: 'erfinden', fermi: 'forschen', gross: 'loesen', tabelle: 'loesen', rueckwaerts: 'loesen', fehlt: 'verstehen', widerspruch: 'verstehen' };
/* Stufe 3 kennt nur zwei Aufgabentypen (Z und Y), Stufe 1 vier */
const LIMIT = { zuordnen: 0.30, wichtig: 0.55, frage: 0.55, fra: 0.55, zwei: 0.55, skizze: 0.36, kapitaen: 0.30, gross: 0.2, tabelle: 0.2, rueckwaerts: 0.36, fehlt: 0.2, widerspruch: 0.15 };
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
          for (const m of x.replace(/(\d)\u202F(?=\d{3})/g, '$1').match(/(?<![−+·:] )\b\d+ [+−·:] \d+ = \d+\b(?! [+−·:])/g) || []) { const q = /(\d+) ([+−·:]) (\d+) = (\d+)/.exec(m), f = { '+': (p, r) => p + r, '−': (p, r) => p - r, '·': (p, r) => p * r, ':': (p, r) => p / r }[q[2]]; assert.strictEqual(f(+q[1], +q[3]), +q[4], 'Rechnung im Text: ' + x); }
          assert.ok(!/\{[A-Za-z]\}|___/.test(x.replace(/___/g, '')) , 'Platzhalter im Text: ' + x);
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
      const r = new LA.engine.Round({ appId: 'e6', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});


test('Abnahme E6: mindestens 120 Sachsituationen mit Variablen, je mit Lösung, Rechenweg und Fehlvorstellung', () => {
  const DB = A.DB;
  assert.ok(DB.length >= 120, DB.length + ' Situationen');
  assert.strictEqual(new Set(DB.map(s => s.text)).size, DB.length, 'keine Situation doppelt');
  const byType = {}; for (const s of DB) byType[s.type] = (byType[s.type] || 0) + 1;
  assert.deepStrictEqual(Object.keys(byType).sort(), ['D', 'E', 'M', 'P', 'U', 'V', 'W', 'X', 'Y', 'Z']); for (const k in byType) assert.ok(byType[k] >= 10, k + ': ' + byType[k]);
  for (const s of DB) {
    assert.ok(A.TYPES[s.type] && A.TYPES[s.type].way && A.TYPES[s.type].wrong, 'Rechenweg und Fehlvorstellung für Typ ' + s.type);
    assert.ok(s.text.includes('{a}') && s.text.includes('{b}'), 'Zahlen als Variablen: ' + s.text); assert.strictEqual(s.text.includes('{c}'), 'ZY'.includes(s.type), 'dritte Zahl nur bei zwei Schritten: ' + s.text);
    assert.ok(/\?$/.test(s.q) && s.ans.includes('___') && /\.$/.test(s.ans), s.q + ' / ' + s.ans);
    assert.ok(['', '€', 'm', 'cm', 'kg', 'l', 'min'].includes(s.unit)); if (s.unit) assert.ok(s.ans.includes('___ ' + s.unit) && s.text.includes(' ' + s.unit), 'Einheit in Text und Antwort: ' + s.text);
    assert.ok(!/[{}]/.test(s.q.replace(/\{[NM]\}/g, '')) && !/\{[abc]\}/.test(s.ans), 'Frage und Antwort ohne Zahlvariablen');
    for (const str of [s.text, s.q, s.ans]) assert.ok(!/\{(?![NMabc]\})/.test(str), 'nur bekannte Platzhalter: ' + str);
  }
  // jede Situation wird mit wechselnden Namen und Zahlen erzeugt und ergibt eine stimmige Aufgabe
  const rng = LA.rng.mulberry32(31), seen = new Set(), names = new Set();
  for (let i = 0; i < 30000 && seen.size < DB.length; i++) { const level = [1, 2, 3, 5][i % 4], s = A.situation(level, ['F', 'S', 'Fuchs'][i % 3], rng); sit(s, level); seen.add(s.id); names.add(s.names[0]); }
  assert.strictEqual(seen.size, DB.length, 'alle Situationen kommen vor'); assert.ok(names.size >= 8, 'Namen wechseln');
  const a = A.situation(2, 'S', LA.rng.mulberry32(1)), b = A.situation(2, 'S', LA.rng.mulberry32(2)); assert.ok(a.text !== b.text);
});

test('Prüffunktionen: Fehlertypen', () => {
  const code = r => (r.ok ? true : r.errorCode || null);
  const mk = (type, extra) => { const t = M.fra.generate(2, 'S', LA.rng.mulberry32(3)); t.data.s = Object.assign({ id: 1, type, unit: '', a: 17, b: 5, c: null, r: CALC[type](17, 5, 4), key: null, step: null, nums: [17, 5] }, extra); return t; };
  let t = mk('W', { key: 12 });
  assert.deepStrictEqual([22, 12, 23].map(n => code(M.fra.check(t, { n, unit: null }))), [true, 'SCHLUESSELWORT', null]);
  t = mk('Z', { c: 4, r: 18, step: { t1: '17 + 5', r1: 22 }, nums: [17, 5, 4] });
  assert.deepStrictEqual([18, 22, 26, 3].map(n => code(M.fra.check(t, { n, unit: null }))), [true, 'ANTWORT_FEHLT', 'ALLE_ZAHLEN', null]);
  t = mk('P', { unit: '€', x: 9 });
  assert.deepStrictEqual([{ n: 22, unit: '€' }, { n: 22, unit: null }, { n: 22, unit: 'm' }, { n: 31, unit: '€' }].map(a => code(M.fra.check(t, a))), [true, 'EINHEIT_FEHLT', 'EINHEIT_FEHLT', 'ALLE_ZAHLEN']);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['SCHLUESSELWORT', 'ALLE_ZAHLEN', 'ANTWORT_FEHLT', 'EINHEIT_FEHLT', 'ZUORDNUNG_ADDITIV', 'VORWAERTS', 'WIDERSPRUCH'].includes(c));
  assert.strictEqual(A.fill('{N} hat {a} und {M} {b}.', { N: 'Ida', M: 'Ben', a: 3, b: 4 }), 'Ida hat 3 und Ben 4.');
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.fermi.generate(5, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['annahme', 'bereich', 'finde', 'rechne', 'warum']);
});

console.log(n + ' Tests bestanden (e6_sachaufgaben).');
