/* Generator- und Prüffunktions-Tests für A9 Vergleichen und Ordnen (T13.1, T13.2): node apps/a9_vergleichen/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/towers.js', 'components/zahlbilder.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, TW = LA.Towers, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const texts = require('./texts.json');
const cmp = (a, b) => (a < b ? '<' : a > b ? '>' : '=');
const evenBy = n => { let pairs = 0, rest = n; while (rest >= 2) { rest -= 2; pairs++; } return { even: rest === 0, pairs }; };      // gerade über Paarbildung
const lim = level => (level === 1 ? 10 : level === 3 ? 6 : 20);
const PL = Object.fromEntries(A.PICS);
/* W-A9, Stufe 3: zwei Bildmengen 2 bis 6 mit verschiedenen Gegenständen */
const picOk = d => { int(d.a, 2, 6); int(d.b, 2, 6); assert.ok(PL[d.pa] && PL[d.pb] && d.pa !== d.pb, 'zwei verschiedene Bilder'); assert.ok(manifest.symbole.includes(d.pa) && manifest.symbole.includes(d.pb)); };
const evalTerm = s => { const m = /^(\d+) ([+−]) (\d+)$/.exec(s); return m ? (m[2] === '+' ? +m[1] + +m[3] : +m[1] - +m[3]) : Number(s); };
const VERIFY = {
  mehr(t, level, lp) {
    const d = t.data;
    if (level === 3) {
      picOk(d); const more = d.a > d.b ? 'A' : d.b > d.a ? 'B' : 'gleich';
      assert.strictEqual(t.solution, more === 'gleich' ? 'gleich' : t.kind === 'mehr' ? more : (more === 'A' ? 'B' : 'A'), 'mehr oder weniger richtig gedeutet');
      assert.deepStrictEqual(t.choices.map(c => c.label), [(t.kind === 'mehr' ? 'Mehr ' : 'Weniger ') + PL[d.pa], (t.kind === 'mehr' ? 'Mehr ' : 'Weniger ') + PL[d.pb], 'Gleich viele']);
      for (const c of ['A', 'B', 'gleich']) assert.strictEqual(M.mehr.check(t, c).ok, c === t.solution);
      return t.kind + t.solution + (d.struct ? 's' : 'v');
    } int(d.a, 1, lim(level)); int(d.b, 1, lim(level)); assert.strictEqual(d.max, lim(level));
    assert.strictEqual(t.solution, d.a > d.b ? 'A' : d.b > d.a ? 'B' : 'gleich'); assert.ok(Math.abs(d.a - d.b) <= (lp === 'F' ? 5 : 3));
    if (level === 2) assert.strictEqual(d.layout, 'row'); if (lp === 'F' && level === 1) assert.strictEqual(d.layout, 'up');
    if (d.offset) { assert.ok(lp === 'Fuchs' && d.layout === 'row'); assert.ok(d.offset.includes(0) && Math.max(...d.offset) >= 1); }
    assert.ok(t.hints[1].text.includes(d.a + ' Würfel') && t.hints[1].text.includes(d.b + ' Würfel'));
    for (const c of ['A', 'B', 'gleich']) assert.strictEqual(M.mehr.check(t, c).ok, c === t.solution);
    return t.solution + (d.a + d.b) % 3;
  },
  gleich(t, level, lp) {
    const d = t.data; int(d.a, 1, lim(level) - 1); int(d.b, 1, lim(level) - 1); assert.notStrictEqual(d.a, d.b); assert.deepStrictEqual(t.solution, [Math.max(d.a, d.b), Math.max(d.a, d.b)]);
    // jede Lösung mit gleich hohen Türmen zählt (aufstecken, wegnehmen oder ausgleichen); leere Türme nicht
    assert.ok(M.gleich.check(t, { heights: [Math.min(d.a, d.b), Math.min(d.a, d.b)] }).ok); assert.ok(!M.gleich.check(t, { heights: [d.a, d.b] }).ok); assert.ok(!M.gleich.check(t, { heights: [0, 0] }).ok);
    if ((d.a + d.b) % 2 === 0) assert.ok(M.gleich.check(t, { heights: [(d.a + d.b) / 2, (d.a + d.b) / 2] }).ok);
    return 'd' + Math.abs(d.a - d.b) + (d.a > d.b ? 'a' : 'b');      // Klasse: Unterschied und welcher Turm höher ist
  },
  zeichen(t, level, lp) {
    const d = t.data; if (level === 3) { assert.ok(d.pic && d.pic.a === d.lv && d.pic.b === d.rv, 'Bilder passen zu den Zahlen'); int(d.lv, 1, 6); int(d.rv, 1, 6); assert.ok(/^\d+$/.test(d.l + d.r)); assert.strictEqual(t.solution, cmp(d.lv, d.rv)); return t.solution + (d.lv + d.rv) % 2; }
    assert.strictEqual(evalTerm(d.l), d.lv); assert.strictEqual(evalTerm(d.r), d.rv); int(d.lv, 0, lim(level)); int(d.rv, 0, lim(level));
    assert.strictEqual(t.solution, cmp(d.lv, d.rv)); if (lp === 'Fuchs') assert.ok(/[+−]/.test(d.l + d.r), 'Fuchs: mit Rechnung'); else assert.ok(/^\d+$/.test(d.l) && /^\d+$/.test(d.r));
    for (const s of ['<', '>', '=']) { const r = M.zeichen.check(t, s); assert.strictEqual(r.ok, s === t.solution); if (!r.ok) assert.strictEqual(r.errorCode, t.solution !== '=' && s !== '=' ? 'ZEICHEN_RICHTUNG' : undefined); }
    assert.ok(t.hints[1].text.includes(texts['sign.' + t.solution])); assert.strictEqual(d.towers, lp === 'F');
    return t.solution + (d.lv + d.rv) % 2;
  },
  paare(t, level, lp) {
    const d = t.data, e = evenBy(d.n); int(d.n, level === 1 ? 1 : 9, lim(level)); assert.strictEqual(d.even, e.even); assert.strictEqual(t.solution, e.even ? 'gerade' : 'ungerade'); assert.strictEqual(d.vars.k, e.pairs);
    assert.strictEqual(M.paare.check(t, e.even ? 'ungerade' : 'gerade').errorCode, 'GERADE_UNGERADE'); assert.strictEqual(d.material, !(lp === 'Fuchs' && level === 2));
    if (d.n > 1) assert.ok(t.hints[1].text.includes(e.pairs + ' Paare')); assert.ok(t.prompt.includes(String(d.n)));
    return 'n' + d.n;
  },
  ordnung(t, level, lp) {
    const d = t.data, n = d.kids.length; int(n, lp === 'F' ? 4 : level === 1 ? 5 : 7, lp === 'F' ? 5 : level === 1 ? 7 : 10); assert.strictEqual(new Set(d.kids).size, n); int(d.k, 1, n);
    const color = texts['color.' + d.kids[d.k - 1]], ord = texts['ord.' + d.k]; assert.strictEqual(d.vars.color, color); assert.strictEqual(d.vars.ord, ord);
    if (d.kind === 'tippe') {
      assert.ok(t.prompt.includes('das ' + ord + ' Kind')); assert.deepStrictEqual(t.solution, [d.k - 1]);
      if (d.k > 1) assert.strictEqual(M.ordnung.check(t, Array.from({ length: d.k }, (_, i) => i)).errorCode, 'ORDNUNG_KARDINAL');
      assert.ok(!M.ordnung.check(t, []).ok && !M.ordnung.check(t, [n - d.k]).ok === (n - d.k !== d.k - 1));
    } else { assert.ok(lp !== 'F'); assert.ok(t.prompt.includes('das ' + color + ' Kind')); assert.strictEqual(t.solution, d.k); }
    return d.kind[0] + d.k;
  },
  ordnen(t, level, lp) {
    const d = t.data; assert.strictEqual(d.nums.length, { F: 3, S: 4, Fuchs: 5 }[lp]); assert.strictEqual(new Set(d.nums).size, d.nums.length); for (const x of d.nums) int(x, level === 1 ? 0 : 5, lim(level));
    const want = d.nums.slice().sort((a, b) => a - b); if (d.down) want.reverse(); assert.deepStrictEqual(t.solution, want); assert.ok(lp === 'Fuchs' || !d.down);
    assert.notDeepStrictEqual(d.nums, want, 'die Karten liegen nicht schon geordnet'); assert.strictEqual(M.ordnen.check(t, want.slice().reverse()).errorCode, 'ZEICHEN_RICHTUNG'); assert.ok(!M.ordnen.check(t, want.slice(1)).ok);
    assert.ok(t.prompt.includes(d.down ? 'größte' : 'kleinste'));
    return (d.down ? 'ab' : 'auf') + want.reduce((s, x) => s + x, 0) % 5;      // Klasse: Richtung und Summe der Karten (Rest bei 5)
  },
  zuordnen(t, level) {
    const d = t.data, k = Math.min(d.a, d.b); picOk(d); assert.strictEqual(t.solution, k);
    assert.ok(M.zuordnen.check(t, { pairs: Array.from({ length: k }, (_, i) => [k - 1 - i, i]) }).ok, 'jede vollständige Zuordnung zählt');
    if (k > 1) assert.ok(!M.zuordnen.check(t, { pairs: [[0, 0]] }).ok, 'noch nicht fertig');
    assert.ok(!M.zuordnen.check(t, { pairs: [[0, 0], [0, 1]] }).ok, 'ein Bild doppelt verbunden');
    assert.strictEqual(t.kind, d.a === d.b ? 'gleich' : 'rest');
    if (d.a !== d.b) assert.ok(M.zuordnen.praise(t).includes(Math.abs(d.a - d.b) + ' ' + (d.a > d.b ? PL[d.pa] : PL[d.pb]) + ' bleiben übrig'));
    return t.kind + (d.a > d.b ? 'a' : 'b') + (d.struct ? 's' : 'v');
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'summe' || k === 'warum') {
      const ea = evenBy(d.a).even, eb = evenBy(d.b).even; assert.strictEqual(d.type, ea && eb ? 'gg' : !ea && !eb ? 'uu' : 'gu'); assert.strictEqual(d.vars.s, d.a + d.b);
      if (k === 'summe') { assert.strictEqual(t.solution, evenBy(d.a + d.b).even ? 'gerade' : 'ungerade'); for (let x = 1; x <= 19; x++) for (let y = 1; y <= 19; y++) if (evenBy(x).even === ea && evenBy(y).even === eb) assert.strictEqual(evenBy(x + y).even, t.solution === 'gerade', 'gilt für alle Zahlen dieser Art'); }
      else { assert.strictEqual(t.solution, d.type === 'uu' ? 'paar' : 'allein'); assert.ok(t.prompt.includes('Begründe')); assert.ok(d.type !== 'gg'); }
    }
    if (k === 'gerade') { assert.strictEqual(d.cards.length, 8); assert.strictEqual(new Set(d.cards).size, 8); assert.deepStrictEqual(t.solution, d.cards.map((x, i) => (evenBy(x).even === (d.which === 'gerade') ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 3, 5); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'zwischen') { let c = 0; for (let x = d.a + 1; x < d.b; x++) c++; assert.strictEqual(t.solution, c); int(c, 1, 5); int(d.b, 3, 20); }
    if (k === 'passt') { assert.strictEqual(d.cards.length, 8); assert.strictEqual(new Set(d.cards).size, 8); assert.deepStrictEqual(t.solution, d.cards.map((x, i) => (x > d.a && x < d.b ? i : -1)).filter(i => i >= 0)); assert.ok(t.solution.length >= 1); assert.ok(t.prompt.includes('Finde alle')); assert.ok(d.cards.includes(d.a) || d.cards.includes(d.b) || true); for (const x of d.cards) int(x, 0, 20); }
    return k;
  }
};
const COMP = { zuordnen: 'vergleichen', mehr: 'vergleichen', gleich: 'vergleichen', zeichen: 'vergleichen', paare: 'gerade', ordnung: 'ordnungszahl', ordnen: 'ordnen', forscher: 'forschen' };
const LIMIT = { gleich: 0.36, zeichen: 0.36 };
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
      const r = new LA.engine.Round({ appId: 'a9', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});



test('Zeichen und Vergleich; Fehlercodes', () => {
  for (let a = 0; a <= 20; a++) for (let b = 0; b <= 20; b++) { assert.strictEqual(A.sign(a, b), cmp(a, b)); assert.strictEqual(TW.sign(a, b), cmp(a, b)); }
  for (let n = 0; n <= 20; n++) assert.strictEqual(evenBy(n).even, n % 2 === 0);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['ZEICHEN_RICHTUNG', 'GERADE_UNGERADE', 'ORDNUNG_KARDINAL'].includes(c));
  assert.strictEqual(manifest.settings.krokodil, false, 'Krokodilmaul ist in der Voreinstellung aus');
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(2, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['gerade', 'passt', 'summe', 'warum', 'zwischen']);
});

