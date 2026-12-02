/* Generator- und Prüffunktions-Tests für F3 Geobrett (T13.1, T13.2): node apps/f3_geobrett/tasks.test.js */
'use strict';
const assert = require('assert');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = require('./manifest.json');
globalThis.LA_DATA = { manifest, texts: Object.assign({}, require(path.join(root, 'core', 'texts.json')), require('./texts.json')), assets: { mascots: {}, icons: {} }, build: {} };
['base.js', 'rng.js', 'speech.js', 'storage.js', 'profiles.js', 'log.js', 'engine.js', 'components/cover.js', 'components/geoboard.js'].forEach(f => require(path.join(root, 'core', f)));
require('./app.js');
const LA = globalThis.LA, GB = LA.Geoboard, M = LA.app.modes, A = LA.app;
const N = 10000;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('  ✔ ' + name); };
const int = (x, min, max) => assert.ok(Number.isInteger(x) && x >= min && x <= max, `Zahl ${x} außerhalb ${min}…${max}`);

/* ---------- unabhängige Geometrie: Fläche durch Auszählen (Satz von Pick), Formen über Seitenlängen und Diagonalen, Lagen durch Punktmengen ---------- */
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const str = p => p.map(v => v.join(',')).join(' ');
/* Punkt im Inneren? (Strahl nach rechts, Zählen der Schnitte – mit ganzen Zahlen) */
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y)) { const t = (xj - xi) * (y - yi) - (x - xi) * (yj - yi); if ((yj > yi) === (t > 0)) c = !c; } } return c; };
const onEdge = (p, x, y) => p.some((a, i) => { const b = p[(i + 1) % p.length]; return (b[0] - a[0]) * (y - a[1]) === (b[1] - a[1]) * (x - a[0]) && Math.min(a[0], b[0]) <= x && x <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= y && y <= Math.max(a[1], b[1]); });
/* Satz von Pick: Fläche = innere Nägel + Randnägel / 2 − 1 → doppelte Fläche = 2·I + R − 2 */
const pick2 = p => { let I = 0, R = 0; for (let y = -1; y <= 8; y++) for (let x = -1; x <= 8; x++) { if (onEdge(p, x, y)) R++; else if (inside(p, x, y)) I++; } return 2 * I + R - 2; };
const boundary = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + gcd(b[0] - a[0], b[1] - a[1]); }, 0);
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
/* Ecken ohne Nägel auf gerader Strecke */
const ecken = p => p.filter((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length]; return (b[0] - a[0]) * (c[1] - b[1]) !== (b[1] - a[1]) * (c[0] - b[0]); });
/* Viereck-Arten über Seiten und Diagonalen: Quadrat = 4 gleiche Seiten und gleiche Diagonalen; Rechteck = Gegenseiten gleich und gleiche Diagonalen */
const art = p => { const q = ecken(p); if (q.length !== 4) return { 3: 'dreieck', 5: 'fuenfeck', 6: 'sechseck' }[q.length] || 'vieleck'; const s = q.map((v, i) => d2(v, q[(i + 1) % 4])), dia = d2(q[0], q[2]) === d2(q[1], q[3]); return s[0] === s[2] && s[1] === s[3] && dia ? (s[0] === s[1] ? 'quadrat' : 'rechteck') : 'viereck'; };
/* Lagen als Punktmenge der Ecken (für überschneidungsfreie Figuren mit denselben Ecken eindeutig genug zusammen mit der Fläche) */
const menge = p => { const mx = Math.min(...p.map(v => v[0])), my = Math.min(...p.map(v => v[1])), s = p.map(v => [v[0] - mx, v[1] - my]); return ecken(s).map(v => v.join(',')).sort().join(' ') + '#' + pick2(s); };
const drehe = p => p.map(v => [-v[1], v[0]]);
const spiegle = p => p.map(v => [-v[0], v[1]]);
const lagen = (p, mirror) => { const out = []; let q = p; for (let i = 0; i < 4; i++) { out.push(menge(q)); if (mirror) out.push(menge(spiegle(q))); q = drehe(q); } return out; };
const onBoard = (p, n) => p.forEach(v => { int(v[0], 0, n - 1); int(v[1], 0, n - 1); });
const okFig = (p, n) => { onBoard(p, n); assert.ok(GB.simple(p), 'einfache Figur'); assert.ok(pick2(p) >= 1); assert.strictEqual(GB.area2(p), pick2(p), 'Fläche wie nach dem Satz von Pick'); assert.strictEqual(ecken(p).length, p.length, 'jeder Nagel der Figur ist eine Ecke'); };
const straightOnly = p => p.every((v, i) => { const w = p[(i + 1) % p.length]; return v[0] === w[0] || v[1] === w[1]; });
const VERIFY = {
  nachspannen(t, level, lp) {
    const d = t.data; assert.strictEqual(d.n, level === 1 && lp === 'F' ? 4 : 5); okFig(d.fig, d.n); okFig(d.target, d.n);
    if (level === 1) assert.ok(straightOnly(d.fig), 'Stufe 1: nur gerade Seiten'); if (level === 2) { assert.ok(!straightOnly(d.fig), 'Stufe 2: schräge Seiten'); int(d.fig.length, 3, 5); }
    const ok = a => M.nachspannen.check(t, { fig: a, open: false });
    if (level === 3) { assert.strictEqual(menge(d.target), menge(drehe(d.fig)), 'Ziel ist die Vorlage nach einer Vierteldrehung nach rechts'); assert.notStrictEqual(menge(d.fig), menge(d.target), 'gedreht sieht die Figur anders aus'); assert.strictEqual(ok(d.fig).errorCode, 'FIGUR_GEDREHT'); assert.ok(t.prompt.includes('Vierteldrehung nach rechts')); }
    else { assert.deepStrictEqual(d.target, d.fig); const r = drehe(d.fig); if (menge(r) !== menge(d.fig) && GB.fits(GB.norm(r), d.n)) assert.strictEqual(ok(GB.norm(r)).errorCode, 'FIGUR_GEDREHT'); }
    // verschoben zählt; anfangen an einer anderen Ecke und andersherum auch
    const moved = GB.norm(d.target); assert.ok(ok(moved).ok); assert.ok(ok(moved.slice(1).concat([moved[0]]).reverse()).ok);
    const m = GB.norm(spiegle(d.target)); if (!lagen(d.target, false).includes(menge(m))) assert.strictEqual(ok(m).errorCode, 'FIGUR_GESPIEGELT');
    assert.strictEqual(M.nachspannen.check(t, { fig: null, open: true }).errorCode, 'FIGUR_OFFEN'); assert.ok(!M.nachspannen.check(t, { fig: null, open: false }).ok);
    return 'e' + d.fig.length + 'a' + pick2(d.fig);   // Klasse: Eckenzahl und Fläche in halben Kästchen
  },
  formen(t, level, lp) {
    const d = t.data, f = A.FORMS[d.id]; assert.strictEqual(d.n, level === 1 && lp === 'F' ? 4 : 5); okFig(d.ex, d.n);
    const kind = art(d.ex), a2 = pick2(d.ex), n = ecken(d.ex).length;
    // das Beispiel erfüllt die Aufgabe (unabhängig geprüft)
    const want = { dreieck: n === 3, viereck: n === 4, quadrat: kind === 'quadrat', rechteck: kind === 'quadrat' || kind === 'rechteck', rechteck_a: (kind === 'quadrat' || kind === 'rechteck') && a2 === 2 * d.a, quadrat_a: kind === 'quadrat' && a2 === 2 * d.a, rechteck_kq: kind === 'rechteck', viereck_kr: kind === 'viereck', fuenfeck: n === 5, sechseck: n === 6,
      dreieck_r: n === 3 && [0, 1, 2].some(i => { const [p, q, r] = [d.ex[i], d.ex[(i + 1) % 3], d.ex[(i + 2) % 3]]; return d2(p, q) + d2(p, r) === d2(q, r); }), dreieck_a: n === 3 && a2 === 2 * d.a, quadrat_s: kind === 'quadrat' && !d.ex.some((v, i) => v[0] === d.ex[(i + 1) % 4][0] || v[1] === d.ex[(i + 1) % 4][1]) }[d.id];
    assert.ok(want, 'Beispiel passt zur Aufgabe ' + d.id + ' ' + str(d.ex)); assert.strictEqual(f.n, n);
    if (d.a) assert.ok(t.prompt.includes(d.a + ' Kästchen'));
    // Gegenbeispiele
    const tri = [[0, 0], [1, 0], [0, 1]], sq = [[0, 0], [1, 0], [1, 1], [0, 1]], pent = [[0, 0], [2, 0], [3, 1], [2, 2], [0, 2]], cross = [[0, 0], [2, 2], [2, 0], [0, 2]];
    const chk = fig => M.formen.check(t, { fig, open: false });
    assert.strictEqual(chk(n === 5 ? tri : pent).errorCode, 'FORM_ECKEN'); assert.ok(!chk(cross).ok && !chk(cross).errorCode, 'gekreuzter Gummi ist keine Figur');
    if (['quadrat_a', 'quadrat_s'].includes(d.id) && !(d.id === 'quadrat_a' && d.a === 1)) assert.strictEqual(chk(sq).errorCode, 'FORM_EIGENSCHAFT');
    if (d.id === 'rechteck_kq') assert.strictEqual(chk(sq).errorCode, 'FORM_EIGENSCHAFT'); if (d.id === 'viereck_kr') assert.strictEqual(chk(sq).errorCode, 'FORM_EIGENSCHAFT');
    if (d.id === 'rechteck' || d.id === 'viereck') assert.ok(chk(sq).ok, 'ein Quadrat ist auch ein Rechteck und ein Viereck');
    if (d.id === 'quadrat') assert.ok(chk([[1, 0], [2, 1], [1, 2], [0, 1]]).ok, 'schräges Quadrat zählt');
    assert.strictEqual(M.formen.check(t, { fig: null, open: true }).errorCode, 'FIGUR_OFFEN');
    return d.id + (d.a || '');
  },
  spiegeln(t, level, lp) {
    const d = t.data; assert.ok(d.n === 5 || (lp === 'Fuchs' && d.n === 7)); assert.strictEqual(d.at, (d.n - 1) / 2); assert.ok(d.type === 'v' || (lp === 'Fuchs' && d.type === 'h')); okFig(d.fig, d.n); okFig(d.target, d.n);
    const ax = d.type === 'v' ? 0 : 1; assert.ok(d.fig.every(v => v[ax] <= d.at) && d.fig.some(v => v[ax] < d.at), 'Vorlage liegt auf einer Seite der Achse'); if (lp === 'F') assert.ok(straightOnly(d.fig));
    // Spiegelbild Punkt für Punkt: gleicher Abstand zur Achse auf der anderen Seite
    const mirr = d.fig.map(v => (ax === 0 ? [2 * d.at - v[0], v[1]] : [v[0], 2 * d.at - v[1]]));
    assert.strictEqual(str(ecken(mirr).map(v => v.join(',')).sort().map(s => s.split(',').map(Number))), str(ecken(d.target).map(v => v.join(',')).sort().map(s => s.split(',').map(Number)))); assert.strictEqual(pick2(d.target), pick2(d.fig));
    const chk = fig => M.spiegeln.check(t, { fig, open: false });
    assert.ok(chk(d.target.slice().reverse()).ok); assert.ok(!chk(d.fig).ok);
    // verschoben statt gespiegelt
    const sh = ax === 0 ? d.fig.map(v => [v[0] + d.n - 1 - Math.max(...d.fig.map(w => w[0])), v[1]]) : d.fig.map(v => [v[0], v[1] + d.n - 1 - Math.max(...d.fig.map(w => w[1]))]);
    assert.strictEqual(chk(sh).errorCode, 'SPIEGEL_VERSCHOBEN');
    const far = ax === 0 ? d.target.map(v => [v[0] - 1, v[1]]) : d.target.map(v => [v[0], v[1] - 1]); assert.strictEqual(chk(far).errorCode, 'SPIEGEL_ABSTAND');
    return d.type + lagen(d.fig, true).slice().sort()[0];   // Klasse: die Form selbst (alle Lagen zählen als eine)
  },
  flaechen(t, level, lp) {
    const d = t.data; assert.strictEqual(d.n, lp === 'F' ? 4 : 5); okFig(d.A, d.n); okFig(d.B, d.n); if (lp === 'F') assert.ok(straightOnly(d.A) && straightOnly(d.B));
    const a = pick2(d.A), b = pick2(d.B); assert.deepStrictEqual([d.a2, d.b2], [a, b]); assert.strictEqual(t.solution, a > b ? 'A' : b > a ? 'B' : 'gleich'); assert.ok(Math.abs(a - b) <= 4);
    assert.ok(!lagen(d.A, true).includes(menge(d.B)), 'zwei verschiedene Figuren');
    const fmt = x => (x % 2 ? (x > 1 ? (x - 1) / 2 : '') + '½' : x / 2) + ' Kästchen'; assert.deepStrictEqual([d.vars.a, d.vars.b], [fmt(a), fmt(b)]); assert.ok(t.hints[1].text.includes(fmt(a)) && t.hints[1].text.includes(fmt(b)));
    return t.solution + (a + b) % 2;
  },
  forscher(t) {
    const d = t.data, k = t.kind;
    if (k === 'quadrate') assert.strictEqual(t.solution, SQUARES[d.n]);
    if (k === 'dreiecke') assert.strictEqual(t.solution, TRIANGLES3);
    if (k === 'flaeche') { okFig(d.fig, 5); assert.strictEqual(t.solution * 2, pick2(d.fig)); assert.ok(!straightOnly(d.fig)); int(t.solution, 3, 16); }
    if (k === 'finde') { assert.strictEqual(d.cards.length, 6); d.cards.forEach(c => okFig(c, 4)); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (art(c) === 'quadrat' ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 2, 4); assert.ok(t.prompt.includes('Finde alle')); assert.strictEqual(new Set(d.cards.map(menge)).size, 6, 'sechs verschiedene Figuren'); assert.ok(d.cards.every(c => ecken(c).length === 4)); }
    if (k === 'warum') { okFig(d.fig, 5); const kind = art(d.fig), s = d.fig.map((v, i) => d2(v, d.fig[(i + 1) % 4])); assert.strictEqual(d.why, kind === 'quadrat' ? 'ja' : kind === 'rechteck' ? 'rechteck' : 'raute'); if (d.why === 'raute') assert.ok(s.every(x => x === s[0]) && kind === 'viereck'); assert.ok(t.prompt.includes('Begründe')); assert.strictEqual(t.solution, d.why); }
    if (k === 'gleich') { assert.strictEqual(d.cards.length, 6); okFig(d.target, 4); d.cards.forEach(c => okFig(c, 4)); assert.deepStrictEqual(t.solution, d.cards.map((c, i) => (pick2(c) === pick2(d.target) ? i : -1)).filter(i => i >= 0)); int(t.solution.length, 2, 3); assert.ok(t.prompt.includes('Finde alle')); assert.ok(d.cards.every(c => !lagen(c, true).includes(menge(d.target))), 'keine Karte ist die blaue Figur selbst'); }
    return k;
  }
};
/* verschieden große Quadrate auf dem Brett: alle Nagel-Vierlinge mit 4 gleichen Seiten und gleichen Diagonalen */
const SQUARES = {};
for (const n of [3, 4, 5]) { const sizes = new Set(); for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let dx = 1; dx < n; dx++) for (let dy = 0; dy < n; dy++) { const q = [[x, y], [x + dx, y + dy], [x + dx - dy, y + dy + dx], [x - dy, y + dx]]; if (q.every(v => v[0] >= 0 && v[1] >= 0 && v[0] < n && v[1] < n)) { assert.strictEqual(art(q), 'quadrat'); sizes.add(dx * dx + dy * dy); } } SQUARES[n] = sizes.size; }
/* verschiedene Dreiecke auf dem 3 × 3-Brett: nach den drei Seitenlängen sortiert (deckungsgleich = gleiche Seitenlängen) */
const TRIANGLES3 = (() => { const pegs = [], seen = new Set(); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) pegs.push([x, y]); for (const a of pegs) for (const b of pegs) for (const c of pegs) { if ((b[0] - a[0]) * (c[1] - a[1]) === (b[1] - a[1]) * (c[0] - a[0])) continue; seen.add([d2(a, b), d2(b, c), d2(a, c)].sort((p, q) => p - q).join()); } return seen.size; })();
/* Erweiterung 1.1 (W-F3): gleiche Fläche, anderer Umfang – Umfang unabhängig als Summe waagerechter und senkrechter Seiten */
const umfang3 = p => { let u = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (a[0] !== b[0] && a[1] !== b[1]) return null; u += Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); } return u; };
const flaeche3 = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
VERIFY.gleichflaeche = (t) => {
  const d = t.data, sol = t.solution; okFig(d.fig, 5); okFig(sol, 5);
  assert.strictEqual(flaeche3(sol), flaeche3(d.fig), 'gleiche Fläche'); assert.notStrictEqual(umfang3(sol), umfang3(d.fig), 'anderer Umfang'); assert.strictEqual(d.p, umfang3(d.fig));
  const chk = f => M.gleichflaeche.check(t, { fig: f, open: false });
  assert.strictEqual(chk(d.fig).errorCode, 'UMFANG_GLEICH', 'Vorlage selbst: gleicher Umfang');
  assert.strictEqual(chk([[0, 0], [1, 0], [1, 1], [0, 1]]).errorCode, flaeche3(d.fig) === 1 ? 'UMFANG_GLEICH' : 'FLAECHE_UNGLEICH');
  return 'a' + flaeche3(d.fig) + 'p' + d.p;
};
const COMP = { nachspannen: 'spannen', formen: 'formen', spiegeln: 'spiegeln', flaechen: 'flaechen', forscher: 'forschen', gleichflaeche: 'umfang' };
const LIMIT = { flaechen: 0.36, gleichflaeche: 0.3 };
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
      const r = new LA.engine.Round({ appId: 'f3', modeId: meta.id, mode: M[meta.id], level, lp, size, rng: LA.rng.mulberry32(seed) });
      const keys = []; let t, i = 0;
      while ((t = r.next())) { keys.push(t.key); if (!t.rep && i++ % 4 === 1) r.help(); r.submit(M[meta.id].solve(t)); }
      assert.ok(new Set(keys.slice(0, size)).size >= Math.min(size, pools[meta.id + level + lp]), `doppelte Aufgabe trotz Vorrat (${meta.id} Stufe ${level} ${lp})`);
    }
  }
});



