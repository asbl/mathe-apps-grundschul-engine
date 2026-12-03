/* F4 Spiegeln und Symmetrie – App-Karte F4 in LERNAPPS.md.
   Übungsformen: zauber · ergaenzen · symmetrisch · gespiegelt · faltschnitt · duell (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, MG = LA.MirrorGrid;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);

  /* ---------- Bilder: Großbuchstaben (5 × 7) und einfache Figuren. Welche Achsen sie haben, wird gerechnet (MG.axes). ---------- */
  const LETTERS = {
    A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'], C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
    D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'], E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'], F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
    G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.####'], H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
    J: ['..###', '....#', '....#', '....#', '#...#', '#...#', '.###.'], K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'], L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
    M: ['#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#', '#...#'], N: ['#...#', '##..#', '#.#.#', '#.#.#', '#.#.#', '#..##', '#...#'], O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'], R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'], S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
    T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'], U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], V: ['#...#', '#...#', '#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
    W: ['#...#', '#...#', '#...#', '#...#', '#.#.#', '##.##', '#...#'], X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'], Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
    Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####']
  };
  const PICS = {
    haus: ['...#...', '..###..', '.#####.', '#######', '.#####.', '.##.##.', '.##.##.'], baum: ['..###..', '.#####.', '#######', '.#####.', '...#...', '...#...', '..###..'],
    herz: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], pfeilrechts: ['...#...', '....#..', '######.', '#######', '######.', '....#..', '...#...'],
    pfeilhoch: ['...#...', '..###..', '.#####.', '...#...', '...#...', '...#...', '...#...'], fahne: ['#####..', '#####..', '#####..', '#......', '#......', '#......', '#......'],
    kreuz: ['..###..', '..###..', '#######', '#######', '#######', '..###..', '..###..'], schluessel: ['.##....', '#..#...', '#..####', '#..#...', '.##....'],
    fisch: ['..##...', '.####.#', '#######', '.####.#', '..##...'], falter: ['##...##', '###.###', '#######', '.#####.', '#######', '###.###', '##...##'],
    stiefel: ['.###...', '.###...', '.###...', '.###...', '.#####.', '.######', '.######'], tasse: ['#####..', '#####.#', '######.', '#####..', '.###...'],
    raute: ['...#...', '..###..', '.#####.', '#######', '.#####.', '..###..', '...#...'], kreuzschraeg: ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#.....#'],
    vorfahrt: ['#######', '.#####.', '.#####.', '..###..', '..###..', '...#...'], treppe: ['#......', '##.....', '###....', '####...', '#####..'], wimpel: ['#......', '###....', '#####..', '###....', '#......', '#......', '#......']
  };
  const letter = l => MG.parse(LETTERS[l]);
  const pic = name => MG.parse(PICS[name]);
  const ALL = () => Object.keys(LETTERS).map(l => ({ name: l, grid: letter(l), letter: true })).concat(Object.keys(PICS).map(n => ({ name: n, grid: pic(n) })));
  /** Rand aus leeren Kästchen um ein Bild */
  const pad = (a, n) => { const w = a[0].length, out = MG.empty(w + 2 * n, a.length + 2 * n); a.forEach((r, y) => r.forEach((v, x) => { out[y + n][x + n] = v; })); return out; };
  /** zusammenhängende Zufallsfigur aus n Kästchen in einem Feld w × h. near: 'right' | 'bottom' – beginnt am Rand zur Achse */
  function grow(rng, w, hh, n, colors, ok) {
    for (let tries = 0; tries < 500; tries++) {
      const a = MG.empty(w, hh), can = (x, y) => x >= 0 && y >= 0 && x < w && y < hh && (!ok || ok(x, y)), cells = [];
      let x = rng.int(0, w - 1), y = rng.int(0, hh - 1); if (!can(x, y)) continue;
      a[y][x] = rng.pick(colors); cells.push([x, y]);
      for (let guard = 0; cells.length < n && guard < 400; guard++) { const c = rng.pick(cells), d = rng.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), nx = c[0] + d[0], ny = c[1] + d[1]; if (can(nx, ny) && !a[ny][nx]) { a[ny][nx] = rng.pick(colors); cells.push([nx, ny]); } }
      if (cells.length === n) return a;
    }
    throw new Error('keine Figur');
  }
  const axesText = list => { const d = list.filter(a => a === 'd' || a === 'e').length, parts = list.filter(a => a === 'v' || a === 'h').map(a => T('axis.' + a)).concat(d === 2 ? ['zweimal schräg'] : d === 1 ? ['schräg'] : []); return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' und ' + parts[parts.length - 1] : parts[0] || ''; };

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'f4-mat' }), zone = h('div', { class: 'f4-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [], timers: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); for (const t of cur.timers) clearTimeout(t); zone.remove(); });
    return cur;
  }
  const grid = (el, opts) => { const m = new MG(el, opts); cur.parts.push(m); return m; };
  const panel = (label, ...kids) => h('div', { class: 'f4-panel' }, label ? h('div', { class: 'f4-label', text: label }) : null, ...kids);
  const host = () => h('div', { class: 'f4-host' });
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.m) cur.m.setInteractive(false); if (onLock) onLock(); } });
  /** Karten zum Wählen (eine) */
  function pickCards(items, label) {
    cur.pick = null;
    const btns = items.map((it, i) => { const b = h('button', { type: 'button', class: 'btn f4-card', 'aria-pressed': 'false', 'aria-label': T(label, { i: i + 1 }), onclick: () => { if (cur.locked) return; cur.pick = i; cur.draw(); } }); b.append(it); return b; });
    cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.pick === i)); b.classList.toggle('is-sel', cur.pick === i); });
    return h('div', { class: 'f4-cards', role: 'group' }, btns);
  }

  /* =====================================================================================================
     2  Spiegelbild ergänzen (AB I): senkrecht · waagerecht, zwei Farben · schräg, zwei Achsen
     ===================================================================================================== */
  const REGION = { v: 'right', h: 'bottom', d: 'upper', both: 'q' };
  /** vollständiges Bild aus der vorgegebenen Hälfte */
  function complete(given, type) {
    const rows = given.length, cols = given[0].length, out = MG.copy(given);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const v = given[y][x]; if (!v) continue; for (const [mx, my] of (type === 'both' ? [[cols - 1 - x, y], [x, rows - 1 - y], [cols - 1 - x, rows - 1 - y]] : [MG.cell(type, cols, rows, x, y)])) out[my][mx] = v; }
    return out;
  }
  const ergaenzen = {
    generate(level, lp, rng) {
      const F = lp === 'F', type = level === 1 ? 'v' : level === 2 ? (F ? 'h' : rng.pick(['v', 'h', 'h'])) : (F ? rng.pick(['v', 'h']) : rng.pick(['d', 'both']));
      const cols = type === 'd' ? 6 : level === 1 && F ? 6 : 8, rows = type === 'd' ? 6 : level === 1 && F ? 4 : 6, colors = level === 1 || (level === 2 && F) ? [1] : [1, 2];
      const n = type === 'both' ? rng.int(3, lp === 'Fuchs' ? 6 : 5) : F ? rng.int(3, 4) : lp === 'S' ? rng.int(5, 7) : rng.int(7, 9);
      for (;;) {
        // vorgegebene Hälfte: links (v), oben (h), unter der Diagonale (d), Viertel links oben (both)
        const inside = type === 'v' ? (x => x < cols / 2) : type === 'h' ? ((x, y) => y < rows / 2) : type === 'd' ? ((x, y) => x < y) : ((x, y) => x < cols / 2 && y < rows / 2);
        const given = grow(rng, cols, rows, n, colors, inside), full = complete(given, type);
        if (colors.length > 1 && new Set(given.flat().filter(Boolean)).size < 2) continue;
        // die Hälfte darf nicht selbst symmetrisch sein, sonst wären Abmalen und Spiegeln dasselbe
        if (type === 'v' || type === 'h') { const half = type === 'v' ? given.map(r => r.slice(0, cols / 2)) : given.slice(0, rows / 2); if (MG.symmetric(half, type)) continue; }
        if (type === 'both') { const q = given.slice(0, rows / 2).map(r => r.slice(0, cols / 2)); if (MG.symmetric(q, 'v') || MG.symmetric(q, 'h')) continue; }
        return { key: 'er' + type + MG.key(given), prompt: T(type === 'both' ? 'er.p.both' : 'er.p'), data: { cols, rows, type, given, full, colors, vars: {} }, answerType: 'component', solution: full,
          hints: [hint(1, type === 'd' ? 'er.h1.d' : 'er.h1', {}, {}), hint(2, 'er.h2', {}, { show: true })], meta: { ab: level === 3 ? 'II' : 'I', competence: 'spiegelbild' } };
      }
    },
    check(task, ans) {
      const d = task.data, a = ans.cells;
      if (MG.equal(a, d.full)) return res(true);
      if (d.type === 'v' || d.type === 'h') {
        const v = d.type === 'v', half = v ? d.cols / 2 : d.rows / 2, copy = MG.copy(d.given), far = [-1, 1].map(s => { const o = MG.copy(d.given); d.given.forEach((r, y) => r.forEach((c, x) => { if (!c) return; const [mx, my] = MG.cell(d.type, d.cols, d.rows, x, y), tx = v ? mx + s : mx, ty = v ? my : my + s; if (tx >= (v ? half : 0) && ty >= (v ? 0 : half) && tx < d.cols && ty < d.rows) o[ty][tx] = c; })); return o; });
        d.given.forEach((r, y) => r.forEach((c, x) => { if (c) copy[v ? y : y + half][v ? x + half : x] = c; }));
        if (MG.equal(a, copy)) return res(false, 'SPIEGEL_VERSCHOBEN');
        if (far.some(o => MG.equal(a, o) && MG.count(o) === MG.count(d.full))) return res(false, 'SPIEGEL_ABSTAND');
      }
      const shape = x => x.map(r => r.map(c => (c ? 1 : 0)));
      return res(false, MG.equal(shape(a), shape(d.full)) ? 'SPIEGEL_FARBE' : undefined);
    },
    brief(ans, task) { const d = task.data; let good = 0, own = 0; ans.cells.forEach((r, y) => r.forEach((c, x) => { if (c && !d.given[y][x]) { own++; if (d.full[y][x] === c) good++; } })); return own + ' Kästchen gefärbt, ' + good + ' von ' + (MG.count(d.full) - MG.count(d.given)) + ' richtig'; },
    solve: task => ({ cells: task.solution }),
    label: task => 'Spiegelbild ergänzen (' + T('axis.' + task.data.type) + '): ' + MG.key(task.data.given),
    praise: () => T('er.ok'),
    render(stage, task, ctx) { const d = task.data, a = host(); mount(stage, ctx); cur.wrap.append(panel(null, a)); cur.m = grid(a, { cells: d.given, axis: { type: d.type }, edit: REGION[d.type], colors: d.colors }); },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ cells: cur.m.getValue().cells })),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.m.setInteractive(false); cur.m.setState({ cells: task.data.given }); cur.m.animateSolution([{ cells: task.data.full }]); } },
    resultText: resultText('ergaenzen')
  };

  /* =====================================================================================================
     3  Spiegelachse finden (AB I/II): Stufe 1 „Ist das eine Spiegelachse?“ · Stufe 2 Achse verschieben
     ===================================================================================================== */
  /** Kästchen ohne Spiegelbild an der Linie */
  const lonely = (a, type, pos2) => { const out = []; a.forEach((r, y) => r.forEach((c, x) => { if (!c) return; const mx = type === 'v' ? pos2 - 1 - x : x, my = type === 'h' ? pos2 - 1 - y : y; if (mx < 0 || my < 0 || my >= a.length || mx >= r.length || a[my][mx] !== c) out.push([x, y]); })); return out; };
  const figures = (lp, rng) => { const all = ALL(); return lp === 'F' ? all.filter(f => f.letter || ['haus', 'baum', 'herz', 'fahne', 'pfeilhoch', 'stiefel'].includes(f.name)) : all; };
  const symmetrisch = {
    generate(level, lp, rng) {
      const pool = figures(lp, rng);
      if (level === 2) {
        for (;;) {
          const f = rng.pick(pool), a = pad(f.grid, 1), ax = MG.axes(f.grid).filter(t => t === 'v' || t === 'h'); if (!ax.length) continue;
          const sols = ax.map(t => ({ type: t, pos2: MG.axisPos(a, t) })), start = { type: rng.pick(['v', 'h']), pos2: 2 };
          if (MG.symAbout(a, start.type, start.pos2)) continue;
          return { key: 'sm' + f.name + start.type, prompt: T('sy.move.p'), data: { name: f.name, grid: a, start, sols, move: true, vars: {} }, answerType: 'component', solution: sols[0],
            hints: [hint(1, 'sy.move.h1', {}, {}), hint(2, 'sy.move.h2', {}, { show: true })], meta: { ab: 'II', competence: 'achsen' } };
        }
      }
      const yes = rng.chance(0.5);
      for (;;) {
        const f = rng.pick(pool), a = pad(f.grid, 1), ax = MG.axes(f.grid).filter(t => t === 'v' || t === 'h');
        let type, pos2;
        if (yes) { if (!ax.length) continue; type = rng.pick(ax); pos2 = MG.axisPos(a, type); }
        else {
          const how = rng.pick(['asym', 'asym', 'shift', 'other']);
          if (how === 'asym') { if (ax.includes('v')) continue; type = 'v'; pos2 = a[0].length; }                       // Linie in der Mitte einer Figur ohne senkrechte Achse
          else if (how === 'shift') { if (!ax.length || lp === 'F') continue; type = rng.pick(ax); pos2 = MG.axisPos(a, type) + rng.pick([-2, -1, 1, 2]); }   // Achse verschoben
          else { if (ax.length !== 1) continue; type = ax[0] === 'v' ? 'h' : 'v'; pos2 = type === 'v' ? a[0].length : a.length; }                             // falsche Richtung
        }
        if (MG.symAbout(a, type, pos2) !== yes) continue;
        return { key: 'sy' + f.name + type + pos2, prompt: T('sy.p'), data: { name: f.name, grid: a, type, pos2, yes, bad: lonely(a, type, pos2), vars: {} }, answerType: 'choice', solution: yes ? 'ja' : 'nein',
          choices: [{ value: 'ja', label: T('sy.ja') }, { value: 'nein', label: T('sy.nein') }], hints: [hint(1, 'sy.h1', {}, {}), hint(2, yes ? 'sy.h2.ja' : 'sy.h2.nein', {}, { mark: true })], meta: { ab: 'I', competence: 'achsen' } };
      }
    },
    check(task, ans) {
      const d = task.data;
      if (!d.move) return ans === task.solution ? res(true) : res(false, d.yes ? 'ACHSE_NICHT_ERKANNT' : 'ACHSE_FALSCH_JA');
      if (ans && MG.symAbout(d.grid, ans.type, ans.pos2)) return res(true);
      return res(false, ans && d.sols.some(s => s.type === ans.type) ? 'ACHSE_VERSCHOBEN' : undefined);
    },
    brief: (ans, task) => (task.data.move ? 'Linie ' + T('axis.' + ans.type) + ' bei ' + String(ans.pos2 / 2).replace('.', ',') + ' Kästchen' : String(ans)),
    solve: task => task.solution,
    label: task => (task.data.move ? 'Achse verschieben: ' : 'Spiegelachse? ') + task.data.name + (task.data.move ? '' : ' (' + T('axis.' + task.data.type) + ', ' + (task.data.yes ? 'ja' : 'nein') + ')'),
    praise: task => T(task.data.move ? 'sy.move.ok' : task.data.yes ? 'sy.ok.ja' : 'sy.ok.nein'),
    render(stage, task, ctx) {
      const d = task.data, a = host();
      mount(stage, ctx);
      if (!d.move) { cur.wrap.append(panel(null, a)); cur.m = grid(a, { cells: d.grid, axis: { type: d.type, pos2: d.pos2 }, small: false }); cur.wrap.classList.add('f4-view'); return; }
      cur.axis = Object.assign({}, d.start);
      const lim = () => 2 * (cur.axis.type === 'v' ? d.grid[0].length : d.grid.length) - 1;
      const back = h('button', { type: 'button', class: 'btn f4-move' }), fwd = h('button', { type: 'button', class: 'btn f4-move' }), turn = h('button', { type: 'button', class: 'btn f4-turn', text: T('sy.turn') });
      const upd = () => { const v = cur.axis.type === 'v'; back.textContent = v ? '◀' : '▲'; fwd.textContent = v ? '▶' : '▼'; back.setAttribute('aria-label', T(v ? 'sy.left' : 'sy.up')); fwd.setAttribute('aria-label', T(v ? 'sy.right' : 'sy.down')); back.disabled = cur.locked || cur.axis.pos2 <= 1; fwd.disabled = cur.locked || cur.axis.pos2 >= lim(); turn.disabled = !!cur.locked; cur.m.setAxis(Object.assign({}, cur.axis)); LA.app.axis = Object.assign({}, cur.axis); };
      back.onclick = () => { if (cur.locked) return; cur.axis.pos2 = Math.max(1, cur.axis.pos2 - 1); upd(); };
      fwd.onclick = () => { if (cur.locked) return; cur.axis.pos2 = Math.min(lim(), cur.axis.pos2 + 1); upd(); };
      turn.onclick = () => { if (cur.locked) return; cur.axis.type = cur.axis.type === 'v' ? 'h' : 'v'; cur.axis.pos2 = Math.min(lim(), cur.axis.pos2); upd(); };
      cur.wrap.append(panel(null, a, h('div', { class: 'f4-ctrl' }, back, fwd, turn)));
      cur.wrap.classList.add('f4-view');
      cur.m = grid(a, { cells: d.grid, axis: cur.axis }); cur.upd = upd; upd();
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => Object.assign({}, cur.axis), () => cur.upd && cur.upd()),
    applyHint(hi, task) { const a = hi.action || {}, d = task.data; if (a.mark && d.bad.length) cur.m.highlight(d.bad); if (a.show) { cur.locked = true; cur.axis = Object.assign({}, task.solution); cur.upd(); } },
    resultText: resultText('symmetrisch')
  };

  /* =====================================================================================================
     4  Gespiegelt oder gedreht? (AB II)
     ===================================================================================================== */
  /** in ein quadratisches Feld legen */
  const square = a => { const c = MG.crop(a), s = Math.max(c.length, c[0].length), out = MG.empty(s, s), ox = Math.floor((s - c[0].length) / 2), oy = Math.floor((s - c.length) / 2); c.forEach((r, y) => r.forEach((v, x) => { out[y + oy][x + ox] = v; })); return out; };
  const gespiegelt = {
    generate(level, lp, rng) {
      const n = lp === 'F' ? rng.int(4, 5) : lp === 'S' ? rng.int(5, 6) : rng.int(6, 7), want = rng.pick(lp === 'Fuchs' ? ['gespiegelt', 'gedreht', 'anders'] : ['gespiegelt', 'gedreht']);
      for (;;) {
        const P = MG.crop(grow(rng, 4, 4, n, [1]));
        if (MG.relation(P, MG.mirror(P, 'v')).turn) continue;                    // Figur und Spiegelbild müssen sich unterscheiden lassen
        let B;
        if (want === 'gedreht') B = MG.rotate(P, rng.int(1, 3));
        else if (want === 'gespiegelt') B = lp === 'F' ? MG.mirror(P, 'v') : lp === 'S' ? MG.mirror(P, rng.pick(['v', 'h'])) : MG.rotate(MG.mirror(P, 'v'), rng.int(0, 3));
        else { const Q = MG.crop(grow(rng, 4, 4, n, [1])), r = MG.relation(P, Q); if (r.turn || r.flip) continue; let common = 0; const a = square(P), b = square(Q); if (a.length !== b.length) continue; a.forEach((row, y) => row.forEach((v, x) => { if (v && b[y][x]) common++; })); if (common < n - 2) continue; B = MG.rotate(Q, rng.int(0, 3)); }
        const r = MG.relation(P, B), sol = r.turn ? 'gedreht' : r.flip ? 'gespiegelt' : 'anders';
        if (sol !== want || MG.equal(MG.crop(P), MG.crop(B))) continue;
        const kinds = lp === 'Fuchs' ? ['gespiegelt', 'gedreht', 'anders'] : ['gespiegelt', 'gedreht'];
        return { key: 'gd' + MG.key(P) + '>' + MG.key(B), prompt: T('gd.p'), data: { A: square(P), B: square(B), vars: {} }, answerType: 'choice', solution: sol,
          choices: kinds.map(k => ({ value: k, label: T('gd.' + k) })), hints: [hint(1, 'gd.h1', {}, {}), hint(2, 'gd.h2.' + sol, {}, {})], meta: { ab: 'II', competence: 'drehen' } };
      }
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, ans !== 'anders' && task.solution !== 'anders' ? 'SPIEGELN_DREHEN' : undefined)),
    solve: task => task.solution,
    label: task => 'Gespiegelt oder gedreht: ' + MG.key(task.data.A) + ' → ' + MG.key(task.data.B) + ' (' + task.solution + ')',
    praise: task => T('gd.ok.' + task.solution),
    render(stage, task, ctx) { const d = task.data, a = host(), b = host(); mount(stage, ctx); cur.wrap.classList.add('f4-view'); cur.wrap.append(panel(T('fig1'), a), panel(T('fig2'), b)); grid(a, { cells: d.A }); grid(b, { cells: d.B }); },
    resultText: resultText('gespiegelt')
  };

  /* =====================================================================================================
     5  Faltschnitt (P3, AB II): gefaltetes Papier mit Schnitt → Welches Bild zeigt das aufgeklappte Papier?
     Das gefaltete Stück ist die rechte Hälfte (ein Falz, Faltkante links) oder das Viertel rechts unten (zwei Falze, Faltkanten links und oben).
     ===================================================================================================== */
  /** aufgeklapptes Papier: 1 = Loch. how: 'a' richtig gespiegelt · 'kopie' verschoben statt gespiegelt · 'einlage' nur im gefalteten Stück · 'halb' nur einmal aufgeklappt */
  function unfold(cut, folds, how) {
    const hh = cut.length, w = cut[0].length, W = 2 * w, H = folds === 2 ? 2 * hh : hh, out = MG.empty(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const right = x >= w, low = folds === 1 || y >= hh, fx = right ? x - w : w - 1 - x, fy = folds === 1 ? y : (y >= hh ? y - hh : hh - 1 - y);
      out[y][x] = how === 'kopie' ? cut[y % hh][x % w] : how === 'einlage' ? (right && low ? cut[fy][fx] : 0) : how === 'halb' ? (low ? cut[fy][fx] : 0) : cut[fy][fx];
    }
    return out;
  }
  /** Papier zeichnen: Löcher sind ausgespart */
  function paper(holes, cls) { const el = h('div', { class: 'f4-paper ' + (cls || ''), style: '--f4-cols:' + holes[0].length, role: 'img', 'aria-label': 'Papier mit ' + MG.count(holes) + ' Löchern' }); holes.forEach(r => r.forEach(v => el.append(h('span', { class: v ? 'f4-hole' : 'f4-p' })))); return el; }
  /** Aufklappen: Die Klappen liegen gespiegelt auf dem gefalteten Stück und öffnen sich nacheinander. */
  function unfoldAnim(cut, folds) {
    const hh = cut.length, w = cut[0].length, part = (fx, fy) => paper(cut.map((r, y) => r.map((_, x) => cut[fy ? hh - 1 - y : y][fx ? w - 1 - x : x])), 'f4-quarter');
    const row = fy => { const left = part(true, fy); left.classList.add('f4-fx'); return h('div', { class: 'f4-row' }, left, part(false, fy)); };
    const sheet = h('div', { class: 'f4-sheet', role: 'img', 'aria-label': T('unfolded') });
    if (folds === 2) { const top = row(true); top.classList.add('f4-fy'); sheet.append(top); }
    sheet.append(row(false));
    cur.timers.push(setTimeout(() => sheet.classList.add('is-open1'), 500), setTimeout(() => sheet.classList.add('is-open2'), folds === 2 ? 1700 : 500));
    return sheet;
  }
  const faltschnitt = {
    generate(level, lp, rng) {
      // Stufe 4 (W-F4 Stufe 0, Kl. 1): eine Falte, kleines Papier, zwei oder drei Kästchen
      const s0 = level === 4, folds = level === 3 ? 2 : 1, w = folds === 2 || s0 ? 3 : 4, hh = folds === 2 || s0 ? 3 : 4, n = s0 ? rng.int(2, 3) : lp === 'F' ? rng.int(2, 3) : lp === 'S' ? rng.int(3, 4) : rng.int(4, 5);
      for (;;) {
        const cut = grow(rng, w, hh, n, [1]), opts = { a: unfold(cut, folds, 'a'), kopie: unfold(cut, folds, 'kopie'), einlage: unfold(cut, folds, 'einlage') };
        if (folds === 2) opts.halb = unfold(cut, folds, 'halb');
        const wrong = rng.shuffle(Object.keys(opts).filter(k => k !== 'a')).slice(0, 2), keys = ['a'].concat(wrong);
        if (new Set(keys.map(k => MG.key(opts[k]))).size < 3) continue;
        const order = rng.shuffle(keys);
        return { key: 'fs' + folds + MG.key(cut) + order.join(''), prompt: T('fs.p.' + folds), data: { cut, folds, opts, order, vars: {} }, answerType: 'component', solution: 'a',
          hints: [hint(1, folds === 2 ? 'fs.h1.2' : 'fs.h1', {}, {}), hint(2, 'fs.h2', {}, { show: true })], meta: { ab: 'II', competence: 'faltschnitt' } };
      }
    },
    check: (task, ans) => (ans === 'a' ? res(true) : res(false, ans === 'kopie' ? 'FALTSCHNITT_KOPIERT' : ans === 'einlage' || ans === 'halb' ? 'FALTSCHNITT_EINE_LAGE' : undefined)),
    brief: (ans, task) => (ans == null ? 'nichts gewählt' : 'Bild ' + (task.data.order.indexOf(ans) + 1) + ({ a: ' (richtig)', kopie: ' (verschoben statt gespiegelt)', einlage: ' (nur eine Lage)', halb: ' (nur einmal aufgeklappt)' }[ans])),
    solve: task => task.solution,
    label: task => 'Faltschnitt, ' + (task.data.folds === 2 ? 'zweimal' : 'einmal') + ' gefaltet: ' + MG.key(task.data.cut),
    praise: () => T('fs.ok'),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      const folded = paper(d.cut, 'f4-folded f4-cutmark' + (d.folds === 2 ? ' f4-two' : ''));
      cur.foldPanel = panel(T('folded'), h('div', { class: 'f4-foldwrap' }, folded), h('div', { class: 'f4-edge', text: T('foldedge') + (d.folds === 2 ? ': links und oben' : ': links') }));
      cur.wrap.append(cur.foldPanel, pickCards(d.order.map(k => paper(d.opts[k], 'f4-small' + (d.folds === 2 ? ' f4-crease2' : ' f4-crease1'))), 'card'));
      LA.app.fold = { opened: false };
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => (cur.pick == null ? null : task.data.order[cur.pick])),
    open(task) { const d = task.data; if (cur.opened) return; cur.opened = true; cur.foldPanel.replaceChildren(h('div', { class: 'f4-label', text: T('unfolded') }), unfoldAnim(d.cut, d.folds)); LA.app.fold = { opened: true }; },
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.pick = task.data.order.indexOf('a'); cur.locked = true; cur.draw(); faltschnitt.open(task); } },
    afterOk(task) { faltschnitt.open(task); },
    resultText: resultText('faltschnitt')
  };

  /* =====================================================================================================
     8  Spiegelbilder mit Bildern (W-F4, Stufe 0, Kl. 1): nur Bilder, die gespiegelt anders aussehen (Q3)
     ===================================================================================================== */
  const BILDER = { auto: 'das Auto', fisch: 'der Fisch', ente: 'die Ente', hase: 'der Hase', schnecke: 'die Schnecke', hund: 'der Hund', pferd: 'das Pferd', vogel: 'der Vogel', giesskanne: 'die Gießkanne', schuh: 'der Schuh', becher: 'der Becher', schluessel: 'der Schlüssel', igel: 'der Igel', maus: 'die Maus' };
  /** a Spiegelbild · gleich unverändert (abgemalt) · gedreht (auf dem Kopf) · kopf an der falschen Achse gespiegelt */
  const BS_WRONG = ['gleich', 'gedreht', 'kopf'];
  const bildspiegel = {
    generate(level, lp, rng) {
      const sym = rng.pick(Object.keys(BILDER)), wrong = rng.shuffle(BS_WRONG.slice()).slice(0, 2), order = rng.shuffle(['a'].concat(wrong)), v = { w: BILDER[sym] };
      return { key: 'bs' + sym + order.join(''), prompt: T('bs.p'), data: { sym, order, vars: v }, answerType: 'component', solution: 'a',
        hints: [hint(1, 'bs.h1', v, {}), hint(2, 'bs.h2', v, { show: true })], meta: { ab: 'I', competence: 'spiegelbild' } };
    },
    check: (task, ans) => (ans === 'a' ? res(true) : res(false, ans === 'gleich' ? 'SPIEGEL_VERSCHOBEN' : ans === 'gedreht' ? 'SPIEGELN_DREHEN' : undefined)),
    brief: (ans, task) => (ans == null ? 'nichts gewählt' : 'Bild ' + (task.data.order.indexOf(ans) + 1) + ({ a: ' (Spiegelbild)', gleich: ' (unverändert)', gedreht: ' (gedreht)', kopf: ' (an der falschen Achse gespiegelt)' }[ans])),
    solve: task => task.solution,
    label: task => 'Spiegelbild: ' + task.data.sym,
    praise: task => T('bs.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, img = cls => { const el = LA.symbol(d.sym, '') || h('span', { class: 'f4-bsalt', text: d.sym }); return h('span', { class: 'f4-bs ' + cls }, el); };
      mount(stage, ctx);
      cur.wrap.classList.add('f4-bsmat');
      cur.wrap.append(h('div', { class: 'f4-bsrow' }, panel(T('bs.bild'), img('')), h('div', { class: 'f4-bsmirror', role: 'img', 'aria-label': T('bs.spiegel') })),
        pickCards(d.order.map(k => img('is-' + k)), 'card'));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => (cur.pick == null ? null : task.data.order[cur.pick])),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.pick = task.data.order.indexOf('a'); cur.locked = true; cur.draw(); } },
    resultText: resultText('bildspiegel')
  };

  /* =====================================================================================================
     1  Zauberspiegel · 6  Spiegel-Duell (zu zweit)
     ===================================================================================================== */
  function zauber(box, ctx) {
    box.classList.add('f4-free');
    const a = h('div', { class: 'f4-host' }), state = h('p', { class: 'f4-state', 'aria-live': 'polite' }), types = ['v', 'h', 'both', 'd'];
    let type = 'v', m = null;
    const btns = types.map(t => h('button', { type: 'button', class: 'btn f4-axisbtn', 'aria-pressed': 'false', text: T('axis.' + t), onclick: () => { type = t; make(); } }));
    const draw = () => { const v = m.getValue(); state.textContent = T('za.count', { n: v.count }); LA.app.free = { type, cells: v.cells, count: v.count, symmetric: MG.symmetric(v.cells, type) }; };
    function make() { if (m) m.destroy(); m = new MG(a, { cols: type === 'd' ? 6 : 8, rows: 6, axis: { type }, edit: 'all', live: true, colors: [1, 2, 3] }); m.on('change', draw); btns.forEach((b, i) => b.setAttribute('aria-pressed', String(types[i] === type))); draw(); }
    box.append(h('div', { class: 'f4-left' }, h('p', { class: 'prompt', text: T('za.p') }), a), h('div', { class: 'f4-right' }, h('div', { class: 'f4-label', text: T('za.axis') }), h('div', { class: 'f4-axes', role: 'group', 'aria-label': T('za.axis') }, btns), state));
    make();
    if (ctx.onLeave) ctx.onLeave(() => m.destroy());
  }
  function duell(box, ctx) {
    box.classList.add('f4-free');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), a = h('div', { class: 'f4-host' }), score = h('p', { class: 'f4-state' }), again = h('button', { type: 'button', class: 'btn btn-primary f4-go', text: T('du.new'), hidden: true });
    box.append(h('div', { class: 'f4-left' }, say, a, again), h('div', { class: 'f4-right' }, score));
    const COLS = 8, ROWS = 6, TURNS = 8;
    let m = null, phase, painter, first, scores, turn, note;
    const side = p => (p === 0 ? 'left' : 'right'), other = p => 1 - p;
    const pub = () => { LA.app.duell = { phase, painter, scores: scores.slice(), turn, first: first ? first.slice() : null, cells: m.getValue().cells }; };
    const draw = () => {
      score.textContent = T('du.score', { a: scores[0], b: scores[1] });
      say.textContent = (note ? note + ' ' : '') + (phase === 'end' ? T('du.end') : phase === 'paint' ? T('du.paint', { a: painter + 1, side: T('du.' + side(painter)) }) : T('du.mirror', { b: other(painter) + 1 }));
      again.hidden = phase !== 'end'; m.o.edit = phase === 'end' ? 'none' : side(phase === 'paint' ? painter : other(painter)); m.render(); pub();
    };
    const begin = () => {
      if (m) m.destroy();
      m = new MG(a, { cols: COLS, rows: ROWS, axis: { type: 'v' }, edit: 'left', colors: [1], tools: false });
      phase = 'paint'; painter = 0; first = null; scores = [0, 0]; turn = 0; note = '';
      m.on('paint', p => {
        if (phase === 'end') return;
        if (!p.color) { m.cells[p.y][p.x] = 1; m.render(); return; }                // gefärbte Kästchen bleiben
        if (phase === 'paint') { first = [p.x, p.y]; phase = 'mirror'; note = ''; return draw(); }
        const want = MG.cell('v', COLS, ROWS, first[0], first[1]);
        if (p.x === want[0] && p.y === want[1]) { scores[other(painter)]++; note = T('du.good', { b: other(painter) + 1 }); m.cells[p.y][p.x] = 1; LA.feedback.tone(); }
        else { scores[painter]++; note = T('du.bad', { a: painter + 1 }); m.cells[p.y][p.x] = 0; m.cells[want[1]][want[0]] = 1; m.hl = new Set([want[0] + ',' + want[1]]); }
        turn++; painter = other(painter); first = null; phase = turn >= TURNS ? 'end' : 'paint'; draw();
      });
      draw();
    };
    again.onclick = begin;
    if (ctx.onLeave) ctx.onLeave(() => m && m.destroy());
    begin();
  }

  /* =====================================================================================================
     7  Spiegel-Fuchs (AB III)
     ===================================================================================================== */
  const EX = { 1: ['......', '.###..', '..#...', '..#...', '......', '......'], 2: ['......', '.####.', '.####.', '......', '......', '......'], 4: ['......', '..##..', '.####.', '.####.', '..##..', '......'] };
  const FO = ['achsen', 'buchstaben', 'anzahl', 'doppelt', 'warum'];
  /** Figuren nach der Zahl ihrer Achsen (gerechnet) */
  let BYCOUNT = null;
  const byCount = () => { if (!BYCOUNT) { BYCOUNT = {}; for (const f of ALL()) { const n = MG.axes(f.grid).length; (BYCOUNT[n] = BYCOUNT[n] || []).push(f); } } return BYCOUNT; };
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'achsen') { const n = rng.pick([1, 2, 4]), v = { n }; return { key: 'achsen' + n, kind, prompt: T(n === 1 ? 'fx.achsen.p.1' : 'fx.achsen.p.n', v), data: { n, ex: MG.parse(EX[n]), vars: v }, answerType: 'component', solution: MG.parse(EX[n]), hints: [hint(1, 'fx.achsen.h1', v, {}), hint(2, 'fx.achsen.h2', v, { show: true })], meta }; }
      if (kind === 'buchstaben') {
        const which = rng.pick(['h', 'v']), all = Object.keys(LETTERS), good = all.filter(l => MG.axes(letter(l)).includes(which)), bad = all.filter(l => !good.includes(l)), n = rng.int(2, 4);
        const cards = rng.shuffle(rng.shuffle(good).slice(0, n).concat(rng.shuffle(bad).slice(0, 6 - n))), sol = cards.map((l, i) => (good.includes(l) ? i : -1)).filter(i => i >= 0), v = { list: sol.map(i => cards[i]).join(', ') };
        return { key: 'buchstaben' + which + cards.join(''), kind, prompt: T('fx.buchstaben.p.' + which), data: { which, cards, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fx.buchstaben.h1.' + which, v, {}), hint(2, 'fx.buchstaben.h2', v, { show: true })], meta };
      }
      if (kind === 'anzahl') {
        const s = rng.pick([0, 1, 2, 4]), f = rng.pick(byCount()[s]), ax = MG.axes(f.grid), v = { s, list: axesText(ax) }, sub = s === 0 ? '0' : s === 1 ? '1' : 'n';
        return { key: 'anzahl' + f.name, kind, prompt: T('fx.anzahl.p'), data: { name: f.name, grid: pad(f.grid, 1), sub, vars: v }, answerType: 'number', solution: s, maxLen: 1, hints: [hint(1, 'fx.anzahl.h1', v, {}), hint(2, 'fx.anzahl.h2.' + sub, v, {})], meta };
      }
      if (kind === 'doppelt') {
        for (;;) {
          const q = grow(rng, 3, 3, rng.int(3, 4), [1]); if (MG.symmetric(q, 'v') || MG.symmetric(q, 'h')) continue;
          const given = MG.empty(6, 6); q.forEach((r, y) => r.forEach((c, x) => { given[y][x] = c; }));
          const opts = { a: complete(given, 'both'), nurv: complete(given, 'v'), kopie: unfold(q, 2, 'kopie') }, order = rng.shuffle(['a', 'nurv', 'kopie']);
          if (new Set(Object.values(opts).map(MG.key)).size < 3) continue;
          return { key: 'doppelt' + MG.key(q) + order.join(''), kind, prompt: T('fx.doppelt.p'), data: { given, opts, order, vars: {} }, answerType: 'component', solution: 'a', hints: [hint(1, 'fx.doppelt.h1', {}, {}), hint(2, 'fx.doppelt.h2', {}, { show: true })], meta };
        }
      }
      // warum: Linie in der Mitte, aber ein Kästchen zu viel · oder: Figur symmetrisch, Linie daneben
      for (;;) {
        const why = rng.pick(['zelle', 'mitte']), cols = 8, rows = 5, a = MG.empty(cols, rows);
        if (why === 'zelle') {
          const half = grow(rng, 3, rows, rng.int(4, 6), [1]); half.forEach((r, y) => r.forEach((c, x) => { if (c) { a[y][x + 1] = c; a[y][cols - 2 - x] = c; } }));
          const free = []; a.forEach((r, y) => r.forEach((c, x) => { if (!c && !a[y][cols - 1 - x]) free.push([x, y]); })); const e = rng.pick(free); a[e[1]][e[0]] = 1;
          if (MG.axisPos(a, 'v') !== null) continue;
          const order = rng.shuffle(['zelle', 'mitte', 'doch']);
          return { key: 'warumz' + MG.key(a) + order[0], kind: 'warum', prompt: T('fx.warum.p'), data: { grid: a, pos2: cols, why, bad: lonely(a, 'v', cols), vars: {} }, answerType: 'choice', solution: why, choices: order.map(o => ({ value: o, label: T('fx.warum.' + o) })), hints: [hint(1, 'fx.warum.h1', {}, {}), hint(2, 'fx.warum.h2.zelle', {}, { mark: true })], meta };
        }
        const half = grow(rng, 2, rows, rng.int(3, 5), [1]), off = rng.pick([0, 1, 3, 4]); half.forEach((r, y) => r.forEach((c, x) => { if (c) { a[y][x + off] = c; a[y][off + 3 - x] = c; } }));
        const real = MG.axisPos(a, 'v'); if (real === null || real === cols || MG.symAbout(a, 'v', cols)) continue;
        const order = rng.shuffle(['zelle', 'mitte', 'doch']);
        return { key: 'warumm' + MG.key(a) + order[0], kind: 'warum', prompt: T('fx.warum.p'), data: { grid: a, pos2: cols, why, real, bad: [], vars: {} }, answerType: 'choice', solution: why, choices: order.map(o => ({ value: o, label: T('fx.warum.' + o) })), hints: [hint(1, 'fx.warum.h1', {}, {}), hint(2, 'fx.warum.h2.mitte', {}, { axis: true })], meta };
      }
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'achsen') { const ax = MG.axes(ans.cells); return ans.count >= 3 && ax.length === task.data.n ? { ok: true, praise: T(task.data.n === 1 ? 'fx.achsen.ok.1' : 'fx.achsen.ok', { n: task.data.n, list: axesText(ax) }) } : res(false); }
      if (k === 'buchstaben') return res(ans.length === task.solution.length && ans.every((x, i) => x === task.solution[i]));
      if (k === 'anzahl') return res(Number(ans) === task.solution);
      return res(ans === task.solution);
    },
    brief(ans, task) { const k = task.kind; if (k === 'achsen') { const ax = MG.axes(ans.cells); return ans.count + ' Kästchen, ' + (ax.length ? ax.length + ' Achsen (' + axesText(ax) + ')' : 'keine Achse'); } if (k === 'buchstaben') return ans.length ? 'Buchstaben ' + ans.map(i => task.data.cards[i]).join(', ') : 'nichts gewählt'; if (k === 'doppelt') return ans == null ? 'nichts gewählt' : 'Bild ' + (task.data.order.indexOf(ans) + 1); return String(ans); },
    solve: task => (task.kind === 'achsen' ? { cells: task.solution, count: MG.count(task.solution) } : task.solution),
    label: task => { const d = task.data; return { achsen: 'Figur mit genau ' + d.n + (d.n === 1 ? ' Spiegelachse' : ' Spiegelachsen') + ' färben', buchstaben: 'Finde alle Großbuchstaben mit ' + (d.which === 'h' ? 'waagerechter' : 'senkrechter') + ' Achse', anzahl: 'Zahl der Spiegelachsen: ' + d.name, doppelt: 'Spiegeln an zwei Achsen: welches Bild?', warum: 'Begründe: keine Spiegelachse (' + (d.why === 'zelle' ? 'ein Kästchen zu viel' : 'Linie nicht in der Mitte') + ')' }[task.kind]; },
    praise: task => { const d = task.data, k = task.kind; return k === 'achsen' ? T(d.n === 1 ? 'fx.achsen.ok.1' : 'fx.achsen.ok', { n: d.n, list: axesText(MG.axes(d.ex)) }) : k === 'anzahl' ? T('fx.anzahl.ok.' + d.sub, d.vars) : T('fx.' + k + '.ok', d.vars); },
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind, a = host();
      mount(stage, ctx);
      if (k === 'achsen') { cur.wrap.append(panel(null, a)); cur.m = grid(a, { cols: 6, rows: 6, edit: 'all', colors: [1] }); }
      else if (k === 'anzahl' || k === 'warum') { cur.wrap.classList.add('f4-view'); cur.wrap.append(panel(null, a)); cur.m = grid(a, { cells: d.grid, axis: k === 'warum' ? { type: 'v', pos2: d.pos2 } : null }); }
      else if (k === 'doppelt') { cur.wrap.append(panel(null, a), pickCards(d.order.map(o => { const el = host(); grid(el, { cells: d.opts[o], axis: { type: 'both' }, small: true }); return el; }), 'card')); grid(a, { cells: d.given, axis: { type: 'both' }, small: true }); a.classList.add('f4-mid'); }
      else {
        cur.sel = [];
        const btns = d.cards.map((l, i) => { const b = h('button', { type: 'button', class: 'btn f4-card', 'aria-pressed': 'false', 'aria-label': T('letter', { l }), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }); const el = host(); b.append(el); grid(el, { cells: letter(l), small: true }); return b; });
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(h('div', { class: 'f4-cards f4-six', role: 'group' }, btns));
      }
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => (task.kind === 'achsen' ? { cells: cur.m.getValue().cells, count: cur.m.getValue().count } : task.kind === 'doppelt' ? (cur.pick == null ? null : task.data.order[cur.pick]) : cur.sel.slice())),
    applyHint(hi, task) {
      const a = hi.action || {}, d = task.data, k = task.kind;
      if (a.mark && d.bad && d.bad.length) cur.m.highlight(d.bad);
      if (a.axis) cur.m.setAxis({ type: 'v', pos2: d.real });
      if (!a.show) return;
      if (k === 'achsen') { cur.m.setInteractive(false); cur.m.setState({ cells: MG.empty(6, 6) }); cur.m.animateSolution([{ cells: d.ex }]); }
      else if (k === 'doppelt') { cur.pick = d.order.indexOf('a'); cur.locked = true; cur.draw(); }
      else if (cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); }
    },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     Erweiterung 1.1 (W-F4): Drehen um einen Punkt · Drehsymmetrie und Drehen/Spiegeln · Spiegeln an schrägen Achsen (Geodreieck)
     ===================================================================================================== */
  const SIZE = 8;
  /** Figur im Viertel links oben, nicht selbst drehsymmetrisch und nicht spiegelsymmetrisch (sonst sähen Drehen und Spiegeln gleich aus) */
  function quarterFig(rng, n, colors) {
    for (let tries = 0; ; tries++) {
      if (tries > 3000) throw new Error('keine unsymmetrische Figur mit ' + n + ' Kästchen');
      const a = grow(rng, SIZE, SIZE, n, colors, (x, y) => x < SIZE / 2 && y < SIZE / 2), c = MG.crop(a);
      if (MG.symmetric(c, 'v') || MG.symmetric(c, 'h') || (c.length === c[0].length && (MG.symmetric(c, 'd') || MG.symmetric(c, 'e')))) continue;
      return a;
    }
  }
  const union = (a, b) => a.map((r, y) => r.map((v, x) => v || b[y][x]));
  const ANG = { 1: 90, 2: 180, 3: 270 };
  const drehen = {
    generate(level, lp, rng) {
      const k = lp === 'F' ? rng.pick([1, 2]) : rng.pick([1, 2, 3]), given = quarterFig(rng, lp === 'F' ? 4 : rng.int(4, 6), [1]), image = MG.rotate(given, k), full = union(given, image);
      const v = { w: T('dr.w.' + k) };
      return { key: 'dr' + k + MG.key(given), kind: 'k' + k, prompt: T('dr.p', v), data: { k, given, image, full, vars: v }, answerType: 'component', solution: full,
        hints: [hint(1, 'dr.h1.' + k, v, {}), hint(2, 'dr.h2', v, { show: true })], meta: { ab: 'II', competence: 'drehpunkt' } };
    },
    check(task, ans) {
      const d = task.data, a = ans.cells;
      if (MG.equal(a, d.full)) return res(true);
      // gespiegelt statt gedreht (an der senkrechten oder waagerechten Mittellinie bzw. am Punkt in die falsche Richtung)
      for (const t of ['v', 'h']) if (MG.equal(a, union(d.given, MG.mirror(d.given, t)))) return res(false, 'SPIEGELN_DREHEN');
      for (const k of [1, 2, 3]) if (k !== d.k && MG.equal(a, union(d.given, MG.rotate(d.given, k)))) return res(false, k === 4 - d.k ? 'DREHRICHTUNG' : 'DREHWINKEL');
      return res(false);
    },
    brief(ans, task) { const d = task.data; let good = 0, own = 0; ans.cells.forEach((r, y) => r.forEach((c, x) => { if (c && !d.given[y][x]) { own++; if (d.image[y][x]) good++; } })); return own + ' Kästchen gefärbt, ' + good + ' richtig'; },
    solve: task => ({ cells: task.solution }),
    label: task => 'Drehen ' + ANG[task.data.k] + '°: ' + MG.key(task.data.given),
    praise: task => T('dr.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, a = host(); mount(stage, ctx); cur.wrap.append(panel(null, a));
      cur.m = grid(a, { cells: d.given, cols: SIZE, rows: SIZE, edit: 'q', colors: [1] });
      cur.m.wrap.append(h('span', { class: 'f4-pivot', role: 'img', 'aria-label': T('dr.punkt') }));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ cells: cur.m.getValue().cells })),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.m.setInteractive(false); cur.m.setState({ cells: task.data.given }); cur.m.animateSolution([{ cells: union(task.data.given, MG.rotate(task.data.given, 1)) }].slice(0, task.data.k === 1 ? 0 : 1).concat([{ cells: task.data.full }])); } },
    resultText: resultText('drehen')
  };

  /** Drehsymmetrie (Windrad) erkennen · gedreht oder gespiegelt? */
  const DS = ['viertel', 'halb', 'keine'];
  const drehsym = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['windrad', 'windrad', 'unterschied']);
      if (kind === 'unterschied') {
        for (;;) {
          const base = MG.crop(quarterFig(rng, rng.int(4, 6), [1])), how = rng.pick(['gedreht', 'gespiegelt']), img = how === 'gedreht' ? MG.rotate(base, rng.pick([1, 2, 3])) : MG.mirror(base, rng.pick(['v', 'h']));
          const rel = MG.relation(base, img); if (rel.turn && rel.flip) continue;           // eindeutig
          const v = { r: T('ds.' + how) };
          return { key: 'un' + how + MG.key(base) + MG.key(img), kind, prompt: T('ds.un.p'), data: { base, img, how, vars: v }, answerType: 'choice', solution: how,
            choices: ['gedreht', 'gespiegelt'].map(x => ({ value: x, label: T('ds.' + x) })), hints: [hint(1, 'ds.un.h1', v, {}), hint(2, 'ds.un.h2.' + how, v, {})], meta: { ab: 'II', competence: 'drehpunkt' } };
        }
      }
      for (;;) {
        const want = rng.pick(DS), q = quarterFig(rng, rng.int(4, 6), [1]);      // einfarbig: Dreier-Figuren sind alle symmetrisch
        let full;
        if (want === 'viertel') full = [0, 1, 2, 3].reduce((acc, k) => union(acc, MG.rotate(q, k)), MG.empty(SIZE, SIZE));
        else if (want === 'halb') full = union(q, MG.rotate(q, 2));
        else full = union(q, MG.mirror(q, rng.pick(['v', 'h'])));                     // nur spiegelsymmetrisch – Falle für „drehsymmetrisch“
        const sol = MG.equal(full, MG.rotate(full, 1)) ? 'viertel' : MG.equal(full, MG.rotate(full, 2)) ? 'halb' : 'keine';
        if (sol !== want) continue;
        const v = { r: T('ds.' + sol) };
        return { key: 'ws' + MG.key(full), kind: sol, prompt: T('ds.p'), data: { full, mirror: ['v', 'h'].some(t => MG.symmetric(full, t)), vars: v }, answerType: 'choice', solution: sol,
          choices: DS.map(x => ({ value: x, label: T('ds.' + x) })), hints: [hint(1, 'ds.h1', v, {}), hint(2, 'ds.h2.' + sol, v, { turn: true })], meta: { ab: 'II', competence: 'drehpunkt' } };
      }
    },
    check(task, ans) {
      if (ans === task.solution) return res(true);
      return res(false, task.kind === 'unterschied' || (task.solution === 'keine' && task.data.mirror) ? 'SPIEGELN_DREHEN' : undefined);
    },
    solve: task => task.solution,
    label: task => (task.kind === 'unterschied' ? 'Gedreht oder gespiegelt: ' + task.solution : 'Drehsymmetrie: ' + task.solution),
    praise: task => T(task.kind === 'unterschied' ? 'ds.un.ok' : 'ds.ok.' + task.solution, task.data.vars),
    variant: (task, rng, lp) => drehsym.generate(task.level, lp, rng, task.kind === 'unterschied' ? 'unterschied' : 'windrad'),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      if (task.kind === 'unterschied') { const a = host(), b = host(); cur.wrap.append(panel(T('ds.vorher'), a), panel(T('ds.nachher'), b)); grid(a, { cells: d.base, edit: 'none', tools: false, palette: false }); grid(b, { cells: d.img, edit: 'none', tools: false, palette: false }); return; }
      const a = host(); cur.wrap.classList.add('f4-view'); cur.wrap.append(panel(null, a)); cur.m = grid(a, { cells: d.full, edit: 'none', tools: false, palette: false });
      cur.m.wrap.append(h('span', { class: 'f4-pivot', role: 'img', 'aria-label': T('dr.punkt') }));
    },
    applyHint(hi) { if ((hi.action || {}).turn && cur.m) { cur.m.wrap.classList.remove('f4-spin'); void cur.m.wrap.offsetWidth; cur.m.wrap.classList.add('f4-spin'); } },
    resultText: resultText('drehsym')
  };

  /** Spiegeln an einer schrägen Achse mit dem Geodreieck: Spiegelpunkte A', B', C' setzen */
  const MS = LA.Measure, GD = LA.Geodreieck;
  const reflect = (p, s) => { const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, L2 = dx * dx + dy * dy, t = ((p.x - s.a.x) * dx + (p.y - s.a.y) * dy) / L2, f = { x: s.a.x + t * dx, y: s.a.y + t * dy }; return { x: 2 * f.x - p.x, y: 2 * f.y - p.y }; };
  const NAMES = ['A', 'B', 'C', 'D'];
  const schraeg = {
    generate(level, lp, rng) {
      for (;;) {
        const w = rng.pick(lp === 'F' ? [45, -45] : [45, -45, 30, 60, -30, -60]), c = { x: 75, y: 45 }, r = w * Math.PI / 180, axis = { a: { x: c.x - Math.cos(r) * 60, y: c.y - Math.sin(r) * 60 }, b: { x: c.x + Math.cos(r) * 60, y: c.y + Math.sin(r) * 60 }, given: true, noLen: true, name: 'a' };
        const n = lp === 'F' ? 2 : 3, pts = [];
        for (let i = 0; i < n; i++) pts.push({ x: 5 * rng.int(4, 26), y: 5 * rng.int(2, 16) });
        const side = p => Math.sign((axis.b.x - axis.a.x) * (p.y - axis.a.y) - (axis.b.y - axis.a.y) * (p.x - axis.a.x));
        if (!pts.every(p => side(p) === side(pts[0]) && MS.distToLine(p, axis) >= 8 && MS.distToLine(p, axis) <= 32)) continue;
        const imgs = pts.map(p => reflect(p, axis));
        if (!imgs.every(q => q.x > 6 && q.x < 144 && q.y > 6 && q.y < 84)) continue;
        if (pts.some((p, i) => pts.some((q, j) => j > i && MS.dist(p, q) < 12))) continue;
        const v = { n, w: Math.abs(w), names: NAMES.slice(0, n).map(x => x + "'").join(', ') };
        return { key: 'sc' + w + pts.map(p => p.x + '.' + p.y).join('|'), kind: 'w' + Math.abs(w), prompt: T('sc.p', v), data: { w, axis, pts, imgs, grid45: Math.abs(w) === 45, vars: v }, answerType: 'component', solution: { points: imgs.map((q, i) => ({ x: q.x, y: q.y, name: NAMES[i] + "'" })) },
          hints: [hint(1, 'sc.h1', v, {}), hint(2, 'sc.h2', v, { show: true })], meta: { ab: 'II', competence: 'spiegelbild' } };
      }
    },
    check(task, ans) {
      const d = task.data, got = ((ans && ans.points) || []).filter(p => !p.given), tol = 2.2;
      if (got.length < d.imgs.length) return res(false);
      const mine = got.slice(-d.imgs.length);
      if (d.imgs.every((q, i) => MS.dist(q, mine[i]) <= tol)) return res(true);
      // auf der Senkrechten, aber falscher Abstand · gleich weit, aber nicht senkrecht (verschoben)
      const i = d.imgs.findIndex((q, k) => MS.dist(q, mine[k]) > tol), p = d.pts[i], m = mine[i], perpDist = MS.distToLine(m, { a: p, b: d.imgs[i] });
      if (perpDist <= tol) return res(false, 'SPIEGEL_ABSTAND');
      if (Math.abs(MS.distToLine(m, d.axis) - MS.distToLine(p, d.axis)) <= tol) return res(false, 'SPIEGEL_VERSCHOBEN');
      return res(false);
    },
    brief: (ans, task) => ((ans && ans.points) || []).filter(p => !p.given).map(p => p.name + ' (' + Math.round(p.x) + '|' + Math.round(p.y) + ')').join(', ') || 'keine Punkte',
    solve: task => ({ points: task.solution.points }),
    label: task => 'Spiegeln an schräger Achse (' + task.data.w + '°)',
    praise: () => T('sc.ok'),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      const holder = h('div', { class: 'f4-sheet' }); cur.wrap.append(holder);
      const sheet = new MS.Sheet(holder, { grid: 'karo', widthMm: 150, heightMm: 90, tool: 'point', snap: d.grid45, showLengths: false });
      const base = { segments: [d.axis], points: d.pts.map((p, i) => ({ x: p.x, y: p.y, name: NAMES[i], given: true })) };
      sheet.setValue(base);
      let k = 0;
      sheet.addPoint = function (p) { if (k >= d.pts.length) return null; const name = NAMES[k++] + "'"; this.commit(o => o.points.push({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, name })); return name; };
      sheet.on('change', v => { k = v.points.filter(p => !p.given).length; });
      // Antippen ohne Verschieben setzt auch auf dem Geodreieck einen Punkt (wie ein Bleistiftpunkt am Werkzeug)
      const geo = new GD(sheet, { x: 75, y: 82, angle: 0, pencil: false, onTap: p => { const q = MS.snap(p, 'karo', sheet.o.snap), n = sheet.addPoint(q); if (n) sheet.live.textContent = 'Punkt ' + n; } });
      cur.sheet = sheet; cur.geo = geo; cur.parts.push({ destroy: () => { geo.destroy(); sheet.destroy(); } });
      cur.zone.append(h('div', { class: 'f4-tools' },
        h('button', { type: 'button', class: 'btn f4-undo', text: T('sc.undo'), onclick: () => sheet.undo() }),
        h('button', { type: 'button', class: 'btn f4-turn', text: T('sc.drehen'), onclick: () => geo.setPose({ angle: geo.pose.angle + 15 }) })));
      LA.app.sheet = sheet;
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sheet.getValue(), () => { cur.sheet.setTool('none'); }),
    applyHint(hi, task) { if ((hi.action || {}).show) { const v = cur.sheet.getValue(); v.segments = v.segments.concat(task.data.pts.map((p, i) => ({ a: p, b: task.data.imgs[i], given: true, noLen: true }))); v.points = v.points.filter(p => p.given).concat(task.solution.points.map(p => Object.assign({ given: true }, p))); cur.sheet.setValue(v); } },
    resultText: resultText('schraeg')
  };

  LA.app = { modes: { zauber: { free: zauber }, ergaenzen, symmetrisch, gespiegelt, faltschnitt, duell: { free: duell }, forscher, bildspiegel, drehen, drehsym, schraeg }, BILDER, LETTERS, PICS, unfold, complete, pad, axesText, reflect, quarterFig };
})(typeof globalThis !== 'undefined' ? globalThis : this);
