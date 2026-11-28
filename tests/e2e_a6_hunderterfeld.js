/* E2E-Test für A6 Hunderterfeld: node tests/e2e_a6_hunderterfeld.js [--shots] [--webkit]
   Prüft Zahl zeigen (Zeilenkopf, Rechteck aufziehen, Wertung der Struktur), Wie viele (auch Blitzblick), Bis 100, Plus/Minus in zwei Farben,
   Zerlegungen, Punkte-Rätsel mit Abdeckblatt, Lehrkraftbereich und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'a6_hunderterfeld.html');
groups.push(['.pf', '.a6-tools'], ['.a6-kept', '.a6-note']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: JSON.parse(JSON.stringify(t.solution)), rep: !!t.rep, data: JSON.parse(JSON.stringify(t.data)), type: t.answerType, hints: t.hints.map(h => h.text), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const keys = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
const confirm = page => page.locator('.np-ok:visible, .confirm-box .btn').first().click();
const auto = async page => { await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task))); await confirm(page); };
const next = async page => { const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else await page.locator('.confirm-box .btn, .np-ok:visible').last().click(); };
const finishRound = async page => { while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; } await auto(page); } };
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const obs = page => page.evaluate(() => LA.shell.round.st.obs);
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };
const done = page => page.locator('.entry .btn-go').click();
const val = page => page.evaluate(() => { const v = LA.PointField.last.getValue(); return { total: v.total, c1: v.c1, c2: v.c2, structured: v.structured, sheet: v.sheet, stats: v.stats }; });
const center = async (page, sel) => { const b = await page.locator(sel).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
const dot = (page, i) => center(page, '.pf-dot[data-i="' + i + '"]');
const tapDot = async (page, i) => { const p = await dot(page, i); await page.mouse.click(p.x, p.y); };
const head = async (page, r) => { const p = await center(page, '.pf-head[data-r="' + r + '"]'); await page.mouse.click(p.x, p.y); };
/** Rechteck mit einem Zeiger aufziehen: von Punkt i bis Punkt j */
const drag = async (page, i, j) => { const a = await dot(page, i), b = await dot(page, j); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 3 }); await page.mouse.move(b.x, b.y, { steps: 3 }); await page.mouse.up(); };
const AGAIN = 'Schau noch einmal genau hin.';

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, v;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Zahl zeigen', 'Wie viele?', 'Bis 100', 'Plus und Minus im Feld', 'Zerlegungen'], 'Standard: 5 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Punkte-Rätsel'), 'Fuchs: Punkte-Rätsel');

  section('1 Zahl zeigen');
  t = await seek(page, '?embed=1&profil=S&modus=zeigen&stufe=2', x => x.data.n > 30 && x.data.n < 80 && x.data.n % 10 >= 3);
  d = t.data; v = d.vars;
  eq([await page.locator('.pf-dot').count(), await page.locator('.pf-head').count()], [100, 10], '100 Punkte, 10 Zeilenköpfe');
  const g = await page.evaluate(() => { const x = i => document.querySelector('.pf-dot[data-i="' + i + '"]').getBoundingClientRect(); return { h34: x(4).left - x(3).left, h45: x(5).left - x(4).left, h56: x(6).left - x(5).left, v34: x(40).top - x(30).top, v45: x(50).top - x(40).top, size: x(0).width }; });
  ok(g.h45 > g.h34 * 1.2 && Math.abs(g.h34 - g.h56) < 0.5 && g.v45 > g.v34 * 1.2, 'Abnahme: Lücken nach der 5. Spalte und der 5. Zeile sichtbar (' + g.h34.toFixed(1) + ' / ' + g.h45.toFixed(1) + ' px)');
  if (full) await shotAll(page, 'zeigen');
  for (let r = 0; r < v.z; r++) await head(page, r);
  eq((await val(page)).total, v.z * 10, 'Zeilenkopf markiert eine ganze Zeile');
  await drag(page, v.z * 10, v.z * 10 + v.e - 1);
  let s = await val(page);
  eq([s.total, s.structured, s.stats.rects, s.stats.rows, s.stats.taps], [d.n, true, 1, v.z, 0], 'Abnahme: Rechteck mit einem Zeiger aufgezogen');
  if (full) await shotAll(page, 'zeigen_markiert');
  await done(page);
  eq([await bubble(page), await obs(page)], [`Richtig. ${v.z} volle Zeilen und ${v.e} Punkte sind ${d.n}.`, []], 'strukturiert gezeigt');
  if (full) await shotAll(page, 'zeigen_richtig');
  // unstrukturiert: richtig, aber mit Beobachtung
  t = await seek(page, '?embed=1&profil=S&modus=zeigen&stufe=1', x => x.data.n === 20 || x.data.n === 30);
  d = t.data;
  await drag(page, 40, 40 + (d.n / 10 - 1) * 10 + 9);       // volle Zeilen, aber mitten im Feld
  s = await val(page);
  eq([s.total, s.structured], [d.n, false], 'volle Zeilen mitten im Feld aufgezogen');
  await done(page);
  ok((await bubble(page)).startsWith(`Richtig, das sind ${d.n}. Mit vollen Zeilen`) && (await obs(page)).includes('STRUKT_IGN'), 'richtig, aber Struktur nicht genutzt → Beobachtung STRUKT_IGN');
  // Zahlendreher und Hilfen
  t = await seek(page, '?embed=1&profil=S&modus=zeigen&stufe=2', x => x.data.vars.z < x.data.vars.e);
  d = t.data; v = d.vars;
  for (let r = 0; r < v.e; r++) await head(page, r);
  await drag(page, v.e * 10, v.e * 10 + v.z - 1);
  await done(page);
  eq([await errs(page), await bubble(page)], [['DREHER'], AGAIN], 'Zehner und Einer vertauscht → DREHER');
  await tapDot(page, 0); eq((await val(page)).total, v.e * 10 + v.z - 1, 'Antippen nimmt einen markierten Punkt wieder weg');
  await done(page);
  eq(await bubble(page), t.hints[0], 'Hilfe 1');
  await page.locator('.a6-clear').click(); eq((await val(page)).total, 0, 'Alles löschen');
  await done(page);
  await page.waitForFunction(n => LA.PointField.last.getValue().total === n, d.n);
  eq(await bubble(page), t.hints[1], 'Hilfe 2 zeigt den Weg');
  if (full) await shotAll(page, 'zeigen_hilfe2');
  await page.locator('.entry .btn-go:visible').click();
  // Tastatur
  await start(page, '?embed=1&profil=S&modus=zeigen&stufe=1&seed=1');
  await page.locator('.pf-svg').focus(); await page.keyboard.press('z'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Space');
  eq((await val(page)).total, 11, 'Tastatur: Z markiert die Zeile, Leertaste einen Punkt');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Wie viele? (auch Blitzblick)');
  t = await seek(page, '?embed=1&profil=S&modus=wieviele&stufe=2', x => x.kind === 'strukt' && x.data.n % 11 !== 0);
  d = t.data;
  eq(await page.locator('.pf-dot.is-on').count(), d.n, 'markierte Punkte');
  if (full) await shotAll(page, 'wieviele');
  const revN = (d.n % 10) * 10 + Math.floor(d.n / 10);
  await type(page, revN);
  eq(await errs(page), ['DREHER'], 'Zahlendreher');
  await type(page, d.n);
  eq(await bubble(page), `Richtig. ${d.vars.z} Zehner und ${d.vars.e} Einer sind ${d.n}.`, 'Lob');
  t = await seek(page, '?embed=1&profil=S&modus=wieviele&stufe=2', x => x.kind === 'streu');
  eq([await page.locator('.pf-dot.is-on').count(), await page.evaluate(() => LA.PointField.last.getValue().structured)], [t.data.n, false], 'verstreute Punkte');
  if (full) await shotAll(page, 'wieviele_verstreut');
  t = await seek(page, '?embed=1&profil=S&modus=wieviele&stufe=2', x => x.kind === 'blitz');
  ok(await page.locator('.cover').isVisible(), 'Blitzblick: Feld ist zugedeckt');
  if (full) await shotAll(page, 'blitz_zu');
  await page.locator('.a6-zone .btn').click();
  ok(await page.locator('.cover').isHidden(), 'Feld ist kurz zu sehen');
  await page.waitForFunction(() => LA.app.lastFlash);
  const fl = await page.evaluate(() => LA.app.lastFlash);
  ok(await page.locator('.cover').isVisible() && Math.abs(fl.actual - fl.ms) <= 60, 'danach wieder zugedeckt (' + Math.round(fl.actual) + ' ms)');
  await type(page, t.data.n);
  ok((await bubble(page)).startsWith('Richtig.') && await page.locator('.cover').isHidden(), 'nach der Antwort aufgedeckt zur Kontrolle');
  await start(page, '?embed=1&profil=F&modus=wieviele&stufe=2&seed=3');
  eq((await task(page)).kind, 'strukt', 'F-Profil: nur strukturierte Bilder, kein Blitzblick');

  section('3 Bis 100');
  t = await seek(page, '?embed=1&profil=S&modus=bis100&stufe=3', x => x.data.n % 10 !== 0 && x.data.n < 90);
  d = t.data; v = d.vars;
  eq(await page.locator('.pf-dot.is-on').count(), d.n, 'markierte Punkte');
  if (full) await shotAll(page, 'bis100');
  await type(page, v.s + 10);
  eq(await errs(page), ['Z±10'], 'einen Zehner zu viel → Z±10');
  await type(page, v.s + 10);
  eq([await bubble(page), await page.locator('.pf-dot.is-hl').count()], [t.hints[0], v.e2], 'Hilfe 1 hebt die Punkte bis zum nächsten Zehner hervor');
  if (full) await shotAll(page, 'bis100_hilfe1');
  await type(page, v.s + 10);
  await page.waitForFunction(() => LA.PointField.last.getValue().total === 100);
  eq([await bubble(page), (await val(page)).c2], [t.hints[1], v.s], 'Hilfe 2 färbt die fehlenden Punkte blau');
  if (full) await shotAll(page, 'bis100_hilfe2');

  section('4 Plus und Minus im Feld');
  t = await seek(page, '?embed=1&profil=S&modus=rechnen&stufe=4', x => x.kind === 'plus' && x.data.a % 10 + x.data.b % 10 >= 10 && x.data.a % 10 > 0);
  d = t.data;
  eq([(await val(page)).c1, (await val(page)).c2], [d.a, 0], 'erste Zahl liegt rot im Feld');
  await tapDot(page, 0); eq((await val(page)).c1, d.a, 'rote Punkte der ersten Zahl bleiben fest');
  const e2 = 10 - d.a % 10, rest = d.b - e2;
  await drag(page, d.a, d.a + e2 - 1);                      // erst bis zum Zehner …
  for (let r = 0; r < Math.floor(rest / 10); r++) await head(page, (d.a + e2) / 10 + r);
  if (rest % 10) await drag(page, d.a + e2 + Math.floor(rest / 10) * 10, d.r - 1);
  eq([(await val(page)).c1, (await val(page)).c2], [d.a, d.b], 'zweite Zahl blau dazu markiert');
  if (full) await shotAll(page, 'plus');
  await type(page, d.r);
  eq([await bubble(page), (await page.evaluate(() => LA.shell.round.st.answers)).length], [`Richtig. ${d.a} + ${d.b} = ${d.r}.`, 1], 'Plus richtig');
  t = await seek(page, '?embed=1&profil=S&modus=rechnen&stufe=4', x => x.kind === 'minus' && x.data.b % 10 > 0 && x.data.a % 10 > 0);
  d = t.data;
  await tapDot(page, d.a - 1); eq([(await val(page)).c1, (await val(page)).c2], [d.a - 1, 1], 'Minus: roter Punkt wird blau');
  await tapDot(page, d.a - 1); eq([(await val(page)).c1, (await val(page)).c2], [d.a, 0], 'nochmal antippen: wieder rot');
  await tapDot(page, d.a + (d.a < 99 ? 0 : -100)); if (d.a < 99) eq((await val(page)).total, d.a, 'leere Punkte lassen sich bei Minus nicht markieren');
  if (full) await shotAll(page, 'minus');
  await type(page, d.r + 10);
  eq(await errs(page), ['Z±10'], 'Minus: Z±10');
  await type(page, d.r + 10); await type(page, d.r + 10);
  await page.waitForFunction(b => LA.PointField.last.getValue().c2 === b, d.b);
  eq([await bubble(page), (await val(page)).c1], [t.hints[1], d.r], 'Hilfe 2 zeigt, was weggeht');
  if (full) await shotAll(page, 'minus_hilfe2');
  await start(page, '?embed=1&profil=F&modus=rechnen&stufe=4&seed=2');
  if (full) await shotAll(page, 'rechnen_F');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('5 Zerlegungen');
  t = await seek(page, '?embed=1&profil=S&modus=zerlegen&stufe=2', x => x.data.n >= 34 && x.data.n <= 69 && x.data.n % 10 >= 2);
  d = t.data; v = { z: Math.floor(d.n / 10), e: d.n % 10 };
  const keep = () => page.locator('.a6-keep').click(), note = () => page.locator('.a6-note').textContent(), blue = () => page.locator('.a6-col2').click(), red = () => page.locator('.a6-col1').click();
  for (let r = 0; r < v.z; r++) await head(page, r);
  await keep(); eq(await note(), `Das sind ${v.z * 10}, nicht ${d.n}.`, 'Merken prüft die Anzahl');
  await drag(page, v.z * 10, v.z * 10 + v.e - 1);
  await keep(); eq(await note(), 'Nimm beide Farben.', 'eine Farbe allein ist keine Zerlegung');
  await page.locator('.a6-col0').click(); await drag(page, v.z * 10, v.z * 10 + v.e - 1);
  eq((await val(page)).total, v.z * 10, 'Radieren nimmt Punkte weg');
  await blue(); await drag(page, v.z * 10, v.z * 10 + v.e - 1);
  if (full) await shotAll(page, 'zerlegen');
  await keep();
  eq([await note(), await page.locator('.a6-chip').allTextContents(), (await val(page)).total], ['', [`${v.z * 10} + ${v.e}`], 0], 'gemerkt, Feld ist wieder leer');
  await blue(); for (let r = 0; r < v.z; r++) await head(page, r);
  await red(); await drag(page, v.z * 10, v.z * 10 + v.e - 1);
  await keep(); eq(await note(), 'Diese Art hast du schon.', 'vertauschte Farben zählen nicht neu');
  await page.locator('.a6-clear').click();
  await done(page);
  eq(await bubble(page), AGAIN, 'erst eine Art gefunden');
  await red(); for (let r = 0; r < v.z - 1; r++) await head(page, r);
  await blue(); await head(page, v.z - 1); await drag(page, v.z * 10, v.z * 10 + v.e - 1);
  await keep();
  await red(); for (let r = 0; r < v.z; r++) await head(page, r); await drag(page, v.z * 10, v.z * 10 + v.e - 2);
  await blue(); await tapDot(page, v.z * 10 + v.e - 1);
  await keep();
  eq(await page.locator('.a6-chip').allTextContents(), [`${v.z * 10} + ${v.e}`, `${v.z * 10 - 10} + ${10 + v.e}`, `${d.n - 1} + 1`], 'drei Arten gemerkt');
  if (full) await shotAll(page, 'zerlegen_drei');
  await done(page);
  eq(await bubble(page), `Richtig. Dreimal ${d.n}: ${v.z * 10} + ${v.e}, ${v.z * 10 - 10} + ${10 + v.e}, ${d.n - 1} + 1.`, 'Lob nennt die drei Zerlegungen');
  if (full) await shotAll(page, 'zerlegen_richtig');

  section('6 Punkte-Rätsel (Fuchs)');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=2&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'blatt') {
      eq((await val(page)).sheet, { r: 5, c: 5 }, 'Abdeckblatt lässt 5 × 5 Punkte sehen');
      for (const c of t.data.covers) { const p = await page.evaluate(([r, c]) => { const f = LA.PointField.last, q = LA.PointField.center(r - 1, c - 1), m = f.svg.getScreenCTM(); const z = new DOMPoint(q.x, q.y).matrixTransform(m); return { x: z.x, y: z.y }; }, c); await page.mouse.move(p.x - 30, p.y - 30); await page.mouse.down(); await page.mouse.move(p.x, p.y, { steps: 4 }); await page.mouse.up(); eq((await val(page)).sheet, { r: c[0], c: c[1] }, 'Blatt verschoben: ' + c[0] + ' Zeilen mit je ' + c[1]); }
      eq(await page.locator('.a6-chip').allTextContents(), t.data.covers.map(c => c[0] + ' · ' + c[1]), 'gefundene Abdeckungen werden gesammelt');
      eq(await page.locator('.pf-dot').count(), t.data.covers[t.data.covers.length - 1][0] * t.data.covers[t.data.covers.length - 1][1], 'abgedeckte Punkte sind nicht zu sehen');
      if (full) await shotAll(page, 'forscher_blatt_gefunden');
      await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig. Es gibt ' + t.solution), 'finde alle: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'finde') {
      for (const x of t.solution) await page.locator('.chip-num', { hasText: new RegExp('^' + x + '$') }).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'finde alle Anzahlen: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'b').label }).click();
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'a').label }).click();
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['blatt', 'finde', 'lang', 'rest', 'warum'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Zahl zeigen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  if (t.data.n % 10 === 0) { for (let r = 0; r < t.data.n / 10; r++) await head(page, r); await done(page); await confirm(page); }
  await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Zahlen bis 100 im Hunderterfeld zeigen und erfassen'), 'Auswertung mit Kompetenz: ' + body.slice(0, 160));
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('a6_hunderterfeld', run).catch(e => { console.error(e); process.exit(1); });
