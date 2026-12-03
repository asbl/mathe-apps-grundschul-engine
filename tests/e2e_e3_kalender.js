/* E2E-Test für E3 Kalender: node tests/e2e_e3_kalender.js [--shots] [--webkit]
   Prüft Wochentage ordnen, gestern/heute/morgen, Jahreskreis, Datum lesen und finden, Tage zählen, Geburtstagskalender,
   Kalender-Rätsel, Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'e3_kalender.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.e3-pool', '.e3-row'], ['.e3-row', '.e3-back'], ['.e3-left', '.e3-right']);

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
const MO = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const WD = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const tapCard = (page, x) => page.locator('.e3-pool .e3-card:not([disabled])', { hasText: new RegExp('^' + x + '$') }).click();
const day = (page, d, scope) => page.locator((scope || '.e3-mat') + ` button.cl-day[data-d="${d}"]`);

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Wochentage ordnen', 'Gestern, heute, morgen', 'Monate im Jahreskreis', 'Datum lesen und finden', 'Wie viele Tage bis …?', 'Geburtstagskalender', 'Kalender-Rätsel', 'Tage und Wochen zwischen zwei Daten'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Kalender-Fuchs'), 'Fuchs: Kalender-Fuchs');

  section('1 Wochentage ordnen · 2 Gestern, heute, morgen');
  await start(page, '?embed=1&profil=Fuchs&modus=ordnen&stufe=1&seed=2');
  t = await task(page);
  if (full) await shotAll(page, 'ordnen');
  const back = [t.solution[0]].concat(t.solution.slice(1).reverse());
  for (const x of back) await tapCard(page, x);
  await done(page);
  eq([await errs(page), await bubble(page)], [['TAG_RICHTUNG'], AGAIN], 'rückwärts geordnet → TAG_RICHTUNG');
  for (let i = 0; i < 7; i++) await page.locator('.e3-back').click();
  for (const x of t.solution) await tapCard(page, x);
  if (full) await shotAll(page, 'ordnen_fertig');
  await done(page);
  eq(await bubble(page), `Richtig. ${t.solution.join(', ')}.`, 'Wochentage geordnet');
  t = await seek(page, '?embed=1&profil=S&modus=gestern&stufe=1', x => x.data.rel === 2);
  d = t.data;
  eq([await page.locator('.e3-wd').count(), await page.locator('.e3-wd.is-today').textContent()], [7, WD[d.today].slice(0, 2)], 'Wochenstreifen mit „heute“');
  if (full) await shotAll(page, 'gestern');
  const wrongDay = WD[((d.today - 2) % 7 + 7) % 7];
  if (t.choices.some(c => c.value === wrongDay)) { await choose(page, t, wrongDay); eq([await errs(page), await bubble(page)], [['TAG_RICHTUNG'], AGAIN], 'rückwärts statt vorwärts → TAG_RICHTUNG'); }
  await choose(page, t, t.solution);
  eq(await bubble(page), `Richtig. Heute ist ${WD[d.today]}, übermorgen ist ${t.solution}.`, 'übermorgen bestimmt');

  section('3 Monate im Jahreskreis');
  t = await seek(page, '?embed=1&profil=S&modus=monate&stufe=1', x => x.data.kind === 'nach');
  d = t.data;
  eq([await page.locator('.cl-seg').count(), await page.locator('.cl-seg.is-mark').getAttribute('aria-label')], [12, MO[d.m - 1]], 'Jahreskreis mit zwölf Monaten, der genannte Monat ist markiert');
  if (full) await shotAll(page, 'monate');
  await page.locator(`.cl-seg[aria-label="${MO[d.wrong - 1]}"]`).click(); await done(page);
  eq([await errs(page), await bubble(page)], [['TAG_RICHTUNG'], AGAIN], 'Monat davor statt danach → TAG_RICHTUNG');
  await page.locator(`.cl-seg[aria-label="${MO[t.solution - 1]}"]`).click();
  eq(await page.evaluate(() => LA.app.month), t.solution, 'Monat im Kreis angetippt');
  if (full) await shotAll(page, 'monate_gewaehlt');
  await done(page);
  eq(await bubble(page), `Richtig. Nach dem ${MO[d.m - 1]} kommt der ${MO[t.solution - 1]}.`, 'Monat danach');
  t = await seek(page, '?embed=1&profil=S&modus=monate&stufe=2', x => x.data.kind === 'zeit');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Jahreszeit: ' + await bubble(page));
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('4 Datum lesen und finden');
  t = await seek(page, '?embed=1&profil=S&modus=datum&stufe=2', x => x.data.kind === 'lesen' && x.data.dt.d !== x.data.dt.m && x.data.dt.d <= 12);
  d = t.data;
  eq([await page.locator('.cl-head').textContent(), await page.locator('.cl-day').count(), await page.locator('.cl-day.is-mark').textContent()], [MO[d.dt.m - 1] + ' ' + d.dt.y, await page.evaluate(([y, m]) => LA.Calendar.daysIn(y, m), [d.dt.y, d.dt.m]), String(d.dt.d)], 'Monatsblatt des echten Jahres mit markiertem Tag');
  if (full) await shotAll(page, 'datum_lesen');
  await fill(page, [d.dt.m, d.dt.d]);
  eq([await errs(page), await bubble(page)], [['DATUM_VERTAUSCHT'], AGAIN], 'Tag und Monat vertauscht → DATUM_VERTAUSCHT');
  await fill(page, [d.dt.d, d.dt.m]);
  eq(await bubble(page), `Richtig. ${d.dt.d}.${d.dt.m}. – das ist der ${d.vars.datum}.`, 'Datum gelesen');
  t = await seek(page, '?embed=1&profil=S&modus=datum&stufe=2', x => x.data.kind === 'finden' && x.data.dt.d > 1);
  d = t.data;
  await day(page, d.dt.d - 1).click(); await done(page);
  eq(await errs(page), ['TAG_EINS_DANEBEN'], 'Nachbartag angetippt → TAG_EINS_DANEBEN');
  await day(page, d.dt.d).click();
  if (full) await shotAll(page, 'datum_finden');
  await done(page);
  eq(await bubble(page), `Richtig. Das ist der ${d.vars.datum}, ein ${d.vars.tag}.`, 'Datum gefunden');
  t = await seek(page, '?embed=1&profil=S&modus=datum&stufe=2', x => x.data.kind === 'wochentag');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Wochentag abgelesen: ' + await bubble(page));

  section('5 Wie viele Tage bis …?');
  t = await seek(page, '?embed=1&profil=S&modus=tage&stufe=2', x => x.data.kind === 'ueber');
  d = t.data;
  eq(await page.locator('.cl-head').allTextContents(), [MO[d.from.m - 1] + ' ' + d.from.y, MO[d.to.m - 1] + ' ' + d.to.y], 'zwei Monatsblätter nebeneinander');
  if (full) await shotAll(page, 'tage');
  await type(page, t.solution + 1);
  eq([await errs(page), await bubble(page)], [['TAGE_MITGEZAEHLT'], AGAIN], 'Starttag mitgezählt → TAGE_MITGEZAEHLT');
  await type(page, t.solution + 1);
  ok(await page.locator('.cl-day.is-hl').count() === t.solution, 'Hilfe markiert genau die gezählten Tage (' + t.solution + ')');
  if (full) await shotAll(page, 'tage_hilfe');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Tage gezählt: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=tage&stufe=2', x => x.data.kind === 'wochen');
  await day(page, t.solution).click(); await done(page);
  ok((await bubble(page)).startsWith('Richtig. In ' + t.data.w + ' Wochen'), 'Datum in ' + t.data.w + ' Wochen: ' + await bubble(page));
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('8 Kalender-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=2&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'lang') {
      const wrong = [0, 1, 2, 3, 4, 5, 6, 7].find(i => !t.solution.includes(i));
      await page.locator('.e3-months .e3-card').nth(wrong).click(); await done(page);
      eq(await bubble(page), AGAIN, 'lang: falsche Auswahl');
      await page.locator('.e3-months .e3-card').nth(wrong).click();
      for (const i of t.solution) await page.locator('.e3-months .e3-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'lang: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'februar') { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), 'februar: ' + await bubble(page)); await confirm(page); }
    else { await choose(page, t, t.choices.find(c => c.value !== t.solution).value); eq(await bubble(page), AGAIN, t.kind + ': falsche Wahl'); await choose(page, t, t.solution); ok((await bubble(page)).startsWith('Richtig'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['dreizehn', 'erster', 'februar', 'lang', 'warum'], 'fünf Arten von Forscheraufgaben');

  section('6 Geburtstagskalender (nur lokal)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=geburtstage&stufe=1');
  const say = () => page.locator('.e3-left .prompt').textContent();
  eq([await page.locator('.e3-count').textContent(), await page.locator('.cl-seg').count()], ['Noch kein Geburtstag eingetragen.', 12], 'leere Liste und Jahreskreis');
  await page.locator('.e3-add').click();
  eq(await say(), 'Tippe erst einen Vornamen ein.', 'ohne Namen kein Eintrag');
  await page.locator('.e3-name').fill('Mia Sophie'); await page.locator('.e3-sel').first().selectOption('31'); await page.locator('.e3-sel').nth(1).selectOption('4'); await page.locator('.e3-add').click();
  eq(await say(), 'Diesen Tag gibt es nicht. Prüfe Tag und Monat.', '31. April wird abgelehnt');
  await page.locator('.e3-sel').first().selectOption('14'); await page.locator('.e3-add').click();
  await page.locator('.e3-name').fill('Ben'); await page.locator('.e3-sel').first().selectOption('3'); await page.locator('.e3-sel').nth(1).selectOption('2'); await page.locator('.e3-add').click();
  eq([await page.evaluate(() => LA.app.birthdays), await page.locator('.e3-count').textContent(), await page.locator('.cl-seg.is-mark').getAttribute('aria-label')], [[{ name: 'Ben', d: 3, m: 2 }, { name: 'Mia', d: 14, m: 4 }], '2 Geburtstage', 'Februar'], 'nur der Vorname wird gespeichert; Liste nach Monaten geordnet');
  if (full) await shotAll(page, 'geburtstage');
  await page.reload();
  eq((await page.evaluate(() => LA.app.birthdays)).length, 2, 'Einträge bleiben auf dem Gerät gespeichert');
  await page.locator('.e3-del').first().click();
  eq((await page.evaluate(() => LA.app.birthdays)).map(e => e.name), ['Mia'], 'Eintrag gelöscht');

  section('7 Kalender-Rätsel (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=raetsel&stufe=2');
  const ra = () => page.evaluate(() => LA.app.raetsel), go = () => page.locator('.e3-go').click();
  await go();
  eq(await say(), 'Tippe erst einen Tag an.', 'ohne Tag kein Verstecken');
  await day(page, 17, '.e3-free').click(); await go();
  let s = await ra();
  eq([s.phase, s.secret.d, await page.locator('.e3-clues li').count(), await page.locator('.cl-day.is-sel').count()], ['guess', 17, 3, 0], 'Tag versteckt, drei Hinweise sichtbar');
  ok(s.fits.includes(17) && s.fits.length <= 3, 'die Hinweise lassen höchstens drei Tage übrig: ' + s.fits.join(', '));
  if (full) await shotAll(page, 'raetsel');
  await day(page, 18, '.e3-free').click();
  eq(await say(), 'Das passt nicht zu allen Hinweisen. Versuche es noch einmal.', 'falscher Tag');
  await day(page, 17, '.e3-free').click();
  s = await ra();
  ok(s.phase === 'done' && s.tries === 2 && (await say()).startsWith('Gefunden! Es war der 17.'), 'gefunden nach zwei Versuchen: ' + await say());
  await go();
  eq((await ra()).phase, 'hide', 'Rollen tauschen: neues Blatt');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Erweiterung 1.1 (W-E3): Tage zwischen zwei Daten, einschließlich oder nicht');
  const bub = async () => { await page.waitForFunction(() => { const b = document.querySelector('.bubble-text'); return b && b.textContent.trim(); }, null, { timeout: 4000 }).catch(() => {}); return bubble(page); };
  let tz = await seek(page, '?embed=1&profil=S&modus=zeitraum&stufe=3', x => x.kind === 'ferien' && x.data.from.m !== x.data.to.m);
  ok((await page.locator('.prompt').first().textContent()).includes('einschließlich'), 'Zählweise steht in der Aufgabe');
  if (full) await shotAll(page, 'zeitraum');
  await type(page, tz.data.n - 1);
  eq(await errs(page), ['ZAEHLWEISE'], 'letzten Tag vergessen: ZAEHLWEISE');
  await type(page, tz.data.n);
  ok((await bub()).startsWith('Richtig.'), 'Ferientage einschließlich: ' + tz.data.n);
  tz = await seek(page, '?embed=1&profil=S&modus=zeitraum&stufe=3', x => x.kind === 'bis');
  await type(page, tz.data.n + 1);
  eq(await errs(page), ['TAGE_MITGEZAEHLT'], 'heute mitgezählt');
  tz = await seek(page, '?embed=1&profil=S&modus=zeitraum&stufe=3', x => x.kind === 'wochen');
  await fill(page, tz.solution[0]);
  ok((await bub()).startsWith('Richtig.'), 'Wochen und Tage: ' + tz.solution[0].join(' / '));
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Gestern, heute, morgen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await choose(page, t, t.choices.find(c => c.value !== t.solution).value);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Wochentage ordnen; gestern, heute, morgen'), 'Auswertung mit Kompetenz');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('e3_kalender', run).catch(e => { console.error(e); process.exit(1); });
