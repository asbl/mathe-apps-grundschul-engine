/* E2E-Test für A4 Zahlenhaus und Schüttelbox: node tests/e2e_a4_zahlenhaus.js [--shots] [--webkit]
   Prüft die Komponenten (Schüttelbox ohne Bewegungssensor, Zahlenhaus sortieren per Ziehen und per Knopf), jede Übungsform mit richtigen
   und falschen Antworten, die Leitner-Kartei im Blitz, das Partnerspiel, die Einstellung zu Tauschzerlegungen und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'a4_zahlenhaus.html');
groups.push(['.a4-box', '.a4-house'], ['.a4-house', '.a4-field'], ['.a4-box', '.a4-field'], ['.a4-zone', '.stage'], ['.slots', '.numpad'], ['.numpad', '.a4-dup'], ['.a4-col', '.a4-col + .a4-col'], ['.a4-riddle .prompt', '.a4-riddle .a4-box'], ['.a4-riddle .a4-box', '.a4-riddle .a4-bar']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: t.solution, rep: !!t.rep, data: JSON.parse(JSON.stringify(t.data)), type: t.answerType, hints: t.hints.map(h => h.text), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const keys = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
const pair = async (page, a, b) => { await page.locator('.slot').first().click(); await keys(page, a); await page.locator('.slot').nth(1).click(); await keys(page, b); await page.locator('.np-ok').click(); };
const confirm = page => page.locator('.np-ok:visible, .confirm-box .btn').first().click();
const auto = async page => { await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task))); await confirm(page); };
const next = async page => { const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else await page.locator('.confirm-box .btn, .np-ok:visible').last().click(); };
const finishRound = async page => { while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; } await auto(page); } };
const until = async (page, pred, max) => { for (let i = 0; i < (max || 40); i++) { if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; } const t = await task(page); if (!t.rep && pred(t)) return t; await auto(page); } throw new Error('Aufgabe nicht gefunden'); };
const lastLog = page => page.evaluate(() => { const l = LA.shell.session.pdata.log; return l[l.length - 1]; });
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const done = page => page.locator('.entry .btn-go').click();
const shake = async page => { await page.locator('.a4-shake').click(); await page.waitForFunction(() => { const b = LA.ShakeBox.last; return b.getValue().shaken && !b.busy; }); };
const floors = page => page.evaluate(() => LA.NumberHouse.last.getState().floors.map(f => [f.a, f.b]));
const order = page => page.evaluate(() => LA.NumberHouse.last.getValue().order);
const AGAIN = 'Schau noch einmal genau hin.';

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Schütteln und eintragen', 'Haus vervollständigen', 'Versteckte Plättchen', 'Ordnen', 'Falsches Fenster', 'Zehnerfreunde-Blitz', 'Hausnummer-Rätsel'], 'Standard: 7 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=F');
  ok(!(await page.locator('.mode-title').allTextContents()).includes('Zehnerfreunde-Blitz'), 'F-Profil: kein Zeitspiel');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Zerlegungsforscher'), 'Fuchs: Zerlegungsforscher');

  section('Werkzeug: Schüttelbox und Haus');
  await page.goto(URL0 + '?werkzeug=1');
  eq(await page.locator('.sb-dot').count(), 0, 'vor dem Schütteln: Box geschlossen');
  if (full) await shotAll(page, 'werkzeug_start');
  for (let i = 0; i < 7; i++) await page.locator('.a4-step').first().click();
  eq(await page.locator('.a4-n').textContent(), 'Hauszahl 3', 'Hauszahl einstellbar');
  let shakes = 0;
  while (shakes < 80 && !(await page.locator('.a4-tool .prompt').textContent()).startsWith('Das Haus ist voll')) {
    await shake(page); shakes++;
    const v = await page.evaluate(() => LA.ShakeBox.last.getValue());
    eq([v.left + v.right, await page.locator('.sb-dot').count()], [3, 3], 'Schütteln ' + shakes + ': alle 3 Plättchen liegen links oder rechts');
  }
  const fl = await floors(page);
  eq([fl.length, new Set(fl.map(String)).size, fl.every(f => f[0] + f[1] === 3)], [4, 4, true], 'nach ' + shakes + '-mal Schütteln: 4 verschiedene Zerlegungen, keine doppelt eingetragen');
  eq(await page.locator('.a4-tool .prompt').textContent(), 'Das Haus ist voll. Alle 4 Zerlegungen sind da.', 'Haus voll');
  if (full) await shotAll(page, 'werkzeug_voll');
  await shake(page);
  eq((await floors(page)).length, 4, 'weiteres Schütteln trägt nichts doppelt ein');
  ok((await page.locator('.a4-tool .prompt').textContent()).endsWith('steht schon im Haus.'), 'doppelte Zerlegung wird benannt');
  const motion = await page.evaluate(async () => {
    if (!('DeviceMotionEvent' in window)) return 'ohne';
    const b = LA.ShakeBox.last, before = b.shakes, fire = z => { const ev = new Event('devicemotion'); ev.accelerationIncludingGravity = { x: 0, y: 0, z }; window.dispatchEvent(ev); };      // künstliches Sensor-Ereignis
    fire(9); fire(60);
    await new Promise(r => setTimeout(r, 700));
    return b.shakes - before;
  });
  ok(motion === 1 || motion === 'ohne', 'Bewegungssensor (falls vorhanden) schüttelt die Box: ' + motion);
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('1 Schütteln und eintragen');
  await start(page, '?embed=1&profil=S&modus=schuetteln&stufe=2&seed=1&runde=30');
  t = await until(page, x => x.kind === 'neu');
  eq(await floors(page), t.data.house, 'im Haus stehen schon Stockwerke');
  if (full) await shotAll(page, 'schuetteln');
  await pair(page, t.data.a, t.data.b);
  eq(await page.locator('.toast').textContent(), 'Schüttle zuerst die Box.', 'ohne Schütteln keine Antwort');
  await shake(page);
  eq(await page.evaluate(() => LA.ShakeBox.last.getValue().left), t.data.a, 'geschüttelt');
  if (full) await shotAll(page, 'schuetteln_box');
  await pair(page, t.data.a, t.data.b + 1);
  eq([await errs(page), await bubble(page)], [['TEIL_GANZES'], AGAIN], 'Summe passt nicht zur Hauszahl → TEIL_GANZES');
  await pair(page, t.data.a, t.data.b);
  eq(await bubble(page), `Richtig. ${t.data.n} = ${t.data.a} + ${t.data.b}. Das Stockwerk ist neu.`, 'Lob');
  eq((await floors(page)).length, t.data.house.length + 1, 'das neue Stockwerk kommt ins Haus');
  if (full) await shotAll(page, 'schuetteln_richtig');
  await confirm(page);
  t = await until(page, x => x.kind === 'dup');
  await shake(page);
  await pair(page, t.data.a, t.data.b);
  eq(await errs(page), ['DOPPELT'], 'vorhandene Zerlegung noch einmal eingetragen → DOPPELT');
  eq((await floors(page)).length, t.data.house.length, 'doppelte Zerlegung wird nicht als neu gewertet');
  await page.locator('.a4-dup').click();
  eq(await bubble(page), `Richtig. ${t.data.a} | ${t.data.b} steht schon im Haus.`, 'Lob für erkannte doppelte Zerlegung');
  await confirm(page);
  t = await until(page, x => x.kind === 'tausch');
  await shake(page);
  await page.locator('.a4-dup').click();
  eq(await errs(page), ['DOPPELT'], 'Tauschzerlegung zählt (Voreinstellung) als eigene Zerlegung');
  await page.locator('.a4-dup').click();
  eq(await bubble(page), t.hints[0], 'Hilfe 1');
  ok(await page.locator('.nh-floor.is-hl').count() === 1, 'Hilfe 1 zeigt auf das Stockwerk im Haus');
  if (full) await shotAll(page, 'schuetteln_hilfe1');
  await pair(page, t.data.a, t.data.b);
  ok((await bubble(page)).includes('ist neu') && (await bubble(page)).includes('Tauschzerlegung'), 'Lob: ' + await bubble(page));
  await confirm(page);
  t = await until(page, x => x.kind === 'neu');
  await page.locator('.top .help').click();
  await page.waitForFunction(() => LA.ShakeBox.last.getValue().shaken);
  await page.locator('.top .help').click();
  eq(await bubble(page), t.hints[1], 'Hilfe 2 nennt die Lösung');
  eq((await floors(page)).length, t.data.house.length + 1, 'Hilfe 2 trägt das Stockwerk ein');
  await finishRound(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Haus vervollständigen');
  await start(page, '?embed=1&profil=S&modus=haus&stufe=2&seed=1&runde=20');
  t = await until(page, () => true);
  eq([await page.locator('.nh-win.is-ask').count(), await page.locator('.nh-n').textContent()], [1, String(t.data.n)], 'ein Fenster ist gefragt, Hauszahl im Dach');
  ok(!(await page.locator('.a4-field').isVisible()), 'Plättchenfeld erst als Hilfe');
  if (full) await shotAll(page, 'haus');
  await type(page, t.data.n);
  eq(await errs(page), ['TEIL_GANZES'], 'Hauszahl eingetragen → TEIL_GANZES');
  await type(page, t.data.n);
  ok(await page.locator('.a4-field').isVisible() && await bubble(page) === t.hints[0], 'Hilfe 1 blendet das Plättchenfeld ein');
  if (full) await shotAll(page, 'haus_hilfe1');
  await type(page, t.solution);
  eq(await bubble(page), `Richtig. ${t.data.n} = ${t.data.a} + ${t.data.b}.`, 'Lob');
  await page.waitForFunction(() => !document.querySelector('.nh-win.is-empty'));
  eq((await floors(page))[t.data.at], [t.data.a, t.data.b], 'die Zahl steht jetzt im Fenster');
  if (full) await shotAll(page, 'haus_richtig');
  await confirm(page);
  t = await until(page, () => true);
  await page.locator('.top .help').click(); await page.locator('.top .help').click();
  await page.waitForFunction(() => !document.querySelector('.nh-win.is-empty'));
  eq(await bubble(page), t.hints[1], 'Hilfe 2 füllt das Fenster');
  if (full) await shotAll(page, 'haus_hilfe2');
  await finishRound(page);
  await start(page, '?embed=1&profil=S&modus=haus&stufe=3&seed=1');
  t = await task(page);
  await type(page, t.solution + 1);
  eq(await errs(page), ['ZEHNERFREUND'], 'Zehnerfreund daneben → ZEHNERFREUND');
  await type(page, t.solution);
  eq(await bubble(page), `Richtig. ${t.data.a} und ${t.data.b} sind Zehnerfreunde.`, 'Lob nennt die Zehnerfreunde');
  await confirm(page);
  await start(page, '?embed=1&profil=S&modus=haus&stufe=5&seed=1');
  if (full) await shotAll(page, 'haus_20');
  await start(page, '?embed=1&profil=F&modus=haus&stufe=4&seed=1');
  t = await task(page);
  ok(t.data.a === 10 || t.data.b === 10, 'Stufe 4: Zerlegung mit der 10');
  if (full) await shotAll(page, 'haus_F_bis20');

  section('3 Versteckte Plättchen');
  await start(page, '?embed=1&profil=S&modus=versteckt&stufe=2&seed=1&runde=20');
  t = await until(page, x => x.data.g > 0 && x.data.s > 0);
  eq([await page.locator('.sb-lid').count(), await page.locator('.sb-dot').count()], [1, t.data.g], 'eine Seite verdeckt, nur die sichtbaren Plättchen sind im Bild');
  if (full) await shotAll(page, 'versteckt');
  await type(page, t.data.n);
  eq(await errs(page), ['TEIL_GANZES'], 'alle Plättchen genannt → TEIL_GANZES');
  await type(page, t.solution);
  eq(await bubble(page), `Richtig. ${t.data.n} = ${t.data.a} + ${t.data.b}.`, 'Lob');
  await page.waitForFunction(() => !document.querySelector('.sb-lid'));
  eq(await page.locator('.sb-dot').count(), t.data.n, 'nach der Antwort wird aufgedeckt');
  if (full) await shotAll(page, 'versteckt_richtig');
  await confirm(page);
  t = await until(page, () => true);
  await page.locator('.top .help').click();
  ok(await page.locator('.a4-field').isVisible(), 'Hilfe 1: Plättchenfeld');
  if (full) await shotAll(page, 'versteckt_hilfe1');
  await finishRound(page);

  section('4 Ordnen');
  await start(page, '?embed=1&profil=S&modus=ordnen&stufe=2&seed=1&runde=30');
  t = await until(page, x => x.kind === 'sort');
  eq(await order(page), t.data.order.map(f => f[0]), 'Stockwerke liegen ungeordnet');
  if (full) await shotAll(page, 'ordnen');
  await done(page);
  eq([await errs(page), await bubble(page)], [['UNVOLLST'], AGAIN], 'ungeordnet abgegeben → UNVOLLST');
  // per Ziehen: das Stockwerk mit der kleinsten linken Zahl nach oben
  let o = await order(page);
  const from = o.indexOf(Math.min(...o));
  if (from > 0) {
    const a = await page.locator('.nh-floor').nth(from).locator('.nh-grip').boundingBox(), b = await page.locator('.nh-floor').first().locator('.nh-grip').boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2 - 10, { steps: 2 }); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 }); await page.mouse.up();
  }
  o = await order(page);
  eq(o[0], Math.min(...o), 'Ziehen: Stockwerk nach oben gezogen');
  // per Knopf und Tastatur fertig ordnen
  for (let i = 0; i < 40; i++) {
    o = await order(page);
    const k = o.findIndex((v, j) => j < o.length - 1 && v > o[j + 1]);
    if (k < 0) break;
    const b = page.locator('.nh-floor').nth(k).locator('.nh-down');
    if (i === 0) { await b.focus(); await page.keyboard.press('Enter'); ok(await page.evaluate(() => document.activeElement.classList.contains('nh-down')), 'Tastatur: Enter verschiebt, der Fokus bleibt am Stockwerk'); } else await b.click();
  }
  eq(await order(page), t.solution, 'mit den Pfeilknöpfen geordnet');
  if (full) await shotAll(page, 'ordnen_geordnet');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig. Links immer 1 mehr'), 'Lob: ' + await bubble(page));
  await confirm(page);
  t = await until(page, x => x.kind === 'fehlt');
  if (full) await shotAll(page, 'ordnen_luecke');
  const other = t.data.run.find(f => f[0] !== t.data.a);
  await pair(page, other[0], other[1]);
  eq(await errs(page), ['DOPPELT'], 'vorhandenes Stockwerk noch einmal → DOPPELT');
  await pair(page, t.data.a, t.data.b);
  eq(await bubble(page), `Richtig. Es fehlt ${t.data.a} | ${t.data.b}. Jetzt ist die Reihe ohne Lücke.`, 'Lob');
  await confirm(page); await finishRound(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('5 Falsches Fenster');
  await start(page, '?embed=1&profil=S&modus=falsch&stufe=2&seed=1&runde=20');
  t = await until(page, () => true);
  if (full) await shotAll(page, 'falsch');
  await done(page);
  eq([await errs(page), await bubble(page)], [['SONST'], AGAIN], 'nichts gewählt: kein besonderer Fehlertyp');
  await page.locator('.nh-pick').nth((t.data.wi + 1) % t.data.floors.length).click();
  await done(page);
  eq(await errs(page), ['SONST', 'TEIL_GANZES'], 'richtiges Stockwerk als falsch gewählt → TEIL_GANZES');
  eq(await bubble(page), t.hints[0], 'Hilfe 1');
  await page.locator('.nh-pick').nth(t.data.wi).click();
  if (full) await shotAll(page, 'falsch_gewaehlt');
  await done(page);
  eq(await bubble(page), `Richtig. ${t.data.a} + ${t.data.w} sind ${t.data.a + t.data.w}, nicht ${t.data.n}. Richtig ist ${t.data.a} | ${t.data.b}.`, 'Lob nennt die Berichtigung');
  ok(await page.locator('.nh-floor.is-ok').count() === 1, 'das Stockwerk wird grün markiert');
  if (full) await shotAll(page, 'falsch_richtig');
  await confirm(page); await finishRound(page);

  section('6 Zehnerfreunde-Blitz mit Kartei');
  await start(page, '?embed=1&profil=S&modus=blitz&stufe=3&seed=1');
  const card = (page, a) => page.evaluate(a => LA.shell.session.pdata.leitner.cards['a4:10:' + a].b, a);
  t = await task(page);
  if (full) await shotAll(page, 'blitz');
  await page.evaluate(() => { LA.app.modes.blitz.t0 = Date.now(); });
  await type(page, t.solution);
  eq(await bubble(page), `Blitzschnell! ${t.data.a} + ${t.data.b} = 10.`, 'schnell und richtig');
  eq(await card(page, t.data.a), 2, 'Karte rückt in Fach 2');
  if (full) await shotAll(page, 'blitz_richtig');
  await confirm(page);
  t = await task(page);
  await type(page, t.solution === 3 ? 4 : 3);
  eq(await errs(page), ['ZEHNERFREUND'], 'falscher Zehnerfreund → ZEHNERFREUND');
  await type(page, t.solution);
  eq([await bubble(page), await card(page, t.data.a)], [`Richtig. ${t.data.a} + ${t.data.b} = 10.`, 1], 'nach einem Fehler bleibt die Karte in Fach 1');
  await confirm(page);
  t = await task(page);
  await page.evaluate(() => { LA.app.modes.blitz.t0 = Date.now() - 5000; });
  await type(page, t.solution);
  eq([await bubble(page), await card(page, t.data.a)], [`Richtig. ${t.data.a} + ${t.data.b} = 10.`, 1], 'richtig, aber langsam: Karte bleibt');
  await confirm(page); await finishRound(page);
  ok(/\d+ von 11 Aufgaben kannst du schon blitzschnell\./.test(await page.locator('.result').textContent()), 'Ergebnis nennt den Stand der Kartei');
  if (full) await shotAll(page, 'blitz_ergebnis');
  await start(page, '?embed=1&profil=S&modus=blitz&stufe=5&seed=1');
  t = await task(page);
  eq(t.data.n, 20, 'Stufe 5: Zwanzigerfreunde');

  section('8 Zerlegungsforscher');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=2&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'finde') {
      await page.locator('.chip-num', { hasText: new RegExp('^' + (t.data.n + 2) + '$') }).click(); await done(page);
      eq(await errs(page), ['TEIL_GANZES'], 'Zahl größer als die Hauszahl gewählt → TEIL_GANZES');
      await page.locator('.chip-num', { hasText: new RegExp('^' + (t.data.n + 2) + '$') }).click();
      for (const v of t.solution) await page.locator('.chip-num', { hasText: new RegExp('^' + v + '$') }).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'finde alle: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'c').label }).click();
      eq(await errs(page), ['UNVOLLST'], 'falsche Begründung (ohne die 0) → UNVOLLST');
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'a').label }).click();
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'anzahl') {
      await type(page, t.data.n); eq(await errs(page), ['UNVOLLST'], 'die 0 vergessen → UNVOLLST');
      await type(page, t.data.n);
      await page.waitForFunction(() => LA.NumberHouse.last.floors.length === 3);
      eq(await floors(page), [[0, t.data.n], [1, t.data.n - 1], [2, t.data.n - 2]], 'Hilfe 1 beginnt das Haus mit System');
      if (full) await shotAll(page, 'forscher_anzahl_hilfe1');
      await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), 'anzahl: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['anzahl', 'drei', 'dreianz', 'finde', 'warum'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('7 Hausnummer-Rätsel (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=raetsel&stufe=2');
  const say = () => page.locator('.a4-riddle .prompt').textContent();
  eq(await say(), 'Kind 1 schüttelt. Kind 2 schaut weg.', 'Kind 1 beginnt');
  if (full) await shotAll(page, 'raetsel_start');
  await page.locator('.a4-step').first().click();
  eq(await page.locator('.a4-n').textContent(), 'Hauszahl 9', 'Hauszahl wählbar');
  await page.locator('.a4-riddle .btn-primary').click();
  await page.waitForFunction(() => LA.app.riddle.phase === 'look');
  eq(await page.locator('.sb-dot').count(), 9, 'Kind 1 sieht beide Seiten');
  await page.locator('.a4-riddle .btn-primary').click();
  let r = await page.evaluate(() => LA.app.riddle);
  const hidden = r.side === 'rechts' ? r.right : r.left;
  eq([await page.locator('.sb-lid').count(), await page.locator('.sb-dot').count()], [1, 9 - hidden], 'eine Seite ist zugedeckt');
  eq(await say(), r.side === 'rechts' ? `Kind 2: In der Box sind 9. Links sind ${r.left}. Wie viele sind rechts?` : `Kind 2: In der Box sind 9. Rechts sind ${r.right}. Wie viele sind links?`, 'Frage an Kind 2');
  if (full) await shotAll(page, 'raetsel_frage');
  await page.locator('.a4-riddle .btn-primary').click();
  eq([await say(), await page.locator('.sb-lid').count()], [`9 = ${r.left} + ${r.right}. Verdeckt waren ${hidden}.`, 0], 'Aufdecken zeigt die Lösung');
  if (full) await shotAll(page, 'raetsel_aufgedeckt');
  await page.locator('.a4-riddle .btn-primary').click();
  eq(await say(), 'Kind 2 schüttelt. Kind 1 schaut weg.', 'Rollen werden getauscht');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('W-A4 Stufe 6: Schüttelbox mit Bildern, vorgelesen');
  ctx = await newContext(browser); page = await newPage(ctx);
  await start(page, '?embed=1&profil=F&modus=schuetteln&stufe=6&seed=4');
  t = await task(page);
  const BILD = await page.evaluate(() => LA.app.BILD);
  ok(t.data.n >= 2 && t.data.n <= 5 && BILD[t.data.sym], 'Hauszahl 2 bis 5, ein Bild gewählt (' + t.data.sym + ')');
  ok(t.hints[0].includes(BILD[t.data.sym]) || t.kind !== 'neu', 'Hilfe nennt die Gegenstände');
  await shake(page);
  eq([await page.locator('.sb-img').count(), await page.locator('circle.sb-dot').count()], [t.data.n, 0], 'ein Bild pro Gegenstand, keine Plättchen');
  ok((await page.locator('.sb .sr-only').textContent()).includes(BILD[t.data.sym]), 'Ansage der Box nennt die Gegenstände');
  if (full) await shotAll(page, 's0_schuetteln');
  await page.evaluate(() => { window.__said = []; LA.speech.speak = x => { window.__said.push(x); }; });
  await page.locator('.top .help').click();
  ok((await page.evaluate(() => window.__said)).length > 0, 'Hilfe wird ohne Nichtleser-Profil vorgelesen (Stufe „vorlesen“)');
  await auto(page); await next(page);
  t = await task(page);
  ok((await page.evaluate(() => window.__said)).some(x => x.startsWith('Schüttle')), 'nächster Auftrag wird vorgelesen');
  await start(page, '?embed=1&profil=F&modus=versteckt&stufe=6&seed=2');
  t = await task(page);
  const vis = t.data.side === 'rechts' ? t.data.a : t.data.b;
  eq([await page.locator('.sb-img').count(), await page.locator('.sb-lid').count(), await page.locator('.a4-field:visible').count()], [vis, 1, 0], 'versteckt: sichtbare Bilder, eine Seite zugedeckt, kein Plättchenfeld');
  eq(await page.locator('.prompt').first().textContent(), t.data.side === 'rechts' ? `In der Box sind ${t.data.n} ${BILD[t.data.sym]}. Links sind ${t.data.g}. Wie viele sind rechts?` : `In der Box sind ${t.data.n} ${BILD[t.data.sym]}. Rechts sind ${t.data.g}. Wie viele sind links?`, 'Frage mit Gegenstand');
  if (full) await shotAll(page, 's0_versteckt');
  await type(page, t.solution);
  eq(await page.evaluate(() => [LA.shell.round.last.ok, LA.shell.round.last.level]), [true, 6], 'richtig gelöst, Stufe 6 protokolliert');
  await page.goto(URL0 + '?embed=1&profil=S&modus=raetsel&stufe=6');
  await page.locator('.a4-riddle .btn-primary').click();
  await page.waitForFunction(() => LA.app.riddle.phase === 'look');
  r = await page.evaluate(() => LA.app.riddle);
  eq([r.n <= 5, await page.locator('.sb-img').count()], [true, r.n], 'Rätsel in Stufe 6 mit Bildern');
  await page.goto(URL0 + '?embed=1&profil=S&modus=ordnen&stufe=6');
  ok(await page.evaluate(() => !LA.shell.task || LA.shell.round.level !== 6), 'Ordnen hat keine Stufe 6');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Einstellungen, Auswertung, Speichern');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Haus vervollständigen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  while (t.data.g === 0) { await auto(page); t = await task(page); }      // Teil 0: die Hauszahl wäre hier die richtige Antwort
  await type(page, t.data.n);
  await auto(page); await finishRound(page);
  await page.locator('.result-actions .btn', { hasText: 'Andere Übung' }).click();
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Zahlen bis 10 zerlegen (Teil-Ganzes)'), 'Kompetenzen aus dem Manifest');
  ok((await page.locator('.t-table tbody').textContent()).includes('Teile ergeben nicht die Hauszahl'), 'TEIL_GANZES erscheint bei den Fehlertypen');
  if (full) await shotAll(page, 'lehrkraft_auswertung');
  await tab(page, 'Einstellungen');
  await page.locator('select', { has: page.locator('option[value="gleich"]') }).selectOption('gleich');
  await page.locator('.t-check', { hasText: 'Plättchenfeld' }).locator('input').check();
  if (full) await shotAll(page, 'lehrkraft_einstellungen');
  await closeTeacher(page);
  await page.reload();
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Haus vervollständigen' }).click(); await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  ok(await page.locator('.a4-field').isVisible(), 'Einstellung „Plättchenfeld von Anfang an“ bleibt nach Neuladen erhalten');
  if (full) await shotAll(page, 'haus_mit_feld');
  await start(page, '?embed=1&profil=S&modus=schuetteln&stufe=2&seed=3&runde=30');      // gleiche Einstellungen (gleicher Speicher)
  t = await until(page, x => x.kind === 'tausch', 60);
  eq(t.solution, 'dup', 'Einstellung „gleiche Zerlegung“: Tauschzerlegung steht schon im Haus');
  await shake(page);
  await pair(page, t.data.a, t.data.b);
  eq(await errs(page), ['DOPPELT'], 'Tauschzerlegung noch einmal eingetragen → DOPPELT');
  await page.locator('.a4-dup').click();
  eq(await bubble(page), `Richtig. ${t.data.b} | ${t.data.a} steht schon im Haus. Das ist die Tauschzerlegung.`, 'Lob bei erkannter Tauschzerlegung');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('a4_zahlenhaus', run).catch(e => { console.error(e); process.exit(1); });
