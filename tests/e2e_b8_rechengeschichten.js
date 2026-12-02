/* E2E-Test für B8 Rechenbilder und Rechengeschichten: node tests/e2e_b8_rechengeschichten.js [--shots] [--webkit]
   Prüft Film-Knöpfe (vorwärts, rückwärts exakt invers, Pause), Aufgabe legen, Signalwort-Falle, Umkehraufgabe, Szene stellen,
   Satzbausteine (vorgelesen), Zusammen/Dazu, Vergleichen (Ergänzen erlaubt, Addieren erkannt), Rechenkino, Forscher, Nichtleser. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'b8_rechengeschichten.html');
groups.push(['.b8-scenebox', '.b8-eqhost'], ['.b8-eq', '.b8-ops'], ['.b8-scenebox', '.b8-story'], ['.b8-eqcard', '.reasons']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: JSON.parse(JSON.stringify(t.solution)), data: JSON.parse(JSON.stringify(t.data)), hints: t.hints.map(h => h.text), prompt: t.prompt, spoken: t.spoken }; });
const bubble = page => page.locator('.bubble-text').textContent();
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden: ' + q); };
const done = page => page.locator('.entry .btn-go:visible').click();
const AGAIN = 'Schau noch einmal genau hin.';
const listen = page => page.evaluate(() => { window.__said = []; LA.speech.speak = t => { window.__said.push(t); }; });
const said = page => page.evaluate(() => window.__said.slice());
const key = (page, d) => page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click();
/** Gleichung legen: Zahlen über den Ziffernblock, Zeichen über die Knöpfe; OK am Ende reicht ab */
async function legen(page, v, submit = true) {
  for (const k of ['a', 'b', 'c']) { await page.locator(`.b8-slot[data-k="${k}"]`).click(); await page.keyboard.press('Backspace'); await page.keyboard.press('Backspace'); for (const d of String(v[k])) await key(page, d); }
  await page.locator(`.b8-op[data-op="${v.op}"]`).click();
  if (submit) await page.locator('.np-ok').click();
}
const waitT = (page, t) => page.waitForFunction(t => LA.app.sceneT === t, t, { timeout: 6000 });

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq((await page.locator('.mode-title').allTextContents()).length, 8, 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Geschichten-Erfinder'), 'Fuchs: Geschichten-Erfinder');

  section('Film: vorwärts, rückwärts, anhalten');
  t = await seek(page, '?embed=1&profil=S&modus=passiert&stufe=3', x => x.data.op === '−' && x.data.type === 'parkplatz' && x.data.b >= 2);
  d = t.data;
  await waitT(page, 1);
  eq(await page.evaluate(() => LA.app.visible), d.c, 'Film läuft von selbst: nachher ' + d.c + ' Autos');
  const before = await page.$$eval('.b8-scene .b8-item', es => es.map(e => e.getAttribute('transform') + e.getAttribute('opacity')));
  await page.locator('.b8-back').click(); await waitT(page, 0);
  eq(await page.evaluate(() => LA.app.visible), d.a, 'rückwärts: wieder ' + d.a + ' Autos');
  await page.locator('.b8-play').click(); await page.waitForTimeout(400); await page.locator('.b8-pause').click();
  const tp = await page.evaluate(() => LA.app.sceneT); await page.waitForTimeout(300);
  ok(tp > 0 && tp < 1 && await page.evaluate(() => LA.app.sceneT) === tp, 'Pause hält den Film an (t = ' + tp.toFixed(2) + ')');
  await page.locator('.b8-back').click(); await waitT(page, 0);
  await page.locator('.b8-play').click(); await waitT(page, 1);
  eq(await page.$$eval('.b8-scene .b8-item', es => es.map(e => e.getAttribute('transform') + e.getAttribute('opacity'))), before, 'nach vor, zurück, vor: genau derselbe Endzustand');
  if (full) await shotAll(page, 'passiert');

  section('1 Was passiert? Aufgabe legen');
  await legen(page, { a: d.b, op: '−', b: d.a, c: d.c });
  eq([await bubble(page), await errs(page)], [AGAIN, ['REIHENFOLGE']], 'Zahlen vertauscht: REIHENFOLGE');
  await legen(page, { a: d.a, op: '+', b: d.b, c: d.a + d.b });
  eq(await errs(page), ['REIHENFOLGE', 'OP_FALSCH'], 'Plus statt Minus: OP_FALSCH');
  ok(await page.locator('.b8-stills .b8-still').count() === 2, 'Hilfe 1: Vorher und Nachher als Standbilder');
  if (full) await shotAll(page, 'hilfe_vorher_nachher');
  t = await seek(page, '?embed=1&profil=S&modus=passiert&stufe=1', x => x.data.a !== x.data.b);
  await legen(page, { a: t.data.b, op: '+', b: t.data.a, c: t.data.c });
  ok((await bubble(page)).startsWith('Richtig'), 'Plus getauscht ist richtig: ' + await bubble(page));

  section('2 Plus oder minus? Signalwort');
  t = await seek(page, '?embed=1&profil=S&modus=zeichen&stufe=3', x => x.data.decoy === 'plusweniger');
  ok(/weniger/.test(t.prompt), 'Geschichte mit „weniger“, aber es kommt etwas dazu');
  if (full) await shotAll(page, 'zeichen');
  await page.locator('.b8-bigop[data-op="−"]').click();
  eq([await bubble(page), await errs(page)], [AGAIN, ['SCHLUESSELWORT']], 'dem Wort gefolgt: SCHLUESSELWORT');
  await page.locator('.b8-bigop[data-op="+"]').click();
  ok((await bubble(page)).startsWith('Richtig'), 'nach der Handlung: plus');

  section('3 Film rückwärts');
  t = await seek(page, '?embed=1&profil=S&modus=rueckwaerts&stufe=4', x => x.data.a !== x.data.b);
  d = t.data;
  await waitT(page, 1);
  await page.locator('.b8-back').click(); await waitT(page, 0);
  eq(await page.evaluate(() => LA.app.visible), d.a, 'rückwärts: es bleiben ' + d.a);
  await legen(page, { a: d.a, op: '+', b: d.b, c: d.c });
  eq(await errs(page), ['UMKEHR_FALSCH'], 'Vorwärtsaufgabe: UMKEHR_FALSCH');
  await legen(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig'), 'Umkehraufgabe ' + t.solution.a + ' − ' + t.solution.b + ' = ' + t.solution.c);
  if (full) await shotAll(page, 'rueckwaerts');

  section('4 Aufgabe → Szene');
  t = await seek(page, '?embed=1&profil=S&modus=stellen&stufe=2', x => x.data.a >= 4);
  d = t.data;
  for (let i = 0; i < d.a; i++) await page.locator('.b8-lotslot').nth(i).click();
  eq(await page.evaluate(() => LA.app.lot.before), d.a, d.a + ' Autos geparkt');
  await page.locator('.b8-lotmode[data-mode="action"]').click();
  await page.locator('.b8-lotslot').nth(d.a).click();                                  // Auto dazu: falsch bei Minus
  await done(page);
  eq([await bubble(page), await errs(page)], [AGAIN, ['OP_FALSCH']], 'Auto dazu statt weg: OP_FALSCH');
  await page.locator('.b8-lotslot').nth(d.a).click();
  for (let i = 0; i < d.b; i++) await page.locator('.b8-lotslot').nth(i).click();
  eq(await page.evaluate(() => LA.app.lot), { before: d.a, add: 0, leave: d.b }, 'Autos fahren weg');
  if (full) await shotAll(page, 'stellen');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig'), 'Szene passt');
  ok(await page.locator('.b8-replay .b8-scene').count() === 1, 'danach spielt der Film');

  section('5 Geschichte erzählen (Satzbausteine)');
  await page.goto(URL0 + '?embed=1&profil=S&nichtleser=1&modus=erzaehlen&stufe=3&seed=4');
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  await listen(page);
  t = await task(page);
  const blk = id => t.data.blocks.find(b => b.id === id);
  await page.locator('.rs-pool .rs-chip', { hasText: blk('act_op').text }).click();
  ok((await said(page)).pop() === blk('act_op').spoken, 'Nichtleser: Baustein wird vorgelesen');
  await page.locator('.rs-chosen .rs-chip').first().click();
  for (const id of ['start', 'act', 'q']) await page.locator('.rs-pool .rs-chip', { hasText: blk(id).text }).click();
  eq(await page.evaluate(() => LA.app.sel), ['start', 'act', 'q'], 'drei Sätze in Reihenfolge');
  if (full) await shotAll(page, 'erzaehlen');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig'), 'Geschichte passt zur Aufgabe');

  section('6 Zusammen oder dazu?');
  t = await seek(page, '?embed=1&profil=S&modus=zusammen&stufe=3', x => x.data.kind === 'bild');
  eq([await page.locator('.b8-ball.is-red').count(), await page.locator('.b8-ball.is-blue').count()], [t.data.a, t.data.b], 'rote und blaue Bälle');
  if (full) await shotAll(page, 'zusammen');
  await legen(page, { a: t.data.a, op: '+', b: t.data.b, c: t.data.c });
  ok((await bubble(page)).includes('Zusammenlegen ist auch plus'), 'Rückmeldung: Zusammenlegen ist auch plus');

  section('7 Wie viele mehr?');
  t = await seek(page, '?embed=1&profil=S&modus=mehr&stufe=5', x => x.data.kind === 'tuerme');
  d = t.data;
  await legen(page, { a: d.big, op: '+', b: d.small, c: d.big + d.small });
  eq(await errs(page), ['VERGLEICH_ADDIERT'], 'beide addiert: VERGLEICH_ADDIERT');
  await legen(page, { a: d.small, op: '+', b: d.d, c: d.big });
  ok((await bubble(page)).startsWith('Richtig'), 'Ergänzungsaufgabe ' + d.small + ' + ' + d.d + ' = ' + d.big + ' ist richtig');
  t = await seek(page, '?embed=1&profil=S&modus=mehr&stufe=5', x => x.data.kind === 'murmeln');
  ok(await page.locator('.b8-marble').count() === t.data.big + t.data.small, 'Murmeln der beiden Kinder');
  if (full) await shotAll(page, 'mehr');

  section('8 Rechenkino (zu zweit)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=kino');
  for (let i = 0; i < 5; i++) await page.locator('.b8-lotslot').nth(i).click();
  await page.locator('.b8-lotmode[data-mode="action"]').click();
  await page.locator('.b8-lotslot').nth(0).click(); await page.locator('.b8-lotslot').nth(1).click();
  if (full) await shotAll(page, 'kino_bauen');
  await page.locator('.b8-kgo').click();
  eq(await page.evaluate(() => LA.app.kino.built), { a: 5, op: '−', b: 2 }, 'Kind A hat 5 − 2 gebaut');
  await waitT(page, 1);
  await legen(page, { a: 5, op: '−', b: 2, c: 3 });
  eq(await page.evaluate(() => [LA.app.kino.round, LA.app.kino.good]), [1, 1], 'Kind B legt die Aufgabe richtig');
  await page.locator('.b8-kgo').click();
  eq(await page.evaluate(() => [LA.app.kino.who, LA.app.kino.phase]), [1, 'build'], 'Rollen getauscht');

  section('9 Geschichten-Erfinder (Fuchs)');
  t = await seek(page, '?embed=1&profil=Fuchs&modus=erfinder&stufe=5', x => x.kind === 'ohneweg');
  for (const i of t.solution) await page.locator('.b8-story-card').nth(i).click();
  if (full) await shotAll(page, 'erfinder');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig'), 'Minus ohne Wegnehmen erkannt');
  t = await seek(page, '?embed=1&profil=Fuchs&modus=erfinder&stufe=4', x => x.kind === 'familie' && x.data.a !== x.data.b);
  for (const v of t.solution) { await legen(page, v, false); await page.locator('.b8-keep').click(); }
  eq(await page.locator('.b8-famitem').count(), 4, 'vier Aufgaben gemerkt');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig'), 'Aufgabenfamilie vollständig');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ohne Lesen, ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0 + '?embed=1&profil=S&nichtleser=1&modus=passiert&stufe=1&seed=2');
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  ok(await page.locator('.b8-film svg').count() === 3, 'Film-Knöpfe als Symbole (▶ ◀ ⏸)');
  t = await task(page);
  ok(t.spoken.includes(String(t.data.a)) && /Auto|Kind|Ente|Vogel|Muffin|Vögel/.test(t.spoken), 'die Szene wird erzählt (vorgelesen)');
  if (full) await shotAll(page, 'nichtleser');
  await ctx.close(); ctx = await newContext(browser); page = await newPage(ctx);     // neuer Kontext statt Tab schließen (WebKit)
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  const tile = page.locator('.mode-tile', { hasText: 'Was passiert?' });
  await tile.click(); if (!(await page.locator('.btn-go').count()) && !(await page.locator('.round').count())) await tile.click();
  if (await page.locator('.btn-go').count()) await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  for (let k = 0; k < 30 && await page.locator('.round').count(); k++) {
    if (await page.evaluate(() => !LA.shell.round.task)) { const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else await page.locator('.confirm-box .btn, .np-ok:visible').last().click(); continue; }
    const s = await page.evaluate(() => LA.shell.task.solution);
    await legen(page, s);
    const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else if (await page.locator('.confirm-box .btn').count()) await page.locator('.confirm-box .btn').last().click();
  }
  ok(await page.locator('.result').count() === 1, 'ganze Runde mit dem Ziffernblock gelegt: Ergebnisbildschirm');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(/Plus verstehen|Minus verstehen/.test(body), 'Auswertung mit Kompetenz');
  ok(/K1-(7|9) „(Addieren|Subtrahieren)“/.test(body), 'Heftverweis mit neuer Nummer (K1-7 Addieren / K1-9 Subtrahieren)');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('b8_rechengeschichten', run).catch(e => { console.error(e); process.exit(1); });
