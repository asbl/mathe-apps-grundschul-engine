/* Generator- und Prüffunktions-Tests für F6 Lage, Wege und Muster (T13.1, T13.2): node apps/f6_lage_wege_muster/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/gridplan.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, GP = globalThis.LA.GridPlan, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

const texts = require('./texts.json');
/* unabhängig: eigene Wegrechnung, eigene Breitensuche, Wege zählen mit dem Zahlendreieck */
const D = { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] }, K = c => c[0] + ',' + c[1];
const go = (w, h, blocks, start, code) => { const B = new Set((blocks || []).map(K)); let p = start.slice(); for (const c of code) { const q = [p[0] + D[c][0], p[1] + D[c][1]]; if (q[0] < 0 || q[1] < 0 || q[0] >= w || q[1] >= h || B.has(K(q))) return { ok: false, end: p }; p = q; } return { ok: true, end: p }; };
const bfs = (w, h, blocks, a, b) => { const B = new Set((blocks || []).map(K)), dist = { [K(a)]: 0 }, todo = [a]; while (todo.length) { const p = todo.shift(); if (K(p) === K(b)) return dist[K(p)]; for (const c of 'rlud') { const q = [p[0] + D[c][0], p[1] + D[c][1]]; if (q[0] < 0 || q[1] < 0 || q[0] >= w || q[1] >= h || B.has(K(q)) || K(q) in dist) continue; dist[K(q)] = dist[K(p)] + 1; todo.push(q); } } return -1; };
const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
const name = c => 'ABCDEFGH'[c[0]] + (c[1] + 1);
const man = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const DELTA = { links: [-1, 0], rechts: [1, 0], ueber: [0, -1], unter: [0, 1] };
const sceneOk = items => { assert.strictEqual(new Set(items.map(i => i.x + ',' + i.y)).size, items.length, 'jedes Feld nur einmal'); assert.strictEqual(new Set(items.map(i => i.name)).size, items.length); items.forEach(i => { int(i.x, 0, 3); int(i.y, 0, 2); }); };
const VERIFY = {
  sehen(t, level, lp) {
    const d = t.data, k = t.kind, sym = manifest.symbole;
    if (k === 'gross') { assert.ok(sym.includes(d.sym)); const z = ['a', 'b', 'c'].map(o => d.opts[o]); assert.strictEqual(new Set(z).size, 3); for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) assert.ok(Math.abs(z[i] - z[j]) >= 0.2, 'Größen deutlich verschieden'); assert.strictEqual(d.opts.a, d.base); }
    if (k === 'passt') { assert.strictEqual(d.items.length, 4); const g = Object.keys(A.GRUPPEN).filter(x => A.GRUPPEN[x].includes(d.odd)); assert.strictEqual(d.items.filter(x => A.GRUPPEN[d.gruppe].includes(x)).length, 3); assert.ok(!g.includes(d.gruppe)); assert.strictEqual(t.solution, d.odd); for (const x of d.items) assert.ok(sym.includes(x)); for (const x of d.items) if (x !== d.odd) assert.ok(!M.sehen.check(t, x).ok); }
    if (k === 'blick') { assert.deepStrictEqual(d.opts.a, d.row.slice().reverse(), 'gegenüber: links und rechts vertauscht'); assert.strictEqual(M.sehen.check(t, 'b').errorCode, 'LINKS_RECHTS'); assert.ok(!d.row.includes('hase')); }
    if (k === 'weg') { assert.deepStrictEqual(d.perm.slice().sort(), [0, 1, 2]); assert.ok(d.perm.every((p, i) => p !== i), 'kein Weg gerade hinunter'); assert.strictEqual(t.solution, d.perm[d.who]); for (const x of d.tiere.concat(d.ziele)) assert.ok(sym.includes(x)); assert.ok(/^Wohin führt der Weg von de[mr] /.test(t.prompt), t.prompt); }
    if (k === 'gleich') { const keys = ['a', 'b', 'c'].map(o => A.patKey(d.opts[o])); assert.strictEqual(new Set(keys).size, 3); assert.strictEqual(keys[0], A.patKey(d.p)); }
    if (k === 'gitter') { assert.strictEqual(t.solution, A.patKey(d.p)); assert.strictEqual(d.p.length, lp === 'F' ? 3 : 4); assert.ok(!M.sehen.check(t, '000000000').ok); }
    return k + (d.order ? d.order.indexOf('a') : '');
  },
  wo(t, level, lp) {
    const d = t.data, ref = d.items[0]; sceneOk(d.items);
    const at = r => d.items.find(i => i.x === ref.x + DELTA[r][0] && i.y === ref.y + DELTA[r][1]), target = at(d.r); assert.ok(target, 'an der gefragten Stelle liegt etwas');
    assert.ok(t.prompt.includes(d.kind === 'wo' ? target.name : ref.name)); if (lp === 'F') assert.ok(d.r === 'links' || d.r === 'rechts');
    if (d.kind === 'wo') { assert.strictEqual(t.solution, d.r); assert.ok(t.choices.every(c => c.label.includes(ref.name))); if (d.r === 'links' || d.r === 'rechts') assert.strictEqual(M.wo.check(t, d.r === 'links' ? 'rechts' : 'links').errorCode, 'LINKS_RECHTS'); else assert.strictEqual(M.wo.check(t, 'links').errorCode, undefined); }
    else { assert.strictEqual(t.solution, target.name); assert.deepStrictEqual(t.choices.map(c => c.value).sort(), d.items.slice(1).map(i => i.name).sort()); if (d.r === 'links' || d.r === 'rechts') { const other = at(d.r === 'links' ? 'rechts' : 'links'); assert.ok(other, 'auch auf der anderen Seite liegt etwas'); assert.strictEqual(M.wo.check(t, other.name).errorCode, 'LINKS_RECHTS'); } }
    assert.ok(t.hints[1].text.includes(target.name) && t.hints[1].text.includes(texts['rel.' + d.r]));
    return d.kind + d.r;
  },
  lege(t, level, lp) {
    const d = t.data, ref = d.items[0], s = [ref.x + DELTA[d.r][0], ref.y + DELTA[d.r][1]]; sceneOk(d.items);
    assert.deepStrictEqual(t.solution, s); int(s[0], 0, 3); int(s[1], 0, 2); assert.ok(!d.items.some(i => i.x === s[0] && i.y === s[1]), 'Zielfeld ist frei'); assert.ok(!d.items.some(i => i.name === d.token.name));
    assert.ok(t.prompt.includes(d.token.name) && t.prompt.includes(texts['rel.' + d.r]) && t.prompt.includes(ref.name));
    if (d.r === 'links' || d.r === 'rechts') { const m = [ref.x - DELTA[d.r][0], ref.y]; assert.strictEqual(M.lege.check(t, m).errorCode, 'LINKS_RECHTS', 'gespiegelt gelegt'); } else assert.strictEqual(d.mirror, null);
    assert.ok(!M.lege.check(t, null).ok); assert.strictEqual(d.vars.f, name(s));
    return d.r + ref.x;
  },
  ziel(t, level, lp) {
    const d = t.data, r = go(d.w, d.h, [], d.start, d.code); assert.ok(r.ok, 'Weg bleibt im Plan'); assert.deepStrictEqual(t.solution, r.end); assert.strictEqual(d.w, level === 1 ? (lp === 'F' ? 4 : 5) : 6);
    int(d.code.length, level === 1 ? 2 : 4, level === 1 ? 4 : 7); assert.ok(man(d.start, r.end) > 0);
    const seen = new Set([K(d.start)]); let p = d.start.slice(); for (const c of d.code) { p = [p[0] + D[c][0], p[1] + D[c][1]]; assert.ok(!seen.has(K(p)), 'kein Feld doppelt'); seen.add(K(p)); }
    const mir = go(d.w, d.h, [], d.start, d.code.map(c => (c === 'l' ? 'r' : c === 'r' ? 'l' : c))); if (mir.ok && K(mir.end) !== K(r.end)) assert.strictEqual(M.ziel.check(t, mir.end).errorCode, 'LINKS_RECHTS');
    assert.ok(!M.ziel.check(t, null).ok); assert.ok(t.hints[1].text.includes(name(d.start)) && t.hints[1].text.includes(name(r.end)));
    return 'e' + (r.end[0] % 3) + (r.end[1] % 2);
  },
  programmieren(t, level, lp) { return prog(t, level, lp, false); },
  kuerzester(t, level, lp) { return prog(t, level, lp, true); },
  muster(t, level, lp) {
    const d = t.data, n = d.unit.length; int(n, 2, 4); assert.ok(new Set(d.unit).size >= 2);
    if (d.kind === 'weiter') { const all = d.shown.concat(t.solution); all.forEach((x, i) => assert.strictEqual(x, d.unit[i % n], 'periodisch')); assert.ok(d.shown.length >= 2 * n, 'mindestens zwei Wiederholungen sichtbar'); int(t.solution.length, 2, 4); assert.ok(t.solution.every(x => d.palette.includes(x))); assert.strictEqual(new Set(d.palette).size, d.palette.length); assert.ok(!M.muster.check(t, t.solution.slice(1)).ok); }
    else { assert.ok(lp !== 'F'); const bad = d.seq.map((x, i) => (x === d.unit[i % n] ? -1 : i)).filter(i => i >= 0); assert.deepStrictEqual(bad, [d.pos], 'genau eine Stelle weicht ab'); assert.ok(d.pos >= n, 'das erste Stück ist richtig'); assert.strictEqual(t.solution, d.pos); assert.strictEqual(M.muster.check(t, d.pos - 1).errorCode, 'EIN_FELD_DANEBEN'); assert.ok(!M.muster.check(t, null).ok); assert.ok(t.hints[1].text.includes('Stelle ' + (d.pos + 1))); }
    return d.kind + n + (d.kind === 'fehler' ? d.pos % 2 : t.solution.length + t.solution[0][0]);
  },
  wachsend(t, level, lp) {
    const d = t.data, G = LA.app.GROW[d.type]; for (const n of [1, 2, 3, d.k]) { const cells = G.cells(n); assert.strictEqual(new Set(cells.map(K)).size, cells.length, 'kein Plättchen doppelt'); assert.strictEqual(cells.length, G.f(n), d.type + ' Stufe ' + n); }
    assert.deepStrictEqual(d.table, [1, 2, 3].map(n => G.cells(n).length)); assert.strictEqual(t.solution, G.cells(d.k).length); assert.ok(d.k >= 4 && String(t.solution).length <= t.maxLen);
    if (!G.quad) { assert.strictEqual(d.table[1] - d.table[0], G.d); assert.strictEqual(d.table[2] - d.table[1], G.d); assert.ok(t.hints[0].text.includes('immer ' + G.d + ' dazu')); } else assert.ok(level === 3 && lp !== 'F');
    assert.ok(t.hints[1].text.endsWith('= ' + t.solution + '.')); if (level === 3 && lp !== 'F') assert.ok(d.k >= 10);
    return d.type + (d.k % 3);
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'wege') { assert.strictEqual(t.solution, binom(d.dx + d.dy, d.dx), 'Zahlendreieck'); int(d.dx, 1, 3); int(d.dy, 1, 3); assert.ok(d.story.includes(name([d.dx, d.dy]))); }
    if (k === 'allewege') { assert.strictEqual(d.cards.length, 6); assert.strictEqual(new Set(d.cards.map(c => c.join(''))).size, 6); assert.strictEqual(d.dist, man(d.start, d.goal)); const sol = d.cards.map((c, i) => { const r = go(d.w, d.h, [], d.start, c); return r.ok && K(r.end) === K(d.goal) && c.length === d.dist ? i : -1; }).filter(i => i >= 0); assert.deepStrictEqual(t.solution, sol); int(sol.length, 2, 3); assert.ok(t.prompt.includes('Finde alle')); }
    if (k === 'streichholz') { assert.strictEqual(t.solution, LA.app.matchSvg(d.type, d.k).count, 'Hölzer in der Zeichnung gezählt'); for (const n of [1, 2, 3]) assert.strictEqual(LA.app.matchSvg(d.type, n).count, LA.app.MATCH[d.type].a + (n - 1) * LA.app.MATCH[d.type].d); const segs = (LA.app.matchSvg(d.type, d.k).svg.match(/<line /g) || []).length; assert.strictEqual(segs, t.solution); }
    if (k === 'begruende') { const a = n => d.d * n + d.c; assert.deepStrictEqual(d.table, [a(1), a(2), a(3)]); assert.strictEqual(d.truth, d.claim === a(10)); const right = t.choices.find(c => c.value === 'a').label; assert.strictEqual(right.startsWith('Ja.'), d.truth); assert.ok(right.endsWith('= ' + a(10) + '.')); assert.ok(t.prompt.includes('Begründe')); assert.strictEqual(new Set(t.choices.map(c => c.label)).size, 3); assert.notStrictEqual(10 * a(1), a(10)); assert.ok(d.story.includes(String(d.claim))); }
    if (k === 'perspektive') { sceneOk(d.items); const ref = d.items[0], right = d.items.find(i => i.y === ref.y && i.x === ref.x + 1), left = d.items.find(i => i.y === ref.y && i.x === ref.x - 1); assert.ok(right && left); assert.strictEqual(t.solution, right.name, 'für das Kind gegenüber ist links, was für mich rechts ist'); assert.strictEqual(M.forscher.check(t, left.name).errorCode, 'LINKS_RECHTS'); assert.ok(d.story.includes('Perspektivwechsel'), 'als Perspektivwechsel gekennzeichnet'); }
    return k;
  }
};
function prog(t, level, lp, shortest) {
  const d = t.data, B = d.blocks; assert.strictEqual(d.shortest, shortest); assert.ok(!B.some(b => K(b) === K(d.start) || K(b) === K(d.goal))); assert.strictEqual(new Set(B.map(K)).size, B.length);
  const dist = bfs(d.w, d.h, B, d.start, d.goal); assert.strictEqual(d.dist, dist); int(dist, level === 2 ? 3 : 5, 10); assert.strictEqual(d.detour, dist > man(d.start, d.goal));
  const r = go(d.w, d.h, B, d.start, d.route); assert.ok(r.ok && K(r.end) === K(d.goal) && d.route.length === dist, 'Musterweg ist ein kürzester Weg');
  const m = shortest ? M.kuerzester : M.programmieren; assert.ok(m.check(t, d.route).ok); assert.ok(!m.check(t, []).ok); assert.ok(!m.check(t, d.route.slice(0, -1)).ok); assert.strictEqual(m.check(t, d.route.slice(0, -1)).errorCode, 'EIN_FELD_DANEBEN');
  const back = { r: 'l', l: 'r', u: 'd', d: 'u' }, long = d.route.concat([back[d.route[d.route.length - 1]], d.route[d.route.length - 1]]); assert.strictEqual(m.check(t, long).ok, !shortest, 'Umweg gilt nur beim freien Programmieren');
  if (B.length) { const hit = 'rlud'.split('').find(c => !go(d.w, d.h, B, d.start, [c]).ok); if (hit) assert.ok(!m.check(t, [hit].concat(d.route)).ok, 'Anstoßen gilt nicht'); }
  return 'd' + dist % 4 + (d.detour ? 'u' : '') + (d.goal[0] > d.start[0] ? 'r' : 'l');
}
const COMP = { sehen: 'sehen', wo: 'lage', lege: 'lage', ziel: 'wege', programmieren: 'wege', kuerzester: 'wege', muster: 'muster', wachsend: 'muster', forscher: 'forschen' };
const LIMIT = { wo: 0.5, lege: 0.5, wachsend: 0.5, muster: 0.5, ziel: 0.4, programmieren: 0.45, kuerzester: 0.45 };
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
      const r = new LA.engine.Round({ appId: 'f6', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});








