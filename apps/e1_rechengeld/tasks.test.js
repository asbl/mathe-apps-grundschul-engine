/* Generator- und Prüffunktions-Tests für E1 Rechengeld (T13.1, T13.2): node apps/e1_rechengeld/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/money.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, MO = LA.Money, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const isInt = x => Number.isInteger(x);
/* unabhängig: Betrag als Text, nur mit ganzen Cent */
const euro = c => { const s = String(c).padStart(3, '0'); return s.slice(0, -2) + ',' + s.slice(-2) + ' €'; };
const showL = (c, level) => (level === 1 || level === 7 ? c / 100 + ' €' : level === 2 || level === 8 ? c + ' ct' : euro(c));
const KL = l => l === 7 || l === 8;      // W-E1 Stufe 0: 7 Euro bis 10 €, 8 Cent bis 10 ct
const total = list => list.reduce((a, b) => a + b, 0);
const COINS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
const inRange = (c, level, lp) => { assert.ok(isInt(c) && c > 0, 'ganze Cent: ' + c); if (KL(level)) { const u = level === 7 ? 100 : 1; assert.strictEqual(c % u, 0); assert.ok(c <= 10 * u, 'Stufe 0: bis 10'); return; } const u = level === 1 ? 100 : level === 2 ? (lp === 'F' ? 5 : 1) : lp === 'F' ? 10 : lp === 'Fuchs' ? 1 : 5; assert.strictEqual(c % u, 0, 'Betrag passt zur kleinsten Einheit'); if (level === 1) assert.ok(c <= 2000); if (level === 2) assert.ok(c <= 100); if (level >= 3) assert.ok(c <= 10000); };
const pursed = (list, level, lp) => { const ps = A.purse(level, lp); for (const d of list) assert.ok(ps.includes(d) && COINS.includes(d), 'Stück gibt es in der Geldbörse: ' + d); };
const lay = (pieces) => ({ total: total(pieces), count: pieces.length, pieces: pieces.slice().sort((a, b) => b - a) });
const VERIFY = {
  wieviel(t, level, lp) {
    const d = t.data; inRange(d.c, level, lp); assert.strictEqual(total(d.pieces), d.c); pursed(d.pieces, level, lp);
    if (level === 1 || level === 7) assert.strictEqual(t.solution, d.c / 100); if (level === 2 || level === 8) assert.strictEqual(t.solution, d.c);
    if (KL(level)) { assert.ok(t.spoken && !/€|ct\b/.test(t.spoken + t.hints.map(h => h.spoken).join(' ')), 'Vorlesen mit Wörtern: ' + t.spoken); assert.ok(/Euro|Cent/.test(M.wieviel.check(t, t.solution).praiseSpoken)); return 'c' + t.solution; }
    if (level === 3) { assert.deepStrictEqual(t.solution, [[Math.floor(d.c / 100), d.c % 100]]); assert.ok(d.c % 100 !== 0); if (d.c % 100 !== Math.floor(d.c / 100)) assert.strictEqual(M.wieviel.check(t, [[d.c % 100, Math.floor(d.c / 100)]]).errorCode, 'EURO_CENT'); }
    else if (d.pieces.length !== t.solution) assert.strictEqual(M.wieviel.check(t, d.pieces.length).errorCode, 'MUENZE_ANZAHL');
    assert.ok(t.hints[1].text.includes(showL(d.c, level)));
    return 'n' + d.pieces.length;
  },
  lege(t, level, lp) {
    const d = t.data; inRange(d.c, level, lp); assert.strictEqual(total(d.few), d.c); pursed(d.few, level, lp);
    assert.ok(t.prompt.includes(showL(d.c, level)));
    // wenigste Stücke: durch Probieren bestätigt (kleine Beträge)
    if (d.c <= 400) { const ps = A.purse(level, lp), best = new Array(d.c + 1).fill(Infinity); best[0] = 0; for (let x = 1; x <= d.c; x++) for (const p of ps) if (p <= x) best[x] = Math.min(best[x], best[x - p] + 1); assert.strictEqual(d.few.length, best[d.c], 'wenigste Stücke'); }
    const good = M.lege.check(t, lay(d.few)); assert.ok(good.ok && good.star && good.praise.includes('Stern'));
    const more = d.few.slice(), i = more.findIndex(x => MO.split(x) && MO.split(x).every(y => A.purse(level, lp).includes(y)));
    if (i >= 0) { more.splice(i, 1, ...MO.split(more[i])); const r = M.lege.check(t, lay(more)); assert.ok(r.ok && !r.star && r.praise.includes('weniger Stücken'), 'richtig, aber ohne Stern'); }
    assert.ok(!M.lege.check(t, lay(d.few.concat([A.purse(level, lp)[0]]))).ok);
    return KL(level) ? 'c' + d.c : 'f' + d.few.length;
  },
  tauschen(t, level, lp) {
    const d = t.data; inRange(d.c, level, lp); assert.strictEqual(total(d.start), d.c); assert.strictEqual(total(d.alt), d.c); pursed(d.start.concat(d.alt), level, lp);
    assert.ok(!M.tauschen.check(t, lay(d.start)).ok, 'nichts getan zählt nicht');
    assert.ok(!M.tauschen.check(t, lay(d.alt.concat([A.purse(level, lp)[0]]))).ok, 'anderer Betrag zählt nicht');
    if (t.kind === 'buendeln') { assert.ok(d.start.length >= d.few.length + 2 && d.start.length <= 9); const r = M.tauschen.check(t, lay(d.few)); assert.ok(r.ok && r.star); }
    return t.kind[0] + d.few.length;      // nach der kleinsten Stückzahl (beim Bündeln liegen oft genau neun Stücke)
  },
  reicht(t, level, lp) {
    const d = t.data, lv = level === 5 ? 3 : level; assert.strictEqual(d.total, total(d.items.map(i => i.p))); for (const i of d.items) inRange(i.p, lv, lp);
    assert.ok(isInt(d.have) && d.have > 0); assert.strictEqual(total(d.pieces), d.have); assert.strictEqual(t.solution, d.have >= d.total ? 'ja' : 'nein');
    assert.ok(Math.abs(d.have - d.total) <= (lv === 1 ? 400 : 200), 'knappe Entscheidung');
    assert.ok(d.vars.rest === showL(Math.abs(d.have - d.total), lv));
    return t.solution + Math.abs(d.have - d.total);      // Ja und Nein je zur Hälfte, darin nach dem Abstand
  },
  einkaufen(t, level, lp) {
    const d = t.data, lv = level === 5 ? 3 : level; assert.strictEqual(d.total, total(d.items.map(i => i.p))); assert.strictEqual(total(d.few), d.total); pursed(d.few, lv, lp);
    if (KL(lv)) { assert.ok(d.total <= (lv === 7 ? 1000 : 10) && d.items.length <= 2 && d.items.every(i => A.ITEMS0.some(x => x[0] === i.sym)), 'Stufe 0: Waren mit Bildern, Summe bis 10'); assert.ok(!/ct\b|€/.test(t.spoken)); }
    if (lv === 1) assert.ok(d.total <= 2000, 'Stufe 1: Summe bis 20 €'); if (lv === 2) assert.ok(d.total <= 100, 'Stufe 2: Summe bis 100 ct');
    assert.ok(M.einkaufen.check(t, lay(d.few)).ok && !M.einkaufen.check(t, lay(d.few.slice(1))).ok);
    return 'e' + (d.total / A.unit(lv, lp)) % 7;      // gleichmäßig über die Summen
  },
  rueckgeld(t, level, lp) {
    const d = t.data, lv = level === 5 ? 3 : level; inRange(d.p, lv, lp); assert.ok(d.paid > d.p && COINS.includes(d.paid)); assert.strictEqual(d.change, d.paid - d.p); assert.strictEqual(total(d.up), d.change); pursed(d.up, lv, lp);
    assert.deepStrictEqual(d.up, d.up.slice().sort((a, b) => a - b), 'ergänzend: kleine Stücke zuerst');
    assert.ok(t.hints[1].text.includes(showL(d.p, lv) + ' … ') && t.hints[1].text.includes(showL(d.paid, lv)), 'Ergänzungskette endet beim gegebenen Geld: ' + t.hints[1].text);
    assert.strictEqual(M.rueckgeld.check(t, { total: d.p + d.paid, count: 2, pieces: [] }).errorCode, 'RUECKGELD_SUMME');
    return 'r' + (d.change / A.unit(lv, lp)) % 7;
  },
  komma(t, level, lp) {
    const d = t.data, k = t.kind; assert.strictEqual(d.total, d.e * 100 + d.c); assert.ok(d.c >= 1 && d.c <= 99);
    if (k === 'ct') { assert.strictEqual(t.solution, d.total); assert.ok(t.prompt.includes(euro(d.total))); if (d.c < 10) assert.strictEqual(M.komma.check(t, d.e * 100 + d.c * 10).errorCode, 'KOMMA_NULL'); }
    if (k === 'euroct') { assert.deepStrictEqual(t.solution, [[d.e, d.c]]); if (d.c < 10) assert.strictEqual(M.komma.check(t, [[d.e, d.c * 10]]).errorCode, 'KOMMA_NULL'); }
    if (k === 'falle' || k === 'komma') {
      assert.strictEqual(t.choices.length, 3); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3);
      assert.strictEqual(t.choices.find(c => c.value === 'a').label, euro(d.total), 'richtige Auswahl');
      for (const c of t.choices) assert.ok(/^\d+,\d\d €$/.test(c.label), 'Auswahl mit zwei Nachkommastellen: ' + c.label);
      assert.strictEqual(M.komma.check(t, 'b').errorCode, 'KOMMA_NULL');
      if (k === 'falle') { assert.strictEqual(d.c % 10, 0); assert.strictEqual(d.vars.short, d.e + ',' + d.c / 10 + ' €'); assert.strictEqual(t.choices.find(c => c.value === 'b').label, euro(d.e * 100 + d.c / 10), 'Falle: 3,5 € ist nicht 3,05 €'); }
    }
    return k + (d.c < 10 ? 'e' : d.c % 10 ? 'x' : 'z');
  },
  muenze(t, level) {
    const d = t.data; assert.ok([10, 100, 200].concat(level === 7 ? [20, 50] : [1, 2, 5]).includes(d.d)); assert.strictEqual(t.solution, d.d >= 100 ? 'euro' : 'cent');
    assert.strictEqual(M.muenze.check(t, t.solution === 'euro' ? 'cent' : 'euro').errorCode, 'EURO_CENT');
    assert.ok(!/ct\b|€/.test(t.hints[1].spoken), 'Hilfe liest Cent und Euro als Wort: ' + t.hints[1].spoken);
    return t.solution + (d.d === 10 || d.d === 100 ? 'gold' : '');
  },
  schaetzen(t) {
    const d = t.data; assert.ok(A.GOODS.some(g2 => g2[0] === d.name && g2[1] === d.c)); assert.strictEqual(t.choices.length, 3); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3);
    const vals = t.choices.map(c => c.label); assert.ok(vals.every(x => /^\d+ (ct|€)$/.test(x)));
    return d.name;
  },
  forscher(t) {
    const d = t.data, k = t.kind, v = d.vars;
    const brute = (c, a, b) => { const out = []; for (let x = 0; x * a <= c; x++) for (let y = 0; x * a + y * b <= c; y++) if (x * a + y * b === c) out.push(x + ':' + y); return out.sort(); };
    if (k === 'wenig') { const best = new Array(d.c + 1).fill(Infinity); best[0] = 0; for (let x = 1; x <= d.c; x++) for (const p of [1, 2, 5, 10, 20, 50]) if (p <= x) best[x] = Math.min(best[x], best[x - p] + 1); assert.strictEqual(t.solution, best[d.c]); }
    if (k === 'wege') { assert.strictEqual(t.solution, brute(d.c, d.ds[0], d.ds[1]).length); assert.ok(t.solution >= 2 && t.solution <= 5); }
    if (k === 'warum') { assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Wie findest du sicher alle')); }
    if (k === 'alle') { assert.deepStrictEqual(t.solution, brute(d.c, d.ds[0], d.ds[1])); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'finde') { assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards.map(String)).size, 6); assert.deepStrictEqual(t.solution, d.cards.map((w, i) => (w[0] * d.ds[0] + w[1] * d.ds[1] === d.c ? i : -1)).filter(i => i >= 0)); assert.ok(t.solution.length >= 2 && t.solution.length <= 4); assert.ok(t.prompt.includes('Finde alle')); }
    return k;
  }
};
const COMP = { muenze: 'betrag', wieviel: 'betrag', lege: 'betrag', tauschen: 'betrag', reicht: 'einkaufen', einkaufen: 'einkaufen', rueckgeld: 'einkaufen', komma: 'komma', schaetzen: 'schaetzen', forscher: 'forschen' };
/* wenige Stückzahlen bzw. wenige Geldscheine zum Bezahlen: begründete Grenzen */
const LIMIT = { muenze: 0.30, wieviel: 0.45, lege: 0.45, tauschen: 0.36, reicht: 0.36, einkaufen: 0.40, rueckgeld: 0.45, komma: 0.30, schaetzen: 0.30 };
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
          // Ausnahme: Die Falle „3,5 €“ zeigt die verkürzte Schreibweise mit Absicht (App-Karte: 3,5 € = 3,50 €)
          if (!(meta.id === 'komma' && t.kind === 'falle')) for (const m of x.match(/\d+,\d+ €/g) || []) assert.ok(/^\d+,\d\d €$/.test(m), 'Abnahme: Geldbetrag mit genau zwei Nachkommastellen: ' + x);
          assert.ok(!/\d\.\d/.test(x), 'kein Dezimalpunkt im Text: ' + x);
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
      const r = new LA.engine.Round({ appId: 'e1', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});


