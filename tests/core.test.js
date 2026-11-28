/* Tests der Kernlogik (ohne Browser): node tests/core.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const core = f => require(path.join(__dirname, '..', 'core', f));
globalThis.LA_DATA = { manifest: {}, texts: require('../core/texts.json'), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'embed.js', 'scorm.js'].forEach(core);
const LA = globalThis.LA;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };

test('zahlwort: Liste 0–1 000 000', () => {
  const list = { 0: 'null', 1: 'eins', 7: 'sieben', 10: 'zehn', 11: 'elf', 12: 'zwölf', 13: 'dreizehn', 16: 'sechzehn', 17: 'siebzehn', 19: 'neunzehn',
    20: 'zwanzig', 21: 'einundzwanzig', 30: 'dreißig', 31: 'einunddreißig', 46: 'sechsundvierzig', 47: 'siebenundvierzig', 60: 'sechzig', 66: 'sechsundsechzig',
    70: 'siebzig', 77: 'siebenundsiebzig', 99: 'neunundneunzig', 100: 'hundert', 101: 'hunderteins', 110: 'hundertzehn', 121: 'hunderteinundzwanzig',
    200: 'zweihundert', 301: 'dreihunderteins', 495: 'vierhundertfünfundneunzig', 999: 'neunhundertneunundneunzig', 1000: 'tausend', 1001: 'tausendeins',
    1100: 'tausendeinhundert', 2000: 'zweitausend', 2021: 'zweitausendeinundzwanzig', 10000: 'zehntausend', 21000: 'einundzwanzigtausend',
    100000: 'hunderttausend', 101000: 'hunderteintausend', 999999: 'neunhundertneunundneunzigtausendneunhundertneunundneunzig', 1000000: 'eine Million' };
  for (const [k, v] of Object.entries(list)) assert.strictEqual(LA.speech.zahlwort(+k), v, k);
  const seen = new Set();
  for (let i = 0; i <= 1000; i++) { const w = LA.speech.zahlwort(i); assert.ok(/^[a-zäöüß]+$/.test(w), i + ' ' + w); assert.ok(!seen.has(w), 'doppelt ' + w); seen.add(w); }
});

test('sayable: Rechenzeichen werden sprechbar', () => {
  assert.strictEqual(LA.speech.sayable('7 · 8 = ___'), '7 mal 8 gleich Lücke');
  assert.strictEqual(LA.speech.sayable('13 − 5'), '13 minus 5');
  assert.strictEqual(LA.speech.sayable('14 : 4'), '14 geteilt durch 4');
  assert.strictEqual(LA.speech.sayable('8 + 5'), '8 plus 5');
});

test('rng: mulberry32 ist reproduzierbar, Grenzen stimmen', () => {
  const a = LA.rng.mulberry32(42), b = LA.rng.mulberry32(42), c = LA.rng.mulberry32(43);
  const sa = Array.from({ length: 50 }, () => a.next()), sb = Array.from({ length: 50 }, () => b.next()), sc = Array.from({ length: 50 }, () => c.next());
  assert.deepStrictEqual(sa, sb); assert.notDeepStrictEqual(sa, sc);
  const r = LA.rng.mulberry32(1); const seen = new Set();
  for (let i = 0; i < 5000; i++) { const x = r.int(3, 7); assert.ok(x >= 3 && x <= 7); seen.add(x); }
  assert.strictEqual(seen.size, 5);
  assert.deepStrictEqual(LA.rng.mulberry32(5).shuffle([1, 2, 3, 4, 5]).sort(), [1, 2, 3, 4, 5]);
  assert.strictEqual(LA.rng.seedFrom('123'), 123);
  assert.strictEqual(LA.rng.seedFrom('klasse2a'), LA.rng.seedFrom('klasse2a'));
  const f = LA.rng.fair.int(1, 6); assert.ok(f >= 1 && f <= 6);
});

test('embed: URL-Parameter', () => {
  const p = LA.embed.parse('?profil=F&modus=blitz&stufe=4&runde=5&embed=1&lock=1&seed=abc');
  assert.deepStrictEqual(p, { profil: 'F', modus: 'blitz', stufe: 4, runde: 5, embed: true, lock: true, seed: 'abc', werkzeug: false });
  assert.strictEqual(LA.embed.parse('?profil=fuchs').profil, 'Fuchs');
  assert.strictEqual(LA.embed.parse('?profil=x&runde=99&stufe=abc').profil, null);
  assert.strictEqual(LA.embed.parse('?runde=99').runde, null);
  assert.strictEqual(LA.embed.parse('?werkzeug=1').werkzeug, true);
  const msg = LA.embed.message({ app: 'a1', mode: 'blitz', level: 4, correct: 7, total: 8, withHelp: 1, errors: { 'Z±1': 1 }, durationMs: 93000, pct: 0.875, stars: 2 });
  assert.deepStrictEqual(msg, { type: 'ggs-lernapp-result', version: 1, app: 'a1', mode: 'blitz', level: 4, correct: 7, total: 8, withHelp: 1, errors: { 'Z±1': 1 }, durationMs: 93000 });
});

const memBackend = () => { const m = {}; return { m, getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; };

test('storage: Schlüssel, Version, Migration, Fallback auf Arbeitsspeicher', () => {
  const be = memBackend();
  assert.strictEqual(LA.storage.init('a1', be), true);
  LA.storage.save('profiles', { profiles: [] });
  assert.ok('ggs-lernapps:v1:a1:profiles' in be.m);
  assert.strictEqual(JSON.parse(be.m['ggs-lernapps:v1:a1:profiles']).v, 1);
  be.m['ggs-lernapps:v1:a1:alt'] = JSON.stringify({ cur: { x: 2 } });           // Stand ohne Versionsfeld
  assert.deepStrictEqual(LA.storage.load('alt'), { cur: { x: 2 }, v: 1 });
  be.m['ggs-lernapps:v1:a1:kaputt'] = '{nicht json';
  assert.strictEqual(LA.storage.load('kaputt'), null);
  const broken = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceeded'); }, removeItem() {} };
  assert.strictEqual(LA.storage.init('a1', broken), false);
  assert.strictEqual(LA.storage.persistent, false);
  LA.storage.save('p1', { stars: 3 });
  assert.strictEqual(LA.storage.load('p1').stars, 3);                             // läuft im Arbeitsspeicher weiter
  // Speicher fällt erst später aus (z. B. voll)
  const be2 = memBackend(); LA.storage.init('a1', be2);
  be2.setItem = () => { throw new Error('voll'); };
  assert.strictEqual(LA.storage.save('p2', { stars: 1 }), false);
  assert.strictEqual(LA.storage.persistent, false);
  assert.strictEqual(LA.storage.load('p2').stars, 1);
});

const manifest = {
  id: 't1', settings: { x: 1 },
  modes: [{ id: 'mat', phase: 1 }, { id: 'augenzu', phase: 3 }, { id: 'sym', phase: 4 }, { id: 'zeit', phase: 4, timed: true }, { id: 'fuchs', profiles: ['Fuchs'] }],
  levels: [{ id: 1 }, { id: 2 }, { id: 3 }],
  errorCodes: { 'Z±1': 'Zählfehler um eins' },
  competences: [{ id: 'k1', title: 'Kompetenz 1', modes: ['mat', 'augenzu', 'sym'], hefte: { standard: ['K1-3 S. ?'], F: [] } }]
};

test('profiles: anlegen, ändern, löschen, Export/Import', () => {
  LA.data.manifest = manifest;
  LA.storage.init('t1', memBackend());
  const P = LA.profiles; P.load();
  assert.strictEqual(P.settings.roundF, 5); assert.strictEqual(P.settings.roundS, 8); assert.strictEqual(P.settings.roundFuchs, 6);
  assert.strictEqual(P.settings.app.x, 1);
  const mia = P.add({ name: '  Mia  ', lp: 'F' }), ben = P.add({ name: 'Ben', animal: 'hund', lp: 'Fuchs' });
  assert.strictEqual(mia.name, 'Mia'); assert.strictEqual(P.add({ name: '   ' }), null);
  assert.strictEqual(P.roundSize('F'), 5); assert.strictEqual(P.roundSize('Fuchs'), 6);
  P.saveData(mia.id, Object.assign(P.freshData(), { stars: 7 }));
  const exp = JSON.parse(JSON.stringify(P.exportAll(true)));
  assert.strictEqual(exp.type, 'ggs-lernapps-export'); assert.strictEqual(exp.data[mia.id].stars, 7);
  P.remove(mia.id); P.remove(ben.id);
  assert.strictEqual(P.list().length, 0); assert.strictEqual(LA.storage.load(mia.id), null);
  const res = P.importAll(exp);
  assert.deepStrictEqual([res.ok, res.added, res.data], [true, 2, 1]);
  assert.strictEqual(P.loadData(mia.id).stars, 7);
  // Klassenliste in einer anderen App übernehmen: nur Profile, keine Arbeitsstände
  LA.storage.init('t2', memBackend()); P.load();
  const res2 = P.importAll(exp);
  assert.deepStrictEqual([res2.ok, res2.added, res2.data, res2.sameApp], [true, 2, 0, false]);
  assert.strictEqual(P.list().find(p => p.name === 'Ben').lp, 'Fuchs');
  assert.strictEqual(P.importAll({ foo: 1 }).ok, false);
});

/* Test-Modus: Aufgabe „a + b“, Antwort Zahl. */
const mode = {
  generate(level, lp, rng) { const a = rng.int(1, 9), b = rng.int(1, 9); return { key: a + '+' + b, swapKey: b + '+' + a, solution: a + b, meta: { competence: 'k1' } }; },
  check(task, ans) { return ans === task.solution ? { ok: true } : Math.abs(ans - task.solution) === 1 ? { ok: false, errorCode: 'Z±1' } : { ok: false }; }
};
const newRound = (size, seed) => { let clock = 0; return new LA.engine.Round({ appId: 't1', modeId: 'sym', mode, level: 1, lp: 'S', size, rng: LA.rng.mulberry32(seed || 1), now: () => (clock += 1000) }); };

