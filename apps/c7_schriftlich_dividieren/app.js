/* C7 Schriftliche Division – App-Karte C7 in LERNAPPS_ERWEITERUNG.md (X4).
   Normalverfahren als schrittweises Verteilen von Stellenwerten: Tausender verteilen, Rest in Hunderter umtauschen, weiter verteilen …
   Vorher Stellenzahl des Ergebnisses und Überschlag; Probe durch Multiplikation (+ Rest). Subtraktionszeilen vollständig (X6).
   Übungsformen: verteilen · begleitet · selbst · stellen · nullen · probe · zehner · detektiv · rennen (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const F = n => LA.fmt(n);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const STELLE = ['Einer', 'Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender'];

  /* ---------- Rechnen (ohne DOM) ---------- */
  /** Schritte des Normalverfahrens: erste Teil-Dividende (so viele Ziffern, bis sie ≥ d ist), dann je Ziffer herunterholen.
      step: { end (Index der letzten benutzten Ziffer), cur (Teil-Dividende), qd (Ziffer des Quotienten), prod, rem, place (Stellenwert von cur) } */
  function steps(n, d) {
    const s = String(n), out = [];
    let i = 0, cur = 0;
    while (i < s.length && cur < d) { cur = cur * 10 + Number(s[i]); i++; }
    let end = i - 1;
    for (;;) {
      const qd = Math.floor(cur / d), prod = qd * d, rem = cur - prod;
      out.push({ end, cur, qd, prod, rem, place: s.length - 1 - end });
      if (end === s.length - 1) break;
      end++; cur = rem * 10 + Number(s[end]);
    }
    return out;
  }
  function divide(n, d) { const st = steps(n, d); return { q: Math.floor(n / d), r: n % d, steps: st, len: st.length }; }
  /** Verteil-Ansicht zu Schritt k: je Teller qd Teile der Stelle, Rest rem wird in die nächste Stelle umgetauscht (· 10) und kommt zu deren Ziffer */
  function material(n, d, k) {
    const st = steps(n, d)[k], s = String(n), nextDigit = st.place > 0 ? Number(s[st.end + 1]) : null;
    return { place: st.place, have: st.cur, per: st.qd, rest: st.rem, exchanged: st.place > 0 ? st.rem * 10 : null, next: st.place > 0 ? st.rem * 10 + nextDigit : null };
  }
  /** Fehlertyp eines falschen Quotienten (und Rests) */
  function judgeDiv(n, d, q, r) {
    const D = divide(n, d), Q = D.q, R = D.r, rr = r == null ? 0 : r;
    if (q === Q && rr === R) return null;
    if (Number.isInteger(q) && q * d + rr === n && rr >= d) return 'REST_ZU_GROSS';
    const sq = String(Q), aq = String(q);
    if (sq.includes('0') && aq === sq.replace(/0/g, '')) return 'NULL_IM_QUOTIENT';                                   // 609 → 69
    if (sq.includes('0') && [...sq].some((ch, i) => ch === '0' && aq === sq.slice(0, i) + sq.slice(i + 1))) return 'NULL_IM_QUOTIENT';
    const s = String(n), first = steps(n, d)[0].end;
    for (let i = first + 1; i < s.length; i++) {                                                                       // Ziffer beim Herunterholen vergessen oder doppelt
      const skip = Number(s.slice(0, i) + s.slice(i + 1)), dbl = Number(s.slice(0, i) + s[i] + s.slice(i));
      if (q === Math.floor(skip / d) || q === Math.floor(dbl / d)) return 'HERUNTERHOLEN';
    }
    if (aq.length !== sq.length) return 'STELLENZAHL';
    const diff = [...aq].map((ch, i) => Math.abs(+ch - +sq[i])).filter(x => x);
    if (diff.length === 1 && diff[0] === 1) return 'EINMALEINS';                                                       // ein Vielfaches daneben gewählt
    return undefined;
  }
  /** Sprechweise eines Schritts: „24 Hunderter : 4 = 6 Hunderter. 6 · 4 = 24, 24 − 24 = 0. Hole die 3 herunter.“ */
  function sayStep(n, d, st, last) {
    const s = String(n), v = { cur: F(st.cur), d, qd: st.qd, prod: F(st.prod), rem: F(st.rem), pl: STELLE[st.place], nx: last ? '' : s[st.end + 1] };
    return T(last ? 'say.last' : 'say', v);
  }

  /* ---------- Aufgaben je Stufe ---------- */
  /** 1 HZE : E ohne Rest, ohne Null · 2 mit Rest · 3 Nullen im Quotienten · 4 bis 10 000 · 5 bis 1 000 000 · 6 durch Zehnerzahlen */
  function gen(level, lp, rng) {
    const Fp = lp === 'F';
    for (;;) {
      const d = level === 6 ? 10 * rng.int(2, Fp ? 5 : 9) : rng.int(2, Fp ? 5 : 9);
      let q, r = 0;
      if (level === 1) q = rng.int(Math.ceil(100 / d), Math.floor(999 / d));
      else if (level === 2) { q = rng.int(Math.ceil(100 / d), Math.floor(990 / d)); r = rng.int(1, d - 1); }
      else if (level === 3) { q = rng.int(101, Math.floor(9999 / d)); if (!String(q).slice(1).includes('0')) continue; }
      else if (level === 4) { q = rng.int(Math.ceil(1000 / d), Math.floor(9999 / d)); if (rng.chance(0.5)) r = rng.int(1, d - 1); }
      else if (level === 5) { q = rng.int(Math.ceil(10000 / d), Math.floor(999999 / d)); if (rng.chance(0.4)) r = rng.int(1, d - 1); }
      else { q = rng.int(12, Fp ? 99 : 199); }
      const n = q * d + r;
      if (n > 999999 || n < 100) continue;
      if (level === 1 && (String(q).includes('0') || n > 999)) continue;
      if (level === 2 && (String(q).includes('0') || n > 999)) continue;
      if (level === 3 && n > 9999) continue;
      if (level === 6 && (n % 10 !== 0 || n > 9999)) continue;
      return { n, d, q, r };
    }
  }
  const round1 = n => { const p = 10 ** (String(n).length - 1); return Math.floor((n + p / 2) / p) * p; };

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'c7-mat' }), zone = h('div', { class: 'c7-zone', 'aria-live': 'polite' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx };
    ctx.onLeave(() => zone.remove());
    return cur;
  }
  /** Schema: „n : d = q“, darunter je Schritt −Produkt, Strich, Rest mit heruntergeholter Ziffer (bis Schritt upto). qSlot: Lücke für den Quotienten */
  function scheme(n, d, upto, qContent, rContent) {
    const s = String(n), st = steps(n, d), ds = String(d), qw = Math.max(String(Math.floor(n / d)).length + 1, 3), W = 1 + s.length + 1 + ds.length + 1 + qw + (rContent !== undefined ? 3 : 0);
    const grid = h('div', { class: 'c7-scheme' + (st.length > 3 || W > 15 ? ' is-long' : ''), style: '--c7-w:' + W, role: 'group', 'aria-label': T('scheme', { n, d }) });
    const put = (r, c, content, cls) => { const el = h('span', { class: 'c7-c ' + (cls || ''), style: 'grid-row:' + r + ';grid-column:' + c }); if (content != null) el.append(content); grid.append(el); return el; };
    const numAt = (r, endCol, x, cls) => { const t = String(x); [...t].forEach((ch, k) => put(r, endCol - t.length + 1 + k, ch, 'c7-dig ' + (cls || ''))); };
    [...s].forEach((ch, i) => put(1, 2 + i, ch, 'c7-dig' + (upto >= 0 && st[Math.min(upto, st.length - 1)] && i <= st[Math.min(upto, st.length - 1)].end ? ' is-used' : '')));
    let c = 2 + s.length; put(1, c++, ':', 'c7-op'); [...ds].forEach(ch => put(1, c++, ch, 'c7-dig')); put(1, c++, '=', 'c7-op');
    put(1, c + ' / span ' + qw, qContent, 'c7-qslot');
    if (rContent !== undefined) put(1, (c + qw) + ' / span 3', rContent, 'c7-rslot');
    let r = 2;
    st.forEach((x, k) => {
      if (k > upto) return;
      const col = 2 + x.end;
      put(r, col - String(x.prod).length, '−', 'c7-minus'); numAt(r, col, x.prod, 'c7-prod' + (k === upto ? ' is-cur' : '')); r++;
      put(r, (col - String(x.cur).length + 1) + ' / ' + (col + 1), null, 'c7-line'); r++;
      const last = k === st.length - 1;
      if (last) numAt(r, col, x.rem, 'c7-rem');
      else numAt(r, col + 1, String(x.rem * 10 + Number(s[x.end + 1])), 'c7-rem' + (k < upto ? '' : ' is-next'));
      if (!last) put(r - 2, col + 1, '↓', 'c7-arrow');
      r++;
    });
    return grid;
  }
  /** Verteil-Ansicht: d Teller mit je per Plättchen der Stelle, Rest (wird umgetauscht) */
  function plates(n, d, k) {
    const m = material(n, d, k), dot = () => h('span', { class: 'c7-dot c7-p' + Math.min(m.place, 3) });
    const box = h('div', { class: 'c7-plates', role: 'img', 'aria-label': T('plates.aria', { have: m.have, pl: STELLE[m.place], d, per: m.per, rest: m.rest }) });
    box.append(h('div', { class: 'c7-phead', text: T('plates.head', { have: F(m.have), pl: STELLE[m.place], d }) }));
    const row = h('div', { class: 'c7-prow' });
    for (let i = 0; i < Math.min(d, 9); i++) row.append(h('div', { class: 'c7-plate' }, range(1, Math.min(m.per, 30)).map(dot), m.per > 30 ? h('span', { class: 'c7-many', text: '… ' + m.per }) : null));
    box.append(row, h('div', { class: 'c7-prest' }, h('span', { text: T(m.place > 0 ? 'plates.rest' : 'plates.restE', { rest: m.rest, pl: STELLE[m.place], ex: m.exchanged, npl: STELLE[m.place - 1] || '', next: m.next }) }), range(1, Math.min(m.rest, 20)).map(dot)));
    return box;
  }
  /** Einmaleins-Leiste des Divisors (1 bis 9 · d) als Hilfe */
  const leiste = d => h('div', { class: 'c7-leiste', role: 'list', 'aria-label': T('leiste', { d }) }, range(1, 9).map(k => h('span', { class: 'c7-lk', role: 'listitem', text: k + ' · ' + d + ' = ' + k * d })));
  function slotsInto(entry, n, submit, maxLen, targets) {
    const tpl = range(1, n).map(() => ['_']); tpl.maxLen = maxLen;
    const api = LA.inputs.slots(entry, n, rows => submit(rows.map(r => r[0])), null, tpl), box = entry.querySelector('.slots'), slots = [...box.querySelectorAll('.slot')];
    slots.forEach((s, i) => { if (targets[i]) targets[i].replaceChildren(s); });
    box.hidden = true;
    const sol = api.solution; api.solution = t => sol([t.solution]);
    api.mark = k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); };
    return api;
  }
  const slotEl = () => h('span', { class: 'c7-slot' });

  /* ---------- gemeinsame Rechenaufgabe: Quotient (und Rest) ins Schema ---------- */
  function calcTask(id, level, lp, rng, promptKey, kind) {
    const x = gen(level, lp, rng), D = divide(x.n, x.d), withR = level === 2 || level === 4 || level === 5 || D.r > 0;
    const v = { n: F(x.n), d: x.d, q: F(D.q), r: D.r, len: D.len, est: F(round1(x.n)), m: F(D.q * x.d), nz: F(x.n / 10), dz: x.d / 10 };
    return { key: id + x.n + ':' + x.d, kind, prompt: T(promptKey || 'p.calc', v), data: { n: x.n, d: x.d, q: D.q, r: D.r, withR, level, vars: v }, answerType: 'component', solution: withR ? [D.q, D.r] : [D.q],
      hints: [hint(1, 'h1', v, { leiste: true }), hint(2, D.r ? 'h2.r' : 'h2', v, { show: true })], meta: { ab: 'I', competence: 'verfahren' } };
  }
  function calcCheck(task, ans) {
    const d = task.data, a = ans || [], q = a[0], r = d.withR ? a[1] : 0;
    if (q === d.q && (r || 0) === d.r) return res(true);
    return res(false, judgeDiv(d.n, d.d, q, r));
  }
  function calcRender(stage, task, ctx, upto) {
    const d = task.data;
    mount(stage, ctx);
    cur.targets = d.withR ? [slotEl(), slotEl()] : [slotEl()];
    cur.host = h('div', { class: 'c7-schemehost' });
    cur.host.append(scheme(d.n, d.d, upto == null ? -1 : upto, cur.targets[0], d.withR ? h('span', { class: 'c7-rbox' }, h('span', { class: 'c7-rlabel', text: 'R' }), cur.targets[1]) : undefined));
    cur.views = h('div', { class: 'c7-views' }, cur.host);
    cur.wrap.append(cur.views);
  }
  function showAll(task) {
    const d = task.data, txt = x => h('span', { class: 'c7-sol', text: F(x) });
    cur.host.replaceChildren(scheme(d.n, d.d, 99, txt(d.q), d.withR ? h('span', { class: 'c7-rbox' }, h('span', { class: 'c7-rlabel', text: 'R' }), txt(d.r)) : undefined));
  }
  const calcBase = id => ({
    check: calcCheck,
    brief: ans => (ans || []).join(' R '),
    solve: task => task.solution,
    label: task => task.data.n + ' : ' + task.data.d,
    praise: task => T(task.data.r ? 'ok.r' : 'ok', task.data.vars),
    input: (entry, task, submit) => slotsInto(entry, task.solution.length, submit, 6, cur.targets),
    applyHint(hi, task) { const a = hi.action || {}; if (a.leiste && !cur.wrap.querySelector('.c7-leiste')) cur.views.append(leiste(task.data.d)); if (a.show) showAll(task); },
    resultText: resultText(id)
  });

  /* =====================================================================================================
     1  Verteilen mit Material (P1): Schritt für Schritt verteilen und umtauschen – Teller und Schema zeigen denselben Schritt
     ===================================================================================================== */
  const verteilen = Object.assign(calcBase('verteilen'), {
    generate: (level, lp, rng) => calcTask('ve', level, lp, rng, 'p.verteilen'),
    render(stage, task, ctx) {
      const d = task.data, st = steps(d.n, d.d);
      calcRender(stage, task, ctx, 0);
      const mat = h('div', { class: 'c7-mathost' }), btn = h('button', { type: 'button', class: 'btn c7-next', text: T('step.next') });
      cur.views.prepend(mat);
      cur.k = 0;
      const draw = () => {
        mat.replaceChildren(plates(d.n, d.d, cur.k));
        cur.host.replaceChildren(scheme(d.n, d.d, cur.k, cur.targets[0], d.withR ? h('span', { class: 'c7-rbox' }, h('span', { class: 'c7-rlabel', text: 'R' }), cur.targets[1]) : undefined));
        btn.hidden = cur.k >= st.length - 1;
        LA.app.view = { k: cur.k, material: material(d.n, d.d, cur.k), step: st[cur.k] };
      };
      btn.onclick = () => { cur.k = Math.min(cur.k + 1, st.length - 1); draw(); };
      cur.zone.append(btn);
      draw();
    }
  });

  /* =====================================================================================================
     2  Begleitet rechnen (P2): Schritte mit Sprechweise, Einmaleins-Leiste dabei · 3 Selbst rechnen (P4)
     ===================================================================================================== */
  const begleitet = Object.assign(calcBase('begleitet'), {
    generate: (level, lp, rng) => calcTask('be', level, lp, rng, 'p.begleitet'),
    render(stage, task, ctx) {
      const d = task.data, st = steps(d.n, d.d);
      calcRender(stage, task, ctx, 0);
      cur.views.append(leiste(d.d));
      const list = h('ol', { class: 'c7-steps' }), btn = h('button', { type: 'button', class: 'btn c7-next', text: T('step.next') });
      let k = 0;
      const draw = () => {
        list.append(h('li', { text: sayStep(d.n, d.d, st[k], k === st.length - 1) }));
        cur.host.replaceChildren(scheme(d.n, d.d, k, cur.targets[0], d.withR ? h('span', { class: 'c7-rbox' }, h('span', { class: 'c7-rlabel', text: 'R' }), cur.targets[1]) : undefined));
        btn.hidden = k >= st.length - 1; LA.app.step = k;
      };
      btn.onclick = () => { k = Math.min(k + 1, st.length - 1); draw(); };
      cur.views.append(h('div', { class: 'c7-guide' }, btn, list));
      draw();
    }
  });
  const selbst = Object.assign(calcBase('selbst'), {
    generate: (level, lp, rng) => calcTask('se', level, lp, rng),
    render(stage, task, ctx) { calcRender(stage, task, ctx); }
  });

  /* =====================================================================================================
     4  Stellenzahl vorhersagen (P4, AB II) · 5 Nullen im Quotienten · 7 Durch Zehnerzahlen
     ===================================================================================================== */
  const stellen = {
    generate(level, lp, rng) {
      const x = gen(level, lp, rng), D = divide(x.n, x.d), first = String(x.n).slice(0, D.steps[0].end + 1), v = { n: F(x.n), d: x.d, len: D.len, first, fl: first.length, est: F(round1(x.n)) };
      return { key: 'st' + x.n + ':' + x.d, prompt: T('p.stellen', v), data: Object.assign({ vars: v }, x, { len: D.len }), answerType: 'number', solution: D.len, maxLen: 1,
        hints: [hint(1, 'st.h1', v, {}), hint(2, 'st.h2', v, {})], meta: { ab: 'II', competence: 'verstehen' } };
    },
    check: (task, ans) => (Number(ans) === task.solution ? res(true) : res(false, 'STELLENZAHL')),
    solve: task => task.solution,
    label: task => 'Stellenzahl von ' + task.data.n + ' : ' + task.data.d,
    praise: task => T('st.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'c7-term', text: task.data.vars.n + ' : ' + task.data.d + ' = ?' })); },
    resultText: resultText('stellen')
  };
  const nullen = Object.assign(calcBase('nullen'), {
    generate: (level, lp, rng) => { const t = calcTask('nu', 3, lp, rng, 'p.nullen'); t.meta.ab = 'II'; t.hints[0] = hint(1, 'nu.h1', t.data.vars, { leiste: true }); return t; },
    render(stage, task, ctx) { calcRender(stage, task, ctx); }
  });
  const zehner = Object.assign(calcBase('zehner'), {
    generate: (level, lp, rng) => { const t = calcTask('ze', 6, lp, rng, 'p.zehner'); t.meta.ab = 'II'; t.hints[0] = hint(1, 'ze.h1', t.data.vars, {}); return t; },
    render(stage, task, ctx) { calcRender(stage, task, ctx); }
  });

  /* =====================================================================================================
     6  Mit Rest und Probe (AB I/II): q · d + r = n
     ===================================================================================================== */
  const probe = {
    generate(level, lp, rng) {
      let x; do x = gen(level === 4 ? 4 : 2, lp, rng); while (x.r === 0);
      const v = { n: F(x.n), d: x.d, q: F(x.q), r: x.r, m: F(x.q * x.d) };
      return { key: 'pr' + x.n + ':' + x.d, prompt: T('p.probe', v), data: Object.assign({ vars: v }, x), answerType: 'component', solution: [x.q, x.r, x.n],
        hints: [hint(1, 'pr.h1', v, {}), hint(2, 'pr.h2', v, {})], meta: { ab: 'II', competence: 'probe' } };
    },
    check(task, ans) {
      const d = task.data, [q, r, p] = ans || [];
      if (q === d.q && r === d.r && p === d.n) return res(true);
      if (q === d.q && r === d.r && p === d.q * d.d) return res(false, 'PROBE_OHNE_REST');
      if (q !== d.q || r !== d.r) return res(false, judgeDiv(d.n, d.d, q, r));
      return res(false);
    },
    brief: ans => (ans || []).join(' | '),
    solve: task => task.solution,
    label: task => task.data.n + ' : ' + task.data.d + ' mit Probe',
    praise: task => T('pr.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.targets = [slotEl(), slotEl(), slotEl()];
      cur.wrap.append(h('div', { class: 'c7-work' },
        h('div', { class: 'c7-wline' }, h('span', { text: d.vars.n + ' : ' + d.d + ' =' }), cur.targets[0], h('span', { text: 'R' }), cur.targets[1]),
        h('div', { class: 'c7-wline' }, h('span', { text: T('pr.label') }), h('span', { class: 'c7-qcopy', text: '□ · ' + d.d + ' + □ =' }), cur.targets[2])));
    },
    input: (entry, task, submit) => slotsInto(entry, 3, submit, 6, cur.targets),
    resultText: resultText('probe')
  };

  /* =====================================================================================================
     8  Fehlerdetektiv (AB II)
     ===================================================================================================== */
  const DFEHLER = ['NULL_IM_QUOTIENT', 'REST_ZU_GROSS', 'HERUNTERHOLEN'];
  const detektiv = {
    generate(level, lp, rng) {
      for (;;) {
        const type = rng.pick(DFEHLER), x = gen(type === 'NULL_IM_QUOTIENT' ? 3 : type === 'REST_ZU_GROSS' ? 2 : 4, lp, rng);
        let q, r;
        if (type === 'NULL_IM_QUOTIENT') { q = Number(String(x.q).replace(/0/g, '')); r = x.r; }
        else if (type === 'REST_ZU_GROSS') { if (x.q % 10 === 0) continue; q = x.q - 1; r = x.r + x.d; }
        else { const s = String(x.n), first = steps(x.n, x.d)[0].end, i = rng.int(first + 1, s.length - 1); q = Math.floor(Number(s.slice(0, i) + s.slice(i + 1)) / x.d); r = null; }
        if (q === x.q || judgeDiv(x.n, x.d, q, r == null ? x.r : r) !== type) continue;
        const v = { n: F(x.n), d: x.d, shown: F(q) + (r ? ' R ' + r : ''), q: F(x.q) + (x.r ? ' R ' + x.r : '') };
        const order = rng.shuffle(DFEHLER.slice());
        return { key: 'de' + type + x.n + ':' + x.d, kind: type, prompt: T('de.p', v), data: Object.assign({ shownQ: q, shownR: r, type, vars: v }, x), answerType: 'choice', solution: type,
          choices: order.map(c => ({ value: c, label: T('err.' + c) })), hints: [hint(1, 'de.h1', v, {}), hint(2, 'de.h2.' + type, v, {})], meta: { ab: 'II', competence: 'verstehen' } };
      }
    },
    check: (task, ans) => res(ans === task.solution),
    solve: task => task.solution,
    label: task => 'Detektiv: ' + task.data.n + ' : ' + task.data.d + ' = ' + task.data.vars.shown,
    praise: task => T('de.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'c7-file' }, h('div', { class: 'c7-fhead', text: T('de.file') }), h('div', { class: 'c7-term', text: task.data.vars.n + ' : ' + task.data.d + ' = ' + task.data.vars.shown }))); },
    resultText: resultText('detektiv')
  };

  /* =====================================================================================================
     10  Forscher (Fuchs, AB III)
     ===================================================================================================== */
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['kleinste', 'anzahl', 'zyklus']), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'zyklus') {
        const k = rng.int(2, 6), order = rng.shuffle(['a', 'b', 'c']), v = { k, p: F(142857 * k) };
        return { key: 'zy' + k + order.join(''), kind, prompt: T('fo.zy.p', v), data: { k, vars: v }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.zy.' + o, v) })), hints: [hint(1, 'fo.zy.h1', v, {}), hint(2, 'fo.zy.h2', v, {})], meta };
      }
      const rest = 1, ds = rng.pick([[2, 3, 4, 5, 6], [2, 3, 4], [3, 4, 5], [2, 5, 7]]), l = ds.reduce((a, b) => a * b / gcd(a, b), 1);
      const all = []; for (let x = 1000; x <= 9999; x++) if (ds.every(dd => x % dd === rest)) all.push(x);
      const v = { list: ds.join(', '), r: rest, l, k: all.length, min: F(all[0]) };
      return { key: kind + ds.join(''), kind, prompt: T('fo.' + kind + '.p', v), data: { ds, rest, all: all.length, min: all[0], vars: v }, answerType: 'number', solution: kind === 'kleinste' ? all[0] : all.length, maxLen: 4,
        hints: [hint(1, 'fo.rest.h1', v, {}), hint(2, 'fo.' + kind + '.h2', v, {})], meta };
    },
    check: (task, ans) => (task.kind === 'zyklus' ? res(ans === 'a') : res(Number(LA.unfmt(ans)) === task.solution)),
    solve: task => task.solution,
    label: task => (task.kind === 'zyklus' ? '142 857 · ' + task.data.k : (task.kind === 'kleinste' ? 'Kleinste' : 'Anzahl') + ' vierstellige Zahl(en) mit Rest 1 bei ' + task.data.ds.join(', ')),
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'c7-term', text: task.kind === 'zyklus' ? '142 857 · ' + task.data.k + ' = ' + task.data.vars.p : '? : ' + task.data.ds.join(' / ') + ' → Rest 1' })); },
    resultText: resultText('forscher')
  };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);

  /* =====================================================================================================
     9  Rest-Rennen (zu zweit): dieselbe Zahl, jedes Kind wählt einen Divisor 2–9, Punkte = Rest
     ===================================================================================================== */
  function rennen(box, ctx) {
    box.classList.add('c7-rennen');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), num = h('div', { class: 'c7-term' }), pick = h('div', { class: 'c7-picks', role: 'group' }), score = h('p', { class: 'c7-score' }), ctrl = h('div', { class: 'c7-ctrl' });
    box.append(say, num, pick, ctrl, score);
    let st;
    const pub = () => { LA.app.rennen = JSON.parse(JSON.stringify(st)); };
    const draw = () => {
      num.textContent = F(st.n);
      pick.replaceChildren(...range(2, 9).map(dd => h('button', { type: 'button', class: 'btn c7-div', text: ': ' + dd, disabled: st.phase !== 'pick' || st.used.includes(dd), onclick: () => choose(dd) })));
      score.textContent = T('re.score', { a: st.points[0], b: st.points[1], round: st.round });
      ctrl.replaceChildren(st.phase === 'done' ? h('button', { type: 'button', class: 'btn btn-primary c7-weiter', text: st.round >= 5 && st.turn === 1 ? T('re.neu') : T('re.weiter'), onclick: nextTurn }) : '');
      pub();
    };
    const choose = dd => { const r = st.n % dd; st.points[st.turn] += r; st.used.push(dd); st.phase = 'done'; say.textContent = T('re.ergebnis', { p: st.turn + 1, n: F(st.n), d: dd, q: F(Math.floor(st.n / dd)), r }); draw(); };
    function nextTurn() {
      if (st.turn === 1 && st.round >= 5) { start(); return; }
      if (st.turn === 1) { st.round++; st.n = rng.int(100, 999); st.used = []; }
      st.turn = 1 - st.turn; st.phase = 'pick'; say.textContent = T('re.zug', { p: st.turn + 1 }); draw();
    }
    function start() { st = { n: rng.int(100, 999), turn: 0, points: [0, 0], round: 1, used: [], phase: 'pick' }; say.textContent = T('re.zug', { p: 1 }); draw(); }
    LA.shell.currentText = () => say.textContent;
    start();
  }

  LA.app = {
    steps, divide, material, judgeDiv, sayStep, gen, round1,      // für Tests
    modes: { verteilen, begleitet, selbst, stellen, nullen, probe, zehner, detektiv, rennen: { free: rennen }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
