/* E2E-Test für C4 Aufteilen und Verteilen: node tests/e2e_c4_teilen.js [--shots] [--webkit]
   Prüft Verteilen an Teller, Aufteilen in Tüten (mit Rest), Geschichten zuordnen, Geteilt-denn-mal, Rest-Rätsel, Restekönig,
   Forscheraufgaben, Lehrkraftbereich und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'c4_teilen.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.c4-pool', '.c4-area'], ['.c4-area', '.c4-tools'], ['.c4-tools', '.slots'], ['.c4-rktop', '.c4-dice'], ['.c4-dice', '.c4-divs'], ['.c4-divs', '.c4-rkterm']);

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
const mat = page => page.evaluate(() => LA.app.mat);
const choose = (page, t, value) => page.locator('.choice', { hasText: t.choices.find(c => c.value === value).label }).first().click();

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, m;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Verteilen an Teller', 'Aufteilen in Tüten', 'Aufteilen oder Verteilen?', 'Geteilt, denn mal', 'Rest-Rätsel', 'Restekönig'], 'Standard: 6 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Teiler-Forscher'), 'Fuchs: Teiler-Forscher');

  section('1 Verteilen an Teller');
  await start(page, '?embed=1&profil=S&modus=verteilen&stufe=1&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.c4-plate').count(), await page.locator('.c4-pool .c4-item').count(), await page.locator('.slot').count()], [d.k, d.n, 1], d.k + ' Teller, ' + d.n + ' Dinge im Vorrat');
  if (full) await shotAll(page, 'verteilen_start');
  await page.locator('.c4-plate').first().click();
  m = await mat(page);
  eq([m.pool, m.plates[0]], [d.n - 1, 1], 'Antippen eines Tellers legt ein Ding ab');
  await page.locator('.c4-btn', { hasText: 'Zurück' }).click();
  for (let i = 0; i < d.q; i++) await page.locator('.c4-btn', { hasText: 'Runde austeilen' }).click();
  m = await mat(page);
  eq([m.pool, m.plates, await page.locator('.c4-btn', { hasText: 'Runde austeilen' }).isDisabled()], [0, new Array(d.k).fill(d.q), true], 'reihum ausgeteilt: jeder Teller hat ' + d.q);
  if (full) await shotAll(page, 'verteilen_ausgeteilt');
  if (d.k !== d.q) { await fill(page, [d.k]); eq([await errs(page), await bubble(page)], [['GRUPPEN_VS_GROESSE'], AGAIN], 'Zahl der Teller statt Anzahl je Teller → GRUPPEN_VS_GROESSE'); }
  await fill(page, [d.q]);
  eq(await bubble(page), `Richtig. ${d.n} : ${d.k} = ${d.q}, denn ${d.q} · ${d.k} = ${d.n}.`, 'Lob mit Kontrollaufgabe');
  if (full) await shotAll(page, 'verteilen_richtig');
  await start(page, '?embed=1&profil=S&modus=verteilen&stufe=4&seed=3');
  t = await task(page); d = t.data;
  eq(await page.locator('.slot').count(), 2, 'mit Rest: zwei Lücken (Ergebnis und Rest)');
  for (let i = 0; i < d.q; i++) await page.locator('.c4-btn', { hasText: 'Runde austeilen' }).click();
  eq([(await mat(page)).pool, await page.locator('.c4-pool .c4-item').count()], [d.r, d.r], 'der Rest bleibt sichtbar im Vorrat liegen');
  if (full) await shotAll(page, 'verteilen_rest');
  await fill(page, [d.q - 1, d.r + d.k]);
  eq([await errs(page), await bubble(page)], [['REST_ZU_GROSS'], AGAIN], 'Rest größer als der Divisor → REST_ZU_GROSS');
  await fill(page, [d.q, d.r]);
  eq(await bubble(page), `Richtig. ${d.n} : ${d.k} = ${d.q} Rest ${d.r}, denn ${d.q} · ${d.k} + ${d.r} = ${d.n}.`, 'Lob mit Kontrollaufgabe und Rest');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Aufteilen in Tüten');
  await start(page, '?embed=1&profil=S&modus=aufteilen&stufe=2&seed=2');
  t = await task(page); d = t.data;
  await page.locator('.c4-btn', { hasText: 'Tüte füllen' }).click();
  m = await mat(page);
  eq([m.bags, m.pool, await page.locator('.c4-bag').first().locator('.c4-item').count()], [1, d.n - d.k, d.k], 'eine Tüte mit ' + d.k + ' Dingen');
  if (full) await shotAll(page, 'aufteilen');
  await fill(page, [d.q + 1]);
  eq(await bubble(page), AGAIN, 'falsche Zahl');
  await fill(page, [d.q + 1]);
  eq(await bubble(page), t.hints[0], 'Hilfe 1');
  await fill(page, [d.q + 1]);
  m = await mat(page);
  eq([await bubble(page), m.bags, m.pool], [t.hints[1], d.q, 0], 'Hilfe 2 füllt alle Tüten');
  if (full) await shotAll(page, 'aufteilen_hilfe2');
  await start(page, '?embed=1&profil=S&modus=aufteilen&stufe=4&seed=4');
  t = await task(page); d = t.data;
  for (let i = 0; i < d.q; i++) await page.locator('.c4-btn', { hasText: 'Tüte füllen' }).click();
  ok(await page.locator('.c4-btn', { hasText: 'Tüte füllen' }).isDisabled() && (await mat(page)).pool === d.r, 'für eine weitere Tüte reicht der Rest nicht');
  if (full) await shotAll(page, 'aufteilen_rest');
  await fill(page, [d.q, d.r]);
  ok((await bubble(page)).startsWith('Richtig.'), 'Aufteilen mit Rest');

  section('3 Aufteilen oder Verteilen?');
  t = await seek(page, '?embed=1&profil=S&modus=zuordnen&stufe=3', x => x.kind === 'a');
  eq([await page.locator('.c4-story').textContent(), await page.locator('.choice').count()], [t.data.story, 2], 'Geschichte und zwei Antworten');
  if (full) await shotAll(page, 'zuordnen');
  await choose(page, t, 'v');
  eq([await errs(page), await bubble(page)], [['GRUPPEN_VS_GROESSE'], AGAIN], 'Verteilen gewählt bei Aufteilen → GRUPPEN_VS_GROESSE');
  await choose(page, t, 'a');
  eq(await bubble(page), `Richtig. Aufteilen: ${t.data.n} : ${t.data.k} = ${t.data.q}. Es gibt ${t.data.q} Gruppen.`, 'Lob');
  t = await seek(page, '?embed=1&profil=S&modus=zuordnen&stufe=3', x => x.kind === 'v');
  await choose(page, t, 'v');
  ok((await bubble(page)).startsWith('Richtig. Verteilen:'), 'Verteilen erkannt');

  section('4 Geteilt, denn mal');
  await start(page, '?embed=1&profil=S&modus=denmal&stufe=3&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.slot-row').allTextContents(), await page.locator('.c4-dennword').textContent()], [[`${d.n}:${d.k}=`, `·${d.k}=${d.n}`], 'denn'], 'Geteilt- und Malaufgabe');
  if (full) await shotAll(page, 'denmal');
  await fill(page, [d.q, d.n]);
  eq(await errs(page), ['UMKEHR_FALSCH'], 'Malaufgabe falsch → UMKEHR_FALSCH');
  await fill(page, [d.q, d.q]);
  eq(await bubble(page), `Richtig. ${d.n} : ${d.k} = ${d.q}, denn ${d.q} · ${d.k} = ${d.n}.`, 'Lob');
  await start(page, '?embed=1&profil=S&modus=denmal&stufe=5&seed=2');
  t = await task(page);
  ok(t.data.n % 10 === 0 && t.hints[0].startsWith('Rechne mit Zehnern'), 'Stufe 5: Zehnerzahlen');
  if (full) await shotAll(page, 'denmal_zehner');
  await fill(page, [t.data.q, t.data.q]);
  ok((await bubble(page)).startsWith('Richtig.'), 'Zehnerzahlen richtig');

  section('5 Rest-Rätsel');
  t = await seek(page, '?embed=1&profil=S&modus=rest&stufe=4', x => x.kind === 'welche');
  d = t.data;
  if (full) await shotAll(page, 'rest_welche');
  await page.locator('.chip-num', { hasText: new RegExp('^' + t.solution[0] + '$') }).click();
  await done(page);
  eq(await bubble(page), AGAIN, 'noch nicht alle gefunden');
  for (const x of t.solution.slice(1)) await page.locator('.chip-num', { hasText: new RegExp('^' + x + '$') }).click();
  await done(page);
  eq(await bubble(page), `Richtig. ${t.solution.join(', ')}: Beim Teilen durch ${d.k} bleibt immer ${d.r} übrig.`, 'alle Zahlen mit dem Rest gefunden');
  t = await seek(page, '?embed=1&profil=S&modus=rest&stufe=4', x => x.kind === 'rechne');
  d = t.data;
  if (full) await shotAll(page, 'rest_rechne');
  await fill(page, [d.q, d.r]);
  ok((await bubble(page)).startsWith(`Richtig. ${d.n} : ${d.k} = ${d.q} Rest ${d.r}`), 'mit Rest gerechnet');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('W-C4: Rest bis 1000, durch Zehnerzahlen, Teilbarkeitsregeln (Fuchs)');
  t = await seek(page, '?embed=1&profil=S&modus=rest&stufe=6', () => true);
  d = t.data;
  ok(d.n >= 100 && d.n <= 999 && d.r > 0, 'Stufe 6: ' + d.n + ' : ' + d.k);
  if (full) await shotAll(page, 'rest_gross');
  await fill(page, [d.q - 1, d.r + d.k]);
  eq(await errs(page), ['REST_ZU_GROSS'], 'Rest zu groß erkannt');
  await fill(page, [d.q, d.r]);
  ok((await bubble(page)).startsWith('Richtig. ' + d.n + ' : ' + d.k + ' = ' + d.q + ' Rest ' + d.r), 'dreistellig mit Rest');
  t = await seek(page, '?embed=1&profil=S&modus=denmal&stufe=7', () => true);
  d = t.data;
  ok(d.k % 10 === 0, 'durch Zehnerzahl: ' + d.n + ' : ' + d.k);
  await fill(page, [d.q, d.q]);
  ok((await bubble(page)).startsWith('Richtig.'), 'geteilt, denn mal mit Zehnerzahlen');
  t = await seek(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=6', x => x.kind === 'teilbar' && x.solution.length >= 2);
  d = t.data;
  eq(await page.locator('.c4-scol').count(), 3, 'Stellenwertmaterial H Z E');
  if (full) await shotAll(page, 'teilbar');
  for (const x of t.solution) await page.locator('.chip-num', { hasText: new RegExp('^' + x + '$') }).click();
  await done(page);
  ok((await bubble(page)).startsWith('Richtig. ' + d.n + ' ist teilbar durch'), 'Teiler gefunden: ' + t.solution.join(', '));
  t = await seek(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=6', x => x.kind === 'regel' && x.data.group === 'qs');
  await page.locator('.choice', { hasText: 'Neuner' }).first().click();
  eq(await bubble(page), 'Richtig begründet.', 'Quersummenregel am Material begründet');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('7 Teiler-Forscher (Fuchs)');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=4&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'teiler' || t.kind === 'reste') {
      if (t.kind === 'reste') { for (const x of t.solution.concat([t.data.k])) await page.locator('.chip-num', { hasText: new RegExp('^' + x + '$') }).click(); await done(page); eq(await errs(page), ['REST_ZU_GROSS'], 'Divisor als Rest gewählt → REST_ZU_GROSS'); await page.locator('.chip-num', { hasText: new RegExp('^' + t.data.k + '$') }).click(); }
      else for (const x of t.solution) await page.locator('.chip-num', { hasText: new RegExp('^' + x + '$') }).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ' (finde alle): ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await choose(page, t, 'b');
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await choose(page, t, 'a');
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['anzahl', 'max', 'reste', 'teiler', 'warum'], 'fünf Arten von Forscheraufgaben');

  section('6 Restekönig (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=restekoenig&stufe=4');
  const rk = () => page.evaluate(() => LA.app.rk);
  let s = await rk();
  eq([s.turn, s.n, s.pts, await page.locator('.c4-div').count()], [0, null, [0, 0], 8], 'Kind 1 beginnt, acht Divisoren zur Wahl');
  ok(await page.locator('.c4-div').first().isDisabled(), 'vor dem Würfeln lässt sich kein Divisor wählen');
  if (full) await shotAll(page, 'restekoenig_start');
  let want = [0, 0];
  for (let i = 0; i < 10; i++) {
    await page.locator('.c4-rktop .btn').click();
    s = await rk();
    ok(s.n >= 11 && s.n <= 66 && String(s.n).split('').every(c => c >= '1' && c <= '6') && s.turn === i % 2, 'Wurf ' + (i + 1) + ': Kind ' + (s.turn + 1) + ' hat ' + s.n);
    if (i === 2 && full) await shotAll(page, 'restekoenig_wurf');
    const dv = [2, 3, 4, 5, 6, 7, 8, 9].reduce((best, x) => (s.n % x > s.n % best ? x : best), 2);
    want[i % 2] += s.n % dv;
    await page.locator('.c4-div', { hasText: new RegExp('^: ' + dv + '$') }).click();
    const l = (await rk()).last;
    ok(l.q * l.d + l.r === l.n && l.r < l.d, `${l.n} : ${l.d} = ${l.q} R ${l.r} (Rest kleiner als der Divisor)`);
    if (i === 2 && full) await shotAll(page, 'restekoenig_ergebnis');
  }
  s = await rk();
  eq([s.over, s.pts, (await page.locator('.c4-rktop .prompt').textContent()).endsWith(`Das Spiel ist aus. Kind 1: ${want[0]} Punkte · Kind 2: ${want[1]} Punkte.`)], [true, want, true], 'nach fünf Runden je Kind: Reste als Punkte');
  if (full) await shotAll(page, 'restekoenig_ende');
  await page.locator('.c4-rktop .btn').click();
  eq((await rk()).pts, [0, 0], 'neues Spiel');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Aufteilen oder Verteilen?' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await choose(page, t, t.solution === 'v' ? 'a' : 'v');
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Aufteilen und Verteilen unterscheiden') && body.includes('verwechselt Anzahl der Gruppen und Größe der Gruppe'), 'Auswertung mit Kompetenz und Fehlertyp GRUPPEN_VS_GROESSE');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('c4_teilen', run).catch(e => { console.error(e); process.exit(1); });