test('Abnahme F3: Formenerkennung – auch für gedrehte und schräg stehende Figuren', () => {
  const cases = [
    [[[0, 0], [2, 0], [0, 2]], 'dreieck'], [[[1, 0], [3, 2], [0, 3]], 'dreieck'],
    [[[0, 0], [2, 0], [2, 2], [0, 2]], 'quadrat'], [[[1, 0], [2, 1], [1, 2], [0, 1]], 'quadrat'], [[[2, 0], [3, 2], [1, 3], [0, 1]], 'quadrat'], [[[3, 0], [4, 3], [1, 4], [0, 1]], 'quadrat'],
    [[[0, 0], [3, 0], [3, 1], [0, 1]], 'rechteck'], [[[1, 0], [3, 2], [2, 3], [0, 1]], 'rechteck'], [[[0, 2], [2, 0], [4, 2], [2, 4]], 'quadrat'], [[[0, 1], [1, 0], [4, 3], [3, 4]], 'rechteck'],
    [[[1, 0], [3, 1], [2, 3], [0, 2]], 'quadrat'], [[[1, 0], [3, 1], [4, 3], [2, 2]], 'viereck'], [[[0, 0], [3, 0], [2, 2], [0, 2]], 'viereck'], [[[0, 0], [2, 1], [4, 0], [2, 3]], 'viereck'],
    [[[1, 0], [3, 1], [3, 3], [1, 3], [0, 2]], 'fuenfeck'], [[[1, 0], [3, 0], [4, 2], [3, 4], [1, 4], [0, 2]], 'sechseck'], [[[0, 0], [1, 0], [2, 0], [2, 2], [0, 2]], 'quadrat']
  ];
  for (const [fig, name] of cases) {
    // jede Figur in allen acht Lagen, verschoben, mit anderem Startnagel und in beiden Umlaufrichtungen
    let q = fig;
    for (let i = 0; i < 4; i++) { for (const v of [q, spiegle(q), GB.shift(q, 2, 1), q.slice(2).concat(q.slice(0, 2)), q.slice().reverse()]) { const c = GB.classify(v); assert.ok(c, str(v)); assert.strictEqual(c.name, name, str(v)); assert.strictEqual(c.area2, pick2(GB.norm(v).map(p => [p[0], p[1]]))); } q = drehe(q); }
  }
  // gegen die unabhängige Bestimmung über Seiten und Diagonalen: alle Vierecke aus vier Nägeln des 4 × 4-Bretts und Zufallsfiguren
  const pegs = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) pegs.push([x, y]);
  let count = 0;
  for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) for (let c = 0; c < 16; c++) for (let d = 0; d < 16; d++) {
    if (new Set([a, b, c, d]).size < 4 || a > Math.min(b, c, d)) continue;
    const fig = [pegs[a], pegs[b], pegs[c], pegs[d]], cl = GB.classify(fig);
    if (!cl) continue;
    count++; assert.strictEqual(cl.name, art(fig), str(fig)); assert.strictEqual(cl.n, ecken(GB.corners(fig)).length); assert.strictEqual(cl.area2, pick2(fig));
    if (cl.n === 4) assert.strictEqual(cl.right === 4, art(fig) !== 'viereck');
  }
  assert.ok(count > 4000, 'viele Figuren aus vier Nägeln geprüft: ' + count);
  assert.deepStrictEqual([[[0, 0], [2, 2], [2, 0], [0, 2]], [[0, 0], [2, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [2, 0], [2, 2], [1, 0]]].map(p => GB.classify(p)), [null, null, null, null], 'gekreuzte, offene und entartete Gummis sind keine Figur');
  const rng = LA.rng.mulberry32(11);
  for (let i = 0; i < 3000; i++) { const fig = A.poly(rng, 5, rng.int(3, 6), {}); okFig(fig, 5); const cl = GB.classify(fig); assert.strictEqual(cl.n, fig.length); if (cl.n === 4) assert.strictEqual(cl.name, art(fig)); assert.strictEqual(pick2(fig), 2 * (pick2(fig) / 2)); assert.strictEqual(boundary(fig) >= fig.length, true); }
});

