/* E2E-Test für F3 Geobrett: node tests/e2e_f3_geobrett.js [--shots] [--webkit]
   Prüft Nachspannen (auch gedreht), Formen spannen, Spiegeln, Flächen vergleichen, freies Spannen (Brettgröße, Farben, Löschen),
   Geobrett-Diktat, Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'f3_geobrett.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.gb-face', '.gb-bar'], ['.f3-left', '.f3-right'], ['.f3-dtop', '.f3-drow']);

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
const peg = (page, v, scope) => page.locator((scope || '') + ` .gb:not(.is-static) .gb-hit[data-x="${v[0]}"][data-y="${v[1]}"]`);
/** Figur spannen: Nägel nacheinander antippen, der erste Nagel schließt */
const span = async (page, fig, scope) => { for (const v of fig) await peg(page, v, scope).click(); await peg(page, fig[0], scope).click(); };
const val = page => page.evaluate(() => LA.Geoboard.last.getValue());
const shiftIn = (fig, n) => { const mx = Math.min(...fig.map(v => v[0])), my = Math.min(...fig.map(v => v[1])); return fig.map(v => [v[0] - mx, v[1] - my]); };
const same = (page, a, b, how) => page.evaluate(([x, y, h]) => LA.Geoboard.same(x, y, h), [a, b, how]);

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, v;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Frei spannen', 'Nachspannen', 'Formen spannen', 'Spiegeln an einer Achse', 'Flächen vergleichen', 'Geobrett-Diktat', 'Gleiche Fläche – anderer Umfang'], 'Standard: 7 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Geobrett-Fuchs'), 'Fuchs: Geobrett-Fuchs');

  section('2 Nachspannen');
  await start(page, '?embed=1&profil=S&modus=nachspannen&stufe=1&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.gb').count(), await page.locator('.gb:not(.is-static) .gb-hit').count(), await page.locator('.gb-btn').allTextContents()], [2, d.n * d.n, ['Zurück', 'Alles weg']], 'Vorlage und eigenes Brett mit Knöpfen');
  if (full) await shotAll(page, 'nachspannen');
  await done(page);
  eq([await errs(page), await bubble(page)], [['SONST'], AGAIN], 'ohne Figur: Rückmeldung ohne besonderen Fehlertyp');
  await peg(page, [0, 0]).click(); await peg(page, [1, 0]).click();
  eq((await val(page)).open, [[0, 0], [1, 0]], 'zwei Nägel angetippt: offener Gummi');
  if (full) await shotAll(page, 'nachspannen_offen');
  await done(page);
  eq(await errs(page), ['SONST', 'FIGUR_OFFEN'], 'offener Gummi → FIGUR_OFFEN');
  await page.locator('.gb-undo').click();
  eq((await val(page)).open, [[0, 0]], 'Zurück nimmt den letzten Nagel weg');
  await page.locator('.gb-clear').click();
  eq((await val(page)).bands.length, 0, 'Alles weg');
  // Ziehen von Nagel zu Nagel spannt eine Linie
  const b1 = await peg(page, [0, 1]).boundingBox(), b2 = await peg(page, [2, 1]).boundingBox();
  await page.mouse.move(b1.x + b1.width / 2, b1.y + b1.height / 2); await page.mouse.down(); await page.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2, { steps: 5 }); await page.mouse.up();
  eq((await val(page)).open, [[0, 1], [2, 1]], 'Ziehen von Nagel zu Nagel spannt eine Linie');
  await page.locator('.gb-clear').click();
  // Tastatur: Nagel ansteuern und mit der Eingabetaste antippen
  await peg(page, [1, 1]).focus(); await page.keyboard.press('Enter');
  eq((await val(page)).open, [[1, 1]], 'Tastatur: Eingabetaste tippt den Nagel an');
  await page.locator('.gb-clear').click();
  await span(page, shiftIn(d.target));
  eq([(await val(page)).figures.length, (await val(page)).open], [1, null], 'der erste Nagel schließt die Figur');
  if (full) await shotAll(page, 'nachspannen_figur');
  await done(page);
  eq(await bubble(page), 'Richtig. Deine Figur sieht genauso aus wie die Vorlage.', 'nachgespannt (verschoben zählt)');
  await start(page, '?embed=1&profil=S&modus=nachspannen&stufe=3&seed=3');
  t = await task(page); d = t.data;
  await span(page, d.fig);
  if (full) await shotAll(page, 'nachspannen_gedreht');
  await done(page);
  eq([await errs(page), await bubble(page)], [['FIGUR_GEDREHT'], AGAIN], 'nicht gedreht → FIGUR_GEDREHT');
  await span(page, d.target);
  eq((await val(page)).figures.length, 1, 'eine neue Figur ersetzt die alte');
  await done(page);
  eq(await bubble(page), 'Richtig. Deine Figur ist die Vorlage, eine Vierteldrehung nach rechts gedreht.', 'gedreht nachgespannt');
  await start(page, '?embed=1&profil=S&modus=nachspannen&stufe=2&seed=4');
  t = await task(page);
  await done(page); await done(page); await done(page);
  await page.waitForFunction(() => LA.Geoboard.last.getValue().figures.length === 1);
  eq([await bubble(page), await same(page, (await val(page)).figures[0], t.data.target, 'exact')], [t.hints[1], true], 'Hilfe 2 spannt die Figur vor');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('3 Formen spannen');
  t = await seek(page, '?embed=1&profil=S&modus=formen&stufe=1', x => x.data.id === 'quadrat');
  if (full) await shotAll(page, 'formen');
  await span(page, [[0, 0], [2, 0], [0, 2]]); await done(page);
  eq([await errs(page), await bubble(page)], [['FORM_ECKEN'], AGAIN], 'Dreieck statt Quadrat → FORM_ECKEN');
  await span(page, [[0, 0], [3, 0], [3, 1], [0, 1]]); await done(page);
  eq(await errs(page), ['FORM_ECKEN', 'FORM_EIGENSCHAFT'], 'Rechteck statt Quadrat → FORM_EIGENSCHAFT');
  await span(page, [[1, 0], [2, 1], [1, 2], [0, 1]]);
  if (full) await shotAll(page, 'formen_schraeg');
  await done(page);
  eq(await bubble(page), 'Richtig. Deine Figur ist ein Quadrat mit 2 Kästchen.', 'Abnahme: schräg stehendes Quadrat wird erkannt');
  t = await seek(page, '?embed=1&profil=S&modus=formen&stufe=2', x => x.data.id === 'dreieck_a' && x.data.a === 3);
  await span(page, [[0, 0], [2, 0], [0, 2]]); await done(page);
  eq(await errs(page), ['FORM_EIGENSCHAFT'], 'Dreieck mit falscher Fläche → FORM_EIGENSCHAFT');
  await span(page, [[1, 0], [4, 3], [1, 2]]); await done(page);
  eq(await bubble(page), 'Richtig. Deine Figur ist ein Dreieck mit 3 Kästchen.', 'eigenes Dreieck mit 3 Kästchen zählt');

  section('4 Spiegeln an einer Achse');
  await start(page, '?embed=1&profil=S&modus=spiegeln&stufe=3&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.gb-axis').count(), await page.locator('.gb-band.gb-fixed').count()], [1, 1], 'Vorlage und gestrichelte Spiegelachse');
  if (full) await shotAll(page, 'spiegeln');
  const far = Math.max(...d.fig.map(p => p[0])), moved = d.fig.map(p => [p[0] + d.n - 1 - far, p[1]]);
  await span(page, moved); await done(page);
  eq([await errs(page), await bubble(page)], [['SPIEGEL_VERSCHOBEN'], AGAIN], 'verschoben statt gespiegelt → SPIEGEL_VERSCHOBEN');
  await span(page, d.target);
  if (full) await shotAll(page, 'spiegeln_figur');
  await done(page);
  eq(await bubble(page), 'Richtig. Jede Ecke ist genauso weit von der Achse entfernt wie ihr Spiegelbild.', 'gespiegelt');

  section('5 Flächen vergleichen');
  t = await seek(page, '?embed=1&profil=S&modus=flaechen&stufe=3', x => x.solution !== 'gleich');
  eq([await page.locator('.gb.is-static').count(), await page.locator('.f3-label').allTextContents(), await page.locator('.choice').count()], [2, ['Blau', 'Grün'], 3], 'zwei Figuren mit Namen, drei Antworten');
  if (full) await shotAll(page, 'flaechen');
  await choose(page, t, 'gleich');
  eq(await bubble(page), AGAIN, 'falsch verglichen');
  await choose(page, t, t.solution);
  eq(await bubble(page), `Richtig. Blau: ${t.data.vars.a}, Grün: ${t.data.vars.b}.`, 'richtig verglichen, Flächen werden genannt');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('7 Geobrett-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'finde' || t.kind === 'gleich') {
      const wrong = [0, 1, 2, 3, 4, 5].find(i => !t.solution.includes(i));
      await page.locator('.f3-card').nth(wrong).click(); await done(page);
      eq(await bubble(page), AGAIN, t.kind + ': falsche Auswahl');
      await page.locator('.f3-card').nth(wrong).click();
      for (const i of t.solution) await page.locator('.f3-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await choose(page, t, ['ja', 'raute', 'rechteck'].find(x => x !== t.solution));
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await choose(page, t, t.solution);
      eq(await bubble(page), 'Richtig begründet.', 'Begründung gewählt'); await confirm(page);
    } else {
      if (t.kind === 'quadrate' || t.kind === 'dreiecke') { await span(page, [[0, 0], [1, 0], [1, 1]]); eq((await val(page)).figures.length, 1, 'Brett zum Ausprobieren'); }
      await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page);
    }
  }
  eq([...kinds].sort(), ['dreiecke', 'finde', 'flaeche', 'gleich', 'quadrate', 'warum'], 'sechs Arten von Forscheraufgaben');

  section('1 Frei spannen: Farben, Formen, Brettgröße');
  await page.goto(URL0 + '?embed=1&profil=S&modus=frei&stufe=2');
  await span(page, [[0, 0], [2, 0], [2, 2], [0, 2]]);
  await page.locator('.gb-color').nth(1).click();
  await span(page, [[3, 1], [4, 3], [2, 4]]);
  let fr = await page.evaluate(() => LA.app.free);
  eq([fr.infos.map(i => i.name), fr.bands.map(b => b.color), await page.locator('.f3-list li').allTextContents()], [['quadrat', 'dreieck'], [0, 1], ['Rot: Quadrat · 4 Ecken · 4 Kästchen · Umfang 8 Kästchenlängen', 'Blau: Dreieck · 3 Ecken · 2½ Kästchen · Umfang: schräge Seiten, nicht in ganzen Kästchen messbar']], 'zwei Figuren in zwei Farben mit Form, Ecken, Fläche und Umfang (W-F3)');
  if (full) await shotAll(page, 'frei');
  // Gummi antippen: auswählen, Farbe ändern, löschen
  const tapBand = async () => { const p0 = await peg(page, [0, 0]).boundingBox(), p1 = await peg(page, [1, 1]).boundingBox(); await page.mouse.click((p0.x + p0.width / 2 + p1.x + p1.width / 2) / 2, (p0.y + p0.height / 2 + p1.y + p1.height / 2) / 2); };
  await tapBand();
  ok(await page.locator('.gb-band.is-sel').count() === 1 && await page.locator('.gb-clear').textContent() === 'Gummi weg', 'Gummi angetippt (in der Mitte eines Kästchens): ausgewählt');
  await page.locator('.gb-color').nth(2).click();
  eq((await page.evaluate(() => LA.app.free)).bands.map(b => b.color), [2, 1], 'Farbe des gewählten Gummis geändert');
  await tapBand();
  eq(await page.locator('.gb-band.is-sel').count(), 0, 'noch einmal antippen hebt die Auswahl auf');
  await page.locator('.gb-pick').click();
  ok(await page.locator('.gb-band.is-sel').count() === 1, 'Knopf „Gummi wählen“ wählt den ersten Gummi');
  await page.locator('.gb-clear').click();
  eq((await page.evaluate(() => LA.app.free)).infos.map(i => i.name), ['dreieck'], 'gewählter Gummi gelöscht');
  await page.locator('.f3-step').nth(1).click(); await page.locator('.f3-step').nth(1).click();
  eq([await page.locator('.gb-hit').count(), await page.locator('.f3-size').textContent(), await page.locator('.f3-step').nth(1).isDisabled()], [49, 'Brett: 7 mal 7 Nägel', true], 'Brett bis 7 × 7 einstellbar');
  if (full) await shotAll(page, 'frei_7');
  for (let i = 0; i < 4; i++) await page.locator('.f3-step').first().click();
  eq([await page.locator('.gb-hit').count(), await page.locator('.f3-step').first().isDisabled()], [9, true], 'kleinstes Brett 3 × 3');

  section('6 Geobrett-Diktat (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=diktat&stufe=2');
  const dk = () => page.evaluate(() => LA.app.diktat), say = () => page.locator('.f3-dtop .prompt').textContent(), go = () => page.locator('.f3-go').click();
  let s = await dk();
  eq([s.phase, s.covered, await page.locator('.f3-go').textContent()], ['look', false, 'Zudecken'], 'Kind 1 sieht die Figur');
  if (full) await shotAll(page, 'diktat_start');
  await go();
  s = await dk();
  ok(s.phase === 'build' && s.covered && await page.locator('.f3-drow .f3-panel').first().locator('.cover').isVisible(), 'Figur ist zugedeckt, Kind 2 spannt');
  await span(page, [[0, 0], [1, 0], [0, 1]], '.f3-drow');
  if (full) await shotAll(page, 'diktat_spannen');
  await go();
  eq([await say(), (await dk()).covered], ['Die Figuren sind noch verschieden. Vergleicht Ecke für Ecke.', false], 'Vergleichen deckt auf und meldet den Unterschied');
  await span(page, s.target, '.f3-drow');
  await go();
  eq([(await dk()).phase, await say(), await page.locator('.f3-go').textContent()], ['done', 'Die Figuren sind gleich. Jetzt tauscht ihr die Rollen.', 'Neue Figur'], 'gleiche Figur wird erkannt');
  if (full) await shotAll(page, 'diktat_gleich');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Erweiterung 1.1 (W-F3): Gleiche Fläche – anderer Umfang');
  let tg = await seek(page, '?embed=1&profil=S&modus=gleichflaeche&stufe=4', x => x.data.p === 8);
  ok((await page.locator('.f3-live').first().textContent()).includes('Umfang 8'), 'Vorlage mit Fläche und Umfang: ' + await page.locator('.f3-live').first().textContent());
  await span(page, tg.data.fig, '.f3-panel:last-child');
  ok((await page.locator('.f3-live').last().textContent()).includes('Umfang 8'), 'eigene Figur: Fläche und Umfang live');
  if (full) await shotAll(page, 'gleichflaeche');
  await done(page);
  eq(await errs(page), ['UMFANG_GLEICH'], 'gleiche Figur: UMFANG_GLEICH');
  tg = await seek(page, '?embed=1&profil=S&modus=gleichflaeche&stufe=4', x => x.data.p === 8);
  await span(page, tg.solution, '.f3-panel:last-child');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'gleiche Fläche, anderer Umfang gespannt');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Nachspannen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  await peg(page, [0, 0]).click(); await peg(page, [1, 0]).click(); await done(page);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Figuren spannen und nachspannen') && body.includes('Figur nicht geschlossen'), 'Auswertung mit Kompetenz und Fehlertyp FIGUR_OFFEN');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('f3_geobrett', run).catch(e => { console.error(e); process.exit(1); });
