/* E2E-Test für C8 Punktefeld: node tests/e2e_c8_punktefeld.js [--shots] [--webkit]
   Prüft echtes Ziehen (Maus) und Knöpfe, Rechenzeilen passend zum Feld, Hinweis ohne Linie, Fehlertypen,
   Hilfe stellt das Feld ein, Wahl des Rechenwegs, Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'c8_punktefeld.html');
groups.push(['.round .coach', '.prompt-row'], ['.pf-field', '.pf-tools'], ['.pf-tools', '.pf-calc']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, solution: JSON.parse(JSON.stringify(t.solution)), data: JSON.parse(JSON.stringify(t.data)), hints: t.hints.map(h => h.text) }; });
const field = page => page.evaluate(() => LA.app.field);
const keys = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const fill = async (page, vals) => { for (let i = 0; i < vals.length; i++) { await page.locator('.slot').nth(i).click(); await keys(page, vals[i]); } await page.locator('.np-ok').click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = page => page.locator('.bubble-text').textContent();
const terms = page => page.locator('.pf-term').allTextContents();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };
/** Maus auf die Spaltengrenze b ziehen (echte Zeigerereignisse) */
async function dragTo(page, b, fromB) {
  const pos = await page.evaluate(([b, f]) => {
    const svg = document.querySelector('.pf-field'), r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, k = r.width / vb.width;
    return { x0: r.left + LA.app.bound(f) * k, x1: r.left + LA.app.bound(b) * k, y: r.top + r.height / 2 };
  }, [b, fromB]);
  await page.mouse.move(pos.x0, pos.y); await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(pos.x0 + (pos.x1 - pos.x0) * i / 6, pos.y);
  await page.mouse.up();
}

