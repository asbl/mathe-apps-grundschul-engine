/* E2E-Test für C3 Einmaleins-Tafel und Blitzrechnen: node tests/e2e_c3_einmaleins.js [--shots] [--webkit]
   Prüft die Blitzrunde mit Leitner-Kartei (Zeitgrenze, F-Profil ohne Zeit), die Sammeltafel über Sitzungen hinweg, Umkehraufgaben,
   Tafel-Puzzle, Detektiv, Forscher, Bingo, das Rennen (nur freigeschaltet), den Lehrkraftbereich und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'c3_einmaleins.html');
groups.push(['.c3-mat', '.c3-side'], ['.c3-term', '.c3-field'], ['.c3-zone', '.stage'], ['.c3-btop', '.c3-bcards'], ['.c3-rside', '.c3-rmid'], ['.mt', '.c3-card']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: JSON.parse(JSON.stringify(t.solution)), rep: !!t.rep, data: JSON.parse(JSON.stringify(t.data)), type: t.answerType, hints: t.hints.map(h => h.text), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const keys = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
const confirm = page => page.locator('.np-ok:visible, .confirm-box .btn').first().click();
const auto = async page => { await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task))); await confirm(page); };
const next = async page => { const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else await page.locator('.confirm-box .btn, .np-ok:visible').last().click(); };
const finishRound = async page => { while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; } await auto(page); } };
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const lastLog = page => page.evaluate(() => { const l = LA.shell.session.pdata.log; return l[l.length - 1]; });
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };
const done = page => page.locator('.entry .btn-go').click();
const card = (page, k) => page.evaluate(k => { const c = LA.shell.session.pdata.leitner.cards[k]; return c ? c.b : null; }, k);
const t0 = (page, mode, ms) => page.evaluate(([mode, ms]) => { LA.app.modes[mode].t0 = Date.now() - ms; }, [mode, ms]);
const cell = (page, k) => page.locator('.c3-mat .mt-cell[data-k="' + k + '"]');
const AGAIN = 'Schau noch einmal genau hin.';

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Meine Tafel', 'Tägliche Blitzrunde', 'Reihe üben', 'Umkehraufgaben', 'Tafel-Puzzle', 'Bingo', 'Einmaleins-Rennen', 'Zahlen-Detektiv', 'Zehnereinmaleins-Blitz', 'Stufenzahlen-Blitz', 'Zehner-Tafel'], 'Standard: 11 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=F');
  ok(!(await page.locator('.mode-title').allTextContents()).includes('Einmaleins-Rennen'), 'F-Profil: kein Zeitspiel');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Tafel-Muster'), 'Fuchs: Tafel-Muster');

  section('2 Tägliche Blitzrunde mit Kartei');
  t = await seek(page, '?embed=1&profil=S&modus=blitz&stufe=5', x => x.data.r >= 6 && x.data.r <= 9 && x.data.c >= 3 && x.data.r !== x.data.c);
  d = t.data;
  eq(await page.locator('.progress .dot').count(), 10, 'die Blitzrunde hat 10 Aufgaben');
  ok(await page.locator('.c3-field').count() === 0, 'ohne Material: Punktefeld erst als Hilfe');
  if (full) await shotAll(page, 'blitz');
  await t0(page, 'blitz', 500);
  await type(page, d.p);
  eq([await bubble(page), await card(page, 'm:' + d.r + ':' + d.c), await card(page, 'm:' + d.c + ':' + d.r)], [`Blitzschnell! ${d.r} · ${d.c} = ${d.p}.`, 2, 2], 'schnell und richtig: Karte und Tauschkarte rücken in Fach 2');
  if (full) await shotAll(page, 'blitz_richtig');
  await confirm(page);
  t = await task(page); d = t.data;
  await t0(page, 'blitz', 9000);
  await type(page, d.p);
  eq([await bubble(page), await card(page, 'm:' + d.r + ':' + d.c)], [`Richtig. ${d.r} · ${d.c} = ${d.p}.`, 1], 'richtig, aber langsamer als 4 s: Karte bleibt in Fach 1');
  await confirm(page);
  t = await task(page); d = t.data;
  const wrongVal = d.r * (d.c + 1);
  await type(page, wrongVal);
  eq([await errs(page), await bubble(page), await card(page, 'm:' + d.r + ':' + d.c)], [['REIHE_VERWECHSELT'], AGAIN, 1], 'Ergebnis der Nachbaraufgabe → REIHE_VERWECHSELT, Karte in Fach 1');
  await type(page, wrongVal);
  ok(await page.locator('.c3-field .df-dot.is-in').count() === d.r * d.c && await bubble(page) === t.hints[0], 'Hilfe 1: Ableitungshilfe mit Punktefeld');
  if (full) await shotAll(page, 'blitz_hilfe1');
  await type(page, d.p);
  eq(await card(page, 'm:' + d.r + ':' + d.c), 1, 'nach einem Fehler rückt die Karte nicht vor');
  await confirm(page); await finishRound(page);
  ok(/\d+ von 100 Aufgaben dieser Stufe kannst du schon blitzschnell\./.test(await page.locator('.result').textContent()), 'Ergebnis nennt den Stand der Kartei');
  if (full) await shotAll(page, 'blitz_ergebnis');
  await page.goto(URL0 + '?embed=1&profil=S&modus=tafel&stufe=5');
  const colored = await page.evaluate(() => LA.app.board.colored);
  ok(colored >= 10 && await page.locator('.mt-grid .mt-cell.mt-l1, .mt-grid .mt-cell.mt-l2, .mt-grid .mt-cell.mt-l3').count() === colored, 'Meine Tafel: geübte Felder sind gefärbt (' + colored + ')');
  if (full) await shotAll(page, 'tafel_gefaerbt');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Blitzrunde im F-Profil: ohne Zeitgrenze, Auswahl aus vier');
  await start(page, '?embed=1&profil=F&modus=blitz&stufe=1&seed=1');
  t = await task(page); d = t.data;
  eq([await page.locator('.choice').count(), await page.locator('.numpad').count()], [4, 0], 'Auswahl aus vier Ergebnissen statt Ziffernblock');
  if (full) await shotAll(page, 'blitz_F');
  await t0(page, 'blitz', 20000);
  await page.locator('.choice', { hasText: new RegExp('^' + d.p + '$') }).click();
  eq([await bubble(page), await card(page, 'm:' + d.r + ':' + d.c)], [`Richtig. ${d.r} · ${d.c} = ${d.p}.`, 2], 'F-Profil: keine Zeitwertung, richtige Antwort rückt die Karte vor');

  section('3 Reihe üben');
  await start(page, '?embed=1&profil=S&modus=reihe&stufe=3&seed=1');
  t = await task(page);
  ok([4, 8].includes(t.data.r) || [4, 8].includes(t.data.c), 'Stufe 3: Aufgaben der Reihen mit 4 und 8');
  await type(page, t.solution);
  ok((await bubble(page)).includes(`${t.data.r} · ${t.data.c} = ${t.data.p}`), 'Lob: ' + await bubble(page));

  section('4 Umkehraufgaben');
  t = await seek(page, '?embed=1&profil=S&modus=umkehr&stufe=5', x => x.kind === 'geteilt' && x.data.r !== x.data.c);
  d = t.data;
  eq(await page.locator('.c3-term').textContent(), `${d.p} : ${d.c} = ?`, 'Geteiltaufgabe');
  if (full) await shotAll(page, 'umkehr');
  await type(page, d.c);
  eq(await errs(page), ['UMKEHR_FALSCH'], 'Zahl aus der Aufgabe genannt → UMKEHR_FALSCH');
  await type(page, d.r);
  eq([await bubble(page), await card(page, 'd:' + d.r + ':' + d.c)], [`Richtig. ${d.r} · ${d.c} = ${d.p}, also ${d.p} : ${d.c} = ${d.r}.`, 1], 'Lob mit Malaufgabe, eigene Karte für Geteilt');
  t = await seek(page, '?embed=1&profil=S&modus=umkehr&stufe=5', x => x.kind === 'luecke');
  eq(await page.locator('.c3-term').textContent(), `? · ${t.data.c} = ${t.data.p}`, 'Lückenaufgabe');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Lücke gefüllt');
  await start(page, '?embed=1&profil=S&modus=umkehr&stufe=6&seed=1');
  ok((await page.locator('.c3-term').textContent()).includes(' : '), 'Stufe 6: nur Geteilt');

  section('5 Tafel-Puzzle');
  t = await seek(page, '?embed=1&profil=S&modus=puzzle&stufe=5', x => x.data.cells.length === 2 && x.data.r <= 9 && x.data.c <= 9);
  d = t.data;
  eq([await page.locator('.c3-card').textContent(), await cell(page, d.cells[0]).textContent()], [String(d.p), ''], 'Ergebniskarte, die passenden Felder sind leer');
  ok(await page.locator('.c3-mat .mt-cell:not(.is-blank)').count() === d.shown.length, 'Kernaufgaben geben Halt');
  if (full) await shotAll(page, 'puzzle');
  await cell(page, d.r + ':' + (d.c + 1)).click(); await done(page);
  eq([await errs(page), await bubble(page)], [['REIHE_VERWECHSELT'], AGAIN], 'ein Feld daneben → REIHE_VERWECHSELT');
  await cell(page, d.c + ':' + d.r).click(); await done(page);
  ok((await bubble(page)).startsWith(`Richtig. ${d.c} · ${d.r} = ${d.p}. Das Ergebnis steht auch bei ${d.r} · ${d.c}`), 'Tauschfeld zählt auch: ' + await bubble(page));
  eq([await cell(page, d.cells[0]).textContent(), await cell(page, d.cells[1]).textContent()], [String(d.p), String(d.p)], 'beide Felder zeigen jetzt das Ergebnis');
  if (full) await shotAll(page, 'puzzle_richtig');

  section('8 Zahlen-Detektiv');
  t = await seek(page, '?embed=1&profil=S&modus=detektiv&stufe=5', x => x.data.cells.length === 4);
  d = t.data;
  eq(await page.locator('.c3-mat .mt-cell.is-blank').count(), 100, 'leere Tafel mit Kopfzeile und Kopfspalte');
  for (const k of d.cells.slice(0, 2)) await cell(page, k).click();
  if (full) await shotAll(page, 'detektiv');
  await done(page);
  eq(await bubble(page), AGAIN, 'noch nicht alle Aufgaben gefunden');
  for (const k of d.cells.slice(2)) await cell(page, k).click();
  await done(page);
  ok((await bubble(page)).startsWith(`Richtig. ${d.p} steht bei`), 'alle vier Felder: ' + await bubble(page));
  if (full) await shotAll(page, 'detektiv_richtig');

  section('9 Tafel-Muster');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=5&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'gerade') {
      for (const v of t.solution) await page.locator('.chip-num', { hasText: new RegExp('^' + v + '$') }).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'finde alle: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'b').label }).click();
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'a').label }).click();
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['gerade', 'halb', 'quer', 'ungerade', 'warum'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('6 Bingo (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=bingo&stufe=5');
  let b = await page.evaluate(() => LA.app.bingo);
  eq([b.cards.map(c => c.nums.length), b.cards.map(c => new Set(c.nums).size), await page.locator('.c3-bcell').count()], [[9, 9], [9, 9], 18], 'zwei Karten mit je neun verschiedenen Ergebnissen');
  if (full) await shotAll(page, 'bingo_start');
  let calls = 0;
  for (; calls < 40; calls++) {
    await page.locator('.c3-btop .btn').click();
    b = await page.evaluate(() => LA.app.bingo);
    if (!b.current) break;
    const p = b.current[0] * b.current[1];
    if (calls === 0) { const wrongIdx = b.cards[0].nums.findIndex(x => x !== p); await page.locator('.c3-bcard').nth(0).locator('.c3-bcell').nth(wrongIdx).click(); eq((await page.evaluate(() => LA.app.bingo)).cards[0].hit.filter(Boolean).length, 0, 'falsches Feld lässt sich nicht markieren'); }
    for (const ci of [0, 1]) { const i = b.cards[ci].nums.indexOf(p); if (i >= 0 && !(await page.evaluate(() => LA.app.bingo.won))) await page.locator('.c3-bcard').nth(ci).locator('.c3-bcell').nth(i).click(); }
    if (calls === 3 && full) await shotAll(page, 'bingo_spiel');
    if (await page.evaluate(() => LA.app.bingo.won)) break;
  }
  b = await page.evaluate(() => LA.app.bingo);
  ok(b.won >= 1 && /^Bingo! Kind [12] hat drei in einer Reihe\.$/.test(await page.locator('.c3-btop .prompt').textContent()), 'Bingo nach ' + (calls + 1) + ' Aufgaben');
  if (full) await shotAll(page, 'bingo_gewonnen');
  await page.locator('.c3-btop .btn').click();
  eq((await page.evaluate(() => LA.app.bingo)).won, 0, 'neue Karten');

  section('7 Einmaleins-Rennen: nur freigeschaltet');
  await page.goto(URL0 + '?embed=1&profil=S&modus=rennen&stufe=5');
  eq([await page.locator('.c3-race .prompt').textContent(), await page.locator('.c3-ropt').count()], ['Das Einmaleins-Rennen ist noch nicht freigeschaltet. Frag deine Lehrerin oder deinen Lehrer.', 0], 'ohne Freischaltung kein Rennen');
  if (full) await shotAll(page, 'rennen_gesperrt');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('W-C3: Zehnereinmaleins und Stufenzahlen (eigene Kartei), Zehner-Tafel');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Zehnereinmaleins-Blitz' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  if (full) await shotAll(page, 'zehner');
  await type(page, t.solution * 10);
  eq(await errs(page), ['NULLEN_FALSCH'], 'eine Null zu viel → NULLEN_FALSCH');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig'), 'Zehnereinmaleins richtig');
  const cards = await page.evaluate(() => Object.keys(LA.shell.session.pdata.leitner.cards));
  ok(cards.length === 1 && cards[0].startsWith('z:'), 'eigene Karte im Kasten Zehnereinmaleins: ' + cards.join(', '));
  await page.goto(URL0 + '?embed=1&profil=S&modus=zehnertafel&stufe=7');
  eq(await page.locator('.c3-zcell').count(), 64, 'Zehner-Tafel: 64 Felder (2 · 20 bis 9 · 90)');
  if (full) await shotAll(page, 'zehnertafel');
  await page.goto(URL0 + '?embed=1&profil=S&modus=stufen&stufe=8&seed=2');
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig'), 'Stufenzahlen richtig: ' + await bubble(page));
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();

  section('Sammeltafel über Sitzungen, Lehrkraftbereich, Einstellungen');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Tägliche Blitzrunde' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await type(page, t.data.r * (t.data.c + 1));
  await auto(page); await finishRound(page);
  await page.locator('.result-actions .btn', { hasText: 'Andere Übung' }).click();
  await page.reload();
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Meine Tafel' }).click(); await page.locator('.btn-go').click();
  const kept = await page.evaluate(() => LA.app.board.colored);
  ok(kept >= 10 && await page.locator('.mt-grid .mt-cell.mt-l1, .mt-grid .mt-cell.mt-l2, .mt-grid .mt-cell.mt-l3').count() === kept, 'nach Neuladen: die Sammeltafel ist erhalten (' + kept + ' Felder)');
  const firstKey = await page.locator('.mt-grid .mt-cell.mt-l1, .mt-grid .mt-cell.mt-l2').first().getAttribute('data-k');
  await page.locator('.mt-cell[data-k="' + firstKey + '"]').click();
  ok(/^Fach [1-5] von 5\.$/.test(await page.locator('.c3-info').textContent()) && await page.locator('.c3-side .df-dot.is-in').count() > 0, 'Antippen zeigt Fach und Punktefeld');
  if (full) await shotAll(page, 'tafel_feld');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Leitner-Kartei') && body.includes('Fach 1') && body.includes('Fach 5 (sicher)') && body.includes('zurück in Fach 1'), 'Lehrkraftbereich erklärt die Kartei und zeigt die Fächer');
  ok((await page.locator('.t-table tbody').first().textContent()).length > 0 && body.includes('Ergebnis aus der Nachbarreihe'), 'Fehlertyp REIHE_VERWECHSELT mit Beispiel');
  if (full) await shotAll(page, 'lehrkraft_kartei');
  await tab(page, 'Einstellungen');
  ok(await page.locator('.t-num', { hasText: 'Blitz-Zeit' }).locator('input').inputValue() === '4' && !(await page.locator('.t-check', { hasText: 'Zeitgrenze auch im F-Profil' }).locator('input').isChecked()), 'Voreinstellung: 4 Sekunden, im F-Profil keine Zeitgrenze');
  await page.locator('.t-check', { hasText: 'Einmaleins-Rennen freischalten' }).locator('input').check();
  if (full) await shotAll(page, 'lehrkraft_einstellungen');
  await closeTeacher(page);
  await page.goto(URL0 + '?embed=1&profil=S&modus=rennen&stufe=5');
  await page.locator('.c3-rmid .btn').click();
  let r = await page.evaluate(() => LA.app.race);
  eq([await page.locator('.c3-ropt').count(), await page.locator('.c3-rmid .c3-term').textContent()], [8, `${r.task.r} · ${r.task.c}`], 'freigeschaltet: beide Kinder sehen dieselbe Aufgabe mit vier Antworten');
  if (full) await shotAll(page, 'rennen');
  await page.locator('.c3-rside').nth(1).locator('.c3-ropt', { hasText: new RegExp('^' + r.task.opts.find(x => x !== r.task.p) + '$') }).click();
  eq((await page.evaluate(() => LA.app.race)).scores, [0, 0], 'falsche Antwort: kein Punkt, kein Abzug');
  for (let i = 0; i < 5; i++) { r = await page.evaluate(() => LA.app.race); await page.locator('.c3-rside').nth(0).locator('.c3-ropt', { hasText: new RegExp('^' + r.task.p + '$') }).click(); }
  eq([(await page.evaluate(() => LA.app.race)).scores, await page.locator('.c3-rmid .prompt').textContent()], [[5, 0], 'Kind 1 hat 5 Punkte. Ihr habt beide schnell gerechnet.'], 'fünf Punkte beenden das Rennen, ohne Verlierer-Meldung');
  if (full) await shotAll(page, 'rennen_ziel');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('c3_einmaleins', run).catch(e => { console.error(e); process.exit(1); });
