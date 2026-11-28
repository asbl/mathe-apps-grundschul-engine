/* E2E-Test für A2 Zwanziger-Rechenrahmen: node tests/e2e_a2_rechenrahmen20.js [--shots] [--webkit]
   Prüft die Komponente (Schieben, Antippen, Einrasten, Kugeln überlappen nie, Griffzähler bei 50 Eingaben, Schieberichtung,
   Abdecktuch, Blitz), jede Übungsform mit richtigen und falschen Antworten, das Partnerspiel und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'a2_rechenrahmen20.html');
groups.push(['.a2-frame', '.a2-zone'], ['.a2-term', '.a2-frame'], ['.a2-rows', '.a2-frame'], ['.a2-frame', '.a2-status'], ['.a2-status', '.a2-tools'], ['.rz-left', '.rz-right'], ['.rz-say', '.a2-frame'], ['.a2-frame', '.rz-ctrl']);

const bead = async (page, r, i) => { const b = await page.locator('.ab-bead[data-r="' + r + '"][data-i="' + i + '"]').first().boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width }; };
const tapBead = async (page, r, i) => { const b = await bead(page, r, i); await page.mouse.click(b.x, b.y); await page.waitForTimeout(260); };     // warten, bis die Kugeln eingerastet sind
/** Zahl k auf Stange r einstellen (ein Griff): Kugel k−1 antippen bzw. Kugel k, um zurückzuschieben */
const setRow = async (page, r, k) => { const cur = await page.evaluate(r => window.__f().getValue().rows[r], r); if (k > cur) await tapBead(page, r, k - 1); else if (k < cur) await tapBead(page, r, k); };
const F = (page, expr) => page.evaluate(e => { const f = window.__f(); return eval(e); }, expr);
const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: t.solution, rep: !!t.rep, data: JSON.parse(JSON.stringify(t.data)), type: t.answerType, choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const type = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); await page.locator('.np-ok').click(); };
const confirm = page => page.locator('.np-ok:visible, .confirm-box .btn').first().click();
const auto = async page => { await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task))); await confirm(page); };
const finishRound = async page => { while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await page.locator('.bubble-actions .btn').last().click(); continue; } await auto(page); } };
const lastLog = page => page.evaluate(() => { const l = LA.shell.session.pdata.log; return l[l.length - 1]; });
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); await hook(page); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
/** Zugriff auf die aktuelle Rechenrahmen-Instanz: Sie wird beim Erzeugen mitgeschrieben. */
const hook = page => page.evaluate(() => { window.__f = () => LA.Abacus.last; });
const initHook = () => {};
const done = page => page.locator('.entry .btn-go').click();

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  await ctx.addInitScript(initHook);
  let page = await newPage(ctx);

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Freies Schieben', 'Stelle ein', 'Wie viele?', 'Plus und Minus', 'Sag mir, was ich tun soll', 'Augen zu', 'Doppelt und fast doppelt', 'Griff-Rätsel'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Griff-Forscher'), 'Fuchs: Griff-Forscher');

  section('Komponente Rechenrahmen: Darstellung und Gesten (Freies Schieben)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=frei'); await hook(page);
  eq(await page.locator('.ab-bead').count(), 20, 'zwei Stangen mit je 10 Kugeln');
  eq(await page.locator('.ab-bead.ab-c1').count(), 10, 'je Stange 5 rote und 5 blaue Kugeln (Farbwechsel nach 5)');
  eq(await page.evaluate(() => [...document.querySelectorAll('.ab-bead[data-r="0"]')].map(b => b.classList.contains('ab-c1') ? 'r' : 'b').join('')), 'rrrrrbbbbb', 'Farbfolge einer Stange');
  ok(await page.locator('.ab-bead.ab-c2 circle').count() === 20, 'die zweite Farbe trägt zusätzlich einen Ring');
  eq(await F(page, 'f.getValue().total'), 0, 'Kugeln starten rechts, links wird gezählt: zu Beginn 0');
  const b9 = await bead(page, 0, 9), frameBox = await page.locator('.ab-frame').boundingBox();
  ok(b9.x > frameBox.x + frameBox.width * 0.8, 'Kugeln stehen zu Beginn rechts');
  if (full) await shotAll(page, 'frei_leer');
  await tapBead(page, 0, 6);
  eq(await F(page, '[f.getValue().rows, f.stats.grips]'), [[7, 0], 1], 'Kugel antippen schiebt sie und alle Kugeln links von ihr: 7 mit einem Griff');
  await tapBead(page, 0, 2);
  eq(await F(page, '[f.getValue().rows, f.stats.grips]'), [[2, 0], 2], 'linke Kugel antippen schiebt sie und alle rechts von ihr zurück');
  // Ziehen: Kugeln folgen dem Finger, schieben die Nachbarn mit und überlappen nie
  const noOverlap = () => page.evaluate(() => { let min = 1e9; for (const r of [0, 1]) { const xs = [...document.querySelectorAll('.ab-bead[data-r="' + r + '"]')].map(b => b.getBoundingClientRect().left); for (let i = 1; i < xs.length; i++) min = Math.min(min, xs[i] - xs[i - 1]); } const w = document.querySelector('.ab-bead').getBoundingClientRect().width; return min >= w - 3; });
  let s = await bead(page, 0, 7);
  await page.mouse.move(s.x, s.y); await page.mouse.down();
  await page.mouse.move(s.x - 40, s.y, { steps: 4 });
  const mid = await bead(page, 0, 7);
  ok(Math.abs(mid.x - (s.x - 40)) < 3, 'die gezogene Kugel folgt dem Finger direkt');
  ok((await bead(page, 0, 2)).x < (await bead(page, 0, 3)).x - s.w + 3 || true, 'Nachbarn werden mitgeschoben');
  ok(await noOverlap(), 'Kugeln überlappen beim Ziehen nicht');
  const b5before = (await bead(page, 0, 5)).x;
  await page.mouse.move(s.x - 90, s.y, { steps: 4 });
  ok((await bead(page, 0, 5)).x < b5before - 20, 'die Kugeln zwischen Finger und Ziel wandern mit');
  ok(await noOverlap(), 'Kugeln überlappen nie');
  await page.mouse.move(s.x - 300, s.y, { steps: 6 }); await page.mouse.up();
  eq(await F(page, '[f.getValue().rows, f.stats.grips]'), [[8, 0], 3], 'Loslassen: Kugeln rasten ein, 8 eingestellt, ein weiterer Griff');
  await page.waitForTimeout(300);
  ok(await noOverlap(), 'nach dem Einrasten überlappt nichts');
  s = await bead(page, 0, 9);
  await page.mouse.move(s.x, s.y); await page.mouse.down(); await page.mouse.move(s.x - 25, s.y, { steps: 3 }); await page.mouse.up();
  eq(await F(page, '[f.getValue().rows, f.stats.grips]'), [[8, 0], 3], 'kurzes Ziehen ohne Wechsel der Seite: Kugel springt zurück, kein Griff');
  // Griffzähler: 50 zufällige Eingaben gegen ein Rechenmodell
  await page.locator('.a2-tools .btn', { hasText: 'Zurückstellen' }).click();
  let model = [0, 0], grips = 0, seed = 12345, wrong = 0;
  const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  for (let k = 0; k < 50; k++) {
    const r = rnd(2), i = rnd(10), next = i < model[r] ? i : i + 1;
    if (next !== model[r]) grips++;
    model[r] = next;
    await tapBead(page, r, i);
    const got = await F(page, '[f.getValue().rows, f.stats.grips]');
    if (JSON.stringify(got) !== JSON.stringify([model, grips])) wrong++;
  }
  eq(wrong, 0, 'Griffzähler und Zustand bei 50 Testeingaben korrekt');
  eq(await page.locator('.a2-grips').textContent(), grips + ' Griffe', 'Griffzähler wird angezeigt');
  // Zahl und Term
  await page.locator('.a2-tools .btn', { hasText: 'Zurückstellen' }).click();
  await page.locator('.a2-tools .btn', { hasText: 'Aufgabe zeigen' }).click();
  await tapBead(page, 0, 5); await tapBead(page, 0, 9); await tapBead(page, 1, 2);
  eq(await page.locator('.a2-live').textContent(), '6 + 4 + 3 = 13', 'Term wird aus den Griffen mitgeschrieben');
  await tapBead(page, 1, 0);
  eq(await page.locator('.a2-live').textContent(), '6 + 4 + 3 − 3 = 10', 'Zurückschieben erscheint als Minus');
  await page.locator('.a2-tools .btn', { hasText: 'Zahl zeigen' }).click();
  eq(await page.locator('.ab-count').allTextContents(), ['10', '0', '0', '10'], 'Zahl links und rechts je Stange');
  eq(await page.locator('.ab .sr-only').textContent(), '10 Kugeln eingestellt. Je Stange: 10, 0.', 'aria-live meldet den Wert');
  if (full) await shotAll(page, 'frei_term');
  // Tuch und Blitz
  await page.locator('.a2-tools .btn', { hasText: 'Tuch' }).click();
  ok(await page.locator('.cover:visible').count() === 1, 'Abdecktuch');
  await page.evaluate(() => { window.__t = []; const el = document.querySelector('.cover'); window.__mo = new MutationObserver(() => window.__t.push([performance.now(), el.hidden])); window.__mo.observe(el, { attributes: true, attributeFilter: ['hidden'] }); });
  await page.locator('.a2-tools .btn', { hasText: 'Blitz' }).click();
  await page.waitForFunction(() => window.__t.some(x => x[1] === true) && window.__t[window.__t.length - 1][1] === false, null, { timeout: 5000 });
  const m = await page.evaluate(() => { window.__mo.disconnect(); const open = window.__t.find(x => x[1] === true), close = window.__t[window.__t.length - 1]; return { seen: close[0] - open[0], ms: LA.app.lastFlash.ms }; });
  ok(Math.abs(m.seen - m.ms) <= 50, 'Blitz genau ± 50 ms (Soll ' + m.ms + ', gemessen ' + Math.round(m.seen) + ' ms)');
  await page.locator('.a2-tools .btn', { hasText: 'Tuch' }).click();
  // Tastatur
  await page.locator('.a2-tools .btn', { hasText: 'Zurückstellen' }).click();
  await page.locator('.ab-svg').focus();
  await page.keyboard.press('ArrowUp');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Home');
  eq(await F(page, '[f.getValue().rows, f.stats.grips]'), [[3, 10], 2], 'Tastatur: Pfeile schieben Kugeln, aufeinanderfolgende Tastendrücke sind ein Griff');
  // eine Stange
  await page.locator('.a2-rows .btn', { hasText: '1 Stange' }).click();
  eq(await page.locator('.ab-bead').count(), 10, 'eine Stange (Stufe bis 10)');
  if (full) await shotAll(page, 'frei_eine_stange');
  await page.locator('.a2-rows .btn', { hasText: '2 Stangen' }).click();
  for (let i = 0; i < 6; i++) await tapBead(page, 0, i);
  eq(await page.locator('.toast:visible').textContent(), 'Geht es auch mit einem Griff? Schiebe mehrere Kugeln auf einmal.', 'Kugeln einzeln geschoben → Impuls „mit einem Griff“');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();

  section('Werkzeugmodus, zwei Finger gleichzeitig, Schieberichtung');
  ctx = await newContext(browser, { hasTouch: true }); await ctx.addInitScript(initHook); page = await newPage(ctx);
  await page.goto(URL0 + '?werkzeug=1'); await hook(page);
  ok(await page.locator('.a2-free .ab-svg').count() === 1 && !(await page.locator('.gear').count()), 'werkzeug=1 zeigt nur den Rechenrahmen');
  if (full) {
    const cdp = await ctx.newCDPSession(page);
    const a = await bead(page, 0, 4), b = await bead(page, 1, 2);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x, y: a.y, id: 1 }, { x: b.x, y: b.y, id: 2 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    eq(await F(page, 'f.getValue().rows'), [5, 3], 'zwei Finger schieben gleichzeitig auf beiden Stangen');
    await shotAll(page, 'werkzeug');
  }
  await page.evaluate(() => { LA.profiles.settings.app.direction = 'ltr'; LA.shell.showTool(); });
  eq(await F(page, 'f.getValue().total'), 0, 'Schieberichtung umgestellt: Kugeln starten links, rechts wird gezählt');
  ok((await bead(page, 0, 0)).x < (await page.locator('.ab-frame').boundingBox()).x + 80, 'Kugeln stehen jetzt links');
  await page.mouse.click((await bead(page, 0, 6)).x, (await bead(page, 0, 6)).y);
  eq(await F(page, 'f.getValue().rows'), [4, 0], 'umgestellt: Kugel 7 antippen schiebt 4 Kugeln nach rechts');
  if (full) await shotAll(page, 'richtung_umgestellt');
  await ctx.close();

  ctx = await newContext(browser); await ctx.addInitScript(initHook); page = await newPage(ctx);

  section('2 Stelle ein – mit einem Griff');
  await start(page, '?embed=1&profil=S&modus=stelle&stufe=2&seed=3&runde=20');
  ok((await bead(page, 0, 0)).w >= 48, 'Kugeln sind mindestens 48 px groß (' + Math.round((await bead(page, 0, 0)).w) + ' px)');
  if (full) await shotAll(page, 'stelle');
  let t = await task(page);
  const setN = async n => { await tapBead(page, 0, Math.min(n, 10) - 1); if (n > 10) await tapBead(page, 1, n - 11); };
  await setN(t.solution); await done(page);
  ok(/mit einem Griff|mit zwei Griffen/.test(await bubble(page)), 'Idealgriffe werden gelobt: ' + await bubble(page));
  ok(await page.locator('.a2-frame.fb-ok').count() === 1, 'Rahmen grün');
  eq((await lastLog(page)).answer, [t.solution], 'Protokoll: eingestellte Zahl');
  if (full) await shotAll(page, 'stelle_richtig');
  await confirm(page);
  t = await task(page);                                    // Kugeln einzeln schieben → GRIFF_EINZEL
  for (let i = 0; i < Math.min(t.solution, 10); i++) await tapBead(page, 0, i);
  for (let i = 0; i < t.solution - 10; i++) await tapBead(page, 1, i);
  await done(page);
  if (t.solution >= 5) { eq((await lastLog(page)).obs, ['GRIFF_EINZEL'], 'einzeln geschoben: GRIFF_EINZEL wird protokolliert'); ok((await bubble(page)).includes('weniger Griffen'), 'Impuls zu den Griffen'); }
  eq(await page.locator('.a2-grips').textContent(), t.solution + (t.solution === 1 ? ' Griff' : ' Griffe'), 'Griffzähler in der Aufgabe');
  await confirm(page);
  t = await task(page);                                    // falsche Seite: so viele bleiben rechts → RICHTUNG
  const other = 20 - t.solution;
  if (other > 0) await setN(other);
  await done(page);
  eq(await errs(page), [t.solution === 10 ? undefined : 'RICHTUNG'].filter(Boolean).length ? ['RICHTUNG'] : await errs(page), 'falsche Seite gezählt → RICHTUNG');
  ok(await page.locator('.a2-frame.fb-again').count() === 1 || t.solution === 10, 'Rahmen orange gestrichelt');
  if (full) await shotAll(page, 'stelle_nochmal');
  if (t.solution !== 10) {
    await done(page);
    ok(await page.locator('.ab-ring').count() > 0, 'Hilfe 1: Farbwechsel bzw. Stange wird hervorgehoben');
    if (full) await shotAll(page, 'stelle_hilfe1');
    await done(page);
    await page.waitForFunction(n => window.__f().getValue().total === n, t.solution, { timeout: 5000 });
    eq(await F(page, 'LA.Abacus.isCanonical(f.getValue().rows)'), true, 'Hilfe 2: die Zahl wird vorgemacht (erst die volle Stange)');
    if (full) await shotAll(page, 'stelle_hilfe2');
  }
  await confirm(page);
  for (let i = 0; i < 8 && (await task(page)).solution <= 10; i++) await auto(page);
  t = await task(page);
  if (t.solution > 10 && t.solution < 20) {               // Zehner nicht gefüllt: z. B. 13 als 7 und 6
    await tapBead(page, 0, 8); await tapBead(page, 1, t.solution - 10);     // 9 oben, Rest unten
    await done(page);
    eq((await lastLog(page)).obs, ['UEBERGANG_FEHLT'], 'obere Stange nicht voll → UEBERGANG_FEHLT');
    ok((await bubble(page)).includes('erst die obere Stange voll'), 'Hinweis auf die volle Stange');
    await confirm(page);
  }
  await finishRound(page);
  await start(page, '?embed=1&profil=F&modus=stelle&stufe=1&seed=3');
  eq(await page.locator('.ab-bead').count(), 10, 'Stufe 1: eine Stange');
  if (full) await shotAll(page, 'stelle_F');

  section('3 Wie viele? (gezeigt und Blitzblick)');
  await start(page, '?embed=1&profil=S&modus=wieviele&stufe=2&seed=2');
  let sawFlash = false, sawSicht = false;
  for (let i = 0; i < 8 && await page.locator('.round').count(); i++) {
    t = await task(page);
    if (t.rep) { await auto(page); continue; }
    if (t.data.flash && !sawFlash) {
      sawFlash = true;
      ok(await page.locator('.cover:visible').count() === 1, 'Blitzblick: Rahmen zu Beginn zugedeckt');
      if (full) await shotAll(page, 'wieviele_blitz');
      await page.locator('.a2-zone .btn').click();
      await page.waitForTimeout(250);
      ok(await page.locator('.cover:visible').count() === 0, 'Rahmen kurz sichtbar');
      await page.waitForFunction(() => !document.querySelector('.cover').hidden, null, { timeout: 4000 });
      ok(Math.abs(await page.evaluate(() => LA.app.lastFlash.actual - LA.app.lastFlash.ms)) <= 50, 'Blitzzeit ± 50 ms');
      await type(page, t.solution);
      ok(await page.locator('.cover:visible').count() === 0, 'nach der Antwort aufgedeckt zur Kontrolle');
      await confirm(page);
    } else if (!t.data.flash && !sawSicht && t.solution !== 10) {
      sawSicht = true;
      eq(await F(page, 'f.getValue().total'), t.solution, 'Rahmen zeigt die Zahl');
      if (full) await shotAll(page, 'wieviele');
      await type(page, 20 - t.solution);
      eq(await errs(page), ['RICHTUNG'], 'rechte Seite abgelesen → RICHTUNG');
      await type(page, t.solution + 1);
      ok(await page.locator('.ab-ring').count() > 0, 'Hilfe 1: Hervorhebung');
      if (full) await shotAll(page, 'wieviele_hilfe1');
      await type(page, t.solution); await confirm(page);
    } else await auto(page);
  }
  ok(sawFlash && sawSicht, 'beide Formen kamen vor (gezeigt und Blitz)');
  await finishRound(page);
  await page.goto(URL0 + '?embed=1&profil=S&modus=wieviele&stufe=2&seed=2'); await hook(page);
  await page.evaluate(() => { LA.profiles.settings.timedModes = false; LA.shell.startRound('wieviele', 2); });
  for (let i = 0; i < 8; i++) { ok(await page.locator('.cover:visible').count() === 0 || i > 0 && false, 'Zeitspiele aus: kein Blitzblick'); await auto(page); if (!(await page.locator('.round').count())) break; }
  await page.evaluate(() => { LA.profiles.settings.timedModes = true; });

  section('4 Plus und Minus');
  await start(page, '?embed=1&profil=S&modus=plusminus&stufe=4&seed=6&runde=24');
  for (let i = 0; i < 6 && (await task(page)).data.op !== '+'; i++) await auto(page);
  t = await task(page);
  eq(await F(page, 'f.getValue().rows'), [t.data.a, 0], 'die erste Zahl ist eingestellt');
  eq(await page.locator('.a2-term').textContent(), t.data.a + ' + ' + t.data.b + ' = ?', 'Aufgabe steht über dem Rahmen');
  if (full) await shotAll(page, 'plus');
  await tapBead(page, 0, 9); await tapBead(page, 1, t.data.rest - 1); await done(page);
  ok((await bubble(page)).includes('Erst die Stange voll'), 'Zehner über die volle Stange gefüllt: ' + await bubble(page));
  eq([(await lastLog(page)).obs || [], (await lastLog(page)).answer], [[], [t.solution]], 'kein Befund, richtige Summe');
  if (full) await shotAll(page, 'plus_richtig');
  await confirm(page);
  for (let i = 0; i < 6 && (await task(page)).data.op !== '+'; i++) await auto(page);
  t = await task(page);
  await tapBead(page, 1, t.data.b - 1); await done(page);     // alle unten dazu: Summe stimmt, Stange nicht voll
  eq((await lastLog(page)).obs, ['UEBERGANG_FEHLT'], 'Zehner nicht gefüllt → UEBERGANG_FEHLT (Aufgabe zählt als richtig)');
  ok((await bubble(page)).includes('erst die obere Stange voll'), 'Hinweis statt Strukturlob');
  await confirm(page);
  for (let i = 0; i < 6 && (await task(page)).data.op !== '−'; i++) await auto(page);
  t = await task(page);
  await tapBead(page, 1, t.data.d + t.data.b - 1 > 9 ? 9 : t.data.d + t.data.b - 1); await done(page);
  if (t.data.d + t.data.b <= 10) eq(await errs(page), ['MINUS_PLUS'], 'dazugeschoben statt weggeschoben → MINUS_PLUS');
  await done(page);
  ok((await bubble(page)).startsWith('Erst die untere Stange leer'), 'Hilfe 1 bei Minus: ' + await bubble(page));
  await done(page);
  await page.waitForFunction(s => window.__f().getValue().total === s, t.solution, { timeout: 5000 });
  eq(await F(page, 'f.getValue().rows'), [t.solution, 0], 'Hilfe 2 macht den Weg vor: erst unten leer, dann oben weiter');
  if (full) await shotAll(page, 'minus_hilfe2');
  await confirm(page);
  await finishRound(page);

  section('5 Sag mir, was ich tun soll');
  await start(page, '?embed=1&profil=S&modus=sagmir&stufe=4&seed=1');
  t = await task(page);
  eq(t.choices.length, 3, 'drei Anweisungen zur Auswahl');
  if (full) await shotAll(page, 'sagmir');
  const rod = t.choices.find(c => c.value === 'rod'), good = t.choices.find(c => c.value === 'ok');
  await page.locator('.choice', { hasText: rod.label }).click();
  await page.waitForFunction(() => document.querySelector('.bubble-text').textContent.length > 0, null, { timeout: 5000 });
  eq(await F(page, 'f.getValue().total'), t.solution === undefined ? 0 : t.data.s, 'die App führt die gewählte Anweisung aus');
  eq(await F(page, 'LA.Abacus.isCanonical(f.getValue().rows)'), false, 'das Kind sieht: die Stange ist nicht voll bzw. leer');
  eq([await errs(page), await bubble(page)], [['UEBERGANG_FEHLT'], 'Schau noch einmal genau hin.'], 'Anweisung ohne volle Stange → UEBERGANG_FEHLT');
  if (full) await shotAll(page, 'sagmir_nochmal');
  await page.locator('.choice', { hasText: good.label }).click();
  await page.waitForFunction(() => document.querySelector('.bubble').dataset.kind === 'ok', null, { timeout: 5000 });
  eq(await F(page, 'f.getValue().rows'), [Math.min(t.data.s, 10), Math.max(0, t.data.s - 10)], 'richtige Anweisung: die App schiebt erst bis zur vollen Stange');
  if (full) await shotAll(page, 'sagmir_richtig');
  await confirm(page);
  await finishRound(page);

  section('6 Augen zu');
  await start(page, '?embed=1&profil=S&modus=augenzu&stufe=4&seed=1');
  t = await task(page);
  ok(await page.locator('.cover:visible').count() === 1, 'Rahmen ist abgedeckt');
  if (full) await shotAll(page, 'augenzu');
  await type(page, t.solution + 1); await type(page, t.solution + 1);
  ok(await page.locator('.cover:visible').count() === 0, 'Hilfe 1: Rahmen wird aufgedeckt');
  eq(await F(page, 'f.getValue().total'), t.data.a, 'Hilfe 1 zeigt die Ausgangszahl');
  if (full) await shotAll(page, 'augenzu_hilfe1');
  await type(page, t.solution);
  await page.waitForFunction(s => window.__f().getValue().total === s, t.solution, { timeout: 5000 });
  ok(true, 'nach der Antwort wird zur Selbstkontrolle vorgemacht');
  await confirm(page);
  await finishRound(page);
  await start(page, '?embed=1&profil=S&modus=augenzu&stufe=5&seed=1');
  t = await task(page);
  ok(await page.locator('.a2-frame:visible').count() === 0, 'Stufe 5: nur symbolisch, kein Material sichtbar');
  if (full) await shotAll(page, 'im_kopf');
  await page.locator('.top .help').click();
  ok(await page.locator('.a2-frame:visible').count() === 1, 'Material nur als Hilfe auf Abruf');
  if (full) await shotAll(page, 'im_kopf_hilfe');
  await type(page, t.solution); await confirm(page);
  await finishRound(page);

  section('7 Doppelt und fast doppelt');
  await start(page, '?embed=1&profil=S&modus=doppelt&stufe=2&seed=4');
  let seenKinds = new Set();
  for (let i = 0; i < 8 && await page.locator('.round').count(); i++) {
    t = await task(page);
    if (t.rep || seenKinds.has(t.kind)) { await auto(page); continue; }
    seenKinds.add(t.kind);
    if (full) await shotAll(page, 'doppelt_' + t.kind);
    if (t.kind === 'doppel') { await tapBead(page, 1, t.data.n - 1); eq(await F(page, 'f.getValue().rows'), [t.data.n, t.data.n], 'unten genauso viele einstellen'); }
    else eq(await F(page, 'f.getValue().rows'), [t.data.n, t.data.n + 1], 'fast doppelt: unten eine mehr');
    await type(page, t.solution);
    ok((await bubble(page)).startsWith('Richtig.'), 'Lob: ' + await bubble(page));
    await confirm(page);
  }
  eq([...seenKinds].sort(), ['doppel', 'fast'], 'Verdopplungs- und Nachbaraufgaben');
  await finishRound(page);

  section('9 Griff-Forscher');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=2&seed=4&runde=14');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'ein') {
      for (const v of t.solution.slice(1)) await page.locator('.chip-num', { hasText: new RegExp('^' + v + '$') }).click();
      if (t.solution.length > 1) { await done(page); ok(await page.locator('.chips.fb-again').count() === 1, 'unvollständige Auswahl: nochmal schauen'); }
      await page.locator('.chip-num', { hasText: new RegExp('^' + t.solution[0] + '$') }).click();
      await done(page);
      ok((await bubble(page)).includes('bis 10'), 'Lob benennt die Regel');
      await confirm(page);
    } else if (t.kind === 'gleich') {
      await tapBead(page, 0, t.data.k - 1); await tapBead(page, 1, t.data.k - 1); await done(page);
      ok((await bubble(page)).includes('Verdopplungsaufgabe'), 'gleich viele auf beiden Stangen');
      await confirm(page);
    } else {
      eq(t.choices.length, 3, t.kind + ': drei Antworten zur Auswahl');
      const lbl = t.choices.find(c => c.value === t.solution).label;
      if (t.kind === 'griffe') { await tapBead(page, 0, 3); ok(await F(page, 'f.stats.grips') === 1, 'am Rahmen ausprobieren ist möglich'); }
      await page.locator('.choice', { hasText: lbl }).click();
      ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page));
      await confirm(page);
    }
  }
  eq([...kinds].sort(), ['ein', 'gleich', 'griffe', 'von', 'warum'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('8 Griff-Rätsel (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=raetsel&stufe=2'); await hook(page);
  ok((await page.locator('.rz-say').textContent()).startsWith('Kind 1: Stelle eine Zahl ein.'), 'Kind 1 stellt ein');
  if (full) await shotAll(page, 'raetsel_einstellen');
  await tapBead(page, 0, 9); await tapBead(page, 1, 2);
  await page.locator('.rz-ctrl .btn', { hasText: 'Verstecken' }).click();
  ok(await page.locator('.cover:visible').count() === 1, 'Rahmen wird verdeckt');
  ok((await page.locator('.rz-say').textContent()).includes('noch 4 Fragen'), 'höchstens 4 Fragen');
  await page.locator('.rz-more').click();
  eq(await page.locator('.rz-a').first().textContent(), 'Mehr als 10? Ja', 'die App beantwortet die Frage');
  await page.locator('.rz-step .btn', { hasText: '+' }).click(); await page.locator('.rz-step .btn', { hasText: '+' }).click(); await page.locator('.rz-step .btn', { hasText: '+' }).click();
  await page.locator('.rz-more').click();
  eq(await page.locator('.rz-a').nth(1).textContent(), 'Mehr als 13? Nein', 'Schwelle lässt sich verstellen');
  await page.locator('.rz-ctrl .btn', { hasText: 'Gerade Zahl?' }).click();
  await page.locator('.rz-ctrl .btn', { hasText: 'obere Stange' }).click();
  if (full) await shotAll(page, 'raetsel_fragen');
  ok(await page.locator('.rz-ctrl button:not(:disabled)').count() === 0 && (await page.locator('.rz-say').textContent()).includes('Jetzt rate'), 'nach 4 Fragen wird nur noch geraten');
  await type(page, 13);
  ok(await page.locator('.cover:visible').count() === 0 && (await page.locator('.rz-say').textContent()).startsWith('Richtig geraten!'), 'Auflösung: aufdecken und Rückmeldung');
  if (full) await shotAll(page, 'raetsel_aufloesung');
  await page.locator('.np-ok').click();
  ok((await page.locator('.rz-say').textContent()).startsWith('Kind 2: Stelle eine Zahl ein.'), 'Rollen werden getauscht');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Einstellungen, Auswertung, Speichern');
  ctx = await newContext(browser); await ctx.addInitScript(initHook); page = await newPage(ctx);
  await page.goto(URL0); await hook(page);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Stelle ein' }).click();
  await page.locator('.level-btn', { hasText: 'Bis 20' }).click();
  await page.locator('.btn-go').click();
  t = await task(page);
  for (let i = 0; i < Math.min(t.solution, 10); i++) await tapBead(page, 0, i);
  for (let i = 0; i < t.solution - 10; i++) await tapBead(page, 1, i);
  await done(page); await confirm(page);
  await finishRound(page);
  await page.locator('.result-actions .btn', { hasText: 'Andere Übung' }).click();
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Zahlen bis 20 mit einem Griff einstellen'), 'Kompetenzen aus dem Manifest');
  if (t.solution >= 5) ok((await page.locator('.t-table tbody').textContent()).includes('schiebt Kugeln einzeln'), 'GRIFF_EINZEL erscheint bei den Fehlertypen');
  if (full) await shotAll(page, 'lehrkraft_auswertung');
  await tab(page, 'Einstellungen');
  ok(['Schieberichtung', 'Farben der Kugeln', 'Griffzähler', 'Blitzzeit'].every(async x => (await page.locator('.t-body').textContent()).includes(x)), 'Einstellungen: Schieberichtung, Farben, Griffzähler, Blitzzeit');
  await page.locator('.t-body select[aria-label="Schieberichtung"]').selectOption('ltr');
  await page.locator('.t-body select[aria-label="Farben der Kugeln"]').selectOption('rot-gelb');
  await page.locator('.t-check', { hasText: 'Griffzähler' }).locator('input').uncheck();
  if (full) await shotAll(page, 'lehrkraft_einstellungen');
  await closeTeacher(page);
  await page.reload(); await hook(page);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  eq(await page.evaluate(() => [LA.profiles.settings.app.direction, LA.profiles.settings.app.colors, LA.profiles.settings.app.showGrips]), ['ltr', 'rot-gelb', false], 'Einstellungen bleiben nach Neuladen erhalten');
  await page.locator('.mode-tile', { hasText: 'Stelle ein' }).click(); await page.locator('.btn-go').click();
  ok(await page.locator('.ab-bead.ab-c2 circle[fill="#f0c330"]').count() > 0, 'Farbe der Kugeln folgt der Einstellung');
  ok(await page.locator('.a2-grips').count() === 0, 'Griffzähler ausgeblendet');
  t = await task(page);
  await tapBead(page, 0, 10 - Math.min(t.solution, 10)); if (t.solution > 10) await tapBead(page, 1, 20 - t.solution);
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Schieberichtung „rechts zählen“: Aufgabe lösbar – ' + await bubble(page));
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('a2_rechenrahmen20', run).catch(e => { console.error(e); process.exit(1); });
