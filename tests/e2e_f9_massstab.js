/* E2E-Test für F9 Maßstab und Pläne: node tests/e2e_f9_massstab.js [--shots] [--webkit]
   Prüft Vergrößern und Verkleinern im Gitter (Punkte antippen, Diagnose NUR_EINE_RICHTUNG), Fehlerdetektiv, Maßstab umrechnen
   (MASSSTAB_UMGEKEHRT, EINHEIT, Q1), Plan messen mit Lineal und Faden, Möbel, Forscher, Schatzkarte und den Lehrkraftbereich. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'f9_massstab.html');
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
/** Vieleck im Zeichengitter antippen (verschoben um +1) und schließen */
const drawPoly = async (page, poly) => { for (const [x, y] of poly.concat([poly[0]])) await page.locator(`.f9-grid.is-draw .f9-hit[data-x="${x + 1}"][data-y="${y + 1}"], .f9-cap:last-child .f9-hit[data-x="${x + 1}"][data-y="${y + 1}"]`).first().click({ force: true }); };
const scr = (page, p) => page.evaluate(p => { const r = LA.app.sheet.svg.getBoundingClientRect(), k = LA.app.sheet.px; return { x: r.left + p.x * k, y: r.top + p.y * k }; }, p);
const drag = async (page, a, b) => { const A = await scr(page, a), B = await scr(page, b); await page.mouse.move(A.x, A.y); await page.mouse.down(); await page.mouse.move(B.x, B.y, { steps: 5 }); await page.mouse.up(); };

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Vergrößern im Gitter', 'Verkleinern im Gitter', 'Stimmt die Vergrößerung?', 'Maßstab umrechnen', 'Wie weit ist es wirklich?', 'Möbel im Maßstab', 'Schatzkarte'], 'Standard: 7 Übungen');
  if (full) await shotAll(page, 'start_S');

  section('1 Vergrößern, 2 Verkleinern, 3 Detektiv');
  t = await seek(page, '?embed=1&profil=S&modus=vergroessern&stufe=1', x => x.data.name === 'rechteck');
  d = t.data;
  await drawPoly(page, d.orig.map(([x, y]) => [x * 2, y]));
  ok((await page.locator('.f9-info').textContent()).includes('geschlossen'), 'Figur geschlossen (erste Ecke erneut angetippt)');
  if (full) await shotAll(page, 'vergroessern');
  await page.locator('.btn-go').click();
  eq(await errs(page), ['NUR_EINE_RICHTUNG'], 'nur in die Breite: NUR_EINE_RICHTUNG');
  await page.locator('.f9-clear').click();
  await drawPoly(page, t.solution);
  await page.locator('.btn-go').click();
  ok((await bubble(page)).startsWith('Richtig.'), 'doppelt so groß gezeichnet');
  t = await seek(page, '?embed=1&profil=S&modus=verkleinern&stufe=2', () => true);
  if (full) await shotAll(page, 'verkleinern');
  await drawPoly(page, t.solution.slice(1).concat([t.solution[0]]).reverse());
  await page.locator('.btn-go').click();
  ok((await bubble(page)).startsWith('Richtig.'), 'verkleinert (' + t.data.vars.kw + '), andere Startecke und Richtung');
  t = await seek(page, '?embed=1&profil=S&modus=detektiv&stufe=2', x => x.solution === 'ADDIERT_STATT_MULT');
  if (full) await shotAll(page, 'detektiv');
  await choose(page, t, 'ok');
  eq(await errs(page), ['ADDIERT_STATT_MULT'], 'falsche Vergrößerung für richtig gehalten');
  await choose(page, t, t.solution);
  ok((await bubble(page)).includes('addiert'), 'addiert statt mal erkannt');

  section('4 Maßstab umrechnen (MASSSTAB_UMGEKEHRT, EINHEIT, Q1)');
  t = await seek(page, '?embed=1&profil=S&modus=umrechnen&stufe=4', x => x.data.p.dir === 'wirklich' && x.data.p.realU === 'km');
  d = t.data;
  ok(await page.locator('.f9-bar').count() === 1 && (await page.locator('.f9-scale').textContent()).includes(' '), 'Maßstabsleiste, Maßstab mit Gruppierung: ' + await page.locator('.f9-scale').textContent());
  if (full) await shotAll(page, 'umrechnen');
  await type(page, d.wrongUnit[0]);
  eq(await errs(page), ['EINHEIT'], 'in cm statt km: EINHEIT');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'km: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=umrechnen&stufe=3', x => x.data.p.dir === 'plan' && x.data.p.m === 10);
  await type(page, t.data.wrongDir);
  eq(await errs(page), ['MASSSTAB_UMGEKEHRT'], 'mal statt geteilt: MASSSTAB_UMGEKEHRT');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Plan-Länge 1 : 10');

  section('5 Plan messen (Faden), 6 Möbel, 8 Forscher');
  t = await seek(page, '?embed=1&profil=S&modus=messen&stufe=5', x => x.kind === 'weg');
  d = t.data.p;
  ok((await page.locator('.f9-info').textContent()).startsWith('Ziehe'), 'Hinweis zum Messen');
  for (let i = 1; i < d.pts.length; i++) await drag(page, { x: d.pts[i - 1][0] + 1, y: d.pts[i - 1][1] + 1 }, { x: d.pts[i][0] - 1, y: d.pts[i][1] + 1 });
  eq(await page.locator('.f9-info').textContent(), 'Faden: ' + t.data.vars.cm, 'Faden misst alle Stücke (rastet an Orten und Knicken ein)');
  if (full) await shotAll(page, 'messen');
  await type(page, t.solution * 100);
  eq(await errs(page), ['EINHEIT'], 'in cm statt m: EINHEIT');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Weg ' + t.data.vars.cm + ' → ' + t.solution + ' m');
  t = await seek(page, '?embed=1&profil=S&modus=moebel&stufe=5', () => true);
  if (full) await shotAll(page, 'moebel');
  await choose(page, t, 'eine');
  eq(await errs(page), ['NUR_EINE_RICHTUNG'], 'nur eine Seite verkleinert');
  await choose(page, t, 'ok');
  ok((await bubble(page)).startsWith('Richtig.'), 'Möbel im Maßstab ' + t.data.vars.m);
  t = await seek(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=4', x => x.kind === 'flaeche' && x.data.vars.k === 2);
  if (full) await shotAll(page, 'forscher');
  await type(page, 2);
  eq(await errs(page), ['NUR_EINE_RICHTUNG'], 'Fläche nur verdoppelt');
  await type(page, 4);
  ok((await bubble(page)).includes('4-mal'), 'doppelt so lang und breit → 4-mal so groß');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('7 Schatzkarte (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=schatzkarte&seed=2');
  let s = await page.evaluate(() => LA.app.schatz);
  const target = [s.start[0] + 3, s.start[1] - 2];
  await page.locator(`.f9-cellmap[data-x="${target[0]}"][data-y="${target[1]}"]`).click();
  ok(await page.locator('.f9-hide').isDisabled(), 'Weg erst fertig, wenn er beim Schatz endet');
  for (const dd of ['O', 'O', 'N', 'O', 'N']) await page.locator(`.f9-dir[data-d="${dd}"]`).click();
  s = await page.evaluate(() => LA.app.schatz);
  eq(await page.locator('.f9-desc').textContent(), [2 * s.step + ' m nach Osten', s.step + ' m nach Norden', s.step + ' m nach Osten', s.step + ' m nach Norden'].join(', '), 'Wegbeschreibung mit Maßstab und Richtung');
  if (full) await shotAll(page, 'schatzkarte');
  await page.locator('.f9-hide').click();
  eq(await page.locator('.f9-x').count(), 0, 'Schatz verdeckt');
  await page.locator(`.f9-cellmap[data-x="${target[0]}"][data-y="${target[1]}"]`).click();
  ok((await page.evaluate(() => LA.app.schatz)).ok === true && (await page.locator('.f9-free .prompt').textContent()).startsWith('Schatz gefunden'), 'Kind B findet den Schatz');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Maßstab umrechnen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Maßstab lesen und umrechnen'), 'Auswertung mit Kompetenz');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('f9_massstab', run).catch(e => { console.error(e); process.exit(1); });
