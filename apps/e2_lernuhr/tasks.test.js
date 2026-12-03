/* Generator- und Prüffunktions-Tests für E2 Lernuhr (T13.1, T13.2): node apps/e2_lernuhr/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/clock.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, CK = LA.Clock, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

/* unabhängig: Uhrzeit als Text */
const clockText = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') + ' Uhr';
const validTime = t => assert.ok(Number.isInteger(t) && t >= 0 && t < 1440, 'gültige Uhrzeit: ' + t);
const stepOf = { 1: 60, 2: 30, 3: 15, 4: 5, 5: 1, 6: 5 };
const dayRange = (t, level) => { validTime(t); const h = Math.floor(t / 60); if (level === 6) int(h, 13, 23); else int(h, 1, 12); assert.strictEqual(t % stepOf[level], 0, 'Raster der Stufe'); };
const face = t => t % 720;
const VERIFY = {
  stellen(t, level, lp) {
    const d = t.data; dayRange(d.t, level); assert.ok(t.prompt.includes(d.word ? d.vars.say : clockText(d.t)));
    assert.ok(M.stellen.check(t, { time: d.t }).ok && M.stellen.check(t, { time: (d.t + 720) % 1440 }).ok, 'Vormittag und Nachmittag zeigen dieselbe Zeigerstellung');
    assert.ok(!M.stellen.check(t, { time: d.t + 5 }).ok);
    if (d.t % 60 === 30) assert.strictEqual(M.stellen.check(t, { time: d.t + 60 }).errorCode, 'HALB_FALSCH');
    if (d.word) assert.ok(level >= 2 && level <= 3 && d.t % 15 === 0);
    return 'h' + Math.floor(d.t / 60) % 12;
  },
  lesen(t, level, lp) {
    const d = t.data, h = Math.floor(d.t / 60), m = d.t % 60; dayRange(d.t, level);
    if (level === 1) { assert.strictEqual(t.solution, h); assert.ok(M.lesen.check(t, h).ok); }
    else { assert.deepStrictEqual(t.solution, [[level === 6 ? h : (h % 12 || 12), m]]); if (level === 6) { assert.ok(!M.lesen.check(t, [[h - 12, m]]).ok, 'Stufe 6 verlangt die Stunden 13 bis 24'); assert.ok(t.prompt.includes('13 bis 24')); } if (m === 30 && level < 6) assert.strictEqual(M.lesen.check(t, [[(h % 12) + 1, 30]]).errorCode, 'HALB_FALSCH'); }
    assert.ok(t.hints[1].text.includes(clockText(d.t)));
    return 'h' + h % 12;
  },
  zuordnen(t, level, lp) {
    const d = t.data, h = Math.floor(d.t / 60), m = d.t % 60; dayRange(d.t, level); assert.ok(m !== 0);
    assert.deepStrictEqual(d.order.slice().sort(), ['a', 'b', 'c']);
    assert.strictEqual(d.faces.a.time, d.t);
    assert.deepStrictEqual(d.faces.b.raw, { hour: (h % 12) * 30, minute: m * 6 }, 'falsche Uhr: Stundenzeiger genau auf der Stunde');
    assert.ok(face(d.faces.c.time) !== face(d.t), 'vertauschte Zeiger ergeben eine andere Uhr'); validTime(d.faces.c.time);
    assert.deepStrictEqual([M.zuordnen.check(t, 'b').errorCode, M.zuordnen.check(t, 'c').errorCode], ['STUNDE_NICHT_MITGEFUEHRT', 'ZEIGER_VERTAUSCHT']);
    return 'p' + d.order.indexOf('a') + (h % 4);
  },
  vornach(t) { const d = t.data; int(d.h, 13, 23); assert.strictEqual(t.solution, t.kind === 'zu12' ? d.h - 12 : d.h); assert.ok(t.prompt.includes(String(t.kind === 'zu12' ? d.h : d.h - 12))); return t.kind + d.h % 4; },
  spaeter(t, level, lp) {
    const d = t.data; dayRange(d.t, level); validTime(d.goal);
    assert.strictEqual(d.goal, d.t + (t.kind === 'spaeter' ? d.dd : -d.dd)); assert.ok(d.dd > 0 && d.dd < 60);
    if (lp !== 'Fuchs') assert.strictEqual(t.kind, 'spaeter'); if (lp === 'F') assert.strictEqual(Math.floor(d.goal / 60), Math.floor(d.t / 60), 'F-Profil: ohne Stundenwechsel');
    assert.deepStrictEqual(t.solution, [[Math.floor(d.goal / 60) % 12 || 12, d.goal % 60]]);
    const v = d.vars; if (t.hints[0].text.includes('vollen Stunde')) assert.strictEqual(v.a + v.b, d.dd);
    const sm = d.t % 60, sh = Math.floor(d.t / 60);
    if (t.kind === 'spaeter' && sm + d.dd >= 60) assert.strictEqual(M.spaeter.check(t, [[sh % 12 || 12, sm + d.dd]]).errorCode, 'ZEITSPANNE_100');
    return t.kind[0] + (level === 3 ? 'm' + sm + 'd' + d.dd : Math.floor(d.dd / 10));      // Stufe 3 hat nur 15, 30 und 45 Minuten: Klasse = Start und Dauer
  },
  spanne(t, level, lp) {
    const d = t.data;
    if (level === 8) { assert.strictEqual(d.t, d.m * 60 + d.s); int(d.s, 1, 59); if (t.kind === 'zu') { assert.strictEqual(t.solution, d.t); assert.strictEqual(M.spanne.check(t, d.m * 100 + d.s).errorCode, 'ZEITSPANNE_100'); } else assert.deepStrictEqual(t.solution, [[d.m, d.s]]); return t.kind + d.m; }
    validTime(d.a); validTime(d.b); assert.ok(d.b > d.a); assert.strictEqual(d.dur, d.b - d.a); assert.deepStrictEqual(t.solution, [[Math.floor(d.dur / 60), d.dur % 60]]);
    assert.ok(Math.floor(d.a / 60) !== Math.floor(d.b / 60), 'über eine volle Stunde hinweg');
    // Schritte am Zeitstrahl: lückenlos von a bis b, Summe = Dauer, Zwischenpunkte sind volle Stunden
    assert.strictEqual(d.legs[0][0], d.a); assert.strictEqual(d.legs[d.legs.length - 1][1], d.b); d.legs.forEach((l, i) => { assert.ok(l[1] > l[0]); if (i) { assert.strictEqual(l[0], d.legs[i - 1][1]); assert.strictEqual(l[0] % 60, 0); } });
    assert.strictEqual(d.legs.reduce((s, l) => s + l[1] - l[0], 0), d.dur);
    const dec = Math.floor(d.b / 60) * 100 + d.b % 60 - (Math.floor(d.a / 60) * 100 + d.a % 60);
    if (dec % 100 >= 60 || Math.floor(dec / 100) * 60 + dec % 100 !== d.dur) assert.strictEqual(M.spanne.check(t, [[Math.floor(dec / 100), dec % 100]]).errorCode, 'ZEITSPANNE_100');
    return 's' + Math.floor(d.dur / 5) % 6;      // gleichmäßig über die Dauern (5-Minuten-Raster)
  },
  fahrplan(t, level, lp) {
    const d = t.data; assert.strictEqual(d.plan.length, 4); assert.strictEqual(new Set(d.plan.map(p => p.stop)).size, 4);
    d.plan.forEach((p, i) => { validTime(p.t); if (i) assert.ok(p.t > d.plan[i - 1].t, 'Zeiten steigen'); });
    assert.strictEqual(d.s, d.b - d.a); assert.strictEqual(t.solution, d.s); assert.ok(d.s > 0);
    if (t.kind === 'dauer') { assert.strictEqual(d.a, d.plan[d.i].t); assert.strictEqual(d.b, d.plan[d.j].t); assert.ok(d.j > d.i); } else { assert.strictEqual(d.b, d.plan[d.i].t); validTime(d.a); }
    return t.kind[0] + Math.floor(d.s / 5) % 4;
  },
  tag(t, level) {
    const d = t.data; validTime(d.t); assert.ok(A.DAYS.some(x => x[0] === d.what)); assert.strictEqual(t.choices.length, 3); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3);
    assert.strictEqual(t.choices.find(c => c.value === 'a').label, A.dayTime(d.t, level)); if (level === 1) assert.strictEqual(d.t % 60, 0);
    for (const c of t.choices) assert.ok(/^\d{1,2}(:30)? Uhr (morgens|vormittags|mittags|nachmittags|abends)$/.test(c.label), c.label);
    return d.what;
  },
  forscher(t) {
    const d = t.data, k = t.kind, v = d.vars;
    if (k === 'ueber') assert.strictEqual(t.solution, OVERLAPS[d.n], 'durch Nachzählen (sekundenweise) bestätigt');
    if (k === 'umsteigen') { validTime(d.a); validTime(d.b); assert.strictEqual(t.solution, d.b - d.a); }
    if (k === 'warum') { assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Warum')); }
    if (k === 'finde') { assert.strictEqual(d.times.length, 6); assert.strictEqual(new Set(d.times).size, 6); d.times.forEach(validTime); assert.deepStrictEqual(t.solution, d.times.map((x, i) => (x % 60 === (d.k * 5) % 60 ? i : -1)).filter(i => i >= 0)); assert.ok(t.solution.length >= 2 && t.solution.length <= 4); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'zeiger') { assert.strictEqual(t.solution, (((d.b - d.a) % 12) + 12) % 12 * 5); int(t.solution, 5, 55); }
    return k;
  }
};
/* Zeiger übereinander: sekundenweise nachgezählt, Anfang zählt mit, das Ende des Zeitraums nicht (halboffen) */
const OVERLAPS = {};
for (const n of [12, 24]) { let c = 0; const total = n * 3600, gap = s => ((s / 3600 * 360 - s / 43200 * 360) % 360 + 360) % 360; for (let s = 0; s < total; s++) if (s === 0 || (s + 1 < total && gap(s + 1) < gap(s))) c++; OVERLAPS[n] = c; }
/* Erweiterung 1.1 (W-E2): über Mitternacht/mehrere Tage, Umwandeln, Umsteigen – unabhängig nachgerechnet */
VERIFY.nacht = (t, level, lp) => {
  const d = t.data; assert.ok(d.b > d.a && Math.floor(d.b / 1440) > Math.floor(d.a / 1440), 'über Mitternacht');
  const row = t.solution[0], tot = t.kind === 'tage' ? row[0] * 1440 + row[1] * 60 + row[2] : row[0] * 60 + row[1];
  assert.strictEqual(tot, d.b - d.a); if (t.kind === 'tage') assert.ok(row[1] < 24 && row[2] < 60); else assert.ok(row[1] < 60 && row[0] < 24);
  const naive = Math.abs((d.b % 1440) - (d.a % 1440));
  if (naive !== d.b - d.a) { const c = t.kind === 'tage' ? [[Math.floor(naive / 1440), Math.floor(naive % 1440 / 60), naive % 60]] : [[Math.floor(naive / 60), naive % 60]]; assert.strictEqual(M.nacht.check(t, c).errorCode, 'TAGESWECHSEL'); }
  if (lp === 'F') assert.strictEqual(t.kind, 'mitternacht');
  return t.kind + (d.b - d.a) % 7;
};
VERIFY.zeitumrechnen = (t) => {
  const v = t.data.vars, F = { h2min: v.x * 60, min2s: v.x * 60, d2h: v.x * 24, min2h: v.x / 60, s2min: v.x / 60, h2d: v.x / 24 };
  if (t.kind === 'mix') assert.deepStrictEqual(t.solution, [[Math.floor(v.x / 60), v.x % 60]]); else assert.strictEqual(t.solution, F[t.kind]);
  if (t.data.wrong != null) assert.strictEqual(M.zeitumrechnen.check(t, t.data.wrong).errorCode, 'ZEITSPANNE_100');
  return t.kind;
};
VERIFY.umsteigen = (t) => {
  const d = t.data, arrU = d.start + d.t1, next = d.dep2.filter(x => x >= arrU).sort((a, b) => a - b)[0];
  assert.ok(d.dep1.includes(d.start)); assert.strictEqual(d.next, next, 'nächster Anschluss nach der Ankunft');
  assert.deepStrictEqual(t.solution, [[Math.floor((next + d.t2) / 60), (next + d.t2) % 60]]);
  if (d.wrong != null) { assert.ok(d.wrong - d.t2 < arrU); assert.strictEqual(M.umsteigen.check(t, [[Math.floor(d.wrong / 60), d.wrong % 60]]).errorCode, 'ANSCHLUSS'); }
  return 'w' + Math.min(4, Math.floor((next - arrU) / 5));
};
const COMP = { stellen: 'uhr', lesen: 'uhr', zuordnen: 'uhr', vornach: 'tag', spaeter: 'spanne', spanne: 'spanne', fahrplan: 'spanne', tag: 'tag', forscher: 'forschen', nacht: 'spanne', umsteigen: 'spanne', zeitumrechnen: 'umrechnen' };
const LIMIT = { spaeter: 0.40 /* Stufe 3: nur 15, 30, 45 Minuten */, spanne: 0.36, fahrplan: 0.36, zuordnen: 0.30, umsteigen: 0.36, zeitumrechnen: 0.3 };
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
          for (const m of x.match(/\d+:\d+/g) || []) { const q = m.split(':'); assert.ok(/^\d{1,2}:\d\d$/.test(m) && +q[0] <= 23 && +q[1] <= 59, 'Abnahme: keine ungültige Uhrzeit: ' + x); }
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
      const r = new LA.engine.Round({ appId: 'e2', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});


