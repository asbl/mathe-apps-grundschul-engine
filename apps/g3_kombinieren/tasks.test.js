/* Generator- und Prüffunktions-Tests für G3 Kombinier-Werkstatt (T13.1, T13.2): node apps/g3_kombinieren/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/combi.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, CB = globalThis.LA.Combi, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const texts = require('./texts.json');
/* unabhängig: Anzahlen über die Zählformeln (Produkt, Fakultäten, Binomialzahlen) statt über das Aufzählen der Komponente */
const fact = n => (n <= 1 ? 1 : n * fact(n - 1));
const binom = (n, k) => fact(n) / (fact(k) * fact(n - k));
const formula = sp => (sp.type === 'produkt' ? sp.slots.reduce((a, s) => a * s.options.length, 1) : sp.ordered ? (sp.rep ? Math.pow(sp.items.length, sp.k) : fact(sp.items.length) / fact(sp.items.length - sp.k)) : sp.rep ? binom(sp.items.length + sp.k - 1, sp.k) : binom(sp.items.length, sp.k));
const specOk = sp => { if (sp.type === 'produkt') sp.slots.forEach(s => { assert.strictEqual(new Set(s.options.map(o => o.id)).size, s.options.length); assert.strictEqual(new Set(s.options.map(o => o.label)).size, s.options.length); }); else { assert.strictEqual(new Set(sp.items.map(o => o.id)).size, sp.items.length); assert.ok(sp.rep || sp.k <= sp.items.length); } assert.ok(sp.ctx && sp.look); };
/* eigene Prüfung einer einzelnen Zusammenstellung aus ihrem Schlüssel */
const keyOk = (sp, key) => { const p = key.split('-'); if (sp.type === 'produkt') return p.length === sp.slots.length && p.every((id, i) => sp.slots[i].options.some(o => o.id === id)); const ids = sp.items.map(o => o.id); if (p.length !== sp.k || !p.every(id => ids.includes(id))) return false; if (!sp.rep && new Set(p).size !== p.length) return false; if (!sp.ordered) for (let i = 1; i < p.length; i++) if (ids.indexOf(p[i - 1]) > ids.indexOf(p[i])) return false; return true; };
const fullSet = (sp, keys) => { assert.strictEqual(keys.length, formula(sp), 'Anzahl stimmt mit der Formel überein'); assert.strictEqual(new Set(keys).size, keys.length, 'keine Doppelten'); keys.forEach(k => assert.ok(keyOk(sp, k), 'gültig: ' + k)); assert.deepStrictEqual(keys, keys.slice().sort()); };
const VERIFY = {
  finde(t, level, lp) {
    const d = t.data, sp = d.spec; specOk(sp); fullSet(sp, t.solution); assert.strictEqual(d.n, formula(sp)); int(d.n, 4, 12); if (lp === 'F' && level === 1) assert.strictEqual(d.n, 4);
    assert.ok(M.finde.check(t, t.solution).ok); assert.ok(!M.finde.check(t, t.solution.slice(1)).ok, 'eine fehlt'); assert.ok(!M.finde.check(t, []).ok); assert.ok(t.hints[1].text.includes(String(d.n)));
    return sp.recipe.join('');
  },
  ordne(t, level, lp) {
    const d = t.data, sp = d.spec; specOk(sp); fullSet(sp, t.solution); const fk = d.fixed.map(c => CB.key(sp, c)), mk = d.missing.map(c => CB.key(sp, c));
    assert.strictEqual(mk.length, lp === 'F' ? 1 : lp === 'S' ? 2 : 3); assert.strictEqual(new Set(fk.concat(mk)).size, fk.length + mk.length, 'vorhandene und fehlende überschneiden sich nicht'); assert.deepStrictEqual(fk.concat(mk).sort(), t.solution); assert.ok(d.n >= 6);
    assert.ok(!M.ordne.check(t, fk.slice().sort()).ok, 'ohne die fehlenden nicht fertig'); assert.ok(M.ordne.check(t, fk.concat(mk).sort()).ok);
    return sp.recipe.join('') + (mk[0] < fk[0] ? 'a' : 'b');
  },
  wieviele(t, level, lp) {
    const d = t.data, sp = d.spec; specOk(sp); assert.strictEqual(t.solution, formula(sp)); assert.ok(String(t.solution).length <= t.maxLen); int(t.solution, 3, 60);
    if (sp.type === 'produkt') { const sum = sp.slots.reduce((a, s) => a + s.options.length, 0); if (sum !== t.solution) assert.strictEqual(M.wieviele.check(t, sum).errorCode, 'SUMME_STATT_PRODUKT'); sp.slots.forEach(s => assert.ok(d.story.includes(String(s.options.length)))); assert.strictEqual(d.vars.calc, sp.slots.map(s => s.options.length).join(' · ')); }
    else { const other = formula(Object.assign({}, sp, { ordered: !sp.ordered })); assert.notStrictEqual(other, t.solution); assert.strictEqual(M.wieviele.check(t, other).errorCode, 'REIHENFOLGE'); assert.ok(d.story.includes(String(sp.items.length)) && d.story.includes(String(sp.k))); }
    const calc = d.vars.calc.replace(/·/g, '*').replace(/:/g, '/'); assert.ok(/^[\d *\/]+$/.test(calc)); assert.strictEqual(Function('return ' + calc)(), t.solution, 'Rechnung im Lösungstext stimmt: ' + d.vars.calc);
    assert.ok(!M.wieviele.check(t, t.solution + 1).ok);
    return sp.recipe.join('');
  },
  reihenfolge(t, level, lp) {
    const d = t.data, sp = d.spec; specOk(sp); assert.strictEqual(sp.ordered, d.look === 'waffel'); assert.strictEqual(sp.k, 2); assert.ok(!sp.rep);
    if (d.kind === 'gleich') { assert.strictEqual(t.solution, d.look === 'waffel' ? 'verschieden' : 'gleich'); assert.strictEqual(CB.same(sp, d.pair, d.pair.slice().reverse()), d.look === 'becher', 'Gleichheit mit und ohne Reihenfolge'); assert.strictEqual(M.reihenfolge.check(t, t.solution === 'gleich' ? 'verschieden' : 'gleich').errorCode, 'REIHENFOLGE'); assert.notStrictEqual(d.pair[0], d.pair[1]); }
    else { fullSet(sp, t.solution); const n = sp.items.length; assert.strictEqual(t.solution.length, d.look === 'waffel' ? n * (n - 1) : n * (n - 1) / 2); }
    return d.kind + d.look;
  },
  forscher(t) {
    const d = t.data, k = t.kind, v = d.vars;
    if (k === 'neu') { assert.strictEqual(v.n, v.a * v.b); assert.strictEqual(v.m, (v.a + 1) * v.b); assert.strictEqual(v.m - v.n, v.b); assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Begründe')); assert.ok(t.choices.find(c => c.value === 'a').label.includes(v.b + ' mehr')); assert.strictEqual(M.forscher.check(t, 'b').errorCode, 'SUMME_STATT_PRODUKT'); assert.strictEqual(d.spec.slots[0].options.length, v.a); assert.strictEqual(d.spec.slots[1].options.length, v.b); }
    if (k === 'neuzahl') { assert.strictEqual(t.solution, d.what === 'shirt' ? (v.a + 1) * v.b : v.a * (v.b + 1)); assert.strictEqual(v.plus, d.what === 'shirt' ? v.b : v.a); assert.strictEqual(v.n + v.plus, t.solution); if (v.plus !== 1) assert.strictEqual(M.forscher.check(t, v.n + 1).errorCode, 'SUMME_STATT_PRODUKT'); }
    if (k === 'fehlend') { const sp = d.spec, all = CB.all(sp).map(c => CB.key(sp, c)), have = d.have.map(c => CB.key(sp, c)); assert.strictEqual(all.length, formula(sp)); assert.strictEqual(new Set(have).size, have.length); have.forEach(x => assert.ok(all.includes(x))); assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards.map(c => CB.key(sp, c))).size, 6); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (have.includes(CB.key(sp, c)) ? -1 : i)).filter(i => i >= 0)); assert.strictEqual(t.solution.length, all.length - have.length, 'alle fehlenden liegen bei den Karten'); int(t.solution.length, 2, 3); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'rueck') { assert.strictEqual(v.a * t.solution, v.n); assert.ok(d.story.includes(v.a + ' T-Shirts') && d.story.includes(v.n + ' Möglichkeiten')); }
    if (k === 'tuerme') { assert.strictEqual(t.solution, fact(v.n) / fact(v.n - v.k)); assert.strictEqual(formula(d.spec), t.solution); assert.strictEqual(M.forscher.check(t, binom(v.n, v.k)).errorCode, binom(v.n, v.k) === t.solution ? undefined : 'REIHENFOLGE'); }
    return k;
  }
};
/* Erweiterung 1.1 (W-G3): große Anzahlen – alle Möglichkeiten durch Aufzählen bestätigt */
VERIFY.grosszahl = (t) => {
  const d = t.data, k = t.kind.replace(/[MO]$/, ''); let n = 0;
  if (k === 'produkt3') { for (let a = 0; a < d.sizes[0]; a++) for (let b = 0; b < d.sizes[1]; b++) for (let c = 0; c < d.sizes[2]; c++) n++; assert.strictEqual(M.grosszahl.check(t, d.wrong.sum).errorCode, d.wrong.sum === t.solution ? undefined : 'SUMME_STATT_PRODUKT'); }
  if (k === 'code') { for (let a = 1; a <= d.n; a++) for (let b = 1; b <= d.n; b++) for (let c = 1; c <= d.n; c++) if (d.rep || (a !== b && b !== c && a !== c)) n++; if (d.other !== n) assert.strictEqual(M.grosszahl.check(t, d.other).errorCode, 'WIEDERHOLUNG'); }
  if (k === 'hand' || k === 'podest') { for (let i = 0; i < d.n; i++) for (let j = 0; j < d.n; j++) if (k === 'hand' ? i < j : i !== j) n++; assert.strictEqual(M.grosszahl.check(t, d.other).errorCode, 'REIHENFOLGE'); }
  assert.strictEqual(t.solution, n, 'durch Aufzählen bestätigt');
  return t.kind + (n % 3);
};
const COMP = { finde: 'finden', ordne: 'finden', wieviele: 'zaehlen', reihenfolge: 'reihenfolge', forscher: 'forschen', grosszahl: 'zaehlen' };
const LIMIT = { grosszahl: 0.3, finde: 0.6, ordne: 0.6, wieviele: 0.6, reihenfolge: 0.55 };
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
      const r = new LA.engine.Round({ appId: 'g3', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});










