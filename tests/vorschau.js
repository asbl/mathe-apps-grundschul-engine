/* Vorschaubilder für die Übersichtsseite (dist/index.html): je App ein Bild der ersten Übungsform, 512×384 px.
   Aufruf: node tests/vorschau.js [app …]      (ohne Namen: alle Apps) · danach: python3 build.py --index
   Im Manifest lässt sich das Bild festlegen: "vorschau": {"modus": "…", "stufe": 2, "seed": 3} */
'use strict';
const fs = require('fs');
const path = require('path');
const pw = require(process.env.PW_PATH || 'playwright');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'dist', 'vorschau');

(async () => {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(ROOT, 'apps')).filter(a => fs.existsSync(path.join(ROOT, 'apps', a, 'manifest.json'))).sort();
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 0.5, locale: 'de-DE' });
  await ctx.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  let fails = 0;
  for (const name of names) {
    const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps', name, 'manifest.json'), 'utf8'));
    if (m.index === false) continue;
    const v = m.vorschau || {};
    const mode = m.modes.find(x => x.id === v.modus) || m.modes.find(x => !x.free && !x.partner && (x.profiles || ['S']).includes('S')) || m.modes[0];
    const level = v.stufe || mode.levels[Math.floor((mode.levels.length - 1) / 2)];
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const url = 'file://' + path.join(ROOT, 'dist', m.file) + `?embed=1&profil=${v.profil || 'S'}&modus=${mode.id}&stufe=${level}&seed=${v.seed || 1}`;      // profil: z. B. Fuchs für reine Fuchs-Apps (D6)
    await page.goto(url);
    if ((m.requiredSettings || []).length) {              // Pflichteinstellung der Lehrkraft (z. B. Verfahren in B6): für das Bild die erste Möglichkeit
      const set = {}; for (const k of m.requiredSettings) set[k] = (v.settings || {})[k] || m.settingsInfo[k].options[0][0];
      await page.evaluate(x => { Object.assign(LA.profiles.settings.app, x); LA.profiles.save(); }, set);
      await page.goto(url);
    }
    await page.waitForSelector('.stage, .free-box');      // freie Übungsformen haben keine Aufgabenbühne
    if (await page.locator('.stage.is-example').count()) await page.locator('.bubble-actions .btn').click();
    await page.waitForTimeout(700);
    const file = path.join(OUT, path.basename(m.file, '.html') + '.jpg');
    await page.screenshot({ path: file, type: 'jpeg', quality: 82 });
    if (errors.length) { fails++; console.log('  ✘ ' + name + ': ' + errors[0]); }
    console.log(`${path.relative(ROOT, file)}  ${Math.round(fs.statSync(file).size / 1024)} KB  (${mode.id}, Stufe ${level})`);
    await page.close();
  }
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
