/* E2E-Test für C1 Malaufgaben verstehen: node tests/e2e_c1_malaufgaben.js [--shots] [--webkit]
   Prüft die Gruppen-Komponente (Teller, Perlenkette, Punktefeld, Umverteilen, Drehen), jede Übungsform mit richtigen und falschen
   Antworten, das Partnerspiel, die Abnahme „kein Malpunkt vor der Freischaltung“ und das Layout in vier Formaten. */
'use strict';
const path = require('path');
const { ROOT, ok, eq, section, newContext, newPage, openTeacher, closeTeacher, tab, shotAll, main, groups } = require('./e2e_lib.js');
const URL0 = 'file://' + path.join(ROOT, 'dist', 'c1_malaufgaben.html');
groups.push(['.gr-pic', '.gr-ctrl'], ['.c1-mat .gr', '.c1-term'], ['.c1-term', '.c1-story'], ['.c1-zone', '.stage'], ['.slots', '.numpad'], ['.c1-row', '.c1-market > .btn']);

const task = page => page.evaluate(() => { const t = LA.shell.task; return { key: t.key, kind: t.kind, solution: JSON.parse(JSON.stringify(t.solution)), rep: !!t.rep, data: JSON.parse(JSON.stringify(t.data)), type: t.answerType, hints: t.hints.map(h => h.text), choices: (t.choices || []).map(c => ({ value: c.value, label: c.label })) }; });
const keys = async (page, n) => { for (const d of String(n)) await page.locator('.np-key', { hasText: new RegExp('^' + d + '$') }).click(); };
const type = async (page, n) => { await keys(page, n); await page.locator('.np-ok').click(); };
/** Lücken der Reihe nach füllen und mit OK abgeben */
const slots = async (page, vals) => { for (let i = 0; i < vals.length; i++) { await page.locator('.slot').nth(i).click(); await keys(page, vals[i]); } await page.locator('.np-ok').click(); };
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
const G = page => page.evaluate(() => LA.Groups.last.getValue());
const key = (page, k) => page.locator('.gr-btn[data-k="' + k + '"]').click();
/** gleiche Gruppen mit den beiden Zählern einstellen: k Gruppen mit je n */
const setEq = async (page, k, n) => { for (let i = 0; i < 12; i++) { const v = await G(page); if (v.k === k) break; await key(page, v.k < k ? 'kp' : 'km'); } for (let i = 0; i < 14; i++) { const v = await G(page), cur = v.groups[0] || 0; if (cur === n) break; await key(page, cur < n ? 'np' : 'nm'); } };
const AGAIN = 'Schau noch einmal genau hin.';
const visibleText = page => page.evaluate(() => document.getElementById('app').innerText);

