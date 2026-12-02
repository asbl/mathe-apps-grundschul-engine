/* Regressions- und Migrationstest (Q10 in LERNAPPS_ERWEITERUNG.md).

   node tests/regression.js --fixtures      einmalig: aus der Fassung 1.0 (git BASE) je App einen gespeicherten Stand und
                                            alle bisherigen Aufrufe (Modus × Stufe) nach tests/fixtures/v1_0/ schreiben
   node tests/regression.js [app …] [--webkit]
     1. Jeder bisherige Aufruf ?modus=…&stufe=…&profil=… startet in der neuen Fassung genau diese Übung und Stufe;
        eine Runde wird gespielt (Antwort = Lösung der Aufgabe) bis zum Ergebnis, ohne Skriptfehler.
     2. Ein gespeicherter Stand der Fassung 1.0 (Profil, Sterne, Protokoll, Stufen) wird gelesen und bleibt erhalten.
   Die Aufrufe laufen in der Lernumgebung des Browsers (file://), ohne Netz. */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const { ROOT, ok, eq, section, newContext, newPage, main, args } = require('./e2e_lib.js');
const BASE = 'abe76e8';                     // letzte Fassung 1.0 (vor der Erweiterung)
const FIX = path.join(__dirname, 'fixtures', 'v1_0');

/** Spielt die laufende Runde zu Ende: jede Aufgabe mit ihrer Lösung beantworten; passt die Lösung nicht als Antwort
    (Komponenten-Aufgaben), führt die Hilfe (zweimal ❓) zur Lösung. Läuft im Browser. */
const PLAY = () => {
  const s = LA.shell; let guard = 0, tasks = 0;
  while (s.screen === 'round' && guard++ < 120) {
    const r = s.round;
    if (!r.task) { s.nextTask(); continue; }
    const tk = r.task; let res, n = 0;
    try {
      const ans = s.mode.collect ? s.mode.collect(tk.solution, tk) : tk.solution;
      do { res = r.submit(ans); } while (res && res.result !== 'ok' && res.result !== 'solution' && n++ < 5);
    } catch (e) { while (r.task === tk && n++ < 5) r.help(); }
    tasks++;
    s.nextTask();
  }
  return { screen: s.screen, tasks };
};
const playRound = page => page.evaluate(PLAY);

async function makeFixtures(browser) {
  fs.mkdirSync(FIX, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lernapps-v1-'));
  const files = execFileSync('git', ['ls-tree', '--name-only', BASE, 'dist/'], { cwd: ROOT }).toString().split('\n').filter(f => /^dist\/[a-g]\d_.*\.html$|^dist\/z0_demo\.html$/.test(f));
  const urls = {};
  const ctx = await newContext(browser);
  for (const f of files) {
    const html = execFileSync('git', ['show', BASE + ':' + f], { cwd: ROOT, maxBuffer: 64 << 20 });
    const file = path.join(tmp, path.basename(f));
    fs.writeFileSync(file, html);
    const page = await newPage(ctx);
    await page.goto('file://' + file);
    const st0 = await page.evaluate(() => {
      const m = LA.data.manifest, out = [];
      for (const mo of m.modes) {
        const ls = LA.engine.levels(m, mo.id);
        for (const lp of mo.profiles || ['F', 'S', 'Fuchs']) for (const l of (ls.length ? ls : [null])) out.push({ modus: mo.id, stufe: l ? l.id : null, profil: lp, free: !!mo.free });
      }
      return out;
    });
    // gespeicherter Stand: ein Kind (F) mit zwei gespielten Runden und einer gewählten Stufe
    const pid = await page.evaluate(() => { const p = LA.profiles.add({ name: 'Mia', animal: 'hase', lp: 'F' }); LA.shell.selectProfile(p); return p.id; });
    const picks = await page.evaluate(() => LA.shell.modes().filter(x => !x.free).slice(0, 2).map(mo => { const ls = LA.shell.levels(mo.id); return [mo.id, (ls[ls.length > 1 ? 1 : 0] || { id: 1 }).id]; }));
    for (const [mo, lv] of picks) { await page.evaluate(([a, b]) => LA.shell.startRound(a, b), [mo, lv]); await playRound(page); }
    const res = await page.evaluate(pid => {
      LA.shell.showHome();
      const m = LA.data.manifest, ls = {};
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.includes(':' + m.id + ':')) ls[k] = localStorage.getItem(k); }
      return { app: m.id, file: m.file, storage: ls, pdata: LA.profiles.loadData(pid), pid };
    }, pid);
    const st = Object.assign(res, { urls: st0 });
    urls[st.file] = st.urls;
    fs.writeFileSync(path.join(FIX, st.file.replace('.html', '.json')), JSON.stringify({ app: st.app, pid: st.pid, storage: st.storage }, null, 1));
    ok(page.errors.length === 0 && Object.keys(st.storage).length >= 2 && st.pdata.log.length > 0, st.file + ': Stand 1.0 gesichert (' + st.pdata.log.length + ' Protokollsätze) ' + page.errors.join('; '));
    await page.close();
  }
  fs.writeFileSync(path.join(FIX, 'urls.json'), JSON.stringify(urls, null, 0).replace(/\],"/g, '],\n"'));
  fs.rmSync(tmp, { recursive: true, force: true });
  await ctx.close();
}

