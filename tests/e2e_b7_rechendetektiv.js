/* E2E-Test für B7 Rechendetektiv und Überschlag: node tests/e2e_b7_rechendetektiv.js [--shots] [--webkit]
   Prüft Stimmt das?, Fehler antippen (Zeilen und schriftlich), Warum falsch? mit Verbessern, Schnellcheck mit Zeit, Überschlag,
   Fallen stellen, Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'b7_rechendetektiv.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.b7-file', '.b7-causes'], ['.b7-task', '.b7-cards'], ['.b7-fleft', '.b7-fentry']);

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
const CAUSE = { ZEHNER: 'Zehner vergessen', UEBERTRAG: 'Übertrag vergessen', HERUM: 'Falsch herum abgezogen', STELLE: 'Stelle verschoben', NULL: 'Null vergessen', TEIL: 'Nur einen Teil gerechnet' };

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, c;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Stimmt das?', 'Fehler antippen', 'Warum falsch?', 'Überschlags-Schnellcheck', 'Überschlag rechnen', 'Fallen stellen', 'Rechner oder Kopf?'], 'Standard: 7 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=F');
  ok(!(await page.locator('.mode-title').allTextContents()).includes('Überschlags-Schnellcheck'), 'F-Profil: keine Übung mit Zeit');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Fehler-Fuchs'), 'Fuchs: Fehler-Fuchs');

  section('1 Stimmt das?');
  t = await seek(page, '?embed=1&profil=S&modus=stimmt&stufe=1', x => x.data.c.err === 'ZEHNER');
  c = t.data.c;
  eq([await page.locator('.b7-fhead').textContent(), await page.locator('.b7-line').allTextContents(), await page.locator('.b7-file .b7-task').textContent()], ['Detektivakte', c.steps, `${t.data.vars.term} = ${c.shown}`], 'Detektivakte mit Rechenweg und behauptetem Ergebnis');
  if (full) await shotAll(page, 'stimmt');
  await choose(page, t, 'ja');
  eq([await errs(page), await bubble(page)], [['F_ZEHNER'], AGAIN], 'Fehler nicht bemerkt → F_ZEHNER (Erkennungsquote je Fehlertyp)');
  await choose(page, t, 'ja'); await choose(page, t, 'ja');
  eq([await bubble(page), await page.locator('.b7-line.is-err').textContent()], [t.hints[1], c.steps[c.errStep]], 'Hilfe 2 markiert die Fehlerzeile');
  if (full) await shotAll(page, 'stimmt_hilfe');
  t = await seek(page, '?embed=1&profil=S&modus=stimmt&stufe=2', x => !x.data.c.err);
  await choose(page, t, 'nein');
  eq(await errs(page), ['F_RICHTIG'], 'richtige Rechnung für falsch gehalten → F_RICHTIG');
  await choose(page, t, 'ja');
  eq(await bubble(page), `Richtig. ${t.data.vars.term} = ${t.data.c.right}.`, 'richtige Rechnung bestätigt');

  section('2 Fehler antippen');
  t = await seek(page, '?embed=1&profil=S&modus=antippen&stufe=1', x => x.data.c.err === 'HERUM');
  c = t.data.c;
  eq(await page.locator('button.b7-line').count(), c.steps.length, 'jede Zeile lässt sich antippen');
  if (full) await shotAll(page, 'antippen');
  await page.locator('.b7-line').nth(c.errStep === 0 ? 1 : 0).click(); await done(page);
  eq([await errs(page), await bubble(page)], [['F_HERUM'], AGAIN], 'falsche Zeile → F_HERUM');
  await page.locator('.b7-line').nth(c.errStep).click();
  if (full) await shotAll(page, 'antippen_gewaehlt');
  await done(page);
  ok((await bubble(page)).startsWith(`Richtig gefunden: Zeile ${c.errStep + 1}`), 'Fehlerzeile gefunden: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=antippen&stufe=3', x => x.data.c.err === 'STELLE');
  c = t.data.c;
  eq([await page.locator('.b7-scheme .sc-row-num').count(), await page.locator('.b7-col').allTextContents(), await page.evaluate(() => LA.Scheme.last.getValue().rows[1].slice(0, 1))], [2, ['Hunderter', 'Zehner', 'Einer', 'Die zweite Zahl'], ['']], 'Stufe 3: schriftliche Rechnung, zweite Zahl steht verschoben');
  if (full) await shotAll(page, 'antippen_schriftlich');
  await page.locator('.b7-col', { hasText: 'Einer' }).click(); await done(page);
  eq(await errs(page), ['F_STELLE'], 'Spalte statt verschobener Zahl → F_STELLE');
  await page.locator('.b7-row').click(); await done(page);
  ok((await bubble(page)).startsWith('Richtig gefunden: Die zweite Zahl'), 'verschobene Zahl gefunden');
  t = await seek(page, '?embed=1&profil=S&modus=antippen&stufe=3', x => x.data.c.err === 'UEBERTRAG');
  await page.locator('.b7-col', { hasText: new RegExp('^' + ['Einer', 'Zehner', 'Hunderter'][+t.solution.split(':')[1]] + '$') }).click(); await done(page);
  ok((await bubble(page)).startsWith('Richtig gefunden:'), 'Spalte mit vergessenem Übertrag gefunden');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('3 Warum falsch?');
  t = await seek(page, '?embed=1&profil=S&modus=warum&stufe=4', x => x.data.c.err === 'TEIL');
  c = t.data.c;
  eq((await page.locator('.b7-cause').allTextContents()).slice().sort(), ['Null vergessen', 'Nur einen Teil gerechnet', 'Zehner vergessen'], 'drei Bausteine als Gründe');
  if (full) await shotAll(page, 'warum');
  await page.locator('.b7-cause', { hasText: 'Null vergessen' }).click(); await type(page, c.right);
  eq([await errs(page), await bubble(page)], [['F_TEIL'], AGAIN], 'falscher Grund → F_TEIL');
  await page.locator('.b7-cause', { hasText: 'Nur einen Teil gerechnet' }).click(); await type(page, c.shown);
  eq(await errs(page), ['F_TEIL', 'SONST'], 'richtiger Grund, aber nicht verbessert: kein Fehlertyp');
  await type(page, c.shown);
  eq([await bubble(page), await page.locator('.b7-cause.is-sel').textContent(), await page.locator('.np-display').textContent()], [t.hints[1], 'Nur einen Teil gerechnet', String(c.right)], 'Hilfe 2 zeigt Grund und richtiges Ergebnis');
  if (full) await shotAll(page, 'warum_loesung');
  t = await seek(page, '?embed=1&profil=S&modus=warum&stufe=1', x => x.data.c.err === 'STELLE');
  await page.locator('.b7-cause', { hasText: 'Stelle verschoben' }).click(); await type(page, t.data.c.right);
  eq(await bubble(page), `Richtig. Stelle verschoben – und richtig verbessert: ${t.data.vars.term} = ${t.data.c.right}.`, 'Grund gefunden und verbessert');

  section('4 Überschlags-Schnellcheck (mit Zeit)');
  t = await seek(page, '?embed=1&profil=S&modus=schnell&stufe=2', x => !x.data.can);
  eq([await page.locator('.b7-timebar').count(), await page.locator('.b7-quick .b7-task').textContent()], [1, `${t.data.vars.term} = ${t.data.shown}`], 'Behauptung und Zeitbalken');
  if (full) await shotAll(page, 'schnell');
  const fast0 = await page.evaluate(() => LA.app.fast);
  await choose(page, t, 'nein');
  eq([await bubble(page), await page.evaluate(() => LA.app.fast)], [`Blitzschnell! Richtig. Ungefähr ${t.data.e.est} – ${t.data.shown} kann nicht stimmen.`, fast0 + 1], 'schnell und richtig: „Blitzschnell!“');
  t = await seek(page, '?embed=1&profil=S&modus=schnell&stufe=1', x => x.data.can);
  await choose(page, t, 'nein');
  eq([await errs(page), await bubble(page)], [['PLAUSIBEL_FALSCH'], AGAIN], 'mögliches Ergebnis verworfen → PLAUSIBEL_FALSCH (ohne Zeitstrafe)');
  await choose(page, t, 'ja');
  ok((await bubble(page)).startsWith('Richtig. Ungefähr'), 'zweiter Versuch ohne „Blitzschnell“: ' + await bubble(page));

  section('5 Überschlag rechnen');
  t = await seek(page, '?embed=1&profil=S&modus=ueberschlag&stufe=2', x => { const e = x.data.e, lo = n => n - n % 100, d = e.op === '+' ? lo(e.a) + lo(e.b) : lo(e.a) - lo(e.b); return d !== e.est && d !== e.exact && d > 0; });
  const e = t.data.e, lo = n => n - n % 100, down = e.op === '+' ? lo(e.a) + lo(e.b) : lo(e.a) - lo(e.b);
  if (full) await shotAll(page, 'ueberschlag');
  await type(page, down);
  eq([await errs(page), await bubble(page)], [['UEBERSCHLAG_RUNDUNG'], AGAIN], 'immer abgerundet → UEBERSCHLAG_RUNDUNG');
  await type(page, e.est);
  eq(await bubble(page), `Richtig. ${e.rounded} = ${e.est}.`, 'Überschlag gerechnet');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('7 Fehler-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=2&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'finde' || t.kind === 'kann') {
      const wrong = [0, 1, 2, 3, 4, 5].find(i => !t.solution.includes(i));
      await page.locator('.b7-card').nth(wrong).click(); await done(page);
      eq(await bubble(page), AGAIN, t.kind + ': falsche Auswahl');
      await page.locator('.b7-card').nth(wrong).click();
      for (const i of t.solution) await page.locator('.b7-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum' || t.kind === 'gleich') {
      await choose(page, t, t.choices.find(x => x.value !== t.solution).value);
      eq(await bubble(page), AGAIN, t.kind + ': falsche Wahl');
      await choose(page, t, t.solution);
      ok((await bubble(page)).startsWith('Richtig'), t.kind + ': ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.data.c.right); eq(await bubble(page), AGAIN, 'erfinde: das richtige Ergebnis ist hier nicht gefragt'); await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig vorhergesagt'), 'erfinde: ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['erfinde', 'finde', 'gleich', 'kann', 'warum'], 'fünf Arten von Forscheraufgaben');

  section('6 Fallen stellen (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=fallen&stufe=1');
  const fa = () => page.evaluate(() => LA.app.fallen), say = () => page.locator('.b7-fleft .prompt').textContent();
  const keys2 = async n => { for (const d of String(n)) await page.locator('.b7-fentry .np-key', { hasText: new RegExp('^' + d + '$') }).click(); await page.locator('.b7-fentry .np-ok').click(); };
  let s = await fa();
  ok(s.phase === 'set' && s.setter === 0 && (await say()).startsWith('Kind 1 stellt eine Falle'), 'Kind 1 stellt die Falle');
  if (full) await shotAll(page, 'fallen_start');
  await keys2(s.task.right);
  eq([await say(), (await fa()).phase], ['Das ist das richtige Ergebnis. Für eine Falle brauchst du ein falsches.', 'set'], 'das richtige Ergebnis ist keine Falle');
  const trap = await page.evaluate(tk => { for (const k of LA.app.GEN[1]) { const w = LA.app.wrong(1, tk.op, tk.a, tk.b, k); if (w) return { k, shown: w.shown }; } return null; }, s.task);
  await keys2(trap.shown);
  s = await fa();
  eq([s.phase, s.shown, s.cause, await page.locator('.b7-cause').count()], ['find', trap.shown, trap.k, 4], 'die App erkennt den typischen Fehler; Kind 2 wählt aus vier Gründen');
  if (full) await shotAll(page, 'fallen_finden');
  await page.locator('.b7-cause', { hasText: CAUSE[trap.k] }).click();
  s = await fa();
  ok(s.scores[1] === 1 && s.scores[0] === 0 && (await say()).startsWith('Erwischt!'), 'Kind 2 durchschaut die Falle: ' + await say());
  await page.locator('.b7-next').click();
  s = await fa();
  eq([s.setter, s.phase], [1, 'set'], 'Rollen getauscht');
  await keys2(s.task.right + 3);
  s = await fa();
  eq(s.cause, 'other', 'ein ausgedachter Fehler passt zu keinem typischen Muster');
  await page.locator('.b7-cause').first().click();
  s = await fa();
  ok(s.scores[1] === 2 && (await say()).startsWith('Die Falle hat geklappt'), 'falsch geraten: Punkt für das Kind, das die Falle gestellt hat');
  if (full) await shotAll(page, 'fallen_ende');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('W-B7: Rechner oder Kopf? (sortieren, Tippfehler-Fallen, mit dem Rechner rechnen)');
  { const c2 = await newContext(browser), p2 = await newPage(c2), pg = p2;
    const st = async q => { await pg.goto(URL0 + q); if (await pg.locator('.stage.is-example').count()) await pg.locator('.bubble-actions .btn').click(); };
    const tk = () => pg.evaluate(() => { const t = LA.shell.task; return { kind: t.kind, solution: t.solution, data: JSON.parse(JSON.stringify(t.data)), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
    const sk = async (q, pred) => { for (let seed = 1; seed <= 300; seed++) { await st(q + '&seed=' + seed); const x = await tk(); if (pred(x)) return x; } throw new Error('nicht gefunden'); };
    const ch = (x, v) => pg.locator('.choice', { hasText: x.choices.find(c => c.value === v).label }).first().click();
    let x = await sk('?embed=1&profil=S&modus=rechner&stufe=5', y => y.kind === 'sortieren' && y.solution === 'rech');
    eq(x.choices.length, 4, 'vier Rechenwege zur Wahl');
    if (full) await shotAll(pg, 'rechner_sortieren');
    await ch(x, 'rech');
    ok((await pg.locator('.bubble-text').textContent()).startsWith('Richtig'), 'große Malaufgabe: mit dem Rechner');
    x = await sk('?embed=1&profil=S&modus=rechner&stufe=5', y => y.kind === 'pruefen' && y.solution === 'nein');
    ok((await pg.locator('.b7-shown').textContent()).length > 0, 'Rechneranzeige mit dem (falschen) Ergebnis');
    if (full) await shotAll(pg, 'rechner_pruefen');
    await ch(x, 'ja');
    eq(await pg.evaluate(() => LA.shell.round.st.err), ['RECHNER_UNGEPRUEFT'], 'Tippfehler übernommen → RECHNER_UNGEPRUEFT');
    await ch(x, 'nein');
    ok((await pg.locator('.bubble-text').textContent()).includes('Richtig wäre'), 'Tippfehler erkannt');
    x = await sk('?embed=1&profil=S&modus=rechner&stufe=5', y => y.kind === 'rechnen' && y.data.t.op === '·');
    const calcKey = k => pg.locator('.calc-key', { hasText: new RegExp('^' + k.replace(/[+·−]/g, m => '\\' + m) + '$') }).first().click();
    for (const dgt of String(x.data.t.a)) await calcKey(dgt);
    await pg.locator('.calc-key[aria-label="mal"]').click();
    for (const dgt of String(x.data.t.b)) await calcKey(dgt);
    await pg.locator('.calc-key[aria-label="ist gleich"]').click();
    eq(await pg.evaluate(() => LA.app.lastCalc.result), x.solution, 'der Rechner rechnet ' + x.data.t.a + ' · ' + x.data.t.b);
    if (full) await shotAll(pg, 'rechner_rechnen');
    for (const dgt of String(x.solution)) await pg.locator('.np-key', { hasText: new RegExp('^' + dgt + '$') }).click();
    await pg.locator('.np-ok').click();
    ok((await pg.locator('.bubble-text').textContent()).startsWith('Richtig'), 'Ergebnis eingetragen');
    eq(pg.errors, [], 'keine Fehler in der Konsole');
    await c2.close(); }

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Stimmt das?' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await choose(page, t, t.solution === 'ja' ? 'nein' : 'ja');
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Fehler finden und erklären') && (body.includes('nicht erkannt') || body.includes('für falsch gehalten')), 'Auswertung mit Kompetenz und Erkennung je Fehlertyp');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('b7_rechendetektiv', run).catch(e => { console.error(e); process.exit(1); });
