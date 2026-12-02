/* E2E-Test für B4 Aufgabenfamilien: node tests/e2e_b4_aufgabenfamilien.js [--shots] [--webkit]
   Prüft Familienhaus (auch den Sonderfall gleicher Summanden), Pfeilbilder, Ergänzen, Unterschied an Streifen, Eindringling,
   Rechengeschichten, Familien-Quartett, Forscheraufgaben, Lehrkraftbereich und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'b4_aufgabenfamilien.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.b4-roof', '.b4-windows'], ['.b4-qtop', '.b4-qgrid'], ['.b4-qgrid', '.b4-hands'], ['.b4-arrowrow', '.b4-backhost'], ['.b4-term', '.b4-strips']);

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

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Familie vervollständigen', 'Pfeilbild umkehren', 'Ergänzen', 'Unterschied', 'Wer gehört nicht zur Familie?', 'Rechengeschichte wählen', 'Familien-Quartett', 'Freunde-Blitz'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Familien-Forscher'), 'Fuchs: Familien-Forscher');

  section('1 Familie vervollständigen');
  t = await seek(page, '?embed=1&profil=S&modus=familie&stufe=2', x => x.kind === 'vier');
  d = t.data;
  eq([await page.locator('.b4-roofnum').allTextContents(), await page.locator('.b4-window:not(.b4-open)').allTextContents(), await page.locator('.b4-open .slot').count()], [[d.a, d.b, d.s].map(String), [`${d.a} + ${d.b} = ${d.s}`, `${d.s} − ${d.a} = ${d.b}`], 4], 'Haus: drei Zahlen im Dach, zwei Aufgaben gegeben, zwei fehlen');
  if (full) await shotAll(page, 'familie');
  await fill(page, [d.a, d.s, d.a, d.b]);
  eq([await errs(page), await bubble(page)], [['UMKEHR_FALSCH'], AGAIN], 'Minusaufgabe wiederholt statt umgekehrt → UMKEHR_FALSCH');
  await fill(page, [d.a, d.s, d.b, d.a]);
  eq(await bubble(page), `Richtig. Die Familie ist vollständig: ${d.a} + ${d.b} = ${d.s}, ${d.b} + ${d.a} = ${d.s}, ${d.s} − ${d.a} = ${d.b}, ${d.s} − ${d.b} = ${d.a}.`, 'Lob nennt alle vier Aufgaben');
  if (full) await shotAll(page, 'familie_richtig');
  t = await seek(page, '?embed=1&profil=S&modus=familie&stufe=1', x => x.kind === 'gleich');
  d = t.data;
  eq([await page.locator('.prompt').first().textContent(), await page.locator('.b4-window:not(.b4-open)').allTextContents(), await page.locator('.slot').count()], ['Diese Familie hat nur zwei Aufgaben. Welche fehlt?', [`${d.a} + ${d.a} = ${d.s}`], 2], 'Abnahme: gleiche Summanden – nur zwei Aufgaben, eine fehlt');
  if (full) await shotAll(page, 'familie_gleich');
  await fill(page, [d.a, d.a]);
  eq(await bubble(page), `Richtig. ${d.a} + ${d.a} = ${d.s} und ${d.s} − ${d.a} = ${d.a}. Mehr Aufgaben gibt es hier nicht.`, 'Sonderfall wird benannt');
  await start(page, '?embed=1&profil=S&modus=familie&stufe=2&seed=7');
  t = await task(page);
  const bad = t.solution.flat().map(() => 1);
  await fill(page, bad); await fill(page, bad); await fill(page, bad);
  eq([await bubble(page), await page.locator('.b4-open .slot').allTextContents()], [t.hints[1], t.solution.flat().map(String)], 'Hilfe 2 trägt die fehlenden Aufgaben ein');
  await start(page, '?embed=1&profil=S&modus=familie&stufe=4&seed=5');
  if (full) await shotAll(page, 'familie_1000');
  ok((await task(page)).data.s > 100, 'Stufe 4: Zahlen bis 1000');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Pfeilbild umkehren');
  t = await seek(page, '?embed=1&profil=S&modus=pfeil&stufe=2', x => x.kind === 'umkehr' && x.data.op === '+');
  d = t.data;
  eq([await page.locator('.b4-box').allTextContents(), await page.locator('.b4-arrowlabel').textContent(), await page.locator('.b4-backhost .slot-row').textContent()], [[String(d.x), String(d.y)], `+ ${d.k}`, `${d.y}−=`], 'Pfeilbild und Zeile für die Umkehraufgabe');
  if (full) await shotAll(page, 'pfeil_umkehr');
  await fill(page, [d.k, d.y + d.k]);
  eq(await errs(page), ['UMKEHR_FALSCH'], 'in dieselbe Richtung weitergerechnet → UMKEHR_FALSCH');
  await fill(page, [d.k, d.x]);
  eq(await bubble(page), `Richtig. ${d.x} + ${d.k} = ${d.y}, zurück: ${d.y} − ${d.k} = ${d.x}.`, 'Lob');
  t = await seek(page, '?embed=1&profil=S&modus=pfeil&stufe=3', x => x.kind === 'start' && x.data.op === '−');
  d = t.data;
  eq(await page.locator('.b4-box').allTextContents(), ['?', String(d.y)], 'Anfangszahl gesucht');
  if (full) await shotAll(page, 'pfeil_start');
  await type(page, d.y - d.k > 0 ? d.y - d.k : d.y);
  eq(await errs(page), ['UMKEHR_FALSCH'], 'nicht umgekehrt → UMKEHR_FALSCH');
  await type(page, d.x);
  ok(await page.locator('.b4-arrowrow.is-back').count() === 1 && (await bubble(page)).startsWith('Richtig.'), 'nach der Lösung erscheint der Pfeil zurück');
  if (full) await shotAll(page, 'pfeil_start_richtig');

  section('3 Ergänzen');
  await start(page, '?embed=1&profil=S&modus=ergaenzen&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.b4-unit').count(), await page.locator('.b4-unit.is-on').count(), await page.locator('.b4-term').textContent()], [d.s, d.a, `${d.a} + ? = ${d.s}`], 'Streifen: ' + d.a + ' von ' + d.s + ' Feldern gefüllt');
  ok(!/null|undefined/.test(await page.locator('.stage').textContent()), 'kein Platzhaltertext im Arbeitsbereich');
  if (full) await shotAll(page, 'ergaenzen');
  await type(page, d.s);
  eq(await errs(page), ['ERG_ALS_ZIEL'], 'Zielzahl genannt → ERG_ALS_ZIEL');
  await type(page, d.s); await type(page, d.s);
  eq([await bubble(page), await page.locator('.b4-unit.is-diff').count()], [t.hints[1], d.b], 'Hilfe 2 markiert die fehlenden Felder');
  if (full) await shotAll(page, 'ergaenzen_hilfe2');
  await start(page, '?embed=1&profil=S&modus=ergaenzen&stufe=3&seed=2');
  t = await task(page);
  ok(await page.locator('.b4-bar').count() === 1, 'ab Stufe 3: Balken statt Einzelfelder');
  if (full) await shotAll(page, 'ergaenzen_100');
  await type(page, t.solution);
  ok(await page.locator('.b4-bardiff').count() === 1, 'nach der Lösung ist der ergänzte Teil markiert');

  section('4 Unterschied');
  await start(page, '?embed=1&profil=S&modus=unterschied&stufe=2&seed=3');
  t = await task(page); d = t.data;
  eq([await page.locator('.b4-red .b4-unit.is-on').count(), await page.locator('.b4-blue .b4-unit.is-on').count()], [d.a, d.b], 'zwei Streifen untereinander');
  ok(!/null|undefined/.test(await page.locator('.stage').textContent()), 'kein Platzhaltertext im Arbeitsbereich');
  if (full) await shotAll(page, 'unterschied');
  await type(page, d.a + d.b);
  eq(await errs(page), ['UNTERSCHIED_SUMME'], 'addiert statt verglichen → UNTERSCHIED_SUMME');
  await type(page, d.d);
  eq([await bubble(page), await page.locator('.b4-unit.is-diff').count(), await page.locator('.b4-info').textContent()], [`Richtig. Der Unterschied zwischen ${d.a} und ${d.b} ist ${d.d}.`, d.d, `Unterschied: ${d.d}`], 'Unterschied am Streifen markiert');
  if (full) await shotAll(page, 'unterschied_richtig');
  await start(page, '?embed=1&profil=S&modus=unterschied&stufe=4&seed=3');
  if (full) await shotAll(page, 'unterschied_1000');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('5 Wer gehört nicht zur Familie?');
  await start(page, '?embed=1&profil=S&modus=fremd&stufe=2&seed=2');
  t = await task(page);
  eq(await page.locator('.choice').count(), 4, 'vier Aufgaben zur Auswahl');
  if (full) await shotAll(page, 'fremd');
  await choose(page, t, 'f0');
  eq(await bubble(page), AGAIN, 'eine Aufgabe der Familie gewählt');
  await choose(page, t, 'x');
  eq(await bubble(page), `Richtig. ${t.data.vars.x} hat eine andere Zahl und gehört nicht zur Familie.`, 'Eindringling gefunden');

  section('6 Rechengeschichte wählen');
  t = await seek(page, '?embed=1&profil=S&modus=geschichte&stufe=2', x => !x.data.plus);
  eq([await page.locator('.b4-term').textContent(), await page.locator('.choice').count()], [t.data.task, 3], 'Aufgabe und drei Geschichten');
  if (full) await shotAll(page, 'geschichte');
  await choose(page, t, 'b');
  eq(await bubble(page), AGAIN, 'Geschichte zur Plusaufgabe passt nicht');
  await choose(page, t, 'a');
  eq(await bubble(page), `Richtig. Die Geschichte passt zu ${t.data.task}.`, 'passende Geschichte');
  if (full) await shotAll(page, 'geschichte_richtig');

  section('8 Familien-Forscher (Fuchs)');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=2&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'finde' || t.kind === 'doppelt') {
      for (const i of t.solution) await page.locator('.b4-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ' (finde alle): ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'dritte') {
      for (const x of t.solution) await page.locator('.chip-num', { hasText: new RegExp('^' + x + '$') }).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig. Die dritte Zahl ist'), 'dritte Zahl: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'zwei') {
      await choose(page, t, 'b');
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await choose(page, t, 'a');
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['anzahl', 'doppelt', 'dritte', 'finde', 'zwei'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('7 Familien-Quartett (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=quartett&stufe=2');
  let q = await page.evaluate(() => LA.app.quartett);
  eq([q.cards.length, await page.locator('.b4-qcard').count(), q.turn, q.pts], [12, 12, 0, [0, 0]], 'zwölf offene Karten aus drei Familien');
  if (full) await shotAll(page, 'quartett_start');
  const st = () => page.evaluate(() => LA.app.quartett), say = () => page.locator('.b4-qtop .prompt').textContent();
  const pick = i => page.locator('.b4-qcard').nth(i).click();
  const free = (qq, f) => qq.cards.findIndex(c => c.f === f && c.taken == null);
  await pick(free(q, 0)); q = await st();
  eq([q.hand, q.turn], [[0, null], 1], 'Kind 1 beginnt die erste Familie');
  await pick(free(q, 0)); q = await st();
  eq([q.turn, q.hand, (await say()).startsWith('Diese Familie sammelt schon das andere Kind.')], [1, [0, null], true], 'Kind 2 darf nicht dieselbe Familie beginnen (Zug bleibt)');
  await pick(free(q, 1)); q = await st();
  eq([q.hand, q.turn], [[0, 1], 0], 'Kind 2 sammelt eine andere Familie');
  await pick(free(q, 2)); q = await st();
  ok(q.turn === 1 && (await say()).startsWith('Diese Karte gehört nicht zur Familie'), 'falsche Karte: kein Fang, das andere Kind ist dran');
  if (full) await shotAll(page, 'quartett_spiel');
  for (let i = 0; i < 40 && !q.over; i++) { const f = q.hand[q.turn] != null ? q.hand[q.turn] : [0, 1, 2].find(x => x !== q.hand[1 - q.turn] && free(q, x) >= 0); await pick(free(q, f)); q = await st(); }
  eq([q.over, q.pts[0] + q.pts[1], /^Alle Familien sind gesammelt\. Kind 1: \d · Kind 2: \d\.$/.test(await say())], [true, 3, true], 'drei Quartette verteilt, Spielende');
  if (full) await shotAll(page, 'quartett_ende');
  await page.locator('.b4-qtop .btn').click();
  eq((await st()).pts, [0, 0], 'neues Spiel');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('W-B4: Freunde-Blitz (Leitner) und Ergänzen bis 1 000 000');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Freunde-Blitz' }).click();
  if (await page.locator('.level-more').count()) await page.locator('.level-more').click();
  await page.locator('.level-btn', { hasText: 'Bis 1 000 000' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  ok([100000, 1000000].includes(t.data.T) && (await page.locator('.b4-term').textContent()).includes('\u202F'), 'Hunderttausender- oder Millionenfreunde mit Q1-Schreibweise: ' + await page.locator('.b4-term').textContent());
  if (full) await shotAll(page, 'freunde');
  await type(page, t.solution);
  ok((await bubble(page)).includes('Freunde'), 'Freunde richtig: ' + await bubble(page));
  eq(await page.evaluate(() => LA.app.kartei[2]), 1, 'Leitner: richtig und schnell → Fach 2');
  const cards = await page.evaluate(() => Object.keys(LA.shell.session.pdata.leitner.cards).filter(k => k.startsWith('fr:')).length);
  eq([cards, await page.evaluate(k => LA.shell.session.pdata.leitner.cards[k].b, 'fr:' + t.data.T + ':' + t.data.a)], [1, 2], 'geübte Karte in der Kartei gespeichert (Fach 2)');
  await ctx.close();
  ctx = await newContext(browser); page = await newPage(ctx);
  t = await seek(page, '?embed=1&profil=S&modus=ergaenzen&stufe=6', () => true);
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.') && (await bubble(page)).includes('\u202F'), 'Ergänzen bis 1 000 000: ' + await bubble(page));
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Unterschied' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await type(page, t.data.a + t.data.b);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Unterschied als Vergleich bestimmen') && body.includes('addiert, statt den Unterschied zu bestimmen'), 'Auswertung mit Kompetenz und Fehlertyp UNTERSCHIED_SUMME');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('b4_aufgabenfamilien', run).catch(e => { console.error(e); process.exit(1); });
