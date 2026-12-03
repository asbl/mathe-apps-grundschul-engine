/* Generator- und Prüffunktions-Tests für E4 Lineal und Längen (T13.1, T13.2): node apps/e4_laengen/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/measure.js', 'components/ruler.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, RU = globalThis.LA.Ruler, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const texts = require('./texts.json');
/* unabhängig: Längen aus dem Text in Millimeter umrechnen */
const F = { mm: 1, cm: 10, m: 1000, km: 1000000 };
const mmOf = txt => { const p = txt.trim().split(/\s+/); let s = 0; assert.ok(p.length === 2 || p.length === 4, txt); for (let i = 0; i < p.length; i += 2) { assert.ok(/^\d+$/.test(p[i]) && F[p[i + 1]], txt); s += Number(p[i]) * F[p[i + 1]]; } return s; };
const fmt = mm => (mm >= 10 && mm % 10 ? Math.floor(mm / 10) + ' cm ' + mm % 10 + ' mm' : mm >= 10 ? mm / 10 + ' cm' : mm + ' mm');
const nums = s => (s.match(/\d+/g) || []).map(Number);
const VERIFY = {
  messen(t, level, lp) {
    const d = t.data, L = d.L; int(L, 20, 129); assert.strictEqual(d.fine, level === 2); if (level === 1) assert.strictEqual(L % 10, 0); else assert.ok(L % 10 > 0);
    assert.ok(d.zero !== 0 && Number.isInteger(d.zero)); int(L - d.zero, 10, 139); if (lp !== 'Fuchs' || !d.fine) assert.strictEqual(Math.abs(d.zero % 10), 0);
    const sol = d.fine ? [Math.floor(L / 10), L % 10] : L / 10; assert.deepStrictEqual(t.solution, sol);
    const wrong = L - d.zero, ans = d.fine ? [Math.floor(wrong / 10), wrong % 10] : wrong / 10;
    if (d.fine || wrong % 10 === 0) assert.strictEqual(M.messen.check(t, ans).errorCode, 'NULLPUNKT', 'vom Lineal abgelesen, ohne es anzulegen');
    assert.strictEqual(M.messen.check(t, d.fine ? [Math.floor(L / 10) + 1, L % 10] : L / 10 + 1).errorCode, 'NULLPUNKT', 'ab der 1 gemessen');
    if (d.fine && Math.floor(L / 10) !== L % 10 && ![L - d.zero, L + 10].includes((L % 10) * 10 + Math.floor(L / 10)) ) assert.strictEqual(M.messen.check(t, [L % 10, Math.floor(L / 10)]).errorCode, 'EINHEIT');
    if (d.fine) assert.ok(!M.messen.check(t, ['', '']).ok);
    assert.ok(t.hints[1].text.includes(fmt(L)));
    return 'L' + (Math.floor(L / 10) % 4) + (d.zero < 0 ? 'l' : 'r');
  },
  zeichnen(t, level, lp) {
    const d = t.data, L = d.L; int(L, 11, 120); assert.strictEqual(t.solution, L); if (level === 1) assert.strictEqual(L % 10, 0); else assert.ok(L % 10 > 0); if (lp === 'F' && level === 2) assert.strictEqual(L % 10, 5);
    assert.strictEqual(mmOf(t.prompt.replace('Zeichne eine Strecke: ', '').replace(/\.$/, '')), L, 'die Angabe in der Aufgabe ist die Länge');
    assert.strictEqual(M.zeichnen.check(t, L - 10).errorCode, 'NULLPUNKT'); assert.ok(!M.zeichnen.check(t, 0).ok); assert.ok(!M.zeichnen.check(t, L + 1).ok && !M.zeichnen.check(t, L + 1).errorCode);
    return 'L' + (Math.floor(L / 10) % 4) + (d.asMm ? 'm' : '');
  },
  ordnen(t, level, lp) {
    const s = t.solution, mm = s.map(mmOf); int(s.length, lp === 'F' ? 3 : lp === 'S' ? 4 : 5, lp === 'F' ? 3 : lp === 'S' ? 4 : 5);
    for (let i = 1; i < mm.length; i++) assert.ok(mm[i - 1] < mm[i], 'streng aufsteigend: ' + s.join(' < '));
    assert.deepStrictEqual(t.data.cards.slice().sort(), s.slice().sort()); assert.notDeepStrictEqual(t.data.cards, s);
    const units = new Set(s.map(x => x.split(' ').pop())); if (level === 1) assert.deepStrictEqual([...units], ['cm']); else assert.ok(units.size >= 2, 'mindestens zwei Einheiten');
    if (level === 3) assert.ok(mm.every(x => x >= 300));
    const naive = s.map((x, i) => [parseInt(x, 10), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => s[x[1]]);
    if (level > 1 && lp !== 'F') { assert.notDeepStrictEqual(naive, s, 'nur nach der Zahl geordnet ist falsch'); assert.strictEqual(M.ordnen.check(t, naive).errorCode, 'EINHEIT'); }
    assert.ok(!M.ordnen.check(t, s.slice().reverse()).ok);
    return 'n' + (mm[0] % 3) + (level > 1 ? [...units].sort().join('') : mm[1] % 3);
  },
  umwandeln(t, level, lp) {
    const d = t.data, from = mmOf(d.from); assert.ok(F[d.to]); assert.strictEqual(t.solution * F[d.to], from, d.from + ' = ' + t.solution + ' ' + d.to); int(t.solution, 1, 99999);
    assert.ok(String(t.solution).length <= t.maxLen);
    const w = d.vars.way; assert.ok(w.startsWith(d.from + ' = ') && w.endsWith(' = ' + t.solution + ' ' + d.to), w);
    const rule = d.vars.rule.split(' = ').map(mmOf); assert.strictEqual(rule[0], rule[1], d.vars.rule); assert.ok(d.vars.rule.includes(' ' + d.to));
    assert.strictEqual(M.umwandeln.check(t, t.solution * (t.solution * 10 === parseInt(d.from, 10) ? 100 : 10)).errorCode, 'UMWANDLUNG_NULLEN');
    if (d.from.split(' ').length === 2 && parseInt(d.from, 10) !== t.solution) assert.strictEqual(M.umwandeln.check(t, parseInt(d.from, 10)).errorCode, 'EINHEIT', 'Zahl nicht umgewandelt');
    if (d.from.split(' ').length === 4) { const p = d.from.split(' '), cat = Number(p[0] + p[2]); if (cat !== t.solution) assert.strictEqual(M.umwandeln.check(t, cat).errorCode, 'UMWANDLUNG_NULLEN', 'Zahlen nur aneinandergehängt'); assert.ok(lp !== 'F'); }
    if (lp === 'F') assert.ok(F[d.to] < from / t.solution * 1 + 1 && t.solution > parseInt(d.from, 10), 'F: nur in die kleinere Einheit');
    if (level === 2) assert.ok(!/km/.test(d.from + d.to));
    return d.kind;
  },
  schaetzen(t, level, lp) {
    const d = t.data, th = LA.app.THINGS.find(x => x.id === d.th); assert.ok(th); if (level === 2) assert.ok(th.u !== 'km');
    assert.ok(t.choices.some(c => c.value === t.solution)); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, t.choices.length); int(t.choices.length, 2, 4);
    assert.ok(th.satz.includes(th.n + ' ' + th.u));
    if (d.kind === 'einheit') { assert.strictEqual(t.solution, th.n + ' ' + th.u); assert.strictEqual(t.prompt, th.q); for (const c of t.choices) { assert.strictEqual(parseInt(c.value, 10), th.n); if (c.value !== t.solution) assert.strictEqual(M.schaetzen.check(t, c.value).errorCode, 'EINHEIT'); } }
    else { assert.ok(lp !== 'F'); assert.strictEqual(t.solution, th.id); assert.ok(t.prompt.includes(th.n + ' ' + th.u)); const m = th.n * F[th.u]; for (const c of t.choices) if (c.value !== th.id) { const o = LA.app.THINGS.find(x => x.id === c.value), om = o.n * F[o.u]; assert.ok(om >= 4 * m || 4 * om <= m, 'Ablenker deutlich länger oder kürzer'); } }
    return d.kind + th.u;
  },
  raetsel(t, level, lp) {
    const d = t.data, v = d.vars, n = nums(d.story), k = d.kind; let sol;
    if (k === 'rest') { assert.deepStrictEqual(n, [1, v.a]); sol = 100 - v.a; assert.ok(/1 m lang/.test(d.story) && /cm/.test(t.prompt)); }
    if (k === 'reihe') { assert.deepStrictEqual(n, [v.n, v.a]); sol = v.n * v.a; }
    if (k === 'groesser') { assert.deepStrictEqual(n, [1, v.b, v.c]); sol = 100 + v.b + v.c; assert.ok(t.prompt.includes(v.name2) && v.name !== v.name2); assert.strictEqual(M.raetsel.check(t, 10 + v.b + v.c).errorCode, 'UMWANDLUNG_NULLEN'); }
    if (k === 'unterschied') { assert.deepStrictEqual(n, [v.a, v.b]); sol = v.a * 10 - v.b; assert.ok(sol > 0); if (Math.abs(v.a - v.b) !== sol) assert.strictEqual(M.raetsel.check(t, Math.abs(v.a - v.b)).errorCode, 'EINHEIT'); }
    if (k === 'weg') { assert.deepStrictEqual(n, [1, v.a]); sol = 1000 - v.a; assert.ok(/1 km lang/.test(d.story)); }
    if (k === 'runden') { assert.deepStrictEqual(n, [v.a, v.n]); assert.strictEqual(v.a * v.n % 1000, 0); sol = v.a * v.n / 1000; assert.strictEqual(M.raetsel.check(t, v.a * v.n).errorCode, 'EINHEIT'); }
    assert.strictEqual(t.solution, sol); int(sol, 1, 9999); assert.ok(v.way.includes('= ' + sol + ' '), v.way); assert.ok(String(sol).length <= t.maxLen);
    assert.ok(!d.traps.includes(sol) && !d.unit.includes(sol));
    return k + (sol % 2);
  },
  forscher(t) {
    const d = t.data, k = t.kind, v = d.vars;
    if (k === 'schulweg') { assert.deepStrictEqual(nums(d.story), [v.w, 5]); assert.strictEqual(t.solution * 1000, v.w * 2 * 5); assert.ok(Number.isInteger(t.solution)); assert.strictEqual(M.forscher.check(t, t.solution * 10).errorCode, 'UMWANDLUNG_NULLEN'); }
    if (k === 'stimmt') { const km = v.w * 10 / 1000; assert.strictEqual(d.truth, d.c === km); assert.strictEqual(t.solution, 'a'); const right = t.choices.find(c => c.value === 'a').label; assert.strictEqual(right.startsWith('Ja.'), d.truth); assert.ok(right.includes(v.w * 10 + ' m') && right.includes(km + ' km')); assert.ok(t.prompt.includes('Begründe')); assert.strictEqual(t.choices.length, 3); assert.ok(d.story.includes(d.c + ' km')); }
    if (k === 'gleich') { assert.ok(t.prompt.includes('Finde alle')); assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards).size, 6); assert.strictEqual(mmOf(v.l), d.mm); assert.deepStrictEqual(t.solution, d.cards.map((x, i) => (mmOf(x) === d.mm ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 2, 3); }
    if (k === 'stapel') { assert.deepStrictEqual(nums(d.story), [d.t, d.n]); assert.strictEqual(t.solution * 10, d.t * d.n); assert.ok(Number.isInteger(t.solution)); }
    if (k === 'kette') { assert.strictEqual(t.solution * d.a, 100); assert.ok(d.story.includes(d.a + ' cm')); }
    return k;
  }
};
/* Erweiterung 1.1 (W-E4): Vergleichen (Kl. 1), Komma, zwei Schritte – unabhängig nachgerechnet */
VERIFY.vergleich = (t) => {
  const d = t.data; assert.notStrictEqual(d.len.rot, d.len.blau);
  assert.strictEqual(t.solution, d.len.rot > d.len.blau ? 'rot' : 'blau', 'länger nach Länge, nicht nach dem Ende');
  if (t.kind === 'direkt') { const er = d.off.rot + d.len.rot, eb = d.off.blau + d.len.blau; assert.ok((er > eb ? 'rot' : 'blau') !== t.solution, 'Falle: die kürzere Schnur endet weiter rechts'); assert.strictEqual(M.vergleich.check(t, er > eb ? 'rot' : 'blau').errorCode, 'ENDE_STATT_LAENGE'); }
  assert.ok(typeof t.spoken === 'string' && t.spoken.length > 0, 'wird vorgelesen');
  return t.kind + t.solution;
};
VERIFY.komma = (t) => {
  const d = t.data, dec = Number(d.vars.dec.replace(',', '.'));
  assert.ok(Math.abs(dec * d.f - d.n) < 1e-9, 'Komma-Zahl · Faktor = kleine Einheit');
  assert.ok(/,/.test(d.vars.dec), 'mit Komma');
  if (d.toSmall) { assert.strictEqual(t.solution, d.n); for (const x of d.traps) assert.strictEqual(M.komma.check(t, x).errorCode, 'KOMMA_FALSCH'); }
  else assert.strictEqual(new Set(t.choices.map(c => c.value)).size, 3);
  return t.kind + (d.n % 3);
};
VERIFY.zweischritt = (t) => { const d = t.data, F = { km: 1000000, m: 1000, cm: 10, mm: 1 }, [a, b, c] = d.units; assert.deepStrictEqual(t.solution, [[d.n * F[a] / F[b], d.n * F[a] / F[c]]]); return t.kind + d.n % 3; };
const COMP = { messen: 'messen', zeichnen: 'messen', ordnen: 'vorstellen', umwandeln: 'umwandeln', schaetzen: 'vorstellen', raetsel: 'umwandeln', forscher: 'forschen', vergleich: 'vorstellen', komma: 'umwandeln', zweischritt: 'umwandeln' };
const LIMIT = { messen: 0.4, zeichnen: 0.4, ordnen: 0.5, umwandeln: 0.55, schaetzen: 0.6, raetsel: 0.55, vergleich: 0.36, komma: 0.3, zweischritt: 0.3 };
const pools = {};

