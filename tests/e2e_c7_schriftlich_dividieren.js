/* E2E-Test für C7 Schriftliche Division: node tests/e2e_c7_schriftlich_dividieren.js [--shots] [--webkit]
   Prüft Verteilen mit Material (synchron zum Schema), begleitetes Rechnen mit Sprechweise und Einmaleins-Leiste, Fehlercodes,
   Nullen im Ergebnis, Stellenzahl, Probe, Zehnerzahlen, Detektiv, Forscher, Rest-Rennen und den Lehrkraftbereich. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'c7_schriftlich_dividieren.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: JSON.parse(JSON.stringify(t.solution)), data: JSON.parse(JSON.stringify(t.data)), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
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
const choose = (page, t, value) => page.locator('.choice', { hasText: t.choices.find(c => c.value === value).label }).first().click();

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Verteilen mit Material', 'Begleitet rechnen', 'Selbst rechnen', 'Stellenzahl vorhersagen', 'Nullen im Ergebnis', 'Mit Rest und Probe', 'Durch Zehnerzahlen', 'Fehlerdetektiv', 'Rest-Rennen'], 'Standard: 9 Übungen');
  if (full) await shotAll(page, 'start_S');

  section('1 Verteilen mit Material (Abnahme: Material und Schema in jedem Schritt konsistent)');
  t = await seek(page, '?embed=1&profil=S&modus=verteilen&stufe=3', x => true);
  d = t.data;
  const steps = await page.evaluate(([n, dd]) => LA.app.steps(n, dd).length, [d.n, d.d]);
  for (let k = 0; k < steps; k++) {
    const v = await page.evaluate(() => LA.app.view);
    const perPlate = await page.locator('.c7-plate').first().locator('.c7-dot').count(), plates = await page.locator('.c7-plate').count();
    const prodCells = await page.locator('.c7-prod.is-cur').allTextContents();
    ok(v.k === k && plates === Math.min(d.d, 9) && (v.material.per > 30 || perPlate === v.material.per) && Number(prodCells.join('')) === v.material.per * d.d && v.material.have === v.step.cur && v.material.rest === v.step.rem,
      'Schritt ' + (k + 1) + ': ' + v.material.have + ' verteilt auf ' + d.d + ' Teller, je ' + v.material.per + ', Rest ' + v.material.rest + ' – Schema zeigt ' + prodCells.join(''));
    if (k === 0 && full) await shotAll(page, 'verteilen');
    if (k < steps - 1) await page.locator('.c7-next').click();
  }
  await fill(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'verteilt: ' + d.n + ' : ' + d.d + ' = ' + d.q);

  section('2 Begleitet rechnen');
  t = await seek(page, '?embed=1&profil=S&modus=begleitet&stufe=2', () => true);
  eq(await page.locator('.c7-lk').count(), 9, 'Einmaleins-Leiste 1 bis 9 · d');
  ok(/ : \d = \d/.test(await page.locator('.c7-steps li').first().textContent()), 'Sprechweise: ' + await page.locator('.c7-steps li').first().textContent());
  if (full) await shotAll(page, 'begleitet');
  await fill(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'begleitet');

  section('3 Selbst rechnen, 5 Nullen im Ergebnis');
  t = await seek(page, '?embed=1&profil=S&modus=nullen&stufe=3', () => true);
  d = t.data;
  await fill(page, [Number(String(d.q).replace(/0/g, ''))].concat(t.solution.slice(1)));
  eq(await errs(page), ['NULL_IM_QUOTIENT'], 'Null im Ergebnis vergessen');
  await fill(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'mit Null im Ergebnis: ' + d.q);
  t = await seek(page, '?embed=1&profil=S&modus=selbst&stufe=5', x => x.data.r > 0 && String(x.data.q).length === 5);
  d = t.data;
  if (full) await shotAll(page, 'selbst_gross');
  await fill(page, [d.q - 1, d.r + d.d]);
  eq(await errs(page), ['REST_ZU_GROSS'], 'Rest zu groß');
  await fill(page, t.solution);
  ok((await bubble(page)).includes(' '), 'bis 1 000 000: ' + await bubble(page));

  section('4 Stellenzahl, 6 Probe, 7 Zehnerzahlen, 8 Detektiv');
  t = await seek(page, '?embed=1&profil=S&modus=stellen&stufe=4', () => true);
  await type(page, t.solution + 1);
  eq(await errs(page), ['STELLENZAHL'], 'Stellenzahl falsch');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Stellenzahl');
  t = await seek(page, '?embed=1&profil=S&modus=probe&stufe=2', () => true);
  d = t.data;
  await fill(page, [d.q, d.r, d.q * d.d]);
  eq(await errs(page), ['PROBE_OHNE_REST'], 'Probe ohne Rest');
  await fill(page, t.solution);
  ok((await bubble(page)).includes('Probe'), 'Probe richtig');
  t = await seek(page, '?embed=1&profil=S&modus=zehner&stufe=6', () => true);
  await fill(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'durch Zehnerzahl');
  t = await seek(page, '?embed=1&profil=S&modus=detektiv&stufe=3', x => x.solution === 'HERUNTERHOLEN');
  if (full) await shotAll(page, 'detektiv');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig erkannt'), 'Herunterholen-Fehler erkannt');

  section('10 Forscher (Fuchs)');
  t = await seek(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=4', x => x.kind === 'kleinste');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'kleinste Zahl mit Rest 1: ' + t.solution);
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('9 Rest-Rennen (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=rennen&seed=5');
  if (full) await shotAll(page, 'rennen');
  let s = await page.evaluate(() => LA.app.rennen);
  await page.locator('.c7-div', { hasText: ': 7' }).click();
  s = await page.evaluate(() => LA.app.rennen);
  eq(s.points[0], (await page.evaluate(() => 0)) + (s.n % 7), 'Kind 1 bekommt den Rest als Punkte');
  await page.locator('.c7-weiter').click();
  eq((await page.evaluate(() => LA.app.rennen)).turn, 1, 'Kind 2 ist dran');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Selbst rechnen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Schriftlich dividieren'), 'Auswertung mit Kompetenz');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('c7_schriftlich_dividieren', run).catch(e => { console.error(e); process.exit(1); });
