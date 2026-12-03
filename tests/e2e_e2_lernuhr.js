/* E2E-Test für E2 Lernuhr: node tests/e2e_e2_lernuhr.js [--shots] [--webkit]
   Prüft Uhr stellen (Knöpfe und Ziehen, gekoppelte Zeiger), Uhr lesen, passende Uhr wählen, 24 Stunden, später/früher,
   Zeitspannen am Zeitstrahl, Fahrplan, Mein Tag, Uhren-Memory, Forscheraufgaben, Sprechweise und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'e2_lernuhr.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.ck-face', '.ck-bar'], ['.ck', '.slots'], ['.e2-term', '.e2-faces'], ['.e2-linehost', '.slots'], ['.e2-mtop', '.e2-mgrid'], ['.e2-plan', '.e2-zone']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: JSON.parse(JSON.stringify(t.solution)), rep: !!t.rep, data: JSON.parse(JSON.stringify(t.data)), type: t.answerType, hints: t.hints.map(h => h.text), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const keys = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
const fill = async (page, vals) => { for (let i = 0; i < vals.length; i++) { await page.locator('.slot').nth(i).click(); await keys(page, vals[i]); } await page.locator('.np-ok').click(); };
const confirm = page => page.locator('.np-ok:visible, .confirm-box .btn').first().click();
const auto = async page => { await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task))); await confirm(page); };
const next = async page => { const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else await page.locator('.confirm-box .btn, .np-ok:visible').last().click(); };
const finishRound = async page => { while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; } await auto(page); } };
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };
const done = page => page.locator('.entry .btn-go:visible').click();
const AGAIN = 'Schau noch einmal genau hin.';
const choose = (page, t, value) => page.locator('.choice', { hasText: t.choices.find(c => c.value === value).label }).first().click();
const ck = page => page.evaluate(() => LA.Clock.last.getValue());
const fmt = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') + ' Uhr';
const press = async (page, label, n) => { for (let i = 0; i < n; i++) await page.locator('.ck-btn', { hasText: label }).click(); };
/** Uhr mit den Knöpfen von 12:00 auf die Zeit t stellen (Raster step) */
const setTo = async (page, t, step) => { const h = Math.floor(t / 60) % 12, m = t % 60; await press(page, 'Stunde vor', h); if (m) await press(page, 'Minuten vor', m / step); };
const h12 = t => Math.floor(t / 60) % 12 || 12;

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, v;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Uhr stellen', 'Uhr lesen', 'Welche Uhr passt?', 'Vormittag oder Nachmittag?', 'Später und früher', 'Zeitspannen am Zeitstrahl', 'Fahrplan lesen', 'Mein Tag', 'Uhren-Memory', 'Über Mitternacht und mehrere Tage', 'Fahrplan mit Umsteigen', 'Zeiteinheiten umwandeln'], 'Standard: 12 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Uhren-Forscher'), 'Fuchs: Uhren-Forscher');

  section('1 Uhr stellen');
  t = await seek(page, '?embed=1&profil=S&modus=stellen&stufe=2', x => x.data.t % 60 === 30 && Math.floor(x.data.t / 60) < 11);
  d = t.data;
  eq([(await ck(page)).time, await page.locator('.ck-btn').count()], [720, 4], 'Uhr steht auf 12 Uhr; Knöpfe für Stunde und Minuten');
  if (full) await shotAll(page, 'stellen');
  await setTo(page, d.t + 60, 30);
  await done(page);
  eq([await errs(page), await bubble(page)], [['HALB_FALSCH'], AGAIN], '„halb“ eine Stunde zu spät gestellt → HALB_FALSCH');
  await press(page, 'Stunde zurück', 1);
  v = await ck(page);
  const ang = await page.evaluate(() => { const l = document.querySelector('.ck-hour'), x = +l.getAttribute('x2') - 120, y = +l.getAttribute('y2') - 120; return ((Math.atan2(y, x) * 180 / Math.PI + 90) % 360 + 360) % 360; });
  ok(v.face === d.t % 720 && Math.abs(ang - (d.t % 720) / 2) < 0.5 && ang % 30 > 14, 'gekoppelte Zeiger: Bei „halb“ steht der Stundenzeiger zwischen zwei Zahlen (' + ang.toFixed(1) + '°)');
  if (full) await shotAll(page, 'stellen_halb');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.') && (await bubble(page)).includes(fmt(d.t)), 'Uhr richtig gestellt: ' + await bubble(page));
  // Minutenzeiger ziehen: über die 12 hinweg geht die Stunde mit
  await start(page, '?embed=1&profil=S&modus=stellen&stufe=4&seed=2');
  t = await task(page); d = t.data;
  const box = await page.locator('.ck-svg').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2, R = box.width * 0.3, pt = deg => ({ x: cx + R * Math.sin(deg * Math.PI / 180), y: cy - R * Math.cos(deg * Math.PI / 180) });
  await page.mouse.move(pt(0).x, pt(0).y); await page.mouse.down();
  for (const deg of [30, 60, 90, 150, 210, 270, 330, 359, 30, 60]) { const p = pt(deg); await page.mouse.move(p.x, p.y, { steps: 2 }); }
  await page.mouse.up();
  eq((await ck(page)).time, 790, 'einmal rund und weiter bis zur 2: aus 12:00 wird 13:10 – die Stunde ist mitgegangen');
  if (full) await shotAll(page, 'stellen_ziehen');
  await page.evaluate(() => LA.Clock.last.setTime(720));
  await setTo(page, d.t, 5); await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Stufe 4 mit Knöpfen gestellt');
  await start(page, '?embed=1&profil=S&modus=stellen&stufe=3&seed=3');
  t = await task(page); d = t.data;
  await done(page); await done(page); await done(page);
  await page.waitForFunction(x => LA.Clock.last.getValue().face === x % 720, d.t);
  eq(await bubble(page), t.hints[1], 'Hilfe 2 stellt die Uhr vor');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Uhr lesen');
  t = await seek(page, '?embed=1&profil=S&modus=lesen&stufe=4', x => x.data.t % 60 >= 20 && x.data.t % 60 !== 30 && Math.floor(x.data.t / 60) % 12 !== (x.data.t % 60) / 5);
  d = t.data;
  ok(await page.locator('.ck-bar').isHidden() && await page.locator('.slot').count() === 2, 'Uhr zum Ablesen, zwei Lücken für Stunde und Minute');
  if (full) await shotAll(page, 'lesen');
  await fill(page, [(d.t % 60) / 5 || 12, (Math.floor(d.t / 60) % 12) * 5]);
  eq([await errs(page), await bubble(page)], [['ZEIGER_VERTAUSCHT'], AGAIN], 'Zeiger vertauscht gelesen → ZEIGER_VERTAUSCHT');
  await fill(page, [h12(d.t), d.t % 60]);
  eq(await bubble(page), `Richtig. Es ist ${fmt(d.t)}.`, 'richtig gelesen');
  await start(page, '?embed=1&profil=S&modus=lesen&stufe=6&seed=2');
  t = await task(page); d = t.data;
  ok(await page.locator('.ck-svg text').count() === 24 && (await page.locator('.ck-svg text').allTextContents()).includes('24'), 'Stufe 6: innerer Ring mit 13 bis 24');
  if (full) await shotAll(page, 'lesen_24');
  await fill(page, [Math.floor(d.t / 60) - 12, d.t % 60]);
  eq(await bubble(page), AGAIN, '12-Stunden-Zahl reicht in Stufe 6 nicht');
  await fill(page, [Math.floor(d.t / 60), d.t % 60]);
  eq(await bubble(page), `Richtig. Es ist ${fmt(d.t)}.`, '24-Stunden-Zeit');

  section('3 Welche Uhr passt?');
  await start(page, '?embed=1&profil=S&modus=zuordnen&stufe=3&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.e2-face').count(), await page.locator('.e2-term').textContent()], [3, fmt(d.t)], 'drei Uhren zur Auswahl');
  if (full) await shotAll(page, 'zuordnen');
  await page.locator('.e2-face').nth(d.order.indexOf('b')).click(); await done(page);
  eq([await errs(page), await bubble(page)], [['STUNDE_NICHT_MITGEFUEHRT'], AGAIN], 'Uhr mit stehengebliebenem Stundenzeiger → STUNDE_NICHT_MITGEFUEHRT');
  await page.locator('.e2-face').nth(d.order.indexOf('a')).click();
  eq(await page.locator('.e2-face.is-sel').count(), 1, 'genau eine Uhr gewählt');
  await done(page);
  eq(await bubble(page), `Richtig. Diese Uhr zeigt ${fmt(d.t)}.`, 'passende Uhr');

  section('4 Vormittag oder Nachmittag?');
  t = await seek(page, '?embed=1&profil=S&modus=vornach&stufe=6', x => x.kind === 'zu12');
  if (full) await shotAll(page, 'vornach');
  await type(page, t.data.h);
  eq(await bubble(page), AGAIN, 'nicht umgerechnet');
  await type(page, t.data.h - 12);
  eq(await bubble(page), `Richtig. ${t.data.h} Uhr ist ${t.data.h - 12} Uhr nachmittags.`, 'umgerechnet');

  section('5 Später und früher');
  t = await seek(page, '?embed=1&profil=S&modus=spaeter&stufe=4', x => x.data.t % 60 + x.data.dd >= 60 && Math.floor(x.data.t / 60) < 12);
  d = t.data;
  ok(await page.locator('.ck-digital').isVisible() && (await page.locator('.ck-digital').textContent()) === fmt(d.t), 'Uhr mit Digitalanzeige');
  if (full) await shotAll(page, 'spaeter');
  await fill(page, [h12(d.t), d.t % 60 + d.dd]);
  eq(await errs(page), ['ZEITSPANNE_100'], 'Minuten über 60 nicht umgerechnet → ZEITSPANNE_100');
  await fill(page, [h12(d.goal), d.goal % 60]);
  eq(await bubble(page), `Richtig. ${d.dd} Minuten später ist es ${fmt(d.goal)}.`, 'später');
  await page.waitForFunction(x => LA.Clock.last.getValue().time === x, d.goal);
  ok(true, 'die Uhr läuft zur neuen Zeit');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('6 Zeitspannen am Zeitstrahl');
  await start(page, '?embed=1&profil=S&modus=spanne&stufe=7&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.e2-tick').count(), await page.locator('.e2-arc').count()], [2, 0], 'Zeitstrahl mit Anfang und Ende');
  if (full) await shotAll(page, 'spanne');
  const dec = Math.floor(d.b / 60) * 100 + d.b % 60 - (Math.floor(d.a / 60) * 100 + d.a % 60);
  await fill(page, [Math.floor(dec / 100), dec % 100]);
  if (Math.floor(dec / 100) * 60 + dec % 100 !== d.dur) eq(await errs(page), ['ZEITSPANNE_100'], 'wie Kommazahlen gerechnet → ZEITSPANNE_100'); else { await fill(page, [9, 9]); }
  await fill(page, [9, 9]);
  eq([await bubble(page), await page.locator('.e2-arc').count(), (await page.locator('.e2-arc span').allTextContents()).every(x => x === '?')], [t.hints[0], d.legs.length, true], 'Hilfe 1 zeigt die Bögen bis zur vollen Stunde');
  if (full) await shotAll(page, 'spanne_hilfe1');
  await fill(page, [Math.floor(d.dur / 60), d.dur % 60]);
  ok((await bubble(page)).startsWith(`Richtig. Von ${fmt(d.a)} bis ${fmt(d.b)} sind es`) && !(await page.locator('.e2-arc span').allTextContents()).includes('?'), 'Zeitspanne richtig, Bögen beschriftet');
  if (full) await shotAll(page, 'spanne_richtig');
  t = await seek(page, '?embed=1&profil=S&modus=spanne&stufe=8', x => x.kind === 'zu');
  await type(page, t.data.m * 100 + t.data.s);
  eq(await errs(page), ['ZEITSPANNE_100'], '100 Sekunden je Minute → ZEITSPANNE_100');
  await type(page, t.data.t);
  ok((await bubble(page)).startsWith('Richtig.'), 'Sekunden');

  section('7 Fahrplan lesen');
  t = await seek(page, '?embed=1&profil=S&modus=fahrplan&stufe=7', x => x.kind === 'dauer');
  d = t.data;
  eq([await page.locator('.e2-plan tbody tr').count(), await page.locator('.e2-time').first().textContent()], [4, fmt(d.plan[0].t)], 'Fahrplan mit vier Haltestellen');
  if (full) await shotAll(page, 'fahrplan');
  await type(page, d.s + 1); await type(page, d.s + 1);
  eq([await bubble(page), await page.locator('.e2-plan tr.is-hl').count()], [t.hints[0], 2], 'Hilfe 1 markiert beide Zeilen');
  await type(page, d.s);
  eq(await bubble(page), `Richtig. Von ${fmt(d.a)} bis ${fmt(d.b)} sind es ${d.s} Minuten.`, 'Fahrzeit');

  section('8 Mein Tag');
  await start(page, '?embed=1&profil=S&modus=tag&stufe=1&seed=2');
  t = await task(page);
  if (full) await shotAll(page, 'tag');
  await choose(page, t, 'b');
  eq(await bubble(page), AGAIN, 'falsche Tageszeit');
  await choose(page, t, 'a');
  ok((await bubble(page)).startsWith('Richtig.'), 'Tageszeit: ' + await bubble(page));

  section('10 Uhren-Forscher (Fuchs)');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=7&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'finde') {
      for (const i of t.solution) await page.locator('.e2-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig. Bei '), 'finde alle: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await choose(page, t, 'b');
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await choose(page, t, 'a');
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else {
      if (t.kind === 'ueber') { await press(page, 'Minuten vor', 5); eq((await ck(page)).time, 725, 'die Uhr lässt sich zum Ausprobieren minutenweise stellen'); }
      await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page);
    }
  }
  eq([...kinds].sort(), ['finde', 'ueber', 'umsteigen', 'warum', 'zeiger'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('9 Uhren-Memory (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=memory&stufe=3');
  const ms = () => page.evaluate(() => LA.app.memory), say = () => page.locator('.e2-mtop .prompt').textContent();
  let m = await ms();
  eq([m.cards.length, m.cards.filter(c => c.kind === 'a').length, m.turn], [12, 6, 0], 'sechs Uhren und sechs Uhrzeiten, verdeckt');
  if (full) await shotAll(page, 'memory_start');
  const partner = i => m.cards.findIndex((c, k) => k !== i && c.t === m.cards[i].t), other = m.cards.findIndex((c, k) => k !== 0 && c.t !== m.cards[0].t);
  await page.locator('.e2-mcard').nth(0).click(); await page.locator('.e2-mcard').nth(other).click();
  eq([(await ms()).turn, await say()], [1, 'Kein Paar. Kind 2 ist dran.'], 'kein Paar: Wechsel');
  if (full) await shotAll(page, 'memory_keinpaar');
  await page.waitForFunction(() => LA.app.memory.cards.every(c => !c.open));
  for (let i = 0; i < 12; i++) { m = await ms(); if (m.cards[i].done) continue; await page.locator('.e2-mcard').nth(i).click(); await page.locator('.e2-mcard').nth(partner(i)).click(); if (i === 0 && full) await shotAll(page, 'memory_paar'); }
  m = await ms();
  eq([m.over, m.pts, await say()], [true, [0, 6], 'Alle Paare gefunden. Kind 1: 0 · Kind 2: 6.'], 'alle Paare gefunden');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Erweiterung 1.1 (W-E2): über Mitternacht, mehrere Tage, Umsteigen, Umwandeln');
  const bub = async () => { await page.waitForFunction(() => { const b = document.querySelector('.bubble-text'); return b && b.textContent.trim(); }, null, { timeout: 4000 }).catch(() => {}); return bubble(page); };
  let tn = await seek(page, '?embed=1&profil=S&modus=nacht&stufe=9', x => x.kind === 'mitternacht');
  eq(await page.locator('.e2-tick.is-midnight').count(), 1, 'Zeitstrahl mit Tageswechsel (Mitternacht markiert)');
  if (full) await shotAll(page, 'nacht');
  const naive = Math.abs(tn.data.b % 1440 - tn.data.a % 1440);
  await fill(page, [Math.floor(naive / 60), naive % 60]);
  eq(await errs(page), ['TAGESWECHSEL'], 'ohne Tageswechsel gerechnet: TAGESWECHSEL');
  await fill(page, tn.solution[0]);
  ok((await bub()).startsWith('Richtig.') && await page.locator('.e2-arc').count() >= 2, 'Schlafdauer über Mitternacht, Bögen am Zeitstrahl');
  tn = await seek(page, '?embed=1&profil=S&modus=nacht&stufe=9', x => x.kind === 'tage');
  await fill(page, tn.solution[0]);
  ok((await bub()).startsWith('Richtig.'), 'Zeitspanne über mehrere Tage: ' + tn.data.vars.span);
  tn = await seek(page, '?embed=1&profil=S&modus=umsteigen&stufe=9', x => x.data.wrong != null);
  eq(await page.locator('.e2-plan-s').count(), 2, 'zwei Fahrpläne');
  if (full) await shotAll(page, 'umsteigen');
  await fill(page, [Math.floor(tn.data.wrong / 60), tn.data.wrong % 60]);
  eq(await errs(page), ['ANSCHLUSS'], 'abgefahrenen Anschluss genommen');
  await fill(page, tn.solution[0]);
  ok((await bub()).startsWith('Richtig.'), 'Ankunft nach dem Umsteigen: ' + tn.data.vars.z);
  tn = await seek(page, '?embed=1&profil=S&modus=zeitumrechnen&stufe=10', x => x.kind === 'h2min');
  await type(page, tn.data.wrong);
  eq(await errs(page), ['ZEITSPANNE_100'], 'mit 100 statt 60 gerechnet');
  await type(page, tn.solution);
  ok((await bub()).startsWith('Richtig'), 'Stunden in Minuten');
  tn = await seek(page, '?embed=1&profil=S&modus=zeitumrechnen&stufe=10', x => x.kind === 'mix');
  await fill(page, tn.solution[0]);
  ok((await bub()).startsWith('Richtig'), 'Minuten in h und min');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich, Sprechweise');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Welche Uhr passt?' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await page.locator('.e2-face').nth(t.data.order.indexOf('c')).click(); await done(page);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Uhrzeiten stellen und lesen') && body.includes('Stunden- und Minutenzeiger verwechselt'), 'Auswertung mit Kompetenz und Fehlertyp ZEIGER_VERTAUSCHT');
  if (full) await shotAll(page, 'lehrkraft');
  await tab(page, 'Einstellungen');
  await page.locator('select', { has: page.locator('option[value="ost"]') }).selectOption('ost');
  if (full) await shotAll(page, 'lehrkraft_einstellungen');
  await closeTeacher(page);
  t = await seek(page, '?embed=1&profil=S&modus=stellen&stufe=3', x => x.data.word && x.data.t % 60 === 45);
  ok(/Es ist drei viertel \S+\.$/.test(await page.locator('.prompt').first().textContent()), 'Abnahme: Sprechweise umgestellt: ' + await page.locator('.prompt').first().textContent());
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('e2_lernuhr', run).catch(e => { console.error(e); process.exit(1); });