test('engine: Rückmeldestufen grün / nochmal / Hilfe 1 / Hilfe 2', () => {
  const r = newRound(3);
  let t = r.next();
  assert.strictEqual(r.submit(t.solution).result, 'ok');
  t = r.next();
  assert.strictEqual(r.submit(t.solution + 1).result, 'again');
  assert.strictEqual(r.submit(t.solution + 5).result, 'hint1');
  assert.strictEqual(r.submit(t.solution).result, 'ok');             // mit Hilfe gelöst
  t = r.next();
  assert.strictEqual(r.submit(0).result, 'again');
  assert.strictEqual(r.submit(0).result, 'hint1');
  assert.strictEqual(r.submit(0).result, 'solution');                 // Lösung mit Weg
  assert.strictEqual(r.submit(t.solution), null);                     // Aufgabe ist abgeschlossen
  // zwei Aufgaben mit Hilfe → kommen am Ende in veränderter Form erneut
  const keys = r.entries.map(e => e.task);
  const r1 = r.next(), r2 = (r.submit(r1.solution), r.next());
  assert.ok(r1.rep && r2.rep); assert.ok(!keys.includes(r1.key) && !keys.includes(r2.key));
  r.submit(r2.solution - 1); r.submit(r2.solution);                   // Wiederholung mit einem Fehler → nicht nochmals wiederholen
  assert.strictEqual(r.next(), null); assert.ok(r.finished);
  const s = r.summary();
  assert.deepStrictEqual([s.correct, s.total, s.withHelp, s.repeats, s.stars], [1, 3, 2, 2, 0]);
  assert.strictEqual(s.errors['Z±1'], 2); assert.strictEqual(s.errors.SONST, 4);
  const e = r.entries[1];
  assert.deepStrictEqual([e.ok, e.tries, e.hint, e.err.length, e.c, e.app, e.mode, e.level], [true, 3, 1, 2, 'k1', 't1', 'sym', 1]);
  assert.deepStrictEqual([r.entries[2].ok, r.entries[2].hint, r.entries[2].tries], [false, 2, 3]);
  assert.strictEqual(r.entries[3].rep, 1);
});

