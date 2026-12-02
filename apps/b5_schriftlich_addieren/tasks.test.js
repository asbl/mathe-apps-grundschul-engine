/* Generator- und Prüffunktions-Tests für B5 Schriftliche Addition (T13.1, T13.2): node apps/b5_schriftlich_addieren/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/scheme.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, S = LA.Scheme, M = LA.app.modes;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

/* unabhängige Addition über Zahlen (nicht über die Komponente) */
const sumOf = nums => nums.reduce((a, b) => a + b, 0);
const carryCount = nums => { let c = 0, n = 0; const w = Math.max(...nums.map(x => String(x).length)); for (let i = 0; i < w; i++) { const s = nums.reduce((a, x) => a + Math.floor(x / 10 ** i) % 10, 0) + c; c = Math.floor(s / 10); if (c) n++; } return n; };
const fromCells = cells => { const s = cells.slice().reverse().join(''); return s === '' ? null : Number(s); };
const money = c => (c / 100).toFixed(2).replace('.', ',') + ' €';
const checkNums = (t, level, lp) => {
  const d = t.data, nums = d.nums, sum = sumOf(nums), cc = carryCount(nums);
  const BIG = { 7: [1005, 7999, 9999], 8: [10050, 599999, 999999], 9: [105, 39999, 99999] }[level];
  if (BIG) {                                               // W-B5: bis 10 000, bis 1 000 000, bis zu vier Summanden
    for (const x of nums) int(x, BIG[0], BIG[1]); assert.ok(sum <= BIG[2]);
    if (level === 9) assert.ok(nums.length === 3 || (lp !== 'F' && nums.length === 4)); else assert.strictEqual(nums.length, 2);
    assert.ok(cc >= (level === 8 ? 2 : 1)); assert.ok(!d.dec);
    return { nums, sum, cc };
  }
  for (const x of nums) int(x, 10, d.dec ? 5000 : 4999);
  assert.strictEqual(nums.length, level === 4 ? 3 : 2);
  if (level === 1) assert.strictEqual(cc, 0, 'Stufe 1 ohne Übertrag');
  if (level === 2) assert.strictEqual(cc, 1, 'Stufe 2 genau ein Übertrag');
  if (level === 3) assert.ok(cc >= 2, 'Stufe 3 mehrere Überträge');
  if (level >= 4) assert.ok(cc >= 1);
  if (level === 5) { assert.strictEqual(d.dec, 2); if (lp === 'F') assert.ok(nums.every(x => x % 5 === 0)); } else assert.ok(!d.dec);
  if (level === 6) assert.ok(String(nums[0]).length !== String(nums[1]).length, 'Stufe 6: unterschiedliche Stellenzahl');
  assert.ok(sum <= (d.dec ? 99999 : 9999));
  return { nums, sum, cc };
};
const sumVerify = (t, level, lp) => {
  const { nums, sum } = checkNums(t, level, lp), d = t.data;
  assert.strictEqual(d.sum, sum); assert.strictEqual(t.solution, sum);
  const sol = M.selbst.solve(t);
  assert.strictEqual(fromCells(sol.res), sum, 'Musterlösung im Schema'); assert.ok(sol.res.length === d.width && d.width === Math.max(...nums.map(x => LA.app.str(x, d.dec).length)) + 1);
  assert.ok(sol.car.every(x => x === '' || /^[123]$/.test(x)), 'Abnahme: Übertrag ist genau eine Ziffer');
  assert.strictEqual(sol.car.filter(Boolean).length, carryCount(nums));
  assert.ok(t.prompt.includes(nums.map(x => (d.dec ? money(x) : LA.fmt(x))).join(' + ')));
  assert.ok(M.selbst.praise(t).includes(d.dec ? money(sum) : LA.fmt(sum)));
  // Übertrag weglassen: Ziffern spaltenweise ohne Übertrag
  if (carryCount(nums) && !d.dec) { const w = Math.max(...nums.map(x => String(x).length)), cells = []; for (let i = 0; i < w; i++) cells.push(String(nums.reduce((a, x) => a + Math.floor(x / 10 ** i) % 10, 0) % 10)); assert.strictEqual(M.selbst.check(t, { res: cells }).errorCode, 'UEBERTRAG_VERGESSEN'); }
  return 'e' + Math.floor(sum / 10) % 10;      // Zehnerziffer (im F-Profil enden Geldbeträge auf 0 oder 5 Cent)
};

