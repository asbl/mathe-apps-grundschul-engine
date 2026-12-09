/* E2E-Test für C10 Rechengesetze und Nachbaraufgaben: node tests/e2e_c10_rechengesetze.js [--shots] [--webkit]
   Prüft Nachbaraufgaben am Feld, Partnerzahlen, Antippen und Umstellen, Gesetze, Zusammenfassen und das Layout. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'c10_rechengesetze.html');
groups.push(['.round .coach', '.prompt-row'], ['.rg-field', '.rg-col'], ['.rg-cards', '.rg-pairline']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { solution: JSON.parse(JSON.stringify(t.solution)), data: JSON.parse(JSON.stringify(t.data)), hints: t.hints.map(h => h.text), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const keys = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };

async function run(browser, name) {
  const full = name === 'Chromium';
  const ctx = await newContext(browser);
  const page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Nachbaraufgaben', 'Partnerzahlen', 'Geschickt rechnen', 'Welches Gesetz?', 'Zusammenfassen'], 'fünf Übungen');
  if (full) await shotAll(page, 'start');

  section('1 Nachbaraufgaben');
  t = await seek(page, '?embed=1&profil=S&modus=nachbar&stufe=1', x => x.data.delta > 0 && x.data.reihe);
  d = t.data;
  eq([await page.locator('.rg-dot').count(), await page.locator('.rg-dot.rg-add').count()], [d.a2 * d.b2, d.b], 'Feld mit grüner Reihe, die dazukommt');
  if (full) await shotAll(page, 'nachbar_dazu');
  await type(page, d.p + 1);
  eq(await errs(page), ['NUR_EINS'], 'nur 1 addiert');
  ok((await bubble(page)).includes('mit je'), 'konkrete Rückmeldung nennt den Streifen und seine Punkte');
  await type(page, d.q);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig');
  t = await seek(page, '?embed=1&profil=S&modus=nachbar&stufe=1', x => x.data.delta < 0);
  d = t.data;
  eq(await page.locator('.rg-dot.rg-sub').count(), d.k * d.len, 'wegfallender Streifen rot');
  if (full) await shotAll(page, 'nachbar_weg');

  section('2 Partnerzahlen');
  await start(page, '?embed=1&profil=S&modus=partner&stufe=2&seed=3'); t = await task(page); d = t.data;
  await type(page, d.z - d.a);
  eq(await errs(page), ['PLUS_STATT_MAL'], 'ergänzt statt multipliziert');
  await type(page, d.b);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig');

  section('3 Geschickt rechnen');
  t = await seek(page, '?embed=1&profil=S&modus=geschickt&stufe=1', x => x.data.pair[0] !== 1 && x.data.pair[1] !== 1);
  d = t.data;
  await page.locator('.rg-card').nth(0).click(); await page.locator('.rg-card').nth(1).click();
  ok((await page.locator('.rg-note').textContent()).includes('keine glatte Zahl'), 'falsches Paar: Hinweis, kein Fehlversuch');
  eq(await errs(page), [], 'falsches Paar zählt nicht');
  await page.locator('.rg-card').nth(d.pair[0]).click(); await page.locator('.rg-card').nth(d.pair[1]).click();
  eq(await page.locator('.rg-card.is-pair').count(), 2, 'Paar gefunden');
  ok((await page.locator('.rg-pairline').textContent()).includes(' · ' + d.r), 'umgestellte Rechnung');
  if (full) await shotAll(page, 'geschickt_paar');
  await type(page, d.p);
  eq(await page.evaluate(() => LA.shell.round.entries.slice(-1)[0].obs), ['PAAR_GEFUNDEN'], 'Beobachtung im Protokoll');

  section('4 Welches Gesetz?');
  await start(page, '?embed=1&profil=S&modus=gesetz&stufe=1&seed=5'); t = await task(page);
  const wrong = t.choices.find(c => c.value !== t.solution);
  await page.locator('.choice', { hasText: wrong.label }).click();
  eq((await errs(page)).length, 1, 'falsches Gesetz gezählt');
  await page.locator('.choice', { hasText: t.choices.find(c => c.value === t.solution).label }).click();
  ok((await bubble(page)).startsWith('Richtig:'), 'richtig');
  if (full) await shotAll(page, 'gesetz');

  section('5 Zusammenfassen');
  await start(page, '?embed=1&profil=S&modus=zusammenfassen&stufe=1&seed=2'); t = await task(page); d = t.data;
  await type(page, d.s);
  eq(await errs(page), ['SUMME_GENOMMEN'], 'nur die Summe');
  await type(page, d.s);
  eq(await page.locator('.rg-klammer').count(), 1, 'Hilfe 1 zeigt die Klammer');
  if (full) await shotAll(page, 'zusammenfassen_hilfe');
  await type(page, d.p);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Anfänger: Beispiel „So geht es“ und Handy');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto(URL0 + '?modus=nachbar&stufe=1&lock=1&embed=1&profil=F&beispiel=1&leise=1&seed=3');
  eq(await page.locator('.stage.is-example').count(), 1, 'Beispiel vor der ersten Aufgabe');
  ok(/Punkte (dazu|weg)/.test(await page.locator('.bubble-text').textContent()), 'Beispiel erklärt, wie viele Punkte dazukommen oder wegfallen');
  await page.locator('.bubble-actions .btn').click();
  eq(await page.evaluate(() => { const f = document.querySelector('.rg-field').getBoundingClientRect(); return f.width > 250 && f.height > 100; }), true, 'Handy: Feld gut sichtbar');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
}

main('c10_rechengesetze', run);
