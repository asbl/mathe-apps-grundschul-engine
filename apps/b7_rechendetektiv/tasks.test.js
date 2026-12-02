/* Generator- und Prüffunktions-Tests für B7 Rechendetektiv und Überschlag (T13.1, T13.2): node apps/b7_rechendetektiv/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/scheme.js', 'components/calculator.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, S = LA.Scheme, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const texts = require('./texts.json');
const dig = (n, i) => Math.floor(n / 10 ** i) % 10;
const len = n => String(n).length;
const calcOp = (op, a, b) => (op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b);
/* Zeile „x op y (op z) = r“ als Gleichung prüfen */
const lineOk = line => { const [l, r] = line.split(' = '), t = l.split(' '); let v = Number(t[0]); for (let i = 1; i < t.length; i += 2) { const y = Number(t[i + 1]); v = t[i] === '+' ? v + y : t[i] === '−' ? v - y : t[i] === '·' ? v * y : v / y; } return v === Number(r); };
const lineResult = line => Number(line.split(' = ')[1]);
/* unabhängige Fehlermodelle: was käme mit diesem Fehler heraus? (null = Fehler hier nicht möglich) */
function model(level, op, a, b, err) {
  const right = calcOp(op, a, b), n = len(a);
  if (err === 'HERUM' && op === '-') { let s = 0, any = false; for (let i = 0; i < n; i++) { if (dig(a, i) < dig(b, i)) any = true; s += Math.abs(dig(a, i) - dig(b, i)) * 10 ** i; } return any ? s : null; }
  if (level === 3) {
    if (err === 'STELLE') return len(b) < len(a) ? (op === '+' ? a + 10 * b : a - 10 * b) : null;
    if (err === 'UEBERTRAG' && op === '+') { let s = 0, any = false, c = 0; for (let i = 0; i < n; i++) { const x = dig(a, i) + dig(b, i); if (x + c >= 10 && i < n) any = any || x + c >= 10; s += (x % 10) * 10 ** i; c = x + c >= 10 ? 1 : 0; } return a % 10 + b % 10 >= 10 || (dig(a, 1) + dig(b, 1) + (a % 10 + b % 10 >= 10 ? 1 : 0) >= 10) ? s : null; }
    if (err === 'UEBERTRAG' && op === '-') { let s = 0, any = false; for (let i = 0; i < n; i++) { const before = i > 0 && a % 10 ** i < b % 10 ** i; if (before) any = true; s += ((dig(right, i) + (before ? 1 : 0)) % 10) * 10 ** i; } return any ? s : null; }
    return null;
  }
  if (op === '+') {
    if (err === 'ZEHNER') { for (let k = 0; k < n; k++) if (dig(a, k) + dig(b, k) >= 10) return right - 10 ** (k + 1); return null; }
    if (err === 'STELLE') return n === 2 && len(b) === 2 && dig(a, 0) + dig(b, 0) >= 10 ? Number(String(dig(a, 1) + dig(b, 1)) + String(dig(a, 0) + dig(b, 0))) : null;
  }
  if (op === '-' && err === 'ZEHNER') { let cur = a; for (let k = len(b) - 1; k >= 0; k--) { const p = dig(b, k) * 10 ** k; if (!p) continue; if (dig(cur, k) < dig(b, k)) return right + 10 ** (k + 1); cur -= p; } return null; }
  if (op === '*') {
    if (b % 10 === 0) return err === 'NULL' ? right / 10 : null;
    const t = b - b % 10, o = b % 10;
    return err === 'TEIL' ? a * t + o : err === 'NULL' ? a * t / 10 + a * o : err === 'ZEHNER' ? (a * o >= 10 ? right - 10 : null) : null;
  }
  if (op === '/') { const first = a - a % (10 * b), rest = a - first; return err === 'NULL' ? first / b / 10 + rest / b : err === 'TEIL' ? first / b : null; }
  return null;
}
function okCalc(c, level, lp) {
  assert.strictEqual(c.level, level); assert.strictEqual(c.right, calcOp(c.op, c.a, c.b)); assert.ok(Number.isInteger(c.right) && c.right > 0 && c.right <= 999);
  assert.ok(level === 4 ? ['*', '/'].includes(c.op) : ['+', '-'].includes(c.op)); if (level === 1) { int(c.a, 23, 98); int(c.b, 11, 97); } if (level === 2 || level === 3) int(c.a, 215, 980);
  assert.strictEqual(!!c.steps, level !== 3, 'Stufe 3 ist schriftlich, die anderen in Schritten');
  if (!c.err) { assert.strictEqual(c.shown, c.right); if (c.steps) { for (const l of c.steps) assert.ok(lineOk(l), 'richtige Zeile: ' + l); assert.strictEqual(lineResult(c.steps[c.steps.length - 1]), c.right); } return; }
  assert.ok(A.GEN[level].includes(c.err)); assert.notStrictEqual(c.shown, c.right); assert.ok(c.shown > 0);
  assert.strictEqual(c.shown, model(level, c.op, c.a, c.b, c.err), 'Fehlermodell ' + c.err + ' bei ' + A.term(c));
  assert.strictEqual(A.GEN[level].filter(k => model(level, c.op, c.a, c.b, k) === c.shown).length, 1, 'das Ergebnis passt nur zu einem Fehler');
  if (c.steps) {
    int(c.errStep, 0, c.steps.length - 1); assert.strictEqual(lineResult(c.steps[c.steps.length - 1]), c.shown, 'letzte Zeile zeigt das behauptete Ergebnis');
    // nur die Fehlerzeile ist falsch – alle anderen Zeilen sind (als Folgerechnung) richtig. Bei „falsch herum“ und „nur einen Teil“ ist die Zeile für sich richtig, aber die falsche Rechnung.
    c.steps.forEach((l, i) => { if (i !== c.errStep) assert.ok(lineOk(l), 'Folgezeile stimmt: ' + l); });
    if (c.err === 'HERUM') { const [x, , y] = c.steps[c.errStep].split(' '); assert.ok(lineOk(c.steps[c.errStep]) && Number(x) > Number(y) && String(c.b).includes(String(Number(x)).replace(/0+$/, '') || '0')); }
    else if (c.err === 'TEIL' && c.op === '*') assert.ok(lineOk(c.steps[c.errStep]) && c.steps[c.errStep].includes(' + ' + c.b % 10 + ' ='));
    else assert.ok(!lineOk(c.steps[c.errStep]), 'Fehlerzeile ist falsch: ' + c.steps[c.errStep]);
  } else {
    assert.ok(Array.isArray(c.errStep) && c.errStep.length >= 1);
    if (c.err === 'STELLE') { assert.deepStrictEqual(c.errStep, ['row']); assert.ok(c.shift); }
    else assert.deepStrictEqual(c.errStep, String(c.a).split('').map((_, i) => (dig(c.shown, i) !== dig(c.right, i) ? 'col:' + i : null)).filter(Boolean), 'Fehlerspalten = Spalten mit falscher Ziffer');
  }
}
const rnd = (n, u) => { const r = n % u; return r * 2 >= u ? n - r + u : n - r; };
function okEst(e, level) {
  assert.strictEqual(e.u, level === 1 ? 10 : 100); assert.deepStrictEqual([e.ra, e.rb], [rnd(e.a, e.u), rnd(e.b, e.u)], 'gerundet: ab der Hälfte nach oben'); assert.strictEqual(e.est, e.op === '+' ? e.ra + e.rb : e.ra - e.rb); assert.strictEqual(e.exact, calcOp(e.op, e.a, e.b));
  assert.ok(e.est > 0 && e.exact > 0 && e.a % e.u !== 0 && e.b % e.u !== 0); assert.ok(Math.abs(e.est - e.exact) <= e.u);
}
const VERIFY = {
  rechner(t) {
    const d = t.data, x = d.t, op = { '+': (a, b) => a + b, '−': (a, b) => a - b, '·': (a, b) => a * b }[x.op];
    assert.strictEqual(op(x.a, x.b), x.r); assert.ok(x.r > 0);
    const lead = n => { const p = 10 ** (String(n).length - 1); return Math.floor((n + p / 2) / p) * p; };      // unabhängig: auf die höchste Stelle, Mitte aufrunden
    if (t.kind === 'sortieren') {
      const glatt = n => String(n).replace(/0+$/, '').length <= 1, nz = n => String(n).replace(/0/g, '').length;
      const want = x.op === '·' && !glatt(x.b) ? 'rech' : glatt(x.a) && glatt(x.b) || (x.op === '·' && (x.a < 10 || glatt(x.a)) && glatt(x.b)) ? 'kopf' : nz(x.b) <= 2 && String(x.b).endsWith('0') ? 'halb' : 'schr';
      assert.strictEqual(t.solution, want, 'Einteilung: ' + x.a + ' ' + x.op + ' ' + x.b);
      return 'sort' + want;
    }
    assert.strictEqual(d.est, op(lead(x.a), lead(x.b)));
    if (t.kind === 'rechnen') { assert.strictEqual(t.solution, x.r); assert.ok(!M.rechner.check(t, String(x.r + 1)).ok); return 'rechnen'; }
    assert.strictEqual(t.solution, d.shown === x.r ? 'ja' : 'nein');
    if (t.solution === 'nein') { assert.strictEqual(M.rechner.check(t, 'ja').errorCode, 'RECHNER_UNGEPRUEFT'); assert.ok(Math.abs(d.shown - d.est) / d.est >= 0.6, 'Tippfehler ist mit dem Überschlag sicher zu erkennen'); }
    else { assert.strictEqual(M.rechner.check(t, 'nein').errorCode, 'PLAUSIBEL_FALSCH'); assert.ok(Math.abs(d.shown - d.est) / d.est <= 0.35); }
    return 'pruefen' + t.solution + x.op;
  },
  stimmt(t, level, lp) {
    const c = t.data.c; okCalc(c, level, lp); assert.strictEqual(t.solution, c.err ? 'nein' : 'ja');
    assert.strictEqual(M.stimmt.check(t, c.err ? 'ja' : 'nein').errorCode, c.err ? 'F_' + c.err : 'F_RICHTIG'); assert.ok(t.prompt.includes(A.term(c) + ' = ' + c.shown));
    if (c.err) assert.ok(t.hints[1].text.includes(texts['why.' + c.err]));
    return (c.err || 'ok') + c.op;
  },
  antippen(t, level, lp) {
    const c = t.data.c; okCalc(c, level, lp); assert.ok(c.err);
    assert.ok(M.antippen.check(t, t.solution).ok); assert.strictEqual(M.antippen.check(t, null).errorCode, 'F_' + c.err);
    if (c.steps) { for (let i = 0; i < c.steps.length; i++) assert.strictEqual(M.antippen.check(t, i).ok, i === c.errStep); }
    else for (const id of String(c.a).split('').map((_, i) => 'col:' + i).concat(['row'])) assert.strictEqual(M.antippen.check(t, id).ok, c.errStep.includes(id));
    return c.err + c.op;
  },
  warum(t, level, lp) {
    const c = t.data.c; okCalc(c, level, lp); assert.deepStrictEqual(t.data.causes.slice().sort(), A.CAUSES[level].slice().sort()); assert.ok(t.data.causes.includes(c.err));
    assert.ok(M.warum.check(t, { cause: c.err, value: c.right }).ok); assert.ok(!M.warum.check(t, { cause: c.err, value: c.shown }).ok && !M.warum.check(t, { cause: c.err, value: c.shown }).errorCode);
    for (const k of t.data.causes) if (k !== c.err) assert.strictEqual(M.warum.check(t, { cause: k, value: c.right }).errorCode, 'F_' + c.err);
    assert.strictEqual(M.warum.check(t, { cause: null, value: null }).errorCode, 'F_' + c.err);
    return c.err + c.op;
  },
  schnell(t, level, lp) {
    const d = t.data, e = d.e; okEst(e, level);
    if (d.can) { assert.strictEqual(d.shown, e.exact); assert.strictEqual(t.solution, 'ja'); }
    else { assert.ok(Math.abs(d.shown - e.est) >= 1.5 * e.u && d.shown > 0, 'unmögliches Ergebnis liegt weit vom Überschlag'); assert.notStrictEqual(d.shown, e.exact); assert.strictEqual(t.solution, 'nein'); }
    assert.strictEqual(M.schnell.check(t, d.can ? 'nein' : 'ja').errorCode, 'PLAUSIBEL_FALSCH'); assert.ok(t.hints[0].text.includes(String(e.est)));
    return (d.can ? 'ja' : 'nein') + e.op;
  },
  ueberschlag(t, level, lp) {
    const e = t.data.e; okEst(e, level); assert.strictEqual(t.solution, e.est); assert.ok(t.prompt.includes(e.u === 10 ? 'Zehner' : 'Hunderter'));
    const lo = n => n - n % e.u, down = e.op === '+' ? lo(e.a) + lo(e.b) : lo(e.a) - lo(e.b);
    if (down !== e.est && down !== e.exact) assert.strictEqual(M.ueberschlag.check(t, down).errorCode, 'UEBERSCHLAG_RUNDUNG');
    if (e.exact !== e.est) assert.ok(!M.ueberschlag.check(t, e.exact).ok && !M.ueberschlag.check(t, e.exact).errorCode, 'genau gerechnet ist kein Überschlag');
    assert.ok(t.hints[0].text.includes(e.a + ' wird zu ' + e.ra));
    return e.op + (e.est / e.u) % 4;
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'erfinde' || k === 'warum') { okCalc(d.c, d.c.level, 'Fuchs'); assert.ok(d.c.err); if (k === 'erfinde') { assert.strictEqual(t.solution, d.c.shown); assert.ok(t.prompt.includes(texts['cause.' + d.c.err])); } else { assert.strictEqual(t.solution, d.c.err); assert.ok(t.prompt.includes('Begründe')); assert.deepStrictEqual(t.choices.map(c => c.value).sort(), A.CAUSES[d.c.level].slice().sort()); } }
    if (k === 'finde') { assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards.map(c => c.text.split(' = ')[0])).size, 6); const wrongIdx = d.cards.map((c, i) => { const [l, r] = c.text.split(' = '), [a, op, b] = l.split(' '); return calcOp(op === '+' ? '+' : '-', +a, +b) !== +r ? i : -1; }).filter(i => i >= 0); assert.deepStrictEqual(t.solution, wrongIdx); int(wrongIdx.length, 2, 4); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'gleich') { okCalc(d.c, d.c.level, 'Fuchs'); assert.strictEqual(d.opts.length, 3); assert.strictEqual(d.opts.filter(o => o.err === d.c.err).length, 1); assert.strictEqual(d.opts.find(o => o.err === d.c.err).text, t.solution); assert.strictEqual(new Set(d.opts.map(o => o.err)).size, 3); assert.ok(!t.solution.startsWith(A.term(d.c) + ' =')); }
    if (k === 'kann') { okEst(d.e, 2); assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards.map(c => c.value)).size, 6); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (Math.abs(c.value - d.e.est) >= 150 ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 2, 4); for (const c of d.cards) assert.ok(Math.abs(c.value - d.e.est) <= 100 || Math.abs(c.value - d.e.est) >= 150, 'klar nah oder klar fern'); assert.ok(d.cards.some(c => c.value === d.e.exact)); assert.ok(t.prompt.includes('Finde alle')); }
    return k;
  }
};
const COMP = { rechner: 'ueberschlag', stimmt: 'fehler', antippen: 'fehler', warum: 'fehler', schnell: 'ueberschlag', ueberschlag: 'ueberschlag', forscher: 'forschen' };
const LIMIT = { stimmt: 0.36, antippen: 0.4, warum: 0.4, schnell: 0.36 };      // wenige Klassen: Fehlertyp × Rechenart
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
      const r = new LA.engine.Round({ appId: 'b7', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});



