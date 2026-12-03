/* E2E-Test für G1 Strichliste und Diagramm: node tests/e2e_g1_diagramme.js [--shots] [--webkit]
   Prüft Zählen mit Strichliste (Fünferbündel), Diagramm zeichnen (Antippen, Knöpfe), Diagramm lesen, Fehler finden,
   Skalierung wählen (Achsenbeschriftung), Klassen-Umfrage, Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'g1_diagramme.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.g1-scene', '.g1-cols'], ['.g1-table', '.ch'], ['.g1-story', '.ch'], ['.g1-side', '.ch'], ['.ch', '.g1-stmts'], ['.g1-left', '.g1-right'], ['.g1-table', '.g1-cards']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: JSON.parse(JSON.stringify(t.solution)), rep: !!t.rep, data: JSON.parse(JSON.stringify(t.data)), type: t.answerType, hints: t.hints.map(h => h.text), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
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
const done = page => page.locator('.entry .btn-go:visible').click();
const AGAIN = 'Schau noch einmal genau hin.';
const choose = (page, t, value) => page.locator('.choice', { hasText: new RegExp('^' + t.choices.find(c => c.value === value).label + '$') }).first().click();
const chv = page => page.evaluate(() => LA.Chart.last.getValue());
const ticks = page => page.locator('.g1-mat .ch-tick').allTextContents();
/** Säule i durch Antippen in der Spalte auf den Wert v setzen */
const setBar = async (page, i, v, max) => { const b = await page.locator('.g1-mat .ch-col').nth(i).boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height * (1 - v / max) + (v === 0 ? -1 : 0)); };

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, v;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Zählen mit Strichliste', 'Strichliste – Diagramm', 'Diagramm lesen', 'Fehler im Diagramm finden', 'Skalierung wählen', 'Klassen-Umfrage', 'Diagramme kritisch lesen', 'Große Werte runden', 'Gerecht verteilen'], 'Standard: 9 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Diagramm-Fuchs'), 'Fuchs: Diagramm-Fuchs');

  section('1 Zählen mit Strichliste');
  t = await seek(page, '?embed=1&profil=S&modus=zaehlen&stufe=1', x => x.solution.some(c => c >= 6));
  d = t.data;
  eq([await page.locator('.g1-thing').count(), await page.locator('.g1-colbox').count()], [d.items.length, d.kinds.length], 'Wimmelbild und eine Spalte je Sorte');
  if (full) await shotAll(page, 'zaehlen');
  const big = t.solution.findIndex(c => c >= 6), idx = d.items.map((it, i) => (it.k === d.kinds[big] ? i : -1)).filter(i => i >= 0);
  for (const i of idx) await page.locator(`.g1-thing[data-i="${i}"]`).click();
  eq([await page.evaluate(() => LA.app.marks), await page.locator('.g1-colbox').nth(big).locator('.ch-cross').count(), await page.locator('.g1-colbox').nth(big).locator('.ch-tally line').count()], [d.kinds.map((_, j) => (j === big ? t.solution[big] : 0)), 1, t.solution[big]], 'jedes Antippen setzt einen Strich; der fünfte liegt quer');
  await page.locator(`.g1-thing[data-i="${idx[0]}"]`).click();
  eq((await page.evaluate(() => LA.app.marks))[big], t.solution[big] - 1, 'noch einmal antippen nimmt den Strich zurück');
  await page.locator(`.g1-thing[data-i="${idx[0]}"]`).click();
  for (let i = 0; i < d.items.length; i++) if (!idx.includes(i)) await page.locator(`.g1-thing[data-i="${i}"]`).click();
  if (full) await shotAll(page, 'zaehlen_gezaehlt');
  const one = t.solution.slice(); one[0]++;
  await fill(page, one);
  eq([await errs(page), await bubble(page)], [['EINS_DANEBEN'], AGAIN], 'um 1 verzählt → EINS_DANEBEN');
  await fill(page, t.solution);
  eq(await bubble(page), `Richtig gezählt: ${d.vars.list}.`, 'gezählt und eingetragen');

  section('2 Strichliste – Diagramm');
  t = await seek(page, '?embed=1&profil=S&modus=uebertragen&stufe=2', x => x.data.values.every(v => v * 2 <= 16) && x.data.values.some(v => v >= 6));
  d = t.data;
  eq([await ticks(page), await page.locator('.g1-table .ch-tally').count(), await page.locator('.g1-table .g1-n').count()], [['0', '2', '4', '6', '8', '10', '12', '14', '16'], d.cats.length, 0], 'Achse in 2er-Schritten beschriftet; Strichliste ohne Zahlen');
  if (full) await shotAll(page, 'uebertragen');
  for (let i = 0; i < d.values.length; i++) await setBar(page, i, d.values[i] * 2, 16);
  eq((await chv(page)).values, d.values.map(x => x * 2), 'Säulen durch Antippen gesetzt (Linien gezählt)');
  await done(page);
  eq([await errs(page), await bubble(page)], [['SKALA_SCHRITT'], AGAIN], 'Linien gezählt statt Achse gelesen → SKALA_SCHRITT');
  for (let i = 0; i < d.values.length; i++) await setBar(page, i, d.values[i], 16);
  await page.locator('.ch-more').first().click();
  eq((await chv(page)).values[0], d.values[0] + 2, 'Knopf „höher“: ein Schritt mehr');
  await done(page);
  eq((await errs(page)).slice(-1), ['EINS_DANEBEN'], 'eine Säule einen Schritt zu hoch → EINS_DANEBEN');
  await page.locator('.ch-less').first().click();
  if (full) await shotAll(page, 'uebertragen_fertig');
  await done(page);
  eq(await bubble(page), `Richtig. Das Diagramm passt zur Strichliste: ${d.vars.list}.`, 'Diagramm gezeichnet');
  await start(page, '?embed=1&profil=F&modus=uebertragen&stufe=1&seed=2');
  t = await task(page);
  eq([await page.locator('.g1-mat .ch.ch-box').count(), await page.locator('.g1-table .g1-n').count(), await ticks(page)], [1, 3, ['0', '1', '2', '3', '4', '5', '6']], 'Förderprofil: Kästchendiagramm in 1er-Schritten, Tabelle mit Zahlen');
  if (full) await shotAll(page, 'uebertragen_F');
  await done(page); await done(page); await done(page);
  await page.waitForFunction(s => LA.Chart.last.getValue().values.join() === s.join(), t.solution);
  ok(true, 'Hilfe 2 stellt die Säulen ein');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('3 Diagramm lesen · 4 Fehler finden · 5 Skalierung wählen');
  t = await seek(page, '?embed=1&profil=S&modus=lesen&stufe=3', x => x.data.kind === 'mehr' && x.data.step === 10 && x.solution % 10 === 0);
  d = t.data;
  eq([await ticks(page), await page.locator('.g1-story').textContent()], [['0', '10', '20', '30', '40', '50', '60', '70', '80', '90', '100'], d.q], 'Achse in 10er-Schritten; Frage steht über dem Diagramm');
  if (full) await shotAll(page, 'lesen');
  await type(page, t.solution / 10);
  eq([await errs(page), await bubble(page)], [['SKALA_SCHRITT'], AGAIN], 'Linien gezählt → SKALA_SCHRITT');
  await type(page, t.solution / 10);
  eq(await bubble(page), 'Die Achse geht in 10er-Schritten. Lies die Zahlen an der Achse.', 'Hilfe 1 nennt die Schritte');
  await type(page, t.solution);
  eq(await bubble(page), `Richtig. ${d.values[d.i]} − ${d.values[d.j]} = ${t.solution}.`, 'Differenz aus dem Diagramm');
  t = await seek(page, '?embed=1&profil=S&modus=lesen&stufe=2', x => x.data.kind === 'gesamt');
  await type(page, t.data.values.reduce((a, b) => a + b, 0));
  ok((await bubble(page)).startsWith('Richtig. ' + t.data.values.join(' + ') + ' = '), 'Gesamtzahl: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=lesen&stufe=1', x => x.data.kind === 'meisten');
  if (full) await shotAll(page, 'lesen_kaestchen');
  await choose(page, t, t.solution);
  ok((await bubble(page)).includes('hat die meisten Stimmen'), 'meiste Stimmen: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=fehler&stufe=3', x => true);
  d = t.data;
  eq(await page.locator('.g1-mat .ch-col').nth(d.i).getAttribute('data-v'), String(d.shown[d.i]), 'eine Säule zeigt einen falschen Wert');
  if (full) await shotAll(page, 'fehler');
  await choose(page, t, d.cats[(d.i + 1) % d.cats.length].name);
  eq(await bubble(page), AGAIN, 'falsche Säule genannt');
  await choose(page, t, t.solution);
  eq(await bubble(page), `Richtig. „${d.vars.a}“ hat ${d.vars.x} Stimmen, die Säule zeigt aber ${d.vars.y}.`, 'Fehler gefunden');
  t = await seek(page, '?embed=1&profil=S&modus=skala&stufe=3', x => x.solution === 5 && x.data.start === 1);
  d = t.data;
  ok(await page.locator('.g1-mat .ch-bar.is-over').count() >= 1, 'mit 1er-Schritten passen die Säulen nicht auf die Achse');
  if (full) await shotAll(page, 'skala');
  await page.locator('.g1-step[data-s="10"]').click();
  eq([await ticks(page), await page.locator('.g1-mat .ch-bar.is-over').count()], [['0', '10', '20', '30', '40', '50', '60', '70', '80', '90', '100'], 0], '10er-Schritte: Achse neu beschriftet, alles passt');
  await done(page);
  eq(await bubble(page), AGAIN, 'zu große Schritte: Säulen unnötig klein');
  await page.locator('.g1-step[data-s="5"]').click();
  eq(await ticks(page), ['0', '5', '10', '15', '20', '25', '30', '35', '40', '45', '50'], '5er-Schritte korrekt beschriftet');
  if (full) await shotAll(page, 'skala_gewaehlt');
  await done(page);
  eq(await bubble(page), 'Richtig. Mit 5er-Schritten reicht die Achse bis 50.', 'Skalierung gewählt');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('7 Diagramm-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind); d = t.data;
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'gleich' || t.kind === 'aussage') {
      const sel = t.kind === 'gleich' ? '.g1-card' : '.g1-stmt', n = t.kind === 'gleich' ? 4 : 5, wrong = Array.from({ length: n }, (_, i) => i).find(i => !t.solution.includes(i));
      await page.locator(sel).nth(wrong).click(); await done(page); eq(await bubble(page), AGAIN, t.kind + ': falsche Auswahl');
      await page.locator(sel).nth(wrong).click();
      for (const i of t.solution) await page.locator(sel).nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'skalen') {
      eq(await page.locator('.g1-pairbox .ch').count(), 2, 'skalen: zwei Diagramme nebeneinander');
      const tk = await page.locator('.g1-pairbox').first().locator('.ch-tick').allTextContents(); eq(tk[1], String(d.steps[0]), 'skalen: erste Achse in ' + d.steps[0] + 'er-Schritten');
      await choose(page, t, 'b'); eq(await bubble(page), AGAIN, 'skalen: falsche Begründung');
      await choose(page, t, 'a'); ok((await bubble(page)).startsWith('Richtig begründet.'), 'skalen: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['aussage', 'doppelt', 'fehlend', 'gleich', 'skalen'], 'fünf Arten von Forscheraufgaben');

  section('6 Klassen-Umfrage');
  await page.goto(URL0 + '?embed=1&profil=S&modus=umfrage&stufe=1');
  const uf = () => page.evaluate(() => LA.app.umfrage);
  eq([(await uf()).counts, await page.locator('.g1-vote').count(), await page.locator('.g1-free input').count()], [[0, 0, 0, 0], 4, 0], 'vier Abstimmknöpfe, keine Namensfelder');
  for (let i = 0; i < 12; i++) await page.locator('.g1-vote').nth(0).click();
  for (let i = 0; i < 7; i++) await page.locator('.g1-vote').nth(2).click();
  let u = await uf();
  eq([u.counts, u.step, await page.locator('.g1-total').textContent(), await page.locator('.g1-free .ch-tick').nth(1).textContent(), await page.locator('.g1-tab .g1-tally').nth(0).locator('.ch-cross').count()], [[12, 0, 7, 0], 2, 'Stimmen zusammen: 19', '2', 2], 'Zählung mit Strichliste; ab 11 Stimmen wechselt die Achse auf 2er-Schritte');
  if (full) await shotAll(page, 'umfrage');
  await page.locator('.g1-undo').click();
  eq((await uf()).counts, [12, 0, 6, 0], 'letzte Stimme zurück');
  await page.locator('.g1-topic').nth(1).click();
  u = await uf();
  eq([u.topic, u.counts], ['Haustiere', [0, 0, 0, 0]], 'anderes Thema: neue Zählung');
  eq(await page.evaluate(() => Object.keys(localStorage).filter(k => /umfrage/i.test(k)).length), 0, 'nichts wird gespeichert');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  section('Erweiterung 1.1 (W-G1): kritisch lesen, große Werte, gerecht verteilen');
  const bub = async () => { await page.waitForFunction(() => { const b = document.querySelector('.bubble-text'); return b && b.textContent.trim(); }, null, { timeout: 4000 }).catch(() => {}); return bubble(page); };
  let tk = await seek(page, '?embed=1&profil=S&modus=kritisch&stufe=4', x => x.kind === 'abgeschnitten');
  ok(await page.locator('.g1-crit .g1-cut').count() === 1, 'abgeschnittene Achse markiert');
  if (full) await shotAll(page, 'kritisch');
  await choose(page, tk, 'stimmt');
  eq(await errs(page), ['DIAGRAMM_TAEUSCHT'], 'vom Diagramm getäuscht');
  await choose(page, tk, 'taeuscht');
  ok((await bub()).startsWith('Richtig erkannt'), 'Täuschung erkannt');
  tk = await seek(page, '?embed=1&profil=S&modus=kritisch&stufe=4', x => x.kind === 'bild');
  await choose(page, tk, 'taeuscht');
  ok((await bub()).startsWith('Richtig erkannt'), 'Bildsymbol mit falscher Größe');
  tk = await seek(page, '?embed=1&profil=S&modus=grosswerte&stufe=4', () => true);
  await type(page, tk.data.down === tk.data.r ? tk.solution : tk.data.down);
  if (tk.data.down !== tk.data.r) { eq(await errs(page), ['RUNDEN_ABGESCHNITTEN'], 'abgeschnitten statt gerundet'); await type(page, tk.solution); }
  ok((await bub()).startsWith('Richtig'), 'große Werte gerundet: ' + tk.solution);
  tk = await seek(page, '?embed=1&profil=S&modus=mittel&stufe=4', () => true);
  if (full) await shotAll(page, 'mittel');
  await type(page, tk.solution);
  ok((await bub()).startsWith('Richtig') && await page.locator('.g1-col').count() === tk.data.vals.length, 'gerecht verteilt: ' + tk.solution);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Fehler im Diagramm finden' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await choose(page, t, t.choices.find(c => c.value !== t.solution).value);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Diagramme lesen und prüfen'), 'Auswertung mit Kompetenz');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('g1_diagramme', run).catch(e => { console.error(e); process.exit(1); });
