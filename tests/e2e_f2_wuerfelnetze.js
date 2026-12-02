/* E2E-Test für F2 Würfelnetze: node tests/e2e_f2_wuerfelnetze.js [--shots] [--webkit]
   Prüft Netz erkennen mit Faltung, Netz ergänzen, Gegenseiten, Spielwürfel-Netz, Kipp-Weg, Netz-Jagd (alle 11 Netze),
   Forscheraufgaben und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'f2_wuerfelnetze.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.numpad'], ['.round .coach', '.choices'], ['.f2-left', '.f2-right'], ['.nt-grid', '.f2-btns'], ['.nt-scene', '.f2-btns']);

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
const cellAt = (page, c, scope) => page.locator((scope || '.f2-mat') + ` .nt-cell[data-x="${c[0]}"][data-y="${c[1]}"]`);
const K = c => c[0] + ',' + c[1];
const unK = k => k.split(',').map(Number);
const folded = async page => { await page.waitForSelector('.nt-scene.is-folded'); await page.waitForTimeout(1900); return page.evaluate(() => ({ ok: LA.app.scene && LA.app.scene.ok, faces: document.querySelectorAll('.nt-scene .nt-face').length, overlap: document.querySelectorAll('.nt-scene .nt-face.is-overlap').length, flat: !document.querySelector('.f2-host:not(.f2-scene)') || document.querySelector('.f2-host:not(.f2-scene)').hidden })); };

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, f;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Ist das ein Würfelnetz?', 'Ergänze das Netz', 'Gegenüber', 'Spielwürfel-Netz', 'Kipp-Weg', 'Netz-Jagd', 'Quadernetze', 'Wo ist der Stern?'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Netz-Fuchs') && (await page.locator('.mode-title').allTextContents()).includes('Hexomino-Galerie'), 'Fuchs: Netz-Fuchs und Hexomino-Galerie');

  section('1 Ist das ein Würfelnetz?');
  t = await seek(page, '?embed=1&profil=S&modus=istnetz&stufe=2', x => !x.data.yes);
  eq([await page.locator('.f2-mat .nt-cell.is-on').count(), await page.locator('.choice').allTextContents()], [6, ['Ja, das ist ein Würfelnetz.', 'Nein, das ist kein Würfelnetz.']], 'Figur aus 6 Quadraten, zwei Antworten');
  if (full) await shotAll(page, 'istnetz');
  await choose(page, t, 'ja');
  eq([await errs(page), await bubble(page)], [['NETZ_UEBERLAPPT'], AGAIN], 'kein Netz für ein Netz gehalten → NETZ_UEBERLAPPT');
  await choose(page, t, 'nein');
  eq(await bubble(page), 'Richtig. Beim Falten liegen zwei Quadrate übereinander.', 'richtig: kein Würfelnetz');
  f = await folded(page);
  ok(!f.ok && f.faces === 6 && f.overlap >= 1 && f.flat, 'nach der Antwort faltet sich die Figur, die überlappende Fläche ist markiert');
  if (full) await shotAll(page, 'istnetz_ueberlappt');
  t = await seek(page, '?embed=1&profil=S&modus=istnetz&stufe=1', x => x.data.yes);
  await choose(page, t, 'nein');
  eq(await errs(page), ['NETZ_NICHT_ERKANNT'], 'Netz nicht erkannt → NETZ_NICHT_ERKANNT');
  await choose(page, t, 'nein'); await choose(page, t, 'nein');
  f = await folded(page);
  eq([await bubble(page), f.ok, f.overlap], [t.hints[1], true, 0], 'Hilfe 2 faltet das Netz zum Würfel');
  if (full) await shotAll(page, 'istnetz_gefaltet');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Ergänze das Netz');
  await start(page, '?embed=1&profil=S&modus=ergaenzen&stufe=2&seed=3');
  t = await task(page); d = t.data;
  eq([await page.locator('.f2-mat .nt-cell.is-on').count(), await page.locator('.f2-mat button.nt-cell').count(), await page.locator('.f2-state').textContent()], [6 - d.k, 30 - (6 - d.k), `Quadrate: ${6 - d.k} von 6`], 'gegebene Quadrate liegen fest, die übrigen Felder sind Knöpfe');
  if (full) await shotAll(page, 'ergaenzen');
  const missing = d.full.filter(c => !d.given.some(g => K(g) === K(c)));
  // erst ein Quadrat zu wenig
  for (const c of missing.slice(1)) await cellAt(page, c).click();
  await done(page);
  eq(await bubble(page), AGAIN, 'zu wenige Quadrate');
  await cellAt(page, missing[0]).click();
  eq(await page.locator('.f2-state').textContent(), 'Quadrate: 6 von 6', 'Zähler');
  // ein siebtes Quadrat geht nicht
  const spare = await page.evaluate(() => { const b = [...document.querySelectorAll('.f2-mat button.nt-cell')].find(x => !x.classList.contains('is-on')); return [+b.dataset.x, +b.dataset.y]; });
  await cellAt(page, spare).click();
  eq(await page.locator('.f2-mat .nt-cell.is-on').count(), 6, 'höchstens 6 Quadrate');
  if (full) await shotAll(page, 'ergaenzen_voll');
  await done(page);
  eq(await bubble(page), 'Richtig. Dein Netz lässt sich zu einem Würfel falten.', 'Netz ergänzt');
  f = await folded(page);
  ok(f.ok && f.overlap === 0, 'das eigene Netz faltet sich zum Würfel');
  if (full) await shotAll(page, 'ergaenzen_gefaltet');
  await start(page, '?embed=1&profil=F&modus=ergaenzen&stufe=1&seed=2');
  t = await task(page);
  await done(page); await done(page); await done(page);
  await page.waitForFunction(() => document.querySelectorAll('.nt-scene.is-folded').length === 1);
  eq(await bubble(page), t.hints[1], 'Hilfe 2 legt das fehlende Quadrat und faltet');

  section('3 Gegenüber');
  await start(page, '?embed=1&profil=S&modus=gegenueber&stufe=1&seed=2');
  t = await task(page); d = t.data;
  ok(await cellAt(page, d.mark).evaluate(el => el.classList.contains('nt-c0')), 'ein Quadrat ist blau markiert');
  if (full) await shotAll(page, 'gegenueber');
  const near = d.cells.find(c => Math.abs(c[0] - d.mark[0]) + Math.abs(c[1] - d.mark[1]) === 1);
  await cellAt(page, near).click(); await done(page);
  eq([await errs(page), await bubble(page)], [['GEGENUEBER_NACHBAR'], AGAIN], 'Nachbarfeld gewählt → GEGENUEBER_NACHBAR');
  await cellAt(page, d.opp).click();
  ok(await cellAt(page, d.opp).evaluate(el => el.classList.contains('is-hl')), 'Auswahl ist markiert');
  await done(page);
  eq(await bubble(page), 'Richtig. Diese beiden Flächen liegen am Würfel gegenüber.', 'Gegenseite gefunden');
  f = await folded(page);
  ok(f.ok && await page.locator('.nt-scene .nt-face.nt-c0').count() === 2, 'gefalteter Würfel zeigt die beiden Flächen');
  if (full) await shotAll(page, 'gegenueber_gefaltet');
  await start(page, '?embed=1&profil=S&modus=gegenueber&stufe=2&seed=2');
  t = await task(page); d = t.data;
  eq(await page.locator('.f2-color').allTextContents(), ['● Blau', '▲ Gelb', '■ Grün'], 'drei Farben mit Zeichen');
  // erst alles in einer Farbe
  for (const c of d.cells) await cellAt(page, c).click();
  await done(page);
  eq(await bubble(page), AGAIN, 'alles blau');
  for (const col of [0, 1, 2]) { await page.locator('.f2-color').nth(col).click(); for (const c of d.cells) if (t.solution[K(c)] === col && !(await cellAt(page, c).evaluate((el, n) => el.classList.contains('nt-c' + n), col))) await cellAt(page, c).click(); }
  if (full) await shotAll(page, 'gegenueber_farben');
  await done(page);
  eq(await bubble(page), 'Richtig. Jede Farbe liegt sich am Würfel gegenüber.', 'alle drei Paare gefärbt');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('4 Spielwürfel-Netz');
  await start(page, '?embed=1&profil=S&modus=spielwuerfel&stufe=3&seed=2');
  t = await task(page); d = t.data;
  eq(await page.locator('.f2-mat .nt-pips').count(), 3, 'drei Augenzahlen sind gegeben');
  if (full) await shotAll(page, 'spielwuerfel');
  const setPips = async vals => { for (const k of d.open) { const c = unK(k); for (let i = 0; i < 7; i++) { const now = await cellAt(page, c).evaluate(el => el.querySelectorAll('.nt-pips i.is-on').length); if (now === vals[k]) break; await cellAt(page, c).click(); } } };
  await setPips(Object.fromEntries(d.open.map(k => [k, t.solution[k] % 6 + 1])));
  await done(page);
  eq([await errs(page), await bubble(page)], [['AUGEN_SUMME'], AGAIN], 'Summe nicht 7 → AUGEN_SUMME');
  await setPips(t.solution);
  if (full) await shotAll(page, 'spielwuerfel_voll');
  await done(page);
  eq(await bubble(page), 'Richtig. Gegenüberliegende Flächen haben zusammen 7 Augen.', 'Augen ergänzt');
  f = await folded(page);
  ok(f.ok && await page.locator('.nt-scene .nt-pips').count() === 6, 'gefalteter Spielwürfel mit Augen');
  if (full) await shotAll(page, 'spielwuerfel_gefaltet');

  section('5 Kipp-Weg');
  t = await seek(page, '?embed=1&profil=S&modus=kippweg&stufe=4', x => x.data.wrong !== x.solution && x.data.dirs.length === 3);
  d = t.data;
  eq([await page.locator('.nt-dface').count(), await page.locator('.f2-step:not(.is-void)').count(), await page.locator('.nt-die').getAttribute('aria-label')], [6, 4, `Spielwürfel: oben ${d.o.U}, vorn ${d.o.S}, rechts ${d.o.E}`], 'Spielwürfel und Weg aus 4 Feldern');
  if (full) await shotAll(page, 'kippweg');
  await type(page, d.wrong);
  eq([await errs(page), await bubble(page)], [['KIPPEN_RICHTUNG'], AGAIN], 'in die Gegenrichtung gekippt → KIPPEN_RICHTUNG');
  await type(page, d.wrong); await type(page, d.wrong);
  await page.waitForFunction(s => LA.app.die.U === s && [...document.querySelectorAll('.f2-step')].some(el => el.textContent === String(s)), t.solution);
  eq(await bubble(page), t.hints[1], 'Hilfe 2 kippt den Würfel Schritt für Schritt');
  if (full) await shotAll(page, 'kippweg_hilfe');
  await start(page, '?embed=1&profil=F&modus=kippweg&stufe=4&seed=3');
  t = await task(page);
  await type(page, t.solution);
  eq([await bubble(page), await page.evaluate(() => LA.app.die.U)], [`Richtig. Am Ende liegt die ${t.solution} oben.`, t.solution], 'richtig gekippt, der Würfel zeigt die Endlage');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('7 Netz-Fuchs');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=4&seed=2&runde=30');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'finde' || t.kind === 'gleich') {
      await page.locator('.f2-card').nth([0, 1, 2, 3, 4, 5].find(i => !t.solution.includes(i))).click(); await done(page);
      eq(await bubble(page), AGAIN, t.kind + ': falsche Auswahl');
      await page.locator('.f2-card').nth([0, 1, 2, 3, 4, 5].find(i => !t.solution.includes(i))).click();
      for (const i of t.solution) await page.locator('.f2-card').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await choose(page, t, 'fuenf');
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await choose(page, t, t.solution);
      eq(await bubble(page), 'Richtig begründet.', 'Begründung gewählt'); f = await folded(page); ok(!f.ok && f.overlap >= 1, 'die Faltung zeigt die Überlappung'); await confirm(page);
    } else {
      if (t.kind === 'anzahl') {
        for (const c of [[0, 1], [1, 1], [2, 1], [3, 1], [1, 0], [1, 2]]) await cellAt(page, c).click();
        await page.locator('.f2-fold').click(); f = await folded(page); ok(f.ok, 'Feld zum Ausprobieren: Netz gelegt und gefaltet');
        if (full) await shotAll(page, 'forscher_anzahl_gefaltet');
        await page.locator('.f2-fold').click(); eq(await page.locator('.nt-scene').count(), 0, 'Aufklappen zeigt wieder das Raster');
      }
      if (t.kind === 'turm') eq(await page.locator('.f2-tower .nt-die').count(), t.data.k, 'Turm aus Spielwürfeln');
      await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page);
    }
  }
  eq([...kinds].sort(), ['anzahl', 'ecke', 'finde', 'gleich', 'turm', 'warum'], 'sechs Arten von Forscheraufgaben');

  section('6 Netz-Jagd (Partnerspiel): alle 11 Netze');
  await page.goto(URL0 + '?embed=1&profil=S&modus=jagd&stufe=2');
  const jg = () => page.evaluate(() => LA.app.jagd), say = () => page.locator('.f2-left .prompt').textContent(), go = () => page.locator('.f2-go').click();
  const lay = async cells => { for (const c of cells) await cellAt(page, c, '.f2-left').click(); };
  if (full) await shotAll(page, 'jagd_start');
  await lay([[0, 0], [1, 0], [2, 0]]); await go();
  eq([await say(), (await jg()).phase], ['Legt genau 6 Quadrate, die an den Seiten zusammenhängen.', 'build'], 'zu wenige Quadrate');
  await page.locator('.f2-clear').click();
  eq((await jg()).cells.length, 0, 'Alles weg');
  const nets = await page.evaluate(() => LA.Net.nets().map(n => { const [w, h] = LA.Net.size(n); return w <= 6 && h <= 5 ? n : LA.Net.norm(n.map(c => [c[1], c[0]])); }));
  await lay(nets[0]); await go();
  eq([await say(), (await jg()).found.length, (await jg()).scores], ['Ein neues Würfelnetz! Punkt für Kind 1.', 1, [1, 0]], 'neues Netz → Punkt');
  await page.waitForSelector('.nt-scene.is-folded');
  if (full) { await page.waitForTimeout(1900); await shotAll(page, 'jagd_neu'); }
  await go();
  eq([(await jg()).turn, await page.locator('.f2-turn').textContent()], [1, 'Kind 2 ist dran.'], 'Kind 2 ist dran');
  // dasselbe Netz gespiegelt
  const w0 = Math.max(...nets[0].map(c => c[0]));
  await lay(nets[0].map(c => [w0 - c[0], c[1]])); await go();
  eq([await say(), (await jg()).found.length, await page.locator('.f2-mini.is-hl').count()], ['Dieses Netz habt ihr schon – nur gedreht oder gespiegelt.', 1, 1], 'Abnahme: gespiegeltes Netz wird als bekannt erkannt');
  if (full) await shotAll(page, 'jagd_bekannt');
  await go();
  await lay([[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [1, 1]]); await go();
  eq([await say(), (await jg()).found.length], ['Beim Falten liegen zwei Quadrate übereinander. Das ist kein Würfelnetz.', 1], 'kein Netz');
  ok(await page.locator('.nt-scene .nt-face.is-overlap').count() >= 1, 'Überlappung wird gezeigt');
  await go();
  for (const n of nets.slice(1)) { await lay(n); await go(); if ((await jg()).found.length < 11) await go(); }
  s11: {
    const s = await jg();
    eq([s.found.length, s.scores[0] + s.scores[1], await say(), await page.locator('.f2-mini').count(), await page.locator('.f2-go').textContent(), await page.locator('.f2-state').textContent()], [11, 11, 'Ihr habt alle 11 Würfelnetze gefunden!', 11, 'Neue Jagd', 'Gefunden: 11 von 11'], 'alle 11 Netze gefunden');
  }
  if (full) await shotAll(page, 'jagd_alle');
  await go();
  eq([(await jg()).found.length, await page.locator('.f2-mini').count()], [0, 0], 'Neue Jagd beginnt von vorn');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('Erweiterung 1.1: Quadernetze, Wo ist der Stern?, Hexomino-Galerie');
  t = await seek(page, '?embed=1&profil=S&modus=quader&stufe=5', x => x.solution === 'KANTEN_LAENGE');
  eq(await page.locator('.f2-qface').count(), 6, 'Quadernetz mit 6 Flächen');
  if (full) await shotAll(page, 'quader');
  await choose(page, t, 'ok');
  eq(await errs(page), ['KANTEN_LAENGE'], 'falsches Netz für richtig gehalten: KANTEN_LAENGE');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig erkannt'), 'Kanten passen nicht');
  t = await seek(page, '?embed=1&profil=S&modus=quader&stufe=5', x => x.solution === 'ok');
  await choose(page, t, 'ok');
  ok((await bubble(page)).startsWith('Richtig.'), 'gültiges Quadernetz erkannt');
  t = await seek(page, '?embed=1&profil=S&modus=kippen&stufe=4', x => x.data.wrong !== x.solution);
  eq(await page.locator('.f2-star').count(), 1, 'Würfel mit Stern');
  if (full) await shotAll(page, 'kippen');
  await choose(page, t, t.data.wrong);
  eq(await errs(page), ['KIPPEN_RICHTUNG'], 'in die Gegenrichtung gekippt');
  await choose(page, t, t.solution);
  ok((await bubble(page)).startsWith('Richtig.'), 'Stern gefunden: ' + await bubble(page));
  await page.goto(URL0 + '?embed=1&profil=Fuchs&modus=hexominos');
  eq(await page.locator('.f2-hex').count(), 35, '35 Hexominos');
  const netIdx = await page.evaluate(() => LA.Net.hexominoes().map((c, i) => (LA.Net.isNet(c) ? i : -1)).filter(i => i >= 0));
  for (const i of netIdx) await page.locator('.f2-hex').nth(i).click();
  await page.locator('.f2-hex').nth([...Array(35).keys()].find(i => !netIdx.includes(i))).click();
  if (full) await shotAll(page, 'hexominos');
  await page.locator('.f2-hxcheck').click();
  const hx = await page.evaluate(() => LA.app.hexo);
  eq([hx.right, hx.wrong, await page.locator('.f2-hex.is-net').count()], [11, 1, 11], '11 Netze richtig, 1 falsch markiert, grün sind genau 11');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Ist das ein Würfelnetz?' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await choose(page, t, t.solution === 'ja' ? 'nein' : 'ja');
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Würfelnetze erkennen und ergänzen') && (body.includes('überlappen') || body.includes('erkennt ein Würfelnetz nicht')), 'Auswertung mit Kompetenz und Fehlertyp');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('f2_wuerfelnetze', run).catch(e => { console.error(e); process.exit(1); });