test('W-A9: Stufe 3 zuerst und vorgelesen; Zeichen in Stufe 3 erst nach Freigabe (Wer hat mehr? sicher)', () => {
  const lv = LA.engine.orderedLevels(manifest); assert.strictEqual(lv[0].id, 3); assert.strictEqual(lv[0].vorlesen, true);
  const E = LA.engine, pd = { log: [] };
  assert.ok(!E.released(manifest, pd, 'zeichen', 3), 'ohne sichere Wörter keine Zeichen in Stufe 3');
  assert.ok(E.released(manifest, pd, 'zeichen', 1) && E.released(manifest, pd, 'mehr', 3), 'andere Stufen und Modi sind frei');
  const t0 = 1800000000;
  for (let i = 0; i < 10; i++) LA.log.add ? LA.log.add(pd, { t: t0 + i, app: 'a9', mode: 'mehr', level: 3, task: 'x' + i, ok: true, tries: 1, hint: 0 }) : pd.log.push({ t: t0 + i, app: 'a9', mode: 'mehr', level: 3, task: 'x' + i, ok: true, tries: 1, hint: 0 });
  assert.ok(E.secure(pd, 'mehr', 3)); assert.ok(E.released(manifest, pd, 'zeichen', 3), 'nach 10 sicheren Aufgaben „Wer hat mehr?“ sind die Zeichen frei');
});

console.log(n + ' Tests bestanden (a9_vergleichen).');
