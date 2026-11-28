/* C4 Aufteilen und Verteilen – App-Karte C4 in LERNAPPS.md.
   Übungsformen: verteilen (Teller) · aufteilen (Tüten) · zuordnen · denmal · rest · restekoenig (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const THINGS = ['Bonbons', 'Murmeln', 'Nüsse', 'Kekse'];

  /** Divisionsaufgabe n : k = q Rest r. kind: 'v' Verteilen (k Teller, höchstens 6) · 'a' Aufteilen (q Tüten, höchstens 6) · 'c' nur rechnen */
  function gen(level, lp, rng, kind) {
    const F = lp === 'F';
    for (;;) {
      let k, q, r = 0;
      if (level === 1) { k = rng.int(2, 3); q = rng.int(2, F ? 5 : 8); }
      else if (level === 2) { k = rng.int(2, 5); q = rng.int(2, 5); }
      else if (level === 5) { k = rng.pick(F ? [2, 4, 5] : [2, 3, 4, 5, 6, 7, 8, 9]); q = 10 * rng.int(1, 9); }
      else {
        k = kind === 'c' ? rng.pick(F ? [2, 5, 10, 3, 4] : [2, 3, 4, 5, 6, 7, 8, 9, 10]) : kind === 'v' ? rng.int(2, F ? 4 : 6) : rng.int(2, F ? 5 : 10);
        q = kind === 'a' ? rng.int(2, F ? 5 : 6) : rng.int(2, kind === 'c' ? 10 : 9);
        if (level === 4) r = rng.int(1, k - 1);
      }
      const n = q * k + r;
      if (kind !== 'c' && n > (F ? 25 : 40)) continue;
      if (level === 5 && n > 810) continue;
      return { n, k, q, r };
    }
  }
  const near = (a, x) => (Math.abs(a - x) === 1 ? 'Z±1' : undefined);
  /** Prüfung einer Antwort [q] oder [q, r] */
  function judge(d, row) {
    const q = row[0], r = d.r ? row[1] : 0;
    if (q === d.q && r === d.r) return res(true);
    if (d.r && Number.isFinite(q) && Number.isFinite(r) && q >= 0 && q * d.k + r === d.n && r >= d.k) return res(false, 'REST_ZU_GROSS');
    if (q === d.k && d.k !== d.q) return res(false, 'GRUPPEN_VS_GROESSE');
    return res(false, r === d.r ? near(q, d.q) : undefined);
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'c4-mat' }), zone = h('div', { class: 'c4-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx };
    ctx.onLeave(() => zone.remove());
    return cur;
  }
  function slotInput(entry, tpl, submit, maxLen) {
    tpl.maxLen = maxLen;
    const api = LA.inputs.slots(entry, tpl.length, submit, null, tpl), box = entry.querySelector('.slots');
    if (box) cur.wrap.append(box);
    const sol = api.solution; api.solution = t => sol(t.solution);      // die Schale übergibt die Aufgabe
    return api;
  }
  const item = cls => h('span', { class: 'c4-item' + (cls || '') });
  /** Material: Vorrat und Teller (Verteilen) oder Tüten (Aufteilen) */
  function material(task, mode) {
    const d = task.data, st = cur.st = mode === 'v' ? { pool: d.n, plates: new Array(d.k).fill(0) } : { pool: d.n, bags: 0 };
    const pool = h('div', { class: 'c4-pool' }), area = h('div', { class: 'c4-area c4-' + mode }), bar = h('div', { class: 'c4-tools' });
    cur.wrap.append(pool, area, bar); cur.bar = bar;
    const draw = () => {
      pool.replaceChildren(...range(1, st.pool).map(i => item(i % 5 === 0 ? ' c4-gap' : '')));
      pool.setAttribute('aria-label', T('ve.pool', { c: st.pool }));
      if (mode === 'v') area.replaceChildren(...st.plates.map((c, i) => h('button', { type: 'button', class: 'c4-plate', 'aria-label': T('ve.plate', { i: i + 1, c }), disabled: !!cur.locked || !st.pool, onclick: () => { if (st.pool > 0 && !cur.locked) { st.plates[i]++; st.pool--; draw(); } } }, range(1, c).map(() => item()))));
      else area.replaceChildren(...range(1, st.bags).map(i => h('div', { class: 'c4-bag', role: 'img', 'aria-label': T('au.bag', { i }) }, range(1, d.k).map(() => item()))));
      main.disabled = !!cur.locked || st.pool < d.k;
      LA.app.mat = JSON.parse(JSON.stringify(st));
    };
    const main = h('button', { type: 'button', class: 'btn btn-primary c4-btn', text: T(mode === 'v' ? 've.round' : 'au.fill'), onclick: () => { if (cur.locked || st.pool < d.k) return; if (mode === 'v') { st.plates = st.plates.map(c => c + 1); st.pool -= d.k; } else { st.bags++; st.pool -= d.k; } draw(); } });
    const back = h('button', { type: 'button', class: 'btn c4-btn', text: T('ve.back'), onclick: () => { if (cur.locked) return; st.pool = d.n; if (mode === 'v') st.plates.fill(0); else st.bags = 0; draw(); } });
    bar.append(main, back);
    cur.draw = draw;
    cur.solveMat = () => { st.pool = d.r; if (mode === 'v') st.plates.fill(d.q); else st.bags = d.q; cur.locked = true; bar.hidden = true; draw(); };
    draw();
  }

  /* =====================================================================================================
     1  Verteilen an Teller · 2  Aufteilen in Tüten (P1, AB I)
     ===================================================================================================== */
  function matMode(modeId, kind) {
    const pre = kind === 'v' ? 've' : 'au';
    const mode = {
      generate(level, lp, rng) {
        const d = gen(level, lp, rng, kind), v = Object.assign({ ding: rng.pick(THINGS) }, d), rs = d.r ? '.rest' : '';
        return { key: kind + d.n + ':' + d.k, prompt: T(pre + '.p' + rs, v), data: Object.assign({ vars: v }, d), answerType: 'component', solution: [d.r ? [d.q, d.r] : [d.q]],
          hints: [hint(1, pre + '.h1', v, {}), hint(2, pre + '.h2' + rs, v, { show: true })], meta: { ab: 'I', competence: 'vorstellung' } };
      },
      check: (task, ans) => judge(task.data, (ans || [])[0] || []),
      brief: (ans, task) => { const r = (ans || [])[0] || []; return task.data.n + ' : ' + task.data.k + ' = ' + (r[0] == null ? '–' : r[0]) + (task.data.r ? ' R ' + (r[1] == null ? '–' : r[1]) : ''); },
      solve: task => task.solution,
      label: task => (kind === 'v' ? 'Verteilen: ' : 'Aufteilen: ') + task.data.n + ' : ' + task.data.k,
      praise: task => T('ve.ok' + (task.data.r ? '.rest' : ''), task.data.vars),
      render(stage, task, ctx) { mount(stage, ctx); material(task, kind); },
      input: (entry, task, submit) => slotInput(entry, [[String(task.data.n), ':', String(task.data.k), '=', '_'].concat(task.data.r ? ['R', '_'] : [])], submit, 2),
      applyHint(hi) { if ((hi.action || {}).show) cur.solveMat(); },
      afterOk() { cur.solveMat(); },
      resultText: resultText(modeId)
    };
    return mode;
  }
  const verteilen = matMode('verteilen', 'v'), aufteilen = matMode('aufteilen', 'a');

  /* =====================================================================================================
     3  Aufteilen oder Verteilen? (P2, AB II) – beide Grundvorstellungen gleich häufig
     ===================================================================================================== */
  const zuordnen = {
    generate(level, lp, rng) {
      const kind = rng.chance(0.5) ? 'v' : 'a', d = gen(Math.min(level, 3), lp, rng, kind), v = Object.assign({ ding: rng.pick(THINGS) }, d), alt = lp !== 'F' && rng.chance(0.4) ? '2' : '';
      const order = rng.chance(0.5) ? ['v', 'a'] : ['a', 'v'], story = T('zu.story.' + kind + alt, v);
      return { key: 'zu' + kind + alt + d.n + ':' + d.k + order[0], kind, prompt: T('zu.p'), data: Object.assign({ story, vars: v }, d), answerType: 'choice', solution: kind,
        choices: order.map(o => ({ value: o, label: T('zu.' + o) })), hints: [hint(1, 'zu.h1', v, {}), hint(2, 'zu.h2.' + kind, v, {})], meta: { ab: 'II', competence: 'zuordnen' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, 'GRUPPEN_VS_GROESSE')),
    solve: task => task.solution,
    label: task => (task.kind === 'v' ? 'Verteilen' : 'Aufteilen') + ' erkennen: ' + task.data.n + ' : ' + task.data.k,
    praise: task => T('zu.ok.' + task.kind, task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('p', { class: 'c4-story', text: task.data.story })); },
    resultText: resultText('zuordnen')
  };

  /* =====================================================================================================
     4  Geteilt, denn mal (P4, AB I)
     ===================================================================================================== */
  const denmal = {
    generate(level, lp, rng) {
      const d = gen(level, lp, rng, 'c'), v = Object.assign({ nz: d.n / 10 }, d);
      return { key: 'dm' + d.n + ':' + d.k, prompt: T('dm.p'), data: Object.assign({ vars: v }, d), answerType: 'component', solution: [[d.q], [d.q]],
        hints: [hint(1, level === 5 ? 'dm.h1.z' : 'dm.h1', v, {}), hint(2, 'dm.h2', v, {})], meta: { ab: 'I', competence: 'denmal' } };
    },
    check(task, ans) {
      const d = task.data, a = ((ans || [])[0] || [])[0], b = ((ans || [])[1] || [])[0];
      if (a === d.q && b === d.q) return res(true);
      if (a === d.q || b === d.n || b === d.k || a === d.n * d.k || a === d.n - d.k) return res(false, 'UMKEHR_FALSCH');
      return res(false, a === b ? near(a, d.q) : 'UMKEHR_FALSCH');
    },
    brief: (ans, task) => task.data.n + ' : ' + task.data.k + ' = ' + ((ans || [])[0] || ['–'])[0] + ', ' + ((ans || [])[1] || ['–'])[0] + ' · ' + task.data.k + ' = ' + task.data.n,
    solve: task => task.solution,
    label: task => task.data.n + ' : ' + task.data.k + ', denn _ · ' + task.data.k,
    praise: task => T('dm.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.classList.add('c4-denn'); },
    input(entry, task, submit) { const d = task.data, api = slotInput(entry, [[String(d.n), ':', String(d.k), '=', '_'], ['_', '·', String(d.k), '=', String(d.n)]], submit, 3), rows = cur.wrap.querySelectorAll('.slot-row'); if (rows[1]) rows[1].before(h('p', { class: 'c4-dennword', text: T('dm.denn') })); return api; },
    resultText: resultText('denmal')
  };

  /* =====================================================================================================
     5  Rest-Rätsel (P4, AB II)
     ===================================================================================================== */
  const rest = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || (rng.chance(0.5) ? 'welche' : 'rechne'), meta = { ab: 'II', competence: 'rest' };
      if (kind === 'rechne') {
        const d = gen(4, lp, rng, 'c'), v = Object.assign({ m: d.q * d.k }, d);
        return { key: 'rr' + d.n + ':' + d.k, kind, prompt: T('re.rechne.p', v), data: Object.assign({ vars: v }, d), answerType: 'component', solution: [[d.q, d.r]],
          hints: [hint(1, 're.rechne.h1', v, {}), hint(2, 're.rechne.h2', v, {})], meta };
      }
      const k = rng.pick(lp === 'F' ? [2, 3, 5] : [3, 4, 5, 6, 7, 8, 9]), r = rng.int(1, k - 1), good = rng.shuffle(range(1, 9)).slice(0, rng.int(2, 3)).map(q => q * k + r), set = new Set(good);
      for (let i = 0; set.size < 6 && i < 300; i++) { const x = rng.int(k + 1, 10 * k); if (x % k !== r) set.add(x); }
      const nums = [...set].sort((a, b) => a - b), sol = nums.filter(x => x % k === r), v = { k, r, list: sol.join(', ') };
      return { key: 'rw' + k + ':' + r + ':' + nums.join('-'), kind, prompt: T('re.welche.p', v), data: { k, r, nums, vars: v }, answerType: 'multi', solution: sol,
        hints: [hint(1, 're.welche.h1', v, {}), hint(2, 're.welche.h2', v, {})], meta };
    },
    check(task, ans) { if (task.kind === 'rechne') return judge(task.data, (ans || [])[0] || []); const s = task.solution; return res(ans.length === s.length && ans.every((x, i) => x === s[i])); },
    brief: (ans, task) => (task.kind === 'rechne' ? task.data.n + ' : ' + task.data.k + ' = ' + ((ans || [])[0] || []).join(' R ') : (ans.length ? ans.join(', ') : 'nichts gewählt')),
    solve: task => task.solution,
    label: task => (task.kind === 'rechne' ? task.data.n + ' : ' + task.data.k + ' mit Rest' : 'Rest ' + task.data.r + ' beim Teilen durch ' + task.data.k),
    praise: task => (task.kind === 'rechne' ? T('ve.ok.rest', task.data.vars) : T('re.welche.ok', task.data.vars)),
    variant: (task, rng, lp) => rest.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { mount(stage, ctx); if (task.kind === 'welche') cur.wrap.append(h('div', { class: 'c4-term', text: '? : ' + task.data.k + ' = … R ' + task.data.r })); },
    input(entry, task, submit) {
      if (task.kind === 'rechne') return slotInput(entry, [[String(task.data.n), ':', String(task.data.k), '=', '_', 'R', '_']], submit, 2);
      const api = LA.inputs.multi(entry, task.data.nums, submit), sol = api.solution; api.solution = t => sol(t.solution); return api;
    },
    resultText: resultText('rest')
  };

  /* =====================================================================================================
     6  Restekönig (zu zweit): würfeln, Divisor wählen, der Rest sind Punkte
     ===================================================================================================== */
  function restekoenig(box, ctx) {
    box.classList.add('c4-rk');
    const ROUNDS = 5, DIVS = [2, 3, 4, 5, 6, 7, 8, 9];
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), score = [h('span', { class: 'c4-score' }), h('span', { class: 'c4-score' })], rollBtn = h('button', { type: 'button', class: 'btn btn-primary', text: T('rk.roll') });
    const dice = h('div', { class: 'c4-dice', 'aria-hidden': 'true' }), divs = h('div', { class: 'c4-divs', role: 'group' }), term = h('div', { class: 'c4-term c4-rkterm', 'aria-live': 'polite' });
    box.append(h('div', { class: 'c4-rktop' }, say, h('div', { class: 'c4-scores' }, score), rollBtn), dice, divs, term);
    let rng, turn, n, pts, moves, over, last;
    const draw = () => {
      score.forEach((s, p) => { s.textContent = T('rk.player', { p: p + 1, n: pts[p] }); s.classList.toggle('is-turn', p === turn && !over); });
      dice.replaceChildren(...(n ? String(n).split('').map(x => h('span', { class: 'c4-die', text: x })) : []));
      divs.replaceChildren(...DIVS.map(d => h('button', { type: 'button', class: 'btn c4-div', 'aria-label': T('rk.div', { d }), text: ': ' + d, disabled: !n || over, onclick: () => choose(d) })));
      rollBtn.hidden = !!n && !over; rollBtn.textContent = T(over ? 'rk.again' : 'rk.roll');
      term.textContent = last ? last.n + ' : ' + last.d + ' = ' + last.q + (last.r ? ' R ' + last.r : '') : '';
      LA.app.rk = { turn, n, pts: pts.slice(), moves, over, last };
    };
    const choose = d => {
      if (!n || over) return;
      const q = Math.floor(n / d), r = n % d, p = turn;
      pts[p] += r; last = { n, d, q, r, p }; moves++; n = null; turn = 1 - turn;
      const text = T(r ? 'rk.result' : 'rk.result.0', { n: last.n, d, q, r, p: p + 1 });
      if (moves >= 2 * ROUNDS) { over = true; say.textContent = text + ' ' + T('rk.end', { a: pts[0], b: pts[1] }); LA.feedback.tone(); }
      else say.textContent = text + ' ' + T('rk.wait', { p: turn + 1 });
      draw();
    };
    const start = () => { rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff)); turn = 0; n = null; pts = [0, 0]; moves = 0; over = false; last = null; say.textContent = T('rk.p') + ' ' + T('rk.wait', { p: 1 }); draw(); };
    rollBtn.onclick = () => { if (over) return start(); if (n) return; n = 10 * rng.int(1, 6) + rng.int(1, 6); say.textContent = T('rk.turn', { p: turn + 1, n }); draw(); };
    start();
  }

  /* =====================================================================================================
     7  Teiler-Forscher (Fuchs, AB III)
     ===================================================================================================== */
  const FO = ['teiler', 'warum', 'anzahl', 'reste', 'max'];
  const PAIRS = [[2, 3], [2, 5], [3, 4], [2, 4], [3, 5], [4, 6]];
  const lcm = (a, b) => { let x = a; while (x % b) x += a; return x; };
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'teiler') {
        const [a, b] = rng.pick(PAIRS), m = lcm(a, b), good = rng.shuffle(range(1, Math.floor(60 / m))).slice(0, rng.int(2, 3)).map(x => x * m), set = new Set(good);
        // Ablenker: nur durch eine der beiden Zahlen teilbar (oder durch keine)
        for (let i = 0; set.size < 6 && i < 300; i++) { const x = rng.chance(0.7) ? rng.pick([a, b]) * rng.int(2, 12) : rng.int(7, 60); if (x % m !== 0 && x <= 60) set.add(x); }
        const nums = [...set].sort((x, y) => x - y), sol = nums.filter(x => x % a === 0 && x % b === 0), v = { a, b, list: sol.join(', ') };
        return { key: 'teiler' + a + b + ':' + nums.join('-'), kind, prompt: T('fo.teiler.p', v), data: { a, b, nums, vars: v }, answerType: 'multi', solution: sol,
          hints: [hint(1, 'fo.teiler.h1', v, {}), hint(2, 'fo.teiler.h2', v, {})], meta };
      }
      if (kind === 'warum') {
        const order = rng.shuffle(['a', 'b', 'c']), max = rng.pick([40, 50, 60]), v = { list: range(1, Math.floor(max / 12)).map(x => 12 * x).join(', '), max };
        return { key: 'warum' + max + order.join(''), kind, prompt: T('fo.warum.p', v), data: { max, vars: v }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.warum.' + o, v) })), hints: [hint(1, 'fo.warum.h1', v, {}), hint(2, 'fo.warum.h2', v, {})], meta };
      }
      if (kind === 'anzahl') {
        const [a, b] = rng.pick(PAIRS), m = lcm(a, b), max = rng.pick([30, 40, 50, 60]), list = range(1, Math.floor(max / m)).map(x => x * m), v = { a, b, max, s: list.length, list: list.join(', ') };
        return { key: 'anzahl' + a + b + ':' + max, kind, prompt: T('fo.anzahl.p', v), data: { a, b, max, vars: v }, answerType: 'number', solution: list.length, maxLen: 2,
          hints: [hint(1, 'fo.anzahl.h1', v, {}), hint(2, 'fo.anzahl.h2', v, {})], meta };
      }
      const k = rng.int(3, kind === 'reste' ? 7 : 9);
      if (kind === 'reste') {
        const nums = range(0, k + 2).filter(x => x < k || x === k || rng.chance(0.7)).slice(0, 12), sol = nums.filter(x => x < k), v = { k, list: sol.join(', ') };
        return { key: 'reste' + k + ':' + nums.length, kind, prompt: T('fo.reste.p', v), data: { k, nums, vars: v }, answerType: 'multi', solution: sol,
          hints: [hint(1, 'fo.reste.h1', v, {}), hint(2, 'fo.reste.h2', v, {})], meta };
      }
      const q = rng.int(2, 6), v = { k, s: k - 1, q, n: q * k + k - 1 };
      return { key: 'max' + k + ':' + q, kind, prompt: T('fo.max.p', v), data: { k, vars: v }, answerType: 'number', solution: k - 1, maxLen: 2,
        hints: [hint(1, 'fo.max.h1', v, {}), hint(2, 'fo.max.h2', v, {})], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'warum') return res(ans === 'a');
      if (k === 'anzahl') return res(Number(ans) === task.solution);
      if (k === 'max') { const a = Number(ans); return a === task.solution ? res(true) : res(false, a >= task.data.k ? 'REST_ZU_GROSS' : undefined); }
      const s = task.solution;
      if (ans.length === s.length && ans.every((x, i) => x === s[i])) return res(true);
      return res(false, k === 'reste' && ans.some(x => x >= task.data.k) ? 'REST_ZU_GROSS' : undefined);
    },
    brief: ans => (Array.isArray(ans) ? (ans.length ? ans.join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { teiler: 'Finde alle Zahlen, teilbar durch ' + d.a + ' und ' + d.b, warum: 'Begründe: teilbar durch 2, 3 und 4', anzahl: 'Anzahl bis ' + d.max + ', teilbar durch ' + d.a + ' und ' + d.b, reste: 'Finde alle Reste beim Teilen durch ' + d.k, max: 'Größter Rest beim Teilen durch ' + d.k }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { const d = task.data, k = task.kind; mount(stage, ctx); cur.wrap.append(h('div', { class: 'c4-term', text: k === 'teiler' || k === 'anzahl' ? ': ' + d.a + '   und   : ' + d.b : k === 'warum' ? ': 2   : 3   : 4' : '? : ' + d.k + ' = … R ?' })); },
    input(entry, task, submit) { const api = LA.inputs.multi(entry, task.data.nums, submit), sol = api.solution; api.solution = t => sol(t.solution); return api; },
    resultText: resultText('forscher')
  };

  LA.app = { modes: { verteilen, aufteilen, zuordnen, denmal, rest, restekoenig: { free: restekoenig }, forscher }, gen, judge, lcm };
})(typeof globalThis !== 'undefined' ? globalThis : this);
