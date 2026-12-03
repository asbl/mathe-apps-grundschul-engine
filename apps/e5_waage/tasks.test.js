/* Generator- und Prüffunktions-Tests für E5 Balkenwaage (T13.1, T13.2): node apps/e5_waage/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/balance.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, BA = globalThis.LA.Balance, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const texts = require('./texts.json');
/* unabhängig: Gewichte aus dem Text in Gramm, kleinste Stückzahl per Breitensuche, Teilsummen per Aufzählung */
const gOf = txt => { const p = txt.trim().split(/\s+/); let s = 0; assert.ok(p.length === 2 || p.length === 4, txt); for (let i = 0; i < p.length; i += 2) { assert.ok(/^\d+$/.test(p[i]) && ['g', 'kg'].includes(p[i + 1]), txt); s += Number(p[i]) * (p[i + 1] === 'kg' ? 1000 : 1); } return s; };
const minCount = (n, set) => { const dist = new Map([[0, 0]]); let layer = [0]; while (layer.length) { const nx = []; for (const x of layer) for (const d of set) { const y = x + d; if (y <= n && !dist.has(y)) { dist.set(y, dist.get(x) + 1); nx.push(y); } } if (dist.has(n)) return dist.get(n); layer = nx; } return dist.has(n) ? dist.get(n) : null; };
const subsetSums = set => { const out = new Set(); for (let m = 1; m < (1 << set.length); m++) { let s = 0; set.forEach((d, i) => { if (m & (1 << i)) s += d; }); out.add(s); } return out; };
const O = id => { const o = LA.app.OBJ.find(x => x.id === id); assert.ok(o, id); return o; };
const total = l => l.reduce((a, b) => a + b, 0);
const VERIFY = {
  schwerer(t, level, lp) {
    const d = t.data, a = O(d.left), b = O(d.right); assert.notStrictEqual(a.id, b.id); assert.notStrictEqual(a.g, b.g);
    const heavy = a.g > b.g ? a : b, light = heavy === a ? b : a; assert.ok(heavy.g >= 2 * light.g, 'deutlicher Unterschied');
    assert.strictEqual(t.solution, d.q === 'schwerer' ? heavy.id : light.id); assert.strictEqual(d.trap, light.size > heavy.size); assert.strictEqual(d.hold, lp !== 'F');
    if (lp === 'F') { assert.ok(!d.trap); assert.strictEqual(d.q, 'schwerer'); }
    assert.deepStrictEqual(t.choices.map(c => c.value), [a.id, b.id]); assert.ok(t.prompt.includes(d.q));
    const wrong = t.solution === a.id ? b.id : a.id; assert.strictEqual(M.schwerer.check(t, wrong).errorCode, d.trap ? 'GROESSE_GEWICHT' : undefined);
    assert.ok(t.hints[1].text.includes(heavy.name) && t.hints[1].text.includes(light.name));
    return (d.trap ? 'T' : 'n') + d.q[0] + (a.g > b.g ? 'l' : 'r') + (heavy.g % 3 === 0 ? 'a' : 'b');
  },
  gleichgewicht(t, level, lp) {
    const d = t.data; int(d.t, level === 1 ? 3 : 100, level === 1 ? 100 : 1000); assert.deepStrictEqual(d.set, level === 1 ? [1, 2, 5, 10, 20, 50] : [10, 20, 50, 100, 200, 500]);
    assert.strictEqual(total(d.few), d.t); assert.ok(d.few.every(x => d.set.includes(x))); assert.strictEqual(d.few.length, minCount(d.t, d.set), 'kleinste Stückzahl'); int(d.few.length, 1, lp === 'F' ? 2 : lp === 'S' ? 3 : 4);
    assert.ok(M.gleichgewicht.check(t, { total: d.t, pieces: [] }).ok && !M.gleichgewicht.check(t, { total: d.t + d.set[0], pieces: [] }).ok && !M.gleichgewicht.check(t, { total: 0, pieces: [] }).ok);
    assert.strictEqual(gOf(d.vars.t), d.t);
    return 'k' + d.few.length + ':' + (d.t % 7);
  },
  bestimmen(t, level, lp) {
    const d = t.data, o = O(d.obj); assert.strictEqual(t.solution, d.w); assert.ok(level === 1 ? o.g <= 100 : o.g >= 100); assert.ok(d.w >= 1 && d.w >= o.g * 0.75 && d.w <= o.g * 1.25, 'nahe am hinterlegten Gewicht');
    assert.strictEqual(total(d.few), d.w); assert.strictEqual(d.few.length, minCount(d.w, d.set)); int(d.few.length, 1, lp === 'F' ? 3 : 5); assert.ok(t.prompt.includes(o.name)); assert.ok(String(d.w).length <= t.maxLen);
    assert.ok(!M.bestimmen.check(t, d.w + 1).ok);
    return o.id.slice(0, 2) + (d.w % 2);
  },
  einheit(t, level, lp) {
    const d = t.data;
    if (d.kind === 'wahl') { const th = LA.app.THINGS.find(x => x[0] === d.text); assert.ok(th); assert.strictEqual(t.solution, th[1]); assert.deepStrictEqual(t.choices.map(c => c.value), ['g', 'kg']); const n = Number(th[0].match(/\d+$/)[0]); assert.ok(th[1] === 'kg' ? n <= 40 : n >= 10 && n <= 500, 'plausible Größenordnung'); return 'w' + th[1] + (LA.app.THINGS.indexOf(th) % 3); }
    assert.strictEqual(t.solution * (d.to === 'kg' ? 1000 : 1), gOf(d.from)); assert.ok(d.vars.way.startsWith(d.from + ' = ') && d.vars.way.endsWith(' = ' + t.solution + ' ' + d.to));
    assert.strictEqual(M.einheit.check(t, t.solution * 10).errorCode, 'UMWANDLUNG_NULLEN');
    if (d.kind === 'kgg>g') { assert.ok(lp !== 'F'); const p = d.from.split(' '), cat = Number(p[0] + p[2]); if (cat !== t.solution) assert.strictEqual(M.einheit.check(t, cat).errorCode, 'UMWANDLUNG_NULLEN'); if (p[2] === '50') assert.strictEqual(M.einheit.check(t, Number(p[0]) * 1000 + 500).errorCode, 'UMWANDLUNG_NULLEN', '1 kg 50 g = 1500 g'); }
    return d.kind + (t.solution % 2);
  },
  ergaenzen(t, level, lp) {
    const d = t.data; int(d.x, 50, 990); assert.strictEqual(t.solution + d.x, 1000); assert.strictEqual(d.x % (lp === 'F' ? 100 : lp === 'S' ? 50 : 5), 0);
    assert.strictEqual(total(d.few), t.solution); assert.strictEqual(d.few.length, minCount(t.solution, d.set)); assert.ok(d.few.length <= 6);
    if (d.x < 100) assert.strictEqual(M.ergaenzen.check(t, 100 - d.x).errorCode, 'UMWANDLUNG_NULLEN'); assert.strictEqual(M.ergaenzen.check(t, 10000 - d.x).errorCode, 'UMWANDLUNG_NULLEN'); assert.ok(!d.traps.includes(t.solution));
    return 'x' + (d.x % 200 === 0 ? 'a' : d.x % 100 === 0 ? 'b' : d.x % 50 === 0 ? 'c' : 'd') + (d.x < 500 ? 'k' : 'g');
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'gleichung') { assert.strictEqual(d.n1 * d.x + d.a, d.n2 * d.x + d.b, 'Waage im Gleichgewicht'); assert.ok(d.n1 > d.n2 && d.x >= 2); assert.strictEqual(t.solution, (d.b - d.a) / (d.n1 - d.n2)); assert.strictEqual(total(d.fa), d.a); assert.strictEqual(total(d.fb), d.b); assert.ok(d.n1 + d.fa.length <= 5 && d.n2 + d.fb.length <= 4); const n = (d.story.match(/\d+/g) || []).map(Number); assert.deepStrictEqual(n, [d.n1].concat(d.a ? [d.a] : [], d.n2 ? [d.n2] : [], [d.b])); }
    if (k === 'alle') { const s = subsetSums(d.set); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (s.has(c) ? i : -1)).filter(i => i >= 0)); assert.deepStrictEqual(d.cards, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); int(t.solution.length, 3, 9); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'vier') { let good = 0; for (const set of d.sets) { const s = subsetSums(set); let all = true; for (let x = 1; x <= d.max; x++) if (!s.has(x)) all = false; assert.strictEqual(set.length, d.n); if (all) { good++; assert.strictEqual(t.solution, set.map(x => x + ' g').join(', ')); } } assert.strictEqual(good, 1, 'genau ein Satz wiegt alles'); assert.strictEqual(d.sets.length, 4); }
    if (k === 'begruende') { const big = O(d.big), small = O(d.small); assert.ok(big.size > small.size && small.g >= 1.5 * big.g); assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Begründe')); assert.ok(t.choices.find(c => c.value === 'a').label.includes(small.name)); assert.strictEqual(M.forscher.check(t, 'b').errorCode, 'GROESSE_GEWICHT'); assert.ok(d.story.includes(big.name)); }
    if (k === 'wenig') { assert.strictEqual(total(d.few), d.t); assert.strictEqual(d.few.length, minCount(d.t, d.set)); int(d.few.length, 3, 5); assert.ok(M.forscher.check(t, { total: d.t, pieces: d.few }).ok); assert.ok(!M.forscher.check(t, { total: d.t, pieces: d.few.concat(1) }).ok, 'zu viele Stücke'); assert.strictEqual(gOf(d.vars.t), d.t); }
    return k;
  }
};
/* Erweiterung 1.1 (W-E5): Tonne, Komma */
VERIFY.tonne = (t) => {
  const d = t.data;
  if (t.kind === 'wahl3') { assert.ok(['g', 'kg', 't'].includes(t.solution)); return 'w' + t.solution; }
  const dec = Number(d.vars.dec.replace(',', '.')); assert.ok(Math.abs(dec * 1000 - d.n) < 1e-9, 'Kommazahl · 1000 = kleine Einheit');
  if (d.toSmall) { assert.strictEqual(t.solution, d.n); for (const x of d.traps) assert.strictEqual(M.tonne.check(t, x).errorCode, 'KOMMA_FALSCH'); }
  else { assert.strictEqual(new Set(t.choices.map(c => c.value)).size, 3); assert.strictEqual(M.tonne.check(t, t.choices.find(c => c.value !== t.solution).value).errorCode, 'KOMMA_FALSCH'); }
  return t.kind + d.n % 3;
};
const COMP = { schwerer: 'vergleichen', gleichgewicht: 'wiegen', bestimmen: 'wiegen', einheit: 'einheiten', ergaenzen: 'einheiten', forscher: 'forschen', tonne: 'einheiten' };
const LIMIT = { schwerer: 0.5, gleichgewicht: 0.6, bestimmen: 0.4, einheit: 0.5, ergaenzen: 0.6, tonne: 0.3 };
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
      const r = new LA.engine.Round({ appId: 'e5', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});






