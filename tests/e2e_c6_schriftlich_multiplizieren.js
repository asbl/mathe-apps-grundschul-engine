/* E2E-Test für C6 Schriftliche Multiplikation: node tests/e2e_c6_schriftlich_multiplizieren.js [--shots] [--webkit]
   Prüft Malkreuz und Schema (farbgleiche Teilprodukte), begleitetes Rechnen mit Sprechweise, Zeile für Zeile (eingerückt),
   Fehlercodes, Überschlag, Kleckse, Detektiv, Forscher, Partnerspiel und die Abnahme „6-stelliges Ergebnis ohne Scrollen“. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'c6_schriftlich_multiplizieren.html');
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
const AGAIN = 'Schau noch einmal genau hin.';

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Vom Malkreuz zum Schema', 'Begleitet rechnen', 'Selbst rechnen', 'Zeile für Zeile', 'Überschlag zuerst', 'Ziffern-Kleckse', 'Fehlerdetektiv', 'Größtes Produkt'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');

  section('1 Vom Malkreuz zum Schema');
  t = await seek(page, '?embed=1&profil=S&modus=malkreuz&stufe=5', x => x.data.multi);
  d = t.data;
  const kc = await page.evaluate(() => [...document.querySelectorAll('.c6-kp')].map(e => getComputedStyle(e).backgroundColor));
  const rc = await page.evaluate(() => [...document.querySelectorAll('.c6-rowslot:not(.c6-sumslot) .slot')].map(e => getComputedStyle(e).backgroundColor));
  ok(kc.length >= 4 && rc.length === 2 && kc[0] === rc[0] && kc[kc.length - 1] === rc[1], 'Zeile im Malkreuz und Zeile im Schema farbgleich');
  if (full) await shotAll(page, 'malkreuz');
  await fill(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), d.a + ' · ' + d.b + ' = ' + d.p);

  section('2 Begleitet rechnen (Sprechweise)');
  t = await seek(page, '?embed=1&profil=S&modus=begleitet&stufe=2', x => String(x.data.a).length === 3);
  d = t.data;
  eq(await page.locator('.c6-steps li').count(), 1, 'erster Schritt steht da');
  await page.locator('.c6-next').click(); await page.locator('.c6-next').click();
  eq(await page.locator('.c6-steps li').count(), 3, 'Schritt für Schritt');
  ok(/mal \d Hunderter/.test(await page.locator('.c6-steps li').nth(2).textContent()), 'Sprechweise: ' + await page.locator('.c6-steps li').nth(2).textContent());
  eq(await page.locator('.c6-dig.is-hl').count(), 1, 'aktuelle Ziffer im Schema markiert');
  if (full) await shotAll(page, 'begleitet');
  await fill(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'begleitet gerechnet');

  section('3 Selbst rechnen: Fehlercodes');
  t = await seek(page, '?embed=1&profil=S&modus=selbst&stufe=2', x => x.data.p !== Number(String(x.data.a).split('').map(c => (+c * x.data.b) % 10).join('')));
  d = t.data;
  await fill(page, [Number(String(d.a).split('').map(c => (+c * d.b) % 10).join(''))]);
  eq(await errs(page), ['UEBERTRAG_VERGESSEN'], 'Übertrag vergessen');
  await fill(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'selbst gerechnet');

  section('4 Zeile für Zeile, Abnahme: 6-stelliges Ergebnis ohne Scrollen');
  t = await seek(page, '?embed=1&profil=S&modus=zeilen&stufe=6', x => String(x.data.p).length === 6 && !String(x.data.b).includes('0'));
  d = t.data;
  eq(await page.locator('.c6-rowslot .slot').count(), 4, 'drei Zeilen und die Summe');
  if (full) await shotAll(page, 'zeilen_gross');      // Layoutprüfung in vier Formaten (auch Tablet quer)
  const rows = t.solution.slice(0, 3), plainSum = rows.reduce((s, x) => s + x, 0);
  await fill(page, rows.concat([plainSum]));
  eq(await errs(page), ['ZEILE_NICHT_VERSCHOBEN'], 'Zeilen beim Addieren nicht eingerückt');
  await fill(page, t.solution);
  ok((await bubble(page)).includes(' '), 'Ergebnis mit schmalem Leerzeichen: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=zeilen&stufe=4', () => true);
  d = t.data;
  await fill(page, [d.p / 10]);
  eq(await errs(page), ['ZEILE_NICHT_VERSCHOBEN'], 'mal Zehnerzahl: die 0 vergessen');
  await fill(page, [d.p]);
  ok((await bubble(page)).startsWith('Richtig.'), 'mal Zehnerzahl');

  section('5 Überschlag, 6 Kleckse, 7 Detektiv');
  t = await seek(page, '?embed=1&profil=S&modus=ueberschlag&stufe=2', () => true);
  await fill(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Überschlag und Ergebnis');
  t = await seek(page, '?embed=1&profil=S&modus=kleckse&stufe=2', () => true);
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Klecks gefunden');
  t = await seek(page, '?embed=1&profil=S&modus=detektiv&stufe=5', x => x.solution === 'UEBERTRAG_VOR_MULT');
  if (full) await shotAll(page, 'detektiv');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig erkannt'), 'Fehler erkannt');

  section('9 Produkt-Forscher (Fuchs)');
  t = await seek(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=5', x => x.kind === 'gross');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'größtes Produkt: ' + t.solution);
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('8 Größtes Produkt (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=duell&seed=3');
  if (full) await shotAll(page, 'duell');
  for (let i = 0; i < 8; i++) { await page.locator('.c6-ziehen').click(); const s = await page.evaluate(() => LA.app.duell); await page.locator('.c6-board').nth(s.turn).locator('.c6-bcell:not([disabled])').first().click(); }
  const end = await page.evaluate(() => LA.app.duell);
  ok(end.over && end.vals.length === 2 && /gewinnt|Unentschieden/.test(await page.locator('.c6-dtop .prompt').textContent()), 'Spielende: ' + await page.locator('.c6-dtop .prompt').textContent());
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
  ok((await page.locator('.t-body').textContent()).includes('Schriftlich mit einstelligem Faktor'), 'Auswertung mit Kompetenz');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('c6_schriftlich_multiplizieren', run).catch(e => { console.error(e); process.exit(1); });