test('Abnahme E2: keine ungültigen Uhrzeiten, Sprechweisen einstellbar', () => {
  for (let t = 0; t < 1440; t++) { const s = CK.fmt(t); assert.strictEqual(s, clockText(t)); assert.ok(/^([0-9]|1\d|2[0-3]):[0-5]\d Uhr$/.test(s)); assert.ok(CK.valid(t)); }
  assert.deepStrictEqual([CK.valid(1440), CK.valid(-1), CK.valid(14.5), CK.fmt(1440), CK.fmt(1480), CK.norm(-10)], [false, false, false, '0:00 Uhr', '0:40 Uhr', 1430], 'Zeiten laufen über Mitternacht weiter (kein „24:40“)');
  const rng = LA.rng.mulberry32(12);
  for (let i = 0; i < 20000; i++) { const level = 1 + i % 6, t = A.timeOf(level, ['F', 'S', 'Fuchs'][i % 3], rng); assert.ok(CK.valid(t)); }
  // Sprechweisen
  assert.deepStrictEqual([855, 870, 885, 840, 780].map(t => CK.say(t, 'nach')), ['viertel nach zwei', 'halb drei', 'viertel vor drei', 'zwei Uhr', 'ein Uhr']);
  assert.deepStrictEqual([855, 870, 885].map(t => CK.say(t, 'ost')), ['viertel drei', 'halb drei', 'drei viertel drei']);
  assert.deepStrictEqual([manifest.settings.sprechweise, manifest.settingsInfo.sprechweise.options.map(o => o[0])], ['nach', ['nach', 'ost']], 'Voreinstellung wie in den Heften K2');
  const mk = style => { A.setSetting('sprechweise', style); const r = LA.rng.mulberry32(5); for (let i = 0; i < 500; i++) { const t = M.stellen.generate(3, 'S', r); if (t.data.word && t.data.t % 60 === 15) return t.prompt; } };
  assert.ok(/viertel nach \S+\.$/.test(mk('nach')) && /Es ist viertel (?!nach)\S+\.$/.test(mk('ost')), 'die Einstellung wirkt auf die Aufgabentexte'); A.setSetting('sprechweise');
});

