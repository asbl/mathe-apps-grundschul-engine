/* Bilder für das Lehrerhandbuch: je App und Übungsform ein Bildschirmfoto, 1024×768 bei Faktor 0,75 (768×576 px, JPEG).
   Aufruf: node tests/handbuch_bilder.js [app …]      (ohne Namen: alle Apps) · danach: python3 build.py --handbuch
   Ablage: dist/handbuch/bilder/<app>_<modus>.jpg
   Im Manifest lässt sich je Modus nachsteuern: "handbuchBild": {"<modus>": {"stufe": 2, "seed": 3, "profil": "Fuchs", "klicks": [".sel"], "settings": {…}}} */
'use strict';
const fs = require('fs');
const path = require('path');
const pw = require(process.env.PW_PATH || 'playwright');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'dist', 'handbuch', 'bilder');

(async () => {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(ROOT, 'apps')).filter(a => fs.existsSync(path.join(ROOT, 'apps', a, 'manifest.json'))).sort();
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  let fails = 0, count = 0;
  for (const name of names) {
    const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps', name, 'manifest.json'), 'utf8'));
    if (m.index === false) continue;
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 0.75, locale: 'de-DE' });
    await ctx.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const base = 'file://' + path.join(ROOT, 'dist', m.file);
    // Einstellungen für die Fotos: Übungen mit Zeit erlaubt, Pflichteinstellungen mit der ersten Möglichkeit
    await page.goto(base + '?embed=1&profil=S');
    await page.evaluate(req => {
      LA.profiles.settings.timedModes = true;
      for (const [k, v] of Object.entries(req)) LA.profiles.settings.app[k] = v;
      LA.profiles.save();
    }, Object.fromEntries((m.requiredSettings || []).map(k => [k, m.settingsInfo[k].options[0][0]])));
    const conf = m.handbuchBild || {};
    for (const mode of m.modes) {
      const c = conf[mode.id] || {};
      const profil = c.profil || ((mode.profiles || ['S']).includes('S') ? 'S' : mode.profiles[0]);
      const lv = mode.levels || [];
      const level = c.stufe || lv[Math.floor((lv.length - 1) / 2)] || '';
      const url = base + `?embed=1&profil=${profil}&modus=${mode.id}` + (level ? `&stufe=${level}` : '') + `&seed=${c.seed || 1}`;
      if (c.settings) {
        await page.goto(base + '?embed=1&profil=S');
        await page.evaluate(x => { Object.assign(LA.profiles.settings.app, x); LA.profiles.save(); }, c.settings);
      }
      await page.goto(url);
      await page.waitForTimeout(400);
      try { await page.waitForSelector('.stage, .free-box, .screen:not(.profiles):not(.home)', { timeout: 4000 }); } catch (e) { /* freie Formen ohne .stage */ }
      if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
      for (const sel of c.klicks || []) { await page.locator(sel).first().click(); await page.waitForTimeout(250); }
      await page.waitForTimeout(800);
      const file = path.join(OUT, path.basename(m.file, '.html') + '_' + mode.id + '.jpg');
      await page.screenshot({ path: file, type: 'jpeg', quality: 72 });
      const screen = await page.evaluate(() => (document.querySelector('.screen') || {}).className || '');
      count++;
      const txt = await page.evaluate(() => document.body.innerText);
      if (/Lehrerin|freigeschaltet|eingestellt werden/.test(txt)) { fails++; console.log(`  ✘ ${name} ${mode.id}: Hinweis an die Lehrkraft im Bild`); }
      if (/\b(profiles|home)\b/.test(screen)) { fails++; console.log(`  ✘ ${name} ${mode.id}: Startseite statt Übung (${screen})`); }
    }
    if (errors.length) { fails++; console.log('  ✘ ' + name + ': ' + errors[0]); }
    console.log(`${name}: ${m.modes.length} Bilder`);
    await ctx.close();
  }
  await browser.close();
  console.log(`${count} Bilder, ${fails} Probleme`);
  process.exit(fails ? 1 : 0);
})();
