/* C13 Kopfübung: Funktionen und Potenzen – die Kopfübungen am Anfang der Stunde (Klasse 10).
   Übungsformen: funktion (f(3) bei f(x) = x + 10, 4x, x², 10ˣ …) · umkehren (f(a) = 25 ⇒ a) · zehnerpotenz (Tausend = 10³) ·
   kopfpotenz (2⁵, 10⁶, 0,1³) · mix (zufällig aus den vier – die „Kopfübung des Tages“).
   Alle Antworten sind Zahlen; typische Fehler stehen als Fehlercode im Manifest. */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v) => LA.t(k, v);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = id => sum => (sum.stars === 3 ? T('res.' + id + '.3') : null);
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const sup = n => String(n).split('').map(d => SUP[+d]).join('');
  const M = '−';
  const fmt = n => LA.fmt(Math.round(n * 1e9) / 1e9);                 // Gleitkomma-Reste wegrunden, deutsches Komma
  const num = a => Number(typeof a === 'string' ? LA.unfmt(a).replace(',', '.') : a);
  const same = (a, b) => Math.abs(a - b) < 1e-9;
  const len = v => String(Math.round(v * 1e9) / 1e9).replace('.', ',').length + 1;

  /** Falsche Antworten ohne Zufallstreffer: nie die Lösung selbst, nie negativ, jeder Wert nur einmal (der erste Fehlertyp gilt). */
  const cleanWrong = (list, sol) => list.filter((w, i) => w.v >= 0 && !same(w.v, sol) && list.findIndex(x => same(x.v, w.v)) === i);

  /** Aufgabe mit Zahl als Antwort. wrong: { Wert: Fehlercode } – typische falsche Antworten. */
  function task(type, o) {
    const sol = o.solution, v = Object.assign({ sol: fmt(sol) }, o.vars);
    return {
      key: type + o.key, prompt: T('kf.p.' + type, v), data: Object.assign({ type, term: o.term, def: o.def || '', wrong: cleanWrong(o.wrong || [], sol), step: o.step || '' }, v),
      answerType: 'number', solution: sol, comma: !Number.isInteger(sol), maxLen: len(sol),
      hints: [hint(1, 'kf.h1.' + type, v, { step: true }), hint(2, 'kf.h2.' + type, v, { step: true })],
      meta: { ab: o.ab || 'I', competence: o.comp }
    };
  }
  const wrongList = pairs => pairs.filter(([v]) => Number.isFinite(v)).map(([v, c]) => ({ v: Math.round(v * 1e9) / 1e9, c }));

  /* ---------- 1 Funktionswerte ---------- */
  function funktion(level, lp, rng) {
    const fn = rng.pick(['f', 'g', 'h']), vr = fn === 'g' && rng.chance(0.5) ? 'a' : 'x';
    const kinds = level === 1 ? ['plus', 'mal', 'minus'] : ['plus', 'mal', 'minus', 'quad', 'kub', 'zehn', 'quad', 'zehn'];
    const kind = rng.pick(kinds);
    let a, x, term, val, wrong;
    if (kind === 'plus') { a = rng.int(2, 20); x = rng.pick([2, 3, 5, 8, 20, 50, 0.5]); term = vr + ' + ' + a; val = x + a; wrong = [[x * a, 'OPERATION_VERWECHSELT'], [x - a, 'OPERATION_VERWECHSELT']]; }
    else if (kind === 'mal') { a = rng.int(2, 9); x = rng.pick([2, 3, 5, 7, 10, 0.5, 20]); term = a + vr; val = a * x; wrong = [[a + x, 'OPERATION_VERWECHSELT']]; }
    else if (kind === 'minus') { a = rng.int(2, 9); x = rng.int(a + 1, a + 60); if (x === a) x++; term = vr + ' ' + M + ' ' + a; val = x - a; wrong = [[x + a, 'OPERATION_VERWECHSELT'], [a - x, 'OPERATION_VERWECHSELT']]; }
    else if (kind === 'quad') { x = rng.pick(level === 2 && lp !== 'F' ? [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0.5, 1.5] : [3, 4, 5, 6, 10]); term = vr + '²'; val = x * x; wrong = [[2 * x, 'QUADRAT_VERDOPPELT']]; }
    else if (kind === 'kub') { x = rng.pick([2, 3, 4, 5, 10]); term = vr + '³'; val = x ** 3; wrong = [[3 * x, 'KUBIK_DREIFACH'], [x * x, 'EXPONENT_FALSCH']]; }
    else { x = rng.int(2, 6); term = '10' + vr.replace('x', 'ˣ').replace('a', 'ᵃ'); val = 10 ** x; wrong = [[10 * x, 'BASIS_MAL_EXPONENT'], [10 ** (x - 1), 'EXPONENT_FALSCH'], [10 ** (x + 1), 'EXPONENT_FALSCH']]; }
    const def = fn + '(' + vr + ') = ' + term, call = fn + '(' + fmt(x) + ')';
    const sub = kind === 'quad' ? fmt(x) + ' · ' + fmt(x) : kind === 'kub' ? fmt(x) + ' · ' + fmt(x) + ' · ' + fmt(x)
      : kind === 'zehn' ? Array(x).fill('10').join(' · ') : kind === 'mal' ? a + ' · ' + fmt(x) : fmt(x) + (kind === 'plus' ? ' + ' : ' ' + M + ' ') + a;
    return task('funktion', { key: def + x, term: call + ' = ?', def, solution: val, wrong: wrongList(wrong), comp: 'funktionswert',
      step: call + ' = ' + sub, vars: { def, call, sub, v: fmt(val), x: fmt(x) } });
  }

  /* ---------- 2 Umkehraufgaben ---------- */
  function umkehren(level, lp, rng) {
    const fn = rng.pick(['f', 'g', 'h']), vr = 'a';
    const kind = rng.pick(level === 1 ? ['plus', 'mal', 'minus'] : ['plus', 'mal', 'minus', 'quad', 'kub', 'zehn', 'zwei']);
    let c, aa, term, y, wrong, umk;
    if (kind === 'plus') { c = rng.int(2, 20); aa = rng.int(3, 40); term = vr + ' + ' + c; y = aa + c; wrong = [[y + c, 'UMKEHR_FALSCH']]; umk = y + ' ' + M + ' ' + c; }
    else if (kind === 'mal') { c = rng.int(2, 9); aa = rng.int(2, 12); term = c + vr; y = c * aa; wrong = [[y * c, 'UMKEHR_FALSCH']]; umk = y + ' : ' + c; }
    else if (kind === 'minus') { c = rng.int(2, 9); aa = rng.int(c + 1, c + 30); term = vr + ' ' + M + ' ' + c; y = aa - c; wrong = [[y - c, 'UMKEHR_FALSCH']]; umk = y + ' + ' + c; }
    else if (kind === 'quad') { aa = rng.int(2, 12); term = vr + '²'; y = aa * aa; wrong = [[y / 2, 'QUADRAT_VERDOPPELT']]; umk = '√' + y; }
    else if (kind === 'kub') { aa = rng.pick([2, 3, 4, 5, 10]); term = vr + '³'; y = aa ** 3; wrong = [[y / 3, 'KUBIK_DREIFACH']]; umk = '∛' + y; }
    else if (kind === 'zehn') { aa = rng.int(2, 6); term = '10ᵃ'; y = 10 ** aa; wrong = [[y / 10, 'NULLEN_FALSCH'], [y, 'ZAHL_STATT_EXPONENT']]; umk = 'Nullen von ' + fmt(y); }
    else { aa = rng.int(2, 7); term = '2ᵃ'; y = 2 ** aa; wrong = [[y / 2, 'EXPONENT_FALSCH'], [y, 'ZAHL_STATT_EXPONENT']]; umk = '2 · 2 · … = ' + fmt(y); }
    const def = fn + '(' + vr + ') = ' + term, call = fn + '(' + vr + ') = ' + fmt(y) + (kind === 'quad' ? ' (a > 0)' : '');
    const nonInt = wrong.filter(([v]) => Number.isInteger(v));
    return task('umkehren', { key: def + y, term: call + ' ⇒ ' + vr + ' = ?', def, solution: aa, wrong: wrongList(nonInt.length ? nonInt : wrong), comp: 'funktionswert',
      step: umk, vars: { def, call, y: fmt(y), umk, a: fmt(aa) } });
  }

  /* ---------- 3 Zehnerpotenzen ---------- */
  const WORT = { 2: 'Hundert', 3: 'Tausend', 4: 'Zehntausend', 5: 'Hunderttausend', 6: 'Million', 7: 'Zehn Millionen', 8: 'Hundert Millionen', 9: 'Milliarde', 12: 'Billion', 15: 'Billiarde' };
  function zehnerpotenz(level, lp, rng) {
    const pool = level === 1 ? [2, 3, 6, 9] : [4, 5, 6, 7, 8, 9, 12, 15];
    const e = rng.pick(pool), zahl = level === 2 && rng.chance(0.5);
    const spaced = (function () { const z = '1' + '0'.repeat(e); return z.replace(/\B(?=(\d{3})+(?!\d))/g, ' '); })();
    const given = zahl ? spaced : WORT[e];
    return task('zehnerpotenz', { key: String(e) + (zahl ? 'z' : 'w'), term: given + ' = 10^?', solution: e, comp: 'potenz_kopf',
      wrong: wrongList([[e + 1, 'NULLEN_FALSCH'], [e - 1, 'NULLEN_FALSCH'], [10 ** e, 'ZAHL_STATT_EXPONENT']].filter(([v]) => v <= 99)),
      step: given + ' = 1 mit ' + e + ' Nullen', vars: { given, e, nullen: e, wort: WORT[e], pot: '10' + sup(e) } });
  }

  /* ---------- 4 Potenzen im Kopf ---------- */
  function kopfpotenz(level, lp, rng) {
    let b, k;
    if (level === 1) { [b, k] = rng.pick([[2, 3], [2, 4], [2, 5], [2, 6], [3, 2], [3, 3], [5, 2], [5, 3], [10, 2], [10, 3], [10, 4], [10, 6], [4, 2], [4, 3]]); }
    else { [b, k] = rng.pick([[2, 7], [2, 8], [2, 10], [6, 3], [7, 2], [3, 4], [5, 4], [0.1, 2], [0.1, 3], [0.5, 2], [0.5, 3], [1.5, 2], [10, 5], [4, 4]]); }
    const val = b ** k, bs = fmt(b), pot = bs + sup(k), prod = Array(k).fill(bs).join(' · ');
    const dec = !Number.isInteger(b);
    const wrong = [[b * k, 'BASIS_MAL_EXPONENT'], [b ** (k - 1), 'EXPONENT_FALSCH'], [b ** (k + 1), 'EXPONENT_FALSCH']];
    if (dec) wrong.push([val * 10, 'KOMMA_FALSCH'], [val / 10, 'KOMMA_FALSCH']);
    return task('kopfpotenz', { key: pot, term: pot + ' = ?', solution: val, comp: 'potenz_kopf', wrong: wrongList(wrong),
      step: pot + ' = ' + prod, vars: { pot, prod, k, b: bs } });
  }

  /* ---------- 5 Gemischt ---------- */
  const mix = {
    generate(level, lp, rng) { return rng.pick([funktion, umkehren, zehnerpotenz, kopfpotenz, funktion])(level, lp, rng); }
  };

  /* ---------- Darstellung und Prüfung (alle Aufgaben gleich) ---------- */
  let cur = null;
  function render(stage, task) {
    const d = task.data;
    const wrap = h('div', { class: 'kf-mat' });
    cur = { wrap, d, step: h('div', { class: 'kf-step', hidden: true }) };
    wrap.append(...[d.def ? h('div', { class: 'kf-def', text: d.def }) : null, h('div', { class: 'kf-term', text: d.term }), cur.step].filter(Boolean));
    stage.append(wrap);
  }
  const common = {
    check(task, ans) {
      const x = num(ans);
      if (same(x, task.solution)) return res(true);
      const hit = task.data.wrong.find(w => same(w.v, x));
      return res(false, hit && hit.c, { tip: T('kf.tip.' + (hit ? hit.c : 'ALLGEMEIN'), task.data) });
    },
    label: task => task.data.term,
    praise: task => T('kf.ok', { term: task.data.type === 'zehnerpotenz' ? task.data.given + ' = ' + task.data.pot : task.data.term.replace('?', task.data.sol) }),
    render,
    applyHint(hi) { if ((hi.action || {}).step && cur) { cur.step.textContent = cur.d.step; cur.step.hidden = false; } }
  };
  const mode = (gen, id) => Object.assign({ generate: gen.generate || gen, resultText: resultText(id) }, common);

  LA.app = { modes: { funktion: mode(funktion, 'funktion'), umkehren: mode(umkehren, 'umkehren'), zehnerpotenz: mode(zehnerpotenz, 'zehnerpotenz'),
    kopfpotenz: mode(kopfpotenz, 'kopfpotenz'), mix: mode(mix, 'mix') }, funktion, umkehren, zehnerpotenz, kopfpotenz, sup };
})(typeof globalThis !== 'undefined' ? globalThis : this);
