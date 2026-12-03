/* E2E-Test für D5 Gleich-Werkstatt: node tests/e2e_d5_gleich_werkstatt.js [--shots] [--webkit]
   Prüft Waage ins Gleichgewicht (WAAGE_SEITE), Waage → Gleichung, Stimmt das?, Platzhalter mit GLEICH_ERGIBT und Erklärung an der Waage,
   Gleich-Ketten, Symbolrätsel, Gleichungs-Waage mit Gewichten, Forscher, Waagen-Duell und den Lehrkraftbereich. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'd5_gleich_werkstatt.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: JSON.parse(JSON.stringify(t.solution)), data: JSON.parse(JSON.stringify(t.data)), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const keys = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
const auto = page => page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task)));
const next = async page => { const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else await page.locator('.confirm-box .btn, .np-ok:visible').last().click(); };
const finishRound = async page => { while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; } await auto(page); } };
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = async page => { await page.waitForFunction(() => { const b = document.querySelector('.bubble-text'); return b && b.textContent.trim(); }, null, { timeout: 4000 }).catch(() => {}); return page.locator('.bubble-text').textContent(); };
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };
const choose = (page, t, value) => page.locator('.choice', { hasText: t.choices.find(c => c.value === value).label }).first().click();

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').count() >= 7, true, 'Übungen sichtbar: ' + (await page.locator('.mode-title').allTextContents()).join(', '));
  if (full) await shotAll(page, 'start_S');

  section('1 Waage ins Gleichgewicht (WAAGE_SEITE)');
  t = await seek(page, '?embed=1&profil=S&modus=waage&stufe=1', () => true);
  d = t.data;
  ok(!(await page.locator('.d5-scale').getAttribute('class')).includes('is-even'), 'Waage zu Beginn schief');
  await page.locator('.d5-add[data-side="l"][data-d="1"]').click();
  if (full) await shotAll(page, 'waage');
  await page.locator('.btn-go').click();
  eq(await errs(page), ['WAAGE_SEITE'], 'auf die schwerere Seite gelegt');
  await page.locator('.d5-add[data-side="l"][data-d="-1"]').click();
  for (let i = 0; i < d.vars.fehlt; i++) await page.locator('.d5-add[data-side="r"][data-d="1"]').click();
  ok((await page.locator('.d5-scale').getAttribute('class')).includes('is-even') && (await page.locator('.d5-eq').textContent()).includes('='), 'Gleichgewicht, Gleichung live: ' + await page.locator('.d5-eq').textContent());
  await page.locator('.btn-go').click();
  ok((await bubble(page)).startsWith('Richtig.'), 'Waage im Gleichgewicht');

  section('2 Waage → Gleichung, 3 Stimmt das?');
  t = await seek(page, '?embed=1&profil=S&modus=waagegleichung&stufe=2', () => true);
  if (full) await shotAll(page, 'waagegleichung');
  await choose(page, t, t.data.op);
  eq(await errs(page), ['GLEICH_ERGIBT'], '„ergibt“-Schreibweise gewählt');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig'), 'passende Gleichung');
  t = await seek(page, '?embed=1&profil=S&modus=stimmt&stufe=2', x => x.kind === 'links');
  await choose(page, t, 'falsch');
  eq(await errs(page), ['GLEICH_ERGIBT'], 'Ergebnis links für falsch gehalten');
  await choose(page, t, 'wahr');
  ok((await bubble(page)).startsWith('Richtig'), t.data.t + ' stimmt');

  section('4 Platzhalter (Abnahme: GLEICH_ERGIBT erkannt und mit der Waage erklärt)');
  t = await seek(page, '?embed=1&profil=S&modus=platzhalter&stufe=2', () => true);
  if (full) await shotAll(page, 'platzhalter');
  await type(page, t.data.ergibt);
  eq(await errs(page), ['GLEICH_ERGIBT'], t.data.t + ' → ' + t.data.ergibt + ': GLEICH_ERGIBT');
  ok(await page.locator('.d5-scalehost .d5-scale').count() === 1 && !(await page.locator('.d5-scalehost .d5-scale').getAttribute('class')).includes('is-even') && (await page.locator('.d5-note').textContent()).includes('Waage'), 'Erklärung: Die Waage kippt mit dieser Zahl');
  if (full) await shotAll(page, 'platzhalter_erklaert');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig'), 'Lücke richtig: ' + t.solution);

  section('5 Gleich-Ketten, 6 Symbolrätsel, Gewichte, 8 Forscher');
  t = await seek(page, '?embed=1&profil=S&modus=ketten&stufe=3', () => true);
  for (const i of t.solution) await page.locator('.d5-card').nth(i).click();
  if (full) await shotAll(page, 'ketten');
  await page.locator('.btn-go').click();
  ok((await bubble(page)).startsWith('Richtig.'), 'Gleich-Kette gefunden');
  t = await seek(page, '?embed=1&profil=S&modus=symbol&stufe=5', () => true);
  eq(await page.locator('.d5-fig').count(), 2, 'zwei Waagen mit Symbolen');
  if (full) await shotAll(page, 'symbol');
  await type(page, t.data.wrong);
  eq(await errs(page), ['SYMBOL_FALSCH'], 'Summe statt Wert');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig'), 'Symbolwert gefunden');
  t = await seek(page, '?embed=1&profil=S&modus=gewichte&stufe=6', () => true);
  if (full) await shotAll(page, 'gewichte');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Paket gewogen');
  t = await seek(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3', x => x.kind === 'ben');
  await choose(page, t, 'b');
  eq(await errs(page), ['GLEICH_KETTE'], 'falsche Gleichheitskette nicht erkannt');
  await choose(page, t, 'a');
  ok((await bubble(page)).startsWith('Richtig'), 'Kette richtig aufgeschrieben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('7 Waagen-Duell (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=duell&seed=3');
  let s = await page.evaluate(() => LA.app.duell);
  if (full) await shotAll(page, 'duell');
  while (!(await page.evaluate(() => LA.app.duell.over))) { s = await page.evaluate(() => LA.app.duell); const rest = s.L - s.R; await page.locator(`.d5-put[data-n="${Math.min(3, rest)}"]`).click(); }
  s = await page.evaluate(() => LA.app.duell);
  ok(s.L === s.R && s.points[0] + s.points[1] === 1 && (await page.locator('.d5-free .prompt').textContent()).startsWith('Gleichgewicht'), 'Punkt für das Gleichgewicht');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Platzhalter' }).first().click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('ist so viel wie'), 'Auswertung mit Kompetenz');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('d5_gleich_werkstatt', run).catch(e => { console.error(e); process.exit(1); });
