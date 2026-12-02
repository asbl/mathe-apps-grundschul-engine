/* E2E-Test für F8 Fläche und Umfang: node tests/e2e_f8_flaeche_umfang.js [--shots] [--webkit]
   Prüft Auslegen (Quadrate legen), Rand ablaufen (Randstücke markieren, Ameise zählt), Diagnose FLAECHE_UMFANG,
   RAND_KAESTCHEN, ECKE_DOPPELT, EINHEIT_QUADRAT, Rechtecke, Fläche oder Umfang, Was passiert …, Figur mit Loch,
   Werkstatt (Fläche und Umfang live), Bau-Wettstreit und den Lehrkraftbereich. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'f8_flaeche_umfang.html');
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
/** Kästchen (x, y) im Raster des Werkstatt-/Bau-Feldes antippen */
const tapCell = async (page, x, y) => { const b = await page.locator('.f8-fig').first().boundingBox(), W = 10, H = 6; await page.mouse.click(b.x + (x + 0.5) * b.width / W, b.y + (y + 0.5) * b.height / H); };

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Auslegen und zählen', 'Rand ablaufen', 'Fläche oder Umfang?', 'Rechtecke rechnen', 'Gleiche Fläche – anderer Umfang', 'Was passiert, wenn …?', 'cm² und m² schätzen', 'Welche Einheit?', 'Figuren-Werkstatt', 'Bau-Wettstreit'], 'Standard: 10 Übungen');
  if (full) await shotAll(page, 'start_S');

  section('1 Auslegen und zählen');
  t = await seek(page, '?embed=1&profil=S&modus=auslegen&stufe=1', () => true);
  d = t.data;
  const cells = page.locator('.f8-cell');
  eq(await cells.count(), d.A, 'Figur mit ' + d.A + ' Kästchen');
  await cells.nth(0).click(); await cells.nth(1).click();
  eq(await page.locator('.f8-tile').count(), 2, 'zwei Quadrate gelegt');
  ok((await page.locator('.f8-info').textContent()).includes('2 Quadrate'), 'Zähler zeigt 2');
  if (full) await shotAll(page, 'auslegen');
  await type(page, d.P);
  eq(await errs(page), ['FLAECHE_UMFANG'], 'Umfang statt Fläche: FLAECHE_UMFANG');
  await type(page, d.A);
  ok((await bubble(page)).startsWith('Richtig.'), 'Fläche ' + d.A);
  t = await seek(page, '?embed=1&profil=S&modus=auslegen&stufe=4', () => true);
  if (full) await shotAll(page, 'zusammengesetzt');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'zusammengesetzte Figur (' + t.kind + '): ' + t.solution);

  section('2 Rand ablaufen (Ameise, RAND_KAESTCHEN, ECKE_DOPPELT)');
  t = await seek(page, '?embed=1&profil=S&modus=rand&stufe=2', x => true);
  d = t.data;
  const border = await page.evaluate(c => LA.app.borderCells(c), d.cells), corners = await page.evaluate(c => LA.app.convexCorners(c), d.cells);
  await page.locator('.f8-edge').first().click({ force: true });
  ok((await page.locator('.f8-info').textContent()).includes('1 Randstücke'), 'Randstück markiert');
  if (full) await shotAll(page, 'rand');
  await type(page, border);
  eq(await errs(page), [border === d.A ? 'FLAECHE_UMFANG' : 'RAND_KAESTCHEN'], 'Randkästchen gezählt (' + border + ')');
  await type(page, d.P + corners);
  eq((await errs(page))[1], 'ECKE_DOPPELT', 'Ecken doppelt gezählt (' + (d.P + corners) + ')');
  await type(page, d.P + 1);
  await page.waitForFunction(p => (document.querySelector('.f8-info') || {}).textContent === 'Die Ameise ist ' + p + ' Kästchenlängen gelaufen.', d.P, { timeout: 20000 }).catch(() => {});
  eq(await page.locator('.f8-info').textContent(), 'Die Ameise ist ' + d.P + ' Kästchenlängen gelaufen.', 'Ameise läuft den Rand ab und zählt');
  eq(await page.locator('.f8-edge.is-marked').count(), d.P, 'alle Randstücke markiert');

  section('3 Fläche oder Umfang?, 4 Rechtecke, 5 Gleiche Fläche, 6 Was passiert');
  t = await seek(page, '?embed=1&profil=S&modus=situation&stufe=2', x => x.data.s === 'zaun');
  await choose(page, t, 'f');
  eq(await errs(page), ['FLAECHE_UMFANG'], 'Zaun → Fläche: FLAECHE_UMFANG');
  await choose(page, t, 'u');
  ok((await bubble(page)).includes('Umfang'), 'Zaun → Umfang');
  t = await seek(page, '?embed=1&profil=S&modus=rechteck&stufe=3', () => true);
  d = t.data;
  eq(await page.locator('.f8-tile').count(), d.w + d.h - 1, 'nur erste Reihe und Spalte ausgelegt');
  if (full) await shotAll(page, 'rechteck');
  await type(page, 2 * (d.w + d.h));
  eq(await errs(page), ['FLAECHE_UMFANG'], 'Umfang statt Fläche');
  await type(page, d.w * d.h);
  ok((await bubble(page)).includes(' = ' + d.w * d.h + ' cm²'), 'Reihen mal Spalten');
  t = await seek(page, '?embed=1&profil=S&modus=gleich&stufe=6', x => x.solution !== 'g');
  if (full) await shotAll(page, 'gleich');
  await choose(page, t, 'g');
  eq(await errs(page), ['FLAECHE_UMFANG'], 'gleiche Fläche → gleicher Umfang? FLAECHE_UMFANG');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'größerer Umfang erkannt');
  t = await seek(page, '?embed=1&profil=S&modus=wasPassiert&stufe=6', x => x.kind === 'eckeWeg:u');
  if (full) await shotAll(page, 'wasPassiert');
  await choose(page, t, 'kleiner');
  eq(await errs(page), ['FLAECHE_UMFANG'], 'Fläche wird kleiner, also auch der Umfang? FLAECHE_UMFANG');
  await choose(page, t, 'gleich');
  ok((await bubble(page)).includes('bleibt gleich'), 'Ecke weg: Umfang bleibt gleich');

  section('7 Schätzen, Einheit (EINHEIT_QUADRAT), 9 Forscher');
  t = await seek(page, '?embed=1&profil=S&modus=schaetzen&stufe=5', () => true);
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Stützpunkt: ' + t.solution);
  t = await seek(page, '?embed=1&profil=S&modus=einheit&stufe=5', x => x.data.kind === 'f');
  if (full) await shotAll(page, 'einheit');
  await choose(page, t, t.data.u);
  eq(await errs(page), ['EINHEIT_QUADRAT'], t.data.u + ' statt ' + t.data.u + '²');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig'), 'Einheit ' + t.solution);
  t = await seek(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=6', x => x.kind === 'loch');
  if (full) await shotAll(page, 'forscher_loch');
  await type(page, t.data.vars.a);
  eq(await errs(page), ['RAND_KAESTCHEN'], 'nur den äußeren Rand gezählt');
  await type(page, t.solution);
  ok((await bubble(page)).includes('am Loch'), 'Lochrand zählt zum Umfang: ' + t.solution);
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Werkstatt: Fläche und Umfang live');
  await page.goto(URL0 + '?embed=1&profil=S&modus=werkstatt');
  let w = await page.evaluate(() => LA.app.werkstatt);
  eq([w.A, w.P], [6, 10], 'Start: Rechteck 3 · 2');
  await tapCell(page, 3, 2);
  w = await page.evaluate(() => LA.app.werkstatt);
  eq([w.A, w.P], [5, 10], 'Ecke wegnehmen: Fläche 5, Umfang bleibt 10');
  await tapCell(page, 6, 2);
  w = await page.evaluate(() => LA.app.werkstatt);
  eq([w.A, w.P], [6, 12], 'außen anlegen: Umfang 12');
  ok((await page.locator('.f8-live').textContent()).includes('Umfang: 12'), 'Anzeige live');
  if (full) await shotAll(page, 'werkstatt');

  section('8 Bau-Wettstreit (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=bauen&seed=4');
  let b = await page.evaluate(() => LA.app.bauen);
  for (let x = 0; x < 10; x++) await tapCell(page, x, 0);
  await tapCell(page, 0, 1); await tapCell(page, 0, 2);           // Kind 1: lange Figur (Umfang 26)
  ok(!(await page.locator('.f8-fertig').isDisabled()), 'Fertig erst bei 12 zusammenhängenden Quadraten');
  if (full) await shotAll(page, 'bauen');
  await page.locator('.f8-fertig').click();
  for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) await tapCell(page, x, y);   // Kind 2: Rechteck 4 · 3 (Umfang 14)
  await page.locator('.f8-fertig').click();
  b = await page.evaluate(() => LA.app.bauen);
  eq(b.last.p, [26, 14], 'Umfänge 26 und 14');
  eq(b.points, b.goal === 'gross' ? [1, 0] : [0, 1], 'Punkt für den ' + (b.goal === 'gross' ? 'größeren' : 'kleineren') + ' Umfang');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Rand ablaufen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Umfang als Länge des Randes'), 'Auswertung mit Kompetenz');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('f8_flaeche_umfang', run).catch(e => { console.error(e); process.exit(1); });
