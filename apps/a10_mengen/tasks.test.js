/* Generator- und Prüffunktions-Tests für A10 Zahlen bis 10: Mengen und Bilder (T13.1, T13.2): node apps/a10_mengen/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
const texts = require('./texts.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), texts), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/zahlbilder.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, ZB = LA.Zahlbild, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);
const LV = { 1: [1, 3], 2: [1, 5], 3: [1, 6], 4: [1, 10], 5: [1, 10], 6: [0, 10] };
const SYMS = [].concat(...Object.values(A.THEMES));
const inField = (pos, hgt) => pos.every(p => p.x - p.s / 2 >= -0.01 && p.x + p.s / 2 <= 100.01 && p.y - p.s / 2 >= -0.01 && p.y + p.s / 2 <= hgt + 0.01);
const noOverlap = pos => pos.every((p, i) => pos.every((q, j) => i >= j || Math.hypot(p.x - q.x, p.y - q.y) > (p.s + q.s) / 2 - 0.01));
const sorted = a => a.slice().sort((x, y) => x - y);

const VERIFY = {
  zaehlen(t, level, lp) {
    const d = t.data, [lo, hi] = LV[level]; int(d.n, lo, hi); assert.strictEqual(t.solution, d.n); assert.strictEqual(d.pos.length, d.n);
    assert.ok(SYMS.includes(d.sym)); assert.ok(inField(d.pos, 60), 'Bilder im Feld'); assert.ok(noOverlap(d.pos), 'Bilder überlappen nicht');
    if (level === 5) assert.strictEqual(d.kind, 'scatter'); if (level === 4 && lp !== 'Fuchs') assert.strictEqual(d.kind, 'row'); if (lp === 'F' && level <= 3) assert.notStrictEqual(d.kind, 'scatter');
    // Fehlerdiagnose aus der Zählspur
    if (d.n > 0) {
      A.setTrace({ counted: d.n, doubles: 0 }); assert.strictEqual(M.zaehlen.check(t, d.n + 3).errorCode, 'KARDINAL');
      A.setTrace({ counted: d.n, doubles: 2 }); assert.strictEqual(M.zaehlen.check(t, d.n + 2).errorCode, 'ZAEHL_DOPPELT');
      if (d.n > 1) { A.setTrace({ counted: d.n - 1, doubles: 0 }); assert.strictEqual(M.zaehlen.check(t, d.n - 1).errorCode, 'ZAEHL_AUSGELASSEN'); }
      A.setTrace(null); assert.strictEqual(M.zaehlen.check(t, d.n - 1).errorCode, 'Z±1'); assert.ok(M.zaehlen.check(t, d.n).ok);
    }
    assert.ok(t.spoken && t.spoken.includes(texts['sym.' + d.sym]), 'Vorlesetext nennt die Bilder');
    return 'n' + d.n + (level >= 4 ? '' : d.kind[0]);
  },
  blitz(t, level) {
    const d = t.data, [lo, hi] = LV[level]; int(d.n, lo, hi); assert.ok(['dice', 'hands', 'eggs'].includes(d.kind)); if (hi <= 6) assert.notStrictEqual(d.kind, 'eggs');
    assert.strictEqual(M.blitz.check(t, d.n + 1).errorCode, 'Z±1'); assert.ok(t.hints[0].action.flash === 2 && t.hints[1].action.show);
    if (d.n > 5 && d.kind === 'hands') assert.ok(t.hints[1].text.includes('ganze Hand'));
    return d.kind + d.n;
  },
  gleich(t, level, lp) {
    const d = t.data, [lo, hi] = LV[level]; int(d.n, Math.max(1, lo), hi); assert.strictEqual(d.pos.length, d.n); assert.ok(inField(d.pos, 32)); assert.ok(noOverlap(d.pos));
    assert.ok(M.gleich.check(t, d.n).ok); assert.strictEqual(M.gleich.check(t, d.n + 1).errorCode, 'Z±1'); assert.ok(!M.gleich.check(t, 0).ok);
    return 'n' + d.n + (lp === 'Fuchs' ? '' : d.kind[0]);
  },
  vergleich(t, level, lp) {
    const d = t.data, [lo, hi] = LV[level]; int(d.a, Math.max(1, lo), hi); int(d.b, Math.max(1, lo), hi);
    assert.strictEqual(d.pos[0].length, d.a); assert.strictEqual(d.pos[1].length, d.b); for (const p of d.pos) { assert.ok(inField(p, 80)); assert.ok(noOverlap(p)); }
    const want = d.a === d.b ? 'gleich' : (d.ask === 'mehr') === (d.a > d.b) ? 'A' : 'B'; assert.strictEqual(t.solution, want);
    if (lp === 'F') { assert.strictEqual(d.ask, 'mehr'); assert.ok(Math.abs(d.a - d.b) >= 2); }
    if (d.trap) {
      const fewer = d.a < d.b ? 0 : 1; assert.ok(d.pos[fewer][0].s > d.pos[1 - fewer][0].s, 'Falle: weniger Bilder, aber größer');
      if (d.big !== t.solution) assert.strictEqual(M.vergleich.check(t, d.big).errorCode, 'GROESSE_STATT_ANZAHL');
    }
    for (const c of ['A', 'B', 'gleich']) assert.strictEqual(M.vergleich.check(t, c).ok, c === t.solution);
    return t.solution + d.ask[0] + (d.trap ? 't' : '') + Math.abs(d.a - d.b);
  },
  bilder(t, level, lp) {
    const d = t.data, [lo, hi] = LV[level]; int(d.n, lo, hi); assert.strictEqual(d.cards.length, lp === 'F' ? 4 : 6);
    assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (c.n === d.n ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 2, 3);
    assert.strictEqual(new Set(d.cards.filter(c => c.n === d.n).map(c => c.kind)).size, t.solution.length, 'richtige Karten in verschiedenen Darstellungen');
    assert.strictEqual(new Set(d.cards.map(c => c.kind + c.n)).size, d.cards.length, 'keine Karte doppelt');
    for (const c of d.cards) { int(c.n, lo, hi); if (c.n !== d.n && lp !== 'Fuchs') assert.ok(Math.abs(c.n - d.n) <= 2); assert.ok(['dice', 'hands', 'eggs', 'strip', 'set'].includes(c.kind)); }
    assert.ok(!M.bilder.check(t, t.solution.slice(1)).ok);
    const wrong = d.cards.findIndex(c => Math.abs(c.n - d.n) === 1); if (wrong >= 0) assert.strictEqual(M.bilder.check(t, sorted(t.solution.concat(wrong))).errorCode, 'Z±1');
    return 'n' + d.n + 'k' + t.solution.length;
  },
  ergaenzen(t, level, lp) {
    const d = t.data, [lo, hi] = LV[level]; int(d.t, lo, hi); int(d.s, 0, d.slots); assert.notStrictEqual(d.s, d.t); assert.strictEqual(d.kind, d.s < d.t ? 'dazu' : 'weg');
    assert.ok(Math.abs(d.s - d.t) <= (lp === 'F' ? 3 : 5)); assert.strictEqual(d.slots, hi <= 5 ? 5 : 10); assert.ok(d.t <= d.slots);
    if (level !== 6) assert.ok(d.s >= 1 && d.t >= 1);
    assert.ok(t.prompt.includes(String(d.t)));
    return d.kind + d.t;
  },
  invarianz(t, level, lp) {
    const d = t.data, [, hi] = LV[level]; int(d.n, 3, hi); assert.strictEqual(d.m, d.n + d.change); int(d.m, 2, hi); assert.ok([-1, 0, 1].includes(d.change));
    const cnt = d.n + (d.change > 0 ? 1 : 0); assert.strictEqual(d.from.length, cnt); assert.strictEqual(d.target.length, cnt); assert.ok(inField(d.from, 50) && inField(d.target, 50));
    assert.strictEqual(t.solution, d.change > 0 ? 'mehr' : d.change < 0 ? 'weniger' : 'gleich');
    if (d.change === 0) for (const w of ['mehr', 'weniger']) assert.strictEqual(M.invarianz.check(t, w).errorCode, 'INVARIANZ');
    assert.ok(JSON.stringify(d.from) !== JSON.stringify(d.target), 'die Bilder werden wirklich umgelegt');
    return t.solution + d.to[0];
  },
  detektiv(t) {
    const d = t.data;
    if (t.kind === 'haende') {
      int(d.n, 4, 8); assert.strictEqual(t.solution.length, 3); assert.ok(M.detektiv.check(t, t.solution).ok);
      const all = A.ways(d.n); assert.ok(all.length >= 3); for (const [l, r] of all) { assert.strictEqual(l + r, d.n); int(l, 0, 5); int(r, 0, 5); }
      assert.ok(!M.detektiv.check(t, t.solution.slice(0, 2)).ok, 'zwei Arten reichen nicht'); assert.ok(!M.detektiv.check(t, [t.solution[0], t.solution[0], t.solution[1]]).ok, 'doppelte Art zählt nicht');
      assert.ok(!M.detektiv.check(t, [[d.n, 0], [0, d.n], [1, d.n]]).ok, 'falsche Summe oder mehr als 5 an einer Hand');
      return 'h' + d.n;
    }
    const want = []; for (let x = d.a + 1; x < d.b; x++) if (d.mid == null || (d.mid === 'mit') === (x <= 6 ? x % 2 === 1 : true)) want.push(x);   // Zehner-Würfelbild 5 + n: die Fünf hat immer eine Mitte
    assert.deepStrictEqual(t.solution, want); int(want.length, 2, 5); assert.ok(t.prompt.includes('mehr als ' + d.a) && t.prompt.includes('weniger als ' + d.b));
    assert.ok(!/\s\s/.test(t.prompt)); assert.ok(!M.detektiv.check(t, want.slice(1)).ok);
    return 'r' + (d.mid || '') + want.length;
  }
};
const COMP = { zaehlen: 'zaehlen', blitz: 'simultan', gleich: 'zaehlen', vergleich: 'vergleichen', bilder: 'darstellen', ergaenzen: 'darstellen', invarianz: 'vergleichen', detektiv: 'forschen' };
const LIMIT = { detektiv: 0.36, invarianz: 0.42 };
const LIMIT_LV = { 1: 0.5, 2: 0.42 };          // auf den kleinen Stufen gibt es nur wenige Zahlen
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
        A.setTrace(null);
        const sol = mode.solve(t), r = mode.check(t, sol);
        assert.ok(r.ok, 'check lehnt die Musterlösung ab: ' + t.key);
        const all = [t.prompt, t.spoken, mode.label(t), r.praise || mode.praise(t)].concat(t.hints.map(h => h.text), t.hints.map(h => h.spoken));
        for (const x of all) assert.ok(typeof x === 'string' && x.length > 0 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`);
        assert.ok(!/\b1 (Äpfel|Birnen|Bananen|Trauben|Bälle|Luftballons|Puppen|Kuschelbären|Enten|Hasen|Hunde|Fische|Schnecken|Pferde)\b/.test(r.praise || mode.praise(t)), 'Einzahl bei 1: ' + mode.praise(t));
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
        if (mode.brief) assert.ok(String(mode.brief(sol, t)).length > 0);
        if (t.answerType === 'number') { assert.ok(String(t.solution).length <= t.maxLen); assert.ok(!mode.check(t, t.solution + 1).ok); }
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= Math.max(LIMIT[meta.id] || 0.30, LIMIT_LV[level] || 0), `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 240)})`);
      pools[meta.id + level + lp] = keys.size;
      const a = LA.rng.mulberry32(5), c = LA.rng.mulberry32(5);
      for (let i = 0; i < 300; i++) assert.strictEqual(mode.generate(level, lp, a).key, mode.generate(level, lp, c).key, 'nicht deterministisch');
    });
  }
}

test('Runden: keine Wiederholung derselben Aufgabe, solange der Vorrat reicht', () => {
  for (const meta of manifest.modes.filter(m => !m.free)) for (const level of meta.levels) for (const [lp, size] of [['F', 5], ['S', 8], ['Fuchs', 6]]) {
    if (!meta.profiles.includes(lp)) continue;
    for (let seed = 1; seed <= 40; seed++) {
      const r = new LA.engine.Round({ appId: 'a10', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});

test('Zahlbilder: Würfel, Hände, Mitte, Positionen', () => {
  for (let x = 0; x <= 10; x++) {
    const parts = ZB.diceParts(x); assert.strictEqual(parts.reduce((s, k) => s + ZB.PIPS[k].length, 0), x, 'Würfelbild ' + x);
    if (x > 6) assert.deepStrictEqual(parts, [5, x - 5], 'Zehner-Würfelbild = 5 und Rest');
    assert.strictEqual(ZB.hasMiddle(x), x <= 6 ? x % 2 === 1 : true, 'Mitte im Würfelbild: ' + x);
    const [l, r] = ZB.handParts(x); assert.strictEqual(l + r, x); assert.ok(l === 5 || r === 0, 'Kraft der Fünf: erst eine ganze Hand');
    for (const kind of ['row', 'dice']) { const p = ZB.layout(x, kind, null, { h: 60, size: 13 }); assert.strictEqual(p.length, x); assert.ok(inField(p, 60), kind + ' ' + x); assert.ok(noOverlap(p), kind + ' überlappt ' + x); }
  }
  const rng = LA.rng.mulberry32(1);
  for (let i = 0; i < 500; i++) { const k = rng.int(0, 10), p = ZB.layout(k, 'scatter', rng, { h: 60, size: 13 }); assert.strictEqual(p.length, k); assert.ok(inField(p, 60) && noOverlap(p)); }
});

test('Manifest: Fehlercodes, Bilder, Einstellungen, Nichtleser', () => {
  assert.deepStrictEqual(Object.keys(manifest.errorCodes).sort(), ['GROESSE_STATT_ANZAHL', 'INVARIANZ', 'KARDINAL', 'ZAEHLT', 'ZAEHL_AUSGELASSEN', 'ZAEHL_DOPPELT', 'Z±1']);
  const sm = require(path.join(root, 'assets', 'symbole', 'manifest.json'));
  for (const s of manifest.symbole) { assert.ok(sm[s] && sm[s].approved === true, 'Bild freigegeben: ' + s); assert.ok(texts['sym.' + s] && texts['sym.' + s + '.1'], 'Name für ' + s); }
  assert.deepStrictEqual(manifest.symbole.slice().sort(), SYMS.slice().sort(), 'alle Bildthemen eingebettet');
  for (const m of manifest.modes) assert.ok(m.spoken, 'Vorlesetext für die Kachel ' + m.id);
  for (const [k, v] of Object.entries(texts)) if (/\.p(\.|$)/.test(k)) assert.ok(typeof v === 'object' && v.spoken, 'eigener Vorlesetext für ' + k);
  assert.deepStrictEqual(manifest.levels.map(l => l.id), [1, 2, 3, 4, 5, 6]);
  A.setSetting('thema', 'tiere'); const rng = LA.rng.mulberry32(9);
  for (let i = 0; i < 200; i++) assert.ok(A.THEMES.tiere.includes(M.zaehlen.generate(4, 'S', rng).data.sym), 'Thema Tiere');
  A.setSetting('thema');
});

test('Forscher: beide Aufgabenarten; Varianten behalten die Art', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 200; i++) { const t = M.detektiv.generate(4, 'Fuchs', rng); kinds.add(t.kind); t.level = 4; assert.strictEqual(M.detektiv.variant(t, rng, 'Fuchs').kind, t.kind); }
  assert.deepStrictEqual([...kinds].sort(), ['haende', 'raetsel']);
});

console.log(n + ' Tests bestanden (a10_mengen).');