test('Vergleich von Figuren: verschoben, gedreht, gespiegelt', () => {
  const rng = LA.rng.mulberry32(13);
  for (let i = 0; i < 2000; i++) {
    const a = A.poly(rng, 5, rng.int(3, 5), {}), b = A.poly(rng, 5, a.length, {});
    assert.ok(GB.same(a, GB.shift(a, 3, -2), 'shift') && GB.same(a, a.slice(1).concat([a[0]]), 'exact') && GB.same(a, a.slice().reverse(), 'exact'));
    for (let k = 0; k < 4; k++) { assert.ok(GB.same(a, GB.rotate(a, k), 'turn')); assert.ok(GB.same(a, GB.mirror(GB.rotate(a, k), 'v', 0), 'all')); assert.strictEqual(GB.canon(GB.rotate(a, k), 'all'), GB.canon(a, 'all')); }
    assert.strictEqual(GB.same(a, b, 'all'), GB.canon(a, 'all') === GB.canon(b, 'all'));
    if (GB.same(a, b, 'all')) assert.ok(lagen(a, true).includes(menge(b))); if (GB.same(a, b, 'turn')) assert.ok(lagen(a, false).includes(menge(b)));
    assert.strictEqual(GB.same(a, GB.mirror(a, 'v', 0), 'turn') || !GB.same(a, GB.mirror(a, 'v', 0), 'turn'), true);
    assert.deepStrictEqual(GB.rotate(a, 0), a); assert.strictEqual(str(GB.rotate(a, 4)), str(a)); assert.strictEqual(str(GB.mirror(GB.mirror(a, 'v', 2), 'v', 2)), str(a)); assert.strictEqual(str(GB.mirror(GB.mirror(a, 'h', 2), 'h', 2)), str(a));
  }
  const L = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 3], [0, 3]];
  assert.deepStrictEqual([GB.same(L, GB.mirror(L, 'v', 2), 'turn'), GB.same(L, GB.mirror(L, 'v', 2), 'all'), GB.same(L, GB.rotate(L, 1), 'shift'), GB.same(L, GB.rotate(L, 1), 'turn')], [false, true, false, true]);
  assert.deepStrictEqual([GB.rotate([[1, 0]], 1), GB.rotate([[0, 1]], 1)], [[[0, 1]], [[-1, 0]]], 'Vierteldrehung nach rechts: rechts wird unten, unten wird links');
});

