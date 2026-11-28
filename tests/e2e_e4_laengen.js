/* E2E-Test für E4 Lineal und Längen: node tests/e2e_e4_laengen.js [--shots] [--webkit]
   Prüft Messen (Nullpunkt), Strecke zeichnen, Ordnen, Umwandeln, Schätzen, Längen-Rätsel, Schätz-Duell, Kalibrierung (je Gerät gespeichert),
   den Hinweis „Am Bildschirm sind die Zentimeter nicht echt.“, Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'e4_laengen.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.e4-pool', '.e4-row'], ['.e4-row', '.e4-back'], ['.rl-wrap', '.rl-bar'], ['.rl-bar', '.rl-note'], ['.e4-eq', '.e4-stairs'], ['.e4-kids', '.e4-go']);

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
const NOTE = 'Am Bildschirm sind die Zentimeter nicht echt.';
const choose = (page, t, value) => page.locator('.choice', { hasText: t.choices.find(c => c.value === value).label }).first().click();
const tapCard = (page, x) => page.locator('.e4-pool .e4-card:not([disabled])', { hasText: new RegExp('^' + x + '$') }).click();
const rl = page => page.evaluate(() => LA.Ruler.last.getValue());
const nudge = (page, label) => page.locator(`.rl-btn[aria-label="${label}"]`).click();
const fmt = mm => (mm >= 10 && mm % 10 ? Math.floor(mm / 10) + ' cm ' + mm % 10 + ' mm' : mm >= 10 ? mm / 10 + ' cm' : mm + ' mm');

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, v;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Messen', 'Strecke zeichnen', 'Ordnen nach Länge', 'Umwandeln', 'Schätzen mit Stützpunkten', 'Längen-Rätsel', 'Schätz-Duell', 'Lineal einstellen'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Längen-Fuchs'), 'Fuchs: Längen-Fuchs');

  section('1 Messen: Lineal bei 0 anlegen');
  t = await seek(page, '?embed=1&profil=S&modus=messen&stufe=1', x => x.data.zero === -10);
  d = t.data; v = await rl(page);
  eq([v.zero, v.reading, v.aligned, v.calibrated], [-10, d.L + 10, false, false], 'Lineal liegt mit der 1 am Anfang');
  eq(await page.locator('.rl-note').textContent(), NOTE, 'Hinweis: Zentimeter am Bildschirm sind nicht echt');
  if (full) await shotAll(page, 'messen');
  await type(page, t.solution + 1);
  eq([await errs(page), await bubble(page)], [['NULLPUNKT'], AGAIN], 'ab der 1 gemessen → NULLPUNKT');
  await nudge(page, 'Lineal 1 cm nach rechts');
  v = await rl(page);
  eq([v.zero, v.reading, v.aligned], [0, d.L, true], 'Lineal mit dem Knopf an die 0 geschoben');
  if (full) await shotAll(page, 'messen_angelegt');
  await type(page, t.solution);
  eq(await bubble(page), `Richtig. Der Streifen ist ${fmt(d.L)} lang.`, 'gemessen');
  t = await seek(page, '?embed=1&profil=S&modus=messen&stufe=1', x => x.data.zero > 0);
  d = t.data;
  const box = await page.locator('.rl-svg').boundingBox(), px = (await rl(page)).px;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 20); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 - d.zero * px / 10, box.y + box.height - 20, { steps: 6 }); await page.mouse.up();
  eq((await rl(page)).zero, 0, 'Lineal mit dem Finger an die 0 gezogen');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'nach dem Ziehen gemessen');
  t = await seek(page, '?embed=1&profil=S&modus=messen&stufe=2', x => x.data.zero === -10 && x.data.L % 10 !== Math.floor(x.data.L / 10));
  d = t.data;
  ok(await page.locator('.rl-btn').count() === 4, 'Stufe 2: Knöpfe für cm und mm');
  if (full) await shotAll(page, 'messen_mm');
  await fill(page, [Math.floor(d.L / 10) + 1, d.L % 10]);
  eq(await errs(page), ['NULLPUNKT'], 'cm und mm ab der 1 abgelesen → NULLPUNKT');
  await fill(page, [0, 0]); await fill(page, [0, 0]);
  await page.waitForFunction(() => LA.Ruler.last.getValue().zero === 0);
  eq(await bubble(page), `Die 0 liegt am Anfang. Am Ende steht ${fmt(d.L)}.`, 'Hilfe 2 legt das Lineal an');
  if (full) await shotAll(page, 'messen_hilfe');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Strecke zeichnen');
  t = await seek(page, '?embed=1&profil=S&modus=zeichnen&stufe=1', x => x.data.L >= 40);
  d = t.data;
  const b2 = await page.locator('.rl-svg').boundingBox(), p2 = (await rl(page)).px;
  await page.mouse.click(b2.x + 24 + (d.L - 10) * p2 / 10, b2.y + 30);
  eq((await rl(page)).draw, d.L - 10, 'Strecke durch Antippen gezogen');
  await done(page);
  eq([await errs(page), await bubble(page)], [['NULLPUNKT'], AGAIN], '1 cm zu kurz → NULLPUNKT');
  await nudge(page, 'Strecke 1 cm länger');
  if (full) await shotAll(page, 'zeichnen');
  await done(page);
  eq(await bubble(page), `Richtig. Deine Strecke ist ${fmt(d.L)} lang.`, 'Strecke gezeichnet');
  t = await seek(page, '?embed=1&profil=S&modus=zeichnen&stufe=2', x => x.data.L % 10 >= 2);
  d = t.data;
  await page.evaluate(L => LA.Ruler.last.setDraw(L - 2), d.L);
  await nudge(page, 'Strecke 1 mm länger'); await nudge(page, 'Strecke 1 mm länger');
  eq((await rl(page)).draw, d.L, 'Millimeter mit den Knöpfen');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Strecke mit mm gezeichnet: ' + t.prompt);

  section('3 Ordnen · 4 Umwandeln');
  await start(page, '?embed=1&profil=S&modus=ordnen&stufe=2&seed=3');
  t = await task(page);
  const naive = t.solution.map((x, i) => [parseInt(x, 10), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => t.solution[x[1]]);
  if (full) await shotAll(page, 'ordnen');
  for (const x of naive) await tapCard(page, x);
  await done(page);
  eq([await errs(page), await bubble(page)], [['EINHEIT'], AGAIN], 'nur nach der Zahl geordnet → EINHEIT');
  for (let i = 0; i < naive.length; i++) await page.locator('.e4-back').click();
  for (const x of t.solution) await tapCard(page, x);
  await done(page);
  eq(await bubble(page), `Richtig. ${t.solution.join(' < ')}.`, 'nach der Länge geordnet');
  t = await seek(page, '?embed=1&profil=S&modus=umwandeln&stufe=3', x => x.data.kind === 'mcm>cm' && Number(x.data.from.split(' ')[2]) < 10);
  d = t.data;
  eq([await page.locator('.e4-step').count(), await page.locator('.e4-step.is-on').allTextContents()], [4, ['m· 100', 'cm· 10']], 'Umwandlungs-Treppe mit markierten Stufen');
  if (full) await shotAll(page, 'umwandeln');
  const p = d.from.split(' ');
  await type(page, Number(p[0] + p[2]));
  eq([await errs(page), await bubble(page)], [['UMWANDLUNG_NULLEN'], AGAIN], d.from + ' = ' + p[0] + p[2] + ' cm → UMWANDLUNG_NULLEN');
  await type(page, Number(p[0] + p[2]));
  eq(await bubble(page), 'Denke an die Treppe: 1 m = 100 cm.', 'Hilfe 1 nennt die Regel');
  if (full) await shotAll(page, 'umwandeln_hilfe');
  await type(page, t.solution);
  eq(await bubble(page), `Richtig. ${d.vars.way}.`, 'umgewandelt');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('5 Schätzen · 6 Längen-Rätsel');
  t = await seek(page, '?embed=1&profil=S&modus=schaetzen&stufe=3', x => x.data.kind === 'einheit');
  eq(await page.locator('.e4-points li').count(), 4, 'vier Stützpunkte');
  if (full) await shotAll(page, 'schaetzen');
  await choose(page, t, t.choices.find(c => c.value !== t.solution).value);
  eq([await errs(page), await bubble(page)], [['EINHEIT'], AGAIN], 'falsche Einheit → EINHEIT');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig.') && (await bubble(page)).includes(t.solution), 'geschätzt: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=schaetzen&stufe=2', x => x.data.kind === 'ding');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Gegenstand zur Länge: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=raetsel&stufe=2', x => x.data.kind === 'groesser');
  d = t.data;
  eq(await page.locator('.e4-story').textContent(), d.story, 'Geschichte steht im Arbeitsbereich');
  if (full) await shotAll(page, 'raetsel');
  await type(page, 10 + d.vars.b + d.vars.c);
  eq(await errs(page), ['UMWANDLUNG_NULLEN'], '1 m als 10 cm gerechnet → UMWANDLUNG_NULLEN');
  await type(page, 1);
  if (full) await shotAll(page, 'raetsel_hilfe');
  await type(page, t.solution);
  eq(await bubble(page), `Richtig. ${d.vars.way}.`, 'Rätsel gelöst');
  t = await seek(page, '?embed=1&profil=S&modus=raetsel&stufe=3', x => x.data.kind === 'runden');
  await type(page, t.data.vars.T);
  eq(await errs(page), ['EINHEIT'], 'Meter statt Kilometer → EINHEIT');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Runden in km');

  section('8 Längen-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'gleich') {
      const wrong = [0, 1, 2, 3, 4, 5].find(i => !t.solution.includes(i));
      await page.locator('.e4-grid .e4-card').nth(wrong).click(); await done(page);
      eq(await bubble(page), AGAIN, 'gleich: falsche Auswahl');
      await page.locator('.e4-grid .e4-card').nth(wrong).click();
      for (const i of t.solution) await page.locator('.e4-grid .e4-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'gleich: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'stimmt') { await choose(page, t, t.choices.find(c => c.value !== 'a').value); eq(await bubble(page), AGAIN, 'stimmt: falsche Begründung'); await choose(page, t, 'a'); ok((await bubble(page)).startsWith('Richtig begründet.'), 'stimmt: ' + await bubble(page)); await confirm(page); }
    else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['gleich', 'kette', 'schulweg', 'stapel', 'stimmt'], 'fünf Arten von Forscheraufgaben');

  section('7 Schätz-Duell (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=duell&stufe=1');
  const du = () => page.evaluate(() => LA.app.duell), say = () => page.locator('.e4-free .prompt').textContent();
  let s = await du();
  eq([s.phase, s.guess, await page.locator('.rl-ruler').count(), await page.locator('.rl-obj').count()], ['guess', [5, 5], 0, 1], 'Strich ohne Lineal, beide Schätzungen auf 5 cm');
  if (full) await shotAll(page, 'duell');
  const want = s.L === 20 ? 19 : s.L;
  for (let i = 5; i < want; i++) await page.locator('.e4-kid').first().locator('.e4-pm').last().click();
  for (let i = 5; i > want; i--) await page.locator('.e4-kid').first().locator('.e4-pm').first().click();
  for (let i = 0; i < 3; i++) await page.locator('.e4-kid').nth(1).locator('.e4-pm').nth(s.L >= 5 ? 0 : 1).click();
  await page.locator('.e4-go').click();
  s = await du();
  eq([s.phase, s.winner, s.score, await page.locator('.rl-ruler').count(), await say()], ['done', 0, [1, 0], 1, `Der Strich ist ${s.L} cm lang. Kind 1 ist näher dran.`], 'gemessen: Kind 1 ist näher dran, Lineal erscheint');
  if (full) await shotAll(page, 'duell_gemessen');
  await page.locator('.e4-go').click();
  eq((await du()).phase, 'guess', 'neuer Strich');

  section('Lineal einstellen: Kalibrierung je Gerät');
  await page.goto(URL0 + '?embed=1&profil=S&modus=einstellen&stufe=1');
  const kal = () => page.evaluate(() => LA.app.kal);
  eq([await kal(), await page.locator('.e4-status').textContent()], [{ px: 38, saved: 38, calibrated: false }, 'Noch nicht eingestellt. ' + NOTE], 'nicht eingestellt: Hinweis sichtbar');
  if (full) await shotAll(page, 'einstellen');
  for (let i = 0; i < 5; i++) await page.locator('.e4-calbtn', { hasText: /^länger$/ }).click();
  await page.locator('.e4-calbtn', { hasText: 'ein wenig länger' }).click();
  eq([(await kal()).px, Math.round((await page.locator('.e4-cal').boundingBox()).width)], [48.2, 482], 'Strich wächst mit den Knöpfen (10 cm = 482 Punkte)');
  await page.locator('.e4-save').click();
  eq([await kal(), await page.locator('.e4-status').textContent()], [{ px: 48.2, saved: 48.2, calibrated: true }, 'Gespeichert. Auf diesem Gerät sind die Zentimeter jetzt echt.'], 'gespeichert');
  await page.reload();
  eq([await kal(), await page.locator('.e4-status').textContent()], [{ px: 48.2, saved: 48.2, calibrated: true }, 'Eingestellt. Auf diesem Gerät sind die Zentimeter echt.'], 'Kalibrierung bleibt auf dem Gerät gespeichert');
  await page.setViewportSize({ width: 1366, height: 768 });
  await start(page, '?embed=1&profil=S&modus=messen&stufe=1&seed=4');
  v = await rl(page);
  eq([v.px, v.calibrated, await page.locator('.rl-note').isHidden()], [48.2, true, true], 'kalibriert: echtes Maß, kein Hinweis');
  const cmW = await page.evaluate(() => { const l = [...document.querySelectorAll('.rl-ruler line')]; return l[1].getBoundingClientRect().left - l[0].getBoundingClientRect().left; });
  ok(Math.abs(cmW - 48.2) < 0.6, '1 cm auf dem Lineal ist 48,2 Punkte breit (' + cmW.toFixed(1) + ')');
  if (full) await shotAll(page, 'messen_kalibriert');
  await page.setViewportSize({ width: 768, height: 1024 });
  await start(page, '?embed=1&profil=S&modus=messen&stufe=1&seed=4');
  v = await rl(page);
  ok(v.calibrated ? v.px === 48.2 : (v.px < 48.2 && await page.locator('.rl-note').textContent() === NOTE), 'passt das echte Lineal nicht, wird verkleinert und der Hinweis erscheint (' + v.px + ')');
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto(URL0 + '?embed=1&profil=S&modus=einstellen&stufe=1');
  await page.locator('.e4-reset').click();
  eq(await kal(), { px: 38, saved: 38, calibrated: false }, 'zurückgesetzt');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Umwandeln' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await type(page, t.solution * 10);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Längen umwandeln und mit Längen rechnen'), 'Auswertung mit Kompetenz');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('e4_laengen', run).catch(e => { console.error(e); process.exit(1); });
