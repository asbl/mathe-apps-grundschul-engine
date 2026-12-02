/* Generator- und Prüffunktions-Tests für C7 Schriftliche Division (T13.1, T13.2, Abnahme C7): node apps/c7_schriftlich_dividieren/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, M = LA.app.modes, A = LA.app;
const N = 4000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

/* unabhängig: schriftliche Division Ziffer für Ziffer (Teil-Dividende, Ziffer, Rest) */
function longDiv(nn, d) {
  const s = String(nn); let i = 0, cur = 0, q = '';
  while (i < s.length - 1 && cur * 10 + +s[i] < d) { cur = cur * 10 + +s[i]; i++; }
  for (; i < s.length; i++) { cur = cur * 10 + +s[i]; q += Math.floor(cur / d); cur %= d; }
  return { q: Number(q), r: cur, len: q.replace(/^0+/, '').length || 1 };
}
const LV = { 1: [100, 999], 2: [100, 999], 3: [100, 9999], 4: [1000, 9999 + 8], 5: [10000, 999999], 6: [100, 9999] };
function calcVerify(t, level) {
  const d = t.data, L = longDiv(d.n, d.d); int(d.n, LV[level][0], LV[level][1]);
  assert.strictEqual(d.q, L.q); assert.strictEqual(d.r, L.r); assert.ok(d.r < d.d, 'Rest < Divisor');
  assert.deepStrictEqual(t.solution, d.withR ? [L.q, L.r] : [L.q]);
  if (level === 1) assert.ok(d.r === 0 && !String(d.q).includes('0'));
  if (level === 2) assert.ok(d.r > 0 && !String(d.q).includes('0'));
  if (level === 3) assert.ok(String(d.q).slice(1).includes('0'), 'Null im Ergebnis');
  if (level === 6) assert.ok(d.d % 10 === 0 && d.n % 10 === 0);
  assert.strictEqual(A.divide(d.n, d.d).len, String(d.q).length, 'Stellenzahl = Anzahl der Schritte');
  return 'q' + d.q % 7;
}
const VERIFY = {
  verteilen: calcVerify, begleitet: calcVerify, selbst: calcVerify, nullen: (t) => calcVerify(t, 3), zehner: (t) => calcVerify(t, 6),
  stellen(t) { const d = t.data; assert.strictEqual(t.solution, String(Math.floor(d.n / d.d)).length); assert.strictEqual(M.stellen.check(t, t.solution + 1).errorCode, 'STELLENZAHL'); return 'l' + t.solution + 'd' + d.d; },
  probe(t) { const d = t.data; assert.ok(d.r > 0); assert.deepStrictEqual(t.solution, [Math.floor(d.n / d.d), d.n % d.d, d.n]); assert.strictEqual(M.probe.check(t, [d.q, d.r, d.q * d.d]).errorCode, 'PROBE_OHNE_REST'); return 'q' + d.q % 5; },
  detektiv(t) { const d = t.data; assert.strictEqual(A.judgeDiv(d.n, d.d, d.shownQ, d.shownR == null ? d.r : d.shownR), d.type); return d.type; },
  forscher(t) {
    if (t.kind === 'zyklus') { assert.strictEqual(t.solution, 'a'); return 'zy'; }
    const d = t.data, all = []; for (let x = 1000; x <= 9999; x++) if (d.ds.every(k => x % k === 1)) all.push(x);
    assert.strictEqual(t.solution, t.kind === 'kleinste' ? all[0] : all.length);
    return t.kind;
  }
};
const LIMIT = { forscher: 0.5, detektiv: 0.36, stellen: 0.36 };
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
        const sol = mode.solve(t), r = mode.check(t, sol);
        assert.ok(r.ok, 'check lehnt die Musterlösung ab: ' + t.key);
        const texts = [t.prompt, mode.label(t), r.praise || mode.praise(t)].concat(t.hints.map(h => h.text), (t.choices || []).map(c => c.label));
        for (const x of texts) assert.ok(typeof x === 'string' && x.length > 0 && !/[{}]|undefined|NaN|null/.test(x), `Text fehlerhaft (${t.key}): ${x}`);
        assert.deepStrictEqual(t.hints.map(h => h.stage), [1, 2]);
      }
      const max = Math.max(...Object.values(classes)) / N;
      assert.ok(max <= (LIMIT[meta.id] || 0.30), `Ergebnisklasse zu häufig: ${(100 * max).toFixed(1)} % (${JSON.stringify(classes).slice(0, 240)})`);
      pools[meta.id + level + lp] = keys.size;
      const a = LA.rng.mulberry32(5), c = LA.rng.mulberry32(5);
      for (let i = 0; i < 200; i++) assert.strictEqual(mode.generate(level, lp, a).key, mode.generate(level, lp, c).key, 'nicht deterministisch');
    });
  }
}

test('Abnahme C7: Verteil-Ansicht und Schema in jedem Schritt konsistent; Quotienten mit Nullen korrekt geführt', () => {
  const rng = LA.rng.mulberry32(7);
  for (let i = 0; i < 3000; i++) {
    const d = rng.int(2, 9), nn = rng.int(100, 99999), st = A.steps(nn, d), s = String(nn);
    let qd = '';
    st.forEach((x, k) => {
      const m = A.material(nn, d, k);
      // Material: verteilt wird die Teil-Dividende des Schemas, je Teller die Ziffer des Quotienten, Rest = Rest im Schema
      assert.strictEqual(m.have, x.cur); assert.strictEqual(m.per, x.qd); assert.strictEqual(m.rest, x.rem); assert.strictEqual(m.per * d + m.rest, m.have);
      if (k < st.length - 1) { assert.strictEqual(m.next, st[k + 1].cur, 'umgetauschter Rest + nächste Ziffer = nächste Teil-Dividende'); assert.strictEqual(m.exchanged, x.rem * 10); }
      assert.strictEqual(m.place, s.length - 1 - x.end);
      qd += x.qd;
    });
    assert.strictEqual(Number(qd), Math.floor(nn / d)); assert.strictEqual(st[st.length - 1].rem, nn % d);
  }
  // Nullen im Quotienten: jeder Schritt mit Teil-Dividende < Divisor liefert eine 0
  assert.deepStrictEqual(A.steps(2436, 4).map(x => x.qd), [6, 0, 9]);
  assert.deepStrictEqual([A.judgeDiv(2436, 4, 69, 0), A.judgeDiv(2436, 4, 608, 4), A.judgeDiv(2436, 4, 609, 0)], ['NULL_IM_QUOTIENT', 'REST_ZU_GROSS', null]);
  assert.strictEqual(A.judgeDiv(8436, 4, Math.floor(846 / 4), 0), 'HERUNTERHOLEN');
  assert.ok(A.sayStep(2436, 4, A.steps(2436, 4)[0], false).startsWith('24 Hunderter : 4 = 6 Hunderter'));
});

console.log(n + ' Tests bestanden (c7_schriftlich_dividieren).');