test('Forscher: sechs Aufgabenarten, Anzahlen', () => {
  const rng = LA.rng.mulberry32(3), kinds = new Set();
  for (let i = 0; i < 400; i++) kinds.add(M.forscher.generate(3, 'Fuchs', rng).kind);
  assert.deepStrictEqual([...kinds].sort(), ['dreiecke', 'finde', 'flaeche', 'gleich', 'quadrate', 'warum']);
  assert.deepStrictEqual([SQUARES[3], SQUARES[4], SQUARES[5], TRIANGLES3], [3, 5, 8, 8]);
  assert.deepStrictEqual([A.squareSizes(3), A.squareSizes(4), A.squareSizes(5), A.triangles(3)], [3, 5, 8, 8]);
  // alle Quadrate auf dem 5 × 5-Brett (auch schräge): 50
  let all = 0; for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) for (let dx = 1; dx < 5; dx++) for (let dy = 0; dy < 5; dy++) if ([[x, y], [x + dx, y + dy], [x + dx - dy, y + dy + dx], [x - dy, y + dx]].every(v => v[0] >= 0 && v[1] >= 0 && v[0] < 5 && v[1] < 5)) all++;
  assert.strictEqual(all, 50);
  for (const c of Object.keys(manifest.errorCodes)) assert.ok(['FIGUR_OFFEN', 'FIGUR_GESPIEGELT', 'FIGUR_GEDREHT', 'FORM_ECKEN', 'FORM_EIGENSCHAFT', 'SPIEGEL_VERSCHOBEN', 'SPIEGEL_ABSTAND', 'FLAECHE_AUSDEHNUNG', 'FLAECHE_UNGLEICH', 'UMFANG_GLEICH', 'UMFANG_SCHRAEG'].includes(c));
});

