/* A1 Plättchenfeld (Fünfer-, Zehner-, Zwanzigerfeld) mit Blitzblick – App-Karte A1 in LERNAPPS.md.
   Übungsformen: frei · lege · wieviele · blitz · zerlegen · freunde · plusminus · doppel · passt · memory · duell · forscher
   Jeder Rundenmodus hat generate/check (reine Logik, in Node testbar) und render/input/applyHint (Darstellung). */
(function (g) {
  'use strict';
  const LA = g.LA, TF = LA.TokenField;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);

  /* ---------- Stufen, Farben, kleine Helfer ---------- */
  const LV = {
    1: { field: '5', max: 5, lay: 'struct' }, 2: { field: '10', max: 10, lay: 'struct' }, 3: { field: '10', max: 10, lay: 'random' },
    4: { field: '20', max: 20, lay: 'struct' }, 5: { field: '20', max: 20, lay: 'random' }, 6: { field: '20', max: 20 }, 7: { field: '20', max: 20 },
    8: { field: 'strip', max: 5, lay: 'struct' }, 9: { field: 'strip', max: 10, lay: 'struct' }          // W-A1: Rechenstreifen (in der Anzeige vor Stufe 1)
  };
  const PALETTES = {
    'rot-blau': { c: ['#d0312d', '#3f72af'], n: ['rot', 'blau'] },
    'rot-gelb': { c: ['#d0312d', '#f0c330'], n: ['rot', 'gelb'] },
    'blau-gelb': { c: ['#3f72af', '#f0c330'], n: ['blau', 'gelb'] }
  };
  const palette = key => PALETTES[key] || PALETTES['rot-blau'];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  /** Farbwörter für Texte: {c1pl} „rote“, {c1s} „rot“, {C1} „Rot“ */
  const colorVars = key => { const n = palette(key).n; return { c1pl: n[0] + 'e', c2pl: n[1] + 'e', c1s: n[0], c2s: n[1], C1: cap(n[0]), C2: cap(n[1]) }; };
  let colorKey = 'rot-blau';                              // wird beim Darstellen aus den Einstellungen gesetzt
  const cv = () => colorVars(colorKey);
  /** Text mit Aufgaben- und Farbvariablen */
  const tx = (key, vars) => T(key, Object.assign({}, cv(), vars));
  /** Zerlegung für Satzmuster: 6–10 → 5 und Rest, 11–20 → 10 und Rest */
  const parts = n => (n <= 5 ? null : n <= 10 ? [5, n - 5] : [10, n - 10]);
  const pick = (rng, lo, hi) => rng.int(lo, hi);
  const hints = (h1, h2) => [{ stage: 1, text: h1[0], action: h1[1] || {} }, { stage: 2, text: h2[0], action: h2[1] || {} }];
  const near = (a, s) => (Math.abs(a - s) === 1 ? 'Z±1' : undefined);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);

  /* ---------- Darstellung: Feld im Arbeitsbereich ---------- */
  let cur = null;                                          // { f: TokenField, zone, task } der aktuellen Aufgabe

  function mountField(stage, ctx, o) {
    colorKey = ctx.settings.colors;
    const pal = palette(colorKey);
    const wrap = h('div', { class: 'a1-field' });
    const zone = h('div', { class: 'a1-zone', 'aria-live': 'polite' });
    stage.append(wrap, zone);
    const f = new TF(wrap, { field: o.field, colors: pal.c, colorNames: pal.n, interactive: !!o.interactive, fillRule: o.fillRule || 'free', color: o.color || 1, cellRem: o.cellRem });
    if (o.cells) f.setState({ cells: o.cells, crossed: o.crossed });
    if (o.mode) f.setMode(o.mode);
    f.on('rule', rule => LA.shell.toast(T('tf.rule.' + rule)));
    ctx.onLeave(() => f.destroy());
    cur = { f, zone, wrap, stage };
    return f;
  }
  const rule = ctx => TF.defaultRule('20', ctx.settings.fillRule);
  const structCells = (field, red, blue, ctx) => TF.layout(field, red, blue, { rule: ctx.settings.fillRule });
  const eqEl = text => h('div', { class: 'a1-term', text });

  /** Werkzeugleiste zum Feld: Farben, Streichen, Alle wenden, Leeren (je nach Bedarf). */
  function toolbar(f, want) {
    const bar = h('div', { class: 'a1-tools', role: 'toolbar' });
    const pal = palette(colorKey), v = cv();
    const group = [];
    const sel = b => { for (const x of group) { x.classList.toggle('is-sel', x === b); x.setAttribute('aria-pressed', String(x === b)); } };
    const colorBtn = (i, label) => {
      const b = h('button', { type: 'button', class: 'btn a1-color', onclick: () => { f.setMode('place'); f.setColor(i); sel(b); } },
        h('span', { class: 'a1-swatch' + (i === 2 ? ' is-ring' : ''), style: 'background:' + pal.c[i - 1] }), label);
      group.push(b); bar.append(b); return b;
    };
    if (want.color) { const b1 = colorBtn(1, v.C1); colorBtn(2, v.C2); sel(f.o.color === 2 ? group[1] : b1); }
    if (want.cross) { const b = h('button', { type: 'button', class: 'btn', text: T('tb.cross'), onclick: () => { f.setMode('cross'); sel(b); } }); group.push(b); bar.append(b); if (f.o.mode === 'cross') sel(b); }
    if (want.flip) bar.append(h('button', { type: 'button', class: 'btn', text: T('tb.flip'), onclick: () => f.flipAll() }));
    if (want.clear) bar.append(h('button', { type: 'button', class: 'btn', text: T('tb.clear'), onclick: () => f.clear() }));
    return bar;
  }

  /* ---------- Eingaben ---------- */
  /** Knopf „Fertig“ für Aufgaben, bei denen das gelegte Feld die Antwort ist. */
  function doneInput(entry, submit) {
    const f = cur.f;
    return LA.inputs.done(entry, submit, () => ({ cells: f.cells.slice(), gesture: Object.assign({}, f.stats) }), { markEl: cur.wrap, onLock: () => f.setInteractive(false) });
  }
  const slotsInput = (...a) => LA.inputs.slots(...a), multiInput = (...a) => LA.inputs.multi(...a);

  const showPattern = text => { const el = LA.shell.patternEl; if (el && text) { el.textContent = text; el.hidden = false; } };
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);

  /* =====================================================================================================
     2  Lege die Zahl (P1, AB I) – Antwort ist das gelegte Feld; Rückmeldung auch zur Struktur
     ===================================================================================================== */
  const lege = {
    generate(level, lp, rng) {
      const L = LV[level];
      const n = level === 4 ? (rng.chance(0.8) ? pick(rng, 11, 20) : pick(rng, 6, 10)) : pick(rng, 1, L.max);
      const p = parts(n), vars = { n, a: p ? p[0] : n, b: p ? p[1] : 0 };
      const kind = !p ? 'small' : n <= 10 ? 'five' : 'ten';
      return {
        key: 'lege-' + n, prompt: T('lege.p', vars), data: { n, field: L.field, vars }, answerType: 'component', solution: n,
        hints: hints([T('lege.h1.' + kind, vars), { highlight: n <= 10 ? 'group5' : 'rows' }], [T(p ? 'lege.h2' : 'lege.h2.small', vars), { lay: true }]),
        meta: { ab: 'I', competence: 'darstellen20' }
      };
    },
    check(task, ans) {
      const n = task.data.n, c = TF.count(ans.cells).total, v = task.data.vars;
      if (c !== n) return res(false, near(c, n));
      const obs = [], gs = ans.gesture || {};
      const struct = TF.isStructured(task.data.field, ans.cells);
      if (!struct) obs.push('STRUKT_IGN');
      if (n >= 6 && gs.taps >= 6 && !gs.drags) obs.push('ZAEHLT');
      const praise = !struct ? T('lege.ok.unstruct', v) : obs.includes('ZAEHLT') ? T('lege.ok.count', v) : T(parts(n) ? 'lege.ok' : 'lege.ok.small', v);
      return { ok: true, obs, praise };
    },
    brief: ans => TF.count(ans.cells).total,
    solve: task => ({ cells: TF.layout(task.data.field, task.data.n, 0), gesture: { taps: 0, drags: 1 } }),
    label: task => 'Lege ' + task.data.n,
    render(stage, task, ctx) {
      const f = mountField(stage, ctx, { field: task.data.field, interactive: true, fillRule: ctx.settings.fillRule });
      stage.append(toolbar(f, { clear: true }));
    },
    input: (entry, task, submit) => doneInput(entry, submit),
    applyHint(hint, task, ctx) {
      const f = cur.f, a = hint.action || {};
      if (a.highlight) f.highlight(a.highlight);
      if (a.lay) { f.setInteractive(false); f.clear(); f.highlight(task.data.n <= 10 ? 'group5' : 'rows', 'still'); f.setState({ cells: structCells(task.data.field, task.data.n, 0, ctx) }, { animate: true }); }
    },
    example: (level, lp, rng) => lege.generate(level, lp, rng),
    resultText: resultText('lege')
  };

  /* =====================================================================================================
     3  Wie viele? (P2/P3, AB I) und 4 Blitzblick (P3, mit Zeit)
     ===================================================================================================== */
  function countTask(level, rng, blitz) {
    const L = LV[level], random = L.lay === 'random';
    let n;
    if (level === 4) n = rng.chance(0.75) ? pick(rng, 11, 20) : pick(rng, 6, 10);
    else if (level === 5) n = pick(rng, 4, 16);
    else if (level === 3) n = pick(rng, 2, 9);
    else n = pick(rng, 1, L.max);
    const color = rng.chance(0.5) ? 1 : 2;
    const cells = random ? TF.layout(L.field, color === 1 ? n : 0, color === 2 ? n : 0, { mode: 'random', rng }) : null;
    const p = parts(n), vars = { n, a: p ? p[0] : n, b: p ? p[1] : 0 };
    const kind = !p ? 'small' : n <= 10 ? 'five' : 'ten';
    const h1 = blitz ? [T('blitz.h1'), { flash: 2 }] : random ? [T('wv.h1.sort'), { sort: true }] : [T('wv.h1.' + kind), { highlight: n <= 10 ? 'group5' : 'rows' }];
    return {
      key: (blitz ? 'b' : 'w') + n + (color === 1 ? 'r' : 'b') + (random ? '-' + cells.map((c, i) => (c ? i.toString(36) : '')).join('') : ''),
      prompt: T(blitz ? 'blitz.p' : 'wv.p'), data: { n, color, field: L.field, cells, random, vars, blitz: !!blitz }, answerType: 'number', solution: n, maxLen: 2,
      hints: hints(h1, [T(p ? 'wv.h2' : 'wv.h2.small', vars), { sort: true, highlight: n <= 10 ? 'group5' : 'rows', uncover: true }]),
      pattern: null,
      meta: { ab: 'I', competence: 'anzahl20' }
    };
  }
  const countCells = (task, ctx) => task.data.cells || structCells(task.data.field, task.data.color === 1 ? task.data.n : 0, task.data.color === 2 ? task.data.n : 0, ctx);
  const countCheck = (task, a) => (Number(a) === task.solution ? res(true) : res(false, near(Number(a), task.solution)));
  const countPraise = task => T(parts(task.data.n) ? 'wv.ok' : 'wv.ok.small', task.data.vars);
  function countHint(hint, task, ctx) {
    const f = cur.f, a = hint.action || {}, d = task.data;
    if (a.uncover) { if (f.cancelFlash) f.cancelFlash(); f.cover(false); }
    if (a.sort && d.random) f.setState({ cells: structCells(d.field, d.color === 1 ? d.n : 0, d.color === 2 ? d.n : 0, ctx) }, { animate: true });
    if (a.highlight) f.highlight(a.highlight, a.sort ? 'still' : 'pulse');
    if (a.flash) flash(f, a.flash * ctx.settings.flashMs, ctx);
    if (hint.stage === 1 && !d.blitz) showPattern(T('wv.pattern'));
  }

  const wieviele = {
    generate: (level, lp, rng) => countTask(level, rng, false),
    check: countCheck, praise: countPraise, applyHint: countHint,
    label: task => task.data.n + ' Plättchen' + (task.data.random ? ' (verstreut)' : ''),
    solve: task => task.solution,
    render(stage, task, ctx) { mountField(stage, ctx, { field: task.data.field, cells: countCells(task, ctx) }); if (ctx.lp === 'F') showPattern(T('wv.pattern')); },
    example: (level, lp, rng) => countTask(level, rng, false),
    resultText: resultText('wieviele')
  };

  /** Feld für ms Millisekunden zeigen, dann zudecken. Die tatsächliche Dauer steht in LA.app.lastFlash (Abnahme: ± 50 ms). */
  function flash(f, ms, ctx, done) {
    let stop = false, timer = null;
    const cancel = () => { stop = true; clearTimeout(timer); };
    ctx.onLeave(cancel);
    if (f.cancelFlash) f.cancelFlash();
    f.cancelFlash = cancel;
    const t0 = f.cover(false, { instant: true });
    const tick = () => {
      if (stop) return;
      const left = ms - (performance.now() - t0);
      if (left <= 3) { const t1 = f.cover(true, { instant: true }); LA.app.lastFlash = { ms, actual: t1 - t0 }; if (done) done(); return; }
      if (left > 30) timer = setTimeout(tick, left - 22); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  const blitz = {
    generate: (level, lp, rng) => countTask(level, rng, true),
    check: countCheck, praise: countPraise, applyHint: countHint,
    label: task => 'Blitz: ' + task.data.n + ' Plättchen',
    solve: task => task.solution,
    render(stage, task, ctx) {
      const f = mountField(stage, ctx, { field: task.data.field, cells: countCells(task, ctx) });
      f.cover(true, { instant: true });
      const start = h('button', { type: 'button', class: 'btn btn-primary', text: T('blitz.start'), onclick: () => { start.disabled = true; flash(f, ctx.settings.flashMs, ctx, () => { cur.shown = true; }); } });
      cur.zone.append(start);
      cur.start = start;
    },
    /** Nach der richtigen Antwort: aufdecken zur Kontrolle und fragen „Wie hast du es gesehen?“ */
    afterOk(task, ctx, entry) {
      const f = cur.f, n = task.data.n, p = parts(n);
      if (f.cancelFlash) f.cancelFlash();
      f.cover(false);
      f.highlight(n <= 10 ? 'group5' : 'rows', 'still');
      const opts = (p ? [['parts', T('blitz.how.parts', { a: p[0], b: p[1] })], ['other', T('blitz.how.other')]] : [['glance', T('blitz.how.glance')]]).concat([['counted', T('blitz.how.counted')]]);
      const row = h('div', { class: 'a1-how' }, h('span', { text: T('blitz.how') }));
      for (const [id, label] of opts) row.append(h('button', { type: 'button', class: 'btn', text: label, onclick: () => {
        entry.how = id;
        if (id === 'counted') { entry.obs = (entry.obs || []).concat(['ZAEHLT']); row.replaceChildren(h('span', { text: T('blitz.how.thanks') })); }
        else row.remove();
        LA.shell.save();
      } }));
      cur.zone.replaceChildren(row);
    },
    resultText: resultText('blitz')
  };

  /* =====================================================================================================
     5  Zerlegen sehen (P2, AB I): Plusaufgabe bzw. beide Tauschaufgaben zum zweifarbigen Feld
     ===================================================================================================== */
  function twoColors(level, rng, distinct) {
    const L = LV[level];
    const lo = level === 4 ? 11 : level === 2 ? 3 : 2;
    let n, r;
    do { n = pick(rng, lo, L.max); r = pick(rng, 1, n - 1); } while (distinct && r * 2 === n);
    return { n, r, b: n - r, field: L.field };
  }
  const termOk = (row, r, b, n) => row[2] === n && ((row[0] === r && row[1] === b) || (row[0] === b && row[1] === r));
  const termErr = (row, r, b, n) => (((row[0] === r && row[1] === b) || (row[0] === b && row[1] === r)) ? near(row[2], n) : (Math.abs(row[0] + row[1] - n) === 1 ? 'Z±1' : undefined));

  const zerlegen = {
    generate(level, lp, rng) {
      const pT = lp === 'F' || level === 1 ? 0 : lp === 'Fuchs' ? 0.6 : 0.3;
      const variant = rng.chance(pT) ? 'tausch' : 'plus';
      const d = twoColors(level, rng, variant === 'tausch');
      const vars = { r: d.r, b: d.b, n: d.n };
      return {
        key: 'z' + d.r + '-' + d.b + variant[0], kind: variant, prompt: T('zer.p.' + variant), data: Object.assign(d, { variant, vars }), answerType: 'slots',
        solution: variant === 'tausch' ? [[d.r, d.b, d.n], [d.b, d.r, d.n]] : [[d.r, d.b, d.n]],
        hints: [{ stage: 1, key: 'zer.h1.' + variant, text: tx('zer.h1.' + variant, vars), action: { pattern: true } }, { stage: 2, key: 'zer.h2.' + variant, text: tx('zer.h2.' + variant, vars), action: {} }],
        meta: { ab: 'I', competence: 'zerlegen' }
      };
    },
    check(task, rows) {
      const { r, b, n, variant } = task.data;
      if (!rows.every(row => termOk(row, r, b, n))) { const bad = rows.find(row => !termOk(row, r, b, n)); return res(false, termErr(bad, r, b, n)); }
      if (variant === 'tausch' && rows[0][0] === rows[1][0]) return res(false, 'TAUSCH');
      return res(true);
    },
    brief: rows => rows.map(x => x[0] + '+' + x[1] + '=' + x[2]).join(' / '),
    solve: task => task.solution,
    label: task => task.data.r + ' und ' + task.data.b + (task.data.variant === 'tausch' ? ' (Tauschaufgaben)' : ''),
    praise: task => tx('zer.ok.' + task.data.variant, task.data.vars),
    render(stage, task, ctx) {
      mountField(stage, ctx, { field: task.data.field, cells: structCells(task.data.field, task.data.r, task.data.b, ctx) });
      for (const hi of task.hints) hi.text = tx(hi.key, task.data.vars);          // Farbwörter aus den Einstellungen
      if (ctx.lp === 'F') showPattern(tx('zer.pattern'));
    },
    input(entry, task, submit) { const api = slotsInput(entry, task.solution.length, submit); const sol = api.solution; api.solution = t => sol(t.solution); return api; },
    applyHint(hint) { if ((hint.action || {}).pattern) showPattern(tx('zer.pattern')); },
    example: (level, lp, rng) => zerlegen.generate(level, 'F', rng),
    resultText: resultText('zerlegen')
  };

  /* =====================================================================================================
     6  Zehnerfreunde (P1–P3, AB I): „Wie viele fehlen bis 10/20?“ – Phase 3 mit Abdecktuch
     ===================================================================================================== */
  const freunde = {
    generate(level, lp, rng) {
      const Tg = level === 4 ? 20 : 10, field = LV[level].field;
      const n = level === 4 ? pick(rng, 10, 19) : pick(rng, 1, 9);
      const phase = lp === 'F' ? 1 : lp === 'Fuchs' ? 3 : (rng.chance(0.4) ? 3 : 2);
      const m = Tg - n, vars = { n, m, T: Tg };
      return {
        key: 'f' + Tg + '-' + n, kind: 'p' + phase, prompt: T('fr.p' + phase, vars), data: { n, m, target: Tg, phase, field, vars }, answerType: 'number', solution: m, maxLen: 2,
        hints: hints([T('fr.h1', vars), { uncover: true, highlight: 'empty' }], [T('fr.h2', vars), { uncover: true, fill: true }]),
        meta: { ab: 'I', competence: 'zehnerfreunde' }
      };
    },
    check(task, a) { a = Number(a); return a === task.solution ? res(true) : res(false, near(a, task.solution) || 'ERG_FALSCH'); },
    solve: task => task.solution,
    label: task => task.data.n + ' → bis ' + task.data.target,
    praise: task => T('fr.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      const f = mountField(stage, ctx, { field: d.field, cells: structCells(d.field, d.n, 0, ctx), interactive: d.phase === 1, color: 2 });
      if (d.phase === 3) f.cover(true, { instant: true });
      if (ctx.lp === 'F') showPattern(T('fr.pattern', d.vars));
    },
    applyHint(hint, task, ctx) {
      const f = cur.f, a = hint.action || {}, d = task.data;
      if (a.uncover) f.cover(false);
      if (a.highlight) f.highlight(a.highlight);
      if (a.fill) { f.setInteractive(false); f.highlight(''); f.setState({ cells: structCells(d.field, d.n, d.m, ctx) }, { animate: true }); }
      if (hint.stage === 1) showPattern(T('fr.pattern', d.vars));
    },
    afterOk(task, ctx) { const f = cur.f, d = task.data; f.cover(false); f.setInteractive(false); f.setState({ cells: structCells(d.field, d.n, d.m, ctx) }, { animate: true }); },
    example: (level, lp, rng) => freunde.generate(level, 'F', rng),
    resultText: resultText('freunde')
  };

  /* =====================================================================================================
     7  Plus und Minus legen (P1 → P2, AB I): legen bzw. streichen, Teilschritte über die 10
     ===================================================================================================== */
  function pmNumbers(level, rng, op) {
    let a, b;
    if (level === 6) {                                    // ohne Zehnerübergang
      if (op === '+') { if (rng.chance(0.5)) { a = pick(rng, 1, 9); b = pick(rng, 1, 10 - a); } else { a = pick(rng, 10, 19); b = pick(rng, 1, 20 - a); } }
      else if (rng.chance(0.5)) { a = pick(rng, 2, 10); b = pick(rng, 1, a - 1); } else { a = pick(rng, 11, 20); b = pick(rng, 1, a - 10); }
    } else if (op === '+') { a = pick(rng, 2, 9); b = pick(rng, 11 - a, 9); }      // mit Zehnerübergang
    else { a = pick(rng, 11, 18); b = pick(rng, a - 9, 9); }
    return { a, b };
  }
  const pmCross = (a, b, op) => (op === '+' ? a < 10 && a + b > 10 : a > 10 && a - b < 10);

  const plusminus = {
    generate(level, lp, rng) {
      const op = rng.chance(lp === 'F' && level === 6 ? 0.65 : 0.5) ? '+' : '−';
      const { a, b } = pmNumbers(level, rng, op);
      const s = op === '+' ? a + b : a - b, x = pmCross(a, b, op);
      const d = op === '+' ? 10 - a : a - 10, rest = b - d;
      const vars = { a, b, s, d, rest }, o = op === '+' ? 'plus' : 'minus', sx = x ? '.x' : '';
      const t = {
        key: a + op + b, kind: o, prompt: T(lp === 'F' ? 'pm.p.' + o + '.F' : 'pm.p', vars), say: T(lp === 'F' ? 'pm.p.' + o + '.F' : 'pm.p', vars) + ' ' + a + ' ' + op + ' ' + b,
        data: { a, b, op, s, cross: x, d, rest, lay: lp === 'F', vars }, answerType: 'number', solution: s, maxLen: 2,
        hints: hints([T('pm.h1.' + o + sx, vars), { highlight: 'group5' }], [T('pm.h2.' + o + sx, vars), { show: true }]),
        meta: { ab: 'I', competence: 'plusminus' }
      };
      if (op === '+') t.swapKey = b + '+' + a;
      return t;
    },
    check(task, ans) {
      const { a, b, op, s } = task.data; ans = Number(ans);
      if (ans === s) return res(true);
      if (ans === (op === '+' ? Math.abs(a - b) : a + b)) return res(false, 'MINUS_PLUS');
      return res(false, near(ans, s) || (Math.abs(ans - s) === 10 ? 'Z±10' : undefined));
    },
    solve: task => task.solution,
    label: task => task.data.a + ' ' + task.data.op + ' ' + task.data.b,
    praise: task => T('pm.ok.' + task.kind + (task.data.cross ? '.x' : ''), task.data.vars),
    /** Feld nach dem Rechnen: plus → a und b in zwei Farben; minus → a Plättchen, die letzten b durchgestrichen */
    final(task, ctx) {
      const { a, b, op } = task.data, ord = TF.order('20', rule(ctx));
      if (op === '+') return { cells: structCells('20', a, b, ctx) };
      const cells = structCells('20', a, 0, ctx), crossed = cells.map(() => false);
      for (let i = a - b; i < a; i++) crossed[ord[i]] = true;
      return { cells, crossed };
    },
    render(stage, task, ctx) {
      const d = task.data;
      stage.append(eqEl(d.a + ' ' + d.op + ' ' + d.b + ' = ?'));
      const f = mountField(stage, ctx, { field: '20', cells: structCells('20', d.a, 0, ctx), interactive: d.lay, color: 2, mode: d.op === '−' ? 'cross' : 'place' });
      if (!d.lay) {                                          // Standard/Fuchs: die App legt bzw. streicht vor (Beschreiben mit Sicht)
        const fin = plusminus.final(task, ctx), ord = TF.order('20', rule(ctx));
        const steps = d.op === '+' ? [{ pause: 350 }, { cells: ord.slice(d.a, d.a + d.b), color: 2 }] : [{ pause: 350 }, { cross: ord.slice(d.a - d.b, d.a).reverse() }];
        f.animateSolution(steps).then(() => { if (f.svg.isConnected) f.setState(fin); });
      }
    },
    applyHint(hint, task, ctx) {
      const f = cur.f, a = hint.action || {};
      if (a.highlight) f.highlight(a.highlight);
      if (a.show) { f.setInteractive(false); f.highlight('rows', 'still'); f.animToken++; f.setState(plusminus.final(task, ctx)); }
    },
    example: (level, lp, rng) => plusminus.generate(level, 'F', rng),
    resultText: resultText('plusminus')
  };

  /* =====================================================================================================
     8  Verdoppeln (P1, AB I): obere Reihe liegt, unten genauso viele legen → Doppelaufgabe
     ===================================================================================================== */
  const doppel = {
    generate(level, lp, rng) {
      const field = LV[level].field, n = level === 4 ? (rng.chance(0.7) ? pick(rng, 6, 10) : pick(rng, 1, 5)) : pick(rng, 1, 5);
      const vars = { n, s: 2 * n };
      return {
        key: 'd' + n, prompt: T('dp.p'), data: { n, field, vars }, answerType: 'number', solution: 2 * n, maxLen: 2,
        hints: hints([T('dp.h1', vars), { highlight: 'row1' }], [T('dp.h2', vars), { show: true }]),
        meta: { ab: 'I', competence: 'plusminus' }
      };
    },
    check(task, a) { a = Number(a); return a === task.solution ? res(true) : res(false, near(a, task.solution)); },
    solve: task => task.solution,
    label: task => task.data.n + ' + ' + task.data.n,
    praise: task => T('dp.ok', task.data.vars),
    cells(task, both) { const { cols } = TF.dims(task.data.field), c = new Array(cols * 2).fill(0); for (let i = 0; i < task.data.n; i++) { c[i] = 1; if (both) c[cols + i] = 2; } return c; },
    render(stage, task, ctx) {
      stage.append(eqEl(task.data.n + ' + ' + task.data.n + ' = ?'));
      mountField(stage, ctx, { field: task.data.field, cells: doppel.cells(task, false), interactive: true, color: 2 });
    },
    applyHint(hint, task) {
      const f = cur.f, a = hint.action || {};
      if (a.highlight) f.highlight(a.highlight);
      if (a.show) { f.setInteractive(false); f.highlight(''); f.setState({ cells: doppel.cells(task, true) }, { animate: true }); }
    },
    example: (level, lp, rng) => doppel.generate(level, 'F', rng),
    resultText: resultText('doppel')
  };

  /* =====================================================================================================
     9  Passt das? (P2, AB II): Feld und Aufgabe vergleichen; falls nicht: verbessern
     ===================================================================================================== */
  const passt = {
    generate(level, lp, rng) {
      const d = twoColors(level, rng, false), { r, b, n } = d;
      const max = LV[level].max, u = rng.next();
      let type = u < 0.25 ? 'fit' : u < 0.45 ? 'tausch' : u < 0.72 ? 'sum' : 'summand';
      if (type === 'tausch' && r === b) type = 'fit';
      if (type === 'summand' && n + 1 > max && r === 1) type = 'sum';          // kein passender falscher Summand im Zahlenraum
      let x = r, y = b, z = n;
      if (type === 'tausch') { x = b; y = r; }
      if (type === 'sum') z = n + (n < max && rng.chance(0.5) ? 1 : -1);        // Summe um eins daneben
      if (type === 'summand') { const up = n + 1 <= max && (r === 1 || rng.chance(0.5)); x = up ? r + 1 : r - 1; z = x + y; }   // erster Summand um eins daneben
      const fits = type === 'fit' || type === 'tausch';
      const vars = { r, b, n, x, y, z }, k = type === 'tausch' ? 'tausch' : fits ? 'fit' : 'not';
      return {
        key: 'p' + r + '-' + b + ':' + x + '+' + y + '=' + z, kind: type, prompt: T('pa.p'), say: T('pa.p') + ' ' + x + ' + ' + y + ' = ' + z,
        data: Object.assign(d, { x, y, z, fits, type, vars, k }), answerType: 'passt', solution: fits ? { says: true } : { says: false, term: [r, b, n] },
        hints: [{ stage: 1, key: 'pa.h1', text: tx('pa.h1', vars), action: { highlight: 'group5' } }, { stage: 2, key: 'pa.h2.' + k, text: tx('pa.h2.' + k, vars), action: {} }],
        meta: { ab: 'II', competence: 'zerlegen' }
      };
    },
    check(task, ans) {
      const { r, b, n, fits, type } = task.data;
      if (fits) return ans.says ? res(true) : res(false, type === 'tausch' ? 'TAUSCH' : undefined);
      if (ans.says) return res(false);
      return termOk(ans.term, r, b, n) ? res(true) : res(false, termErr(ans.term, r, b, n));
    },
    brief: ans => (ans.says ? 'stimmt' : 'stimmt nicht' + (ans.term ? ': ' + ans.term[0] + '+' + ans.term[1] + '=' + ans.term[2] : '')),
    solve: task => task.solution,
    label: task => task.data.r + ' und ' + task.data.b + ', Aufgabe ' + task.data.x + ' + ' + task.data.y + ' = ' + task.data.z,
    praise: task => T('pa.ok.' + task.data.k, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mountField(stage, ctx, { field: d.field, cells: structCells(d.field, d.r, d.b, ctx) });
      cur.wrap.after(eqEl(d.x + ' + ' + d.y + ' = ' + d.z));
      for (const hi of task.hints) hi.text = tx(hi.key, d.vars);
    },
    input(entry, task, submit) {
      const box = h('div', { class: 'choices' });
      let inner = null;
      const yes = h('button', { type: 'button', class: 'btn choice', text: T('pa.yes'), onclick: () => submit({ says: true }) });
      const no = h('button', { type: 'button', class: 'btn choice', text: T('pa.no'), onclick: () => {
        if (inner) return;
        box.hidden = true;                                   // Platz für die Verbesserung: Aufgabe mit Lücken und Ziffernblock
        inner = slotsInput(entry, 1, rows => submit({ says: false, term: rows[0] }), T('pa.no') + '. ' + T('pa.fix'));
        LA.shell.confirmBox.remove();
      } });
      box.append(yes, no); entry.append(box);
      return {
        mark: k => { if (inner) inner.mark(k); else { box.classList.remove('fb-ok', 'fb-again'); if (k) box.classList.add('fb-' + k); } },
        retry: () => inner && inner.retry(),
        solution: t => { if (inner && !t.data.fits) inner.solution([t.solution.term]); },
        lock: () => { yes.disabled = no.disabled = true; if (inner) inner.lock(); }
      };
    },
    applyHint(hint) { if ((hint.action || {}).highlight) cur.f.highlight(hint.action.highlight); },
    resultText: resultText('passt')
  };

  /* =====================================================================================================
     12  Lege anders (Fuchs, AB II/III): Finde alle · Begründe · Gleich viele in beiden Reihen · Anders legen
     ===================================================================================================== */
  const evens = (lo, hi) => { const out = []; for (let i = lo; i <= hi; i++) if (i % 2 === 0) out.push(i); return out; };
  const FO_KINDS = ['alle', 'warum', 'gleich', 'geht', 'anders'];

  const forscher = {
    generate(level, lp, rng, forceKind) {
      const L = LV[level], field = L.field, kind = forceKind || rng.pick(FO_KINDS);
      const lo = level === 4 ? 11 : 3;
      const base = { kind, meta: { ab: kind === 'alle' || kind === 'warum' ? 'III' : 'II', competence: 'forschen' } };
      if (kind === 'alle' || kind === 'warum') {
        const n = pick(rng, Math.max(lo, 4), L.max), vars = { n, n1: n - 1, n2: n - 2, size: L.max };
        if (kind === 'alle') return Object.assign(base, {
          key: 'alle' + n, promptKey: 'fo.alle.p', prompt: tx('fo.alle.p', vars), data: { n, field, vars }, answerType: 'number', solution: n - 1, maxLen: 2,
          hints: hints([T('fo.alle.h1', vars), {}], [T('fo.alle.h2', vars), { list: true }])
        });
        const order = rng.shuffle(['a', n % 2 ? 'ungerade' : 'gerade', 'feld']);
        return Object.assign(base, {
          key: 'warum' + n + order.map(x => x[0]).join(''), prompt: T('fo.warum.p', vars), data: { n, field, vars, order }, answerType: 'choice', solution: 'a',
          choices: order.map(v => ({ value: v, label: T('fo.warum.' + v, vars) })),
          hints: [{ stage: 1, key: 'fo.warum.h1', text: tx('fo.warum.h1', vars), action: {} }, { stage: 2, key: 'fo.warum.h2', text: tx('fo.warum.h2', vars), action: { list: true } }]
        });
      }
      if (kind === 'gleich') {
        const span = pick(rng, 5, level === 4 ? 9 : 7), from = pick(rng, level === 4 ? 11 : 1, L.max - span), to = from + span;
        const nums = Array.from({ length: span + 1 }, (_, i) => from + i), sol = evens(from, to), vars = { list: sol.join(', ') };
        return Object.assign(base, {
          key: 'gleich' + from + '-' + to, prompt: T('fo.gleich.p'), data: { field, nums, vars }, answerType: 'multi', solution: sol,
          hints: hints([T('fo.gleich.h1'), {}], [T('fo.gleich.h2', vars), {}])
        });
      }
      if (kind === 'geht') {
        const n = pick(rng, level === 4 ? 11 : 3, L.max), even = n % 2 === 0, k = Math.floor(n / 2);
        const vars = { n, k, k1: even ? k - 1 : k, k2: even ? k + 1 : k + 1 };
        const order = rng.shuffle(['ja', 'nein', 'falsch']);
        return Object.assign(base, {
          key: 'geht' + n + order.map(x => x[0]).join(''), prompt: T('fo.geht.p', vars), data: { n, field, vars, even }, answerType: 'choice', solution: even ? 'ja' : 'nein',
          choices: order.map(v => ({ value: v, label: T('fo.geht.' + v, v === 'ja' && !even ? { k: k + 1 } : vars) })).filter((c, i, arr) => arr.findIndex(x => x.label === c.label) === i),
          hints: hints([T('fo.geht.h1', vars), {}], [T('fo.geht.h2.' + (even ? 'ja' : 'nein'), vars), { halves: true }])
        });
      }
      // anders: gleiche Anzahl, andere Aufteilung in zwei Farben
      let n, r; do { n = pick(rng, Math.max(lo, 4), L.max); r = pick(rng, 1, n - 1); } while (n < 3);
      const b = n - r, r2 = r > 1 ? r - 1 : r + 1, vars = { n, r, b, r2, b2: n - r2 };
      return Object.assign(base, {
        key: 'anders' + r + '-' + b, prompt: tx('fo.anders.p', vars), promptKey: 'fo.anders.p', data: { n, r, b, field, vars }, answerType: 'component', solution: n,
        hints: [{ stage: 1, key: 'fo.anders.h1', text: tx('fo.anders.h1', vars), action: {} }, { stage: 2, key: 'fo.anders.h2', text: tx('fo.anders.h2', vars), action: { lay: true } }]
      });
    },
    check(task, ans) {
      const d = task.data;
      if (task.kind === 'alle') { const a = Number(ans); return a === task.solution ? res(true) : res(false, near(a, task.solution)); }
      if (task.kind === 'warum' || task.kind === 'geht') return res(ans === task.solution);
      if (task.kind === 'gleich') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]));
      const c = TF.count(ans.cells);
      if (c.total !== d.n) return res(false, near(c.total, d.n));
      if (!c.red || !c.blue || c.red === d.r) return res(false);
      return { ok: true, praise: T('fo.anders.ok', { r2: c.red, b2: c.blue, n: d.n }) };
    },
    brief(ans, task) { return task.kind === 'anders' ? (c => c.red + '+' + c.blue)(TF.count(ans.cells)) : Array.isArray(ans) ? ans.join(',') : ans; },
    solve(task) { const d = task.data; return task.kind === 'anders' ? { cells: TF.layout(d.field, d.vars.r2, d.vars.b2), gesture: {} } : task.solution; },
    label: task => ({ alle: 'Finde alle: ', warum: 'Begründe: ', gleich: 'Gleich viele: ', geht: 'Geht das? ', anders: 'Lege anders: ' }[task.kind]) + (task.data.n || task.data.nums[0] + '–' + task.data.nums[task.data.nums.length - 1]),
    praise(task) {
      const k = task.kind, v = task.data.vars;
      return k === 'alle' ? T('fo.alle.ok', v) : k === 'warum' ? T('fo.warum.ok', v) : k === 'gleich' ? T('fo.gleich.ok', v) : k === 'geht' ? T('fo.geht.ok.' + (task.data.even ? 'ja' : 'nein'), v) : null;
    },
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      colorKey = ctx.settings.colors;
      if (task.promptKey) { task.prompt = tx(task.promptKey, d.vars); LA.shell.promptEl.textContent = task.prompt; }
      for (const hi of task.hints) if (hi.key) hi.text = tx(hi.key, d.vars);
      if (k === 'anders') { stage.classList.add('a1-row'); const pic = h('div', { class: 'a1-pic', role: 'img', 'aria-label': d.r + ' und ' + d.b }); pic.innerHTML = TF.picture(d.field, structCells(d.field, d.r, d.b, ctx), { colors: palette(colorKey).c }); stage.append(pic); }
      const f = mountField(stage, ctx, { field: d.field, interactive: true, fillRule: 'free', cellRem: 3 });
      stage.append(toolbar(f, { color: true, clear: true }));
      if (k === 'alle') {                                    // gefundene Zerlegungen werden automatisch gesammelt
        const found = new Set(), list = h('div', { class: 'a1-found' }, h('span', { text: T('fo.alle.found') }));
        cur.zone.append(list);
        cur.addFound = (r, b) => { const key = r + ' + ' + b; if (found.has(key)) return; found.add(key); list.append(h('span', { class: 'tag', text: key })); };
        f.on('change', v => { if (v.total === d.n && v.red && v.blue && TF.isStructured(d.field, f.cells) && !/21/.test(TF.order(d.field, 'row').map(i => f.cells[i]).join(''))) cur.addFound(v.red, v.blue); });
      }
    },
    input(entry, task, submit) {
      if (task.kind === 'gleich') { const api = multiInput(entry, task.data.nums, submit); const sol = api.solution; api.solution = t => sol(t.solution); return api; }
      return doneInput(entry, submit);
    },
    applyHint(hint, task, ctx) {
      const f = cur.f, a = hint.action || {}, d = task.data;
      if (a.list && cur.addFound) for (let r = 1; r < d.n; r++) cur.addFound(r, d.n - r);
      if (a.list && task.kind === 'warum') { const list = h('div', { class: 'a1-found' }); for (let r = 1; r < d.n; r++) list.append(h('span', { class: 'tag', text: r + ' + ' + (d.n - r) })); cur.zone.replaceChildren(list); }
      if (a.halves) { const k = Math.floor(d.n / 2), { cols } = TF.dims(d.field), c = new Array(cols * 2).fill(0); for (let i = 0; i < k; i++) { c[i] = 1; c[cols + i] = 1; } if (d.n % 2) c[k] = 2; f.setInteractive(false); f.setState({ cells: c }, { animate: true }); }
      if (a.lay) { f.setInteractive(false); f.clear(); f.setState({ cells: structCells(d.field, d.vars.r2, d.vars.b2, ctx) }, { animate: true }); }
    },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     1  Freies Legen (auch Werkzeugmodus ?werkzeug=1): Werkzeug ohne Aufgabe, Zahl und Term live
     ===================================================================================================== */
  function tool(box, ctx) {
    colorKey = ctx.settings.colors;
    const s = ctx.settings;
    box.classList.add('a1-free');
    let field = TF.dims(s.field) ? s.field : '20', showNumber = false, showTerm = false, f = null, tapsInRow = 0;
    const fieldRow = h('div', { class: 'a1-fields', role: 'radiogroup', 'aria-label': T('tb.field') });
    const holder = h('div', { class: 'a1-field' });
    const line = h('div', { class: 'a1-live', 'aria-live': 'polite' });
    const bar = h('div', { class: 'a1-toolwrap' });
    const draw = () => {
      const v = f.getValue();
      let text = '';
      if (showTerm) text = v.crossed ? v.total + ' − ' + v.crossed + ' = ' + v.rest : v.red && v.blue ? v.red + ' + ' + v.blue + ' = ' + v.total : String(v.total);
      else if (showNumber) text = String(v.rest);
      line.textContent = text;
    };
    const toggle = (label, get, set) => { const b = h('button', { type: 'button', class: 'btn', 'aria-pressed': String(get()), text: label, onclick: () => { set(!get()); b.setAttribute('aria-pressed', String(get())); b.classList.toggle('is-sel', get()); draw(); } }); b.classList.toggle('is-sel', get()); return b; };
    const build = () => {
      if (f) f.destroy();
      holder.replaceChildren();
      f = new TF(holder, { field, colors: palette(colorKey).c, colorNames: palette(colorKey).n, interactive: true, fillRule: field === 'd10' && s.fillRule !== 'free' ? 'frame' : s.fillRule, cellRem: 3.8 });
      f.on('change', draw);
      f.on('rule', r => LA.shell.toast(T('tf.rule.' + r)));
      f.on('gesture', gs => {                              // einzelnes Antippen, obwohl Ziehen möglich wäre → Impuls
        if (gs.kind === 'tap') tapsInRow++; else if (gs.kind === 'drag') tapsInRow = -99;
        if (tapsInRow === 6) LA.shell.toast(T('free.grip'));
      });
      const tools = toolbar(f, { color: true, cross: true, flip: true, clear: true });
      const coverBtn = toggle(T('tb.cover'), () => f.covered, v => { if (f.cancelFlash) f.cancelFlash(); f.cover(v); });
      tools.append(toggle(T('tb.number'), () => showNumber, v => { showNumber = v; }), toggle(T('tb.term'), () => showTerm, v => { showTerm = v; }), coverBtn,
        h('button', { type: 'button', class: 'btn', text: T('tb.flash'), onclick: () => flash(f, s.flashMs, ctx, () => { coverBtn.setAttribute('aria-pressed', 'true'); coverBtn.classList.add('is-sel'); }) }));
      bar.replaceChildren(tools);
      for (const b of fieldRow.children) { const on = b.dataset.field === field; b.classList.toggle('is-sel', on); b.setAttribute('aria-checked', String(on)); }
      tapsInRow = 0;
      draw();
      LA.app.freeField = f;
    };
    for (const id of ['5', '10', '20', 'd10']) fieldRow.append(h('button', { type: 'button', class: 'btn', role: 'radio', 'data-field': id, text: T('field.' + id), onclick: () => { field = id; build(); } }));
    box.append(fieldRow, holder, line, bar);
    ctx.onLeave(() => f && f.destroy());
    build();
  }

  /* =====================================================================================================
     10  Memory „Feld – Zahl“ (Partnerspiel, auch allein): Paare aus Feldbild und Zahl bzw. Term
     ===================================================================================================== */
  function memory(box, ctx) {
    colorKey = ctx.settings.colors;
    const L = LV[ctx.level] || LV[2], pal = palette(colorKey);
    const pairsN = ctx.lp === 'F' ? 4 : ctx.lp === 'Fuchs' ? 8 : 6;
    const rng = LA.rng.mulberry32(LA.embed.params.seed != null ? LA.rng.seedFrom(LA.embed.params.seed + ':memory') : LA.rng.newSeed());
    let players = 2;
    box.classList.add('a1-mem');
    const status = h('div', { class: 'mem-status', 'aria-live': 'polite' });
    const grid = h('div', { class: 'mem-grid', 'data-n': String(pairsN * 2) });
    const modeRow = h('div', { class: 'mem-mode', role: 'radiogroup' });
    box.append(h('div', { class: 'mem-top' }, modeRow, status), grid);
    let timer = null;
    ctx.onLeave(() => clearTimeout(timer));

    const start = () => {
      clearTimeout(timer);
      const lo = ctx.level === 4 ? 6 : 1, values = rng.shuffle(Array.from({ length: L.max - lo + 1 }, (_, i) => lo + i)).slice(0, pairsN);
      const cards = rng.shuffle(values.flatMap(n => {
        const r = ctx.lp === 'Fuchs' && n > 1 ? rng.int(1, n - 1) : n;
        return [{ n, pic: TF.picture(L.field, TF.layout(L.field, r, n - r, { rule: ctx.settings.fillRule }), { colors: pal.c }), alt: n + ' Plättchen' }, { n, text: ctx.lp === 'Fuchs' && n > 1 ? r + ' + ' + (n - r) : String(n) }];
      }));
      let open = [], turn = 1, busy = false;
      const score = [0, 0, 0];
      const draw = () => {
        const left = cards.filter(c => !c.found).length;
        status.replaceChildren();
        if (!left) { status.append(h('strong', { text: T('mem.done') }), h('button', { type: 'button', class: 'btn btn-primary', text: T('mem.again'), onclick: start })); }
        else status.append(h('span', { text: players === 2 ? T('mem.turn', { p: turn }) : T('mem.find') }));
        if (players === 2) for (const p of [1, 2]) status.append(h('span', { class: 'tag mem-score' + (p === turn && left ? ' is-turn' : ''), text: T('mem.player', { p }) + ': ' + score[p] + ' ' + T(score[p] === 1 ? 'mem.pair' : 'mem.pairs') }));
        else status.append(h('span', { class: 'tag mem-score', text: score[1] + ' ' + T(score[1] === 1 ? 'mem.pair' : 'mem.pairs') }));
        for (const b of modeRow.children) { const on = +b.dataset.p === players; b.classList.toggle('is-sel', on); b.setAttribute('aria-checked', String(on)); }
      };
      const show = (c, on) => {
        c.open = on;
        c.el.classList.toggle('is-open', on);
        c.el.setAttribute('aria-label', on ? (c.alt || c.text) : T('mem.card', { i: cards.indexOf(c) + 1 }));
        if (on) { if (c.pic) c.el.innerHTML = c.pic; else c.el.textContent = c.text; } else c.el.textContent = '';
      };
      const close = () => { clearTimeout(timer); for (const c of open) show(c, false); open = []; busy = false; if (players === 2) turn = 3 - turn; draw(); };
      grid.replaceChildren(...cards.map(c => {
        c.el = h('button', { type: 'button', class: 'mem-card', onclick: () => {
          if (c.found || c.open) return;
          if (busy) close();                                 // nächster Zug deckt die offenen Karten zu
          show(c, true); open.push(c);
          if (open.length < 2) return;
          if (open[0].n === open[1].n && !!open[0].pic !== !!open[1].pic) {
            for (const x of open) { x.found = true; x.el.classList.add('is-found'); }
            score[turn]++; open = []; LA.feedback.tone(); draw();
          } else { busy = true; timer = setTimeout(close, 1600); }
        } });
        show(c, false);
        return c.el;
      }));
      LA.app.memoryCards = cards;
      draw();
    };
    for (const [p, key] of [[1, 'mem.alone'], [2, 'mem.two']]) modeRow.append(h('button', { type: 'button', class: 'btn', role: 'radio', 'data-p': String(p), text: T(key), onclick: () => { players = p; start(); } }));
    start();
  }

  /* =====================================================================================================
     11  Zahl-Duell (Partnerspiel mit Zeit): geteilter Bildschirm, Tasten gespiegelt, zwei Hände gleichzeitig
     ===================================================================================================== */
  function duell(box, ctx) {
    colorKey = ctx.settings.colors;
    const L = LV[ctx.level] || LV[2], pal = palette(colorKey), ROUNDS = 5;
    const rng = LA.rng.mulberry32(LA.embed.params.seed != null ? LA.rng.seedFrom(LA.embed.params.seed + ':duell') : LA.rng.newSeed());
    box.classList.add('a1-duel');
    const panel = p => {
      const el = h('div', { class: 'duel-panel duel-p' + p });
      const stars = h('div', { class: 'duel-stars', 'aria-live': 'polite' });
      const keys = h('div', { class: 'duel-keys' });
      const msg = h('div', { class: 'duel-msg' });
      el.append(stars, keys, msg);
      return { el, stars, keys, msg, score: 0, out: false };
    };
    const P = [null, panel(1), panel(2)];
    const mid = h('div', { class: 'duel-mid' }), holder = h('div', { class: 'a1-field' }), ctrl = h('div', { class: 'duel-ctrl' });
    mid.append(holder, ctrl);
    box.append(P[2].el, mid, P[1].el);
    const f = new TF(holder, { field: L.field, colors: pal.c, colorNames: pal.n, interactive: false });
    ctx.onLeave(() => f.destroy());
    let round = 0, n = 0, live = false, used = new Set();
    const starRow = p => { P[p].stars.innerHTML = LA.icon('star') + '<b>' + P[p].score + '</b>'; P[p].stars.setAttribute('aria-label', T('du.stars', { n: P[p].score })); };
    const finish = winner => {
      live = false;
      if (f.cancelFlash) f.cancelFlash();
      f.cover(false);
      for (const p of [1, 2]) { for (const b of P[p].keys.children) b.disabled = true; P[p].msg.textContent = p === winner ? T('du.star') : T('du.was', { n }); P[p].el.classList.toggle('is-win', p === winner); }
      if (winner) { P[winner].score++; starRow(winner); LA.feedback.tone(); }
      const last = round >= ROUNDS;
      ctrl.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary', text: T(last ? 'du.again' : 'du.next'), onclick: () => { if (last) { round = 0; P[1].score = P[2].score = 0; used = new Set(); starRow(1); starRow(2); } next(); } }));
      if (last) ctrl.prepend(h('p', { text: T('du.done') }));
      LA.app.duelState = { round, n, live, scores: [P[1].score, P[2].score] };
    };
    const tap = (p, value, btn) => {
      if (!live || P[p].out) return;
      if (value === n) return finish(p);
      P[p].out = true;                                       // falsch getippt: für dieses Feld gesperrt (kein Raten)
      btn.classList.add('is-off');
      for (const b of P[p].keys.children) b.disabled = true;
      if (P[1].out && P[2].out) finish(0);
    };
    const next = () => {
      round++;
      do { n = ctx.level === 4 ? rng.int(6, 20) : rng.int(1, L.max); } while (used.has(n) && used.size < 8);
      used.add(n);
      const color = rng.chance(0.5) ? 1 : 2;
      f.setState({ cells: TF.layout(L.field, color === 1 ? n : 0, color === 2 ? n : 0, { rule: ctx.settings.fillRule }) });
      f.cover(true, { instant: true });
      const opts = new Set([n]);
      for (const d of rng.shuffle([-2, -1, 1, 2, 3, -3])) { if (opts.size >= 4) break; if (n + d >= 1 && n + d <= L.max) opts.add(n + d); }
      const choices = [...opts].sort((a, b) => a - b);
      for (const p of [1, 2]) {
        P[p].out = false; P[p].msg.textContent = ''; P[p].el.classList.remove('is-win');
        P[p].keys.replaceChildren(...choices.map(v => { const b = h('button', { type: 'button', class: 'btn duel-key', text: String(v), disabled: true }); b.addEventListener('pointerdown', e => { e.preventDefault(); tap(p, v, b); }); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') tap(p, v, b); }); return b; }));
      }
      ctrl.replaceChildren(h('p', { text: T('du.ready') }), h('button', { type: 'button', class: 'btn btn-primary', text: T('du.go'), onclick: () => {
        ctrl.replaceChildren();
        live = true;
        for (const p of [1, 2]) for (const b of P[p].keys.children) b.disabled = false;
        LA.app.duelState = { round, n, live, scores: [P[1].score, P[2].score] };
        flash(f, ctx.settings.flashMs, ctx);
      } }));
      LA.app.duelState = { round, n, live, scores: [P[1].score, P[2].score] };
    };
    starRow(1); starRow(2);
    next();
  }

  /* =====================================================================================================
     13  Eine Zahl – viele Bilder (W-A1, AB I/II): Rechenstreifen, Zehnerfeld, Würfelbild und Fingerbild zuordnen
         Streifen und Zehnerfeld zeigen dieselbe Farbaufteilung: die ersten fünf in Farbe 1, die übrigen in Farbe 2.
     ===================================================================================================== */
  const BILD = ['strip', 'ten', 'dice', 'hands'];
  /** Plättchen für Streifen und Zehnerfeld: 1–5 Farbe 1, 6–10 Farbe 2 (gleiche Aufteilung in beiden Feldern) */
  const splitCells = n => Array.from({ length: 10 }, (_, i) => (i < n ? (i < 5 ? 1 : 2) : 0));
  const bilder = {
    generate(level, lp, rng) {
      const n = pick(rng, 1, 10), total = lp === 'F' ? 4 : 6, k = lp === 'F' ? 2 : rng.int(2, 3);
      const good = rng.shuffle(BILD.slice()).slice(0, k).map(kind => ({ kind, n }));
      const near2 = [n - 2, n - 1, n + 1, n + 2].filter(m => m >= 1 && m <= 10), bad = [];
      while (bad.length < total - k) { const m = rng.pick(near2), kind = rng.pick(BILD); if (!bad.some(c => c.kind === kind && c.n === m)) bad.push({ kind, n: m }); }
      const cards = rng.shuffle(good.concat(bad)), sol = cards.map((c, i) => (c.n === n ? i : -1)).filter(i => i >= 0), vars = { n, k: sol.length };
      return { key: 'bi' + n + ':' + cards.map(c => c.kind[0] + c.n).join(''), prompt: T('bilder.p', vars), data: { n, cards, vars }, answerType: 'component', solution: sol,
        hints: hints([T('bilder.h1', vars), {}], [T('bilder.h2', vars), { show: true }]), meta: { ab: 'II', competence: 'darstellen20' } };
    },
    check(task, ans) {
      const s = task.solution, a = (ans || []).slice().sort((x, y) => x - y);
      if (a.length === s.length && a.every((x, i) => x === s[i])) return res(true);
      return res(false, a.some(i => !s.includes(i) && Math.abs(task.data.cards[i].n - task.data.n) === 1) ? 'Z±1' : undefined);
    },
    brief: (ans, task) => (ans.length ? ans.map(i => task.data.cards[i].n).join(', ') : 'nichts gewählt'),
    solve: task => task.solution.slice(),
    label: task => 'Bilder zur ' + task.data.n + ' finden',
    praise: task => T('bilder.ok', task.data.vars),
    render(stage, task, ctx) {
      colorKey = ctx.settings.colors;
      const d = task.data, pal = palette(colorKey);
      cur = { sel: [], wrap: h('div', { class: 'a1-bilder' }) };
      const pic = c => {
        if (c.kind === 'strip' || c.kind === 'ten') { const box = h('span', { class: 'a1-bpic' }); box.innerHTML = TF.picture(c.kind === 'strip' ? 'strip' : '10', splitCells(c.n), { colors: pal.c }); return box; }
        return LA.Zahlbild.make(c.kind, c.n);
      };
      const btns = d.cards.map((c, i) => { const b = h('button', { type: 'button', class: 'a1-bcard a1-b-' + c.kind, 'aria-pressed': 'false', 'aria-label': T('bilder.card.' + c.kind) + ' ' + (i + 1) }, pic(c)); b.addEventListener('click', () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i); draw(); }); return b; });
      const draw = () => { btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); }); LA.app.sel = cur.sel.slice(); };
      cur.draw = draw;
      cur.wrap.append(h('div', { class: 'a1-bnum', role: 'img', 'aria-label': 'Zahl ' + d.n, text: String(d.n) }), h('div', { class: 'a1-bcards' + (d.cards.length === 4 ? ' is-four' : ''), role: 'group', 'aria-label': T('bilder.group') }, btns));
      stage.append(cur.wrap);
      draw();
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => cur.sel.slice().sort((a, b) => a - b), { markEl: cur.wrap, onLock: () => { cur.locked = true; } }),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('bilder')
  };

  LA.app = {
    LV, PALETTES, parts, pmCross, flash, splitCells,         // für Tests
    tool,
    modes: {
      frei: { free: tool },
      lege, wieviele, blitz, zerlegen, freunde, plusminus, doppel, passt,
      memory: { free: memory },
      duell: { free: duell },
      forscher, bilder
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
