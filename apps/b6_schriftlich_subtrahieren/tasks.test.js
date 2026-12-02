/* Generator- und Prüffunktions-Tests für B6 Schriftliche Subtraktion (T13.1, T13.2): node apps/b6_schriftlich_subtrahieren/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/scheme.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, S = LA.Scheme, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

/* ---------- unabhängige Rechnung: Subtraktion über Zahlen und Stellenwerte (nicht über die Komponente) ---------- */
const P10 = i => 10 ** i;
const dig = (n, i) => Math.floor(n / P10(i)) % 10;
const len = n => String(n).length;
/* Spalte i reicht nicht, wenn der untere Teil der zweiten Zahl größer ist als der untere Teil der ersten */
const needs = (a, b, i) => a % P10(i + 1) < b % P10(i + 1);
const borrows = (a, b) => { let c = 0; for (let i = 0; i < len(a); i++) if (needs(a, b, i)) c++; return c; };
/* Abziehen mit Entbündeln als Handlung: Stellenwert-Vorrat; fehlt etwas, wird das nächste vorhandene Stück links Schritt für Schritt in 10 kleinere gewechselt */
function entbuendeln(a, b) {
  const have = [], start = [], out = [];
  for (let i = 0; i < len(a); i++) { have.push(dig(a, i)); start.push(dig(a, i)); }
  const touched = have.map(() => false);
  for (let i = 0; i < have.length; i++) {
    const u = dig(b, i);
    while (have[i] < u) { let j = i + 1; while (have[j] === 0) j++; for (let k = j; k > i; k--) { have[k]--; have[k - 1] += 10; touched[k] = touched[k - 1] = true; } }
    out.push(have[i] - u);
  }
  return { work: have.map((v, i) => (touched[i] ? String(v) : '')), res: out };
}
/* Ergänzen als Handlung: zur unteren Zahl so viel dazulegen, bis die obere Ziffer erreicht ist; über 10 wird gebündelt (Übertrag) */
function ergaenzen(a, b) {
  const res = [], car = ['']; let c = 0;
  for (let i = 0; i < len(a); i++) { const u = dig(b, i) + c, t = dig(a, i); let r = 0; while ((u + r) % 10 !== t) r++; res.push(r); c = u + r >= 10 ? 1 : 0; car.push(c ? '1' : ''); }
  return { res, car: car.slice(0, len(a) + 1) };
}
const num = ds => Number(ds.slice().reverse().join(''));
/* typische Fehler */
const fKlein = (a, b) => num(String(a).split('').map((_, k) => k).map(i => Math.abs(dig(a, i) - dig(b, i))));
const fVergessen = (a, b) => num(String(a).split('').map((_, i) => (dig(a - b, i) + (i > 0 && needs(a, b, i - 1) ? 1 : 0)) % 10));
const fNull = (a, b) => { const ds = String(a).split('').map((_, i) => dig(a - b, i) + (dig(a, i) === 0 && i > 0 && needs(a, b, i - 1) ? 1 : 0)); return ds.some(x => x > 9) ? null : num(ds); };
const A_WORDS = /(^|[^a-zäöü])wechs|entbünd|wegnehm|durchgestr|sollen weg/i,      // „abwechselnd“ (Partnerspiel) ist kein Verfahrenswort
  E_WORDS = /übertrag|ergänz|plus wie viel|erweiter|gebündelt/i;
