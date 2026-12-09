/* E2E-Test für C9 Quadratzahlen und Potenzen: node tests/e2e_c9_potenzen.js [--shots] [--webkit]
   Prüft alle fünf Übungen mit richtigen und typisch falschen Antworten, Hilfen am Material und das Layout. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'c9_potenzen.html');
groups.push(['.round .coach', '.prompt-row'], ['.c9-square', '.c9-term'], ['.c9-term', '.c9-cardbox']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { solution: JSON.parse(JSON.stringify(t.solution)), data: JSON.parse(JSON.stringify(t.data)), hints: t.hints.map(h => h.text), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const keys = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
const fill = async (page, vals) => { for (let i = 0; i < vals.length; i++) { await page.locator('.slot').nth(i).click(); await keys(page, vals[i]); } await page.locator('.np-ok').click(); };
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = page => page.locator('.bubble-text').textContent();
const choose = (page, t, value) => page.locator('.choice', { hasText: new RegExp('^' + t.choices.find(c => c.value === value).label + '$') }).first().click();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };

async function run(browser, name) {
  const full = name === 'Chromium';
  const ctx = await newContext(browser);
  const page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Quadratzahlen', 'Als Potenz schreiben', 'Potenzen berechnen', 'Vergleichen', 'Richtig oder falsch?'], 'fünf Übungen');
  if (full) await shotAll(page, 'start');

  section('1 Quadratzahlen');
  t = await seek(page, '?embed=1&profil=S&modus=quadrat&stufe=2', x => !x.data.basis && x.data.n <= 20);
  d = t.data;
  eq(await page.locator('.c9-dot').count(), d.n * d.n, 'Punktequadrat mit n · n Punkten');
  if (full) await shotAll(page, 'quadrat');
  await type(page, 2 * d.n);
  eq(await errs(page), ['QUADRAT_VERDOPPELT'], 'verdoppelt statt quadriert');
  await type(page, d.q);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig');

  section('2 Als Potenz schreiben');
  t = await seek(page, '?embed=1&profil=S&modus=schreiben&stufe=1', x => x.data.a !== x.data.k);
  d = t.data;
  eq(await page.locator('.c9-card').count(), d.k, 'Faktorkarten');
  eq(await page.locator('.c9-brace').count(), 0, 'Klammer erst mit Hilfe');
  await fill(page, [d.k, d.a]);
  eq(await errs(page), ['VERTAUSCHT'], 'Basis und Exponent vertauscht');
  ok((await bubble(page)).startsWith('Die Basis ist die Zahl'), 'konkrete Rückmeldung schon beim ersten Fehler');
  await fill(page, [d.k, d.a]);
  eq([await bubble(page), await page.locator('.c9-brace').textContent()], [t.hints[0], d.k + ' Faktoren'], 'Hilfe 1 zeigt „k Faktoren“');
  if (full) await shotAll(page, 'schreiben_hilfe');
  await fill(page, [d.a, d.k]);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig');

  section('3 Potenzen berechnen');
  t = await seek(page, '?embed=1&profil=S&modus=berechnen&stufe=1', x => x.data.a * x.data.k !== x.data.val);
  d = t.data;
  await type(page, d.a * d.k);
  eq(await errs(page), ['BASIS_MAL_EXPONENT'], 'Basis mal Exponent');
  await type(page, d.val);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig');
  if (full) await shotAll(page, 'berechnen_richtig');

  section('4 Vergleichen');
  t = await start(page, '?embed=1&profil=S&modus=vergleichen&stufe=1&seed=4'); t = await task(page);
  const wrongSign = ['<', '=', '>'].find(s => s !== t.solution);
  await choose(page, t, wrongSign);
  eq((await errs(page)).length, 1, 'falsches Zeichen wird gezählt');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig');
  if (full) await shotAll(page, 'vergleichen');

  section('5 Richtig oder falsch?');
  t = await seek(page, '?embed=1&profil=S&modus=richtig&stufe=1', x => x.solution === false && !!x.data.fehler);
  await choose(page, t, true);
  eq(await errs(page), [t.data.fehler], 'falsche Aussage für richtig gehalten → Fehlertyp');
  await choose(page, t, false);
  ok((await bubble(page)).startsWith('Richtig erkannt.'), 'richtig erkannt');
  if (full) await shotAll(page, 'richtig');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Anfänger: Beispiel „So geht es“ und Handy');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto(URL0 + '?modus=schreiben&stufe=1&lock=1&embed=1&profil=F&beispiel=1&leise=1&seed=3');
  eq(await page.locator('.stage.is-example').count(), 1, 'Beispiel vor der ersten Aufgabe');
  eq(await page.locator('.c9-filled').count(), 2, 'Beispiel zeigt Basis und Exponent');
  ok((await page.locator('.c9-cap').allTextContents()).join(',') === 'Basis,Exponent', 'Felder sind beschriftet');
  await page.locator('.bubble-actions .btn').click();
  eq(await page.evaluate(() => { const o = document.querySelector('.np-ok').getBoundingClientRect(); return o.bottom <= innerHeight && o.width > 0; }), true, 'Handy: OK-Taste im Bild');
  await page.goto(URL0 + '?modus=quadrat&stufe=2&lock=1&embed=1&seed=4');
  eq(await page.evaluate(() => { const s = document.querySelector('.c9-square').getBoundingClientRect(); return s.width > 250 && s.height > 150; }), true, 'Handy: Quadrat gut sichtbar');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
}

main('c9_potenzen', run);
