/* E2E-Test für B2 Aufgaben-Werkstatt: node tests/e2e_b2_aufgabenwerkstatt.js [--shots] [--webkit]
   Prüft Verdoppeln/Halbieren am Feld, Helferaufgaben, Analogie-Leiter, 1+1-Tafel, Tafel-Muster, Leuchttürme, Nachbar-Memory,
   Ableitungsnetz, Lehrkraftbereich und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'b2_aufgabenwerkstatt.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.b2-ladder', '.slots'], ['.b2-field', '.b2-tools'], ['.b2-cards', '.b2-term'], ['.b2-mtop', '.b2-mgrid'], ['.pt', '.b2-term'], ['.b2-base', '.b2-ladder']);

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
const cell = (page, k) => page.locator('.b2-mat .pt-cell[data-k="' + k + '"]');
const field = page => page.evaluate(() => LA.app.field);
const press = async (page, label, times) => { for (let i = 0; i < times; i++) await page.locator('.b2-btn', { hasText: label }).click(); };
const AGAIN = 'Schau noch einmal genau hin.';

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Verdoppeln und Halbieren', 'Welche Aufgabe hilft?', 'Kleine Aufgabe hilft', '1+1-Tafel füllen', 'Tafel-Muster', 'Leuchtturm-Spiel', 'Nachbar-Memory'], 'Standard: 7 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Ableitungsnetz'), 'Fuchs: Ableitungsnetz');

  section('1 Verdoppeln und Halbieren am Feld');
  t = await seek(page, '?embed=1&profil=S&modus=doppel&stufe=2', x => x.kind === 'doppel');
  d = t.data;
  await press(page, 'Dazu', d.k);
  eq([(await field(page)).top, await page.locator('.b2-top .b2-tok').count(), await page.locator('.b2-bottom .b2-tok').count(), await page.locator('.b2-info').textContent()], [d.k, d.k, d.k, `oben ${d.n} · unten ${d.n}`], 'obere Reihe gelegt, untere spiegelt sich');
  if (full) await shotAll(page, 'doppel');
  await press(page, 'Weg', 1); eq((await field(page)).top, d.k - 1, 'Plättchen weg');
  await type(page, d.n + 1);
  eq([await errs(page), await bubble(page)], [['DOPPEL_FALSCH'], AGAIN], 'nur 1 dazu → DOPPEL_FALSCH');
  await type(page, d.n + 1);
  eq([await bubble(page), (await field(page)).top], [t.hints[0], d.k], 'Hilfe 1 legt die Reihe');
  await type(page, 2 * d.n);
  eq(await bubble(page), `Richtig. Das Doppelte von ${d.n} ist ${2 * d.n}.`, 'Lob');
  if (full) await shotAll(page, 'doppel_richtig');
  t = await seek(page, '?embed=1&profil=S&modus=doppel&stufe=2', x => x.kind === 'halb');
  d = t.data;
  eq(await page.locator('.b2-tok').count(), d.n, 'Halbieren: ' + d.n + ' Plättchen');
  await press(page, 'Linie nach rechts', d.n / 2 + 1); await press(page, 'Linie nach links', 1);
  eq([(await field(page)).cut, await page.locator('.b2-info').textContent(), await page.locator('.b2-cut').count()], [d.n / 2, `links ${d.n / 2} · rechts ${d.n / 2}`, 1], 'Teilungslinie in der Mitte');
  if (full) await shotAll(page, 'halb');
  await type(page, 2 * d.n);
  eq(await errs(page), ['DOPPEL_FALSCH'], 'Doppeltes statt Hälfte → DOPPEL_FALSCH');
  await type(page, d.n / 2);
  t = await seek(page, '?embed=1&profil=S&modus=doppel&stufe=2', x => x.kind === 'gerecht' && x.data.n % 2 === 1);
  d = t.data;
  await press(page, 'Linie nach rechts', (d.n - 1) / 2);
  eq(await page.locator('.b2-info').textContent(), `links ${(d.n - 1) / 2} · rechts ${(d.n + 1) / 2}`, 'ungerade Zahl: Seiten werden nicht gleich');
  if (full) await shotAll(page, 'gerecht');
  await page.locator('.choice', { hasText: 'Ja' }).click();
  eq(await errs(page), ['HALB_UNGERADE'], 'ungerade Zahl „gerecht“ halbiert → HALB_UNGERADE');
  await page.locator('.choice', { hasText: 'Nein' }).click();
  eq(await bubble(page), `Richtig. ${d.n} ist ungerade. Eins bleibt übrig.`, 'geht nicht gerecht');
  await start(page, '?embed=1&profil=S&modus=doppel&stufe=3&seed=2');
  t = await task(page);
  ok(t.data.n % 10 === 0 && t.kind !== 'gerecht', 'Stufe 3: Zehnerzahlen');
  if (t.kind === 'doppel') await press(page, 'Dazu', t.data.k);
  ok((await page.locator('.b2-tok').first().textContent()) === '10', 'Plättchen stehen für Zehner');
  if (full) await shotAll(page, 'doppel_zehner');
  await start(page, '?embed=1&profil=F&modus=doppel&stufe=2&seed=1&runde=20');
  const kindsF = await page.evaluate(() => { const r = LA.rng.mulberry32(9), s = new Set(); for (let i = 0; i < 300; i++) s.add(LA.app.modes.doppel.generate(2, 'F', r).kind); return [...s].sort(); });
  eq(kindsF, ['doppel', 'halb'], 'F-Profil: keine ungeraden Zahlen');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Welche Aufgabe hilft?');
  t = await seek(page, '?embed=1&profil=S&modus=helfer&stufe=2', x => x.data.goodIdx.length === 1);
  d = t.data;
  const gi = d.goodIdx[0], bi = [0, 1, 2].find(i => i !== gi), hs = d.cards[gi][0] + d.cards[gi][1];
  eq([await page.locator('.b2-card').count(), await page.locator('.b2-term').textContent()], [3, `${d.a} + ${d.b} = ?`], 'drei Helferkarten und die Zielaufgabe');
  if (full) await shotAll(page, 'helfer');
  await type(page, d.r);
  eq(await bubble(page), AGAIN, 'ohne gewählte Helferaufgabe noch nicht fertig');
  await page.locator('.b2-card').nth(bi).click();
  await type(page, d.r);
  eq(await bubble(page), t.hints[0], 'falsche Helferkarte → Hilfe 1');
  await page.locator('.b2-card').nth(gi).click();
  eq(await page.locator('.b2-card.is-sel').count(), 1, 'nur eine Karte gewählt');
  if (full) await shotAll(page, 'helfer_gewaehlt');
  await type(page, d.r);
  eq(await bubble(page), `Richtig. ${d.cards[gi][0]} + ${d.cards[gi][1]} = ${hs}, und 1 ${d.r > hs ? 'mehr' : 'weniger'} sind ${d.r}.`, 'Lob nennt den Weg über die Helferaufgabe');
  t = await seek(page, '?embed=1&profil=S&modus=helfer&stufe=2', x => true);
  d = t.data;
  await page.locator('.b2-card').nth(d.goodIdx[0]).click();
  await type(page, 2 * (d.cards[d.goodIdx[0]][0] + d.cards[d.goodIdx[0]][1]) - d.r);
  eq(await errs(page), ['NACHBAR_RICHTUNG'], 'in die falsche Richtung gerechnet → NACHBAR_RICHTUNG');

  section('3 Kleine Aufgabe hilft');
  t = await seek(page, '?embed=1&profil=S&modus=leiter&stufe=3', x => x.data.op === '+' && x.data.rows.length === 2);
  d = t.data;
  eq([await page.locator('.b2-base .b2-term').textContent(), await page.locator('.slot').count(), await page.locator('.slot-row').first().textContent()], [`${d.base[0]} + ${d.base[1]} = ${d.base[2]}`, 2, `${d.rows[0][0]}+${d.rows[0][1]}=`], 'kleine Aufgabe und zwei große Aufgaben');
  if (full) await shotAll(page, 'leiter');
  await fill(page, [d.rows[0][2], d.base[2]]);
  eq([await errs(page), await bubble(page)], [['ANALOGIE_NICHT'], AGAIN], '30 + 40 = 7 → ANALOGIE_NICHT');
  await fill(page, [d.rows[0][2], d.rows[1][2]]);
  ok((await bubble(page)).startsWith(`Richtig. Aus ${d.base[0]} + ${d.base[1]} = ${d.base[2]} wird`), 'Lob: ' + await bubble(page));
  if (full) await shotAll(page, 'leiter_richtig');
  t = await seek(page, '?embed=1&profil=S&modus=leiter&stufe=2', x => x.data.op === '−');
  eq([t.data.rows.length, await page.locator('.slot-row').first().textContent()], [1, `${t.data.rows[0][0]}−${t.data.rows[0][1]}=`], 'Stufe 2: Minus-Analogie im zweiten Zehner');
  await fill(page, [t.data.rows[0][2]]);
  ok((await bubble(page)).startsWith('Richtig.'), 'Minus richtig');

  await start(page, '?embed=1&profil=S&modus=leiter&stufe=3&seed=6');
  t = await task(page);
  const bad = t.solution.flat().map(() => 1);
  await fill(page, bad); await fill(page, bad); await fill(page, bad);
  eq([await bubble(page), await page.locator('.slot').allTextContents()], [t.hints[1], t.solution.flat().map(String)], 'Hilfe 2 trägt die Ergebnisse ein');
  await start(page, '?embed=1&profil=Fuchs&modus=leiter&stufe=3&seed=4');
  eq(await page.locator('.slot').count(), (await task(page)).data.rows.length, 'Fuchs: bis zu drei große Aufgaben');
  if (full) await shotAll(page, 'leiter_fuchs');

  section('4 1+1-Tafel füllen');
  await start(page, '?embed=1&profil=S&modus=tafel&stufe=1&seed=3');
  t = await task(page); d = t.data;
  eq([await page.locator('.pt-cell').count(), await page.locator('.pt-cell.is-blank').count(), await page.locator('.pt-doppel').count(), await page.locator('.b2-zone .b2-term').textContent()], [121, 121, 11, `${d.a} + ${d.b}`], 'leere Tafel 0 bis 10, Kernaufgaben farbig');
  const sz = await page.evaluate(() => document.querySelector('.pt-cell').getBoundingClientRect().width);
  ok(sz >= 44, 'Felder groß genug zum Antippen (' + sz.toFixed(0) + ' px)');
  if (full) await shotAll(page, 'tafel');
  await cell(page, d.b + ':' + (d.a === d.b ? d.a + 1 : d.a)).click(); await done(page);
  eq(await bubble(page), AGAIN, 'falscher Platz');
  await cell(page, d.a + ':' + d.b).click(); await done(page);
  eq([await bubble(page), await cell(page, d.a + ':' + d.b).textContent()], [`Richtig. ${d.a} + ${d.b} = ${d.s}.`, String(d.s)], 'richtiger Platz zeigt das Ergebnis');
  if (full) await shotAll(page, 'tafel_richtig');
  await start(page, '?embed=1&profil=S&modus=tafel&stufe=2&seed=3');
  t = await task(page);
  eq(await page.locator('.pt-cell:not(.is-blank)').count(), t.data.shown.length, 'Stufe 2: Kernaufgaben stehen schon in der Tafel');
  if (full) await shotAll(page, 'tafel_stufe2');
  await done(page); await done(page);
  eq(await bubble(page), t.hints[0], 'Hilfe 1');
  ok(await page.locator('.pt-cell.is-hl').count() === 11, 'Hilfe 1 hebt die Zeile hervor');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('5 Tafel-Muster');
  t = await seek(page, '?embed=1&profil=S&modus=muster&stufe=2', x => x.kind === 'ergebnis' && x.data.cells.length >= 5);
  d = t.data;
  for (const k of d.cells.slice(0, -1)) await cell(page, k).click();
  if (full) await shotAll(page, 'muster');
  await done(page);
  eq(await bubble(page), AGAIN, 'noch nicht alle gefärbt');
  await cell(page, d.cells[d.cells.length - 1]).click(); await done(page);
  eq([await bubble(page), await cell(page, d.cells[0]).textContent()], [`Richtig. Alle Aufgaben mit ${d.vars.k} liegen auf einer schrägen Linie.`, String(d.vars.k)], 'Muster benannt, Ergebnisse erscheinen');
  if (full) await shotAll(page, 'muster_richtig');
  await start(page, '?embed=1&profil=S&modus=muster&stufe=1&seed=1');
  eq(await page.locator('.pt-cell').count(), 36, 'Stufe 1: kleine Tafel 0 bis 5');
  if (full) await shotAll(page, 'muster_stufe1');

  section('6 Leuchtturm-Spiel');
  await start(page, '?embed=1&profil=S&modus=leuchtturm&stufe=1&seed=2');
  t = await task(page); d = t.data;
  eq(await page.locator('.b2-light').count(), 6, 'sechs Aufgabenkarten');
  const wrongI = [0, 1, 2, 3, 4, 5].find(i => !t.solution.includes(i));
  await page.locator('.b2-light').nth(t.solution[0]).click(); await page.locator('.b2-light').nth(wrongI).click();
  if (full) await shotAll(page, 'leuchtturm');
  await done(page);
  eq(await bubble(page), AGAIN, 'falsche Karte angeleuchtet');
  await page.locator('.b2-light').nth(wrongI).click();
  for (const i of t.solution.slice(1)) await page.locator('.b2-light').nth(i).click();
  await done(page);
  ok((await bubble(page)).startsWith('Richtig. Zur 10 führen: '), 'Lob: ' + await bubble(page));
  if (full) await shotAll(page, 'leuchtturm_richtig');
  await start(page, '?embed=1&profil=S&modus=leuchtturm&stufe=3&seed=2');
  ok((await page.locator('.prompt').first().textContent()).includes('zur 100'), 'Stufe 3: Zehnerzahlen zur 100');
  if (full) await shotAll(page, 'leuchtturm_100');

  section('8 Ableitungsnetz (Fuchs)');
  await start(page, '?embed=1&profil=Fuchs&modus=netz&stufe=2&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'netz_' + t.kind);
    if (t.kind === 'finde') {
      for (const i of t.solution) await page.locator('.b2-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig. Aus '), 'finde alle: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'c').label }).click();
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'a').label }).click();
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['diag', 'finde', 'warum', 'weg', 'zahl'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('7 Nachbar-Memory (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=memory&stufe=2');
  let m = await page.evaluate(() => LA.app.memory);
  eq([m.cards.length, await page.locator('.b2-mcard').count(), m.turn, m.pts], [12, 12, 0, [0, 0]], 'zwölf verdeckte Karten, Kind 1 beginnt');
  if (full) await shotAll(page, 'memory_start');
  const pair = (a, b) => (a[0] === b[0] && Math.abs(a[1] - b[1]) === 1) || (a[1] === b[1] && Math.abs(a[0] - b[0]) === 1);
  const partner = i => m.cards.findIndex((c, j) => j !== i && pair(c.t, m.cards[i].t));
  // kein Paar: Karten drehen sich zurück, das andere Kind ist dran
  const other = m.cards.findIndex((c, j) => j !== 0 && j !== partner(0));
  await page.locator('.b2-mcard').nth(0).click(); await page.locator('.b2-mcard').nth(other).click();
  eq([(await page.evaluate(() => LA.app.memory)).turn, await page.locator('.b2-mtop .prompt').textContent()], [1, 'Kein Paar. Kind 2 ist dran.'], 'kein Paar: Wechsel');
  if (full) await shotAll(page, 'memory_keinpaar');
  await page.waitForFunction(() => LA.app.memory.cards.every(c => !c.open));
  await page.locator('.b2-mcard').nth(0).click(); await page.locator('.b2-mcard').nth(partner(0)).click();
  m = await page.evaluate(() => LA.app.memory);
  ok(m.pts[1] === 1 && m.turn === 1 && (await page.locator('.b2-mtop .prompt').textContent()).startsWith('Ein Paar!'), 'Paar: Punkt und noch einmal');
  if (full) await shotAll(page, 'memory_paar');
  for (let i = 0; i < 12; i++) { m = await page.evaluate(() => LA.app.memory); if (m.cards[i].done) continue; await page.locator('.b2-mcard').nth(i).click(); await page.locator('.b2-mcard').nth(partner(i)).click(); }
  m = await page.evaluate(() => LA.app.memory);
  eq([m.over, m.pts, await page.locator('.b2-mtop .prompt').textContent()], [true, [0, 6], 'Alle Paare gefunden. Kind 1: 0 · Kind 2: 6.'], 'alle sechs Paare gefunden');
  if (full) await shotAll(page, 'memory_ende');
  await page.locator('.b2-mtop .btn').click();
  eq((await page.evaluate(() => LA.app.memory)).pts, [0, 0], 'neues Spiel');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Verdoppeln und Halbieren' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await type(page, t.kind === 'doppel' ? t.data.n : 2 * t.data.n);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Verdoppeln und Halbieren') && body.includes('Verdoppeln oder Halbieren nicht sicher'), 'Auswertung mit Kompetenz und Fehlertyp DOPPEL_FALSCH');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('b2_aufgabenwerkstatt', run).catch(e => { console.error(e); process.exit(1); });
