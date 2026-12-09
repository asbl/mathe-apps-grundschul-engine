/* C9 Quadratzahlen und Potenzen – Formate aus Test und Klassenarbeit Klasse 5.
   Übungsformen: quadrat (Quadrat aus Punkten, n² rechnen oder Basis finden) · schreiben (Produkt als Potenz,
   Basis und Exponent) · berechnen (Potenz als Produkt, Ergebnis) · vergleichen (<, >, =) · richtig (typische Fehler prüfen).
   Material: Punktequadrat und Faktorkarten mit Klammer „k Faktoren“ – so wird sichtbar, was der Exponent zählt. */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v) => LA.t(k, v);
  const h = (...a) => LA.h(...a);
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs) => { const el = document.createElementNS(NS, tag); for (const k in attrs || {}) el.setAttribute(k, attrs[k]); return el; };
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  /** Fehlschlag mit kurzer, konkreter Rückmeldung schon beim ersten Mal (check.tip) */
  const fail = (code, key, v, extra) => res(false, code || undefined, Object.assign({ tip: T(key, v) }, extra));
  const resultText = id => sum => (sum.stars === 3 ? T('res.' + id + '.3') : null);

  /* ---------- Zahlen ---------- */
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const sup = n => String(n).split('').map(d => SUP[+d]).join('');
  const pot = (a, k) => a + sup(k);
  const pow = (a, k) => a ** k;
  const prod = (a, k) => Array.from({ length: k }, () => String(a)).join(' · ');
  const fmt = n => LA.fmt(n);
  /** Rechenweg Schritt für Schritt: 3 · 3 = 9, 9 · 3 = 27, … */
  const steps = (a, k) => { const out = []; let v = a; for (let i = 1; i < k; i++) { out.push(fmt(v) + ' · ' + a + ' = ' + fmt(v * a)); v *= a; } return out.join(', '); };
  /** Potenzen einer Stufe: [Basis, Exponent] mit Wert ≤ max */
  function potenz(level, lp, rng) {
    for (;;) {
      if (level === 2 && rng.chance(0.25)) return [10, rng.int(2, 6)];
      const a = level === 1 ? rng.int(2, lp === 'F' ? 4 : 5) : rng.int(2, 9), k = level === 1 ? rng.int(2, 4) : rng.int(2, a <= 3 ? 7 : a <= 5 ? 5 : 4);
      const max = level === 1 ? 125 : 10000;
      if (pow(a, k) <= max && !(a === 2 && k === 2 && rng.chance(0.5))) return [a, k];
    }
  }
  /** Fehlertyp einer falschen Potenz a^k → x */
  function potCode(a, k, x) {
    if (x === a * k) return 'BASIS_MAL_EXPONENT';
    if (a === 10 && /^10*$/.test(String(x))) return 'NULLEN_FALSCH';
    if (x === pow(k, a)) return 'VERTAUSCHT';
    if (x === pow(a, k - 1) || x === pow(a, k + 1)) return 'EXPONENT_FALSCH';
    return undefined;
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage) {
    const wrap = h('div', { class: 'c9-mat' });
    stage.append(wrap);
    cur = { wrap, stage };
    return cur;
  }
  /** Punktequadrat n × n, Lücke nach je 5 und 10 Reihen/Spalten; Beschriftung optional */
  function square(n, label) {
    const S = 10, gap = c => c * S + Math.floor(c / 5) * 2 + Math.floor(c / 10) * 3, W = gap(n) + 20, H = gap(n) + 20;
    const svg = sv('svg', { class: 'c9-square', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': label ? 'Quadrat mit ' + n + ' mal ' + n + ' Punkten' : 'Quadrat aus Punkten', style: '--c9-n:' + n });
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) svg.append(sv('circle', { cx: 16 + gap(c) + S / 2 - 2, cy: 16 + gap(r) + S / 2 - 2, r: 3.2, class: 'c9-dot' }));
    if (label) {
      const t1 = sv('text', { x: 16 + gap(n) / 2, y: 9, class: 'c9-side' }); t1.textContent = String(n);
      const t2 = sv('text', { x: 7, y: 16 + gap(n) / 2 + 3, class: 'c9-side' }); t2.textContent = String(n);
      svg.append(t1, t2);
    }
    return svg;
  }
  /** Faktorkarten 3 · 3 · 3 · 3 mit Klammer „4 Faktoren“ */
  function cards(a, k, showCount) {
    const row = h('div', { class: 'c9-cards' });
    for (let i = 0; i < k; i++) { if (i) row.append(h('span', { class: 'c9-op', text: '·' })); row.append(h('span', { class: 'c9-card', text: String(a) })); }
    return h('div', { class: 'c9-cardbox' }, row, showCount ? h('div', { class: 'c9-brace', text: T('c9.factors', { k }) }) : null);
  }
  const big = text => h('div', { class: 'c9-term', text });

  /* =====================================================================================================
     1  Quadratzahlen (AB I): n² am Punktequadrat rechnen oder zu einer Quadratzahl die Basis finden
     ===================================================================================================== */
  const quadrat = {
    generate(level, lp, rng) {
      const n = level === 1 ? rng.int(2, lp === 'F' ? 10 : 12) : rng.chance(0.2) ? rng.pick([20, 30]) : rng.int(11, 20), q = n * n;
      const basis = rng.chance(0.5), lo = Math.max(1, n - 1);
      const v = { n, q, lo, qlo: lo * lo };
      return { key: (basis ? 'qb' : 'qr') + n, prompt: T(basis ? 'qu.p.basis' : 'qu.p.rechne', v), data: Object.assign({ basis }, v),
        answerType: 'number', solution: basis ? n : q, maxLen: 4,
        hints: [hint(1, basis ? 'qu.h1.basis' : 'qu.h1.rechne', v, { label: true }), hint(2, 'qu.h2', v, { label: true })],
        meta: { ab: 'I', competence: 'quadrat' } };
    },
    check(task, ans) {
      const d = task.data, x = Number(ans);
      if (x === task.solution) return res(true);
      if ((!d.basis && x === 2 * d.n) || (d.basis && x * 2 === d.q)) return fail('QUADRAT_VERDOPPELT', 'c9.tip.QUADRAT_VERDOPPELT', { n: d.basis ? x : d.n });
      return fail(null, 'c9.tip.QUADRAT', { n: d.n });
    },
    label: task => (task.data.basis ? '?² = ' + task.data.q : task.data.n + '²'),
    praise: task => T('qu.ok', task.data),
    render(stage, task) {
      mount(stage);
      const d = task.data;
      cur.draw = label => cur.wrap.replaceChildren(...[d.n <= 20 ? square(d.n, label) : null, big(d.basis ? '?² = ' + fmt(d.q) : pot(d.n, 2) + ' = ?')].filter(Boolean));
      cur.draw(!d.basis);
    },
    applyHint(hi) { if ((hi.action || {}).label) cur.draw(true); },
    resultText: resultText('quadrat')
  };

  /* =====================================================================================================
     2  Als Potenz schreiben (AB I): Produkt gleicher Faktoren → Basis und Exponent
     ===================================================================================================== */
  const schreiben = {
    generate(level, lp, rng) {
      const [a, k] = potenz(level, lp, rng), v = { a, k, prod: prod(a, k), pot: pot(a, k) };
      return { key: 'sc' + a + '^' + k, prompt: T('sc.p', v), data: v, answerType: 'component', solution: [a, k],
        hints: [hint(1, 'sc.h1', v, { count: true }), hint(2, 'sc.h2', v, { count: true })], meta: { ab: 'I', competence: 'potenz' } };
    },
    check(task, ans) {
      const d = task.data, [a, k] = ans || [];
      if (a === d.a && k === d.k) return res(true);
      if (a === d.k && k === d.a) return fail('VERTAUSCHT', 'c9.tip.VERTAUSCHT');
      if (a === d.a && Math.abs(k - d.k) === 1) return fail('EXPONENT_FALSCH', 'c9.tip.EXPONENT_FALSCH');
      return fail(null, 'c9.tip.SCHREIBEN');
    },
    brief: ans => (Array.isArray(ans) ? ans[0] + '^' + ans[1] : String(ans)),
    solve: task => task.solution,
    label: task => task.data.prod,
    praise: task => T('sc.ok', task.data),
    render(stage, task) {
      mount(stage);
      const d = task.data;
      cur.targets = [h('span', { class: 'c9-base' }), h('span', { class: 'c9-exp' })];
      const cap = (target, text) => h('span', { class: 'c9-capbox' }, target, h('span', { class: 'c9-cap', text }));
      const potbox = h('div', { class: 'c9-potbox' }, h('span', { class: 'c9-eq', text: '=' }), cap(cur.targets[0], T('c9.basis')), cap(cur.targets[1], T('c9.exp')));
      cur.draw = count => { cur.wrap.replaceChildren(cards(d.a, d.k, count), potbox); };
      cur.draw(false);
    },
    input(entry, task, submit) {
      const tpl = [['_'], ['_']]; tpl.maxLen = 2;
      const api = LA.inputs.slots(entry, 2, rows => submit([rows[0][0], rows[1][0]]), null, tpl), box = entry.querySelector('.slots');
      [...box.querySelectorAll('.slot')].forEach((el, i) => { el.setAttribute('aria-label', i ? T('c9.exp') : T('c9.basis')); cur.targets[i].replaceChildren(el); });
      box.hidden = true;
      api.mark = k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); };
      return api;
    },
    applyHint(hi, task) {
      if (!(hi.action || {}).count) return;
      cur.draw(true);
      // Im Beispiel („So geht es“) gibt es keine Eingabe: die Lösung steht in den Feldern
      cur.targets.forEach((el, i) => { if (!el.firstChild && task) el.append(h('span', { class: 'c9-filled', text: String(task.solution[i]) })); });
    },
    resultText: resultText('schreiben')
  };
  // Lösung in den Lücken anzeigen: slots erwartet Zeilen
  const slotSolution = api => { const sol = api.solution; api.solution = t => sol([[t.solution[0]], [t.solution[1]]]); return api; };
  const schreibenInput = schreiben.input;
  schreiben.input = (entry, task, submit) => slotSolution(schreibenInput(entry, task, submit));

  /* =====================================================================================================
     3  Potenzen berechnen (AB I): a^k als Produkt, dann Schritt für Schritt
     ===================================================================================================== */
  const berechnen = {
    generate(level, lp, rng) {
      const [a, k] = potenz(level, lp, rng), v = { a, k, prod: prod(a, k), pot: pot(a, k), v: fmt(pow(a, k)), steps: steps(a, k) };
      return { key: 'be' + a + '^' + k, prompt: T('be.p', v), data: Object.assign({ val: pow(a, k) }, v), answerType: 'number', solution: pow(a, k),
        maxLen: String(pow(a, k)).length + 1,
        hints: [hint(1, 'be.h1', v, { cards: true }), hint(2, 'be.h2', v, { cards: true })], meta: { ab: 'I', competence: 'potenz' } };
    },
    check(task, ans) {
      const d = task.data, x = Number(LA.unfmt(ans));
      if (x === d.val) return res(true);
      const code = potCode(d.a, d.k, x), v = { a: d.a, k: d.k, pot: d.pot };
      return code ? fail(code, 'c9.tip.B_' + code, v) : fail(null, 'c9.tip.BERECHNEN', v);
    },
    label: task => task.data.pot,
    praise: task => T('be.ok', task.data),
    render(stage, task) {
      mount(stage);
      const d = task.data;
      cur.draw = show => cur.wrap.replaceChildren(...[big(d.pot + ' = ?'), show ? cards(d.a, d.k, true) : null].filter(Boolean));
      cur.draw(false);
    },
    applyHint(hi) { if ((hi.action || {}).cards) cur.draw(true); },
    resultText: resultText('berechnen')
  };

  /* =====================================================================================================
     4  Vergleichen (AB II): <, > oder = – auch Tauschpaare wie 2⁴ und 4²
     ===================================================================================================== */
  const SIGNS = ['<', '=', '>'];
  const vergleichen = {
    generate(level, lp, rng) {
      let l, r;
      const pick = () => potenz(level, lp, rng);
      if (rng.chance(0.45)) { const [a, k] = pick(); l = [a, k]; r = [k, a]; if (a === k || a === 10) r = pick(); }      // Tauschpaar: Basis und Exponent vertauscht
      else { l = pick(); r = pick(); }
      if (l[0] === r[0] && l[1] === r[1]) r = [r[0], r[1] + 1];
      const lv = pow(...l), rv = pow(...r), s = lv < rv ? '<' : lv > rv ? '>' : '=';
      const v = { l: pot(...l), r: pot(...r), lv: fmt(lv), rv: fmt(rv), s };
      return { key: 've' + v.l + v.r, prompt: T('ve.p', v), data: Object.assign({ L: l, R: r }, v), answerType: 'choice',
        choices: SIGNS.map(x => ({ value: x, label: x })), solution: s,
        hints: [hint(1, 've.h1', v), hint(2, 've.h2', v)], meta: { ab: 'II', competence: 'vergleich' } };
    },
    check(task, ans) {
      const d = task.data;
      if (ans === task.solution) return res(true);
      const naive = d.L[0] * d.L[1] - d.R[0] * d.R[1];                     // mit Basis mal Exponent verglichen
      const nv = naive < 0 ? '<' : naive > 0 ? '>' : '=';
      return fail(nv === ans ? 'BASIS_MAL_EXPONENT' : null, 'c9.tip.VERGLEICHEN');
    },
    label: task => task.data.l + ' ? ' + task.data.r,
    praise: task => T('ve.ok', task.data),
    render(stage, task) { mount(stage); cur.wrap.append(big(task.data.l + '  ?  ' + task.data.r)); },
    resultText: resultText('vergleichen')
  };

  /* =====================================================================================================
     5  Richtig oder falsch? (AB II): Aussagen mit den typischen Fehlern
     ===================================================================================================== */
  /** Aussage mit typischem Fehler; fehler = Fehlertyp, wenn ein Kind die falsche Aussage für richtig hält */
  function aussage(level, lp, rng) {
    const [a, k] = potenz(level, lp, rng), v = pow(a, k), kind = rng.int(0, 5);
    const rechnung = pot(a, k) + ' = ' + prod(a, k) + ' = ' + fmt(v) + '.';
    if (kind === 0) return { text: pot(a, k) + ' = ' + fmt(a * k), ok: v === a * k, fehler: 'BASIS_MAL_EXPONENT', erkl: rechnung, tipp: 'Der Exponent zählt die Faktoren.' };
    if (kind === 1) return { text: pot(a, k) + ' = ' + prod(a, k), ok: true, erkl: 'Die Basis ' + a + ' wird ' + k + '-mal malgenommen.', tipp: 'Zähle die Faktoren.' };
    if (kind === 2) { const w = pow(k, a); return { text: pot(a, k) + ' = ' + pot(k, a), ok: v === w, fehler: 'VERTAUSCHT', erkl: pot(a, k) + ' = ' + fmt(v) + ' und ' + pot(k, a) + ' = ' + fmt(w) + '.', tipp: 'Rechne beide Potenzen aus.' }; }
    if (kind === 3) {
      const e = rng.int(2, 6), z = rng.chance(0.5) ? e : e + rng.pick([-1, 1]);
      return { text: '10' + sup(e) + ' = ' + fmt(10 ** z), ok: z === e, fehler: 'NULLEN_FALSCH', erkl: '10' + sup(e) + ' ist eine 1 mit ' + e + ' Nullen: ' + fmt(10 ** e) + '.', tipp: 'Zähle die Nullen.' };
    }
    if (kind === 4) return { text: pot(a, k) + ' · ' + a + ' = ' + pot(a, k + 1), ok: true, erkl: 'Ein Faktor ' + a + ' mehr: ' + pot(a, k + 1) + '.', tipp: 'Wie viele Faktoren sind es danach?' };
    const wrong = rng.chance(0.5);
    return { text: pot(a, k) + ' = ' + fmt(wrong ? pow(a, k - 1) : v), ok: !wrong, fehler: 'EXPONENT_FALSCH', erkl: rechnung, tipp: 'Rechne Schritt für Schritt.' };
  }
  const richtig = {
    generate(level, lp, rng) {
      const s = aussage(level, lp, rng);
      return { key: 'ri' + s.text, prompt: T('ri.p', { aussage: s.text }), data: s, answerType: 'choice',
        choices: [{ value: true, label: T('c9.true') }, { value: false, label: T('c9.false') }], solution: s.ok,
        hints: [hint(1, 'ri.h1', { tipp: s.tipp }), hint(2, 'ri.h2', { erkl: s.erkl })], meta: { ab: 'II', competence: 'vergleich' } };
    },
    check(task, ans) {
      if (ans === task.solution) return res(true);
      return res(false, ans === true && !task.data.ok ? task.data.fehler : undefined, { tip: T('c9.tip.RICHTIG', { tipp: task.data.tipp }) });
    },
    label: task => task.data.text,
    praise: task => T('ri.ok', { erkl: task.data.erkl }),
    render(stage, task) { mount(stage); cur.wrap.append(big(task.data.text)); },
    resultText: resultText('richtig')
  };

  LA.app = { modes: { quadrat, schreiben, berechnen, vergleichen, richtig }, sup, pot, potenz, potCode, aussage };
})(typeof globalThis !== 'undefined' ? globalThis : this);
