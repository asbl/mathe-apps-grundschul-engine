/* E2E-Test für B5 Schriftliche Addition: node tests/e2e_b5_schriftlich_addieren.js [--shots] [--webkit]
   Prüft Material mit Bündeln, Rechnen im Schema (eine Ziffer je Zelle, Übertragszelle), stellengerechtes Schreiben (auch mit Komma),
   Überschlag, Ziffern-Kleckse, Zielzahl-Spiel, Forscheraufgaben, Einstellung der Übertrag-Position und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'b5_schriftlich_addieren.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.sc', '.b5-side'], ['.sc', '.b5-material'], ['.b5-ztop', '.b5-boards'], ['.b5-term', '.sc'], ['.b5-est', '.sc'], ['.b5-term', '.b5-est']);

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
const key = (page, d) => page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click();
const okKey = page => page.locator('.np-ok').click();
const sc = (page, id) => page.locator('.sc-cell[data-id="' + id + '"]');
const val = page => page.evaluate(() => { const v = LA.Scheme.last.getValue(); return { res: v.res, car: v.car, rows: v.rows, number: v.number, active: v.active }; });
/** Ergebnis von rechts nach links eintippen (die Eingabe rückt von selbst weiter) */
const typeRes = async (page, n) => { await sc(page, 'res:0').click(); for (const d of String(n).split('').reverse()) await key(page, d); };
const choose = (page, t, value) => page.locator('.choice', { hasText: t.choices.find(c => c.value === value).label }).first().click();
const digitsNoCarry = nums => { const w = Math.max(...nums.map(x => String(x).length)); let s = ''; for (let i = 0; i < w; i++) s = String(nums.reduce((a, x) => a + Math.floor(x / 10 ** i) % 10, 0) % 10) + s; return s; };

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, v;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Verstehen mit Material', 'Begleitet rechnen', 'Selbst rechnen', 'Untereinander schreiben', 'Überschlag zuerst', 'Ziffern-Kleckse', 'Zielzahl-Spiel', 'Probe mit der Tauschaufgabe'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Ziffernforscher'), 'Fuchs: Ziffernforscher');

  section('1 Verstehen mit Material');
  await start(page, '?embed=1&profil=S&modus=material&stufe=2&seed=3');
  t = await task(page); d = t.data;
  const carryCol = await page.evaluate(nums => LA.Scheme.add(nums).carry.findIndex(Boolean), d.nums);
  eq([await page.locator('.sc-row-num').count(), (await val(page)).number, await page.locator('.b5-step').textContent()], [2, null, 'Zusammenschieben'], 'Schema mit zwei Zahlen, Ergebnis noch leer');
  if (full) await shotAll(page, 'material_start');
  let steps = 0, sawBundle = false;
  while (await page.locator('.b5-step').isVisible() && steps++ < 30) {
    const label = await page.locator('.b5-step').textContent();
    if (label === '10 bündeln') { sawBundle = true; if (full) await shotAll(page, 'material_vor_buendeln'); }
    await page.locator('.b5-step').click();
    if (label === '10 bündeln') { v = await val(page); eq([v.car[carryCol], await page.locator('.b5-bundle').count() >= 1, /^10 \S+ sind 1 \S+\. Es bleiben \d \S+\.$/.test(await page.locator('.b5-info').textContent())], ['1', true, true], 'Bündeln: Übertrag erscheint im Schema'); if (full) await shotAll(page, 'material_gebuendelt'); }
  }
  v = await val(page);
  eq([sawBundle, v.number, v.car.filter(Boolean).length, await page.locator('.b5-info').textContent()], [true, d.sum, 1, 'Alle Spalten sind gerechnet. Tippe auf Fertig.'], 'das Schema hat sich mitgefüllt');
  await done(page);
  eq(await bubble(page), `Richtig. ${d.vars.term} = ${d.sum}.`, 'Lob');
  if (full) await shotAll(page, 'material_richtig');
  await start(page, '?embed=1&profil=S&modus=material&stufe=1&seed=1');
  await done(page);
  eq(await bubble(page), AGAIN, 'zu früh auf Fertig: noch nicht gerechnet');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('3 Selbst rechnen: eine Ziffer je Zelle, Übertragszelle');
  await start(page, '?embed=1&profil=S&modus=selbst&stufe=3&seed=2');
  t = await task(page); d = t.data;
  eq([(await val(page)).active, await page.locator('.sc-carry.is-open').count(), await page.locator('.numpad .np-display').isVisible()], ['res:0', d.width - 1, false], 'Eingabe beginnt bei den Einern; kleine Übertragszellen ab der Zehnerspalte');
  const box = await page.evaluate(() => { const c = document.querySelector('.sc-carry.is-open'), dg = c.querySelector('.sc-digit'), r = document.querySelector('.sc-cell.sc-res'); return { tap: c.getBoundingClientRect().width, small: dg.getBoundingClientRect().width, res: r.getBoundingClientRect().width, cf: parseFloat(getComputedStyle(dg).fontSize), rf: parseFloat(getComputedStyle(r).fontSize) }; });
  ok(box.tap >= 47.5 && box.small < box.res * 0.6 && box.cf < box.rf * 0.7, 'Übertrag in eigener kleiner Zelle, Tippfläche trotzdem groß (' + Math.round(box.tap) + ' px)');
  await sc(page, 'car:1').click(); await key(page, 1); await key(page, 3);
  v = await val(page);
  eq([v.car[1], v.res[1], v.active], ['1', '3', 'res:2'], 'Abnahme: Übertrag fasst nur eine Ziffer – die zweite Taste schreibt in die nächste Zelle');
  await sc(page, 'res:1').click(); await key(page, 7); await sc(page, 'res:1').click(); await key(page, 4);
  eq((await val(page)).res[1], '4', 'eine neue Ziffer ersetzt die alte');
  await sc(page, 'res:1').click(); await page.locator('.np-del').click();
  eq((await val(page)).res[1], '', 'Löschen leert die Zelle');
  if (full) await shotAll(page, 'selbst');
  await sc(page, 'car:1').click(); await page.locator('.np-del').click();
  await typeRes(page, digitsNoCarry(d.nums));
  await okKey(page);
  eq([await errs(page), await bubble(page)], [['UEBERTRAG_VERGESSEN'], AGAIN], 'ohne Überträge gerechnet → UEBERTRAG_VERGESSEN');
  await okKey(page);
  eq([await bubble(page), await page.locator('.sc-cell.is-col').count() > 0, await page.locator('.b5-material .b5-plate').count() > 0], [t.hints[0], true, true], 'Hilfe 1: Spalte hervorgehoben, Material auf Abruf');
  if (full) await shotAll(page, 'selbst_hilfe1');
  await typeRes(page, d.sum);
  await okKey(page);
  eq(await bubble(page), `Richtig. ${d.vars.term} = ${d.sum}.`, 'richtig gerechnet');
  if (full) await shotAll(page, 'selbst_richtig');
  await start(page, '?embed=1&profil=S&modus=selbst&stufe=4&seed=2');
  t = await task(page);
  eq(await page.locator('.sc-row-num').count(), 3, 'Stufe 4: drei Summanden');
  if (full) await shotAll(page, 'selbst_drei');
  await typeRes(page, t.data.sum); await okKey(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'drei Summanden richtig');
  await start(page, '?embed=1&profil=S&modus=selbst&stufe=5&seed=2');
  t = await task(page); d = t.data;
  const commas = await page.evaluate(() => [...document.querySelectorAll('.sc-row-num .sc-comma, .sc-row-res .sc-comma')].map(c => Math.round(c.getBoundingClientRect().left)));
  ok(commas.length === 3 && new Set(commas).size === 1 && (await page.locator('.sc-row-res .sc-comma').textContent()) === ',', 'Abnahme: Kommas stehen automatisch genau untereinander');
  if (full) await shotAll(page, 'selbst_komma');
  await typeRes(page, d.sum); await okKey(page);
  eq(await bubble(page), `Richtig. ${d.vars.term} = ${d.vars.sum}.`, 'Geldbeträge richtig');

  section('2 Begleitet rechnen');
  await start(page, '?embed=1&profil=S&modus=begleitet&stufe=2&seed=4');
  t = await task(page); d = t.data;
  ok(await page.locator('.b5-material').isHidden(), 'Material zunächst verborgen');
  await key(page, String(d.sum).slice(-1));
  ok(await page.locator('.b5-material').isVisible() && (await page.locator('.b5-mhead').textContent()) === 'Einer', 'nach der Einerziffer zeigt das Material die Einerspalte');
  if (full) await shotAll(page, 'begleitet');
  await typeRes(page, d.sum); await okKey(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'begleitet richtig');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('4 Untereinander schreiben');
  await start(page, '?embed=1&profil=S&modus=untereinander&stufe=6&seed=2');
  t = await task(page); d = t.data;
  const short = d.nums.findIndex(x => String(x).length < d.width - 1), long = 1 - short, put = async (r, n, shift) => { const s = String(n); for (let k = 0; k < s.length; k++) { await sc(page, 'r' + r + ':' + (s.length - 1 - k + shift)).click(); await key(page, s[k]); } };
  eq(await page.locator('.sc-cell.is-open').count(), 2 * d.width, 'leeres Schema zum Eintragen');
  await put(long, d.nums[long], 0); await put(short, d.nums[short], 1);
  if (full) await shotAll(page, 'untereinander_verschoben');
  await okKey(page);
  eq([await errs(page), await bubble(page)], [['STELLEN_VERSCHOBEN'], AGAIN], 'linksbündig geschrieben → STELLEN_VERSCHOBEN');
  await page.evaluate(() => LA.Scheme.last.clear());
  await put(long, d.nums[long], 0); await put(short, d.nums[short], 0);
  await okKey(page);
  eq(await bubble(page), 'Richtig. Alle Stellen stehen genau untereinander.', 'stellengerecht');
  if (full) await shotAll(page, 'untereinander_richtig');
  await start(page, '?embed=1&profil=S&modus=untereinander&stufe=5&seed=2');
  if (full) await shotAll(page, 'untereinander_komma');
  ok(await page.locator('.sc-comma').count() >= 2, 'mit Komma: Kommaspalte ist vorgegeben');

  section('5 Überschlag zuerst');
  await start(page, '?embed=1&profil=S&modus=ueberschlag&stufe=3&seed=2');
  t = await task(page); d = t.data;
  ok(await page.locator('.numpad .np-display').isVisible() && await page.locator('.sc').count() === 0, 'erst der Überschlag, das Schema kommt danach');
  if (full) await shotAll(page, 'ueberschlag_1');
  for (const ch of String(d.rsum + 500)) await key(page, ch);
  await okKey(page);
  eq([await page.locator('.b5-chip').textContent(), await page.locator('.sc').count()], [`Überschlag: ${d.rsum + 500}`, 1], 'Überschlag gemerkt, Schema erscheint');
  await typeRes(page, d.sum); await okKey(page);
  eq([await errs(page), await bubble(page)], [['UEBERSCHLAG_FALSCH'], AGAIN], 'Überschlag passt nicht → UEBERSCHLAG_FALSCH');
  await page.locator('.b5-chip').click();
  for (const ch of String(d.rsum)) await key(page, ch);
  await okKey(page);
  eq([await page.locator('.b5-chip').textContent(), (await val(page)).number], [`Überschlag: ${d.rsum}`, d.sum], 'Überschlag geändert, die Rechnung bleibt stehen');
  if (full) await shotAll(page, 'ueberschlag_2');
  await okKey(page);
  eq(await bubble(page), `Richtig. ${d.vars.term} = ${d.sum}. Dein Überschlag ${d.rsum} passt dazu.`, 'Überschlag und Ergebnis passen');

  section('6 Ziffern-Kleckse');
  await start(page, '?embed=1&profil=S&modus=kleckse&stufe=2&seed=3');
  t = await task(page); d = t.data;
  eq(await page.locator('.sc-cell.is-open').count(), d.blots.length, 'nur die Kleckse sind offen');
  if (full) await shotAll(page, 'kleckse');
  for (let k = 0; k < d.blots.length; k++) { await sc(page, d.blots[k]).click(); await key(page, k === 0 ? (Number(t.solution[0]) + 5) % 10 : t.solution[k]); }
  await okKey(page);
  eq(await bubble(page), AGAIN, 'eine Ziffer passt nicht');
  await sc(page, d.blots[0]).click(); await key(page, t.solution[0]);
  await okKey(page);
  eq(await bubble(page), `Richtig. ${d.vars.term} = ${d.sum}.`, 'alle Kleckse gefüllt');
  if (full) await shotAll(page, 'kleckse_richtig');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('8 Ziffernforscher (Fuchs)');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'paare') {
      for (const i of t.solution) await page.locator('.b5-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig. Die Summe'), 'finde alle: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum' || t.kind === 'tausch') {
      await choose(page, t, 'b');
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await choose(page, t, 'a');
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung (' + t.kind + '): ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['groesste', 'kleinste', 'paare', 'tausch', 'warum'], 'fünf Arten von Forscheraufgaben');

  section('7 Zielzahl-Spiel (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=zielzahl&stufe=3');
  const zs = () => page.evaluate(() => LA.app.ziel);
  let z = await zs();
  eq([z.turn, z.digit, z.cells.map(c => c.filter(x => x != null).length), await page.locator('.b5-zcell').count()], [0, null, [0, 0], 12], 'zwei leere Schemata mit je sechs Feldern');
  if (full) await shotAll(page, 'zielzahl_start');
  ok(await page.locator('.b5-zcell').first().isDisabled(), 'ohne gezogene Ziffer lässt sich nichts setzen');
  for (let i = 0; i < 12; i++) {
    await page.locator('.b5-ztop .btn').click();
    z = await zs();
    ok(z.digit >= 0 && z.digit <= 9 && z.turn === i % 2, 'Zug ' + (i + 1) + ': Kind ' + (z.turn + 1) + ' zieht die ' + z.digit);
    const board = page.locator('.b5-board').nth(z.turn);
    if (i === 0) ok(await page.locator('.b5-board').nth(1).locator('.b5-zcell').first().isDisabled(), 'das andere Kind kann nicht setzen');
    await board.locator('.b5-zcell:not(.is-set)').first().click();
    if (i === 5 && full) await shotAll(page, 'zielzahl_spiel');
  }
  z = await zs();
  const num = (c, r) => c[3 * r] * 100 + c[3 * r + 1] * 10 + c[3 * r + 2];
  eq([z.over, z.sums, await page.locator('.b5-zsum').allTextContents()], [true, z.cells.map(c => num(c, 0) + num(c, 1)), z.sums.map(s => 'Summe: ' + s)], 'beide Summen stimmen');
  ok(/^(Kind [12] ist näher an 1000|Beide sind gleich nah an 1000)\. Abstand: \d+\.$/.test(await page.locator('.b5-ztop .prompt').textContent()), 'Ergebnis: ' + await page.locator('.b5-ztop .prompt').textContent());
  if (full) await shotAll(page, 'zielzahl_ende');
  await page.locator('.b5-ztop .btn').click();
  eq((await zs()).over, false, 'neues Spiel');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('W-B5: bis 1 000 000, vier Summanden, Probe mit der Tauschaufgabe');
  ctx = await newContext(browser); page = await newPage(ctx);
  t = await seek(page, '?embed=1&profil=S&modus=selbst&stufe=8', x => String(x.solution).length === 6);
  eq(await page.locator('.sc-row').first().locator('.sc-cell').count() >= 7, true, 'sieben Spalten im Schema');
  if (full) await shotAll(page, 'gross_selbst');      // Abnahme: 7 Spalten auf Tablet quer ohne Scrollen (Layoutprüfung in allen Formaten)
  await typeRes(page, t.solution);
  await page.evaluate(() => { const f = LA.Scheme.last, s = LA.app.solState(LA.shell.task.data.nums, 0, LA.shell.task.data.width); f.setState({ car: s.car }); });
  await okKey(page);
  ok((await bubble(page)).includes('\u202F'), 'Lob mit großer Zahl nach Q1: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=selbst&stufe=9', x => x.data.nums.length === 4);
  eq(await page.locator('.sc-row').count() >= 4, true, 'vier Summanden untereinander');
  if (full) await shotAll(page, 'vier_summanden');
  await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task)));
  ok((await bubble(page)).includes(t.solution >= 10000 ? String(t.solution).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F') : String(t.solution)), 'vier Summanden gerechnet: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=probe&stufe=7', x => x.solution.verdict === 'nein');
  if (full) await shotAll(page, 'probe');
  await typeRes(page, t.solution.sum);
  await page.locator('.b5-verdict[data-v="ja"]').click(); await okKey(page);
  eq(await errs(page), ['PROBE_FALSCH'], 'Probe richtig gerechnet, aber falsch entschieden → PROBE_FALSCH');
  await page.locator('.b5-verdict[data-v="nein"]').click(); await okKey(page);
  ok((await bubble(page)).includes('stimmt nicht'), 'Probe zeigt: Die Rechnung stimmt nicht');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich, Übertrag-Position');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Selbst rechnen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  const rowsBefore = await page.evaluate(() => [...document.querySelectorAll('.sc-row')].map(r => r.className.replace('sc-row ', '')));
  eq(rowsBefore.slice(-2), ['sc-row-carry', 'sc-row-res'], 'Voreinstellung: Übertragszeile unter den Zahlen, über dem Strich');
  t = await task(page);
  await typeRes(page, t.data.sum + 1); await okKey(page);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Schriftlich addieren'), 'Auswertung mit Kompetenz');
  if (full) await shotAll(page, 'lehrkraft');
  await tab(page, 'Einstellungen');
  await page.locator('select', { has: page.locator('option[value="oben"]') }).selectOption('oben');
  if (full) await shotAll(page, 'lehrkraft_einstellungen');
  await closeTeacher(page);
  await start(page, '?embed=1&profil=S&modus=selbst&stufe=2&seed=2');
  const rowsAfter = await page.evaluate(() => [...document.querySelectorAll('.sc-row')].map(r => r.className.replace('sc-row ', '')));
  eq([rowsAfter[0], rowsAfter[rowsAfter.length - 1]], ['sc-row-carry', 'sc-row-res'], 'Abnahme: Übertrag-Position einstellbar (jetzt über der ersten Zahl)');
  if (full) await shotAll(page, 'uebertrag_oben');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('b5_schriftlich_addieren', run).catch(e => { console.error(e); process.exit(1); });
