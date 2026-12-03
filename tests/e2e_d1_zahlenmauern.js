/* E2E-Test für D1 Zahlenmauern: node tests/e2e_d1_zahlenmauern.js [--shots] [--webkit]
   Prüft Mauern von unten nach oben (auch Minus-Regel), Lückenmauern, „Was passiert, wenn …?“ mit farbiger Spur, Zielzahl,
   Alle Lösungen, Mauerbauer mit Code, Zählzahlen, Lehrkraftbereich und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'd1_zahlenmauern.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.d1-wall', '.d1-info'], ['.d1-wallhost', '.d1-keep'], ['.d1-keep', '.d1-kept'], ['.d1-bleft', '.d1-pad'], ['.d1-wallhost', '.d1-coderow']);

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
/** Lücken der Mauer in der Reihenfolge der Aufgabe füllen (im Bild steht der Deckstein oben, gerechnet wird von unten) */
const fillWall = async (page, idList, vals) => { for (let i = 0; i < idList.length; i++) { await page.locator('.d1-stone[data-id="' + idList[i] + '"] .slot').click(); await keys(page, vals[i]); } await page.locator('.np-ok').click(); };
const slotVals = (page, idList) => page.evaluate(l => l.map(id => document.querySelector('.d1-stone[data-id="' + id + '"] .slot').textContent), idList);
const stones = page => page.evaluate(() => { const o = {}; for (const el of document.querySelectorAll('.d1-stone')) o[el.dataset.id] = el.textContent; return o; });

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Von unten nach oben', 'Lücken überall', 'Was passiert, wenn …?', 'Zielzahl', 'Alle Lösungen', 'Mauerbauer'], 'Standard: 6 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Zählzahlen'), 'Fuchs: Zählzahlen');
  await page.goto(URL0 + '?embed=1&profil=F');
  ok(!(await page.locator('.mode-title').allTextContents()).includes('Alle Lösungen'), 'F-Profil: ohne „Alle Lösungen“ (AB III)');

  section('1 Von unten nach oben');
  await start(page, '?embed=1&profil=S&modus=hoch&stufe=1&seed=2');
  t = await task(page); d = t.data;
  let st = await stones(page);
  eq([await page.locator('.d1-stone').count(), [st['0:0'], st['0:1'], st['0:2']], await page.locator('.d1-stone .slot').count()], [6, d.base.map(String), 3], 'Dreier-Mauer: Grundsteine gegeben, drei Steine offen');
  if (full) await shotAll(page, 'hoch');
  const wrong = t.solution.slice(); wrong[2] += 1;
  await fillWall(page, t.data.open, wrong);
  eq([await errs(page), await bubble(page)], [['ADD_FEHLER'], AGAIN], 'Deckstein passt nicht zur zweiten Reihe → ADD_FEHLER');
  await fillWall(page, t.data.open, t.solution);
  eq(await bubble(page), `Richtig. Der Deckstein ist ${d.top}.`, 'Mauer richtig');
  if (full) await shotAll(page, 'hoch_richtig');
  await start(page, '?embed=1&profil=S&modus=hoch&stufe=4&seed=2');
  t = await task(page);
  eq([await page.locator('.d1-stone').count(), await page.locator('.slot').count()], [10, 6], 'Stufe 4: Vierer-Mauer bis 1000');
  if (full) await shotAll(page, 'hoch_vierer');
  const badH = t.solution.map(() => 1);
  await fillWall(page, t.data.open, badH); await fillWall(page, t.data.open, badH); await fillWall(page, t.data.open, badH);
  eq([await bubble(page), await slotVals(page, t.data.open)], [t.hints[1], t.solution.map(String)], 'Hilfe 2 baut die Mauer fertig');
  await start(page, '?embed=1&profil=S&modus=hoch&stufe=5&seed=2');
  t = await task(page); d = t.data;
  ok((await page.locator('.prompt').first().textContent()).startsWith('Minus-Mauer'), 'Stufe 5: Minus-Regel');
  if (full) await shotAll(page, 'hoch_minus');
  const plus = t.solution.slice(); plus[0] = d.base[0] + d.base[1];
  await fillWall(page, t.data.open, plus);
  eq(await errs(page), ['RICHTUNG'], 'addiert statt Unterschied → RICHTUNG');
  await fillWall(page, t.data.open, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Minus-Mauer richtig');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Lücken überall');
  t = await seek(page, '?embed=1&profil=S&modus=luecken&stufe=2', x => x.data.open.some(id => id.startsWith('0:')) && x.data.open.some(id => !id.startsWith('0:')));
  d = t.data;
  eq([await page.locator('.slot').count(), await page.locator('.d1-stone.is-open').count()], [d.open.length, d.open.length], 'Lücken auch in der unteren Reihe');
  if (full) await shotAll(page, 'luecken');
  const k0 = d.open.findIndex(id => id.startsWith('0:')), badL = t.solution.slice(); badL[k0] += 2;
  await fillWall(page, t.data.open, badL);
  ok(['ERGAENZ_FEHLER', 'RICHTUNG'].includes((await errs(page))[0]), 'Lücke unten falsch → ' + (await errs(page))[0]);
  await fillWall(page, t.data.open, t.solution);
  eq(await bubble(page), 'Richtig. Alle Steine passen zusammen.', 'Lückenmauer richtig');
  if (full) await shotAll(page, 'luecken_richtig');

  section('3 Was passiert, wenn …?');
  t = await seek(page, '?embed=1&profil=S&modus=wenn&stufe=1', x => x.data.w === 2);
  d = t.data;
  eq([await page.locator('.d1-stone.is-source').count(), await page.locator('.d1-stone.is-trail').count()], [1, 0], 'der betroffene Grundstein ist markiert, noch keine Spur');
  if (full) await shotAll(page, 'wenn');
  await type(page, d.dd);
  eq([await errs(page), await bubble(page)], [['ADD_FEHLER'], AGAIN], 'Mittelstein nur einfach gezählt → ADD_FEHLER');
  await type(page, d.dd);
  eq([await bubble(page), await page.locator('.d1-stone.is-trail').count()], [t.hints[0], 4], 'Hilfe 1 zeigt die farbige Spur nach oben');
  if (full) await shotAll(page, 'wenn_spur');
  await type(page, t.solution);
  st = await stones(page);
  eq([await bubble(page), st['2:0'], st['0:1'], await page.locator('.d1-info').textContent()], [`Richtig. Der Deckstein wird um ${d.w * d.dd} größer: von ${d.top} auf ${d.top + d.w * d.dd}.`, String(d.top + d.w * d.dd), String(d.base[1] + d.dd), `+ ${d.dd} unten → + ${d.w * d.dd} oben`], 'nach der Antwort rechnet die Mauer mit dem größeren Stein');
  if (full) await shotAll(page, 'wenn_richtig');
  t = await seek(page, '?embed=1&profil=S&modus=wenn&stufe=3', x => x.data.w === 3);
  if (full) await shotAll(page, 'wenn_vierer');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig.') && await page.locator('.d1-stone.is-trail').count() === 6, 'Vierer-Mauer: zweiter Grundstein zählt dreifach, Spur über 6 Steine');

  section('4 Zielzahl');
  await start(page, '?embed=1&profil=S&modus=ziel&stufe=1&seed=3');
  t = await task(page); d = t.data;
  st = await stones(page);
  eq([st['2:0'], st['1:0'], await page.locator('.slot').count()], [String(d.z), '?', 3], 'Deckstein vorgegeben, Grundsteine frei');
  if (full) await shotAll(page, 'ziel');
  await fillWall(page, ['0:0', '0:1', '0:2'], [1, 1, 1]);
  st = await stones(page);
  eq([await bubble(page), st['1:0'], st['2:0']], [AGAIN, '2', `4 ≠ ${d.z}`], 'die Mauer zeigt, was mit diesen Grundsteinen herauskommt');
  if (full) await shotAll(page, 'ziel_falsch');
  const mine = [d.z - 2, 1, 0];
  await fillWall(page, ['0:0', '0:1', '0:2'], mine);
  eq(await bubble(page), `Richtig. Mit ${mine.join(', ')} ist der Deckstein ${d.z}.`, 'eine eigene Lösung zählt (viele Lösungen)');
  if (full) await shotAll(page, 'ziel_richtig');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('5 Alle Lösungen');
  await start(page, '?embed=1&profil=S&modus=alle&stufe=1&seed=2');
  t = await task(page); d = t.data;
  const al = () => page.evaluate(() => LA.app.alle), setBase = async want => { for (let i = 0; i < 3; i++) for (let n = 0; n < 3 && (await al()).base[i] !== want[i]; n++) await page.locator('.d1-pick').nth(i).click(); };
  eq((await al()).base, [d.set[0], d.set[0], d.set[0]], 'Grundsteine beginnen mit der kleinsten Zahl');
  await page.locator('.d1-pick').nth(1).click();
  eq([(await al()).base[1], (await al()).top], [d.set[1], d.set[0] + 2 * d.set[1] + d.set[0]], 'Antippen wechselt die Zahl, die Mauer rechnet mit');
  if (full) await shotAll(page, 'alle');
  const sols = d.sols, nonSol = [d.set[0], d.set[0], d.set[0]].join(' | ') === sols.map(w => w.join(' | '))[0] ? [d.set[2], d.set[2], d.set[2]] : [d.set[0], d.set[0], d.set[0]];
  if (!sols.some(w => w.join() === nonSol.join())) { await setBase(nonSol); await page.locator('.d1-keep').click(); ok(/^Bei dieser Mauer ist der Deckstein \d+, nicht \d+\.$/.test(await page.locator('.d1-note').textContent()), 'Merken prüft den Deckstein'); }
  await setBase(sols[0]); await page.locator('.d1-keep').click();
  await page.locator('.d1-keep').click();
  eq([await page.locator('.d1-note').textContent(), (await al()).kept], ['Diese Mauer hast du schon.', [sols[0].join(' | ')]], 'keine Mauer doppelt');
  await done(page);
  eq(await bubble(page), AGAIN, 'noch nicht alle Mauern gefunden');
  for (const w of sols.slice(1)) { await setBase(w); await page.locator('.d1-keep').click(); }
  if (full) await shotAll(page, 'alle_gemerkt');
  await done(page);
  ok((await bubble(page)).startsWith(`Richtig. Es gibt ${sols.length} Mauern:`), 'alle Mauern gefunden: ' + await bubble(page));

  section('7 Zählzahlen (Fuchs)');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'gerade') {
      for (const i of t.solution) await page.locator('.d1-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'finde alle: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await choose(page, t, 'b');
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await choose(page, t, 'a');
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else {
      if (t.kind === 'deck3') { st = await stones(page); eq([st['1:0'], st['2:0']], ['', '?'], 'ohne Bauen: die Steine darüber bleiben leer'); }
      await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page));
      if (t.kind === 'deck3') eq((await stones(page))['2:0'], String(t.solution), 'danach zeigt die Mauer die Kontrolle');
      await confirm(page);
    }
  }
  eq([...kinds].sort(), ['deck3', 'deck4', 'gerade', 'wachs', 'warum'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('6 Mauerbauer (Partnerspiel mit Code)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=bauer&stufe=2');
  const bs = () => page.evaluate(() => LA.app.bauer), say = () => page.locator('.d1-bleft .prompt').textContent();
  const pick = i => page.locator('.d1-wallhost .d1-pick').nth(i);      // Reihenfolge im Bild: Deckstein, zweite Reihe, Grundsteine
  const POS = { '2:0': 0, '1:0': 1, '1:1': 2, '0:0': 3, '0:1': 4, '0:2': 5 };
  const put = async (id, n) => { await pick(POS[id]).click(); for (const ch of String(n)) await page.locator('.d1-pad .np-key', { hasText: new RegExp('^' + ch + '$') }).click(); };
  const okBtn = () => page.locator('.d1-pad .np-ok').click();
  eq([(await bs()).phase, await page.locator('.d1-pad .np-ok').textContent()], ['build', 'Weitergeben'], 'Kind 1 baut ein Rätsel');
  if (full) await shotAll(page, 'bauer_start');
  await put('2:0', 20); await okBtn();
  eq(await say(), 'Trage mindestens zwei Steine ein.', 'ein Stein reicht nicht');
  await put('1:0', 25); await okBtn();
  eq([await say(), (await bs()).phase], ['Diese Mauer kann man nicht fertig bauen. Ändere einen Stein.', 'build'], 'unlösbare Mauer wird nicht weitergegeben');
  await put('1:0', 12); await put('0:1', 4);
  if (full) await shotAll(page, 'bauer_bauen');
  await okBtn();
  let b = await bs();
  eq([b.phase, b.fixed.sort(), b.code, await page.locator('.d1-code').textContent(), await say()], ['solve', ['0:1', '1:0', '2:0'], 'ZM-3-x-4-x-12-x-20', 'Code zum Weitergeben: ZM-3-x-4-x-12-x-20', 'Kind 2: Baue die Mauer fertig.'], 'weitergegeben: Steine sind fest, Code erscheint');
  ok(await pick(POS['2:0']).isDisabled(), 'feste Steine lassen sich nicht ändern');
  await okBtn();
  eq(await say(), 'Fülle erst alle Steine.', 'unvollständig');
  await put('0:0', 8); await put('0:2', 5); await put('1:1', 8);
  await okBtn();
  eq(await say(), 'Noch passt nicht alles. Zwei Steine nebeneinander ergeben den Stein darüber.', 'falscher Stein wird bemerkt');
  if (full) await shotAll(page, 'bauer_loesen');
  await put('0:2', 4);
  await okBtn();
  eq([(await bs()).phase, await say(), await page.locator('.d1-pad .np-ok').textContent()], ['done', 'Die Mauer stimmt. Jetzt baut Kind 2 ein Rätsel für Kind 1.', 'Neue Mauer'], 'Mauer 8 | 4 | 4 stimmt');
  if (full) await shotAll(page, 'bauer_fertig');
  await okBtn();
  eq([(await bs()).phase, (await bs()).maker], ['build', 2], 'jetzt baut Kind 2');
  await page.locator('.d1-codein').fill('hallo'); await page.locator('.d1-coderow .btn', { hasText: 'Mauer laden' }).click();
  eq(await say(), 'Diesen Code kenne ich nicht. Ein Code sieht so aus: ZM-3-12-5-8', 'falscher Code');
  await page.locator('.d1-codein').fill('ZM-3-12-5-8'); await page.locator('.d1-coderow .btn', { hasText: 'Mauer laden' }).click();
  b = await bs();
  eq([b.phase, b.vals, b.fixed.sort()], ['solve', { '0:0': 12, '0:1': 5, '0:2': 8 }, ['0:0', '0:1', '0:2']], 'Code ZM-3-12-5-8 geladen');
  await put('1:0', 17); await put('1:1', 13); await put('2:0', 30); await okBtn();
  eq((await bs()).phase, 'done', 'geladene Mauer fertig gebaut');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Erweiterung 1.1 (W-D1): bis 10 000 und 1 000 000, Plättchen bis 10');
  const bub = async () => { await page.waitForFunction(() => { const b = document.querySelector('.bubble-text'); return b && b.textContent.trim(); }, null, { timeout: 4000 }).catch(() => {}); return bubble(page); };
  let tw = await seek(page, '?embed=1&profil=S&modus=hoch&stufe=7', () => true);
  ok(await page.locator('.d1-wall.is-big').count() === 1 && (await page.locator('.d1-stone[data-id="0:0"]').textContent()).includes('\u202F'), 'große Mauer mit gruppierten Zahlen: ' + await page.locator('.d1-stone[data-id="0:0"]').textContent());
  ok(tw.data.base.every(x => x % 5000 === 0), 'glatte Grundsteine: ' + tw.data.base.join(', '));
  if (full) await shotAll(page, 'mauer_million');
  await fillWall(page, tw.data.open, tw.solution);
  ok((await bub()).startsWith('Richtig'), 'Mauer bis 1 000 000: Deckstein ' + tw.data.top + ' – ' + await bub() + JSON.stringify(await errs(page)));
  tw = await seek(page, '?embed=1&profil=S&modus=luecken&stufe=6', () => true);
  await fillWall(page, tw.data.open, tw.solution);
  ok((await bub()).startsWith('Richtig'), 'Lückenmauer bis 10 000');
  tw = await seek(page, '?embed=1&profil=S&modus=hoch&stufe=8', () => true);
  eq(await page.locator('.d1-stone.is-pic').count(), 3, 'Grundsteine mit Plättchen');
  eq(await page.locator('.d1-dot').count(), tw.data.base.reduce((a, x) => a + x, 0), 'so viele Plättchen wie die Zahlen');
  if (full) await shotAll(page, 'mauer_plaettchen');
  await fillWall(page, tw.data.open, tw.solution);
  ok((await bub()).startsWith('Richtig'), 'Plättchen-Mauer');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Von unten nach oben' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  const w2 = t.solution.slice(); w2[w2.length - 1] += 1;
  await fillWall(page, t.data.open, w2);
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Zahlenmauern berechnen') && body.includes('Stein ist nicht die Summe der beiden Steine darunter'), 'Auswertung mit Kompetenz und Fehlertyp ADD_FEHLER');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('d1_zahlenmauern', run).catch(e => { console.error(e); process.exit(1); });