for (const meta of manifest.modes.filter(m => !m.free)) {
  const mode = M[meta.id];
  for (const level of meta.levels) for (const lp of meta.profiles) {
    test(`Generator ${meta.id} · Stufe ${level} · Profil ${lp}: ${N} Aufgaben`, () => {
      const rng = LA.rng.mulberry32(level * 131 + lp.length * 7 + meta.id.length);
      const classes = {}, keys = new Set();
      for (let i = 0; i < N; i++) {
        const t = mode.generate(level, lp, rng);
        const cls = VERIFY[meta.id](t, level, lp);
        classes[cls] = (classes[cls] || 0) + 1; keys.add(t.key);
        assert.strictEqual(t.meta.competence, COMP[meta.id]);
        const sol = mode.solve(t), r = mode.check(t, sol);
        assert.ok(r.ok, 'check lehnt die Musterlösung ab: ' + t.key);
        const texts = [t.prompt, mode.label(t), r.praise || mode.praise(t)].concat(t.hints.map(h => h.text), (t.choices || []).map(c => c.label));
        for (const x of texts) {
          assert.ok(typeof x === 'string' && x.length > 0 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`);
        }
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
        if (mode.brief) assert.ok(String(mode.brief(sol, t)).length > 0);
        if (t.answerType === 'number') { assert.ok(String(t.solution).length <= t.maxLen); assert.ok(!mode.check(t, t.solution + 1).ok); }
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= (LIMIT[meta.id] || 0.30), `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 240)})`);
      pools[meta.id + level + lp] = keys.size;
      const a = LA.rng.mulberry32(5), c = LA.rng.mulberry32(5);
      for (let i = 0; i < 300; i++) assert.strictEqual(mode.generate(level, lp, a).key, mode.generate(level, lp, c).key, 'nicht deterministisch');
    });
  }
}

test('Runden: keine Wiederholung derselben Aufgabe, solange der Vorrat reicht', () => {
  for (const meta of manifest.modes.filter(m => !m.free)) for (const level of meta.levels) for (const [lp, size] of [['F', 5], ['S', 8], ['Fuchs', 6]]) {
    if (!meta.profiles.includes(lp)) continue;
    for (let seed = 1; seed <= 100; seed++) {
      const r = new LA.engine.Round({ appId: 'e4', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});





test('Abnahme E4: Lineal rechnet in ganzen Millimetern; Maßstab je Gerät', () => {
  assert.deepStrictEqual([74, 70, 4, 125, 10].map(RU.fmt), ['7 cm 4 mm', '7 cm', '4 mm', '12 cm 5 mm', '1 cm']);
  for (let mm = 1; mm <= 200; mm++) assert.strictEqual(mmOf(RU.fmt(mm)), mm);
  assert.deepStrictEqual([RU.toMm(3, 'cm'), RU.toMm(2, 'm'), RU.toMm(1, 'km'), RU.toMm(7, 'mm')], [30, 2000, 1000000, 7]);
  LA.storage.init('e4test', { m: {}, setItem(k, v) { this.m[k] = String(v); }, getItem(k) { return k in this.m ? this.m[k] : null; }, removeItem(k) { delete this.m[k]; } });
  RU.setScale(null);
  assert.deepStrictEqual(RU.scale, { px: RU.DEFAULT, calibrated: false }, 'ohne Kalibrierung: üblicher Wert, nicht echt');
  assert.deepStrictEqual(RU.setScale(52.34), { px: 52.3, calibrated: true });
  assert.deepStrictEqual(LA.storage.load('ruler_scale').px, 52.3, 'Kalibrierung liegt im Speicher des Geräts');
  assert.deepStrictEqual(RU.setScale(500), { px: 80, calibrated: true }, 'unsinnige Werte werden begrenzt');
  assert.deepStrictEqual(RU.setScale(null), { px: RU.DEFAULT, calibrated: false });
  assert.strictEqual(texts['ka.none'].includes('Am Bildschirm sind die Zentimeter nicht echt.'), true);
  assert.strictEqual(require('../../core/texts.json')['rl.notreal'], 'Am Bildschirm sind die Zentimeter nicht echt.');
  assert.deepStrictEqual(Object.keys(manifest.errorCodes), ['NULLPUNKT', 'EINHEIT', 'UMWANDLUNG_NULLEN', 'ENDE_STATT_LAENGE', 'KOMMA_FALSCH']);
});

test('Fehlermuster der App-Karte: 1 statt 0, 3 m 5 cm = 35 cm', () => {
  const rng = LA.rng.mulberry32(5); let a = 0, b = 0;
  for (let i = 0; i < 3000; i++) {
    const t = M.messen.generate(1, 'S', rng); if (t.data.zero === -10) { assert.strictEqual(M.messen.check(t, t.solution + 1).errorCode, 'NULLPUNKT'); a++; }
    const u = M.umwandeln.generate(3, 'S', rng); if (u.data.kind === 'mcm>cm') { const p = u.data.from.split(' '); if (Number(p[2]) < 10) { assert.strictEqual(M.umwandeln.check(u, Number(p[0] + p[2])).errorCode, 'UMWANDLUNG_NULLEN'); assert.strictEqual(u.solution, Number(p[0]) * 100 + Number(p[2])); b++; } }
  }
  assert.ok(a > 300 && b > 100, a + ' / ' + b);
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(3, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['gleich', 'kette', 'schulweg', 'stapel', 'stimmt']);
});

console.log(n + ' Tests bestanden (e4_laengen).');
