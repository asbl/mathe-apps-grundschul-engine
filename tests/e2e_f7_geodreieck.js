/* E2E-Test für F7 Geodreieck-Werkstatt: node tests/e2e_f7_geodreieck.js [--shots] [--webkit]
   Prüft das virtuelle Geodreieck (ein Finger verschiebt, zwei Finger drehen ohne Sprung, Drehgriff, Einrasten),
   den Bleistift an der Kante, Strecke/Senkrechte/Parallele/Rechteck/Muster mit Diagnose, Begriffe, Diktat, Forscher,
   den Hinweis „Bildschirm-cm“ und die Toleranz-Einstellungen im Lehrkraftbereich. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'f7_geodreieck.html');
groups.push(['.round .coach', '.prompt-row'], ['.round .coach', '.choices']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: JSON.parse(JSON.stringify(t.solution)), data: JSON.parse(JSON.stringify(t.data)), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const auto = page => page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task)));
const next = async page => { const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else await page.locator('.confirm-box .btn, .btn-go:visible').last().click(); };
const finishRound = async page => { while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; } await auto(page); } };
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const bubble = async page => { await page.waitForFunction(() => { const b = document.querySelector('.bubble-text'); return b && b.textContent.trim(); }, null, { timeout: 4000 }).catch(() => {}); return page.locator('.bubble-text').textContent(); };
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };
const choose = (page, t, value) => page.locator('.choice', { hasText: t.choices.find(c => c.value === value).label }).first().click();
/** mm auf dem Zeichenblatt → Bildschirmpunkte */
const scr = (page, p) => page.evaluate(p => { const r = LA.app.sheet.svg.getBoundingClientRect(), k = LA.app.sheet.px; return { x: r.left + p.x * k, y: r.top + p.y * k }; }, p);
const pose = page => page.evaluate(() => Object.assign({}, LA.Geodreieck.last.pose));
const setPose = (page, p) => page.evaluate(p => LA.Geodreieck.last.setPose(p), p);
/** Mit dem Bleistift an der langen Kante von t0 bis t1 (mm ab Nullpunkt) ziehen */
async function pencil(page, t0, t1) {
  const pts = await page.evaluate(([t0, t1]) => { const f = LA.Geodreieck.frame(LA.Geodreieck.last.pose), at = t => ({ x: f.c.x + f.u.x * t - f.n.x * 2.5, y: f.c.y + f.u.y * t - f.n.y * 2.5 }); return [at(t0), at(t1)]; }, [t0, t1]);
  const a = await scr(page, pts[0]), b = await scr(page, pts[1]);
  await page.mouse.move(a.x, a.y); await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 }); await page.mouse.move(b.x, b.y, { steps: 4 }); await page.mouse.up();
}
/** Zeiger-Ereignisse direkt an das Geodreieck schicken (zwei Finger) */
const ptr = (page, type, id, p) => page.evaluate(([type, id, p]) => { const r = LA.app.sheet.svg.getBoundingClientRect(), k = LA.app.sheet.px, x = r.left + p.x * k, y = r.top + p.y * k;
  const el = type === 'pointerdown' ? document.elementFromPoint(x, y) : LA.Geodreieck.last.svg;
  el.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: 'touch', isPrimary: id === 1 })); }, [type, id, p]);

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d, p;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Geodreieck kennenlernen', 'Strecke zeichnen', 'Strecke, Gerade, Halbgerade?', 'Senkrecht zeichnen', 'Parallel zeichnen', 'Senkrecht oder parallel?', 'Rechteck und Quadrat', 'Muster fortsetzen', 'Zeichen-Diktat'], 'Standard: 9 Übungen');
  if (full) await shotAll(page, 'start_S');

  section('1 Geodreieck kennenlernen (Abnahme: verschieben mit einem Finger, drehen mit zwei Fingern ohne Sprung)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=tour');
  ok((await page.locator('.ms-note').textContent()).includes('Bildschirm-cm') && await page.locator('.ms-note').isVisible(), 'ohne Kalibrierung: Hinweis „Bildschirm-cm“');
  ok((await page.locator('.f7-side .prompt').textContent()).includes('0 liegt in der Mitte'), 'Tour beginnt beim Nullpunkt');
  eq(await page.locator('.geo-num.is-zero').count(), 1, 'Skala mit 0 in der Mitte');
  ok(await page.locator('.geo-mid').count() === 1 && await page.locator('.geo-par').count() >= 10, 'Mittelsenkrechte und Parallelen-Linien');
  if (full) await shotAll(page, 'tour');
  for (let i = 0; i < 5; i++) await page.locator('.f7-tnext').click();
  ok((await page.locator('.f7-side .prompt').textContent()).includes('Bleistift') || (await page.locator('.f7-side .prompt').textContent()).includes('Kante'), 'Tour: Bleistift an der Kante');
  // ein Finger: verschieben
  let p0 = await pose(page);
  let a = await scr(page, { x: p0.x, y: p0.y - 20 });
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x + 40, a.y + 10, { steps: 5 }); await page.mouse.up();
  p = await pose(page);
  const k = await page.evaluate(() => LA.app.sheet.px);
  ok(Math.abs(p.x - p0.x - 40 / k) < 0.3 && Math.abs(p.y - p0.y - 10 / k) < 0.3 && p.angle === p0.angle, 'ein Finger verschiebt: Δ = ' + (p.x - p0.x).toFixed(1) + ' / ' + (p.y - p0.y).toFixed(1) + ' mm, Winkel bleibt');
  // zwei Finger: drehen ohne Sprung
  await setPose(page, { x: 75, y: 75, angle: 0 });
  await ptr(page, 'pointerdown', 1, { x: 60, y: 60 }); await ptr(page, 'pointermove', 1, { x: 60.5, y: 60 });
  await ptr(page, 'pointerdown', 2, { x: 90, y: 60 });
  await ptr(page, 'pointermove', 2, { x: 90, y: 60.01 });
  p = await pose(page);
  ok(Math.abs(p.angle) < 0.1 && Math.abs(p.x - 75.5) < 0.2 && Math.abs(p.y - 75) < 0.2, 'zweiter Finger dazu: kein Sprung (' + p.x.toFixed(2) + ', ' + p.y.toFixed(2) + ', ' + p.angle.toFixed(2) + '°)');
  // um den Mittelpunkt der Finger (75.25, 60) um 30° drehen
  const rot = (q, w) => { const r = w * Math.PI / 180, cx = 75.25, cy = 60; return { x: cx + (q.x - cx) * Math.cos(r) - (q.y - cy) * Math.sin(r), y: cy + (q.x - cx) * Math.sin(r) + (q.y - cy) * Math.cos(r) }; };
  for (let w = 5; w <= 30; w += 5) { await ptr(page, 'pointermove', 1, rot({ x: 60.5, y: 60 }, w)); await ptr(page, 'pointermove', 2, rot({ x: 90, y: 60.01 }, w)); }
  p = await pose(page);
  ok(Math.abs(p.angle - 30) < 0.3, 'zwei Finger drehen: ' + p.angle.toFixed(1) + '°');
  await ptr(page, 'pointerup', 2, rot({ x: 90, y: 60.01 }, 30));
  const pa = await pose(page);
  await ptr(page, 'pointermove', 1, rot({ x: 60.5, y: 60 }, 30));
  p = await pose(page);
  ok(Math.abs(p.x - pa.x) < 0.01 && Math.abs(p.angle - pa.angle) < 0.01, 'einen Finger heben: kein Sprung');
  await ptr(page, 'pointerup', 1, rot({ x: 60.5, y: 60 }, 30));
  // Drehgriff
  await setPose(page, { x: 75, y: 85, angle: 0 });
  const g0 = await page.locator('.geo-grip').boundingBox();
  await page.mouse.move(g0.x + g0.width / 2, g0.y + g0.height / 2); await page.mouse.down();
  const cpx = await scr(page, { x: 75, y: 85 });
  await page.mouse.move(cpx.x + (g0.y + g0.height / 2 - cpx.y) * -Math.sin(-0.3) + 0, g0.y + g0.height / 2, { steps: 4 });
  await page.mouse.up();
  ok(Math.abs((await pose(page)).angle) > 3, 'Drehgriff dreht: ' + (await pose(page)).angle.toFixed(1) + '°');
  // Bleistift an der Kante
  await setPose(page, { x: 75, y: 70, angle: 0 });
  await pencil(page, -20, 30);
  let v = await page.evaluate(() => LA.app.sheet.getValue().segments);
  ok(v.length === 1 && Math.abs(v[0].a.y - 70) < 0.05 && Math.abs(v[0].b.y - 70) < 0.05 && Math.abs(Math.abs(v[0].b.x - v[0].a.x) - 50) < 1.5, 'Bleistift zieht gerade an der Kante: ' + JSON.stringify(v[0]));
  // Einrasten: schräg und knapp neben der Linie loslassen
  await setPose(page, { x: 70, y: 71.5, angle: 3 });
  p0 = await pose(page); a = await scr(page, { x: 70, y: 55 });
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x + 3, a.y, { steps: 2 }); await page.mouse.up();
  p = await pose(page);
  ok(Math.abs(p.angle) < 0.01 && Math.abs(p.y - 70) < 0.01, 'rastet an der Linie ein (Kante auf der Strecke): ' + JSON.stringify(await page.evaluate(() => LA.app.geo)));
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Strecke zeichnen (± 1 mm, Diagnose LAENGE und NULLPUNKT_GEO)');
  t = await seek(page, '?embed=1&profil=S&modus=strecke&stufe=1', x => x.data.L <= 60);
  d = t.data;
  await setPose(page, { x: 75, y: 50, angle: 0 });
  await pencil(page, -35, d.L - 20);
  await page.locator('.btn-go').click();
  ok((await errs(page)).length === 1 && ['LAENGE', 'NULLPUNKT_GEO'].includes((await errs(page))[0]), 'falsche Länge: ' + (await errs(page))[0]);
  if (full) await shotAll(page, 'strecke');
  await page.locator('.f7-undo').click();
  await setPose(page, { x: 30, y: 50, angle: 0 });
  await pencil(page, 0, d.L);
  v = await page.evaluate(() => LA.app.sheet.getValue().segments);
  await page.locator('.btn-go').click();
  ok((await bubble(page)).startsWith('Richtig.'), 'Strecke ' + d.vars.l + ' gezeichnet (' + Math.hypot(v[0].b.x - v[0].a.x, v[0].b.y - v[0].a.y).toFixed(1) + ' mm)');

  section('3 Begriffe, 6 Erkennen');
  t = await seek(page, '?embed=1&profil=S&modus=begriff&stufe=1', x => x.solution === 'halbgerade');
  if (full) await shotAll(page, 'begriff');
  await choose(page, t, 'strecke');
  eq(await errs(page), ['BEGRIFF'], 'Halbgerade für Strecke gehalten');
  await choose(page, t, 'halbgerade');
  ok((await bubble(page)).startsWith('Richtig.'), 'Halbgerade erkannt');
  t = await seek(page, '?embed=1&profil=S&modus=erkennen&stufe=2', x => x.solution === 'senkrecht');
  await choose(page, t, 'senkrecht');
  ok((await bubble(page)).startsWith('Richtig'), 'senkrecht erkannt');

  section('4 Senkrecht zeichnen, 5 Parallel zeichnen');
  t = await seek(page, '?embed=1&profil=S&modus=senkrecht&stufe=2', x => x.kind === 'neben');
  d = t.data;
  if (full) await shotAll(page, 'senkrecht');
  await setPose(page, { x: d.P.x, y: d.P.y, angle: d.gl.w + 90 + 5 });
  await pencil(page, -25, 25);
  await page.locator('.btn-go').click();
  eq(await errs(page), ['NICHT_SENKRECHT'], 'schief (5°): NICHT_SENKRECHT');
  await page.locator('.f7-undo').click();
  await setPose(page, { x: d.P.x, y: d.P.y, angle: d.gl.w + 90 });
  await pencil(page, -25, 25);
  await page.locator('.btn-go').click();
  ok((await bubble(page)).startsWith('Richtig.'), 'Senkrechte zu g durch P');
  t = await seek(page, '?embed=1&profil=S&modus=parallel&stufe=3', x => x.kind === 'abstand');
  d = t.data;
  if (full) await shotAll(page, 'parallel');
  const s0 = t.solution.segments[0], mid = { x: (s0.a.x + s0.b.x) / 2, y: (s0.a.y + s0.b.y) / 2 };
  await setPose(page, { x: mid.x, y: mid.y, angle: d.gl.w + (d.side > 0 ? 180 : 0) });
  await pencil(page, -25, 25);
  await page.locator('.btn-go').click();
  ok((await bubble(page)).startsWith('Richtig.'), 'Parallele im Abstand ' + d.vars.dist);

  section('7 Rechteck, 8 Muster');
  t = await seek(page, '?embed=1&profil=S&modus=viereck&stufe=4', x => x.kind === 'rechteck');
  if (full) await shotAll(page, 'viereck');
  await auto(page);
  ok((await bubble(page)).startsWith('Richtig.'), 'Rechteck mit rechten Winkeln: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=muster&stufe=5', x => x.data.u === 0);
  for (const s of t.solution.segments.slice(0, 3)) {
    const A = await scr(page, s.a), B = await scr(page, s.b);
    await page.mouse.move(A.x, A.y); await page.mouse.down(); await page.mouse.move(B.x, B.y, { steps: 4 }); await page.mouse.up();
  }
  if (full) await shotAll(page, 'muster');
  await page.locator('.btn-go').click();
  ok((await errs(page)).length === 1, 'Muster unvollständig: noch nicht richtig');
  const s = t.solution.segments[3], A = await scr(page, s.a), B = await scr(page, s.b);
  await page.mouse.move(A.x, A.y); await page.mouse.down(); await page.mouse.move(B.x, B.y, { steps: 4 }); await page.mouse.up();
  await page.locator('.btn-go').click();
  ok((await bubble(page)).startsWith('Richtig.'), 'Muster fortgesetzt (Linien rasten auf dem Karo ein)');

  section('10 Forscher (Fuchs)');
  t = await seek(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=3', x => x.kind === 'senk2');
  await choose(page, t, 'a');
  ok((await bubble(page)).includes('parallel'), 'zwei Senkrechte zu einer Geraden sind parallel');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('9 Zeichen-Diktat (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=diktat&seed=3');
  let dk = await page.evaluate(() => LA.app.diktat);
  eq(await page.locator('.ms-seg.is-given').count(), 2, 'Kind A sieht g und die Vorlage');
  if (full) await shotAll(page, 'diktat');
  await page.locator('.f7-dgo').click();
  eq(await page.locator('.ms-seg.is-given').count(), 1, 'Vorlage verdeckt');
  const w = dk.want, mw = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 }, ang = Math.atan2(w.b.y - w.a.y, w.b.x - w.a.x) * 180 / Math.PI;
  await setPose(page, { x: mw.x, y: mw.y, angle: ang });
  await pencil(page, -20, 20);
  await page.locator('.f7-dcheck').click();
  dk = await page.evaluate(() => LA.app.diktat);
  ok(dk.ok === true && (await page.locator('.f7-side .prompt').textContent()).startsWith('Super'), 'App vergleicht mit der verdeckten Vorlage');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Ganze Runde, Lehrkraftbereich (Toleranzen einstellbar)');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Strecke zeichnen' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  await auto(page); await finishRound(page);
  ok(await page.locator('.result').count() === 1, 'Ergebnisbildschirm');
  if (full) await shotAll(page, 'ergebnis');
  await openTeacher(page);
  await tab(page, 'Einstellungen');
  const body = await page.locator('.t-body').textContent();
  ok(body.includes('Toleranz bei Längen') && body.includes('Toleranz bei Winkeln') && body.includes('rastet'), 'Toleranzen und Einrasten einstellbar');
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Strecken mit dem Geodreieck'), 'Auswertung mit Kompetenz');
  await closeTeacher(page);
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('f7_geodreieck', run).catch(e => { console.error(e); process.exit(1); });