async function run(browser, name) {
  const full = name === 'Chromium';
  const ctx = await newContext(browser);
  const page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Zerlegen', 'Ergänzen', 'Zerlegen oder ergänzen?'], 'drei Übungen');
  if (full) await shotAll(page, 'start');

  section('1 Zerlegen');
  t = await seek(page, '?embed=1&profil=S&modus=zerlegen&stufe=1', x => x.data.a === 9 || x.data.n === 18);
  d = t.data;
  eq(await terms(page), [`${d.a} · ? =`, `${d.a} · ? =`, `${d.a} · ${d.n} =`], 'ohne Linie: Fragezeichen');
  await fill(page, [1, 1, 1]);
  eq([await page.locator('.pf-note').textContent(), await errs(page)], ['Zerlege zuerst das Feld: Ziehe die Linie zwischen die Spalten.', []], 'ohne Linie: Hinweis, kein Fehlversuch');
  await dragTo(page, 10, 3);
  eq((await field(page)).cut, 10, 'Ziehen mit der Maus rastet nach 10 Spalten ein');
  eq(await terms(page), [`${d.a} · 10 =`, `${d.a} · ${d.n - 10} =`, `${d.a} · ${d.n} =`], 'Rechenzeilen lesen die Linie');
  eq(await page.locator('.pf-labels text').allTextContents(), ['10', String(d.n - 10)], 'Beschriftung über dem Feld');
  if (full) await shotAll(page, 'zerlegen_linie');
  await page.locator('.pf-btn[aria-label="Linie − 1"]').click();
  eq((await field(page)).cut, 9, 'Knopf − 1');
  await page.locator('.pf-field').focus(); await page.keyboard.press('ArrowRight');
  eq((await field(page)).cut, 10, 'Pfeiltaste nach rechts');
  await fill(page, [d.a * 10, d.n - 10, d.a * 10 + d.n - 10]);
  eq([await errs(page)], [['TEILPRODUKT_FEHLT']], 'Einer nicht multipliziert → TEILPRODUKT_FEHLT');
  ok((await bubble(page)).startsWith('Rechne beide Teile mal'), 'schon beim ersten Fehler eine konkrete Rückmeldung statt „Schau noch einmal“');
  await fill(page, [d.a * 10, d.n - 10, d.a * 10 + d.n - 10]);
  eq([await bubble(page), (await field(page)).cut], [t.hints[0], d.t], 'Hilfe 1 nennt die Zerlegung und stellt die Linie');
  await fill(page, [d.pt, d.pe, d.p]);
  ok((await bubble(page)).startsWith('Richtig und geschickt zerlegt'), 'richtig, Zehner-Zerlegung gelobt');
  eq(await page.locator('.pf-tools').isHidden(), true, 'nach Richtig: Knöpfe weg');
  if (full) await shotAll(page, 'zerlegen_richtig');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Ergänzen');
  t = await seek(page, '?embed=1&profil=S&modus=ergaenzen&stufe=1', x => x.data.n === 18);
  d = t.data;
  await dragTo(page, d.m, d.n);
  eq([(await field(page)).ext, (await field(page)).m], [2, 20], 'Rand bis 20 gezogen');
  eq(await terms(page), [`${d.a} · 20 =`, `zu viel: ${d.a} · 2 =`, `${d.a} · 18 =`], 'Rechenzeilen der Nachbaraufgabe');
  eq(await page.locator('.pf-dot.pf-more').count(), 2 * d.a, 'zwei Spalten „zu viel“ hervorgehoben');
  if (full) await shotAll(page, 'ergaenzen');
  await fill(page, [d.pm, 2, d.pm - 2]);
  eq(await errs(page), ['NUR_SPALTEN_ABGEZOGEN'], 'nur 2 abgezogen → NUR_SPALTEN_ABGEZOGEN (Diagnosebogen 2 d)');
  ok((await bubble(page)).includes('Spalten mit je'), 'Rückmeldung nennt, was zu viel ist (Spalten mit je … Punkten)');
  await fill(page, [d.pm, d.pk, d.pm + d.pk]);
  eq((await errs(page)).slice(-1), ['PLUS_STATT_MINUS'], 'addiert statt abgezogen');
  await fill(page, [d.pm, d.pk, d.p]);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('3 Zerlegen oder ergänzen?');
  t = await seek(page, '?embed=1&profil=S&modus=waehlen&stufe=2', x => x.data.best === 'ergaenzen');
  d = t.data;
  await page.locator('.pf-btn[aria-label="Feld + 1"]').click();
  eq((await field(page)).ext, 1, 'Feld + 1');
  await page.locator('.pf-btn[aria-label="Linie + 10"]').click();
  eq([(await field(page)).cut, (await field(page)).ext], [10, 0], 'Linie und Ergänzen schließen sich aus');
  await dragTo(page, d.m, d.n);
  eq([(await field(page)).cut, (await field(page)).ext], [0, d.k], 'Ziehen am rechten Rand ergänzt');
  await type(page, d.p);
  ok((await bubble(page)).startsWith('Richtig. Du hast ergänzt'), 'Lob nennt den Weg');
  eq(await page.evaluate(() => LA.shell.round.entries.slice(-1)[0].obs), ['WEG_ERGAENZT'], 'Weg im Protokoll');
  if (full) await shotAll(page, 'waehlen');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Anfänger: Beispiel „So geht es“ und Handy');
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto(URL0 + '?modus=zerlegen&stufe=1&lock=1&embed=1&profil=F&beispiel=1&leise=1&seed=3');
  eq(await page.locator('.stage.is-example').count(), 1, 'Beispiel vor der ersten Aufgabe');
  eq(await page.locator('.pf-filled').allTextContents().then(a => a.length), 3, 'Beispiel zeigt die Lösung in den drei Feldern');
  await page.locator('.bubble-actions .btn').click();
  eq(await page.locator('.stage.is-example').count(), 0, '„Jetzt du“ startet die erste Aufgabe');
  eq(await page.evaluate(() => { const o = document.querySelector('.np-ok').getBoundingClientRect(); return o.bottom <= innerHeight && o.width > 0; }), true, 'Handy: OK-Taste im Bild');
  eq(await page.evaluate(() => LA.shell.autoSpeak()), false, 'leise=1: keine automatische Sprachausgabe');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
}

main('c8_punktefeld', run);
