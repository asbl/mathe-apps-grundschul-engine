/* E2E-Test für D6 Forscher-Labor: node tests/e2e_d6_forscher_labor.js [--shots] [--webkit]
   Prüft alle zehn Stationen (Experiment, mitschreibende Tabelle, Laborbuch, Systematik), Vermuten/Begründen mit Bausteinen,
   die Laborbuch-Ansicht für die Lehrkraft und die Freischaltung für alle Lernprofile. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, shotAll, main } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'd6_forscher_labor.html');

const keys = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const enter = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
const lab = page => page.evaluate(() => LA.app.labor);
const open = (page, id, stufe) => page.goto(URL0 + '?embed=1&profil=Fuchs&modus=' + id + (stufe ? '&stufe=' + stufe : '') + '&seed=4');

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);

  section('Startbildschirm: nur Fuchs, für alle freischaltbar');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  eq(await page.locator('.mode-title').count(), 10, 'zehn Stationen im Fuchs-Profil');
  if (full) await shotAll(page, 'start_fuchs');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').count(), 0, 'Standardprofil: keine Stationen');
  await page.evaluate(() => { LA.profiles.settings.app.fuerAlle = true; LA.profiles.save(); });
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').count(), 10, 'nach Freischalten durch die Lehrkraft: alle Stationen');
  await page.evaluate(() => { LA.profiles.settings.app.fuerAlle = false; LA.profiles.save(); });

  section('Spiegelzahlen: Tabelle schreibt mit, Systematik, Vermuten, Begründen');
  await open(page, 'spiegel', 2);
  for (const x of [62, 63, 64]) await enter(page, x);
  let r = await lab(page);
  ok(r.n === 3 && r.sys === true && (await page.locator('.d6-table tbody tr').count()) === 3, '3 Beispiele, geordnet erkannt');
  ok((await page.locator('.d6-result').textContent()).includes('64 − 46 = 18'), 'Rechnung: ' + await page.locator('.d6-result').textContent());
  if (full) await shotAll(page, 'spiegel');
  await page.locator('.d6-tab[data-tab="vermuten"]').click();
  await page.locator('.rs-pool .rs-chip, .rs-pool button').first().click();
  r = await lab(page);
  eq(r.verm.length, 1, 'Vermutung als Baustein gespeichert (ohne Wertung)');
  await page.locator('.d6-tab[data-tab="begruenden"]').click();
  ok((await page.locator('.d6-q').textContent()).startsWith('Fuchs-Impuls'), 'Fuchs-Impuls zum Begründen');
  if (full) await shotAll(page, 'spiegel_begruenden');
  await page.locator('.d6-pane:not([hidden]) .rs-pool button').first().click();
  r = await lab(page);
  eq(r.begr.length, 1, 'Begründung gespeichert');
  const tv = await page.evaluate(() => { const d = document.createElement('div'); LA.app.teacherView(d, LA.shell.session.pdata); return [d.querySelectorAll('tbody tr').length, d.textContent]; });
  ok(tv[0] === 1 && tv[1].includes('Spiegelzahlen') && tv[1].includes('geordnet'), 'Laborbuch für die Lehrkraft');

  section('Kaprekar, Zauberzahl, Gauß, Summen');
  await open(page, 'kaprekar', 3);
  await enter(page, 3524);
  ok((await page.locator('.d6-bead.is-target').count()) >= 1 && (await page.locator('.d6-table td').nth(2).textContent()) === '3', '3524 → 6174 in 3 Schritten');
  if (full) await shotAll(page, 'kaprekar');
  await enter(page, 7777);
  ok((await page.locator('.d6-bead.is-zero').count()) >= 1, 'Sonderfall gleiche Ziffern');
  await open(page, 'zauber', 3);
  await page.locator('.d6-k[data-k="7"]').click();
  ok((await page.locator('.d6-result').textContent()).includes(await page.evaluate(() => LA.fmt(999999))), 'mal 7 = 999 999');
  await open(page, 'gauss', 3);
  await page.locator('.d6-plus').click(); await page.locator('.d6-dbl').click();
  ok((await page.locator('.d6-chip.is-copy').count()) > 0 && (await page.locator('.d6-result').textContent()).includes('= 21'), 'Treppe bis 6, verdoppelt: Summe 21');
  if (full) await shotAll(page, 'gauss');
  await open(page, 'folgen', 3);
  await enter(page, 16);
  ok((await page.locator('.d6-result').textContent()).includes('geht nicht'), '16 geht nicht');
  await enter(page, 15);
  ok((await page.locator('.d6-result').textContent()).includes('7 + 8'), '15 = 7 + 8 = 4 + 5 + 6 = 1 + … + 5');

  section('Türme von Hanoi (Regeln geprüft), Rückwärtsarbeiten, Logical');
  await open(page, 'hanoi', 3);
  const mv = async (a, b) => { await page.locator(`.d6-peg[data-peg="${a}"]`).click(); await page.locator(`.d6-peg[data-peg="${b}"]`).click(); };
  await mv(0, 1); await mv(0, 1);
  ok((await page.locator('.d6-result').textContent()).startsWith('Nicht erlaubt'), 'große Scheibe auf kleiner: nicht erlaubt');
  await page.locator('.d6-reset').click();
  for (const [a, b] of [[0, 2], [0, 1], [2, 1], [0, 2], [1, 0], [1, 2], [0, 2]]) await mv(a, b);
  ok((await page.locator('.d6-result').textContent()).includes('7 Zügen'), 'mit 7 Zügen gelöst (2³ − 1)');
  if (full) await shotAll(page, 'hanoi');
  await open(page, 'rueckwaerts', 3);
  const rq = await page.evaluate(() => LA.app.rueck);
  await enter(page, rq.s);
  ok((await page.locator('.d6-result').textContent()).startsWith('Richtig'), 'Startzahl ' + rq.s + ' gefunden');
  await open(page, 'logical', 3);
  const lg = await page.evaluate(() => LA.app.logical);
  for (let i = 0; i < 3; i++) { const c = page.locator(`.d6-cell[data-r="${i}"][data-c="${lg.sol[i]}"]`); await c.click(); await c.click(); }
  ok((await page.locator('.d6-result').textContent()).startsWith('Gelöst'), 'Logical mit ✓ gelöst');
  if (full) await shotAll(page, 'logical');

  section('Quadrate im Gitter, Invariante');
  await open(page, 'quadrate', 3);
  await page.locator('.d6-plus').first().click();
  ok((await page.locator('.d6-result').textContent()).includes('insgesamt im 4 × 4-Gitter: 30'), '4 × 4-Gitter: 30 Quadrate');
  if (full) await shotAll(page, 'quadrate');
  await open(page, 'invariante', 3);
  while ((await page.locator('.d6-num').count()) > 1) { await page.locator('.d6-num').nth(0).click(); await page.locator('.d6-num').nth(1).click(); }
  const left = Number(await page.locator('.d6-num').textContent());
  ok(left % 2 === 1 && (await page.locator('.d6-result').textContent()).includes('ungerade'), 'Zahlen 1 bis 6 (Summe 21): Rest ungerade (' + left + ')');
  if (full) await shotAll(page, 'invariante');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('d6_forscher_labor', run).catch(e => { console.error(e); process.exit(1); });
