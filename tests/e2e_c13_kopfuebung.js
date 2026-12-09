/* E2E-Test für C13 Kopfübung: node tests/e2e_c13_kopfuebung.js [--shots] [--webkit]
   Prüft die fünf Übungen mit richtigen und typisch falschen Antworten, Dezimal-Eingabe, Hilfe und das Handy-Layout. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, shotAll, main } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'c13_kopfuebung.html');

const task = page => page.evaluate(() => { const t = LA.shell.task; return { solution: t.solution, data: JSON.parse(JSON.stringify(t.data)), comma: t.comma, hints: t.hints.map(h => h.text) }; });
const keys = async (page, n) => { for (const c of String(n).replace('.', ',')) await page.locator('.np-key', { hasText: new RegExp('^' + (c === ',' ? ',' : c) + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };

async function run(browser, name) {
  const full = name === 'Chromium';
  const ctx = await newContext(browser);
  const page = await newPage(ctx);
  let t;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Funktionswerte', 'Umkehraufgaben', 'Zehnerpotenzen', 'Potenzen im Kopf', 'Kopfübung gemischt'], 'fünf Übungen');
  if (full) await shotAll(page, 'start');

  section('1 Funktionswerte: Rechenart verwechselt, dann richtig');
  t = await seek(page, '?embed=1&profil=S&modus=funktion&stufe=1', x => x.data.wrong.length > 0 && Number.isInteger(x.data.wrong[0].v) && !x.comma);
  eq(await page.locator('.kf-def').count(), 1, 'Funktionsterm steht da');
  await type(page, t.data.wrong[0].v);
  eq((await errs(page))[0], t.data.wrong[0].c, 'typischer Fehler wird als Fehlertyp gezählt');
  ok((await bubble(page)).length > 10, 'konkrete Rückmeldung schon beim ersten Fehler');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig'), 'richtig');
  if (full) await shotAll(page, 'funktion');

  section('Hilfe zeigt den Rechenschritt');
  t = await seek(page, '?embed=1&profil=S&modus=funktion&stufe=2', x => !x.comma);
  eq(await page.locator('.kf-step:not([hidden])').count(), 0, 'Schritt erst mit Hilfe');
  await type(page, t.solution + 777); await type(page, t.solution + 778);
  eq(await page.locator('.kf-step:not([hidden])').count(), 1, 'Hilfe zeigt den Rechenschritt');
  await type(page, t.solution);

  section('2 Umkehraufgaben');
  t = await seek(page, '?embed=1&profil=S&modus=umkehren&stufe=1', x => x.data.wrong.length > 0 && /\+|−/.test(x.data.def));
  await type(page, t.data.wrong[0].v);
  eq((await errs(page))[0], 'UMKEHR_FALSCH', 'dieselbe Rechenart noch einmal');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig'), 'richtig');

  section('3 Zehnerpotenzen');
  t = await seek(page, '?embed=1&profil=S&modus=zehnerpotenz&stufe=1', x => x.data.wrong.some(w => w.c === 'NULLEN_FALSCH'));
  await type(page, t.solution + 1);
  eq((await errs(page))[0], 'NULLEN_FALSCH', 'Nullen verzählt');
  await type(page, t.solution);

  section('4 Potenzen im Kopf mit Komma');
  t = await seek(page, '?embed=1&profil=S&modus=kopfpotenz&stufe=2', x => x.comma);
  await type(page, String(t.solution).replace('.', ','));
  ok((await bubble(page)).startsWith('Richtig'), 'Dezimalzahl mit Komma wird akzeptiert');
  if (full) await shotAll(page, 'kopfpotenz_komma');

  section('5 Gemischt');
  await start(page, '?embed=1&profil=S&modus=mix&stufe=2&seed=5');
  t = await task(page);
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig'), 'gemischte Aufgabe lösbar');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Handy: Beispiel „So geht es“ und Ziffernblock im Bild');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto(URL0 + '?modus=kopfpotenz&stufe=2&lock=1&embed=1&profil=F&beispiel=1&leise=1&seed=3');
  eq(await page.locator('.stage.is-example').count(), 1, 'Beispiel vor der ersten Aufgabe');
  await page.locator('.bubble-actions .btn').click();
  eq(await page.evaluate(() => { const o = document.querySelector('.np-ok').getBoundingClientRect(); return o.bottom <= innerHeight && o.width > 0; }), true, 'Handy: OK-Taste im Bild');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
}

main('c13_kopfuebung', run);