test('engine: Hilfe auf Wunsch, 3 Fehler in Folge, Sterne', () => {
  const r = newRound(4);
  let t = r.next();
  assert.strictEqual(r.help().result, 'hint1');
  assert.strictEqual(r.submit(t.solution).result, 'ok');
  assert.strictEqual(r.entries[0].hint, 1); assert.strictEqual(r.wantsEasier(), false);
  t = r.next(); r.help(); const sol = r.help(); assert.strictEqual(sol.result, 'solution'); assert.strictEqual(sol.task, t, 'Lösung auf Wunsch liefert die Aufgabe mit');
  t = r.next(); r.submit(-1); r.submit(-1); r.submit(t.solution);
  assert.strictEqual(r.wantsEasier(), true); assert.strictEqual(r.wantsEasier(), false);     // nur einmal je Runde
  assert.deepStrictEqual([0, 0.39, 0.4, 0.69, 0.7, 0.89, 0.9, 1].map(LA.engine.stars), [0, 0, 1, 1, 2, 2, 3, 3]);
});

test('engine: keine doppelten Aufgaben, keine Tauschaufgabe direkt hintereinander, deterministisch', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = newRound(8, seed); const keys = []; let prev = null, t;
    while ((t = r.next())) { assert.ok(!keys.includes(t.key), 'doppelt'); if (prev) assert.notStrictEqual(t.key, prev.swapKey, 'Tauschaufgabe'); keys.push(t.key); prev = t; r.submit(t.solution); }
    assert.strictEqual(keys.length, 8);
    const r2 = newRound(8, seed); const keys2 = []; while ((t = r2.next())) { keys2.push(t.key); r2.submit(t.solution); }
    assert.deepStrictEqual(keys, keys2);
  }
});

