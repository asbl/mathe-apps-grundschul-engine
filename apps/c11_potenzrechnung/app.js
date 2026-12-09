/* C11 Potenzen, Wurzeln und Potenzgleichungen – Formate aus dem Selbstdiagnosebogen Klasse 10 (Nr. 3–12).
   Übungsformen: regeln (Potenzregeln) · negativ (Exponent null und negativ, Minuszeichen) · vereinfachen (Terme ohne
   negative Exponenten) · zehner (wissenschaftliche Schreibweise) · wurzel (rationale Exponenten, Wurzelgesetze) ·
   gleichung (Potenzgleichungen, Wurzel oder Lösungen).
   Jede Aufgabe ist eine Auswahl: Die falschen Antworten sind die typischen Fehler, so meldet die Wahl den Fehlertyp. */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v) => LA.t(k, v);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode) => (ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }));
  /** Fehlschlag mit kurzer, konkreter Rückmeldung schon beim ersten Mal (check.tip), sofern der Fehlertyp erkannt ist */
  const fail = code => (code ? { ok: false, errorCode: code, tip: T('c11.tip.' + code) } : { ok: false });
  const resultText = id => sum => (sum.stars === 3 ? T('res.' + id + '.3') : null);

  /* ---------- Zahlen und Schreibweisen ---------- */
  const M = '−';
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  /** Hochzahl als Unicode: 3 → ³, −2 → ⁻², 1 → '' (nur mit force) */
  const sup = (n, force) => (n === 1 && !force ? '' : (n < 0 ? '⁻' : '') + String(Math.abs(n)).split('').map(d => SUP[+d]).join(''));
  const num = n => LA.fmt(n);
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  /** Bruch gekürzt als Text: 1/25, −4/3, 7 */
  const frac = (p, q) => { if (q < 0) { p = -p; q = -q; } const d = gcd(p, q); p /= d; q /= d; return q === 1 ? num(p) : (p < 0 ? M : '') + Math.abs(p) + '/' + q; };
  /** Wurzelzeichen mit Index: √, ∛, ∜, ⁵√ */
  const rootSign = n => (n === 2 ? '√' : n === 3 ? '∛' : n === 4 ? '∜' : sup(n, true) + '√');
  /** Potenz einer Basis als Text: Basis mit Klammer, wenn negativ oder Bruch */
  const pw = (b, e) => b + sup(e, true);
  /** Monom c·v^e ohne negative Exponenten: 8x⁴, 8/x², 8 */
  function mono(c, e, v) {
    v = v || 'x';
    if (e === 0) return num(c);
    const cs = c === 1 ? '' : num(c);
    if (e > 0) return cs + v + sup(e);
    return num(c) + '/' + v + sup(-e);
  }
  /** Produkt aus x und y ohne negative Exponenten: y³/x⁹, x²y, 1/(x²y³) */
  function mono2(ex, ey) {
    const part = (v, e) => (e === 0 ? '' : v + sup(Math.abs(e)));
    const top = (ex > 0 ? part('x', ex) : '') + (ey > 0 ? part('y', ey) : ''), bot = (ex < 0 ? part('x', ex) : '') + (ey < 0 ? part('y', ey) : '');
    if (!bot) return top || '1';
    return (top || '1') + '/' + (ex < 0 && ey < 0 ? '(' + bot + ')' : bot);
  }

  /* ---------- Darstellung: kleiner Formelsatz ----------
     „^{…}“ hochgestellt, „\f{a}{b}“ Bruch, „\r{n}{x}“ Wurzel mit Index (n leer: Quadratwurzel). */
  function parse(s, i, inner) {
    const out = []; let buf = '';
    const flush = () => { if (buf) { out.push(document.createTextNode(buf.replace(/ /g, '\u00A0'))); buf = ''; } };      // geschützt: Flex-Satz würde Randleerzeichen schlucken
    while (i < s.length) {
      const c = s[i];
      if (c === '}' && inner) { flush(); return [out, i + 1]; }
      if (c === '^' && s[i + 1] === '{') { flush(); const [k, j] = parse(s, i + 2, true); out.push(h('sup', { class: 'mt-sup' }, k)); i = j; continue; }
      if (c === '\\' && (s[i + 1] === 'f' || s[i + 1] === 'r') && s[i + 2] === '{') {
        flush();
        const kind = s[i + 1];
        const [a, j] = parse(s, i + 3, true), [b, k] = parse(s, j + 1, true);
        out.push(kind === 'f'
          ? h('span', { class: 'mt-frac' }, h('span', { class: 'mt-num' }, a), h('span', { class: 'mt-den' }, b))
          : h('span', { class: 'mt-root' }, h('sup', { class: 'mt-idx' }, a), h('span', { class: 'mt-rad', text: '√' }), h('span', { class: 'mt-under' }, b)));
        i = k; continue;
      }
      buf += c; i++;
    }
    flush();
    return [out, i];
  }
  const mt = src => h('span', { class: 'mt' }, parse(String(src), 0, false)[0]);

  let cur = null;
  function mount(stage) { const wrap = h('div', { class: 'c11-mat' }); stage.append(wrap); cur = { wrap }; return cur; }

  /* ---------- Auswahlaufgabe: richtige Antwort und typische Fehler ----------
     s = { key, prompt, show (Formelsatz), plain (Text fürs Protokoll), right, wrong: [[Text, Fehlercode|null], …], h1, h2, ok, rule } */
  function choiceTask(s, lp, rng, meta) {
    const seen = new Set([s.right]), wrong = [];
    for (const [label, code] of s.wrong) { if (label == null || seen.has(label)) continue; seen.add(label); wrong.push([label, code || null]); }
    const picked = wrong.slice(0, lp === 'F' ? 2 : 3);
    const all = rng.shuffle([[s.right, null], ...picked]);
    const codes = {}; for (const [l, c] of picked) if (c) codes[l] = c;
    return { key: s.key, prompt: s.prompt, data: { show: s.show, plain: s.plain, codes, ok: s.ok, rule: s.rule || null, wrongs: picked.map(x => x[0]) },
      answerType: 'choice', choices: all.map(([l]) => ({ value: l, label: l })), solution: s.right,
      hints: [{ stage: 1, text: s.h1, action: { rule: true } }, { stage: 2, text: s.h2, action: { rule: true } }], meta };
  }
  function choiceMode(id, gen) {
    return {
      generate(level, lp, rng) { const s = gen(level, lp, rng); return choiceTask(s, lp, rng, { ab: s.ab || 'I', competence: s.comp || id }); },
      check(task, ans) { return ans === task.solution ? res(true) : fail(task.data.codes[ans]); },
      label: task => task.data.plain,
      praise: task => T('c11.ok', { ok: task.data.ok }),
      render(stage, task) {
        mount(stage);
        cur.wrap.append(h('div', { class: 'c11-term' }, mt(task.data.show)));
        cur.rule = h('div', { class: 'c11-rule', hidden: true }, task.data.rule ? mt(task.data.rule) : null);
        cur.wrap.append(cur.rule);
      },
      applyHint(hi) { if ((hi.action || {}).rule && cur && cur.rule && cur.rule.childNodes.length) cur.rule.hidden = false; },
      resultText: resultText(id)
    };
  }

  /* =====================================================================================================
     1  Potenzregeln (Nr. 3, 4): als eine Potenz schreiben, zusammenfassen
     ===================================================================================================== */
  function regelnTask(level, lp, rng) {
    const types = level === 1 ? ['prod', 'quot', 'pp', 'same'] : ['prod', 'quot', 'pp', 'sum', 'sum', 'coef'];
    const type = rng.pick(types);
    const v = level === 1 ? String(rng.int(2, lp === 'F' ? 5 : 9)) : rng.pick(['a', 'x', 'b', 'y']);
    const a = Number(v), isNum = level === 1;
    const prompt = T(type === 'sum' || type === 'coef' ? 'rg.p.zus' : 'rg.p.pot');
    if (type === 'prod') {
      const m = rng.int(2, 7), n = m === 2 ? rng.int(3, 6) : rng.int(2, 6);
      return { key: 'rgp' + v + m + n, prompt, show: `${v}^{${m}} · ${v}^{${n}}`, plain: pw(v, m) + ' · ' + pw(v, n), right: pw(v, m + n),
        wrong: [[pw(v, m * n), 'EXP_MULTIPLIZIERT'], [isNum ? pw(a * a, m + n) : null, 'BASEN_MULTIPLIZIERT'], [pw(v, m * n + 1), null], [isNum ? pw(2 * a, m + n) : null, 'BASEN_ADDIERT'], [pw(v, m + n - 1), null]],
        h1: T('rg.h1.prod'), h2: T('rg.h2', { t: pw(v, m) + ' · ' + pw(v, n), r: pw(v, m + n), w: `${m} + ${n} = ${m + n}` }), ok: pw(v, m) + ' · ' + pw(v, n) + ' = ' + pw(v, m + n), rule: 'a^{m} · a^{n} = a^{m+n}' };
    }
    if (type === 'quot') {
      let n = rng.int(2, 4), m = n * rng.int(2, 4);
      if (rng.chance(0.4)) m = rng.int(n + 2, 11);
      const show = isNum ? `${v}^{${m}} : ${v}^{${n}}` : `\\f{${v}^{${m}}}{${v}^{${n}}}`;
      return { key: 'rgq' + v + m + n, prompt, show, plain: pw(v, m) + ' : ' + pw(v, n), right: pw(v, m - n),
        wrong: [[m % n === 0 ? pw(v, m / n) : null, 'EXP_DIVIDIERT'], [pw(v, m + n), 'REGEL_VERWECHSELT'], [isNum ? pw(1, m - n) : null, 'BASEN_MULTIPLIZIERT'], [pw(v, m * n), 'REGEL_VERWECHSELT'], [pw(v, m - n + 1), null]],
        h1: T('rg.h1.quot'), h2: T('rg.h2', { t: pw(v, m) + ' : ' + pw(v, n), r: pw(v, m - n), w: `${m} − ${n} = ${m - n}` }), ok: pw(v, m) + ' : ' + pw(v, n) + ' = ' + pw(v, m - n), rule: 'a^{m} : a^{n} = a^{m−n}' };
    }
    if (type === 'pp') {
      const m = rng.int(2, 5); let n = rng.int(2, 5); if (n === m && m === 2) n = 3;
      return { key: 'rgpp' + v + m + n, prompt, show: `(${v}^{${m}})^{${n}}`, plain: '(' + pw(v, m) + ')' + sup(n), right: pw(v, m * n),
        wrong: [[pw(v, m + n), 'EXP_ADDIERT'], [(isNum ? n + ' · ' : n) + pw(v, m), 'POTENZ_ALS_FAKTOR'], [pw(v, m * n + m), null], [pw(v, m ** n), null]],
        h1: T('rg.h1.pp'), h2: T('rg.h2', { t: '(' + pw(v, m) + ')' + sup(n), r: pw(v, m * n), w: `${m} · ${n} = ${m * n}` }), ok: '(' + pw(v, m) + ')' + sup(n) + ' = ' + pw(v, m * n), rule: '(a^{m})^{n} = a^{m·n}' };
    }
    if (type === 'same') {
      const n = rng.int(2, 6), div = rng.chance(0.35);
      let x, y;
      if (div) { y = rng.int(2, 3); x = y * rng.int(2, 3); } else [x, y] = rng.pick([[2, 5], [5, 2], [4, 25], [2, 3], [2, 4], [4, 5], [20, 5], [3, 4]]);
      const r = div ? x / y : x * y, op = div ? ' : ' : ' · ', t = pw(x, n) + op + pw(y, n);
      return { key: 'rgs' + x + op + y + n, prompt, show: `${x}^{${n}}${op}${y}^{${n}}`, plain: t, right: pw(r, n),
        wrong: [[div ? '1' : pw(r, 2 * n), div ? 'REGEL_VERWECHSELT' : 'EXP_ADDIERT'], [pw(div ? x - y : x + y, n), 'BASEN_ADDIERT'], [pw(r, n * n), null], [pw(div ? x - y : x + y, 2 * n), 'BASEN_ADDIERT'], [pw(r, n + 1), null], [pw(x, n), null]],
        h1: T(div ? 'rg.h1.samediv' : 'rg.h1.same'), h2: T('rg.h2same', { t, r: pw(r, n), x, y, z: r, op: op.trim(), n: sup(n, true) }), ok: t + ' = ' + pw(r, n), rule: div ? 'a^{n} : b^{n} = (a : b)^{n}' : 'a^{n} · b^{n} = (a · b)^{n}' };
    }
    if (type === 'sum') {
      const k = rng.int(2, 6), c = rng.chance(0.7) ? 2 : 3, t = Array.from({ length: c }, () => pw(v, k)).join(' + ');
      return { key: 'rgsum' + v + k + c, prompt, show: Array.from({ length: c }, () => `${v}^{${k}}`).join(' + '), plain: t, right: c + pw(v, k),
        wrong: [[pw(v, c * k), 'SUMME_ALS_PRODUKT'], [c + pw(v, c * k), 'SUMME_ALS_PRODUKT'], [pw(v, k ** c), 'SUMME_ALS_PRODUKT'], ['(' + c + v + ')' + sup(k), 'FAKTOR_IN_POTENZ']],
        h1: T('rg.h1.sum'), h2: T('rg.h2sum', { t, r: c + pw(v, k), c, p: pw(v, k) }), ok: t + ' = ' + c + pw(v, k), rule: 'a^{n} + a^{n} = 2 · a^{n}' };
    }
    const c = rng.int(2, 5), d = c === 2 ? rng.int(3, 5) : rng.int(2, 5), m = rng.int(2, 5), n = m === 2 ? rng.int(3, 4) : rng.int(2, 4), t = c + pw(v, m) + ' · ' + d + pw(v, n);
    return { key: 'rgc' + v + c + d + m + n, prompt, show: `${c}${v}^{${m}} · ${d}${v}^{${n}}`, plain: t, right: (c * d) + pw(v, m + n),
      wrong: [[(c + d) + pw(v, m + n), 'FAKTOREN_ADDIERT'], [(c * d) + pw(v, m * n), 'EXP_MULTIPLIZIERT'], [pw(v, m + n), 'FAKTOR_VERGESSEN'], [(c + d) + pw(v, m * n), 'EXP_MULTIPLIZIERT'], [(c * d) + pw(v, m + n + 1), null]],
      h1: T('rg.h1.coef'), h2: T('rg.h2coef', { t, r: (c * d) + pw(v, m + n), cd: `${c} · ${d} = ${c * d}`, w: `${m} + ${n} = ${m + n}` }), ok: t + ' = ' + (c * d) + pw(v, m + n), rule: 'a^{m} · a^{n} = a^{m+n}', ab: 'II' };
  }

  /* =====================================================================================================
     2  Exponent null und negativ, Minuszeichen (Nr. 5, 6): Wert als Bruch oder ganze Zahl
     ===================================================================================================== */
  function negativTask(level, lp, rng) {
    const type = rng.pick(level === 1 ? ['neg', 'neg', 'null', 'minus', 'minus'] : ['bruch', 'bruch', 'negneg', 'negneg', 'neg', 'minus']);
    const prompt = T('ng.p');
    if (type === 'neg') {
      const a = rng.pick(lp === 'F' ? [2, 3, 4, 5, 10] : [2, 3, 4, 5, 6, 10]), n = a === 10 ? rng.int(1, 4) : rng.int(1, a <= 3 ? 4 : a <= 5 ? 3 : 2), v = a ** n, t = pw(a, -n);
      return { key: 'ngn' + a + n, prompt, show: `${a}^{${M}${n}}`, plain: t, right: frac(1, v),
        wrong: [[num(-v), 'NEG_EXP_ALS_MINUS'], [frac(-1, v), 'NEG_EXP_ALS_MINUS'], [num(-a * n), 'BASIS_MAL_EXPONENT'], [frac(1, a * n), 'BASIS_MAL_EXPONENT'], [num(v), 'KEHRWERT_FEHLT']],
        h1: T('ng.h1.neg'), h2: T('ng.h2.neg', { t, p: pw(a, n), v: num(v), r: frac(1, v) }), ok: t + ' = ' + frac(1, v), rule: 'a^{−n} = \\f{1}{a^{n}}' };
    }
    if (type === 'null') {
      const kind = rng.int(0, 2), a = rng.int(2, 9), p = rng.int(1, 4); let q = p + rng.int(1, 3); while (gcd(p, q) !== 1) q++;
      const show = kind === 0 ? `${a}^{0}` : kind === 1 ? `(${M}${a})^{0}` : `(\\f{${p}}{${q}})^{0}`, plain = kind === 0 ? pw(a, 0) : kind === 1 ? '(' + M + a + ')⁰' : '(' + p + '/' + q + ')⁰';
      return { key: 'ng0' + kind + a + p + q, prompt, show, plain, right: '1',
        wrong: [['0', 'NULL_EXPONENT'], [kind === 0 ? num(a) : kind === 1 ? num(-a) : frac(p, q), 'NULL_EXPONENT'], [kind === 1 ? num(-1) : null, 'NULL_EXPONENT'], [kind === 0 ? frac(1, a) : kind === 2 ? frac(q, p) : null, null], [num(-1), null]],
        h1: T('ng.h1.null'), h2: T('ng.h2.null', { t: plain }), ok: plain + ' = 1', rule: 'a^{0} = 1 \u2003 (a ≠ 0)' };
    }
    if (type === 'minus') {
      const a = rng.int(2, lp === 'F' ? 4 : 5), k = rng.int(2, a <= 3 ? 4 : 3), v = a ** k, kind = rng.pick(['ohne', 'gerade', 'ungerade']);
      let kk = k;
      if (kind === 'gerade' && kk % 2) kk = kk === 3 ? 2 : kk + 1; if (kind === 'ungerade' && kk % 2 === 0) kk = kk === 2 ? 3 : kk - 1;
      if (kind === 'ohne' && rng.chance(0.75) && kk % 2) kk = kk === 3 ? 2 : 4;
      const val = a ** kk, show = kind === 'ohne' ? `${M}${a}^{${kk}}` : `(${M}${a})^{${kk}}`, plain = kind === 'ohne' ? M + pw(a, kk) : '(' + M + a + ')' + sup(kk, true);
      const right = kind === 'ohne' ? num(-val) : kind === 'gerade' ? num(val) : num(-val);
      return { key: 'ngm' + kind + a + kk, prompt, show, plain, right,
        wrong: [[kind === 'ohne' ? num(val) : null, kk % 2 === 0 ? 'MINUS_ZUR_BASIS' : null], [kind === 'gerade' ? num(-val) : null, 'MINUS_VOR_POTENZ'], [kind === 'ungerade' ? num(val) : null, 'VORZEICHEN_UNGERADE'],
          [num(-a * kk), 'BASIS_MAL_EXPONENT'], [num(a * kk), 'BASIS_MAL_EXPONENT'], [right.startsWith(M) ? num(val) : num(-val), null], [num((right.startsWith(M) ? -1 : 1) * a ** (kk + 1)), 'EXP_FALSCH'], [num((right.startsWith(M) ? 1 : -1) * a ** (kk + 1)), null]],
        h1: T(kind === 'ohne' ? 'ng.h1.ohne' : 'ng.h1.klammer'), h2: T('ng.h2.minus', { t: plain, w: kind === 'ohne' ? M + '(' + Array(kk).fill(a).join(' · ') + ')' : Array(kk).fill('(' + M + a + ')').join(' · '), r: right }),
        ok: plain + ' = ' + right, rule: '(−3)^{2} = 9 \u2003 −3^{2} = −9' };
    }
    if (type === 'bruch') {
      const p = rng.int(1, 4), q = rng.int(p + 1, 7); const n = rng.chance(0.6) ? 1 : 2;
      if (gcd(p, q) !== 1) return negativTask(level, lp, rng);
      const t = '(' + p + '/' + q + ')' + sup(-n, true), right = frac(q ** n, p ** n);
      return { key: 'ngb' + p + q + n, prompt, show: `(\\f{${p}}{${q}})^{${M}${n}}`, plain: t, right,
        wrong: [[frac(p ** n, q ** n), 'KEHRWERT_FEHLT'], [frac(-(q ** n), p ** n), 'NEG_EXP_ALS_MINUS'], [frac(-(p ** n), q ** n), 'NEG_EXP_ALS_MINUS'], [n === 2 ? frac(q, p) : frac(q * q, p * p), 'EXP_FALSCH']],
        h1: T('ng.h1.bruch'), h2: T('ng.h2.bruch', { t, k: n === 1 ? frac(q, p) : (p === 1 ? q : '(' + q + '/' + p + ')') + sup(n, true), r: right }), ok: t + ' = ' + right, rule: '(\\f{a}{b})^{−n} = (\\f{b}{a})^{n}', ab: 'II' };
    }
    // (−a)^(−n)
    const a = rng.int(2, 5), n = rng.int(1, a <= 3 ? 3 : 2), v = a ** n, s = n % 2 ? -1 : 1, t = '(' + M + a + ')' + sup(-n, true), right = frac(s, v);
    return { key: 'ngnn' + a + n, prompt, show: `(${M}${a})^{${M}${n}}`, plain: t, right,
      wrong: [[frac(-s, v), 'VORZEICHEN_UNGERADE'], [num(s * v), 'KEHRWERT_FEHLT'], [num(-s * v), 'NEG_EXP_ALS_MINUS'], [frac(s, a * n), 'BASIS_MAL_EXPONENT']],
      h1: T('ng.h1.negneg'), h2: T('ng.h2.negneg', { t, p: '(' + M + a + ')' + sup(n, true), v: num(s * v), r: right }), ok: t + ' = ' + right, rule: 'a^{−n} = \\f{1}{a^{n}}', ab: 'II' };
  }

  /* =====================================================================================================
     3  Terme vereinfachen (Nr. 7): ohne negative Exponenten schreiben
     ===================================================================================================== */
  function vereinfachenTask(level, lp, rng) {
    const prompt = T(level === 1 ? 'vf.p' : 'vf.p2');
    const type = rng.pick(level === 1 ? ['klammer', 'klammer', 'produkt'] : ['zwei', 'zwei', 'bruch', 'klammer']);
    if (type === 'klammer') {
      const c = rng.int(2, 3), m = rng.int(1, 3), k = rng.int(2, 3); let n = rng.int(1, 9); if (m * k - n === 0) n++;
      const e = m * k - n, ck = c ** k, t = '(' + c + 'x' + sup(m) + ')' + sup(k) + ' · x' + sup(-n);
      return { key: 'vfk' + c + m + k + n, prompt, show: `(${c}x${m > 1 ? `^{${m}}` : ''})^{${k}} · x^{${M}${n}}`, plain: t, right: mono(ck, e),
        wrong: [[mono(c, e), 'FAKTOR_NICHT_POTENZIERT'], [mono(ck, m + k - n), 'EXP_ADDIERT'], [mono(ck, -e), 'NEG_EXP_FALSCH'], [mono(c * k, e), 'BASIS_MAL_EXPONENT'], [mono(ck, e + 1), null], [mono(ck, e - 1), null]],
        h1: T('vf.h1.klammer'), h2: T('vf.h2.klammer', { t, ck: `${c}${sup(k, true)} = ${ck}`, w: `${m} · ${k} − ${n} = ${e < 0 ? M + -e : e}`, r: mono(ck, e) }), ok: t + ' = ' + mono(ck, e), rule: '(c · x^{m})^{k} = c^{k} · x^{m·k} \u2003 x^{−n} = \\f{1}{x^{n}}' };
    }
    if (type === 'produkt') {
      const c = rng.int(2, 6), d = rng.int(2, 5), m = rng.int(1, 4); let n = rng.int(2, 8); if (m === n) n++;
      const e = m - n, t = c + 'x' + sup(m) + ' · ' + d + 'x' + sup(-n);
      return { key: 'vfp' + c + d + m + n, prompt, show: `${c}x${m > 1 ? `^{${m}}` : ''} · ${d}x^{${M}${n}}`, plain: t, right: mono(c * d, e),
        wrong: [[mono(c + d, e), 'FAKTOREN_ADDIERT'], [mono(c * d, -e), 'NEG_EXP_FALSCH'], [mono(c * d, -m * n), 'EXP_MULTIPLIZIERT'], [mono(c * d, m + n), 'NEG_EXP_FALSCH'], [mono(c * d, e - 1), null]],
        h1: T('vf.h1.produkt'), h2: T('vf.h2.produkt', { t, cd: `${c} · ${d} = ${c * d}`, w: `${m} + (${M}${n}) = ${e < 0 ? M + -e : e}`, r: mono(c * d, e) }), ok: t + ' = ' + mono(c * d, e), rule: 'x^{m} · x^{n} = x^{m+n} \u2003 x^{−n} = \\f{1}{x^{n}}' };
    }
    if (type === 'bruch') {
      const c = rng.int(2, 9), m = rng.int(1, 4), n = rng.int(1, 4), t = c + 'x' + sup(m) + ' / x' + sup(-n);
      return { key: 'vfb' + c + m + n, prompt, show: `\\f{${c}x${m > 1 ? `^{${m}}` : ''}}{x^{${M}${n}}}`, plain: t, right: mono(c, m + n),
        wrong: [[mono(c, m - n === 0 ? -1 : m - n), 'NEG_EXP_FALSCH'], [mono(c, -(m + n)), 'NEG_EXP_FALSCH'], [mono(c, -m * n), 'EXP_MULTIPLIZIERT'], [mono(1, m + n), 'FAKTOR_VERGESSEN'], [mono(c, m + n + 1), null]],
        h1: T('vf.h1.bruch'), h2: T('vf.h2.bruch', { t, w: `${m} − (${M}${n}) = ${m + n}`, r: mono(c, m + n) }), ok: t + ' = ' + mono(c, m + n), rule: '\\f{1}{x^{−n}} = x^{n}', ab: 'II' };
    }
    // (x^m · y^(−n))^(−k)
    const m = rng.int(1, 3), n = rng.int(1, 3), k = rng.int(2, 3), t = '(x' + sup(m) + 'y' + sup(-n) + ')' + sup(-k);
    return { key: 'vfz' + m + n + k, prompt, show: `(x${m > 1 ? `^{${m}}` : ''}y^{${M}${n}})^{${M}${k}}`, plain: t, right: mono2(-m * k, n * k),
      wrong: [[mono2(m * k, -n * k), 'NEG_EXP_FALSCH'], [mono2(m - k, -n - k), 'EXP_ADDIERT'], [mono2(-m * k, -n * k), 'VORZEICHEN_UNGERADE'], [mono2(-m, n), 'AUSSEN_VERGESSEN'], [mono2(-m * k, n * k + 1), null]],
      h1: T('vf.h1.zwei'), h2: T('vf.h2.zwei', { t, wx: `${m} · (${M}${k}) = ${M}${m * k}`, wy: `(${M}${n}) · (${M}${k}) = ${n * k}`, z: 'x' + sup(-m * k, true) + 'y' + sup(n * k, true), r: mono2(-m * k, n * k) }),
      ok: t + ' = ' + mono2(-m * k, n * k), rule: '(a · b)^{n} = a^{n} · b^{n} \u2003 (a^{m})^{n} = a^{m·n}', ab: 'II' };
  }

  /* =====================================================================================================
     4  Wissenschaftliche Schreibweise (Nr. 8)
     ===================================================================================================== */
  /** Zahl P · 10^e (P ganz) als Dezimalzahl mit Gruppen: 0,000 072 · 45 000 */
  function plain(P, e) {
    const s = String(P);
    if (e >= 0) return num(Number(s + '0'.repeat(e)));
    const pad = s.padStart(-e + 1, '0'), int = pad.slice(0, pad.length + e), dec = pad.slice(pad.length + e).replace(/0+$/, '');
    const dg = dec.length > 4 ? dec.replace(/(\d{3})(?=\d)/g, '$1' + LA.NNBSP) : dec;
    return num(Number(int)) + (dg ? ',' + dg : '');
  }
  /** P · 10^e → wissenschaftlich: Mantisse als Text und Exponent */
  function sci(P, e) {
    let s = String(P); const t = s.replace(/0+$/, ''); e += s.length - t.length; s = t;
    return { m: s.length === 1 ? s : s[0] + ',' + s.slice(1), E: e + s.length - 1 };
  }
  const sciText = (m, E) => m + ' · 10' + sup(E, true);
  /** Zwischenschritt nur zeigen, wenn er sich vom Ergebnis unterscheidet */
  const step = (z, r) => (z === r ? '' : z + ' = ');
  function zehnerTask(level, lp, rng) {
    if (level === 1) {
      const P = rng.chance(0.3) ? rng.int(2, 9) : rng.pick([12, 15, 25, 36, 45, 72, 85, 18, 64, 34, 125, 304]);
      const e = rng.chance(0.5) ? -rng.int(lp === 'F' ? 3 : 4, P > 99 ? 9 : 8) : rng.int(2, 6);
      const z = sci(P, e), t = plain(P, e), right = sciText(z.m, z.E);
      return { key: 'zs' + P + e, prompt: T('zs.p'), show: t, plain: t, right,
        wrong: [[sciText(z.m, -z.E), 'ZEHNER_VORZEICHEN'], [P > 9 ? sciText(String(P), e) : null, 'NICHT_NORMIERT'], [sciText(z.m, z.E + (z.E < 0 ? -1 : 1)), 'ZEHNER_STELLEN'], [sciText(z.m, z.E - (z.E < 0 ? -1 : 1)), 'ZEHNER_STELLEN']],
        h1: T(z.E < 0 ? 'zs.h1.klein' : 'zs.h1.gross'), h2: T('zs.h2', { t, r: right, k: Math.abs(z.E), d: z.E < 0 ? 'rechts' : 'links' }), ok: t + ' = ' + right, rule: 'c · 10^{n} \u2003 mit \u2003 1 ≤ c < 10' };
    }
    const type = rng.pick(['quadrat', 'produkt', 'quotient']);
    if (type === 'quadrat') {
      const A = rng.int(2, 9), m = rng.pick([-4, -3, -2, 2, 3, 4, 5]), z = sci(A * A, 2 * m), right = sciText(z.m, z.E), t = '(' + A + ' · 10' + sup(m, true) + ')²';
      return { key: 'zq' + A + m, prompt: T('zr.p'), show: `(${A} · 10^{${m < 0 ? M + -m : m}})^{2}`, plain: t, right,
        wrong: [[A * A >= 10 ? sciText(String(A * A), 2 * m) : null, 'NICHT_NORMIERT'], [sciText(sci(A * A, m + 2).m, sci(A * A, m + 2).E), 'EXP_ADDIERT'], [sciText(sci(2 * A, 2 * m).m, sci(2 * A, 2 * m).E), 'BASIS_MAL_EXPONENT'], [sciText(sci(A * A, 2 * m).m, z.E + 1), 'ZEHNER_STELLEN'], [sciText(String(A), 2 * m), 'FAKTOR_NICHT_POTENZIERT'], [sciText(z.m, z.E - 1), 'ZEHNER_STELLEN'], [sciText(z.m, -z.E), 'ZEHNER_VORZEICHEN']],
        h1: T('zr.h1.quadrat'), h2: T('zr.h2', { t, z: step((A * A) + ' · 10' + sup(2 * m, true), right), r: right }), ok: t + ' = ' + right, rule: '(c · 10^{m})^{2} = c^{2} · 10^{2m}', ab: 'II' };
    }
    if (type === 'produkt') {
      const A = rng.int(2, 9), B = rng.int(2, 9), m = rng.pick([-5, -3, -2, 2, 3, 4, 6]), n = rng.pick([-4, -2, 2, 3, 5]), z = sci(A * B, m + n), right = sciText(z.m, z.E);
      const t = '(' + A + ' · 10' + sup(m, true) + ') · (' + B + ' · 10' + sup(n, true) + ')';
      return { key: 'zp' + A + B + m + n, prompt: T('zr.p'), show: `(${A} · 10^{${m < 0 ? M + -m : m}}) · (${B} · 10^{${n < 0 ? M + -n : n}})`, plain: t, right,
        wrong: [[A * B >= 10 ? sciText(String(A * B), m + n) : null, 'NICHT_NORMIERT'], [sciText(sci(A * B, m * n).m, sci(A * B, m * n).E), 'EXP_MULTIPLIZIERT'], [sciText(z.m, z.E + 1), 'ZEHNER_STELLEN'], [sciText(z.m, z.E - 1), 'ZEHNER_STELLEN'], [sciText(sci(A + B, m + n).m, sci(A + B, m + n).E), 'FAKTOREN_ADDIERT'], [sciText(z.m, -z.E), 'ZEHNER_VORZEICHEN']],
        h1: T('zr.h1.produkt'), h2: T('zr.h2', { t, z: step((A * B) + ' · 10' + sup(m + n, true), right), r: right }), ok: t + ' = ' + right, rule: '10^{m} · 10^{n} = 10^{m+n}', ab: 'II' };
    }
    const B = rng.pick([2, 4, 5]), A = rng.pick([1, 2, 3, 4, 6, 8, 9].filter(x => (x * 10) % B === 0 && x !== B));
    const m = rng.pick([3, 4, 6, 8, -2]), n = rng.pick([-3, -2, 2, 3, 5]);
    const P = A % B === 0 ? A / B : (A * 10) / B, e = A % B === 0 ? m - n : m - n - 1, z = sci(P, e), right = sciText(z.m, z.E);
    const t = '(' + A + ' · 10' + sup(m, true) + ') : (' + B + ' · 10' + sup(n, true) + ')';
    return { key: 'zd' + A + B + m + n, prompt: T('zr.p'), show: `(${A} · 10^{${m < 0 ? M + -m : m}}) : (${B} · 10^{${n < 0 ? M + -n : n}})`, plain: t, right,
      wrong: [[sciText(z.m, A % B === 0 ? m + n : m + n - 1), 'NEG_EXP_FALSCH'], [A % B ? sciText(String(A / B).replace('.', ','), m - n) : null, 'NICHT_NORMIERT'], [sciText(z.m, z.E + 1), 'ZEHNER_STELLEN'], [sciText(z.m, z.E - 1), 'ZEHNER_STELLEN'], [sciText(z.m, -z.E), 'ZEHNER_VORZEICHEN']],
      h1: T('zr.h1.quotient'), h2: T('zr.h2', { t, z: step(String(A / B).replace('.', ',') + ' · 10' + sup(m - n, true), right), r: right }), ok: t + ' = ' + right, rule: '10^{m} : 10^{n} = 10^{m−n}', ab: 'II' };
  }

  /* =====================================================================================================
     5  Rationale Exponenten und Wurzelgesetze (Nr. 9, 10)
     ===================================================================================================== */
  const BASES = [];       // [Wurzelexponent n, Wurzelwert r, Basis r^n]
  for (const n of [2, 3, 4, 5]) for (let r = 2; r <= 12; r++) if (r ** n <= 1024 && (n === 2 ? r <= 12 : true)) BASES.push([n, r, r ** n]);
  const DEC = { '1/2': '0,5', '1/4': '0,25', '3/4': '0,75', '1/5': '0,2', '2/5': '0,4', '3/5': '0,6', '3/2': '1,5', '5/2': '2,5' };
  function wurzelTask(level, lp, rng) {
    const type = level === 1 ? rng.pick(['pos', 'pos', 'pos', 'eins']) : rng.pick(['neg', 'neg', 'gesetz', 'gesetz', 'pos']);
    if (type === 'gesetz') {
      const div = rng.chance(0.4), n = rng.chance(0.6) ? 2 : 3;
      let a, b, r;
      if (div) { r = rng.int(2, n === 2 ? 6 : 4); b = rng.pick([2, 3, 5]); a = r ** n * b; }
      else {
        const pairs = [];
        for (let rr = 2; rr <= (n === 2 ? 12 : 5); rr++) for (let x = 2; x < rr ** n; x++) if ((rr ** n) % x === 0) { const y = rr ** n / x; const isPow = z => Number.isInteger(Math.round(z ** (1 / n))) && Math.round(z ** (1 / n)) ** n === z; if (x < y && !isPow(x) && !isPow(y)) pairs.push([x, y, rr]); }
        [a, b, r] = rng.pick(pairs);
      }
      const op = div ? ' : ' : ' · ', useRoot = rng.chance(0.5);
      const show = useRoot ? `\\r{${n === 2 ? '' : n}}{${a}}${op}\\r{${n === 2 ? '' : n}}{${b}}` : `${a}^{1/${n}}${op}${b}^{1/${n}}`;
      const t = useRoot ? rootSign(n) + a + op + rootSign(n) + b : a + '^(1/' + n + ')' + op + b + '^(1/' + n + ')';
      return { key: 'wg' + a + op + b + n + useRoot, prompt: T('wu.p.gesetz'), show, plain: t, right: num(r),
        wrong: [[rootSign(n) + (div ? a - b : a + b), 'BASEN_ADDIERT'], [div ? num(a / b) : num(a * b), 'WURZEL_VERGESSEN'], [num(div ? r * b : r * r), null], [num(r + 1), null]],
        h1: T(div ? 'wu.h1.div' : 'wu.h1.mal'), h2: T('wu.h2.gesetz', { t, z: rootSign(n) + (div ? a / b : a * b), r: num(r) }), ok: t + ' = ' + num(r), rule: '\\r{n}{a} · \\r{n}{b} = \\r{n}{a · b}', ab: 'II', comp: 'wurzelgesetz' };
    }
    const [n, r, base] = rng.pick(BASES.filter(([n0, r0]) => (lp === 'F' ? n0 <= 3 && r0 <= 5 : true)));
    let m = type === 'eins' ? 1 : rng.pick([1, 2, 3].filter(x => gcd(x, n) === 1 && r ** x <= 1000));
    if (m === 1 && type === 'pos' && rng.chance(0.6)) m = rng.pick([2, 3].filter(x => gcd(x, n) === 1 && r ** x <= 1000)) || 1;
    const neg = type === 'neg', key = m + '/' + n, dec = rng.chance(0.4) && DEC[key];
    const ex = (neg ? M : '') + (dec || key), exPlain = (neg ? '-' : '') + (dec || key);
    const show = `${base}^{${ex}}`, t = base + '^(' + exPlain + ')', v = r ** m, right = neg ? frac(1, v) : num(v);
    const wf = (base * m) % n === 0 ? num((base * m) / n) : null;
    const wrong = neg
      ? [[num(v), 'NEG_EXP_VERGESSEN'], [num(-v), 'NEG_EXP_ALS_MINUS'], [m > 1 ? frac(1, r) : frac(1, r * r), m > 1 ? 'ZAEHLER_VERGESSEN' : null], [frac(1, base), 'WURZEL_VERGESSEN'], [frac(1, 2 * v), null]]
      : [[m > 1 ? num(r) : null, 'ZAEHLER_VERGESSEN'], [wf, 'BRUCH_ALS_FAKTOR'], [num(r ** (m + 1)), null], [num(base), 'WURZEL_VERGESSEN'], [num(r * m), null], [frac(1, v), null], [num(2 * v), null], [num(-v), null]];
    const z = (m === 1 ? rootSign(n) + base : '(' + rootSign(n) + base + ')' + sup(m, true));
    return { key: 'wr' + base + key + neg, prompt: T('wu.p'), show, plain: t, right, wrong,
      h1: T(neg ? 'wu.h1.neg' : 'wu.h1', { n, m }), h2: T(neg ? 'wu.h2.neg' : 'wu.h2', { t: base + '^(' + ex + ')', z, r: rootSign(n) + base + ' = ' + r, v: right }),
      ok: base + '^(' + ex + ') = ' + right, rule: 'a^{m/n} = (\\r{n}{a})^{m} \u2003 a^{−m/n} = \\f{1}{a^{m/n}}', ab: neg ? 'II' : 'I' };
  }

  /* =====================================================================================================
     6  Potenzgleichungen (Nr. 11, 12): alle Lösungen – oder der Wert einer Wurzel
     ===================================================================================================== */
  function gleichungTask(level, lp, rng) {
    const type = level === 1 ? rng.pick(['rein', 'rein', 'rein', 'wurzel']) : rng.pick(['faktor', 'faktor', 'plus', 'wurzel']);
    const n = rng.pick(lp === 'F' ? [2, 3, 4] : [2, 3, 4, 5]), r = rng.int(2, n === 2 ? 12 : n === 3 ? 6 : n === 4 ? 4 : 3), p = r ** n;
    if (type === 'wurzel') {
      const nn = rng.pick([2, 4]), rr = rng.int(2, nn === 2 ? 12 : 4), pp = rr ** nn;
      const choices = [num(rr), '±' + rr, M + rr, T('gl.undef')];
      const show = `\\r{${nn === 2 ? '' : nn}}{${pp}}`;
      return { key: 'glw' + nn + rr, prompt: T('gl.p.wurzel'), show, plain: rootSign(nn) + pp, right: choices[0], wrong: [[choices[1], 'WURZEL_PLUSMINUS'], [choices[2], 'WURZEL_PLUSMINUS'], [choices[3], null]],
        h1: T('gl.h1.wurzel'), h2: T('gl.h2.wurzel', { t: rootSign(nn) + pp, r: rr, n: nn, p: pp }), ok: rootSign(nn) + pp + ' = ' + rr + '.', rule: '\\r{n}{a} ≥ 0', comp: 'gleichung' };
    }
    let b = rng.chance(n % 2 ? 0.45 : 0.25) ? -p : p;
    let c = 1, k = 0;
    if (type === 'faktor') c = rng.int(2, 5);
    if (type === 'plus') k = rng.int(2, 30) * (rng.chance(0.5) ? 1 : -1);
    const rhs = c * b + k;
    const lhs = (c > 1 ? c : '') + 'x' + sup(n, true) + (k ? (k > 0 ? ' + ' + k : ' − ' + -k) : '');
    const showL = (c > 1 ? c : '') + `x^{${n}}` + (k ? (k > 0 ? ' + ' + k : ' − ' + -k) : '');
    const t = lhs + ' = ' + num(rhs);
    const L = { plus: 'x = ' + r, minus: 'x = ' + M + r, pm: 'x = ±' + r, none: T('gl.keine') };
    const even = n % 2 === 0;
    const right = even ? (b > 0 ? L.pm : L.none) : (b > 0 ? L.plus : L.minus);
    const code = lbl => {
      if (lbl === L.plus) return even && b > 0 ? 'MINUS_LOESUNG_FEHLT' : even ? 'GERADE_NEGATIV' : 'VORZEICHEN';
      if (lbl === L.minus) return even ? (b > 0 ? 'MINUS_LOESUNG_FEHLT' : 'GERADE_NEGATIV') : 'VORZEICHEN';
      if (lbl === L.pm) return even ? 'GERADE_NEGATIV' : 'PLUSMINUS_UNGERADE';
      return even ? null : 'UNGERADE_KEINE';
    };
    const wrong = [L.plus, L.minus, L.pm, L.none].filter(x => x !== right).map(x => [x, code(x)]);
    const steps = (c > 1 || k ? 'x' + sup(n, true) + ' = ' + num(b) + ', ' : '');
    return { key: 'gl' + type + n + r + b + c + k, prompt: T('gl.p'), show: showL + ' = ' + num(rhs), plain: t, right, wrong,
      h1: T(even ? (b > 0 ? 'gl.h1.gerade' : 'gl.h1.geradeneg') : 'gl.h1.ungerade'),
      h2: T('gl.h2', { t, s: steps, e: even ? (b > 0 ? 'x = ±' + rootSign(n) + p + ' = ±' + r : T('gl.h2.keine', { n })) : (b > 0 ? 'x = ' + rootSign(n) + p + ' = ' + r : 'x = ' + M + rootSign(n) + p + ' = ' + M + r) }),
      ok: t + ': ' + right + '.', rule: even ? 'x^{n} = b, \u2002 n gerade: \u2002 b > 0: 2 Lösungen, \u2002 b < 0: keine' : 'x^{n} = b, \u2002 n ungerade: \u2002 genau eine Lösung', ab: type === 'rein' ? 'I' : 'II' };
  }

  const regeln = choiceMode('regeln', regelnTask);
  const negativ = choiceMode('negativ', negativTask);
  const vereinfachen = choiceMode('vereinfachen', vereinfachenTask);
  const zehner = choiceMode('zehner', zehnerTask);
  const wurzel = choiceMode('wurzel', wurzelTask);
  const gleichung = choiceMode('gleichung', gleichungTask);

  LA.app = { modes: { regeln, negativ, vereinfachen, zehner, wurzel, gleichung }, sup, frac, mono, mono2, plain, sci, rootSign };
})(typeof globalThis !== 'undefined' ? globalThis : this);
