/* E2E-Test für C14 Teiler, Vielfache und Teilbarkeit: node tests/e2e_c14_teilbarkeit.js [--shots] [--webkit]
   Prüft die fünf Übungen mit richtigen und typisch falschen Antworten, Hilfe (Rechenschritt) und das Handy-Layout. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, shotAll, main } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'c14_teilbarkeit.html');

const task = page => page.evaluate(() => { const t = LA.shell.task; return { solution: t.solution, data: JSON.parse(JSON.stringify(t.data)), type: t.answerType }; });
const keys = async (page, n) => { for (const c of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + c + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
const choose = (page, value) => page.locator('.choice', { hasText: new RegExp('^' + (value ? 'ja' : 'nein') + '$') }).first().click();
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };

async function run(browser, name) {
  const ctx = await newContext(browser);
  const page = await newPage(ctx);
  let t;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Teiler oder nicht?', 'Alle Teiler finden', 'Vielfache', 'Teilbarkeitsregeln', 'Primzahl oder nicht?'], 'fünf Übungen');

  section('1 Teiler oder nicht? (Rest übersehen)');
  t = await seek(page, '?embed=1&profil=S&modus=teilt&stufe=1', x => x.solution === false);
  await choose(page, true);
  eq(await errs(page), ['REST_UEBERSEHEN'], 'Rest übersehen');
  ok((await bubble(page)).length > 10, 'konkrete Rückmeldung');
  await choose(page, false);
  ok((await bubble(page)).startsWith('Richtig'), 'richtig, mit Rechnung');

  section('2 Alle Teiler');
  t = await seek(page, '?embed=1&profil=S&modus=teilerzahl&stufe=1', x => x.data.wrong.some(w => w.c === 'EINS_ODER_ZAHL_VERGESSEN'));
  await type(page, t.data.wrong.find(w => w.c === 'EINS_ODER_ZAHL_VERGESSEN').v);
  eq(await errs(page), ['EINS_ODER_ZAHL_VERGESSEN'], '1 und Zahl selbst vergessen');
  await type(page, t.solution + 50);
  eq(await page.locator('.td-step:not([hidden])').count(), 1, 'Hilfe zeigt die Teilerpaare');
  await type(page, t.solution);

  section('3 Vielfache');
  t = await seek(page, '?embed=1&profil=S&modus=vielfache&stufe=1', x => x.data.wrong.some(w => w.c === 'VIELFACHES_DAVOR'));
  await type(page, t.data.wrong.find(w => w.c === 'VIELFACHES_DAVOR').v);
  eq(await errs(page), ['VIELFACHES_DAVOR'], 'Vielfaches davor');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig'), 'richtig');

  section('4 Teilbarkeitsregeln');
  t = await seek(page, '?embed=1&profil=S&modus=regeln&stufe=2', x => x.data.d === 3 && x.solution === true);
  await choose(page, false);
  eq((await errs(page)).length, 1, 'falsch wird gezählt');
  await choose(page, true);
  ok((await bubble(page)).startsWith('Richtig'), 'richtig');

  section('5 Primzahl oder nicht? (Falle 1)');
  t = await seek(page, '?embed=1&profil=S&modus=prim&stufe=1', x => x.data.n === '1');
  await choose(page, true);
  eq(await errs(page), ['EINS_IST_PRIM'], 'die 1 ist keine Primzahl');
  await choose(page, false);
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Handy: Ja/Nein-Knöpfe im Bild');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto(URL0 + '?modus=teilt&stufe=1&lock=1&embed=1&profil=F&beispiel=1&leise=1&seed=3');
  await page.locator('.bubble-actions .btn').click();
  eq(await page.evaluate(() => { const o = document.querySelector('.choice').getBoundingClientRect(); return o.bottom <= innerHeight && o.width > 0; }), true, 'Handy: Auswahl im Bild');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
}

main('c14_teilbarkeit', run);
