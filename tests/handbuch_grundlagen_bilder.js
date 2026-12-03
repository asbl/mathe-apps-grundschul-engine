/* Bilder für die Grundlagen-Kapitel des Lehrerhandbuchs: Bedienschritte mit nummerierten Markierungen.
   Aufruf: node tests/handbuch_grundlagen_bilder.js [name …]   (ohne Namen: alle) · danach: python3 build.py --handbuch
   Ablage: dist/handbuch/bilder/grundlagen_<name>.jpg (1024×768, JPEG). Eingebunden in handbuch/grundlagen.md mit
   ![① … · ② …](grundlagen_<name>.jpg). Die Zahlen der Markierungen entsprechen den Ziffern in der Bildunterschrift.
   Die Auswertung zeigt echt gespielte Runden (Lösungen aus der App, einige absichtlich falsch). */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const pw = require(process.env.PW_PATH || 'playwright');
const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(DIST, 'handbuch', 'bilder');
const APP = 'a3_rechenrahmen100.html';
const ONLY = process.argv.slice(2);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.zip': 'application/zip', '.pdf': 'application/pdf' };
const serve = () => new Promise(res => { const srv = http.createServer((q, r) => { const f = path.join(DIST, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); srv.listen(0, '127.0.0.1', () => res(srv)); });

/** Markierungen setzen: [[selektor, nr], …]; "selektor >> n" wählt das n-te Element (ab 0). */
async function mark(page, items) {
  const missing = await page.evaluate(items => {
    document.querySelectorAll('.hb-mark').forEach(x => x.remove());
    const miss = [];
    for (const [selRaw, n] of items) {
      const [sel, idx] = selRaw.split(' >> ');
      const el = [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length)[Number(idx || 0)];
      if (!el) { miss.push(selRaw); continue; }
      const r = el.getBoundingClientRect(), host = el.closest('dialog[open]') || document.body;
      const box = document.createElement('div'), dot = document.createElement('div');
      box.className = dot.className = 'hb-mark';
      Object.assign(box.style, { position: 'fixed', left: (r.left - 4) + 'px', top: (r.top - 4) + 'px', width: (r.width + 8) + 'px', height: (r.height + 8) + 'px',
        border: '3px solid #d9480f', borderRadius: '10px', zIndex: 2147483646, pointerEvents: 'none', boxSizing: 'border-box' });
      const x = Math.min(Math.max(r.left - 15, 2), innerWidth - 34), y = Math.min(Math.max(r.top - 15, 2), innerHeight - 34);
      Object.assign(dot.style, { position: 'fixed', left: x + 'px', top: y + 'px', width: '32px', height: '32px', borderRadius: '50%', background: '#d9480f', color: '#fff',
        font: '700 19px/32px "Lernapps Schrift", sans-serif', textAlign: 'center', zIndex: 2147483647, pointerEvents: 'none', boxShadow: '0 0 0 2.5px #fff' });
      dot.textContent = n;
      host.append(box, dot);
    }
    return miss;
  }, items);
  if (missing.length) throw new Error('Markierung ohne Element: ' + missing.join(', '));
}

const want = name => !ONLY.length || ONLY.includes(name);
let count = 0;
async function shot(page, name, items, clipSel) {
  if (!want(name)) return;
  await page.waitForTimeout(350);
  if (items) await mark(page, items);
  const clip = clipSel ? await page.locator(clipSel).boundingBox() : null;
  await page.screenshot({ path: path.join(OUT, 'grundlagen_' + name + '.jpg'), type: 'jpeg', quality: 78, clip: clip || undefined });
  await page.evaluate(() => document.querySelectorAll('.hb-mark').forEach(x => x.remove()));
  count++;
  console.log('  ✔ grundlagen_' + name + '.jpg');
}

async function appReady(page) { await page.waitForFunction(() => window.LA && LA.shell && LA.shell.screen); }
async function teacherOpen(page) { await page.evaluate(() => LA.teacher.open()); await page.waitForSelector('.t-panel'); }
async function tab(page, id) { await page.click(`.t-tab[data-tab="${id}"]`); await page.waitForTimeout(250); }

/** Eine Runde spielen; quote = Anteil absichtlich falscher erster Antworten (Zahlendreher bzw. Zehner daneben). */
async function playRound(page, quote, seed) {
  for (let i = 0; i < 160; i++) {
    if (await page.evaluate(() => LA.shell.screen) === 'result') return true;
    await page.evaluate(([q, k]) => {
      const s = LA.shell, task = s.task;
      if (!task || task.done || !s.mode.solve) return;
      const seen = window.__hbSeen = window.__hbSeen || new Map();
      let a = s.mode.solve(task);
      const id = (task.id || '') + '|' + JSON.stringify(task.data || {}).slice(0, 120);
      if (!seen.has(id)) { let x = k; for (const ch of id) x = (x * 31 + ch.charCodeAt(0)) % 1000003; seen.set(id, x % 1000 < q * 1000 ? 2 : 0); }   // fehlerhafte Aufgabe: zwei falsche Versuche, dann Hilfe
      const left = seen.get(id), first = left > 0; if (first) seen.set(id, left - 1);
      const wrong = n => (n % 10 && n < 100 && Math.floor(n / 10) !== n % 10 ? (n % 10) * 10 + Math.floor(n / 10) : n + 10);
      const rows = n => Array.from({ length: 10 }, (_, j) => Math.max(0, Math.min(10, n - 10 * j)));
      if (first) {
        if (typeof a === 'number') a = wrong(a);
        else if (a && typeof a.total === 'number') { const w = wrong(a.total); a = Object.assign({}, a, { total: w, rows: rows(w) }); }
        else if (Array.isArray(a) && Array.isArray(a[0])) a = a.map(x => x.map(y => y + 10));
      }
      s.onAnswer(a);
    }, [quote, seed]);
    await page.waitForTimeout(110);
    const b = page.locator('.bubble-actions .btn:visible, .confirm-box .btn:visible, .np-ok:visible').last();
    if (await b.count()) await b.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(110);
  }
  return false;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), ORIGIN = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const errors = [];
  const fresh = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1, locale: 'de-DE' });
    await ctx.route('**/*', r => (r.request().url().startsWith(ORIGIN) || r.request().url().startsWith('data:') || r.request().url().startsWith('blob:') ? r.continue() : r.abort()));
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    return { ctx, page };
  };

  /* ---------- Regal und Übersicht ---------- */
  {
    const { ctx, page } = await fresh();
    await page.goto(ORIGIN + 'index.html');
    await page.waitForSelector('#k-pick:not([hidden])');
    await shot(page, 'regal_klasse');
    await page.goto(ORIGIN + 'index.html#kinder=2'); await page.reload();
    await page.waitForSelector('#k-grid li:not([hidden])');
    await shot(page, 'regal', [['#k-klasse', 1], ['#k-grid li:not([hidden]) .k-say', 2], ['#k-teacher', 3]]);
    await page.evaluate(() => REGAL.openGate());
    await page.waitForSelector('#gate[open]');
    await shot(page, 'regal_zugang', [['#gate-in', 1]]);
    await page.locator('#gate-in').fill(String(await page.evaluate(() => REGAL.gateAnswer))); await page.locator('#gate-in').press('Enter');
    await page.waitForSelector('#teacher:not([hidden])');
    await page.fill('#q', 'Rechenrahmen'); await page.waitForTimeout(300);
    await shot(page, 'uebersicht', [['#q', 1], ['#f-klasse', 2], ['#v-table', 3], ['#to-baukasten', 4], ['#a3 .acts', 5]]);
    await page.click('#a3 .link-open');
    await page.waitForSelector('#lg[open]');
    await page.selectOption('#lg-mode', { index: 5 }).catch(() => {});
    await page.waitForTimeout(300);
    await shot(page, 'link_qr', [['#lg-mode', 1], ['#lg-lp', 2], ['#lg-lock', 3], ['#lg-qr', 4], ['#lg-copy', 5]]);
    await page.click('#lg-close');
    await page.fill('#q', ''); await page.click('#v-table'); await page.waitForTimeout(400);
    await shot(page, 'tabelle');
    await ctx.close();
  }

  /* ---------- Kursbaukasten ---------- */
  if (want('baukasten')) {
    const { ctx, page } = await fresh();
    await page.goto(ORIGIN + 'baukasten.html?app=b6');
    await page.locator('#modes input[value="selbst"]').check();
    await page.selectOption('#appset select[data-set="verfahren"]', 'ergaenzen');
    await page.selectOption('#stufe', '3'); await page.selectOption('#profil', 'S');
    await page.evaluate(() => scrollTo(0, document.getElementById('form').offsetTop - 10));
    await shot(page, 'baukasten', [['#modes', 1], ['#stufe', 2], ['#stufeFest', 3], ['#profil', 4], ['#appset', 5]]);
    await page.evaluate(() => document.getElementById('runde').scrollIntoView({ block: 'start' }));
    await shot(page, 'baukasten_download', [['#runde', 1], ['#nichtleser', 2], ['#abschluss', 3], ['#titel', 4], ['#b-scorm', 5], ['#b-html', 6], ['#b-link', 7], ['#b-try', 8]]);
    await ctx.close();
  }

  /* ---------- Eine App: Profile, Startseite, Runde, Ergebnis ---------- */
  {
    const { ctx, page } = await fresh();
    await page.goto(ORIGIN + APP); await appReady(page);
    await page.evaluate(() => {
      const kids = [['Ben', 'baer', 'S', 2], ['Lina', 'katze', 'F', 2], ['Emil', 'frosch', 'S', 2], ['Mia', 'hase', 'Fuchs', 2], ['Noah', 'pinguin', 'S', 2], ['Sofia', 'maus', 'F', 2]];
      for (const [name, animal, lp, klasse] of kids) LA.profiles.add({ name, animal, lp, klasse });
      LA.profiles.save();
    });
    // echte Runden für die Auswertung
    const ids = await page.evaluate(() => LA.profiles.list().map(p => p.id));
    const plan = [[0, 'rechnen', 2, 0.1, 3], [0, 'stelle', 2, 0.05, 2], [0, 'nachbar', 2, 0.15, 2],
      [1, 'rechnen', 1, 0.5, 3], [1, 'stelle', 1, 0.45, 3],
      [2, 'stelle', 2, 0.1, 2], [2, 'rechnen', 2, 0.3, 2], [2, 'nachbar', 2, 0.25, 2],
      [3, 'forscher', 0, 0.1, 2], [3, 'rechnen', 3, 0.05, 2],
      [4, 'stelle', 2, 0.2, 2], [4, 'nachbar', 2, 0.35, 2],
      [5, 'stelle', 1, 0.6, 3], [5, 'rechnen', 1, 0.4, 2]];
    for (const [k, modus, stufe, quote, runden] of plan) {
      for (let r = 0; r < runden; r++) {
        await page.goto(ORIGIN + APP + `?modus=${modus}` + (stufe ? `&stufe=${stufe}` : '') + `&seed=${k * 10 + r + 1}`); await appReady(page);
        await page.evaluate(id => LA.shell.selectProfile(LA.profiles.get(id)), ids[k]);
        await page.waitForFunction(() => LA.shell.screen === 'round' || LA.shell.screen === 'home', null, { timeout: 5000 });
        if (await page.evaluate(() => LA.shell.screen) === 'home') await page.evaluate(([m, s]) => LA.shell.startRound(m, s || LA.shell.levelFor(m)), [modus, stufe]);
        const t0 = Date.now(), done = await playRound(page, quote, k * 100 + r * 10);
        console.log(`    Runde ${modus} Kind ${k}: ${done ? 'fertig' : 'NICHT fertig'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
        if (!done) errors.push('Runde nicht beendet: ' + modus);
      }
    }
    // Beispieldaten: Bearbeitungszeiten wie bei Kindern (die automatisch gespielten Runden dauern nur Sekundenbruchteile)
    await page.evaluate(ids => { ids.forEach((id, k) => { const d = LA.profiles.loadData(id); d.log.forEach((e, i) => { e.ms = 4000 + Math.round(Math.abs(Math.sin(k * 31 + i * 7.7)) * 11000); }); LA.profiles.saveData(id, d); }); }, ids);
    await page.goto(ORIGIN + APP); await appReady(page);
    await page.waitForSelector('.screen.profiles');
    await shot(page, 'app_profile', [['.profile-tile >> 0', 1], ['.profile-tile.is-guest, .profile-tile:last-child', 2]]);
    await page.locator('.profile-tile').last().click();
    await page.waitForFunction(() => LA.shell.screen === 'guestlp' || document.querySelector('.screen.profiles .big-q'));
    await shot(page, 'app_lernweg');
    await page.goto(ORIGIN + APP); await appReady(page);
    await page.evaluate(id => LA.shell.selectProfile(LA.profiles.get(id)), ids[0]);
    await page.waitForFunction(() => LA.shell.screen === 'home');
    await page.locator('.mode-tile').nth(5).click();
    await shot(page, 'app_start', [['.mode-list', 1], ['.level-pick', 2], ['.btn-go', 3], ['[aria-label="Hilfe"]', 4], ['[aria-label^="Link und QR"]', 5], ['[aria-label="Mehr dazu"]', 6], ['[aria-label="Für Lehrkräfte"]', 7]]);
    await page.click('.btn-go');
    await page.waitForFunction(() => LA.shell.screen === 'round');
    await page.waitForTimeout(500);
    if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
    await shot(page, 'app_runde', [['.screen.round > :first-child', 1], ['[aria-label="Hilfe"]', 2]]);
    const wrong = () => page.evaluate(() => { const s = LA.shell, a = s.mode.solve(s.task), n = a.total, w = n % 10 && Math.floor(n / 10) !== n % 10 ? (n % 10) * 10 + Math.floor(n / 10) : n + 10;
      s.onAnswer(Object.assign({}, a, { total: w, rows: Array.from({ length: 10 }, (_, j) => Math.max(0, Math.min(10, w - 10 * j))) })); });
    await wrong(); await page.waitForTimeout(500);
    await shot(page, 'app_falsch');
    await wrong(); await page.waitForTimeout(500);
    await shot(page, 'app_hilfe');
    await playRound(page, 0, 5);
    await page.waitForTimeout(900);
    await shot(page, 'app_ergebnis');

    /* ---------- Bereich für Lehrkräfte (breiter, damit die Tabellen ganz zu sehen sind) ---------- */
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto(ORIGIN + APP); await appReady(page);
    await page.evaluate(() => LA.teacher.gate());
    await page.waitForSelector('.gate-input');
    await shot(page, 'lk_zugang', [['.gate-input', 1]]);
    await page.fill('.gate-input', String(await page.evaluate(() => LA.teacher.gateAnswer))); await page.press('.gate-input', 'Enter');
    await page.waitForSelector('.t-panel');
    await tab(page, 'kinder');
    await shot(page, 'lk_kinder', [['.t-table thead', 1], ['.t-noread >> 0', 2], ['.t-levels >> 0', 3], ['.t-add', 4]], '.t-panel');
    await tab(page, 'auswertung');
    await page.locator('.t-row select').first().selectOption({ index: 1 }).catch(() => {});
    await page.waitForTimeout(300);
    await shot(page, 'lk_auswertung', [['.t-row select >> 0', 1], ['.t-comp >> 0', 2]], '.t-panel');
    await page.evaluate(() => { const t = [...document.querySelectorAll('.t-body h3, .t-body h4, .t-body strong')].find(x => /Fehler/.test(x.textContent)); if (t) t.scrollIntoView({ block: 'start' }); });
    await shot(page, 'lk_fehler', null, '.t-panel');
    await tab(page, 'klasse');
    await shot(page, 'lk_klasse', null, '.t-panel');
    await tab(page, 'einstellungen');
    await shot(page, 'lk_einstellungen', null, '.t-panel');
    await tab(page, 'daten');
    await shot(page, 'lk_daten', null, '.t-panel');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(ORIGIN + APP + '?nichtleser=1'); await appReady(page);
    await page.evaluate(id => LA.shell.selectProfile(LA.profiles.get(id)), ids[1]);
    await page.waitForFunction(() => LA.shell.screen === 'home');
    await shot(page, 'app_nichtleser');
    await ctx.close();
  }

  await browser.close(); srv.close();
  for (const e of errors) console.log('  ✘ ' + e);
  console.log(`${count} Bilder, ${errors.length} Probleme`);
  process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
