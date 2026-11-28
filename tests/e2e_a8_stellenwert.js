/* E2E-Test für A8 Stellenwert: node tests/e2e_a8_stellenwert.js [--shots] [--webkit]
   Prüft die Komponente (Material und Stellentafel synchron, Bündeln/Wechseln unter 1 s, gleicher Maßstab), jede Übungsform mit richtigen
   und falschen Antworten, das Partnerspiel Tausch-Laden und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'a8_stellenwert.html');
groups.push(['.a8-mat', '.a8-side'], ['.a8-code', '.a8-mat'], ['.ld-top', '.ld-panels'], ['.ld-panels', '.ld-goal'], ['.pv-zone-h', '.pv-zone-z'], ['.pv-zone-z', '.pv-zone-e'], ['.pv-zone-e', '.pv-tab'], ['.a8-zone', '.stage']);

const F = (page, expr) => page.evaluate(e => { const f = LA.PlaceValue.last; return eval(e); }, expr);
const st = page => F(page, '({ h: f.s.h, z: f.s.z, e: f.s.e })');
const setS = (page, s) => page.evaluate(s => { LA.PlaceValue.last.setState(s); }, s);
const idle = page => page.waitForFunction(() => !LA.PlaceValue.last.busy && !document.querySelector('.is-merge'));
const plus = async (page, k, n) => { for (let i = 0; i < n; i++) await page.locator(`[data-k="${k}"] .pv-plus`).first().click(); };
const minus = async (page, k, n) => { for (let i = 0; i < n; i++) await page.locator(`[data-k="${k}"] .pv-minus`).first().click(); };
const bundle = async (page, k) => { await page.locator(`.pv-zone-${k} .pv-bundle`).click(); await page.waitForTimeout(60); await idle(page); };
const unbundle = async (page, k) => { await page.locator(`.pv-zone-${k} .pv-unbundle`).click(); await page.waitForTimeout(60); await idle(page); };
const dragDot = async (page, from, to) => {
  const a = await page.locator(`.pv-col-${from} .pv-dot`).first().boundingBox(), b = await page.locator(`.pv-col-${to} .pv-cell`).boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 12, a.y + a.height / 2 + 6, { steps: 3 }); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 5 }); await page.mouse.up();
};
const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: t.solution, rep: !!t.rep, data: JSON.parse(JSON.stringify(t.data)), type: t.answerType, hints: t.hints.map(h => h.text), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const type = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); await page.locator('.np-ok').click(); };
const confirm = page => page.locator('.np-ok:visible, .confirm-box .btn').first().click();
const auto = async page => { await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task))); await confirm(page); };
/* nach gezeigter Lösung: „Verstanden“; nach drei Fehlern bietet die Eule Leichteres an → „Nein, weiter“ (letzter Knopf) */
const next = async page => { const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else await page.locator('.confirm-box .btn, .np-ok:visible').last().click(); };
const finishRound = async page => { while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; } await auto(page); } };
const until = async (page, pred, max) => { for (let i = 0; i < (max || 30); i++) { const t = await task(page); if (!t.rep && pred(t)) return t; await auto(page); } throw new Error('Aufgabe nicht gefunden'); };
const lastLog = page => page.evaluate(() => { const l = LA.shell.session.pdata.log; return l[l.length - 1]; });
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const done = page => page.locator('.entry .btn-go').click();
const AGAIN = 'Schau noch einmal genau hin.';
const val = s => 100 * s.h + 10 * s.z + s.e;

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Legen und Schreiben', 'Bündel-Werkstatt', 'Zahl in Material', 'Geheimschrift', 'Verschiedene Darstellungen', 'Plättchen verschieben', 'Mal 10 und durch 10', 'Tausch-Laden'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Plättchen-Forscher'), 'Fuchs: Plättchen-Forscher');

  section('Komponente: Material und Stellentafel (Legen und Schreiben)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=frei&stufe=3');
  eq([await page.locator('.pv-zone').count(), await page.locator('.pv-col').count()], [3, 3], 'H, Z, E als Material und als Stellentafel nebeneinander');
  if (full) await shotAll(page, 'frei_leer');
  await plus(page, 'e', 12);
  eq(await st(page), { h: 0, z: 0, e: 12 }, '12 Einer gelegt');
  eq([await page.locator('.pv-zone-e .pv-piece').count(), await page.locator('.pv-col-e .pv-dot').count()], [12, 12], 'Material und Stellentafel zeigen dasselbe');
  eq(await page.locator('.a8-live').textContent(), '0 H 0 Z 12 E = 12', 'Schreibweise und Zahl');
  eq(await page.locator('.a8-note').textContent(), 'Du hast 10 oder mehr in einer Spalte. Bündle sie.', 'Hinweis auf das Bündeln');
  ok(await page.locator('.pv-zone-e .pv-bundle.is-ready').count() === 1 && await page.locator('.pv-zone-z .pv-bundle').isDisabled(), 'Bündeln nur dort möglich, wo 10 liegen');
  await bundle(page, 'e');
  eq(await st(page), { h: 0, z: 1, e: 2 }, '10 Einer → 1 Zehner');
  const ms = await F(page, 'f.lastExchangeMs');
  ok(ms > 200 && ms < 1000, 'Bündel-Animation unter 1 s (' + Math.round(ms) + ' ms)');
  eq([await page.locator('.pv-zone-z .pv-piece').count(), await page.locator('.pv-col-z .pv-dot').count(), await page.locator('.pv-col-e .pv-dot').count()], [1, 1, 2], 'beide Ansichten synchron nach dem Bündeln');
  const ratio = await page.evaluate(() => { const hgt = s => document.querySelector(s).getBoundingClientRect().height; return hgt('.pv-zone-z .pv-piece rect') / hgt('.pv-zone-e .pv-piece'); });
  ok(ratio > 9.3 && ratio < 10.7, 'gleicher Maßstab: eine Stange ist so lang wie 10 Würfel (' + ratio.toFixed(2) + ')');
  eq(await page.locator('.a8-note').textContent(), '', 'gebündelt: kein Hinweis mehr');
  await unbundle(page, 'z');
  eq(await st(page), { h: 0, z: 0, e: 12 }, 'Wechseln: 1 Zehner → 10 Einer');
  await page.locator('.a8-tools .btn', { hasText: 'Aufräumen' }).click(); await page.waitForTimeout(100); await idle(page);
  eq(await st(page), { h: 0, z: 1, e: 2 }, 'Aufräumen bündelt alles');
  await page.locator('.pv-zone-h .pv-pic').click();
  eq((await st(page)).h, 1, 'Antippen des Feldes legt ein Teil');
  await unbundle(page, 'h');
  eq(await st(page), { h: 0, z: 11, e: 2 }, '1 Hunderter → 10 Zehner');
  if (full) await shotAll(page, 'frei_material');
  await minus(page, 'e', 1);
  eq((await st(page)).e, 1, '„−“ nimmt ein Teil weg');
  await page.locator('.pv-zone-e .pv-plus').focus();
  await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  eq((await st(page)).e, 3, 'Tastatur: Enter auf „+“ legt Teile, der Fokus bleibt');
  await page.locator('.a8-tools .btn', { hasText: 'Zahlwort zeigen' }).click();
  eq(await page.locator('.a8-word span').textContent(), 'hundertdreizehn', 'Zahlwort zur gelegten Zahl');
  if (full) await shotAll(page, 'frei_zahlwort');
  await page.locator('.a8-tools .btn', { hasText: 'Leeren' }).click();
  eq(await st(page), { h: 0, z: 0, e: 0 }, 'Leeren');
  await plus(page, 'z', 30); await plus(page, 'e', 30); await plus(page, 'h', 10);
  ok(await page.locator('.pv-zone-z .pv-plus').isDisabled() && await page.locator('.pv-zone-h .pv-plus').isDisabled(), 'Obergrenzen: 30 Zehner, 30 Einer, 10 Hunderter');
  if (full) await shotAll(page, 'frei_voll');
  await page.goto(URL0 + '?embed=1&profil=S&modus=frei&stufe=1');
  eq(await page.locator('.pv-zone').count(), 2, 'Stufe 1: nur Zehner und Einer');
  await page.goto(URL0 + '?werkzeug=1');
  ok(await page.locator('.pv-zone').count() === 3 && await page.locator('.a8-tools').count() === 1, 'Werkzeugmodus zeigt das Material');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Bündel-Werkstatt');
  await start(page, '?embed=1&profil=S&modus=buendeln&stufe=2&seed=1&runde=20');
  t = await until(page, x => x.data.start.z > 0);
  eq(await st(page), t.data.start, 'ungebündelte Menge liegt bereit');
  eq(await page.locator('.pv-plus').count(), 0, 'kein Dazulegen: nur Bündeln und Wechseln');
  if (full) await shotAll(page, 'buendeln');
  await type(page, Number(String(t.data.start.z) + String(t.data.start.e)));
  eq([await errs(page), await bubble(page)], [['NICHT_GEBUENDELT'], AGAIN], 'Ziffern hintereinander geschrieben → NICHT_GEBUENDELT, orange Rückmeldung');
  await type(page, Number(String(t.data.start.z) + String(t.data.start.e)));
  eq(await bubble(page), t.hints[0], 'Hilfe 1');
  ok(await page.locator('.pv-zone.is-hl').count() === 1, 'Hilfe 1 hebt die Spalte hervor');
  if (full) await shotAll(page, 'buendeln_hilfe1');
  while (await page.locator('.pv-zone-e .pv-bundle:not([disabled])').count()) await bundle(page, 'e');
  eq(await st(page), t.data.tidy, 'gebündelt');
  await type(page, t.solution);
  eq(await bubble(page), `Richtig. Gebündelt sind es ${t.data.vars.text}. Das ist ${t.solution}.`, 'Lob nennt die gebündelte Darstellung');
  if (full) await shotAll(page, 'buendeln_richtig');
  await confirm(page);
  t = await until(page, () => true);
  await type(page, t.solution);
  ok((await bubble(page)).includes('Bündle beim nächsten Mal alles'), 'richtig ohne Bündeln: Tipp statt Fehler');
  eq([(await lastLog(page)).ok, (await lastLog(page)).obs], [true, ['NICHT_GEBUENDELT']], 'Beobachtung im Protokoll');
  await confirm(page);
  t = await until(page, () => true);
  await page.locator('.top .help').click(); await page.locator('.top .help').click();
  await page.waitForFunction(s => { const f = LA.PlaceValue.last; return !f.busy && f.s.z === s.z && f.s.e === s.e; }, t.data.tidy);
  eq(await bubble(page), t.hints[1], 'Hilfe 2 zeigt den Weg und nennt die Lösung');
  await finishRound(page);
  await start(page, '?embed=1&profil=S&modus=buendeln&stufe=3&seed=3&runde=30');
  t = await until(page, x => x.data.start.z >= 15 && x.data.start.e >= 15, 30);
  if (full) await shotAll(page, 'buendeln_1000');
  await bundle(page, 'z'); await bundle(page, 'e');
  eq(val(await st(page)), t.solution, 'Bündeln ändert die Zahl nicht');
  await start(page, '?embed=1&profil=S&modus=buendeln&stufe=4&seed=2&runde=30');
  t = await until(page, x => x.kind === 'weg');
  if (full) await shotAll(page, 'buendeln_wegnehmen');
  await unbundle(page, 'z');
  await minus(page, 'e', t.data.b);
  eq(val(await st(page)), t.solution, 'Wechseln und Wegnehmen am Material');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig. Es bleiben'), 'Lob: ' + await bubble(page));
  await confirm(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('3 Zahl in Material');
  await start(page, '?embed=1&profil=S&modus=material&stufe=3&seed=1&runde=30');
  t = await until(page, x => x.kind === 'zahl' && x.data.c.h !== x.data.c.e);
  if (full) await shotAll(page, 'material');
  await setS(page, { h: t.data.c.e, z: t.data.c.z, e: t.data.c.h });
  await done(page);
  eq([await errs(page), await bubble(page)], [['STELLE_VERTAUSCHT'], AGAIN], 'Hunderter und Einer vertauscht → STELLE_VERTAUSCHT');
  ok(await page.locator('.a8-mat.fb-again').count() === 1, 'Material orange markiert');
  if (full) await shotAll(page, 'material_nochmal');
  await setS(page, { h: 0, z: 0, e: 0 });
  await plus(page, 'h', t.data.c.h); await plus(page, 'z', t.data.c.z); await plus(page, 'e', t.data.c.e);
  await done(page);
  eq(await bubble(page), `Richtig. ${t.data.vars.text} sind ${t.data.n}. Weniger Teile geht nicht.`, 'Lob bei wenigsten Teilen');
  ok(await page.locator('.a8-mat.fb-ok').count() === 1, 'Material grün markiert');
  if (full) await shotAll(page, 'material_richtig');
  await confirm(page);
  t = await until(page, () => true);
  await setS(page, { h: t.data.c.h, z: t.data.c.z - 1, e: t.data.c.e + 10 });
  await done(page);
  ok((await bubble(page)).includes('Mit Bündeln brauchst du weniger Teile'), 'richtig, aber nicht gebündelt: Tipp');
  eq((await lastLog(page)).obs, ['NICHT_GEBUENDELT'], 'Beobachtung NICHT_GEBUENDELT');
  await confirm(page);
  t = await until(page, x => x.kind === 'wort');
  ok(await page.locator('.a8-zone .ibtn').count() === 1 && (await page.locator('.prompt').textContent()).includes(t.data.wort), 'Zahlwort mit Vorlese-Knopf');
  if (full) await shotAll(page, 'material_zahlwort');
  await page.locator('.top .help').click(); await page.locator('.top .help').click();
  await page.waitForFunction(n => LA.PlaceValue.last.getValue().total === n, t.data.n);
  eq(await st(page), t.data.c, 'Hilfe 2 legt die Zahl vor');
  await finishRound(page);
  await start(page, '?embed=1&profil=F&modus=material&stufe=1&seed=1');
  t = await task(page);
  eq(await page.locator('.pv-zone').count(), 2, 'bis 20: Zehner und Einer');
  await plus(page, 'e', t.data.n);
  if (full) await shotAll(page, 'material_F_wuerfel');
  await done(page);
  ok((await bubble(page)).includes('gleich eine Stange'), 'alles mit Würfeln gelegt: Tipp');
  eq((await lastLog(page)).obs, ['ZAEHLT_WUERFEL'], 'Beobachtung ZAEHLT_WUERFEL');
  await confirm(page); await finishRound(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('4 Geheimschrift');
  await start(page, '?embed=1&profil=S&modus=geheim&stufe=4&seed=1&runde=20');
  t = await until(page, () => true);
  eq(await page.locator('.a8-code').textContent(), t.data.code, 'Geheimschrift groß angezeigt');
  ok(!(await page.locator('.pv-table').isVisible()), 'Stellentafel erst als Hilfe');
  if (full) await shotAll(page, 'geheim');
  const noZero = Number([t.data.d.h, t.data.d.z, t.data.d.e].filter(x => x).join(''));
  await type(page, noZero);
  eq(await errs(page), ['NULL_FEHLT'], 'Null vergessen → NULL_FEHLT');
  await type(page, noZero);
  ok(await page.locator('.pv-table').isVisible(), 'Hilfe 1 zeigt die Stellentafel');
  eq(await bubble(page), t.hints[0], 'Hilfe 1');
  if (full) await shotAll(page, 'geheim_hilfe1');
  await type(page, noZero);
  await page.waitForFunction(n => LA.PlaceValue.last.getValue().total === n, t.data.n);
  eq(await bubble(page), t.hints[1], 'Hilfe 2 nennt die Lösung');
  if (full) await shotAll(page, 'geheim_hilfe2');
  await finishRound(page);

  section('5 Verschiedene Darstellungen');
  await start(page, '?embed=1&profil=S&modus=arten&stufe=3&seed=1');
  t = await task(page);
  eq(await st(page), t.data.reps[0], 'die gebündelte Darstellung liegt bereit');
  const keep = page.locator('.a8-zone .btn', { hasText: 'Merken' });
  await keep.click(); await keep.click();
  eq([await page.locator('.a8-found .tag').count(), await page.locator('.toast').textContent()], [1, 'Diese Art hast du schon.'], 'dieselbe Art zählt nur einmal');
  await unbundle(page, 'z'); await keep.click();
  await plus(page, 'e', 1); await keep.click();
  eq([await page.locator('.a8-found .tag').count(), await page.locator('.toast').textContent()], [2, `Das sind ${t.data.n + 1}, nicht ${t.data.n}.`], 'falsche Zahl wird nicht gemerkt');
  await minus(page, 'e', 1);
  await done(page);
  eq(await bubble(page), AGAIN, 'zwei Arten reichen nicht');
  await unbundle(page, 'h'); await keep.click();
  if (full) await shotAll(page, 'arten');
  await done(page);
  ok((await bubble(page)).startsWith(`Richtig. Dreimal ${t.data.n}:`), 'Lob: ' + await bubble(page));
  if (full) await shotAll(page, 'arten_richtig');
  await confirm(page); await finishRound(page);

  section('6 Plättchen verschieben');
  await start(page, '?embed=1&profil=S&modus=verschieben&stufe=3&seed=1&runde=20');
  t = await until(page, () => true);
  eq([await page.locator('.pv-zone').count(), await page.locator('.pv-col').count()], [0, 3], 'nur die Stellentafel');
  if (full) await shotAll(page, 'verschieben');
  await type(page, 2 * t.data.n0 - t.solution);
  eq(await errs(page), ['STELLE_VERTAUSCHT'], 'in die falsche Richtung gerechnet → STELLE_VERTAUSCHT');
  await dragDot(page, t.data.from, t.data.to);
  eq(await st(page), t.data.end, 'Plättchen mit dem Finger in die andere Spalte gezogen');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig. Die Zahl wird um ' + t.data.vars.diff), 'Lob: ' + await bubble(page));
  if (full) await shotAll(page, 'verschieben_richtig');
  await confirm(page); await finishRound(page);
  await start(page, '?embed=1&profil=S&modus=verschieben&stufe=2&seed=1');
  eq(await page.locator('.pv-col').count(), 2, 'bis 100: Z und E');

  section('7 Mal 10 und durch 10');
  await start(page, '?embed=1&profil=S&modus=mal10&stufe=3&seed=1&runde=20');
  t = await until(page, x => x.kind === 'mal');
  eq(await st(page), t.data.s0, 'Ausgangszahl liegt');
  if (full) await shotAll(page, 'mal10');
  await type(page, t.data.a);
  eq(await errs(page), ['NULL_FEHLT'], 'Zahl unverändert → NULL_FEHLT');
  await page.locator('.a8-zone .btn', { hasText: 'mal 10' }).click();
  eq(await st(page), t.data.s1, 'Knopf: jedes Teil rückt eine Stelle nach links');
  await type(page, t.solution);
  ok((await bubble(page)).startsWith('Richtig. Jedes Teil rückt eine Stelle nach links'), 'Lob: ' + await bubble(page));
  if (full) await shotAll(page, 'mal10_richtig');
  await confirm(page);
  t = await until(page, x => x.kind === 'durch');
  await type(page, t.solution);
  eq(await st(page), t.data.s1, 'nach der richtigen Antwort wird die Verschiebung gezeigt');
  await confirm(page); await finishRound(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('9 Plättchen-Forscher');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'finde') {
      for (const v of t.solution) await page.locator('.chip-num', { hasText: new RegExp('^' + v + '$') }).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'finde alle: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum') {
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'b').label }).click();
      eq(await bubble(page), AGAIN, 'falsche Begründung');
      await page.locator('.choice', { hasText: t.choices.find(c => c.value === 'a').label }).click();
      ok((await bubble(page)).startsWith('Richtig.'), 'Begründung: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'anzahl') {
      await plus(page, 'h', t.data.k);
      await dragDot(page, 'h', 'z');
      eq(await page.locator('.a8-found .tag').allTextContents(), [String(t.data.k * 100), String(t.data.k * 100 - 90)], 'gelegte Zahlen mit genau ' + t.data.k + ' Plättchen werden gesammelt');
      if (full) await shotAll(page, 'forscher_anzahl_sammeln');
      await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), 'anzahl: ' + await bubble(page)); await confirm(page);
    } else {
      await type(page, t.kind === 'gross' ? t.data.k : t.data.k * 100);
      eq(await errs(page), ['STELLE_VERTAUSCHT'], t.kind + ': Plättchen in die falsche Spalte gedacht → STELLE_VERTAUSCHT');
      await plus(page, t.kind === 'gross' ? 'h' : 'e', t.data.k);
      eq(val(await st(page)), t.solution, 'an der Stellentafel ausprobiert');
      await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page);
    }
  }
  eq([...kinds].sort(), ['anzahl', 'finde', 'gross', 'klein', 'warum'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('8 Tausch-Laden (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=laden&stufe=2');
  eq(await page.locator('.ld-say').textContent(), 'Kind 1 ist dran. Würfle.', 'Kind 1 beginnt');
  if (full) await shotAll(page, 'laden_start');
  let sawBundle = false, rolls = 0;
  for (let i = 0; i < 400; i++) {
    const s = await page.evaluate(() => LA.app.shop);
    if (s.phase === 'won') break;
    if (s.phase === 'roll') { await page.locator('.ld-ctrl .btn').click(); rolls++; continue; }
    if (s.phase === 'bundle') {
      if (!sawBundle) {
        sawBundle = true;
        ok((await page.locator('.ld-say').textContent()).includes('Tausche erst') && await page.locator('.ld-ctrl .btn').count() === 0, 'bei 10 oder mehr muss erst getauscht werden');
        ok(await page.locator('.ld-panel:not(.is-turn) .pv-btn:not([disabled])').count() === 0, 'das andere Kind kann nichts verändern');
        if (full) await shotAll(page, 'laden_tauschen');
      }
      await page.locator('.ld-panel.is-turn .pv-bundle:not([disabled])').first().click(); await page.waitForTimeout(760);
      continue;
    }
    await page.locator('.ld-ctrl .btn').click();
  }
  const shop = await page.evaluate(() => LA.app.shop);
  ok(shop.phase === 'won' && Math.max(...shop.totals) >= 100 && sawBundle, 'Spiel bis 100 gespielt (' + rolls + ' Würfe, Stände ' + shop.totals.join(' und ') + ')');
  ok(/^Kind [12] hat 100 erreicht\./.test(await page.locator('.ld-say').textContent()), 'Abschluss ohne Verlierer-Meldung');
  if (full) await shotAll(page, 'laden_ziel');
  await page.locator('.ld-ctrl .btn', { hasText: 'Noch einmal' }).click();
  eq((await page.evaluate(() => LA.app.shop)).totals, [0, 0], 'Noch einmal: leere Felder');
  await page.goto(URL0 + '?embed=1&profil=S&modus=laden&stufe=3');
  await page.locator('.ld-ctrl .btn').click();
  ok((await page.evaluate(() => LA.app.shop)).totals[0] % 10 === 0 && (await page.evaluate(() => LA.app.shop)).goal === 1000, 'Stufe 3: Zehner sammeln bis 1000');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Einstellungen, Auswertung, Speichern');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Bündel-Werkstatt' }).click();
  await page.locator('.level-btn', { hasText: /Bis 100$/ }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await until(page, x => x.data.start.z > 0);
  await type(page, Number(String(t.data.start.z) + String(t.data.start.e)));
  await auto(page); await finishRound(page);
  await page.locator('.result-actions .btn', { hasText: 'Andere Übung' }).click();
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Bündeln und Entbündeln'), 'Kompetenzen aus dem Manifest');
  ok((await page.locator('.t-table tbody').textContent()).includes('nicht gebündelt'), 'NICHT_GEBUENDELT erscheint bei den Fehlertypen');
  if (full) await shotAll(page, 'lehrkraft_auswertung');
  await tab(page, 'Einstellungen');
  await page.locator('select', { has: page.locator('option[value="grau"]') }).selectOption('grau');
  if (full) await shotAll(page, 'lehrkraft_einstellungen');
  await closeTeacher(page);
  await page.reload();
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Legen und Schreiben' }).click(); await page.locator('.btn-go').click();
  eq(await page.evaluate(() => getComputedStyle(document.querySelector('.pv-zone-z .pv-head')).backgroundColor), 'rgb(123, 131, 138)', 'Einstellung „einfarbig grau“ bleibt nach Neuladen erhalten');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('a8_stellenwert', run).catch(e => { console.error(e); process.exit(1); });
