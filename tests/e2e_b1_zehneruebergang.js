/* E2E-Test für B1 Zehnerübergang: node tests/e2e_b1_zehneruebergang.js [--shots] [--webkit]
   Prüft das Material (Zwanzigerfeld, Rechenrahmen, Zahlenreihe) mit synchronem Schrittprotokoll, das Rechenblatt mit Zerlegungsbaum,
   freie Rechenwege (Abnahme: 7 + 8 auf drei Arten), jede Übungsform mit richtigen und falschen Antworten und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'b1_zehneruebergang.html');
groups.push(['.b1-term', '.b1-box'], ['.b1-box', '.b1-say'], ['.b1-say', '.b1-log'], ['.b1-box', '.b1-sheet'], ['.b1-term', '.b1-sheet'], ['.b1-zone', '.stage'], ['.b1-multi', '.btn-go'], ['.b1-term', '.b1-pic']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: t.solution, rep: !!t.rep, data: JSON.parse(JSON.stringify(t.data)), pl: JSON.parse(JSON.stringify(t.data.pl || {})), type: t.answerType, hints: t.hints.map(h => h.text), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const keys = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
/** Lücken des Rechenblatts füllen ({ x: 2, y: 3, o2: '−' }) und mit OK abgeben */
const fill = async (page, vals, noOk) => {
  for (const [id, v] of Object.entries(vals)) {
    if (v === '+' || v === '−') { const b = page.locator('.b1-opbtn[data-id="' + id + '"]'); if (await b.textContent() !== v) await b.click(); continue; }
    await page.locator('.b1-slot[data-id="' + id + '"]').click(); await keys(page, v);
  }
  if (!noOk) await page.locator('.np-ok').click();
};
const slots = page => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.b1-slot')].map(b => [b.dataset.id, b.textContent])));
const confirm = page => page.locator('.np-ok:visible, .confirm-box .btn').first().click();
const auto = async page => { await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task))); await confirm(page); };
const next = async page => { const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else await page.locator('.confirm-box .btn, .np-ok:visible').last().click(); };
const finishRound = async page => { while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; } await auto(page); } };
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const lastLog = page => page.evaluate(() => { const l = LA.shell.session.pdata.log; return l[l.length - 1]; });
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
/** seltene Aufgabe: Startwerte durchprobieren, bis die erste Aufgabe passt */
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };
const done = page => page.locator('.entry .btn-go').click();
const Z = page => page.evaluate(() => LA.app.zeig);
const log = page => page.locator('.b1-log li').allTextContents();
const tapCell = async (page, i) => { const b = await page.locator('.tf-cell[data-i="' + i + '"]').first().boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const tapBead = async (page, r, i) => { const b = await page.locator('.ab-bead[data-r="' + r + '"][data-i="' + i + '"]').first().boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(280); };
const at = (page, v) => page.evaluate(v => { const f = LA.NumberLine.last, p = new DOMPoint(f.x(v), 150).matrixTransform(f.svg.getScreenCTM()); return { x: p.x, y: p.y }; }, v);
const jump = async (page, a, b) => { const p = await at(page, a), q = await at(page, b); await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move((p.x + q.x) / 2, p.y - 4, { steps: 4 }); await page.mouse.move(q.x, q.y, { steps: 4 }); await page.mouse.up(); };
const AGAIN = 'Schau noch einmal genau hin.';

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, p;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Zeig es mir', 'Zerlege richtig', 'Schritt für Schritt', 'Augen zu', 'Wie rechnest du?', 'Ableiten-Kette', 'Brücke bauen'], 'Standard: 7 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=F');
  ok(!(await page.locator('.mode-title').allTextContents()).includes('Brücke bauen'), 'F-Profil: kein Zeitspiel');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Strategie-Vergleich'), 'Fuchs: Strategie-Vergleich');

  section('1 Zeig es mir: Zwanzigerfeld mit Schrittprotokoll');
  await start(page, '?embed=1&profil=S&modus=zeig&stufe=2&seed=1&runde=20');
  t = await task(page); p = t.pl;
  eq([(await Z(page)).cur, await log(page), await page.locator('.b1-say').textContent()], [p.a, [], `Es liegen ${p.a}. Lege ${p.b} dazu.`], 'Ausgangslage: erste Zahl liegt, Protokoll leer');
  if (full) await shotAll(page, 'zeig_start');
  for (let i = p.a; i < 10; i++) await tapCell(page, i);
  eq([(await Z(page)).cur, await log(page), await page.locator('.b1-say').textContent()], [10, [`${p.a} + ${p.x} = 10`], `Jetzt sind es 10. Der Zehner ist voll. Noch ${p.y} dazu.`], 'bis 10 gelegt: erste Protokollzeile und Kommentar');
  if (full) await shotAll(page, 'zeig_zehn');
  await done(page);
  eq([await errs(page), await bubble(page)], [['SONST'], AGAIN], 'bei 10 stehen geblieben: noch nicht fertig');
  for (let i = 10; i < p.r + 1; i++) await tapCell(page, i);
  eq(await log(page), [`${p.a} + ${p.x} = 10`, `10 + ${p.y + 1} = ${p.r + 1}`], 'ein Plättchen zu viel: das Protokoll zeigt den Stand am Material');
  await done(page);
  eq(await errs(page), ['SONST', 'ERG±1'], 'eins zu viel → ERG±1');
  await tapCell(page, p.r);
  eq([(await Z(page)).cur, await log(page)], [p.r, [`${p.a} + ${p.x} = 10`, `10 + ${p.y} = ${p.r}`]], 'Material und Protokoll synchron');
  await done(page);
  eq(await bubble(page), `Richtig. ${p.a} + ${p.x} = 10 und 10 + ${p.y} = ${p.r}. Also ${p.a} + ${p.b} = ${p.r}.`, 'Lob nennt beide Schritte');
  if (full) await shotAll(page, 'zeig_richtig');
  await confirm(page);

  section('1 Zeig es mir: Rechenrahmen und Zahlenreihe');
  t = await task(page); p = t.pl;
  await page.locator('.b1-matbtn', { hasText: 'Rechenrahmen' }).click();
  eq([(await Z(page)).kind, (await Z(page)).cur, await page.locator('.ab-bead').count()], ['rahmen', p.a, 20], 'Rechenrahmen: erste Zahl eingestellt');
  await tapBead(page, 0, 9);
  eq([(await Z(page)).cur, await log(page)], [10, [`${p.a} + ${p.x} = 10`]], 'obere Stange voll geschoben');
  if (full) await shotAll(page, 'zeig_rahmen');
  await tapBead(page, 1, p.y - 1);
  eq([(await Z(page)).cur, await log(page)], [p.r, [`${p.a} + ${p.x} = 10`, `10 + ${p.y} = ${p.r}`]], 'Rest auf der unteren Stange');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Rechenrahmen: ' + await bubble(page));
  await confirm(page);
  t = await task(page); p = t.pl;
  eq((await Z(page)).kind, 'rahmen', 'das gewählte Material bleibt für die nächste Aufgabe');
  await page.locator('.b1-matbtn', { hasText: 'Zahlenreihe' }).click();
  await jump(page, p.a, 10);
  eq([(await Z(page)).cur, await log(page)], [10, [`${p.a} + ${p.x} = 10`]], 'Zahlenreihe: Sprung bis zur 10');
  await jump(page, 10, p.r);
  eq([(await Z(page)).cur, await log(page)], [p.r, [`${p.a} + ${p.x} = 10`, `10 + ${p.y} = ${p.r}`]], 'zweiter Sprung zum Ergebnis');
  if (full) await shotAll(page, 'zeig_reihe');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Zahlenreihe: ' + await bubble(page));
  await confirm(page); await finishRound(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('1 Zeig es mir: Minus');
  await start(page, '?embed=1&profil=S&modus=zeig&stufe=4&seed=1&runde=20');
  t = await task(page); p = t.pl;
  for (let i = p.a - 1; i >= 10; i--) await tapCell(page, i);
  eq([(await Z(page)).cur, await log(page)], [10, [`${p.a} − ${p.x} = 10`]], 'bis zur 10 weggenommen (durchgestrichen)');
  for (let i = 9; i >= p.r; i--) await tapCell(page, i);
  eq(await log(page), [`${p.a} − ${p.x} = 10`, `10 − ${p.y} = ${p.r}`], 'zweiter Schritt');
  if (full) await shotAll(page, 'zeig_minus');
  await done(page);
  eq(await bubble(page), `Richtig. ${p.a} − ${p.x} = 10 und 10 − ${p.y} = ${p.r}. Also ${p.a} − ${p.b} = ${p.r}.`, 'Lob');
  await confirm(page);
  t = await task(page); p = t.pl;
  await page.locator('.top .help').click();
  eq(await bubble(page), t.hints[0], 'Hilfe 1');
  await page.locator('.top .help').click();
  await page.waitForFunction(r => LA.app.zeig.cur === r, p.r);
  eq([await bubble(page), await log(page)], [t.hints[1], [`${p.a} − ${p.x} = 10`, `10 − ${p.y} = ${p.r}`]], 'Hilfe 2 spielt den Weg vor, das Protokoll schreibt mit');
  if (full) await shotAll(page, 'zeig_hilfe2');
  await finishRound(page);

  section('2 Zerlege richtig');
  await start(page, '?embed=1&profil=S&modus=zerlege&stufe=3&seed=1&runde=20');
  t = await task(page); p = t.pl;
  eq(await page.locator('.b1-slot').count(), 2, 'Zerlegungsbaum mit zwei Feldern');
  if (full) await shotAll(page, 'zerlege');
  await fill(page, { x: p.x, y: p.y + 1 });
  eq([await errs(page), await bubble(page)], [['ZERL_FALSCH'], AGAIN], 'Teile ergeben nicht die zweite Zahl → ZERL_FALSCH');
  ok(await page.locator('.b1-sheet.fb-again').count() === 1, 'Rechenblatt orange markiert');
  if (p.x !== p.y) { await fill(page, { x: p.y, y: p.x }); ok((await errs(page)).includes('ZEHNERFREUND'), 'Teile vertauscht (führt nicht zur 10) → ZEHNERFREUND'); }
  await fill(page, { x: p.x, y: p.y });
  eq(await bubble(page), `Richtig. ${p.b} = ${p.x} + ${p.y}: erst ${p.x} bis zur 10, dann noch ${p.y}.`, 'Lob');
  if (full) await shotAll(page, 'zerlege_richtig');
  await confirm(page); await finishRound(page);
  await start(page, '?embed=1&profil=S&modus=zerlege&stufe=1&seed=1');
  t = await task(page); p = t.pl;
  await type(page, p.x === 9 ? 8 : p.x + 1);
  eq(await errs(page), ['ZEHNERFREUND'], 'Ergänzen zur 10 falsch → ZEHNERFREUND');
  await type(page, p.x === 9 ? 8 : p.x + 1);
  ok(await page.locator('.b1-pic').isVisible(), 'Hilfe 1 blendet das Zehnerfeld ein');
  if (full) await shotAll(page, 'zerlege_zehn_hilfe1');
  await type(page, p.x);
  eq(await bubble(page), `Richtig. ${p.a} und ${p.x} sind Zehnerfreunde.`, 'Lob');
  await confirm(page);

  section('3 Schritt für Schritt');
  await start(page, '?embed=1&profil=S&modus=schritt&stufe=3&seed=1&runde=20');
  t = await task(page); p = t.pl;
  if (full) await shotAll(page, 'schritt');
  await fill(page, { x: p.x, y: p.y, t: 11, r: p.r });
  eq(await errs(page), ['ZWISCHEN_10'], 'Zwischenergebnis ist nicht 10 → ZWISCHEN_10');
  eq(await page.locator('.b1-mirror').allTextContents(), [String(p.x), '11', String(p.y)], 'die Teilschritte übernehmen die Zahlen aus dem Baum');
  await fill(page, { t: 10 });
  eq(await bubble(page), `Richtig. ${p.a} + ${p.x} = 10, 10 + ${p.y} = ${p.r}.`, 'Lob');
  if (full) await shotAll(page, 'schritt_richtig');
  await confirm(page);
  t = await task(page); p = t.pl;
  await page.locator('.top .help').click(); await page.locator('.top .help').click();
  eq(await slots(page), { x: String(p.x), y: String(p.y), t: '10', r: String(p.r) }, 'Hilfe 2 füllt das Rechenblatt');
  await finishRound(page);
  await start(page, '?embed=1&profil=S&modus=schritt&stufe=2&seed=1');
  eq(Object.keys(await slots(page)), ['t', 'r'], 'Stufe 2: Zerlegung vorgegeben, nur Zwischenergebnis und Ergebnis');
  if (full) await shotAll(page, 'schritt_vorgegeben');
  t = await seek(page, '?embed=1&profil=S&modus=schritt&stufe=4', x => x.pl.a - x.pl.b !== x.pl.a + x.pl.b);
  p = t.pl;
  await fill(page, { x: p.x, y: p.y, t: 10, r: p.a + p.b });
  eq(await errs(page), ['MINUS_RICHTUNG'], 'bei Minus dazugerechnet → MINUS_RICHTUNG');
  await start(page, '?embed=1&profil=S&modus=schritt&stufe=6&seed=1');
  t = await task(page); p = t.pl;
  ok(p.a > 11 && p.t % 10 === 0 && p.t !== 10, 'Stufe 6: über einen Zehner bis 100 (' + p.a + ' ' + p.op + ' ' + p.b + ')');
  if (full) await shotAll(page, 'schritt_bis100');
  await fill(page, { x: p.x, y: p.y, t: p.t, r: p.r });
  ok((await bubble(page)).startsWith('Richtig.'), 'bis 100: ' + await bubble(page));

  section('4 Augen zu');
  await start(page, '?embed=1&profil=S&modus=augenzu&stufe=3&seed=1&runde=20');
  t = await task(page); p = t.pl;
  ok(await page.locator('.b1-box .cover').isVisible(), 'Material ist verdeckt');
  if (full) await shotAll(page, 'augenzu');
  await fill(page, { t: p.a, r: p.r });
  eq(await errs(page), ['ZWISCHEN_10'], 'Halt nicht bei 10 → ZWISCHEN_10');
  await fill(page, { t: 10, r: p.r });
  ok((await bubble(page)).startsWith('Richtig.'), 'Lob: ' + await bubble(page));
  await page.waitForFunction(() => document.querySelector('.b1-box .cover').hidden);
  ok(true, 'nach der Antwort wird aufgedeckt und der Weg gezeigt');
  if (full) await shotAll(page, 'augenzu_richtig');
  await confirm(page); await finishRound(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('5 Wie rechnest du? (Abnahme: 7 + 8 auf drei Arten)');
  const q78 = '?embed=1&profil=S&modus=wie&stufe=3', is78 = x => x.pl.a === 7 && x.pl.b === 8;
  t = await seek(page, q78, is78);
  const seed78 = await page.evaluate(() => new URLSearchParams(location.search).get('seed'));
  if (full) await shotAll(page, 'wie');
  await fill(page, { p1: 7, o1: '+', s1: 3, r1: 10, p2: 10, o2: '+', s2: 5, r2: 16 });
  eq(await errs(page), ['ERG±1'], 'Rechenfehler im zweiten Schritt → ERG±1');
  await fill(page, { r2: 15 });
  eq([await bubble(page), (await lastLog(page)).obs], ['Richtig. Du rechnest über die 10: 7 + 3 = 10, 10 + 5 = 15.', ['WEG_ZEHN']], '7 + 8 über die 10');
  if (full) await shotAll(page, 'wie_ueber10');
  await start(page, q78 + '&seed=' + seed78);
  await fill(page, { p1: 7, o1: '+', s1: 7, r1: 14, p2: 14, o2: '+', s2: 1, r2: 15 });
  eq([await bubble(page), (await lastLog(page)).obs], ['Richtig. Du verdoppelst: 7 + 7 = 14, 14 + 1 = 15.', ['WEG_DOPPEL']], '7 + 8 als 7 + 7 + 1');
  await start(page, q78 + '&seed=' + seed78);
  await fill(page, { p1: 8, o1: '+', s1: 8, r1: 16, p2: 16, o2: '−', s2: 1, r2: 15 });
  eq([await bubble(page), (await lastLog(page)).obs], ['Richtig. Du verdoppelst: 8 + 8 = 16, 16 − 1 = 15.', ['WEG_DOPPEL']], '7 + 8 als 8 + 8 − 1 (Rechenzeichen umgeschaltet)');
  if (full) await shotAll(page, 'wie_verdoppeln');
  await start(page, q78 + '&seed=' + seed78);
  await fill(page, { p1: 7, o1: '+', s1: 8, r1: 15 });
  eq(await bubble(page), 'Richtig. Du weißt es auswendig: 7 + 8 = 15.', 'eine Zeile reicht, wenn das Kind es weiß');
  await start(page, q78 + '&seed=' + seed78);
  await fill(page, { p1: 1, o1: '+', s1: 14, r1: 15 });
  eq(await errs(page), ['ZERL_FALSCH'], 'richtige Rechnung, die nicht zu 7 + 8 gehört → ZERL_FALSCH');
  await fill(page, { p1: 7, o1: '+', s1: 10, r1: 17, p2: 17, o2: '−', s2: 2, r2: 15 });
  eq(await bubble(page), 'Richtig. Dein Weg stimmt: 7 + 10 = 17, 17 − 2 = 15.', 'anderer richtiger Weg (Nachbaraufgabe) wird anerkannt');
  await start(page, '?embed=1&profil=S&modus=wie&stufe=4&seed=1');
  t = await task(page); p = t.pl;
  eq(await page.locator('.b1-opbtn').allTextContents(), ['−', '−'], 'Minusaufgabe: Rechenzeichen stehen auf minus');
  await fill(page, { p1: p.a, s1: p.x, r1: 10, p2: 10, s2: p.y, r2: p.r });
  ok((await bubble(page)).startsWith('Richtig. Du rechnest über die 10'), 'Minus über die 10: ' + await bubble(page));

  section('6 Ableiten-Kette');
  await start(page, '?embed=1&profil=S&modus=kette&stufe=3&seed=1');
  t = await task(page);
  if (full) await shotAll(page, 'kette');
  await fill(page, { r1: t.solution.r1, r2: t.solution.r2, r3: t.solution.r3 + 1 });
  eq(await errs(page), ['ERG±1'], 'letztes Ergebnis um 1 daneben → ERG±1');
  await fill(page, { r3: t.solution.r3 });
  eq(await bubble(page), 'Richtig. Die zweite Zahl wird immer 1 größer. Das Ergebnis wird auch 1 größer.', 'Lob beschreibt, was auffällt');
  if (full) await shotAll(page, 'kette_richtig');

  section('7 Brücke bauen');
  t = await seek(page, '?embed=1&profil=S&modus=bruecke&stufe=3', x => x.data.stones.includes(x.pl.y) && x.pl.y !== x.pl.x);
  p = t.pl;
  if (full) await shotAll(page, 'bruecke');
  await page.locator('.choice', { hasText: new RegExp('^' + p.y + '$') }).click();
  eq(await errs(page), ['ZERL_FALSCH'], 'den Rest statt des ersten Teils gewählt → ZERL_FALSCH');
  ok(await page.locator('.b1-river.is-across').count() === 0, 'die Eule bleibt am Ufer');
  await page.locator('.choice', { hasText: new RegExp('^' + p.x + '$') }).click();
  eq([await bubble(page), await page.locator('.b1-river.is-across').count(), await page.locator('.b1-stone-n').textContent()], [`Richtig. ${p.a} + ${p.x} = 10. Die Eule ist drüben.`, 1, String(p.x)], 'richtiger Stein: die Eule kommt hinüber');
  if (full) await shotAll(page, 'bruecke_richtig');
  await start(page, '?embed=1&profil=S&modus=bruecke&stufe=1&seed=1');
  t = await task(page);
  ok(t.kind === 'zehn' && (await page.locator('.prompt').textContent()).includes('+ _ = 10'), 'Stufe 1: Ergänzen zur 10');

  section('8 Strategie-Vergleich');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=5&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'wege' || t.kind === 'ueber') {
      const wrongItem = t.data.items.find(it => !it.ok);
      await page.locator('.b1-item').nth(t.data.items.indexOf(wrongItem)).click(); await done(page);
      eq(await bubble(page), AGAIN, t.kind + ': falsche Auswahl');
      await page.locator('.b1-item').nth(t.data.items.indexOf(wrongItem)).click();
      for (const it of t.data.items) if (it.ok) await page.locator('.b1-item').nth(t.data.items.indexOf(it)).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'finde alle (' + t.kind + '): ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'geschickt') {
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'b').label }).click();
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'a').label }).click();
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['doppel', 'geschickt', 'gleich', 'ueber', 'wege'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Einstellungen, Auswertung, Speichern');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Zerlege richtig' }).click();
  await page.locator('.level-btn', { hasText: 'Plus, selbst zerlegen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page); p = t.pl;
  await fill(page, { x: p.x, y: p.y + 1 });
  await auto(page); await finishRound(page);
  await page.locator('.result-actions .btn', { hasText: 'Andere Übung' }).click();
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Zum Zehner ergänzen und die zweite Zahl passend zerlegen'), 'Kompetenzen aus dem Manifest');
  ok((await page.locator('.t-table tbody').textContent()).includes('zweite Zahl falsch zerlegt'), 'ZERL_FALSCH erscheint bei den Fehlertypen');
  if (full) await shotAll(page, 'lehrkraft_auswertung');
  await tab(page, 'Einstellungen');
  await page.locator('select', { has: page.locator('option[value="rahmen"]') }).selectOption('rahmen');
  await closeTeacher(page);
  await start(page, '?embed=1&profil=S&modus=zeig&stufe=2&seed=1');
  eq([(await Z(page)).kind, await page.locator('.b1-matbtn.is-sel').textContent()], ['rahmen', 'Rechenrahmen'], 'Einstellung „Material: Rechenrahmen“ bleibt erhalten');
  await start(page, '?embed=1&profil=S&modus=augenzu&stufe=3&seed=1');
  await page.locator('.top .help').click(); await page.locator('.top .help').click();
  await page.waitForFunction(() => !!document.querySelector('.b1-box .ab-bead') && document.querySelector('.b1-box .cover').hidden);
  ok(true, 'Augen zu nutzt ebenfalls den Rechenrahmen und deckt bei Hilfe 2 auf');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('b1_zehneruebergang', run).catch(e => { console.error(e); process.exit(1); });