const VERIFY = {
  probe(t, level, lp) {
    const d = t.data; checkNums(t, level, lp); assert.deepStrictEqual(d.swap, d.nums.slice().reverse()); assert.strictEqual(d.sum, sumOf(d.nums));
    assert.strictEqual(t.solution.verdict, d.claim === d.sum ? 'ja' : 'nein'); assert.strictEqual(d.right, d.claim === d.sum);
    const sol = M.probe.solve(t); assert.strictEqual(fromCells(sol.res), d.sum, 'Tauschaufgabe im Schema gerechnet');
    assert.ok(!M.probe.check(t, Object.assign({}, sol, { verdict: d.right ? 'nein' : 'ja' })).ok, 'falsches Urteil zählt nicht');
    return t.solution.verdict + Math.floor(d.sum / 10) % 3;
  },
  material: sumVerify, begleitet: sumVerify, selbst: sumVerify,
  untereinander(t, level, lp) {
    const { nums } = checkNums(t, level, lp), d = t.data;
    t.solution.forEach((cells, r) => { assert.strictEqual(cells.length, d.width); assert.strictEqual(fromCells(cells), nums[r]); assert.strictEqual(cells.slice().reverse().join(''), LA.app.str(nums[r], d.dec), 'rechtsbündig'); });
    // um eine Stelle nach links verschoben
    const r = nums.findIndex(x => LA.app.str(x, d.dec).length < d.width), sh = t.solution.map(c => c.slice());
    sh[r] = [''].concat(t.solution[r].slice(0, -1));
    assert.strictEqual(M.untereinander.check(t, { rows: sh }).errorCode, 'STELLEN_VERSCHOBEN');
    return 'u' + Math.floor(nums[0] / 10) % 10;
  },
  ueberschlag(t, level, lp) {
    const { nums, sum } = checkNums(t, level, lp), d = t.data, u = nums.some(x => x >= 100) ? 100 : 10, r = nums.map(x => Math.round(x / u) * u);
    assert.strictEqual(d.rsum, sumOf(r)); assert.ok(t.hints[0].text.includes(r.join(' + ')));
    const good = M.ueberschlag.solve(t);
    assert.ok(LA.app.estOk(nums, d.rsum) && LA.app.estOk(nums, Math.round(sum / 10) * 10));
    assert.ok(!LA.app.estOk(nums, sum + 3 * u) && !LA.app.estOk(nums, Math.round(sum / 10) * 10 + 10 * u));
    assert.strictEqual(M.ueberschlag.check(t, Object.assign({}, good, { est: sum + 5 * u })).errorCode, 'UEBERSCHLAG_FALSCH');
    return 'e' + Math.floor(sum / 10) % 10;      // Zehnerziffer (im F-Profil enden Geldbeträge auf 0 oder 5 Cent)
  },
  kleckse(t, level, lp) {
    const { nums, sum } = checkNums(t, level, lp), d = t.data;
    assert.ok(d.blots.length >= 2 && d.blots.length <= (lp === 'F' ? 2 : 4));
    assert.strictEqual(new Set(d.blots.map(id => id.split(':')[1])).size, d.blots.length, 'je Spalte höchstens ein Klecks (eindeutige Lösung)');
    d.blots.forEach((id, k) => { const [w, i] = id.split(':'), n = w === 'res' ? sum : nums[+w[1]]; assert.ok(+i < String(n).length); assert.strictEqual(t.solution[k], String(Math.floor(n / 10 ** +i) % 10)); });
    // Eindeutigkeit durch Probieren: genau eine Belegung der Kleckse ergibt eine richtige Rechnung
    let hits = 0; const total = 10 ** d.blots.length;
    for (let m = 0; m < total; m++) { const a = nums.slice(); let s = sum, x = m; for (const id of d.blots) { const [w, i] = id.split(':'), dig = x % 10; x = Math.floor(x / 10); const p = 10 ** +i; if (w === 'res') s = s - (Math.floor(s / p) % 10) * p + dig * p; else { const r = +w[1]; a[r] = a[r] - (Math.floor(a[r] / p) % 10) * p + dig * p; } } if (sumOf(a) === s) hits++; }
    assert.strictEqual(hits, 1, 'Kleckse eindeutig lösbar');
    return 'k' + d.blots.length + sum % 5;
  },
  forscher(t) {
    const d = t.data, k = t.kind, v = d.vars, digs = [0, 1, 2, 3, 4, 5].map(i => d.b + i), uses = (x, y) => (String(x) + String(y)).split('').map(Number).sort().join('') === digs.join('');
    if (k === 'groesste' || k === 'kleinste') {
      let best = k === 'groesste' ? -1 : 1e9;
      const perm = (arr, f, pre = []) => { if (!arr.length) return f(pre); arr.forEach((x, i) => perm(arr.filter((_, j) => j !== i), f, pre.concat(x))); };
      perm(digs, p => { const s = p[0] * 100 + p[1] * 10 + p[2] + p[3] * 100 + p[4] * 10 + p[5]; best = k === 'groesste' ? Math.max(best, s) : Math.min(best, s); });
      assert.strictEqual(t.solution, best, 'durch Probieren aller Anordnungen bestätigt'); assert.strictEqual(v.x + v.y, best); assert.ok(uses(v.x, v.y));
    }
    if (k === 'paare') { assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards.map(String)).size, 6); assert.ok(d.cards.every(c => uses(c[0], c[1]))); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (c[0] + c[1] === d.s ? i : -1)).filter(i => i >= 0)); assert.ok(t.solution.length >= 2 && t.solution.length <= 4); assert.ok(t.prompt.includes('finde alle')); }
    if (k === 'warum') { assert.strictEqual(t.solution, 'a'); assert.ok(t.prompt.includes('Warum')); assert.strictEqual(v.f, d.b + 5); assert.strictEqual(v.e, d.b + 4); assert.strictEqual(v.fh, 100 * v.f); }
    if (k === 'tausch') { assert.strictEqual(t.solution, 'a'); assert.strictEqual(v.x + v.y, v.s); assert.strictEqual(v.x2 + v.y2, v.s); assert.ok(uses(v.x, v.y) && uses(v.x2, v.y2) && v.x2 !== v.x); assert.ok(t.prompt.includes('Begründung')); }
    return k;
  }
};
const COMP = { probe: 'verfahren', material: 'verstehen', begleitet: 'verstehen', selbst: 'verfahren', untereinander: 'stellen', ueberschlag: 'ueberschlag', kleckse: 'verfahren', forscher: 'forschen' };
const LIMIT = {};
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
      const r = new LA.engine.Round({ appId: 'b5', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});


