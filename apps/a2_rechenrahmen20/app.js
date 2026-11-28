/* A2 Zwanziger-Rechenrahmen – App-Karte A2 in LERNAPPS.md.
   Übungsformen: frei · stelle · wieviele · plusminus · sagmir · augenzu · doppelt · raetsel · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, AB = LA.Abacus;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);

  const PALETTES = {
    'rot-blau': { c: ['#d0312d', '#3f72af'], n: ['rot', 'blau'] },
    'rot-gelb': { c: ['#d0312d', '#f0c330'], n: ['rot', 'gelb'] },
    'blau-gelb': { c: ['#3f72af', '#f0c330'], n: ['blau', 'gelb'] }
  };
  const palette = key => PALETTES[key] || PALETTES['rot-blau'];
  let look = { colors: 'rot-blau', direction: 'rtl' };     // wird beim Darstellen aus den Einstellungen gesetzt
  /** Farbwörter: {c1pl} = Farbe der ersten fünf gezählten Kugeln (bei „rechts zählen“ ist das die zweite Farbe) */
  const cv = () => { const n = palette(look.colors).n, a = look.direction === 'ltr' ? [n[1], n[0]] : n; return { c1pl: a[0] + 'e', c2pl: a[1] + 'e' }; };
  const tx = (key, vars) => T(key, Object.assign({}, cv(), vars));
  const hint = (stage, key, vars, action) => ({ stage, key, vars, text: tx(key, vars), action: action || {} });
  /** Hilfetexte mit den Farbwörtern der aktuellen Einstellung neu setzen */
  const retext = task => { for (const hi of task.hints) hi.text = tx(hi.key, hi.vars); };
  const rowsOf = level => (level === 1 ? 1 : 2);
  const near = (a, s) => (Math.abs(a - s) === 1 ? 'Z±1' : undefined);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  /** Form der Zahl für Texte: small (bis 5), five (6–9), full (10), ten (11–19), twenty */
  const shape = n => (n <= 5 ? 'small' : n < 10 ? 'five' : n === 10 ? 'full' : n < 20 ? 'ten' : 'twenty');
  const partVars = n => ({ n, a: n > 10 ? 10 : 5, b: n > 10 ? n - 10 : n - 5 });
  const h2key = (pre, n) => pre + '.h2' + ({ small: '.small', full: '.full', twenty: '.twenty' }[shape(n)] || '');
  const gripsText = n => (n === 1 ? T('grips.1') : T('grips.n', { n }));
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const showPattern = text => { const el = LA.shell.patternEl; if (el && text) { el.textContent = text; el.hidden = false; } };

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx, o) {
    look = { colors: ctx.settings.colors, direction: ctx.settings.direction };
    const pal = palette(look.colors);
    const wrap = h('div', { class: 'a2-frame' }), zone = h('div', { class: 'a2-zone', 'aria-live': 'polite' });
    stage.append(wrap, zone);
    const f = new AB(wrap, { rows: o.rows || 2, direction: look.direction, colors: pal.c, colorNames: pal.n, interactive: !!o.interactive, beadRem: 2.9 });
    if (o.state) f.setState({ rows: o.state });
    f.resetStats();
    ctx.onLeave(() => f.destroy());
    cur = { f, wrap, zone, stage };
    if (o.grips && ctx.settings.showGrips) {
      const badge = h('span', { class: 'tag a2-grips', text: gripsText(0) });
      zone.append(badge);
      f.on('gesture', gs => { badge.textContent = gripsText(gs.stats.grips); });
    }
    return f;
  }
  const eqEl = text => h('div', { class: 'a2-term', text });
  const answerOf = f => { const v = f.getValue(); return { rows: v.rows, other: v.other, grips: f.stats.grips, log: f.stats.log.slice() }; };
  const doneInput = (entry, submit) => LA.inputs.done(entry, submit, () => answerOf(cur.f), { markEl: cur.wrap, onLock: () => cur.f.setInteractive(false) });
  const flash = (f, ms, ctx, done) => LA.Cover.flash(f, ms, ctx.onLeave, m => { LA.app.lastFlash = m; if (done) done(); });

  /* =====================================================================================================
     2  Stelle ein – mit einem Griff (P1, AB I)
     ===================================================================================================== */
  const stelle = {
    generate(level, lp, rng) {
      const rows = rowsOf(level), n = level === 1 ? rng.int(1, 10) : (rng.chance(0.8) ? rng.int(11, 20) : rng.int(1, 10));
      const sh = shape(n), v = partVars(n);
      return {
        key: 'st' + n, prompt: T('st.p', { n }), data: { n, rows, vars: v, ideal: AB.gripsFor(n, rows) }, answerType: 'component', solution: n,
        hints: [hint(1, 'st.h1.' + sh, v, { highlight: n > 10 ? 'row0' : 'five' }), hint(2, h2key('st', n), v, { show: true })],
        meta: { ab: 'I', competence: 'einstellen20' }
      };
    },
    check(task, ans) {
      const d = task.data, total = AB.total(ans.rows);
      if (total !== d.n) return res(false, AB.total(ans.other) === d.n ? 'RICHTUNG' : near(total, d.n));
      const obs = [], canon = AB.isCanonical(ans.rows);
      if (!canon) obs.push('UEBERGANG_FEHLT');
      if (ans.grips >= d.ideal + 3) obs.push('GRIFF_EINZEL');
      const v = d.vars;
      const praise = !canon ? T('st.ok.rod', v) : ans.grips > d.ideal ? T('st.ok.more', v) : T(d.ideal === 1 ? 'st.ok.1' : 'st.ok.2', { n: d.n, b: d.n - 10 });
      return { ok: true, obs, praise, ideal: ans.grips <= d.ideal };
    },
    brief: ans => AB.total(ans.rows),
    solve: task => ({ rows: AB.canonical(task.data.n, task.data.rows), other: AB.canonical(task.data.n, task.data.rows).map(k => 10 - k), grips: task.data.ideal, log: [] }),
    label: task => 'Stelle ' + task.data.n + ' ein',
    render(stage, task, ctx) { mount(stage, ctx, { rows: task.data.rows, interactive: true, grips: true }); retext(task); },
    input: (entry, task, submit) => doneInput(entry, submit),
    applyHint(hi, task) {
      const f = cur.f, a = hi.action || {};
      if (a.highlight) f.highlight(a.highlight);
      if (a.show) { f.setInteractive(false); f.reset(); f.setState({ rows: AB.canonical(task.data.n, task.data.rows) }, { animate: true }); }
    },
    example: (level, lp, rng) => stelle.generate(level, lp, rng),
    resultText: resultText('stelle')
  };

  /* =====================================================================================================
     3  Wie viele? (P2/P3, AB I) – Rahmen gezeigt oder kurz gezeigt (Blitzblick)
     ===================================================================================================== */
  const wieviele = {
    generate(level, lp, rng) {
      const rows = rowsOf(level), n = level === 1 ? rng.int(1, 10) : (rng.chance(0.75) ? rng.int(11, 20) : rng.int(1, 10));
      const isFlash = lp !== 'F' && rng.chance(lp === 'Fuchs' ? 0.7 : 0.4);
      const sh = shape(n), v = partVars(n), h1 = sh === 'small' ? 'small' : n <= 10 ? 'five' : 'ten';
      return {
        key: 'wv' + n + (isFlash ? 'b' : ''), kind: isFlash ? 'blitz' : 'sicht', prompt: T(isFlash ? 'wv.p.flash' : 'wv.p'), data: { n, rows, flash: isFlash, vars: v }, answerType: 'number', solution: n, maxLen: 2,
        hints: [isFlash ? hint(1, 'wv.h1.flash', v, { flash: 2 }) : hint(1, 'wv.h1.' + h1, v, { highlight: n > 10 ? 'row0' : 'five', pattern: true }), hint(2, h2key('wv', n), v, { uncover: true, highlight: n > 10 ? 'row0' : 'five' })],
        meta: { ab: 'I', competence: 'ablesen20' }
      };
    },
    check(task, a) { a = Number(a); const d = task.data; return a === d.n ? res(true) : res(false, a === d.rows * 10 - d.n && a !== d.n ? 'RICHTUNG' : near(a, d.n)); },
    solve: task => task.solution,
    label: task => task.data.n + ' Kugeln' + (task.data.flash ? ' (Blitz)' : ''),
    praise: task => T('wv.ok' + ({ small: '.small', full: '.full', twenty: '.twenty' }[shape(task.data.n)] || ''), task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, f = mount(stage, ctx, { rows: d.rows, state: AB.canonical(d.n, d.rows) });
      retext(task);
      const timed = d.flash && LA.profiles.settings.timedModes !== false;
      if (timed) {
        f.cover(true, { instant: true });
        const start = h('button', { type: 'button', class: 'btn btn-primary', text: T('wv.start'), onclick: () => { start.disabled = true; flash(f, ctx.settings.flashMs, ctx); } });
        cur.zone.append(start);
      }
      if (ctx.lp === 'F') showPattern(T('wv.pattern'));
    },
    applyHint(hi, task, ctx) {
      const f = cur.f, a = hi.action || {};
      if (a.uncover) { if (f.cancelFlash) f.cancelFlash(); f.cover(false); }
      if (a.flash && f.covered) flash(f, a.flash * ctx.settings.flashMs, ctx);
      if (a.highlight && !f.covered) f.highlight(a.highlight, a.uncover ? 'still' : 'pulse');
      if (a.pattern) showPattern(T('wv.pattern'));
    },
    afterOk() { const f = cur.f; if (f.cancelFlash) f.cancelFlash(); f.cover(false); },
    example: (level, lp, rng) => wieviele.generate(level, 'F', rng),
    resultText: resultText('wieviele')
  };

  /* =====================================================================================================
     Plus und Minus: Zahlen ohne/mit Zehnerübergang (für plusminus, sagmir, augenzu)
     ===================================================================================================== */
  function pmNumbers(crossing, rng, op) {
    let a, b;
    if (!crossing) {
      if (op === '+') { if (rng.chance(0.5)) { a = rng.int(1, 9); b = rng.int(1, 10 - a); } else { a = rng.int(10, 19); b = rng.int(1, 20 - a); } }
      else if (rng.chance(0.5)) { a = rng.int(2, 10); b = rng.int(1, a - 1); } else { a = rng.int(11, 20); b = rng.int(1, a - 10); }
    } else if (op === '+') { a = rng.int(2, 9); b = rng.int(11 - a, 9); }
    else { a = rng.int(11, 18); b = rng.int(a - 9, 9); }
    return { a, b };
  }
  function pmData(crossing, rng, opChance) {
    const op = rng.chance(opChance == null ? 0.5 : opChance) ? '+' : '−';
    const { a, b } = pmNumbers(crossing, rng, op);
    const s = op === '+' ? a + b : a - b, d = op === '+' ? 10 - a : a - 10;
    return { a, b, op, s, cross: crossing, d, rest: b - d, o: op === '+' ? 'plus' : 'minus', sx: crossing ? '.x' : '', vars: { a, b, s, d, rest: b - d } };
  }
  /** Schritte, mit denen die App die Aufgabe vormacht (erst die Stange voll bzw. leer, dann der Rest) */
  const pmSteps = d => { const to = AB.canonical(d.s, 2), from = AB.canonical(d.a, 2), rows = d.op === '+' ? [0, 1] : [1, 0]; return rows.filter(r => from[r] !== to[r]).map(r => ({ row: r, to: to[r] })); };
  const pmWrongCode = (d, total) => (total === (d.op === '+' ? Math.abs(d.a - d.b) : d.a + d.b) ? 'MINUS_PLUS' : near(total, d.s));

  /* =====================================================================================================
     4  Plus und Minus (P1, AB I) – die Antwort ist der eingestellte Rahmen; die App zeigt, ob der Zehner gefüllt wurde
     ===================================================================================================== */
  const plusminus = {
    generate(level, lp, rng) {
      const d = pmData(level === 4, rng, lp === 'F' && level === 3 ? 0.65 : 0.5);
      const t = {
        key: d.a + d.op + d.b, kind: d.o, prompt: T('pm.p.' + d.o, d.vars), data: Object.assign(d, { ideal: AB.idealGrips(AB.canonical(d.a, 2), AB.canonical(d.s, 2)) }), answerType: 'component', solution: d.s,
        hints: [hint(1, 'pm.h1.' + d.o + d.sx, d.vars, { highlight: 'five' }), hint(2, 'pm.h2.' + d.o + d.sx, d.vars, { show: true })],
        meta: { ab: 'I', competence: 'rechnen20' }
      };
      if (d.op === '+') t.swapKey = d.b + '+' + d.a;
      return t;
    },
    check(task, ans) {
      const d = task.data, total = AB.total(ans.rows);
      if (total !== d.s) return res(false, pmWrongCode(d, total));
      const obs = [], canon = AB.isCanonical(ans.rows);
      if (!canon) obs.push('UEBERGANG_FEHLT');
      if (ans.grips >= d.ideal + 3) obs.push('GRIFF_EINZEL');
      const praise = !canon ? T(d.op === '+' ? 'pm.ok.rod' : 'pm.ok.rod.minus', d.vars) : ans.grips > d.ideal ? T('pm.ok.more', d.vars) : T('pm.ok.' + d.o + d.sx, d.vars);
      return { ok: true, obs, praise };
    },
    brief: ans => AB.total(ans.rows),
    solve: task => ({ rows: AB.canonical(task.data.s, 2), other: AB.canonical(task.data.s, 2).map(k => 10 - k), grips: task.data.ideal, log: [] }),
    label: task => task.data.a + ' ' + task.data.op + ' ' + task.data.b,
    render(stage, task, ctx) {
      const d = task.data;
      stage.append(eqEl(d.a + ' ' + d.op + ' ' + d.b + ' = ?'));
      mount(stage, ctx, { rows: 2, state: AB.canonical(d.a, 2), interactive: true, grips: true });
      retext(task);
    },
    input: (entry, task, submit) => doneInput(entry, submit),
    applyHint(hi, task) {
      const f = cur.f, a = hi.action || {}, d = task.data;
      if (a.highlight) f.highlight(d.cross ? (d.op === '+' ? 'row0' : 'row1') : a.highlight);
      if (a.show) { f.setInteractive(false); f.setState({ rows: AB.canonical(d.a, 2) }); f.animateSolution([{ pause: 300 }].concat(pmSteps(d))); }
    },
    example: (level, lp, rng) => plusminus.generate(level, 'F', rng),
    resultText: resultText('plusminus')
  };

  /* =====================================================================================================
     5  Sag mir, was ich tun soll (P2, AB I/II) – das Kind wählt die Anweisung, die App schiebt
     ===================================================================================================== */
  function instructions(d, rng) {
    const from = AB.canonical(d.a, 2), opts = [];
    const add = (value, label, moves) => {                  // moves: [[Stange, Änderung], …]
      const rows = from.slice(), steps = [];
      for (const [r, delta] of moves) { rows[r] += delta; if (rows[r] < 0 || rows[r] > 10) return; steps.push({ row: r, to: rows[r] }); }
      if (!opts.some(o => o.label === label)) opts.push({ value, label, steps, total: AB.total(rows) });
    };
    const sgn = d.op === '+' ? 1 : -1, verb = d.op === '+' ? 'dazu' : 'weg';
    if (d.cross) {
      const first = d.op === '+' ? 0 : 1, second = 1 - first;
      add('ok', T('sm.o.' + d.o + '.x', { x: d.d, y: d.rest }), [[first, sgn * d.d], [second, sgn * d.rest]]);
      add('sum', T('sm.o.' + d.o + '.x', { x: d.d, y: d.rest + 1 }), [[first, sgn * d.d], [second, sgn * (d.rest + 1)]]);
      add('rod', T('sm.o.' + d.o + '.all', { x: d.b }), [[second, sgn * d.b]]);
    } else {
      const r = d.op === '+' ? (from[0] + d.b <= 10 && from[1] === 0 ? 0 : 1) : (from[1] >= d.b ? 1 : 0), where = r === 0 ? 'oben' : 'unten';
      add('ok', T('sm.o.' + verb + '.' + where, { x: d.b }), [[r, sgn * d.b]]);
      add('op', T('sm.o.' + (d.op === '+' ? 'weg' : 'dazu') + '.' + where, { x: d.b }), [[r, -sgn * d.b]]);
      const others = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(x => x !== d.b).sort((p, q) => Math.abs(p - d.b) - Math.abs(q - d.b) || q - p);
      for (const x of others) if (opts.length < 3) add('sum', T('sm.o.' + verb + '.' + where, { x }), [[r, sgn * x]]);                                  // falsche Anzahl
      for (const x of others) if (opts.length < 3) add('opx', T('sm.o.' + (d.op === '+' ? 'weg' : 'dazu') + '.' + where, { x }), [[r, -sgn * x]]);   // falsche Richtung
    }
    return rng.shuffle(opts);
  }
  const sagmir = {
    generate(level, lp, rng) {
      const d = pmData(level === 4, rng), choices = instructions(d, rng);
      return {
        key: 'sm' + d.a + d.op + d.b + ':' + choices.map(c => c.value[0]).join(''), kind: d.o, prompt: T('sm.p.' + d.o + d.sx, d.vars), data: d, answerType: 'instr', solution: 'ok', choices,
        hints: [hint(1, 'sm.h1.' + d.o + d.sx, d.vars, { highlight: 'five' }), hint(2, 'pm.h2.' + d.o + d.sx, d.vars, { show: true })],
        meta: { ab: level === 4 ? 'II' : 'I', competence: 'rechnen20' }
      };
    },
    check: (task, v) => (v === 'ok' ? res(true) : res(false, { rod: 'UEBERGANG_FEHLT', op: 'MINUS_PLUS', opx: 'MINUS_PLUS', sum: 'Z±1' }[v])),
    brief: (v, task) => (task.choices.find(c => c.value === v) || {}).label || String(v),
    solve: () => 'ok',
    label: task => task.data.a + ' ' + task.data.op + ' ' + task.data.b + ' (Anweisung)',
    praise: task => T('pm.ok.' + task.data.o + task.data.sx, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      stage.append(eqEl(d.a + ' ' + d.op + ' ' + d.b + ' = ?'));
      mount(stage, ctx, { rows: 2, state: AB.canonical(d.a, 2) });
      retext(task);
    },
    /** Die App führt die gewählte Anweisung aus (auch eine falsche – das Kind sieht, was passiert), dann wird geprüft. */
    input(entry, task, submit) {
      const f = cur.f, d = task.data, box = h('div', { class: 'choices' });
      let busy = false, locked = false;
      const btns = task.choices.map(c => h('button', { type: 'button', class: 'btn choice', text: c.label, onclick: async () => {
        if (busy || locked) return;
        busy = true;
        for (const b of btns) b.classList.remove('is-sel');
        btns[task.choices.indexOf(c)].classList.add('is-sel');
        f.highlight('');
        f.setState({ rows: AB.canonical(d.a, 2) });
        await f.animateSolution([{ pause: 150 }].concat(c.steps));
        busy = false;
        if (f.svg.isConnected) submit(c.value);
      } }));
      box.append(...btns); entry.append(box);
      return { mark: k => { box.classList.remove('fb-ok', 'fb-again'); if (k) box.classList.add('fb-' + k); }, lock: () => { locked = true; for (const b of btns) b.disabled = true; } };
    },
    applyHint(hi, task) {
      const f = cur.f, a = hi.action || {}, d = task.data;
      if (a.highlight) { f.setState({ rows: AB.canonical(d.a, 2) }); f.highlight(d.cross ? (d.op === '+' ? 'row0' : 'row1') : 'five'); }
      if (a.show) { f.setState({ rows: AB.canonical(d.a, 2) }); f.animateSolution([{ pause: 300 }].concat(pmSteps(d))); }
    },
    example: (level, lp, rng) => sagmir.generate(level, 'F', rng),
    resultText: resultText('sagmir')
  };

  /* =====================================================================================================
     6  Augen zu (P3, AB II) – Rahmen abgedeckt; Stufe 5: nur noch im Kopf, Rahmen erst als Hilfe
     ===================================================================================================== */
  const augenzu = {
    generate(level, lp, rng) {
      const d = pmData(level === 5 ? rng.chance(0.6) : level === 4, rng), p4 = level === 5;
      d.sx = d.cross ? '.x' : '';
      const t = {
        key: 'az' + d.a + d.op + d.b, kind: d.o, prompt: T((p4 ? 'az.p4.' : 'az.p.') + d.o, d.vars), data: Object.assign(d, { p4 }), answerType: 'number', solution: d.s, maxLen: 2,
        hints: [hint(1, 'az.h1', d.vars, { uncover: true }), hint(2, 'pm.h2.' + d.o + d.sx, d.vars, { uncover: true, show: true })],
        meta: { ab: 'II', competence: 'vorstellung20' }
      };
      if (d.op === '+') t.swapKey = 'az' + d.b + '+' + d.a;
      return t;
    },
    check(task, a) { a = Number(a); const d = task.data; return a === d.s ? res(true) : res(false, pmWrongCode(d, a)); },
    solve: task => task.solution,
    label: task => task.data.a + ' ' + task.data.op + ' ' + task.data.b + (task.data.p4 ? ' (im Kopf)' : ' (Augen zu)'),
    praise: task => T('pm.ok.' + task.data.o + task.data.sx, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, f = mount(stage, ctx, { rows: 2, state: AB.canonical(d.a, 2) });
      retext(task);
      if (d.p4) { stage.prepend(eqEl(d.a + ' ' + d.op + ' ' + d.b + ' = ?')); cur.wrap.hidden = true; }      // Phase 4: Material nur als Hilfe auf Abruf
      else f.cover(true, { instant: true });
    },
    reveal(task, animate) {
      const f = cur.f, d = task.data;
      cur.wrap.hidden = false;
      f.cover(false);
      if (animate && f.getValue().total !== d.s) f.animateSolution([{ pause: 300 }].concat(pmSteps(d)));
    },
    applyHint(hi, task) { const a = hi.action || {}; if (a.uncover) augenzu.reveal(task, !!a.show); },
    afterOk(task) { augenzu.reveal(task, true); },
    example: (level, lp, rng) => augenzu.generate(level, 'F', rng),
    resultText: resultText('augenzu')
  };

  /* =====================================================================================================
     7  Doppelt und fast doppelt (P1/P2, AB I)
     ===================================================================================================== */
  const doppelt = {
    generate(level, lp, rng) {
      const fast = rng.chance(lp === 'F' ? 0.3 : 0.5), n = fast ? rng.int(1, 9) : rng.int(1, 10), m = fast ? n + 1 : n, s = n + m;
      const kind = fast ? 'fast' : 'doppel', vars = { n, m, s, d: 2 * n };
      return {
        key: 'dp' + n + (fast ? 'f' : 'd'), kind, prompt: T('dp.p.' + kind, vars), data: { n, m, s, fast, vars }, answerType: 'number', solution: s, maxLen: 2,
        hints: [hint(1, 'dp.h1.' + kind, vars, { highlight: fast ? 'five' : 'row1' }), hint(2, 'dp.h2.' + kind, vars, { show: true })],
        meta: { ab: 'I', competence: 'rechnen20' }
      };
    },
    check(task, a) { a = Number(a); return a === task.solution ? res(true) : res(false, near(a, task.solution)); },
    solve: task => task.solution,
    label: task => task.data.n + ' + ' + task.data.m,
    praise: task => T('dp.ok.' + task.kind, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      stage.append(eqEl(d.n + ' + ' + d.m + ' = ?'));
      mount(stage, ctx, { rows: 2, state: d.fast ? [d.n, d.m] : [d.n, 0], interactive: !d.fast, grips: false });
      retext(task);
    },
    applyHint(hi, task) {
      const f = cur.f, a = hi.action || {}, d = task.data;
      if (a.highlight) f.highlight(a.highlight);
      if (a.show) { f.setInteractive(false); f.highlight(''); f.setState({ rows: [d.n, d.m] }, { animate: true }); }
    },
    example: (level, lp, rng) => doppelt.generate(level, 'F', rng),
    resultText: resultText('doppelt')
  };

  /* =====================================================================================================
     9  Griff-Forscher (Fuchs, AB II/III)
     ===================================================================================================== */
  const FO = ['griffe', 'ein', 'warum', 'von', 'gleich'];
  const gripChoices = () => [1, 2, 3].map(v => ({ value: v, label: T('fo.g' + v) }));
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), base = { kind, meta: { ab: kind === 'warum' || kind === 'ein' ? 'III' : 'II', competence: 'forschen' } };
      if (kind === 'griffe') {
        const n = rng.int(1, 20), sol = AB.gripsFor(n, 2), vars = { n, b: n - 10 };
        return Object.assign(base, { key: 'griffe' + n, prompt: T('fo.griffe.p', vars), data: { n, vars, start: [0, 0] }, answerType: 'choice', solution: sol, choices: gripChoices(),
          hints: [hint(1, 'fo.griffe.h1', vars), hint(2, 'fo.griffe.h2.' + (n === 20 ? '20' : sol), vars, { show: AB.canonical(n, 2) })] });
      }
      if (kind === 'ein') {
        const span = rng.int(6, 9), from = rng.int(Math.max(1, 11 - span), 9), nums = Array.from({ length: span + 1 }, (_, i) => from + i), sol = nums.filter(x => AB.gripsFor(x, 2) === 1), vars = { list: sol.join(', ') };
        return Object.assign(base, { key: 'ein' + from + '-' + (from + span), prompt: T('fo.ein.p'), data: { nums, vars, start: [0, 0] }, answerType: 'multi', solution: sol,
          hints: [hint(1, 'fo.ein.h1', vars), hint(2, 'fo.ein.h2', vars)] });
      }
      if (kind === 'warum') {
        const n = rng.int(11, 19), vars = { n, b: n - 10 }, order = rng.shuffle(['a', n % 2 ? 'ungerade' : 'gerade', 'einzeln']);
        return Object.assign(base, { key: 'warum' + n + order.map(x => x[0]).join(''), prompt: T('fo.warum.p', vars), data: { n, vars, start: [0, 0] }, answerType: 'choice', solution: 'a',
          choices: order.map(v => ({ value: v, label: T('fo.warum.' + v, vars) })), hints: [hint(1, 'fo.warum.h1', vars), hint(2, 'fo.warum.h2', vars, { show: AB.canonical(n, 2) })] });
      }
      if (kind === 'von') {
        let a, b; do { a = rng.int(0, 20); b = rng.int(1, 20); } while (a === b);
        const sol = AB.idealGrips(AB.canonical(a, 2), AB.canonical(b, 2)), vars = { a, b };
        return Object.assign(base, { key: 'von' + a + '-' + b, prompt: T('fo.von.p', vars), data: { a, b, vars, start: AB.canonical(a, 2) }, answerType: 'choice', solution: sol, choices: gripChoices(),
          hints: [hint(1, 'fo.von.h1', vars), hint(2, 'fo.von.h2.' + sol, vars, { show: AB.canonical(b, 2) })] });
      }
      const k = rng.int(1, 10), n = 2 * k, vars = { n, k };
      return Object.assign(base, { key: 'gleich' + n, prompt: T('fo.gleich.p', vars), data: { n, k, vars, start: [0, 0] }, answerType: 'component', solution: n,
        hints: [hint(1, 'fo.gleich.h1', vars), hint(2, 'fo.gleich.h2', vars, { show: [k, k] })] });
    },
    check(task, ans) {
      const k = task.kind, d = task.data;
      if (k === 'ein') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]));
      if (k === 'gleich') { const total = AB.total(ans.rows); return total === d.n && ans.rows[0] === ans.rows[1] ? res(true) : res(false, near(total, d.n)); }
      return res(ans === task.solution);
    },
    brief(ans, task) { return task.kind === 'gleich' ? ans.rows.join('+') : Array.isArray(ans) ? ans.join(',') : ans; },
    solve(task) { const d = task.data; return task.kind === 'gleich' ? { rows: [d.k, d.k], other: [10 - d.k, 10 - d.k], grips: 2, log: [] } : task.solution; },
    label: task => ({ griffe: 'Griffe für ', ein: 'Mit 1 Griff: ', warum: 'Begründe: ', von: 'Griffe von–bis: ', gleich: 'Gleich viele: ' }[task.kind]) + (task.kind === 'ein' ? task.data.nums[0] + '–' + task.data.nums[task.data.nums.length - 1] : task.kind === 'von' ? task.data.a + '→' + task.data.b : task.data.n),
    praise(task) {
      const k = task.kind, v = task.data.vars;
      return k === 'griffe' ? T('fo.griffe.ok.' + task.solution) : k === 'ein' ? T('fo.ein.ok', v) : k === 'warum' ? T('fo.warum.ok', v) : k === 'von' ? T('fo.von.ok.' + task.solution) : T('fo.gleich.ok', v);
    },
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { mount(stage, ctx, { rows: 2, state: task.data.start, interactive: true, grips: true }); retext(task); },
    input(entry, task, submit) {
      if (task.kind === 'ein') { const api = LA.inputs.multi(entry, task.data.nums, submit), sol = api.solution; api.solution = t => sol(t.solution); return api; }
      return doneInput(entry, submit);
    },
    applyHint(hi) { const f = cur.f, a = hi.action || {}; if (a.show) { f.setInteractive(false); f.setState({ rows: a.show }, { animate: true }); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     1  Freies Schieben (auch Werkzeugmodus ?werkzeug=1)
     ===================================================================================================== */
  function tool(box, ctx) {
    look = { colors: ctx.settings.colors, direction: ctx.settings.direction };
    const s = ctx.settings, pal = palette(look.colors);
    box.classList.add('a2-free');
    let rows = 2, showNumber = false, showTerm = false, showGrips = !!s.showGrips, f = null;
    const rowSel = h('div', { class: 'a2-rows', role: 'radiogroup', 'aria-label': T('tb.rows') }), holder = h('div', { class: 'a2-frame' });
    const line = h('div', { class: 'a2-live', 'aria-live': 'polite' }), grips = h('span', { class: 'tag a2-grips' }), bar = h('div', { class: 'a2-tools', role: 'toolbar' });
    const draw = () => {
      const v = f.getValue(), log = f.stats.log;
      let text = '';
      if (showTerm && log.length) text = log.map((e, i) => { const dlt = e.to - e.from; return (i === 0 ? (dlt < 0 ? '− ' : '') : dlt < 0 ? ' − ' : ' + ') + Math.abs(dlt); }).join('') + ' = ' + v.total;
      else if (showNumber || showTerm) text = String(v.total);
      line.textContent = text;
      grips.textContent = gripsText(f.stats.grips);
      grips.hidden = !showGrips;
      if (f.stats.grips === 6 && log.every(e => Math.abs(e.to - e.from) === 1)) LA.shell.toast(T('free.grip'));       // Kugeln einzeln geschoben → Impuls
    };
    const toggle = (label, get, set) => { const b = h('button', { type: 'button', class: 'btn', 'aria-pressed': String(get()), text: label, onclick: () => { set(!get()); b.setAttribute('aria-pressed', String(get())); b.classList.toggle('is-sel', get()); draw(); } }); b.classList.toggle('is-sel', get()); return b; };
    const build = () => {
      if (f) f.destroy();
      holder.replaceChildren();
      f = new AB(holder, { rows, direction: look.direction, colors: pal.c, colorNames: pal.n, interactive: true, beadRem: 3.4 });
      f.setShowCounts(showNumber);
      f.on('change', draw);
      const coverBtn = toggle(T('tb.cover'), () => f.covered, v => { if (f.cancelFlash) f.cancelFlash(); f.cover(v); });
      bar.replaceChildren(h('button', { type: 'button', class: 'btn', text: T('tb.reset'), onclick: () => f.reset() }),
        toggle(T('tb.number'), () => showNumber, v => { showNumber = v; f.setShowCounts(v); }), toggle(T('tb.grips'), () => showGrips, v => { showGrips = v; }),
        toggle(T('tb.term'), () => showTerm, v => { showTerm = v; }), coverBtn,
        h('button', { type: 'button', class: 'btn', text: T('tb.flash'), onclick: () => flash(f, s.flashMs, ctx, () => { coverBtn.setAttribute('aria-pressed', 'true'); coverBtn.classList.add('is-sel'); }) }));
      for (const b of rowSel.children) { const on = +b.dataset.rows === rows; b.classList.toggle('is-sel', on); b.setAttribute('aria-checked', String(on)); }
      draw();
      LA.app.freeFrame = f;
    };
    for (const n of [1, 2]) rowSel.append(h('button', { type: 'button', class: 'btn', role: 'radio', 'data-rows': String(n), text: T('rows.' + n), onclick: () => { rows = n; build(); } }));
    box.append(rowSel, holder, h('div', { class: 'a2-status' }, line, grips), bar);
    ctx.onLeave(() => f && f.destroy());
    build();
  }

  /* =====================================================================================================
     8  Griff-Rätsel (Partnerspiel): A stellt verdeckt ein, B darf höchstens 4 Fragen stellen und rät dann
     ===================================================================================================== */
  function raetsel(box, ctx) {
    look = { colors: ctx.settings.colors, direction: ctx.settings.direction };
    const pal = palette(look.colors), rows = rowsOf(ctx.level), max = rows * 10, MAXQ = 4;
    box.classList.add('a2-riddle');
    const left = h('div', { class: 'rz-left' }), right = h('div', { class: 'rz-right' });
    const say = h('p', { class: 'prompt rz-say', 'aria-live': 'polite' }), holder = h('div', { class: 'a2-frame' }), list = h('div', { class: 'rz-list', 'aria-live': 'polite' }), ctrl = h('div', { class: 'rz-ctrl' });
    left.append(say, holder, list, ctrl);
    box.append(left, right);
    const f = new AB(holder, { rows, direction: look.direction, colors: pal.c, colorNames: pal.n, interactive: true });
    ctx.onLeave(() => { f.destroy(); if (LA.shell.numpad) { LA.shell.numpad.destroy(); LA.shell.numpad = null; } });
    let setter = 1, asked = 0, x = Math.floor(max / 2), np = null;
    LA.shell.currentText = () => say.textContent;
    const phaseSet = () => {
      asked = 0;
      if (np) { np.destroy(); np = LA.shell.numpad = null; }
      right.replaceChildren(); list.replaceChildren();
      f.cover(false); f.reset(); f.setInteractive(true);
      say.textContent = T('rz.set', { p: setter, q: 3 - setter });
      ctrl.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary', text: T('rz.hide'), onclick: phaseAsk }));
      LA.app.riddle = { phase: 'set', setter };
    };
    const status = () => { const n = MAXQ - asked; say.textContent = T(n === 0 ? 'rz.ask.0' : n === 1 ? 'rz.ask.1' : 'rz.ask', { q: 3 - setter, n }); for (const b of ctrl.querySelectorAll('button')) b.disabled = n === 0; };
    const ask = (text, yes) => { if (asked >= MAXQ) return; asked++; list.append(h('span', { class: 'tag rz-a' }, text + ' ', h('b', { text: T(yes ? 'rz.yes' : 'rz.no') }))); status(); };
    const phaseAsk = () => {
      const n = f.getValue().total;
      f.setInteractive(false); f.cover(true);
      const xLabel = h('button', { type: 'button', class: 'btn btn-primary rz-more', onclick: () => ask(T('rz.more', { x }), n > x) });
      const setX = v => { x = LA.clamp(v, 0, max - 1); xLabel.textContent = T('rz.more', { x }); };
      ctrl.replaceChildren(
        h('div', { class: 'rz-step' }, h('button', { type: 'button', class: 'btn', text: '−', 'aria-label': T('rz.less'), onclick: () => setX(x - 1) }), xLabel, h('button', { type: 'button', class: 'btn', text: '+', 'aria-label': T('rz.greater'), onclick: () => setX(x + 1) })),
        h('button', { type: 'button', class: 'btn', text: T('rz.even'), onclick: () => ask(T('rz.even'), n % 2 === 0) }),
        rows === 2 ? h('button', { type: 'button', class: 'btn', text: T('rz.full'), onclick: () => ask(T('rz.full'), n >= 10) }) : null);
      setX(Math.floor(max / 2));
      np = LA.shell.numpad = new LA.Numpad(right, { maxLen: 2, onOk: guess => {
        f.cover(false);
        np.mark(guess === n ? 'ok' : '');
        say.textContent = T(guess === n ? 'rz.right' : 'rz.wrong', { n });
        if (guess === n) LA.feedback.tone();
        ctrl.replaceChildren();
        np.confirm(T('rz.swap'), () => { setter = 3 - setter; phaseSet(); });
        LA.app.riddle = { phase: 'done', setter, n, guess };
      } });
      status();
      LA.app.riddle = { phase: 'ask', setter, n };
    };
    phaseSet();
  }

  LA.app = {
    PALETTES, pmNumbers, pmSteps, instructions, shape,       // für Tests
    tool,
    modes: { frei: { free: tool }, stelle, wieviele, plusminus, sagmir, augenzu, doppelt, raetsel: { free: raetsel }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
