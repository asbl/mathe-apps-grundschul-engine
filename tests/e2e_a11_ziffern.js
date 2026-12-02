/* E2E-Test für A11 Ziffern-Schreibkurs: node tests/e2e_a11_ziffern.js [--shots] [--webkit]
   Schreibt mit der Maus (Musterbahn auf Bildschirmkoordinaten), prüft Nachspuren (Richtung), Erkennung, gespiegelte Ziffern
   (richtig mit Hinweis), die Zahl 10, Stiftmodus (Handballen schreibt nicht), Menge, Diktat, Partnerspiel, Rätsel, Lehrkraftbereich. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'a11_ziffern.html');
groups.push(['.a11-fields', '.a11-under'], ['.a11-target', '.a11-fields'], ['.a11-fhalves', '.a11-score']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: JSON.parse(JSON.stringify(t.solution)), data: JSON.parse(JSON.stringify(t.data)), hints: t.hints.map(h => h.text), prompt: t.prompt, spoken: t.spoken }; });
const bubble = page => page.locator('.bubble-text').textContent();
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden: ' + q); };
const done = page => page.locator('.entry .btn-go:visible').click();
const AGAIN = 'Schau noch einmal genau hin.';
const listen = page => page.evaluate(() => { window.__said = []; LA.speech.speak = t => { window.__said.push(t); }; });
const said = page => page.evaluate(() => window.__said.slice());
/** Ziffer d mit der Maus in Feld i schreiben; mirror: gespiegelt, reverse: rückwärts */
async function write(page, d, i = 0, o = {}) {
  const strokes = await page.evaluate(([d, i, o]) => {
    const f = document.querySelectorAll('.sf')[i], m = f.getScreenCTM();
    return LA.Schrift.strokes(d, LA.app.forms()).map(s => (o.reverse ? s.slice().reverse() : s).map(([x, y]) => { const p = new DOMPoint(o.mirror ? 0.7 - x : x, y).matrixTransform(m); return [p.x, p.y]; }));
  }, [d, i, o]);
  for (const s of strokes) { await page.mouse.move(s[0][0], s[0][1]); await page.mouse.down(); for (const p of s.slice(1)) await page.mouse.move(p[0], p[1], { steps: 2 }); await page.mouse.up(); }
}
const strokesIn = (page, i = 0) => page.evaluate(i => LA.Schreibfeld.last && document.querySelectorAll('.sf')[i] ? LA.app.strokes[i].length : -1, i);
/** Zeiger-Ereignisse mit Zeigerart (touch/pen) ins Schreibfeld schicken */
const pointerLine = (page, type, primary = true) => page.evaluate(([type, primary]) => {
  const svg = document.querySelector('.sf'), r = svg.getBoundingClientRect(), id = type === 'pen' ? 7 : 3;
  const ev = (name, x, y) => svg.dispatchEvent(new PointerEvent(name, { bubbles: true, cancelable: true, pointerId: id, pointerType: type, isPrimary: primary, clientX: r.left + r.width * x, clientY: r.top + r.height * y }));
  ev('pointerdown', 0.3, 0.3); ev('pointermove', 0.4, 0.4); ev('pointermove', 0.5, 0.5); ev('pointerup', 0.5, 0.5);
  return LA.app.strokes[0].length;
}, [type, primary]);

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Zeig mir die Ziffer', 'Nachspuren', 'Schreiben in der Lineatur', 'Ziffer und Menge', 'Ziffern-Diktat', 'Ziffern-Fangen'], 'Standard: 6 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Ziffern-Rätsel'), 'Fuchs: Ziffern-Rätsel');

  section('1 Zeig mir die Ziffer');
  await page.goto(URL0 + '?embed=1&profil=S&modus=zeigen');
  await listen(page);
  await page.locator('.a11-pickbtn[data-n="3"]').click();
  await page.waitForFunction(() => LA.app.shown === 3, null, { timeout: 8000 });
  eq(await page.locator('.a11-verse').textContent(), 'Ein Bauch, noch ein Bauch.', 'Sprechvers zur 3');
  ok((await said(page)).pop().includes('Ein Bauch'), 'Vers wird vorgelesen');
  ok(await page.locator('.sf-anim-path').count() === 1 && await page.locator('.sf-start').count() === 1, 'Animation mit grünem Startpunkt');
  if (full) await shotAll(page, 'zeigen');
  await page.locator('.a11-pickbtn[data-n="10"]').click();
  eq(await page.locator('.sf').count(), 2, '10: zwei Felder');

  section('2 Nachspuren: Richtung, Startpunkt, Wie viele?');
  t = await seek(page, '?embed=1&profil=S&modus=spuren&stufe=1', x => x.data.n === 2);
  ok(await page.locator('.sf-arrow').count() >= 1 && await page.locator('.sf-start').count() === 1, 'Pfeile und Startpunkt');
  await write(page, 2, 0, { reverse: true });
  await done(page);
  eq([await bubble(page), await errs(page)], [AGAIN, ['RICHTUNG_SCHREIB']], 'rückwärts gefahren: RICHTUNG_SCHREIB');
  await page.locator('.a11-clear').click();
  eq(await strokesIn(page), 0, 'Wegwischen');
  await write(page, 2);
  if (full) await shotAll(page, 'spuren');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'richtig nachgefahren');
  ok(await page.locator('.a11-how').isVisible(), 'danach „Wie viele?“');
  await page.locator('.a11-howbtn:not([data-n="2"])').first().click();
  eq(await page.evaluate(() => LA.app.how), 'no', 'falsche Menge: „Zähle noch einmal“');
  ok(await page.evaluate(() => (LA.shell.round.entries[LA.shell.round.entries.length - 1].obs || []).includes('ZIFFER_MENGE')), 'ZIFFER_MENGE festgehalten');
  await page.locator('.a11-howbtn[data-n="2"]').click();
  eq(await page.evaluate(() => LA.app.how), 'ok', 'passende Menge');
  t = await seek(page, '?embed=1&profil=Fuchs&modus=spuren&stufe=1', () => true);
  eq(await page.locator('.sf-arrow').count(), 0, 'Fuchs: nur Startpunkt, keine Pfeile');
  await write(page, t.data.n === 5 ? 3 : 5); await done(page); await write(page, t.data.n === 5 ? 3 : 5); await done(page);
  ok(await page.locator('.sf-arrow').count() >= 1, 'Hilfe 1 blendet die Pfeile ein');

  section('3 Schreiben: Erkennung, gespiegelt, falsch, 10');
  t = await seek(page, '?embed=1&profil=S&modus=schreiben&stufe=2', x => x.data.n === 7);
  eq(await page.locator('.sf-tpl').count(), 0, 'ohne Vorlage');
  await write(page, 7, 0, { mirror: true });
  await done(page);
  const b1 = await bubble(page);
  ok(b1.startsWith('Richtig, eine 7') && b1.includes('andere Richtung'), 'gespiegelte 7: richtig mit freundlichem Hinweis');
  ok(await page.evaluate(() => (LA.shell.round.entries[LA.shell.round.entries.length - 1].obs || []).includes('SPIEGEL') && !LA.shell.round.entries[LA.shell.round.entries.length - 1].err.length), 'SPIEGEL nur festgehalten, nicht als Fehler');
  ok(!(await page.locator('.fb-again').count()), 'nicht als falsch markiert');
  t = await seek(page, '?embed=1&profil=S&modus=schreiben&stufe=2', x => x.data.n === 6);
  await write(page, 9); await done(page);
  eq([await bubble(page), await errs(page)], [AGAIN, ['FORM']], 'andere Ziffer geschrieben: FORM');
  await page.locator('.a11-clear').click();
  await write(page, 6);
  if (full) await shotAll(page, 'schreiben');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), '6 erkannt');
  t = await seek(page, '?embed=1&profil=S&modus=schreiben&stufe=3', x => x.data.n === 10);
  eq(await page.locator('.sf').count(), 2, '10: zwei Felder nebeneinander');
  await write(page, 1, 0); await write(page, 0, 1);
  if (full) await shotAll(page, 'zehn');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), '10 geschrieben');

  section('Stiftmodus: Handballen und Finger schreiben nicht');
  await page.goto(URL0 + '?embed=1&profil=S&modus=schreiben&stufe=1&seed=1');
  eq(await pointerLine(page, 'touch', false), 0, 'ohne Stiftmodus: zweiter Finger (Handballen) zählt nicht');
  eq(await pointerLine(page, 'touch', true), 1, 'ohne Stiftmodus: Finger schreibt');
  await page.evaluate(() => { LA.profiles.settings.app.stift = true; LA.profiles.save(); });
  await page.goto(URL0 + '?embed=1&profil=S&modus=schreiben&stufe=1&seed=1');
  eq(await pointerLine(page, 'touch', true), 0, 'Stiftmodus: Finger und Handballen schreiben nicht');
  eq(await pointerLine(page, 'pen', true), 1, 'Stiftmodus: der Stift schreibt');
  await page.evaluate(() => { LA.profiles.settings.app.stift = false; LA.profiles.save(); });

  section('4 Ziffer und Menge');
  t = await seek(page, '?embed=1&profil=S&modus=menge&stufe=2', x => x.data.kind === 'wahl');
  await page.locator(`.a11-opt:not([data-n="${t.data.n}"])`).first().click(); await done(page);
  eq([await bubble(page), await errs(page)], [AGAIN, ['ZIFFER_MENGE']], 'falsches Bild: ZIFFER_MENGE');
  await page.locator(`.a11-opt[data-n="${t.data.n}"]`).click(); await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'passendes Bild');
  t = await seek(page, '?embed=1&profil=S&modus=menge&stufe=1', x => x.data.kind === 'schreib' && x.data.n === 4);
  ok(await page.locator('.a11-pic svg').count() === 1, 'Bild zur Zahl');
  if (full) await shotAll(page, 'menge');
  await write(page, 4); await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Zahl zum Bild geschrieben');

  section('5 Diktat');
  await page.goto(URL0 + '?embed=1&profil=S&modus=diktat&stufe=1&seed=3');
  await listen(page);
  t = await task(page);
  ok(!/\d/.test(await page.locator('.prompt').first().textContent()), 'die Zahl steht nirgends');
  await page.locator('.a11-listen').click();
  eq((await said(page)).pop(), 'Schreibe die ' + t.data.vars.nw + '.', 'Lautsprecher: „Schreibe die …“');
  await write(page, t.data.n); await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'nach Diktat geschrieben');

  section('6 Ziffern-Fangen (zu zweit)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=fangen');
  await page.waitForSelector('.a11-fwrite .sf');
  ok(await page.locator('.a11-fkey').first().isDisabled(), 'Tasten für Kind B erst nach dem Schreiben');
  await page.mouse.click(300, 400);
  await page.locator('.a11-fgo').click();
  ok((await page.locator('.prompt').textContent()).includes('nicht lesen'), 'Kritzel: „Die Eule kann die Ziffer nicht lesen“');
  await write(page, 7);
  if (full) await shotAll(page, 'fangen');
  await page.locator('.a11-fgo').click();
  eq(await page.evaluate(() => LA.app.fangen.read), 7, 'die Eule liest eine 7');
  await page.locator('.a11-fkey[data-d="7"]').click();
  eq(await page.evaluate(() => [LA.app.fangen.round, LA.app.fangen.good]), [1, 1], 'Kind B hat richtig gelesen');
  await page.locator('.a11-fgo').click();
  eq(await page.evaluate(() => LA.app.fangen.who), 1, 'Rollen getauscht');

  section('7 Ziffern-Rätsel (Fuchs)');
  t = await seek(page, '?embed=1&profil=Fuchs&modus=raetsel&stufe=4', x => x.kind === 'einstrich');
  for (const d of t.solution) await page.locator(`.a11-dig[data-d="${d}"]`).click();
  if (full) await shotAll(page, 'raetsel');
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Ein-Strich-Ziffern: ' + t.solution.join(', '));
  t = await seek(page, '?embed=1&profil=Fuchs&modus=raetsel&stufe=4', x => x.kind === 'spiegel');
  await page.locator('.a11-mirrorbtn').click();
  ok(await page.locator('.a11-digs').evaluate(e => e.classList.contains('is-mirror')), 'Knopf „Spiegeln“ zeigt die Ziffern gespiegelt');
  for (const d of t.solution) await page.locator(`.a11-dig[data-d="${d}"]`).click();
  await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Spiegel-Ziffern: ' + t.solution.join(', '));
  t = await seek(page, '?embed=1&profil=Fuchs&modus=raetsel&stufe=4', x => x.kind === 'strichmehr');
  ok(await page.locator('.a11-mehr-extra').count() === 1, 'Ziffer mit orangem Zusatzstrich');
  await page.locator(`.a11-dig[data-d="${t.solution[0]}"]`).click(); await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'ein Strich mehr: ' + t.data.a + ' → ' + t.data.b);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Nichtleser, Linkshänder');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0 + '?embed=1&profil=S&nichtleser=1&modus=spuren&stufe=1&seed=2');
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  ok(await page.locator('.a11-clear').evaluate(b => b.classList.contains('is-sym')) && await page.locator('.entry .btn-go').evaluate(b => b.classList.contains('is-sym')), 'Knöpfe als Symbole');
  t = await task(page);
  ok(t.spoken.includes('Haken'), 'eigener Vorlesetext (Haken statt „Fertig“)');
  if (full) await shotAll(page, 'nichtleser');
  await page.evaluate(() => { LA.profiles.settings.app.hand = 'links'; LA.profiles.save(); });
  t = await seek(page, '?embed=1&profil=S&modus=spuren&stufe=3', x => x.data.n === 0);
  ok(await page.locator('.a11-rest.is-left').count() === 1, 'Linkshänder: Handauflage links');
  await write(page, 0, 0, { reverse: true }); await done(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Linkshänder: 0 im Uhrzeigersinn ist richtig');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  const tile = page.locator('.mode-tile', { hasText: 'Schreiben in der Lineatur' });
  await tile.click(); if (!(await page.locator('.btn-go').count()) && !(await page.locator('.round').count())) await tile.click();
  if (await page.locator('.btn-go').count()) await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  for (let k = 0; k < 20 && await page.locator('.round').count(); k++) {
    if (await page.evaluate(() => !LA.shell.round.task)) { const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else await page.locator('.confirm-box .btn, .entry .btn-go:visible').last().click(); continue; }
    const n = await page.evaluate(() => LA.shell.task.data.n);
    for (let i = 0; i < String(n).length; i++) await write(page, +String(n)[i], i);
    await done(page);
    const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else if (await page.locator('.confirm-box .btn').count()) await page.locator('.confirm-box .btn').last().click();
  }
  ok(await page.locator('.result').count() === 1, 'ganze Runde mit Maus geschrieben: Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Auswertung');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Ziffern formklar schreiben'), 'Auswertung mit Kompetenz');
  ok(/K1-2 „Ziffern 1 bis 5“/.test(body), 'Heftverweis K1-2 (früher 26)');
  await tab(page, 'Einstellungen');
  const set = await page.locator('.t-body').textContent();
  for (const w of ['Ziffernform 1', 'Ziffernform 7', 'Ziffernform 4', 'Schreibhand', 'Strenge', 'Stiftmodus', 'Sprechverse']) ok(set.includes(w), 'Einstellung „' + w + '“');
  if (full) await shotAll(page, 'lehrkraft');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('a11_ziffern', run).catch(e => { console.error(e); process.exit(1); });