test('Rechenschema: Addition, Überträge, Fehlertypen', () => {
  assert.deepStrictEqual(S.add([347, 285]), { sum: 632, cols: [12, 13, 6], carry: [0, 1, 1, 0], res: [2, 3, 6], width: 3 });
  assert.deepStrictEqual([S.add([999, 999, 999]).res.slice().reverse().join(''), S.add([999, 999, 999]).carry], ['2997', [0, 2, 2, 2]]);
  const rng = LA.rng.mulberry32(8);
  for (let i = 0; i < 3000; i++) { const nums = [rng.int(1, 4999), rng.int(1, 4999)].concat(i % 3 ? [] : [rng.int(1, 999)]), t = S.add(nums); assert.strictEqual(Number(t.res.slice().reverse().join('')), sumOf(nums)); assert.strictEqual(t.sum, sumOf(nums)); assert.strictEqual(t.carry.filter(Boolean).length, carryCount(nums)); assert.strictEqual(S.judgeAdd(nums, String(sumOf(nums)).split('').reverse()), null); }
  const j = (nums, s) => S.judgeAdd(nums, String(s).split('').reverse());
  assert.deepStrictEqual([j([347, 285], 522), j([347, 285], 622), j([347, 285], 532), j([47, 38], 715), j([47, 38], 75), j([123, 456], 589), j([123, 456], 679), j([347, 285], 633), j([347, 285], 932), j([70, 50], 20)],
    ['UEBERTRAG_VERGESSEN', 'UEBERTRAG_VERGESSEN', 'UEBERTRAG_VERGESSEN', 'EINS_ALS_ZEHN', 'UEBERTRAG_VERGESSEN', 'UEBERTRAG_FALSCH_SPALTE', 'UEBERTRAG_FALSCH_SPALTE', undefined, undefined, 'UEBERTRAG_VERGESSEN']);
  assert.deepStrictEqual([S.number(['2', '3', '6', '']), S.number(['2', '', '6']), S.number(['', '', '']), S.number(['5', '8', '0'])], [632, null, null, 85]);
});