test('W-F3: Umfang nur bei geraden Seiten; schräge Seiten werden erkannt', () => {
  assert.strictEqual(A.perimeter([[0, 0], [3, 0], [3, 2], [0, 2]]), 10);
  assert.strictEqual(A.perimeter([[0, 0], [1, 0], [1, 2], [3, 2], [3, 3], [0, 3]]), 12);
  assert.strictEqual(A.perimeter([[0, 0], [2, 0], [1, 2]]), null, 'Dreieck mit schrägen Seiten');
  const t = M.gleichflaeche.generate(4, 'S', LA.rng.mulberry32(3));
  assert.strictEqual(M.gleichflaeche.check(t, { fig: [[0, 0], [2, 0], [1, 2]], open: false }).errorCode, GB.area2([[0, 0], [2, 0], [1, 2]]) === t.data.a2 ? 'UMFANG_SCHRAEG' : 'FLAECHE_UNGLEICH');
  // schräg, aber gleiche Fläche: Parallelogramm mit Fläche der Vorlage
  const A2 = t.data.a2 / 2, par = [[0, 0], [A2 / 2, 0], [A2 / 2 + 1, 2], [1, 2]];
  if (Number.isInteger(A2 / 2) && A2 / 2 + 1 <= 4) assert.strictEqual(M.gleichflaeche.check(t, { fig: par, open: false }).errorCode, 'UMFANG_SCHRAEG');
  for (const f of A.GF) assert.ok(A.otherFig(f), 'zu jeder Vorlage gibt es eine Lösung');
});

console.log(n + ' Tests bestanden (f3_geobrett).');
