/* E2E-Test für C12 Potenzfunktionen: node tests/e2e_c12_potenzfunktionen.js [--shots] [--webkit]
   Prüft alle sieben Übungen: Graphen werden gezeichnet (ohne Linie über die Polstelle), typische Fehler melden ihren
   Fehlertyp, die Hilfe zeichnet den Graphen bzw. Asymptoten, Zahleingabe mit Komma, Layout. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'c12_potenzfunktionen.html');
groups.push(['.round .coach', '.prompt-row'], ['.c12-term', '.pl-svg']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { solution: t.solution, data: JSON.parse(JSON.stringify(t.data)), hints: t.hints.map(h => h.text) }; });
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = page => page.locator('.bubble-text').textContent();
const pick = (page, label) => page.evaluate(l => [...document.querySelectorAll('.choice')].find(b => b.textContent === l).click(), label);
const keys = async (page, n) => { for (const d of String(n).replace('.', ',')) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };
const coded = (t, code) => Object.keys(t.data.codes || {}).find(l => t.data.codes[l] === code);
const graphs = page => page.locator('.pl-graph').count();

async function run(browser, name) {
  const full = name === 'Chromium';
  const ctx = await newContext(browser);
  const page = await newPage(ctx);
  let t;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Graph und Term', 'Eigenschaften', 'Verschieben und Strecken', 'Schnittpunkte', 'Exponent und Faktor bestimmen', 'Wenn x wächst', 'Funktionen im Sachzusammenhang'], 'sieben Übungen');
  if (full) await shotAll(page, 'start');

  section('Graph und Term');
  t = await seek(page, '?embed=1&profil=S&modus=zuordnen&stufe=2', x => x.data.f.n === -1 && !!coded(x, 'SPIEGELUNG'));
  eq(await graphs(page), 2, 'Hyperbel in zwei Ästen, keine Linie über x = 0');
  await pick(page, coded(t, 'SPIEGELUNG'));
  eq(await errs(page), ['SPIEGELUNG'], 'Vorzeichen übersehen');
  eq(await bubble(page), 'Achte auf das Vorzeichen: Liegt der Graph oben oder unten?', 'konkreter Tipp zum Fehler');
  await pick(page, coded(t, 'GERADE_UNGERADE') || coded(t, 'EXP_VORZEICHEN'));
  eq(await page.locator('.pl-point').count(), 1, 'Hilfe zeigt den Punkt bei x = 1');
  if (full) await shotAll(page, 'zuordnen_hilfe');
  await pick(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig');

  section('Eigenschaften');
  t = await seek(page, '?embed=1&profil=S&modus=eigenschaften&stufe=1', x => !!coded(x, 'NULL_IM_WERTEBEREICH'));
  eq(await page.locator('.pl-svg').count(), 0, 'Graph erst mit Hilfe');
  await pick(page, coded(t, 'NULL_IM_WERTEBEREICH'));
  eq(await errs(page), ['NULL_IM_WERTEBEREICH'], 'Grenze 0 im Wertebereich');
  await pick(page, t.data.wrongs.find(w => w !== coded(t, 'NULL_IM_WERTEBEREICH')));
  eq(await page.locator('.pl-svg').count(), 1, 'Hilfe zeichnet den Graphen');
  if (full) await shotAll(page, 'eigenschaften_hilfe');
  await pick(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig');

  section('Verschieben und Strecken');
  t = await seek(page, '?embed=1&profil=S&modus=verschieben&stufe=2', x => x.data.f.n < 0 && !!coded(x, 'VERSCHIEBUNG_X'));
  eq(await page.locator('.pl-graph[stroke="#9e9e9e"]').count() >= 2, true, 'grauer Ausgangsgraph');
  await pick(page, coded(t, 'VERSCHIEBUNG_X'));
  eq(await errs(page), ['VERSCHIEBUNG_X'], 'Richtung vertauscht');
  await pick(page, t.data.wrongs.find(w => w !== coded(t, 'VERSCHIEBUNG_X')));
  eq(await page.locator('.pl-help').count(), 2, 'Hilfe zeigt beide Asymptoten');
  if (full) await shotAll(page, 'verschieben_hilfe');
  await pick(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig');

  section('Schnittpunkte');
  t = await seek(page, '?embed=1&profil=S&modus=schnitt&stufe=2', x => x.data.withZero && !!coded(x, 'NULL_VERLOREN'));
  await pick(page, coded(t, 'NULL_VERLOREN'));
  eq(await errs(page), ['NULL_VERLOREN'], 'x = 0 verloren');
  await pick(page, t.data.wrongs.find(w => w !== coded(t, 'NULL_VERLOREN')));
  eq(await page.locator('.pl-svg').count(), 1, 'Hilfe zeichnet beide Graphen');
  if (full) await shotAll(page, 'schnitt_hilfe');
  await pick(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig');

  section('Exponent und Faktor');
  t = await seek(page, '?embed=1&profil=S&modus=bestimmen&stufe=1', x => !!coded(x, 'VERHAELTNIS_ALS_EXPONENT'));
  await pick(page, coded(t, 'VERHAELTNIS_ALS_EXPONENT'));
  eq(await errs(page), ['VERHAELTNIS_ALS_EXPONENT'], 'Verhältnis als Exponent');
  if (full) await shotAll(page, 'bestimmen');
  await pick(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig');

  section('Wenn x wächst');
  t = await seek(page, '?embed=1&profil=S&modus=wirkung&stufe=2', x => !!coded(x, 'PROZENT_MAL_EXPONENT'));
  await pick(page, coded(t, 'PROZENT_MAL_EXPONENT'));
  eq(await errs(page), ['PROZENT_MAL_EXPONENT'], 'Prozentsatz mal Exponent');
  if (full) await shotAll(page, 'wirkung');
  await pick(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig');

  section('Sachzusammenhang');
  t = await seek(page, '?embed=1&profil=S&modus=sachkontext&stufe=1', x => x.data.K === 'fall' && x.data.inverse);
  await type(page, t.data.y / 5);
  eq(await errs(page), ['WURZEL_VERGESSEN'], 'Wurzel vergessen');
  eq(await bubble(page), 'Am Ende fehlt noch die Wurzel.', 'Tipp bei Zahleingabe');
  if (full) await shotAll(page, 'sachkontext');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig'), 'richtig');
  t = await seek(page, '?embed=1&profil=S&modus=sachkontext&stufe=2', x => x.data.K === 'sicht' && !x.data.inverse && !Number.isInteger(x.solution));
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig'), 'Komma-Eingabe');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Handy');
  await page.setViewportSize({ width: 390, height: 780 });
  await start(page, '?modus=verschieben&stufe=2&lock=1&embed=1&seed=5');
  eq(await page.evaluate(() => { const s = document.querySelector('.pl-svg').getBoundingClientRect(); return s.width > 200 && s.height > 150; }), true, 'Handy: Graph gut sichtbar');
  eq(await page.evaluate(() => [...document.querySelectorAll('.choice')].every(b => { const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.right <= innerWidth; })), true, 'Handy: Auswahlen im Bild');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
}

main('c12_potenzfunktionen', run);
