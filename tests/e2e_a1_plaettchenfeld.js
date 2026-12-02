/* E2E-Test für A1 Plättchenfeld: node tests/e2e_a1_plaettchenfeld.js [--shots] [--webkit]
   Prüft die Komponente (Gesten, Lücke nach 5, Füllregel, Abdecktuch, Blitz-Zeit), jede Übungsform mit richtigen und falschen
   Antworten, die Partnerspiele mit zwei Fingern gleichzeitig, Einstellungen, Auswertung und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'a1_plaettchenfeld.html');
groups.push(['.a1-field', '.a1-tools'], ['.a1-field', '.a1-zone'], ['.a1-term', '.a1-field'], ['.duel-p2', '.duel-mid'], ['.duel-mid', '.duel-p1'], ['.mem-top', '.mem-grid'], ['.a1-fields', '.a1-field'], ['.slots', '.numpad'], ['.chips', '.btn-go']);

const cell = async (page, i, scope) => { const b = await page.locator((scope || '') + ' .tf-cell[data-i="' + i + '"]').first().boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, left: b.x, right: b.x + b.width }; };
const tapCell = async (page, i) => { const c = await cell(page, i); await page.mouse.click(c.x, c.y); };
const drag = async (page, from, to) => { const a = await cell(page, from), b = await cell(page, to); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 6 }); await page.mouse.move(b.x, b.y, { steps: 6 }); await page.mouse.up(); };
const field = (page, expr) => page.evaluate(e => { const f = LA.app.freeField; return eval(e); }, expr);
const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: t.solution, rep: !!t.rep, data: JSON.parse(JSON.stringify(t.data)), type: t.answerType }; });
const type = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); await page.locator('.np-ok').click(); };
const confirm = page => page.locator('.np-ok:visible, .confirm-box .btn').first().click();
/** Musterlösung direkt übergeben (für Aufgaben, deren Bedienung an anderer Stelle geprüft wird), dann „Weiter“. */
const auto = async page => { await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task))); await confirm(page); };
const wrong = (page, ans) => page.evaluate(a => LA.shell.onAnswer(a), ans);
const finishRound = async page => { while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await page.locator('.bubble-actions .btn').last().click(); continue; } await auto(page); } };
const lastLog = page => page.evaluate(() => { const l = LA.shell.session.pdata.log; return l[l.length - 1]; });
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const WRONG = { number: 99, slots: [[1, 1, 9]], component: { cells: [1, 0, 1, 0, 0], gesture: {} }, passt: null, choice: 'x', multi: [1] };

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser, { hasTouch: false });
  let page = await newPage(ctx);

  section('Startbildschirm: Übungen je Lernprofil');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Freies Legen', 'Lege die Zahl', 'Wie viele?', 'Blitzblick', 'Zerlegen sehen', 'Zehnerfreunde', 'Plus und Minus legen', 'Verdoppeln', 'Passt das?', 'Eine Zahl – viele Bilder', 'Memory', 'Zahl-Duell'], 'Standard: 12 Übungen (mit W-A1), keine Forscheraufgabe');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=F');
  ok(!(await page.locator('.mode-title').allTextContents()).some(t => ['Blitzblick', 'Zahl-Duell', 'Lege anders'].includes(t)), 'F-Profil: keine Zeitspiele, keine Forscheraufgabe');
  eq(await page.locator('.mode-title').count(), 10, 'F-Profil: 10 Übungen');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  eq(await page.locator('.mode-title').count(), 13, 'Fuchs-Profil: alle 13 Übungen');
  ok((await page.locator('.mode-title').allTextContents()).includes('Lege anders'), 'Fuchs-Profil: Forscheraufgabe „Lege anders“');
  await page.locator('.mode-tile', { hasText: 'Wie viele?' }).click();
  eq(await page.locator('.level-btn').count(), 6, '„Wie viele?“ hat 6 Stufen (mit Rechenstreifen)');
  eq(await page.locator('.level-btn').first().textContent(), '1Rechenstreifen bis 10', 'Rechenstreifen-Stufe steht vorn');
  if (full) await shotAll(page, 'start_Fuchs');

  section('Komponente Plättchenfeld: Darstellung und Gesten (Freies Legen)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=frei');
  eq(await page.locator('.tf-cell').count(), 20, 'Zwanzigerfeld mit 20 Feldern');
  const c3 = await cell(page, 3), c4 = await cell(page, 4), c5 = await cell(page, 5), c14 = await cell(page, 14), c15 = await cell(page, 15);
  ok(c5.left - c4.right > (c4.left - c3.right) + 8, 'sichtbare Lücke nach der 5. Spalte (' + Math.round(c5.left - c4.right) + ' px gegenüber ' + Math.round(c4.left - c3.right) + ' px)');
  ok(c15.left - c14.right > 10, 'Lücke auch in der unteren Reihe');
  ok(c3.w >= 48 && c3.h >= 48, 'Felder sind mindestens 48 px groß (' + Math.round(c3.w) + ' px)');
  if (full) await shotAll(page, 'frei_leer');
  await tapCell(page, 0);
  eq(await field(page, 'f.cells[0]'), 1, 'leeres Feld antippen legt ein Plättchen in der aktuellen Farbe (rot)');
  await tapCell(page, 0);
  eq(await field(page, 'f.cells[0]'), 2, 'Plättchen antippen wendet es (blau)');
  ok(await page.locator('.tf-tok.tf-c2 circle').count() === 2, 'die zweite Farbe trägt zusätzlich einen Ring');
  let c = await cell(page, 0);
  await page.mouse.move(c.x, c.y); await page.mouse.down(); await page.waitForTimeout(750); await page.mouse.up();
  eq(await field(page, 'f.cells[0]'), 0, 'langes Drücken entfernt das Plättchen');
  await tapCell(page, 12);
  eq(await field(page, 'f.cells[12]'), 0, 'Füllregel „erst die obere Reihe“: unten wird noch nichts gelegt');
  eq(await page.locator('.toast:visible').textContent(), 'Fülle zuerst die obere Reihe.', 'Hinweis zur Füllregel wie im interaktiven Heft');
  // 20 Plättchen mit zwei Griffen in unter 3 Sekunden
  const t0 = Date.now();
  await drag(page, 0, 9); await drag(page, 10, 19);
  const dt = Date.now() - t0;
  eq(await field(page, 'f.getValue().total'), 20, 'Ziehen über mehrere Felder füllt sie');
  ok(dt < 3000, '20 Plättchen in unter 3 s per Ziehen legbar (' + dt + ' ms)');
  eq(await field(page, '[f.stats.drags, f.stats.dragCells]'), [2, 20], 'zwei Griffe werden gezählt');
  // nach außen wischen
  c = await cell(page, 19);
  await page.mouse.move(c.x, c.y); await page.mouse.down(); await page.mouse.move(c.x + 30, c.y + 60, { steps: 4 }); await page.mouse.move(c.x + 60, c.y + 160, { steps: 4 }); await page.mouse.up();
  eq(await field(page, '[f.cells[19], f.getValue().total]'), [0, 19], 'Wischen nach außen entfernt das Plättchen');
  await page.locator('.a1-tools .btn', { hasText: 'Leeren' }).click();
  eq(await field(page, 'f.getValue().total'), 0, 'Leeren');
  // zwei Farben, Zahl und Term live
  await drag(page, 0, 6);
  await page.locator('.a1-tools .btn', { hasText: 'Blau' }).click();
  await drag(page, 7, 9); await drag(page, 10, 11);
  await page.locator('.a1-tools .btn', { hasText: 'Aufgabe zeigen' }).click();
  eq(await page.locator('.a1-live').textContent(), '7 + 5 = 12', 'Term wird live mitgeschrieben');
  eq(await page.locator('.tf .sr-only').textContent(), '12 Plättchen, 7 rot, 5 blau.', 'aria-live meldet den Wert');
  if (full) await shotAll(page, 'frei_term');
  await page.locator('.a1-tools .btn', { hasText: 'Streichen' }).click();
  await tapCell(page, 11); await tapCell(page, 10); await tapCell(page, 9);
  eq(await page.locator('.a1-live').textContent(), '12 − 3 = 9', 'Streichmodus: Minus als Durchstreichen');
  ok(await page.locator('.tf-tok.is-x').count() === 3, 'durchgestrichene Plättchen sind markiert');
  await page.locator('.a1-tools .btn', { hasText: 'Alle wenden' }).click();
  eq(await field(page, '[f.getValue().red, f.getValue().blue]'), [5, 7], 'Alle wenden');
  // Abdecktuch und Blitz
  await page.locator('.a1-tools .btn', { hasText: 'Tuch' }).click();
  ok(await page.locator('.cover:visible').count() === 1, 'Abdecktuch deckt das Feld zu');
  const before = await field(page, 'f.getValue().total');
  c = await cell(page, 15); await page.mouse.click(c.x, c.y);
  eq(await field(page, 'f.getValue().total'), before, 'zugedecktes Feld lässt sich nicht verändern');
  if (full) await shotAll(page, 'frei_tuch');
  const dev = [];
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => { window.__t = []; const el = document.querySelector('.cover'); window.__mo = new MutationObserver(() => window.__t.push([performance.now(), el.hidden])); window.__mo.observe(el, { attributes: true, attributeFilter: ['hidden'] }); });
    await page.locator('.a1-tools .btn', { hasText: 'Blitz' }).click();
    await page.waitForFunction(() => window.__t.some(x => x[1] === true) && window.__t[window.__t.length - 1][1] === false, null, { timeout: 5000 });     // aufgedeckt, dann wieder zugedeckt
    const m = await page.evaluate(() => { window.__mo.disconnect(); const open = window.__t.find(x => x[1] === true), close = window.__t[window.__t.length - 1]; return { seen: close[0] - open[0], own: LA.app.lastFlash.actual, ms: LA.app.lastFlash.ms }; });
    dev.push(Math.round(m.seen - m.ms));
    ok(Math.abs(m.seen - m.ms) <= 50 && Math.abs(m.own - m.ms) <= 50, 'Blitzblick-Timer genau ± 50 ms (Soll ' + m.ms + ' ms, gemessen ' + Math.round(m.seen) + ' ms)');
  }
  console.log('    Blitz-Abweichungen: ' + dev.join(', ') + ' ms');
  await page.locator('.a1-tools .btn', { hasText: 'Tuch' }).click();
  // Feldarten
  for (const [label, n, id] of [['Fünferfeld', 5, '5'], ['Zehnerfeld', 10, '10'], ['Zwei Zehnerfelder', 20, 'd10']]) { await page.locator('.a1-fields .btn[data-field="' + id + '"]').click(); eq(await page.locator('.tf-cell').count(), n, label + ': ' + n + ' Felder'); }
  eq(await page.locator('.tf-frame').count(), 2, 'Doppel-Zehnerfeld: zwei getrennte Felder');
  if (full) await shotAll(page, 'frei_doppelzehner');
  await tapCell(page, 5);
  eq(await page.locator('.toast:visible').textContent(), 'Fülle zuerst das erste Zehnerfeld.', 'Füllregel im Doppel-Zehnerfeld');
  await page.locator('.a1-fields .btn[data-field="10"]').click();
  for (let i = 0; i < 6; i++) await tapCell(page, i < 5 ? i : 5);
  eq(await page.locator('.toast:visible').textContent(), 'Geht es auch mit einem Griff? Ziehe mit dem Finger über die Felder.', 'einzelnes Antippen von 6 Plättchen → Impuls „mit einem Griff“');
  // Tastatur
  await page.locator('.a1-tools .btn', { hasText: 'Leeren' }).click();
  await page.locator('.tf-svg').focus();
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('Space'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Space'); await page.keyboard.press('Space'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Delete');
  eq(await field(page, 'f.cells.slice(f.cursor, f.cursor + 3)'), [0, 2, 0], 'Tastatur: Pfeile bewegen, Leertaste legt/wendet, Entf entfernt');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();

  section('Werkzeugmodus und zwei Finger gleichzeitig');
  ctx = await newContext(browser, { hasTouch: true }); page = await newPage(ctx);
  await page.goto(URL0 + '?werkzeug=1');
  ok(await page.locator('.a1-free .tf-svg').count() === 1 && !(await page.locator('.gear').count()), 'werkzeug=1 zeigt nur das Arbeitsmittel');
  if (full) {
    const cdp = await ctx.newCDPSession(page);
    const a = await cell(page, 2), b = await cell(page, 7);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x, y: a.y, id: 1 }, { x: b.x, y: b.y, id: 2 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    eq(await field(page, '[f.cells[2], f.cells[7]]'), [1, 1], 'zwei Finger gleichzeitig legen zwei Plättchen');
    await shotAll(page, 'werkzeug');
  }
  await ctx.close();

  /* ---------- Übungsformen ---------- */
  ctx = await newContext(browser); page = await newPage(ctx);

  section('2 Lege die Zahl');
  await start(page, '?embed=1&profil=S&modus=lege&stufe=4&seed=11');
  let t = await task(page);
  if (full) await shotAll(page, 'lege');
  const lay = async n => { await drag(page, 0, Math.min(n, 10) - 1); if (n > 10) { if (n === 11) await tapCell(page, 10); else await drag(page, 10, n - 1); } };
  await lay(t.solution);
  await page.locator('.entry .btn-go').click();
  ok(await page.locator('.a1-field.fb-ok').count() === 1, 'richtig gelegt: Feld grün');
  ok(/auf einen Blick|Das sind/.test(await bubble(page)), 'Rückmeldung zur Struktur: ' + await bubble(page));
  eq((await lastLog(page)).answer, [t.solution], 'Protokoll: gelegte Anzahl');
  await confirm(page);
  t = await task(page);                                    // einzeln antippen → ZAEHLT
  for (let i = 0; i < t.solution; i++) await tapCell(page, i);
  await page.locator('.entry .btn-go').click();
  eq(await bubble(page), 'Richtig, das sind ' + t.solution + '. Geht es auch mit einem Griff?', 'einzeln gelegt: Impuls statt Lob für die Struktur');
  eq((await lastLog(page)).obs, ['ZAEHLT'], 'ZAEHLT wird protokolliert, obwohl die Aufgabe richtig ist');
  await confirm(page);
  t = await task(page);                                    // falsch: eins zu wenig, dann Hilfe 1, dann Lösung
  await lay(t.solution - 1); await page.locator('.entry .btn-go').click();
  eq(await bubble(page), 'Schau noch einmal genau hin.', '1. Fehler');
  ok(await page.locator('.a1-field.fb-again').count() === 1, '1. Fehler: Feld orange gestrichelt');
  if (full) await shotAll(page, 'lege_nochmal');
  await page.locator('.entry .btn-go').click();
  ok(await page.locator('.tf-hl').count() > 0, 'Hilfe 1: Fünfer-/Zehnerrahmen werden hervorgehoben');
  if (full) await shotAll(page, 'lege_hilfe1');
  await page.locator('.entry .btn-go').click();
  await page.waitForFunction(n => document.querySelectorAll('.tf-tok').length === n, t.solution, { timeout: 6000 });
  ok(true, 'Hilfe 2: die Zahl wird strukturiert vorgelegt');
  eq((await lastLog(page)).err, ['Z±1', 'Z±1', 'Z±1'], 'Zählfehler um eins wird erkannt');
  if (full) await shotAll(page, 'lege_hilfe2');
  await confirm(page);
  await page.evaluate(() => { LA.profiles.settings.app.fillRule = 'free'; });          // Füllregel frei → verstreut legen möglich
  await auto(page);
  t = await task(page);
  for (const i of [0, 2, 4, 11, 13, 15, 17, 19, 6, 8, 1, 3, 5, 7, 9, 10, 12, 14, 16, 18].slice(0, t.solution)) await tapCell(page, i);
  await page.locator('.entry .btn-go').click();
  ok((await lastLog(page)).obs.includes('STRUKT_IGN') && (await bubble(page)).includes('ohne Lücken'), 'verstreut gelegt: STRUKT_IGN und Hinweis auf die Struktur');
  await confirm(page);
  await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Runde „Lege die Zahl“ abgeschlossen');

  section('3 Wie viele? (strukturiert und beliebige Lage)');
  await start(page, '?embed=1&profil=S&modus=wieviele&stufe=5&seed=5');
  t = await task(page);
  eq(await page.locator('.tf-tok').count(), t.solution, 'Feld zeigt die Plättchen der Aufgabe');
  ok(await page.evaluate(() => !LA.TokenField.isStructured('20', LA.shell.task.data.cells)) || t.solution < 3, 'Stufe 5: beliebige Lage');
  if (full) await shotAll(page, 'wieviele_verstreut');
  await type(page, t.solution + 1); await type(page, t.solution + 1);
  ok((await bubble(page)).startsWith('Ich ordne'), 'Hilfe 1 bei beliebiger Lage: Plättchen werden geordnet');
  await page.waitForFunction(() => LA.TokenField.isStructured('20', document.querySelector('.tf-svg') ? [...Array(20)].map((_, i) => (document.querySelector('.tf-tok[data-i="' + i + '"]') ? 1 : 0)) : []), null, { timeout: 6000 });
  if (full) await shotAll(page, 'wieviele_hilfe1');
  await type(page, t.solution); await confirm(page);
  eq((await lastLog(page)).err, ['Z±1', 'Z±1'], 'Z±1 protokolliert');
  await finishRound(page);
  await start(page, '?embed=1&profil=F&modus=wieviele&stufe=2&seed=5');
  ok(await page.locator('.pattern:visible').count() === 1, 'F-Profil: Satzmuster ist eingeblendet');
  eq(await page.locator('.progress .dot').count(), 5, 'F-Profil: 5 Aufgaben');
  if (full) await shotAll(page, 'wieviele_F');

  section('4 Blitzblick');
  await start(page, '?embed=1&profil=S&modus=blitz&stufe=4&seed=3');
  ok(await page.locator('.cover:visible').count() === 1, 'Feld ist zu Beginn zugedeckt');
  if (full) await shotAll(page, 'blitz_start');
  t = await task(page);
  await page.locator('.a1-zone .btn').click();
  await page.waitForTimeout(300);
  ok(await page.locator('.cover:visible').count() === 0, 'Feld ist kurz sichtbar');
  await page.waitForFunction(() => !document.querySelector('.cover').hidden, null, { timeout: 4000 });
  ok(Math.abs(await page.evaluate(() => LA.app.lastFlash.actual - LA.app.lastFlash.ms)) <= 50, 'Blitzzeit in der Aufgabe ± 50 ms');
  await type(page, t.solution);
  ok(await page.locator('.cover:visible').count() === 0, 'nach der Antwort wird zur Kontrolle aufgedeckt');
  eq(await page.locator('.a1-how span').first().textContent(), 'Wie hast du es gesehen?', 'Frage nach dem Vorgehen');
  if (full) await shotAll(page, 'blitz_wie_gesehen');
  await page.locator('.a1-how .btn', { hasText: 'gezählt' }).click();
  eq([(await lastLog(page)).obs, (await lastLog(page)).how], [['ZAEHLT'], 'counted'], 'Antwort „gezählt“ wird als ZAEHLT protokolliert');
  await confirm(page);
  t = await task(page);
  await page.locator('.top .help').click();
  await page.waitForTimeout(400);
  ok(await page.locator('.cover:visible').count() === 0, 'Hilfe 1: das Feld wird noch einmal länger gezeigt');
  await page.waitForFunction(() => !document.querySelector('.cover').hidden, null, { timeout: 6000 });
  eq(await page.evaluate(() => LA.app.lastFlash.ms), 2400, 'Hilfe 1: doppelte Blitzzeit');
  await type(page, t.solution); await confirm(page);
  await finishRound(page);

  section('5 Zerlegen sehen');
  await start(page, '?embed=1&profil=Fuchs&modus=zerlegen&stufe=4&seed=2');
  const slots = async rows => { for (const row of rows) for (const v of row) await type(page, v); };
  for (let i = 0; i < 6 && (await task(page)).kind !== 'tausch'; i++) await auto(page);
  t = await task(page);
  eq(t.kind, 'tausch', 'Fuchs-Profil: Tauschaufgaben kommen vor');
  eq(await page.locator('.slot').count(), 6, 'zwei Zeilen für beide Tauschaufgaben');
  if (full) await shotAll(page, 'zerlegen_tausch');
  await slots([t.solution[0], t.solution[0]]);
  eq((await lastLog(page)) && (await page.evaluate(() => LA.shell.round.st.err)), ['TAUSCH'], 'zweimal dieselbe Aufgabe → TAUSCH');
  ok(await page.locator('.slots.fb-again').count() === 1, 'Lücken orange gestrichelt');
  await page.locator('.slot').nth(3).click(); await type(page, t.solution[1][0]);
  await page.locator('.slot').nth(4).click(); await type(page, t.solution[1][1]);
  ok(await page.locator('.slots.fb-ok').count() === 1, 'verbessert: richtig');
  if (full) await shotAll(page, 'zerlegen_richtig');
  await confirm(page);
  await finishRound(page);
  await start(page, '?embed=1&profil=F&modus=zerlegen&stufe=2&seed=4');
  t = await task(page);
  await slots([[t.solution[0][0], t.solution[0][1], t.solution[0][2] + 1]]);
  await slots([[t.solution[0][2] + 1]]);
  ok((await bubble(page)).startsWith('Zähle erst die roten'), 'Hilfe 1 mit Farbwörtern: ' + await bubble(page));
  await page.locator('.slot').nth(2).click(); await type(page, t.solution[0][2] + 1);
  eq(await page.locator('.slot').allTextContents(), t.solution[0].map(String), 'Hilfe 2 trägt die Lösung ein');
  if (full) await shotAll(page, 'zerlegen_hilfe2');
  await confirm(page);
  await finishRound(page);

  section('6 Zehnerfreunde (Phase 1 bis 3)');
  await start(page, '?embed=1&profil=F&modus=freunde&stufe=2&seed=1');
  t = await task(page);
  eq(t.data.phase, 1, 'F-Profil: Phase 1 (dazulegen)');
  await drag(page, t.data.n, 9 > t.data.n ? (t.data.n < 5 ? 4 : 9) : 9);
  ok(await page.locator('.tf-tok.tf-c2').count() >= 1, 'Phase 1: fehlende Plättchen in der zweiten Farbe dazulegen');
  if (full) await shotAll(page, 'freunde_F');
  await type(page, t.solution); await confirm(page);
  await finishRound(page);
  await start(page, '?embed=1&profil=Fuchs&modus=freunde&stufe=4&seed=1');
  t = await task(page);
  eq(t.data.phase, 3, 'Fuchs-Profil: Phase 3 (Augen zu)');
  ok(await page.locator('.cover:visible').count() === 1, 'Phase 3: Feld ist zugedeckt');
  if (full) await shotAll(page, 'freunde_augen_zu');
  await type(page, t.data.n);
  eq(await page.evaluate(() => LA.shell.round.st.err), ['ERG_FALSCH'], 'ERG_FALSCH wird erkannt');
  await type(page, t.data.n);
  ok(await page.locator('.cover:visible').count() === 0 && await page.locator('.tf-hl').count() > 0, 'Hilfe 1: aufdecken und leere Felder hervorheben');
  if (full) await shotAll(page, 'freunde_hilfe1');
  await type(page, t.solution);
  await page.waitForFunction(() => document.querySelectorAll('.tf-tok').length === 20, null, { timeout: 6000 });
  ok(true, 'nach der richtigen Antwort werden die fehlenden Plättchen zur Kontrolle gelegt');
  await confirm(page);
  await finishRound(page);

  section('7 Plus und Minus legen');
  await start(page, '?embed=1&profil=F&modus=plusminus&stufe=7&seed=6');
  for (let i = 0; i < 6 && (await task(page)).data.op !== '−'; i++) await auto(page);
  t = await task(page);
  eq(t.data.op, '−', 'Minusaufgabe');
  eq(await page.locator('.a1-term').textContent(), t.data.a + ' − ' + t.data.b + ' = ?', 'Aufgabe steht über dem Feld');
  await tapCell(page, await page.evaluate(() => LA.TokenField.order('20', 'row')[LA.shell.task.data.a - 1]));
  ok(await page.locator('.tf-tok.is-x').count() === 1, 'F-Profil: Minus durch Durchstreichen');
  if (full) await shotAll(page, 'minus_F');
  await type(page, t.data.a + t.data.b);
  eq(await page.evaluate(() => LA.shell.round.st.err), ['MINUS_PLUS'], 'MINUS_PLUS wird erkannt');
  await type(page, t.data.a + t.data.b);
  ok((await bubble(page)).startsWith('Erst bis 10:'), 'Hilfe 1: „Erst bis 10“ – ' + await bubble(page));
  await type(page, t.data.a + t.data.b);
  eq(await page.locator('.tf-tok.is-x').count(), t.data.b, 'Hilfe 2: es wird von hinten durchgestrichen');
  if (full) await shotAll(page, 'minus_hilfe2');
  await confirm(page);
  await finishRound(page);
  await start(page, '?embed=1&profil=S&modus=plusminus&stufe=7&seed=8');
  for (let i = 0; i < 6 && (await task(page)).data.op !== '+'; i++) await auto(page);
  t = await task(page);
  await page.waitForFunction(n => document.querySelectorAll('.tf-tok').length === n, t.data.a + t.data.b, { timeout: 6000 });
  ok(true, 'Standard-Profil: die App legt die Aufgabe vor (Beschreiben mit Sicht)');
  if (full) await shotAll(page, 'plus_S');
  await type(page, t.solution);
  ok((await bubble(page)).includes('10 voll gemacht'), 'sachbezogenes Lob: ' + await bubble(page));
  await confirm(page);
  await finishRound(page);

  section('8 Verdoppeln');
  await start(page, '?embed=1&profil=S&modus=doppel&stufe=4&seed=2');
  t = await task(page);
  await drag(page, 10, 10 + t.data.n - 1 > 10 ? 10 + t.data.n - 1 : 11);
  if (full) await shotAll(page, 'doppel');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig. Das Doppelte von'), 'Lob nennt die Doppelaufgabe');
  await confirm(page);
  await finishRound(page);

  section('9 Passt das?');
  await start(page, '?embed=1&profil=S&modus=passt&stufe=4&seed=1');
  const seen = new Set();
  for (let i = 0; i < 8 && await page.locator('.round').count(); i++) {
    t = await task(page);
    if (t.rep) { await auto(page); continue; }
    if (t.kind === 'tausch' && !seen.has('tausch')) {
      await page.locator('.choice', { hasText: 'Stimmt nicht' }).click();
      for (const v of [t.data.r, t.data.b, t.data.n]) await type(page, v);
      eq(await page.evaluate(() => LA.shell.round.st.err), ['TAUSCH'], 'Tauschaufgabe abgelehnt → TAUSCH');
      if (full) await shotAll(page, 'passt_tausch');
      await auto(page);
    } else if (!t.data.fits && !seen.has('not')) {
      seen.add('not');
      if (full) await shotAll(page, 'passt');
      await page.locator('.choice', { hasText: 'Stimmt nicht' }).click();
      ok(await page.locator('.slot').count() === 3, '„Stimmt nicht“ öffnet die Verbesserung');
      for (const v of [t.data.r, t.data.b, t.data.n]) await type(page, v);
      ok((await bubble(page)).startsWith('Richtig. Zum Feld passt'), 'verbesserte Aufgabe wird anerkannt');
      if (full) await shotAll(page, 'passt_verbessert');
      await confirm(page);
    } else if (t.data.fits && !seen.has('fit')) {
      seen.add('fit');
      await page.locator('.choice', { hasText: /^Stimmt$/ }).click();
      ok((await bubble(page)).startsWith('Richtig.'), '„Stimmt“ bei passender Aufgabe');
      await confirm(page);
    } else await auto(page);
    seen.add(t.kind);
  }
  ok(seen.has('fit') && seen.has('not'), 'passende und nicht passende Aufgaben kamen vor');
  await finishRound(page);

  section('12 Lege anders (Forscheraufgaben)');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=2&seed=4&runde=14');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'alle') {
      await tapCell(page, 0);
      await page.locator('.a1-tools .btn', { hasText: 'Blau' }).click();
      const n = t.data.n; if (n > 2) { await drag(page, 1, Math.min(n, 5) - 1); if (n > 5) await drag(page, 5, n - 1); } else await tapCell(page, 1);
      eq(await page.locator('.a1-found .tag').allTextContents(), ['1 + ' + (n - 1)], 'gefundene Zerlegung wird gesammelt');
      await type(page, n); eq(await page.evaluate(() => LA.shell.round.st.err), ['Z±1'], 'eine Art zu viel gezählt');
      await type(page, n); await type(page, n);
      eq(await page.locator('.a1-found .tag').count(), n - 1, 'Hilfe 2 listet alle Zerlegungen systematisch auf');
      if (full) await shotAll(page, 'forscher_alle_loesung');
      await confirm(page);
    } else if (t.kind === 'gleich') {
      for (const v of t.solution.slice(1)) await page.locator('.chip-num', { hasText: new RegExp('^' + v + '$') }).click();
      await page.locator('.entry .btn-go').click();
      ok(await page.locator('.chips.fb-again').count() === 1, 'unvollständige Auswahl: nochmal schauen');
      await page.locator('.chip-num', { hasText: new RegExp('^' + t.solution[0] + '$') }).click();
      await page.locator('.entry .btn-go').click();
      ok((await bubble(page)).includes('geraden Zahlen'), 'Lob benennt die Struktur (gerade Zahlen)');
      await confirm(page);
    } else if (t.kind === 'warum' || t.kind === 'geht') {
      const good = await page.evaluate(() => LA.shell.task.choices.find(c => c.value === LA.shell.task.solution).label);
      eq(await page.locator('.choice').count(), 3, 'drei Begründungsbausteine zur Auswahl');
      await page.locator('.choice', { hasText: good }).click();
      ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': richtige Begründung');
      await confirm(page);
    } else {                                                 // anders legen
      await page.evaluate(() => LA.shell.onAnswer({ cells: LA.TokenField.layout(LA.shell.task.data.field, LA.shell.task.data.r, LA.shell.task.data.b), gesture: {} }));
      eq(await bubble(page), 'Schau noch einmal genau hin.', 'gleiche Aufteilung wie im Bild gilt nicht');
      await auto(page);
    }
  }
  eq([...kinds].sort(), ['alle', 'anders', 'geht', 'gleich', 'warum'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('10 Memory');
  await page.goto(URL0 + '?embed=1&profil=S&modus=memory&stufe=4&seed=9');
  eq(await page.locator('.mem-card').count(), 12, 'Standard: 6 Paare');
  if (full) await shotAll(page, 'memory');
  const cards = await page.evaluate(() => LA.app.memoryCards.map(c => ({ n: c.n, pic: !!c.pic })));
  const a = 0, bMis = cards.findIndex((c, i) => i > 0 && c.n !== cards[0].n);
  await page.locator('.mem-card').nth(a).click(); await page.locator('.mem-card').nth(bMis).click();
  ok((await page.locator('.mem-status').textContent()).includes('Kind 1 ist dran'), 'offene Karten bleiben kurz liegen');
  await page.waitForFunction(() => document.querySelectorAll('.mem-card.is-open').length === 0, null, { timeout: 4000 });
  ok((await page.locator('.mem-status').textContent()).includes('Kind 2 ist dran'), 'kein Paar: das andere Kind ist dran');
  const pairOf = i => cards.findIndex((c, j) => j !== i && c.n === cards[i].n);
  await page.locator('.mem-card').nth(0).click(); await page.locator('.mem-card').nth(pairOf(0)).click();
  eq(await page.locator('.mem-card.is-found').count(), 2, 'Feld und Zahl bilden ein Paar');
  ok((await page.locator('.mem-status').textContent()).includes('Kind 2: 1 Paar') && (await page.locator('.mem-status').textContent()).includes('Kind 2 ist dran'), 'Paar gefunden: Kind 2 bekommt das Paar und ist noch einmal dran');
  if (full) await shotAll(page, 'memory_paar');
  for (let i = 1; i < cards.length; i++) { if (await page.locator('.mem-card').nth(i).evaluate(el => el.classList.contains('is-found'))) continue; await page.locator('.mem-card').nth(i).click(); await page.locator('.mem-card').nth(pairOf(i)).click(); }
  ok((await page.locator('.mem-status').textContent()).includes('Alle Paare sind gefunden.'), 'Spielende wird gemeldet');
  await page.locator('.mem-mode .btn', { hasText: 'Allein' }).click();
  ok(!(await page.locator('.mem-status').textContent()).includes('Kind 2'), 'Memory ist auch allein spielbar');
  await page.goto(URL0 + '?embed=1&profil=Fuchs&modus=memory&stufe=2&seed=9');
  eq(await page.locator('.mem-card').count(), 16, 'Fuchs: 8 Paare (Feld und Term)');
  if (full) await shotAll(page, 'memory_fuchs');
  await ctx.close();

  section('11 Zahl-Duell: zwei Hände gleichzeitig');
  ctx = await newContext(browser, { hasTouch: true }); page = await newPage(ctx);
  await page.goto(URL0 + '?embed=1&profil=S&modus=duell&stufe=4&seed=4');
  ok(await page.evaluate(() => getComputedStyle(document.querySelector('.duel-p2')).transform !== 'none'), 'obere Bildschirmhälfte ist gespiegelt (um 180° gedreht)');
  eq(await page.locator('.duel-key:disabled').count(), 8, 'Tasten sind bis zum Start gesperrt');
  if (full) await shotAll(page, 'duell_start');
  const duelKey = async (p, good) => { const n = await page.evaluate(() => LA.app.duelState.n); const loc = page.locator('.duel-p' + p + ' .duel-key', { hasText: good ? new RegExp('^' + n + '$') : /./ }); const cnt = await loc.count(); for (let i = 0; i < cnt; i++) { const txt = await loc.nth(i).textContent(); if (good || +txt !== n) { const b = await loc.nth(i).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; } } };
  await page.locator('.duel-ctrl .btn').click();
  if (full) {
    const cdp = await ctx.newCDPSession(page);
    const w1 = await duelKey(1, false), g2 = await duelKey(2, true);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: w1.x, y: w1.y, id: 1 }, { x: g2.x, y: g2.y, id: 2 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    eq(await page.evaluate(() => LA.app.duelState.scores), [0, 1], 'beide tippen gleichzeitig: falsch unten, richtig oben → Stern für das obere Kind');
    ok(await page.locator('.duel-p2.is-win').count() === 1 && await page.locator('.cover:visible').count() === 0, 'Gewinnerseite markiert, Feld zur Kontrolle aufgedeckt');
    await shotAll(page, 'duell_stern');
  } else { const g = await duelKey(2, true); await page.mouse.click(g.x, g.y); }
  for (let r = 2; r <= 5; r++) {
    await page.locator('.duel-ctrl .btn').click(); await page.locator('.duel-ctrl .btn').click();
    const w = await duelKey(1, false); await page.touchscreen.tap(w.x, w.y);
    if (r === 2) { ok(await page.locator('.duel-p1 .duel-key:disabled').count() === 4, 'falsch getippt: diese Seite ist für das Feld gesperrt'); const w2 = await duelKey(2, false); await page.touchscreen.tap(w2.x, w2.y); ok((await page.locator('.duel-p1 .duel-msg').textContent()).startsWith('Es waren'), 'beide falsch: kein Stern, Lösung wird gezeigt'); }
    else { const g = await duelKey(2, true); await page.touchscreen.tap(g.x, g.y); }
  }
  ok((await page.locator('.duel-ctrl').textContent()).includes('Das Duell ist vorbei.'), 'nach 5 Feldern endet das Duell ohne Rangliste');
  if (full) await shotAll(page, 'duell_ende');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Einstellungen der App, Auswertung, Speichern');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Lege die Zahl' }).click();
  await page.locator('.level-btn', { hasText: 'Zwanzigerfeld' }).click();
  await page.locator('.btn-go').click();
  t = await task(page);
  for (let i = 0; i < t.solution; i++) await tapCell(page, i);
  await page.locator('.entry .btn-go').click(); await confirm(page);
  await finishRound(page);
  await page.locator('.result-actions .btn', { hasText: 'Andere Übung' }).click();
  ok(await page.locator('.mode-tile.is-sel', { hasText: 'Lege die Zahl' }).count() === 1, 'zuletzt gewählte Übung ist vorgewählt');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Zahlen bis 20 strukturiert legen'), 'Kompetenzen aus dem Manifest');
  ok((await page.locator('.t-table tbody').textContent()).includes('zählt einzeln statt Strukturen zu nutzen'), 'Beobachtung ZAEHLT erscheint bei den Fehlertypen');
  if (full) await shotAll(page, 'lehrkraft_auswertung');
  await tab(page, 'Einstellungen');
  ok((await page.locator('.t-body').textContent()).includes('Farben der Wendeplättchen') && (await page.locator('.t-body').textContent()).includes('Blitzzeit'), 'app-spezifische Einstellungen: Feldtyp, Farben, Blitzzeit, Füllregel');
  await page.locator('.t-body select[aria-label="Farben der Wendeplättchen"]').selectOption('rot-gelb');
  await page.locator('.t-body select[aria-label="Füllregel beim Legen"]').selectOption('frame');
  const fl = page.locator('.t-num', { hasText: 'Blitzzeit' }).locator('input'); await fl.fill('600'); await fl.dispatchEvent('change');
  if (full) await shotAll(page, 'lehrkraft_einstellungen');
  await closeTeacher(page);
  await page.reload();
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  eq(await page.evaluate(() => [LA.profiles.settings.app.colors, LA.profiles.settings.app.flashMs, LA.profiles.settings.app.fillRule]), ['rot-gelb', 600, 'frame'], 'Einstellungen bleiben nach Neuladen erhalten');
  await page.locator('.mode-tile', { hasText: 'Zerlegen sehen' }).click(); await page.locator('.btn-go').click();
  ok(await page.locator('.tf-tok.tf-c2 circle[fill="#f0c330"]').count() > 0, 'Farbe der Plättchen folgt der Einstellung (gelb)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=wieviele&stufe=4&seed=2');
  t = await task(page);
  if (t.solution > 5 && t.solution < 15) ok(await page.locator('.tf-tok[data-i="10"]').count() === 1, 'Füllregel „erst das erste Zehnerfeld“ bestimmt die strukturierte Lage');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  section('W-A1: Rechenstreifen und „Eine Zahl – viele Bilder“');
  ctx = await newContext(browser); page = await newPage(ctx);
  await start(page, '?embed=1&profil=S&modus=lege&stufe=9&seed=3');
  let tw = await task(page);
  eq([await page.locator('.tf-cell').count(), await page.locator('.tf-cell.is-a').count(), await page.locator('.tf-cell.is-b').count()], [10, 5, 5], 'Rechenstreifen: 10 Felder, Farbwechsel nach 5');
  for (let i = 0; i < tw.data.n; i++) await page.locator('.tf-cell').nth(i).click();
  await page.locator('.entry .btn-go:visible').click();
  ok((await bubble(page)).length > 0 && !(await page.locator('.fb-again').count()), 'Zahl im Rechenstreifen gelegt: ' + await bubble(page));
  if (full) await shotAll(page, 'rechenstreifen');
  for (let seed = 1; seed < 200; seed++) { await start(page, '?embed=1&profil=S&modus=bilder&stufe=9&seed=' + seed); tw = await task(page); if (tw.data.n >= 7 && tw.data.cards.some(c => c.kind === 'strip' && c.n === tw.data.n) && tw.data.cards.some(c => c.kind === 'ten' && c.n === tw.data.n)) break; }
  const split = await page.evaluate(n => [...document.querySelectorAll('.a1-bcard')].filter((b, i) => LA.shell.task.data.cards[i].n === n && ['strip', 'ten'].includes(LA.shell.task.data.cards[i].kind)).map(b => [b.querySelectorAll('.tf-c1').length, b.querySelectorAll('.tf-c2').length]), tw.data.n);
  eq(split, [[5, tw.data.n - 5], [5, tw.data.n - 5]], 'Rechenstreifen und Zehnerfeld zeigen dieselbe Farbaufteilung (' + tw.data.n + ' = 5 + ' + (tw.data.n - 5) + ')');
  for (const i of tw.solution) await page.locator('.a1-bcard').nth(i).click();
  if (full) await shotAll(page, 'bilder');
  await page.locator('.entry .btn-go:visible').click();
  ok((await bubble(page)).startsWith('Richtig'), 'alle Bilder zur Zahl gefunden');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();
  await browser.close();
}

main('a1_plaettchenfeld', run).catch(e => { console.error(e); process.exit(1); });