test('Abnahme E1: Rechnen nur in ganzen Cent, Darstellung mit zwei Nachkommastellen', () => {
  assert.deepStrictEqual([305, 350, 5, 50, 100, 1005, 10000, 1999, 0].map(MO.fmt), ['3,05 €', '3,50 €', '0,05 €', '0,50 €', '1,00 €', '10,05 €', '100,00 €', '19,99 €', '0,00 €']);
  for (let c = 0; c <= 12000; c++) { const s = MO.fmt(c); assert.strictEqual(s, euro(c)); assert.ok(/^\d+,\d\d €$/.test(s)); }
  assert.deepStrictEqual([MO.short(45), MO.short(700), MO.short(345), MO.label(5), MO.label(200), MO.label(5000)], ['45 ct', '7 €', '3,45 €', '5 ct', '2 €', '50 €']);
  // Beträge, bei denen Gleitkomma versagt (0,1 + 0,2; 1,10 + 2,20; 0,07 · 100)
  assert.strictEqual(MO.sum([10, 20]), 30); assert.strictEqual(MO.fmt(MO.sum([110, 220])), '3,30 €'); assert.strictEqual(MO.fmt(7), '0,07 €');
  // alle erzeugten Zahlen sind ganze Cent
  const rng = LA.rng.mulberry32(9);
  for (let i = 0; i < 3000; i++) for (const id of ['wieviel', 'lege', 'tauschen', 'reicht', 'einkaufen', 'rueckgeld']) { const level = 1 + i % 3, t = M[id].generate(level, ['F', 'S', 'Fuchs'][i % 3], rng), walk = o => { for (const k in o) { const v = o[k]; if (typeof v === 'number') assert.ok(Number.isInteger(v), id + ': ' + k + ' = ' + v); else if (v && typeof v === 'object') walk(v); } }; walk(t.data); }
  const src = require('fs').readFileSync(path.join(__dirname, 'app.js'), 'utf8') + require('fs').readFileSync(path.join(root, 'core', 'components', 'money.js'), 'utf8');
  assert.ok(!/parseFloat|toFixed|Number\([^)]*replace\(',', '\.'\)/.test(src), 'kein Gleitkomma-Umweg im Code');
});