const cells = (ds, w) => { const c = new Array(w).fill(''); ds.forEach((x, i) => { if (i < w) c[i] = String(x); }); return c; };
function okNumbers(d, level, lp) {
  const F = lp === 'F', X = lp === 'Fuchs', c = borrows(d.a, d.b);
  assert.ok(d.a > d.b && d.b >= 11 && d.a - d.b >= (d.dec ? 50 : 11)); assert.strictEqual(d.diff, d.a - d.b); assert.strictEqual(!!d.dec, level === 5);
  if (level === 1) assert.strictEqual(c, 0); if (level === 2) assert.strictEqual(c, 1); if (level === 3) assert.ok(c >= 2); if (level === 5) assert.ok(c >= 1);
  if (level <= 3) assert.ok(!String(d.a).includes('0'), 'keine Null in der ersten Zahl vor Stufe 4');
  if (level === 4) assert.ok(String(d.a).split('').reverse().some((ch, i) => ch === '0' && (needs(d.a, d.b, i) || (i > 0 && needs(d.a, d.b, i - 1)))), 'eine Null ist am Rechnen beteiligt');
  if (level <= 2 && F) int(d.a, 31, 99); else if (level <= 3) int(d.a, 211, X && level === 3 ? 9999 : 999);
  if (level === 6) { int(d.a, 2005, 9999); int(d.b, 1005, 9898); assert.ok(c >= 1); }      // W-B6: bis 10 000
  if (level === 7) { int(d.a, 100050, 999999); int(d.b, 10050, 998998); assert.ok(c >= 2); }      // bis 1 000 000
  return c;
}
function okSub(t, level, lp, m) {
  const d = t.data, c = okNumbers(d, level, lp), w = A.str(d.a, d.dec).length;
  assert.strictEqual(d.m, m); assert.strictEqual(t.solution, d.diff);
  const sol = A.solState(d.a, d.b, d.dec, m);
  assert.strictEqual(S.number(sol.res), d.diff); assert.strictEqual(sol.res.length, w);
  if (m === 'a') { assert.deepStrictEqual(sol.ex, cells(entbuendeln(d.a, d.b).work, w), 'Wechselzeile wie beim Entbündeln mit Material'); assert.ok(sol.car.every(x => x === ''), 'beim Abziehen keine Übertragszeile'); }
  else { assert.deepStrictEqual(sol.car, cells(ergaenzen(d.a, d.b).car, w), 'Überträge wie beim Ergänzen mit Material'); assert.ok(sol.ex.every(x => x === ''), 'beim Ergänzen keine Wechselzeile'); }
  assert.strictEqual(sol.ex.filter(Boolean).length > 0 || sol.car.filter(Boolean).length > 0, c > 0);
  const mode = M[t.key[0] === 'm' ? 'material' : t.key[0] === 'b' ? 'begleitet' : t.key[0] === 's' ? 'selbst' : 'nullen'];
  const chk = n => mode.check(t, { res: cells(String(n).split('').reverse(), w), ex: [], car: [] });
  assert.ok(chk(d.diff).ok);
  if (c > 0) { assert.strictEqual(chk(fKlein(d.a, d.b)).errorCode, 'KLEIN_VON_GROSS'); const v = fVergessen(d.a, d.b), r = chk(v); assert.ok(!r.ok); if (v !== fKlein(d.a, d.b) && !((level === 4 || level >= 6) && r.errorCode === 'NULL_PROBLEM')) assert.strictEqual(r.errorCode, m === 'a' ? 'ENTBUENDELN_VERGESSEN' : 'UEBERTRAG_VERGESSEN'); }
  if (level === 4) { const v = fNull(d.a, d.b); if (v != null && v !== d.diff && v !== fKlein(d.a, d.b)) assert.strictEqual(chk(v).errorCode, 'NULL_PROBLEM'); }
  assert.ok(!chk(d.diff + 1).ok); assert.ok(!mode.check(t, { res: new Array(w).fill(''), ex: [], car: [] }).ok);
  // Sprechweise jeder Spalte stimmt rechnerisch
  if (!d.dec) for (let i = 0; i < len(d.a); i++) { const ci = A.colInfo(d.a, d.b, i, m); assert.strictEqual(ci.r, dig(d.diff, i)); if (m === 'a') { assert.strictEqual(ci.w - ci.u, ci.r); assert.strictEqual(ci.w, Number(entbuendeln(d.a, d.b).work[i] || dig(d.a, i))); assert.strictEqual(ci.x, ci.t < ci.u); } else { assert.strictEqual(ci.u + ci.r, ci.w); assert.strictEqual(ci.w % 10, dig(d.a, i)); assert.strictEqual(ci.x, ci.w >= 10); } assert.ok(A.sayCol(d.a, d.b, i, m).includes('Schreibe ' + ci.r)); }
  return 'c' + c + 'e' + d.diff % 10 % 4;
}
const VERIFY = {
  material: okSub, begleitet: okSub, selbst: okSub, nullen: okSub,
  probe(t, level, lp, m) {
    const d = t.data; okNumbers({ a: d.a, b: d.b, dec: 0, diff: d.a - d.b }, level, lp);
    assert.strictEqual(d.sum, d.claim + d.b); assert.strictEqual(d.right, d.sum === d.a); assert.strictEqual(d.right, d.claim === d.a - d.b);
    if (!d.right) assert.ok([fKlein(d.a, d.b), fVergessen(d.a, d.b)].includes(d.claim), 'falsches Ergebnis nach einem typischen Fehler');
    const sol = M.probe.solve(t); assert.strictEqual(S.number(sol.res), d.sum); assert.ok(sol.res.length >= len(d.sum));
    assert.strictEqual(M.probe.check(t, { res: sol.res, verdict: d.right ? 'nein' : 'ja' }).errorCode, 'PROBE_FALSCH'); assert.ok(!M.probe.check(t, { res: sol.res, verdict: null }).ok);
    assert.strictEqual(M.probe.check(t, { res: cells(String(d.sum + 10).split('').reverse(), sol.res.length), verdict: sol.verdict }).errorCode, 'PROBE_FALSCH'); assert.ok(!M.probe.check(t, { res: [], verdict: null }).errorCode);
    assert.ok(t.prompt.includes(d.claim + ' + ' + d.b));
    return (d.right ? 'ja' : 'nein') + d.sum % 3;
  },
  detektiv(t, level, lp, m) {
    const d = t.data; okNumbers({ a: d.a, b: d.b, dec: 0, diff: d.a - d.b }, level, lp);
    const models = { klein: fKlein(d.a, d.b), vergessen: fVergessen(d.a, d.b) }; if (m === 'a' && level === 4) models.null = fNull(d.a, d.b);
    assert.deepStrictEqual(t.choices.map(c => c.value), Object.keys(models).concat(['stimmt']));
    if (d.kind === 'stimmt') assert.strictEqual(d.shown, d.diff); else { assert.strictEqual(d.shown, models[d.kind]); assert.notStrictEqual(d.shown, d.diff); assert.strictEqual(Object.values(models).filter(x => x === d.shown).length, 1, 'nur ein Fehlermuster passt'); }
    assert.strictEqual(t.solution, d.kind);
    // die Auswertung im Schema würde denselben Fehlertyp melden
    if (d.kind !== 'stimmt') { const code = S.judgeSub(d.a, d.b, String(d.shown).split('').reverse(), m === 'a' ? 'abziehen' : 'ergaenzen'); assert.ok(d.kind === 'klein' ? code === 'KLEIN_VON_GROSS' : d.kind === 'null' ? code === 'NULL_PROBLEM' : ['ENTBUENDELN_VERGESSEN', 'UEBERTRAG_VERGESSEN', 'NULL_PROBLEM'].includes(code), d.kind + ' → ' + code); assert.notStrictEqual(dig(d.shown, d.col), dig(d.diff, d.col), 'Hinweis zeigt eine falsche Spalte'); }
    return d.kind + d.col;
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'spiegel' || k === 'warum') { assert.strictEqual(String(d.a).split('').reverse().join(''), String(d.b)); assert.strictEqual(d.a - d.b, 99 * d.vars.k); int(d.vars.k, 2, 8); if (k === 'spiegel') assert.strictEqual(t.solution, d.a - d.b); else { assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Begründe')); assert.strictEqual(d.vars.k * 100 - d.vars.k, d.a - d.b); } }
    if (k === 'kaprekar') { let n3 = d.ds.join(''), steps = 0; do { const s = n3.padStart(3, '0').split('').sort(), big = Number(s.slice().reverse().join('')), small = Number(s.join('')); n3 = String(big - small); steps++; assert.ok(steps < 10); } while (n3 !== '495'); assert.strictEqual(t.solution, steps); int(steps, 1, 6); assert.strictEqual(d.chain.length, steps); for (const c of d.chain) assert.strictEqual(c[0] - c[1], c[2]); assert.ok(d.chain.every(c => c[2] >= 100), 'keine Ergebnisse mit führender Null'); }
    if (k === 'finde') { assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards.map(c => c.join())).size, 6); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (c[0] - c[1] === d.vars.r ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 2, 3); assert.ok(t.prompt.includes('Finde alle')); for (const c of d.cards) { assert.strictEqual(String(c[0]).split('').reverse().join('').padStart(3, '0').slice(-3), String(c[1]).padStart(3, '0')); assert.ok(c[0] > c[1] && c[1] >= 100); } }
    if (k === 'groesste') { assert.strictEqual(new Set(d.ds).size, 6); let best = null; const perm = (rest, acc) => { if (acc.length === 6) { const x = acc[0] * 100 + acc[1] * 10 + acc[2], y = acc[3] * 100 + acc[4] * 10 + acc[5]; if (x > y && (best == null || (d.which === 'max' ? x - y > best : x - y < best))) best = x - y; return; } rest.forEach((v, i) => perm(rest.filter((_, q) => q !== i), acc.concat(v))); }; if (CHECKED[d.which + d.ds.join('')] == null) { perm(d.ds, []); CHECKED[d.which + d.ds.join('')] = best; } assert.strictEqual(t.solution, CHECKED[d.which + d.ds.join('')]); assert.strictEqual(d.vars.x - d.vars.y, t.solution); }
    return k;
  }
};
const CHECKED = {};
const COMP = { material: 'verstehen', begleitet: 'verstehen', selbst: 'verfahren', nullen: 'verfahren', probe: 'pruefen', detektiv: 'pruefen', forscher: 'forschen' };
const LIMIT = { material: 0.5, begleitet: 0.5, selbst: 0.5, nullen: 0.5, detektiv: 0.4 };      // Klassen: Zahl der Wechsel und Endziffer – in den Stufen 1 und 2 ist die Zahl der Wechsel fest
const pools = {};

