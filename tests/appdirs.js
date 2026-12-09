/* Ordner der Apps für Tests und Werkzeuge – wie build.py: Umgebungsvariable LA_APPS (eine oder mehrere Ordner mit
   App-Ordnern, getrennt mit „:“, unter Windows „;“), sonst apps/ dieses Repositorys. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const bases = () => process.env.LA_APPS
  ? process.env.LA_APPS.split(path.delimiter).filter(Boolean).map(p => path.resolve(p))
  : [path.join(ROOT, 'apps')];
/** Alle App-Ordner (mit manifest.json), sortiert nach Ordnername. */
const appDirs = () => [].concat(...bases().map(b => fs.readdirSync(b).map(a => path.join(b, a))
  .filter(d => fs.existsSync(path.join(d, 'manifest.json'))))).sort((a, b) => path.basename(a).localeCompare(path.basename(b)));
/** Ordner einer App über ihren Ordnernamen, oder null. */
const appDir = name => appDirs().find(d => path.basename(d) === name) || null;

module.exports = { bases, appDirs, appDir };