const entry = (ok, hint, o) => Object.assign({ t: 1, app: 't1', mode: 'sym', level: 1, task: 'x', q: '3 + 4', answer: ok && !hint ? [7] : [8, 7], ok, tries: 1, hint, ms: 2000, err: ok && !hint ? [] : ['Z±1'], c: 'k1' }, o);
const pdataWith = (good, bad, o) => { const p = LA.profiles.freshData(); for (let i = 0; i < bad; i++) LA.log.add(p, entry(true, 1, o)); for (let i = 0; i < good; i++) LA.log.add(p, entry(true, 0, o)); return p; };

test('log: Einstufung sicher / teilweise sicher / Förderbedarf / zu wenig Daten', () => {
  assert.strictEqual(LA.log.classify(9, 9), 'wenig');
  assert.strictEqual(LA.log.classify(10, 8), 'sicher');
  assert.strictEqual(LA.log.classify(10, 7), 'teilweise');
  assert.strictEqual(LA.log.classify(10, 5), 'teilweise');
  assert.strictEqual(LA.log.classify(20, 9), 'foerder');
  const c = LA.log.competenceStats(pdataWith(16, 4), manifest)[0];
  assert.deepStrictEqual([c.n, c.ok0, c.pct, c.cls, c.avgSec], [20, 16, 80, 'sicher', 2]);
  assert.deepStrictEqual(c.hefte.standard, ['K1-3 S. ?']);
  // Einstufung richtet sich nach den letzten 20 Aufgaben: 30 alte mit Hilfe, dann 20 ohne Hilfe
  const p = pdataWith(20, 30);
  const c2 = LA.log.competenceStats(p, manifest)[0];
  assert.deepStrictEqual([c2.n, c2.pct, c2.recentPct, c2.cls], [50, 40, 100, 'sicher']);
  const errs = LA.log.errorStats(p, manifest);
  assert.deepStrictEqual([errs[0].code, errs[0].n, errs[0].title, errs[0].examples[0]], ['Z±1', 30, 'Zählfehler um eins', '3 + 4 → 8']);
});

