/* E2E-Test für A3 Hunderter-Rechenrahmen: node tests/e2e_a3_rechenrahmen100.js [--shots] [--webkit]
   Prüft die Komponente mit 10 Stangen (Farbmuster, Zehner-Griff über alle Stangen, Bildrate beim Schieben, Z/E-Anzeige, Zahlwort),
   jede Übungsform mit richtigen und falschen Antworten, das Partnerspiel und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'a3_rechenrahmen100.html');
groups.push(['.a3-frame', '.a3-side'], ['.prompt-row', '.entry'], ['.prompt-row', '.coach'], ['.stage', '.entry'], ['.stage', '.coach'], ['.stage', '.prompt-row'], ['.coach', '.entry'], ['.su-say', '.su-pad'], ['.a3-live', '.a3-tools']);

const bead = async (page, r, i) => { const b = await page.locator('.ab-bead[data-r="' + r + '"][data-i="' + i + '"]').first().boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width }; };
const tapBead = async (page, r, i) => { const b = await bead(page, r, i); await page.mouse.click(b.x, b.y); await page.waitForTimeout(260); };
/** Zehner-Griff: senkrecht über die Stangen r0…r1 ziehen (rechts begonnen = alle Kugeln nach links) */
const sweep = async (page, r0, r1, i) => { const a = await bead(page, r0, i == null ? 9 : i), b = await bead(page, r1, i == null ? 9 : i); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x, (a.y + b.y) / 2, { steps: 5 }); await page.mouse.move(a.x, b.y + 2, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(280); };
const F = (page, expr) => page.evaluate(e => { const f = LA.Abacus.last; return eval(e); }, expr);
const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: t.solution, rep: !!t.rep, data: JSON.parse(JSON.stringify(t.data)), type: t.answerType, prompt: t.prompt, choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const type = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); await page.locator('.np-ok').click(); };
const confirm = page => page.locator('.np-ok:visible, .confirm-box .btn').first().click();
const auto = async page => { await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task))); await confirm(page); };
const finishRound = async page => { while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await page.locator('.bubble-actions .btn').last().click(); continue; } await auto(page); } };
const until = async (page, pred, max) => { for (let i = 0; i < (max || 20); i++) { const t = await task(page); if (!t.rep && pred(t)) return t; await auto(page); } throw new Error('Aufgabe nicht gefunden'); };
const lastLog = page => page.evaluate(() => { const l = LA.shell.session.pdata.log; return l[l.length - 1]; });
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const done = page => page.locator('.entry .btn-go').click();
/** Zahl n einstellen: Zehner mit einem Zehner-Griff, Einer mit einem Griff */
const setN = async (page, n) => { const z = Math.floor(n / 10), e = n % 10; if (z === 1) await tapBead(page, 0, 9); else if (z > 1) await sweep(page, 0, z - 1); if (e) await tapBead(page, z, e - 1); };
const speechMock = () => { window.spoken = []; window.SpeechSynthesisUtterance = function (text) { this.text = text; }; Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [{ lang: 'de-DE', localService: true, name: 'Deutsch' }], speak: u => window.spoken.push(u.text), cancel() {}, addEventListener() {} } }); };

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Freies Schieben', 'Stelle ein', 'Wie viele?', 'Zahlendreher-Falle', 'Nachbarzehner', 'Rechnen am Rahmen', 'Analogie-Leiter', 'Bis zum Zehner, bis 100', 'Zahlensuche'], 'Standard: 9 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Gleiche Griffe'), 'Fuchs: Gleiche Griffe');

  section('Komponente Hunderter-Rahmen (Freies Schieben)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=frei');
  eq(await page.locator('.ab-bead').count(), 100, '10 Stangen mit je 10 Kugeln');
  eq(await page.evaluate(() => [0, 5].map(r => [...document.querySelectorAll('.ab-bead[data-r="' + r + '"]')].map(b => b.classList.contains('ab-c1') ? 'r' : 'b').join(''))), ['rrrrrbbbbb', 'bbbbbrrrrr'], 'Stangen 1–5 rot/blau, Stangen 6–10 blau/rot (Fünferstruktur senkrecht und waagerecht)');
  ok(await page.locator('.ab-mid').count() === 1, 'sichtbare Trennlinie nach Stange 5');
  const bw = (await bead(page, 0, 0)).w;
  ok(bw >= 44, 'Kugeln beim freien Schieben mindestens 44 px groß (' + Math.round(bw) + ' px)');
  if (full) await shotAll(page, 'frei_leer');
  await tapBead(page, 0, 6);
  eq(await F(page, '[f.getValue().total, f.stats.grips]'), [7, 1], 'Kugel antippen: 7 mit einem Griff');
  await page.locator('.a3-tools .btn', { hasText: 'Zurückstellen' }).click();
  // Zehner-Griff
  await sweep(page, 0, 3);
  eq(await F(page, '[f.getValue().rows.slice(0, 5), f.stats.grips]'), [[10, 10, 10, 10, 0], 1], 'senkrechtes Ziehen am Rand schiebt 4 ganze Stangen mit einem Griff (Zehner-Griff)');
  await tapBead(page, 4, 6);
  eq(await page.locator('.a3-live').textContent(), '4 Z 7 E = 47', 'Anzeige Z/E');
  eq(await F(page, 'f.stats.grips'), 2, '47 mit zwei Griffen');
  await page.locator('.a3-tools .btn', { hasText: 'Zahlwort zeigen' }).click();
  eq(await page.locator('.a3-word span').textContent(), 'siebenundvierzig', 'Zahlwort wird angezeigt');
  await page.locator('.a3-tools .btn', { hasText: 'Stangen beschriften' }).click();
  eq(await page.locator('.ab-ten').allTextContents(), ['10', '20', '30', '40', '50', '60', '70', '80', '90', '100'], 'Stangen lassen sich beschriften');
  eq(await page.locator('.ab-ten.is-full').count(), 4, 'volle Stangen (Zehner) sind markiert');
  if (full) await shotAll(page, 'frei_47');
  await page.locator('.a3-tools .btn', { hasText: 'Stangen beschriften' }).click();
  await page.locator('.a3-tools .btn', { hasText: 'Zurückstellen' }).click();
  await sweep(page, 0, 9);
  eq(await F(page, '[f.getValue().total, f.stats.grips]'), [100, 1], 'Zehner-Griff funktioniert über alle 10 Stangen');
  eq(await page.locator('.a3-live').textContent(), '10 Z 0 E = 100', '100 = 10 Zehner');
  await sweep(page, 9, 5, 0);
  eq(await F(page, '[f.getValue().total, f.stats.grips]'), [50, 2], 'Zehner-Griff zurück (links begonnen): 5 Stangen wieder leer');
  // waagerechtes Ziehen einer Kugel (kein Zehner-Griff), Kugeln überlappen nicht
  let s = await bead(page, 5, 7);
  await page.mouse.move(s.x, s.y); await page.mouse.down(); await page.mouse.move(s.x - 60, s.y + 3, { steps: 5 });
  ok(await page.evaluate(() => { const xs = [...document.querySelectorAll('.ab-bead[data-r="5"]')].map(b => b.getBoundingClientRect().left); const w = document.querySelector('.ab-bead').getBoundingClientRect().width; return xs.every((x, i) => i === 0 || x - xs[i - 1] >= w - 3); }), 'Kugeln überlappen beim Ziehen nicht');
  // Bildrate beim Schieben messen
  const fps = await (async () => {
    await page.evaluate(() => { window.__fr = []; let last = performance.now(); const loop = t => { window.__fr.push(t - last); last = t; if (window.__fr.length < 400) requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
    for (let k = 0; k < 40; k++) await page.mouse.move(s.x - 60 - (k % 2 ? 180 : 20), s.y + 3, { steps: 3 });
    const fr = await page.evaluate(() => window.__fr.slice(5));
    return fr.length ? 1000 / (fr.reduce((a, b) => a + b, 0) / fr.length) : 0;
  })();
  await page.mouse.move(s.x - 300, s.y + 3, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(280);
  if (full) ok(fps >= 50, '100 Kugeln flüssig beim Schieben (' + Math.round(fps) + ' Bilder pro Sekunde im Testbrowser)');     // nur in Chromium messbar
  if (full) console.log('    Bildrate beim Schieben: ' + Math.round(fps) + ' Bilder pro Sekunde');
  eq(await F(page, 'f.getValue().rows[5]'), 8, 'waagerechtes Ziehen schiebt weiterhin einzelne Kugeln mit Nachbarn');
  // Tuch und Blitz
  await page.locator('.a3-tools .btn', { hasText: 'Tuch' }).click();
  ok(await page.locator('.cover:visible').count() === 1, 'Abdecktuch');
  await page.evaluate(() => { window.__t = []; const el = document.querySelector('.cover'); window.__mo = new MutationObserver(() => window.__t.push([performance.now(), el.hidden])); window.__mo.observe(el, { attributes: true, attributeFilter: ['hidden'] }); });
  await page.locator('.a3-tools .btn', { hasText: 'Blitz' }).click();
  await page.waitForFunction(() => window.__t.some(x => x[1] === true) && window.__t[window.__t.length - 1][1] === false, null, { timeout: 5000 });
  const m = await page.evaluate(() => { window.__mo.disconnect(); const open = window.__t.find(x => x[1] === true), close = window.__t[window.__t.length - 1]; return { seen: close[0] - open[0], ms: LA.app.lastFlash.ms }; });
  ok(Math.abs(m.seen - m.ms) <= 50, 'Blitz genau ± 50 ms (Soll ' + m.ms + ', gemessen ' + Math.round(m.seen) + ' ms)');
  // Tastatur
  await page.locator('.a3-tools .btn', { hasText: 'Tuch' }).click();
  await page.locator('.a3-tools .btn', { hasText: 'Zurückstellen' }).click();
  await page.locator('.ab-svg').focus();
  for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Home'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
  eq(await F(page, 'f.getValue().total'), 12, 'Tastatur: Stange wählen, Kugeln schieben');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await page.evaluate(() => { LA.profiles.settings.app.raum = '20'; LA.shell.startRound('frei', 1); });
  eq(await page.locator('.ab-bead').count(), 20, 'Einstellung „Zwanziger-Rahmen“: Rahmen auf 20 reduziert');
  await page.evaluate(() => { LA.profiles.settings.app.raum = '100'; });
  await page.goto(URL0 + '?werkzeug=1');
  ok(await page.locator('.a3-free .ab-svg').count() === 1 && !(await page.locator('.gear').count()), 'werkzeug=1 zeigt nur den Rechenrahmen');
  if (full) await shotAll(page, 'werkzeug');
  await ctx.close();

  ctx = await newContext(browser); await ctx.addInitScript(speechMock); page = await newPage(ctx);

  section('2 Stelle ein (Zahl, Zahlwort, Zehner/Einer)');
  await start(page, '?embed=1&profil=S&modus=stelle&stufe=2&seed=3&runde=30');
  const bw2 = (await bead(page, 0, 0)).w;
  ok(bw2 >= 48, 'Kugeln in der Aufgabe mindestens 48 px groß (' + Math.round(bw2) + ' px)');
  let t = await until(page, x => x.kind === 'zahl' && x.data.e > 0 && x.data.z > 1 && x.data.z !== x.data.e);
  if (full) await shotAll(page, 'stelle');
  await setN(page, t.solution); await done(page);
  eq(await bubble(page), 'Richtig. ' + t.solution + ' mit zwei Griffen: ' + t.data.z + ' Zehner und ' + t.data.e + ' Einer.', 'Zehner-Griff und ein Griff für die Einer: Idealgriffe');
  eq((await lastLog(page)).answer, [t.solution], 'Protokoll: eingestellte Zahl');
  if (full) await shotAll(page, 'stelle_richtig');
  await confirm(page);
  t = await until(page, x => x.data.e > 0 && x.data.z > 1 && x.data.z !== x.data.e);
  const wrong = t.data.e * 10 + t.data.z;                   // Zahlendreher einstellen
  await setN(page, wrong); await done(page);
  eq(await errs(page), ['DREHER'], 'Zahlendreher eingestellt → DREHER');
  eq(await page.locator('.a3-you').textContent(), 'Achtung, Zahlendreher! Du hast eingestellt: ' + t.data.e + ' Zehner und ' + t.data.z + ' Einer.', 'Zahlendreher-Warnung mit Z/E-Angabe');
  eq(await bubble(page), 'Schau noch einmal genau hin.', '1. Fehler: einheitliche Rückmeldung');
  if (full) await shotAll(page, 'stelle_dreher');
  await done(page);
  eq(await page.locator('.ab-ten').count(), 10, 'Hilfe 1: Stangen werden nummeriert');
  if (full) await shotAll(page, 'stelle_hilfe1');
  await done(page);
  await page.waitForFunction(n => LA.Abacus.last.getValue().total === n, t.solution, { timeout: 8000 });
  ok(await F(page, 'LA.Abacus.isCanonical(f.getValue().rows)'), 'Hilfe 2: erst volle Stangen, dann die Einer');
  eq(await page.locator('.a3-ze').textContent(), t.data.z + ' Z ' + t.data.e + ' E = ' + t.solution, 'Hilfe 2 zeigt die Z/E-Schreibweise');
  if (full) await shotAll(page, 'stelle_hilfe2');
  await confirm(page);
  t = await until(page, x => x.data.z >= 4 && x.data.e > 0);  // Stangen einzeln schieben → GRIFF_EINZEL
  for (let r = 0; r < t.data.z; r++) await tapBead(page, r, 9);
  await tapBead(page, t.data.z, t.data.e - 1); await done(page);
  eq((await lastLog(page)).obs, ['GRIFF_EINZEL'], 'Stangen einzeln geschoben → GRIFF_EINZEL');
  ok((await bubble(page)).includes('am Rand über die Stangen'), 'Impuls zum Zehner-Griff');
  await confirm(page);
  t = await until(page, x => x.data.z >= 2 && x.data.e >= 2 && x.data.e <= 8);   // zwei angefangene Stangen → Konvention verletzt
  await sweep(page, 0, t.data.z - 2); await tapBead(page, t.data.z - 1, 8); await tapBead(page, t.data.z, t.data.e); await done(page);
  eq((await lastLog(page)).obs, ['UEBERGANG_FEHLT'], 'nicht erst volle Stangen → UEBERGANG_FEHLT (Aufgabe zählt als richtig)');
  await confirm(page);
  t = await until(page, x => x.kind === 'wort', 30);
  ok(!/\d/.test(await page.locator('.prompt').textContent()) && (await page.locator('.prompt').textContent()).includes(t.data.wort), 'Zahlwort-Aufgabe zeigt keine Ziffern');
  ok((await page.evaluate(() => window.spoken)).some(x => x.includes(t.data.wort)), 'Zahlwort wird vorgelesen (Zahlendreher!)');
  ok(await page.locator('.a3-zone .speak').count() === 1, 'Vorlese-Knopf beim Zahlwort');
  if (full) await shotAll(page, 'stelle_zahlwort');
  await finishRound(page);
  await start(page, '?embed=1&profil=F&modus=stelle&stufe=1&seed=3');
  t = await task(page);
  eq(t.solution % 10, 0, 'Stufe 1: Zehnerzahlen');
  if (t.solution >= 20) { await sweep(page, 0, t.solution / 10 - 1); await done(page); ok((await bubble(page)).includes('mit einem Griff'), 'Zehnerzahl mit einem Griff'); }
  if (full) await shotAll(page, 'stelle_F');

  section('3 Wie viele? (gezeigt und Blitzblick)');
  await start(page, '?embed=1&profil=S&modus=wieviele&stufe=2&seed=2&runde=20');
  t = await until(page, x => !x.data.flash && x.data.e > 0 && x.data.z !== x.data.e && x.data.z > 0);
  eq(await F(page, 'f.getValue().total'), t.solution, 'Rahmen zeigt die Zahl');
  if (full) await shotAll(page, 'wieviele');
  await type(page, t.data.e * 10 + t.data.z);
  eq(await errs(page), ['DREHER'], 'Zahlendreher beim Ablesen → DREHER');
  await type(page, t.data.z + t.data.e);
  eq(await errs(page), ['DREHER', 'ZEHNER_ALS_EINER'], 'Zehner wie Einer gezählt → ZEHNER_ALS_EINER');
  ok(await page.locator('.ab-ten').count() === 10 && await page.locator('.ab-ring').count() >= 1, 'Hilfe 1: Stangen nummeriert, Zehner und Einer markiert');
  if (full) await shotAll(page, 'wieviele_hilfe1');
  await type(page, t.solution); await confirm(page);
  t = await until(page, x => x.data.flash);
  ok(await page.locator('.cover:visible').count() === 1, 'Blitzblick: Rahmen zugedeckt');
  if (full) await shotAll(page, 'wieviele_blitz');
  await page.locator('.a3-zone .btn').click();
  await page.waitForFunction(() => !document.querySelector('.cover').hidden && LA.app.lastFlash, null, { timeout: 5000 });
  ok(Math.abs(await page.evaluate(() => LA.app.lastFlash.actual - LA.app.lastFlash.ms)) <= 50, 'Blitzzeit ± 50 ms');
  await type(page, t.solution);
  ok(await page.locator('.cover:visible').count() === 0, 'nach der Antwort aufgedeckt');
  await confirm(page);
  await finishRound(page);

  section('4 Zahlendreher-Falle');
  await start(page, '?embed=1&profil=S&modus=dreher&stufe=2&seed=5&runde=20');
  const kindsD = new Set();
  for (let i = 0; i < 18 && kindsD.size < 3; i++) {
    t = await task(page);
    if (t.rep || kindsD.has(t.kind)) { await auto(page); continue; }
    kindsD.add(t.kind);
    eq(await page.locator('.a3-pic').count(), 2, 'zwei Rahmen nebeneinander');
    if (full) await shotAll(page, 'dreher_' + t.kind);
    if (t.kind === 'welcher') {
      ok((await page.evaluate(() => window.spoken)).some(x => x.includes(t.data.wort)), 'Zahlwort wird vorgelesen (Pflicht bei der Zahlendreher-Falle)');
      await page.locator('.choice', { hasText: t.solution === 'L' ? 'Der rechte Rahmen' : 'Der linke Rahmen' }).click();
      eq(await errs(page), ['DREHER'], 'falscher Rahmen → DREHER');
      await page.locator('.choice', { hasText: t.solution === 'L' ? 'Der linke Rahmen' : 'Der rechte Rahmen' }).click();
      await confirm(page);
    } else if (t.kind === 'rechts') {
      await type(page, t.data.a); eq(await errs(page), ['DREHER'], 'linke Zahl wiederholt → DREHER');
      await type(page, t.data.a);
      eq(await page.locator('.a3-cap').allTextContents(), [Math.floor(t.data.a / 10) + ' Z', Math.floor(t.data.b / 10) + ' Z'], 'Hilfe 1: Zehner je Rahmen');
      if (full) await shotAll(page, 'dreher_hilfe1');
      await type(page, t.solution); await confirm(page);
    } else {
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'ok').label }).click();
      ok((await bubble(page)).includes('vertauscht'), 'Lob benennt den Unterschied');
      await confirm(page);
    }
  }
  eq([...kindsD].sort(), ['anders', 'rechts', 'welcher'], 'drei Aufgabenarten');
  await finishRound(page);

  section('5 Nachbarzehner');
  await start(page, '?embed=1&profil=S&modus=nachbar&stufe=2&seed=1');
  t = await task(page);
  eq(await page.locator('.slot-row').textContent(), '<' + t.data.n + '<', 'Lücken links und rechts von der Zahl');
  if (full) await shotAll(page, 'nachbar');
  await type(page, t.data.lo / 10); await type(page, t.data.hi / 10);
  eq(await errs(page), ['ZEHNER_ALS_EINER'], 'Zehnerziffern statt Zehnerzahlen → ZEHNER_ALS_EINER');
  await page.locator('.slot').first().click(); await type(page, t.data.lo);
  await page.locator('.slot').nth(1).click(); await type(page, t.data.hi);
  ok((await bubble(page)).includes('Nachbarzehner'), 'richtig: ' + await bubble(page));
  if (full) await shotAll(page, 'nachbar_richtig');
  await confirm(page);
  await finishRound(page);

  section('6 Rechnen am Rahmen');
  await start(page, '?embed=1&profil=S&modus=rechnen&stufe=3&seed=6&runde=30');
  t = await until(page, x => x.data.type === 'Z' && x.data.op === '+' && x.data.b >= 20, 30);
  eq(await F(page, 'f.getValue().total'), t.data.a, 'die erste Zahl ist eingestellt');
  eq(await page.locator('.a3-term').textContent(), t.data.a + ' + ' + t.data.b + ' = ?', 'Aufgabe bei der Aufgabenstellung');
  if (full) await shotAll(page, 'rechnen');
  const first = await F(page, 'f.getValue().rows.indexOf(0)');
  await sweep(page, first, first + t.data.b / 10 - 1); await done(page);
  eq([(await lastLog(page)).answer, (await lastLog(page)).obs || []], [[t.solution], []], 'ganze Stangen dazu (Zehner-Griff): richtig, kein Befund');
  ok((await bubble(page)).startsWith('Richtig. ' + t.data.a + ' + ' + t.data.b + ' = ' + t.solution), 'Teilschritt wird notiert: ' + await bubble(page));
  eq(await page.locator('.a3-grips').textContent(), '1 Griff', 'ein Griff für alle Zehner');
  if (full) await shotAll(page, 'rechnen_richtig');
  await confirm(page);
  t = await until(page, x => x.data.type === 'Z' && x.data.op === '+', 30);
  await tapBead(page, await F(page, 'f.getValue().rows.indexOf(0)'), t.data.b / 10 - 1); await done(page);
  eq(await errs(page), ['ZEHNER_ALS_EINER'], 'Zehner als einzelne Kugeln geschoben → ZEHNER_ALS_EINER');
  await auto(page);
  await finishRound(page);
  await start(page, '?embed=1&profil=S&modus=rechnen&stufe=4&seed=2&runde=20');
  t = await until(page, x => x.data.type === 'ZE' && x.data.op === '+', 20);
  await done(page); await done(page);
  ok((await bubble(page)).startsWith('Erst die Zehner, dann die Einer:'), 'Hilfe 1: ' + await bubble(page));
  await done(page);
  await page.waitForFunction(v => LA.Abacus.last.getValue().total === v, t.solution, { timeout: 12000 });
  eq(await bubble(page), t.data.steps.map(x => x[0] + ' + ' + x[1] + ' = ' + x[2]).join('. ') + '.', 'Hilfe 2 notiert die Teilschritte und macht sie vor');
  ok(await F(page, 'LA.Abacus.isReadable(f.getValue().rows)'), 'vorgemachter Endzustand ist gut lesbar');
  if (full) await shotAll(page, 'rechnen_hilfe2');
  await confirm(page);
  await finishRound(page);
  await start(page, '?embed=1&profil=Fuchs&modus=rechnen&stufe=4&seed=2');
  t = await task(page);
  ok(await page.locator('.cover:visible').count() === 1 && t.type === 'number', 'Fuchs: Augen zu (Rahmen abgedeckt)');
  if (full) await shotAll(page, 'rechnen_augenzu');
  await type(page, t.solution);
  ok(await page.locator('.cover:visible').count() === 0, 'nach der Antwort aufgedeckt und vorgemacht');
  await confirm(page); await finishRound(page);
  await start(page, '?embed=1&profil=S&modus=rechnen&stufe=5&seed=2');
  t = await task(page);
  ok(await page.locator('.a3-frame:visible').count() === 0, 'Stufe 5: nur symbolisch');
  await page.locator('.top .help').click();
  ok(await page.locator('.a3-frame:visible').count() === 1, 'Material als Hilfe auf Abruf');
  if (full) await shotAll(page, 'im_kopf_hilfe');
  await type(page, t.solution); await confirm(page); await finishRound(page);

  section('7 Analogie-Leiter');
  await start(page, '?embed=1&profil=S&modus=analogie&stufe=3&seed=1');
  t = await task(page);
  eq(await page.locator('.slot').count(), 3, 'drei verwandte Aufgaben');
  if (full) await shotAll(page, 'analogie');
  for (const r of t.solution) await type(page, r[0]);
  ok((await bubble(page)).includes('Die kleine Aufgabe hilft'), 'Lob benennt die Analogie: ' + await bubble(page));
  if (full) await shotAll(page, 'analogie_richtig');
  await confirm(page);
  await finishRound(page);

  section('8 Bis zum Zehner, bis 100');
  await start(page, '?embed=1&profil=Fuchs&modus=ergaenzen&stufe=2&seed=1');
  t = await task(page);
  ok(await page.locator('.cover:visible').count() === 1, 'Fuchs: Rahmen zugedeckt (Vorstellung)');
  await type(page, t.solution + 1); eq(await errs(page), ['Z±1'], 'Z±1');
  await type(page, t.solution + 1);
  ok(await page.locator('.cover:visible').count() === 0, 'Hilfe 1 deckt auf');
  if (full) await shotAll(page, 'ergaenzen_hilfe1');
  await type(page, t.solution);
  await page.waitForFunction(v => LA.Abacus.last.getValue().total === v, t.data.target, { timeout: 8000 });
  ok(true, 'nach der Antwort wird bis zum Ziel aufgefüllt');
  await confirm(page); await finishRound(page);
  await start(page, '?embed=1&profil=F&modus=ergaenzen&stufe=1&seed=1');
  t = await task(page);
  ok(t.data.n % 10 === 0 && t.data.target === 100, 'Stufe 1: von der Zehnerzahl bis 100');
  if (full) await shotAll(page, 'ergaenzen_F');

  section('10 Gleiche Griffe (Forscheraufgaben)');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=2&seed=4&runde=16');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'zwei') {
      for (const v of t.solution) await page.locator('.chip-num', { hasText: new RegExp('^' + v + '$') }).click();
      await done(page);
      ok((await bubble(page)).includes('Zehner und Einer'), 'Lob benennt die Regel');
      await confirm(page);
    } else if (t.kind === 'anders') {
      await setN(page, t.data.n); await done(page);
      eq(await bubble(page), 'Schau noch einmal genau hin.', 'übliche Darstellung gilt hier nicht');
      await auto(page);
    } else {
      eq(t.choices.length, 3, t.kind + ': drei Antworten');
      if (t.kind === 'griffe') { await setN(page, t.data.n); eq(await F(page, 'f.stats.grips'), t.solution, 'Griffe am Rahmen ausprobiert'); }
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === t.solution).label }).click();
      ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page));
      await confirm(page);
    }
  }
  eq([...kinds].sort(), ['anders', 'griffe', 'sina', 'vgl', 'zwei'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('9 Zahlensuche');
  await page.goto(URL0 + '?embed=1&profil=S&modus=suche');
  ok((await page.locator('.su-say').textContent()).startsWith('Kind 1: Stelle eine Zahl ein.'), 'Kind 1 stellt ein');
  if (full) await shotAll(page, 'suche_einstellen');
  await setN(page, 47);
  await page.locator('.su-ctrl .btn', { hasText: 'Verstecken' }).click();
  ok(await page.locator('.cover:visible').count() === 1, 'Rahmen verdeckt');
  let lo = 1, hi = 100, tries = 0;
  while (tries < 8) {
    const guess = Math.floor((lo + hi) / 2); tries++;
    await type(page, guess);
    if (guess === 47) break;
    const msg = await page.locator('.su-a').first().textContent();
    eq(msg, guess + (47 > guess ? ': Meine Zahl ist größer.' : ': Meine Zahl ist kleiner.'), 'Hinweis größer/kleiner');
    if (47 > guess) lo = guess + 1; else hi = guess - 1;
    if (full && tries === 3) await shotAll(page, 'suche_raten');
  }
  ok(tries <= 7 && (await page.locator('.su-say').textContent()).startsWith('Gefunden! Es ist 47.'), 'Intervallhalbierung findet die Zahl in höchstens 7 Versuchen (' + tries + ')');
  ok(await page.locator('.cover:visible').count() === 0, 'Auflösung deckt den Rahmen auf');
  if (full) await shotAll(page, 'suche_gefunden');
  await page.locator('.np-ok').click();
  ok((await page.locator('.su-say').textContent()).startsWith('Kind 2: Stelle eine Zahl ein.'), 'Rollen werden getauscht');
  await page.locator('.su-ctrl .btn', { hasText: 'Die App wählt' }).click();
  ok(await page.locator('.cover:visible').count() === 1 && (await page.locator('.su-say').textContent()).startsWith('Ich habe eine Zahl eingestellt.'), 'allein spielbar: die App wählt die Zahl');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Einstellungen, Auswertung, Speichern');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Stelle ein' }).click();
  await page.locator('.level-btn', { hasText: 'Zahlen bis 100' }).click();
  await page.evaluate(() => { LA.embed.params.runde = 40; });
  await page.locator('.btn-go').click();
  t = await until(page, x => x.data.z >= 2 && x.data.e >= 2 && x.data.e <= 8 && x.data.z !== x.data.e, 40);     // Zahl mit echtem Zahlendreher
  await setN(page, t.data.e * 10 + t.data.z); await done(page);
  await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task))); await confirm(page);
  await finishRound(page);
  await page.locator('.result-actions .btn', { hasText: 'Andere Übung' }).click();
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Zahlen bis 100 als Zehner und Einer einstellen'), 'Kompetenzen aus dem Manifest');
  ok((await page.locator('.t-table tbody').textContent()).includes('Zahlendreher (Zehner und Einer vertauscht)'), 'DREHER erscheint mit Beispiel bei den Fehlertypen');
  if (full) await shotAll(page, 'lehrkraft_auswertung');
  await tab(page, 'Einstellungen');
  const txt = await page.locator('.t-body').textContent();
  ok(['Schieberichtung', 'Farben der Kugeln', 'Griffzähler', 'Blitzzeit', 'Zahlwörter ansagen', 'Konvention prüfen', 'Rahmen beim freien Schieben'].every(x => txt.includes(x)), 'Einstellungen: wie A2, dazu Zahlwortansage, Konvention und Zahlenraum');
  await page.locator('.t-check', { hasText: 'Konvention prüfen' }).locator('input').uncheck();
  if (full) await shotAll(page, 'lehrkraft_einstellungen');
  await closeTeacher(page);
  await page.reload();
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  eq(await page.evaluate(() => LA.profiles.settings.app.strict), false, 'Einstellungen bleiben nach Neuladen erhalten');
  await page.locator('.mode-tile', { hasText: 'Stelle ein' }).click(); await page.locator('.btn-go').click();
  t = await until(page, x => x.data.z >= 2 && x.data.e >= 2 && x.data.e <= 8);
  await sweep(page, 0, t.data.z - 2); await tapBead(page, t.data.z - 1, 8); await tapBead(page, t.data.z, t.data.e); await done(page);
  eq((await lastLog(page)).obs || [], [], 'Konvention aus: zwei angefangene Stangen werden nicht beanstandet');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('a3_rechenrahmen100', run).catch(e => { console.error(e); process.exit(1); });
