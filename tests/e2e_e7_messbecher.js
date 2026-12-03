/* E2E-Test für E7 Messbecher: node tests/e2e_e7_messbecher.js [--shots] [--webkit]
   Prüft Vergleichen mit Umschütten (FORM_STATT_INHALT), Ablesen (SKALA_HM, EINHEIT), Abfüllen mit dem Wasserhahn (Halten = Fließen),
   Umwandeln (UMWANDLUNG_NULLEN), Stützpunkte, Sachaufgaben, Umfüll-Rätsel, Schätz-Duell und den Lehrkraftbereich. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'e7_messbecher.html');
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
  eq(await page.locator('.mode-title').allTextContents(), ['Mehr oder weniger?', 'Messbecher ablesen', 'Genau abfüllen', 'Liter und Milliliter', 'Wie viel passt hinein?', 'Sachaufgaben', 'Schätz-Duell'], 'Standard: 7 Übungen');
  if (full) await shotAll(page, 'start_S');

  section('1 Mehr oder weniger? (FORM_STATT_INHALT, Umschütten)');
  t = await seek(page, '?embed=1&profil=S&modus=vergleich&stufe=1', x => x.solution !== 'gleich' && x.solution !== x.data.higher);
  eq(await page.locator('.vs').count(), 2, 'zwei Gefäße');
  if (full) await shotAll(page, 'vergleich');
  await choose(page, t, t.data.higher);
  eq(await errs(page), ['FORM_STATT_INHALT'], 'höherer Wasserstand ist nicht mehr');
  await page.locator('.e7-umschuetten').click();
  await page.waitForTimeout(900);
  eq(await page.locator('.vs').count(), 4, 'in zwei gleiche Gläser umgeschüttet');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'nach dem Umschütten richtig verglichen');

  section('2 Ablesen (SKALA_HM, EINHEIT)');
  t = await seek(page, '?embed=1&profil=S&modus=ablesen&stufe=3', x => x.data.wrongStep !== x.data.ml);
  d = t.data;
  ok(await page.locator('.vs-tick').count() >= 5 && await page.locator('.vs-lab').count() >= 2, 'Messbecher mit Skala');
  if (full) await shotAll(page, 'ablesen');
  await type(page, d.wrongStep);
  eq(await errs(page), ['SKALA_HM'], 'Strich als 50 gelesen: SKALA_HM');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'abgelesen: ' + d.ml + ' ml');
  t = await seek(page, '?embed=1&profil=S&modus=ablesen&stufe=2', () => true);
  await type(page, t.data.ml);
  eq(await errs(page), ['EINHEIT'], 'ml statt l: EINHEIT');

  section('3 Genau abfüllen (Wasserhahn halten)');
  t = await seek(page, '?embed=1&profil=S&modus=abfuellen&stufe=4', x => x.data.sc.step === 50 && x.data.ml <= 500);
  d = t.data;
  const tapBox = await page.locator('.e7-hahn').boundingBox();
  await page.mouse.move(tapBox.x + tapBox.width / 2, tapBox.y + tapBox.height / 2); await page.mouse.down();
  await page.waitForFunction(m => LA.app.fill.ml >= m, d.ml, { timeout: 15000 });
  await page.mouse.up();
  const after = await page.evaluate(() => LA.app.fill.ml);
  await page.waitForTimeout(300);
  ok(Math.abs((await page.evaluate(() => LA.app.fill.ml)) - after) < 1, 'Loslassen stoppt das Wasser (' + Math.round(after) + ' ml)');
  if (full) await shotAll(page, 'abfuellen');
  while ((await page.evaluate(() => LA.app.fill.ml)) > d.ml + d.tol) await page.locator('.e7-weg').click();
  await page.locator('.btn-go').click();
  ok((await bubble(page)).startsWith('Richtig.'), 'genau ' + d.ml + ' ml (± ' + d.tol + ') abgefüllt: ' + Math.round(await page.evaluate(() => LA.app.fill.ml)));

  section('4 Umwandeln, 5 Stützpunkte, 8 Sachaufgaben');
  t = await seek(page, '?embed=1&profil=S&modus=umwandeln&stufe=2', x => x.kind === 'l2ml');
  await type(page, t.solution / 10);
  eq(await errs(page), ['UMWANDLUNG_NULLEN'], 'eine Null zu wenig');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'l → ml');
  t = await seek(page, '?embed=1&profil=S&modus=umwandeln&stufe=5', x => x.kind === 'ml2lc');
  if (full) await shotAll(page, 'umwandeln');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'mit Komma: ' + t.solution + ' l');
  t = await seek(page, '?embed=1&profil=S&modus=stuetz&stufe=3', x => x.data.o === 'tasse');
  await choose(page, t, t.data.wrongUnit);
  eq(await errs(page), ['EINHEIT'], '200 l statt 200 ml');
  await choose(page, t, t.solution);
  ok((await bubble(page)).includes('200 ml'), 'Tasse ≈ 200 ml');
  t = await seek(page, '?embed=1&profil=S&modus=sach&stufe=5', x => x.kind === 'glaeser');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Sachaufgabe Gläser');

  section('6 Umfüll-Rätsel (Fuchs)');
  t = await seek(page, '?embed=1&profil=Fuchs&modus=umfuell&stufe=4', x => x.data.a === 3 && x.data.b === 5 && x.data.z === 4);
  if (full) await shotAll(page, 'umfuell');
  // Weg aus der Lösung nachspielen: je Schritt die passende Aktion suchen
  const path = t.data.path;
  for (let i = 1; i < path.length; i++) {
    const m = await page.evaluate(([s, n, a, b]) => LA.app.pourMoves(s, a, b).find(x => x.s[0] === n[0] && x.s[1] === n[1]).m, [path[i - 1], path[i], 3, 5]);
    await page.locator(`.e7-act[data-m="${m}"]`).click();
  }
  eq((await page.evaluate(() => LA.app.krug)).s.includes(4), true, 'genau 4 Liter in einem Krug');
  await page.locator('.btn-go').click();
  ok((await bubble(page)).startsWith('Geschafft'), 'Rätsel in ' + (path.length - 1) + ' Schritten gelöst');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('7 Schätz-Duell (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=duell&seed=4');
  let s = await page.evaluate(() => LA.app.duell);
  const steps0 = Math.round((s.ml - 500) / 50);
  for (let i = 0; i < Math.abs(steps0); i++) await page.locator(`.e7-step[data-k="0"] ${steps0 > 0 ? '.e7-plus' : '.e7-minus'}`).click();
  await page.locator('.e7-step[data-k="1"] .e7-plus').click();
  if (full) await shotAll(page, 'duell');
  await page.locator('.e7-aufloesen').click();
  s = await page.evaluate(() => LA.app.duell);
  eq([s.win, s.points], s.ml === 550 ? [-1, [0, 0]] : [0, [1, 0]], 'Kind 1 hat genau geschätzt und bekommt den Punkt');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Messbecher ablesen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Messbecher ablesen'), 'Auswertung mit Kompetenz');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('e7_messbecher', run).catch(e => { console.error(e); process.exit(1); });
