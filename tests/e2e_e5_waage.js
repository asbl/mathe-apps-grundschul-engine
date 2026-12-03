/* E2E-Test für E5 Balkenwaage: node tests/e2e_e5_waage.js [--shots] [--webkit]
   Prüft Vergleichen (groß heißt nicht schwer), Ausgleichen, Gewicht bestimmen, g oder kg, Ergänzen zu 1 kg, Waagen-Rätsel,
   Forscheraufgaben, die Neigung der Waage und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'e5_waage.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.bl-wrap', '.bl-bar'], ['.bl-bar', '.bl-tools'], ['.bl-tools', '.e5-unit'], ['.e5-story', '.bl-wrap'], ['.e5-set', '.e5-nums'], ['.e5-cards', '.e5-go'], ['.e5-cards', '.e5-host']);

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
const bl = page => page.evaluate(() => LA.Balance.last.getValue());
const fmt = n => { const k = Math.floor(n / 1000), r = n % 1000; return k && r ? k + ' kg ' + r + ' g' : k ? k + ' kg' : r + ' g'; };
const put = (page, d, scope) => page.locator((scope || '') + ' .bl-piece', { hasText: new RegExp('^' + fmt(d) + '$') }).click();
const settled = page => page.waitForFunction(() => { const b = LA.Balance.last; return Math.abs(b.angle - b.target()) < 0.01; });

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, v;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Schwerer oder leichter?', 'Ins Gleichgewicht bringen', 'Gewicht bestimmen', 'g oder kg?', 'Ergänzen zu 1 kg', 'Waagen-Rätsel', 'Tonne, Kilogramm, Gramm'], 'Standard: 7 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Waagen-Fuchs'), 'Fuchs: Waagen-Fuchs');

  section('1 Schwerer oder leichter?');
  t = await seek(page, '?embed=1&profil=S&modus=schwerer&stufe=1', x => x.data.trap && x.data.q === 'schwerer');
  d = t.data; v = await bl(page);
  eq([await page.evaluate(() => LA.Balance.last.angle), await page.locator('.bl-hold').count(), v.balanced], [0, 1, false], 'Waage wird festgehalten: erst vorhersagen');
  if (full) await shotAll(page, 'schwerer');
  await choose(page, t, t.choices.find(c => c.value !== t.solution).value);
  eq([await errs(page), await bubble(page)], [['GROESSE_GEWICHT'], AGAIN], 'das große Ding gewählt → GROESSE_GEWICHT');
  await choose(page, t, t.choices.find(c => c.value !== t.solution).value);
  await settled(page);
  const ang = await page.evaluate(() => LA.Balance.last.angle);
  ok(await page.locator('.bl-hold').count() === 0 && (ang > 0) === (d.right === t.solution) && Math.abs(ang) > 1 && Math.abs(ang) <= 13, 'Hilfe 1 lässt die Waage los: die schwere Seite geht nach unten (' + ang.toFixed(1) + '°)');
  if (full) await shotAll(page, 'schwerer_hilfe');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig.') && (await bubble(page)).includes('schwerer als'), 'schwerer: ' + await bubble(page));
  await start(page, '?embed=1&profil=F&modus=schwerer&stufe=1&seed=2');
  t = await task(page);
  ok(await page.locator('.bl-hold').count() === 0 && (await page.evaluate(() => LA.Balance.last.angle)) !== 0, 'Förderprofil: Waage zeigt die Neigung sofort');

  section('2 Ins Gleichgewicht bringen · 3 Gewicht bestimmen');
  t = await seek(page, '?embed=1&profil=S&modus=gleichgewicht&stufe=1', x => x.data.few.length === 3);
  d = t.data;
  ok((await bl(page)).tilt < 0, 'das Paket zieht die linke Schale nach unten');
  if (full) await shotAll(page, 'gleichgewicht');
  await put(page, d.few[0]); await done(page);
  eq(await bubble(page), AGAIN, 'noch nicht im Gleichgewicht');
  await put(page, d.few[1]); await put(page, d.few[2]); await put(page, d.few[2]);
  ok((await bl(page)).tilt > 0, 'zu viel aufgelegt: rechte Schale unten');
  await page.locator('.bl-undo').click(); await settled(page);
  v = await bl(page);
  eq([v.balanced, v.tilt, v.right, v.count], [true, 0, d.t, 3], '„Zurück“ nimmt das letzte Stück weg: Gleichgewicht');
  if (full) await shotAll(page, 'gleichgewicht_fertig');
  await done(page);
  eq(await bubble(page), `Richtig. Die Waage ist im Gleichgewicht: ${fmt(d.t)}.`, 'ausgeglichen');
  t = await seek(page, '?embed=1&profil=S&modus=bestimmen&stufe=2', x => x.data.few.length >= 2);
  d = t.data;
  if (full) await shotAll(page, 'bestimmen');
  await type(page, d.w + 10); await type(page, d.w + 10); await type(page, d.w + 10);
  await page.waitForFunction(() => LA.Balance.last.getValue().balanced);
  eq((await bl(page)).pieces, d.few, 'Hilfe 2 legt die Gewichtsstücke auf');
  if (full) await shotAll(page, 'bestimmen_hilfe');
  t = await seek(page, '?embed=1&profil=S&modus=bestimmen&stufe=1', x => x.data.few.length >= 2);
  d = t.data;
  for (const x of d.few) await put(page, x);
  ok((await bl(page)).balanced, 'mit Gewichtsstücken ausgewogen');
  await type(page, d.w);
  ok((await bubble(page)).startsWith('Richtig.') && (await bubble(page)).endsWith('wiegt ' + fmt(d.w) + '.'), 'Gewicht bestimmt: ' + await bubble(page));
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('4 g oder kg? · 5 Ergänzen zu 1 kg');
  t = await seek(page, '?embed=1&profil=S&modus=einheit&stufe=2', x => x.data.kind === 'wahl');
  if (full) await shotAll(page, 'einheit');
  await choose(page, t, t.solution === 'g' ? 'kg' : 'g');
  eq(await bubble(page), AGAIN, 'falsche Einheit');
  await choose(page, t, t.solution);
  eq(await bubble(page), `Richtig. ${t.data.text} ${t.solution}.`, 'Einheit gewählt');
  t = await seek(page, '?embed=1&profil=S&modus=einheit&stufe=2', x => x.data.kind === 'kgg>g' && Number(x.data.from.split(' ')[2]) < 100);
  d = t.data;
  if (full) await shotAll(page, 'umwandeln');
  const p = d.from.split(' ');
  await type(page, Number(p[0] + p[2]));
  eq([await errs(page), await bubble(page)], [['UMWANDLUNG_NULLEN'], AGAIN], d.from + ' = ' + p[0] + p[2] + ' g → UMWANDLUNG_NULLEN');
  await type(page, t.solution);
  eq(await bubble(page), `Richtig. ${d.vars.way}.`, 'umgewandelt');
  t = await seek(page, '?embed=1&profil=S&modus=ergaenzen&stufe=2', x => x.data.x > 500 && x.data.x % 100 === 50);
  d = t.data; v = await bl(page);
  eq([v.left, v.right], [1000, d.x], 'links 1 kg, rechts das Paket');
  if (full) await shotAll(page, 'ergaenzen');
  await type(page, t.solution * 10);
  eq(await errs(page), ['UMWANDLUNG_NULLEN'], 'eine Null zu viel → UMWANDLUNG_NULLEN');
  for (const x of d.few) await put(page, x);
  ok((await bl(page)).balanced, 'mit Stücken ergänzt: Gleichgewicht');
  if (full) await shotAll(page, 'ergaenzen_gelegt');
  await type(page, t.solution);
  eq(await bubble(page), `Richtig. ${d.x} g + ${t.solution} g = 1000 g = 1 kg.`, 'zu 1 kg ergänzt');

  section('7 Waagen-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=2&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind); d = t.data;
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'alle') {
      const wrong = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find(i => !t.solution.includes(i));
      await page.locator('.e5-num').nth(wrong).click(); await done(page);
      eq(await bubble(page), AGAIN, 'alle: falsche Auswahl');
      await page.locator('.e5-num').nth(wrong).click();
      for (const i of t.solution) await page.locator('.e5-num').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'alle: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'wenig') {
      const small = d.few[d.few.length - 1], split = { 2: [1, 1], 5: [2, 2, 1], 10: [5, 5], 20: [10, 10], 50: [20, 20, 10], 100: [50, 50], 200: [100, 100], 500: [200, 200, 100], 1: null }[small];
      if (split) { for (const x of d.few.slice(0, -1).concat(split)) await put(page, x); ok((await bl(page)).balanced, 'wenig: im Gleichgewicht, aber mit zu vielen Stücken'); await done(page); eq(await bubble(page), AGAIN, 'wenig: zu viele Stücke gelten nicht'); await page.locator('.bl-clear').click(); }
      for (const x of d.few) await put(page, x);
      await done(page); ok((await bubble(page)).startsWith('Richtig. Weniger als ' + d.few.length), 'wenig: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'begruende') {
      ok((await bl(page)).tilt !== 0 && await page.locator('.e5-story').count() === 1, 'begruende: Waage zeigt die Neigung, Behauptung steht darüber');
      await choose(page, t, 'b'); eq([(await errs(page)).slice(-1), await bubble(page)], [['GROESSE_GEWICHT'], AGAIN], 'begruende: „große Dinge sind schwerer“ → GROESSE_GEWICHT');
      await choose(page, t, 'a'); ok((await bubble(page)).startsWith('Richtig begründet.'), 'begruende: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'vier') { await choose(page, t, t.choices.find(c => c.value !== t.solution).value); eq(await bubble(page), AGAIN, 'vier: falscher Satz'); await choose(page, t, t.solution); ok((await bubble(page)).startsWith('Richtig.'), 'vier: ' + await bubble(page)); await confirm(page); }
    else { ok((await bl(page)).balanced, 'gleichung: Waage im Gleichgewicht'); eq(await page.locator('.e5-story').textContent(), d.story, 'gleichung: Gleichung steht über der Waage'); await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), 'gleichung: ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['alle', 'begruende', 'gleichung', 'vier', 'wenig'], 'fünf Arten von Forscheraufgaben');

  section('6 Waagen-Rätsel (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=raetsel&stufe=2');
  const ra = () => page.evaluate(() => LA.app.raetsel), say = () => page.locator('.e5-free .prompt').textContent();
  let s = await ra();
  eq([s.phase, s.pool.length, await page.locator('.e5-card').count()], ['hide', 6, 6], 'sechs Gegenstände zur Wahl');
  await page.locator('.e5-go').click();
  eq(await say(), 'Tippe erst einen Gegenstand an.', 'ohne Wahl kein Auflegen');
  if (full) await shotAll(page, 'raetsel_wahl');
  await page.locator('.e5-card').nth(3).click(); await page.locator('.e5-go').click();
  s = await ra();
  eq([s.phase, s.secret, await page.locator('.e5-card.is-sel').count(), (await bl(page)).tilt < 0], ['guess', s.pool[3], 0, true], 'Gegenstand liegt verdeckt auf der Waage');
  ok(!(await page.locator('.bl-svg').textContent()).includes(await page.locator('.e5-card').nth(3).locator('b').textContent()), 'der Name steht nicht auf der Waage');
  if (full) await shotAll(page, 'raetsel');
  await page.locator('.e5-card').nth(0).click();
  eq(await say(), 'Das passt nicht. Wiege noch genauer.', 'falscher Tipp');
  await page.locator('.e5-card').nth(3).click();
  s = await ra();
  ok(s.phase === 'done' && s.tries === 2 && (await say()).startsWith('Gefunden!') && (await say()).endsWith('Versuche: 2.'), 'gefunden: ' + await say());
  await page.locator('.e5-go').click();
  eq((await ra()).phase, 'hide', 'Rollen tauschen: neue Runde');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Erweiterung 1.1 (W-E5): Tonne, Komma');
  const bub = async () => { await page.waitForFunction(() => { const b = document.querySelector('.bubble-text'); return b && b.textContent.trim(); }, null, { timeout: 4000 }).catch(() => {}); return bubble(page); };
  let tt = await seek(page, '?embed=1&profil=S&modus=tonne&stufe=3', x => x.kind === 'wahl3' && x.solution === 't');
  if (full) await shotAll(page, 'tonne');
  await choose(page, tt, 't');
  ok((await bub()).startsWith('Richtig'), 'Tonne gewählt: ' + await bub());
  tt = await seek(page, '?embed=1&profil=S&modus=tonne&stufe=3', x => x.kind === 'kgkomma' && x.data.traps.length > 0);
  await type(page, tt.data.traps[0]);
  eq(await errs(page), ['KOMMA_FALSCH'], 'Kommafehler (' + tt.data.vars.dec + ' kg)');
  await type(page, tt.solution);
  ok((await bub()).startsWith('Richtig.'), tt.data.vars.dec + ' kg = ' + tt.solution + ' g');
  tt = await seek(page, '?embed=1&profil=S&modus=tonne&stufe=3', x => x.kind === 'kg2t');
  await choose(page, tt, tt.solution);
  ok((await bub()).startsWith('Richtig.'), 'kg in t mit Komma');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Ergänzen zu 1 kg' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await type(page, 10000 - t.data.x);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Gramm und Kilogramm: Einheiten wählen, umwandeln, ergänzen'), 'Auswertung mit Kompetenz');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('e5_waage', run).catch(e => { console.error(e); process.exit(1); });
