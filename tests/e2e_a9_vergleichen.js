/* E2E-Test für A9 Vergleichen und Ordnen: node tests/e2e_a9_vergleichen.js [--shots] [--webkit]
   Prüft Türme vergleichen, gleich viele machen, Zeichen setzen (Strichstärke, Krokodil-Option), Paare bilden, Ordnungszahlen,
   Zahlen ordnen, Turm-Duell, Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'a9_vergleichen.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.round .coach', '.a9-signs'], ['.a9-compare', '.a9-pool'], ['.a9-pool', '.a9-row'], ['.a9-row', '.a9-back'], ['.a9-dhost', '.a9-signs'], ['.a9-dotbox', '.a9-pairbtn']);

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
const tw = page => page.evaluate(() => LA.Towers.last.getValue());
const signBtn = (page, s) => page.locator(`.a9-signs .a9-sign[data-sign="${s}"]`);

const PLW = id => ({ apfel: 'Äpfel', birne: 'Birnen', ente: 'Enten', fisch: 'Fische', ball: 'Bälle', stern: 'Sterne', auto: 'Autos', hase: 'Hasen' })[id];
let ctx2;
async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Wer hat mehr?', 'Gleich viele machen', 'Zeichen setzen', 'Paare bilden: gerade oder ungerade', 'Wer steht wo?', 'Zahlen ordnen', 'Turm-Duell', 'Linien ziehen'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Zahlen-Fuchs'), 'Fuchs: Zahlen-Fuchs');

  section('1 Wer hat mehr?');
  t = await seek(page, '?embed=1&profil=S&modus=mehr&stufe=1', x => x.solution !== 'gleich' && x.data.layout === 'up');
  d = t.data;
  eq([await page.locator('.tw-col').count(), (await tw(page)).heights, await page.locator('.tw-name').allTextContents(), await page.locator('.tw-btn').count()], [2, [d.a, d.b], ['Blau', 'Grün'], 0], 'zwei Türme zum Ansehen');
  if (full) await shotAll(page, 'mehr');
  await choose(page, t, 'gleich');
  eq(await bubble(page), AGAIN, 'falsch verglichen');
  await choose(page, t, 'gleich'); await choose(page, t, 'gleich');
  eq([await bubble(page), await page.locator('.tw-cube.is-hl').count()], [t.hints[1], Math.abs(d.a - d.b)], 'Hilfe 2 markiert die Würfel, die ein Turm mehr hat');
  if (full) await shotAll(page, 'mehr_hilfe');
  t = await seek(page, '?embed=1&profil=Fuchs&modus=mehr&stufe=2', x => x.solution !== 'gleich' && x.data.offset);
  eq(await page.locator('.tw.tw-row').count(), 1, 'Stufe 2: liegende Türme (Fuchs: versetzt)');
  if (full) await shotAll(page, 'mehr_liegend');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'liegende Türme verglichen: ' + await bubble(page));

  section('2 Gleich viele machen');
  await start(page, '?embed=1&profil=S&modus=gleich&stufe=1&seed=2');
  t = await task(page); d = t.data;
  eq(await page.locator('.tw-btn').count(), 4, 'beide Türme mit + und −');
  if (full) await shotAll(page, 'gleich');
  await done(page);
  eq(await bubble(page), AGAIN, 'noch ungleich');
  const low = d.a < d.b ? 0 : 1;
  for (let i = 0; i < Math.abs(d.a - d.b); i++) await page.locator(`.tw-col[data-i="${low}"] .tw-plus`).click();
  eq((await tw(page)).heights, [Math.max(d.a, d.b), Math.max(d.a, d.b)], 'Würfel aufgesteckt');
  await page.locator(`.tw-col[data-i="0"] .tw-top`).click(); await page.locator(`.tw-col[data-i="1"] .tw-minus`).click();
  eq((await tw(page)).heights, [Math.max(d.a, d.b) - 1, Math.max(d.a, d.b) - 1], 'obersten Würfel antippen oder „−“ nimmt weg');
  if (full) await shotAll(page, 'gleich_fertig');
  await done(page);
  const s = Math.max(d.a, d.b) - 1;
  eq(await bubble(page), `Richtig. Beide Türme haben ${s} Würfel: ${s} = ${s}.`, 'eigene Lösung zählt');

  section('3 Zeichen setzen');
  t = await seek(page, '?embed=1&profil=S&modus=zeichen&stufe=1', x => x.solution === '<');
  d = t.data;
  const stroke = await page.evaluate(() => [...document.querySelectorAll('.a9-signs .a9-sign')].map(c => { const svg = c.querySelector('svg'), el = svg.querySelector('line, polyline'); return Math.round(parseFloat(getComputedStyle(el).strokeWidth) * svg.getBoundingClientRect().width / 100); }));
  ok(stroke.length === 3 && stroke.every(w => w >= 28), 'Abnahme: Strichstärke der Zeichen im Kärtchen mindestens 28 px (' + stroke.join(', ') + ')');
  eq([await page.locator('.a9-num').allTextContents(), await page.locator('.a9-tooth').count()], [[d.l, d.r], 0], 'zwei Zahlen, Zeichen ohne Krokodilzähne (Voreinstellung)');
  if (full) await shotAll(page, 'zeichen');
  await signBtn(page, '>').click();
  eq([await errs(page), await bubble(page)], [['ZEICHEN_RICHTUNG'], AGAIN], 'falsche Richtung → ZEICHEN_RICHTUNG');
  await signBtn(page, '<').click();
  eq([await bubble(page), await page.locator('.a9-slot .a9-sign').getAttribute('data-sign')], [`Richtig. ${d.l} ist kleiner als ${d.r}.`, '<'], 'Zeichen gesetzt');
  if (full) await shotAll(page, 'zeichen_richtig');
  await page.evaluate(() => { LA.profiles.settings.app.krokodil = true; LA.profiles.save(); });
  await start(page, '?embed=1&profil=F&modus=zeichen&stufe=1&seed=3');
  ok(await page.locator('.a9-signs .a9-tooth').count() >= 6 && await page.locator('.a9-help .tw-col').count() === 2, 'Einstellung Krokodilmaul: Zähne an < und >; Profil F: kleine Türme als Hilfe');
  if (full) await shotAll(page, 'zeichen_krokodil');
  await page.evaluate(() => { LA.profiles.settings.app.krokodil = false; LA.profiles.save(); });
  t = await seek(page, '?embed=1&profil=Fuchs&modus=zeichen&stufe=2', x => x.solution === '=');
  await signBtn(page, '=').click();
  ok((await bubble(page)).includes('ist gleich') && /[+−]/.test(t.data.l + t.data.r), 'Fuchs: Rechnung und Zahl vergleichen: ' + await bubble(page));

  section('4 Paare bilden');
  t = await seek(page, '?embed=1&profil=S&modus=paare&stufe=1', x => !x.data.even && x.data.n >= 5);
  d = t.data;
  eq([await page.locator('.a9-dot').count(), await page.locator('.a9-pair').count()], [d.n, 0], 'Plättchen in einer Reihe');
  if (full) await shotAll(page, 'paare');
  await page.locator('.a9-pairbtn').click();
  eq([await page.locator('.a9-pair:not(.a9-single)').count(), await page.locator('.a9-single').count()], [(d.n - 1) / 2, 1], 'Paare gebildet: eins bleibt allein');
  if (full) await shotAll(page, 'paare_gebildet');
  await choose(page, t, 'gerade');
  eq([await errs(page), await bubble(page)], [['GERADE_UNGERADE'], AGAIN], 'verwechselt → GERADE_UNGERADE');
  await choose(page, t, 'ungerade');
  eq(await bubble(page), `Richtig. ${d.n} ist ungerade: Ein Plättchen bleibt allein.`, 'ungerade erkannt');

  section('5 Wer steht wo?');
  t = await seek(page, '?embed=1&profil=S&modus=ordnung&stufe=1', x => x.data.kind === 'tippe' && x.data.k >= 3);
  d = t.data;
  eq([await page.locator('button.a9-kid').count(), await page.locator('.a9-door').count()], [d.kids.length, 1], 'Kinder stehen an der Tür an');
  if (full) await shotAll(page, 'ordnung');
  for (let i = 0; i < d.k; i++) await page.locator('.a9-kid').nth(i).click();
  await done(page);
  eq([await errs(page), await bubble(page)], [['ORDNUNG_KARDINAL'], AGAIN], 'alle Kinder bis zur Stelle gewählt → ORDNUNG_KARDINAL');
  for (let i = 0; i < d.k - 1; i++) await page.locator('.a9-kid').nth(i).click();
  if (full) await shotAll(page, 'ordnung_gewaehlt');
  await done(page);
  eq(await bubble(page), `Richtig. Das ${d.vars.color} Kind ist das ${d.vars.ord} Kind.`, 'Ordnungszahl richtig');
  t = await seek(page, '?embed=1&profil=S&modus=ordnung&stufe=2', x => x.data.kind === 'wievielte');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Stelle als Zahl: ' + await bubble(page));

  section('6 Zahlen ordnen');
  await start(page, '?embed=1&profil=S&modus=ordnen&stufe=1&seed=2');
  t = await task(page); d = t.data;
  const tapNum = x => page.locator('.a9-pool .a9-card', { hasText: new RegExp('^' + x + '$') }).click();
  if (full) await shotAll(page, 'ordnen');
  for (const x of t.solution.slice().reverse()) await tapNum(x);
  eq(await page.evaluate(() => LA.app.seq), t.solution.slice().reverse(), 'Karten der Reihe nach angetippt');
  await done(page);
  eq([await errs(page), await bubble(page)], [['ZEICHEN_RICHTUNG'], AGAIN], 'falsch herum geordnet → ZEICHEN_RICHTUNG');
  for (let i = 0; i < d.nums.length; i++) await page.locator('.a9-back').click();
  eq(await page.evaluate(() => LA.app.seq), [], 'Zurück nimmt die Karten wieder heraus');
  for (const x of t.solution) await tapNum(x);
  if (full) await shotAll(page, 'ordnen_fertig');
  await done(page);
  eq(await bubble(page), `Richtig geordnet: ${t.solution.join(', ')}.`, 'geordnet');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('8 Zahlen-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=2&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'gerade' || t.kind === 'passt') {
      const wrong = [0, 1, 2, 3, 4, 5, 6, 7].find(i => !t.solution.includes(i));
      await page.locator('.a9-eight .a9-card').nth(wrong).click(); await done(page);
      eq(await bubble(page), AGAIN, t.kind + ': falsche Auswahl');
      await page.locator('.a9-eight .a9-card').nth(wrong).click();
      for (const i of t.solution) await page.locator('.a9-eight .a9-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'summe' || t.kind === 'warum') {
      const wrong = t.choices.find(c => c.value !== t.solution).value;
      await choose(page, t, wrong);
      eq(await bubble(page), AGAIN, t.kind + ': falsche Wahl');
      await choose(page, t, t.solution);
      ok((await bubble(page)).startsWith('Richtig') && await page.evaluate(() => LA.app.paired) && await page.locator('.a9-pair').count() >= 2, t.kind + ': ' + await bubble(page) + ' (Paare werden gezeigt)'); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['gerade', 'passt', 'summe', 'warum', 'zwischen'], 'fünf Arten von Forscheraufgaben');

  section('7 Turm-Duell (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=duell&stufe=1');
  const du = () => page.evaluate(() => LA.app.duell), say = () => page.locator('.a9-dtop .prompt').textContent(), sgn = (a, b) => (a < b ? '<' : a > b ? '>' : '=');
  eq([(await du()).phase, await page.locator('.a9-go').textContent()], ['roll1', 'Kind 1 würfelt'], 'Kind 1 beginnt');
  if (full) await shotAll(page, 'duell_start');
  for (let r = 0; r < 6; r++) {
    await page.locator('.a9-go').click(); await page.locator('.a9-go').click();
    let st = await du();
    ok(st.phase === 'sign' && st.heights.every(x => x >= 1 && x <= 6) && await page.locator('.a9-signs .a9-sign').count() === 3, 'beide haben gewürfelt und gebaut: ' + st.heights.join(' und '));
    if (r === 0 && full) await shotAll(page, 'duell_zeichen');
    const want = sgn(st.heights[0], st.heights[1]);
    await signBtn(page, r === 1 ? (want === '<' ? '>' : '<') : want).click();
    st = await du();
    ok(r === 1 ? (await say()).startsWith('Schaut noch einmal:') : (await say()).startsWith('Richtig:'), 'Runde ' + (r + 1) + ': ' + await say());
    if (r < 5) await page.locator('.a9-go').click();
  }
  const end = await du();
  eq([end.phase, end.round, end.good, await page.locator('.a9-go').textContent(), await page.locator('.a9-score').textContent()], ['end', 6, 5, 'Neues Spiel', 'Richtig gesetzt: 5 von 6'], 'nach 6 Runden ist das Spiel aus');
  if (full) await shotAll(page, 'duell_ende');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('W-A9 Stufe 3: Bildmengen bis 6, Linien ziehen, Zeichen erst nach Freigabe');
  ctx = await newContext(browser); page = await newPage(ctx);
  const pic = (page, set, i) => page.locator(`.a9-pic[data-set="${set}"][data-i="${i}"]`);
  t = await seek(page, '?embed=1&profil=S&modus=mehr&stufe=3', x => x.kind === 'weniger' && x.solution !== 'gleich');
  d = t.data;
  eq([await page.locator('.a9-pic[data-set="0"]').count(), await page.locator('.a9-pic[data-set="1"]').count(), await page.locator('.a9-pic image').count()], [d.a, d.b, d.a + d.b], 'zwei Bildmengen, ein Gegenstand pro Bild');
  eq(await page.locator('.prompt').first().textContent(), 'Wo sind weniger?', 'Frage nach „weniger“');
  if (full) await shotAll(page, 's0_mehr');
  await choose(page, t, t.solution === 'A' ? 'B' : 'A');
  eq(await bubble(page), AGAIN, '„mehr“ statt „weniger“ gewählt → noch einmal');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig.') && (await bubble(page)).includes('weniger'), 'richtig: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=zuordnen&stufe=3', x => x.kind === 'rest' && Math.min(x.data.a, x.data.b) >= 3);
  d = t.data;
  const k = Math.min(d.a, d.b);
  await pic(page, 0, 0).click(); await pic(page, 1, 0).click();
  eq(await page.locator('.a9-lines line').count(), 1, 'oben und unten antippen → Linie');
  await pic(page, 0, 0).click();
  eq(await page.locator('.a9-lines line').count(), 0, 'verbundenes Bild antippen → Linie gelöst');
  const a0 = await pic(page, 0, 1).boundingBox(), b0 = await pic(page, 1, 1).boundingBox();
  await page.mouse.move(a0.x + a0.width / 2, a0.y + a0.height / 2); await page.mouse.down(); await page.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2, { steps: 5 }); await page.mouse.up();
  eq(await page.locator('.a9-lines line').count(), 1, 'Linie auch durch Ziehen');
  await done(page);
  eq(await bubble(page), AGAIN, 'noch nicht alle verbunden');
  for (let i = 0; i < k; i++) if (i !== 1) { await pic(page, 0, i).click(); await pic(page, 1, i).click(); }
  if (full) await shotAll(page, 's0_linien');
  await done(page);
  ok((await bubble(page)).includes(Math.abs(d.a - d.b) + ' ' + (d.a > d.b ? PLW(d.pa) : PLW(d.pb)) + ' bleiben übrig'), 'Lob nennt den Rest: ' + await bubble(page));
  eq(await page.locator('.a9-pic.is-alone').count(), Math.abs(d.a - d.b), 'übrig gebliebene Bilder sind markiert');
  // Modusfreigabe: Zeichen setzen bietet Stufe 3 erst an, wenn „Wer hat mehr?“ in Stufe 3 sicher ist
  ctx2 = await newContext(browser); const p2 = await newPage(ctx2);
  await p2.goto(URL0 + '?embed=1&profil=S');
  const levelsOf = async (p, title) => { await p.locator('.mode-tile', { hasText: title }).click(); if (await p.locator('.level-more').count()) await p.locator('.level-more').click(); return p.locator('.level-btn span').allTextContents(); };
  eq((await levelsOf(p2, 'Wer hat mehr?'))[0], 'bis 6 mit Bildern', '„Wer hat mehr?“ beginnt mit Stufe 3 (Bilder)');
  ok(!(await levelsOf(p2, 'Zeichen setzen')).includes('bis 6 mit Bildern'), 'Zeichen setzen: Stufe 3 noch gesperrt');
  await p2.evaluate(() => { const pd = LA.shell.session.pdata; for (let i = 0; i < 10; i++) LA.log.add(pd, { t: Math.floor(Date.now() / 1000) + i, app: 'a9', mode: 'mehr', level: 3, task: 'x' + i, ok: true, tries: 1, hint: 0 }); LA.shell.save(); LA.shell.showHome(); });
  ok((await levelsOf(p2, 'Zeichen setzen')).includes('bis 6 mit Bildern'), 'nach 10 sicheren Aufgaben ist Stufe 3 bei den Zeichen frei');
  await ctx2.close();
  t = await seek(page, '?embed=1&profil=S&modus=zeichen&stufe=3', x => x.solution !== '=');
  eq([await page.locator('.a9-pichelp .a9-pic[data-set="0"]').count(), await page.locator('.a9-pichelp .a9-pic[data-set="1"]').count()], [t.data.lv, t.data.rv], 'Link der Lehrkraft: Zeichen mit Bildern unter den Zahlen');
  if (full) await shotAll(page, 's0_zeichen');
  await signBtn(page, t.solution).click();
  ok((await bubble(page)).startsWith('Richtig.'), 'Zeichen richtig');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Zeichen setzen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await signBtn(page, t.solution === '<' ? '>' : '<').click();
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Mengen und Zahlen vergleichen'), 'Auswertung mit Kompetenz');
  await tab(page, 'Einstellungen');
  ok((await page.locator('.t-body').textContent()).includes('Krokodilmaul'), 'Einstellung „Krokodilmaul“ im Lehrkraftbereich');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('a9_vergleichen', run).catch(e => { console.error(e); process.exit(1); });