async function run(browser, name) {
  if (args.includes('--fixtures')) { await makeFixtures(browser); return browser.close(); }
  const urls = JSON.parse(fs.readFileSync(path.join(FIX, 'urls.json'), 'utf8'));
  const only = args.filter(a => !a.startsWith('--'));
  const files = Object.keys(urls).filter(f => !only.length || only.some(o => f.startsWith(o)));
  const ctx = await newContext(browser);
  for (const file of files) {
    section(name + ' · ' + file);
    const url0 = 'file://' + path.join(ROOT, 'dist', file);
    const page = await newPage(ctx);
    // 1. bisherige Aufrufe
    let bad = [], played = 0;
    const presets = async () => page.evaluate(() => {           // Pflicht-Einstellungen (z. B. Subtraktionsverfahren) wie eine Lehrkraft setzen
      const m = LA.data.manifest, app = LA.profiles.settings.app;
      for (const k of m.requiredSettings || []) if (!app[k]) app[k] = m.settingsInfo[k].options[0][0];
      LA.profiles.save();
    });
    await page.goto(url0); await page.evaluate(() => localStorage.clear()); await page.reload(); await presets();
    for (const u of urls[file]) {
      const q = 'modus=' + u.modus + (u.stufe != null ? '&stufe=' + u.stufe : '') + '&profil=' + u.profil + '&seed=7&runde=3';
      await page.goto(url0 + '?' + q);
      await page.locator('.profile-tile').last().click();             // Gast
      const st = await page.evaluate(() => ({ screen: LA.shell.screen, mode: LA.shell.round ? LA.shell.round.modeId : (LA.shell.session.pdata.lastMode), level: LA.shell.round ? LA.shell.round.level : LA.shell.session.pdata.cur[LA.shell.session.pdata.lastMode] }));
      const want = u.free ? 'free' : 'round';
      if (st.screen !== want || st.mode !== u.modus || (u.stufe != null && st.level !== u.stufe)) { bad.push(q + ' → ' + JSON.stringify(st)); continue; }
      if (!u.free && u.profil === 'S') { const r = await playRound(page); if (r.screen !== 'result') bad.push(q + ' Runde endet nicht (' + r.screen + ')'); else played++; }
      if (page.errors.length) { bad.push(q + ': ' + page.errors.join('; ')); page.errors.length = 0; }
    }
    ok(!bad.length, urls[file].length + ' bisherige Aufrufe starten Übung und Stufe, ' + played + ' Runden gespielt' + (bad.length ? ': ' + bad.slice(0, 4).join(' | ') : ''));
    // 2. gespeicherter Stand 1.0
    const fx = JSON.parse(fs.readFileSync(path.join(FIX, file.replace('.html', '.json')), 'utf8'));
    await page.goto(url0);
    await page.evaluate(s => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, fx.storage);
    await page.reload(); await presets(); await page.reload();
    const before = JSON.parse(fx.storage[Object.keys(fx.storage).find(k => k.endsWith(':' + fx.pid))]);
    ok(await page.locator('.profile-tile', { hasText: 'Mia' }).count() === 1, 'Stand 1.0: Profil „Mia“ ist da');
    await page.locator('.profile-tile', { hasText: 'Mia' }).click();
    const after = await page.evaluate(pid => ({ screen: LA.shell.screen, lp: LA.shell.lp, d: LA.profiles.loadData(pid) }), fx.pid);
    eq([after.screen, after.lp], ['home', 'F'], 'Stand 1.0: Startbildschirm mit Lernweg F');
    eq([after.d.stars, after.d.rounds, after.d.log.length, after.d.cur, after.d.lastMode], [before.stars, before.rounds, before.log.length, before.cur, before.lastMode], 'Stand 1.0: Sterne, Runden, Protokoll, Stufen erhalten');
    ok(!page.errors.length, 'Stand 1.0: keine Skriptfehler ' + page.errors.join('; '));
    await page.close();
  }
  await ctx.close();
  await browser.close();
}

main('regression', run).catch(e => { console.error(e); process.exit(1); });
