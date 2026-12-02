/* Generator- und Prüffunktions-Tests für C5 Malkreuz (T13.1, T13.2): node apps/c5_malkreuz/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const digitsParts = n => String(n).split('').map((d, i, a) => +d * 10 ** (a.length - 1 - i)).filter(Boolean);
const mulBase = (d, level, lp) => {
  if (level === 7) { int(d.a, 12, 99); int(d.n, 12, 99); assert.ok(d.a % 10 && d.n % 10); assert.strictEqual(d.p, d.a * d.n); return; }      // W-C5: ZE · ZE
  int(d.a, 2, 9); assert.strictEqual(d.p, d.a * d.n); assert.ok(d.n % 10 !== 0);
  if (level === 2) int(d.n, 12, 99); else if (level === 8) int(d.n, 1012, 4999); else int(d.n, 112, 999);
  if (lp === 'F') assert.ok(d.a <= 5 && d.n % 10 <= 5);
  assert.ok(d.p <= 9999);
};
const divBase = (d, level, lp) => {
  int(d.k, 2, 9); assert.strictEqual(d.q * d.k + d.r, d.n); assert.ok(d.r < d.k, 'Rest < Divisor'); assert.strictEqual(d.r > 0, level === 5);
  if (level === 9) int(d.n, 1000, 9999); else if (level === 6) int(d.n, 100, 999); else int(d.n, 22, 99);
  assert.ok(d.q >= 11);
  assert.strictEqual(d.p1 + d.p2, d.q * d.k); assert.ok(d.p1 % d.k === 0 && d.p2 % d.k === 0 && d.p1 > 0 && d.p2 > 0, 'geschickte Zerlegung: beide Teile teilbar'); assert.strictEqual(d.q1 + d.q2, d.q); assert.ok(d.q1 % 10 === 0); if (level === 9) assert.ok(d.p1 >= d.n / 2, 'große Zahl vom Notizzettel zuerst');
  assert.ok(LA.app.zettel(d.n, d.k).every(x => x % d.k === 0 && x <= d.n));
};
const VERIFY = {
  bruecke(t, level, lp) {
    const d = t.data; mulBase(d, 7, lp);
    assert.deepStrictEqual(t.solution, [d.a * d.cs[0], d.a * d.cs[1], d.p]);
    // gleiche Farbe, gleiche Zahl: Spalte im Malkreuz = Zeile im schriftlichen Verfahren
    for (let j = 0; j < 2; j++) assert.strictEqual(d.rs.reduce((x, r) => x + r * d.cs[j], 0), t.solution[j]);
    assert.strictEqual(M.bruecke.check(t, [t.solution[0] / 10, t.solution[1], d.p]).errorCode, 'NULL_FEHLER');
    assert.strictEqual(M.bruecke.check(t, [t.solution[0], t.solution[1], t.solution[0]]).errorCode, 'TEILPRODUKT_FEHLT');
    return 'b' + (d.a % 10) % 3 + (d.n % 10) % 3;
  },
  rechteck(t, level, lp) {
    const d = t.data, v = d.vars; mulBase(d, 2, lp); assert.strictEqual(t.solution, d.p);
    assert.strictEqual(v.t + v.e, d.n); assert.strictEqual(v.pt + v.pe, d.p); assert.ok(v.t % 10 === 0 && v.e < 10);
    // jede Zerlegung ergibt dasselbe Produkt (Rechteck und Malkreuz konsistent)
    for (const x of [1, 10, v.t, d.n - 1]) assert.strictEqual(d.a * x + d.a * (d.n - x), d.p);
    assert.strictEqual(M.rechteck.check(t, { n: d.a * v.t + v.e, x: v.t }).errorCode, 'TEILPRODUKT_FEHLT');
    assert.ok(M.rechteck.check(t, { n: d.p, x: 7 }).praise.includes(`${d.a} · 7 + ${d.a} · ${d.n - 7}`));
    return 'a' + d.a;
  },
  malkreuz(t, level, lp) {
    const d = t.data; mulBase(d, level, lp);
    if (level === 7) {
      assert.deepStrictEqual([d.rs, d.cs], [digitsParts(d.a), digitsParts(d.n)]);
      const prods = d.rs.flatMap(r => d.cs.map(c => r * c)); assert.deepStrictEqual(t.solution, prods.concat([d.p])); assert.strictEqual(prods.reduce((x, y) => x + y, 0), d.p, 'vier Teilprodukte ergeben das Produkt');
      const w = t.solution.slice(); w[0] = w[0] / 10; assert.strictEqual(M.malkreuz.check(t, w).errorCode, 'NULL_FEHLER');
      const u = t.solution.slice(); u[4] = d.p - prods[3]; assert.strictEqual(M.malkreuz.check(t, u).errorCode, 'TEILPRODUKT_FEHLT');
      return 'zz' + (d.a % 10) % 3 + (d.n % 10) % 3;
    }
    assert.deepStrictEqual(d.ps, digitsParts(d.n)); assert.deepStrictEqual(d.prods, d.ps.map(x => d.a * x));
    assert.deepStrictEqual(t.solution, d.prods.concat([d.p])); assert.strictEqual(d.prods.reduce((a, b) => a + b, 0), d.p);
    const w = t.solution.slice(); w[0] = d.a * Number(String(d.ps[0]).replace(/0+$/, ''));
    assert.strictEqual(M.malkreuz.check(t, w).errorCode, 'NULL_FEHLER');
    const u = t.solution.slice(); u[u.length - 2] = d.ps[d.ps.length - 1];
    if (u[u.length - 2] !== t.solution[u.length - 2]) assert.strictEqual(M.malkreuz.check(t, u).errorCode, 'TEILPRODUKT_FEHLT');
    return 'a' + d.a;
  },
  zehner(t, level, lp) {
    const d = t.data; int(d.a, 2, 9); assert.ok([10, 100].includes(d.u)); assert.strictEqual(d.n, d.m * d.u); assert.strictEqual(d.p, d.a * d.n); assert.strictEqual(t.solution, d.p);
    if (lp === 'F') assert.ok(d.u === 10 && d.m <= 5);
    assert.strictEqual(M.zehner.check(t, d.a * d.m).errorCode, 'NULL_FEHLER');
    return t.kind + (d.a > 5 ? 'g' : 'k');
  },
  teilen(t, level, lp) {
    const d = t.data; divBase(d, level, lp);
    assert.deepStrictEqual(t.solution.v, [d.p1, d.p2, d.q1, d.q2, d.q]);
    assert.strictEqual(M.teilen.advise(t, [d.p1, d.p2]), null);
    // jede teilbare Zerlegung wird angenommen
    const alt = [d.k, d.n - d.k]; assert.strictEqual(M.teilen.advise(t, alt), null); assert.ok(M.teilen.check(t, { v: [alt[0], alt[1], 1, d.q - 1, d.q], soft: false }).ok);
    // Abnahme: nicht teilbare Zerlegung → Hinweis (kein „falsch“)
    const bad = [d.n - 1, 1]; assert.ok(/lässt sich nicht ohne Rest durch \d teilen/.test(M.teilen.advise(t, bad)));
    assert.ok(M.teilen.advise(t, [d.p1, d.p2 + 1]).includes('nicht ' + d.n));
    const soft = M.teilen.check(t, { v: t.solution.v, soft: true }); assert.ok(soft.ok); assert.deepStrictEqual(soft.obs, ['ZERL_UNGESCHICKT'], 'als Beobachtung vermerkt');
    return 'k' + d.k;
  },
  notiz(t, level, lp) {
    const d = t.data; divBase(d, level, lp);
    if (d.r) { assert.deepStrictEqual(t.solution, [d.q, d.r]); assert.strictEqual(M.notiz.check(t, [d.q - 1, d.r + d.k]).errorCode, 'REST_ZU_GROSS'); assert.strictEqual(d.vars.m, d.q * d.k); }
    else assert.strictEqual(t.solution, d.q);
    return 'k' + d.k;
  },
  kleckse(t, level, lp) {
    const d = t.data; mulBase(d, level, lp);
    const want = t.kind === 'kopf' ? d.ps[d.at] : t.kind === 'prod' ? d.a * d.ps[d.at] : d.a;
    assert.strictEqual(t.solution, want); assert.ok(d.at < d.ps.length);
    if (lp === 'F') assert.ok(t.kind !== 'faktor');
    // eindeutig: Die sichtbaren Felder legen die verdeckte Zahl fest
    if (t.kind === 'kopf') assert.strictEqual(d.prods[d.at] / d.a, want); if (t.kind === 'faktor') assert.strictEqual(d.prods[0] / d.ps[0], want);
    return t.kind + (want > 99 ? 'g' : want > 9 ? 'm' : 'k');
  },
  forscher(t) {
    const d = t.data, k = t.kind, v = d.vars;
    if (k === 'ida' || k === 'minus') { assert.strictEqual(v.m - 1, v.n); assert.strictEqual(v.pm, v.a * v.m); assert.strictEqual(v.pm - v.a, v.a * v.n); assert.strictEqual(v.p, v.a * v.n); if (k === 'ida') { assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Warum')); } else { assert.strictEqual(t.solution, v.p); assert.strictEqual(M.forscher.check(t, v.pm).errorCode, 'TEILPRODUKT_FEHLT'); } }
    if (k === 'geschickt') { assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards.map(String)).size, 6); for (const c of d.cards) { assert.strictEqual(c[0] + c[1], d.n); assert.ok(c[0] >= c[1] && c[1] > 0); } assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (c[0] % d.k === 0 && c[1] % d.k === 0 ? i : -1)).filter(i => i >= 0)); assert.ok(t.solution.length >= 2 && t.solution.length <= 4); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'anzahl') { let c = 0; for (let x = d.k; x <= d.n / 2; x += d.k) if ((d.n - x) % d.k === 0) c++; assert.strictEqual(t.solution, c); assert.ok(c >= 2); assert.strictEqual(v.list.split(', ').length, c); }
    if (k === 'kreuz') { assert.strictEqual(t.solution, d.x * d.y); assert.strictEqual(100 + 10 * d.ye + 10 * d.xe + d.xe * d.ye, d.x * d.y); }
    return k;
  }
};
const COMP = { bruecke: 'mal', rechteck: 'mal', malkreuz: 'mal', zehner: 'zehner', teilen: 'teilen', notiz: 'teilen', kleckse: 'mal', forscher: 'forschen' };
/* F-Profil rechnet mit den Faktoren 2 bis 5: Klassen nach Faktor bzw. Divisor */
const LIMIT = { rechteck: 0.30, malkreuz: 0.30, teilen: 0.36, notiz: 0.36, kleckse: 0.40, zehner: 0.36 };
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
          for (const m of x.match(/(?<![−+] )\b\d+ · \d+ = \d+\b(?! [+−·])/g) || []) { const q = /(\d+) · (\d+) = (\d+)/.exec(m); assert.strictEqual(+q[1] * +q[2], +q[3], 'Malaufgabe im Text: ' + x); }
          for (const m of x.match(/\b\d+ : \d+ = \d+\b(?: Rest \d+\b)?(?! \+)/g) || []) { const q = /(\d+) : (\d+) = (\d+)(?: Rest (\d+))?/.exec(m), r = +q[4] || 0; assert.ok(+q[3] * +q[2] + r === +q[1] && r < +q[2], 'Division im Text: ' + x); }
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
      const r = new LA.engine.Round({ appId: 'c5', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});


