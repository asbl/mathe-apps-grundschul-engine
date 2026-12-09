/* C12 Potenzfunktionen – Formate aus dem Selbstdiagnosebogen Klasse 10 (Nr. 14–21).
   Übungsformen: zuordnen (Graph → Term) · eigenschaften (Definitions- und Wertebereich, Symmetrie, Verlauf) ·
   verschieben (verschobener, gestreckter, gespiegelter Graph → Term) · schnitt (Schnittstellen zweier Graphen) ·
   bestimmen (Exponent und Faktor aus zwei Punkten) · wirkung (Vergrößerung von x → Änderung von y) ·
   sachkontext (Funktionswert und Stelle im Sachzusammenhang, Zahleingabe).
   Material: Koordinatensystem (Komponente plot). Die falschen Auswahlen sind typische Fehler und melden ihren Fehlertyp. */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v) => LA.t(k, v);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode) => (ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }));
  /** Fehlschlag mit kurzer, konkreter Rückmeldung schon beim ersten Mal (check.tip), sofern der Fehlertyp erkannt ist */
  const fail = code => (code ? { ok: false, errorCode: code, tip: T('c12.tip.' + code) } : { ok: false });
  const resultText = id => sum => (sum.stars === 3 ? T('res.' + id + '.3') : null);

  /* ---------- Schreibweisen ---------- */
  const M = '−';
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const sup = (n, force) => (n === 1 && !force ? '' : (n < 0 ? '⁻' : '') + String(Math.abs(n)).split('').map(d => SUP[+d]).join(''));
  const num = n => LA.fmt(Math.round(n * 1e6) / 1e6);
  const FR = { 0.5: '½', 0.25: '¼', 1.5: '1,5', 0.75: '¾' };
  /** Faktor vor dem x: 1 → '', −1 → '−', 0.5 → '½', −2 → '−2' */
  const coef = a => (a === 1 ? '' : a === -1 ? M : (a < 0 ? M : '') + (FR[Math.abs(a)] || num(Math.abs(a))));
  const COLORS = ['#1565c0', '#a43d00', '#2e7d32', '#6a1b9a'];

  /** Funktion y = a·(x − d)^n + e als Text. bruch: negative Exponenten als Bruch (1/(x − 1)²) */
  function fterm(f, bruch) {
    const { a, n, d, e } = Object.assign({ d: 0, e: 0 }, f);
    const base = d === 0 ? 'x' : '(x ' + (d > 0 ? M + ' ' + d : '+ ' + -d) + ')';
    let s;
    if (n < 0 && bruch) {
      const z = Math.abs(a), zs = FR[z] || num(z);
      s = (a < 0 ? M : '') + zs + '/' + (d === 0 && n === -1 ? 'x' : (d === 0 ? 'x' + sup(-n) : base + sup(-n)));
    } else s = coef(a) + base + sup(n);
    if (e) s += (e > 0 ? ' + ' : ' ' + M + ' ') + num(Math.abs(e));
    return 'y = ' + s;
  }
  const fval = f => x => f.a * (x - (f.d || 0)) ** f.n + (f.e || 0);

  /* ---------- kleiner Formelsatz (wie C11) ---------- */
  function parse(s, i, inner) {
    const out = []; let buf = '';
    const flush = () => { if (buf) { out.push(document.createTextNode(buf.replace(/ /g, '\u00A0'))); buf = ''; } };      // geschützt: Flex-Satz würde Randleerzeichen schlucken
    while (i < s.length) {
      const c = s[i];
      if (c === '}' && inner) { flush(); return [out, i + 1]; }
      if (c === '^' && s[i + 1] === '{') { flush(); const [k, j] = parse(s, i + 2, true); out.push(h('sup', { class: 'mt-sup' }, k)); i = j; continue; }
      if (c === '\\' && s[i + 1] === 'f' && s[i + 2] === '{') {
        flush(); const [a, j] = parse(s, i + 3, true), [b, k] = parse(s, j + 1, true);
        out.push(h('span', { class: 'mt-frac' }, h('span', { class: 'mt-num' }, a), h('span', { class: 'mt-den' }, b))); i = k; continue;
      }
      buf += c; i++;
    }
    flush();
    return [out, i];
  }
  const mt = src => h('span', { class: 'mt' }, parse(String(src), 0, false)[0]);

  let cur = null;
  function mount(stage) { const wrap = h('div', { class: 'c12-mat' }); stage.append(wrap); cur = { wrap }; return cur; }
  /** Unicode-Hochzahlen (x⁴, x⁻²) wie die übrigen Formeln hochstellen */
  const supToMt = text => String(text).replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, z => '^{' + [...z].map(c => (c === '⁻' ? M : SUP.indexOf(c))).join('') + '}');
  const termBox = text => h('div', { class: 'c12-term' }, mt(supToMt(text)));
  const plot = opts => LA.Plot.svg(opts);

  /* ---------- Auswahlaufgabe ---------- */
  function choiceTask(s, lp, rng, meta) {
    const seen = new Set([s.right]), wrong = [];
    for (const [label, code] of s.wrong) { if (label == null || seen.has(label)) continue; seen.add(label); wrong.push([label, code || null]); }
    const picked = wrong.slice(0, lp === 'F' ? 2 : 3);
    const all = s.keepOrder ? [[s.right, null], ...picked].sort((x, y) => s.keepOrder.indexOf(x[0]) - s.keepOrder.indexOf(y[0])) : rng.shuffle([[s.right, null], ...picked]);
    const codes = {}; for (const [l, c] of picked) if (c) codes[l] = c;
    return { key: s.key, prompt: s.prompt, data: Object.assign({ plain: s.plain, codes, ok: s.ok, wrongs: picked.map(x => x[0]) }, s.data),
      answerType: 'choice', choices: all.map(([l]) => ({ value: l, label: l })), solution: s.right, wide: !!s.wide,
      hints: [{ stage: 1, text: s.h1, action: { help: 1 } }, { stage: 2, text: s.h2, action: { help: 2 } }], meta };
  }
  /** Auswahl-Übung: gen liefert die Aufgabe, draw(task, hilfe) zeichnet das Material (hilfe 0, 1, 2) */
  function choiceMode(id, gen, draw) {
    return {
      generate(level, lp, rng) { const s = gen(level, lp, rng); return choiceTask(s, lp, rng, { ab: s.ab || 'I', competence: id }); },
      check(task, ans) { return ans === task.solution ? res(true) : fail(task.data.codes[ans]); },
      label: task => task.data.plain,
      praise: task => T('c12.ok', { ok: task.data.ok }),
      render(stage, task) { mount(stage); cur.task = task; cur.help = 0; cur.wrap.replaceChildren(...draw(task, 0)); },
      applyHint(hi) { const k = (hi.action || {}).help || 0; if (cur && cur.task && k > cur.help) { cur.help = k; cur.wrap.replaceChildren(...draw(cur.task, k)); } },
      resultText: resultText(id)
    };
  }

  /* =====================================================================================================
     1  Graph und Term zuordnen (Nr. 14)
     ===================================================================================================== */
  const flipParity = n => ({ 1: 2, 2: 3, 3: 2, 4: 3, '-1': -2, '-2': -1, '-3': -2 })[n];
  function zuordnenTask(level, lp, rng) {
    const ns = level === 1 ? [2, 3, 4, -1, -2] : [2, 3, -1, -2];
    const n = rng.pick(ns), a = level === 1 ? rng.pick([1, 1, -1]) : rng.pick([2, 0.5, -2, -0.5, 3, -1, 0.25]);
    const f = { a, n }, right = fterm(f);
    const wrong = [[fterm({ a: -a, n }), 'SPIEGELUNG'], [fterm({ a, n: flipParity(n) }), 'GERADE_UNGERADE'], [fterm({ a, n: -n }), 'EXP_VORZEICHEN'],
      [level === 2 ? fterm({ a: { 2: 0.5, 0.5: 2, '-2': -0.5, '-0.5': -2, 3: 1, '-1': -2, 0.25: 1 }[a], n }) : null, 'STRECKFAKTOR'],
      [fterm({ a: -a, n: flipParity(n) }), null], [fterm({ a: -a, n: -n }), null]];
    if (level === 1) wrong.splice(1, 0, wrong.splice(rng.int(0, 2), 1)[0]);
    const even = n % 2 === 0;
    return { key: 'zo' + a + '^' + n, prompt: T('zo.p'), plain: right, right, wrong, data: { f, Y: level === 1 ? 3 : 4 },
      h1: T(n > 0 ? (even ? 'zo.h1.gerade' : 'zo.h1.ungerade') : (even ? 'zo.h1.neggerade' : 'zo.h1.negungerade')) + (level === 2 || a < 0 ? ' ' + T('zo.h1.punkt') : ''),
      h2: T('zo.h2', { r: right, y: num(a) }), ok: T('zo.ok', { r: right }) };
  }
  const zuordnenDraw = (task, k) => {
    const d = task.data, Y = d.Y;
    return [plot({ x: [-3, 3], y: [-Y, Y], fns: [{ f: fval(d.f), color: COLORS[0] }], points: k ? [{ x: 1, y: d.f.a, color: COLORS[1], label: '(1 | ' + num(d.f.a) + ')' }] : [], title: 'Graph einer Potenzfunktion' })];
  };

  /* =====================================================================================================
     2  Eigenschaften (Nr. 15): Definitionsbereich, Wertebereich, Symmetrie, Verlauf
     ===================================================================================================== */
  const W = { R: 'W = ℝ', R0: 'W = ℝ \\ {0}', ge: 'W: y ≥ 0', gt: 'W: y > 0', le: 'W: y ≤ 0', lt: 'W: y < 0' };
  function wertebereich(a, n) {
    if (n > 0) return n % 2 ? W.R : a > 0 ? W.ge : W.le;
    return n % 2 ? W.R0 : a > 0 ? W.gt : W.lt;
  }
  function eigenschaftenTask(level, lp, rng) {
    const n = rng.pick(level === 1 ? [2, 3, 4, -1, -2, -3] : [3, 4, 5, -1, -2, -3, -4]), a = level === 1 ? rng.pick([1, 1, -1]) : rng.pick([1, -1, 2, -0.5, -3]);
    const f = { a, n }, term = fterm(f), even = n % 2 === 0;
    const q = rng.pick(level === 1 ? ['sym', 'def', 'wert', 'mono'] : ['wert', 'wert', 'mono', 'sym', 'def']);
    const base = { key: 'ei' + q + a + '^' + n, plain: term + ': ' + q, data: { f, term }, ab: q === 'wert' || q === 'mono' ? 'II' : 'I' };
    if (q === 'sym') {
      const S = [T('ei.sym.achse'), T('ei.sym.punkt'), T('ei.sym.keine')], right = even ? S[0] : S[1];
      return Object.assign(base, { prompt: T('ei.p.sym', { t: term }), right, wrong: [[even ? S[1] : S[0], 'SYMMETRIE'], [S[2], 'SYMMETRIE']], keepOrder: S,
        h1: T('ei.h1.sym'), h2: T(even ? 'ei.h2.achse' : 'ei.h2.punkt', { n: num(n) }), ok: term + ': ' + right + '.' });
    }
    if (q === 'def') {
      const D = ['D = ℝ', 'D = ℝ \\ {0}', 'D: x ≥ 0'], right = n > 0 ? D[0] : D[1];
      return Object.assign(base, { prompt: T('ei.p.def', { t: term }), right, wrong: [[n > 0 ? D[1] : D[0], 'DEFINITIONSBEREICH'], [D[2], 'DEFINITIONSBEREICH']], keepOrder: D,
        h1: T('ei.h1.def'), h2: T(n > 0 ? 'ei.h2.def' : 'ei.h2.defneg', { t: term }), ok: term + ': ' + right + '.' });
    }
    if (q === 'wert') {
      const right = wertebereich(a, n), order = [W.R, W.R0, W.ge, W.gt, W.le, W.lt];
      const near = { [W.R]: [W.ge, W.R0, W.le], [W.R0]: [W.R, W.gt, W.lt], [W.ge]: [W.gt, W.R, W.le], [W.gt]: [W.ge, W.R0, W.lt], [W.le]: [W.lt, W.ge, W.R], [W.lt]: [W.le, W.gt, W.R0] }[right];
      const half = l => (l === W.ge || l === W.gt ? 1 : l === W.le || l === W.lt ? -1 : 0);
      const code = l => (half(l) === half(right) ? 'NULL_IM_WERTEBEREICH' : half(l) && half(right) ? 'SPIEGELUNG' : 'WERTEBEREICH');
      return Object.assign(base, { prompt: T('ei.p.wert', { t: term }), right, wrong: near.map(l => [l, code(l)]), keepOrder: order,
        h1: T(n > 0 ? 'ei.h1.wert' : 'ei.h1.wertneg'), h2: T('ei.h2.wert', { t: term, r: right }), ok: term + ': ' + right + '.' });
    }
    const pos = rng.chance(0.6), sgn = a * n * (pos ? 1 : (-1) ** (n - 1)) > 0;
    const V = [T('ei.mono.steigt'), T('ei.mono.faellt')], right = sgn ? V[0] : V[1];
    return Object.assign(base, { key: base.key + pos, prompt: T(pos ? 'ei.p.mono.pos' : 'ei.p.mono.neg', { t: term }), right, wrong: [[sgn ? V[1] : V[0], 'MONOTONIE']], keepOrder: V,
      h1: T('ei.h1.mono'), h2: T('ei.h2.mono', { t: term, x: pos ? '2' : M + '2', x2: pos ? '3' : M + '1', y: num(fval(f)(pos ? 2 : -2)), y2: num(fval(f)(pos ? 3 : -1)), r: right }), ok: term + ': ' + right + '.' });
  }
  const eigenschaftenDraw = (task, k) => {
    const d = task.data, out = [termBox(d.term)];
    if (k) out.push(plot({ x: [-3, 3], y: [-4, 4], fns: [{ f: fval(d.f), color: COLORS[0] }], title: d.term }));
    return out;
  };

  /* =====================================================================================================
     3  Verschoben, gestreckt, gespiegelt (Nr. 16, 17)
     ===================================================================================================== */
  function verschiebenTask(level, lp, rng) {
    const n = rng.pick(level === 1 ? [2, 3, 2, -1] : level === 2 ? [2, 3, -1, -2] : [-1, -1, -2]);      // Stufe 3: Hyperbeln mit Asymptoten
    const a = level === 1 ? 1 : rng.pick(n < 0 ? [1, -1, 2, -2] : [-1, 2, -2, 0.5, -0.5]);
    let d = rng.pick([-3, -2, -1, 1, 2, 3]), e = rng.pick(level === 1 && lp === 'F' ? [-2, 0, 2] : [-3, -2, -1, 0, 1, 2, 3]);
    if (Math.abs(d) === Math.abs(e) && rng.chance(0.6)) e = 0;
    const f = { a, n, d, e }, bruch = n < 0, right = fterm(f, bruch);
    const wrong = [[fterm({ a, n, d: -d, e }, bruch), 'VERSCHIEBUNG_X'], [e ? fterm({ a, n, d, e: -e }, bruch) : null, 'VERSCHIEBUNG_Y'],
      [a !== 1 ? fterm({ a: -a, n, d, e }, bruch) : null, 'SPIEGELUNG'], [d !== e ? fterm({ a, n, d: e, e: d }, bruch) : null, 'X_Y_VERTAUSCHT'],
      [fterm({ a, n, d: -d, e: -e }, bruch), 'VERSCHIEBUNG_X'], [Math.abs(a) !== 1 ? fterm({ a: Math.sign(a) / Math.abs(a), n, d, e }, bruch) : null, 'STRECKFAKTOR'],
      [fterm({ a: -a, n, d: -d, e }, bruch), null]];
    const vl = n < 0 ? T('vs.asym', { d: num(d), e: num(e) }) : T(n % 2 ? 'vs.wende' : 'vs.scheitel', { d: num(d), e: num(e) });
    return { key: 'vs' + a + n + d + e, prompt: T(level === 3 ? 'vs.p.asym' : 'vs.p', { b: fterm({ a: 1, n }, bruch) }), plain: right, right, wrong, wide: false, ab: level === 1 ? 'I' : 'II',
      data: { f, base: { a: 1, n }, baseTerm: fterm({ a: 1, n }, bruch) },
      h1: vl + ' ' + T('vs.h1'), h2: T('vs.h2', { r: right, dx: d > 0 ? T('vs.rechts', { d }) : T('vs.links', { d: -d }), dy: e === 0 ? '' : e > 0 ? T('vs.oben', { e }) : T('vs.unten', { e: -e }), s: a === 1 ? '' : a === -1 ? T('vs.spiegel') : a < 0 ? T('vs.spiegelstreck', { a: num(-a) }) : T('vs.streck', { a: num(a) }) }),
      ok: T('vs.ok', { r: right }) };
  }
  const verschiebenDraw = (task, k) => {
    const d = task.data, f = d.f, asym = f.n < 0;
    return [plot({ x: [-5, 5], y: [-5, 5], unit: 26,
      fns: [{ f: fval(d.base), color: '#9e9e9e', dash: true, width: 2 }, { f: fval(f), color: COLORS[0] }],
      vlines: k && asym ? [{ x: f.d }] : [], hlines: k && asym ? [{ y: f.e }] : [],
      points: k && !asym ? [{ x: f.d, y: f.e, color: '#b32635', label: '(' + num(f.d) + ' | ' + num(f.e) + ')' }] : [],
      title: 'grau: ' + d.baseTerm + ', blau: verschobener Graph' })];
  };

  /* =====================================================================================================
     4  Schnittstellen zweier Graphen (Nr. 18)
     ===================================================================================================== */
  function schnittTask(level, lp, rng) {
    // x^m / q = s · x^k mit x^(m−k) = q·s = r^p; k < 0: x ≠ 0, k > 0: zusätzlich x = 0
    const withZero = level === 2 && rng.chance(0.7);
    const [m, k] = withZero ? rng.pick([[3, 1], [5, 1], [4, 1], [4, 2], [5, 2]]) : rng.pick([[2, -2], [3, -1], [2, -1], [1, -2], [1, -1], [4, -1]]);
    const p = m - k, r = p >= 4 ? rng.int(2, 3) : rng.int(2, p === 2 ? 5 : 3), c = r ** p;
    const q = level === 2 ? rng.pick([1, 1, 2, 3].filter(x => c % x === 0)) : 1, s = c / q;
    const left = q === 1 ? 'y = x' + sup(m) : 'y = x' + sup(m) + '/' + q;
    const right2 = 'y = ' + (s === 1 ? '' : num(s)) + (k < 0 ? '' : 'x' + sup(k));
    const rightT = k < 0 ? (s === 1 ? 'y = ' + (k === -1 ? '1/x' : '1/x' + sup(-k)) : 'y = ' + num(s) + 'x' + sup(k)) : right2;
    const even = p % 2 === 0, sol = even ? '±' + r : String(r);
    const L = (z, v) => 'x = ' + (z ? '0 oder x = ' : '') + v;
    const right = L(withZero, sol);
    const wrong = [[withZero ? L(false, sol) : L(true, sol), withZero ? 'NULL_VERLOREN' : 'NULL_ERFUNDEN'], [even ? L(withZero, String(r)) : L(withZero, '±' + r), even ? 'MINUS_LOESUNG_FEHLT' : 'PLUSMINUS_UNGERADE'],
      [L(withZero, (even ? '±' : '') + c), 'WURZEL_VERGESSEN'], [L(withZero, (even ? '±' : '') + (c % p === 0 ? c / p : c + 1)), c % p === 0 ? 'DURCH_EXPONENT' : null], [q > 1 ? L(withZero, (even ? '±' : '') + s) : null, null]];
    const eq = 'x' + sup(p) + ' = ' + c;
    return { key: 'sn' + m + k + r + q, prompt: T('sn.p'), plain: left + ' und ' + rightT, right, wrong, ab: 'II',
      data: { m, k, q, s, left, rightT, r, withZero, ys: r ** m / q },
      h1: T(withZero ? 'sn.h1.null' : 'sn.h1', { m, k: k < 0 ? M + -k : k }), h2: T(withZero ? 'sn.h2.null' : 'sn.h2', { eq, r: right, z: 'x' + sup(k), p: sup(p), c }), ok: T('sn.ok', { r: right }) };
  }
  const schnittDraw = (task, k) => {
    const d = task.data, out = [h('div', { class: 'c12-terms' }, termBox(d.left.replace(/x([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)\/(\d+)/, (z, e, qq) => `\\f{x${e}}{${qq}}`)), termBox(d.rightT))];
    if (k) {
      const Y = Math.max(4, Math.ceil(Math.abs(d.ys) * 1.25)), st = Y > 40 ? 20 : Y > 16 ? 5 : Y > 8 ? 2 : 1;
      out.push(plot({ x: [-4, 4], y: [-Y, Y], unit: 28, uy: 28 * 8 / (2 * Y), step: 1, ystep: st,
        fns: [{ f: x => x ** d.m / d.q, color: COLORS[0] }, { f: x => d.s * x ** d.k, color: COLORS[1] }], title: d.left + ' und ' + d.rightT }));
    }
    return out;
  };

  /* =====================================================================================================
     5  Exponent und Faktor aus zwei Punkten (Nr. 19)
     ===================================================================================================== */
  function bestimmenTask(level, lp, rng) {
    let n, a, x1, fac, x2;
    do {
      n = rng.pick([2, 3, 4]); a = rng.pick(level === 1 ? [1, 2, 3, 0.5] : [1.5, 0.5, 2.5, 0.25, 3, 4]);
      x1 = level === 1 ? rng.pick([1, 2]) : rng.pick([1, 2, 3]); fac = level === 1 ? 2 : rng.pick([2, 3]); x2 = x1 * fac;
    } while (a * x2 ** n > 1000);
    const y1 = a * x1 ** n, y2 = a * x2 ** n, ratio = fac ** n;
    const lab = (nn, aa) => { const r3 = Math.round(aa * 1000) / 1000; return r3 ? 'n = ' + nn + ', a ' + (Math.abs(r3 - aa) > 1e-12 ? '≈' : '=') + ' ' + num(r3) : null; };
    const right = lab(n, a);
    const wrong = [[lab(ratio, y1 / x1 ** ratio), 'VERHAELTNIS_ALS_EXPONENT'], [lab(n, y1 / x1), 'FAKTOR_OHNE_POTENZ'], [lab(n + 1, y1 / x1 ** (n + 1)), 'EXP_FALSCH'], [lab(n - 1, y1 / x1 ** (n - 1)), 'EXP_FALSCH'], [lab(n, y2 / x2), 'FAKTOR_OHNE_POTENZ']];
    const P1 = '(' + num(x1) + ' | ' + num(y1) + ')', P2 = '(' + num(x2) + ' | ' + num(y2) + ')';
    return { key: 'bs' + n + a + x1 + fac, prompt: T('bs.p', { p1: P1, p2: P2 }), plain: 'y = a · xⁿ durch ' + P1 + ' und ' + P2, right, wrong, ab: 'II',
      data: { a, n, x1, x2, y1, y2, P1, P2 },
      h1: T('bs.h1', { fac, x1: num(x1), x2: num(x2) }), h2: T('bs.h2', { y1: num(y1), y2: num(y2), q: num(ratio), fac, n, x1: num(x1), xn: num(x1 ** n), a: num(a) }), ok: T('bs.ok', { r: right }) };
  }
  const bestimmenDraw = (task, k) => {
    const d = task.data, out = [termBox('y = a · x^{n}'), h('div', { class: 'c12-points', text: 'P₁' + d.P1 + '   P₂' + d.P2 })];
    if (k) {
      const Y = Math.ceil(d.y2 * 1.15), st = Y > 400 ? 100 : Y > 100 ? 50 : Y > 40 ? 10 : Y > 16 ? 5 : 1, X = d.x2 + 1;
      out.push(plot({ x: [-0.5, X], y: [-Y / 10, Y], unit: 300 / (X + 0.5), uy: 220 / (Y * 1.1), ystep: st,
        fns: [{ f: x => (x < 0 ? NaN : d.a * x ** d.n), color: COLORS[0] }], points: [{ x: d.x1, y: d.y1, label: 'P₁' }, { x: d.x2, y: d.y2, label: 'P₂' }], title: 'Graph durch P₁ und P₂' }));
    }
    return out;
  };

  /* =====================================================================================================
     6  Wirkung einer Vergrößerung von x (Nr. 20)
     ===================================================================================================== */
  const pct = v => (v > 0 ? '+' : M) + num(Math.abs(Math.round(v * 1000) / 1000)) + ' %';
  function wirkungTask(level, lp, rng) {
    const prozent = level === 2 && rng.chance(0.75);
    if (prozent) {
      const n = rng.pick([2, 2, 3]), p = rng.pick(n === 3 ? [10, 20, 50, 100] : [10, 20, 30, 40, 50, 60]);
      const g = ((1 + p / 100) ** n - 1) * 100, right = pct(g);
      const wrong = [[pct(n * p), 'PROZENT_MAL_EXPONENT'], [pct(p), 'PROZENT_GLEICH'], [pct((p / 100) ** n * 100), 'NUR_ZUWACHS_POTENZIERT'], [p ** n <= 1000 ? pct(p ** n) : null, null], [pct(g + 100), 'FAKTOR_ALS_PROZENT']];
      return { key: 'wkp' + n + p, prompt: T('wk.p.prozent', { t: 'y = a · x' + sup(n), p }), plain: 'y = a·x' + sup(n) + ', x +' + p + ' %', right, wrong, ab: 'II', data: { n, p, term: 'y = a · x^{' + n + '}' },
        h1: T('wk.h1.prozent', { f: num(1 + p / 100), n }), h2: T('wk.h2.prozent', { f: num(1 + p / 100), n, g: num(Math.round((1 + p / 100) ** n * 1e6) / 1e6), r: right }), ok: T('wk.ok', { r: right }) };
    }
    const n = rng.pick(level === 1 ? [2, 3, 2, 3, -1] : [2, 3, -1, -2, 4]), k = rng.pick(level === 1 ? [2, 3] : [2, 3, 0.5]);
    const fac = k ** n;
    const lab = v => (Math.abs(v - 1) < 1e-12 ? null : T('wk.mal', { v: v >= 1 || v <= -1 ? num(v) : '1/' + num(Math.round(1 / v)) }));
    const right = lab(fac);
    const wrong = [[lab(n > 0 ? k * n : 1 / (k * -n)), 'FAKTOR_MAL_EXPONENT'], [lab(k), 'FAKTOR_GLEICH'], [n < 0 ? lab(k ** -n) : null, 'NEG_EXP_UEBERSEHEN'],
      [lab(k ** (n + 1)), null], [k ** (n - 1) !== 1 ? lab(k ** (n - 1)) : null, null], [lab(k ** (n + 2)), null], [lab(k ** (n - 2)), null]];
    const kt = k === 0.5 ? T('wk.halb') : T('wk.k', { k });
    return { key: 'wkf' + n + k, prompt: T('wk.p.faktor', { t: fterm({ a: 1, n }).replace('y = ', 'y = a · '), k: kt }), plain: 'y = a·x' + sup(n) + ', x·' + num(k), right, wrong, data: { n, k, term: n < 0 ? 'y = a · x^{' + M + -n + '}' : 'y = a · x^{' + n + '}' },
      h1: T('wk.h1.faktor', { n }), h2: T('wk.h2.faktor', { k: num(k), n, r: right, v: k === 0.5 ? '(1/2)' + sup(n, true) : k + sup(n, true) }), ok: T('wk.ok', { r: right }) };
  }
  const wirkungDraw = task => [termBox(task.data.term)];

  /* =====================================================================================================
     7  Funktionswert und Stelle im Sachzusammenhang (Nr. 21) – Zahleingabe
     ===================================================================================================== */
  const KONTEXTE = [
    { id: 'fall', f: t => 5 * t * t, inv: s => Math.sqrt(s / 5), xs: [1, 2, 3, 4, 5, 6, 7, 8], term: 's(t) = 5t^{2}', n: 2, c: 5 },
    { id: 'brems', f: v => (v / 10) ** 2, inv: s => 10 * Math.sqrt(s), xs: [20, 30, 40, 50, 60, 70, 80, 90, 100, 120], term: 's(v) = (\\f{v}{10})^{2}', n: 2, c: 1 },
    { id: 'wuerfel', f: a => a ** 3, inv: V => Math.cbrt(V), xs: [2, 3, 4, 5, 6, 7, 8, 9, 10], term: 'V(a) = a^{3}', n: 3, c: 1 },
    { id: 'sicht', f: hh => 3.6 * Math.sqrt(hh), inv: d => (d / 3.6) ** 2, xs: [1, 4, 9, 16, 25, 36, 100], term: 'd(h) = 3,6 · √h', n: 0.5, c: 3.6 }
  ];
  function sachkontextTask(level, lp, rng) {
    const K = rng.pick(KONTEXTE.filter(k => level === 2 || k.id !== 'sicht')), x = rng.pick(K.xs), y = Math.round(K.f(x) * 1000) / 1000;
    const inverse = level === 2 ? rng.chance(0.7) : rng.chance(0.4);
    const sol = inverse ? x : y, ask = inverse ? 'inv' : 'val';
    const v = { x: num(x), y: num(y) };
    const ctx = T('sk.' + K.id + '.ctx'), frage = T('sk.' + K.id + '.' + ask, v);
    return { key: 'sk' + K.id + ask + x, prompt: frage, spoken: ctx + ' ' + frage, data: { K: K.id, term: K.term, ctx, inverse, x, y, val: sol },
      answerType: 'number', solution: sol, comma: !Number.isInteger(sol), maxLen: String(num(sol)).length + 2,
      hints: [{ stage: 1, text: T('sk.' + K.id + '.h1.' + ask, v), action: { help: 1 } }, { stage: 2, text: T('sk.' + K.id + '.h2.' + ask, v), action: { help: 2 } }],
      meta: { ab: inverse ? 'II' : 'I', competence: 'sachkontext' } };
  }
  function sachCode(task, z) {
    const d = task.data, K = KONTEXTE.find(k => k.id === d.K), near = (p, q) => Math.abs(p - q) < 1e-6;
    if (!d.inverse) {
      if (d.K === 'fall' && near(z, 25 * d.x * d.x)) return 'FAKTOR_MITQUADRIERT';
      if (d.K === 'fall' && near(z, 10 * d.x)) return 'QUADRAT_VERDOPPELT';
      if (d.K === 'brems' && near(z, d.x / 5)) return 'QUADRAT_VERDOPPELT';
      if (d.K === 'wuerfel' && near(z, 3 * d.x)) return 'QUADRAT_VERDOPPELT';
      if (d.K === 'sicht' && near(z, 3.6 * d.x)) return 'WURZEL_VERGESSEN';
      return undefined;
    }
    if (d.K === 'fall' && near(z, d.y / 5)) return 'WURZEL_VERGESSEN';
    if (d.K === 'fall' && near(z, d.y / 10)) return 'HALBIERT_STATT_WURZEL';
    if (d.K === 'fall' && near(z, Math.sqrt(d.y))) return 'FAKTOR_VERGESSEN';
    if (d.K === 'brems' && near(z, d.y * 10)) return 'WURZEL_VERGESSEN';
    if (d.K === 'brems' && near(z, Math.sqrt(d.y))) return 'FAKTOR_VERGESSEN';
    if (d.K === 'wuerfel' && near(z, d.y / 3)) return 'HALBIERT_STATT_WURZEL';
    if (d.K === 'sicht' && near(z, d.y / 3.6)) return 'WURZEL_VERGESSEN';
    return undefined;
  }
  const sachkontext = {
    generate: sachkontextTask,
    check(task, ans) { const z = Number(String(LA.unfmt(ans)).replace(',', '.')); return Math.abs(z - task.solution) < 1e-6 ? res(true) : fail(sachCode(task, z)); },
    label: task => T('sk.' + task.data.K + '.lab.' + (task.data.inverse ? 'inv' : 'val'), { x: num(task.data.x), y: num(task.data.y) }),
    praise: task => T('sk.ok', { r: num(task.solution) }),
    render(stage, task) {
      mount(stage); cur.task = task; cur.help = 0;
      cur.draw = k => {
        const d = task.data, K = KONTEXTE.find(q => q.id === d.K), out = [h('p', { class: 'c12-ctx', text: d.ctx }), termBox(d.term)];      // Sachzusammenhang auf der Fläche, die Frage in der Sprechblase
        if (k) {
          const X = Math.max(...K.xs) * 1.05, Y = K.f(X) * 1.05, st = Y > 1000 ? 200 : Y > 400 ? 100 : Y > 100 ? 20 : Y > 40 ? 10 : 5, sx = X > 50 ? 20 : X > 20 ? 5 : 1;
          out.push(plot({ x: [0, X], y: [0, Y], unit: 300 / X, uy: 200 / Y, step: sx, ystep: st, fns: [{ f: z => (z < 0 ? NaN : K.f(z)), color: COLORS[0] }],
            points: k > 1 ? [{ x: d.x, y: d.y, color: COLORS[1], label: '(' + num(d.x) + ' | ' + num(d.y) + ')' }] : [], title: d.term }));
        }
        cur.wrap.replaceChildren(...out);
      };
      cur.draw(0);
    },
    applyHint(hi) { const k = (hi.action || {}).help || 0; if (cur && cur.draw && k > cur.help) { cur.help = k; cur.draw(k); } },
    resultText: resultText('sachkontext')
  };

  const zuordnen = choiceMode('zuordnen', zuordnenTask, zuordnenDraw);
  const eigenschaften = choiceMode('eigenschaften', eigenschaftenTask, eigenschaftenDraw);
  const verschieben = choiceMode('verschieben', verschiebenTask, verschiebenDraw);
  const schnitt = choiceMode('schnitt', schnittTask, schnittDraw);
  const bestimmen = choiceMode('bestimmen', bestimmenTask, bestimmenDraw);
  const wirkung = choiceMode('wirkung', wirkungTask, wirkungDraw);

  LA.app = { modes: { zuordnen, eigenschaften, verschieben, schnitt, bestimmen, wirkung, sachkontext }, fterm, fval, wertebereich, KONTEXTE };
})(typeof globalThis !== 'undefined' ? globalThis : this);