test('log: höchstens 2000 Einträge, ältere werden zusammengefasst; CSV', () => {
  const p = pdataWith(1500, 700);
  assert.strictEqual(p.log.length, 2000);
  assert.deepStrictEqual([p.agg.k1.n, p.agg.k1.ok0, p.agg.k1.err['Z±1']], [200, 0, 200]);
  const c = LA.log.competenceStats(p, manifest)[0];
  assert.deepStrictEqual([c.n, c.ok0], [2200, 1500]);
  assert.strictEqual(LA.log.errorStats(p, manifest)[0].n, 700);
  const csv = LA.log.toCSV([{ profile: { name: 'Mia; "die Schnelle"', lp: 'F' }, pdata: p }], manifest);
  const lines = csv.replace(/\r\n$/, '').split('\r\n');
  assert.strictEqual(lines.length, 2);
  assert.ok(lines[0].startsWith('﻿Kind;Lernprofil;Kompetenz'));
  assert.ok(lines[1].startsWith('"Mia; ""die Schnelle""";F;Kompetenz 1;2200;1500;68;100;sicher;2;'));
});

test('engine: Stufenaufstieg (8 von 10, F: 9 von 10), Abstieg unter 50 %, Sperren', () => {
  const S = { fConfirmLevelUp: false }, base = { manifest, modeId: 'sym', level: 1, settings: S, locked: [] };
  const adv = (pdata, lp, extra) => LA.engine.levelAdvice(Object.assign({}, base, { pdata, lp }, extra));
  assert.strictEqual(adv(pdataWith(8, 2), 'S').up, 2);
  assert.strictEqual(adv(pdataWith(7, 3), 'S').up, null);
  assert.strictEqual(adv(pdataWith(8, 0), 'S').up, null);                       // erst 8 Aufgaben
  assert.strictEqual(adv(pdataWith(8, 2), 'F').up, null);
  assert.strictEqual(adv(pdataWith(9, 1), 'F').up, 2);
  const blocked = adv(pdataWith(9, 1), 'F', { settings: { fConfirmLevelUp: true } });
  assert.deepStrictEqual([blocked.up, blocked.upBlocked], [null, true]);       // Lehrkraft bestätigt
  const locked = adv(pdataWith(10, 0), 'S', { locked: [2] });
  assert.deepStrictEqual([locked.up, locked.upBlocked], [null, true]);
  assert.strictEqual(adv(pdataWith(10, 0, { level: 3 }), 'S', { level: 3 }).up, null);     // höchste Stufe
  assert.strictEqual(adv(pdataWith(0, 0), 'S', { level: 2, summary: { total: 8, pct: 0.375 } }).down, 1);
  assert.strictEqual(adv(pdataWith(0, 0), 'S', { level: 2, summary: { total: 8, pct: 0.5 } }).down, null);
  assert.strictEqual(adv(pdataWith(0, 0), 'S', { level: 1, summary: { total: 8, pct: 0 } }).down, null);
  assert.strictEqual(adv(pdataWith(0, 0), 'S', { level: 3, locked: [2], summary: { total: 8, pct: 0 } }).down, 1);
});

test('engine: Modi je Lernprofil, Phasenlogik', () => {
  const ids = (lp, s) => LA.engine.modesFor(manifest, lp, Object.assign({ modesOff: [], timedModes: true }, s)).map(m => m.id);
  assert.deepStrictEqual(ids('S'), ['mat', 'augenzu', 'sym', 'zeit']);
  assert.deepStrictEqual(ids('F'), ['mat', 'augenzu', 'sym']);                  // keine Zeitspiele im F-Profil
  assert.deepStrictEqual(ids('Fuchs'), ['mat', 'augenzu', 'sym', 'zeit', 'fuchs']);
  assert.deepStrictEqual(ids('S', { timedModes: false, modesOff: ['mat'] }), ['augenzu', 'sym']);
  // Phase 4 sicher → Phase 3 wird auf dieser Stufe nicht mehr angeboten
  const p = pdataWith(10, 0);
  assert.strictEqual(LA.engine.offered(manifest, p, 'augenzu', 1), false);
  assert.strictEqual(LA.engine.offered(manifest, p, 'augenzu', 2), true);
  assert.strictEqual(LA.engine.offered(manifest, p, 'mat', 1), true);
  assert.strictEqual(LA.engine.offered(manifest, pdataWith(5, 5), 'augenzu', 1), true);
  // Probleme in Phase 4 → zurück auf Phase 3, sonst Phase 1
  assert.strictEqual(LA.engine.fallbackMode(manifest, 'sym', 'S', { modesOff: [] }), 'augenzu');
  assert.strictEqual(LA.engine.fallbackMode(manifest, 'sym', 'S', { modesOff: ['augenzu'] }), 'mat');
  assert.strictEqual(LA.engine.fallbackMode(manifest, 'mat', 'S', { modesOff: [] }), null);
});

