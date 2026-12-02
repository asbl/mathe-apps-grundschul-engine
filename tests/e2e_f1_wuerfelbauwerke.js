/* E2E-Test für F1 Würfelbauwerke: node tests/e2e_f1_wuerfelbauwerke.js [--shots] [--webkit]
   Prüft Nachbauen (drehunabhängig), Würfel zählen mit Röntgenblick, Bauplan schreiben und bauen, passenden Bauplan, Ansichten,
   Bauen zu einer Vorderansicht, freies Bauen, Bau-Diktat, Forscheraufgaben, Bildrate bei 40 Würfeln und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'f1_wuerfelbauwerke.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.cu-face', '.cu-bar'], ['.f1-plan', '.f1-front'], ['.f1-dtop', '.f1-drow'], ['.f1-freeleft', '.f1-side']);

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
const built = page => page.evaluate(() => LA.Cubes.last.getValue());
/** Gebäude Würfel für Würfel antippen (über die Komponente, wie ein Fingertipp auf das Feld) */
const buildTo = (page, hgt) => page.evaluate(h => { const f = LA.Cubes.last; f.take = false; f.clear(); h.forEach((r, y) => r.forEach((v, x) => { for (let i = 0; i < v; i++) f.tap(y, x); })); }, hgt);
const rotate = h => h[0].map((_, y) => h.map((_, x) => h[h.length - 1 - x][y]));
const mirror = h => h.map(r => r.slice().reverse());
const count = h => h.flat().reduce((a, b) => a + b, 0);

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Frei bauen', 'Nachbauen', 'Wie viele Würfel?', 'Bauplan schreiben', 'Nach Bauplan bauen', 'Welcher Bauplan passt?', 'Ansichten', 'Mit n Würfeln', 'Bau-Diktat', 'Körper erkennen'], 'Standard: 10 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Raum-Fuchs'), 'Fuchs: Raum-Fuchs');

  section('2 Nachbauen');
  await start(page, '?embed=1&profil=S&modus=nachbauen&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.cu').count(), (await built(page)).count, await page.locator('.cu-btn').allTextContents()], [2, 0, ['Bauen', 'Wegnehmen', 'Alles weg']], 'Vorlage und leeres Baufeld mit Knöpfen');
  if (full) await shotAll(page, 'nachbauen');
  // echtes Antippen eines Bodenfeldes setzt einen Würfel, Wegnehmen nimmt ihn wieder
  const cell = page.locator('.f1-panel').nth(1).locator('.cu-cell[data-y="2"][data-x="0"]');
  await cell.click();
  eq((await built(page)).heights[2][0], 1, 'Antippen eines Feldes setzt einen Würfel');
  await page.locator('.f1-panel').nth(1).locator('.cu-top[data-y="2"][data-x="0"]').last().click();
  eq((await built(page)).heights[2][0], 2, 'Antippen des Turms setzt einen Würfel darauf');
  await page.locator('.cu-take').click();
  await page.locator('.f1-panel').nth(1).locator('.cu-top[data-y="2"][data-x="0"]').last().click();
  eq((await built(page)).heights[2][0], 1, 'Wegnehmen nimmt den obersten Würfel');
  await page.locator('.cu-clear').click();
  eq((await built(page)).count, 0, 'Alles weg');
  // Tastatur: Feld ansteuern, Eingabetaste setzt, Entf nimmt weg; der Fokus bleibt auf dem Feld
  await page.locator('.f1-panel').nth(1).locator('.cu-cell[data-y="1"][data-x="1"]').focus();
  await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  eq([(await built(page)).heights[1][1], await page.evaluate(() => document.activeElement.getAttribute('aria-label'))], [2, 'Feld Reihe 2, Platz 2: 2 Würfel'], 'Tastatur: Eingabetaste setzt Würfel');
  await page.keyboard.press('Delete'); await page.keyboard.press('Delete');
  eq((await built(page)).count, 0, 'Tastatur: Entf nimmt Würfel weg');
  await buildTo(page, mirror(d.target));
  await done(page);
  const mirrorSame = await page.evaluate(([a, b]) => LA.Cubes.same(a, b), [mirror(d.target), d.target]);
  if (!mirrorSame) eq([await errs(page), await bubble(page)], [['BAUPLAN_GESPIEGELT'], AGAIN], 'spiegelverkehrt gebaut → BAUPLAN_GESPIEGELT'); else await confirm(page).catch(() => {});
  if (mirrorSame) { await start(page, '?embed=1&profil=S&modus=nachbauen&stufe=2&seed=2'); }
  await buildTo(page, rotate(d.target));
  if (full) await shotAll(page, 'nachbauen_gedreht');
  await done(page);
  ok(['Richtig. Dein Gebäude ist dasselbe – nur gedreht.', `Richtig. Dein Gebäude hat dieselben ${count(d.target)} Würfel an denselben Plätzen.`].includes(await bubble(page)), 'Abnahme: gedreht gebautes Gebäude zählt als gleich: ' + await bubble(page));
  await start(page, '?embed=1&profil=S&modus=nachbauen&stufe=1&seed=3');
  t = await task(page);
  await done(page); await done(page); await done(page);
  await page.waitForFunction(n => LA.Cubes.last.getValue().count === n, count(t.data.target));
  eq([await bubble(page), (await built(page)).heights], [t.hints[1], t.data.target], 'Hilfe 2 baut das Gebäude vor');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('3 Wie viele Würfel?');
  t = await seek(page, '?embed=1&profil=S&modus=wieviele&stufe=5', x => x.data.n > x.data.vis);
  d = t.data;
  ok((await page.locator('.prompt').first().textContent()).includes('verdeckt') && await page.locator('.cu-bar').isHidden(), 'Gebäude zum Ansehen, Hinweis auf verdeckte Würfel');
  if (full) await shotAll(page, 'wieviele');
  await type(page, d.vis);
  eq([await errs(page), await bubble(page)], [['VERDECKT_VERGESSEN'], AGAIN], 'nur die sichtbaren Würfel gezählt → VERDECKT_VERGESSEN');
  await type(page, d.vis); await type(page, d.vis);
  ok(await page.evaluate(() => LA.Cubes.last.xray) && await page.locator('.cu-svg polygon[fill-opacity]').count() >= 3 * d.n, 'Hilfe 2: Röntgenblick zeigt alle Würfel');
  if (full) await shotAll(page, 'wieviele_roentgen');
  await start(page, '?embed=1&profil=S&modus=wieviele&stufe=1&seed=2');
  t = await task(page);
  await type(page, t.solution);
  eq(await bubble(page), `Richtig. Das Gebäude hat ${t.solution} Würfel.`, 'Stufe 1 ohne verdeckte Würfel');

  section('4 Bauplan schreiben');
  await start(page, '?embed=1&profil=S&modus=planschreiben&stufe=3&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.f1-cell').count(), await page.locator('.f1-front').textContent()], [9, 'vorn'], 'leerer Bauplan 3 × 3 mit „vorn“');
  const setPlan = async h => { for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const c = page.locator('.f1-cell').nth(y * 3 + x); for (let i = 0; i < 4 && (await c.textContent() || '0') !== String(h[y][x]); i++) await c.click(); } };
  await page.locator('.f1-cell').first().click(); await page.locator('.f1-cell').first().click();
  eq(await page.locator('.f1-cell').first().textContent(), '2', 'Antippen zählt das Feld hoch');
  await setPlan(mirror(d.target));
  if (full) await shotAll(page, 'planschreiben');
  await done(page);
  eq([await errs(page), await bubble(page)], [['BAUPLAN_GESPIEGELT'], AGAIN], 'Plan spiegelverkehrt → BAUPLAN_GESPIEGELT');
  await setPlan(d.target); await done(page);
  eq(await bubble(page), 'Richtig. Der Bauplan passt zum Gebäude.', 'Bauplan richtig');
  if (full) await shotAll(page, 'planschreiben_richtig');

  section('5 Nach Bauplan bauen');
  await start(page, '?embed=1&profil=S&modus=nachplan&stufe=3&seed=3');
  t = await task(page); d = t.data;
  eq((await page.locator('.f1-cell').allTextContents()).map(x => +x || 0), d.target.flat(), 'Bauplan mit Höhenzahlen');
  await buildTo(page, d.target);
  if (full) await shotAll(page, 'nachplan');
  await done(page);
  eq(await bubble(page), `Richtig. Das Gebäude passt zum Bauplan.`, 'nach Plan gebaut');

  section('6 Welcher Bauplan passt?');
  await start(page, '?embed=1&profil=S&modus=welcherplan&stufe=3&seed=2');
  t = await task(page); d = t.data;
  eq(await page.locator('.f1-card').count(), 3, 'drei Baupläne');
  if (full) await shotAll(page, 'welcherplan');
  await page.locator('.f1-card').nth(d.order.indexOf('b')).click(); await done(page);
  eq(await errs(page), ['BAUPLAN_GESPIEGELT'], 'gespiegelten Plan gewählt → BAUPLAN_GESPIEGELT');
  await page.locator('.f1-card').nth(d.order.indexOf('a')).click(); await done(page);
  eq(await bubble(page), 'Richtig. Dieser Bauplan passt zum Gebäude.', 'passender Plan');
  await start(page, '?embed=1&profil=S&modus=welcherplan&stufe=5&seed=2');
  eq(await page.locator('.f1-cards .f1-front').count(), 0, 'Stufe 5: gedrehte Pläne ohne „vorn“');
  if (full) await shotAll(page, 'welcherplan_gedreht');

  section('7 Ansichten');
  await start(page, '?embed=1&profil=S&modus=ansichten&stufe=4&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.f1-card').count(), await page.locator('.f1-card').nth(d.order.indexOf('a')).locator('.f1-shcol').count()], [3, d.views.a.length], 'drei Schattenbilder');
  if (full) await shotAll(page, 'ansichten');
  await page.locator('.f1-card').nth(d.order.indexOf('b')).click(); await done(page);
  eq([await errs(page), await bubble(page)], [['ANSICHT_SEITE'], AGAIN], 'Ansicht der anderen Seite → ANSICHT_SEITE');
  await page.locator('.f1-card').nth(d.order.indexOf('a')).click(); await done(page);
  eq(await bubble(page), `Richtig. So sieht das Gebäude ${d.vars.side} aus.`, 'richtige Ansicht');

  section('8 Mit n Würfeln');
  await start(page, '?embed=1&profil=S&modus=mitn&stufe=4&seed=2');
  t = await task(page); d = t.data;
  eq(await page.locator('.f1-state').textContent(), `Würfel: 0 von ${d.n}`, 'Zähler der gesetzten Würfel');
  const bare = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; d.f.forEach((v, x) => { bare[2][x] = v; });
  await buildTo(page, bare);
  if (full) await shotAll(page, 'mitn');
  await done(page);
  eq(await bubble(page), AGAIN, 'Ansicht stimmt, aber zu wenige Würfel');
  const mine = bare.map(r => r.slice()); let left = d.n - count(bare); for (let x = 0; x < d.f.length && left; x++) { const add = Math.min(left, d.f[x]); mine[1][x] = add; left -= add; } for (let x = 0; x < d.f.length && left; x++) { const add = Math.min(left, d.f[x]); mine[0][x] = add; left -= add; }
  await buildTo(page, mine);
  eq(await page.locator('.f1-state').textContent(), `Würfel: ${d.n} von ${d.n}`, 'alle Würfel verbaut');
  await done(page);
  eq(await bubble(page), `Richtig. ${d.n} Würfel, und von vorn passt die Ansicht.`, 'eigene Lösung zählt');
  if (full) await shotAll(page, 'mitn_richtig');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('10 Raum-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=5&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'finde') {
      for (const i of t.solution) await page.locator('.f1-six .f1-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'finde alle gedrehten Pläne: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await choose(page, t, 'b');
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await choose(page, t, 'a');
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else {
      if (t.kind === 'anzahl') { await page.evaluate(() => LA.Cubes.last.tap(1, 1)); eq((await built(page)).count, 1, 'Baufeld zum Ausprobieren'); }
      await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page);
    }
  }
  eq([...kinds].sort(), ['anzahl', 'finde', 'minmax', 'treppe', 'warum'], 'fünf Arten von Forscheraufgaben');

  section('1 Frei bauen: Bauplan und Ansichten laufen mit, Drehen, 40 Würfel');
  await page.goto(URL0 + '?embed=1&profil=S&modus=frei&stufe=3');
  await buildTo(page, [[0, 0, 0, 0], [0, 3, 1, 0], [0, 2, 0, 0], [0, 0, 0, 0]]);
  let fr = await page.evaluate(() => LA.app.free);
  eq([fr.count, fr.front, fr.right, (await page.locator('.f1-side .f1-cell').allTextContents()).map(x => +x || 0), await page.locator('.f1-state').textContent()], [6, [0, 3, 1, 0], [0, 2, 3, 0], [0, 0, 0, 0, 0, 3, 1, 0, 0, 2, 0, 0, 0, 0, 0, 0], '6 Würfel'], 'Bauplan und Ansichten zeigen dasselbe Gebäude');
  if (full) await shotAll(page, 'frei');
  await page.locator('.cu-turn').click();
  fr = await page.evaluate(() => LA.app.free);
  eq([fr.count, fr.turns, fr.heights], [6, 1, rotate([[0, 0, 0, 0], [0, 3, 1, 0], [0, 2, 0, 0], [0, 0, 0, 0]])], 'Drehen um eine Vierteldrehung; der Bauplan dreht mit');
  if (full) await shotAll(page, 'frei_gedreht');
  await page.locator('.f1-xray').click();
  ok(await page.evaluate(() => LA.Cubes.last.xray), 'Röntgenblick an');
  // Abnahme: flüssig bis 40 Würfel – Zeit für 30 Neuzeichnungen
  await buildTo(page, [[4, 4, 3, 3], [3, 2, 2, 3], [3, 2, 2, 2], [2, 2, 2, 1]]);
  const perf = await page.evaluate(() => { const f = LA.Cubes.last, t0 = performance.now(); for (let i = 0; i < 30; i++) f.render(); return { n: f.getValue().count, ms: (performance.now() - t0) / 30 }; });
  ok(perf.n === 40 && perf.ms < 16, `Abnahme: 40 Würfel werden in ${perf.ms.toFixed(1)} ms neu gezeichnet (unter 16 ms je Bild)`);
  if (full) await shotAll(page, 'frei_40');

  section('9 Bau-Diktat (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=diktat&stufe=3');
  const dk = () => page.evaluate(() => LA.app.diktat), say = () => page.locator('.f1-dtop .prompt').textContent(), go = () => page.locator('.f1-go').click();
  let s = await dk();
  eq([s.phase, s.covered, await page.locator('.f1-go').textContent()], ['look', false, 'Zudecken'], 'Kind 1 sieht das Gebäude');
  if (full) await shotAll(page, 'diktat_start');
  await go();
  s = await dk();
  ok(s.phase === 'build' && s.covered && await page.locator('.f1-drow .f1-panel').first().locator('.cover').isVisible(), 'Gebäude ist zugedeckt, Kind 2 baut');
  await buildTo(page, s.target.map((r, y) => r.map((v, x) => (y === 0 && x === 0 ? (v ? v - 1 : 1) : v))));
  if (full) await shotAll(page, 'diktat_bauen');
  await go();
  eq([await say(), (await dk()).covered], ['Die Gebäude sind noch verschieden. Vergleicht Turm für Turm.', false], 'Vergleichen deckt auf und meldet den Unterschied');
  await buildTo(page, rotate(s.target));
  await go();
  eq([(await dk()).phase, await say(), await page.locator('.f1-go').textContent()], ['done', 'Die Gebäude sind gleich. Jetzt tauscht ihr die Rollen.', 'Neues Gebäude'], 'gleiches Gebäude (auch gedreht) wird erkannt');
  if (full) await shotAll(page, 'diktat_gleich');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('W-F1 Stufe 0: Kugel, Würfel, Quader erkennen, Was rollt?');
  ctx = await newContext(browser); page = await newPage(ctx);
  const card = i => page.locator('.f1-card').nth(i);
  t = await seek(page, '?embed=1&profil=S&modus=koerper&stufe=6', x => x.kind === 'finde' && x.data.items.some(id => ['ball', 'kugelgelb', 'wuerfelbild'].includes(id)));
  d = t.data;
  eq([await page.locator('.f1-card').count(), await page.locator('.f1-card .sym-img').count() >= 1, await page.locator('.f1-card svg.f1-solid').count() + await page.locator('.f1-card .sym-img').count()], [3, true, 3], 'drei Karten: Bilder und gezeichnete Körper');
  if (full) await shotAll(page, 's0_finde');
  await page.evaluate(() => { window.__said = []; LA.speech.speak = x => { window.__said.push(x); }; });
  await card((d.order.indexOf(t.solution) + 1) % 3).click(); await done(page);
  eq(await bubble(page), AGAIN, 'falscher Körper');
  await page.locator('.top .help').click();
  ok((await page.evaluate(() => window.__said)).length > 0, 'Hilfe wird vorgelesen (Stufe „vorlesen“)');
  await card(d.order.indexOf(t.solution)).click(); await done(page);
  eq(await bubble(page), 'Richtig. Das ist ' + { kugel: 'die Kugel', wuerfel: 'der Würfel', quader: 'der Quader' }[t.solution] + '.', 'richtiger Körper');
  t = await seek(page, '?embed=1&profil=S&modus=koerper&stufe=6', x => x.kind === 'welcher');
  eq([await page.locator('.f1-big').count(), await page.locator('.f1-kolabel').allTextContents().then(a => a.slice().sort())], [1, ['Kugel', 'Quader', 'Würfel']], 'ein Gegenstand, darunter Kugel, Würfel und Quader zur Wahl');
  if (full) await shotAll(page, 's0_welcher');
  await card(t.data.order.indexOf(t.solution)).click(); await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Gegenstand dem Körper zugeordnet');
  t = await seek(page, '?embed=1&profil=S&modus=koerper&stufe=6', x => x.kind === 'rollt');
  eq(await page.locator('.prompt').first().textContent(), 'Was rollt? Tippe es an.', 'Frage „Was rollt?“');
  await page.locator('.top .help').click(); await page.locator('.top .help').click();
  eq(await page.locator('.f1-card.is-sel').count(), 1, 'Hilfe 2 zeigt die Kugel');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Welcher Bauplan passt?' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await page.locator('.f1-card').nth(t.data.order.indexOf('b')).click(); await done(page);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Baupläne lesen und schreiben') && body.includes('spiegelverkehrt'), 'Auswertung mit Kompetenz und Fehlertyp BAUPLAN_GESPIEGELT');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('f1_wuerfelbauwerke', run).catch(e => { console.error(e); process.exit(1); });