test('Rechengeld: wenigste Stücke, Tauschen, Möglichkeiten', () => {
  assert.deepStrictEqual([MO.fewest(345), MO.fewest(99), MO.fewest(2000), MO.fewest(7, [5, 10]), MO.fewest(60, [20, 50])], [[200, 100, 20, 20, 5], [50, 20, 20, 5, 2, 2], [2000], null, null]);
  for (const d of MO.DENOMS) { const s = MO.split(d); if (d === 1) assert.strictEqual(s, null); else { assert.strictEqual(total(s), d, 'Tauschen ändert den Betrag nicht'); assert.ok(s.every(x => MO.DENOMS.includes(x))); } }
  assert.deepStrictEqual([MO.ways(50, [10, 20]), MO.allWays(50, [10, 20]), MO.ways(100, [20, 50]), MO.ways(10, [1, 2, 5])], [3, [[5, 0], [3, 1], [1, 2]], 2, 10]);
  for (const [c, a, b] of A.PAIRS) assert.strictEqual(MO.ways(c, [a, b]), MO.allWays(c, [a, b]).length);
  const t = M.forscher.generate(2, 'Fuchs', LA.rng.mulberry32(1), 'alle'); Object.assign(t.data, { c: 50, ds: [10, 20] }); t.data.vars.amt = '50 ct';
  const kept = [];
  assert.deepStrictEqual([M.forscher.keep(t, kept, [10, 10, 10]), M.forscher.keep(t, kept, [20, 20, 10]), M.forscher.keep(t, kept, [10, 20, 20]), M.forscher.keep(t, kept, [10, 10, 10, 10, 10]), kept], ['Das sind 30 ct, nicht 50 ct.', null, 'Diese Möglichkeit hast du schon.', null, ['1:2', '5:0']]);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['MUENZE_ANZAHL', 'EURO_CENT', 'KOMMA_NULL', 'RUECKGELD_SUMME'].includes(c));
});