test('Malaufgaben: Fehlertypen', () => {
  const C = LA.app.mulCode;
  assert.deepStrictEqual([C(6, 24, 124), C(6, 24, 120), C(6, 24, 44), C(6, 24, 36), C(6, 24, 14), C(6, 24, 1440), C(6, 24, 145), C(3, 247, 621), C(3, 247, 39)], ['TEILPRODUKT_FEHLT', 'TEILPRODUKT_FEHLT', 'TEILPRODUKT_FEHLT', 'NULL_FEHLER', undefined, 'NULL_FEHLER', undefined, undefined, 'NULL_FEHLER']);
  assert.deepStrictEqual([LA.app.parts(247), LA.app.parts(204), LA.app.parts(24)], [[200, 40, 7], [200, 4], [20, 4]]);
  assert.deepStrictEqual([LA.app.split(84, 6), LA.app.split(96, 8), LA.app.split(642, 6), LA.app.zettel(84, 6), LA.app.zettel(642, 6)], [{ p1: 60, p2: 24, q1: 10, q2: 4 }, { p1: 80, p2: 16, q1: 10, q2: 2 }, { p1: 600, p2: 42, q1: 100, q2: 7 }, [6, 12, 30, 60], [6, 12, 30, 60, 120, 300, 600]]);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['TEILPRODUKT_FEHLT', 'NULL_FEHLER', 'ZERL_UNGESCHICKT', 'REST_ZU_GROSS'].includes(c));
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(3, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['anzahl', 'geschickt', 'ida', 'kreuz', 'minus']);
});

console.log(n + ' Tests bestanden (c5_malkreuz).');
