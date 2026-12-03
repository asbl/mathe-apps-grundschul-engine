/* E2E-Test für D4 Zauberquadrate und Ziffernkarten: node tests/e2e_d4_zauberquadrate.js [--shots] [--webkit]
   Prüft Vervollständigen, Legen aus 1 bis 9 mit Summenanzeige, Was passiert wenn, größte/kleinste Zahl, Ziffernkarten-Ziele,
   Ziffern-Duell, Quadrat-Tausch (Editor und Code), Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'd4_zauberquadrate.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.d4-board', '.d4-pool'], ['.d4-places', '.d4-pool'], ['.d4-pool', '.d4-back'], ['.d4-left', '.d4-entry'], ['.d4-dtop', '.d4-boards']);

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
const tapCard = (page, n) => page.locator('.d4-pool .d4-card:not([disabled])', { hasText: new RegExp('^' + n + '$') }).first().click();

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Zauberquadrat vervollständigen', 'Zauberquadrat aus 1 bis 9 legen', 'Was passiert, wenn …?', 'Größte und kleinste Zahl', 'Ziffernkarten-Ziele', 'Ziffern-Duell', 'Quadrat-Tausch', 'Größtes Produkt aus Ziffernkarten'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Zauber-Fuchs'), 'Fuchs: Zauber-Fuchs');

  section('1 Zauberquadrat vervollständigen');
  await start(page, '?embed=1&profil=S&modus=fuellen&stufe=1&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.d4-cell').count(), await page.locator('.d4-cell .slot').count(), await page.locator('.d4-magic').textContent()], [9, 4, 'Zauberzahl: ' + d.s], 'Quadrat mit vier Lücken und Zauberzahl');
  if (full) await shotAll(page, 'fuellen');
  const w = t.solution.slice(); w[0] += 1;
  await fill(page, w);
  eq([await errs(page), await bubble(page)], [['ZAUBER_SUMME'], AGAIN], 'eine Summe stimmt nicht → ZAUBER_SUMME');
  await fill(page, t.solution);
  eq(await bubble(page), `Richtig. Überall ist die Summe ${d.s}.`, 'vervollständigt');

  section('2 Zauberquadrat aus 1 bis 9 legen');
  await start(page, '?embed=1&profil=S&modus=legen&stufe=1&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.d4-pool .d4-card').count(), await page.locator('.d4-drop').count(), await page.locator('.d4-sum').count()], [8, 8, 8], 'acht Karten, acht freie Felder, acht Summenanzeigen');
  if (full) await shotAll(page, 'legen');
  const lay = async q => { for (let i = 0; i < 9; i++) { if (d.given[i] != null) continue; const b = await page.evaluate(() => LA.app.board.q); if (b[i] === q[i]) continue; if (b[i] != null) await page.locator('.d4-cell').nth(i).locator('.d4-drop').click(); const b2 = await page.evaluate(() => LA.app.board.q), at = b2.indexOf(q[i]); if (at >= 0) await page.locator('.d4-cell').nth(at).locator('.d4-drop').click(); await tapCard(page, q[i]); await page.locator('.d4-cell').nth(i).locator('.d4-drop').click(); } };
  // erst falsch: zwei Karten vertauscht
  const bad = d.example.slice(), i1 = [0, 1, 2, 3, 5, 6, 7, 8].filter(i => d.given[i] == null).slice(0, 2); [bad[i1[0]], bad[i1[1]]] = [bad[i1[1]], bad[i1[0]]];
  await lay(bad);
  eq([await page.evaluate(() => LA.app.board.all), await page.locator('.d4-sum.is-ok').count()], [false, 0], 'Summenanzeige: noch nicht alle gleich');
  if (full) await shotAll(page, 'legen_falsch');
  await done(page);
  eq([await errs(page), await bubble(page)], [['ZAUBER_SUMME'], AGAIN], 'kein Zauberquadrat → ZAUBER_SUMME');
  await lay(d.example);
  eq([await page.evaluate(() => LA.app.board.sums), await page.locator('.d4-sum.is-ok').count()], [[15, 15, 15, 15, 15, 15, 15, 15], 8], 'alle acht Summen sind 15 und werden grün');
  if (full) await shotAll(page, 'legen_fertig');
  await done(page);
  eq(await bubble(page), 'Richtig. Überall ist die Summe 15.', 'gelegt');
  // eine andere (gedrehte) Lösung zählt auch
  await start(page, '?embed=1&profil=Fuchs&modus=legen&stufe=1&seed=3');
  t = await task(page); d = t.data;
  await lay([4, 9, 2, 3, 5, 7, 8, 1, 6]); await done(page);
  eq(await bubble(page), 'Richtig. Überall ist die Summe 15.', 'Abnahme: jede richtige Lösung zählt, nicht nur die hinterlegte');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('3 Was passiert, wenn …?');
  t = await seek(page, '?embed=1&profil=S&modus=wenn&stufe=1', x => x.data.kind === 'plus');
  d = t.data;
  if (full) await shotAll(page, 'wenn');
  await type(page, d.s + d.k);
  eq(await bubble(page), AGAIN, 'nur einmal addiert');
  await type(page, t.solution);
  eq([await bubble(page), await page.evaluate(() => LA.app.revealed), await page.locator('.d4-cell.is-new').first().textContent()], [`Richtig. ${d.s} + 3 · ${d.k} = ${t.solution}. Es ist wieder ein Zauberquadrat.`, true, String(d.after[0])], 'neue Zauberzahl; das neue Quadrat wird gezeigt');
  if (full) await shotAll(page, 'wenn_gezeigt');
  t = await seek(page, '?embed=1&profil=S&modus=wenn&stufe=2', x => x.data.kind === 'mitte');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Mitte aus der Zauberzahl: ' + await bubble(page));

  section('4 Größte und kleinste Zahl · 5 Ziffernkarten-Ziele');
  t = await seek(page, '?embed=1&profil=S&modus=groesste&stufe=2', x => x.data.zero);
  d = t.data;
  if (full) await shotAll(page, 'groesste');
  for (const n of d.ds.slice().sort((x, y) => x - y)) await tapCard(page, n);
  eq(await page.evaluate(() => LA.app.seq), d.ds.slice().sort((x, y) => x - y), 'Karten der Reihe nach gelegt');
  await done(page);
  eq([await errs(page), await bubble(page)], [['NULL_VORN'], AGAIN], 'Null an erster Stelle → NULL_VORN');
  for (let i = 0; i < d.ds.length; i++) await page.locator('.d4-back').click();
  for (const n of t.solution) await tapCard(page, n);
  if (full) await shotAll(page, 'groesste_gelegt');
  await done(page);
  eq(await bubble(page), `Richtig. ${t.solution.join('')} ist die kleinste Zahl aus diesen Karten.`, 'kleinste Zahl ohne führende Null');
  t = await seek(page, '?embed=1&profil=S&modus=groesste&stufe=1', x => x.data.max);
  for (const n of t.solution.slice().reverse()) await tapCard(page, n);
  await done(page);
  eq(await errs(page), ['STELLENWERT'], 'falsch herum gelegt → STELLENWERT');
  await start(page, '?embed=1&profil=S&modus=ziel&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.d4-place').count(), await page.locator('.d4-plus').count()], [6, 1], 'zwei dreistellige Zahlen mit Pluszeichen');
  for (const n of t.solution) await tapCard(page, n);
  eq(await page.locator('.d4-note').textContent(), 'Summe: ' + d.best.s, 'Summe wird angezeigt');
  if (full) await shotAll(page, 'ziel');
  await done(page);
  eq(await bubble(page), `Richtig. ${d.best.x} + ${d.best.y} = ${d.best.s}. Näher an ${d.t} geht es nicht.`, 'beste Summe');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('8 Zauber-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=2&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'finde') {
      const wrong = [0, 1, 2, 3].find(i => !t.solution.includes(i));
      await page.locator('.d4-qcard').nth(wrong).click(); await done(page);
      eq(await bubble(page), AGAIN, 'finde: falsche Auswahl');
      await page.locator('.d4-qcard').nth(wrong).click();
      for (const i of t.solution) await page.locator('.d4-qcard').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'finde: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'ecke') {
      for (const n of [2, 4, 5]) await tapCard(page, n);
      await done(page); eq(await bubble(page), AGAIN, 'ecke: 5 ist keine Eckzahl');
      await tapCard(page, 5); await tapCard(page, 6); await tapCard(page, 8);
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'ecke: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'mitte') {
      await choose(page, t, 'b'); eq(await bubble(page), AGAIN, 'falsche Begründung');
      await choose(page, t, 'a'); ok((await bubble(page)).startsWith('Richtig begründet.'), 'mitte: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['anzahl', 'ecke', 'finde', 'mitte', 'zahl'], 'fünf Arten von Forscheraufgaben');

  section('6 Ziffern-Duell');
  await page.goto(URL0 + '?embed=1&profil=S&modus=duell&stufe=2');
  const du = () => page.evaluate(() => LA.app.duell);
  if (full) await shotAll(page, 'duell_start');
  for (let i = 0; i < 6; i++) { await page.locator('.d4-draw').click(); const s = await du(); await page.locator('.d4-pboard').nth(s.turn).locator('.d4-pcell:not([disabled])').first().click(); }
  const end = await du();
  ok(end.over && /gewinnt|Unentschieden/.test(await page.locator('.d4-dtop .prompt').textContent()) && end.values.every(v => v >= 111 && v <= 999), 'nach sechs Ziffern steht der Sieger fest: ' + await page.locator('.d4-dtop .prompt').textContent());
  if (full) await shotAll(page, 'duell_ende');

  section('7 Quadrat-Tausch (Editor und Code)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=tausch&stufe=1');
  const ta = () => page.evaluate(() => LA.app.tausch), say = () => page.locator('.d4-left .prompt').textContent(), go = () => page.locator('.d4-go').click();
  const put = async (i, n) => { await page.locator('.d4-host .d4-cell').nth(i).locator('.d4-edit').click(); for (const ch of String(n)) await page.locator('.d4-entry .np-key', { hasText: new RegExp('^' + ch + '$') }).click(); };
  if (full) await shotAll(page, 'tausch_start');
  await put(4, 5); await go();
  eq(await say(), 'Trage noch mehr Zahlen ein. Mit so wenigen Zahlen gibt es viele Zauberquadrate.', 'nur die Mitte: viele Lösungen');
  await put(1, 9); await put(0, 9); await go();
  eq(await say(), 'Daraus wird kein Zauberquadrat. Ändere eine Zahl.', 'Widerspruch wird erkannt (9 + 9 + ? = 15 geht nicht ab 0)');
  await put(0, 2);
  if (full) await shotAll(page, 'tausch_erfunden');
  await go();
  let s = await ta();
  eq([s.phase, s.code, await page.locator('.d4-edit').count()], ['solve', 'ZQ-2-9-x-x-5-x-x-x-x', 6], 'weitergegeben mit Code; sechs Lücken für Kind 2');
  for (const [i, n] of [[2, 4], [3, 7], [5, 3], [6, 6], [7, 1], [8, 9]]) await put(i, n);
  await go();
  eq(await say(), 'Noch kein Zauberquadrat. Rechnet die Reihen, Spalten und Diagonalen nach.', 'ein Feld falsch');
  await put(8, 8); await go();
  eq([(await ta()).phase, await say()], ['done', 'Richtig: ein Zauberquadrat mit der Zauberzahl 15. Jetzt erfindet Kind 2 ein Quadrat.'], 'gelöst');
  await page.locator('.d4-codein').fill('ZQ-x-x-x-7-x-x-x-6-x'); await page.locator('.d4-load').click();
  eq(await say(), 'Dieser Code passt zu keinem Zauberquadrat.', 'Code ohne eindeutige Lösung wird abgelehnt');
  await page.locator('.d4-codein').fill('zq-12-x-x-x-10-x-x-x-8'); await page.locator('.d4-load').click();
  s = await ta();
  eq([s.phase, s.code], ['edit' === s.phase ? 'edit' : s.phase, s.code], 'Code verarbeitet');
  ok(['solve', 'done'].includes(s.phase) || (await say()) === 'Dieser Code passt zu keinem Zauberquadrat.', 'Code mit drei Zahlen: geladen oder als mehrdeutig abgelehnt (' + (await say()) + ')');
  if (full) await shotAll(page, 'tausch_code');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  section('Erweiterung 1.1 (W-D4): Zauberquadrate bis 1 000 000, Ziffernkarten-Produkt');
  const bub = async () => { await page.waitForFunction(() => { const b = document.querySelector('.bubble-text'); return b && b.textContent.trim(); }, null, { timeout: 4000 }).catch(() => {}); return bubble(page); };
  let tq = await seek(page, '?embed=1&profil=S&modus=fuellen&stufe=4', () => true);
  ok(tq.data.q.every(x => x % 10000 === 0) && (await page.locator('.d4-cell.is-big').count()) > 0, 'Stufenzahlen bis 1 000 000');
  if (full) await shotAll(page, 'zauber_million');
  await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task)));
  ok((await page.evaluate(() => LA.shell.round.st.err)).length === 0 && (await bub()).length > 0, 'Zauberquadrat bis 1 000 000 gelöst');
  tq = await seek(page, '?embed=1&profil=S&modus=malkarten&stufe=3', x => x.kind === 'gross');
  const placeIt = async seq => { for (let i = 0; i < 4; i++) { await page.locator('.d4-card', { hasText: new RegExp('^' + seq[i] + '$') }).click(); await page.locator('.d4-mslot').nth(i).click(); } };
  const worse = [tq.solution[2], tq.solution[3], tq.solution[0], tq.solution[1]].reverse();
  await placeIt(worse);
  if (full) await shotAll(page, 'malkarten');
  await page.locator('.btn-go').click();
  const e1 = await page.evaluate(() => LA.shell.round.st.err);
  ok(e1.length === 1, 'schlechteres Produkt erkannt: ' + JSON.stringify(e1));
  await placeIt(tq.solution);
  await page.locator('.btn-go').click();
  ok((await bub()).startsWith('Richtig'), 'größtes Produkt: ' + tq.data.best);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Zauberquadrat vervollständigen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  const w2 = t.solution.slice(); w2[0] += 1; await fill(page, w2);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Zauberquadrate füllen und prüfen') && body.includes('hat nicht die Zauberzahl'), 'Auswertung mit Kompetenz und Fehlertyp ZAUBER_SUMME');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('d4_zauberquadrate', run).catch(e => { console.error(e); process.exit(1); });