test('engine: Leitner-Kasten mit 5 Fächern', () => {
  const L = new LA.engine.Leitner();
  ['2·3', '2·4', '2·5'].forEach(k => L.add(k, 0));
  assert.deepStrictEqual(L.due(0), ['2·3', '2·4', '2·5']);
  assert.strictEqual(L.answer('2·3', true, true, 0), 2);        // richtig und schnell → Fach 2, fällig in 2 Tagen
  assert.strictEqual(L.answer('2·4', true, false, 0), 1);       // richtig, aber langsam → bleibt
  assert.strictEqual(L.answer('2·5', false, false, 0), 1);
  assert.deepStrictEqual(L.due(1), ['2·4', '2·5']);
  assert.deepStrictEqual(L.due(2), ['2·4', '2·5', '2·3']);
  for (let d = 2; d < 40 && L.box('2·3') < 5; d += 16) L.answer('2·3', true, true, d);
  for (let i = 0; i < 5; i++) L.answer('2·4', true, true, 3);
  assert.strictEqual(L.box('2·4'), 5);
  assert.strictEqual(L.answer('2·4', false, false, 50), 1);     // falsch → zurück in Fach 1
  assert.deepStrictEqual(L.count().slice(1), [2, 0, 0, 1, 0].map((x, i) => [L.box('2·3'), L.box('2·4'), L.box('2·5')].filter(b => b === i + 1).length));
  assert.strictEqual(L.pick(2, 60).length, 2);
  assert.deepStrictEqual(new LA.engine.Leitner(JSON.parse(JSON.stringify(L))).cards, L.cards);
});

test('scorm: Arbeitsstand bleibt unter 4000 Zeichen und lässt sich wiederherstellen', () => {
  const data = { 'cmi.core.student_name': 'Muster, Mia', 'cmi.core.student_id': '42', 'cmi.interactions._count': '0' };
  globalThis.API = { LMSInitialize: () => 'true', LMSFinish: () => 'true', LMSCommit: () => 'true', LMSGetValue: k => data[k] || '', LMSSetValue: (k, v) => { data[k] = String(v); return 'true'; } };
  globalThis.addEventListener = () => {};
  LA.data.build = { scorm: true };
  assert.strictEqual(LA.scorm.init(), true);
  assert.deepStrictEqual(LA.scorm.student(), { id: 'lms42', name: 'Mia' });
  assert.strictEqual(data['cmi.core.lesson_status'], 'incomplete');
  const p = pdataWith(1500, 700); p.cur = { sym: 2 }; p.stars = 12; p.rounds = 5;
  const packed = LA.scorm.pack(p, 'S', manifest);
  assert.ok(packed.length < 4000);
  LA.scorm.interaction(entry(false, 2, { task: '10r3b struct', answer: [12, 13] }));
  assert.strictEqual(data['cmi.interactions.0.id'], 'T1_sym_S1_10r3b-struct');
  assert.strictEqual(data['cmi.interactions.0.student_response'], '12|13');
  assert.strictEqual(data['cmi.interactions.0.result'], 'wrong');
  LA.scorm.roundDone({ pct: 0.875 }, p, 'S', manifest);
  assert.deepStrictEqual([data['cmi.core.score.raw'], data['cmi.core.lesson_status']], ['88', 'completed']);
  const fresh = LA.profiles.freshData();
  assert.strictEqual(LA.scorm.restore(fresh), true);
  assert.deepStrictEqual([fresh.cur.sym, fresh.stars, fresh.rounds, fresh.agg.k1.n], [2, 12, 5, 2200]);
  assert.strictEqual(LA.scorm.restore(fresh), false);                 // lokaler Stand ist nicht älter
  LA.scorm.finish(); assert.strictEqual(LA.scorm.active, false);
  LA.data.build = {}; delete globalThis.API;
  assert.strictEqual(LA.scorm.init(), false);                          // normale HTML-Datei: SCORM bleibt aus
});

console.log(n + ' Tests bestanden (Kern).');
