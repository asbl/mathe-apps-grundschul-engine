/* E2E-Test für D2 Rechendreiecke: node tests/e2e_d2_rechendreiecke.js [--shots] [--webkit]
   Prüft Plättchen legen, Außenzahlen, gemischte Lücken, nur außen gegeben, Was passiert wenn, Dreieck-Tausch (Editor und Code),
   Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'd2_rechendreiecke.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.d2-left', '.d2-entry'], ['.d2-host', '.d2-btns'], ['.d2-ab', '.d2-a'], ['.d2-ac', '.d2-a'], ['.d2-bc', '.d2-b'], ['.d2-bc', '.d2-c']);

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
const cellText = (page, id) => page.locator('.d2-cell.d2-' + id).first().textContent();
const OUT = ['ab', 'bc', 'ac'], IN = ['a', 'b', 'c'];

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Plättchen legen', 'Außenzahlen berechnen', 'Gemischte Lücken', 'Nur außen gegeben', 'Was passiert, wenn …?', 'Dreieck-Tausch'], 'Standard: 6 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Dreieck-Fuchs'), 'Fuchs: Dreieck-Fuchs');

  section('1 Plättchen legen');
  await start(page, '?embed=1&profil=S&modus=plaettchen&stufe=1&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.d2-inner .d2-dot').count(), await page.locator('.d2-outer .slot').count(), await page.locator('.d2-in').count()], [d.vals.a + d.vals.b + d.vals.c, 3, 3], 'innen Plättchen, außen drei Lücken');
  if (full) await shotAll(page, 'plaettchen');
  await fill(page, OUT.map(o => d.vals[o]));
  eq([await bubble(page), await page.locator('.d2-rule').textContent()], ['Richtig. Alle Zahlen stimmen.', 'Außen steht die Summe der beiden Nachbarn innen.'], 'Außenzahlen bestimmt; die Regel steht unter dem Dreieck');
  if (full) await shotAll(page, 'plaettchen_richtig');

  section('2 Außenzahlen berechnen');
  t = await seek(page, '?embed=1&profil=S&modus=aussen&stufe=2', x => x.data.vals.ab !== x.data.vals.bc && x.data.vals.ab !== x.data.vals.ac);
  d = t.data;
  eq([await cellText(page, 'a'), await cellText(page, 'b'), await cellText(page, 'c')], IN.map(k => String(d.vals[k])), 'Innenzahlen stehen im Dreieck');
  if (full) await shotAll(page, 'aussen');
  await fill(page, [d.vals.bc, d.vals.bc, d.vals.ac]);
  eq([await errs(page), await bubble(page)], [['NACHBAR_FALSCH'], AGAIN], 'links außen aus den falschen Feldern berechnet → NACHBAR_FALSCH');
  await fill(page, [d.vals.ab + 1, d.vals.bc, d.vals.ac]);
  eq((await errs(page))[1], 'ADD_FEHLER', 'verrechnet → ADD_FEHLER');
  await page.locator('.np-ok').click();
  eq([await bubble(page), await page.locator('.d2-outer .slot').allTextContents()], [t.hints[1], OUT.map(o => String(d.vals[o]))], 'Hilfe 2 füllt das Dreieck');
  if (full) await shotAll(page, 'aussen_loesung');
  await start(page, '?embed=1&profil=S&modus=aussen&stufe=4&seed=2');
  t = await task(page);
  await fill(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Stufe 4: Zehner und Hunderter bis 1000');

  section('3 Gemischte Lücken · 4 Nur außen gegeben');
  await start(page, '?embed=1&profil=S&modus=luecken&stufe=3&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.d2-cell .slot').count(), await page.locator('.d2-cell.is-open').count()], [3, 3], 'drei Lücken innen und außen');
  if (full) await shotAll(page, 'luecken');
  await fill(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Lücken gefüllt');
  await start(page, '?embed=1&profil=S&modus=nuraussen&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq(await page.locator('.d2-inner .slot').count(), 3, 'alle Innenfelder sind Lücken');
  if (full) await shotAll(page, 'nuraussen');
  await fill(page, [d.vals.a + 1, d.vals.b, d.vals.c]);
  eq([await errs(page), await bubble(page)], [['ERGAENZ_FEHLER'], AGAIN], 'Innenzahl falsch → ERGAENZ_FEHLER');
  await fill(page, t.solution);
  eq(await bubble(page), `Richtig. Innen: ${d.vals.a}, ${d.vals.b}, ${d.vals.c}. Zusammen ${d.vars.half} – die Hälfte von ${d.vars.sum}.`, 'Umkehraufgabe gelöst');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('5 Was passiert, wenn …?');
  t = await seek(page, '?embed=1&profil=S&modus=wenn&stufe=2', x => x.data.sub === 'welche');
  d = t.data;
  eq([await page.locator('.d2-pick').count(), await page.locator('.d2-plus').textContent()], [3, '+' + d.d], 'eine Innenzahl mit „+“, Außenzahlen zum Antippen');
  if (full) await shotAll(page, 'wenn');
  for (const o of OUT) await page.locator('.d2-' + o + ' .d2-pick').click();
  await done(page);
  eq([await errs(page), await bubble(page)], [['NACHBAR_FALSCH'], AGAIN], 'alle drei Außenzahlen gewählt → NACHBAR_FALSCH');
  await page.locator('.d2-' + OUT.find(o => !d.near.includes(o)) + ' .d2-pick').click();
  await done(page);
  eq([await bubble(page), await page.locator('.d2-cell.is-new').count(), await cellText(page, d.near[0])], [`Richtig. Es ändern sich nur die beiden Nachbarn: ${d.vars.list}.`, 3, String(d.after[d.near[0]])], 'nach der Antwort zeigt das Dreieck die neuen Zahlen');
  if (full) await shotAll(page, 'wenn_gezeigt');
  t = await seek(page, '?embed=1&profil=S&modus=wenn&stufe=3', x => x.data.sub === 'summe');
  await type(page, t.data.d);
  eq(await bubble(page), AGAIN, 'nur eine Außenzahl bedacht');
  await type(page, 2 * t.data.d);
  eq(await bubble(page), `Richtig. Zwei Außenzahlen wachsen um ${t.data.d}: zusammen ${2 * t.data.d}.`, 'Summe außen wächst um das Doppelte');
  t = await seek(page, '?embed=1&profil=S&modus=wenn&stufe=2', x => x.data.sub === 'neu');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'neue Außenzahl: ' + await bubble(page));

  section('7 Dreieck-Fuchs');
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
      await page.locator('.d2-card').nth(wrong).click(); await done(page);
      eq(await bubble(page), AGAIN, 'finde: unlösbares Dreieck gewählt');
      await page.locator('.d2-card').nth(wrong).click();
      for (const i of t.solution) await page.locator('.d2-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'finde: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'doppelt' || t.kind === 'loesbar') {
      await choose(page, t, t.choices.find(c => c.value !== t.solution).value);
      eq(await bubble(page), AGAIN, t.kind + ': falsche Wahl');
      await choose(page, t, t.solution);
      ok((await bubble(page)).startsWith('Richtig'), t.kind + ': ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['doppelt', 'finde', 'gleich', 'loesbar', 'summe'], 'fünf Arten von Forscheraufgaben');
  t = await seek(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3', x => x.kind === 'loesbar' && x.solution === 'ungerade');
  await choose(page, t, 'ja'); await choose(page, t, 'ja'); await choose(page, t, 'ja');
  ok(/keine Lösung/.test(await bubble(page)), 'Abnahme: unlösbares Dreieck wird als solches erklärt: ' + await bubble(page));

  section('6 Dreieck-Tausch (Editor und Code)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=tausch&stufe=2');
  const ta = () => page.evaluate(() => LA.app.tausch), say = () => page.locator('.d2-left .prompt').textContent(), go = () => page.locator('.d2-go').click();
  const put = async (id, n) => { await page.locator('.d2-' + id + ' .d2-edit').click(); for (const ch of String(n)) await page.locator('.d2-entry .np-key', { hasText: new RegExp('^' + ch + '$') }).click(); };
  eq([(await ta()).phase, await page.locator('.d2-edit').count(), await page.locator('.d2-go').textContent()], ['edit', 6, 'Weitergeben'], 'Kind 1: sechs leere Felder');
  if (full) await shotAll(page, 'tausch_start');
  await put('a', 3); await go();
  eq([await say(), (await ta()).phase], ['Trage noch mehr Zahlen ein. Mit so wenigen Zahlen gibt es viele Lösungen.', 'edit'], 'zu wenige Zahlen: mehrere Lösungen');
  await put('ab', 8); await put('ac', 2); await go();
  eq(await say(), 'So geht das Dreieck nicht auf. Ändere eine Zahl.', 'widersprüchliche Zahlen (3 innen, 2 außen) werden erkannt');
  await put('ac', 7);
  if (full) await shotAll(page, 'tausch_erfunden');
  await go();
  let s = await ta();
  eq([s.phase, s.fixed, s.code, await page.locator('.d2-code').textContent(), await page.locator('.d2-edit').count()], ['solve', { a: 3, ab: 8, ac: 7 }, 'RD-3-x-x-8-x-7', 'Code zum Weitergeben: RD-3-x-x-8-x-7', 3], 'weitergegeben: Zahlen stehen fest, Code wird gezeigt');
  await put('b', 5); await put('c', 4); await put('bc', 8); await go();
  eq([await say(), await page.locator('.d2-edit.is-bad').count()], ['Noch nicht richtig. Schaut euch die markierten Felder noch einmal an.', 1], 'Kind 2 hat ein Feld falsch: es wird markiert');
  if (full) await shotAll(page, 'tausch_falsch');
  await put('bc', 9); await go();
  eq([(await ta()).phase, await say(), await page.locator('.d2-go').textContent()], ['done', 'Richtig gefüllt. Jetzt erfindet Kind 2 ein Dreieck.', 'Neues Dreieck'], 'gelöst');
  await page.locator('.d2-codein').fill('RD-3-x-x-8'); await page.locator('.d2-load').click();
  eq(await say(), 'Dieser Code passt zu keinem lösbaren Rechendreieck.', 'unvollständiger Code wird abgelehnt');
  await page.locator('.d2-codein').fill('RD-x-x-x-5-6-8'); await page.locator('.d2-load').click();
  eq(await say(), 'Dieser Code passt zu keinem lösbaren Rechendreieck.', 'Code für ein unlösbares Dreieck wird abgelehnt');
  await page.locator('.d2-codein').fill('rd-x-x-x-8-11-9'); await page.locator('.d2-load').click();
  s = await ta();
  eq([s.phase, s.fixed, s.code], ['solve', { ab: 8, bc: 11, ac: 9 }, 'RD-x-x-x-8-11-9'], 'Code geladen: nur außen gegeben');
  await put('a', 3); await put('b', 5); await put('c', 6); await go();
  eq((await ta()).phase, 'done', 'geladenes Dreieck gelöst');
  if (full) await shotAll(page, 'tausch_code');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Erweiterung 1.1 (W-D2): bis 10 000 und 1 000 000');
  const bub = async () => { await page.waitForFunction(() => { const b = document.querySelector('.bubble-text'); return b && b.textContent.trim(); }, null, { timeout: 4000 }).catch(() => {}); return bubble(page); };
  const solveNow = () => page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task)));
  let tb = await seek(page, '?embed=1&profil=S&modus=aussen&stufe=6', () => true);
  ok([tb.data.vals.a, tb.data.vals.b, tb.data.vals.c].every(x => x % 5000 === 0) && (await page.locator('.d2-val').first().textContent()).includes('\u202F'), 'glatte Zahlen, gruppiert: ' + await page.locator('.d2-val').first().textContent());
  if (full) await shotAll(page, 'dreieck_million');
  await solveNow();
  ok((await bub()).length > 0 && (await page.evaluate(() => LA.shell.round.st.err)).length === 0, 'Dreieck bis 1 000 000 gelöst');
  tb = await seek(page, '?embed=1&profil=S&modus=luecken&stufe=5', () => true);
  await solveNow();
  ok((await page.evaluate(() => LA.shell.round.st.err)).length === 0, 'Lücken bis 10 000');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Außenzahlen berechnen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await fill(page, [t.data.vals.ab + 1, t.data.vals.bc, t.data.vals.ac]);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Im Rechendreieck addieren und ergänzen'), 'Auswertung mit Kompetenz');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('d2_rechendreiecke', run).catch(e => { console.error(e); process.exit(1); });
