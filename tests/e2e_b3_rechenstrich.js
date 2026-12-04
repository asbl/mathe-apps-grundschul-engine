/* E2E-Test für B3 Rechenstrich: node tests/e2e_b3_rechenstrich.js [--shots] [--webkit]
   Prüft den Rechenstrich (Bögen mit dem Finger ziehen, Beschriftung per Ziffernblock, Rückgängig), die Spiegelung vom Zahlenstrahl,
   jede Übungsform mit richtigen und falschen Antworten, das Partnerspiel, die Material-Brücke und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'b3_rechenstrich.html');
groups.push(['.b3-strahl', '.b3-line'], ['.b3-line', '.b3-pv'], ['.b3-zone', '.stage'], ['.b3-line', '.b3-notes'], ['.b3-term', '.b3-line'], ['.b3-multi', '.btn-go'], ['.b3-ctop', '.b3-panels'], ['.b3-bar', '.b3-term']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: JSON.parse(JSON.stringify(t.solution)), rep: !!t.rep, data: JSON.parse(JSON.stringify(t.data)), t: JSON.parse(JSON.stringify(t.data.t || {})), type: t.answerType, hints: t.hints.map(h => h.text), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const keys = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
/** Lücken am Rechenstrich füllen ({ s0: 20, t0: 67, ans: 37 }) und mit OK abgeben */
const fill = async (page, vals, noOk) => {
  for (const [id, v] of Object.entries(vals)) { await page.locator(id === 'ans' ? '.b3-ans' : '.ol-slot[data-id="' + id + '"]').click(); await keys(page, v); }
  if (!noOk) await page.locator('.np-ok').click();
};
const confirm = page => page.locator('.np-ok:visible, .confirm-box .btn').first().click();
const auto = async page => { await page.evaluate(() => LA.shell.onAnswer(LA.shell.mode.solve(LA.shell.task))); await confirm(page); };
const next = async page => { const b = page.locator('.bubble-actions .btn'); if (await b.count()) await b.last().click(); else await page.locator('.confirm-box .btn, .np-ok:visible').last().click(); };
const finishRound = async page => { while (await page.locator('.round').count()) { if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; } await auto(page); } };
const errs = page => page.evaluate(() => LA.shell.round.st.err);
const lastLog = page => page.evaluate(() => { const l = LA.shell.session.pdata.log; return l[l.length - 1]; });
const bubble = page => page.locator('.bubble-text').textContent();
const start = async (page, q) => { await page.goto(URL0 + q); if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click(); };
const seek = async (page, q, pred) => { for (let seed = 1; seed <= 300; seed++) { await start(page, q + '&seed=' + seed); const t = await task(page); if (pred(t)) return t; } throw new Error('Aufgabe nicht gefunden'); };
const done = page => page.locator('.entry .btn-go').click();
const L = page => page.evaluate(() => { const v = LA.OpenLine.last.getValue(); return { start: v.start, jumps: v.jumps.map(j => [j.sign * (j.size == null ? 0 : j.size), j.to]), complete: v.complete, valid: v.valid }; });
const notes = page => page.locator('.b3-notes li').allTextContents();
/** Bogen mit der Maus (wie mit dem Finger) ziehen: dx > 0 nach rechts, dx < 0 nach links */
const pull = async (page, dx) => { const b = await page.locator('.b3-line .ol-svg').boundingBox(), x = dx > 0 ? b.x + 8 : b.x + b.width - 8, y = b.y + 5;      // am freien Rand ansetzen, nicht auf einer Lücke
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y + 2, { steps: 3 }); await page.mouse.move(x + dx, y + 3, { steps: 3 }); await page.mouse.up(); };
const at = (page, v) => page.evaluate(v => { const f = LA.NumberLine.last, p = new DOMPoint(f.x(v), 150).matrixTransform(f.svg.getScreenCTM()); return { x: p.x, y: p.y }; }, v);
const jump = async (page, a, b) => { const p = await at(page, a), q = await at(page, b); await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move((p.x + q.x) / 2, p.y - 4, { steps: 4 }); await page.mouse.move(q.x, q.y, { steps: 4 }); await page.mouse.up(); };
const AGAIN = 'Schau noch einmal genau hin.';
const txt = (start, steps) => { let c = start; return String(start) + steps.map(d => { c += d; return ' ' + (d > 0 ? '+' : '−') + Math.abs(d) + ' → ' + c; }).join(''); };

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, a, b, r;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Vom Zahlenstrahl zum Rechenstrich', 'Schrittweise', 'Mein Weg', 'Welcher Weg passt?', 'Geschickt rechnen', 'Ergänzen am Strich', 'Sprungkarten-Spiel'], 'Standard: 7 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Wege vergleichen'), 'Fuchs: Wege vergleichen');

  section('1 Vom Zahlenstrahl zum Rechenstrich');
  t = await seek(page, '?embed=1&profil=S&modus=strahl&stufe=1', x => x.t.op === '+' && x.t.b >= 20);
  ({ a, b, r } = t.t);
  eq(await L(page), { start: a, jumps: [], complete: true, valid: true }, 'Rechenstrich zeigt die Startzahl');
  if (full) await shotAll(page, 'strahl');
  await jump(page, a, a + 10);
  eq((await L(page)).jumps, [[10, a + 10]], 'Sprung am Strahl erscheint am Rechenstrich');
  await jump(page, a + 10, r);
  eq((await L(page)).jumps, [[10, a + 10], [b - 10, r]], 'zweiter Sprung wird gespiegelt');
  ok(await page.evaluate(() => { const w = [...document.querySelectorAll('.b3-line .ol-arc')].map(p => p.getBoundingClientRect().width); return w.length === 2; }), 'zwei Bögen am Rechenstrich');
  if (full) await shotAll(page, 'strahl_gespiegelt');
  await page.locator('.b3-undo').click();
  eq((await L(page)).jumps, [[10, a + 10]], 'Zurück nimmt den letzten Sprung weg (an beiden)');
  await done(page);
  eq([await errs(page), await bubble(page)], [['SONST'], AGAIN], 'noch nicht am Ziel');
  await jump(page, a + 10, r);
  await done(page);
  eq(await bubble(page), `Richtig. Am Strahl und am Rechenstrich: ${txt(a, [10, b - 10])}.`, 'jeder richtige Weg zählt (hier in zwei Sprüngen)');
  if (full) await shotAll(page, 'strahl_richtig');
  t = await seek(page, '?embed=1&profil=S&modus=strahl&stufe=1', x => x.t.op === '−');
  ({ a, b, r } = t.t);
  await jump(page, a, a + b > 100 ? a + 1 : a + b);
  await done(page);
  eq(await errs(page), ['RICHTUNG'], 'Minus nach rechts gesprungen → RICHTUNG');
  await page.locator('.top .help').click(); await page.locator('.top .help').click();
  await page.waitForFunction(end => { const v = LA.OpenLine.last.getValue(); return v.end === end && v.count >= 1; }, r);
  eq(await bubble(page), t.hints[1], 'Hilfe 2 springt am Strahl und zeichnet am Rechenstrich mit');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('2 Schrittweise');
  t = await seek(page, '?embed=1&profil=F&modus=schritt&stufe=4', x => x.t.op === '+');
  ({ a, b, r } = t.t);
  const w = t.data.w.jumps;
  eq([await page.locator('.ol-slot').count(), await page.locator('.ol-num.ol-size').allTextContents()], [2, w.map(j => '+' + j.size)], 'Lernweg F: Bögen und Sprünge vorgegeben, Zielzahlen sind Lücken');
  if (full) await shotAll(page, 'schritt');
  await fill(page, { t0: a - w[0].size, t1: r });
  eq([await errs(page), await bubble(page)], [['RICHTUNG'], AGAIN], 'in die falsche Richtung gerechnet → RICHTUNG');
  await fill(page, { t0: w[0].to, t1: r + 10 });
  eq(await errs(page), ['RICHTUNG', 'Z±10'], 'um einen Zehner daneben → Z±10');
  eq(await bubble(page), t.hints[0], 'Hilfe 1');
  await fill(page, { t1: r });
  eq(await bubble(page), `Richtig. ${txt(a, w.map(j => j.size))}. Also ${a} + ${b} = ${r}.`, 'Lob nennt den Weg');
  eq(await notes(page), [`${a} + ${w[0].size} = ${w[0].to}`, `${w[0].to} + ${w[1].size} = ${r}`], 'Begleitnotation: jeder Sprung als Gleichung');
  if (full) await shotAll(page, 'schritt_richtig');
  // Lernweg S (grau): dieselben Bögen (Einer am Zehner geteilt), Sprung und Zielzahl trägt das Kind selbst ein
  t = await seek(page, '?embed=1&profil=S&modus=schritt&stufe=3', x => x.t.op === '+');
  ({ a, b, r } = t.t);
  const z = Math.ceil(a / 10) * 10;
  eq([await page.locator('.ol-slot').count(), await page.locator('.ol-num.ol-size').count(), t.data.w.jumps.map(j => j.to)], [4, 0, [z, r]], 'Lernweg S: zwei leere Bögen, über den Zehner');
  ok((await page.locator('.prompt').first().textContent()).includes('wie weit du springst'), 'Auftrag nennt die Beschriftung der Bögen');
  if (full) await shotAll(page, 'schritt_offen');
  await fill(page, { s0: z - a, t0: z, s1: b - (z - a), t1: r + 1 });
  eq(await errs(page), ['SPRUNG_FALSCH'], 'Zielzahl passt nicht zum Sprung → SPRUNG_FALSCH');
  ok(t.hints[0].includes('bis zum nächsten Zehner') && t.hints[0].includes(String(z)), 'Hilfe 1: erst bis zum Zehner');
  await fill(page, { t1: r });
  eq(await bubble(page), `Richtig. ${txt(a, [z - a, b - (z - a)])}. Also ${a} + ${b} = ${r}.`, 'Lernweg S: eigener Weg über den Zehner zählt');
  await start(page, '?embed=1&profil=F&modus=schritt&stufe=7&seed=2');
  t = await task(page);
  ok(t.t.a >= 100 && t.t.b >= 100, 'Stufe 7: bis 1000');
  await page.locator('.top .help').click(); await page.locator('.top .help').click();
  await page.waitForFunction(end => LA.OpenLine.last.getValue().end === end, t.t.r);
  eq((await L(page)).jumps.map(j => j[1]), t.data.w.jumps.map(j => j.to), 'Hilfe 2 trägt den Weg ein');
  if (full) await shotAll(page, 'schritt_1000_hilfe2');

  section('3 Mein Weg: Bögen ziehen, beschriften, Rückgängig');
  t = await seek(page, '?embed=1&profil=S&modus=meinweg&stufe=5', x => x.t.op === '+');
  ({ a, b, r } = t.t);
  const tens = Math.floor(b / 10) * 10, ones = b % 10;
  await page.locator('.np-ok').click();
  eq([await errs(page), (await L(page)).jumps], [[], []], 'ohne Sprung wird nichts abgegeben');
  await pull(page, 90);
  eq((await L(page)).jumps, [[0, null]], 'mit dem Finger nach rechts gezogen: neuer Bogen');
  ok(await page.locator('.ol-slot[data-id="s0"].is-active').count() === 1, 'die Beschriftung des Bogens ist zum Eintragen gewählt');
  if (full) await shotAll(page, 'meinweg_bogen');
  await keys(page, tens);
  eq(await page.locator('.ol-slot[data-id="s0"]').textContent(), '+' + tens, 'Beschriftung per Ziffernblock');
  await page.locator('.np-ok').click();
  ok(await page.locator('.ol-slot[data-id="t0"].is-active').count() === 1, 'OK springt zur nächsten Lücke');
  await keys(page, a + tens);
  await pull(page, -90);
  eq((await L(page)).jumps, [[tens, a + tens], [0, null]], 'nach links gezogen: Bogen nach links');
  ok(await page.locator('.ol-slot.ol-minus').count() === 1, 'Bogen nach links ist als Minus-Sprung gekennzeichnet');
  await page.locator('.b3-undo').click();
  eq((await L(page)).jumps, [[tens, a + tens]], 'Rückgängig entfernt den letzten Bogen');
  await page.locator('.b3-right').click();
  await fill(page, { s1: ones, t1: r + 1 });
  eq([await errs(page), await bubble(page)], [['SPRUNG_FALSCH'], AGAIN], 'Sprung und Zielzahl passen nicht → SPRUNG_FALSCH');
  await fill(page, { t1: r });
  eq(await bubble(page), `Richtig. Dein Weg stimmt: ${txt(a, [tens, ones])}. Du brauchst 2 Sprünge.`, 'Lob nennt Weg und Zahl der Sprünge');
  eq(await notes(page), [`${a} + ${tens} = ${a + tens}`, `${a + tens} + ${ones} = ${r}`], 'Begleitnotation');
  if (full) await shotAll(page, 'meinweg_richtig');
  // derselbe Aufgabentyp: anderer richtiger Weg (erst die Einer, in drei Sprüngen) mit den Knöpfen
  t = await seek(page, '?embed=1&profil=S&modus=meinweg&stufe=5', x => x.t.op === '−');
  ({ a, b, r } = t.t);
  const u = a % 10, rest = b % 10 - u, zehner = Math.floor(b / 10) * 10;
  for (let i = 0; i < 3; i++) await page.locator('.b3-left').click();
  await fill(page, { s0: u, t0: a - u, s1: rest, t1: a - u - rest, s2: zehner, t2: r });
  eq(await bubble(page), `Richtig. Dein Weg stimmt: ${txt(a, [-u, -rest, -zehner])}. Du brauchst 3 Sprünge.`, 'anderer richtiger Weg wird anerkannt');
  if (full) await shotAll(page, 'meinweg_minus');
  t = await seek(page, '?embed=1&profil=S&modus=meinweg&stufe=5', x => x.t.op === '−');
  ({ a, b, r } = t.t);
  await page.locator('.b3-right').click();
  await fill(page, { s0: b, t0: a + b });
  eq(await errs(page), ['RICHTUNG'], 'Minus nach rechts → RICHTUNG');
  await page.locator('.top .help').click(); await page.locator('.top .help').click();
  await page.waitForFunction(end => { const v = LA.OpenLine.last.getValue(); return v.end === end && v.valid; }, r);
  ok(true, 'Hilfe 2 zeichnet einen richtigen Weg');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('5 Geschickt rechnen');
  t = await seek(page, '?embed=1&profil=S&modus=geschickt&stufe=8', x => x.t.op === '+');
  ({ a, b, r } = t.t);
  const rund = Math.ceil(b / 10) * 10, c = rund - b;
  await page.locator('.b3-right').click(); await page.locator('.b3-right').click();
  await fill(page, { s0: rund, t0: a + rund, s1: c, t1: a + rund + c });
  eq(await errs(page), ['HILFSAUFG_KORREKTUR'], 'Korrektur in die falsche Richtung (+' + rund + ', dann +' + c + ') → HILFSAUFG_KORREKTUR');
  if (full) await shotAll(page, 'geschickt_falsch');
  await page.locator('.b3-undo').click(); await page.locator('.b3-left').click();
  await fill(page, { s1: c, t1: r });
  eq(await bubble(page), `Richtig und geschickt: ${txt(a, [rund, -c])}. Nur 2 Sprünge.`, 'Hilfsaufgabe mit Rücksprung');
  ok(await page.evaluate(() => { const r = [...document.querySelectorAll('.b3-line .ol-slot, .b3-line .ol-num')].filter(e => e.textContent).map(e => e.getBoundingClientRect()); return r.every((x, i) => r.every((y, k) => k <= i || Math.min(x.right, y.right) - Math.max(x.left, y.left) < 2 || Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) < 2)); }), 'Zahlen am Rechenstrich überdecken sich nicht (auch beim Rücksprung)');
  if (full) await shotAll(page, 'geschickt_richtig');
  t = await seek(page, '?embed=1&profil=S&modus=geschickt&stufe=8', x => x.t.op === '+');
  for (let i = 0; i < 3; i++) await page.locator('.b3-right').click();
  const b10 = Math.floor(b / 10) * 10, toTen = 10 - a % 10;
  await fill(page, { s0: b10, t0: a + b10, s1: toTen, t1: a + b10 + toTen, s2: b - b10 - toTen, t2: r });
  ok((await bubble(page)).startsWith('Richtig: ') && (await bubble(page)).includes('Es geht auch mit 2 Sprüngen'), 'längerer richtiger Weg zählt, mit Tipp: ' + await bubble(page));
  eq((await lastLog(page)).obs, ['VIELE_SPRUENGE'], 'Beobachtung im Protokoll');

  section('6 Ergänzen am Strich');
  t = await seek(page, '?embed=1&profil=S&modus=ergaenzen&stufe=6', x => x.kind === 'plus' && x.data.w.jumps.length === 3);
  const d = t.data, st = d.w.jumps.map(j => j.size);
  eq((await page.locator('.b3-term').textContent()).replace(/\s+/g, ' '), `${d.a} + = ${d.z}`, 'Gleichung mit Ergebnisfeld');
  if (full) await shotAll(page, 'ergaenzen');
  for (let i = 0; i < 3; i++) await page.locator('.b3-right').click();
  await fill(page, { s0: st[0], t0: d.w.jumps[0].to, s1: st[1], t1: d.w.jumps[1].to, s2: st[2], t2: d.z, ans: d.z });
  eq(await errs(page), ['ERG_ALS_ZIEL'], 'Zielzahl statt Sprungsumme genannt → ERG_ALS_ZIEL');
  if (full) await shotAll(page, 'ergaenzen_falsch');
  await fill(page, { ans: d.s });
  eq(await bubble(page), `Richtig. ${txt(d.a, st)}. Die Sprünge zusammen sind ${d.s}.`, 'Lob');
  if (full) await shotAll(page, 'ergaenzen_richtig');
  t = await seek(page, '?embed=1&profil=S&modus=ergaenzen&stufe=6', x => x.kind === 'minus');
  ok((await page.locator('.prompt').textContent()).includes('Ergänze'), 'Minus als Ergänzen: ' + t.data.term);
  await page.locator('.b3-right').click();
  await fill(page, { s0: t.data.s, t0: t.data.z, ans: t.data.s });
  ok((await bubble(page)).startsWith('Richtig.'), 'ein einziger Sprung ist auch richtig');

  section('4 Welcher Weg passt?');
  t = await seek(page, '?embed=1&profil=S&modus=passt&stufe=5', x => x.solution.length === 2);
  eq(await page.locator('.b3-way').count(), 3, 'drei gezeichnete Wege');
  if (full) await shotAll(page, 'passt');
  const wrongWay = [0, 1, 2].find(i => !t.solution.includes(i));
  await page.locator('.b3-way').nth(wrongWay).click(); await page.locator('.b3-way').nth(t.solution[0]).click();
  await done(page);
  eq(await errs(page), ['SPRUNG_FALSCH'], 'falschen Weg gewählt → SPRUNG_FALSCH');
  await page.locator('.b3-way').nth(wrongWay).click(); await page.locator('.b3-way').nth(t.solution[1]).click();
  if (full) await shotAll(page, 'passt_gewaehlt');
  await done(page);
  eq(await bubble(page), `Richtig. Es stimmen: Weg ${t.solution[0] + 1}, Weg ${t.solution[1] + 1}.`, 'beide richtigen Wege gefunden');
  await start(page, '?embed=1&profil=S&modus=passt&stufe=3&seed=1');
  await page.locator('.top .help').click(); await page.locator('.top .help').click();
  t = await task(page);
  eq(await page.evaluate(() => [...document.querySelectorAll('.b3-way')].map((b, i) => (b.classList.contains('is-sel') ? i : -1)).filter(i => i >= 0)), t.solution, 'Hilfe 2 markiert die richtigen Wege');

  section('8 Wege vergleichen');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=7&seed=2&runde=24');
  const kinds = new Set();
  while (await page.locator('.round').count()) {
    if (await page.evaluate(() => !LA.shell.round.task)) { await next(page); continue; }
    t = await task(page);
    if (kinds.has(t.kind) || t.rep) { await auto(page); continue; }
    kinds.add(t.kind);
    if (full) await shotAll(page, 'forscher_' + t.kind);
    if (t.kind === 'finde') {
      const wrongItem = t.data.items.findIndex(it => !it.ok);
      await page.locator('.b3-item').nth(wrongItem).click(); await done(page);
      eq(await errs(page), ['SPRUNG_FALSCH'], 'finde alle: falschen Weg gewählt → SPRUNG_FALSCH');
      await page.locator('.b3-item').nth(wrongItem).click();
      for (let i = 0; i < t.data.items.length; i++) if (t.data.items[i].ok) await page.locator('.b3-item').nth(i).click();
      await done(page); ok((await bubble(page)).startsWith('Richtig.'), 'finde alle: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'warum' || t.kind === 'kurz') {
      await page.locator('.choice', { hasText: t.choices.find(x => x.value === 'b').label }).click();
      eq(await bubble(page), AGAIN, t.kind + ': falsche Wahl');
      await page.locator('.choice', { hasText: t.choices.find(x => x.value === 'a').label }).click();
      ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['finde', 'gleich', 'hilf', 'kurz', 'warum'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('7 Sprungkarten-Spiel (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=karten&stufe=4');
  let s = await page.evaluate(() => LA.app.cards);
  eq([await page.locator('.b3-ctop .prompt').textContent(), await page.locator('.b3-goal').textContent(), s.hands.map(x => x.length)], ['Kind 1 ist dran. Wähle eine Sprungkarte.', 'Ziel: ' + s.goal, [4, 4]], 'zwei Kinder, je vier Sprungkarten, eine Zielzahl');
  ok(await page.locator('.b3-panel:not(.is-turn) .b3-card:not([disabled])').count() === 0, 'nur das Kind am Zug kann legen');
  if (full) await shotAll(page, 'karten_start');
  let plays = 0;
  for (; plays < 400; plays++) {
    s = await page.evaluate(() => LA.app.cards);
    if (s.won) break;
    const hand = s.hands[s.turn], at0 = s.at[s.turn];
    const best = hand.map((dd, i) => ({ i, v: at0 + dd })).filter(x => x.v >= 0 && x.v <= 100).sort((x, y) => Math.abs(x.v - s.goal) - Math.abs(y.v - s.goal))[0];
    await page.locator('.b3-panel.is-turn .b3-card').nth(best.i).click();
    if (plays === 3 && full) await shotAll(page, 'karten_spiel');
  }
  ok(s.won && s.at.includes(s.goal), 'ein Kind erreicht genau die Zielzahl (' + plays + ' Karten gelegt)');
  ok(/^Kind [12] steht genau auf \d+\. Runde gewonnen!$/.test(await page.locator('.b3-ctop .prompt').textContent()), 'Abschlussmeldung');
  if (full) await shotAll(page, 'karten_ziel');
  await page.locator('.b3-ctop .btn', { hasText: 'Neue Runde' }).click();
  ok(!(await page.evaluate(() => LA.app.cards)).won, 'neue Runde beginnt');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('W-B3: Rechenstrich bis 10 000, 100 000, 1 000 000');
  ctx = await newContext(browser); page = await newPage(ctx);
  for (const lv of [9, 10, 11]) {
    t = await seek(page, '?embed=1&profil=F&modus=schritt&stufe=' + lv, x => x.data.w.jumps.length >= (lv === 11 ? 1 : 2));
    const w = t.data.w.jumps;
    const want = w.map(j => (j.sign > 0 ? '+' : '−') + String(j.size).replace(/\B(?=(\d{3})+(?!\d))/g, j.size >= 10000 ? '\u202F' : ''));
    eq(await page.locator('.ol-num.ol-size').allTextContents(), want, 'Stufe ' + lv + ': Sprungbeschriftung nach Q1');
    const vals = {}; w.forEach((j, i) => { vals['t' + i] = j.to; });
    for (const [id, v] of Object.entries(vals)) { await page.locator('.ol-slot[data-id="' + id + '"]').click(); await keys(page, v); }
    if (full && lv === 11) await shotAll(page, 'gross_schritt');
    await page.locator('.np-ok').click();
    ok((await bubble(page)).startsWith('Richtig'), 'Stufe ' + lv + ': ' + t.data.t.a + ' ' + t.data.t.op + ' ' + t.data.t.b + ' = ' + t.data.t.r);
    if (t.data.t.r >= 10000) ok((await page.locator('.ol-num.ol-at').allTextContents()).some(x => x.includes('\u202F')), 'Zielzahlen mit schmalem Leerzeichen');
  }
  t = await seek(page, '?embed=1&profil=S&modus=meinweg&stufe=10', () => true);
  const dd = t.data;
  await page.locator('.b3-right, .b3-left').first().waitFor();
  await page.locator(dd.t.op === '+' ? '.b3-right' : '.b3-left').click();
  for (const [id, v] of Object.entries({ s0: dd.t.b, t0: dd.t.r })) { await page.locator('.ol-slot[data-id="' + id + '"]').click(); await keys(page, v); }
  await page.locator('.np-ok').click();
  ok((await bubble(page)).startsWith('Richtig'), 'eigener Weg mit einem Sprung zählt (jeder richtige Weg zählt)');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  await ctx.close();

  section('Einstellungen, Auswertung, Speichern');
  ctx = await newContext(browser); page = await newPage(ctx);
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Schrittweise' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  const wv = {}; t.data.w.jumps.forEach((j, i) => { if (t.data.open) wv['s' + i] = j.size; wv['t' + i] = i === t.data.w.jumps.length - 1 ? j.to + 3 : j.to; });
  await fill(page, wv);
  await auto(page); await finishRound(page);
  await page.locator('.result-actions .btn', { hasText: 'Andere Übung' }).click();
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Schrittweise am Rechenstrich rechnen'), 'Kompetenzen aus dem Manifest');
  ok((await page.locator('.t-table tbody').textContent()).includes('Sprung und Zielzahl passen nicht zusammen'), 'SPRUNG_FALSCH erscheint bei den Fehlertypen');
  if (full) await shotAll(page, 'lehrkraft_auswertung');
  await tab(page, 'Einstellungen');
  await page.locator('.t-check', { hasText: 'Stellenwertmaterial' }).locator('input').check();
  await closeTeacher(page);
  t = await seek(page, '?embed=1&profil=S&modus=schritt&stufe=5', x => x.t.op === '+');
  eq([await page.locator('.b3-pv .pv-zone').count(), await page.evaluate(() => LA.app.material)], [2, t.t.a], 'Material-Brücke: Stellenwertmaterial zeigt die Startzahl');
  await fill(page, { t0: t.data.w.jumps[0].to }, true);
  eq([await page.evaluate(() => LA.app.material), await page.evaluate(() => LA.PlaceValue.last.getValue().total)], [t.data.w.jumps[0].to, t.data.w.jumps[0].to], 'Material folgt der eingetragenen Zahl (synchron)');
  if (full) await shotAll(page, 'schritt_material');
  // Einstellung Rechenart: nur Minus
  await page.goto(URL0);
  if (await page.locator('.profile-tile').count()) await page.locator('.profile-tile').first().click();
  await openTeacher(page);
  await tab(page, 'Einstellungen');
  await page.locator('.t-row', { hasText: 'Rechenart' }).locator('select').selectOption('minus');
  await closeTeacher(page);
  const ops = [];
  for (const q of ['modus=schritt&stufe=3', 'modus=meinweg&stufe=5', 'modus=strahl&stufe=1', 'modus=ergaenzen&stufe=6']) for (let seed = 1; seed <= 4; seed++) { await start(page, '?embed=1&profil=S&' + q + '&seed=' + seed); const x = await task(page); ops.push(x.t.op || (x.kind === 'minus' ? '−' : '+')); }
  eq([...new Set(ops)], ['−'], 'Rechenart „nur Minus“ gilt in allen Übungen');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('b3_rechenstrich', run).catch(e => { console.error(e); process.exit(1); });