test('Abnahme G3: Vollständigkeits- und Doppeltprüfung algorithmisch', () => {
  const it = n => 'abcdef'.slice(0, n).split('').map(x => ({ id: x, label: x.toUpperCase(), color: '#fff' }));
  for (let n = 1; n <= 5; n++) for (let k = 1; k <= 3; k++) for (const rep of [false, true]) for (const ordered of [true, false]) { if (!rep && k > n) continue; const sp = { look: 'turm', type: 'folge', items: it(n), k, rep, ordered, ctx: 'x' }, keys = CB.all(sp).map(c => CB.key(sp, c)); assert.strictEqual(keys.length, formula(sp), `n=${n} k=${k} rep=${rep} ordered=${ordered}`); assert.strictEqual(new Set(keys).size, keys.length); keys.forEach(key => assert.ok(keyOk(sp, key))); assert.strictEqual(CB.count(sp), keys.length); }
  for (const sizes of [[2, 2], [2, 3], [3, 4], [4, 5], [2, 2, 2], [2, 3, 2], [3, 3, 3]]) { const sp = { look: 'kleidung', type: 'produkt', slots: sizes.map((s, i) => ({ name: 'S' + i, options: it(s) })), ctx: 'x' }, keys = CB.all(sp).map(c => CB.key(sp, c)); assert.strictEqual(keys.length, sizes.reduce((a, b) => a * b, 1)); assert.strictEqual(new Set(keys).size, keys.length); }
  const perm = { look: 'zahl', type: 'folge', items: it(3), k: 3, rep: false, ordered: true }; assert.deepStrictEqual(CB.all(perm).map(c => c.join('')), ['abc', 'acb', 'bac', 'bca', 'cab', 'cba'], 'systematische Reihenfolge');
  assert.ok(!CB.valid(perm, ['a', 'a', 'b']) && !CB.valid(perm, ['a', 'b']) && !CB.valid(perm, ['a', 'b', 'x']) && CB.valid(perm, ['c', 'a', 'b']));
  const src = require('fs').readFileSync(require('path').join(__dirname, 'app.js'), 'utf8'); assert.ok(/CB\.count\(spec\)/.test(src) && /keysOf\(spec\)/.test(src) && !/solution:\s*\[\s*['"]/.test(src), 'Lösungen entstehen durch Aufzählen, nicht aus Listen im Quelltext');
  assert.deepStrictEqual(Object.keys(manifest.errorCodes), ['SUMME_STATT_PRODUKT', 'REIHENFOLGE', 'EBENE_VERGESSEN', 'WIEDERHOLUNG']);
});

test('Abnahme G3: Gleichheit mit und ohne Reihenfolge', () => {
  const it = [['v', 'Vanille'], ['c', 'Schoko'], ['e', 'Erdbeere']].map(x => ({ id: x[0], label: x[1], color: '#fff' }));
  const waffel = { look: 'waffel', type: 'folge', items: it, k: 2, rep: false, ordered: true }, becher = { look: 'becher', type: 'folge', items: it, k: 2, rep: false, ordered: false }, becherRep = Object.assign({}, becher, { rep: true });
  assert.ok(!CB.same(waffel, ['v', 'c'], ['c', 'v']), 'Waffel: Vanille unten und Schoko oben ist etwas anderes als umgekehrt'); assert.ok(CB.same(becher, ['v', 'c'], ['c', 'v']), 'Becher: dasselbe Eis'); assert.ok(CB.same(waffel, ['v', 'c'], ['v', 'c'])); assert.ok(!CB.same(becher, ['v', 'c'], ['v', 'e']));
  assert.strictEqual(CB.key(becher, ['e', 'v']), CB.key(becher, ['v', 'e'])); assert.notStrictEqual(CB.key(waffel, ['e', 'v']), CB.key(waffel, ['v', 'e']));
  assert.deepStrictEqual([CB.count(waffel), CB.count(becher), CB.count(becherRep)], [6, 3, 6]); assert.ok(CB.valid(becherRep, ['v', 'v']) && !CB.valid(becher, ['v', 'v']));
  assert.strictEqual(CB.label(becher, ['e', 'v']), 'Vanille – Erdbeere', 'ohne Reihenfolge immer in derselben Schreibweise'); assert.strictEqual(CB.label(waffel, ['e', 'v']), 'Erdbeere – Vanille');
  const three = Object.assign({}, becher, { k: 3 }); assert.ok(CB.same(three, ['v', 'c', 'e'], ['e', 'v', 'c'])); assert.strictEqual(CB.count(three), 1);
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(3, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['fehlend', 'neu', 'neuzahl', 'rueck', 'tuerme']);
});

console.log(n + ' Tests bestanden (g3_kombinieren).');
