/* C2 Punktefeld mit Malwinkel – App-Karte C2 in LERNAPPS.md.
   Übungsformen: erkunden · zeige · siehst · kern · zerlegen · nachbar · augenzu · reihe · duell (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, DF = LA.DotField;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const FACTOR = { 1: [2, 5, 10], 3: [4, 8], 4: [3, 6], 5: [9, 7] };
  /** Zahl der Reihe einer Stufe (Stufe 6: beliebig, Stufe 2: Quadrat → null) */
  const rowOf = (level, rng) => (FACTOR[level] ? rng.pick(FACTOR[level]) : rng.int(2, 10));
  /** Malaufgabe r · c einer Stufe: r Reihen mit je c Punkten (Stufe 7: je c Zehnerstreifen) */
  function pair(level, rng) {
    if (level === 2) { const q = rng.int(2, 10); return { r: q, c: q, unit: 1 }; }
    if (level === 7) return { r: rng.int(2, 9), c: rng.int(2, 9), unit: 10 };
    const f = rowOf(level, rng), o = rng.int(2, 10);
    return rng.chance(0.5) ? { r: f, c: o, unit: 1 } : { r: o, c: f, unit: 1 };
  }
  const V = (r, c, unit) => ({ r, c, cu: c * (unit || 1), p: r * c * (unit || 1) });
  /** Fehlertyp für ein falsches Ergebnis a von r · cu */
  const prodError = (r, cu, a) => (a === r + cu ? 'ADDIERT_FAKTOREN' : Math.abs(a - r * cu) === cu || Math.abs(a - r * cu) === r ? 'REIHE_VERSPRUNG' : undefined);
  /** nächste Kernaufgabe (Blitz) zu r: [k, Abstand] – 2, 5 und 10 mal */
  const blitz = r => ({ 3: [2, 1], 4: [5, -1], 6: [5, 1], 7: [5, 2], 8: [10, -2], 9: [10, -1] }[r]);

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx, o) {
    const wrap = h('div', { class: 'c2-mat' }), zone = h('div', { class: 'c2-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx };
    if (o) cur.f = new DF(wrap, o);
    ctx.onLeave(() => { if (cur.f) cur.f.destroy(); zone.remove(); });
    return cur.f;
  }
  const doneInput = (entry, submit, getAnswer) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => cur.f && cur.f.setInteractive(false) });
  function slotInput(entry, rows, submit, solution, maxLen) {
    if (maxLen) rows.maxLen = maxLen;
    const api = LA.inputs.slots(entry, rows.length, r => submit(r.flat()), null, rows), sol = api.solution;
    api.solution = () => { let i = 0; sol(rows.map(r => r.filter(x => x === '_').map(() => solution[i++]))); };
    return api;
  }

  /* =====================================================================================================
     2  Zeige die Aufgabe (P1, AB I): Malwinkel einstellen
     ===================================================================================================== */
  const zeige = {
    generate(level, lp, rng) {
      const { r, c } = pair(level, rng), v = V(r, c);
      return { key: 'ze' + r + 'x' + c, prompt: T('ze.p', v), data: { r, c, vars: v }, answerType: 'component', solution: { r, c },
        hints: [hint(1, 'ze.h1', v, {}), hint(2, 'ze.h2', v, { show: true })], meta: { ab: 'I', competence: 'feld' } };
    },
    check(task, ans) {
      const d = task.data;
      if (ans.r === d.r && ans.c === d.c) return { ok: true, praise: T('ze.ok', d.vars) };
      if (ans.r === d.c && ans.c === d.r) return { ok: true, obs: ['TAUSCH'], praise: T('ze.ok.tausch', d.vars) };      // Tauschaufgabe: gleiches Ergebnis, Hinweis auf die Sprechweise
      const near = (ans.c === d.c && Math.abs(ans.r - d.r) === 1) || (ans.r === d.r && Math.abs(ans.c - d.c) === 1);
      return res(false, near ? 'REIHE_VERSPRUNG' : undefined);
    },
    brief: ans => ans.r + ' · ' + ans.c,
    solve: task => task.solution,
    label: task => 'Zeige ' + task.data.r + ' · ' + task.data.c,
    render(stage, task, ctx) { mount(stage, ctx, { r: 1, c: 1, mode: 'angle' }); },
    input: (entry, task, submit) => doneInput(entry, submit, () => { const v = cur.f.getValue(); return { r: v.r, c: v.c }; }),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.f.setInteractive(false); cur.f.animateSolution([{ set: { r: task.data.r, c: task.data.c } }]); } },
    example: (level, lp, rng) => zeige.generate(level, lp, rng),
    resultText: resultText('zeige')
  };

  /* =====================================================================================================
     3  Welche Aufgabe siehst du? (P2/P3, AB I): ablesen, auch als Blitzblick
     ===================================================================================================== */
  const siehst = {
    generate(level, lp, rng) {
      const { r, c, unit } = pair(level, rng), v = V(r, c, unit), kind = lp !== 'F' && level < 7 && rng.chance(0.35) ? 'blitz' : 'bild';
      return { key: 'si' + kind[1] + r + 'x' + v.cu, kind, prompt: T(kind === 'blitz' ? 'si.p.blitz' : 'si.p'), data: { r, c, unit, vars: v, rows: [['_', '·', '_', '=', '_']] }, answerType: 'slots', solution: [r, v.cu, v.p],
        hints: [hint(1, 'si.h1', v, { open: true }), hint(2, 'si.h2', v, { open: true })], meta: { ab: 'I', competence: 'feld' } };
    },
    check(task, ans) {
      const d = task.data, v = d.vars, [x, y, z] = ans;
      if (x === d.r && y === v.cu && z === v.p) return { ok: true, praise: T('si.ok', v) };
      if (d.unit === 1 && x === d.c && y === d.r && z === v.p) return { ok: true, obs: ['TAUSCH'], praise: T('si.ok.tausch', v) };
      if (x === d.r && y === v.cu) return res(false, prodError(d.r, v.cu, z));
      return res(false, z === x + y ? 'ADDIERT_FAKTOREN' : (y === v.cu && Math.abs(x - d.r) === 1) || (x === d.r && Math.abs(y - v.cu) === d.unit) ? 'REIHE_VERSPRUNG' : undefined);
    },
    brief: ans => ans.join(' '),
    solve: task => task.solution,
    label: task => (task.kind === 'blitz' ? 'Blitzblick: ' : 'Ablesen: ') + task.data.r + ' · ' + task.data.vars.cu,
    render(stage, task, ctx) {
      const d = task.data, f = mount(stage, ctx, { r: d.r, c: d.c, unit: d.unit, interactive: false });
      if (task.kind === 'blitz') LA.Cover.flash(f, 1800, fn => ctx.onLeave(fn));
    },
    input: (entry, task, submit) => slotInput(entry, task.data.rows, submit, task.solution, 3),
    applyHint(hi) { if ((hi.action || {}).open) cur.f.cover(false); },
    afterOk() { cur.f.cover(false); },
    example: (level, lp, rng) => siehst.generate(level, 'F', rng),
    resultText: resultText('siehst')
  };

  /* =====================================================================================================
     4  Kernaufgaben finden (P2, AB I): welche leichte Aufgabe steckt im Feld?
     ===================================================================================================== */
  const KERN_R = { 3: [4, 8], 4: [3, 6], 5: [9, 7], 6: [3, 4, 6, 7, 8, 9] };
  const kern = {
    generate(level, lp, rng) {
      const r = rng.pick(KERN_R[level]), c = rng.int(2, 9), k = r >= 6 ? 5 : 2, order = rng.shuffle(['a', 'b', 'c']);
      const v = Object.assign(V(r, c), { k, kp: k * c, rest: r - k }), opt = { a: k + ' · ' + c, b: k + ' · ' + (c + 1), c: (k === 5 ? 10 : 5) + ' · ' + c };
      return { key: 'ke' + r + 'x' + c + order.join(''), prompt: T('ke.p', v), data: { r, c, k, vars: v }, answerType: 'choice', solution: 'a',
        choices: order.map(o => ({ value: o, label: opt[o] })), hints: [hint(1, 'ke.h1', v, {}), hint(2, 'ke.h2', v, { hl: true })], meta: { ab: 'I', competence: 'ableiten' } };
    },
    check: (task, ans) => res(ans === 'a', ans === 'b' ? 'REIHE_VERSPRUNG' : undefined),
    solve: task => task.solution,
    label: task => 'Kernaufgabe in ' + task.data.r + ' · ' + task.data.c,
    praise: task => T('ke.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, { r: d.r, c: d.c, interactive: false }); },
    show(task) { const d = task.data; cur.f.setState({ split: { dir: 'h', at: d.k } }); cur.f.highlight({ r: d.k, c: d.c }); },
    applyHint(hi, task) { if ((hi.action || {}).hl) kern.show(task); },
    afterOk(task) { kern.show(task); },
    example: (level, lp, rng) => kern.generate(level, lp, rng),
    resultText: resultText('kern')
  };

  /* =====================================================================================================
     5  Zerlegen (P1/P2, AB II): Zerlegungslinie setzen, Teilaufgaben und Ergebnis – jede richtige Zerlegung zählt
     ===================================================================================================== */
  const ZERL_R = { 3: [4, 8], 4: [6, 6, 3], 5: [9, 7], 6: [6, 7, 8, 9] };
  const zerlegen = {
    generate(level, lp, rng) {
      const r = rng.pick(ZERL_R[level]), c = rng.int(2, 10), a = r > 5 ? 5 : r === 4 ? 2 : r - 1, b = r - a;
      const v = Object.assign(V(r, c), { a, b, pa: a * c, pb: b * c });
      return { key: 'zl' + r + 'x' + c, prompt: T('zl.p', v), data: { r, c, vars: v, rows: [['_', '·', String(c), '=', '_'], ['_', '·', String(c), '=', '_'], [T('zl.sum'), '_']] }, answerType: 'slots',
        solution: { vals: [a, a * c, b, b * c, r * c], split: { dir: 'h', at: a } },
        hints: [hint(1, 'zl.h1', v, {}), hint(2, 'zl.h2', v, { show: true })], meta: { ab: 'II', competence: 'ableiten' } };
    },
    /** die eingetippten Zahlen und die Linie im Feld gehören zusammen */
    collect: ans => (Array.isArray(ans) ? { vals: ans, split: cur && cur.f ? cur.f.getValue().split : null } : ans),
    check(task, ans) {
      const d = task.data, [a, pa, b, pb, total] = ans.vals, s = ans.split;
      if (a + b !== d.r || a < 1 || b < 1) return res(false, 'ZERL_FALSCH');
      if (!s || s.dir !== 'h' || s.at !== a) return res(false, s ? 'ZERL_FALSCH' : undefined, { noLine: !s });      // Linie fehlt oder passt nicht zu den Teilaufgaben
      for (const [f, p] of [[a, pa], [b, pb]]) if (p !== f * d.c) return res(false, prodError(f, d.c, p));
      if (total !== d.r * d.c) return res(false, prodError(d.r, d.c, total));
      return { ok: true, praise: T('zl.ok', Object.assign({}, d.vars, { a, b, pa, pb })) };
    },
    brief: ans => ans.vals.join(' ') + (ans.split ? ' | Linie nach ' + ans.split.at : ' | keine Linie'),
    solve: task => task.solution,
    label: task => 'Zerlegen: ' + task.data.r + ' · ' + task.data.c,
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, { r: d.r, c: d.c, mode: 'split', splitDir: 'h' }); },
    input: (entry, task, submit) => slotInput(entry, task.data.rows, a => { if (!cur.f.getValue().split) LA.shell.toast(T('zl.line')); submit(a); }, task.solution.vals, 3),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.f.setInteractive(false); cur.f.setState({ split: task.solution.split }); } },
    afterOk() { cur.f.setInteractive(false); },
    resultText: resultText('zerlegen')
  };

  /* =====================================================================================================
     6  Nachbaraufgaben (P2, AB I/II): eine Reihe mehr oder weniger als die Kernaufgabe
     ===================================================================================================== */
  const NB = [[3, 2], [6, 5], [4, 5], [9, 10]];                // [gesuchte Reihenzahl, Kernaufgabe daneben]
  const nachbar = {
    generate(level, lp, rng) {
      const [r, k] = rng.pick(lp === 'F' ? NB.slice(0, 2) : NB), dir = r > k ? 'plus' : 'minus';
      let c; do { c = FACTOR[level] && lp !== 'F' ? rng.pick(FACTOR[level]) : rng.int(2, 10); } while (c === k || c === r);      // F-Profil: nur „eine Reihe dazu“, dafür alle Reihenlängen      // Reihenlänge anders als die Faktoren: so fällt ein falscher Faktor auf
      const v = Object.assign(V(r, c), { k, kp: k * c });
      return { key: 'na' + r + 'x' + c, kind: dir, prompt: T('na.p.' + dir, v), data: { r, c, k, vars: v, rows: [[dir === 'plus' ? '+' : '−', '_'], [String(r), '·', String(c), '=', '_']] }, answerType: 'slots', solution: [c, r * c],
        hints: [hint(1, 'na.h1', v, { row: true }), hint(2, 'na.h2.' + dir, v, { show: true })], meta: { ab: dir === 'plus' ? 'I' : 'II', competence: 'ableiten' } };
    },
    check(task, ans) {
      const d = task.data, [add, p] = ans, sign = task.kind === 'plus' ? 1 : -1;
      if (add === d.c && p === d.r * d.c) return res(true);
      if (add !== d.c) return res(false, add === d.k || add === d.r || p === d.k * d.c + sign * d.k || p === d.k * d.c + sign * d.r ? 'NACHBAR_FALSCH' : undefined);
      return res(false, prodError(d.r, d.c, p));
    },
    brief: ans => ans.join(' '),
    solve: task => task.solution,
    label: task => 'Nachbaraufgabe: ' + task.data.r + ' · ' + task.data.c + ' aus ' + task.data.k + ' · ' + task.data.c,
    praise: task => T('na.ok.' + task.kind, task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, { r: d.k, c: d.c, interactive: false }); },
    input: (entry, task, submit) => slotInput(entry, task.data.rows, submit, task.solution, 3),
    show(task) { const d = task.data; cur.f.animateSolution([{ set: { r: Math.max(d.r, d.k), c: d.c } }, { split: { dir: 'h', at: Math.min(d.r, d.k) } }]); },
    applyHint(hi, task) { if ((hi.action || {}).show) nachbar.show(task); },
    afterOk(task) { nachbar.show(task); },
    example: (level, lp, rng) => nachbar.generate(level, 'F', rng),
    resultText: resultText('nachbar')
  };

  /* =====================================================================================================
     7  Augen zu (P3, AB II): „7 · 8 – ich weiß 5 · 8 = 40. Wie geht es weiter?“
     ===================================================================================================== */
  const augenzu = {
    generate(level, lp, rng) {
      const r = rng.int(6, 9), c = FACTOR[level] ? rng.pick(FACTOR[level]) : rng.int(2, 10), k = 5, rest = r - k;
      const v = Object.assign(V(r, c), { k, kp: k * c, rest, pb: rest * c, a: k, b: rest, pa: k * c });
      return { key: 'az' + r + 'x' + c, prompt: T('az.p', v), data: { r, c, k, vars: v, rows: [[String(rest), '·', String(c), '=', '_'], [String(r), '·', String(c), '=', '_']] }, answerType: 'slots', solution: [rest * c, r * c],
        hints: [hint(1, 'az.h1', v, { flash: true }), hint(2, 'zl.h2', v, { open: true })], meta: { ab: 'II', competence: 'ableiten' } };
    },
    check(task, ans) {
      const d = task.data, v = d.vars, [pb, p] = ans;
      if (pb !== v.pb) return res(false, prodError(v.rest, d.c, pb));
      return p === v.p ? res(true) : res(false, prodError(d.r, d.c, p));
    },
    brief: ans => ans.join(' '),
    solve: task => task.solution,
    label: task => 'Augen zu: ' + task.data.r + ' · ' + task.data.c + ' aus 5 · ' + task.data.c,
    praise: task => T('az.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data, f = mount(stage, ctx, { r: d.r, c: d.c, split: { dir: 'h', at: d.k }, interactive: false }); f.cover(true); },
    input: (entry, task, submit) => slotInput(entry, task.data.rows, submit, task.solution, 3),
    applyHint(hi) { const a = hi.action || {}; if (a.flash) LA.Cover.flash(cur.f, 2500, fn => cur.ctx.onLeave(fn)); if (a.open) cur.f.cover(false); },
    afterOk() { cur.f.cover(false); },
    example: (level, lp, rng) => augenzu.generate(level, lp, rng),
    resultText: resultText('augenzu')
  };

  /* =====================================================================================================
     8  Blitz-Reihe (P4, AB I): eine Reihe mit Blitz-Markierung der Kernaufgaben (1, 2, 5 und 10 mal)
     ===================================================================================================== */
  const reihe = {
    generate(level, lp, rng) {
      const unit = level === 7 ? 10 : 1, c = level === 7 ? rng.int(2, 9) : rng.pick(FACTOR[level]), r = rng.pick([3, 4, 6, 7, 8, 9]), [k, dist] = blitz(r);
      const v = Object.assign(V(r, c, unit), { k, kp: k * c * unit, d: Math.abs(dist), dp: Math.abs(dist) * c * unit });
      return { key: 're' + r + 'x' + v.cu, kind: dist > 0 ? 'plus' : 'minus', prompt: T('re.p', v), data: { r, c, unit, k, vars: v }, answerType: 'number', solution: v.p, maxLen: 3,
        hints: [hint(1, 're.h1', v, { k: true }), hint(2, 're.h2.' + (dist > 0 ? 'plus' : 'minus'), v, { k: true })], meta: { ab: 'I', competence: 'reihen' } };
    },
    check(task, ans) { const d = task.data, a = Number(ans); return a === d.vars.p ? res(true) : res(false, prodError(d.r, d.vars.cu, a)); },
    solve: task => task.solution,
    label: task => 'Reihe: ' + task.data.r + ' · ' + task.data.vars.cu,
    praise: task => T('re.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx, null);
      const list = h('ol', { class: 'c2-row' });
      for (let i = 1; i <= 10; i++) {
        const core = [1, 2, 5, 10].includes(i), now = i === d.r;
        const li = h('li', { class: 'c2-task' + (core ? ' is-blitz' : '') + (now ? ' is-now' : ''), 'data-i': i }, h('span', { class: 'c2-bolt', 'aria-hidden': 'true', text: core ? '⚡' : '' }), h('span', { text: i + ' · ' + d.vars.cu + ' = ' }), h('span', { class: 'c2-res', text: core ? String(i * d.vars.cu) : now ? '?' : '' }));
        if (core) li.setAttribute('aria-label', T('re.blitz') + ': ' + i + ' · ' + d.vars.cu + ' = ' + i * d.vars.cu);
        list.append(li);
      }
      cur.wrap.append(list);
      cur.list = list;
    },
    applyHint(hi, task) { if ((hi.action || {}).k) { const el = cur.list.querySelector('[data-i="' + task.data.k + '"]'); if (el) el.classList.add('is-hl'); } },
    afterOk(task) { const el = cur.list.querySelector('.is-now .c2-res'); if (el) el.textContent = String(task.solution); },
    example: (level, lp, rng) => reihe.generate(level, lp, rng),
    resultText: resultText('reihe')
  };

  /* =====================================================================================================
     10  Malforscher (Fuchs, AB III)
     ===================================================================================================== */
  const FO = ['einmal', 'warum', 'end', 'quadrat', 'oft'];
  const taskList = p => DF.tasksFor(p).map(x => x[0] + ' · ' + x[1]).join(', ');
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'einmal') {
        const good = rng.shuffle([1, 25, 49, 64, 81, 100]).slice(0, 3), bad = rng.shuffle([4, 9, 16, 36, 12, 20, 30, 42, 56, 72]).slice(0, 4);
        const nums = good.concat(bad).sort((a, b) => a - b), sol = nums.filter(x => DF.tasksFor(x).length === 1), v = { list: sol.join(', ') };
        return { key: 'einmal' + nums.join('.'), kind, prompt: T('fo.einmal.p'), data: { nums, vars: v }, answerType: 'multi', solution: sol,
          hints: [hint(1, 'fo.einmal.h1', v, {}), hint(2, 'fo.einmal.h2', v, {})], meta };
      }
      if (kind === 'warum') {
        const q = rng.pick([5, 7, 8, 9]), order = rng.shuffle(['a', 'b', 'c']), v = { q, p: q * q };
        return { key: 'warum' + q + order.join(''), kind, prompt: T('fo.warum.p', v), data: { vars: v, field: { r: q, c: q } }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.warum.' + o, v) })), hints: [hint(1, 'fo.warum.h1', v, {}), hint(2, 'fo.warum.h2', v, {})], meta };
      }
      if (kind === 'end') {
        const c = rng.pick([2, 4, 5, 6, 8, 10]), sol = [...new Set(Array.from({ length: 10 }, (_, i) => ((i + 1) * c) % 10))].sort((a, b) => a - b), v = { c, c2: 2 * c, c3: 3 * c, list: sol.join(', ') };
        return { key: 'end' + c, kind, prompt: T('fo.end.p', v), data: { nums: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], vars: v }, answerType: 'multi', solution: sol,
          hints: [hint(1, 'fo.end.h1', v, {}), hint(2, 'fo.end.h2', v, {})], meta };
      }
      if (kind === 'quadrat') {
        const q = rng.int(3, 9), v = { q, qq: q * q, a: q - 1, b: q + 1, s: q * q - 1 };
        return { key: 'quadrat' + q, kind, prompt: T('fo.quadrat.p', v), data: { vars: v, field: { r: q, c: q } }, answerType: 'number', solution: q * q - 1, maxLen: 3,
          hints: [hint(1, 'fo.quadrat.h1', v, {}), hint(2, 'fo.quadrat.h2', v, { field: { r: q - 1, c: q + 1 } })], meta };
      }
      const p = rng.pick([6, 8, 12, 16, 18, 20, 24, 30, 36, 40]), v = { p, s: DF.tasksFor(p).length, list: taskList(p) };
      return { key: 'oft' + p, kind, prompt: T('fo.oft.p', v), data: { vars: v }, answerType: 'number', solution: v.s, maxLen: 2,
        hints: [hint(1, 'fo.oft.h1', v, {}), hint(2, 'fo.oft.h2', v, {})], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'einmal' || k === 'end') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]));
      if (k === 'warum') return res(ans === 'a');
      const a = Number(ans);
      if (a === task.solution) return res(true);
      return res(false, k === 'quadrat' && a === task.data.vars.qq ? 'REIHE_VERSPRUNG' : undefined);
    },
    brief: ans => (Array.isArray(ans) ? ans.join(',') : ans),
    solve: task => task.solution,
    label: task => ({ einmal: 'Finde alle Ergebnisse, die nur einmal vorkommen', warum: 'Begründe: nur einmal ', end: 'Finde alle Endziffern der Reihe ', quadrat: 'Quadrat und Nachbarn: ', oft: 'Wie oft kommt vor: ' }[task.kind]) + (task.kind === 'warum' || task.kind === 'oft' ? task.data.vars.p : task.kind === 'end' ? task.data.vars.c : task.kind === 'quadrat' ? task.data.vars.q + ' · ' + task.data.vars.q : ''),
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { const fl = task.data.field; mount(stage, ctx, { r: fl ? fl.r : 10, c: fl ? fl.c : 10, mode: 'angle' }); },      // Feld zum Ausprobieren
    input(entry, task, submit) { const api = LA.inputs.multi(entry, task.data.nums, submit), sol = api.solution; api.solution = t => sol(t.solution); return api; },
    applyHint(hi) { const a = hi.action || {}; if (a.field) cur.f.animateSolution([{ set: a.field }]); },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     1  Malwinkel erkunden (auch Werkzeugmodus): Winkel ziehen, Linie setzen, drehen – Aufgabe und Teilaufgaben stehen daneben
     ===================================================================================================== */
  function tool(box, ctx) {
    box.classList.add('c2-free');
    const holder = h('div', { class: 'c2-mat' }), side = h('div', { class: 'c2-side' }), term = h('div', { class: 'c2-term', 'aria-live': 'polite' }), parts = h('div', { class: 'c2-parts' });
    const f = new DF(holder, { r: 3, c: 4, mode: 'angle' });
    let mode = 'angle', dir = 'h';
    const draw = () => {
      const v = f.getValue();
      term.textContent = T('ek.term', { r: v.r, c: v.c, p: v.product });
      parts.textContent = v.parts.length > 1 ? T('ek.parts', { a: v.parts[0][0] + ' · ' + v.parts[0][1], b: v.parts[1][0] + ' · ' + v.parts[1][1], p: v.product }) : '';
    };
    const opt = (items, get, set) => { const el = h('div', { class: 'c2-group', role: 'group' }); const paint = () => el.replaceChildren(...items.map(([v, label]) => h('button', { type: 'button', class: 'btn c2-opt' + (get() === v ? ' is-sel' : ''), 'aria-pressed': String(get() === v), text: label, onclick: () => { set(v); paint(); } }))); paint(); return el; };
    f.on('change', draw);
    side.append(h('p', { class: 'prompt', text: T('ek.p') }), term, parts,
      opt([['angle', T('mode.angle')], ['split', T('mode.split')]], () => mode, v => { mode = v; f.setMode(v); }),
      opt([['h', T('line.h')], ['v', T('line.v')]], () => dir, v => { dir = v; f.setSplitDir(v); }),
      h('div', { class: 'c2-group' }, h('button', { type: 'button', class: 'btn', text: T('line.none'), onclick: () => f.clearSplit() }), h('button', { type: 'button', class: 'btn btn-primary c2-turn', text: T('turn'), onclick: () => f.turn() })));
    box.append(holder, side);
    ctx.onLeave(() => f.destroy());
    draw();
  }

  /* =====================================================================================================
     9  Malwinkel-Duell (zu zweit): A stellt verdeckt einen Winkel ein, B nennt eine passende Aufgabe (mehrere sind richtig)
     ===================================================================================================== */
  function duell(box, ctx) {
    box.classList.add('c2-free');
    const holder = h('div', { class: 'c2-mat' }), side = h('div', { class: 'c2-side' }), say = h('p', { class: 'prompt', 'aria-live': 'polite' }), ctrl = h('div', { class: 'c2-group' });
    const f = new DF(holder, { r: 2, c: 3, mode: 'angle' });
    let phase = 'set';
    const btn = (label, fn) => h('button', { type: 'button', class: 'btn btn-primary', text: label, onclick: fn });
    const draw = () => {
      const v = f.getValue(), others = DF.tasksFor(v.product).filter(x => !(x[0] === v.r && x[1] === v.c)).map(x => x[0] + ' · ' + x[1]);
      if (phase === 'set') { say.textContent = T('du.set'); ctrl.replaceChildren(btn(T('du.hide'), () => { f.cover(true); f.setInteractive(false); phase = 'ask'; draw(); })); }
      if (phase === 'ask') { say.textContent = T('du.ask', { p: v.product }); ctrl.replaceChildren(btn(T('du.open'), () => { f.cover(false); phase = 'done'; draw(); })); }
      if (phase === 'done') { say.textContent = others.length ? T('du.done', { r: v.r, c: v.c, p: v.product, list: others.join(', ') }) : T('du.done.one', { r: v.r, c: v.c, p: v.product }); ctrl.replaceChildren(btn(T('du.again'), () => { f.setInteractive(true); phase = 'set'; draw(); })); }
      LA.app.duel = { phase, r: v.r, c: v.c, product: v.product, others };
    };
    side.append(say, ctrl);
    box.append(holder, side);
    ctx.onLeave(() => f.destroy());
    LA.shell.currentText = () => say.textContent;
    draw();
  }

  LA.app = {
    pair, prodError, blitz,                                  // für Tests
    tool,
    modes: { erkunden: { free: tool }, zeige, siehst, kern, zerlegen, nachbar, augenzu, reihe, duell: { free: duell }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
