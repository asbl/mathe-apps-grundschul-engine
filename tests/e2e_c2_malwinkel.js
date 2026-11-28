/* E2E-Test für C2 Punktefeld mit Malwinkel: node tests/e2e_c2_malwinkel.js [--shots] [--webkit]
   Prüft das Feld (Malwinkel rastet auf Punkte ein, Zerlegungslinie nur zwischen Reihen, Drehen, Tastatur), jede Übungsform mit richtigen
   und falschen Antworten, das Partnerspiel und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'c2_malwinkel.html');
groups.push(['.c2-mat', '.c2-side'], ['.c2-zone', '.stage'], ['.prompt-row', '.slots'], ['.slots', '.numpad'], ['.c2-term', '.c2-group']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: JSON.parse(JSON.stringify(t.solution)), rep: !!t.rep, data: JSON.parse(JSON.stringify(t.data)), type: t.answerType, hints: t.hints.map(h => h.text), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const keys = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
const slots = async (page, vals) => { for (let i = 0; i < vals.length; i++) { await page.locator('.slot').nth(i).click(); await keys(page, vals[i]); } await page.locator('.np-ok').click(); };
const confirm = page => page.locator('.np-ok:visible, .confirm-box .btn').first().click();
const auto = async page => { await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task))); await confirm(page); };
const next = async page => { const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else await page.locator('.confirm-box .btn, .np-ok:visible').last().click(); };
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const lastLog = page => page.evaluate(() => { const l = LA.shell.session.pdata.log; return l[l.length - 1]; });
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };
const done = page => page.locator('.entry .btn-go').click();
const V = page => page.evaluate(() => LA.DotField.last.getValue());
/** Bildschirmpunkt zu einer Stelle im Feld: Punkt (Reihe, Spalte ab 1), dazu ein Versatz in Feld-Einheiten */
const at = (page, row, col, dx, dy) => page.evaluate(([row, col, dx, dy]) => { const f = LA.DotField.last, D = LA.DotField, p = new DOMPoint(D.center(col - 1) + (dx || 0), D.center(row - 1) + (dy || 0)).matrixTransform(f.svg.getScreenCTM()); return { x: p.x, y: p.y }; }, [row, col, dx || 0, dy || 0]);
const tapDot = async (page, row, col, dx, dy) => { const p = await at(page, row, col, dx, dy); await page.mouse.click(p.x, p.y); };
const dragTo = async (page, r0, c0, r1, c1) => { const a = await at(page, r0, c0), b = await at(page, r1, c1, 9, -8); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 5 }); await page.mouse.move(b.x, b.y, { steps: 5 }); await page.mouse.up(); };
const inside = page => page.locator('.df-dot.is-in').count();
const AGAIN = 'Schau noch einmal genau hin.';

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Malwinkel erkunden', 'Zeige die Aufgabe', 'Welche Aufgabe siehst du?', 'Kernaufgaben finden', 'Zerlegen', 'Nachbaraufgaben', 'Augen zu', 'Blitz-Reihe', 'Malwinkel-Duell'], 'Standard: 9 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Malforscher'), 'Fuchs: Malforscher');

  section('1 Malwinkel erkunden: Feld, Winkel, Linie, Drehen');
  await page.goto(URL0 + '?embed=1&profil=S&modus=erkunden&stufe=6');
  eq([await page.locator('.df-dot').count(), await inside(page), await page.locator('.c2-term').textContent()], [100, 12, '3 · 4 = 12'], 'Hunderterfeld, Winkel zeigt 3 · 4');
  ok(await page.evaluate(() => { const D = LA.DotField; return D.center(5) - D.center(4) > D.center(4) - D.center(3); }), 'Fünferlücke im Feld');
  await tapDot(page, 6, 7, 10, -9);
  eq([(await V(page)).r, (await V(page)).c, await inside(page), await page.locator('.c2-term').textContent()], [6, 7, 42, '6 · 7 = 42'], 'neben einen Punkt getippt: der Winkel rastet auf den Punkt ein');
  await dragTo(page, 6, 7, 4, 9);
  eq([(await V(page)).r, (await V(page)).c, await inside(page)], [4, 9, 36], 'Winkel gezogen: rastet auf 4 · 9 ein, außerhalb ist alles abgedeckt');
  await page.locator('.df-svg').focus();
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowLeft');
  eq([(await V(page)).r, (await V(page)).c], [7, 8], 'Tastatur: Pfeile verstellen den Winkel');
  if (full) await shotAll(page, 'erkunden_winkel');
  await page.locator('.c2-opt', { hasText: 'Linie setzen' }).click();
  await tapDot(page, 5, 3);
  eq([(await V(page)).split, (await V(page)).parts, await page.locator('.c2-parts').textContent()], [{ dir: 'h', at: 5 }, [[5, 8], [2, 8]], '5 · 8 + 2 · 8 = 56'], 'Zerlegungslinie unter der 5. Reihe: zwei Teilaufgaben');
  eq(await page.evaluate(() => [...new Set([...document.querySelectorAll('.df-dot.is-in')].map(e => e.getAttribute('fill')))].length), 2, 'das Feld teilt sich farbig');
  if (full) await shotAll(page, 'erkunden_linie');
  await tapDot(page, 7, 3);
  eq((await V(page)).split, { dir: 'h', at: 5 }, 'unter der letzten Reihe gibt es keine Linie (nur zwischen zwei Reihen)');
  await tapDot(page, 9, 3);
  eq((await V(page)).split, { dir: 'h', at: 5 }, 'außerhalb des Winkels lässt sich keine Linie setzen');
  await page.locator('.c2-opt', { hasText: 'Linie längs' }).click();
  await tapDot(page, 2, 5);
  eq([(await V(page)).split, (await V(page)).parts], [{ dir: 'v', at: 5 }, [[7, 5], [7, 3]]], 'Linie längs: 7 · 5 und 7 · 3');
  await page.locator('.c2-turn').click();
  await page.waitForTimeout(450);
  eq([(await V(page)).r, (await V(page)).c, (await V(page)).split, await page.locator('.c2-term').textContent()], [8, 7, { dir: 'h', at: 5 }, '8 · 7 = 56'], 'Drehen: Tauschaufgabe 8 · 7, die Linie dreht mit');
  if (full) await shotAll(page, 'erkunden_gedreht');
  await page.locator('.c2-group .btn', { hasText: 'Linie weg' }).click();
  eq((await V(page)).split, null, 'Linie weg');
  await page.goto(URL0 + '?werkzeug=1');
  ok(await page.locator('.df-dot').count() === 100 && await page.locator('.c2-turn').count() === 1, 'Werkzeugmodus zeigt das Feld');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Zeige die Aufgabe');
  t = await seek(page, '?embed=1&profil=S&modus=zeige&stufe=6', x => x.data.r !== x.data.c && x.data.r < 10 && x.data.c < 10);
  d = t.data;
  eq([(await V(page)).r, (await V(page)).c], [1, 1], 'Winkel beginnt bei 1 · 1');
  await tapDot(page, d.r + 1, d.c);
  if (full) await shotAll(page, 'zeige');
  await done(page);
  eq([await errs(page), await bubble(page)], [['REIHE_VERSPRUNG'], AGAIN], 'eine Reihe zu viel → REIHE_VERSPRUNG');
  await tapDot(page, d.c, d.r);
  await done(page);
  ok((await bubble(page)).startsWith(`Du zeigst ${d.c} · ${d.r}.`), 'Tauschaufgabe gezeigt: richtig mit Hinweis');
  eq([(await lastLog(page)).ok, (await lastLog(page)).obs], [true, ['TAUSCH']], 'Beobachtung TAUSCH');
  await confirm(page);
  t = await task(page); d = t.data;
  await tapDot(page, d.r, d.c);
  await done(page);
  eq(await bubble(page), `Richtig. ${d.r} Reihen mit je ${d.c}: ${d.r} · ${d.c} = ${d.r * d.c}.`, 'Lob');
  if (full) await shotAll(page, 'zeige_richtig');

  section('3 Welche Aufgabe siehst du?');
  t = await seek(page, '?embed=1&profil=F&modus=siehst&stufe=6', x => x.data.r !== x.data.c);
  d = t.data;
  eq(await inside(page), d.r * d.c, 'Feld zeigt die Aufgabe');
  if (full) await shotAll(page, 'siehst');
  await slots(page, [d.r, d.c, d.r + d.c]);
  eq(await errs(page), ['ADDIERT_FAKTOREN'], 'Faktoren addiert → ADDIERT_FAKTOREN');
  await slots(page, [d.r, d.c, d.r * d.c]);
  eq(await bubble(page), `Richtig. ${d.r} Reihen mit je ${d.c}: ${d.r} · ${d.c} = ${d.r * d.c}.`, 'Lob');
  t = await seek(page, '?embed=1&profil=S&modus=siehst&stufe=6', x => x.kind === 'blitz');
  ok(!(await page.locator('.c2-mat .cover').isVisible()), 'Blitzblick: Feld ist kurz zu sehen');
  await page.waitForFunction(() => !document.querySelector('.c2-mat .cover').hidden, null, { timeout: 5000 });
  ok(true, 'danach wird das Feld verdeckt');
  if (full) await shotAll(page, 'siehst_blitz');
  await slots(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.') && !(await page.locator('.c2-mat .cover').isVisible()), 'richtig, Feld wird wieder gezeigt');
  await start(page, '?embed=1&profil=S&modus=siehst&stufe=7&seed=1');
  t = await task(page);
  eq([await page.locator('rect.df-dot.is-in').count(), t.solution[2]], [t.data.r * t.data.c, t.data.r * t.data.c * 10], 'Stufe 7: Feld aus Zehnerstreifen');
  if (full) await shotAll(page, 'siehst_zehner');
  await slots(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'mit Zehnerzahlen: ' + await bubble(page));

  section('4 Kernaufgaben finden');
  await start(page, '?embed=1&profil=S&modus=kern&stufe=6&seed=1');
  t = await task(page); d = t.data;
  if (full) await shotAll(page, 'kern');
  await page.locator('.choice', { hasText: new RegExp('^' + t.choices.find(c => c.value === 'c').label + '$') }).click();
  eq(await bubble(page), AGAIN, 'Kernaufgabe, die nicht ins Feld passt');
  await page.locator('.choice', { hasText: new RegExp('^' + t.choices.find(c => c.value === 'a').label + '$') }).click();
  eq([await bubble(page), (await V(page)).split], [`Richtig. ${d.k} · ${d.c} = ${d.k * d.c} steckt im Feld. Dann fehlen noch ${d.r - d.k} · ${d.c}.`, { dir: 'h', at: d.k }], 'Kernaufgabe leuchtet im Feld');
  if (full) await shotAll(page, 'kern_richtig');

  section('5 Zerlegen');
  t = await seek(page, '?embed=1&profil=S&modus=zerlegen&stufe=6', x => x.data.r === 7);
  d = t.data;
  await slots(page, [5, 5 * d.c, 2, 2 * d.c, 7 * d.c]);
  eq([await page.locator('.toast').textContent(), await bubble(page)], ['Setze erst eine Linie in das Feld.', AGAIN], 'ohne Linie nicht fertig');
  await tapDot(page, 4, 1);
  eq((await V(page)).split, { dir: 'h', at: 4 }, 'Linie unter der 4. Reihe gesetzt');
  if (full) await shotAll(page, 'zerlegen_linie');
  await page.locator('.np-ok').click();
  ok((await errs(page)).includes('ZERL_FALSCH'), 'Linie passt nicht zu den Teilaufgaben → ZERL_FALSCH');
  await slots(page, [4, 4 * d.c, 3, 3 * d.c, 7 * d.c]);
  eq(await bubble(page), `Richtig. 4 · ${d.c} = ${4 * d.c} und 3 · ${d.c} = ${3 * d.c}. Zusammen: 7 · ${d.c} = ${7 * d.c}.`, 'eigene Zerlegung (4 + 3) wird anerkannt');
  if (full) await shotAll(page, 'zerlegen_richtig');
  t = await seek(page, '?embed=1&profil=S&modus=zerlegen&stufe=6', x => x.data.r === 7);
  await page.locator('.df-svg').focus(); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  eq((await V(page)).split, { dir: 'h', at: 2 }, 'Tastatur: Pfeil nach unten setzt und verschiebt die Linie');
  await page.locator('.top .help').click(); await page.locator('.top .help').click();
  eq((await V(page)).split, t.solution.split, 'Hilfe 2 setzt die Linie nach der 5. Reihe');

  section('6 Nachbaraufgaben');
  t = await seek(page, '?embed=1&profil=S&modus=nachbar&stufe=6', x => x.kind === 'plus' && x.data.r === 6);
  d = t.data;
  eq([(await V(page)).r, await page.locator('.slot').count()], [5, 2], 'Feld zeigt die Kernaufgabe 5 · ' + d.c);
  if (full) await shotAll(page, 'nachbar');
  await slots(page, [6, 5 * d.c + 6]);
  eq(await errs(page), ['NACHBAR_FALSCH'], 'falschen Faktor dazugezählt (5 · ' + d.c + ' + 6) → NACHBAR_FALSCH');
  await slots(page, [d.c, 6 * d.c]);
  eq(await bubble(page), `Richtig. 6 · ${d.c} = 5 · ${d.c} + ${d.c} = ${6 * d.c}.`, 'Lob');
  await page.waitForFunction(() => LA.DotField.last.getValue().r === 6 && !!LA.DotField.last.getValue().split);
  ok(true, 'die neue Reihe kommt im Feld farbig dazu');
  if (full) await shotAll(page, 'nachbar_richtig');
  t = await seek(page, '?embed=1&profil=S&modus=nachbar&stufe=6', x => x.kind === 'minus' && x.data.r === 9);
  await slots(page, t.solution);
  eq(await bubble(page), `Richtig. 9 · ${t.data.c} = 10 · ${t.data.c} − ${t.data.c} = ${9 * t.data.c}.`, 'eine Reihe weniger als 10 mal');

  section('7 Augen zu');
  await start(page, '?embed=1&profil=S&modus=augenzu&stufe=6&seed=1');
  t = await task(page); d = t.data;
  ok(await page.locator('.c2-mat .cover').isVisible(), 'Feld ist verdeckt');
  if (full) await shotAll(page, 'augenzu');
  await slots(page, [(d.r - 5) * d.c, d.r * d.c + d.c]);
  eq(await errs(page), ['REIHE_VERSPRUNG'], 'eine Reihe zu viel → REIHE_VERSPRUNG');
  await slots(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.') && !(await page.locator('.c2-mat .cover').isVisible()), 'richtig: aufdecken zur Kontrolle');
  if (full) await shotAll(page, 'augenzu_richtig');

  section('8 Blitz-Reihe');
  await start(page, '?embed=1&profil=S&modus=reihe&stufe=5&seed=1');
  t = await task(page); d = t.data;
  eq([await page.locator('.c2-task').count(), await page.locator('.c2-task.is-blitz').count(), await page.locator('.c2-task.is-now .c2-res').textContent()], [10, 4, '?'], 'Reihe mit vier Blitz-Aufgaben, eine Aufgabe ist gefragt');
  eq(await page.locator('.c2-task.is-blitz .c2-res').allTextContents(), [1, 2, 5, 10].map(i => String(i * d.vars.cu)), 'Blitz-Aufgaben 1, 2, 5 und 10 mal stehen da');
  if (full) await shotAll(page, 'reihe');
  await type(page, d.vars.p + d.vars.cu);
  eq(await errs(page), ['REIHE_VERSPRUNG'], 'einen Schritt zu weit in der Reihe → REIHE_VERSPRUNG');
  await type(page, d.vars.p + d.vars.cu);
  ok(await page.locator('.c2-task.is-hl').count() === 1 && await bubble(page) === t.hints[0], 'Hilfe 1 zeigt die Blitz-Aufgabe in der Nähe');
  await type(page, d.vars.p);
  eq([await bubble(page), await page.locator('.c2-task.is-now .c2-res').textContent()], [`Richtig. ${d.r} · ${d.vars.cu} = ${d.vars.p}.`, String(d.vars.p)], 'Ergebnis steht in der Reihe');
  if (full) await shotAll(page, 'reihe_richtig');
  await start(page, '?embed=1&profil=S&modus=reihe&stufe=7&seed=1');
  t = await task(page);
  ok(t.data.vars.cu % 10 === 0 && t.solution === t.data.r * t.data.vars.cu, 'Stufe 7: Reihe mit Zehnerzahlen');
  if (full) await shotAll(page, 'reihe_zehner');

  section('10 Malforscher');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=6&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'einmal' || t.kind === 'end') {
      for (const v of t.solution) await page.locator('.chip-num', { hasText: new RegExp('^' + v + '$') }).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'finde alle (' + t.kind + '): ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'b').label }).click();
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'a').label }).click();
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'quadrat') {
      await tapDot(page, t.data.vars.a, t.data.vars.b);
      eq((await V(page)).product, t.solution, 'am Feld ausprobiert: ' + t.data.vars.a + ' · ' + t.data.vars.b);
      await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), 'quadrat: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['einmal', 'end', 'oft', 'quadrat', 'warum'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('9 Malwinkel-Duell (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=duell&stufe=6');
  const say = () => page.locator('.c2-side .prompt').textContent();
  eq(await say(), 'Kind 1: Stelle den Malwinkel ein. Kind 2 schaut weg.', 'Kind 1 stellt ein');
  await tapDot(page, 4, 6);
  if (full) await shotAll(page, 'duell_einstellen');
  await page.locator('.c2-side .btn-primary').click();
  eq([await say(), await page.locator('.c2-mat .cover').isVisible()], ['Kind 2: Das Ergebnis ist 24. Nenne eine passende Malaufgabe.', true], 'verdeckt: nur das Ergebnis wird genannt');
  if (full) await shotAll(page, 'duell_frage');
  await page.locator('.c2-side .btn-primary').click();
  eq([await say(), await page.locator('.c2-mat .cover').isVisible()], ['Im Feld ist 4 · 6 = 24. Auch richtig: 3 · 8, 6 · 4, 8 · 3.', false], 'aufgedeckt: mehrere Aufgaben sind richtig');
  if (full) await shotAll(page, 'duell_aufgedeckt');
  await page.locator('.c2-side .btn-primary').click();
  await tapDot(page, 7, 7);
  await page.locator('.c2-side .btn-primary').click(); await page.locator('.c2-side .btn-primary').click();
  eq(await say(), 'Im Feld ist 7 · 7 = 49. Das geht nur so.', 'Quadratzahl 49: nur eine Aufgabe');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Auswertung und Speichern');
  ctx = await newContext(browser); page = await newPage(ctx);
  // fester Startwert: keine Blitz-Aufgabe und keine Aufgabe, bei der „Faktoren addiert“ zufällig das richtige Ergebnis ist (2 · 2)
  for (let seed = 1; seed <= 60; seed++) {
    await page.goto(URL0 + '?seed=' + seed);
    await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
    await page.locator('.mode-tile', { hasText: 'Welche Aufgabe siehst du?' }).click();
    await page.locator('.btn-go').click();
    if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
    t = await task(page);
    if (await page.evaluate(() => document.querySelector('.c2-mat .cover').hidden && LA.shell.task.kind !== 'blitz') && t.data.r + t.data.vars.cu !== t.data.r * t.data.vars.cu) break;
  }
  await slots(page, [t.data.r, t.data.vars.cu, t.data.r + t.data.vars.cu]);
  await auto(page);
  while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; } await auto(page); }
  await page.locator('.result-actions .btn', { hasText: 'Andere Übung' }).click();
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Malaufgaben am Punktefeld zeigen und ablesen'), 'Kompetenzen aus dem Manifest');
  ok((await page.locator('.t-table tbody').textContent()).includes('Faktoren addiert'), 'ADDIERT_FAKTOREN erscheint bei den Fehlertypen');
  if (full) await shotAll(page, 'lehrkraft_auswertung');
  await closeTeacher(page);
  await page.reload();
  ok(await page.locator('.profile-tile').count() >= 1, 'nach Neuladen startet die App wieder');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('c2_malwinkel', run).catch(e => { console.error(e); process.exit(1); });
