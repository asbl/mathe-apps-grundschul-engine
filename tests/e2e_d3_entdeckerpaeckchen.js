/* E2E-Test für D3 Entdeckerpäckchen: node tests/e2e_d3_entdeckerpaeckchen.js [--shots] [--webkit]
   Prüft Fortsetzen, Regel beschreiben, Störenfried, Was passiert wenn, Päckchen erfinden, Zahlenkette, Rechenzug,
   Muster-Raten (Editor und Code), Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'd3_entdeckerpaeckchen.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.d3-card', '.d3-rules'], ['.d3-steppers', '.d3-edcard'], ['.d3-left', '.d3-entry'], ['.d3-beads', '.d3-pairs']);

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
const choose = (page, t, value) => page.locator('.choice', { hasText: t.choices.find(c => c.value === value).label }).first().click();
const DIR = { up: 'wird immer größer', down: 'wird immer kleiner', same: 'bleibt gleich' };
const co = (op, a, b) => (op === '+' ? a + b : a - b);

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Rechnen und fortsetzen', 'Regel beschreiben', 'Störenfried finden', 'Was passiert, wenn …?', 'Päckchen erfinden', 'Zahlenkette mit Zielzahl', 'Rechenzug rückwärts', 'Muster-Raten'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Muster-Fuchs'), 'Fuchs: Muster-Fuchs');

  section('1 Rechnen und fortsetzen');
  await start(page, '?embed=1&profil=S&modus=fortsetzen&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.d3-line').count(), await page.locator('.d3-card .slot').count()], [4, 6], 'drei Aufgaben mit Ergebnislücke und eine leere vierte Aufgabe');
  if (full) await shotAll(page, 'fortsetzen');
  const own = t.solution.slice(); own[3] = t.solution[3] + 1; own[5] = co(d.R.op, own[3], own[4]);
  await fill(page, own);
  eq([await errs(page), await bubble(page)], [['MUSTER_NICHT_FORTGESETZT'], AGAIN], 'richtig gerechnet, aber Muster nicht fortgesetzt → MUSTER_NICHT_FORTGESETZT');
  await fill(page, t.solution);
  eq(await bubble(page), `Richtig gerechnet und fortgesetzt: ${d.vars.next}.`, 'fortgesetzt');

  section('2 Regel beschreiben');
  t = await seek(page, '?embed=1&profil=S&modus=regel&stufe=2', x => x.data.R.da !== 0 && x.data.R.db !== 0);
  d = t.data;
  const setRule = async sol => { for (const [i, k] of ['a', 'b', 'r'].entries()) { const row = page.locator('.d3-rule').nth(i); await row.locator('.d3-dir[aria-label="' + DIR[sol[k][0]] + '"]').click(); if (sol[k][0] !== 'same') await page.locator('.d3-rule').nth(i).locator('.d3-amt', { hasText: new RegExp('^' + sol[k][1] + '$') }).click(); } };
  eq([await page.locator('.d3-line').count(), await page.locator('.d3-rule').count(), await page.locator('.d3-dir').count()], [5, 3, 9], 'ganzes Päckchen und drei Satzzeilen mit Bausteinen');
  if (full) await shotAll(page, 'regel');
  const flip = JSON.parse(JSON.stringify(t.solution)); flip.a[0] = flip.a[0] === 'up' ? 'down' : 'up';
  await setRule(flip);
  if (full) await shotAll(page, 'regel_gewaehlt');
  await done(page);
  eq([await errs(page), await bubble(page)], [['REGEL_RICHTUNG'], AGAIN], 'Richtung vertauscht → REGEL_RICHTUNG');
  await setRule(t.solution); await done(page);
  eq(await bubble(page), `Richtig beschrieben. ${d.vars.sentence}`, 'Abnahme: der Lückensatz passt zum Muster');

  section('3 Störenfried finden');
  await start(page, '?embed=1&profil=S&modus=stoerer&stufe=2&seed=3');
  t = await task(page); d = t.data;
  if (full) await shotAll(page, 'stoerer');
  await page.locator('.d3-line').nth(d.j === 0 ? 1 : 0).click(); await done(page);
  eq(await bubble(page), AGAIN, 'falsche Aufgabe angetippt');
  await page.locator('.d3-line').nth(d.j).click(); await done(page);
  eq(await bubble(page), `Richtig. Aufgabe ${d.j + 1} ist der Störenfried: Ins Muster passt ${d.vars.want}.`, 'Störenfried gefunden');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('4 Was passiert, wenn …?');
  t = await seek(page, '?embed=1&profil=S&modus=wenn&stufe=2', x => x.data.kind === 'pack' && x.data.d === 0);
  if (full) await shotAll(page, 'wenn');
  await choose(page, t, t.choices.find(c => c.value !== t.solution).value);
  eq(await bubble(page), AGAIN, 'falsche Vorhersage');
  await choose(page, t, t.solution);
  ok((await bubble(page)).endsWith('Es bleibt gleich.') && await page.evaluate(() => LA.app.revealed) && await page.locator('.d3-term.is-new').textContent() === t.data.vars.new, 'Konstanz erkannt; die neue Aufgabe wird gezeigt: ' + await bubble(page));
  if (full) await shotAll(page, 'wenn_gezeigt');
  t = await seek(page, '?embed=1&profil=S&modus=wenn&stufe=2', x => x.data.kind === 'kette');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig. Neue Kette:') && await page.locator('.d3-bead.is-new').count() >= 2, 'Zahlenkette: Wirkung der Startzahl: ' + await bubble(page));

  section('5 Päckchen erfinden');
  await start(page, '?embed=1&profil=S&modus=erfinden&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.d3-stepper').count(), await page.locator('.d3-edcard .d3-line').count()], [4, 5], 'vier Regler, das Päckchen rechnet mit');
  if (full) await shotAll(page, 'erfinden');
  await done(page);
  eq(await bubble(page), AGAIN, 'ohne Veränderung ist es kein Muster');
  const stepTo = async (i, from, to) => { const btn = page.locator('.d3-stepper').nth(i).locator('.d3-sbtn').nth(to > from ? 1 : 0); for (let k = 0; k < Math.abs(to - from); k++) await btn.click(); };
  await stepTo(2, 0, d.example.da); await stepTo(3, 0, d.example.db);
  eq(await page.evaluate(() => [LA.app.editor.da, LA.app.editor.db]), [d.example.da, d.example.db], 'Regler stellen die Regel ein');
  if (full) await shotAll(page, 'erfinden_fertig');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig. In deinem Päckchen gilt:'), 'eigenes Päckchen: ' + await bubble(page));

  section('6 Zahlenkette · 7 Rechenzug');
  await start(page, '?embed=1&profil=S&modus=kette&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.d3-bead').count(), await page.locator('.d3-bead .slot').count(), await page.locator('.d3-bead.is-goal').textContent()], [d.n, 2, String(d.z)], 'Perlenschnur mit zwei Startlücken und Zielzahl');
  if (full) await shotAll(page, 'kette');
  await fill(page, [d.example[0] + 1, d.example[1]]);
  ok((await errs(page))[0] === 'KETTE_ZIEL' && (await page.evaluate(() => LA.app.mine)).split(', ').length === d.n, 'Ziel verfehlt → KETTE_ZIEL; die eigene Kette wird gezeigt: ' + await page.evaluate(() => LA.app.mine));
  await fill(page, d.example);
  ok((await bubble(page)).startsWith('Richtig.'), 'Zielzahl getroffen: ' + await bubble(page));
  await start(page, '?embed=1&profil=S&modus=zug&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.d3-wagon').count(), await page.locator('.d3-station .d3-big').textContent()], [d.ops.length, String(d.z)], 'Zug mit Wagen und Ziel');
  if (full) await shotAll(page, 'zug');
  await type(page, d.wrong);
  eq([await errs(page), await bubble(page)], [['ZUG_VORWAERTS'], AGAIN], 'vorwärts statt rückwärts → ZUG_VORWAERTS');
  await type(page, d.s);
  eq(await bubble(page), `Richtig. Vorwärts: ${d.vars.fwd}.`, 'Startzahl gefunden');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('9 Muster-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=2&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'finde') {
      const wrong = [0, 1, 2, 3, 4, 5].find(i => !t.solution.includes(i));
      await page.locator('.d3-pair').nth(wrong).click(); await done(page);
      eq(await bubble(page), AGAIN, 'finde: falsche Auswahl');
      await page.locator('.d3-pair').nth(wrong).click();
      for (const i of t.solution) await page.locator('.d3-pair').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'finde: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await choose(page, t, 'c'); eq(await bubble(page), AGAIN, 'falsche Begründung');
      await choose(page, t, 'a'); eq(await bubble(page), 'Richtig begründet.', 'Begründung gewählt'); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['anzahl', 'finde', 'max', 'schritt', 'warum'], 'fünf Arten von Forscheraufgaben');

  section('8 Muster-Raten (Editor und Code)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=raten&stufe=2');
  const ra = () => page.evaluate(() => LA.app.raten), say = () => page.locator('.d3-left .prompt').textContent(), go = () => page.locator('.d3-go').click();
  const step = async (i, n) => { const btn = page.locator('.d3-stepper').nth(i).locator('.d3-sbtn').nth(n > 0 ? 1 : 0); for (let k = 0; k < Math.abs(n); k++) await btn.click(); };
  const put = async (k, n) => { await page.locator('.d3-gcell').nth(['a', 'b', 'r'].indexOf(k)).click(); for (const ch of String(n)) await page.locator('.d3-entry .np-key', { hasText: new RegExp('^' + ch + '$') }).click(); };
  eq([(await ra()).phase, await page.locator('.d3-go').textContent()], ['edit', 'Verdecken und weitergeben'], 'Kind 1 baut');
  if (full) await shotAll(page, 'raten_start');
  await go();
  eq((await ra()).phase, 'edit', 'ohne Veränderung wird nicht weitergegeben');
  await step(2, 2); await step(3, -1);
  if (full) await shotAll(page, 'raten_gebaut');
  await go();
  let s = await ra();
  eq([s.phase, s.code, await page.locator('.d3-line').count(), await page.locator('.d3-gcell').count()], ['guess', 'EP-P-20-10-2-m1', 3, 3], 'weitergegeben: zwei Aufgaben sichtbar, die dritte zum Eintragen; Code wird gezeigt');
  await put('a', 24); await put('b', 9); await put('r', 33); await go();
  eq(await say(), 'Noch nicht. Vergleicht die ersten beiden Aufgaben genau.', 'falsch fortgesetzt');
  await put('b', 8); await put('r', 32);
  if (full) await shotAll(page, 'raten_raten');
  await go();
  eq([(await ra()).phase, await say(), await page.locator('.d3-line').count()], ['done', 'Richtig fortgesetzt! Das ganze Päckchen ist aufgedeckt.', 5], 'richtig fortgesetzt: ganzes Päckchen aufgedeckt');
  await page.locator('.d3-codein').fill('EP-P-12-5-0-0'); await page.locator('.d3-load').click();
  eq(await say(), 'Dieser Code passt zu keinem Päckchen.', 'Code ohne Muster wird abgelehnt');
  await page.locator('.d3-codein').fill('ep-m-50-10-0-5'); await page.locator('.d3-load').click();
  s = await ra();
  eq([s.phase, s.R.op, s.code], ['guess', '-', 'EP-M-50-10-0-5'], 'Code geladen');
  await put('a', 50); await put('b', 20); await put('r', 30); await go();
  eq((await ra()).phase, 'done', 'geladenes Päckchen fortgesetzt');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Erweiterung 1.1 (W-D3): bis 1 000 000, Summen-Forscher');
  const bub = async () => { await page.waitForFunction(() => { const b = document.querySelector('.bubble-text'); return b && b.textContent.trim(); }, null, { timeout: 4000 }).catch(() => {}); return bubble(page); };
  const solveNow = () => page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task)));
  let te = await seek(page, '?embed=1&profil=S&modus=fortsetzen&stufe=5', () => true);
  ok((await page.locator('.d3-num.is-big').count()) > 0, 'große Zahlen im Päckchen');
  if (full) await shotAll(page, 'paeckchen_million');
  await solveNow();
  ok((await page.evaluate(() => LA.shell.round.st.err)).length === 0, 'Päckchen bis 1 000 000 fortgesetzt');
  te = await seek(page, '?embed=1&profil=Fuchs&modus=summen&stufe=2', x => x.kind === 'gauss');
  eq(await page.locator('.d3-stair').count(), Math.min(12, te.data.n), 'Plättchentreppe');
  if (full) await shotAll(page, 'gauss');
  await type(page, te.solution);
  ok((await bub()).startsWith('Richtig'), 'Gauß-Summe ' + te.solution);
  te = await seek(page, '?embed=1&profil=Fuchs&modus=summen&stufe=2', x => x.kind === 'drei');
  await type(page, te.solution);
  ok((await bub()).startsWith('Richtig'), 'drei aufeinanderfolgende Zahlen');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Rechenzug rückwärts' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  const fw = t.data.wrong >= 0 && String(t.data.wrong).length <= String(t.data.z).length + 1 && t.data.wrong < 10 ** (t.data.level === 3 ? 4 : t.data.level + 1);
  await type(page, fw ? t.data.wrong : t.data.s + 1);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Zahlenketten und Rechenzüge') && (!fw || body.includes('vorwärts statt rückwärts')), 'Auswertung mit Kompetenz' + (fw ? ' und Fehlertyp ZUG_VORWAERTS' : ''));
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('d3_entdeckerpaeckchen', run).catch(e => { console.error(e); process.exit(1); });