test('Lernuhr: Zeiger, vertauschte Zeiger, Zeitstrahl', () => {
  assert.deepStrictEqual([CK.angles(870), CK.angles(0), CK.angles(195), CK.angles(1439).minute], [{ hour: 75, minute: 180 }, { hour: 0, minute: 0 }, { hour: 97.5, minute: 90 }, 354]);
  for (let t = 0; t < 1440; t++) { const a = CK.angles(t); assert.ok(Math.abs(a.hour - ((t % 720) / 2)) < 1e-9, 'Stundenzeiger wandert mit den Minuten mit (gekoppelt)'); assert.strictEqual(a.minute, (t % 60) * 6); }
  assert.deepStrictEqual([A.swapped(870), A.swapped(195), A.swapped(555)].map(CK.fmt), ['6:10 Uhr', '3:15 Uhr', '3:45 Uhr']);
  assert.deepStrictEqual([A.legs(580, 675), A.legs(580, 640), A.legs(600, 675), A.legs(580, 595), A.legs(580, 720)], [[[580, 600], [600, 660], [660, 675]], [[580, 600], [600, 640]], [[600, 660], [660, 675]], [[580, 595]], [[580, 600], [600, 720]]]);
  assert.deepStrictEqual([CK.span(95), CK.span(120), CK.span(20), CK.sameFace(870, 150), CK.sameFace(870, 151)], ['1 h 35 min', '2 h', '20 min', true, false]);
  // Stellen ohne DOM: Schritte und Ziehen
  const c = { o: { interactive: true, step: 5, raw: null }, t: 720, moves: 0, live: {}, render() {}, emit() {}, getValue: CK.prototype.getValue, setTime: CK.prototype.setTime };
  CK.prototype.step.call(c, 1); CK.prototype.step.call(c, 60); assert.strictEqual(c.t, 785, 'ein Minutenschritt und eine Stunde vor');
  for (const deg of [330, 354, 0, 12, 30]) CK.prototype.dragTo.call(c, deg);
  assert.strictEqual(c.t, 785, 'Ziehen zurück über die 12 und wieder vor: die Stunde geht mit und kommt zurück');
  CK.prototype.dragTo.call(c, 354); assert.strictEqual(c.t, 780, 'Ziehen kurz vor die 12 rastet im 5-Minuten-Raster auf der vollen Stunde ein');
  CK.prototype.dragTo.call(c, 330); assert.strictEqual(c.t, 775, 'weiter zurück auf die 11: Der Zeiger läuft über die 12, die Stunde geht mit (12:55)');
  for (const k of Object.keys(manifest.errorCodes)) assert.ok(['ZEIGER_VERTAUSCHT', 'HALB_FALSCH', 'STUNDE_NICHT_MITGEFUEHRT', 'ZEITSPANNE_100', 'TAGESWECHSEL', 'ANSCHLUSS'].includes(k));
});

