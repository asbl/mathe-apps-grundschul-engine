/* E2E-Test für F6 Lage, Wege und Muster: node tests/e2e_f6_lage_wege_muster.js [--shots] [--webkit]
   Prüft Lagewörter (links/rechts aus Sicht des Kindes), Legen nach Anweisung, Wege lesen und programmieren, kürzeste Wege,
   Muster fortsetzen und Fehler finden, wachsende Muster, Schatzsuche, Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'f6_lage_wege_muster.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.f6-code', '.gp'], ['.gp', '.f6-strip'], ['.f6-strip', '.f6-keys'], ['.f6-band', '.f6-pal'], ['.f6-stages', '.f6-table'], ['.f6-story', '.gp'], ['.f6-left', '.f6-right'], ['.gp', '.f6-cards'], ['.f6-story', '.f6-table']);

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
const cellEl = (page, c, scope) => page.locator((scope || '.f6-mat') + ` [data-c="${c[0]},${c[1]}"]`);
const nm = c => 'ABCDEF'[c[0]] + (c[1] + 1);
const LBL = { r: 'ein Feld nach rechts', l: 'ein Feld nach links', u: 'ein Feld nach oben', d: 'ein Feld nach unten' };
const key = (page, c) => page.locator(`.f6-key[aria-label="${LBL[c]}"]`).click();
const los = async page => { await page.locator('.entry .btn-go:visible').click(); await page.waitForFunction(() => !LA.app.busy); };
const fig = page => page.evaluate(() => LA.GridPlan.last.getValue().fig);

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Wo liegt …?', 'Lege nach Anweisung', 'Wegbeschreibung lesen', 'Weg programmieren', 'Kürzester Weg', 'Muster fortsetzen, Fehler finden', 'Wachsende Muster', 'Schatzsuche'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Wege-Fuchs'), 'Fuchs: Wege-Fuchs');

  section('1 Wo liegt …? · 2 Lege nach Anweisung (Sicht des Kindes)');
  t = await seek(page, '?embed=1&profil=S&modus=wo&stufe=1', x => x.data.kind === 'was' && x.data.r === 'links');
  d = t.data;
  const ref = d.items[0], leftIt = d.items.find(i => i.rel === 'links'), rightIt = d.items.find(i => i.rel === 'rechts');
  const bx = async it => (await cellEl(page, [it.x, it.y]).boundingBox()).x;
  ok(await bx(leftIt) < await bx(ref) && await bx(ref) < await bx(rightIt), '„links“ liegt auf der linken Bildschirmseite, „rechts“ auf der rechten');
  if (full) await shotAll(page, 'wo');
  await choose(page, t, rightIt.name);
  eq([await errs(page), await bubble(page)], [['LINKS_RECHTS'], AGAIN], 'rechten Gegenstand gewählt → LINKS_RECHTS');
  await choose(page, t, t.solution);
  eq(await bubble(page), `Richtig. ${d.vars.A} liegt links neben ${d.vars.dem}.`, 'Lage erkannt');
  t = await seek(page, '?embed=1&profil=S&modus=wo&stufe=1', x => x.data.kind === 'wo' && x.data.r === 'ueber');
  await choose(page, t, 'ueber');
  ok((await bubble(page)).includes(' liegt über '), 'über: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=lege&stufe=1', x => x.data.r === 'rechts' && x.data.mirror);
  d = t.data;
  if (full) await shotAll(page, 'lege');
  await cellEl(page, d.mirror).click();
  eq(await cellEl(page, d.mirror).locator('.gp-token').textContent(), d.token.name, 'Gegenstand liegt im angetippten Feld');
  await done(page);
  eq([await errs(page), await bubble(page)], [['LINKS_RECHTS'], AGAIN], 'links statt rechts gelegt → LINKS_RECHTS');
  await cellEl(page, t.solution).click();
  ok((await cellEl(page, t.solution).boundingBox()).x > (await cellEl(page, [d.items[0].x, d.items[0].y]).boundingBox()).x, 'das richtige Feld liegt rechts vom Bezugsgegenstand');
  if (full) await shotAll(page, 'lege_gelegt');
  await done(page);
  eq(await bubble(page), `Richtig. ${d.vars.A} liegt rechts neben ${d.vars.dem}.`, 'nach Anweisung gelegt');

  section('3 Wegbeschreibung lesen');
  t = await seek(page, '?embed=1&profil=S&modus=ziel&stufe=2', x => x.data.mirror);
  d = t.data;
  eq([await page.locator('.f6-code .f6-arrow').count(), await fig(page), await page.locator('.gp-lab').count()], [d.code.length, d.start, 12], 'Pfeilkarten, Figur am Start, Feldnamen A–F und 1–6');
  if (full) await shotAll(page, 'ziel');
  await cellEl(page, d.mirror).click(); await done(page);
  eq([await errs(page), await bubble(page)], [['LINKS_RECHTS'], AGAIN], 'Pfeile spiegelverkehrt gelesen → LINKS_RECHTS');
  await cellEl(page, t.solution).click(); await done(page);
  eq(await bubble(page), `Richtig. Die Figur kommt im Feld ${nm(t.solution)} an.`, 'Ziel gefunden');
  t = await seek(page, '?embed=1&profil=S&modus=ziel&stufe=1', x => x.data.code.length >= 3);
  d = t.data;
  const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(q => [t.solution[0] + q[0], t.solution[1] + q[1]]).find(c => c[0] >= 0 && c[1] >= 0 && c[0] < d.w && c[1] < d.h && !(c[0] === d.start[0] && c[1] === d.start[1]) && !(d.mirror && c[0] === d.mirror[0] && c[1] === d.mirror[1]));
  await cellEl(page, near).click(); await done(page);
  eq(await errs(page), ['EIN_FELD_DANEBEN'], 'Nachbarfeld → EIN_FELD_DANEBEN');
  await cellEl(page, near).click(); await cellEl(page, near).click(); await done(page); await cellEl(page, near).click(); await done(page);
  await page.waitForFunction(s => { const v = LA.GridPlan.last.getValue(); return v.sel && v.sel[0] === s[0] && v.sel[1] === s[1]; }, t.solution);
  eq(await fig(page), t.solution, 'Hilfe 2 lässt die Figur den Weg laufen');
  if (full) await shotAll(page, 'ziel_hilfe');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('4 Weg programmieren · 5 Kürzester Weg');
  t = await seek(page, '?embed=1&profil=S&modus=programmieren&stufe=3', x => x.data.detour && x.data.dist <= 8);
  d = t.data;
  eq([await page.locator('.gp-cell.is-block').count(), await page.locator('.gp-cell.is-goal').count(), await page.locator('.entry .btn-go').textContent()], [d.blocks.length, 1, 'Los'], 'Hindernisse, Ziel und Knopf „Los“');
  if (full) await shotAll(page, 'programmieren');
  for (const c of d.route.slice(0, -1)) await key(page, c);
  eq(await page.evaluate(() => LA.app.code.length), d.dist - 1, 'Pfeile in der Leiste');
  await page.locator('.f6-del').click(); await key(page, d.route[d.dist - 2]);
  if (full) await shotAll(page, 'programmieren_leiste');
  await los(page);
  eq([await errs(page), await bubble(page), (await fig(page)).join()], [['EIN_FELD_DANEBEN'], AGAIN, await page.evaluate(([dd]) => LA.GridPlan.walk(dd, dd.start, dd.route.slice(0, -1)).end.join(), [d])], 'ein Schritt fehlt: Figur läuft und bleibt ein Feld vor dem Ziel → EIN_FELD_DANEBEN');
  await key(page, d.route[d.dist - 1]);
  eq(await fig(page), d.start, 'beim Weiterbauen steht die Figur wieder am Start');
  await los(page);
  eq([await bubble(page), await fig(page)], [`Richtig. Die Figur ist nach ${d.dist} Schritten im Ziel.`, d.goal], 'Weg führt um die Hindernisse ins Ziel');
  if (full) await shotAll(page, 'programmieren_ziel');
  t = await seek(page, '?embed=1&profil=S&modus=programmieren&stufe=3', x => x.data.blocks.some(b => Math.abs(b[0] - x.data.start[0]) + Math.abs(b[1] - x.data.start[1]) === 1));
  d = t.data;
  const hitDir = 'rlud'.split('').find(c => { const q = { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] }[c]; return d.blocks.some(b => b[0] === d.start[0] + q[0] && b[1] === d.start[1] + q[1]); });
  await key(page, hitDir); await los(page);
  eq([await bubble(page), await page.locator('.gp-fig.is-bump').count(), await fig(page)], [AGAIN, 1, d.start], 'gegen ein Hindernis: Figur bleibt stehen');
  t = await seek(page, '?embed=1&profil=S&modus=kuerzester&stufe=3', x => x.data.dist <= 7);
  d = t.data;
  const back = { r: 'l', l: 'r', u: 'd', d: 'u' }, last = d.route[d.dist - 1];
  for (const c of d.route.concat([back[last], last])) await key(page, c);
  await los(page);
  eq([await bubble(page), await fig(page)], [AGAIN, d.goal], 'im Ziel, aber mit Umweg: gilt beim kürzesten Weg nicht');
  await los(page);
  eq(await bubble(page), `Der kürzeste Weg hat ${d.dist} Schritte.`, 'Hilfe 1 nennt die Schrittzahl');
  await page.locator('.f6-del').click(); await page.locator('.f6-del').click();
  if (full) await shotAll(page, 'kuerzester');
  await los(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'kürzester Weg gefunden');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('6 Muster · 7 Wachsende Muster');
  t = await seek(page, '?embed=1&profil=S&modus=muster&stufe=1', x => x.data.kind === 'weiter' && x.solution.length >= 3);
  d = t.data;
  eq([await page.locator('.f6-band .f6-tok').count(), await page.locator('.f6-blank').count()], [d.shown.length + t.solution.length, t.solution.length], 'Musterband mit Lücken');
  if (full) await shotAll(page, 'muster');
  const wrongTok = d.palette.find(x => x !== t.solution[0]);
  await page.locator(`.f6-pick[data-t="${wrongTok}"]`).click();
  for (const x of t.solution.slice(1)) await page.locator(`.f6-pick[data-t="${x}"]`).click();
  await done(page);
  eq(await bubble(page), AGAIN, 'falsche Form in der ersten Lücke');
  for (let i = 0; i < t.solution.length; i++) await page.locator('.f6-del').click();
  for (const x of t.solution) await page.locator(`.f6-pick[data-t="${x}"]`).click();
  eq(await page.evaluate(() => LA.app.fill), t.solution, 'Lücken gefüllt');
  if (full) await shotAll(page, 'muster_gefuellt');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Muster fortgesetzt');
  t = await seek(page, '?embed=1&profil=S&modus=muster&stufe=2', x => x.data.kind === 'fehler');
  d = t.data;
  await page.locator('.f6-band .f6-pick').nth(d.pos - 1).click(); await done(page);
  eq([await errs(page), await bubble(page)], [['EIN_FELD_DANEBEN'], AGAIN], 'Nachbarform angetippt → EIN_FELD_DANEBEN');
  await page.locator('.f6-band .f6-pick').nth(d.pos).click();
  if (full) await shotAll(page, 'muster_fehler');
  await done(page);
  eq(await bubble(page), `Richtig. Die Form an Stelle ${d.pos + 1} war falsch.`, 'Fehler im Muster gefunden');
  t = await seek(page, '?embed=1&profil=S&modus=wachsend&stufe=3', x => x.data.type === 'kreuz' && x.data.k === 10);
  d = t.data;
  eq([await page.locator('.f6-stage').count(), await page.locator('.f6-stage').nth(2).locator('circle').count(), await page.locator('.f6-table td').allTextContents()], [3, 13, ['1', '2', '3', '…', '10', '5', '9', '13', '…', '?']], 'drei Stufen gezeichnet, Tabelle mit Lücke');
  if (full) await shotAll(page, 'wachsend');
  await type(page, 37);
  eq(await errs(page), ['EIN_FELD_DANEBEN'], 'eine Stufe daneben → EIN_FELD_DANEBEN');
  await type(page, 37);
  eq(await bubble(page), 'Von Stufe zu Stufe kommen immer 4 dazu.', 'Hilfe 1');
  if (full) await shotAll(page, 'wachsend_hilfe');
  await type(page, 41);
  eq(await bubble(page), 'Richtig. Stufe 10: 4 · 10 + 1 = 41.', 'Stufe 10 bestimmt');

  section('9 Wege-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind); d = t.data;
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'allewege') {
      const wrong = [0, 1, 2, 3, 4, 5].find(i => !t.solution.includes(i));
      await page.locator('.f6-card').nth(wrong).click(); await done(page); eq(await bubble(page), AGAIN, 'allewege: falsche Auswahl');
      await page.locator('.f6-card').nth(wrong).click();
      for (const i of t.solution) await page.locator('.f6-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'allewege: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'perspektive') {
      const left = d.items.find(i => i.rel === 'links');
      eq([await page.locator('.f6-seat').allTextContents(), (await page.locator('.f6-story').textContent()).startsWith('Achtung, Perspektivwechsel!')], [[d.vars.name + ' sitzt hier', 'Du sitzt hier'], true], 'perspektive: gekennzeichnet, Sitzplätze beschriftet');
      await choose(page, t, left.name); eq([(await errs(page)).slice(-1), await bubble(page)], [['LINKS_RECHTS'], AGAIN], 'perspektive: eigene Sicht genommen → LINKS_RECHTS');
      await choose(page, t, t.solution); ok((await bubble(page)).startsWith('Richtig.'), 'perspektive: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'begruende') { await choose(page, t, 'b'); eq(await bubble(page), AGAIN, 'begruende: falsche Begründung'); await choose(page, t, 'a'); ok((await bubble(page)).startsWith('Richtig begründet.'), 'begruende: ' + await bubble(page)); await confirm(page); }
    else if (t.kind === 'wege') {
      await type(page, t.solution + 1); await type(page, t.solution + 1); await type(page, t.solution + 1);
      eq(await page.locator(`.f6-mat [data-c="${d.dx},${d.dy}"] .gp-markt`).textContent(), String(t.solution), 'wege: Hilfe 2 schreibt die Anzahl der Wege in jedes Feld');
      if (full) await shotAll(page, 'forscher_wege_hilfe');
      await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['allewege', 'begruende', 'perspektive', 'streichholz', 'wege'], 'fünf Arten von Forscheraufgaben');

  section('8 Schatzsuche (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=schatz&stufe=2');
  const sz = () => page.evaluate(() => LA.app.schatz), say = () => page.locator('.f6-right .prompt').textContent(), tapF = c => cellEl(page, c, '.f6-free').click();
  await page.locator('.f6-go').click();
  eq(await say(), 'Tippe erst ein Feld an.', 'ohne Feld kein Verstecken');
  await tapF([4, 3]); await page.locator('.f6-go').click();
  let s = await sz();
  eq([s.phase, s.secret, await page.locator('.f6-free .gp-cell.is-sel').count()], ['seek', [4, 3], 0], 'Schatz in E4 versteckt, nichts mehr zu sehen');
  if (full) await shotAll(page, 'schatz');
  await tapF([0, 0]); eq(await say(), 'A1: Hier ist nichts. Frage weiter.', 'erste Frage');
  await tapF([2, 2]); eq(await say(), 'C3: wärmer.', 'näher: wärmer');
  await tapF([1, 1]); eq(await say(), 'B2: kälter.', 'weiter weg: kälter');
  await tapF([3, 2]); await tapF([4, 2]);
  eq(await say(), 'E3: wärmer.', 'noch näher');
  if (full) await shotAll(page, 'schatz_suche');
  await tapF([4, 3]);
  s = await sz();
  eq([s.phase, await say()], ['done', 'Gefunden! Der Schatz liegt in E4. Fragen: 6.'], 'Schatz gefunden');
  await page.locator('.f6-go').click();
  eq((await sz()).phase, 'hide', 'Rollen tauschen');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Wo liegt' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await choose(page, t, t.choices.find(c => c.value !== t.solution).value);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Lagebeziehungen beschreiben und herstellen'), 'Auswertung mit Kompetenz');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('f6_lage_wege_muster', run).catch(e => { console.error(e); process.exit(1); });