test('Abnahme B5: eine Ziffer je Zelle, Komma automatisch untereinander, Übertrag-Position einstellbar', () => {
  // Zelle fasst genau eine Ziffer (ohne DOM geprüft über die Zustandslogik der Komponente)
  const stub = { o: { interactive: true }, active: 'car:1', marks: {}, res: ['', '', ''], car: ['', '', ''], rows: [], cellSet: S.prototype.cellSet, emit() {}, getValue() { return {}; }, advance() {} };
  assert.strictEqual(S.prototype.put.call(stub, '13'), true); assert.strictEqual(stub.car[1], '3', 'aus „13“ bleibt nur eine Ziffer');
  assert.strictEqual(S.prototype.put.call(stub, 'x'), false);
  stub.active = 'res:0'; S.prototype.put.call(stub, 7); S.prototype.put.call(stub, 5); assert.strictEqual(stub.res[0], '5', 'eine neue Ziffer ersetzt die alte');
  // Komma: Beträge als Cent, im Schema mindestens drei Ziffern → Komma steht bei allen Zahlen an derselben Stelle
  assert.deepStrictEqual([LA.app.str(85, 2), LA.app.str(1245, 2), LA.app.str(5, 2), LA.app.fmt(85, 2), LA.app.fmt(1245, 2), LA.app.fmt(1240, 2)], ['085', '1245', '005', '0,85 €', '12,45 €', '12,40 €']);
  const rng = LA.rng.mulberry32(4);
  for (let i = 0; i < 500; i++) { const t = M.untereinander.generate(5, 'S', rng), d = t.data; assert.strictEqual(d.dec, 2); for (const cells of t.solution) assert.ok(cells[0] !== '' && cells[1] !== '' && cells[2] !== '', 'zwei Nachkommastellen und mindestens eine Stelle vor dem Komma'); assert.ok(M.untereinander.check(t, { rows: t.solution }).ok); }
  // führende Null bei 0,85 darf fehlen
  const z = M.untereinander.generate(5, 'S', LA.rng.mulberry32(1)); z.data.nums = [1245, 85]; z.solution = [['5', '4', '2', '1', ''], ['5', '8', '0', '', '']];
  assert.ok(M.untereinander.check(z, { rows: [['5', '4', '2', '1', ''], ['5', '8', '', '', '']] }).ok);
  assert.strictEqual(M.untereinander.check(z, { rows: [['5', '4', '2', '1', ''], ['', '5', '8', '0', '']] }).errorCode, 'STELLEN_VERSCHOBEN');
  assert.deepStrictEqual(manifest.settingsInfo.uebertrag.options.map(o => o[0]), ['unten', 'oben']); assert.strictEqual(manifest.settings.uebertrag, 'unten');
});

test('Prüffunktionen: Fehlertypen', () => {
  const code = r => (r.ok ? true : r.errorCode || null), cells = s => String(s).split('').reverse();
  const mk = (mode, nums) => { const t = M[mode].generate(mode === 'untereinander' ? 6 : 3, 'S', LA.rng.mulberry32(2)); Object.assign(t.data, { nums, sum: sumOf(nums), width: Math.max(...nums.map(x => String(x).length)) + 1, dec: 0 }); t.solution = sumOf(nums); return t; };
  let t = mk('selbst', [347, 285]);
  assert.deepStrictEqual([632, 522, 622, 5122, 633, ''].map(a => code(M.selbst.check(t, { res: a === '' ? ['', '', '', ''] : cells(a) }))), [true, 'UEBERTRAG_VERGESSEN', 'UEBERTRAG_VERGESSEN', null, null, null]);
  assert.deepStrictEqual([M.selbst.brief({ res: cells(632) }, t), M.selbst.brief({ res: ['', '', '', ''] }, t)], ['632', 'nichts eingetragen']);
  t = mk('selbst', [47, 38]);
  assert.strictEqual(code(M.selbst.check(t, { res: cells(715) })), 'EINS_ALS_ZEHN');
  t = mk('ueberschlag', [347, 285]); t.data.rsum = 600;
  const good = { res: cells(632) };
  assert.deepStrictEqual([600, 630, 700, 500, 632, 900, null].map(e => code(M.ueberschlag.check(t, Object.assign({ est: e }, good)))), [true, true, true, 'UEBERSCHLAG_FALSCH', 'UEBERSCHLAG_FALSCH', 'UEBERSCHLAG_FALSCH', 'UEBERSCHLAG_FALSCH']);
  assert.strictEqual(code(M.ueberschlag.check(t, { est: 600, res: cells(522) })), 'UEBERTRAG_VERGESSEN');
  assert.deepStrictEqual([LA.app.rounded([347, 285]), LA.app.rounded([47, 38, 55])], [[300, 300], [50, 40, 60]]);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['UEBERTRAG_VERGESSEN', 'UEBERTRAG_FALSCH_SPALTE', 'STELLEN_VERSCHOBEN', 'EINS_ALS_ZEHN', 'UEBERSCHLAG_FALSCH', 'PROBE_FALSCH'].includes(c));
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(3, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['groesste', 'kleinste', 'paare', 'tausch', 'warum']);
});

console.log(n + ' Tests bestanden (b5_schriftlich_addieren).');
