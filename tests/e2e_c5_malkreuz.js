/* E2E-Test für C5 Malkreuz: node tests/e2e_c5_malkreuz.js [--shots] [--webkit]
   Prüft Rechteck und Malkreuz (immer dieselbe Zerlegung), Malkreuz füllen, Zehnerzahlen, geschicktes Zerlegen beim Teilen
   (Hinweis statt „falsch“), Notizzettel, Klecksaufgaben, Wettstreit, Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'c5_malkreuz.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.c5-rect', '.c5-tools'], ['.c5-tools', '.c5-crosshost'], ['.c5-work', '.c5-zettel'], ['.c5-term', '.c5-zettel'], ['.c5-cards', '.c5-zettel'], ['.c5-term', '.c5-cards'], ['.c5-wtop', '.c5-panels'], ['.c5-term', '.c5-rods']);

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
const btn = (page, label) => page.locator('.c5-btn', { hasText: new RegExp('^' + label.replace('+', '\\+') + '$') }).click();
const softNotes = page => page.evaluate(() => LA.app.softNotes || 0);

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Rechteck zerlegen', 'Malkreuz füllen', 'Mal 10, mal 100 und Zehnerzahlen', 'Geschickt zerlegen beim Teilen', 'Notizzettel nutzen', 'Klecksaufgaben', 'Zerlegungs-Wettstreit', 'Malkreuz → schriftlich'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Zerlege-Forscher'), 'Fuchs: Zerlege-Forscher');

  section('1 Rechteck zerlegen');
  await start(page, '?embed=1&profil=S&modus=rechteck&stufe=2&seed=2');
  t = await task(page); d = t.data;
  const heads = () => page.locator('.c5-cross .c5-head').allTextContents(), labels = () => page.locator('.c5-rlabels span').allTextContents();
  const consistent = async what => { const r = await page.evaluate(() => LA.app.rect), hd = await heads(), lb = await labels(); eq([lb, hd.slice(1, 3), hd[3], r.x + r.y], [[String(r.x), String(r.y)], [String(r.x), String(r.y)], String(d.a), d.n], 'Abnahme: Rechteck und Malkreuz zeigen dieselbe Zerlegung (' + what + ': ' + r.x + ' + ' + r.y + ')'); };
  await consistent('Anfang');
  if (full) await shotAll(page, 'rechteck_start');
  await btn(page, '+ 1'); await btn(page, '+ 1'); await btn(page, '+ 10'); await consistent('nach + 1, + 1, + 10');
  await btn(page, '− 10'); await btn(page, '− 10'); await btn(page, '− 10'); await consistent('am linken Rand');
  eq((await page.evaluate(() => LA.app.rect)).x, 1, 'die Linie bleibt im Rechteck');
  for (let i = 0; i < 12; i++) await btn(page, '+ 10');
  await consistent('am rechten Rand');
  eq((await page.evaluate(() => LA.app.rect)).y, 1, 'beide Teile bleiben mindestens 1 breit');
  await type(page, d.a * d.vars.t + d.vars.e);
  eq([await errs(page), await bubble(page)], [['TEILPRODUKT_FEHLT'], AGAIN], 'Einer nicht mitmultipliziert → TEILPRODUKT_FEHLT');
  await type(page, d.a * d.vars.t + d.vars.e);
  await consistent('nach Hilfe 1');
  eq([await bubble(page), (await page.evaluate(() => LA.app.rect)).x], [t.hints[0], d.vars.t], 'Hilfe 1 stellt die Linie auf Zehner und Einer');
  if (full) await shotAll(page, 'rechteck_hilfe1');
  await type(page, d.p);
  eq([await bubble(page), await page.locator('.c5-cross .c5-prod').allTextContents(), await page.locator('.c5-sum').textContent()], [`Richtig. ${d.a} · ${d.n} = ${d.a} · ${d.vars.t} + ${d.a} · ${d.vars.e} = ${d.p}.`, [String(d.vars.pt), String(d.vars.pe)], String(d.p)], 'Lob nennt die Zerlegung, das Malkreuz zeigt die Teilprodukte');
  if (full) await shotAll(page, 'rechteck_richtig');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Malkreuz füllen');
  await start(page, '?embed=1&profil=S&modus=malkreuz&stufe=2&seed=3');
  t = await task(page); d = t.data;
  eq([await page.locator('.c5-cross .slot').count(), await page.locator('.c5-sum .slot').count(), await heads()], [2, 1, ['·', String(d.ps[0]), String(d.ps[1]), String(d.a)]], 'Malkreuz mit zwei Produktfeldern und Summe');
  if (full) await shotAll(page, 'malkreuz');
  await fill(page, [d.a * d.ps[0] / 10, d.prods[1], d.p]);
  eq([await errs(page), await bubble(page)], [['NULL_FEHLER'], AGAIN], 'Null vergessen → NULL_FEHLER');
  await fill(page, [d.prods[0], d.prods[1], d.p]);
  eq(await bubble(page), `Richtig. ${d.a} · ${d.n} = ${d.prods.join(' + ')} = ${d.p}.`, 'Malkreuz richtig');
  if (full) await shotAll(page, 'malkreuz_richtig');
  await start(page, '?embed=1&profil=S&modus=malkreuz&stufe=3&seed=3');
  t = await task(page); d = t.data;
  eq(await page.locator('.slot').count(), d.ps.length + 1, 'Stufe 3: Hunderter, Zehner, Einer');
  if (full) await shotAll(page, 'malkreuz_hze');
  const badM = t.solution.map(() => 1);
  await fill(page, badM); await fill(page, badM); await fill(page, badM);
  eq([await bubble(page), await page.locator('.slot').allTextContents()], [t.hints[1], t.solution.map(String)], 'Hilfe 2 trägt alle Felder ein');

  section('3 Mal 10, mal 100 und Zehnerzahlen');
  await start(page, '?embed=1&profil=S&modus=zehner&stufe=1&seed=4');
  t = await task(page); d = t.data;
  eq([await page.locator('.c5-rodrow').count(), await page.locator('.c5-rod').count()], [d.a, d.a * d.m], d.a + ' Reihen mit je ' + d.m + ' Stangen');
  if (full) await shotAll(page, 'zehner');
  await type(page, d.a * d.m);
  eq(await errs(page), ['NULL_FEHLER'], 'Null vergessen → NULL_FEHLER');
  await type(page, d.p);
  eq(await bubble(page), `Richtig. ${d.a} · ${d.n} = ${d.p}.`, 'Zehnerzahl richtig');

  section('4 Geschickt zerlegen beim Teilen');
  await start(page, '?embed=1&profil=S&modus=teilen&stufe=4&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.c5-work .slot').count(), (await page.locator('.c5-zrow').allTextContents())[0]], [5, `1 · ${d.k} = ${d.k}`], 'fünf Lücken und der Notizzettel');
  if (full) await shotAll(page, 'teilen');
  await fill(page, [d.n - 1, 1, 1, 1, 1]);
  eq([await page.locator('.c5-note').textContent(), await errs(page), await page.locator('.bubble-text').count() ? await bubble(page) : '', await softNotes(page)], [`${d.n - 1} lässt sich nicht ohne Rest durch ${d.k} teilen. Zerlege anders. Der Notizzettel hilft.`, [], '', 1], 'Abnahme: nicht teilbare Zerlegung → Hinweis, kein „falsch“');
  ok(await page.evaluate(() => LA.shell.round.st.tries === 0), 'der Versuch wird nicht gezählt');
  if (full) await shotAll(page, 'teilen_hinweis');
  await fill(page, [d.k, d.n - d.k, 1, d.q - 1, d.q]);
  eq([await bubble(page), await page.evaluate(() => LA.shell.round.st.obs)], [`Richtig. ${d.n} : ${d.k} = 1 + ${d.q - 1} = ${d.q}.`, ['ZERL_UNGESCHICKT']], 'eine andere teilbare Zerlegung zählt; die erste wird als Beobachtung vermerkt');
  if (full) await shotAll(page, 'teilen_richtig');
  await start(page, '?embed=1&profil=S&modus=teilen&stufe=6&seed=2');
  t = await task(page);
  if (full) await shotAll(page, 'teilen_hze');
  const badT = [1, 1, 1, 1, 1].map((x, i) => (i < 2 ? t.solution.v[i] : 1));
  await fill(page, badT); await fill(page, badT); await fill(page, badT);
  eq([await bubble(page), await page.locator('.c5-work .slot').allTextContents()], [t.hints[1], t.solution.v.map(String)], 'Hilfe 2 trägt die geschickte Zerlegung ein');
  await start(page, '?embed=1&profil=S&modus=teilen&stufe=6&seed=3');
  t = await task(page);
  await fill(page, t.solution.v);
  ok((await bubble(page)).startsWith('Richtig.') && (await page.evaluate(() => LA.shell.round.st.obs)).length === 0, 'Stufe 6 mit geschickter Zerlegung');

  section('5 Notizzettel nutzen');
  await start(page, '?embed=1&profil=S&modus=notiz&stufe=4&seed=2');
  t = await task(page); d = t.data;
  if (full) await shotAll(page, 'notiz');
  await type(page, d.q);
  eq(await bubble(page), `Richtig. ${d.n} : ${d.k} = ${d.q}.`, 'ohne Rest');
  await start(page, '?embed=1&profil=S&modus=notiz&stufe=5&seed=2');
  t = await task(page); d = t.data;
  if (full) await shotAll(page, 'notiz_rest');
  await fill(page, [d.q - 1, d.r + d.k]);
  eq(await errs(page), ['REST_ZU_GROSS'], 'Rest zu groß → REST_ZU_GROSS');
  await fill(page, [d.q, d.r]);
  eq(await bubble(page), `Richtig. ${d.n} : ${d.k} = ${d.q} Rest ${d.r}, denn ${d.q} · ${d.k} + ${d.r} = ${d.n}.`, 'mit Rest');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('6 Klecksaufgaben');
  t = await seek(page, '?embed=1&profil=S&modus=kleckse&stufe=2', x => x.kind === 'kopf');
  eq([await page.locator('.c5-blot').count(), await page.locator('.c5-head .c5-blot').count()], [1, 1], 'ein Klecks in der Kopfzeile');
  if (full) await shotAll(page, 'kleckse');
  await type(page, t.solution / 10);
  eq(await errs(page), ['NULL_FEHLER'], 'Null vergessen → NULL_FEHLER');
  await type(page, t.solution);
  eq([await bubble(page), await page.locator('.c5-blot').count()], [`Richtig. Unter dem Klecks steht ${t.solution}.`, 0], 'Klecks aufgedeckt');
  t = await seek(page, '?embed=1&profil=S&modus=kleckse&stufe=3', x => x.kind === 'faktor');
  if (full) await shotAll(page, 'kleckse_faktor');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'verdeckter Faktor gefunden');

  section('W-C5: Malkreuz 2 × 2, bis 10 000, Malkreuz → schriftlich');
  t = await seek(page, '?embed=1&profil=S&modus=malkreuz&stufe=7', () => true);
  d = t.data;
  eq([await page.locator('.c5-prod').count(), await page.locator('.c5-head').count()], [4, 5], 'Malkreuz 2 × 2 (vier Felder)');
  if (full) await shotAll(page, 'malkreuz_2x2');
  const w2 = t.solution.slice(); w2[4] = d.p - w2[3];
  await fill(page, w2);
  eq(await errs(page), ['TEILPRODUKT_FEHLT'], 'ein Teilprodukt in der Summe vergessen');
  await fill(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Malkreuz 2 × 2: ' + d.a + ' · ' + d.n + ' = ' + d.p);
  t = await seek(page, '?embed=1&profil=S&modus=bruecke&stufe=7', () => true);
  d = t.data;
  const colors = await page.evaluate(() => [...document.querySelectorAll('.c5-prod')].map(e => getComputedStyle(e).backgroundColor));
  const rowColors = await page.evaluate(() => [...document.querySelectorAll('.c5-wline.c5-col0, .c5-wline.c5-col1')].map(e => getComputedStyle(e).backgroundColor));
  eq([colors[0], colors[1]], [rowColors[0], rowColors[1]], 'gleiche Teilprodukte gleichfarbig: Spalte im Malkreuz = Zeile schriftlich');
  if (full) await shotAll(page, 'bruecke');
  await fill(page, [t.solution[0] / 10, t.solution[1], t.solution[2]]);
  eq(await errs(page), ['NULL_FEHLER'], 'Null vergessen (34 · 2 statt 34 · 20)');
  await fill(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig. Gleiche Farbe'), 'Brücke: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=notiz&stufe=9', () => true);
  d = t.data;
  ok(d.n >= 1000 && (await page.locator('.c5-zrow').allTextContents()).some(x => x.startsWith('1000 ·') || x.startsWith('500 ·') || x.startsWith('200 ·')), 'Notizzettel mit großen Vielfachen bei ' + d.n + ' : ' + d.k);
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Notizzettel bis 10 000');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('8 Zerlege-Forscher (Fuchs)');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'geschickt') {
      for (const i of t.solution) await page.locator('.c5-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig. Bei '), 'finde alle: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'ida') {
      await choose(page, t, 'b');
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await choose(page, t, 'a');
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['anzahl', 'geschickt', 'ida', 'kreuz', 'minus'], 'fünf Arten von Forscheraufgaben');

  section('7 Zerlegungs-Wettstreit (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=wettstreit&stufe=4');
  const ws = () => page.evaluate(() => LA.app.wett);
  let w = await ws();
  eq([w.left, w.steps, w.n % w.k, await page.locator('.c5-panel').count()], [[w.n, w.n], [[], []], 0, 2], 'beide Kinder zerlegen dieselbe Zahl ' + w.n + ' für : ' + w.k);
  if (full) await shotAll(page, 'wettstreit_start');
  const take = async (p, x) => page.locator('.c5-panel').nth(p).locator('.c5-take', { hasText: new RegExp('^' + x + '$') }).click();
  // Kind 1 nimmt immer das größte passende Vielfache, Kind 2 immer das kleinste
  const mults = [1, 2, 5, 10].map(m => m * w.k);
  let s1 = 0, left = w.n; while (left > 0) { const x = mults.filter(m => m <= left).pop(); await take(0, x); left -= x; s1++; }
  if (full) await shotAll(page, 'wettstreit_spiel');
  let s2 = 0; left = w.n; while (left > 0) { await take(1, w.k); left -= w.k; s2++; }
  w = await ws();
  eq([w.left, w.steps.map(s => s.length), await page.locator('.c5-wtop .prompt').textContent()], [[0, 0], [s1, s2], `Kind 1: ${s1} Schritte · Kind 2: ${s2} Schritte. ${w.n} : ${w.k} = ${w.n / w.k}.`], 'beide fertig: Schritte werden verglichen');
  ok(s1 < s2 && w.steps.every(s => s.reduce((a, b) => a + b, 0) === w.n), 'große Teile brauchen weniger Schritte; die Teile ergeben zusammen die Zahl');
  if (full) await shotAll(page, 'wettstreit_ende');
  await page.locator('.c5-wtop .btn').click();
  eq((await ws()).steps, [[], []], 'neue Aufgabe');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Mal 10, mal 100' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await type(page, t.data.a * t.data.m);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Mit 10, 100 und Zehnerzahlen multiplizieren') && body.includes('Null vergessen oder zu viel'), 'Auswertung mit Kompetenz und Fehlertyp NULL_FEHLER');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('c5_malkreuz', run).catch(e => { console.error(e); process.exit(1); });