test('Fehlermodelle: Beispiele aus dem Unterricht', () => {
  const w = (lv, op, a, b, e) => { const r = A.wrong(lv, op, a, b, e); return r ? r.shown : null; };
  assert.deepStrictEqual([w(1, '+', 47, 38, 'ZEHNER'), w(1, '+', 47, 38, 'STELLE'), w(1, '-', 72, 38, 'HERUM'), w(1, '-', 72, 38, 'ZEHNER'), w(1, '+', 42, 35, 'ZEHNER'), w(1, '-', 78, 35, 'HERUM')], [75, 715, 46, 44, null, null]);
  assert.deepStrictEqual([w(3, '+', 345, 287, 'UEBERTRAG'), w(3, '-', 523, 178, 'HERUM'), w(3, '-', 523, 178, 'UEBERTRAG'), w(3, '+', 345, 27, 'STELLE'), w(3, '-', 345, 27, 'STELLE'), w(3, '+', 345, 287, 'STELLE')], [522, 455, 455, 615, 75, null]);      // 523 − 178: beide Fehler ergeben 455 – solche Aufgaben stellt der Generator nicht
  assert.deepStrictEqual([w(4, '*', 6, 40, 'NULL'), w(4, '*', 4, 23, 'TEIL'), w(4, '*', 4, 23, 'NULL'), w(4, '*', 4, 23, 'ZEHNER'), w(4, '/', 84, 4, 'NULL'), w(4, '/', 84, 4, 'TEIL'), w(4, '*', 3, 21, 'ZEHNER')], [24, 83, 20, 82, 3, 20, null]);
  assert.deepStrictEqual(A.steps(1, '+', 47, 38), ['40 + 30 = 70', '7 + 8 = 15', '70 + 15 = 85']); assert.deepStrictEqual(A.steps(1, '-', 72, 38), ['72 − 30 = 42', '42 − 8 = 34']);
  assert.deepStrictEqual(A.wrong(1, '-', 72, 38, 'HERUM').steps, ['70 − 30 = 40', '8 − 2 = 6', '40 + 6 = 46']); assert.deepStrictEqual(A.wrong(1, '+', 47, 38, 'ZEHNER').steps, ['40 + 30 = 70', '7 + 8 = 5', '70 + 5 = 75']);
  assert.deepStrictEqual([A.diagnose(1, '+', 47, 38, 75), A.diagnose(1, '+', 47, 38, 715), A.diagnose(1, '-', 72, 38, 46), A.diagnose(1, '+', 47, 38, 86)], ['ZEHNER', 'STELLE', 'HERUM', null]);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(/^F_(ZEHNER|UEBERTRAG|HERUM|STELLE|NULL|TEIL|RICHTIG)$|^PLAUSIBEL_FALSCH$|^UEBERSCHLAG_RUNDUNG$|^RECHNER_UNGEPRUEFT$/.test(c));
  for (const k of ['ZEHNER', 'UEBERTRAG', 'HERUM', 'STELLE', 'NULL', 'TEIL']) assert.ok(manifest.errorCodes['F_' + k] && texts['cause.' + k] && texts['why.' + k], 'Erkennungsquote je Fehlertyp: ' + k);
});

test('Runden beim Überschlag', () => {
  assert.deepStrictEqual([A.rnd(44, 10), A.rnd(45, 10), A.rnd(46, 10), A.rnd(349, 100), A.rnd(350, 100), A.rnd(398, 100), A.rnd(207, 100)], [40, 50, 50, 300, 400, 400, 200]);
  for (let n = 1; n < 1000; n++) { assert.strictEqual(A.rnd(n, 10), rnd(n, 10)); assert.strictEqual(A.rnd(n, 100), rnd(n, 100)); }
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(2, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['erfinde', 'finde', 'gleich', 'kann', 'warum']);
});

console.log(n + ' Tests bestanden (b7_rechendetektiv).');