test('W-E1 Stufe 0: ganze Cent, Bilder freigegeben, Stufen vorne und mit Vorlesen', () => {
  const rng = LA.rng.mulberry32(4), walk = (id, o) => { for (const k in o) { const v = o[k]; if (typeof v === 'number') assert.ok(Number.isInteger(v), id + ': ' + k + ' = ' + v); else if (v && typeof v === 'object') walk(id, v); } };
  for (let i = 0; i < 2000; i++) for (const id of ['wieviel', 'lege', 'einkaufen', 'muenze']) walk(id, M[id].generate(7 + i % 2, ['F', 'S', 'Fuchs'][i % 3], rng).data);
  const sym = require(path.join(root, 'assets', 'symbole', 'manifest.json'));
  for (const [id] of A.ITEMS0) { assert.ok(manifest.symbole.includes(id), 'im Manifest: ' + id); assert.ok(sym[id] && sym[id].approved, 'freigegeben: ' + id); }
  assert.deepStrictEqual(LA.engine.orderedLevels(manifest).slice(0, 2).map(l => [l.id, !!l.vorlesen]), [[7, true], [8, true]]);
  assert.deepStrictEqual(A.spk('Lege 3 € und 5 ct.'), 'Lege 3 Euro und 5 Cent.');
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(2, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['alle', 'finde', 'warum', 'wege', 'wenig']);
});

console.log(n + ' Tests bestanden (e1_rechengeld).');
