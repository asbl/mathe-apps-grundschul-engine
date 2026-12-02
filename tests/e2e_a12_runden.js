/* E2E-Test für A12 Große Zahlen und Runden: node tests/e2e_a12_runden.js [--shots] [--webkit]
   Prüft die rollende Kugel (genau in der Mitte nach rechts), Runden mit Fehlercodes und Erklärung (Kettenrunden),
   Rundungsbereiche, Detektiv, Sachsituationen, Überschlag, Millionen-Galerie, Forscher, Rundungs-Duell und den Lehrkraftbereich. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'a12_runden.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.a12-mat', '.a12-zone']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: JSON.parse(JSON.stringify(t.solution)), data: JSON.parse(JSON.stringify(t.data)), type: t.answerType, choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const keys = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
const confirm = page => page.locator('.np-ok:visible, .confirm-box .btn').first().click();
const auto = async page => { await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task))); await confirm(page); };
const next = async page => { const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else await page.locator('.confirm-box .btn, .np-ok:visible').last().click(); };
const finishRound = async page => { while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; } await auto(page); } };
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };
const choose = (page, t, value) => page.locator('.choice', { hasText: t.choices.find(c => c.value === value).label }).first().click();
const slots = async (page, a, b) => { await page.locator('.slot').first().click(); await type(page, a); await page.locator('.slot').nth(1).click(); await type(page, b); };
const AGAIN = 'Schau noch einmal genau hin.';

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Rollende Kugel', 'Runde auf …', 'Welche Zahlen werden zu …?', 'Richtig gerundet?', 'Runden im Alltag', 'Überschlag-Schnellrunde', 'Millionen-Galerie', 'Rundungs-Duell'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Runden-Fuchs'), 'Fuchs: Runden-Fuchs');

  section('1 Rollende Kugel');
  t = await seek(page, '?embed=1&profil=S&modus=kugel&stufe=2', x => x.kind === 'mitte');
  d = t.data;
  eq(await page.locator('.nl-flag.is-ball').count(), 1, 'Kugel am Strahl-Ausschnitt');
  ok((await page.locator('.nl-num').allTextContents()).length >= 3, 'Nachbarn und Mitte beschriftet');
  if (full) await shotAll(page, 'kugel');
  await choose(page, t, 'lo');
  eq([await errs(page), await bubble(page)], [['RUND_MITTE'], AGAIN], 'Mitte nach links → RUND_MITTE');
  ok((await page.locator('.a12-why').textContent()).includes('Mitte'), 'Erklärung: genau in der Mitte wird aufgerundet');
  await choose(page, t, 'hi');
  ok((await bubble(page)).startsWith('Richtig. Genau in der Mitte wird aufgerundet'), 'richtig: ' + await bubble(page));
  await page.waitForFunction(r => LA.app.rolled === r, d.r, { timeout: 3000 });
  ok(true, 'Kugel rollt zum rechten Nachbarn ' + d.r);

  section('2 Runde auf … (Kettenrunden erkannt und erklärt)');
  t = await seek(page, '?embed=1&profil=S&modus=runde&stufe=2', x => x.kind === 'kette');
  d = t.data;
  if (full) await shotAll(page, 'runde');
  let ch = d.n; for (let q = 10; q <= d.p; q *= 10) ch = Math.floor((ch + q / 2) / q) * q;
  await type(page, ch);
  eq(await errs(page), ['RUND_KETTE'], 'schrittweise gerundet (' + d.n + ' → ' + ch + ') → RUND_KETTE');
  ok(/nur einmal/.test(await page.locator('.a12-why').textContent()), 'Abnahme: Kettenrunden-Fehler wird erklärt: ' + await page.locator('.a12-why').textContent());
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig gerundet: ' + t.solution);
  ok(await page.locator('.nl-flag.is-ball').count() === 1, 'nach dem Lösen zeigt der Strahl die Kugel');
  t = await seek(page, '?embed=1&profil=S&modus=runde&stufe=4', x => x.data.p >= 1000 && x.kind === 'normal');
  d = t.data;
  await type(page, t.solution + d.n % d.p);
  eq(await errs(page), ['RUND_NULLEN'], 'Stellen rechts nicht auf 0 → RUND_NULLEN');
  await type(page, t.solution);
  ok((await bubble(page)).includes(' '), 'große Zahlen mit schmalem Leerzeichen im Lob');

  section('3 Welche Zahlen werden zu …?');
  t = await seek(page, '?embed=1&profil=S&modus=bereich&stufe=5', x => x.data.p === 1000);
  d = t.data;
  if (full) await shotAll(page, 'bereich');
  await slots(page, d.lo, d.hi + 1);
  eq(await errs(page), ['RUND_MITTE'], 'obere Grenze an der Mitte falsch → RUND_MITTE');
  await slots(page, d.lo, d.hi);
  ok((await bubble(page)).startsWith('Richtig. Alle Zahlen von'), 'Bereich richtig');

  section('4 Richtig gerundet?');
  t = await seek(page, '?embed=1&profil=S&modus=detektiv&stufe=3', x => x.data.type === 'RUND_ABSCHNEIDEN');
  if (full) await shotAll(page, 'detektiv');
  await choose(page, t, 'ja');
  eq(await errs(page), ['RUND_ABSCHNEIDEN'], 'abgeschnittenen Wert akzeptiert → RUND_ABSCHNEIDEN');
  await choose(page, t, 'nein');
  ok((await bubble(page)).startsWith('Richtig erkannt'), 'Fehler erkannt');

  section('5 Runden im Alltag');
  t = await seek(page, '?embed=1&profil=S&modus=sache&stufe=6', x => x.kind === 'wann');
  if (full) await shotAll(page, 'sache_wann');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig. Hier reicht eine ungefähre Zahl'), 'Wann darf man runden?');
  t = await seek(page, '?embed=1&profil=S&modus=sache&stufe=6', x => x.kind === 'stadion');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig. Ungefähr'), 'Zuschauer auf Tausender gerundet');

  section('6 Überschlag-Schnellrunde');
  t = await seek(page, '?embed=1&profil=S&modus=ueberschlag&stufe=3', () => true);
  d = t.data;
  if (full) await shotAll(page, 'ueberschlag');
  await type(page, d.plus ? d.a + d.b : d.a - d.b);
  eq(await bubble(page), AGAIN, 'genau gerechnet ist kein Überschlag');
  await type(page, t.solution);
  ok((await bubble(page)).includes('ungefähr'), 'Überschlag richtig');

  section('7 Millionen-Galerie');
  t = await seek(page, '?embed=1&profil=S&modus=galerie&stufe=4', x => x.data.id === 'stadion');
  if (full) await shotAll(page, 'galerie');
  await choose(page, t, 'a');
  ok((await bubble(page)).startsWith('Richtig. Es sind etwa 50'), 'Stadion: etwa 50 000');

  section('9 Runden-Fuchs');
  t = await seek(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=4', x => x.kind === 'doppelt');
  d = t.data;
  if (full) await shotAll(page, 'forscher');
  await slots(page, d.lo, d.hi);
  ok((await bubble(page)).startsWith('Richtig. Von'), 'zwei Rundungen: kleinste und größte Zahl');
  t = await seek(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=4', x => x.kind === 'sekunden' && x.data.n === 1000000);
  await choose(page, t, 'tag12');
  ok((await bubble(page)).includes('11 bis 12 Tage'), 'Eine Million Sekunden: etwa 11 bis 12 Tage');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('8 Rundungs-Duell (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=duell&seed=4');
  const du = () => page.evaluate(() => LA.app.duell);
  let s = await du();
  if (full) await shotAll(page, 'duell');
  // eine passende Zahl suchen (alle Anordnungen der Karten)
  const perms = a => (a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.slice(0, i).concat(a.slice(i + 1))).map(r => [x].concat(r))));
  const idx = perms([0, 1, 2, 3, 4]).find(pm => { if (s.digits[pm[0]] === 0) return false; const x = Number(pm.map(i => s.digits[i]).join('')); return Math.floor((x + s.p / 2) / s.p) * s.p === s.target; });
  ok(!!idx, 'die Karten lassen sich passend legen');
  for (const i of idx) await page.locator('.a12-digit').nth(i).click();
  await page.locator('.a12-check').click();
  s = await du();
  eq([s.points, s.phase], [[1, 0], 'done'], 'Kind 1 bekommt einen Punkt');
  await page.locator('.a12-next').click();
  eq((await du()).turn, 1, 'Kind 2 ist dran');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Runde auf' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await type(page, t.solution + 1);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Runden als Entscheidung'), 'Auswertung mit Kompetenz');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('a12_runden', run).catch(e => { console.error(e); process.exit(1); });
