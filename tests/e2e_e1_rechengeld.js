/* E2E-Test für E1 Rechengeld: node tests/e2e_e1_rechengeld.js [--shots] [--webkit]
   Prüft Geld zählen, legen (Stern für wenige Stücke), tauschen und bündeln, Reicht das Geld?, Einkaufen, Rückgeld (ergänzend),
   Komma-Werkstatt, Kaufladen, Preise schätzen, Forscheraufgaben, Lehrkraftbereich und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'e1_rechengeld.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.mo-wrap', '.mo-purse'], ['.mo-wrap', '.mo-tools'], ['.mo-tools', '.mo-purse'], ['.e1-table', '.mo'], ['.e1-shoptop', '.e1-shophost'], ['.e1-keep', '.mo'], ['.e1-term', '.mo'], ['.e1-list', '.mo']);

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
const val = page => page.evaluate(() => { const v = LA.Money.last.getValue(); return { total: v.total, count: v.count, pieces: v.pieces }; });
const lay = async (page, list) => { for (const d of list) await page.locator('.mo-purse .mo-v' + d).click(); };
const clear = page => page.locator('.mo-clear').click();
const fmt = c => { const s = String(c).padStart(3, '0'); return s.slice(0, -2) + ',' + s.slice(-2) + ' €'; };
const show = (c, level) => (level === 1 ? c / 100 + ' €' : level === 2 ? c + ' ct' : fmt(c));

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, v;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Wie viel Geld?', 'Lege den Betrag', 'Tauschen', 'Reicht das Geld?', 'Einkaufen', 'Rückgeld', 'Komma-Werkstatt', 'Kaufladen', 'Preise schätzen', 'Euro oder Cent?'], 'Standard: 10 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Geld-Forscher'), 'Fuchs: Geld-Forscher');

  section('1 Wie viel Geld?');
  t = await seek(page, '?embed=1&profil=S&modus=wieviel&stufe=2', x => x.data.pieces.length >= 3 && x.data.pieces.length !== x.solution);
  d = t.data;
  eq([await page.locator('.mo-tray .mo-piece').count(), await page.locator('.mo-purse').isHidden(), await page.locator('.mo-tray button').count()], [d.pieces.length, true, 0], 'Geld liegt auf der Theke (nur ansehen)');
  if (full) await shotAll(page, 'wieviel');
  await type(page, d.pieces.length);
  eq([await errs(page), await bubble(page)], [['MUENZE_ANZAHL'], AGAIN], 'Stücke gezählt statt Werte → MUENZE_ANZAHL');
  await type(page, t.solution);
  eq(await bubble(page), `Richtig. Es sind ${d.c} ct.`, 'Betrag in Cent');
  t = await seek(page, '?embed=1&profil=S&modus=wieviel&stufe=3', x => Math.floor(x.data.c / 100) !== x.data.c % 100);
  d = t.data;
  ok(await page.locator('.mo-note').count() >= 0 && await page.locator('.slot').count() === 2, 'Stufe 3: Euro und Cent getrennt eintragen');
  if (full) await shotAll(page, 'wieviel_euro_cent');
  await fill(page, [d.c % 100, Math.floor(d.c / 100)]);
  eq(await errs(page), ['EURO_CENT'], 'Euro und Cent vertauscht → EURO_CENT');
  await fill(page, [Math.floor(d.c / 100), d.c % 100]);
  eq(await bubble(page), `Richtig. Es sind ${fmt(d.c)}.`, 'Abnahme: Betrag mit zwei Nachkommastellen');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Lege den Betrag');
  t = await seek(page, '?embed=1&profil=S&modus=lege&stufe=3', x => x.data.few.some(p => [200, 100, 50, 20, 10].includes(p)) && x.data.few.length <= 7);
  d = t.data;
  ok(await page.locator('.mo-purse .mo-piece').count() === 12 && await page.locator('.mo-purse .mo-note').count() === 4, 'Geldbörse: acht Münzen und vier Scheine');
  const sizes = await page.evaluate(() => [...document.querySelectorAll('.mo-purse .mo-piece')].map(e => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height); }));
  ok(Math.min(...sizes) >= 47.5, 'alle Geldstücke sind mindestens 48 px groß (' + Math.round(Math.min(...sizes)) + ' px)');
  if (full) await shotAll(page, 'lege');
  const i0 = d.few.findIndex(p => [200, 100, 50, 20, 10].includes(p)), split = { 200: [100, 100], 100: [50, 50], 50: [20, 20, 10], 20: [10, 10], 10: [5, 5] }[d.few[i0]], more = d.few.slice(0, i0).concat(split, d.few.slice(i0 + 1));
  await lay(page, more);
  v = await val(page);
  eq([v.total, v.count], [d.c, more.length], 'Antippen in der Börse legt Stücke auf die Theke');
  await page.locator('.mo-tray .mo-piece').first().click();
  eq((await val(page)).count, more.length - 1, 'Antippen auf der Theke nimmt ein Stück zurück');
  await clear(page); eq((await val(page)).count, 0, 'Alles zurück');
  await lay(page, more);
  if (full) await shotAll(page, 'lege_gelegt');
  await done(page);
  ok((await bubble(page)).startsWith(`Richtig, das sind ${fmt(d.c)}. Es geht auch mit weniger Stücken:`), 'richtig, aber nicht die wenigsten Stücke: ' + await bubble(page));
  await start(page, '?embed=1&profil=S&modus=lege&stufe=1&seed=3');
  t = await task(page); d = t.data;
  await lay(page, d.few); await done(page);
  eq(await bubble(page), `Richtig, das sind ${d.c / 100} € – mit so wenigen Stücken wie möglich. Stern!`, 'wenigste Stücke: Stern');
  if (full) await shotAll(page, 'lege_stern');
  await start(page, '?embed=1&profil=S&modus=lege&stufe=2&seed=4');
  t = await task(page); d = t.data;
  await done(page); await done(page);
  eq(await bubble(page), t.hints[0], 'Hilfe 1');
  await done(page);
  await page.waitForFunction(c => LA.Money.last.getValue().total === c, d.c);
  eq([await bubble(page), (await val(page)).pieces], [t.hints[1], d.few], 'Hilfe 2 legt den Betrag vor');

  section('3 Tauschen');
  t = await seek(page, '?embed=1&profil=S&modus=tauschen&stufe=3', x => x.kind === 'anders');
  d = t.data;
  eq([(await val(page)).pieces, await page.locator('.mo-swap').count()], [d.start, 1], 'Betrag liegt, Knopf „Tauschen“ vorhanden');
  await done(page);
  eq(await bubble(page), AGAIN, 'dieselben Stücke zählen nicht');
  await page.locator('.mo-swap').click();
  await page.locator('.mo-tray button.mo-piece:not(:disabled)').first().click();
  v = await val(page);
  eq([v.total, v.count > d.start.length], [d.c, true], 'Tauschen: mehr Stücke, derselbe Betrag');
  if (full) await shotAll(page, 'tauschen');
  await done(page);
  eq(await bubble(page), `Richtig. Andere Stücke, derselbe Betrag: ${fmt(d.c)}.`, 'anders gelegt');
  t = await seek(page, '?embed=1&profil=S&modus=tauschen&stufe=2', x => x.kind === 'buendeln');
  d = t.data;
  ok(d.start.length <= 9 && (await val(page)).count === d.start.length, 'viele Stücke auf der Theke (' + d.start.length + ')');
  if (full) await shotAll(page, 'buendeln');
  await clear(page); await lay(page, d.few);
  await done(page);
  eq(await bubble(page), `Richtig. ${d.c} ct mit so wenigen Stücken wie möglich. Stern!`, 'gebündelt');

  section('4 Reicht das Geld?');
  await start(page, '?embed=1&profil=S&modus=reicht&stufe=3&seed=2');
  t = await task(page); d = t.data;
  eq([await page.locator('.e1-list li').count(), await page.locator('.mo-tray .mo-piece').count(), await page.locator('.e1-price').first().textContent()], [d.items.length, d.pieces.length, fmt(d.items[0].p)], 'Geldbörse und Einkaufszettel');
  if (full) await shotAll(page, 'reicht');
  await choose(page, t, t.solution === 'ja' ? 'nein' : 'ja');
  eq(await bubble(page), AGAIN, 'falsche Entscheidung');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith(`Richtig. Zusammen ${fmt(d.total)}`), 'Lob: ' + await bubble(page));

  section('5 Einkaufen');
  await start(page, '?embed=1&profil=S&modus=einkaufen&stufe=1&seed=2');
  t = await task(page); d = t.data;
  if (full) await shotAll(page, 'einkaufen');
  await lay(page, [100]); await done(page);
  eq(await bubble(page), AGAIN, 'zu wenig gelegt');
  await clear(page); await lay(page, d.few); await done(page);
  eq(await bubble(page), `Richtig. Zusammen ${d.total / 100} €.`, 'passend bezahlt');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('6 Rückgeld');
  await start(page, '?embed=1&profil=S&modus=rueckgeld&stufe=3&seed=3');
  t = await task(page); d = t.data;
  eq(await page.locator('.e1-tagval').allTextContents(), [fmt(d.paid), fmt(d.p), '?'], 'Tabelle hat – kauft – zurück');
  if (full) await shotAll(page, 'rueckgeld');
  await lay(page, [d.paid >= 5000 ? 5000 : d.paid]);
  if ((await val(page)).total === d.paid) { await done(page); eq(await errs(page), ['RUECKGELD_SUMME'], 'das gegebene Geld zurückgelegt → RUECKGELD_SUMME'); } else await done(page);
  await done(page);
  eq(await bubble(page), t.hints[0], 'Hilfe 1');
  await done(page);
  await page.waitForFunction(c => LA.Money.last.getValue().total === c, d.change);
  ok((await bubble(page)).startsWith(`Ergänzen: ${fmt(d.p)} … `) && (await bubble(page)).endsWith(`${fmt(d.paid)}. Rückgeld ${fmt(d.change)}.`), 'Hilfe 2 ergänzt vom Preis bis zum gegebenen Geld: ' + await bubble(page));
  if (full) await shotAll(page, 'rueckgeld_hilfe2');
  await start(page, '?embed=1&profil=S&modus=rueckgeld&stufe=1&seed=3');
  t = await task(page); d = t.data;
  await lay(page, d.up); await done(page);
  eq([await bubble(page), (await page.locator('.e1-tagval').allTextContents())[2]], [`Richtig. ${d.p / 100} € und ${d.change / 100} € sind ${d.paid / 100} €.`, `${d.change / 100} €`], 'Rückgeld stimmt, Tabelle ist ausgefüllt');

  section('7 Komma-Werkstatt');
  t = await seek(page, '?embed=1&profil=S&modus=komma&stufe=4', x => x.kind === 'ct' && x.data.c < 10);
  d = t.data;
  eq(await page.locator('.e1-term').textContent(), fmt(d.total), 'Betrag mit führender Null bei den Cent: ' + fmt(d.total));
  if (full) await shotAll(page, 'komma_ct');
  await type(page, d.e * 100 + d.c * 10);
  eq(await errs(page), ['KOMMA_NULL'], '3,05 € als 350 ct gelesen → KOMMA_NULL');
  await type(page, d.total);
  eq(await bubble(page), `Richtig. ${fmt(d.total)} = ${d.total} ct.`, 'in Cent');
  t = await seek(page, '?embed=1&profil=S&modus=komma&stufe=4', x => x.kind === 'falle');
  d = t.data;
  eq(await page.locator('.e1-term').textContent(), d.vars.short, 'Falle: ' + d.vars.short);
  if (full) await shotAll(page, 'komma_falle');
  await choose(page, t, 'b');
  eq(await errs(page), ['KOMMA_NULL'], '3,5 € = 3,05 € gewählt → KOMMA_NULL');
  await choose(page, t, 'a');
  eq(await bubble(page), `Richtig. ${d.vars.short} = ${fmt(d.total)}.`, 'Falle erkannt');
  t = await seek(page, '?embed=1&profil=S&modus=komma&stufe=4', x => x.kind === 'euroct');
  await fill(page, [t.data.e, t.data.c]);
  ok((await bubble(page)).startsWith('Richtig.'), 'Euro und Cent');

  section('9 Preise schätzen');
  await start(page, '?embed=1&profil=S&modus=schaetzen&stufe=3&seed=2');
  t = await task(page);
  eq(await page.locator('.choice').count(), 3, 'drei Größenordnungen');
  if (full) await shotAll(page, 'schaetzen');
  await choose(page, t, 'b');
  eq(await bubble(page), AGAIN, 'zu teuer geschätzt');
  await choose(page, t, 'a');
  ok((await bubble(page)).startsWith('Richtig.'), 'Schätzung: ' + await bubble(page));

  section('10 Geld-Forscher (Fuchs)');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=2&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'finde') {
      for (const i of t.solution) await page.locator('.e1-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig. Genau'), 'finde alle Karten: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'alle') {
      const [a, b] = t.data.ds, keep = () => page.locator('.e1-keep').click();
      await lay(page, [a]); await keep();
      ok(/^Das sind .+, nicht .+\.$/.test(await page.locator('.e1-note').textContent()), 'Merken prüft den Betrag');
      await clear(page);
      const first = t.data.ways[0], piecesOf = w => new Array(w[0]).fill(a).concat(new Array(w[1]).fill(b));
      await lay(page, piecesOf(first)); await keep();
      await lay(page, piecesOf(first)); await keep();
      eq([await page.locator('.e1-note').textContent(), (await page.evaluate(() => LA.app.kept)).length], ['Diese Möglichkeit hast du schon.', 1], 'keine Möglichkeit doppelt');
      await clear(page);
      await done(page);
      eq(await bubble(page), AGAIN, 'noch nicht alle Möglichkeiten');
      for (const w of t.data.ways.slice(1)) { await lay(page, piecesOf(w)); await keep(); }
      if (full) await shotAll(page, 'forscher_alle_gemerkt');
      await done(page); ok((await bubble(page)).startsWith(`Richtig. Es gibt ${t.data.ways.length} Möglichkeiten`), 'finde alle Möglichkeiten: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await choose(page, t, 'b');
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await choose(page, t, 'a');
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['alle', 'finde', 'warum', 'wege', 'wenig'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('8 Kaufladen (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=kaufladen&stufe=3');
  const shop = () => page.evaluate(() => LA.app.shop), say = () => page.locator('.e1-shoptop .prompt').textContent(), go = () => page.locator('.e1-go').click();
  let s = await shop();
  eq([s.phase, s.customer, await page.locator('.e1-shoptop .e1-term').textContent(), await say()], ['pay', 1, `${s.name}: ${fmt(s.p)}`, 'Kind 1 ist Kunde: Lege Geld hin und tippe auf Bezahlen.'], 'Kind 1 ist Kunde');
  if (full) await shotAll(page, 'kaufladen_start');
  await lay(page, [10]); await go();
  eq([await say(), (await shop()).phase], [`Das reicht noch nicht. ${s.name} kostet ${fmt(s.p)}.`, 'pay'], 'zu wenig Geld');
  await clear(page);
  const note = s.p < 500 ? 500 : s.p < 1000 ? 1000 : 2000;
  await lay(page, [note]); await go();
  s = await shop();
  eq([s.phase, s.paid, await say(), s.laid], ['change', note, `Kind 2 ist an der Kasse: Der Kunde gibt ${fmt(note)}. Lege das Rückgeld hin.`, 0], 'Kind 2 gibt Rückgeld');
  if (full) await shotAll(page, 'kaufladen_kasse');
  await lay(page, [10]); await go();
  eq(await say(), `Das Rückgeld stimmt noch nicht. Ergänze von ${fmt(s.p)} bis ${fmt(note)}.`, 'falsches Rückgeld');
  await clear(page);
  const change = note - s.p, coins = []; let rest = change; for (const c of [2000, 1000, 500, 200, 100, 50, 20, 10]) while (rest >= c) { coins.push(c); rest -= c; }
  await lay(page, coins); await go();
  eq([(await shop()).phase, await say()], ['done', `Richtig. ${fmt(s.p)} und ${fmt(change)} sind ${fmt(note)}. Jetzt wird getauscht: Kind 2 ist Kunde.`], 'Rückgeld stimmt, Rollen wechseln');
  if (full) await shotAll(page, 'kaufladen_richtig');
  await go();
  s = await shop();
  eq([s.phase, s.customer], ['pay', 2], 'nächster Einkauf: Kind 2 ist Kunde');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('W-E1 Stufe 0: Euro bis 10 €, Cent bis 10 ct, Euro oder Cent?');
  ctx = await newContext(browser); page = await newPage(ctx);
  const said = () => page.evaluate(() => window.__said);
  const listen = () => page.evaluate(() => { window.__said = []; LA.speech.speak = x => { window.__said.push(x); }; });
  await page.goto(URL0 + '?embed=1&profil=S');
  await page.locator('.mode-tile', { hasText: 'Wie viel Geld?' }).click();
  if (await page.locator('.level-more').count()) await page.locator('.level-more').click();
  eq((await page.locator('.level-btn span').allTextContents()).slice(0, 2), ['Euro bis 10 € mit Bildern', 'Cent bis 10 ct mit Bildern'], 'die Stufen mit Bildern stehen vorne');
  t = await seek(page, '?embed=1&profil=S&modus=wieviel&stufe=7', x => x.data.pieces.length >= 2 && x.data.pieces.length !== x.solution);
  d = t.data;
  eq([await page.locator('.mo-tray .mo-piece').count(), await page.locator('.slot').count()], [d.pieces.length, 0], 'Geld liegt da, Antwort mit dem Ziffernblock');
  if (full) await shotAll(page, 's0_wieviel');
  await listen(page);
  await type(page, d.pieces.length);
  eq(await errs(page), ['MUENZE_ANZAHL'], 'Stücke gezählt → MUENZE_ANZAHL');
  await page.locator('.top .help').click();
  ok((await said()).length > 0, 'Hilfe wird ohne Nichtleser-Profil vorgelesen (Stufe „vorlesen“)');
  const sp2 = await page.evaluate(() => LA.shell.task.hints[1].spoken);
  ok(sp2.includes('Euro') && !/€/.test(sp2), 'Hilfe 2 liest „€“ als „Euro“: ' + sp2);
  eq(await page.evaluate(() => LA.shell.mode.check(LA.shell.task, LA.shell.task.solution).praiseSpoken), `Richtig. Es sind ${t.solution} Euro.`, 'Lob zum Vorlesen mit „Euro“');
  await type(page, t.solution);
  eq(await bubble(page), `Richtig. Es sind ${t.solution} €.`, 'Betrag in Euro');

  t = await seek(page, '?embed=1&profil=S&modus=einkaufen&stufe=8', x => x.data.items.length === 2);
  d = t.data;
  eq([await page.locator('.e1-good').count(), await page.locator('.e1-good img.sym-img').count(), await page.locator('.mo-purse .mo-piece').count()], [2, 2, 4], 'zwei Waren mit Bild und Preis; Geldbörse 1, 2, 5, 10 ct');
  eq(await page.locator('.e1-good .e1-price').allTextContents(), d.items.map(i => i.p + ' ct'), 'Preise in Cent');
  if (full) await shotAll(page, 's0_einkaufen');
  await lay(page, d.few); await done(page);
  eq(await bubble(page), `Richtig. Zusammen ${d.total} ct.`, 'passend bezahlt');

  t = await seek(page, '?embed=1&profil=S&modus=lege&stufe=8', x => x.data.c >= 6);
  await lay(page, t.data.few); await done(page);
  ok((await bubble(page)).includes('Stern'), 'Lege mit wenigsten Münzen: Stern');

  t = await seek(page, '?embed=1&profil=S&modus=muenze&stufe=7', x => x.data.d === 10);
  eq([await page.locator('.e1-coinbig .mo-piece.mo-gold').count(), await page.locator('.e1-coinbig .mo-unit').textContent()], [1, 'ct'], 'große goldene 10-ct-Münze');
  const big = await page.locator('.e1-coinbig .mo-piece').boundingBox();
  ok(big.width >= 100, 'Münze groß genug zum Lesen der Schrift (' + Math.round(big.width) + ' px)');
  if (full) await shotAll(page, 's0_muenze');
  await choose(page, t, 'euro');
  eq(await errs(page), ['EURO_CENT'], 'Euro statt Cent → EURO_CENT');
  await choose(page, t, 'cent');
  eq(await bubble(page), 'Richtig. Das ist 10 Cent.', '10 Cent erkannt');
  t = await seek(page, '?embed=1&profil=S&modus=muenze&stufe=8', x => x.data.d === 100);
  await choose(page, t, 'euro');
  eq(await bubble(page), 'Richtig. Das ist 1 Euro.', '1 Euro erkannt');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Rückgeld' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await lay(page, [t.data.paid]); await done(page);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Einkaufen und Rückgeld') && body.includes('addiert Preis und Geld, statt zu ergänzen'), 'Auswertung mit Kompetenz und Fehlertyp RUECKGELD_SUMME');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('e1_rechengeld', run).catch(e => { console.error(e); process.exit(1); });
