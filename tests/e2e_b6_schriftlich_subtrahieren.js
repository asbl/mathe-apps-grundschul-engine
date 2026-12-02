/* E2E-Test für B6 Schriftliche Subtraktion: node tests/e2e_b6_schriftlich_subtrahieren.js [--shots] [--webkit]
   Prüft die Pflicht-Einstellung des Verfahrens beim ersten Start, beide Verfahren (Abziehen mit Wechselzeile, Ergänzen mit Übertrag unten),
   Material, begleitetes und freies Rechnen, Nullen, Probe, Fehlerdetektiv, Duell, Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'b6_schriftlich_subtrahieren.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.sc', '.b6-side'], ['.sc', '.b6-saybox'], ['.sc', '.b6-verdicts'], ['.b6-term', '.sc'], ['.b6-dtop', '.b6-boards']);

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
const A_WORDS = /(^|[^a-zäöü])wechs|entbünd|wegnehm|durchgestr|sollen weg/i, E_WORDS = /übertrag|ergänz|plus wie viel|erweiter|gebündelt/i;
const choose = (page, t, value) => page.locator('.choice', { hasText: t.choices.find(c => c.value === value).label }).first().click();
const val = page => page.evaluate(() => LA.Scheme.last.getValue());
const key = (page, d) => page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click();
/** Ergebnis ins Schema schreiben: Zelle für Zelle von rechts */
async function enter(page, text) { const ds = String(text).split('').reverse(); for (let i = 0; i < ds.length; i++) { await page.locator(`.sc-cell[data-id="res:${i}"]`).click(); await key(page, ds[i]); } }
const submit = page => page.locator('.np-ok').click();
const setMethod = (page, v) => page.evaluate(x => { LA.profiles.settings.app.verfahren = x; LA.profiles.save(); }, v);
const kidText = page => page.evaluate(() => document.getElementById('app').innerText);
const dig = (n, i) => Math.floor(n / 10 ** i) % 10;
const needs = (a, b, i) => a % 10 ** (i + 1) < b % 10 ** (i + 1);
const fKlein = (a, b) => Number(String(a).split('').map((_, i) => Math.abs(dig(a, i) - dig(b, i))).reverse().join(''));
const fVergessen = (a, b) => Number(String(a).split('').map((_, i) => (dig(a - b, i) + (i > 0 && needs(a, b, i - 1) ? 1 : 0)) % 10).reverse().join(''));

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, v;

  section('Pflicht-Einstellung beim ersten Start');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq([await page.locator('.mode-title').count(), await page.locator('.setup-open').count(), await page.locator('.bubble').first().textContent()], [0, 1, 'Diese App muss erst eingestellt werden. Bitte hole deine Lehrerin oder deinen Lehrer.'], 'ohne Verfahren gibt es keine Übungen, nur den Hinweis');
  if (full) await shotAll(page, 'setup');
  await page.goto(URL0 + '?embed=1&profil=S&modus=selbst&stufe=2');
  eq([await page.locator('.round').count(), await page.locator('.setup-open').count()], [0, 1], 'auch der direkte Start einer Übung führt zur Einstellung');
  await page.locator('.setup-open').click();
  await page.locator('.gate-input').fill('1'); await page.locator('.dialog .btn-primary').click();
  eq([await page.locator('.setup-option').count(), await page.locator('.setup-open').count()], [0, 1], 'falsche Antwort auf die Rechenfrage: keine Auswahl');
  await page.locator('.setup-open').click();
  await page.locator('.gate-input').fill(String(await page.evaluate(() => LA.shell.setupAnswer))); await page.locator('.dialog .btn-primary').click();
  await page.locator('.setup-option').first().waitFor();
  eq(await page.locator('.setup-option').allTextContents(), ['Abziehen mit Entbündeln (wechseln, durchstreichen)', 'Ergänzen mit Erweitern (Übertrag unten)'], 'nach der Rechenfrage: Wahl zwischen den beiden Verfahren');
  if (full) await shotAll(page, 'setup_wahl');
  await page.locator('.setup-option').first().click();
  eq([await page.evaluate(() => LA.profiles.settings.app.verfahren), await page.locator('.mode-title').allTextContents()], ['abziehen', ['Verstehen mit Material', 'Begleitet rechnen', 'Selbst rechnen', 'Nullen in der ersten Zahl', 'Probe mit Plus', 'Fehlerdetektiv', 'Differenz-Duell']], 'Abziehen gewählt: Übungen sind da');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Zahlenforscher') && await page.locator('.setup-open').count() === 0, 'Einstellung bleibt gespeichert; Fuchs: Zahlenforscher');

  /* ============================== Verfahren: Abziehen ============================== */
  section('Abziehen · 1 Verstehen mit Material');
  await start(page, '?embed=1&profil=S&modus=material&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq([d.m, await page.locator('.sc-row-ex').count(), await page.locator('.sc-row-carry').count(), await page.locator('.sc-sign', { hasText: '−' }).count()], ['a', 1, 0, 1], 'Schema mit Wechselzeile, ohne Übertragszeile');
  if (full) await shotAll(page, 'a_material');
  const labels = [];
  for (let i = 0; i < 30 && await page.locator('.b6-step').isVisible(); i++) { const l = await page.locator('.b6-step').textContent(); labels.push(l.replace(/^\d+ /, '')); if (l === 'Wechseln' && full) { await page.locator('.b6-step').click(); await shotAll(page, 'a_material_gewechselt'); continue; } await page.locator('.b6-step').click(); }
  ok(labels.includes('Wechseln') && labels.includes('wegnehmen') && labels.includes('Nächste Spalte'), 'Schritte: Wechseln, wegnehmen, nächste Spalte (' + [...new Set(labels)].join(' · ') + ')');
  v = await val(page);
  const sol = await page.evaluate(([a, b]) => LA.app.solState(a, b, 0, 'a'), [d.a, d.b]);
  eq([v.number, v.ex, await page.locator('.sc-num.is-struck').count()], [d.diff, sol.ex, sol.ex.filter(Boolean).length], 'Schema hat sich mitgefüllt: Ergebnis, Wechselzahlen, durchgestrichene Ziffern');
  ok(!E_WORDS.test(await kidText(page)), 'keine Wörter des anderen Verfahrens auf dem Bildschirm');
  if (full) await shotAll(page, 'a_material_fertig');
  await done(page);
  eq(await bubble(page), `Richtig. ${d.vars.term} = ${d.diff}.`, 'Material-Aufgabe abgeschlossen');

  section('Abziehen · 2 Begleitet rechnen');
  await start(page, '?embed=1&profil=S&modus=begleitet&stufe=2&seed=3');
  t = await task(page); d = t.data;
  await key(page, dig(d.diff, 0));
  const say0 = await page.evaluate(([a, b]) => LA.app.sayCol(a, b, 0, 'a'), [d.a, d.b]);
  eq([(await val(page)).res[0], await page.locator('.b6-say').textContent(), await page.locator('.b6-saybox .icon-btn, .b6-saybox button').count()], [String(dig(d.diff, 0)), say0, 1], 'nach der ersten Ziffer erscheint die Sprechweise der Spalte (mit Vorlese-Knopf)');
  // Wechselzeile: zwei Ziffern in einer Zelle, die Ziffer darunter wird durchgestrichen
  await page.locator('.sc-cell[data-id="ex:0"]').click(); await key(page, 1); await key(page, 3);
  eq([(await val(page)).ex[0], await page.locator('.sc-num.is-struck').count()], ['13', 1], 'Wechselzahl 13 in einer Zelle, Ziffer darunter durchgestrichen');
  if (full) await shotAll(page, 'a_begleitet');
  await enter(page, d.diff); await submit(page);
  eq(await bubble(page), `Richtig. ${d.vars.term} = ${d.diff}.`, 'begleitet gerechnet');

  section('Abziehen · 3 Selbst rechnen');
  await start(page, '?embed=1&profil=S&modus=selbst&stufe=3&seed=2');
  t = await task(page); d = t.data;
  await enter(page, String(fKlein(d.a, d.b)).padStart(3, '0')); await submit(page);
  eq([await errs(page), await bubble(page)], [['KLEIN_VON_GROSS'], AGAIN], 'unten minus oben → KLEIN_VON_GROSS');
  if (fVergessen(d.a, d.b) !== fKlein(d.a, d.b)) { await enter(page, String(fVergessen(d.a, d.b)).padStart(3, '0')); await submit(page); eq((await errs(page))[1], 'ENTBUENDELN_VERGESSEN', 'Ziffer links nicht vermindert → ENTBUENDELN_VERGESSEN'); ok(A_WORDS.test(await bubble(page)) && !E_WORDS.test(await bubble(page)), 'Hilfe 1 in der Sprache des Abziehens: ' + await bubble(page)); }
  else await submit(page);
  await submit(page);
  v = await val(page);
  eq([await bubble(page), v.number, v.ex.filter(Boolean).length >= 2, v.car.filter(Boolean).length], [t.hints[1], d.diff, true, 0], 'Hilfe 2 zeigt die Rechnung mit Wechselzeile');
  if (full) await shotAll(page, 'a_selbst_loesung');
  await start(page, '?embed=1&profil=S&modus=selbst&stufe=5&seed=2');
  t = await task(page); d = t.data;
  eq(await page.locator('.sc-comma', { hasText: ',' }).count() >= 2, true, 'Stufe 5: Komma steht untereinander');
  await enter(page, String(d.diff).padStart(3, '0'));
  if (full) await shotAll(page, 'a_komma');
  await submit(page);
  ok((await bubble(page)).startsWith('Richtig.') && (await bubble(page)).includes('€'), 'Geldbeträge: ' + await bubble(page));

  section('Abziehen · 4 Nullen in der ersten Zahl');
  t = await seek(page, '?embed=1&profil=S&modus=nullen&stufe=4', x => String(x.data.a).endsWith('00') && x.data.b % 10 > 0 && Math.floor(x.data.b / 10) % 10 > 0);
  d = t.data;
  const nullWrong = d.diff + 10;      // aus der 0 bei den Zehnern eine 10 statt einer 9 gemacht
  await enter(page, nullWrong); await submit(page);
  eq([await errs(page), await bubble(page)], [['NULL_PROBLEM'], AGAIN], 'an der Null verrechnet → NULL_PROBLEM');
  await submit(page); await submit(page);
  eq([(await val(page)).ex.slice(0, 3), (await val(page)).number], [['10', '9', String(Math.floor(d.a / 100) - 1)], d.diff], 'Lösung: aus den Nullen werden 9 und 10');
  if (full) await shotAll(page, 'a_nullen');

  section('Abziehen · 5 Probe mit Plus');
  t = await seek(page, '?embed=1&profil=S&modus=probe&stufe=2', x => !x.data.right);
  d = t.data;
  eq([await page.locator('.b6-term').textContent(), await page.locator('.sc-sign', { hasText: '+' }).count(), await page.locator('.b6-verdict').allTextContents()], [`${d.a} − ${d.b} = ${d.claim}`, 1, ['Die Rechnung stimmt.', 'Die Rechnung stimmt nicht.']], 'Behauptung, Plus-Schema und zwei Urteile');
  await enter(page, d.sum); await page.locator('.b6-verdict').first().click();
  if (full) await shotAll(page, 'probe');
  await submit(page);
  eq([await errs(page), await bubble(page)], [['PROBE_FALSCH'], AGAIN], 'Probe richtig gerechnet, aber falsch gedeutet → PROBE_FALSCH');
  await page.locator('.b6-verdict').nth(1).click(); await submit(page);
  eq(await bubble(page), `Richtig. ${d.claim} + ${d.b} = ${d.sum}, nicht ${d.a}: Die Rechnung stimmt nicht.`, 'Probe deckt den Fehler auf');

  section('Abziehen · 6 Fehlerdetektiv');
  t = await seek(page, '?embed=1&profil=S&modus=detektiv&stufe=4', x => x.data.kind === 'null');
  eq([t.choices.length, (await val(page)).number, await page.locator('.sc-row-ex').count()], [4, t.data.shown, 0], 'Stufe 4 beim Abziehen: vier Ursachen zur Wahl, fertige Rechnung ohne Hilfszeile');
  if (full) await shotAll(page, 'a_detektiv');
  await choose(page, t, 'stimmt');
  eq(await bubble(page), AGAIN, 'falsche Ursache');
  await choose(page, t, 'null');
  eq(await bubble(page), `Richtig erkannt. ${t.data.vars.term} = ${t.data.diff}.`, 'Ursache erkannt');
  t = await seek(page, '?embed=1&profil=S&modus=detektiv&stufe=2', x => x.data.kind === 'klein');
  await choose(page, t, 'stimmt'); await choose(page, t, 'stimmt'); await choose(page, t, 'stimmt');
  eq([await bubble(page), await page.locator('.sc-cell.is-again').count()], [t.hints[1], 1], 'Hilfe 2 markiert die falsche Spalte');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  /* ============================== Verfahren: Ergänzen ============================== */
  section('Verfahrenswechsel nur im Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.setup-open').click();
  await page.locator('.gate-input').fill(String(await page.evaluate(() => LA.shell.setupAnswer))); await page.locator('.dialog .btn-primary').click();
  await page.locator('.setup-option').first().click();
  ok(!/Verfahren|Ergänzen|Abziehen/.test(await kidText(page)), 'auf dem Startbildschirm der Kinder gibt es keine Verfahrenswahl');
  await openTeacher(page);
  await tab(page, 'Einstellungen');
  const sel = page.locator('select[aria-label="Verfahren der schriftlichen Subtraktion"]');
  eq(await sel.inputValue(), 'abziehen', 'Lehrkraftbereich zeigt das gewählte Verfahren');
  if (full) await shotAll(page, 'lehrkraft_verfahren');
  await sel.selectOption('ergaenzen');
  await closeTeacher(page);
  eq(await page.evaluate(() => LA.profiles.settings.app.verfahren), 'ergaenzen', 'Verfahren auf Ergänzen umgestellt');

  section('Ergänzen · 1 Verstehen mit Material');
  await start(page, '?embed=1&profil=S&modus=material&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq([d.m, await page.locator('.sc-row-ex').count(), await page.locator('.sc-row-carry').count()], ['e', 0, 1], 'Schema mit Übertragszeile unten, ohne Wechselzeile');
  if (full) await shotAll(page, 'e_material');
  const labelsE = [];
  for (let i = 0; i < 30 && await page.locator('.b6-step').isVisible(); i++) { labelsE.push(await page.locator('.b6-step').textContent()); await page.locator('.b6-step').click(); if (full && labelsE.length === 1) await shotAll(page, 'e_material_ergaenzt'); }
  eq([...new Set(labelsE)].sort(), ['Ergänzen', 'Nächste Spalte'], 'Schritte: Ergänzen, nächste Spalte');
  v = await val(page);
  const solE = await page.evaluate(([a, b]) => LA.app.solState(a, b, 0, 'e'), [d.a, d.b]);
  eq([v.number, v.car, v.ex.filter(Boolean).length], [d.diff, solE.car, 0], 'Schema hat sich mitgefüllt: Ergebnis und Übertrag unten');
  ok(!A_WORDS.test(await kidText(page)), 'keine Wörter des anderen Verfahrens auf dem Bildschirm');
  if (full) await shotAll(page, 'e_material_fertig');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Material-Aufgabe abgeschlossen');

  section('Ergänzen · 2 Begleitet · 3 Selbst rechnen');
  await start(page, '?embed=1&profil=S&modus=begleitet&stufe=2&seed=3');
  t = await task(page); d = t.data;
  await key(page, dig(d.diff, 0));
  const sayE = await page.evaluate(([a, b]) => LA.app.sayCol(a, b, 0, 'e'), [d.a, d.b]);
  ok(await page.locator('.b6-say').textContent() === sayE && /plus wie viel gleich/.test(sayE), 'Sprechweise des Ergänzens: ' + sayE);
  // Übertrag: nur eine Ziffer je Zelle
  await page.locator('.sc-cell[data-id="car:1"]').click(); await key(page, 1);
  eq((await val(page)).car[1], '1', 'Übertrag unten eingetragen');
  if (full) await shotAll(page, 'e_begleitet');
  await enter(page, d.diff); await submit(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'begleitet gerechnet');
  await start(page, '?embed=1&profil=S&modus=selbst&stufe=3&seed=2');
  t = await task(page); d = t.data;
  if (fVergessen(d.a, d.b) !== fKlein(d.a, d.b)) { await enter(page, String(fVergessen(d.a, d.b)).padStart(3, '0')); await submit(page); eq([await errs(page), await bubble(page)], [['UEBERTRAG_VERGESSEN'], AGAIN], 'Übertrag nicht mitgerechnet → UEBERTRAG_VERGESSEN'); }
  else await submit(page);
  await submit(page);
  ok(E_WORDS.test(await bubble(page)) && !A_WORDS.test(await bubble(page)), 'Hilfe 1 in der Sprache des Ergänzens: ' + await bubble(page));
  await submit(page);
  v = await val(page);
  eq([v.number, v.car.filter(Boolean).length >= 2, v.ex.filter(Boolean).length], [d.diff, true, 0], 'Hilfe 2 zeigt die Rechnung mit Überträgen unten');
  if (full) await shotAll(page, 'e_selbst_loesung');
  t = await seek(page, '?embed=1&profil=S&modus=detektiv&stufe=4', x => x.data.kind === 'vergessen');
  eq([t.choices.map(c => c.value), t.choices.find(c => c.value === 'vergessen').label], [['klein', 'vergessen', 'stimmt'], 'Ein Übertrag wurde nicht mitgerechnet.'], 'Fehlerdetektiv beim Ergänzen: eigene Ursachen');
  await choose(page, t, 'vergessen');
  ok((await bubble(page)).startsWith('Richtig erkannt.'), 'Ursache erkannt');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('8 Zahlenforscher');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'finde') {
      const wrong = [0, 1, 2, 3, 4, 5].find(i => !t.solution.includes(i));
      await page.locator('.b6-card').nth(wrong).click(); await done(page);
      eq(await bubble(page), AGAIN, 'finde: falsche Auswahl');
      await page.locator('.b6-card').nth(wrong).click();
      for (const i of t.solution) await page.locator('.b6-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'finde: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await choose(page, t, 'b');
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await choose(page, t, 'a');
      ok((await bubble(page)).startsWith('Richtig begründet.'), 'warum: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['finde', 'groesste', 'kaprekar', 'spiegel', 'warum'], 'fünf Arten von Forscheraufgaben');

  section('7 Differenz-Duell (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=duell&stufe=3');
  const du = () => page.evaluate(() => LA.app.duell);
  if (full) await shotAll(page, 'duell_start');
  for (let i = 0; i < 12; i++) { await page.locator('.b6-draw').click(); const s = await du(); ok(s.digit >= 0 && s.digit <= 9, 'Ziffer gezogen'); await page.locator('.b6-board').nth(s.turn).locator('.b6-zcell:not([disabled])').first().click(); if (i === 5 && full) await shotAll(page, 'duell_mitte'); }
  const end = await du();
  const numOf = (c, r) => c[3 * r] * 100 + c[3 * r + 1] * 10 + c[3 * r + 2];
  eq([end.over, end.diffs], [true, end.cells.map(c => Math.abs(numOf(c, 0) - numOf(c, 1)))], 'nach 12 Ziffern: Unterschiede werden berechnet');
  ok(/gewinnt|Unentschieden/.test(await page.locator('.b6-dtop .prompt').textContent()) && await page.locator('.b6-zsum').first().textContent() === 'Unterschied: ' + end.diffs[0], 'Ergebnis: ' + await page.locator('.b6-dtop .prompt').textContent());
  if (full) await shotAll(page, 'duell_ende');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('W-B6: bis 10 000 und 1 000 000, Probe');
  { const p2 = page;
    const st = async q => { await p2.goto(URL0 + q); if (await p2.locator('.stage.is-example').count()) await p2.locator('.bubble-actions .btn').click(); };
    const tk = () => p2.evaluate(() => ({ sol: LA.shell.task.solution, d: JSON.parse(JSON.stringify(LA.shell.task.data)) }));
    await st('?embed=1&profil=S&modus=selbst&stufe=7&seed=3');
    let x = await tk();
    ok(x.d.a >= 100050 && await p2.locator('.sc-cell').count() > 0, 'Stufe 7: sechsstellige Zahlen im Schema (' + x.d.a + ' − ' + x.d.b + ')');
    if (full) await shotAll(p2, 'gross_selbst');
    await p2.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task)));
    ok((await p2.locator('.bubble-text').textContent()).includes('\u202F'), 'Lob mit großer Zahl nach Q1');
    await st('?embed=1&profil=S&modus=probe&stufe=6&seed=5');
    x = await tk();
    ok(x.d.a >= 2005 && x.d.a <= 9999, 'Probe bis 10 000');
    eq(p2.errors, [], 'keine Fehler in der Konsole'); }

  section('Ganze Runde, Lehrkraftbereich');
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Selbst rechnen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await enter(page, String(t.data.diff + 1).padStart(String(t.data.a).length, '0')); await submit(page);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Schriftlich subtrahieren'), 'Auswertung mit Kompetenz');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('b6_schriftlich_subtrahieren', run).catch(e => { console.error(e); process.exit(1); });