for (const VERF of ['abziehen', 'ergaenzen']) {
A.setSetting('verfahren', VERF);
const MM = VERF === 'abziehen' ? 'a' : 'e';
const VOCAB = set => { for (const x of set) assert.ok(!(MM === 'a' ? E_WORDS : A_WORDS).test(x), 'Verfahren gemischt (' + VERF + '): ' + x); };
for (const meta of manifest.modes.filter(m => !m.free)) {
  const mode = M[meta.id];
  for (const level of meta.levels) for (const lp of meta.profiles) {
    test(`Generator ${meta.id} · ${VERF} · Stufe ${level} · Profil ${lp}: ${N} Aufgaben`, () => {
      const rng = LA.rng.mulberry32(level * 131 + lp.length * 7 + meta.id.length);
      const classes = {}, keys = new Set(), texts_all = new Set();
      for (let i = 0; i < N; i++) {
        const t = mode.generate(level, lp, rng);
        const cls = VERIFY[meta.id](t, level, lp, MM);
        classes[cls] = (classes[cls] || 0) + 1; keys.add(t.key);
        assert.strictEqual(t.meta.competence, COMP[meta.id]);
        const sol = mode.solve(t), r = mode.check(t, sol);
        assert.ok(r.ok, 'check lehnt die Musterlösung ab: ' + t.key);
        const texts = [t.prompt, mode.label(t), r.praise || mode.praise(t)].concat(t.hints.map(h => h.text), (t.choices || []).map(c => c.label));
        for (const x of texts) { texts_all.add(x);
          assert.ok(typeof x === 'string' && x.length > 0 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`);
        }
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
        if (mode.brief) assert.ok(String(mode.brief(sol, t)).length > 0);
        if (t.answerType === 'number') { assert.ok(String(t.solution).length <= t.maxLen); assert.ok(!mode.check(t, t.solution + 1).ok); }
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= (LIMIT[meta.id] || 0.30), `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 240)})`);
      pools[meta.id + level + lp] = keys.size; VOCAB(texts_all);
      const a = LA.rng.mulberry32(5), c = LA.rng.mulberry32(5);
      for (let i = 0; i < 300; i++) assert.strictEqual(mode.generate(level, lp, a).key, mode.generate(level, lp, c).key, 'nicht deterministisch');
    });
  }
}

test('Runden: keine Wiederholung derselben Aufgabe, solange der Vorrat reicht', () => {
  for (const meta of manifest.modes.filter(m => !m.free)) for (const level of meta.levels) for (const [lp, size] of [['F', 5], ['S', 8], ['Fuchs', 6]]) {
    if (!meta.profiles.includes(lp)) continue;
    for (let seed = 1; seed <= 100; seed++) {
      const r = new LA.engine.Round({ appId: 'b6', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});


}

test('Abnahme B6: beide Verfahren vollständig und fehlerfrei – alle dreistelligen Aufgaben und Stichproben bis 9999', () => {
  let count = 0;
  const one = (a, b) => {
    const t = S.sub(a, b), w = len(a), ent = entbuendeln(a, b), erg = ergaenzen(a, b);
    assert.strictEqual(num(t.res), a - b); assert.deepStrictEqual(t.res, ent.res); assert.deepStrictEqual(t.res, erg.res);
    // Abziehen: Wechselzeile, und mit ihr geht jede Spalte auf
    const ex = S.exchange(a, b); assert.deepStrictEqual(ex, ent.work);
    for (let i = 0; i < w; i++) { const top = ex[i] !== '' ? Number(ex[i]) : dig(a, i), r = top - dig(b, i); assert.ok(r >= 0 && r <= 9); assert.strictEqual(r, dig(a - b, i)); }
    // der Wert der ersten Zahl bleibt beim Wechseln gleich
    assert.strictEqual(ex.reduce((s, x, i) => s + (x !== '' ? Number(x) : dig(a, i)) * P10(i), 0), a);
    // Ergänzen: Überträge, und Spalte für Spalte ist untere Zahl + Übertrag + Ergebnis = obere Ziffer (plus 10)
    const car = S.carrySub(a, b); assert.deepStrictEqual(car, erg.car);
    for (let i = 0; i < w; i++) { const s = dig(b, i) + (car[i] ? 1 : 0) + dig(a - b, i); assert.strictEqual(s % 10, dig(a, i)); assert.strictEqual(s >= 10, car[i + 1] === '1' || (i === w - 1 && false)); }
    assert.strictEqual(S.judgeSub(a, b, String(a - b).split('').reverse(), 'abziehen'), null);
    count++;
  };
  for (let a = 101; a <= 999; a++) for (let b = 100; b < a; b += (a % 7 === 0 ? 1 : 3)) one(a, b);
  const rng = LA.rng.mulberry32(21);
  for (let i = 0; i < 60000; i++) { const a = rng.int(1000, 9999), b = rng.int(1, a - 1); one(a, b); }
  for (const [a, b] of [[500, 237], [1000, 1], [1000, 999], [9000, 8999], [703, 458], [1003, 997], [4000, 2345], [10000, 1]]) one(a, b);
  assert.ok(count > 150000);
  assert.deepStrictEqual([S.exchange(523, 178), S.exchange(500, 237), S.exchange(1000, 364), S.exchange(789, 123), S.carrySub(523, 178), S.carrySub(500, 237)], [['13', '11', '4'], ['10', '9', '4'], ['10', '9', '9', '0'], ['', '', ''], ['', '1', '1', ''], ['', '1', '1', '']]);
});

test('Abnahme B6: Verfahren nie gemischt – Texte, Schema und Einstellung', () => {
  const texts = require('./texts.json');
  for (const [k, v] of Object.entries(texts)) {
    if (/\.a$/.test(k)) assert.ok(!E_WORDS.test(v), 'Abziehen-Text mit Ergänzen-Wort: ' + k);
    else if (/\.e$/.test(k)) assert.ok(!A_WORDS.test(v), 'Ergänzen-Text mit Abziehen-Wort: ' + k);
    else assert.ok(!A_WORDS.test(v) && !E_WORDS.test(v), 'gemeinsamer Text mit Verfahrenswort: ' + k + ' → ' + v);
  }
  for (const x of manifest.modes.map(m => m.title).concat(manifest.levels.map(l => l.title), [manifest.title, manifest.subtitle])) assert.ok(!A_WORDS.test(x) && !E_WORDS.test(x), 'Kindertext im Manifest mit Verfahrenswort: ' + x);
  // Pflicht-Einstellung ohne Voreinstellung; Wahl nur zwischen den beiden Verfahren
  assert.strictEqual(manifest.settings.verfahren, ''); assert.deepStrictEqual(manifest.requiredSettings, ['verfahren']); assert.deepStrictEqual(manifest.settingsInfo.verfahren.options.map(o => o[0]), ['abziehen', 'ergaenzen']);
  // dieselbe Aufgabe: je Verfahren nur die eigene Hilfszeile
  A.setSetting('verfahren', 'abziehen'); assert.strictEqual(A.method(), 'a'); const ta = M.selbst.generate(3, 'S', LA.rng.mulberry32(4));
  A.setSetting('verfahren', 'ergaenzen'); assert.strictEqual(A.method(), 'e'); const te = M.selbst.generate(3, 'S', LA.rng.mulberry32(4));
  assert.deepStrictEqual([ta.data.a, ta.data.b], [te.data.a, te.data.b]); assert.notStrictEqual(ta.hints[0].text, te.hints[0].text); assert.notStrictEqual(ta.key, te.key);
  const sa = M.selbst.solve(ta), se = M.selbst.solve(te); assert.ok(sa.ex.some(Boolean) && !sa.car.some(Boolean) && se.car.some(Boolean) && !se.ex.some(Boolean)); assert.deepStrictEqual(sa.res, se.res);
  A.setSetting('verfahren', undefined);
});

test('Fehlertypen der Subtraktion', () => {
  const j = (a, b, n, m) => S.judgeSub(a, b, String(n).split('').reverse(), m || 'abziehen');
  assert.deepStrictEqual([j(523, 178, 455), j(523, 178, 355), j(523, 178, 355, 'ergaenzen'), j(523, 178, 445), j(500, 237, 273), j(500, 237, 373), j(500, 237, 337), j(523, 178, 345), j(523, 178, 300), j(72, 38, 46), j(72, 38, 44)],
    ['KLEIN_VON_GROSS', 'ENTBUENDELN_VERGESSEN', 'UEBERTRAG_VERGESSEN', 'ENTBUENDELN_VERGESSEN', 'NULL_PROBLEM', 'ENTBUENDELN_VERGESSEN', 'KLEIN_VON_GROSS', null, undefined, 'KLEIN_VON_GROSS', 'ENTBUENDELN_VERGESSEN']);
  assert.strictEqual(S.judgeSub(523, 178, ['', '', ''], 'abziehen'), undefined);
  // führende Lücke statt 0 zählt als richtig geschrieben
  assert.strictEqual(S.number(['5', '4', '']), 45);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['KLEIN_VON_GROSS', 'ENTBUENDELN_VERGESSEN', 'UEBERTRAG_VERGESSEN', 'NULL_PROBLEM', 'PROBE_FALSCH'].includes(c));
});

test('Forscher: fünf Aufgabenarten; Geheimnis der 495', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(3, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['finde', 'groesste', 'kaprekar', 'spiegel', 'warum']);
  // jede Ziffernwahl (nicht alle gleich) endet bei 495
  for (let a = 0; a <= 9; a++) for (let b = 0; b <= 9; b++) for (let c = 0; c <= 9; c++) { if (a === b && b === c) continue; const ch = A.kaprekar([a, b, c]); assert.strictEqual(ch[ch.length - 1][2], 495); assert.ok(ch.length <= 6); }
  assert.deepStrictEqual(A.kaprekar([8, 5, 3]), [[853, 358, 495]]);
  assert.deepStrictEqual([A.extremes([1, 2, 3, 4, 5, 6]).max, A.extremes([1, 2, 3, 4, 5, 6]).min], [[654, 123, 531], [412, 365, 47]]);
});

console.log(n + ' Tests bestanden (b6_schriftlich_subtrahieren).');
