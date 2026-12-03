/* E2E-Test für E6 Sachaufgaben-Werkstatt: node tests/e2e_e6_sachaufgaben.js [--shots] [--webkit]
   Prüft Aufgabe zuordnen (mit Bild), wichtige Zahlen markieren, Frage wählen, Frage–Rechnung–Antwort mit Einheit, Infotafel,
   zwei Schritte, Skizze, Kapitänsaufgaben, Geschichte erfinden, Schätz-Forscher, Lehrkraftbereich und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'e6_sachaufgaben.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.e6-story', '.e6-answer'], ['.e6-answer', '.e6-units'], ['.e6-story', '.e6-cards'], ['.e6-table', '.e6-story'], ['.e6-story', '.e6-pic'], ['.e6-term', '.e6-brickrow']);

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
const answerNum = async (page, n) => { await page.locator('.e6-slot .slot').click(); await keys(page, n); await page.locator('.np-ok').click(); };

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, s;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Bild – Text – Aufgabe', 'Was ist wichtig?', 'Welche Frage passt?', 'Frage – Rechnung – Antwort', 'Zwei Rechenschritte', 'Skizze hilft', 'Kapitänsaufgaben', 'Rechengeschichte erfinden', 'Sachaufgaben bis 1 000 000', 'Mit Tabellen rechnen', 'Rückwärts rechnen'], 'Standard: 11 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Schätz-Forscher'), 'Fuchs: Schätz-Forscher');
  eq(await page.evaluate(() => LA.app.DB.length), 120, 'Abnahme: 120 Sachsituationen in der Datenbank');

  section('1 Bild – Text – Aufgabe');
  await start(page, '?embed=1&profil=S&modus=zuordnen&stufe=1&seed=2');
  t = await task(page); s = t.data.s;
  eq([await page.locator('.e6-text').textContent(), await page.locator('.e6-q').textContent(), await page.locator('.e6-pic').count()], [s.text, s.q, 1], 'Geschichte mit Frage und Bild');
  if (full) await shotAll(page, 'zuordnen');
  await choose(page, t, 'b');
  eq(await bubble(page), AGAIN, 'falsche Rechenart');
  await choose(page, t, 'a');
  eq(await bubble(page), `Richtig. Zur Geschichte passt ${s.term}.`, 'passende Aufgabe');
  t = await seek(page, '?embed=1&profil=S&modus=zuordnen&stufe=2', x => x.data.s.type === 'W');
  if (full) await shotAll(page, 'zuordnen_signalwort');
  await choose(page, t, 'b');
  eq(await errs(page), ['SCHLUESSELWORT'], '„weniger“ im Text, trotzdem Plus: Minus gewählt → SCHLUESSELWORT');
  await choose(page, t, 'a');
  ok((await bubble(page)).startsWith('Richtig.'), 'Plusaufgabe trotz „weniger“');

  section('2 Was ist wichtig?');
  await start(page, '?embed=1&profil=S&modus=wichtig&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.e6-num').count(), await page.locator('.e6-num').allTextContents()], [d.tokens.length, d.tokens.map(String)], 'Zahlen im Text sind antippbar');
  if (full) await shotAll(page, 'wichtig');
  for (let i = 0; i < d.tokens.length; i++) await page.locator('.e6-num').nth(i).click();
  await done(page);
  eq([await errs(page), await bubble(page)], [['ALLE_ZAHLEN'], AGAIN], 'alle Zahlen markiert → ALLE_ZAHLEN');
  const noiseI = d.tokens.findIndex((_, i) => !t.solution.includes(i));
  await page.locator('.e6-num').nth(noiseI).click();
  if (full) await shotAll(page, 'wichtig_markiert');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig. Wichtig sind') && (await bubble(page)).endsWith(`Die ${d.tokens[noiseI]} brauchst du nicht.`), 'überflüssige Zahl erkannt: ' + await bubble(page));

  section('3 Welche Frage passt?');
  await start(page, '?embed=1&profil=S&modus=frage&stufe=2&seed=3');
  t = await task(page); s = t.data.s;
  eq([await page.locator('.e6-q').count(), await page.locator('.choice').count()], [0, 3], 'Geschichte ohne Frage, drei Fragen zur Wahl');
  if (full) await shotAll(page, 'frage');
  await choose(page, t, 'b');
  eq(await bubble(page), AGAIN, 'Frage, die man nicht ausrechnen kann');
  await choose(page, t, 'a');
  eq(await bubble(page), `Richtig. Diese Frage kannst du ausrechnen: ${s.term} = ${s.r}.`, 'passende Frage');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('4 Frage – Rechnung – Antwort');
  t = await seek(page, '?embed=1&profil=S&modus=fra&stufe=5', x => x.data.s.x == null && !x.data.s.step && x.data.s.key == null);
  s = t.data.s;
  eq([await page.locator('.e6-unit').count(), await page.locator('.e6-slot .slot').count(), await page.locator('.e6-unitspot').textContent()], [3, 1, '…'], 'Antwortsatz mit Lücke, drei Einheiten zur Wahl');
  if (full) await shotAll(page, 'fra');
  await answerNum(page, s.r);
  eq([await errs(page), await bubble(page)], [['EINHEIT_FEHLT'], AGAIN], 'Zahl richtig, Einheit nicht gewählt → EINHEIT_FEHLT');
  await page.locator('.e6-unit', { hasText: new RegExp('^' + s.unit + '$') }).click();
  eq((await page.locator('.e6-unitspot').textContent()).trim(), s.unit, 'gewählte Einheit steht im Antwortsatz');
  if (full) await shotAll(page, 'fra_einheit');
  await page.locator('.np-ok').click();
  ok((await bubble(page)).startsWith(`Richtig. ${s.term} = ${s.r}.`) && (await bubble(page)).includes(s.ans.replace('___', String(s.r))), 'Rechnung und Antwortsatz: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=fra&stufe=2', x => x.data.s.type === 'U');
  s = t.data.s;
  if (s.unit) await page.locator('.e6-unit', { hasText: new RegExp('^' + s.unit + '$') }).click();
  await answerNum(page, s.key);
  eq(await errs(page), ['SCHLUESSELWORT'], '„mehr“ im Text, trotzdem Minus: addiert → SCHLUESSELWORT');
  await answerNum(page, s.key);
  eq(await bubble(page), t.hints[0], 'Hilfe 1 weist auf das Signalwort hin');
  await answerNum(page, s.key);
  eq([await bubble(page), await page.locator('.e6-slot .slot').textContent()], [t.hints[1], String(s.r)], 'Hilfe 2 zeigt Rechnung und Antwort und füllt die Lücke');
  t = await seek(page, '?embed=1&profil=S&modus=fra&stufe=3', x => x.data.s.type === 'Z');
  s = t.data.s;
  if (s.unit) await page.locator('.e6-unit', { hasText: new RegExp('^' + s.unit + '$') }).click();
  await answerNum(page, s.step.r1);
  eq(await errs(page), ['ANTWORT_FEHLT'], 'nur das Zwischenergebnis → ANTWORT_FEHLT');
  await answerNum(page, s.r);
  ok((await bubble(page)).startsWith('Richtig.'), 'zwei Schritte gelöst');
  await start(page, '?embed=1&profil=S&modus=fra&stufe=4&seed=2');
  t = await task(page); s = t.data.s;
  eq([await page.locator('.e6-table tr').count(), (await page.locator('.e6-price').allTextContents()).every(x => /^\d+ €$/.test(x))], [4, true], 'Stufe 4: Infotafel mit Preisliste');
  if (full) await shotAll(page, 'fra_infotafel');
  await page.locator('.e6-unit', { hasText: /^€$/ }).click();
  await answerNum(page, s.r);
  ok((await bubble(page)).startsWith('Richtig.'), 'Infotafel gelöst: ' + await bubble(page));
  await start(page, '?embed=1&profil=S&modus=fra&stufe=1&seed=3');
  eq(await page.locator('.e6-unit').count(), 0, 'Stufe 1: ohne Einheitenwahl');
  if (full) await shotAll(page, 'fra_stufe1');

  section('5 Zwei Rechenschritte');
  t = await seek(page, '?embed=1&profil=S&modus=zwei&stufe=3', x => x.kind === 'zuerst');
  s = t.data.s;
  if (full) await shotAll(page, 'zwei');
  await choose(page, t, 'b');
  eq(await bubble(page), AGAIN, 'falscher erster Schritt');
  await choose(page, t, 'a');
  eq(await bubble(page), `Richtig. Zuerst ${s.step.t1} = ${s.step.r1}, danach ${s.term} = ${s.r}.`, 'erst malnehmen');
  t = await seek(page, '?embed=1&profil=S&modus=zwei&stufe=3', x => x.kind === 'rechne');
  await type(page, t.data.s.step.r1);
  eq(await errs(page), ['ANTWORT_FEHLT'], 'Zwischenergebnis genannt → ANTWORT_FEHLT');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'in zwei Schritten gerechnet');

  section('6 Skizze hilft');
  await start(page, '?embed=1&profil=S&modus=skizze&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq(await page.locator('.e6-skcard').count(), 3, 'drei Streifenbilder');
  if (full) await shotAll(page, 'skizze');
  const wrongK = d.order.findIndex(k => k !== t.solution);
  await page.locator('.e6-skcard').nth(wrongK).click(); await done(page);
  eq(await bubble(page), AGAIN, 'falsche Skizze');
  await page.locator('.e6-skcard').nth(d.order.indexOf(t.solution)).click();
  eq(await page.locator('.e6-skcard.is-sel').count(), 1, 'genau eine Skizze gewählt');
  await done(page);
  eq(await bubble(page), `Richtig. Die Skizze passt: ${d.s.term} = ${d.s.r}.`, 'passende Skizze');

  section('7 Kapitänsaufgaben');
  t = await seek(page, '?embed=1&profil=S&modus=kapitaen&stufe=2', x => x.data.nein);
  eq(await page.locator('.e6-q').textContent(), t.data.q, 'Frage ohne Bezug zu den Angaben');
  if (full) await shotAll(page, 'kapitaen');
  await choose(page, t, 'ja');
  eq([await errs(page), await bubble(page)], [['ALLE_ZAHLEN'], AGAIN], 'unlösbare Aufgabe für lösbar gehalten → ALLE_ZAHLEN');
  await choose(page, t, 'nein');
  eq(await bubble(page), 'Richtig. Dazu steht nichts in der Geschichte. Rechnen hilft hier nicht.', 'Kapitänsaufgabe erkannt');
  t = await seek(page, '?embed=1&profil=S&modus=kapitaen&stufe=2', x => !x.data.nein);
  await choose(page, t, 'ja');
  ok((await bubble(page)).startsWith('Richtig. Das lässt sich ausrechnen:'), 'lösbare Aufgabe erkannt');

  section('8 Rechengeschichte erfinden');
  await start(page, '?embed=1&profil=S&modus=erfinden&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.e6-brickrow').count(), await page.locator('.e6-brick').count(), await page.locator('.e6-term').textContent()], [3, 7, d.vars.term], 'drei Zeilen mit Bausteinen');
  const brick = (row, val) => page.locator('.e6-brickrow').nth(row).locator('.e6-brick').nth(d.rows[row].findIndex(r => r[0] === val));
  await brick(0, 'a').click(); await brick(1, d.plus ? 'minus' : 'plus').click(); await brick(2, 'ok').click();
  if (full) await shotAll(page, 'erfinden');
  await done(page);
  eq([await errs(page), await bubble(page)], [['SCHLUESSELWORT'], AGAIN], 'Geschichte mit der falschen Rechenart');
  await brick(1, d.plus ? 'plus' : 'minus').click(); await done(page);
  eq(await bubble(page), `Richtig. Deine Geschichte passt zu ${d.vars.term}: ${d.vars.story}`, 'passende Geschichte');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('9 Schätz-Forscher (Fuchs)');
  await start(page, '?embed=1&profil=Fuchs&modus=fermi&stufe=5&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'fermi_' + t.kind);
    if (t.kind === 'finde') {
      for (let i = 0; i < 6; i++) await page.locator('.e6-card').nth(i).click();
      await done(page); eq(await errs(page), ['ALLE_ZAHLEN'], 'alle Angaben gewählt → ALLE_ZAHLEN');
      for (let i = 0; i < 6; i++) if (!t.solution.includes(i)) await page.locator('.e6-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig. Du brauchst:'), 'finde alle Angaben: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'rechne') { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig. Ungefähr'), 'rechne: ' + await bubble(page)); await confirm(page); }
    else {
      await choose(page, t, 'b');
      eq(await bubble(page), AGAIN, t.kind + ': unvernünftige Wahl');
      await choose(page, t, 'a');
      ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page);
    }
  }
  eq([...kinds].sort(), ['annahme', 'bereich', 'finde', 'rechne', 'warum'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Erweiterung 1.1 (W-E6): bis 1 000 000, Tabelle, rückwärts, Fuchs-Formate, Rechner');
  const bub = async () => { await page.waitForFunction(() => { const b = document.querySelector('.bubble-text'); return b && b.textContent.trim(); }, null, { timeout: 4000 }).catch(() => {}); return bubble(page); };
  let tg = await seek(page, '?embed=1&profil=S&modus=gross&stufe=6', x => x.kind === 'auto');
  ok((await page.locator('.e6-text').textContent()).includes(' '), 'große Zahlen in Dreiergruppen (Q1)');
  eq(await page.locator('.e6-calctoggle').count(), 0, 'Rechner ist aus (Voreinstellung)');
  if (full) await shotAll(page, 'gross');
  await answerNum(page, tg.data.n.step);
  eq(await errs(page), ['ANTWORT_FEHLT'], 'nur das Zwischenergebnis: ANTWORT_FEHLT');
  await page.locator('.e6-slot .slot').click(); while (await page.locator('.np-del:enabled').count()) await page.locator('.np-del').click();
  await keys(page, tg.solution.n); await page.locator('.e6-unit', { hasText: '€' }).click(); await page.locator('.np-ok').click();
  ok((await bub()).startsWith('Richtig'), 'Rate mit Einheit: ' + tg.solution.n + ' €');
  // Rechner zuschalten (Einstellung der Lehrkraft, gespeichert auf dem Gerät)
  await page.evaluate(() => { LA.profiles.settings.app.rechner = true; LA.profiles.save(); });
  tg = await seek(page, '?embed=1&profil=S&modus=gross&stufe=6', x => x.kind === 'lkw');
  await page.locator('.e6-calctoggle').click();
  ok(await page.locator('.e6-calc .calc-key, .e6-calc button').count() > 10, 'Rechner zugeschaltet und geöffnet');
  if (full) await shotAll(page, 'gross_rechner');
  await page.evaluate(() => { LA.profiles.settings.app.rechner = false; LA.profiles.save(); });
  tg = await seek(page, '?embed=1&profil=S&modus=tabelle&stufe=6', x => x.data.n0 * x.data.u + (x.data.n1 - x.data.n0) !== x.data.n1 * x.data.u);
  eq(await page.locator('.e6-ztab .slot').count(), 2, 'Tabelle mit zwei Lücken (1 und gesuchte Menge)');
  if (full) await shotAll(page, 'tabelle');
  await fill(page, [tg.data.u, tg.data.n0 * tg.data.u + (tg.data.n1 - tg.data.n0)]);
  eq(await errs(page), ['ZUORDNUNG_ADDITIV'], 'additiv fortgesetzt');
  await fill(page, tg.solution);
  ok((await bub()).startsWith('Richtig.'), 'über die Einheit gerechnet');
  tg = await seek(page, '?embed=1&profil=S&modus=rueckwaerts&stufe=6', x => x.data.fwd != null && x.data.fwd !== x.solution);
  eq(await page.locator('.e6-rbox.is-start').count(), 1, 'Pfeilkette mit gesuchter Startzahl');
  if (full) await shotAll(page, 'rueckwaerts');
  await type(page, tg.data.fwd);
  eq(await errs(page), ['VORWAERTS'], 'vorwärts statt rückwärts');
  await type(page, tg.solution);
  ok((await bub()).startsWith('Richtig.') && await page.locator('.e6-rinv').count() > 0, 'rückwärts mit Umkehraufgaben');
  tg = await seek(page, '?embed=1&profil=Fuchs&modus=fehlt&stufe=6', () => true);
  await choose(page, tg, tg.solution);
  ok((await bub()).startsWith('Richtig'), 'fehlende Angabe gefunden');
  tg = await seek(page, '?embed=1&profil=Fuchs&modus=widerspruch&stufe=6', x => x.solution === 'nein');
  if (full) await shotAll(page, 'widerspruch');
  await choose(page, tg, 'ja');
  eq(await errs(page), ['WIDERSPRUCH'], 'Widerspruch übersehen');
  await choose(page, tg, 'nein');
  ok((await bub()).startsWith('Richtig erkannt'), 'Widerspruch erkannt');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Was ist wichtig?' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  for (let i = 0; i < t.data.tokens.length; i++) await page.locator('.e6-num').nth(i).click();
  await done(page);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Situation, Angaben und Frage verstehen') && body.includes('alle Zahlen verrechnet oder markiert'), 'Auswertung mit Kompetenz und Fehlertyp ALLE_ZAHLEN');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('e6_sachaufgaben', run).catch(e => { console.error(e); process.exit(1); });
