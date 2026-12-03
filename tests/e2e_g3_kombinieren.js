/* E2E-Test für G3 Kombinier-Werkstatt: node tests/e2e_g3_kombinieren.js [--shots] [--webkit]
   Prüft Finde alle (Sammlung, Doppelte „Hast du schon.“, Tabelle und Baum), Ordnen und Ergänzen, Anzahl bestimmen,
   Waffel oder Becher (Reihenfolge), Partnerspiel, Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'g3_kombinieren.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.g3-story', '.cb'], ['.cb-bench', '.cb-coll'], ['.cb-coll', '.cb-tools'], ['.cb-tools', '.cb-table'], ['.cb-tools', '.cb-tree'], ['.g3-story', '.g3-items'], ['.g3-have', '.g3-cards'], ['.g3-score', '.g3-host']);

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
const val = page => page.evaluate(() => LA.Combi.last.getValue());
const msg = page => page.locator('.cb-msg').textContent();
const allOf = (page, spec) => page.evaluate(sp => LA.Combi.all(sp), spec);
/** eine Zusammenstellung über die Auswahlknöpfe legen */
const put = async (page, spec, combo) => { for (let p = 0; p < combo.length; p++) await page.locator(`.cb-opt[data-o="${spec.type === 'produkt' ? p + ':' : ''}${combo[p]}"]`).click(); };
const keyOf = (spec, c) => (spec.type === 'folge' && spec.ordered === false ? c.slice().sort((a, b) => spec.items.findIndex(o => o.id === a) - spec.items.findIndex(o => o.id === b)) : c).join('-');

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, sp, all, v;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Finde alle', 'Ordne und ergänze', 'Wie viele sind es?', 'Waffel oder Becher?', 'Wer findet mehr?', 'Große Anzahlen'], 'Standard: 6 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Kombinier-Fuchs'), 'Fuchs: Kombinier-Fuchs');

  section('1 Finde alle: Sammlung, Doppelte, Tabelle');
  t = await seek(page, '?embed=1&profil=S&modus=finde&stufe=2', x => x.data.spec.recipe.join() === 'kleidung,3,3');
  d = t.data; sp = d.spec; all = await allOf(page, sp);
  eq([all.length, await page.locator('.cb-opt').count(), (await val(page)).count, await page.locator('.cb-count').textContent()], [9, 6, 0, 'Gefunden: 0'], 'drei T-Shirts, drei Hosen, leere Sammlung');
  if (full) await shotAll(page, 'finde');
  await page.locator(`.cb-opt[data-o="0:${all[0][0]}"]`).click();
  eq([(await val(page)).count, await page.locator('.cb-place.is-empty').count()], [0, 1], 'nur ein Teil gewählt: noch nichts in der Sammlung');
  await page.locator(`.cb-opt[data-o="1:${all[0][1]}"]`).click();
  eq([(await val(page)).found, await msg(page), await page.locator('.cb-strip .cb-mini').count(), await page.locator('.cb-place.is-empty').count()], [[all[0].join('-')], 'Neu!', 1, 2], 'vollständig: wandert in die Sammlung, der Bauplatz ist wieder leer');
  await put(page, sp, all[0]);
  eq([(await val(page)).count, await msg(page), await page.locator('.cb-mini.is-flash').count()], [1, 'Hast du schon.', 1], 'dieselbe noch einmal: „Hast du schon.“, die vorhandene blinkt');
  for (const c of all.slice(1, 6)) await put(page, sp, c);
  await page.locator('.cb-tool[data-tool="tabelle"]').click();
  eq([await page.locator('.cb-table td.is-found').count(), await page.locator('.cb-table td.is-open').count()], [6, 3], 'Tabelle zeigt sechs gefundene und drei offene Felder');
  if (full) await shotAll(page, 'finde_tabelle');
  await done(page);
  eq(await bubble(page), AGAIN, 'noch nicht alle gefunden');
  await page.locator('.cb-tool[data-tool="baum"]').click();
  eq([await page.locator('.cb-branch').count(), await page.locator('.cb-branch').nth(0).locator('.cb-leaves .cb-mini').count()], [3, 3], 'Baum: ein Ast je T-Shirt');
  if (full) await shotAll(page, 'finde_baum');
  for (const c of all.slice(6)) await put(page, sp, c);
  await done(page);
  eq(await bubble(page), 'Richtig. Du hast alle 9 Möglichkeiten gefunden.', 'alle gefunden');
  t = await seek(page, '?embed=1&profil=S&modus=finde&stufe=2', x => x.data.spec.recipe.join() === 'zahl,3,3');
  d = t.data; sp = d.spec; all = await allOf(page, sp);
  await page.locator(`.cb-opt[data-o="${all[0][0]}"]`).click();
  ok(await page.locator(`.cb-opt[data-o="${all[0][0]}"]`).isDisabled(), 'Ziffernkarte gibt es nur einmal: nach dem Legen gesperrt');
  await page.locator('.cb-clear').click();
  for (const c of all) await put(page, sp, c);
  eq([(await val(page)).count, await page.locator('.cb-strip .cb-num').allTextContents()], [6, all.map(c => c.join(''))], 'sechs Zahlen aus drei Ziffernkarten');
  if (full) await shotAll(page, 'finde_zahlen');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Zahlen gefunden');
  await start(page, '?embed=1&profil=F&modus=finde&stufe=1&seed=3');
  t = await task(page);
  await done(page); await done(page);
  ok(await page.locator('.cb-table, .cb-tree').count() === 1, 'Hilfe 1 blendet die Ordnungshilfe ein');
  await done(page);
  await page.waitForFunction(n => LA.Combi.last.getValue().count === n, t.data.n);
  ok(true, 'Hilfe 2 legt die fehlenden Möglichkeiten dazu');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Ordne und ergänze · 3 Wie viele sind es?');
  t = await seek(page, '?embed=1&profil=S&modus=ordne&stufe=2', x => x.data.spec.recipe[0] === 'kleidung');
  d = t.data; sp = d.spec;
  eq([await page.locator('.cb-mini.is-fixed').count(), await page.locator('.cb-table td.is-open').count(), await page.locator('.cb-tools').count()], [d.n - 2, 2, 0], 'Tabelle mit zwei Lücken; vorhandene Möglichkeiten liegen fest');
  if (full) await shotAll(page, 'ordne');
  await put(page, sp, d.fixed[0]);
  eq([await msg(page), (await val(page)).count], ['Hast du schon.', d.n - 2], 'eine vorhandene ist kein Fund');
  await put(page, sp, d.missing[0]); await done(page);
  eq(await bubble(page), AGAIN, 'eine Lücke bleibt');
  await put(page, sp, d.missing[1]);
  if (full) await shotAll(page, 'ordne_fertig');
  await done(page);
  eq(await bubble(page), `Richtig. Jetzt sind alle ${d.n} Möglichkeiten da.`, 'Lücken ergänzt');
  t = await seek(page, '?embed=1&profil=S&modus=wieviele&stufe=2', x => x.data.spec.type === 'produkt' && x.data.sumTrap !== x.solution);
  d = t.data;
  eq([await page.locator('.g3-row').count(), await page.locator('.g3-story').textContent()], [2, d.story], 'Teile sind zu sehen, aber nichts wird gelegt');
  if (full) await shotAll(page, 'wieviele');
  await type(page, d.sumTrap);
  eq([await errs(page), await bubble(page)], [['SUMME_STATT_PRODUKT'], AGAIN], 'zusammengezählt statt kombiniert → SUMME_STATT_PRODUKT');
  await type(page, t.solution);
  eq(await bubble(page), `Richtig. ${d.vars.calc} = ${t.solution} Möglichkeiten.`, 'Anzahl bestimmt');
  t = await seek(page, '?embed=1&profil=S&modus=wieviele&stufe=3', x => x.data.spec.look === 'becher');
  d = t.data;
  if (full) await shotAll(page, 'wieviele_becher');
  await type(page, d.other);
  eq(await errs(page), ['REIHENFOLGE'], 'im Becher wie in der Waffel gezählt → REIHENFOLGE');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Becher: ' + await bubble(page));

  section('4 Waffel oder Becher?');
  t = await seek(page, '?embed=1&profil=S&modus=reihenfolge&stufe=3', x => x.data.kind === 'gleich' && x.data.look === 'becher');
  if (full) await shotAll(page, 'reihenfolge_gleich');
  await choose(page, t, 'verschieden');
  eq([await errs(page), await bubble(page)], [['REIHENFOLGE'], AGAIN], 'Becher als zwei verschiedene Eis gesehen → REIHENFOLGE');
  await choose(page, t, 'gleich');
  eq(await bubble(page), 'Richtig. Im Becher ist die Reihenfolge egal.', 'Becher: dasselbe Eis');
  t = await seek(page, '?embed=1&profil=S&modus=reihenfolge&stufe=3', x => x.data.kind === 'bauen' && x.data.look === 'becher');
  d = t.data; sp = d.spec; all = await allOf(page, sp);
  await put(page, sp, all[0]);
  await put(page, sp, all[0].slice().reverse());
  eq([(await val(page)).count, await msg(page)], [1, 'Hast du schon. Hier ist die Reihenfolge egal.'], 'Becher: umgekehrte Reihenfolge gilt als doppelt');
  if (full) await shotAll(page, 'reihenfolge_becher');
  for (const c of all.slice(1)) await put(page, sp, c.slice().reverse());
  eq((await val(page)).found, all.map(c => keyOf(sp, c)).sort(), 'umgekehrt gelegt, in fester Schreibweise gesammelt');
  await done(page);
  eq(await bubble(page), `Richtig. Du hast alle ${all.length} Möglichkeiten gefunden.`, 'Becher: ' + all.length + ' Möglichkeiten');
  t = await seek(page, '?embed=1&profil=S&modus=reihenfolge&stufe=3', x => x.data.kind === 'bauen' && x.data.look === 'waffel');
  d = t.data; sp = d.spec; all = await allOf(page, sp);
  await put(page, sp, all[0]); await put(page, sp, all[0].slice().reverse());
  eq([(await val(page)).count, await msg(page)], [2, 'Neu!'], 'Waffel: umgekehrte Reihenfolge ist eine neue Möglichkeit');
  for (const c of all) await put(page, sp, c);
  await done(page);
  ok((await bubble(page)).includes(`alle ${all.length} `) && all.length === 6, 'Waffel: doppelt so viele wie im Becher');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('6 Kombinier-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind); d = t.data;
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'fehlend') {
      const wrong = [0, 1, 2, 3, 4, 5].find(i => !t.solution.includes(i));
      await page.locator('.g3-card').nth(wrong).click(); await done(page); eq(await bubble(page), AGAIN, 'fehlend: eine vorhandene Karte gewählt');
      await page.locator('.g3-card').nth(wrong).click();
      for (const i of t.solution) await page.locator('.g3-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig. Es fehlten:'), 'fehlend: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'neu') {
      await choose(page, t, 'b'); eq([(await errs(page)).slice(-1), await bubble(page)], [['SUMME_STATT_PRODUKT'], AGAIN], 'neu: „nur 1 mehr“ → SUMME_STATT_PRODUKT');
      await choose(page, t, 'a'); ok((await bubble(page)).startsWith('Richtig begründet.'), 'neu: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'tuerme' && d.other !== t.solution) { await type(page, d.other); eq((await errs(page)).slice(-1), ['REIHENFOLGE'], 'tuerme: Reihenfolge nicht beachtet → REIHENFOLGE'); await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), 'tuerme: ' + await bubble(page)); await confirm(page); }
    else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['fehlend', 'neu', 'neuzahl', 'rueck', 'tuerme'], 'fünf Arten von Forscheraufgaben');

  section('5 Wer findet mehr? (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=duell&stufe=2&seed=4');
  const du = () => page.evaluate(() => LA.app.duell), say = () => page.locator('.g3-free .prompt').textContent();
  let s = await du();
  eq([s.turn, s.score, s.found, await say()], [0, [0, 0], 0, 'Kind 1 ist dran: Finde eine neue Möglichkeit.'], 'Kind 1 beginnt');
  sp = await page.evaluate(() => LA.Combi.last.spec); all = await allOf(page, sp);
  eq(all.length, s.total, 'Anzahl aller Möglichkeiten (' + s.total + ') ist bekannt, wird aber nicht gezeigt');
  await put(page, sp, all[0]);
  eq([(await du()).score, (await du()).turn, await say()], [[1, 0], 1, 'Neu! Ein Punkt für Kind 1. Kind 2 ist dran: Finde eine neue Möglichkeit.'], 'neuer Fund: Punkt, dann ist Kind 2 dran');
  await put(page, sp, all[0]);
  eq([(await du()).score, (await du()).turn, await say()], [[1, 0], 0, 'Hast du schon. Kein Punkt. Kind 1 ist dran: Finde eine neue Möglichkeit.'], 'Doppelte: kein Punkt, der Zug ist vorbei');
  if (full) await shotAll(page, 'duell');
  for (const c of all.slice(1)) await put(page, sp, c);
  s = await du();
  ok(s.over && s.found === s.total && s.score[0] + s.score[1] === s.total && (await say()).startsWith(`Alle ${s.total} Möglichkeiten sind gefunden.`), 'Spielende: ' + await say());
  if (full) await shotAll(page, 'duell_ende');
  await page.locator('.g3-again').click();
  eq([(await du()).found, (await du()).over], [0, false], 'neue Aufgabe');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  section('Erweiterung 1.1 (W-G3): große Anzahlen');
  const bub = async () => { await page.waitForFunction(() => { const b = document.querySelector('.bubble-text'); return b && b.textContent.trim(); }, null, { timeout: 4000 }).catch(() => {}); return bubble(page); };
  let tz = await seek(page, '?embed=1&profil=S&modus=grosszahl&stufe=4', x => x.kind === 'produkt3' && x.solution <= 36);
  await type(page, tz.data.wrong.sum);
  eq(await errs(page), ['SUMME_STATT_PRODUKT'], 'addiert statt multipliziert');
  await type(page, tz.data.wrong.two);
  eq((await errs(page))[1], 'EBENE_VERGESSEN', 'eine Ebene vergessen');
  await type(page, 1);
  ok(await page.locator('.g3-tree').count() === 1, 'Hilfe: Baum mit drei Ebenen');
  if (full) await shotAll(page, 'baum');
  tz = await seek(page, '?embed=1&profil=S&modus=grosszahl&stufe=4', x => x.kind === 'hand');
  await type(page, tz.data.other);
  eq(await errs(page), ['REIHENFOLGE'], 'Händeschütteln: Reihenfolge doppelt gezählt');
  await type(page, tz.solution);
  ok((await bub()).startsWith('Richtig'), 'Händeschütteln ' + tz.solution);
  tz = await seek(page, '?embed=1&profil=S&modus=grosszahl&stufe=4', x => x.kind === 'codeO');
  await type(page, tz.data.other);
  eq(await errs(page), ['WIEDERHOLUNG'], 'mit statt ohne Wiederholung');
  await type(page, tz.solution);
  ok((await bub()).startsWith('Richtig'), 'Codes ohne Wiederholung: ' + tz.solution);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Wie viele sind es?' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await type(page, t.solution + 1);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Anzahl der Möglichkeiten bestimmen und begründen'), 'Auswertung mit Kompetenz');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('g3_kombinieren', run).catch(e => { console.error(e); process.exit(1); });
