/* Generator- und Prüffunktions-Tests für E3 Kalender (T13.1, T13.2): node apps/e3_kalender/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/calendar.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, CA = globalThis.LA.Calendar, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const texts = require('./texts.json');
const WD = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'], MO = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
/* unabhängig: Kalender über die Datumsrechnung der Laufzeitumgebung (UTC) */
const js = dt => new Date(Date.UTC(dt.y, dt.m - 1, dt.d));
const wdOf = dt => (js(dt).getUTCDay() + 6) % 7;
const daysOf = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const between = (a, b) => Math.round((js(b) - js(a)) / 86400000);
const okDate = dt => { int(dt.y, 2020, 2035); int(dt.m, 1, 12); int(dt.d, 1, daysOf(dt.y, dt.m)); };
const m7 = n => ((n % 7) + 7) % 7;
const VERIFY = {
  ordnen(t, level, lp) {
    const s = t.solution; int(s.length, lp === 'F' ? 4 : lp === 'S' ? 5 : 7, lp === 'F' ? 4 : 7); for (let i = 1; i < s.length; i++) assert.strictEqual(WD.indexOf(s[i]), m7(WD.indexOf(s[i - 1]) + 1), 'aufeinanderfolgende Wochentage');
    assert.deepStrictEqual(t.data.cards.slice().sort(), s.slice().sort()); assert.notDeepStrictEqual(t.data.cards, s); assert.ok(t.prompt.includes('Beginne mit ' + s[0]));
    const back = [s[0]].concat(s.slice(1).map((_, i) => WD[m7(WD.indexOf(s[0]) - i - 1)])); if (s.length === 7) assert.strictEqual(M.ordnen.check(t, back).errorCode, 'TAG_RICHTUNG'); assert.ok(!M.ordnen.check(t, s.slice(1)).ok);
    return 's' + WD.indexOf(s[0]);
  },
  gestern(t, level, lp) {
    const d = t.data; int(d.today, 0, 6); assert.ok([-2, -1, 1, 2].includes(d.rel)); assert.strictEqual(t.solution, WD[m7(d.today + d.rel)]);
    assert.ok(t.choices.some(c => c.value === t.solution)); assert.strictEqual(new Set(t.choices.map(c => c.value)).size, t.choices.length); int(t.choices.length, 3, 4); assert.ok(!t.choices.some(c => c.value === WD[d.today]), 'heute steht nicht zur Wahl');
    assert.strictEqual(M.gestern.check(t, WD[m7(d.today - d.rel)]).errorCode, 'TAG_RICHTUNG'); assert.ok(t.prompt.includes(WD[d.today]) && t.prompt.includes(texts['rel.' + d.rel])); assert.strictEqual(/war/.test(t.prompt), d.rel < 0);
    return 'r' + d.rel + (d.today % 2);
  },
  monate(t, level, lp) {
    const d = t.data; int(d.m, 1, 12); assert.ok(t.prompt.includes(MO[d.m - 1]));
    if (d.kind === 'nach') { assert.strictEqual(t.solution, d.m === 12 ? 1 : d.m + 1); assert.strictEqual(M.monate.check(t, d.m === 1 ? 12 : d.m - 1).errorCode, 'TAG_RICHTUNG'); }
    if (d.kind === 'vor') { assert.strictEqual(t.solution, d.m === 1 ? 12 : d.m - 1); assert.strictEqual(M.monate.check(t, d.m === 12 ? 1 : d.m + 1).errorCode, 'TAG_RICHTUNG'); }
    if (d.kind === 'nummer') { assert.strictEqual(t.solution, MO.indexOf(d.vars.monat) + 1); assert.ok(level === 2); }
    if (d.kind === 'zeit') assert.strictEqual(t.solution, [3, 4, 5].includes(d.m) ? 'fruehling' : [6, 7, 8].includes(d.m) ? 'sommer' : [9, 10, 11].includes(d.m) ? 'herbst' : 'winter');
    assert.ok(!M.monate.check(t, null).ok);
    return d.kind + (d.m % 3);
  },
  datum(t, level, lp) {
    const d = t.data, dt = d.dt; okDate(dt); assert.strictEqual(d.vars.tag, WD[wdOf(dt)], 'Wochentag stimmt mit dem Kalender überein'); assert.strictEqual(d.vars.datum, dt.d + '. ' + MO[dt.m - 1]);
    if (d.kind === 'lesen') { assert.deepStrictEqual(t.solution, [dt.d, dt.m]); assert.ok(M.datum.check(t, [String(dt.d), String(dt.m)]).ok); if (dt.d !== dt.m) assert.strictEqual(M.datum.check(t, [dt.m, dt.d]).errorCode, 'DATUM_VERTAUSCHT'); assert.ok(lp !== 'F'); }
    if (d.kind === 'finden') { assert.strictEqual(t.solution, dt.d); assert.ok(t.prompt.includes(d.vars.datum)); assert.ok(!M.datum.check(t, null).ok); }
    if (d.kind === 'wochentag') { assert.strictEqual(t.solution, WD[wdOf(dt)]); assert.ok(t.choices.some(c => c.value === t.solution)); assert.strictEqual(new Set(t.choices.map(c => c.value)).size, t.choices.length); }
    return d.kind + (dt.m % 2);
  },
  tage(t, level, lp) {
    const d = t.data; okDate(d.from); okDate(d.to); assert.ok(between(d.from, d.to) > 0); assert.strictEqual(d.from.y, d.to.y);
    if (d.kind === 'wochen') { assert.strictEqual(between(d.from, d.to), 7 * d.w); assert.strictEqual(d.to.m, d.from.m, 'bleibt im selben Monatsblatt'); assert.strictEqual(t.solution, d.to.d); assert.strictEqual(wdOf(d.from), wdOf(d.to)); }
    else { assert.strictEqual(t.solution, between(d.from, d.to)); assert.strictEqual(d.to.m, d.kind === 'im' ? d.from.m : d.from.m + 1); assert.strictEqual(M.tage.check(t, t.solution + 1).errorCode, 'TAGE_MITGEZAEHLT'); if (d.kind === 'ueber') { assert.ok(lp !== 'F'); assert.ok(t.hints[0].text.includes(MO[d.from.m - 1] + ' hat ' + daysOf(d.from.y, d.from.m) + ' Tage')); } }
    assert.ok(t.prompt.includes(d.from.d + '. ' + MO[d.from.m - 1]));
    return d.kind + (t.solution % 3);
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'dreizehn') { // an echten Monaten bestätigt
      let seen = 0; for (let y = 2020; y <= 2035 && !seen; y++) for (let m = 1; m <= 12; m++) if (wdOf({ y, m, d: 1 }) === d.wd) { assert.strictEqual(t.solution, WD[wdOf({ y, m, d: 13 })]); seen++; break; } assert.ok(seen); }
    if (k === 'warum') { assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Begründe')); }
    if (k === 'lang') { assert.strictEqual(d.cards.length, 8); assert.deepStrictEqual(t.solution, d.cards.map((m, i) => (daysOf(2025, m) === d.want ? i : -1)).filter(i => i >= 0)); assert.ok(t.solution.length >= 2); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'februar') { int(d.y, 2020, 2035); assert.strictEqual(t.solution, daysOf(d.y, 2)); assert.strictEqual(/Schaltjahr\. Der Februar hat 29/.test(t.hints[1].text), t.solution === 29); }
    if (k === 'erster') { assert.strictEqual(t.solution, WD[wdOf({ y: d.y, m: d.m + 1, d: 1 })]); assert.strictEqual(d.vars.tag, WD[wdOf({ y: d.y, m: d.m, d: 1 })]); assert.strictEqual(d.vars.n, daysOf(d.y, d.m)); assert.strictEqual(d.vars.rest, d.vars.n - 28); assert.ok(d.vars.rest >= 1); }
    return k;
  }
};
/* Erweiterung 1.1 (W-E3): Zeitspannen zwischen zwei Daten – Tage unabhängig durch Abzählen im Kalender */
const countDays = (a, b, incl) => { let n = 0, y = a.y, m = a.m, d = a.d; const dim = (yy, mm) => new Date(yy, mm, 0).getDate(); if (!incl) { d++; if (d > dim(y, m)) { d = 1; m++; if (m > 12) { m = 1; y++; } } } for (;;) { n++; if (y === b.y && m === b.m && d === b.d) return n; d++; if (d > dim(y, m)) { d = 1; m++; if (m > 12) { m = 1; y++; } } if (n > 400) throw new Error('zu lang'); } };
VERIFY.zeitraum = (t, level, lp) => {
  const d = t.data, n = countDays(d.from, d.to, d.incl);
  assert.strictEqual(d.n, n, 'Tage abgezählt (' + (d.incl ? 'einschließlich' : 'ohne Starttag') + ')');
  if (t.kind === 'wochen') assert.deepStrictEqual(t.solution, [[Math.floor(n / 7), n % 7]]); else assert.strictEqual(t.solution, n);
  assert.ok(t.prompt.includes(d.incl ? 'einschließlich' : 'zählt nicht'), 'Zählweise wird ausdrücklich genannt');
  const wrong = d.incl ? n - 1 : n + 1, ans = t.kind === 'wochen' ? [[Math.floor(wrong / 7), wrong % 7]] : wrong;
  assert.strictEqual(M.zeitraum.check(t, ans).errorCode, d.incl ? 'ZAEHLWEISE' : 'TAGE_MITGEZAEHLT');
  return t.kind + n % 5;
};
const COMP = { ordnen: 'woche', gestern: 'woche', monate: 'jahr', datum: 'datum', tage: 'datum', forscher: 'forschen', zeitraum: 'datum' };
const LIMIT = { gestern: 0.4, monate: 0.4, datum: 0.4, tage: 0.4, ordnen: 0.4, zeitraum: 0.3 };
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
      const r = new LA.engine.Round({ appId: 'e3', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});




