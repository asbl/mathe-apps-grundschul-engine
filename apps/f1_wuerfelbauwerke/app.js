/* F1 Würfelbauwerke, Baupläne, Ansichten – App-Karte F1 in LERNAPPS.md.
   Übungsformen: frei · nachbauen · wieviele · planschreiben · nachplan · welcherplan · ansichten · mitn · diktat (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, CU = LA.Cubes;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const eqH = (a, b) => a.length === b.length && a.every((r, y) => r.length === b[y].length && r.every((v, x) => v === b[y][x]));
  const trim = a => { const b = a.slice(); while (b.length && !b[0]) b.shift(); while (b.length && !b[b.length - 1]) b.pop(); return b; };
  const arrEq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

  /* ---------- Gebäude erzeugen ---------- */
  /** Gebäude einer Stufe auf einem 3×3-Raster (Fuchs ab Stufe 3: 4×4). opts: { hidden:true|false verdeckte Würfel erzwingen/vermeiden, asym:true } */
  function building(level, lp, rng, opts) {
    const o = opts || {}, F = lp === 'F', n = level >= 3 && lp === 'Fuchs' ? 4 : 3;
    for (let tries = 0; tries < 4000; tries++) {
      const hgt = CU.empty(n);
      if (level === 1) { const cols = rng.shuffle(range(0, n - 1)).slice(0, rng.int(2, 3)).sort(); if (cols[cols.length - 1] - cols[0] !== cols.length - 1) continue; for (const x of cols) hgt[n - 1][x] = rng.int(1, 3); }
      else if (level === 2) { for (let x = 0; x < n; x++) { if (rng.chance(0.8)) hgt[n - 1][x] = rng.int(1, 2); if (rng.chance(0.7)) hgt[n - 2][x] = rng.int(1, 3); } }
      else { const cells = rng.int(F ? 3 : 4, F ? 5 : n === 4 ? 8 : 6), all = rng.shuffle(range(0, n * n - 1)).slice(0, cells); for (const c of all) hgt[Math.floor(c / n)][c % n] = rng.int(1, F ? 2 : 3); }
      const cnt = CU.count(hgt);
      if (cnt < 3 || cnt > (F ? 9 : 14) || !CU.connected(hgt)) continue;
      const hid = cnt - CU.visible(hgt);
      if (o.hidden === true && hid < 1) continue;
      if (o.hidden === false && hid > 0) continue;
      if (level === 1 && hid > 0) continue;
      if (o.asym && (CU.same(hgt, CU.mirror(hgt)) || CU.key(hgt) === CU.key(CU.mirror(hgt)))) continue;
      return hgt;
    }
    throw new Error('kein Gebäude für Stufe ' + level);
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'f1-mat' }), zone = h('div', { class: 'f1-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); zone.remove(); });
    return cur;
  }
  function cubes(opts, host) { const f = new CU(host || cur.wrap, opts); cur.parts.push(f); return f; }
  const panel = (label, ...kids) => h('div', { class: 'f1-panel' }, h('div', { class: 'f1-label', text: label }), ...kids);
  /** Bauplan: Raster mit Höhenzahlen; die untere Reihe ist vorn. edit: Felder antippen zählt 0 → 1 → … → max → 0 */
  function plan(hgt, opts) {
    const o = opts || {}, n = hgt.length, m = hgt[0].length;
    const grid = h('div', { class: 'f1-plan' + (o.small ? ' f1-plansmall' : ''), style: '--f1-n:' + m, role: 'group', 'aria-label': T('plan') });
    const draw = () => grid.replaceChildren(...hgt.flatMap((r, y) => r.map((v, x) => (o.edit
      ? h('button', { type: 'button', class: 'f1-cell' + (v ? ' is-on' : ''), 'aria-label': T('plan.cell', { r: y + 1, c: x + 1, h: v }), disabled: !!(o.locked && o.locked()), text: v ? String(v) : '', onclick: () => { hgt[y][x] = (v + 1) % ((o.max || 3) + 1); draw(); if (o.onChange) o.onChange(hgt); } })
      : h('span', { class: 'f1-cell' + (v ? ' is-on' : ''), text: v ? String(v) : '' })))));
    draw();
    const box = h('div', { class: 'f1-planbox' }, grid, o.front === false ? null : h('div', { class: 'f1-front', text: T('plan.front') }));
    box.redraw = draw;
    return box;
  }
  /** Ansicht als Schattenbild: Spalten mit Kästchen */
  function shadow(cols, small) {
    const top = Math.max(1, ...cols);
    return h('div', { class: 'f1-shadow' + (small ? ' f1-shsmall' : ''), role: 'img', 'aria-label': 'Ansicht mit den Höhen ' + cols.join(', ') }, cols.map(c => h('div', { class: 'f1-shcol' }, range(1, top).map(i => h('span', { class: 'f1-sq' + (i > top - c ? ' is-on' : '') })))));
  }
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.f) cur.f.setInteractive(false); if (onLock) onLock(); } });
  /** Karten zum Wählen (eine) */
  function pickCards(items, label) {
    cur.pick = null;
    const btns = items.map((it, i) => { const b = h('button', { type: 'button', class: 'btn f1-card', 'aria-pressed': 'false', 'aria-label': T(label, { i: i + 1 }), onclick: () => { if (cur.locked) return; cur.pick = i; cur.draw(); } }); b.append(it); return b; });
    cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.pick === i)); b.classList.toggle('is-sel', cur.pick === i); });
    return h('div', { class: 'f1-cards', role: 'group' }, btns);
  }

  /* =====================================================================================================
     2  Nachbauen (P1, AB I): Vorlage nachbauen – der Vergleich gilt auch für gedrehte Gebäude
     ===================================================================================================== */
  function buildCheck(target, ans) {
    const a = ans.heights;
    if (CU.same(a, target)) return { ok: true, turned: CU.key(a) !== CU.key(target) };
    return res(false, CU.same(CU.mirror(a), target) ? 'BAUPLAN_GESPIEGELT' : undefined);
  }
  const nachbauen = {
    generate(level, lp, rng) {
      const t = building(level, lp, rng), v = { n: CU.count(t) };
      return { key: 'nb' + CU.key(t), prompt: T('nb.p'), data: { target: t, level, vars: v }, answerType: 'component', solution: t,
        hints: [hint(1, 'nb.h1', v, {}), hint(2, 'nb.h2', v, { show: true })], meta: { ab: 'I', competence: 'bauen' } };
    },
    check(task, ans) { const r = buildCheck(task.data.target, ans); return r.ok ? { ok: true, praise: T(r.turned ? 'nb.ok.gedreht' : 'nb.ok', task.data.vars) } : r; },
    brief: ans => CU.count(ans.heights) + ' Würfel, Bauplan ' + (CU.key(ans.heights) || 'leer'),
    solve: task => ({ heights: task.solution }),
    label: task => 'Nachbauen: Bauplan ' + CU.key(task.data.target),
    praise: task => T('nb.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, a = h('div', { class: 'f1-host' }), b = h('div', { class: 'f1-host' });
      mount(stage, ctx);
      cur.wrap.append(panel(T('template'), a), panel(T('yours'), b));
      cubes({ heights: d.target, mode: 'none', small: true, tools: false }, a);
      cur.f = cubes({ size: d.target.length, max: 3 }, b);
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ heights: cur.f.getValue().heights })),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.f.setInteractive(false); cur.f.animateSolution([{ heights: task.data.target }]); } },
    resultText: resultText('nachbauen')
  };

  /* =====================================================================================================
     3  Wie viele Würfel? (P2/P3, AB I/II): ohne und mit verdeckten Würfeln, Röntgenblick zur Kontrolle
     ===================================================================================================== */
  const wieviele = {
    generate(level, lp, rng) {
      const hidden = level === 1 ? false : level === 5 ? true : lp === 'F' ? false : rng.chance(0.6), t = building(level === 5 ? 3 : level, lp, rng, { hidden });
      const n = CU.count(t), vis = CU.visible(t), v = { n, v: n - vis };
      return { key: 'wv' + CU.key(t), prompt: T(n > vis ? 'wv.p.verdeckt' : 'wv.p'), data: { target: t, n, vis, vars: v }, answerType: 'number', solution: n, maxLen: 2,
        hints: [hint(1, 'wv.h1', v, {}), hint(2, 'wv.h2', v, { xray: true })], meta: { ab: n > vis ? 'II' : 'I', competence: 'zaehlen' } };
    },
    check(task, ans) { const d = task.data, a = Number(ans); return a === d.n ? res(true) : res(false, d.n > d.vis && a === d.vis ? 'VERDECKT_VERGESSEN' : undefined); },
    solve: task => task.solution,
    label: task => 'Würfel zählen: Bauplan ' + CU.key(task.data.target) + (task.data.n > task.data.vis ? ' (' + (task.data.n - task.data.vis) + ' verdeckt)' : ''),
    praise: task => T(task.data.n > task.data.vis ? 'wv.ok.verdeckt' : 'wv.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.f = cubes({ heights: task.data.target, mode: 'none', tools: false }); },
    applyHint(hi) { if ((hi.action || {}).xray) cur.f.setXray(true); },
    afterOk() { cur.f.setXray(true); },
    resultText: resultText('wieviele')
  };

  /* =====================================================================================================
     4  Bauplan schreiben (P2, AB I)
     ===================================================================================================== */
  const planschreiben = {
    generate(level, lp, rng) {
      const t = building(3, lp, rng, { asym: true }), v = {};
      return { key: 'ps' + CU.key(t), prompt: T('ps.p'), data: { target: t, vars: v }, answerType: 'component', solution: t,
        hints: [hint(1, 'ps.h1', v, {}), hint(2, 'ps.h2', v, { show: true })], meta: { ab: 'I', competence: 'bauplan' } };
    },
    check(task, ans) {
      const t = task.data.target, a = ans.heights;
      if (eqH(a, t)) return res(true);
      // spiegelverkehrt oder von einer anderen Seite aufgeschrieben
      return res(false, eqH(a, CU.mirror(t)) || eqH(a, CU.mirror(t).slice().reverse()) || eqH(a, t.slice().reverse()) ? 'BAUPLAN_GESPIEGELT' : undefined);
    },
    brief: ans => 'Bauplan ' + ans.heights.map(r => r.join(' ')).join(' / '),
    solve: task => ({ heights: task.solution }),
    label: task => 'Bauplan schreiben: ' + CU.key(task.data.target),
    praise: () => T('ps.ok'),
    render(stage, task, ctx) {
      const d = task.data, a = h('div', { class: 'f1-host' });
      mount(stage, ctx);
      cur.ph = CU.empty(d.target.length);
      cur.planEl = plan(cur.ph, { edit: true, max: 3, locked: () => cur.locked });
      cur.wrap.append(panel(T('template'), a), panel(T('plan'), cur.planEl));
      cubes({ heights: d.target, mode: 'none', tools: false, small: true }, a);
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ heights: CU.copy(cur.ph) }), () => cur.planEl.redraw()),
    applyHint(hi, task) { if ((hi.action || {}).show) { task.data.target.forEach((r, y) => r.forEach((v, x) => { cur.ph[y][x] = v; })); cur.locked = true; cur.planEl.redraw(); } },
    resultText: resultText('planschreiben')
  };

  /* =====================================================================================================
     5  Nach Bauplan bauen (P1, AB I)
     ===================================================================================================== */
  const nachplan = {
    generate(level, lp, rng) {
      const t = building(3, lp, rng, { asym: true }), v = { n: CU.count(t) };
      return { key: 'np' + CU.key(t), prompt: T('pl.p'), data: { target: t, vars: v }, answerType: 'component', solution: t,
        hints: [hint(1, 'pl.h1', v, {}), hint(2, 'pl.h2', v, { show: true })], meta: { ab: 'I', competence: 'bauplan' } };
    },
    check(task, ans) { const r = buildCheck(task.data.target, ans); return r.ok ? res(true) : r; },
    brief: ans => CU.count(ans.heights) + ' Würfel, Bauplan ' + (CU.key(ans.heights) || 'leer'),
    solve: task => ({ heights: task.solution }),
    label: task => 'Nach Bauplan bauen: ' + CU.key(task.data.target),
    praise: task => T('pl.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, b = h('div', { class: 'f1-host' });
      mount(stage, ctx);
      cur.wrap.append(panel(T('plan'), plan(d.target)), panel(T('yours'), b));
      cur.f = cubes({ size: d.target.length, max: 3 }, b);
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ heights: cur.f.getValue().heights })),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.f.setInteractive(false); cur.f.animateSolution([{ heights: task.data.target }]); } },
    resultText: resultText('nachplan')
  };

  /* =====================================================================================================
     6  Welcher Bauplan passt? (P3, AB II): drei Baupläne, ein Gebäude – Stufe 5 mit gedrehten Plänen
     ===================================================================================================== */
  /** ein Turm einen Würfel höher oder niedriger (Gebäude bleibt zusammenhängend und anders) */
  function changed(t, rng) {
    for (let i = 0; i < 200; i++) { const c = CU.copy(t), y = rng.int(0, t.length - 1), x = rng.int(0, t.length - 1); if (!c[y][x]) continue; c[y][x] += c[y][x] >= 3 ? -1 : rng.pick([-1, 1]); if (c[y][x] > 0 && CU.connected(c) && !CU.same(c, t)) return c; }
    const c = CU.copy(t), y = t.findIndex(r => r.some(v => v)), x = t[y].findIndex(v => v); c[y][x]++; return c;
  }
  const welcherplan = {
    generate(level, lp, rng) {
      const turned = level === 5, rot = (m, q) => { let r = m; for (let i = 0; i < q; i++) r = CU.rotate(r); return r; };
      // Stufe 5: nur Drehungen, bei denen der Plan wirklich anders liegt (nicht bei drehsymmetrischen Gebäuden)
      let t, ks; do { t = building(3, lp, rng, { asym: true }); ks = [1, 2, 3].filter(q => !eqH(rot(t, q), t)); } while (turned && !ks.length);
      const k = turned ? rng.pick(ks) : 0;
      // a richtig · b gespiegelt · c ein Turm anders; in Stufe 5 liegen alle Pläne gedreht
      const plans = { a: rot(t, k), b: rot(CU.mirror(t), turned ? rng.int(0, 3) : 0), c: rot(changed(t, rng), turned ? rng.int(0, 3) : 0) }, order = rng.shuffle(['a', 'b', 'c']);
      return { key: 'wp' + CU.key(t) + order.join('') + k, prompt: T(turned ? 'wp.p.gedreht' : 'wp.p'), data: { target: t, plans, order, turned, vars: {} }, answerType: 'component', solution: 'a',
        hints: [hint(1, turned ? 'wp.h1.gedreht' : 'wp.h1', {}, {}), hint(2, 'wp.h2', {}, { show: true })], meta: { ab: 'II', competence: 'bauplan' } };
    },
    check: (task, ans) => (ans === 'a' ? res(true) : res(false, ans === 'b' ? 'BAUPLAN_GESPIEGELT' : undefined)),
    brief: (ans, task) => (ans == null ? 'nichts gewählt' : 'Bauplan ' + (task.data.order.indexOf(ans) + 1) + ({ a: ' (richtig)', b: ' (gespiegelt)', c: ' (ein Turm anders)' }[ans])),
    solve: task => task.solution,
    label: task => 'Passender Bauplan' + (task.data.turned ? ' (gedreht)' : '') + ': ' + CU.key(task.data.target),
    praise: () => T('wp.ok'),
    render(stage, task, ctx) {
      const d = task.data, a = h('div', { class: 'f1-host' });
      mount(stage, ctx);
      cur.wrap.append(panel(T('template'), a), pickCards(d.order.map(o => plan(d.plans[o], { small: true, front: !d.turned })), 'wp.card'));
      cur.f = cubes({ heights: d.target, mode: 'none', tools: false, small: true }, a);
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => (cur.pick == null ? null : task.data.order[cur.pick])),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.pick = task.data.order.indexOf('a'); cur.locked = true; cur.draw(); } },
    resultText: resultText('welcherplan')
  };

  /* =====================================================================================================
     7  Ansichten (P3, AB II): Welche Ansicht gehört zu welcher Seite?
     ===================================================================================================== */
  const viewOf = (t, side) => ({ front: CU.front(t), right: CU.right(t), back: CU.front(t).slice().reverse(), left: CU.right(t).slice().reverse() }[side]);
  const ansichten = {
    generate(level, lp, rng) {
      for (;;) {
        const t = building(4, lp, rng), side = rng.pick(level === 5 ? ['front', 'right', 'back', 'left'] : ['front', 'right']), other = side === 'front' || side === 'back' ? 'right' : 'front';
        const a = viewOf(t, side), b = viewOf(t, other), c = a.slice().reverse(), key = x => trim(x).join(',');
        // drei verschiedene Ansichten: richtig · andere Seite · spiegelverkehrt (oder oben abgeflacht)
        let third = key(c) !== key(a) && key(c) !== key(b) ? c : a.map(x => Math.max(0, x - 1)).some(Boolean) ? a.map((x, i) => (i === a.indexOf(Math.max(...a)) ? x - 1 : x)) : null;
        if (!third || key(a) === key(b) || key(third) === key(a) || key(third) === key(b) || !trim(third).length) continue;
        const order = rng.shuffle(['a', 'b', 'c']), v = { side: T('side.' + side) };
        return { key: 'an' + CU.key(t) + side + order.join(''), prompt: T('an.p', v), data: { target: t, side, views: { a: trim(a), b: trim(b), c: trim(third) }, order, vars: v }, answerType: 'component', solution: 'a',
          hints: [hint(1, 'an.h1', v, {}), hint(2, 'an.h2', v, { show: true })], meta: { ab: 'II', competence: 'ansichten' } };
      }
    },
    check: (task, ans) => (ans === 'a' ? res(true) : res(false, ans === 'b' ? 'ANSICHT_SEITE' : undefined)),
    brief: (ans, task) => (ans == null ? 'nichts gewählt' : 'Ansicht ' + (task.data.order.indexOf(ans) + 1) + ({ a: ' (richtig)', b: ' (andere Seite)', c: ' (verändert)' }[ans])),
    solve: task => task.solution,
    label: task => 'Ansicht ' + task.data.vars.side + ': Bauplan ' + CU.key(task.data.target),
    praise: task => T('an.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, a = h('div', { class: 'f1-host' });
      mount(stage, ctx);
      cur.wrap.append(panel(T('template'), a), pickCards(d.order.map(o => shadow(d.views[o], true)), 'view.card'));
      cur.f = cubes({ heights: d.target, mode: 'none', tools: false, small: true }, a);
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => (cur.pick == null ? null : task.data.order[cur.pick])),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.pick = task.data.order.indexOf('a'); cur.locked = true; cur.draw(); } },
    resultText: resultText('ansichten')
  };

  /* =====================================================================================================
     8  Mit n Würfeln (P1, AB II): Gebäude zu einer Vorderansicht bauen – viele Lösungen
     ===================================================================================================== */
  const mitn = {
    generate(level, lp, rng) {
      let f; do f = range(1, rng.int(2, 3)).map(() => rng.int(1, 3)); while (f.every(x => x === f[0]) && f.length > 2);
      const min = f.reduce((a, b) => a + b, 0), rest = rng.int(1, lp === 'F' ? 2 : 3), n = min + rest;
      // Beispiel: Ansicht in der vorderen Reihe, die übrigen Würfel dahinter (nicht höher als der Turm davor)
      const ex = CU.empty(3); f.forEach((v, x) => { ex[2][x] = v; }); let left = rest; for (let y = 1; y >= 0 && left; y--) for (let x = 0; x < f.length && left; x++) { const add = Math.min(left, f[x]); ex[y][x] = add; left -= add; }
      const v = { n, min, rest };
      return { key: 'mn' + f.join('') + ':' + n, prompt: T('mn.p', v), data: { f, n, ex, vars: v }, answerType: 'component', solution: ex,
        hints: [hint(1, 'mn.h1', v, {}), hint(2, 'mn.h2', v, { show: true })], meta: { ab: 'II', competence: 'ansichten' } };
    },
    check(task, ans) { const d = task.data, a = ans.heights; return CU.count(a) === d.n && arrEq(trim(CU.front(a)), d.f) ? res(true) : res(false, CU.count(a) === d.n && arrEq(trim(CU.right(a)), d.f) ? 'ANSICHT_SEITE' : undefined); },
    brief: ans => CU.count(ans.heights) + ' Würfel, von vorn ' + (trim(CU.front(ans.heights)).join(' ') || '–'),
    solve: task => ({ heights: task.solution }),
    label: task => 'Mit ' + task.data.n + ' Würfeln, Ansicht von vorn ' + task.data.f.join(' '),
    praise: task => T('mn.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, b = h('div', { class: 'f1-host' }), state = h('p', { class: 'f1-state', 'aria-live': 'polite' });
      mount(stage, ctx);
      cur.wrap.append(panel(T('view.front'), shadow(d.f), state), panel(T('yours'), b));
      cur.f = cubes({ size: 3, max: 3 }, b);
      const upd = () => { state.textContent = T('mn.state', { c: cur.f.getValue().count, n: d.n }); };
      cur.f.on('change', upd); upd();
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ heights: cur.f.getValue().heights })),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.f.setInteractive(false); cur.f.animateSolution([{ heights: task.data.ex }]); } },
    resultText: resultText('mitn')
  };

  /* =====================================================================================================
     1  Frei bauen · 9  Bau-Diktat (zu zweit)
     ===================================================================================================== */
  function frei(box, ctx) {
    box.classList.add('f1-free');
    const a = h('div', { class: 'f1-host' }), side = h('div', { class: 'f1-side' }), say = h('p', { class: 'prompt', text: T('fr.p') });
    box.append(h('div', { class: 'f1-freeleft' }, say, a), side);
    const f = new CU(a, { size: 4, max: 4, turn: true });
    const xr = h('button', { type: 'button', class: 'btn f1-xray', 'aria-pressed': 'false', text: T('xray'), onclick: () => { f.setXray(!f.xray); xr.setAttribute('aria-pressed', String(f.xray)); } });
    const draw = () => { const v = f.getValue(); side.replaceChildren(h('p', { class: 'f1-state', text: T('fr.count', { n: v.count }) }), panel(T('plan'), plan(v.heights, { small: true })), panel(T('view.front'), shadow(v.front, true)), panel(T('view.right'), shadow(v.right, true)), xr); LA.app.free = { count: v.count, heights: v.heights, front: v.front, right: v.right, turns: v.turns }; };
    f.on('change', draw); draw();
    if (ctx.onLeave) ctx.onLeave(() => f.destroy());
  }
  function diktat(box, ctx) {
    box.classList.add('f1-free');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff)), say = h('p', { class: 'prompt', 'aria-live': 'polite' }), a = h('div', { class: 'f1-host' }), b = h('div', { class: 'f1-host' }), go = h('button', { type: 'button', class: 'btn btn-primary f1-go' });
    box.append(h('div', { class: 'f1-dtop' }, say, go), h('div', { class: 'f1-drow' }, panel(T('template'), a), panel(T('yours'), b)));
    let target, ft = null, fb = null, phase;
    const pub = () => { LA.app.diktat = { phase, target: CU.copy(target), built: fb ? fb.getValue().heights : null, covered: ft ? ft.covered : false }; };
    const begin = () => {
      if (ft) ft.destroy(); if (fb) fb.destroy();
      target = building(3, (ctx && ctx.lp) || 'S', rng); phase = 'look';
      ft = new CU(a, { heights: target, mode: 'none', tools: false, small: true }); fb = new CU(b, { size: target.length, max: 3, interactive: false });
      fb.on('change', pub); say.textContent = T('di.p'); go.textContent = T('di.cover'); pub();
    };
    go.onclick = () => {
      if (phase === 'look') { ft.cover(true); fb.setInteractive(true); phase = 'build'; say.textContent = T('di.build'); go.textContent = T('di.compare'); }
      else if (phase === 'build') { ft.cover(false); const same = CU.same(fb.getValue().heights, target); if (same) { phase = 'done'; fb.setInteractive(false); say.textContent = T('di.same'); go.textContent = T('di.new'); LA.feedback.tone(); } else { say.textContent = T('di.diff'); phase = 'fix'; go.textContent = T('di.compare'); } }
      else if (phase === 'fix') { const same = CU.same(fb.getValue().heights, target); if (same) { phase = 'done'; fb.setInteractive(false); say.textContent = T('di.same'); go.textContent = T('di.new'); LA.feedback.tone(); } else say.textContent = T('di.diff'); }
      else return begin();
      pub();
    };
    if (ctx.onLeave) ctx.onLeave(() => { if (ft) ft.destroy(); if (fb) fb.destroy(); });
    begin();
  }

  /* =====================================================================================================
     10  Raum-Fuchs (AB III)
     ===================================================================================================== */
  /** Zahl verschiedener Gebäude aus n Würfeln (zusammenhängend, gedrehte zählen einmal) */
  const COUNTS = {};
  function countBuildings(n) {
    if (COUNTS[n]) return COUNTS[n];
    const seen = new Set(), size = n, grid = CU.empty(size), rec = (cell, left) => {
      if (left === 0) { if (CU.connected(grid)) seen.add(CU.canon(grid)); return; }
      if (cell >= size * size) return;
      const y = Math.floor(cell / size), x = cell % size;
      for (let v = 0; v <= left; v++) { grid[y][x] = v; rec(cell + 1, left - v); }
      grid[y][x] = 0;
    };
    rec(0, n);
    return (COUNTS[n] = seen.size);
  }
  const cnt = (arr, v) => arr.filter(x => x === v).length;
  /** kleinste und größte Würfelzahl zu Vorder- und Seitenansicht */
  const viewMax = (f, s) => f.reduce((a, x) => a + s.reduce((b, y) => b + Math.min(x, y), 0), 0);
  const viewMin = (f, s) => { let t = 0; for (let v = 1; v <= 5; v++) t += v * Math.max(cnt(f, v), cnt(s, v)); return t; };
  const FO = ['anzahl', 'minmax', 'treppe', 'warum', 'finde'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'anzahl') { const n = rng.pick([2, 3, 4]), v = { n, s: countBuildings(n) }; return { key: 'anzahl' + n, kind, prompt: T('fo.anzahl.p', v), data: { n, vars: v }, answerType: 'number', solution: v.s, maxLen: 2, hints: [hint(1, 'fo.anzahl.h1', v, {}), hint(2, 'fo.anzahl.h2', v, {})], meta }; }
      if (kind === 'minmax') {
        let f, s; do { f = range(1, rng.int(2, 3)).map(() => rng.int(1, 3)); s = range(1, rng.int(2, 3)).map(() => rng.int(1, 3)); } while (Math.max(...f) !== Math.max(...s) || viewMin(f, s) === viewMax(f, s));
        const which = rng.chance(0.5) ? 'min' : 'max', sol = which === 'min' ? viewMin(f, s) : viewMax(f, s), v = { s: sol };
        return { key: which + f.join('') + ':' + s.join(''), kind, prompt: T('fo.' + which + '.p'), data: { f, s, which, vars: v }, answerType: 'number', solution: sol, maxLen: 2, hints: [hint(1, 'fo.' + which + '.h1', v, {}), hint(2, 'fo.' + which + '.h2', v, {})], meta };
      }
      if (kind === 'treppe') { const k = rng.int(4, 8), v = { k, s: k * (k + 1) / 2, sum: range(1, k).join(' + ') }; return { key: 'treppe' + k, kind, prompt: T('fo.treppe.p', v), data: { k, vars: v }, answerType: 'number', solution: v.s, maxLen: 2, hints: [hint(1, 'fo.treppe.h1', v, {}), hint(2, 'fo.treppe.h2', v, {})], meta }; }
      if (kind === 'warum') { const order = rng.shuffle(['a', 'b', 'c']), t = building(3, 'S', rng); return { key: 'warum' + CU.key(t) + order.join(''), kind, prompt: T('fo.warum.p'), data: { target: t, vars: {} }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T('fo.warum.' + o) })), hints: [hint(1, 'fo.warum.h1', {}, {}), hint(2, 'fo.warum.h2', {}, {})], meta }; }
      // finde: gedrehte Pläne desselben Gebäudes unter gespiegelten und veränderten
      for (;;) {
        const t = building(3, 'S', rng, { asym: true }), rots = [CU.rotate(t), CU.rotate(CU.rotate(t)), CU.rotate(CU.rotate(CU.rotate(t)))].filter((r, i, a) => a.findIndex(q => eqH(q, r)) === i && !eqH(r, t));
        const good = rng.shuffle(rots).slice(0, rng.int(2, Math.min(3, rots.length))), m = CU.mirror(t), bad = rng.shuffle([m, CU.rotate(m), CU.rotate(CU.rotate(m)), changed(t, rng), CU.rotate(changed(t, rng))]).filter(b => !CU.same(b, t));
        if (good.length < 2 || bad.length < 6 - good.length) continue;
        const cards = rng.shuffle(good.concat(bad.slice(0, 6 - good.length))), sol = cards.map((c, i) => (CU.same(c, t) ? i : -1)).filter(i => i >= 0), v = { n: sol.length };
        return { key: 'finde' + CU.key(t) + ':' + sol.join(''), kind, prompt: T('fo.finde.p'), data: { target: t, cards, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.finde.h1', v, {}), hint(2, 'fo.finde.h2', v, { show: true })], meta };
      }
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'warum') return res(ans === 'a');
      if (k === 'finde') return res(ans.length === task.solution.length && ans.every((x, i) => x === task.solution[i]));
      return res(Number(ans) === task.solution);
    },
    brief: ans => (Array.isArray(ans) ? (ans.length ? 'Baupläne ' + ans.map(i => i + 1).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { anzahl: 'Anzahl verschiedener Gebäude aus ' + d.n + ' Würfeln', minmax: (d.which === 'min' ? 'Kleinste' : 'Größte') + ' Würfelzahl zu zwei Ansichten', treppe: 'Wachsende Treppe mit ' + d.k + ' Stufen', warum: 'Begründe: Summe im Bauplan', finde: 'Finde alle gedrehten Baupläne' }[task.kind]; },
    praise: task => T('fo.' + (task.kind === 'minmax' ? task.data.which : task.kind) + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'anzahl') { cur.f = cubes({ size: 3, max: 4, turn: true }); }
      else if (k === 'minmax') cur.wrap.append(panel(T('view.front'), shadow(d.f)), panel(T('view.right'), shadow(d.s)));
      else if (k === 'treppe') cubes({ heights: [[1, 2, 3]], mode: 'none', tools: false, front: false });
      else if (k === 'warum') { const a = h('div', { class: 'f1-host' }); cur.wrap.append(panel(T('template'), a), panel(T('plan'), plan(d.target))); cubes({ heights: d.target, mode: 'none', tools: false, small: true }, a); }
      else {
        cur.sel = [];
        const btns = d.cards.map((c, i) => { const b = h('button', { type: 'button', class: 'btn f1-card', 'aria-pressed': 'false', 'aria-label': T('wp.card', { i: i + 1 }), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }); b.append(plan(c, { small: true, front: false })); return b; });
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(panel(T('plan'), plan(d.target, { small: true, front: false })), h('div', { class: 'f1-cards f1-six', role: 'group' }, btns));
      }
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     11  Körper erkennen (W-F1, Stufe 0, Kl. 1): Kugel, Würfel, Quader · Alltagsgegenstände · „Was rollt?“
     ===================================================================================================== */
  const KT = ['kugel', 'wuerfel', 'quader'];
  /** Gegenstände: gezeichnete Körper (d) oder freigegebene Bilder (sym, Q3) */
  const THINGS = [
    { id: 'kugelrot', type: 'kugel', d: 'kugel', c: '#e0453a' }, { id: 'kugelblau', type: 'kugel', d: 'kugel', c: '#3d7fd8' },
    { id: 'ball', type: 'kugel', sym: 'ball' }, { id: 'kugelgelb', type: 'kugel', sym: 'kugel' },
    { id: 'wuerfelgruen', type: 'wuerfel', d: 'wuerfel', c: '#43a35a' }, { id: 'wuerfelorange', type: 'wuerfel', d: 'wuerfel', c: '#ee8f2f' },
    { id: 'spielwuerfel', type: 'wuerfel', d: 'spielwuerfel', c: '#f6f3ea' }, { id: 'wuerfelbild', type: 'wuerfel', sym: 'wuerfel' },
    { id: 'quaderlila', type: 'quader', d: 'quader', c: '#8e62c4' }, { id: 'quaderstehend', type: 'quader', d: 'quaderhoch', c: '#e0453a' },
    { id: 'karton', type: 'quader', d: 'karton', c: '#c99a5b' }, { id: 'baustein', type: 'quader', d: 'quader', c: '#3d7fd8' }
  ];
  const thing = id => THINGS.find(x => x.id === id);
  /** Körper schräg von vorn gezeichnet (Kavalierperspektive, Licht von links oben) */
  function solidSvg(kind, color) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('class', 'f1-solid'); svg.setAttribute('aria-hidden', 'true');
    const el = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); svg.append(e); return e; };
    const shade = (c, f) => { const n = parseInt(c.slice(1), 16), ch = i => Math.max(0, Math.min(255, Math.round(((n >> i) & 255) * f))); return '#' + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1); };
    if (kind === 'kugel') {                                // Kugel: Grundfarbe, dunkler Rand unten rechts, Glanzlicht oben links (ohne Verlauf)
      el('ellipse', { cx: 50, cy: 90, rx: 26, ry: 5, fill: 'rgba(0,0,0,.15)' });
      el('circle', { cx: 50, cy: 52, r: 36, fill: shade(color, 0.7) });
      el('circle', { cx: 46, cy: 48, r: 31, fill: color });
      el('ellipse', { cx: 37, cy: 36, rx: 10, ry: 7, fill: 'rgba(255,255,255,.55)', transform: 'rotate(-30 37 36)' });
      el('circle', { cx: 50, cy: 52, r: 36, fill: 'none', stroke: '#22262a', 'stroke-width': 2.2 });
      return svg;
    }
    const [w, hh, dd] = { wuerfel: [50, 50, 26], spielwuerfel: [50, 50, 26], quader: [70, 34, 24], quaderhoch: [36, 64, 22], karton: [66, 40, 28] }[kind];
    const x0 = (100 - w - dd * 0.8) / 2, y0 = 100 - hh - (100 - hh - dd * 0.8) / 2, ox = dd * 0.8, oy = -dd * 0.8, P = pts => pts.map(q => q.join(',')).join(' ');
    const st = { stroke: '#22262a', 'stroke-width': 2.2, 'stroke-linejoin': 'round' };
    el('ellipse', { cx: x0 + w / 2 + ox / 2, cy: y0 + hh + 3, rx: w / 2 + 6, ry: 4, fill: 'rgba(0,0,0,.12)' });
    el('polygon', Object.assign({ points: P([[x0, y0], [x0 + ox, y0 + oy], [x0 + w + ox, y0 + oy], [x0 + w, y0]]), fill: shade(color, 1.25) }, st));
    el('polygon', Object.assign({ points: P([[x0 + w, y0], [x0 + w + ox, y0 + oy], [x0 + w + ox, y0 + hh + oy], [x0 + w, y0 + hh]]), fill: shade(color, 0.72) }, st));
    el('rect', Object.assign({ x: x0, y: y0, width: w, height: hh, fill: color }, st));
    if (kind === 'spielwuerfel') for (const [a, b] of [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]]) el('circle', { cx: x0 + a * w, cy: y0 + b * hh, r: 4.4, fill: '#22262a' });
    if (kind === 'karton') el('line', { x1: x0, y1: y0 + 9, x2: x0 + w, y2: y0 + 9, stroke: '#22262a', 'stroke-width': 1.8 });
    return svg;
  }
  /** Bild eines Gegenstands (Bild Q3, sonst gezeichnet) */
  function thingEl(t) { return (t.sym && LA.symbol(t.sym, '')) || solidSvg(t.d || t.type, t.c || '#3d7fd8'); }
  const koerper = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['finde', 'welcher', 'rollt']), meta = { ab: 'I', competence: 'koerper' };
      const one = type => rng.pick(THINGS.filter(x => x.type === type && (kind !== 'welcher' || x.sym || x.d !== type)));      // „Welcher Körper?“: Gegenstand, nicht schon der Musterkörper
      if (kind === 'welcher') {
        const type = rng.pick(KT), it = one(type), order = rng.shuffle(KT.slice()), v = { art: T('ko.art.' + type) };
        return { key: 'kw' + it.id + order.join(''), kind, prompt: T('ko.p.welcher'), data: { items: [it.id], order, type, vars: v }, answerType: 'component', solution: type,
          hints: [hint(1, 'ko.h1.' + type, v, {}), hint(2, 'ko.h2', v, { show: true })], meta };
      }
      const order = rng.shuffle(KT.slice()), items = order.map(one), type = kind === 'rollt' ? 'kugel' : rng.pick(KT), v = { art: T('ko.art.' + type) };
      return { key: 'k' + kind[0] + type + items.map(x => x.id).join(''), kind, prompt: T(kind === 'rollt' ? 'ko.p.rollt' : 'ko.p.finde.' + type), data: { items: items.map(x => x.id), order, type, vars: v }, answerType: 'component', solution: type,
        hints: [hint(1, kind === 'rollt' ? 'ko.h1.rollt' : 'ko.h1.' + type, v, {}), hint(2, kind === 'rollt' ? 'ko.h2.rollt' : 'ko.h2', v, { show: true })], meta };
    },
    check: (task, ans) => res(ans === task.solution),
    brief: ans => (ans == null ? 'nichts gewählt' : T('ko.art.' + ans)),
    solve: task => task.solution,
    label: task => ({ finde: 'Finde: ', welcher: 'Welcher Körper: ', rollt: 'Was rollt: ' }[task.kind]) + T('ko.art.' + task.data.type),
    praise: task => T(task.kind === 'rollt' ? 'ko.ok.rollt' : 'ko.ok', task.data.vars),
    variant: (task, rng, lp) => koerper.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      if (task.kind === 'welcher') {
        cur.wrap.append(h('div', { class: 'f1-thing f1-big' }, thingEl(thing(d.items[0]))));
        cur.wrap.append(pickCards(d.order.map(k => h('span', { class: 'f1-ko' }, solidSvg(k, '#9aa3ab'), h('span', { class: 'f1-kolabel', text: T('ko.name.' + k) }))), 'ko.card'));
      } else cur.wrap.append(pickCards(d.items.map(id => h('span', { class: 'f1-thing' }, thingEl(thing(id)))), 'ko.card'));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => (cur.pick == null ? null : task.data.order[cur.pick])),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.pick = task.data.order.indexOf(task.solution); cur.locked = true; cur.draw(); } },
    resultText: resultText('koerper')
  };

  LA.app = { modes: { frei: { free: frei }, nachbauen, wieviele, planschreiben, nachplan, welcherplan, ansichten, mitn, diktat: { free: diktat }, forscher, koerper }, THINGS, KT, building, changed, viewOf, viewMin, viewMax, countBuildings, trim, eqH };
})(typeof globalThis !== 'undefined' ? globalThis : this);