test('Prüffunktionen: Fehlertypen', () => {
  const code = r => (r.ok ? true : r.errorCode || null);
  let t = M.stellen.generate(2, 'S', LA.rng.mulberry32(1)); t.data.t = 870;
  assert.deepStrictEqual([870, 150, 930, 370, 875].map(a => code(M.stellen.check(t, { time: a }))), [true, true, 'HALB_FALSCH', 'ZEIGER_VERTAUSCHT', null]);
  t = M.lesen.generate(4, 'S', LA.rng.mulberry32(1)); t.data.t = 195;
  assert.deepStrictEqual([[3, 15], [15, 15], [3, 16], [3, 3], [27, 15]].map(a => code(M.lesen.check(t, [a]))), [true, true, null, null, null]);
  t.data.t = 200;
  assert.deepStrictEqual([[3, 20], [4, 15], [0, 20]].map(a => code(M.lesen.check(t, [a]))), [true, 'ZEIGER_VERTAUSCHT', null]);
  t = M.spanne.generate(7, 'S', LA.rng.mulberry32(1)); Object.assign(t.data, { a: 580, b: 675, dur: 95 });
  assert.deepStrictEqual([[1, 35], [1, 75], [0, 95], [2, 35], [1, 30]].map(a => code(M.spanne.check(t, [a]))), [true, 'ZEITSPANNE_100', 'ZEITSPANNE_100', null, null]);
  t = M.spaeter.generate(4, 'S', LA.rng.mulberry32(1)); Object.assign(t.data, { t: 470, dd: 20, goal: 490 }); t.kind = 'spaeter';
  assert.deepStrictEqual([[8, 10], [7, 70], [8, 70], [8, 15]].map(a => code(M.spaeter.check(t, [a]))), [true, 'ZEITSPANNE_100', null, null]);
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(7, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['finde', 'ueber', 'umsteigen', 'warum', 'zeiger']);
});

console.log(n + ' Tests bestanden (e2_lernuhr).');
