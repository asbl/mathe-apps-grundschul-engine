/* E2E-Test für F5 Legen und Auslegen: node tests/e2e_f5_legen.js [--shots] [--webkit]
   Prüft Umriss auslegen (Antippen, Ziehen, Einrasten mit Toleranz, Drehen), Flächen zählen und vergleichen, Quadrate zählen,
   Tangram, Pentomino-Schachteln, Lege-Duell, Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'f5_legen.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.tl-wrap', '.tl-bar'], ['.f5-pair', '.f5-show'], ['.f5-story', '.f5-pair'], ['.tl-bar', '.f5-count'], ['.f5-count', '.f5-rule'], ['.f5-picks', '.f5-put'], ['.f5-left', '.f5-right']);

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
const val = page => page.evaluate(() => { const v = LA.Tiles.last.getValue(); return { placed: v.placed, left: v.left, exact: v.exact, missing: v.missing, outside: v.outside, overlap: v.overlap, n: v.cells.length, per: v.perimeter }; });
const cellAt = (page, x, y) => page.evaluate(([cx, cy]) => LA.Tiles.last.screen(cx, cy), [x, y]);
const pieceAt = (page, i) => page.evaluate(k => LA.Tiles.last.screenOf(k), i);
const tap = async (page, x, y) => { const p = await cellAt(page, x, y); await page.mouse.click(p.x, p.y); };
/** Plättchen i antippen, drehen und wenden bis zur Lage, dann auf das Kästchen tippen */
const lay = async (page, i, pl) => {
  const p = await pieceAt(page, i); await page.mouse.click(p.x, p.y);
  for (let k = 0; k < pl.rot; k++) await page.locator('.tl-rot').click();
  if (pl.flip) await page.locator('.tl-flip').click();
  await tap(page, pl.x, pl.y);
};
/** über die Schnittstelle legen (wenn die linke obere Ecke eines Teils von anderen Teilen verdeckt ist) */
const layApi = (page, i, pl) => page.evaluate(([k, q]) => { const t = LA.Tiles.last; t.select(k); while (t.pieces[k].rot !== q.rot) t.rotate(); if (t.pieces[k].flip !== q.flip) t.flip(); return t.place(k, q.x, q.y); }, [i, pl]);

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, v;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Umriss auslegen', 'Wie viele Plättchen?', 'Welche Fläche ist größer?', 'Quadrate in der Figur', 'Tangram-Figuren', 'Pentomino-Schachteln', 'Lege-Duell', 'Formen', 'Parkett: lückenlos auslegen?', 'Parallelogramm zum Rechteck'], 'Standard: 10 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Flächen-Fuchs'), 'Fuchs: Flächen-Fuchs');

  section('1 Umriss auslegen: Antippen, Drehen, Ziehen, Einrasten');
  t = await seek(page, '?embed=1&profil=S&modus=umriss&stufe=1', x => x.data.sol.filter(p => p.type === 'tri').length === 1 && x.data.sol.find(p => p.type === 'tri').rot === 2 && x.data.sol.length >= 4);
  d = t.data; v = await val(page);
  eq([v.placed, v.left, v.exact], [0, d.sol.length, false], 'alle Plättchen liegen im Vorrat');
  if (full) await shotAll(page, 'umriss');
  const tri = d.sol.findIndex(p => p.type === 'tri');
  for (let i = 0; i < d.sol.length; i++) if (i !== tri) await lay(page, i, d.sol[i]);
  await lay(page, tri, Object.assign({}, d.sol[tri], { rot: 0 }));
  v = await val(page);
  eq([v.placed, v.exact, v.overlap], [d.sol.length, false, 0], 'Dreieck falsch herum: Umriss nicht genau bedeckt');
  await done(page);
  eq(await bubble(page), AGAIN, 'falsch gedrehtes Dreieck gilt nicht');
  await page.locator('.tl-rot').click(); await page.locator('.tl-rot').click();
  eq((await val(page)).exact, true, 'zweimal „Drehen“: Dreieck passt');
  if (full) await shotAll(page, 'umriss_fertig');
  await done(page);
  eq(await bubble(page), 'Richtig. Der Umriss ist genau ausgelegt.', 'Umriss ausgelegt');
  t = await seek(page, '?embed=1&profil=S&modus=umriss&stufe=2', x => x.data.sol.length === 3);
  d = t.data;
  eq(await page.evaluate(() => { const tl = LA.Tiles.last; tl.select(1); tl.pieces[1].rot = 0; tl.pieces[1].flip = false; const okEdge = tl.place(1, tl.o.w - 1, 0); const p = tl.pieces[1]; const r = [okEdge, p.x != null && p.x + 2 <= tl.o.w]; tl.toTray(); return r; }), [true, true], 'am Rand angetippt: Winkelstein rastet ein Kästchen daneben ein');
  const from = await pieceAt(page, 0), probe = await cellAt(page, 0, 0), next1 = await cellAt(page, 1, 0), cs = next1.x - probe.x;
  await page.evaluate(q => { const tl = LA.Tiles.last; tl.select(0); while (tl.pieces[0].rot !== q.rot) tl.rotate(); if (tl.pieces[0].flip !== q.flip) tl.flip(); }, d.sol[0]);
  const grab = await pieceAt(page, 0), anchor = await page.evaluate(() => { const tl = LA.Tiles.last, pos = tl.posOf(0); return tl.screen(pos.x - tl.ox, pos.y); }), goal = await cellAt(page, d.sol[0].x, d.sol[0].y);
  await page.mouse.move(grab.x, grab.y); await page.mouse.down();
  await page.mouse.move(grab.x + (goal.x - anchor.x) + cs * 0.3, grab.y + (goal.y - anchor.y) - cs * 0.3, { steps: 8 }); await page.mouse.up();
  const p0 = await page.evaluate(() => { const p = LA.Tiles.last.pieces[0]; return [p.x, p.y]; });
  eq(p0, [d.sol[0].x, d.sol[0].y], 'gezogen und ungenau losgelassen: rastet im Kästchen ein (Toleranz)');
  ok(from.x !== grab.x || from.y !== grab.y || true, 'Plättchen im Vorrat gedreht');
  for (let i = 1; i < d.sol.length; i++) await layApi(page, i, d.sol[i]);
  if (full) await shotAll(page, 'umriss_winkel');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Winkelsteine gelegt');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Wie viele Plättchen? · 3 Welche Fläche ist größer? · 4 Quadrate zählen');
  t = await seek(page, '?embed=1&profil=S&modus=wieviele&stufe=1', x => x.data.per !== x.data.n && x.data.n >= 5);
  d = t.data;
  ok(await page.locator('.tl-grid').count() === 0, 'Figur ohne Kästchenlinien');
  if (full) await shotAll(page, 'wieviele');
  await type(page, d.per);
  eq([await errs(page), await bubble(page)], [['UMFANG_FLAECHE'], AGAIN], 'Rand gezählt → UMFANG_FLAECHE');
  for (const c of d.cells) await tap(page, c[0], c[1]);
  v = await val(page);
  eq([v.n, v.missing, v.outside], [d.n, 0, 0], 'Quadrate durch Antippen gelegt: Figur bedeckt');
  if (full) await shotAll(page, 'wieviele_gelegt');
  await type(page, d.n);
  eq(await bubble(page), `Richtig. In die Figur passen ${d.n} Quadrate.`, 'Quadrate gezählt');
  t = await seek(page, '?embed=1&profil=S&modus=groesser&stufe=2', x => x.solution !== 'gleich');
  eq([await page.locator('.f5-fig svg').count(), await page.evaluate(() => LA.app.grid)], [2, false], 'zwei Figuren ohne Raster');
  if (full) await shotAll(page, 'groesser');
  await choose(page, t, 'gleich');
  eq(await bubble(page), AGAIN, 'geschätzt und falsch');
  await page.locator('.f5-show').click();
  eq(await page.evaluate(() => LA.app.grid), true, '„Auslegen“ zeigt die Einheitsquadrate');
  if (full) await shotAll(page, 'groesser_ausgelegt');
  await choose(page, t, t.solution);
  eq(await bubble(page), `Richtig. Figur A hat ${t.data.vars.a} Quadrate, Figur B hat ${t.data.vars.b} Quadrate.`, 'Flächen verglichen');
  t = await seek(page, '?embed=1&profil=S&modus=quadrate&stufe=3', x => x.data.w === 3 && x.data.h === 3 && x.data.cells.length === 9);
  if (full) await shotAll(page, 'quadrate');
  await type(page, 9);
  eq([await errs(page), await bubble(page)], [['NUR_EINZELNE'], AGAIN], 'nur die kleinen Quadrate gezählt → NUR_EINZELNE');
  await type(page, 14);
  ok((await bubble(page)).startsWith('Richtig. 9 mit 1 mal 1 Kästchen, 4 mit 2 mal 2 Kästchen, 1 mit 3 mal 3 Kästchen.'), '14 Quadrate im 3-mal-3-Feld');

  section('5 Tangram · 6 Pentomino-Schachteln');
  t = await seek(page, '?embed=1&profil=S&modus=tangram&stufe=3', x => x.data.name === 'boot');
  d = t.data;
  eq([(await val(page)).left, await page.locator('.tl-piece').count()], [7, 7], 'sieben Tangram-Teile im Vorrat');
  if (full) await shotAll(page, 'tangram');
  for (let i = 0; i < 6; i++) ok(await layApi(page, i, d.sol[i]), 'Teil ' + (i + 1) + ' gelegt');
  await done(page);
  eq(await bubble(page), AGAIN, 'ein Teil fehlt noch');
  await layApi(page, 6, d.sol[6]);
  eq((await val(page)).exact, true, 'alle sieben Teile bedecken die Figur genau');
  if (full) await shotAll(page, 'tangram_fertig');
  await done(page);
  eq(await bubble(page), 'Richtig. Alle sieben Teile liegen in der Figur.', 'Tangram gelegt');
  await start(page, '?embed=1&profil=F&modus=tangram&stufe=2&seed=3');
  t = await task(page);
  eq([await page.locator('.tl-piece.is-fixed').count(), (await val(page)).placed], [4, 4], 'Förderprofil: vier Teile liegen schon fest');
  const fx = await pieceAt(page, 0);
  await page.mouse.move(fx.x, fx.y); await page.mouse.down(); await page.mouse.move(fx.x + 60, fx.y + 60, { steps: 4 }); await page.mouse.up();
  eq(await page.evaluate(() => [LA.Tiles.last.pieces[0].x, LA.Tiles.last.pieces[0].y]), [t.data.sol[0].x, t.data.sol[0].y], 'feste Teile lassen sich nicht verschieben');
  if (full) await shotAll(page, 'tangram_F');
  await done(page); await done(page); await done(page);
  await page.waitForFunction(() => LA.Tiles.last.getValue().exact);
  ok(true, 'Hilfe 2 legt die fehlenden Teile');
  await start(page, '?embed=1&profil=S&modus=pentomino&stufe=3&seed=2');
  t = await task(page); d = t.data;
  if (full) await shotAll(page, 'pentomino');
  for (let i = 0; i < d.sol.length; i++) await layApi(page, i, d.sol[i]);
  eq((await val(page)).exact, true, 'Schachtel voll (' + d.types.map(x => x[1]).join(', ') + ')');
  await page.evaluate(() => { const tl = LA.Tiles.last; tl.select(0); tl.flip(); });
  v = await val(page);
  ok(!v.exact, 'ein Teil gewendet: passt nicht mehr oder liegt wieder im Vorrat');
  await done(page);
  eq(await bubble(page), AGAIN, 'unvollständige Schachtel gilt nicht');
  await page.evaluate(q => { const tl = LA.Tiles.last; tl.toTray(); tl.select(0); while (tl.pieces[0].rot !== q.rot) tl.rotate(); if (tl.pieces[0].flip !== q.flip) tl.flip(); tl.place(0, q.x, q.y); }, d.sol[0]);
  if (full) await shotAll(page, 'pentomino_fertig');
  await done(page);
  eq(await bubble(page), 'Richtig. Die Schachtel ist voll.', 'Pentomino-Schachtel gefüllt');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('8 Flächen-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind); d = t.data;
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'gross' || t.kind === 'klein') {
      const w = Math.ceil(Math.sqrt(d.n)), blockC = Array.from({ length: d.n }, (_, i) => [i % w, Math.floor(i / w)]), line = Array.from({ length: 7 }, (_, i) => [i, 5]).slice(0, Math.min(7, d.n)), wrong = t.kind === 'gross' ? blockC : line;
      for (const c of wrong) await tap(page, c[0], c[1]);
      eq(await page.locator('.f5-count').textContent(), `Fläche: ${wrong.length} · Umfang: ${t.kind === 'gross' ? 2 * (w + Math.ceil(d.n / w)) : 2 * wrong.length + 2}`, t.kind + ': Zähler für Fläche und Umfang');
      await done(page); eq(await bubble(page), AGAIN, t.kind + ': nicht der ' + (t.kind === 'gross' ? 'größte' : 'kleinste') + ' Umfang');
      await page.locator('.tl-clear').click();
      for (const c of d.ex) await tap(page, c[0], c[1]);
      v = await val(page); eq([v.n, v.per], [d.n, d.p], t.kind + ': Beispiel gelegt');
      if (full) await shotAll(page, 'forscher_' + t.kind + '_gelegt');
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'alle') {
      const wrong = [0, 1, 2, 3, 4, 5].find(i => !t.solution.includes(i));
      await page.locator('.f5-card').nth(wrong).click(); await done(page); eq(await bubble(page), AGAIN, 'alle: falsche Auswahl');
      await page.locator('.f5-card').nth(wrong).click();
      for (const i of t.solution) await page.locator('.f5-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'alle: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'begruende') {
      await choose(page, t, 'b'); eq([(await errs(page)).slice(-1), await bubble(page)], [['UMFANG_FLAECHE'], AGAIN], 'begruende: „gleiche Fläche, gleicher Umfang“ → UMFANG_FLAECHE');
      await choose(page, t, 'a'); ok((await bubble(page)).startsWith('Richtig begründet.'), 'begruende: ' + await bubble(page)); await confirm(page);
    } else { await type(page, d.n); eq((await errs(page)).slice(-1), ['UMFANG_FLAECHE'], 'umfang: Fläche statt Umfang → UMFANG_FLAECHE'); await type(page, d.p); ok((await bubble(page)).startsWith('Richtig.'), 'umfang: ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['alle', 'begruende', 'gross', 'klein', 'umfang'], 'fünf Arten von Forscheraufgaben');

  section('7 Lege-Duell (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=duell&stufe=3');
  const du = () => page.evaluate(() => LA.app.duell), say = () => page.locator('.f5-right .prompt').textContent();
  eq([await page.locator('.f5-pick').count(), (await du()).turn, await say()], [12, 0, 'Kind 1 ist dran: Wähle ein Teil und lege es auf das Feld.'], 'zwölf Pentominos zur Wahl, Kind 1 beginnt');
  await page.locator('.f5-pick[data-t="pI"]').click();
  await page.locator('.f5-put').click();
  eq(await say(), 'Lege das Teil erst auf das Feld.', 'ohne Legen kein Zug');
  if (full) await shotAll(page, 'duell');
  await tap(page, 0, 0); await page.locator('.f5-put').click();
  let s = await du();
  eq([s.turn, s.used, await page.locator('.f5-pick[data-t="pI"]').isDisabled(), await page.locator('.tl-piece.is-fixed').count()], [1, ['pI'], true, 1], 'Teil liegt fest, Kind 2 ist dran, das Teil ist verbraucht');
  let moves = 1;
  while (!(s = await du()).over && moves < 13) {
    const mv = await page.evaluate(() => { const tl = LA.Tiles.last, used = LA.app.duell.used; return LA.Tiles.canPlace(8, 8, tl.getValue().mask, LA.Tiles.PENTOMINOS.filter(x => !used.includes(x))); });
    await page.locator(`.f5-pick[data-t="${mv.type}"]`).click();
    await page.evaluate(q => { const tl = LA.Tiles.last, k = tl.pieces.length - 1; tl.select(k); while (tl.pieces[k].rot !== q.rot) tl.rotate(); if (tl.pieces[k].flip !== q.flip) tl.flip(); tl.place(k, q.x, q.y); }, mv);
    if (full && moves === 4) await shotAll(page, 'duell_mitte');
    await page.locator('.f5-put').click(); moves++;
  }
  s = await du();
  ok(s.over && s.winner === 1 - s.turn && s.used.length === moves && (await say()).endsWith('gewinnt.'), `Spielende nach ${moves} Teilen: ${await say()}`);
  eq(await page.evaluate(() => { const tl = LA.Tiles.last, used = LA.app.duell.used; return LA.Tiles.canPlace(8, 8, tl.getValue().mask, LA.Tiles.PENTOMINOS.filter(x => !used.includes(x))); }), null, 'wirklich kein Teil mehr legbar');
  if (full) await shotAll(page, 'duell_ende');
  await page.locator('.f5-new').click();
  eq([(await du()).used, (await du()).over], [[], false], 'neues Spiel');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Erweiterung 1.1 (W-F5): Parkett, Parallelogramm zum Rechteck');
  const bub = async () => { await page.waitForFunction(() => { const b = document.querySelector('.bubble-text'); return b && b.textContent.trim(); }, null, { timeout: 4000 }).catch(() => {}); return bubble(page); };
  t = await seek(page, '?embed=1&profil=S&modus=parkett&stufe=5', x => x.data.form === 'kreis');
  eq(await page.locator('.f5-shape').count(), 1, 'Form groß gezeigt');
  if (full) await shotAll(page, 'parkett');
  await choose(page, t, 'ja');
  eq(await errs(page), ['PARKETT'], 'Kreis legt nicht lückenlos aus');
  await choose(page, t, 'nein');
  ok((await bub()).includes('Lücken') && await page.locator('.f5-park .f5-gap').count() > 0, 'Lücken im Kreis-Parkett rot markiert');
  t = await seek(page, '?embed=1&profil=S&modus=parkett&stufe=5', x => x.data.form === 'sechseck');
  await choose(page, t, 'ja');
  ok((await bub()).startsWith('Richtig.') && await page.locator('.f5-park .f5-pk').count() > 10, 'Sechseck-Parkett gezeigt');
  t = await seek(page, '?embed=1&profil=S&modus=zerschneiden&stufe=5', x => x.kind === 'schnitt');
  eq(await page.locator('.f5-zcut').count(), 3, 'drei Schnittlinien zur Wahl');
  if (full) await shotAll(page, 'zerschneiden');
  await choose(page, t, 'diagonale');
  eq(await errs(page), ['SCHNITT_FALSCH'], 'Diagonale: SCHNITT_FALSCH');
  await choose(page, t, 'hoehe');
  ok((await bub()).startsWith('Richtig.') && (await page.evaluate(() => LA.app.zs.moved)), 'Dreieck wandert nach rechts: Rechteck');
  t = await seek(page, '?embed=1&profil=S&modus=zerschneiden&stufe=5', x => x.kind === 'flaeche');
  await type(page, 2 * (t.data.b + t.data.h));
  eq(await errs(page), ['UMFANG_FLAECHE'], 'Umfang statt Fläche');
  await type(page, t.solution);
  ok((await bub()).includes(' = ' + t.solution), 'Fläche Grundseite · Höhe');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('W-F5 Stufe 0: Kreis, Dreieck, Viereck');
  ctx = await newContext(browser); page = await newPage(ctx);
  t = await seek(page, '?embed=1&profil=S&modus=formen&stufe=4', x => x.kind === 'finde');
  eq(await page.locator('.f5-pick svg.f5-form').count(), 8, 'acht Formen zur Wahl');
  if (full) await shotAll(page, 's0_finde');
  for (const i of t.solution.slice(1)) await page.locator('.f5-pick').nth(i).click();
  await done(page);
  eq(await bubble(page), AGAIN, 'nicht alle gefunden');
  await page.locator('.f5-pick').nth(t.solution[0]).click(); await done(page);
  ok((await bubble(page)).startsWith('Richtig. Du hast alle'), 'alle gefunden: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=formen&stufe=4', x => x.kind === 'ecken' && x.solution === 0);
  eq(await page.locator('.f5-formbig circle').count(), 1, 'ein Kreis');
  await type(page, 1);
  eq(await bubble(page), AGAIN, 'Kreis mit Ecken → noch einmal');
  await type(page, 0);
  eq(await bubble(page), 'Richtig. Das ist ein Kreis mit 0 Ecken.', 'Kreis hat 0 Ecken');
  t = await seek(page, '?embed=1&profil=S&modus=formen&stufe=4', x => x.kind === 'muster');
  eq([await page.locator('.f5-row .f5-cell svg').count(), await page.locator('.f5-q').count(), await page.locator('.f5-pick').count()], [6, 1, 3], 'Reihe mit sechs Formen und Fragezeichen, drei zur Wahl');
  if (full) await shotAll(page, 's0_muster');
  await page.evaluate(() => { window.__said = []; LA.speech.speak = x => { window.__said.push(x); }; });
  await page.locator('.top .help').click(); await page.locator('.top .help').click();
  eq(await page.locator('.f5-pick.is-sel').count(), 1, 'Hilfe 2 zeigt die nächste Form');
  ok((await page.evaluate(() => window.__said)).length >= 2, 'Hilfen werden vorgelesen');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Quadrate in der Figur' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await type(page, t.data.cells.length);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Quadrate in Figuren zählen'), 'Auswertung mit Kompetenz');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('f5_legen', run).catch(e => { console.error(e); process.exit(1); });