async function run(browser, name) {
  const full = name === 'Chromium';
  let ctx = await newContext(browser);
  let page = await newPage(ctx);
  let t, d;

  section('Startbildschirm');
  await page.goto(URL0 + '?embed=1&profil=S');
  eq(await page.locator('.mode-title').allTextContents(), ['Gleich viele machen', 'Gruppen legen', 'Bild und Aufgabe', 'Aufgabe legen', 'Passt das?', 'Rechengeschichte', 'Tausch sehen', 'Markt-Spiel'], 'Standard: 8 Übungen');
  if (full) await shotAll(page, 'start_S');
  await page.goto(URL0 + '?embed=1&profil=Fuchs');
  ok((await page.locator('.mode-title').allTextContents()).includes('Gleich viele, aber anders'), 'Fuchs: Gleich viele, aber anders');

  section('1 Gleich viele machen');
  await start(page, '?embed=1&profil=S&modus=gleich&stufe=1&seed=2');
  t = await task(page); d = t.data;
  eq([(await G(page)).groups, (await G(page)).pool, await page.locator('.gr-box').count()], [d.start, 0, d.k], 'ungleich gefüllte Teller, Vorrat leer');
  ok(await page.locator('.gr-plus').first().isDisabled(), 'ohne Vorrat kann nichts dazugelegt werden');
  if (full) await shotAll(page, 'gleich');
  await done(page);
  eq([await errs(page), await bubble(page)], [['UNGLEICH_GRUPPEN'], AGAIN], 'ungleiche Gruppen abgegeben → UNGLEICH_GRUPPEN');
  // umverteilen: vom vollsten Teller wegnehmen, auf den leersten legen
  for (let i = 0; i < 40; i++) { const v = await G(page); if (v.equal && v.pool === 0) break; const hi = v.groups.indexOf(Math.max(...v.groups)), lo = v.groups.indexOf(Math.min(...v.groups)); await key(page, 'm' + hi); if (i === 0) { eq((await G(page)).pool, 1, 'weggenommener Apfel liegt im Vorrat'); if (full) await shotAll(page, 'gleich_vorrat'); } await key(page, 'p' + lo); }
  eq([(await G(page)).groups, (await G(page)).pool], [t.solution.groups, 0], 'umverteilt: überall gleich viele');
  await done(page);
  eq(await bubble(page), `Richtig. Auf jedem Teller liegen ${d.n}. Das sind ${d.k} gleiche Gruppen.`, 'Lob');
  if (full) await shotAll(page, 'gleich_richtig');
  await confirm(page);
  t = await task(page);
  await page.locator('.top .help').click(); await page.locator('.top .help').click();
  await page.waitForFunction(() => LA.Groups.last.getValue().equal);
  eq(await bubble(page), t.hints[1], 'Hilfe 2 verteilt gleichmäßig');

  section('2 Gruppen legen');
  t = await seek(page, '?embed=1&profil=S&modus=gruppen&stufe=1', x => x.data.k <= 4);
  d = t.data;
  eq((await G(page)).groups, [], 'leerer Tisch');
  await setEq(page, d.n, d.k);
  if (full) await shotAll(page, 'gruppen_vertauscht');
  await done(page);
  eq(await errs(page), ['FAKTOR_ROLLE'], 'Anzahl der Gruppen und Gruppengröße vertauscht → FAKTOR_ROLLE');
  await setEq(page, d.k, d.n);
  eq([(await G(page)).groups, await page.locator('.gr-box').count()], [new Array(d.k).fill(d.n), d.k], 'gleiche Gruppen gelegt');
  await done(page);
  eq(await bubble(page), `Richtig. ${d.k} ${d.vars.box} mit je ${d.n} ${d.vars.item}: ${d.vars.plus} = ${d.k * d.n}.`, 'Lob nennt die Plusaufgabe');
  if (full) await shotAll(page, 'gruppen_richtig');
  await page.locator('.gr-btn[data-k="kp"]').first().focus().catch(() => {});
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('3 Bild und Aufgabe');
  for (const view of ['teller', 'kette', 'feld']) {
    t = await seek(page, '?embed=1&profil=S&modus=bild&stufe=2', x => x.kind === view);
    d = t.data;
    ok(await page.locator(view === 'teller' ? '.gr-box' : view === 'kette' ? '.gr-chain' : '.gr-field').count() >= 1, 'Bild als ' + view);
    if (full) await shotAll(page, 'bild_' + view);
    if (view === 'teller') {
      await slots(page, [d.k, d.n, d.k + d.n]);
      eq([await errs(page), await bubble(page)], [['ADDIERT_FAKTOREN'], AGAIN], 'Zahlen addiert → ADDIERT_FAKTOREN');
      await slots(page, [d.k, d.n, d.k * d.n]);
      eq(await bubble(page), `Richtig. ${d.vars.plus} = ${d.k * d.n}. Das ist ${d.k} mal ${d.n} = ${d.k * d.n}.`, 'Lob nennt Plus- und Malaufgabe');
      if (full) await shotAll(page, 'bild_richtig');
    } else if (view === 'kette') {
      await slots(page, [d.n, d.k, d.k * d.n]);
      ok((await bubble(page)).startsWith('Das Ergebnis stimmt.') && (await bubble(page)).includes(`${d.k} mal ${d.n}`), 'vertauscht: richtig mit Hinweis auf die Sprechweise');
      eq([(await lastLog(page)).ok, (await lastLog(page)).obs], [true, ['FAKTOR_ROLLE']], 'Beobachtung FAKTOR_ROLLE, kein Fehler');
    } else { await slots(page, [d.k, d.n, d.k * d.n]); ok((await bubble(page)).startsWith('Richtig.'), 'Punktefeld: ' + await bubble(page)); }
  }

  section('4 Aufgabe legen');
  t = await seek(page, '?embed=1&profil=S&modus=legen&stufe=2', x => x.data.k <= 4);
  d = t.data;
  await setEq(page, d.k, d.n);
  if (full) await shotAll(page, 'legen_teller');
  await page.locator('.c1-viewbtn', { hasText: 'Perlenkette' }).click();
  eq([await page.locator('.gr-chain').count(), (await G(page)).groups], [1, new Array(d.k).fill(d.n)], 'Perlenkette zeigt dieselben Gruppen');
  ok(await page.evaluate(k => { const c = [...document.querySelectorAll('.gr-chain circle')].map(e => e.getAttribute('fill')); return new Set(c).size === 2 && c.length > k; }, d.k), 'Farbwechsel nach jeder Gruppe');
  if (full) await shotAll(page, 'legen_kette');
  await page.locator('.c1-viewbtn', { hasText: 'Punktefeld' }).click();
  eq(await page.locator('.gr-dot').count(), d.k * d.n, 'Punktefeld mit allen Punkten');
  if (full) await shotAll(page, 'legen_feld');
  await key(page, 'np');
  await done(page);
  eq(await bubble(page), AGAIN, 'eins zu viel in jeder Gruppe');
  await key(page, 'nm');
  await done(page);
  eq(await bubble(page), `Richtig. ${d.k} mal ${d.n}: ${d.vars.plus} = ${d.k * d.n}.`, 'Lob');

  section('5 Passt das?');
  t = await seek(page, '?embed=1&profil=S&modus=passt&stufe=2', x => x.kind === 'ungleich');
  if (full) await shotAll(page, 'passt_ungleich');
  await page.locator('.choice', { hasText: 'Ja, das passt' }).click();
  eq(await errs(page), ['UNGLEICH_GRUPPEN'], 'ungleiche Gruppen als Malaufgabe angenommen → UNGLEICH_GRUPPEN');
  await page.locator('.choice', { hasText: 'Nein, das passt nicht' }).click();
  eq(await bubble(page), 'Richtig. Die Gruppen sind nicht gleich groß. Das ist keine Malaufgabe.', 'Nicht-Beispiel erkannt');
  t = await seek(page, '?embed=1&profil=S&modus=passt&stufe=2', x => x.kind === 'ja');
  await page.locator('.choice', { hasText: 'Ja, das passt' }).click();
  ok((await bubble(page)).startsWith('Richtig.'), 'passendes Bild: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=passt&stufe=4', x => x.kind === 'plus');
  ok(await page.locator('.c1-story').count() === 1 && await page.locator('.gr-box').count() === 0, 'Stufe 4: Geschichte statt Bild');
  if (full) await shotAll(page, 'passt_geschichte');
  await page.locator('.choice', { hasText: 'Ja, das passt' }).click();
  eq(await errs(page), ['ADDIERT_FAKTOREN'], 'Plusaufgabe aus den beiden Zahlen angenommen → ADDIERT_FAKTOREN');

  section('6 Rechengeschichte');
  t = await seek(page, '?embed=1&profil=S&modus=geschichte&stufe=4', x => x.kind === 'term');
  if (full) await shotAll(page, 'geschichte_term');
  await page.locator('.choice', { hasText: new RegExp('^' + t.choices.find(c => c.value === 'b').label.replace('+', '\\+') + '$') }).click();
  eq(await errs(page), ['ADDIERT_FAKTOREN'], 'Plus statt Mal gewählt → ADDIERT_FAKTOREN');
  await page.locator('.choice', { hasText: new RegExp('^' + t.choices.find(c => c.value === 'a').label + '$') }).click();
  ok((await bubble(page)).startsWith('Richtig.'), 'Aufgabe zur Geschichte: ' + await bubble(page));
  t = await seek(page, '?embed=1&profil=S&modus=geschichte&stufe=4', x => x.kind === 'bau');
  d = t.data;
  ok((await page.locator('.c1-story').textContent()).startsWith('Es gibt __'), 'Satzgerüst mit Lücken');
  if (full) await shotAll(page, 'geschichte_bauen');
  await slots(page, [d.k, d.n, d.k * d.n]);
  eq(await bubble(page), `Richtig. ${d.k} ${d.vars.box} mit je ${d.n} ${d.vars.item}: ${d.k} mal ${d.n} = ${d.k * d.n}.`, 'Geschichte gebaut');
  if (full) await shotAll(page, 'geschichte_richtig');

  section('7 Tausch sehen');
  await start(page, '?embed=1&profil=S&modus=tausch&stufe=2&seed=1');
  t = await task(page); d = t.data;
  const size = () => page.evaluate(() => { const r = document.querySelector('.gr-field').getBoundingClientRect(); return r.width > r.height; });
  const before = await size();
  await slots(page, [d.k, d.n]);
  eq(await bubble(page), AGAIN, 'ungedrehte Aufgabe genannt');
  await page.locator('.c1-turn').click();
  await page.waitForTimeout(500);                           // Dreh-Animation abwarten
  eq([(await G(page)).rotated, await size(), await page.locator('.gr-dot').count()], [true, !before, d.k * d.n], 'Drehen: aus Reihen werden Spalten, gleich viele Punkte');
  if (full) await shotAll(page, 'tausch_gedreht');
  await slots(page, [d.n, d.k]);
  eq(await bubble(page), `Richtig. ${d.k} mal ${d.n} = ${d.n} mal ${d.k} = ${d.k * d.n}. Beim Drehen bleiben es gleich viele.`, 'Tauschaufgabe');

  section('9 Gleich viele, aber anders');
  await start(page, '?embed=1&profil=Fuchs&modus=forscher&stufe=2&seed=2&runde=24');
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
    } else if (t.kind === 'arten') {
      await setEq(page, 2, t.data.total / 2 === Math.floor(t.data.total / 2) ? t.data.total / 2 : 1);
      await setEq(page, 1, t.data.total);
      ok((await page.locator('.c1-found .tag').allTextContents()).includes('1 mal ' + t.data.total), 'ausprobierte Arten werden gesammelt: ' + (await page.locator('.c1-found .tag').allTextContents()).join(', '));
      if (full) await shotAll(page, 'forscher_arten_sammeln');
      await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), 'arten: ' + await bubble(page)); await confirm(page);
    } else if (t.kind === 'mehr') {
      await page.locator('.choice', { hasText: new RegExp('^' + t.solution + '$') }).click();
      ok((await bubble(page)).startsWith('Richtig.'), 'mehr: ' + await bubble(page)); await confirm(page);
    } else { await type(page, t.solution); ok((await bubble(page)).startsWith('Richtig.'), t.kind + ': ' + await bubble(page)); await confirm(page); }
  }
  eq([...kinds].sort(), ['arten', 'finde', 'je', 'mehr', 'warum'], 'fünf Arten von Forscheraufgaben');
  eq(page.errors, [], 'keine Fehler in der Konsole');

  section('8 Markt-Spiel (Partnerspiel)');
  await page.goto(URL0 + '?embed=1&profil=S&modus=markt&stufe=2');
  const say = () => page.locator('.c1-market .prompt').textContent();
  ok((await say()).startsWith('Kind 1: Würfle'), 'Kind 1 beginnt');
  ok(await page.locator('.c1-panel').nth(1).locator('.btn').isDisabled(), 'Kind 2 wartet');
  if (full) await shotAll(page, 'markt_start');
  await page.locator('.c1-panel').nth(0).locator('.btn').click();
  await page.locator('.c1-panel').nth(1).locator('.btn').click();
  let m = await page.evaluate(() => LA.app.market);
  ok(m.ks.every(k => k >= 1 && k <= 6) && m.ns.every(k => k >= 1 && k <= 6) && m.totals[0] === m.ks[0] * m.ns[0], 'Würfel: Tüten mal Äpfel je Tüte');
  eq([await page.locator('.c1-panel').nth(0).locator('.gr-box').count(), await say()], [m.ks[0], 'Wer hat mehr Äpfel? Wählt das Zeichen.'], 'Tüten liegen, die Kinder setzen das Zeichen');
  if (full) await shotAll(page, 'markt_zeichen');
  const right = m.totals[0] < m.totals[1] ? '<' : m.totals[0] > m.totals[1] ? '>' : '=', wrongSign = right === '<' ? '>' : '<';
  await page.locator('.c1-sign', { hasText: wrongSign }).click();
  eq(await say(), 'Zählt noch einmal nach.', 'falsches Zeichen: freundlicher Hinweis');
  await page.locator('.c1-sign', { hasText: right }).click();
  eq(await say(), `Richtig: ${m.totals[0]} ${right} ${m.totals[1]}.`, 'richtiges Zeichen');
  if (full) await shotAll(page, 'markt_richtig');
  await page.locator('.c1-market > .btn', { hasText: 'Neue Runde' }).click();
  eq((await page.evaluate(() => LA.app.market)).totals, [0, 0], 'neue Runde');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();

  section('Abnahme: Malpunkt erst nach Freischaltung');
  ctx = await newContext(browser); page = await newPage(ctx);
  let dots = 0;
  for (const q of ['modus=bild&stufe=3', 'modus=legen&stufe=3', 'modus=passt&stufe=3', 'modus=tausch&stufe=3', 'modus=geschichte&stufe=4', 'modus=passt&stufe=4']) {
    for (const seed of [1, 2, 3]) {
      await start(page, '?embed=1&profil=S&' + q + '&seed=' + seed);
      if ((await visibleText(page)).includes('·')) dots++;
      await page.locator('.top .help').click(); await page.locator('.top .help').click();
      if ((await visibleText(page)).includes('·')) dots++;
    }
  }
  eq(dots, 0, 'ohne Freischaltung erscheint der Malpunkt nirgends (Stufen 3 und 4, auch in Hilfen)');
  await page.goto(URL0);
  await page.locator('.profile-tile').click(); if (await page.locator('.lp-tile').count()) await page.locator('.lp-tile.is-last').click();
  await page.locator('.mode-tile', { hasText: 'Bild und Aufgabe' }).click();
  await page.locator('.btn-go').click();
  if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
  t = await task(page);
  await slots(page, [t.data.k, t.data.n, t.data.k + t.data.n]);
  await auto(page); await finishRound(page);
  await page.locator('.result-actions .btn', { hasText: 'Andere Übung' }).click();
  await openTeacher(page);
  await tab(page, 'Auswertung');
  ok((await page.locator('.t-body').textContent()).includes('Plus- und Malaufgabe zu Bildern finden'), 'Kompetenzen aus dem Manifest');
  ok((await page.locator('.t-table tbody').textContent()).includes('Faktoren addiert'), 'ADDIERT_FAKTOREN erscheint bei den Fehlertypen');
  if (full) await shotAll(page, 'lehrkraft_auswertung');
  await tab(page, 'Einstellungen');
  await page.locator('.t-check', { hasText: 'Malzeichen' }).locator('input').check();
  await closeTeacher(page);
  await start(page, '?embed=1&profil=S&modus=bild&stufe=3&seed=1');
  t = await task(page);
  eq(await page.locator('.slot-op').first().textContent(), '·', 'mit Freischaltung: Malpunkt in der Aufgabe (Stufe 3)');
  if (full) await shotAll(page, 'bild_malpunkt');
  await slots(page, [t.data.k, t.data.n, t.data.k * t.data.n]);
  ok((await bubble(page)).includes(`${t.data.k} · ${t.data.n} = ${t.data.k * t.data.n}`), 'Lob mit Malpunkt: ' + await bubble(page));
  await start(page, '?embed=1&profil=S&modus=bild&stufe=2&seed=1');
  eq(await page.locator('.slot-op').first().textContent(), 'mal', 'Stufe 2 bleibt bei „mal“');
  eq(page.errors, [], 'keine Fehler in der Konsole');
  eq(ctx.network, [], 'keine Netzwerkanfragen');
  await ctx.close();
  await browser.close();
}

main('c1_malaufgaben', run).catch(e => { console.error(e); process.exit(1); });
