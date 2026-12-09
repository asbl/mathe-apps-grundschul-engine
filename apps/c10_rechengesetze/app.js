/* C10 Rechengesetze und Nachbaraufgaben – Klasse 4/5.
   Übungsformen: nachbar (aus a · b eine Nachbaraufgabe ableiten, Streifen im Punktefeld) · partner (Partnerzahlen
   zu 10, 100, 1000) · geschickt (Partnerzahlen antippen, umstellen, rechnen) · gesetz (Vertauschen, Verbinden,
   Verteilen erkennen) · zusammenfassen (a · b + a · c = a · (b + c)). */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v) => LA.t(k, v);
  const h = (...a) => LA.h(...a);
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs) => { const el = document.createElementNS(NS, tag); for (const k in attrs || {}) el.setAttribute(k, attrs[k]); return el; };
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = id => sum => (sum.stars === 3 ? T('res.' + id + '.3') : null);
  const fmt = n => LA.fmt(n);
  /** Fehlschlag mit kurzer, konkreter Rückmeldung schon beim ersten Mal (check.tip) */
  const fail = (code, key, v, extra) => res(false, code || undefined, Object.assign({ tip: T(key, v) }, extra));
  const MINUS = '−';

  let cur = null;
  function mount(stage) { const wrap = h('div', { class: 'rg-mat' }); stage.append(wrap); cur = { wrap }; return cur; }
  const big = (text, cls) => h('div', { class: 'rg-term ' + (cls || ''), text });

  /* =====================================================================================================
     1  Nachbaraufgaben (Nr. 5, AB I): Reihe oder Spalte kommt dazu bzw. fällt weg
     ===================================================================================================== */
  function genNachbar(level, lp, rng) {
    for (;;) {
      const a = level === 1 ? rng.int(4, lp === 'F' ? 6 : 9) : rng.int(11, 19), b = level === 1 ? rng.int(6, 12) : rng.int(11, 20);
      if (a === b) continue;
      const k = level === 2 && rng.chance(0.3) ? 2 : 1, delta = rng.chance(0.6) ? k : -k, reihe = rng.chance(0.5);
      const a2 = reihe ? a + delta : a, b2 = reihe ? b : b + delta, len = reihe ? b : a;
      if (a2 < 2 || b2 < 2) continue;
      const p = a * b, q = a2 * b2, d = k * len;
      return { a, b, a2, b2, p, q, k, delta, reihe, len, d, other: reihe ? a : b, op: delta > 0 ? '+' : MINUS };
    }
  }
  /** Punktefeld: alter Teil, neu dazukommende (grün) und wegfallende (rot, hohl) Punkte */
  function nachbarFeld(d) {
    const R = Math.max(d.a, d.a2), C = Math.max(d.b, d.b2), S = 10, gx = c => c * S + Math.floor(c / 5) * 2 + Math.floor(c / 10) * 3;
    const W = gx(C) + 22, H = gx(R) + 22;
    const svg = sv('svg', { class: 'rg-field', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Punktefeld ' + d.a + ' mal ' + d.b + ', ' + d.k + (d.reihe ? ' Reihe' : ' Spalte') + (d.delta > 0 ? ' kommt dazu' : ' fällt weg') });
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const inOld = r < d.a && c < d.b, inNew = r < d.a2 && c < d.b2;
      if (!inOld && !inNew) continue;
      svg.append(sv('circle', { cx: 18 + gx(c) + 3, cy: 18 + gx(r) + 3, r: 3.2, class: 'rg-dot' + (inOld && inNew ? '' : inNew ? ' rg-add' : ' rg-sub') }));
    }
    const t1 = sv('text', { x: 18 + gx(d.b) / 2, y: 10, class: 'rg-side' }); t1.textContent = String(d.b);
    const t2 = sv('text', { x: 8, y: 18 + gx(d.a) / 2 + 3, class: 'rg-side' }); t2.textContent = String(d.a);
    svg.append(t1, t2);
    return svg;
  }
  const nachbar = {
    generate(level, lp, rng) {
      const d = genNachbar(level, lp, rng);
      const streifen = T('na.h1.' + (d.reihe ? 'reihe' : 'spalte') + (d.k > 1 ? 'n' : '')), v = Object.assign({ was: T(d.delta > 0 ? 'na.h1.add' : 'na.h1.sub'), streifen, p: fmt(d.p), q: fmt(d.q) }, d);
      v.p = fmt(d.p);
      return { key: 'na' + d.a + 'x' + d.b + (d.reihe ? 'r' : 's') + d.delta, prompt: T('na.p', v), data: d, answerType: 'number', solution: d.q, maxLen: 4,
        hints: [hint(1, 'na.h1', v), hint(2, d.delta > 0 ? 'na.h2.add' : 'na.h2.sub', v)], meta: { ab: 'I', competence: 'nachbar' } };
    },
    check(task, ans) {
      const d = task.data, x = Number(ans);
      if (x === d.q) return res(true);
      const streifen = T('na.h1.' + (d.reihe ? 'reihe' : 'spalte') + (d.k > 1 ? 'n' : '')), v = { k: d.k, len: d.len, streifen, verb: T('c10.verb.' + (d.delta > 0 ? 'dazu' : 'weg') + (d.k > 1 ? '.n' : '')) };
      if (x === d.p + d.delta) return fail('NUR_EINS', 'c10.tip.NUR_EINS', v);
      if (x === d.p + d.delta * d.other) return fail('FALSCHER_STREIFEN', 'c10.tip.FALSCHER_STREIFEN', v);
      return fail(null, 'c10.tip.NACHBAR', v);
    },
    label: task => { const d = task.data; return d.a + ' · ' + d.b + ' → ' + d.a2 + ' · ' + d.b2; },
    praise: task => T('na.ok', Object.assign({}, task.data, { p: fmt(task.data.p), q: fmt(task.data.q) })),
    render(stage, task) {
      const d = task.data;
      mount(stage);
      cur.wrap.classList.add('rg-side-by-side');
      cur.wrap.append(nachbarFeld(d), h('div', { class: 'rg-col' },
        big(d.a + ' · ' + d.b + ' = ' + fmt(d.p), 'rg-known'),
        h('div', { class: 'rg-legend ' + (d.delta > 0 ? 'rg-add-l' : 'rg-sub-l'), text: (d.reihe ? d.k + (d.k > 1 ? ' Reihen ' : ' Reihe ') : d.k + (d.k > 1 ? ' Spalten ' : ' Spalte ')) + T(d.delta > 0 ? 'rg.plus' : 'rg.minus') }),
        big(d.a2 + ' · ' + d.b2 + ' = ?')));
    },
    resultText: resultText('nachbar')
  };

  /* =====================================================================================================
     2  Partnerzahlen (Nr. 11 b, AB I)
     ===================================================================================================== */
  const PAIRS = {
    1: [[2, 5, 10], [5, 2, 10], [4, 25, 100], [25, 4, 100], [5, 20, 100], [20, 5, 100], [2, 50, 100], [50, 2, 100]],
    2: [[8, 125, 1000], [125, 8, 1000], [4, 250, 1000], [250, 4, 1000], [2, 500, 1000], [5, 200, 1000], [200, 5, 1000], [4, 25, 100], [25, 4, 100], [50, 2, 100]]
  };
  const partner = {
    generate(level, lp, rng) {
      const [a, b, z] = rng.pick(PAIRS[level] || PAIRS[1]), v = { a, b, z: fmt(z) };
      return { key: 'pa' + a + ':' + z, prompt: T('pa.p', v), data: { a, b, z }, answerType: 'number', solution: b, maxLen: 4,
        hints: [hint(1, 'pa.h1', v), hint(2, 'pa.h2', v)], meta: { ab: 'I', competence: 'partner' } };
    },
    check(task, ans) {
      const d = task.data, x = Number(ans);
      if (x === d.b) return res(true);
      return x === d.z - d.a ? fail('PLUS_STATT_MAL', 'c10.tip.PLUS_STATT_MAL', { a: d.a }) : fail(null, 'c10.tip.PARTNER', { a: d.a, z: fmt(d.z) });
    },
    label: task => task.data.a + ' · ? = ' + task.data.z,
    praise: task => T('pa.ok', Object.assign({}, task.data, { z: fmt(task.data.z) })),
    render(stage, task) { mount(stage); cur.wrap.append(big(task.data.a + ' · ? = ' + fmt(task.data.z))); },
    resultText: resultText('partner')
  };

  /* =====================================================================================================
     3  Geschickt rechnen (Nr. 11 c, AB I): Partnerzahlen antippen, dann wird umgestellt
     ===================================================================================================== */
  function genGeschickt(level, lp, rng) {
    const [x, y, z] = rng.pick(PAIRS[level] || PAIRS[1]);
    let r;
    do r = level === 1 ? rng.int(3, lp === 'F' ? 19 : 49) : rng.int(11, 99); while (r % 10 === 0 || r === x || r === y);
    // Die Partnerzahlen stehen meist nicht nebeneinander (sonst wäre es zu leicht): 25 · 13 · 4
    const f = rng.chance(0.75) ? (rng.chance(0.5) ? [x, r, y] : [y, r, x]) : rng.shuffle([x, y, r]);
    return { f, x, y, z, r, p: z * r, pair: [f.indexOf(x), f.indexOf(y)] };
  }
  const geschickt = {
    generate(level, lp, rng) {
      const d = genGeschickt(level, lp, rng), v = { x: d.x, y: d.y, z: fmt(d.z), r: d.r, p: fmt(d.p), term: d.f.join(' · ') };
      return { key: 'ge' + d.f.join('.'), prompt: T('ge.p', v), data: d, answerType: 'number', solution: d.p, maxLen: 5,
        hints: [hint(1, 'ge.h1', v, { pair: true }), hint(2, 'ge.h2', v, { pair: true })], meta: { ab: 'I', competence: 'partner' } };
    },
    collect: ans => (ans && typeof ans === 'object' ? ans : { n: Number(LA.unfmt(ans)), found: !!(cur && cur.found) }),
    check(task, ans) {
      const d = task.data, a = typeof ans === 'object' ? ans : { n: Number(ans), found: false }, obs = a.found ? ['PAAR_GEFUNDEN'] : [];
      if (a.n === d.p) return { ok: true, obs, praise: T('ge.ok', { x: d.x, y: d.y, z: fmt(d.z), r: d.r, p: fmt(d.p) }) };
      if ([d.z, d.x * d.r, d.y * d.r].includes(a.n)) return fail('FAKTOR_VERGESSEN', 'c10.tip.FAKTOR_VERGESSEN', { r: d.r, z: fmt(d.z) }, { obs });
      return fail(null, 'c10.tip.GESCHICKT', { z: fmt(d.z), r: d.r }, { obs });
    },
    brief: ans => (ans && typeof ans === 'object' ? ans.n + (ans.found ? ' (Paar gefunden)' : '') : String(ans)),
    solve: task => ({ n: task.solution, found: true }),
    label: task => task.data.f.join(' · '),
    render(stage, task) {
      const d = task.data;
      mount(stage);
      cur.found = false;
      const sel = new Set(), note = h('p', { class: 'rg-note', 'aria-live': 'polite' }), line = h('div', { class: 'rg-pairline' });
      const btns = d.f.map((x, i) => h('button', { type: 'button', class: 'btn rg-card', text: String(x), 'aria-pressed': 'false', onclick: () => tap(i) }));
      const row = h('div', { class: 'rg-cards' });
      btns.forEach((b, i) => { if (i) row.append(h('span', { class: 'rg-op', text: '·' })); row.append(b); });
      const show = () => {
        cur.found = true; btns.forEach((b, i) => { b.classList.toggle('is-pair', d.pair.includes(i)); b.disabled = true; });
        line.textContent = T('ge.pair', { x: d.x, y: d.y, r: d.r, z: fmt(d.z) }); note.textContent = '';
      };
      function tap(i) {
        if (cur.found) return;
        if (sel.has(i)) sel.delete(i); else sel.add(i);
        btns.forEach((b, j) => { b.classList.toggle('is-sel', sel.has(j)); b.setAttribute('aria-pressed', String(sel.has(j))); });
        if (sel.size < 2) return;
        const [i1, i2] = [...sel];
        if (d.f[i1] * d.f[i2] === d.z) show();
        else { note.textContent = d.f[i1] + ' · ' + d.f[i2] + ' = ' + fmt(d.f[i1] * d.f[i2]) + ' – das ist keine glatte Zahl.'; sel.clear(); btns.forEach(b => { b.classList.remove('is-sel'); b.setAttribute('aria-pressed', 'false'); }); }
      }
      cur.show = show;
      cur.wrap.append(row, line, note);
    },
    applyHint(hi) { if ((hi.action || {}).pair && cur.show) cur.show(); },
    resultText: resultText('geschickt')
  };

  /* =====================================================================================================
     4  Welches Gesetz? (Nr. 11 d, AB II)
     ===================================================================================================== */
  function genGesetz(rng) {
    const a = rng.int(2, 9), b = rng.int(3, 19), c = rng.int(2, 9), law = rng.pick(['V', 'V', 'B', 'T', 'T']);
    if (law === 'V') return { law, text: rng.chance(0.5) ? `${a} · ${b} = ${b} · ${a}` : `${a} · ${b} · ${c} = ${a} · ${c} · ${b}` };
    if (law === 'B') return { law, text: rng.chance(0.5) ? `(${a} · ${b}) · ${c} = ${a} · (${b} · ${c})` : `${a} · (${b} · ${c}) = (${a} · ${b}) · ${c}` };
    if (rng.chance(0.5) || b <= c) return { law, text: `${a} · (${b} + ${c}) = ${a} · ${b} + ${a} · ${c}` };
    return { law, text: `${a} · ${b} ${MINUS} ${a} · ${c} = ${a} · (${b} ${MINUS} ${c})` };
  }
  const gesetz = {
    generate(level, lp, rng) {
      const d = genGesetz(rng), v = { law: T('rg.law.' + d.law), tipp: T('gs.tip.' + d.law) };
      return { key: 'gs' + d.text, prompt: T('gs.p'), data: d, answerType: 'choice', solution: d.law,
        choices: ['V', 'B', 'T'].map(x => ({ value: x, label: T('rg.law.' + x) })),
        hints: [hint(1, 'gs.h1', v), hint(2, 'gs.h2', v)], meta: { ab: 'II', competence: 'gesetze' } };
    },
    check: (task, ans) => res(ans === task.solution),
    label: task => task.data.text,
    praise: task => T('gs.ok', { law: T('rg.law.' + task.data.law) }),
    render(stage, task) { mount(stage); cur.wrap.append(big(task.data.text)); },
    resultText: resultText('gesetz')
  };

  /* =====================================================================================================
     5  Zusammenfassen (Nr. 12 d, AB II): a · b + a · c = a · (b + c)
     ===================================================================================================== */
  function genZusammen(level, lp, rng) {
    for (;;) {
      const a = rng.int(3, level === 1 ? 9 : 25), s = rng.pick(level === 1 ? [10, 20, 50, 100] : [100, 100, 200, 1000]), plus = rng.chance(0.65);
      if (plus) { const b = rng.int(Math.ceil(s * 0.15), Math.floor(s * 0.85)), c = s - b; if (b % 10 && c % 10 || s === 10) return { a, b, c, s, op: '+', p: a * s }; }
      else { const c = rng.int(1, Math.floor(s * 0.4)), b = s + c; if (c % 10 || level === 1) return { a, b, c, s, op: MINUS, p: a * s }; }
    }
  }
  const zusammenfassen = {
    generate(level, lp, rng) {
      const d = genZusammen(level, lp, rng), v = Object.assign({ term: `${d.a} · ${d.b} ${d.op} ${d.a} · ${d.c}` }, d, { p: fmt(d.p) });
      return { key: 'zu' + v.term, prompt: T('zu.p', v), data: Object.assign({ term: v.term }, d), answerType: 'number', solution: d.p, maxLen: 6,
        hints: [hint(1, 'zu.h1', v, { klammer: true }), hint(2, 'zu.h2', v, { klammer: true })], meta: { ab: 'II', competence: 'gesetze' } };
    },
    check(task, ans) {
      const d = task.data, x = Number(LA.unfmt(ans));
      if (x === d.p) return res(true);
      if (x === d.s || x === d.a + d.s) return fail('SUMME_GENOMMEN', 'c10.tip.SUMME_GENOMMEN', { a: d.a, s: d.s });
      return fail(null, 'c10.tip.ZUSAMMEN', { a: d.a, s: d.s });
    },
    label: task => task.data.term,
    praise: task => T('zu.ok', Object.assign({}, task.data, { p: fmt(task.data.p) })),
    render(stage, task) {
      const d = task.data;
      mount(stage);
      cur.draw = k => cur.wrap.replaceChildren(...[big(d.term), k ? big('= ' + d.a + ' · (' + d.b + ' ' + d.op + ' ' + d.c + ')', 'rg-klammer') : null].filter(Boolean));
      cur.draw(false);
    },
    applyHint(hi) { if ((hi.action || {}).klammer) cur.draw(true); },
    resultText: resultText('zusammenfassen')
  };

  LA.app = { modes: { nachbar, partner, geschickt, gesetz, zusammenfassen }, genNachbar, genGeschickt, genGesetz, genZusammen, PAIRS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