test('Waage: Neigung proportional zur Differenz und begrenzt; Rechnen in ganzen Gramm', () => {
  assert.strictEqual(BA.tilt(100, 100), 0); assert.ok(BA.tilt(100, 200) > 0 && BA.tilt(200, 100) < 0, 'die schwere Seite geht nach unten');
  assert.strictEqual(BA.tilt(100, 200), -BA.tilt(200, 100));
  let prev = 0; for (let r = 101; r <= 150; r++) { const a = BA.tilt(100, r); assert.ok(a >= prev, 'größere Differenz, nicht kleinere Neigung'); prev = a; }
  assert.ok(BA.tilt(100, 120) / BA.tilt(100, 110) > 1.9 && BA.tilt(100, 120) / BA.tilt(100, 110) < 2.1, 'doppelte Differenz, etwa doppelte Neigung');
  for (const [l, r] of [[1, 1000], [0, 5], [1000, 1], [3, 500]]) assert.ok(Math.abs(BA.tilt(l, r)) <= 13, 'begrenzt');
  assert.ok(Math.abs(BA.tilt(1000, 999)) >= 1.5, 'auch 1 g Unterschied ist sichtbar');
  assert.deepStrictEqual([1050, 1000, 150, 2500, 7].map(BA.fmt), ['1 kg 50 g', '1 kg', '150 g', '2 kg 500 g', '7 g']);
  for (let n = 1; n <= 400; n++) { const f = BA.fewest(n); assert.strictEqual(total(f), n); assert.strictEqual(f.length, minCount(n, BA.PIECES)); }
  assert.strictEqual(BA.fewest(7, [2, 4]), null);
  for (const set of [[1, 2, 2], [1, 2, 4, 8], [2, 5, 10], [1, 3, 5, 7]]) assert.deepStrictEqual(BA.sums(set), [...subsetSums(set)].sort((a, b) => a - b));
  assert.deepStrictEqual(BA.sums([1, 2, 4, 8]), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  assert.deepStrictEqual(Object.keys(manifest.errorCodes), ['GROESSE_GEWICHT', 'UMWANDLUNG_NULLEN', 'KOMMA_FALSCH']);
  const ids = LA.app.OBJ.map(o => o.id); assert.strictEqual(new Set(ids).size, ids.length); assert.strictEqual(new Set(LA.app.OBJ.map(o => o.g)).size, ids.length, 'jedes Gewicht nur einmal');
});

test('Fehlermuster der App-Karte: groß = schwer; 1 kg 50 g = 1500 g', () => {
  const rng = LA.rng.mulberry32(7); let a = 0, b = 0;
  for (let i = 0; i < 3000; i++) {
    const t = M.schwerer.generate(1, 'S', rng); if (t.data.trap) { const w = t.choices.find(c => c.value !== t.solution).value; assert.strictEqual(M.schwerer.check(t, w).errorCode, 'GROESSE_GEWICHT'); a++; }
    const u = M.einheit.generate(2, 'S', rng); if (u.data.from === '1 kg 50 g') { assert.strictEqual(u.solution, 1050); assert.strictEqual(M.einheit.check(u, 1500).errorCode, 'UMWANDLUNG_NULLEN'); b++; }
  }
  assert.ok(a > 1000 && b > 5, a + ' / ' + b);
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(2, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['alle', 'begruende', 'gleichung', 'vier', 'wenig']);
});

console.log(n + ' Tests bestanden (e5_waage).');
