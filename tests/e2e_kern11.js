/* E2E-Test der Kern-Erweiterung 1.1 (Q1–Q9 in LERNAPPS_ERWEITERUNG.md): node tests/e2e_kern11.js [--webkit]
   Nutzt z0_demo (Stufen nach Klasse, Komponenten Rechner/Mess-Modul/Bausteine) und a1 (mehrere Übungen, „Mehr dazu“). */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, addChild, layoutIssues, main } = require('./e2e_lib.js');
const Z0 = 'file://' + path.join(ROOT, 'dist', 'z0_demo.html');
const A1 = 'file://' + path.join(ROOT, 'dist', 'a1_plaettchenfeld.html');

/** Sprachausgabe nachbilden (Headless-Browser haben keine deutsche Stimme): Gesprochenes landet in window.__said. */
const fakeSpeech = page => page.evaluate(() => { window.__said = []; LA.speech.available = true; LA.speech.enabled = true; LA.speech._apply(); LA.speech.speak = t => { window.__said.push(String(t)); return true; }; });
const said = page => page.evaluate(() => window.__said.splice(0));

async function run(browser, name) {
  const ctx = await newContext(browser, name === 'Chromium' ? { permissions: ['microphone'] } : {});
  const page = await newPage(ctx);

  section('Q5/Q2 Lehrkraft: Klasse und „liest noch nicht“');
  await page.goto(Z0);
  await openTeacher(page);
  await addChild(page, 'Ida', 'S', 1);
  await addChild(page, 'Ben', 'S', 3);
  const rows = page.locator('.t-table tbody tr');
  eq(await rows.nth(0).locator('select[aria-label="Klasse"]').inputValue(), '1', 'Ida: Klasse 1');
  ok(await rows.nth(0).locator('.t-noread input').isChecked(), 'Klasse 1: Nichtleser-Modus automatisch an (X6)');
  ok(!(await rows.nth(1).locator('.t-noread input').isChecked()), 'Klasse 3: Nichtleser-Modus aus');
  ok(await page.locator('.t-voice').count() === 1, 'Hinweis: keine deutsche Vorlesestimme (mit Anleitung)');
  ok((await page.locator('.t-voice').textContent()).includes('iPad'), 'Anleitung für iPad/Android/Windows');
  await tab(page, 'Einstellungen');
  ok(await page.locator('.t-check', { hasText: 'Klasse 1 automatisch im Nichtleser-Modus' }).locator('input').isChecked(), 'Einstellung Nichtleser Klasse 1: an');
  ok(!(await page.locator('.t-check', { hasText: 'Sprachaufnahmen' }).locator('input').isChecked()), 'Einstellung Sprachaufnahmen: aus (X6)');
  await closeTeacher(page);

  section('Q5 Stufen nach Klasse');
  await page.locator('.profile-tile', { hasText: 'Ben' }).click();
  eq(await page.locator('.level-btn b').allTextContents(), ['3', '4'], 'Klasse 3: Stufen der Klasse 2–3 (Nummern bleiben)');
  eq(await page.locator('.level-btn.is-sel b').textContent(), '3', 'ohne Stand: erste Stufe der eigenen Klasse gewählt');
  await page.locator('.level-more').click();
  eq(await page.locator('.level-btn').count(), 4, '„Mehr Stufen“ zeigt alle');
  ok(!(await page.evaluate(() => document.body.classList.contains('noread'))), 'Ben: kein Nichtleser-Modus');
  await page.locator('.top .top-btn').first().click();      // zurück
  await page.locator('.profile-tile', { hasText: 'Ida' }).click();
  eq(await page.locator('.level-btn b').allTextContents(), ['1', '2'], 'Klasse 1: Stufen 1 und 2');

  section('Q2 Nichtleser: Symbole, Vorlesen');
  ok(await page.evaluate(() => document.body.classList.contains('noread')), 'Ida: Nichtleser-Modus aktiv');
  ok(await page.locator('.btn-go.is-sym svg').count() === 1, '„Los“ als Symbol ▶');
  eq(await page.locator('.btn-go').getAttribute('aria-label'), 'Los', 'Symbol-Knopf behält die Beschriftung für Vorlesehilfen');

  section('Q2 Nichtleser in a1: erstes Tippen liest vor, zweites startet');
  await page.goto(A1 + '?nichtleser=1&profil=S');
  await page.locator('.profile-tile').last().click();
  await fakeSpeech(page);
  await page.evaluate(() => LA.shell.showHome());
  ok((await said(page)).some(t => t.includes('Tippe auf ein Bild')), 'Begrüßung in der Vorlese-Fassung (spoken)');
  ok(await page.locator('.mode-tile .mode-sym svg').count() >= 5, 'Übungen mit Bildsymbolen');
  const tile = page.locator('.mode-tile').nth(1), title = await tile.locator('.mode-title').textContent();
  await tile.click();
  eq(await page.evaluate(() => LA.shell.screen), 'home', 'erstes Tippen startet nicht');
  ok((await said(page)).includes(title), 'erstes Tippen liest den Titel vor („' + title + '“)');
  await tile.click();
  eq(await page.evaluate(() => LA.shell.screen), 'round', 'zweites Tippen startet die Übung');
  const s1 = await said(page);
  ok(s1.length >= 1, 'Aufgabe wird beim Erscheinen vorgelesen: „' + (s1[0] || '') + '“');
  if (await page.locator('.np-ok').count()) {
    ok(await page.locator('.np-ok.is-sym').count() === 1, 'Ziffernblock: ✓ statt „OK“');
    await page.locator('.np-key', { hasText: /^9$/ }).click(); await page.locator('.np-key', { hasText: /^9$/ }).click();
    await page.locator('.np-ok').click();
    ok((await said(page)).some(t => t.includes('Versuche es noch einmal')), 'Rückmeldung wird gesprochen (Vorlese-Fassung)');
  }
  await page.evaluate(() => { const s = LA.shell; s.round.size = 1; while (s.screen === 'round') { const r = s.round; if (!r.task) { s.nextTask(); continue; } r.help(); r.help(); s.nextTask(); } });
  ok(await page.locator('.result-actions .btn.is-sym').count() === 2, 'Ergebnis: ↺ und Haus als Symbole');
  await page.waitForTimeout(700);
  if (name === 'Chromium') { const issues = await layoutIssues(page); ok(!issues.length, 'Layout Ergebnis (Nichtleser): ' + issues.join('; ')); }

  section('Q7 Mehr dazu');
  await page.goto(A1 + '?profil=F');
  await page.locator('.profile-tile').last().click();
  ok(await page.locator('.top-btn.more').count() === 1, 'Knopf „Mehr dazu“ in der Kopfzeile');
  await page.locator('.top-btn.more').click();
  eq(await page.locator('.related-link').evaluateAll(a => a.map(x => x.getAttribute('href'))), ['a2_rechenrahmen20.html?profil=F', 'a4_zahlenhaus.html?profil=F', 'b1_zehneruebergang.html?profil=F'], 'Nachbar-Apps mit relativen Links (Lernweg bleibt)');
  await page.locator('.related-dlg .btn').click();
  await page.goto(Z0);
  eq(await page.locator('.top-btn.more').count(), 0, 'ohne „related“ kein Knopf');
  await page.goto(A1 + '?embed=1');
  eq(await page.locator('.top-btn.more').count(), 0, 'eingebettet ohne Knopf');

  section('Q3 Bildnachweis');
  await page.goto(Z0 + '?profil=S');
  await page.locator('.profile-tile').last().click();
  eq(await page.locator('.info-btn').count(), 0, 'ohne Bilder kein ⓘ');
  await page.evaluate(() => { LA.data.symbole = { apfel: { word: 'Apfel', src: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=', changes: ['verkleinert (128 px)'], attribution: 'symbole.urff.app' } }; LA.shell.showHome(); });
  await page.locator('.info-btn').click();
  ok((await page.locator('.credits-dlg').textContent()).includes('Bilder: symbole.urff.app · CC BY 4.0'), 'ⓘ: „Bilder: symbole.urff.app · CC BY 4.0“');
  eq(await page.locator('.credits-dlg a').evaluateAll(a => a.map(x => x.href)), ['https://symbole.urff.app/', 'https://creativecommons.org/licenses/by/4.0/deed.de'], 'Sammlung und Lizenz verlinkt');
  ok((await page.locator('.credits-dlg').textContent()).includes('Änderungen: verkleinert (128 px)') && (await page.locator('.credits-dlg').textContent()).includes('Apfel'), 'Änderungen und verwendete Symbole');
  ok(await page.evaluate(() => LA.symbol('apfel').tagName === 'IMG' && LA.symbol('birne') === null), 'LA.symbol: Bild oder null (eigene Zeichnung)');
  await page.locator('.credits-dlg .btn').click();

  section('Q1 Ziffernblock gruppiert ab fünf Stellen');
  const disp = await page.evaluate(() => { const box = document.createElement('div'); document.body.append(box); const np = new LA.Numpad(box, { maxLen: 7 }); for (const d of '743209') np.type(d); const r = [np.display.textContent, np.value]; np.destroy(); return r; });
  eq(disp, ['743 209', 743209], 'Anzeige 743 209, Wert 743209');

  section('Q9 Taschenrechner');
  const calc = await page.evaluate(() => {
    const box = document.createElement('div'); document.body.append(box);
    const c = new LA.Calculator(box, {});
    const press = k => [...box.querySelectorAll('.calc-key')].find(b => b.textContent === k).click();
    for (const k of ['4', '8', '0', '5', '+', '1', '9', '5', '=']) press(k);
    const shown = box.querySelector('.calc-main').textContent, top = box.querySelector('.calc-expr').textContent;
    for (const k of ['·', '9', '=']) press(k);
    const chain = box.querySelector('.calc-main').textContent;
    c.enable(false); press('7');
    const off = [box.querySelector('.calc-main').textContent, box.querySelector('.calc-key').disabled];
    const u = c.usage(); box.remove();
    return { shown, top, chain, off, u };
  });
  eq([calc.shown, calc.top, calc.chain], ['5000', '4805 + 195 =', '45 000'], 'Rechnen, Anzeige gruppiert, Weiterrechnen mit dem Ergebnis');
  eq([calc.u.used, calc.u.count, calc.u.entries[0].expr], [true, 2, '4805 + 195'], 'Protokoll: benutzt, wofür');
  eq(calc.off, ['aus', true], 'ausschaltbar je Aufgabe');

  section('Q6 Mess-Modul');
  await page.evaluate(() => { const box = document.createElement('div'); box.id = 'mbox'; box.style.cssText = 'position:fixed;left:10px;top:60px;z-index:99;background:#fff'; document.body.append(box); window.__sheet = new LA.Measure.Sheet(box, { grid: 'karo', widthMm: 120, heightMm: 60 }); });
  const r = await page.locator('#mbox svg').boundingBox(), k = await page.evaluate(() => LA.Measure.scale.px / 10);
  ok(await page.locator('#mbox .ms-note').isVisible(), 'ohne Kalibrierung: Hinweis „Bildschirm-cm“');
  await page.mouse.move(r.x + 10 * k, r.y + 20 * k); await page.mouse.down();
  await page.mouse.move(r.x + 40 * k, r.y + 21 * k, { steps: 4 }); await page.mouse.move(r.x + 71 * k, r.y + 19 * k, { steps: 4 }); await page.mouse.up();
  const seg = await page.evaluate(() => window.__sheet.getValue().segments);
  eq(seg, [{ a: { x: 10, y: 20 }, b: { x: 70, y: 20 } }], 'Strecke gezogen, an Karopunkten eingerastet (6 cm)');
  ok((await page.locator('#mbox .ms-len').textContent()) === '6 cm', 'Länge wird angezeigt');
  eq(await page.evaluate(() => [window.__sheet.undo(), window.__sheet.getValue().segments.length, window.__sheet.redo(), window.__sheet.getValue().segments.length]), [true, 0, true, 1], 'Rückgängig und Wiederholen');
  await page.evaluate(() => { window.__sheet.setSnap(false); });
  await page.mouse.move(r.x + 10 * k, r.y + 40 * k); await page.mouse.down(); await page.mouse.move(r.x + 43 * k, r.y + 40 * k, { steps: 5 }); await page.mouse.up();
  eq(await page.evaluate(() => Math.round(LA.Measure.dist(...Object.values(window.__sheet.getValue().segments[1])))), 33, 'ohne Einrasten: millimetergenau');
  const cal = await page.evaluate(() => { const box = document.createElement('div'); document.body.append(box); const c = LA.Measure.calibrator(box); c.px = 45; box.querySelector('.btn-primary').click(); const sc = LA.Measure.scale; window.__sheet.render(); const res = [sc.px, sc.calibrated, document.querySelector('#mbox .ms-note').hidden, !!localStorage.getItem('ggs-lernapps:device:scale')]; LA.Measure.setScale(null); box.remove(); return res; });
  eq(cal, [45, true, true, true], 'Kalibrierung gespeichert (je Gerät), Hinweis verschwindet');
  await page.evaluate(() => document.getElementById('mbox').remove());

  section('Q8 Begründungsbausteine');
  await fakeSpeech(page);
  const rs = await page.evaluate(() => {
    document.body.classList.add('noread'); LA.shell.session.noread = true;
    const box = document.createElement('div'); document.body.append(box);
    const r = new LA.Reasons(box, { max: 2, blocks: [{ id: 'a', text: 'Die Zahlen sind getauscht.' }, { id: 'b', text: 'Das Ergebnis bleibt gleich.', spoken: 'Das Ergebnis bleibt gleich!' }, { id: 'c', text: 'Ich habe nachgerechnet.' }] });
    const chip = t => [...box.querySelectorAll('.rs-chip')].find(b => b.textContent === t);
    chip('Das Ergebnis bleibt gleich.').click(); chip('Die Zahlen sind getauscht.').click(); chip('Ich habe nachgerechnet.').click();
    const v1 = r.getValue(), t1 = r.text();
    chip('Ich habe nachgerechnet.').click();
    const v2 = r.getValue(), rec = !!box.querySelector('.rec-btn'); box.remove();
    LA.shell.session.noread = false; document.body.classList.remove('noread');
    return { v1, t1, v2, rec };
  });
  eq([rs.v1, rs.t1, rs.v2], [['a', 'c'], 'Die Zahlen sind getauscht. Ich habe nachgerechnet.', ['a']], 'Bausteine wählen (höchstens 2), abwählen');
  ok((await said(page)).includes('Das Ergebnis bleibt gleich!'), 'Nichtleser: Baustein wird vorgelesen');
  ok(!rs.rec, 'Sprachaufnahme aus: kein Aufnahme-Knopf');

  if (name === 'Chromium') {
    section('Q8 Sprachaufnahme (nur lokal, nicht exportiert)');
    await page.evaluate(() => { LA.profiles.settings.recordings = true; LA.profiles.save(); });
    const n = await page.evaluate(async () => {
      const box = document.createElement('div'); document.body.append(box);
      new LA.Reasons(box, { blocks: [{ id: 'a', text: 'x' }], record: { mode: 'tippen', task: 't1', q: 'Zahl 7' } });
      const b = box.querySelector('.rec-btn'); b.click();
      await new Promise(r => setTimeout(r, 900)); b.click();
      await new Promise(r => setTimeout(r, 600));
      box.remove();
      return (await LA.recorder.list('z0', LA.shell.session.profile.id)).length;
    });
    eq(n, 1, 'Aufnahme gespeichert (IndexedDB auf dem Gerät)');
    await openTeacher(page); await tab(page, 'Auswertung');
    await page.waitForSelector('.t-rec audio');
    ok((await page.locator('.t-rec-item').textContent()).includes('Zahl 7'), 'im Lehrkraftbereich anhörbar');
    await tab(page, 'Daten');
    const exp = await page.evaluate(() => JSON.stringify(LA.profiles.exportAll(true)));
    ok(!/blob|aufnahme|rec/i.test(exp.replace(/"recordings":true/, '')), 'Export enthält keine Aufnahmen');
    await tab(page, 'Auswertung'); await page.waitForSelector('.t-rec audio');
    await page.locator('.t-rec-item .btn').click();
    await page.waitForFunction(() => !document.querySelector('.t-rec audio'));
    ok(true, 'Aufnahme gelöscht');
    await closeTeacher(page);
  }

  section('Keine Netzaufrufe, keine Skriptfehler');
  eq(ctx.network, [], 'kein Netzzugriff');
  ok(!page.errors.length, 'keine Skriptfehler: ' + page.errors.join(' | '));
  await ctx.close();
  await browser.close();
}

main('kern11', run).catch(e => { console.error(e); process.exit(1); });