test('Abnahme E3: Kalenderberechnung korrekt für 2020–2035 (Schaltjahre)', () => {
  let n2 = 0;
  for (let y = 2019; y <= 2036; y++) {
    assert.strictEqual(CA.isLeap(y), daysOf(y, 2) === 29); let total = 0;
    for (let m = 1; m <= 12; m++) { assert.strictEqual(CA.daysIn(y, m), daysOf(y, m)); total += CA.daysIn(y, m); for (let d = 1; d <= daysOf(y, m); d++) { const dt = { y, m, d }; assert.strictEqual(CA.weekday(dt), wdOf(dt), y + '-' + m + '-' + d); assert.deepStrictEqual(CA.fromNum(CA.num(dt)), dt); assert.strictEqual(CA.diff({ y: 2020, m: 1, d: 1 }, dt), between({ y: 2020, m: 1, d: 1 }, dt)); const nx = CA.add(dt, 1), jn = new Date(js(dt).getTime() + 86400000); assert.deepStrictEqual(nx, { y: jn.getUTCFullYear(), m: jn.getUTCMonth() + 1, d: jn.getUTCDate() }); assert.ok(CA.valid(dt)); n2++; } }
    assert.strictEqual(total, CA.isLeap(y) ? 366 : 365);
  }
  assert.ok(n2 > 6500);
  assert.deepStrictEqual([2020, 2024, 2028, 2032].map(CA.isLeap), [true, true, true, true]); assert.deepStrictEqual([2021, 2022, 2023, 2025, 2026, 2027, 2029, 2030, 2031, 2033, 2034, 2035, 2100, 1900].map(CA.isLeap).includes(true), false); assert.ok(CA.isLeap(2000));
  assert.deepStrictEqual([CA.DAYS[CA.weekday({ y: 2027, m: 5, d: 1 })], CA.DAYS[CA.weekday({ y: 2024, m: 2, d: 29 })], CA.valid({ y: 2023, m: 2, d: 29 }), CA.valid({ y: 2024, m: 2, d: 29 }), CA.valid({ y: 2025, m: 4, d: 31 }), CA.fmt({ y: 2025, m: 3, d: 14 }), CA.fmt({ y: 2025, m: 3, d: 14 }, true)], ['Samstag', 'Donnerstag', false, true, false, '14. März 2025', '14.3.']);
  assert.deepStrictEqual([1, 2, 3, 6, 9, 12].map(CA.season), ['winter', 'winter', 'fruehling', 'sommer', 'herbst', 'winter']);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['TAG_RICHTUNG', 'TAG_EINS_DANEBEN', 'DATUM_VERTAUSCHT', 'TAGE_MITGEZAEHLT', 'ZAEHLWEISE'].includes(c));
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(2, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['dreizehn', 'erster', 'februar', 'lang', 'warum']);
});

console.log(n + ' Tests bestanden (e3_kalender).');
