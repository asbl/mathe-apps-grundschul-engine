/* E2E-Test für A5 Zahlenstrahl: node tests/e2e_a5_zahlenstrahl.js [--shots] [--webkit]
   Prüft die Komponente (Striche, Beschriftung bis 1000, Zoom und Verschieben, Sprungbögen zeichnen/beschriften/löschen, Kärtchen setzen),
   jede Übungsform mit richtigen und falschen Antworten, das Partnerspiel und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'a5_zahlenstrahl.html');
groups.push(['.a5-line', '.a5-zone'], ['.a5-clues', '.numpad'], ['.a5-bar', '.a5-line'], ['.a5-say', '.a5-line'], ['.nl-box', '.nl-tray'], ['.work', '.entry'], ['.slots', '.numpad']);

/** Bildschirmpunkt zu einer Zahl auf dem Strahl */
const at = (page, v, dy) => page.evaluate(([v, dy]) => { const f = LA.NumberLine.last, p = new DOMPoint(f.x(v), 150 + (dy || 0)).matrixTransform(f.svg.getScreenCTM()); return { x: p.x, y: p.y }; }, [v, dy || 0]);
const clickAt = async (page, v) => { const p = await at(page, v); await page.mouse.click(p.x, p.y); };
const dragJump = async (page, a, b) => { const p = await at(page, a), q = await at(page, b); await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move((p.x + q.x) / 2, p.y - 4, { steps: 4 }); await page.mouse.move(q.x, q.y, { steps: 4 }); await page.mouse.up(); };
const F = (page, expr) => page.evaluate(e => { const f = LA.NumberLine.last; return eval(e); }, expr);
const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: t.solution, rep: !!t.rep, data: JSON.parse(JSON.stringify(t.data)), type: t.answerType, choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const type = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); await page.locator('.np-ok').click(); };
const confirm = page => page.locator('.np-ok:visible, .confirm-box .btn').first().click();
const auto = async page => { await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task))); await confirm(page); };
const finishRound = async page => { while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await page.locator('.bubble-actions .btn').last().click(); continue; } await auto(page); } };
const until = async (page, pred, max) => { for (let i = 0; i < (max || 25); i++) { const t = await task(page); if (!t.rep && pred(t)) return t; await auto(page); } throw new Error('Aufgabe nicht gefunden'); };
const lastLog = page => page.evaluate(() => { const l = LA.shell.session.pdata.log; return l[l.length - 1]; });
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const done = page => page.locator('.entry .btn-go').click();
const numFont = page => page.evaluate(() => { const el = document.querySelector('.nl-num'); return el ? el.getBoundingClientRect().height : 0; });
const labelsOverlap = page => page.evaluate(() => { const r = [...document.querySelectorAll('.nl-num')].map(e => e.getBoundingClientRect()).sort((a, b) => a.left - b.left); return r.some((x, i) => i > 0 && x.left < r[i - 1].right - 1); });

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Zahlenstrahl erkunden', 'Zahl ablesen', 'Zahl setzen', 'Nachbarn', 'Ordnen', 'Schritte zählen', 'Springen = Rechnen', 'Schätzstrahl', 'Zahlen-Versteck', 'Welche Zahl ist gemeint?', 'Nachbarzahlen groß'], 'Standard: 11 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Strahl-Detektiv'), 'Fuchs: Strahl-Detektiv');

  section('Komponente Zahlenstrahl (Erkunden)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=frei');
  eq(await page.locator('.nl-tick').count(), 101, 'Strahl bis 100: ein Strich je Zahl');
  eq([await page.locator('.nl-tick.nl-major').count(), await page.locator('.nl-tick.nl-mid').count()], [11, 10], 'lange Striche an den Zehnern, mittellange an den Fünfern');
  ok(await page.evaluate(() => { const h = c => document.querySelector('.nl-tick.' + c).getBoundingClientRect().height; return h('nl-major') > h('nl-mid') && h('nl-mid') > h('nl-minor'); }), 'drei Strichlängen unterscheidbar');
  if (full) await shotAll(page, 'frei_100');
  // Sprünge zeichnen, beschriften, löschen
  await dragJump(page, 20, 50);
  eq(await F(page, 'f.getValue().jumps'), [{ from: 20, to: 50 }], 'Sprung durch Ziehen von Punkt zu Punkt');
  eq(await page.locator('.nl-jlabel').allTextContents(), ['+30'], 'Bogen ist beschriftet');
  eq(await F(page, 'f.figureAt'), 50, 'die Figur steht am Ziel des Sprungs');
  await dragJump(page, 50, 45);
  eq(await page.locator('.nl-jlabel').allTextContents(), ['+30', '−5'], 'Sprung zurück wird mit Minus beschriftet');
  ok(await page.evaluate(() => { const a = document.querySelectorAll('.nl-arc'); return a[0].getBoundingClientRect().width > 3 * a[1].getBoundingClientRect().width && a[0].getBoundingClientRect().height > a[1].getBoundingClientRect().height; }), 'größerer Sprung = breiterer und höherer Bogen');
  if (full) await shotAll(page, 'frei_spruenge');
  const apex = await page.evaluate(() => { const f = LA.NumberLine.last, x1 = f.x(20), x2 = f.x(50), top = 150 - 30 - Math.min(92, 26 + Math.abs(x2 - x1) * 0.3), p = new DOMPoint((x1 + x2) / 2, top).matrixTransform(f.svg.getScreenCTM()); return { x: p.x, y: p.y }; });
  await page.mouse.click(apex.x, apex.y);                  // auf den Scheitel des Bogens tippen
  eq(await F(page, 'f.getValue().jumps'), [{ from: 50, to: 45 }], 'Bogen antippen löscht ihn');
  await page.locator('.a5-bar .btn', { hasText: 'Zurück' }).click();
  eq(await F(page, 'f.getValue().jumps.length'), 0, 'Zurück nimmt den letzten Sprung weg');
  // Tastatur
  await page.locator('.nl-svg').focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space'); await page.keyboard.press('Shift+ArrowRight'); await page.keyboard.press('Space');
  eq(await F(page, 'f.getValue().jumps'), [{ from: 3, to: 13 }], 'Tastatur: Pfeile bewegen, Leertaste beginnt und beendet den Sprung');
  // bis 1000: lesbar, Zoom, Verschieben
  await page.locator('.a5-bar .btn[data-range="1000"]').click();
  eq(await page.locator('.nl-tick').count(), 101, 'Strahl bis 1000: Striche im Zehnerabstand');
  eq(await page.locator('.nl-num:not(.nl-small)').allTextContents(), ['0', '100', '200', '300', '400', '500', '600', '700', '800', '900', '1000'], 'Hunderter sind beschriftet');
  ok(!(await labelsOverlap(page)) && await numFont(page) >= 20, 'Strahl bis 1000 lesbar: Zahlen überlappen nicht und sind groß genug (' + Math.round(await numFont(page)) + ' px)');
  if (full) await shotAll(page, 'frei_1000');
  await page.locator('.a5-bar .btn', { hasText: 'Größer' }).click(); await page.waitForTimeout(80);
  await page.locator('.a5-bar .btn', { hasText: 'Größer' }).click(); await page.waitForTimeout(80);
  eq(await F(page, 'f.view[1] - f.view[0]'), 250, 'Zoom: Ausschnitt wird kleiner');
  await page.locator('.a5-bar .btn', { hasText: 'Größer' }).click(); await page.locator('.a5-bar .btn', { hasText: 'Größer' }).click(); await page.waitForTimeout(120);
  eq(await F(page, 'f.unit'), 1, 'beim Zoomen erscheinen feinere Striche (100er → 10er → 1er)');
  ok(!(await labelsOverlap(page)), 'gezoomt: Beschriftung überlappt nicht');
  if (full) await shotAll(page, 'frei_zoom');
  await page.locator('.a5-bar .btn', { hasText: 'Verschieben' }).click();
  const v0 = await F(page, 'f.view[0]'), pa = await at(page, v0 + 40), pb = await at(page, v0 + 10);
  await page.mouse.move(pa.x, pa.y); await page.mouse.down(); await page.mouse.move(pb.x, pb.y, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(80);
  ok(await F(page, 'f.view[0]') > v0 + 20, 'Verschieben per Ziehen');
  if (full) {
    const box = await page.locator('.nl-svg').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.7);
    await page.evaluate(() => { window.__fr = []; let last = performance.now(); const loop = t => { window.__fr.push(t - last); last = t; if (window.__fr.length < 300) requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
    for (let k = 0; k < 40; k++) { await page.mouse.wheel(0, k < 20 ? 120 : -120); }
    const fr = await page.evaluate(() => window.__fr.slice(5)), fps = fr.length ? 1000 / (fr.reduce((a, b) => a + b, 0) / fr.length) : 0;
    ok(fps >= 50, 'Zoom ohne Ruckeln (' + Math.round(fps) + ' Bilder pro Sekunde im Testbrowser)');
    console.log('    Bildrate beim Zoomen: ' + Math.round(fps) + ' Bilder pro Sekunde');
  }
  await page.locator('.a5-bar .btn', { hasText: 'Alles zeigen' }).click(); await page.waitForTimeout(80);
  eq(await F(page, 'f.view'), [0, 1000], 'Alles zeigen');
  await page.locator('.a5-bar .btn[data-range="20"]').click();
  eq([await page.locator('.nl-cell').count(), await page.locator('.nl-cell.is-five').count(), await page.locator('.nl-cell.is-ten').count()], [21, 2, 3], 'Zahlenreihe 0–20: Fünfer und Zehner hervorgehoben');
  if (full) await shotAll(page, 'frei_reihe');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await page.goto(URL0 + '?werkzeug=1');
  ok(await page.locator('.a5-free .nl-svg').count() === 1 && !(await page.locator('.gear').count()), 'werkzeug=1 zeigt nur den Zahlenstrahl');
  if (full) {
    const cdp = await ctx.newCDPSession(page), box = await page.locator('.nl-svg').boundingBox(), y = box.y + box.height * 0.7, cx = box.x + box.width / 2;
    await page.locator('.a5-bar .btn', { hasText: 'Verschieben' }).click();
    ctx.setDefaultTimeout(30000);
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx - 40, y, id: 1 }, { x: cx + 40, y, id: 2 }] });
    for (let k = 1; k <= 6; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx - 40 - 25 * k, y, id: 1 }, { x: cx + 40 + 25 * k, y, id: 2 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(120);
    ok(await F(page, 'f.view[1] - f.view[0]') < 60, 'Zoomen mit zwei Fingern (Pinch)');
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  }
  await ctx.close();

  ctx = await newContext(browser); page = await newPage(ctx);

  section('1 Zahl ablesen');
  await start(page, '?embed=1&profil=S&modus=ablesen&stufe=5&seed=3&runde=20');
  ok(await numFont(page) >= 20 && !(await labelsOverlap(page)), 'in der Aufgabe: Zahlen am Strahl bis 1000 lesbar (' + Math.round(await numFont(page)) + ' px)');
  let t = await until(page, x => x.data.rest >= 20);
  ok(await page.locator('.nl-pointer').count() === 1, 'Pfeil markiert die gesuchte Zahl');
  if (full) await shotAll(page, 'ablesen_1000');
  await type(page, t.data.base + t.data.rest / 10);
  eq(await errs(page), ['SKALA'], 'jeden Strich als 1 statt 10 gezählt → SKALA');
  await type(page, t.solution + 10);
  eq(await errs(page), ['SKALA', 'Z±1'], 'einen Strich daneben → Z±1');
  ok(await page.locator('.nl-num.nl-small').count() > 0, 'Hilfe 1: Zwischenstriche werden beschriftet');
  if (full) await shotAll(page, 'ablesen_hilfe1');
  await type(page, t.solution + 10);
  await page.waitForFunction(v => LA.NumberLine.last.figureAt === v && LA.NumberLine.last.figX == null, t.solution, { timeout: 8000 });
  ok(await page.locator('.nl-jump').count() >= 1, 'Hilfe 2: die Figur springt den Weg');
  if (full) await shotAll(page, 'ablesen_hilfe2');
  await confirm(page); await finishRound(page);
  await start(page, '?embed=1&profil=F&modus=ablesen&stufe=2&seed=3');
  eq(await page.locator('.nl-rownum').allTextContents(), ['0', '5', '10', '15', '20'], 'Zahlenreihe: nur Fünfer und Zehner sind beschriftet');
  t = await task(page);
  if (full) await shotAll(page, 'ablesen_reihe');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig abgelesen');
  await confirm(page); await finishRound(page);

  section('2 Zahl setzen');
  await start(page, '?embed=1&profil=S&modus=setzen&stufe=3&seed=4');
  t = await task(page);
  eq(await page.locator('.nl-card').textContent(), String(t.solution), 'Kärtchen liegt bereit');
  if (full) await shotAll(page, 'setzen');
  await clickAt(page, t.solution + 1); await done(page);
  eq(await errs(page), ['Z±1'], 'einen Strich daneben → Z±1');
  ok(await page.locator('.a5-line.fb-again').count() === 1, 'Strahl orange gestrichelt');
  const card = await page.locator('.nl-flag').boundingBox(), target = await at(page, t.solution);
  await page.mouse.move(card.x + card.width / 2, card.y + 10); await page.mouse.down(); await page.mouse.move(target.x, target.y, { steps: 5 }); await page.mouse.up();
  eq(await F(page, 'f.marks.c'), t.solution, 'gesetztes Kärtchen lässt sich verschieben und rastet auf den Strich ein');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig gesetzt');
  if (full) await shotAll(page, 'setzen_richtig');
  await confirm(page);
  t = await task(page);                                    // Kärtchen aus der Ablage auf den Strahl ziehen
  const tray = await page.locator('.nl-card').boundingBox(), goal = await at(page, t.solution);
  await page.mouse.move(tray.x + tray.width / 2, tray.y + tray.height / 2); await page.mouse.down(); await page.mouse.move(goal.x, goal.y - 20, { steps: 6 }); await page.mouse.move(goal.x, goal.y, { steps: 3 }); await page.mouse.up();
  eq(await F(page, 'f.marks.c'), t.solution, 'Zahlkärtchen per Ziehen an die richtige Stelle setzen');
  await done(page); await confirm(page);
  t = await task(page);
  await done(page); await done(page); await done(page);
  await page.waitForFunction(v => LA.NumberLine.last.marks.c === v, t.solution, { timeout: 9000 });
  ok(true, 'Hilfe 2: Figur springt und setzt das Kärtchen');
  if (full) await shotAll(page, 'setzen_hilfe2');
  await confirm(page); await finishRound(page);

  section('3 Nachbarn');
  await start(page, '?embed=1&profil=S&modus=nachbarn&stufe=3&seed=1&runde=20');
  t = await until(page, x => x.kind === 'zehner');
  if (full) await shotAll(page, 'nachbarn');
  await type(page, t.data.hi); await type(page, t.data.lo);
  eq(await errs(page), ['NACHBAR_RICHTUNG'], 'Nachbarn vertauscht → NACHBAR_RICHTUNG');
  await page.locator('.slot').first().click(); await type(page, t.data.lo);
  await page.locator('.slot').nth(1).click(); await type(page, t.data.hi);
  ok((await bubble(page)).includes('Nachbarzehner'), 'richtig: ' + await bubble(page));
  await confirm(page); await finishRound(page);
  // Lernweg F (lila): beide Formen, mehr Hilfe am Strahl
  const seekF = async (q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const x = await task(page); if (pred(x)) return x; } throw new Error('Aufgabe nicht gefunden'); };
  t = await seekF('?embed=1&profil=F&modus=nachbarn&stufe=2', x => x.kind === 'zahl');
  let labs = (await page.locator('.nl-svg text, .nl-cell + text, .nl-svg .nl-num').allTextContents()).map(Number);
  ok(!labs.includes(t.data.lo) && !labs.includes(t.data.hi) && labs.includes(t.data.n), 'F, Nachbarzahlen: am Strahl fehlen genau die Nachbarn');
  ok((await page.locator('.prompt').first().textContent()).includes('fehlen genau die beiden Nachbarn'), 'F: Auftrag erklärt die Hilfe');
  await type(page, t.data.lo); await type(page, t.data.hi);
  ok((await bubble(page)).startsWith('Richtig'), 'F, Nachbarzahlen gelöst');
  t = await seekF('?embed=1&profil=F&modus=nachbarn&stufe=3', x => x.kind === 'zehner');
  eq(await page.locator('.nl-flag text').allTextContents(), ['?', '?'], 'F, Nachbarzehner: Fragezeichen an beiden Nachbarzehnern');
  eq(await page.evaluate(() => LA.NumberLine.last.marks), { qlo: t.data.lo, qhi: t.data.hi }, 'Fragezeichen stehen an den richtigen Stellen');
  await type(page, t.data.lo); await type(page, t.data.hi);
  ok((await bubble(page)).includes('Nachbarzehner'), 'F, Nachbarzehner gelöst');

  section('4 Ordnen');
  await start(page, '?embed=1&profil=S&modus=ordnen&stufe=3&seed=1');
  t = await task(page);
  eq(await page.locator('.nl-card').count(), 5, 'fünf Zahlkärtchen');
  if (full) await shotAll(page, 'ordnen');
  const sorted = t.solution, rev = v => sorted[4 - sorted.indexOf(v)];
  for (const v of t.data.vals) await clickAt(page, rev(v));
  await done(page);
  eq(await errs(page), ['GROESSER_KLEINER'], 'Reihenfolge umgekehrt → GROESSER_KLEINER');
  if (full) await shotAll(page, 'ordnen_falsch');
  await page.evaluate(() => { const f = LA.NumberLine.last; f.clear(); });
  for (const v of t.data.vals) await clickAt(page, v);
  await done(page);
  ok((await bubble(page)).startsWith('Richtig. Der Größe nach:'), 'alle Kärtchen richtig gesetzt');
  if (full) await shotAll(page, 'ordnen_richtig');
  await confirm(page); await finishRound(page);

  section('W-A5 Stufe 12 (s0): Zahlenreihe bis 10 mit Bildkarten');
  await start(page, '?embed=1&profil=S&modus=setzen&stufe=12&seed=3');
  t = await task(page);
  eq([await page.locator('.prompt').first().textContent(), await page.locator('.nl-card.is-pic svg.zb-dice').count(), await page.locator('.nl-card').getAttribute('aria-label')],
    ['Lege die Bildkarte an die passende Zahl.', 1, `Bildkarte mit ${t.solution} Augen`], 'Bildkarte (Würfelbild) statt Zahlkärtchen');
  eq(await page.locator('.nl-rownum').count(), 11, 'alle Zahlen 0 bis 10 stehen in der Reihe');
  if (full) await shotAll(page, 's0_setzen');
  const pc = await page.locator('.nl-card').boundingBox(), pg = await at(page, t.solution);
  await page.mouse.move(pc.x + pc.width / 2, pc.y + pc.height / 2); await page.mouse.down(); await page.mouse.move(pg.x, pg.y - 20, { steps: 6 }); await page.mouse.move(pg.x, pg.y, { steps: 3 }); await page.mouse.up();
  eq([await F(page, 'f.marks.c'), await page.locator('.nl-flag.is-pic svg').count()], [t.solution, 1], 'Bildkarte per Ziehen an die Zahl gelegt, Bild auf der Fahne');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig gelegt');
  await confirm(page);
  await start(page, '?embed=1&profil=S&modus=ordnen&stufe=12&seed=5');
  t = await task(page);
  eq(await page.locator('.nl-card.is-pic').count(), t.data.vals.length, 'Bildkarten zum Ordnen');
  ok(t.data.vals.length === 4 && t.data.vals.every(v => v >= 1 && v <= 10), 'vier Karten mit 1 bis 10');
  for (const v of t.data.vals) await clickAt(page, v);
  if (full) await shotAll(page, 's0_ordnen');
  const flags = await page.locator('.nl-flag.is-pic > rect').evaluateAll(r => r.map(e => e.getBoundingClientRect()).sort((a, b) => a.left - b.left));
  ok(flags.every((r, i) => !i || r.left >= flags[i - 1].right - 1), 'gelegte Bildkarten überlappen nicht');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig. Der Größe nach:'), 'alle Bildkarten richtig gelegt');
  await confirm(page);
  await page.evaluate(() => { window.__said = []; LA.speech.speak = x => { window.__said.push(x); }; });
  await page.locator('.top .help').click();
  ok((await page.evaluate(() => window.__said)).length > 0, 'Stufe 12 liest Hilfen vor (auch ohne Nichtleser-Profil)');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('5 Schritte zählen');
  await start(page, '?embed=1&profil=S&modus=schritte&stufe=3&seed=2&runde=20');
  t = await until(page, x => x.data.dir === -1);
  eq(await page.locator('.slot-row').textContent(), t.data.seq[0] + ',' + t.data.seq[1] + ',,,', 'Wimpelkette: zwei Zahlen gegeben, drei Lücken');
  if (full) await shotAll(page, 'schritte');
  await type(page, t.data.seq[1] + t.data.step); await type(page, t.data.seq[1] + 2 * t.data.step); await type(page, t.data.seq[1] + 3 * t.data.step);
  eq(await errs(page), ['NACHBAR_RICHTUNG'], 'vorwärts statt rückwärts → NACHBAR_RICHTUNG');
  await page.locator('.top .help').click(); await page.locator('.top .help').click();
  await page.waitForFunction(v => LA.NumberLine.last.figureAt === v && LA.NumberLine.last.figX == null, t.data.seq[4], { timeout: 9000 });
  eq(await F(page, 'f.getValue().jumps.length'), 4, 'Hilfe 2: die Figur springt alle Schritte');
  if (full) await shotAll(page, 'schritte_hilfe2');
  await confirm(page); await finishRound(page);

  section('6 Springen = Rechnen');
  await start(page, '?embed=1&profil=S&modus=springen&stufe=3&seed=1&runde=20');
  t = await until(page, x => x.data.parts.length >= 2 && x.data.op === '+');
  eq(await F(page, 'f.figureAt'), t.data.a, 'die Figur steht am Start');
  if (full) await shotAll(page, 'springen');
  await dragJump(page, t.data.a, t.data.a - 5); await done(page);
  eq(await errs(page), ['GROESSER_KLEINER'], 'bei Plus nach links gesprungen → GROESSER_KLEINER');
  await page.locator('.a5-zone .btn', { hasText: 'Zurück' }).click();
  for (const p of t.data.parts) await dragJump(page, p[0], p[1]);
  if (full) await shotAll(page, 'springen_bogen');
  await done(page);
  eq(await bubble(page), 'Richtig. ' + t.data.a + ' + ' + t.data.b + ' = ' + t.solution + '. Du bist mit ' + t.data.parts.length + ' Sprüngen angekommen.', 'eigener Weg in mehreren Sprüngen wird anerkannt');
  eq((await lastLog(page)).answer.slice(-1), [t.data.parts.map(p => '+' + (p[1] - p[0])).join(' ')], 'Protokoll: die Sprünge');
  await confirm(page);
  t = await task(page);
  await dragJump(page, t.data.a, t.solution); await done(page);
  ok((await bubble(page)).includes('mit einem Sprung'), 'ein direkter Sprung zählt auch');
  await confirm(page); await finishRound(page);
  await start(page, '?embed=1&profil=Fuchs&modus=springen&stufe=3&seed=1');
  t = await task(page);
  eq([await page.locator('.nl-num').count(), await page.locator('.nl-jump').count()], [0, t.data.parts.length], 'Fuchs: Strahl ohne Zahlen, nur Sprungbögen');
  if (full) await shotAll(page, 'springen_ohne_zahlen');
  await type(page, t.solution);
  ok(await page.locator('.nl-num').count() > 0, 'nach der Antwort erscheinen die Zahlen zur Kontrolle');
  await confirm(page); await finishRound(page);

  section('7 Schätzstrahl');
  await start(page, '?embed=1&profil=F&modus=schaetzen&stufe=7&seed=2');
  t = await task(page);
  eq([await page.locator('.nl-tick').count(), await page.locator('.nl-num').allTextContents()], [2, ['0', '100']], 'leerer Strahl: nur 0 und 100');
  if (full) await shotAll(page, 'schaetzen');
  const off = t.solution > 50 ? -8 : 8;
  await clickAt(page, t.solution + off); await done(page);
  eq(await bubble(page), 'Gut geschätzt. Du warst 8 daneben.', 'Rückmeldung nennt die Abweichung, kein richtig/falsch');
  eq([(await lastLog(page)).ok, (await lastLog(page)).err], [true, []], 'Schätzung wird nicht als Fehler gewertet');
  eq(await F(page, 'f.marks.t'), t.solution, 'die genaue Stelle wird gezeigt');
  if (full) await shotAll(page, 'schaetzen_rueckmeldung');
  await confirm(page);
  await page.locator('.top .help').click();
  eq(await page.locator('.nl-num').allTextContents(), ['0', '50', '100'], 'Hilfe 1: die Mitte wird beschriftet');
  await finishRound(page);

  section('9 Welche Zahl ist gemeint?');
  await start(page, '?embed=1&profil=S&modus=raetsel&stufe=6&seed=1&runde=20');
  t = await until(page, x => x.data.clues.some(c => c.t === 'gt'));
  eq(await page.locator('.a5-clues li').allTextContents(), t.data.texts, 'Hinweise stehen als Liste neben der Eingabe');
  if (full) await shotAll(page, 'raetsel');
  await type(page, t.data.clues.find(c => c.t === 'gt').x);
  eq(await errs(page), ['GROESSER_KLEINER'], 'Hinweis „größer als“ verletzt → GROESSER_KLEINER');
  await type(page, t.solution); await confirm(page); await finishRound(page);

  section('10 Strahl-Detektiv (Forscheraufgaben)');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=6&seed=4&runde=16');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    eq(await page.locator('.nl-num').allTextContents(), [String(t.data.p), String(t.data.q)], t.kind + ': nur zwei Zahlen stehen am Strahl');
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'finde') {
      for (const v of t.solution) await page.locator('.chip-num', { hasText: new RegExp('^' + v + '$') }).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'finde alle: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'c').label }).click();
      eq(await errs(page), ['SKALA'], 'ganzen Abstand als Schritt genommen → SKALA');
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'a').label }).click();
      ok((await bubble(page)).startsWith('Richtig. Das stimmt, weil'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'schritt') {
      await type(page, t.data.diff); eq(await errs(page), ['SKALA'], 'Schritt = ganzer Abstand → SKALA');
      await type(page, t.data.diff);
      ok(await page.locator('.nl-jump').count() === 1, 'Hilfe 1 zeigt den Abstand zwischen den beiden Zahlen');
      if (full) await shotAll(page, 'forscher_hilfe1');
      await type(page, t.solution); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['finde', 'mitte', 'pfeil', 'schritt', 'warum'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('8 Zahlen-Versteck');
  await page.goto(URL0 + '?embed=1&profil=S&modus=versteck&stufe=3');
  ok((await page.locator('.a5-say').textContent()).startsWith('Kind 1: Tippe auf deine Zahl.'), 'Kind 1 wählt verdeckt');
  ok(await page.locator('.a5-bar .btn', { hasText: 'Verstecken' }).isDisabled(), 'Verstecken erst nach der Wahl');
  await clickAt(page, 47);
  if (full) await shotAll(page, 'versteck_wahl');
  await page.locator('.a5-bar .btn', { hasText: 'Verstecken' }).click();
  ok(await page.locator('.nl-flag').count() === 0, 'die Zahl ist versteckt');
  let lo = 0, hi = 100, tries = 0;
  while (tries < 9) {
    const guess = Math.floor((lo + hi) / 2); tries++;
    await clickAt(page, guess);
    if (guess === 47) break;
    eq(await page.locator('.a5-a').first().textContent(), guess + (47 > guess ? ': Die Zahl ist größer.' : ': Die Zahl ist kleiner.'), 'Antwort größer/kleiner');
    if (47 > guess) lo = guess + 1; else hi = guess - 1;
    if (full && tries === 3) await shotAll(page, 'versteck_raten');
  }
  ok(tries <= 7 && (await page.locator('.a5-say').textContent()).startsWith('Gefunden! Es ist 47.'), 'gefunden in ' + tries + ' Versuchen');
  if (full) await shotAll(page, 'versteck_gefunden');
  await page.locator('.a5-bar .btn', { hasText: 'Noch einmal' }).click();
  ok((await page.locator('.a5-say').textContent()).startsWith('Kind 2:'), 'Rollen werden getauscht');
  await page.locator('.a5-bar .btn', { hasText: 'Die App wählt' }).click();
  ok((await page.locator('.a5-say').textContent()).startsWith('Ich habe eine Zahl versteckt.'), 'allein spielbar: die App wählt');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('W-A5 Klasse 4: Strahl bis 10 000, 100 000, 1 000 000, Ausschnitte, Nachbarzahlen groß, Zoom');
  ctx = await newContext(browser); page = await newPage(ctx);
  /** Abnahme: keine zwei Beschriftungen überlappen (alle sichtbaren Zahlen am Strahl) */
  const overlap = () => page.evaluate(() => { const r = [...document.querySelectorAll('.nl-svg .nl-num')].map(e => e.getBoundingClientRect()).filter(b => b.width); for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (r[i].left < r[j].right - 1 && r[j].left < r[i].right - 1 && r[i].top < r[j].bottom - 1 && r[j].top < r[i].bottom - 1) return [r.length, i, j]; return [r.length, -1]; });
  const seekB = async (q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const x = await task(page); if (pred(x)) return x; } throw new Error('Aufgabe nicht gefunden'); };
  for (const lv of [8, 9, 10, 11]) {
    t = await seekB('?embed=1&profil=S&modus=ablesen&stufe=' + lv, x => String(x.solution).indexOf('0', 1) > 0);
    const ov = await overlap();
    ok(ov[1] === -1 && ov[0] >= 2, 'Stufe ' + lv + ': ' + ov[0] + ' Beschriftungen, keine überlappt');
    const labs = await page.locator('.nl-svg .nl-num').allTextContents();
    if (lv >= 9) ok(labs.some(x => /\d\u202F\d{3}/.test(x)), 'Q1: Beschriftung mit schmalem Leerzeichen (' + labs.slice(0, 3).join(' | ') + ')');
    if (full && lv === 10) await shotAll(page, 'gross_ablesen');
    const sn = String(t.solution), zi = sn.indexOf('0', 1);
    await type(page, sn.slice(0, zi) + sn.slice(zi + 1));
    eq(await errs(page), ['STELLE_FEHLT'], 'Stufe ' + lv + ': Null vergessen (' + sn + ') → STELLE_FEHLT');
    await type(page, t.solution);
    ok((await bubble(page)).startsWith('Richtig.'), 'Stufe ' + lv + ' abgelesen: ' + t.solution);
  }
  t = await seekB('?embed=1&profil=S&modus=ablesen&stufe=9', x => x.solution % 10000 !== 0);
  await type(page, t.data.base + (t.solution - t.data.base) / 10);
  eq(await errs(page), ['SKALA_GROSS'], 'Striche als Hunderter statt Tausender gelesen → SKALA_GROSS');
  // Setzen mit Zoom: der Punkt unter dem Zoom-Mittelpunkt bleibt fest, keine Überlappung in jeder Zoomstufe
  t = await seekB('?embed=1&profil=S&modus=setzen&stufe=10', x => x.solution > 200000 && x.solution < 800000);
  const nlx = v => page.evaluate(v => LA.NumberLine.last.x(v), v);
  await page.evaluate(n => LA.NumberLine.last.setMark('c', n), t.solution);
  const x0 = await nlx(t.solution);
  for (let i = 0; i < 4; i++) {
    await page.locator('.a5-zone .btn', { hasText: 'Größer' }).click(); await page.waitForTimeout(60);
    const ov = await overlap(); ok(ov[1] === -1, 'Zoomstufe ' + (i + 1) + ': ' + ov[0] + ' Beschriftungen, keine überlappt');
    ok(Math.abs(await nlx(t.solution) - x0) < 1, 'Zoom um das Kärtchen: es bleibt an seiner Stelle');
  }
  if (full) await shotAll(page, 'gross_setzen_zoom');
  const unitNow = await page.evaluate(() => LA.NumberLine.last.unit);
  ok(unitNow < t.data.cfg.unit, 'gezoomt: feinere Striche (' + unitNow + ' statt ' + t.data.cfg.unit + ')');
  await page.evaluate(n => LA.NumberLine.last.setMark('c', n), t.solution + t.data.cfg.unit / 2);
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Toleranz: halbe Schrittweite gilt noch als richtig');
  // Erkunden bis 1 000 000: Mausrad-Zoom hält den Wert unter dem Zeiger fest, vier Zehnerpotenzen
  await page.goto(URL0 + '?embed=1&profil=S&modus=frei');
  await page.locator('.a5-bar .btn', { hasText: 'bis 1 000 000' }).click();
  const box = await page.locator('.nl-svg').boundingBox(), px = box.x + box.width * 0.3, py = box.y + box.height * 0.6;
  const valAt = () => page.evaluate(([x, y]) => { const f = LA.NumberLine.last, m = f.svg.getScreenCTM().inverse(), p = new DOMPoint(x, y).matrixTransform(m); return f.valueAt(p.x); }, [px, py]);
  const w0 = await valAt();
  await page.mouse.move(px, py);
  let worst = 0, spans = [];
  for (let i = 0; i < 60; i++) { await page.mouse.wheel(0, -120); await page.waitForTimeout(25); const ov = await overlap(); if (ov[1] !== -1) worst++; }
  await page.waitForTimeout(80);
  spans.push(await page.evaluate(() => LA.NumberLine.last.view[1] - LA.NumberLine.last.view[0]));
  ok(Math.abs(await valAt() - w0) <= 1000000 / 900, 'Mausrad-Zoom: Wert unter dem Zeiger bleibt fest, weniger als 1 Pixel der Ausgangsansicht (' + Math.round(w0) + ' → ' + Math.round(await valAt()) + ')');
  eq(spans[0], 100, 'Zoom über vier Zehnerpotenzen: von 1 000 000 bis 100');
  eq(worst, 0, 'in keiner Zoomstufe überlappen Beschriftungen');
  if (full) await shotAll(page, 'gross_frei_zoom');
  // Nachbarzahlen groß
  t = await seekB('?embed=1&profil=S&modus=nachbarng&stufe=10', x => x.kind === 'hunderttausender');
  if (full) await shotAll(page, 'nachbarn_gross');
  await type(page, t.solution[0][1]); await type(page, t.solution[0][0]);
  eq(await errs(page), ['NACHBAR_RICHTUNG'], 'Nachbarhunderttausender vertauscht → NACHBAR_RICHTUNG');
  await page.locator('.slot').first().click(); await type(page, t.solution[0][0]);
  await page.locator('.slot').nth(1).click(); await type(page, t.solution[0][1]);
  ok((await bubble(page)).includes('Nachbarhunderttausender'), 'richtig: ' + await bubble(page));
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Einstellungen, Auswertung, Speichern');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Zahl ablesen' }).click();
  await page.locator('.level-btn', { hasText: 'Strahl bis 1000' }).click();
  await page.locator('.btn-go').click();
  t = await until(page, x => x.data.rest >= 20);
  await type(page, t.data.base + t.data.rest / 10);
  await auto(page); await finishRound(page);
  await page.locator('.result-actions .btn', { hasText: 'Andere Übung' }).click();
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Zahlen am Zahlenstrahl ablesen und eintragen'), 'Kompetenzen aus dem Manifest');
  ok((await page.locator('.t-table tbody').textContent()).includes('Skalenwert falsch gedeutet'), 'SKALA erscheint mit Beispiel bei den Fehlertypen');
  if (full) await shotAll(page, 'lehrkraft_auswertung');
  await tab(page, 'Einstellungen');
  await page.locator('.t-check', { hasText: 'Figur' }).locator('input').uncheck();
  await closeTeacher(page);
  await page.reload();
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Schritte zählen' }).click(); await page.locator('.btn-go').click();
  ok(await page.locator('.nl-figure svg').count() === 0, 'Einstellung „Figur aus“ bleibt nach Neuladen erhalten');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('a5_zahlenstrahl', run).catch(e => { console.error(e); process.exit(1); });
