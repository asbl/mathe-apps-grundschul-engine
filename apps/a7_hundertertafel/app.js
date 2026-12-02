/* A7 Hundertertafel und Tausenderbuch – App-Karte A7 in LERNAPPS.md.
   Übungsformen: erkunden · fuellen · ausschnitt · puzzle · pfeile · raetsel · muster · versteckt (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, HC = LA.HundredChart;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const zw = n => LA.speech.zahlwort(n);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const arrows = s => s.split('').join(' ');

  /* Einstellung der Lehrkraft: Tafel 0–99 statt 1–100 */
  let forced = null;                                        // nur für Tests
  const first = () => (forced != null ? forced : (LA.profiles && LA.profiles.settings && LA.profiles.settings.app && LA.profiles.settings.app.null ? 0 : 1));
  /** Tafel einer Stufe: 1 = bis 20 · 5 = eine Seite des Tausenderbuchs (ab der zweiten Seite) · sonst Hundertertafel */
  const cfgOf = (level, rng) => (level >= 6 ? stepCfg(level, rng) : level === 1 ? { first: first(), page: 0, rows: 2 } : level === 5 ? { first: first(), page: rng.int(1, 9), rows: 10 } : { first: first(), page: 0, rows: 10 });
  /** W-A7 Zahlenfelder mit Schrittweite (→ = + Schritt, ↓ = + 10 · Schritt): 6 Tausenderfeld (Schritt 10) · 7 Schritt 100 · 8 Schritt 1000 ·
      9 beliebig bis 1 000 000 (Startwert und Schritt 1 bis 10 000). Kein Feld überschreitet 1 000 000 (Abnahme). */
  const STEPS = [1, 10, 100, 1000, 10000];
  function stepCfg(level, rng) {
    if (level <= 8) { const step = 10 ** (level - 5); return { first: first(), page: 0, rows: 10, start: step * first(), step }; }
    const step = rng.pick(STEPS), top = Math.floor((1000000 - 99 * step) / (10 * step));      // Start auf einer Zehnerstufe des Schritts
    return { first: first(), page: 0, rows: 10, start: 10 * step * rng.int(step === 10000 ? 0 : 1, top) + (step === 10000 ? step * first() : 0), step };
  }
  const STEP = o => o.step || 1;
  /** zufälliges Feld der Tafel; bei Schrittweite über eine Feldnummer (die alten Stufen behalten ihre Zufallsfolge) */
  const rndCell = (o, rng) => (STEP(o) > 1 ? HC.numAt(rng.int(0, o.rows - 1), rng.int(0, 9), o) : rng.int(HC.min(o), HC.max(o)));
  const fmt = n => LA.fmt(n);
  const all = o => { const out = []; for (let k = 0; k < (o.rows || 10) * 10; k++) out.push(HC.min(o) + k * (o.step || 1)); return out; };      // alle Felder (mit Schrittweite)
  const rowStart = (n, o) => HC.numAt(HC.pos(n, o).r, 0, o);
  /** Fehlertyp, wenn statt des Feldes n das Feld a gewählt (oder die Zahl a genannt) wird */
  function placeError(n, a, o) {
    if (a == null) return undefined;
    const s = STEP(o), rev = s === 1 ? HC.reversed(n % 100) : null;
    if (rev != null && Math.floor(n / 100) * 100 + rev === a) return 'DREHER';
    const p = HC.pos(n, o), q = HC.pos(a, o);
    if (p && q && o.rows === 10 && p.r !== p.c && q.r === p.c && q.c === p.r) return 'ZEILE_SPALTE';
    if (Math.abs(a - n) === s) return p && q && p.r !== q.r ? 'ZEHNER_ENDE' : 'Z±1';
    if (Math.abs(a - n) === 10 * s) return 'Z±10';
    return undefined;
  }
  /** Zahlen, die in einer leeren Tafel als Halt stehen bleiben */
  const anchorsOf = (o, lp) => { const out = []; if (lp === 'F') for (let r = 0; r < o.rows; r++) out.push(HC.numAt(r, 0, o)); else { out.push(HC.min(o)); if (lp === 'S') out.push(HC.max(o)); } return out; };

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx, chart, before) {
    const wrap = h('div', { class: 'a7-mat' }), zone = h('div', { class: 'a7-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx };
    if (before) before(cur);
    cur.f = new HC(wrap, chart);
    ctx.onLeave(() => { cur.f.destroy(); if (cur.piece) cur.piece.destroy(); zone.remove(); });
    return cur.f;
  }
  const doneInput = (entry, submit, getAnswer) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => cur.f.setInteractive(false) });

  /* =====================================================================================================
     2  Leere Tafel füllen (P2, AB I): „Wo steht die 47?“
     ===================================================================================================== */
  const fuellen = {
    generate(level, lp, rng) {
      const o = cfgOf(level, rng), shown = anchorsOf(o, lp);
      let n; do { n = rng.int(HC.min(o), HC.max(o)); } while (shown.includes(n));
      const z = rowStart(n, o), vars = { n, z, c: HC.pos(n, o).c + 1 };
      return { key: 'fu' + n, prompt: T('fu.p', vars), data: { o, n, shown, z, vars }, answerType: 'component', solution: n,
        hints: [hint(1, 'fu.h1', vars, { row: true }), hint(2, 'fu.h2', vars, { show: true })], meta: { ab: 'I', competence: 'ort' } };
    },
    check: (task, ans) => (ans === task.data.n ? res(true) : res(false, placeError(task.data.n, ans, task.data.o))),
    brief: ans => (ans == null ? 'nichts gewählt' : ans),
    solve: task => task.solution,
    label: task => 'Wo steht die ' + task.data.n + '?',
    praise: task => T('fu.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, Object.assign({}, d.o, { labels: d.shown, mode: 'pick' })); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.f.getValue().picked),
    applyHint(hi, task) {
      const d = task.data, a = hi.action || {}, f = cur.f;
      if (a.row) { f.reveal(d.z); const row = []; for (let c = 0; c < 10; c++) row.push(d.z + c); f.highlight(row); }
      if (a.show) { f.setInteractive(false); f.highlight([]); f.reveal([d.z, d.n]); f.setState({ selected: [d.n] }); }
    },
    afterOk(task) { cur.f.reveal(task.data.n); },
    example: (level, lp, rng) => fuellen.generate(level, lp, rng),
    resultText: resultText('fuellen')
  };

  /* =====================================================================================================
     3  Ausschnitte (P2, AB I/II): Kreuz, Treppe, Winkel … – eine Zahl bekannt, die Lösung wird aus der Form berechnet
     ===================================================================================================== */
  const SHAPES_F = ['stange', 'zeile', 'quadrat', 'kreuz'], SHAPES_S = ['stange', 'zeile', 'quadrat', 'kreuz', 'winkel', 'treppe', 'rechteck'];
  function pieceAt(shape, o, rng) { for (;;) { const n = rndCell(o, rng), cells = HC.shapeCells(shape, n, o); if (cells) return { anchor: n, cells }; } }
  const ausschnitt = {
    generate(level, lp, rng) {
      const o = level >= 6 ? stepCfg(level, rng) : level === 5 ? { first: first(), page: rng.int(1, 9), rows: 10 } : { first: first(), page: 0, rows: 10 }, st = STEP(o);
      const shape = rng.pick(lp === 'F' ? SHAPES_F : SHAPES_S), { anchor, cells } = pieceAt(shape, o, rng), k = rng.pick(cells);
      const dist = c => Math.abs(c.dr - k.dr) + Math.abs(c.dc - k.dc), others = cells.filter(c => c !== k);
      const far = Math.max(...others.map(dist)), pool = lp === 'F' ? others.filter(c => dist(c) === 1) : lp === 'Fuchs' ? others.filter(c => dist(c) === far) : others;
      const q = rng.pick(pool.length ? pool : others), dr = q.dr - k.dr, dc = q.dc - k.dc, s = q.n, parts = [];
      if (dc) parts.push(T(dc > 0 ? 'au.step.r' : 'au.step.l', { n: Math.abs(dc), v: fmt(st * Math.abs(dc)) }));
      if (dr) parts.push(T(dr > 0 ? 'au.step.d' : 'au.step.u', { n: Math.abs(dr), v: fmt(st * 10 * Math.abs(dr)) }));
      const vars = { k: fmt(k.n), s: fmt(s), weg: parts.join(', '), step: fmt(st), row: fmt(10 * st) };
      return { key: 'au' + shape + anchor + '-' + k.n + '-' + s + (st > 1 ? 's' + st : ''), kind: shape, prompt: T(st > 1 ? 'au.p.step' : 'au.p', vars), data: { o, shape, cells: cells.map(c => c.n), k: k.n, s, dr, dc, vars }, answerType: 'number', solution: s, maxLen: st > 1 || level >= 6 ? 7 : 4,
        hints: [hint(1, 'au.h1', vars, { from: true }), hint(2, 'au.h2', vars, { show: true })], meta: { ab: Math.abs(dr) + Math.abs(dc) === 1 ? 'I' : 'II', competence: 'nachbar' } };
    },
    check(task, ans) {
      const d = task.data, a = Number(ans), st = STEP(d.o);
      if (a === d.s) return res(true);
      if (a === d.k + st * (d.dr + 10 * d.dc) || a === d.k - st * (d.dr + 10 * d.dc)) return res(false, 'ZEILE_SPALTE');      // ±1 und ±10 (Schritt und Zeile) verwechselt
      const rev = st === 1 ? HC.reversed(d.s % 100) : null;
      return res(false, rev != null && a === Math.floor(d.s / 100) * 100 + rev ? 'DREHER' : Math.abs(a - d.s) === st ? 'Z±1' : Math.abs(a - d.s) === 10 * st ? 'Z±10' : undefined);
    },
    solve: task => task.solution,
    label: task => 'Ausschnitt (' + task.data.shape + ') von ' + task.data.k + ' aus: ' + task.data.s,
    praise: task => T('au.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data, f = mount(stage, ctx, Object.assign({}, d.o, { mask: d.cells, labels: [d.k] })); f.setAsk(d.s); if (STEP(d.o) > 1) stepNote(d.o); },
    applyHint(hi, task) {
      const d = task.data, a = hi.action || {}, f = cur.f;
      if (a.from) f.highlight([d.k]);
      if (a.show) { f.highlight([]); f.animateSolution([{ show: d.cells.filter(n => n !== d.s) }, { show: [d.s] }]); }
    },
    afterOk(task) { cur.f.reveal(task.data.s); },
    example: (level, lp, rng) => ausschnitt.generate(level, 'F', rng),
    resultText: resultText('ausschnitt')
  };

  /* =====================================================================================================
     4  Puzzle (P2, AB II): ein Teil der Tafel gehört an seinen Platz in der leeren Tafel
     ===================================================================================================== */
  const puzzle = {
    generate(level, lp, rng) {
      const o = cfgOf(level, rng), shape = rng.pick(SHAPES_S.filter(s => s !== 'stange' && s !== 'zeile')), { anchor, cells } = pieceAt(shape, o, rng);
      const nums = cells.map(c => c.n).sort((a, b) => a - b), n = rng.pick(nums), shown = anchorsOf(o, lp).filter(x => !nums.includes(x));
      const z = rowStart(n, o), vars = { n, z, c: HC.pos(n, o).c + 1, list: nums.join(', ') };
      return { key: 'pu' + shape + anchor + '-' + n, kind: shape, prompt: T('pu.p', vars), data: { o, n, cells: nums, shown, z, vars }, answerType: 'component', solution: n,
        hints: [hint(1, 'pu.h1', vars, { row: true }), hint(2, 'pu.h2', vars, { show: true })], meta: { ab: 'II', competence: 'ort' } };
    },
    check: (task, ans) => (ans === task.data.n ? res(true) : res(false, placeError(task.data.n, ans, task.data.o))),
    brief: ans => (ans == null ? 'nichts gewählt' : ans),
    solve: task => task.solution,
    label: task => 'Puzzleteil ' + task.data.cells.join(' ') + ': Feld für ' + task.data.n,
    praise: () => T('pu.ok'),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx, Object.assign({}, d.o, { labels: d.shown, mode: 'pick' }), c => {
        const box = h('div', { class: 'a7-piece', role: 'img', 'aria-label': T('pu.piece', d.vars) });
        // Hochformat: das Teil liegt neben der Tafel (dort ist Platz in der Breite), sonst unter der Aufgabe
        const mq = g.matchMedia('(max-aspect-ratio: 1/1)'), put = () => { if (mq.matches) c.wrap.prepend(box); else c.zone.append(box); };
        put(); mq.addEventListener('change', put); ctx.onLeave(() => { mq.removeEventListener('change', put); box.remove(); });
        c.piece = new HC(box, Object.assign({}, d.o, { mask: d.cells }));
        c.piece.setState({ colors: { [d.n]: 1 } });
      });
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.f.getValue().picked),
    place(task) { const d = task.data, f = cur.f, col = {}; for (const n of d.cells) col[n] = n === d.n ? 1 : 3; f.reveal(d.cells); f.setState({ colors: col, selected: [] }); },
    applyHint(hi, task) {
      const d = task.data, a = hi.action || {}, f = cur.f;
      if (a.row) { f.reveal(d.z); const row = []; for (let c = 0; c < 10; c++) row.push(d.z + c); f.highlight(row); }
      if (a.show) { f.setInteractive(false); f.highlight([]); puzzle.place(task); }
    },
    afterOk(task) { puzzle.place(task); },
    resultText: resultText('puzzle')
  };

  /* =====================================================================================================
     5  Pfeilwege (P2/P4, AB II): → +1, ↓ +10 – Ziel finden, Weg wählen, kürzeren Weg erkennen
     ===================================================================================================== */
  const SWAP = { '→': '↓', '↓': '→', '←': '↑', '↑': '←' }, BACK = { '→': '←', '←': '→', '↓': '↑', '↑': '↓' };
  const swapAxes = s => s.split('').map(c => SWAP[c]).join('');
  function randomWalk(o, lp, rng) {
    const dirs = lp === 'F' ? '→↓' : '→↓←↑', len = lp === 'F' ? rng.int(2, 3) : lp === 'Fuchs' ? rng.int(4, 6) : rng.int(3, 4);
    for (;;) {
      const a = rndCell(o, rng);
      let s = '';
      for (let i = 0; i < len; i++) { let c; do { c = dirs[rng.int(0, dirs.length - 1)]; } while (s && c === BACK[s[s.length - 1]]); s += c; }
      const path = HC.walk(a, s, o);
      if (path && path[path.length - 1] !== a && new Set(path).size === path.length) return { a, s, path };
    }
  }
  const pfeile = {
    generate(level, lp, rng) {
      const o = cfgOf(level, rng), x = rng.next(), kind = lp === 'F' ? (x < 0.7 ? 'ziel' : 'weg') : x < 0.6 ? 'ziel' : x < 0.85 ? 'weg' : 'kurz';
      const base = { kind, meta: { ab: 'II', competence: 'nachbar' } };
      if (kind === 'ziel') {
        const { a, s, path } = randomWalk(o, lp, rng), b = path[path.length - 1], vars = { a: fmt(a), b: fmt(b), weg: arrows(s) };
        return Object.assign(base, { key: 'pz' + a + s + (o.step ? 's' + o.step : ''), prompt: T('pf.p.ziel', vars), data: { o, a, b, s, path, shown: level === 3 ? [a] : null, vars }, answerType: 'component', solution: b,
          hints: [hint(1, 'pf.h1', vars, { start: true }), hint(2, 'pf.h2.ziel', vars, { path: true })] });
      }
      let a, b, r;
      do { a = rndCell(o, rng); b = rndCell(o, rng); r = HC.route(a, b, o); }
      while (!r || r.length < 2 || r.length > 6 || new Set(r).size < 2 || !HC.walk(a, swapAxes(r), o) || HC.walk(a, swapAxes(r), o).pop() === b);      // der vertauschte Weg führt woandershin
      const path = HC.walk(a, r, o);
      if (kind === 'weg') {
        const wrongAxis = swapAxes(r), off = r + r[r.length - 1], order = rng.shuffle(['a', 'b', 'c']), opt = { a: r, b: wrongAxis, c: off }, vars = { a: fmt(a), b: fmt(b), weg: arrows(r) };
        return Object.assign(base, { key: 'pw' + a + '-' + b + order.join(''), prompt: T('pf.p.weg', vars), data: { o, a, b, s: r, path, shown: level === 3 ? [a, b] : null, vars }, answerType: 'choice', solution: 'a',
          choices: order.map(v => ({ value: v, label: arrows(opt[v]) })), hints: [hint(1, 'pf.h1', vars, { ends: true }), hint(2, 'pf.h2.weg', vars, { path: true })] });
      }
      let d, long; do { d = rng.pick(['→', '←', '↓', '↑']); long = d + r + BACK[d]; } while (!HC.walk(a, long, o));
      const order = rng.shuffle(['a', 'b']), opt = { a: r, b: long }, vars = { a: fmt(a), b: fmt(b), weg: arrows(r), k: r.length };
      return Object.assign(base, { key: 'pk' + a + '-' + b + d + order.join(''), prompt: T('pf.p.kurz', vars), data: { o, a, b, s: r, path, shown: level === 3 ? [a, b] : null, vars }, answerType: 'choice', solution: 'a',
        choices: order.map(v => ({ value: v, label: arrows(opt[v]) })), hints: [hint(1, 'pf.h1', vars, { ends: true }), hint(2, 'pf.h2.kurz', vars, { path: true })] });
    },
    check(task, ans) {
      const d = task.data;
      if (task.kind !== 'ziel') return res(ans === 'a', task.kind === 'weg' && ans === 'b' ? 'ZEILE_SPALTE' : undefined);
      if (ans === d.b) return res(true);
      const sw = HC.walk(d.a, swapAxes(d.s), d.o);
      if (ans != null && sw && sw[sw.length - 1] === ans) return res(false, 'ZEILE_SPALTE');
      const st = STEP(d.o);
      return res(false, ans == null ? undefined : Math.abs(ans - d.b) === st ? 'Z±1' : Math.abs(ans - d.b) === 10 * st ? 'Z±10' : undefined);
    },
    brief: ans => (ans == null ? 'nichts gewählt' : ans),
    solve: task => task.solution,
    label: task => (task.kind === 'ziel' ? task.data.a + ' ' + task.data.vars.weg + ' = ?' : task.kind === 'weg' ? 'Weg von ' + task.data.a + ' nach ' + task.data.b : 'Kürzerer Weg von ' + task.data.a + ' nach ' + task.data.b),
    praise: task => T('pf.ok.' + task.kind, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, f = mount(stage, ctx, Object.assign({}, d.o, { labels: d.shown || 'all', mode: task.kind === 'ziel' ? 'pick' : 'none' }));
      f.setPath([d.a]);
      if (task.kind !== 'ziel') f.setState({ colors: { [d.b]: 1 } });
      if (STEP(d.o) > 1) stepNote(d.o);
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.f.getValue().picked),
    applyHint(hi, task) {
      const d = task.data, a = hi.action || {}, f = cur.f;
      if (a.start) f.highlight([d.a]);
      if (a.path) { f.setInteractive(false); f.highlight([]); f.setState({ selected: [] }); f.reveal(d.path); f.animateSolution([{ path: d.path }]); }
    },
    afterOk(task) { const d = task.data, f = cur.f; f.reveal(d.path); f.setState({ selected: [] }); f.setPath(d.path); },
    example: (level, lp, rng) => { let t; do { t = pfeile.generate(level, 'F', rng); } while (t.kind !== 'ziel'); return t; },
    resultText: resultText('pfeile')
  };

  /* =====================================================================================================
     6  Zahlenrätsel (P4, AB II): mehrere Lösungen einfärben
     ===================================================================================================== */
  /** Stelle des Schritts: bei Schritt 100 die Hunderterziffer usw. */
  const PLACE = { 1: 'Einer', 10: 'Zehner', 100: 'Hunderter', 1000: 'Tausender', 10000: 'Zehntausender' };
  function raetselStep(level, lp, rng) {
    const o = stepCfg(level, rng), st = o.step, nums = all(o), lo = HC.min(o), hi = HC.max(o);
    for (;;) {
      const type = rng.pick(['stelle', 'zw', 'qs']);
      let key, vars, pred, h1;
      if (type === 'stelle') { const e = rng.int(0, 9), less = rng.chance(0.5), x = lo + st * rng.int(15, 84); key = 'ra.stelle.' + (less ? 'k' : 'g'); vars = { e, x: fmt(x), stelle: PLACE[st] + 'ziffer' }; pred = n => Math.floor(n / st) % 10 === e && (less ? n < x : n > x); h1 = 'ra.h1.stelle'; }
      else if (type === 'zw') { const x = lo + st * rng.int(0, 90), y = x + st * rng.int(3, 7); key = 'ra.zw.s'; vars = { x: fmt(x), y: fmt(y), xn: x, yn: y }; pred = n => n > x && n < y; h1 = 'ra.h1.zw'; }
      else { const q = rng.int(3, 20), x = lo + st * rng.int(20, 99); key = 'ra.qs'; vars = { q, x: fmt(x) }; pred = n => HC.digitSum(n) === q && n < x; h1 = 'ra.h1.qs'; }
      const sol = nums.filter(pred);
      if (sol.length < 2 || sol.length > 6) continue;
      Object.assign(vars, { list: sol.map(fmt).join(', '), k: sol.length, bsp: fmt(sol[0]), bspN: sol[0], step: fmt(st) });
      return { key: 'rs' + type + JSON.stringify([vars.e, vars.x, vars.y, vars.q, key.slice(-1), o.start, st]), kind: type, prompt: T(key, vars) + T('ra.all'), data: { o, type, sol, vars }, answerType: 'component', solution: sol,
        hints: [hint(1, h1, vars, { look: true }), hint(2, 'ra.h2', vars, { show: true })], meta: { ab: 'II', competence: 'muster' } };
    }
  }
  const raetsel = {
    generate(level, lp, rng) {
      if (level >= 6) return raetselStep(level, lp, rng);
      const o = cfgOf(level === 5 ? 5 : 2, rng), nums = all(o), lo = HC.min(o), hi = HC.max(o);
      for (;;) {
        const type = rng.pick(o.page ? ['einer', 'zw', 'qs'] : ['zehner', 'einer', 'zw', 'qs']), even = rng.chance(0.5);
        let key, vars, pred, h1;
        if (type === 'zehner') { const z = rng.int(1, 9); key = 'ra.zehner.' + (even ? 'g' : 'u'); vars = { z }; pred = n => Math.floor(n / 10) === z && (n % 2 === 0) === even; h1 = 'ra.h1.zehner'; }
        else if (type === 'einer') { const e = rng.int(0, 9), less = rng.chance(0.5), x = rng.int(lo + 15, hi - 15); key = 'ra.einer.' + (less ? 'k' : 'g'); vars = { e, x }; pred = n => n % 10 === e && (less ? n < x : n > x); h1 = 'ra.h1.einer'; }
        else if (type === 'zw') { const x = rng.int(lo, hi - 13), y = x + rng.int(6, 12); key = 'ra.zw.' + (even ? 'g' : 'u'); vars = { x, y }; pred = n => n > x && n < y && (n % 2 === 0) === even; h1 = 'ra.h1.zw'; }
        else { const q = rng.int(3, o.page ? 16 : 12), x = rng.int(lo + 20, hi); key = 'ra.qs'; vars = { q, x }; pred = n => HC.digitSum(n) === q && n < x; h1 = 'ra.h1.qs'; }
        const sol = nums.filter(pred);
        if (sol.length < 2 || sol.length > 6) continue;
        Object.assign(vars, { list: sol.join(', '), k: sol.length, bsp: sol[0] });
        return { key: 'ra' + type + JSON.stringify([vars.z, vars.e, vars.x, vars.y, vars.q, even, key.slice(-1), o.page]), kind: type, prompt: T(key, vars) + T('ra.all'), data: { o, type, sol, vars }, answerType: 'component', solution: sol,
          hints: [hint(1, h1, vars, { look: true }), hint(2, 'ra.h2', vars, { show: true })], meta: { ab: 'II', competence: 'muster' } };
      }
    },
    check(task, ans) {
      const d = task.data;
      if (same(ans, d.sol)) return res(true);
      const v = d.vars;                                    // Zeile und Spalte verwechselt: Zehner statt Einer gewählt oder umgekehrt
      const swapped = ans.length > 0 && ((d.type === 'zehner' && ans.every(n => n % 10 === v.z)) || (d.type === 'einer' && ans.every(n => Math.floor(n / 10) % 10 === v.e)));
      return res(false, swapped ? 'ZEILE_SPALTE' : undefined);
    },
    brief: ans => (ans.length ? ans.join(' ') : 'nichts gewählt'),
    solve: task => task.solution,
    label: task => 'Rätsel: ' + task.prompt.replace(T('ra.all'), ''),
    praise: task => T('ra.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx, Object.assign({}, task.data.o, { mode: 'multi' })); if (STEP(task.data.o) > 1) stepNote(task.data.o); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.f.getValue().selected),
    applyHint(hi, task) {
      const d = task.data, a = hi.action || {}, f = cur.f, v = d.vars;
      if (a.look) f.highlight(d.type === 'zw' ? (v.xn != null ? [v.xn, v.yn] : [v.x, v.y]) : d.type === 'qs' ? [v.bspN != null ? v.bspN : v.bsp] : d.type === 'stelle' ? all(d.o).filter(n => Math.floor(n / STEP(d.o)) % 10 === v.e) : d.type === 'einer' ? all(d.o).filter(n => n % 10 === v.e) : all(d.o).filter(n => Math.floor(n / 10) === v.z));
      if (a.show) { f.setInteractive(false); f.highlight([]); f.setState({ selected: d.sol }); }
    },
    example: (level, lp, rng) => raetsel.generate(level, lp, rng),
    resultText: resultText('raetsel')
  };

  /* =====================================================================================================
     7  Muster färben (P1, AB II): Reihen und Ziffernsummen – „Was siehst du?“
     ===================================================================================================== */
  const muster = {
    generate(level, lp, rng) {
      const o = { first: first(), page: 0, rows: 10 }, nums = all(o), x = rng.next(), kind = x < 0.5 ? 'reihe' : x < 0.8 ? 'qs' : 'einer';
      let sol, pre = [], vars, see, key;
      if (kind === 'reihe') {
        const k = rng.pick([2, 3, 4, 5, 9, 11]), top = Math.floor(HC.max(o) / k), c = Math.min(top - 2, lp === 'F' ? 4 : lp === 'Fuchs' ? rng.int(6, 8) : rng.int(5, 6));
        const m = k * rng.int(2, top - c), m2 = m + c * k;
        pre = nums.filter(n => n % k === 0 && n <= m); sol = nums.filter(n => n % k === 0 && n > m && n <= m2);
        vars = { k, m, m2, n1: m + k, n2: m + 2 * k }; see = k === 2 || k === 5 ? 'spalten' : k === 9 || k === 11 ? 'schraeg' : 'muster'; key = 'reihe' + k + '-' + m + '-' + m2;
      } else if (kind === 'qs') {
        const q = rng.int(3, 15); sol = nums.filter(n => HC.digitSum(n) === q); vars = { q, bsp: sol[0] }; see = 'schraeg'; key = 'qs' + q;
      } else { const e = rng.int(0, 9); sol = nums.filter(n => n % 10 === e); vars = { e }; see = 'spalte'; key = 'einer' + e; }
      vars.list = sol.join(', ');
      return { key: 'mu' + key, kind, prompt: T('mu.p.' + kind, vars), data: { o, sol, pre, see, vars }, answerType: 'component', solution: sol,
        hints: [hint(1, 'mu.h1.' + kind, vars, { first: true }), hint(2, 'mu.h2', vars, { show: true })], meta: { ab: 'II', competence: 'muster' } };
    },
    check(task, ans) {
      const d = task.data;
      if (same(ans, d.sol)) return res(true);
      if (task.kind === 'einer' && ans.length > 1 && ans.every(n => Math.floor(n / 10) % 10 === d.vars.e)) return res(false, 'ZEILE_SPALTE');
      const near = ans.length === d.sol.length && (ans.every((n, i) => n === d.sol[i] + 1) || ans.every((n, i) => n === d.sol[i] - 1));
      return res(false, near ? 'Z±1' : undefined);
    },
    brief: ans => (ans.length ? ans.join(' ') : 'nichts gewählt'),
    solve: task => task.solution,
    label: task => 'Muster: ' + task.prompt,
    praise: task => T('mu.ok.' + task.data.see),
    render(stage, task, ctx) { const d = task.data, f = mount(stage, ctx, Object.assign({}, d.o, { mode: 'multi' })), col = {}; for (const n of d.pre) col[n] = 2; f.setState({ colors: col }); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.f.getValue().selected),
    applyHint(hi, task) {
      const d = task.data, a = hi.action || {}, f = cur.f;
      if (a.first) f.highlight([d.sol[0]]);
      if (a.show) { f.setInteractive(false); f.highlight([]); f.setState({ selected: d.sol }); }
    },
    example: (level, lp, rng) => muster.generate(level, lp, rng),
    resultText: resultText('muster')
  };

  /* =====================================================================================================
     9  Tafel-Forscher (Fuchs, AB III)
     ===================================================================================================== */
  const FO = ['kreuz', 'warum', 'diag', 'spalte', 'quer'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), base = { kind, meta: { ab: 'III', competence: 'forschen' } }, o = { first: first(), page: 0, rows: 10 };
      if (kind === 'quer') {
        const q = rng.int(5, 15), pool = []; for (let n = 101; n <= 999; n++) pool.push(n);
        const good = rng.shuffle(pool.filter(n => HC.digitSum(n) === q)).slice(0, 3), bad = rng.shuffle(pool.filter(n => Math.abs(HC.digitSum(n) - q) === 1 || HC.digitSum(n % 100) === q && n >= 200)).filter(n => HC.digitSum(n) !== q).slice(0, 4);
        const nums = good.concat(bad).sort((a, b) => a - b), sol = nums.filter(n => HC.digitSum(n) === q), vars = { q, list: sol.join(', ') };
        return Object.assign(base, { key: 'quer' + nums.join('.'), prompt: T('fo.quer.p', vars), data: { o: { first: first(), page: HC.pageOf(sol[0], first()), rows: 10 }, nums, cells: [sol[0]], row: true, vars }, answerType: 'multi', solution: sol,
          hints: [hint(1, 'fo.quer.h1', vars, {}), hint(2, 'fo.quer.h2', vars, {})] });
      }
      if (kind === 'diag') {
        const p = { r: rng.int(0, 6), c: rng.int(0, 6) }, a = HC.numAt(p.r, p.c, o), vars = { a, b: a + 11, c: a + 22, s: a + 33 };
        return Object.assign(base, { key: 'diag' + a, prompt: T('fo.diag.p', vars), data: { o, cells: [a, a + 11, a + 22], block: [4, 4], ask: a + 33, vars }, answerType: 'number', solution: a + 33, maxLen: 3,
          hints: [hint(1, 'fo.diag.h1', vars, {}), hint(2, 'fo.diag.h2', vars, { more: [a + 33] })] });
      }
      const a = HC.numAt(rng.int(0, 8), rng.int(0, 7), o);
      if (kind === 'spalte') {
        const vars = { a, b: a + 10, c: a + 1, d: a + 11, s1: 2 * a + 10, s2: 2 * a + 12 };
        return Object.assign(base, { key: 'spalte' + a, prompt: T('fo.spalte.p', vars), data: { o, cells: [a, a + 10], more: [a + 1, a + 11], vars }, answerType: 'number', solution: 2, maxLen: 3,
          hints: [hint(1, 'fo.spalte.h1', vars, { more: [a + 1, a + 11] }), hint(2, 'fo.spalte.h2', vars, { more: [a + 1, a + 11] })] });
      }
      const vars = { a, b: a + 1, c: a + 10, d: a + 11, s: 2 * a + 11 };
      if (kind === 'kreuz') return Object.assign(base, { key: 'kreuz' + a, prompt: T('fo.kreuz.p', vars), data: { o, cells: [a, a + 1, a + 10, a + 11], vars }, answerType: 'number', solution: 2 * a + 11, maxLen: 3,
        hints: [hint(1, 'fo.kreuz.h1', vars, {}), hint(2, 'fo.kreuz.h2', vars, {})] });
      const order = rng.shuffle(['a', 'b', 'c']);
      return Object.assign(base, { key: 'warum' + a + order.join(''), prompt: T('fo.warum.p', vars), data: { o, cells: [a, a + 1, a + 10, a + 11], vars }, answerType: 'choice', solution: 'a',
        choices: order.map(v => ({ value: v, label: T('fo.warum.' + v, vars) })), hints: [hint(1, 'fo.warum.h1', vars, {}), hint(2, 'fo.warum.h2', vars, {})] });
    },
    check(task, ans) {
      const k = task.kind, d = task.data;
      if (k === 'quer') return res(same(ans, task.solution));
      if (k === 'warum') return res(ans === 'a');
      const a = Number(ans);
      if (a === task.solution) return res(true);
      if (k === 'diag') return res(false, a === d.vars.c + 10 || a === d.vars.c + 1 ? 'ZEILE_SPALTE' : Math.abs(a - task.solution) === 1 ? 'Z±1' : undefined);
      return res(false, Math.abs(a - task.solution) === 1 ? 'Z±1' : Math.abs(a - task.solution) === 10 ? 'Z±10' : undefined);
    },
    brief: ans => (Array.isArray(ans) ? ans.join(',') : ans),
    solve: task => task.solution,
    label: task => ({ kreuz: 'Über Kreuz im Quadrat ab ', warum: 'Begründe: über Kreuz im Quadrat ab ', diag: 'Schräge ab ', spalte: 'Summen in Spalten ab ', quer: 'Finde alle mit Ziffernsumme ' }[task.kind]) + (task.kind === 'quer' ? task.data.vars.q : task.data.vars.a),
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      // nur ein Ausschnitt der Tafel: die betroffenen Felder mit etwas Umgebung (passt neben den Ziffernblock)
      const d = task.data, p = HC.pos(d.cells[0], d.o), size = d.row ? [1, 10] : d.block || [2, 3], mask = [], col = {};
      for (let r = 0; r < size[0]; r++) for (let c = 0; c < size[1]; c++) mask.push(HC.numAt(p.r + r, d.row ? c : p.c + c, d.o));
      const f = mount(stage, ctx, Object.assign({}, d.o, { mask, labels: d.ask ? mask.filter(n => n !== d.ask) : 'all' }));
      if (d.row) cur.wrap.classList.add('a7-row');
      for (const n of d.cells) col[n] = 1;
      f.setState({ colors: col });
      if (d.ask) f.setAsk(d.ask);
    },
    input(entry, task, submit) { const api = LA.inputs.multi(entry, task.data.nums, submit), sol = api.solution; api.solution = t => sol(t.solution); return api; },
    applyHint(hi, task) { const a = hi.action || {}, f = cur.f; if (a.more) { const col = Object.assign({}, f.getState().colors); for (const n of a.more) col[n] = 2; f.setState({ colors: col }); if (hi.stage === 2) f.reveal(a.more); } },
    afterOk(task) { if (task.data.ask) cur.f.reveal(task.data.ask); },
    resultText: resultText('forscher')
  };

  /** Hinweis neben dem Feld: Schrittweite (→ = + Schritt, ↓ = + 10 · Schritt) */
  function stepNote(o) { cur.zone.append(h('p', { class: 'a7-step', text: T('st.note', { step: fmt(STEP(o)), row: fmt(10 * STEP(o)) }) })); }

  /* =====================================================================================================
     1  Erkunden (auch Werkzeugmodus): antippen = vorlesen und färben, Zeilen und Spalten färben, Zahlen verstecken, blättern
     ===================================================================================================== */
  function tool(box, ctx) {
    box.classList.add('a7-free');
    const level = ctx.level || 2, o = level >= 6 ? stepCfg(Math.min(level, 8), LA.rng.mulberry32(1)) : { first: first(), page: 0, rows: level === 1 ? 2 : 10 };
    const holder = h('div', { class: 'a7-mat' }), side = h('div', { class: 'a7-side' }), say = h('p', { class: 'prompt a7-say', 'aria-live': 'polite', text: T('ek.p') });
    const f = new HC(holder, Object.assign({}, o, { mode: 'pick', pages: level === 5 }));
    /* W-A7 Stufe 9: Startwert und Schrittweite frei wählen (kein Feld über 1 000 000) */
    const stepBar = level === 9 ? h('div', { class: 'a7-group a7-steps', role: 'group', 'aria-label': T('st.choose') }) : null;
    const setField = (start, step) => {
      step = step || f.o.step; start = Math.max(0, Math.min(1000000 - 99 * step, Math.round(start / step) * step));
      Object.assign(f.o, { start, step }); f.colors = {}; f.render();
      say.textContent = T('st.field', { a: fmt(HC.min(f.o)), b: fmt(HC.max(f.o)), step: fmt(step) });
      if (stepBar) drawSteps();
    };
    const drawSteps = () => stepBar.replaceChildren(...STEPS.map(st => h('button', { type: 'button', class: 'btn a7-opt' + (f.o.step === st ? ' is-sel' : ''), 'aria-pressed': String(f.o.step === st), text: T('st.step', { s: fmt(st) }), onclick: () => setField(f.o.start, st) })),
      h('button', { type: 'button', class: 'btn', text: '▲', 'aria-label': T('st.up'), onclick: () => setField(f.o.start - 10 * f.o.step) }), h('button', { type: 'button', class: 'btn', text: '▼', 'aria-label': T('st.down'), onclick: () => setField(f.o.start + 10 * f.o.step) }),
      h('button', { type: 'button', class: 'btn', text: '‹', 'aria-label': T('st.prev'), onclick: () => setField(f.o.start - 100 * f.o.step) }), h('button', { type: 'button', class: 'btn', text: '›', 'aria-label': T('st.next'), onclick: () => setField(f.o.start + 100 * f.o.step) }));
    if (stepBar) { Object.assign(f.o, { start: 34000, step: 100 }); drawSteps(); LA.app.field = () => ({ start: f.o.start, step: f.o.step, max: HC.max(f.o) }); LA.app.setField = setField; f.render(); }
    let paint = 'cell', hidden = false;
    f.on('pick', ({ n }) => {
      const p = HC.pos(n, f.cfg);
      f.selected = [];
      if (paint === 'cell') { if (f.colors[n] === f.o.color) delete f.colors[n]; else f.colors[n] = f.o.color; f.render(); } else f.paintLine(paint, paint === 'row' ? p.r : p.c);
      say.textContent = T('ek.said', { n: fmt(n), wort: zw(n) });
      ctx.speech.speak(zw(n));
    });
    f.on('page', () => { f.colors = {}; f.render(); });
    const group = (items, get, set, cls) => { const el = h('div', { class: 'a7-group ' + (cls || ''), role: 'group' }); const draw = () => el.replaceChildren(...items.map(([v, label, extra]) => { const b = h('button', Object.assign({ type: 'button', class: 'btn a7-opt' + (get() === v ? ' is-sel' : ''), 'aria-pressed': String(get() === v), text: label, onclick: () => { set(v); draw(); } }, extra || {})); return b; })); draw(); return el; };
    side.append(say, ...(stepBar ? [stepBar] : []),
      group([1, 2, 3, 4].map(i => [i, '', { class: 'btn a7-color a7-col' + i + (f.o.color === i ? ' is-sel' : ''), 'aria-label': T('ek.color', { i }) + ': ' + T('ek.c' + i) }]), () => f.o.color, v => { f.setColor(v); side.querySelectorAll('.a7-color').forEach((b, i) => b.classList.toggle('is-sel', i + 1 === v)); }, 'a7-colors'),
      group([['cell', T('ek.cell')], ['row', T('ek.row')], ['col', T('ek.col')]], () => paint, v => { paint = v; }),
      h('div', { class: 'a7-group' },
        (() => { const b = h('button', { type: 'button', class: 'btn', text: T('ek.hide'), onclick: () => { hidden = !hidden; f.setLabels(hidden ? 'none' : 'all'); b.textContent = T(hidden ? 'ek.show' : 'ek.hide'); } }); return b; })(),
        h('button', { type: 'button', class: 'btn', text: T('ek.clear'), onclick: () => f.clear() })));
    box.append(holder, side);
    ctx.onLeave(() => f.destroy());
    LA.shell.currentText = () => say.textContent;
  }

  /* =====================================================================================================
     8  Zahl versteckt (zu zweit): A wählt verdeckt, B stellt Ja/Nein-Fragen, die App sperrt ausgeschlossene Felder
     ===================================================================================================== */
  function versteckt(box, ctx) {
    box.classList.add('a7-free', 'a7-hide');
    const o = { first: first(), page: 0, rows: 10 }, nums = all(o);
    const holder = h('div', { class: 'a7-mat' }), side = h('div', { class: 'a7-side' }), say = h('p', { class: 'prompt a7-say', 'aria-live': 'polite' }), ctrl = h('div', { class: 'a7-group a7-qs' });
    const f = new HC(holder, Object.assign({}, o, { mode: 'pick' }));
    let phase, secret, questions, pending, byApp = false;
    const btn = (label, fn, primary, off) => h('button', { type: 'button', class: 'btn' + (primary ? ' btn-primary' : ''), text: label, onclick: fn, disabled: !!off });
    const left = () => nums.filter(n => !f.locked.has(n));
    const expose = () => { LA.app.hidden = { phase, secret, questions, left: left().length, pending }; };
    const answer = (pred) => {                              // Antwort der App und Ausschluss: alle Felder sperren, die nicht mehr möglich sind
      const yes = pred(secret); questions++;
      f.lock(nums.filter(n => pred(n) !== yes));
      say.textContent = T(yes ? 'vs.yes' : 'vs.no') + T('vs.left', { k: left().length });
      pending = null; draw();
    };
    const draw = () => {
      if (phase === 'pick') { say.textContent = T('vs.pick'); ctrl.replaceChildren(btn(T('vs.hide'), () => { secret = f.getValue().picked; f.setState({ selected: [] }); phase = 'ask'; byApp = false; say.textContent = T('vs.ask'); draw(); }, true, f.getValue().picked == null), btn(T('vs.app'), () => { secret = LA.rng.fair.pick(nums); f.setState({ selected: [] }); phase = 'ask'; byApp = true; say.textContent = T('vs.app.ask'); draw(); })); }
      else if (phase === 'ask') ctrl.replaceChildren(
        btn(T('vs.q.gerade'), () => answer(n => n % 2 === 0)), btn(T('vs.q.gross'), () => answer(n => n > 50)),
        btn(T('vs.q.zeile'), () => { pending = 'row'; say.textContent = T('vs.q.tap'); expose(); }), btn(T('vs.q.spalte'), () => { pending = 'col'; say.textContent = T('vs.q.tap'); expose(); }));
      else ctrl.replaceChildren(btn(T('vs.again'), start, true));
      expose();
    };
    f.on('pick', ({ n }) => {
      if (phase === 'pick') return draw();
      if (phase !== 'ask') return;
      f.selected = []; f.render();
      const p = HC.pos(n, o);
      if (pending) return answer(pending === 'row' ? x => HC.pos(x, o).r === p.r : x => HC.pos(x, o).c === p.c);
      questions++;
      if (n === secret) { phase = 'found'; f.setInteractive(false); f.setState({ colors: { [n]: 1 } }); say.textContent = T('vs.found', { n, k: questions }); LA.feedback.tone(); return draw(); }
      f.lock([n]); say.textContent = T('vs.miss', { n }) + T('vs.left', { k: left().length }); expose();
    });
    function start() { f.clear(); f.setInteractive(true); phase = 'pick'; secret = null; questions = 0; pending = null; draw(); }
    side.append(say, ctrl);
    box.append(holder, side);
    ctx.onLeave(() => f.destroy());
    LA.shell.currentText = () => say.textContent;
    start();
  }

  LA.app = {
    setFirst: v => { forced = v; }, placeError, swapAxes, stepCfg, STEPS,      // für Tests
    tool,
    modes: { erkunden: { free: tool }, fuellen, ausschnitt, puzzle, pfeile, raetsel, muster, versteckt: { free: versteckt }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
