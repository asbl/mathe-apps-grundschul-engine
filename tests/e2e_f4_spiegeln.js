/* E2E-Test für F4 Spiegeln und Symmetrie: node tests/e2e_f4_spiegeln.js [--shots] [--webkit]
   Prüft Spiegelbild ergänzen (alle Achsen), Spiegelachse erkennen und verschieben, Gespiegelt oder gedreht, Faltschnitt mit Aufklappen,
   Zauberspiegel, Spiegel-Duell, Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'f4_spiegeln.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.mg-wrap', '.mg-bar'], ['.mg-wrap', '.f4-ctrl'], ['.f4-left', '.f4-right']);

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
const cellAt = (page, x, y, scope) => page.locator((scope || '.f4-mat') + ` .mg:not(.is-static) .mg-cell[data-x="${x}"][data-y="${y}"]`);
const val = page => page.evaluate(() => LA.MirrorGrid.last.getValue());
/** Muster färben: alle Kästchen antippen, die im Ziel gefärbt und noch nicht richtig sind (Farbe über die Farbknöpfe) */
async function paint(page, goal, colors, scope) {
  for (const col of colors) {
    if (colors.length > 1) await page.locator((scope || '.f4-mat') + ' .mg-color.mg-c' + col).click();
    const now = (await val(page)).cells;
    for (let y = 0; y < goal.length; y++) for (let x = 0; x < goal[y].length; x++) if (goal[y][x] === col && now[y][x] !== col) await cellAt(page, x, y, scope).click();
  }
}

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Zauberspiegel', 'Spiegelbild ergänzen', 'Spiegelachse finden', 'Gespiegelt oder gedreht?', 'Faltschnitt', 'Spiegel-Duell', 'Spiegelbilder', 'Drehen um einen Punkt', 'Drehsymmetrie: Windrad', 'Spiegeln mit dem Geodreieck'], 'Standard: 10 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Spiegel-Fuchs'), 'Fuchs: Spiegel-Fuchs');

  section('2 Spiegelbild ergänzen');
  await start(page, '?embed=1&profil=S&modus=ergaenzen&stufe=1&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.f4-mat .mg-cell').count(), await page.locator('.f4-mat button.mg-cell').count(), await page.locator('.mg-axis line').count()], [48, 24, 1], 'Gitter 8 × 6: rechte Hälfte zum Färben, gestrichelte Achse');
  if (full) await shotAll(page, 'ergaenzen');
  // abgemalt statt gespiegelt
  const copy = d.given.map(r => r.slice()); d.given.forEach((r, y) => r.forEach((c, x) => { if (c) copy[y][x + 4] = c; }));
  await paint(page, copy, d.colors);
  if (full) await shotAll(page, 'ergaenzen_abgemalt');
  await done(page);
  eq([await errs(page), await bubble(page)], [['SPIEGEL_VERSCHOBEN'], AGAIN], 'abgemalt statt gespiegelt → SPIEGEL_VERSCHOBEN');
  await page.locator('.mg-clear').click();
  eq((await val(page)).cells, d.given, 'Alles weg: die Vorgabe bleibt');
  await cellAt(page, 4, 0).click(); await cellAt(page, 4, 0).click();
  eq((await val(page)).cells[0][4], 0, 'noch einmal antippen löscht das Kästchen');
  await paint(page, d.full, d.colors);
  if (full) await shotAll(page, 'ergaenzen_fertig');
  await done(page);
  eq(await bubble(page), 'Richtig. Jedes Kästchen ist genauso weit von der Achse entfernt wie sein Spiegelbild.', 'Spiegelbild ergänzt');
  t = await seek(page, '?embed=1&profil=S&modus=ergaenzen&stufe=2', x => x.data.type === 'h');
  d = t.data;
  eq(await page.locator('.mg-color').count(), 2, 'zwei Farben zur Wahl');
  const swapped = d.full.map((r, y) => r.map((c, x) => (c && !d.given[y][x] ? 3 - c : c)));
  await paint(page, swapped, d.colors);
  await done(page);
  ok(['SPIEGEL_FARBE', 'SPIEGEL_VERSCHOBEN'].includes((await errs(page))[0]), 'Farben vertauscht → ' + (await errs(page))[0]);
  await paint(page, d.full, d.colors);
  if (full) await shotAll(page, 'ergaenzen_waagerecht');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'waagerechte Achse, zwei Farben');
  for (const type of ['d', 'both']) {
    t = await seek(page, '?embed=1&profil=S&modus=ergaenzen&stufe=3', x => x.data.type === type);
    d = t.data;
    await paint(page, d.full, d.colors);
    if (full) await shotAll(page, 'ergaenzen_' + (type === 'd' ? 'schraeg' : 'zwei_achsen'));
    await done(page);
    ok((await bubble(page)).startsWith('Richtig.'), type === 'd' ? 'schräge Achse' : 'zwei Achsen');
  }
  await start(page, '?embed=1&profil=F&modus=ergaenzen&stufe=1&seed=3');
  t = await task(page);
  await done(page); await done(page); await done(page);
  await page.waitForFunction(k => LA.MirrorGrid.key(LA.MirrorGrid.last.getValue().cells) === k, await page.evaluate(g => LA.MirrorGrid.key(g), t.data.full));
  eq(await bubble(page), t.hints[1], 'Hilfe 2 färbt das Spiegelbild');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('3 Spiegelachse finden');
  t = await seek(page, '?embed=1&profil=S&modus=symmetrisch&stufe=1', x => !x.data.yes && x.data.bad.length >= 2);
  d = t.data;
  if (full) await shotAll(page, 'achse');
  await choose(page, t, 'ja');
  eq([await errs(page), await bubble(page)], [['ACHSE_FALSCH_JA'], AGAIN], 'keine Achse für eine Achse gehalten → ACHSE_FALSCH_JA');
  await choose(page, t, 'ja'); await choose(page, t, 'ja');
  eq([await bubble(page), await page.locator('.mg-cell.is-hl').count()], [t.hints[1], d.bad.length], 'Hilfe 2 markiert die Kästchen ohne Spiegelbild');
  if (full) await shotAll(page, 'achse_hilfe');
  t = await seek(page, '?embed=1&profil=S&modus=symmetrisch&stufe=1', x => x.data.yes);
  await choose(page, t, 'ja');
  eq(await bubble(page), 'Richtig. Beim Falten an der Linie liegen beide Hälften genau aufeinander.', 'Achse erkannt');
  await start(page, '?embed=1&profil=S&modus=symmetrisch&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq([await page.evaluate(() => LA.app.axis), await page.locator('.f4-ctrl .btn').count()], [d.start, 3], 'verschiebbare Linie mit drei Knöpfen');
  if (full) await shotAll(page, 'achse_schieben');
  const moveTo = async goal => { if ((await page.evaluate(() => LA.app.axis)).type !== goal.type) await page.locator('.f4-turn').click(); for (let i = 0; i < 40; i++) { const a = await page.evaluate(() => LA.app.axis); if (a.pos2 === goal.pos2) break; await page.locator('.f4-move').nth(a.pos2 < goal.pos2 ? 1 : 0).click(); } };
  await moveTo({ type: t.solution.type, pos2: t.solution.pos2 + 1 });
  await done(page);
  eq([await errs(page), await bubble(page)], [['ACHSE_VERSCHOBEN'], AGAIN], 'Linie neben der Achse → ACHSE_VERSCHOBEN');
  await moveTo(t.solution);
  if (full) await shotAll(page, 'achse_gefunden');
  await done(page);
  eq(await bubble(page), 'Richtig. An dieser Linie liegen beide Hälften genau aufeinander.', 'Achse gefunden');

  section('4 Gespiegelt oder gedreht?');
  t = await seek(page, '?embed=1&profil=S&modus=gespiegelt&stufe=2', x => x.solution === 'gespiegelt');
  eq([await page.locator('.f4-label').allTextContents(), await page.locator('.mg').count()], [['Figur 1', 'Figur 2'], 2], 'zwei Figuren');
  if (full) await shotAll(page, 'gespiegelt');
  await choose(page, t, 'gedreht');
  eq([await errs(page), await bubble(page)], [['SPIEGELN_DREHEN'], AGAIN], 'Spiegeln und Drehen verwechselt → SPIEGELN_DREHEN');
  await choose(page, t, 'gespiegelt');
  eq(await bubble(page), 'Richtig. Figur 2 ist das Spiegelbild von Figur 1.', 'gespiegelt erkannt');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('5 Faltschnitt');
  for (const [level, folds] of [[2, 1], [3, 2]]) {
    t = await seek(page, `?embed=1&profil=S&modus=faltschnitt&stufe=${level}`, x => x.data.order.includes('kopie'));
    d = t.data;
    eq([await page.locator('.f4-folded .f4-hole').count(), await page.locator('.f4-card').count(), await page.locator('.f4-edge').textContent()], [d.cut.flat().filter(Boolean).length, 3, folds === 2 ? 'Faltkante: links und oben' : 'Faltkante: links'], `${folds}-mal gefaltet: Schnitt und drei Bilder`);
    if (full) await shotAll(page, 'faltschnitt_' + folds);
    await page.locator('.f4-card').nth(d.order.indexOf('kopie')).click(); await done(page);
    eq([await errs(page), await bubble(page)], [['FALTSCHNITT_KOPIERT'], AGAIN], 'verschoben statt gespiegelt → FALTSCHNITT_KOPIERT');
    await page.locator('.f4-card').nth(d.order.indexOf('a')).click(); await done(page);
    eq(await bubble(page), 'Richtig. An jeder Faltkante spiegelt sich der Schnitt.', 'Faltschnitt richtig vorhergesagt');
    await page.waitForSelector('.f4-sheet.is-open2'); await page.waitForTimeout(1200);
    const open = await page.evaluate(() => { const s = document.querySelector('.f4-sheet'), q = s.querySelectorAll('.f4-quarter'), flat = [...s.querySelectorAll('.f4-fx, .f4-fy')].every(el => getComputedStyle(el).transform === 'matrix(1, 0, 0, 1, 0, 0)' || getComputedStyle(el).transform === 'none'); return { quarters: q.length, holes: s.querySelectorAll('.f4-hole').length, flat }; });
    eq(open, { quarters: folds === 2 ? 4 : 2, holes: d.cut.flat().filter(Boolean).length * (folds === 2 ? 4 : 2), flat: true }, 'Abnahme: Papier klappt auf, alle Lagen zeigen den gespiegelten Schnitt');
    if (full) await shotAll(page, 'faltschnitt_' + folds + '_offen');
  }

  section('7 Spiegel-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'achsen') {
      await cellAt(page, 0, 0).click(); await cellAt(page, 1, 0).click(); await cellAt(page, 0, 1).click(); await cellAt(page, 0, 2).click(); await done(page);
      if (t.data.n !== 1) { eq(await bubble(page), AGAIN, 'Figur mit falscher Achsenzahl'); await page.locator('.mg-clear').click(); await paint(page, t.data.ex, [1]); await done(page); }
      ok((await bubble(page)).startsWith('Richtig. Deine Figur hat genau ' + t.data.n), 'achsen: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'buchstaben') {
      for (const i of t.solution) await page.locator('.f4-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig. Es sind die Buchstaben ' + t.data.vars.list), 'buchstaben: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'doppelt') {
      await page.locator('.f4-card').nth(t.data.order.indexOf('kopie')).click(); await done(page);
      eq(await bubble(page), AGAIN, 'doppelt: verschobenes Bild');
      await page.locator('.f4-card').nth(t.data.order.indexOf('a')).click(); await done(page);
      ok((await bubble(page)).startsWith('Richtig.'), 'doppelt: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await choose(page, t, 'doch');
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await choose(page, t, t.solution);
      eq(await bubble(page), 'Richtig begründet.', 'Begründung gewählt'); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['achsen', 'anzahl', 'buchstaben', 'doppelt', 'warum'], 'fünf Arten von Forscheraufgaben');

  section('1 Zauberspiegel');
  await page.goto(URL0 + '?embed=1&profil=S&modus=zauber&stufe=1');
  const fr = () => page.evaluate(() => LA.app.free), zc = (x, y) => cellAt(page, x, y, '.f4-free');
  await zc(1, 1).click();
  let f = await fr();
  eq([f.count, f.cells[1][1], f.cells[1][6], f.symmetric], [2, 1, 1, true], 'gefärbtes Kästchen erscheint sofort gespiegelt');
  await page.locator('.f4-free .mg-color.mg-c2').click(); await zc(5, 4).click();
  f = await fr();
  eq([f.count, f.cells[4][5], f.cells[4][2]], [4, 2, 2], 'auch von rechts nach links, in der gewählten Farbe');
  if (full) await shotAll(page, 'zauber');
  await page.locator('.f4-axisbtn', { hasText: 'zwei Achsen' }).click(); await zc(0, 0).click();
  f = await fr();
  eq([f.type, f.count, f.cells[0][7], f.cells[5][0], f.cells[5][7]], ['both', 4, 1, 1, 1], 'zwei Achsen: vier Bilder');
  await page.locator('.f4-axisbtn', { hasText: 'schräg' }).click(); await zc(4, 1).click();
  f = await fr();
  eq([f.type, f.cells.length, f.cells[0].length, f.cells[4][1], f.symmetric], ['d', 6, 6, 1, true], 'schräge Achse im Gitter 6 × 6');
  if (full) await shotAll(page, 'zauber_schraeg');
  await page.locator('.f4-free .mg-clear').click();
  eq((await fr()).count, 0, 'Alles weg');

  section('6 Spiegel-Duell (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=duell&stufe=1');
  const du = () => page.evaluate(() => LA.app.duell), say = () => page.locator('.f4-left .prompt').textContent();
  eq([(await du()).phase, await say()], ['paint', 'Kind 1 färbt ein Kästchen auf der linken Seite.'], 'Kind 1 beginnt links');
  if (full) await shotAll(page, 'duell_start');
  await zc(1, 2).click();
  eq([(await du()).phase, await say()], ['mirror', 'Kind 2 färbt das Spiegelbild auf der anderen Seite.'], 'Kind 2 spiegelt');
  await zc(6, 2).click();
  eq([(await du()).scores, (await du()).painter, await say()], [[0, 1], 1, 'Richtig gespiegelt. Punkt für Kind 2. Kind 2 färbt ein Kästchen auf der rechten Seite.'], 'richtig gespiegelt: Punkt, Rollen wechseln');
  await zc(5, 0).click(); await zc(0, 0).click();
  let s = await du();
  eq([s.scores, s.cells[0][0], s.cells[0][2], await page.locator('.mg-cell.is-hl').count()], [[0, 2], 0, 1, 1], 'falsch gespiegelt: Punkt für das andere Kind, das richtige Kästchen wird gezeigt');
  if (full) await shotAll(page, 'duell_falsch');
  for (let i = 0; i < 6; i++) { s = await du(); const left = s.painter === 0, free = []; for (let y = 0; y < 6; y++) for (let x = left ? 0 : 4; x < (left ? 4 : 8); x++) if (!s.cells[y][x] && !s.cells[y][7 - x]) free.push([x, y]); const c = free[0]; await zc(c[0], c[1]).click(); await zc(7 - c[0], c[1]).click(); }
  s = await du();
  eq([s.phase, s.turn, s.scores[0] + s.scores[1], await page.locator('.f4-go').isVisible()], ['end', 8, 8, true], 'nach 8 Runden ist das Spiel aus');
  ok((await say()).endsWith('Das Spiel ist aus.'), 'Ende wird gemeldet');
  if (full) await shotAll(page, 'duell_ende');
  await page.locator('.f4-go').click();
  eq([(await du()).scores, (await du()).turn], [[0, 0], 0], 'Neues Spiel');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Erweiterung 1.1 (W-F4): Drehen, Drehsymmetrie, Spiegeln mit dem Geodreieck');
  const paintDreh = async g => { for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) if (g[y][x] && !(x < 4 && y < 4)) await cellAt(page, x, y).click(); };
  t = await seek(page, '?embed=1&profil=S&modus=drehen&stufe=5', x => x.data.k === 1);
  eq(await page.locator('.f4-pivot').count(), 1, 'Drehpunkt in der Mitte');
  if (full) await shotAll(page, 'drehen');
  await paintDreh(await page.evaluate(k => { const d = LA.shell.task.data; return LA.MirrorGrid.rotate(d.given, 3); }));
  await done(page);
  eq(await errs(page), ['DREHRICHTUNG'], 'gegen den Uhrzeigersinn gedreht: DREHRICHTUNG');
  t = await seek(page, '?embed=1&profil=S&modus=drehen&stufe=5', x => x.data.k === 2);
  await paintDreh(t.data.image);
  await done(page);
  ok((await bubble(page)).startsWith('Richtig gedreht'), 'halbe Drehung gefärbt');
  t = await seek(page, '?embed=1&profil=S&modus=drehsym&stufe=5', x => x.kind === 'keine');
  if (full) await shotAll(page, 'drehsym');
  await choose(page, t, 'halb');
  eq(await errs(page), ['SPIEGELN_DREHEN'], 'spiegelsymmetrisch für drehsymmetrisch gehalten');
  await choose(page, t, 'keine');
  ok((await bubble(page)).includes('nicht drehsymmetrisch'), 'nicht drehsymmetrisch erkannt');
  t = await seek(page, '?embed=1&profil=S&modus=drehsym&stufe=5', x => x.kind === 'viertel');
  await choose(page, t, 'viertel');
  ok((await bubble(page)).includes('Windrad'), 'Windrad erkannt');
  t = await seek(page, '?embed=1&profil=S&modus=schraeg&stufe=5', x => x.data.grid45);
  const scr4 = p => page.evaluate(p => { const r = LA.app.sheet.svg.getBoundingClientRect(), k = LA.app.sheet.px; return { x: r.left + p.x * k, y: r.top + p.y * k }; }, p);
  // Geodreieck aus dem Weg, dann Spiegelpunkte setzen; der erste absichtlich zu weit
  await page.evaluate(() => LA.Geodreieck.last.setPose({ x: 20, y: 300, angle: 0 }));
  d = t.data; const far = { x: d.imgs[0].x + (d.imgs[0].x - d.pts[0].x) * 0.5, y: d.imgs[0].y + (d.imgs[0].y - d.pts[0].y) * 0.5 };
  for (const q of [far].concat(d.imgs.slice(1))) { const c = await scr4(q); await page.mouse.click(c.x, c.y); }
  if (full) await shotAll(page, 'schraeg');
  await done(page);
  eq(await errs(page), ['SPIEGEL_ABSTAND'], 'Spiegelpunkt zu weit: SPIEGEL_ABSTAND');
  for (let i = 0; i < d.imgs.length; i++) await page.locator('.f4-undo').click();
  // Punkt auch durch Antippen auf dem Geodreieck setzen (ohne es zu verschieben)
  await page.evaluate(q => LA.Geodreieck.last.setPose({ x: q.x, y: q.y + 20, angle: 0 }), d.imgs[0]);
  const pose0 = await page.evaluate(() => Object.assign({}, LA.Geodreieck.last.pose));
  for (const q of d.imgs) { const c = await scr4(q); await page.mouse.click(c.x, c.y); }
  const pose1 = await page.evaluate(() => Object.assign({}, LA.Geodreieck.last.pose));
  eq([pose1.x, pose1.y], [pose0.x, pose0.y], 'Antippen auf dem Geodreieck verschiebt es nicht');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig gespiegelt'), 'Spiegelpunkte an der schrägen Achse gesetzt');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('W-F4 Stufe 0: Spiegelbilder mit Bildern, Faltschnitt mit einer Falte');
  ctx = await newContext(browser); page = await newPage(ctx);
  t = await seek(page, '?embed=1&profil=S&modus=bildspiegel&stufe=4', x => x.data.order.includes('gleich') && x.data.order.includes('gedreht'));
  d = t.data;
  eq([await page.locator('.f4-bsmat .sym-img').count(), await page.locator('.f4-card .sym-img').count(), await page.locator('.f4-bsmirror').count()], [4, 3, 1], 'Bild, Spiegel und drei Bilder zur Wahl');
  const tf = await page.locator('.f4-card .f4-bs').evaluateAll(els => els.map(e => getComputedStyle(e.querySelector('img')).transform));
  eq(tf[d.order.indexOf('a')], 'matrix(-1, 0, 0, 1, 0, 0)', 'das Spiegelbild ist waagerecht umgeklappt');
  if (full) await shotAll(page, 's0_bildspiegel');
  await page.locator('.f4-card').nth(d.order.indexOf('gedreht')).click(); await done(page);
  eq([await errs(page), await bubble(page)], [['SPIEGELN_DREHEN'], AGAIN], 'gedrehtes Bild → SPIEGELN_DREHEN');
  await page.locator('.f4-card').nth(d.order.indexOf('gleich')).click(); await done(page);
  eq(await errs(page), ['SPIEGELN_DREHEN', 'SPIEGEL_VERSCHOBEN'], 'unverändertes Bild → SPIEGEL_VERSCHOBEN');
  await page.locator('.f4-card').nth(d.order.indexOf('a')).click(); await done(page);
  ok((await bubble(page)).startsWith('Richtig. Im Spiegel schaut'), 'Spiegelbild erkannt');
  t = await seek(page, '?embed=1&profil=S&modus=faltschnitt&stufe=4', () => true);
  eq([t.data.folds, t.data.cut.length, t.data.cut[0].length], [1, 3, 3], 'eine Falte, kleines Papier');
  await page.evaluate(() => { window.__said = []; LA.speech.speak = x => { window.__said.push(x); }; });
  await page.locator('.top .help').click();
  ok((await page.evaluate(() => window.__said)).length > 0, 'Hilfe wird vorgelesen (Stufe „vorlesen“)');
  await page.locator('.f4-card').nth(t.data.order.indexOf('a')).click(); await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Faltschnitt richtig');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Gespiegelt oder gedreht?' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await choose(page, t, t.solution === 'gedreht' ? 'gespiegelt' : 'gedreht');
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Spiegeln und Drehen unterscheiden') && body.includes('verwechselt Spiegeln und Drehen'), 'Auswertung mit Kompetenz und Fehlertyp SPIEGELN_DREHEN');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('f4_spiegeln', run).catch(e => { console.error(e); process.exit(1); });