test('Abnahme F6: links und rechts aus Sicht des Kindes; Perspektivwechsel nur in der gekennzeichneten Forscheraufgabe', () => {
  assert.deepStrictEqual([GP.name(0, 0), GP.name(3, 1), GP.name(5, 5)], ['A1', 'D2', 'F6']);
  assert.deepStrictEqual(GP.walk({ w: 4, h: 4 }, [1, 1], ['l']).end, [0, 1], '← führt zur linken Bildschirmseite (kleinere Spalte)'); assert.deepStrictEqual(GP.walk({ w: 4, h: 4 }, [1, 1], ['r', 'u']).end, [2, 0]);
  assert.deepStrictEqual(GP.walk({ w: 3, h: 3, blocks: [[1, 0]] }, [0, 0], ['r', 'd']), { end: [0, 0], ok: false, path: [[0, 0]], bump: 0 });
  for (const [dx, dy] of [[1, 1], [2, 2], [3, 3], [3, 1], [4, 2]]) assert.deepStrictEqual(GP.shortest({ w: dx + 1, h: dy + 1 }, [0, 0], [dx, dy]), { dist: dx + dy, count: binom(dx + dy, dx) });
  assert.strictEqual(GP.shortest({ w: 4, h: 4 }, [0, 0], [3, 3]).count, 20, 'A1 nach D4: 20 kürzeste Wege'); assert.deepStrictEqual(GP.shortest({ w: 3, h: 1, blocks: [[1, 0]] }, [0, 0], [2, 0]), { dist: -1, count: 0 });
  const rng = LA.rng.mulberry32(11);
  for (const mode of ['wo', 'lege']) for (let i = 0; i < 2000; i++) { const t = M[mode].generate(1, 'S', rng), d = t.data, ref = d.items[0]; assert.ok(!/Perspektiv|gegenüber/.test(t.prompt)); if (d.r === 'links') { const x = mode === 'wo' ? d.items.find(it => it.rel === 'links').x : t.solution[0]; assert.strictEqual(x, ref.x - 1, 'links = kleinere Spalte = linke Bildschirmseite'); } if (d.r === 'rechts') { const x = mode === 'wo' ? d.items.find(it => it.rel === 'rechts').x : t.solution[0]; assert.strictEqual(x, ref.x + 1); } }
  let per = 0; for (let i = 0; i < 600; i++) { const t = M.forscher.generate(3, 'Fuchs', rng); if (/gegenüber/.test(t.data.story || '')) { assert.strictEqual(t.kind, 'perspektive'); per++; } } assert.ok(per > 50);
  assert.deepStrictEqual(Object.keys(manifest.errorCodes), ['LINKS_RECHTS', 'EIN_FELD_DANEBEN']);
});

test('Forscher: fünf Aufgabenarten', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(3, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['allewege', 'begruende', 'perspektive', 'streichholz', 'wege']);
});

console.log(n + ' Tests bestanden (f6_lage_wege_muster).');
