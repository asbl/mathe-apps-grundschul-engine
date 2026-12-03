/* E2E-Test für G2 Zufallslabor: node tests/e2e_g2_zufallslabor.js [--shots] [--webkit]
   Prüft sicher/möglich/unmöglich, Chancen vergleichen, Glücksrad bauen, Vermuten–Versuch–Vergleich (100 echte Versuche),
   freies Experimentieren (Serien bis 1000, kein fester Startwert), Augensummen-Rennen, faire Spiele, Forscheraufgaben, Layout. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'g2_zufallslabor.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.g2-story', '.cn'], ['.cn', '.g2-count'], ['.g2-count', '.g2-spin'], ['.cn', '.g2-side'], ['.g2-left', '.g2-right'], ['.g2-story', '.g2-chips'], ['.g2-chips', '.g2-count'], ['.g2-picks', '.g2-dev'], ['.g2-dev', '.g2-runs']);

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
const choose = (page, t, value) => page.locator('.choice', { hasText: new RegExp('^' + t.choices.find(c => c.value === value).label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).first().click();
const NAME = { rot: 'Rot', blau: 'Blau', gelb: 'Gelb', gruen: 'Grün' };
const sectors = page => page.evaluate(() => LA.app.sectors);
/** Glücksrad durch Antippen der Felder auf die Zielfarben bringen */
const paint = async (page, target, palette) => { const now = await sectors(page); for (let i = 0; i < target.length; i++) { const steps = (palette.indexOf(target[i]) - palette.indexOf(now[i]) + palette.length) % palette.length; for (let k = 0; k < steps; k++) await page.locator(`.g2-mat .cn-sec[data-i="${i}"]`).click(); } };

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Sicher – möglich – unmöglich', 'Was ist wahrscheinlicher?', 'Glücksrad bauen', 'Vermuten – Versuch – Vergleich', 'Frei experimentieren', 'Augensummen-Rennen', 'Ist das Spiel fair?', 'Wahrscheinlichkeiten vergleichen'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Zufalls-Fuchs'), 'Fuchs: Zufalls-Fuchs');

  section('1 Sicher – möglich – unmöglich · 2 Was ist wahrscheinlicher?');
  t = await seek(page, '?embed=1&profil=S&modus=sicher&stufe=2', x => x.solution === 'wahrscheinlich' && x.data.model.kind === 'jar');
  d = t.data;
  eq([await page.locator('.cn-ball').count(), await page.locator('.g2-story').textContent()], [d.n, d.event], 'Kugelglas und Ereignis');
  if (full) await shotAll(page, 'sicher_glas');
  await choose(page, t, 'sicher');
  eq([await errs(page), await bubble(page)], [['SICHER_MOEGLICH'], AGAIN], 'sehr wahrscheinlich ist nicht sicher → SICHER_MOEGLICH');
  await choose(page, t, 'sicher');
  eq(await page.locator('.cn-ball.is-hl').count(), d.k, 'Hilfe 1 hebt die Kugeln der Farbe hervor');
  await choose(page, t, 'wahrscheinlich');
  eq(await bubble(page), `Richtig. ${d.k} von ${d.n} sind ${NAME[d.X]}. Das ist wahrscheinlich.`, 'eingeschätzt');
  t = await seek(page, '?embed=1&profil=S&modus=sicher&stufe=1', x => x.solution === 'unmoeglich' && x.data.model.kind === 'wheel');
  eq(await page.locator('.cn-sec').count(), t.data.n, 'Glücksrad mit ' + t.data.n + ' Feldern');
  if (full) await shotAll(page, 'sicher_rad');
  await choose(page, t, 'unmoeglich');
  ok((await bubble(page)).endsWith('Das ist unmöglich.'), 'unmöglich: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=Fuchs&modus=wahrscheinlicher&stufe=3', x => x.data.cas === 'share');
  d = t.data;
  eq(await page.locator('.g2-pairbox .cn').count(), 2, 'zwei Gläser nebeneinander');
  if (full) await shotAll(page, 'glaeser');
  const byCount = d.k1 > d.k2 ? 'A' : 'B';
  await choose(page, t, byCount);
  eq([await errs(page), await bubble(page)], [['ANZAHL_STATT_ANTEIL'], AGAIN], 'das Glas mit mehr Kugeln der Farbe gewählt → ANZAHL_STATT_ANTEIL');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith(`Richtig. Glas A: ${d.k1} von ${d.n1}. Glas B: ${d.k2} von ${d.n2}.`), 'Anteile verglichen');
  t = await seek(page, '?embed=1&profil=S&modus=wahrscheinlicher&stufe=2', x => x.solution !== 'gleich');
  await choose(page, t, 'gleich');
  eq(await errs(page), ['GLEICHVERTEILUNG'], '„gleich wahrscheinlich“ → GLEICHVERTEILUNG');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Farben verglichen');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('3 Glücksrad bauen');
  t = await seek(page, '?embed=1&profil=S&modus=bauen&stufe=2', x => x.data.cond === 'meist');
  d = t.data;
  eq([await sectors(page), await page.locator('.cn-sec[role="button"]').count()], [d.start, d.n], 'Startrad; jedes Feld lässt sich antippen');
  if (full) await shotAll(page, 'bauen');
  await done(page);
  eq(await bubble(page), AGAIN, 'Startrad erfüllt die Bedingung nicht');
  const before = await sectors(page);
  await page.locator('.g2-mat .cn-sec[data-i="0"]').click();
  eq((await sectors(page))[0], d.palette[(d.palette.indexOf(before[0]) + 1) % d.palette.length], 'Antippen wechselt die Farbe des Feldes');
  await page.locator('.g2-mat .cn-sec[data-i="1"]').focus(); await page.keyboard.press('Enter');
  eq((await sectors(page))[1], d.palette[(d.palette.indexOf(before[1]) + 1) % d.palette.length], 'auch mit der Tastatur');
  await paint(page, d.ex, d.palette);
  eq(await sectors(page), d.ex, 'Rad umgefärbt');
  await page.locator('.g2-spin').click();
  await page.waitForFunction(() => LA.Chance.last.last != null);
  ok(d.palette.includes(await page.evaluate(() => LA.Chance.last.last)), '„Drehen“ liefert ein Ergebnis');
  if (full) await shotAll(page, 'bauen_fertig');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig. Dein Rad hat '), 'Glücksrad gebaut: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=Fuchs&modus=bauen&stufe=3', x => x.data.cond === 'doppelt');
  d = t.data;
  const alt = Array(d.n).fill(d.palette.find(p => p !== d.X && p !== d.Y)); alt[0] = alt[1] = alt[2] = alt[3] = d.X; alt[4] = alt[5] = d.Y;
  await paint(page, alt, d.palette); await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'eine andere Lösung (4 und 2 Felder) gilt auch');

  section('4 Vermuten – Versuch – Vergleich');
  t = await seek(page, '?embed=1&profil=S&modus=vermuten&stufe=2', x => x.data.q === 'oft' && x.data.model.kind === 'wheel');
  d = t.data;
  eq([await page.evaluate(() => LA.Chart.last.getValue().total), await page.locator('.g2-result').textContent()], [0, ''], 'vor der Vermutung läuft kein Versuch');
  if (full) await shotAll(page, 'vermuten');
  await choose(page, t, t.solution);
  await page.waitForFunction(() => /^100 Versuche:/.test(document.querySelector('.g2-result').textContent));
  const ser = await page.evaluate(() => LA.app.series), labs = t.choices.map(c => c.value);
  eq(ser.reduce((a, b) => a + b, 0), 100, 'nach der Vermutung laufen 100 Versuche');
  ok(ser[labs.indexOf(t.solution)] === Math.max(...ser), 'der Versuch stützt die Vermutung: ' + await page.locator('.g2-result').textContent());
  if (full) await shotAll(page, 'vermuten_versuch');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Frei experimentieren (kein fester Startwert)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=labor&stufe=1&seed=5');
  const lab = () => page.evaluate(() => LA.app.labor);
  eq([(await lab()).kind, (await lab()).total, await page.locator('.g2-kind').count()], ['die', 0, 5], 'fünf Geräte, Start mit einem Würfel');
  await page.locator('.g2-run[data-n="1"]').click();
  await page.waitForFunction(() => LA.app.labor.total === 1);
  ok(['1', '2', '3', '4', '5', '6'].includes((await lab()).last), 'ein Wurf mit Ergebnis');
  const t0 = Date.now(); await page.locator('.g2-run[data-n="1000"]').click(); const l1 = await lab();
  ok(l1.total === 1001 && Date.now() - t0 < 1000 && l1.counts.every(x => x > 110 && x < 230), '1000 Würfe sofort, alle Zahlen etwa gleich oft: ' + l1.counts.join(' '));
  ok(Number(await page.locator('.g2-chart .ch-tick').nth(1).textContent()) >= 20, 'die Achse wächst mit (Schritt ' + await page.locator('.g2-chart .ch-tick').nth(1).textContent() + ')');
  if (full) await shotAll(page, 'labor');
  await page.goto(URL0 + '?embed=1&profil=S&modus=labor&stufe=1&seed=5');
  await page.locator('.g2-run[data-n="1000"]').click();
  const l2 = await lab();
  ok(l2.counts.join() !== l1.counts.slice().join() && l2.total === 1000, 'gleicher Startwert in der Adresse, anderes Ergebnis: Versuche sind nicht vorhersagbar');
  await page.locator('.g2-kind[data-k="sum2"]').click();
  await page.locator('.g2-run[data-n="1000"]').click();
  const l3 = await lab();
  ok(l3.counts.length === 11 && l3.counts[5] > l3.counts[0] * 3 && l3.counts[5] > l3.counts[10] * 3, 'Augensummen: die 7 kommt viel öfter als 2 und 12 (' + l3.counts.join(' ') + ')');
  if (full) await shotAll(page, 'labor_summe');
  await page.locator('.g2-kind[data-k="wheel"]').click();
  await page.locator('.g2-dev .cn-sec[data-i="0"]').click();
  eq((await lab()).total, 0, 'Glücksrad umfärben setzt die Zählung zurück');
  await page.locator('.g2-run[data-n="100"]').click(); await page.locator('.g2-reset').click();
  eq((await lab()).total, 0, '„Neu beginnen“');

  section('5 Augensummen-Rennen (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=rennen&stufe=3');
  const re = () => page.evaluate(() => LA.app.rennen);
  eq([(await re()).picks, (await re()).pos.length, await page.locator('.g2-horse').count()], [[7, 6], 11, 22], 'elf Pferde, jedes Kind wählt eines');
  await page.locator('.g2-pickrow').nth(0).locator('.g2-horse').nth(0).click(); await page.locator('.g2-pickrow').nth(1).locator('.g2-horse').nth(5).click();
  eq((await re()).picks, [2, 7], 'Kind 1 wählt Pferd 2, Kind 2 wählt Pferd 7');
  if (full) await shotAll(page, 'rennen');
  await page.locator('.g2-roll').click();
  await page.waitForFunction(() => LA.app.rennen.rolls === 1);
  let r = await re();
  ok(r.pos.reduce((a, b) => a + b, 0) === 1 && /^\d \+ \d = \d+\. Pferd \d+ läuft\.$/.test(await page.locator('.g2-free .prompt').textContent()) && await page.locator('.g2-horse').first().isDisabled(), 'ein Wurf: ein Pferd läuft ein Feld; die Wahl ist jetzt fest');
  for (let i = 0; i < 30 && !(await re()).over; i++) await page.locator('.g2-roll10').click();
  r = await re();
  ok(r.over && r.pos[r.winner - 2] === 10 && Math.max(...r.pos) === 10 && r.pos.reduce((a, b) => a + b, 0) === r.rolls, `Pferd ${r.winner} ist nach ${r.rolls} Würfen im Ziel`);
  eq([await page.locator('.g2-why').isVisible(), await page.locator('.g2-why td').allTextContents()], [true, ['1', '2', '3', '4', '5', '6', '5', '4', '3', '2', '1']], 'am Ende erscheint die Tabelle der Möglichkeiten je Summe');
  if (full) await shotAll(page, 'rennen_ziel');
  await page.locator('.g2-new').click();
  eq([(await re()).rolls, (await re()).over], [0, false], 'neues Rennen');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('6 Ist das Spiel fair?');
  t = await seek(page, '?embed=1&profil=S&modus=fair&stufe=3', x => x.data.type === 'summe' && x.solution !== 'fair');
  d = t.data;
  eq(await page.locator('.g2-story').textContent(), d.rule, 'Spielregel');
  if (full) await shotAll(page, 'fair');
  await choose(page, t, 'fair');
  eq([await errs(page), await bubble(page)], [['GLEICHVERTEILUNG'], AGAIN], '„jede Summe gleich oft“ → GLEICHVERTEILUNG');
  await choose(page, t, t.solution);
  eq(await bubble(page), `Richtig. Kind A: ${d.ka} von 36 Möglichkeiten. Kind B: ${d.kb} von 36.`, 'Fairness beurteilt');
  t = await seek(page, '?embed=1&profil=S&modus=fair&stufe=3', x => x.data.type === 'wuerfel' && x.solution === 'fair');
  await choose(page, t, 'fair');
  ok((await bubble(page)).startsWith('Richtig.'), 'faires Würfelspiel erkannt');

  section('7 Zufalls-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind); d = t.data;
    if (full) await shotAll(page, 'forscher_' + t.kind);
    const chip = n => page.locator(`.g2-chip[data-n="${n}"]`);
    if (t.kind === 'erfinde') {
      eq([await chip(d.a).isDisabled(), await chip(d.b).isDisabled(), await page.evaluate(() => LA.app.own)], [true, true, { A: [d.a], B: [d.b] }], 'erfinde: zwei Zahlen sind vorgegeben');
      await done(page); eq(await bubble(page), AGAIN, 'erfinde: nicht alle Zahlen verteilt');
      for (const x of t.solution.A) if (x !== d.a) await chip(x).click();
      for (const x of t.solution.B) if (x !== d.b) { await chip(x).click(); await chip(x).click(); }
      eq(await page.evaluate(() => LA.app.own), t.solution, 'erfinde: Zahlen verteilt');
      if (full) await shotAll(page, 'forscher_erfinde_fertig');
      await done(page); eq(await bubble(page), 'Richtig. Beide haben 3 von 6 Möglichkeiten. Das Spiel ist fair.', 'erfinde: faires Spiel'); await confirm(page);
    } else if (t.kind === 'erfindesumme') {
      const wrong = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].find(x => x !== d.a && 6 - Math.abs(7 - x) !== d.w);
      await chip(wrong).click(); await done(page); eq(await bubble(page), AGAIN, 'erfindesumme: ungleiche Chancen');
      await done(page); ok(await page.locator('.g2-why').isVisible(), 'erfindesumme: Hilfe 1 zeigt die Möglichkeiten je Summe');
      await chip(wrong).click();
      for (const x of t.solution.B) await chip(x).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig. Beide haben ' + d.w + ' von 36'), 'erfindesumme: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'summen') {
      const wrong = [0, 1, 2, 3, 4, 5].find(i => !t.solution.includes(i));
      await page.locator('.g2-card').nth(wrong).click(); await done(page); eq(await bubble(page), AGAIN, 'summen: falsche Auswahl');
      await page.locator('.g2-card').nth(wrong).click();
      for (const i of t.solution) await page.locator('.g2-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'summen: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'begruende') {
      await choose(page, t, 'b'); eq([(await errs(page)).slice(-1), await bubble(page)], [['GLEICHVERTEILUNG'], AGAIN], 'begruende: „jede Summe gleich wahrscheinlich“ → GLEICHVERTEILUNG');
      await choose(page, t, 'a'); ok((await bubble(page)).startsWith('Richtig begründet.'), 'begruende: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['begruende', 'erfinde', 'erfindesumme', 'summen', 'wieviele'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  section('Erweiterung 1.1 (W-G2): Anteile, Glücksräder vergleichen, Galilei');
  const bub = async () => { await page.waitForFunction(() => { const b = document.querySelector('.bubble-text'); return b && b.textContent.trim(); }, null, { timeout: 4000 }).catch(() => {}); return bubble(page); };
  let ta = await seek(page, '?embed=1&profil=S&modus=anteil&stufe=4', x => x.kind === 'anteil');
  if (full) await shotAll(page, 'anteil');
  await fill(page, [ta.data.k, ta.data.n - ta.data.k]);
  eq(await errs(page), ['ANZAHL_STATT_ANTEIL'], 'k zu (n − k) statt k von n');
  await fill(page, ta.solution);
  ok((await bub()).startsWith('Richtig'), 'Anteil ' + ta.solution.join(' von '));
  ta = await seek(page, '?embed=1&profil=S&modus=anteil&stufe=4', x => x.kind === 'vergleich' && x.data.more && x.data.more !== x.solution);
  if (full) await shotAll(page, 'raeder');
  await choose(page, ta, ta.data.more);
  eq(await errs(page), ['ANZAHL_STATT_ANTEIL'], 'mehr Felder für wahrscheinlicher gehalten');
  await choose(page, ta, ta.solution);
  ok((await bub()).startsWith('Richtig'), 'Anteile verglichen');
  ta = await seek(page, '?embed=1&profil=Fuchs&modus=galilei&stufe=4', x => x.kind === 'vermuten');
  await page.locator('.g2-sim1000').click(); await page.locator('.g2-sim1000').click();
  const gs = await page.evaluate(() => LA.app.galilei);
  ok(gs.runs === 2 && gs.s9 > 100 && gs.s10 > 100, '2000-mal simuliert: 9 → ' + gs.s9 + ', 10 → ' + gs.s10);
  if (full) await shotAll(page, 'galilei');
  await choose(page, ta, 'gleich');
  eq(await errs(page), ['GLEICHVERTEILUNG'], 'beide gleich oft vermutet');
  await choose(page, ta, '10');
  ok((await bub()).startsWith('Richtig'), 'die 10 kommt häufiger');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Sicher – möglich – unmöglich' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await choose(page, t, t.choices.find(c => c.value !== t.solution).value);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Wahrscheinlichkeiten einschätzen'), 'Auswertung mit Kompetenz');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('g2_zufallslabor', run).catch(e => { console.error(e); process.exit(1); });
