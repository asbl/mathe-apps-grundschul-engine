/* F5 Legen und Auslegen – App-Karte F5 in LERNAPPS.md.
   Übungsformen: umriss · wieviele · groesser · quadrate · tangram · pentomino · duell (zu zweit, frei) · forscher
   Geprüft wird immer über die Abdeckung der Viertelkästchen (LA.Tiles); Lösungen für Hilfen sucht der Löser. */
(function (g) {
  'use strict';
  const LA = g.LA, TL = LA.Tiles;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode) => (ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }));
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const NAMES = ['Ida', 'Ben', 'Samet', 'Lina', 'Ali', 'Mia'], ABC = 'ABCDEF';
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];                                        // N, O, S, W
  const normC = cells => { const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1])); return cells.map(c => [c[0] - mx, c[1] - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
  const size = cells => ({ w: Math.max(...cells.map(c => c[0])) + 1, h: Math.max(...cells.map(c => c[1])) + 1 });
  const shift = (cells, dx, dy) => cells.map(c => [c[0] + dx, c[1] + dy]);
  const center = (cells, W, H) => { const s = size(cells); return shift(cells, Math.floor((W - s.w) / 2), Math.floor((H - s.h) / 2)); };
  /** zufällige zusammenhängende Figur aus n Kästchen, höchstens mw × mh groß */
  function poly(n, rng, mw, mh) {
    while (mw * mh < n + 2) { if (mw <= mh) mw++; else mh++; }
    for (;;) {
      const cells = [[0, 0]], set = new Set(['0,0']); let guard = 0;
      while (cells.length < n && guard++ < 400) { const c = rng.pick(cells), d = rng.pick(DIRS), x = c[0] + d[0], y = c[1] + d[1]; if (set.has(x + ',' + y)) continue; const xs = cells.map(q => q[0]).concat(x), ys = cells.map(q => q[1]).concat(y); if (Math.max(...xs) - Math.min(...xs) >= mw || Math.max(...ys) - Math.min(...ys) >= mh) continue; cells.push([x, y]); set.add(x + ',' + y); }
      if (cells.length === n) return normC(cells);
    }
  }
  const maskOf = sol => sol.reduce((a, p) => a.concat(TL.keys(p)), []).sort((a, b) => a - b);

  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'f5-mat' });
    stage.append(wrap);
    cur = { wrap, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); });
    return cur;
  }
  const tiles = opts => { const t = new TL(cur.wrap, opts); cur.parts.push(t); cur.tl = t; return t; };
  const story = text => cur.wrap.prepend(h('div', { class: 'f5-story' }, h('p', { text })));
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.tl) cur.tl.setInteractive(false); if (onLock) onLock(); } });
  const laid = () => { const v = cur.tl.getValue(); return { mask: v.mask, overlap: v.overlap, placed: v.placed, missing: v.missing }; };
  const showSol = task => { cur.locked = true; cur.tl.setInteractive(false); cur.tl.animateSolution([{ clear: true }, { place: task.data.sol.slice(task.data.pre || 0) }]); };
  /* gemeinsame Teile der Lege-Formen (Antwort = Abdeckung) */
  const layMode = {
    check(task, ans) { return res(!ans.overlap && same(ans.mask, task.data.target)); },
    brief: ans => ans.placed + ' Plättchen gelegt' + (ans.missing ? ', ' + (ans.missing % 4 ? (ans.missing / 4).toFixed(1).replace('.', ',') : ans.missing / 4) + ' Kästchen fehlen' : ''),
    solve: task => ({ mask: task.data.target.slice(), overlap: 0, placed: task.data.sol.length, missing: 0 }),
    input: (entry, task, submit) => doneInput(entry, submit, laid),
    applyHint(hi, task) { const a = hi.action || {}; if (a.hl) cur.tl.highlight(true); if (a.show) showSol(task); }
  };
  const pieceOpts = d => d.sol.map((pl, i) => (i < (d.pre || 0) ? Object.assign({ fixed: true }, pl) : pl.type));

  /* 1  Umriss auslegen (AB I/II) */
  function assemble(types, rng, W, H) {
    for (;;) {
      const placed = [], taken = new Set(), cellset = new Set(); let ok = true;
      for (const type of types) {
        let done = false;
        for (let tr = 0; tr < 300 && !done; tr++) {
          const or = rng.pick(TL.orientations(type, true)), x = rng.int(0, W - or.s.w), y = rng.int(0, H - or.s.h), ks = or.s.q.map(q => TL.key(q[0] + x, q[1] + y, q[2]));
          if (ks.some(k => taken.has(k))) continue;
          const cs = [...new Set(or.s.q.map(q => (q[0] + x) + ',' + (q[1] + y)))].map(c => c.split(',').map(Number));
          if (placed.length && !cs.some(c => DIRS.some(d => cellset.has((c[0] + d[0]) + ',' + (c[1] + d[1]))))) continue;
          ks.forEach(k => taken.add(k)); cs.forEach(c => cellset.add(c[0] + ',' + c[1])); placed.push({ type, rot: or.rot, flip: or.flip, x, y }); done = true;
        }
        if (!done) { ok = false; break; }
      }
      if (!ok) continue;
      const all = [...cellset].map(c => c.split(',').map(Number)), mx = Math.min(...all.map(c => c[0])), my = Math.min(...all.map(c => c[1])), s = size(shift(all, -mx, -my)), dx = Math.floor((W - s.w) / 2) - mx, dy = Math.floor((H - s.h) / 2) - my;
      return placed.map(p => Object.assign({}, p, { x: p.x + dx, y: p.y + dy }));
    }
  }
  const umriss = Object.assign({}, layMode, {
    generate(level, lp, rng) {
      const W = 6, H = 5; let sol;
      if (level === 1) {
        for (;;) {
          const k = lp === 'F' ? rng.int(3, 4) : lp === 'S' ? rng.int(4, 6) : rng.int(5, 7), want = lp === 'F' ? rng.int(0, 1) : lp === 'S' ? rng.int(1, 2) : 2, cells = center(poly(k, rng, 5, 4), W, H), set = new Set(cells.map(c => c[0] + ',' + c[1]));
          const leaves = rng.shuffle(cells.filter(c => DIRS.filter(d => set.has((c[0] + d[0]) + ',' + (c[1] + d[1]))).length === 1)).slice(0, want);
          if (leaves.length < Math.min(want, 1) || (lp !== 'F' && !leaves.length)) continue;
          sol = cells.map(c => { if (!leaves.includes(c)) return { type: 'sq', rot: 0, flip: false, x: c[0], y: c[1] }; const d = DIRS.findIndex(dd => set.has((c[0] + dd[0]) + ',' + (c[1] + dd[1]))); return { type: 'tri', rot: rng.chance(0.5) ? (d + 1) % 4 : d, flip: false, x: c[0], y: c[1] }; }).sort((a, b) => (a.type < b.type ? -1 : a.type > b.type ? 1 : 0));
          break;
        }
      } else sol = assemble(lp === 'F' ? ['win', 'win'] : lp === 'S' ? rng.pick([['win', 'win', 'sq'], ['win', 'win', 'win']]) : rng.pick([['win', 'win', 'win', 'sq'], ['win', 'win', 'win', 'win'], ['win', 'win', 'win', 'sq', 'sq']]), rng, W, H);
      const target = maskOf(sol);
      return { key: 'um' + level + sol.map(p => p.type[0] + p.rot + p.x + p.y).join(''), prompt: T('um.p'), data: { w: W, h: H, target, sol, vars: {} }, answerType: 'component', solution: { mask: target }, hints: [hint(1, 'um.h1', {}, { hl: true }), hint(2, 'um.h2', {}, { show: true })], meta: { ab: 'II', competence: 'auslegen' } };
    },
    label: task => 'Umriss auslegen: ' + task.data.sol.map(p => ({ sq: 'Quadrat', tri: 'Dreieck', win: 'Winkelstein' }[p.type])).join(', '),
    praise: () => T('um.ok'),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); tiles({ w: d.w, h: d.h, target: d.target, grid: true, pieces: pieceOpts(d), flip: false, trayCols: 9 }); },
    resultText: resultText('umriss')
  });

  /* 2  Wie viele Plättchen? (AB I) */
  const wieviele = {
    generate(level, lp, rng) {
      const n = level === 1 ? (lp === 'F' ? rng.int(3, 6) : lp === 'S' ? rng.int(4, 9) : rng.int(6, 10)) : (lp === 'F' ? rng.int(6, 9) : rng.int(8, 14)), cells = center(poly(n, rng, 6, 5), 6, 5), per = TL.perimeter(cells), v = { n };
      return { key: 'wv' + cells.map(c => c[0] + '' + c[1]).join(''), prompt: T('wv.p'), data: { cells, n, per, grid: lp === 'F', vars: v }, answerType: 'number', solution: n, maxLen: 2, hints: [hint(1, 'wv.h1', v, { grid: true }), hint(2, 'wv.h2', v, { show: true })], meta: { ab: 'I', competence: 'flaeche' } };
    },
    check(task, ans) { const a = Number(ans), d = task.data; return a === d.n ? res(true) : res(false, a === d.per && d.per !== d.n ? 'UMFANG_FLAECHE' : undefined); },
    solve: task => task.solution,
    label: task => 'Quadrate in der Figur: ' + task.data.n,
    praise: task => T('wv.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); tiles({ w: 6, h: 5, target: TL.cellMask(d.cells), grid: d.grid, paint: 16 }); },
    applyHint(hi, task) { const a = hi.action || {}; if (a.grid) { cur.tl.o.grid = true; cur.tl.render(); } if (a.show) { cur.tl.setInteractive(false); cur.tl.animateSolution([{ clear: true }, { cells: task.data.cells }]); } },
    resultText: resultText('wieviele')
  };

  /* 3  Welche Fläche ist größer? (AB II) – auslegen statt schätzen */
  const groesser = {
    generate(level, lp, rng) {
      for (;;) {
        const a = rng.int(5, 10), b = a + (lp === 'F' ? rng.pick([-3, -2, 2, 3]) : rng.pick([-2, -1, -1, 0, 1, 1, 2]));
        if (b < 4 || b > 11) continue;
        const A = poly(a, rng, rng.pick([3, 5]), rng.pick([3, 4])), B = poly(b, rng, rng.pick([3, 5]), rng.pick([3, 4])), v = { a, b }, sol = a > b ? 'A' : b > a ? 'B' : 'gleich';
        return { key: 'gr' + A.join('') + '|' + B.join(''), prompt: T('gr.p'), data: { A, B, vars: v }, answerType: 'choice', solution: sol, choices: ['A', 'B', 'gleich'].map(x => ({ value: x, label: T('gr.' + x) })), hints: [hint(1, 'gr.h1', v, {}), hint(2, 'gr.h2', v, { grid: true })], meta: { ab: 'II', competence: 'flaeche' } };
      }
    },
    check(task, ans) { return res(ans === task.solution); },
    brief: ans => T('gr.' + ans),
    solve: task => task.solution,
    label: task => 'Flächen vergleichen: A ' + task.data.vars.a + ', B ' + task.data.vars.b + ' Quadrate',
    praise: task => T('gr.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx); cur.grid = false;
      const row = h('div', { class: 'f5-pair' }), btn = h('button', { type: 'button', class: 'btn f5-show', 'aria-pressed': 'false', text: T('gr.show'), onclick: () => { cur.grid = !cur.grid; cur.draw(); } });
      cur.draw = () => { row.replaceChildren(...['A', 'B'].map(k => { const fig = h('div', { class: 'f5-fig', role: 'img', 'aria-label': T('gr.' + k) }); fig.innerHTML = TL.mini(d[k], { s: 34, grid: cur.grid, color: k === 'A' ? '#f6c453' : '#8fb8ee' }); return h('div', { class: 'f5-figbox' }, h('b', { text: T('gr.' + k) }), fig); })); btn.setAttribute('aria-pressed', String(cur.grid)); LA.app.grid = cur.grid; };
      cur.wrap.append(row, btn); cur.draw();
    },
    applyHint(hi) { if ((hi.action || {}).grid) { cur.grid = true; cur.draw(); } },
    resultText: resultText('groesser')
  };

  /* 4  Quadrate in der Figur zählen (K3-20, AB II) */
  const countSquares = cells => { const set = new Set(cells.map(c => c[0] + ',' + c[1])), s = size(cells), out = []; for (let k = 1; k <= Math.min(s.w, s.h); k++) { let n = 0; for (let y = 0; y + k <= s.h; y++) for (let x = 0; x + k <= s.w; x++) { let all = true; for (let j = 0; j < k && all; j++) for (let i = 0; i < k; i++) if (!set.has((x + i) + ',' + (y + j))) { all = false; break; } if (all) n++; } out.push(n); } return out; };
  const quadrate = {
    generate(level, lp, rng) {
      for (;;) {
        const [w, hh] = rng.pick(level === 2 ? (lp === 'F' ? [[2, 2], [3, 2]] : [[2, 2], [3, 2], [2, 3], [3, 3]]) : (lp === 'F' ? [[3, 3], [4, 2]] : [[3, 3], [4, 2], [4, 3], [3, 4], [4, 4]])), cut = lp !== 'F' && w * hh > 4 && rng.chance(lp === 'S' ? 0.3 : 0.5) ? rng.pick([[0, 0], [w - 1, 0], [0, hh - 1], [w - 1, hh - 1]]) : null;
        const cells = []; for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (!cut || cut[0] !== x || cut[1] !== y) cells.push([x, y]);
        const counts = countSquares(cells), n = counts.reduce((a, b) => a + b, 0); if (n === cells.length) continue;
        const v = { n, list: counts.map((k, i) => (k ? T('qu.size', { k, s: i + 1 }) : '')).filter(Boolean).join(', ') };
        return { key: 'qu' + w + hh + (cut ? cut.join('') : ''), prompt: T('qu.p'), data: { w, h: hh, cells, counts, vars: v }, answerType: 'number', solution: n, maxLen: 2, hints: [hint(1, 'qu.h1', v, {}), hint(2, 'qu.h2', v, {})], meta: { ab: 'II', competence: 'zaehlen' } };
      }
    },
    check(task, ans) { const a = Number(ans), d = task.data; return a === task.solution ? res(true) : res(false, a === d.cells.length ? 'NUR_EINZELNE' : undefined); },
    solve: task => task.solution,
    label: task => 'Quadrate zählen in ' + task.data.w + ' mal ' + task.data.h + (task.data.cells.length < task.data.w * task.data.h ? ' ohne Ecke' : '') + ': ' + task.solution,
    praise: task => T('qu.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.wrap.classList.add('f5-small'); tiles({ w: d.w, h: d.h, target: TL.cellMask(d.cells), grid: true, interactive: false }); },
    resultText: resultText('quadrate')
  };

  /* 5  Tangram-Figuren (AB II): Umrisse als Vielecke; Lösung findet der Löser */
  const FIG = { quadrat: ['Quadrat', [[0, 0], [4, 0], [4, 4], [0, 4]]], dreieck: ['Dreieck', [[0, 0], [8, 0], [4, 4]]], trapez: ['Trapez', [[0, 0], [6, 0], [2, 4], [0, 4]]], trapez2: ['Trapez mit Spitze', [[0, 4], [4, 0], [6, 0], [6, 4]]], rechteck: ['Rechteck', [[0, 2], [2, 0], [6, 4], [4, 6]]], parallelogramm: ['Parallelogramm', [[0, 0], [4, 0], [8, 4], [4, 4]]], boot: ['Boot', [[0, 2], [2, 2], [4, 0], [6, 2], [8, 2], [6, 4], [2, 4]]] };
  const tangram = Object.assign({}, layMode, {
    generate(level, lp, rng) {
      const name = rng.pick(level === 2 ? ['quadrat', 'dreieck', 'trapez', 'trapez2'] : Object.keys(FIG)), rot = lp === 'F' ? 0 : rng.int(0, 3), pre = lp === 'F' ? 4 : lp === 'S' && level === 2 ? 2 : 0;
      let qs = TL.raster(FIG[name][1]); for (let i = 0; i < rot; i++) qs = qs.map(q => [-q[1] - 1, q[0], (q[2] + 1) % 4]);
      const mx = Math.min(...qs.map(q => q[0])), my = Math.min(...qs.map(q => q[1])); qs = qs.map(q => [q[0] - mx + 1, q[1] - my, q[2]]);
      const w = Math.max(...qs.map(q => q[0])) + 2, hh = Math.max(...qs.map(q => q[1])) + 2, target = qs.map(q => TL.key(q[0], q[1], q[2])).sort((a, b) => a - b), sol = TL.solve(target, TL.TANGRAM);
      return { key: 'tg' + name + rot + ':' + pre, prompt: T('tg.p'), data: { name, rot, pre, w, h: hh, target, sol, vars: {} }, answerType: 'component', solution: { mask: target }, hints: [hint(1, 'tg.h1', {}, { hl: true }), hint(2, 'tg.h2', {}, { show: true })], meta: { ab: 'II', competence: 'auslegen' } };
    },
    label: task => 'Tangram: ' + FIG[task.data.name][0] + (task.data.pre ? ' (' + task.data.pre + ' Teile liegen schon)' : ''),
    praise: () => T('tg.ok'),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); tiles({ w: d.w, h: d.h, target: d.target, grid: false, pieces: pieceOpts(d), flip: true, trayCols: 14 }); },
    resultText: resultText('tangram')
  });

  /* 6  Pentomino-Schachteln (AB III): Teile zufällig gewählt, Lösbarkeit prüft der Löser */
  const pentomino = Object.assign({}, layMode, {
    generate(level, lp, rng) {
      const w = 5, hh = lp === 'F' ? 3 : lp === 'S' ? rng.pick([3, 3, 4]) : rng.pick([3, 4, 4]), box = []; for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) box.push([x, y]);
      const target = TL.cellMask(box);
      for (;;) {
        const types = rng.shuffle(TL.PENTOMINOS).slice(0, hh).sort(), sol = TL.solve(target, types, { limit: 20000 });
        if (!sol) continue;
        const pre = lp === 'F' ? 1 : 0;
        return { key: 'pe' + hh + types.join(''), prompt: T('pe.p'), data: { w, h: hh, types, pre, target, sol, vars: {} }, answerType: 'component', solution: { mask: target }, hints: [hint(1, 'pe.h1', {}, { hl: true }), hint(2, 'pe.h2', {}, { show: true })], meta: { ab: 'III', competence: 'auslegen' } };
      }
    },
    label: task => 'Pentomino-Schachtel ' + task.data.h + ' mal 5 mit ' + task.data.types.map(t => t[1]).join(', '),
    praise: () => T('pe.ok'),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); tiles({ w: d.w, h: d.h, target: d.target, grid: true, pieces: pieceOpts(d), flip: true, trayCols: 13 }); },
    resultText: resultText('pentomino')
  });

  /* 7  Lege-Duell (zu zweit): abwechselnd Pentominos auf ein 8×8-Feld; wer kein Teil mehr legen kann, verliert */
  function duell(box, ctx) {
    box.classList.add('f5-free');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), host = h('div', { class: 'f5-host' }), picks = h('div', { class: 'f5-picks', role: 'group' }), put = h('button', { type: 'button', class: 'btn btn-primary f5-put', text: T('du.put') }), fresh = h('button', { type: 'button', class: 'btn f5-new', text: T('du.new') });
    box.append(h('div', { class: 'f5-left' }, host), h('div', { class: 'f5-right' }, say, picks, put, fresh));
    let tl = null, st;
    const who = i => T(i ? 'du.k2' : 'du.k1');
    const pub = () => { LA.app.duell = { turn: st.turn, used: st.used.slice(), over: st.over, winner: st.winner, cur: st.cur }; };
    const draw = () => {
      picks.replaceChildren(...TL.PENTOMINOS.map(t => { const b = h('button', { type: 'button', class: 'btn f5-pick' + (st.cur === t ? ' is-sel' : ''), 'aria-label': T('du.piece', { t: t[1] }), 'aria-pressed': String(st.cur === t), 'data-t': t }); b.innerHTML = TL.mini(TL.shape(t, 0, false).q.filter(q => q[2] === 0).map(q => [q[0], q[1]]), { s: 9, color: TL.color(t) }); b.disabled = st.over || st.used.includes(t); b.onclick = () => choose(t); return b; }));
      put.disabled = st.over || !st.cur; pub();
    };
    const fixedPieces = () => tl.getState().pieces.filter(p => p.fixed);
    const choose = t => { st.cur = t; tl.setState({ pieces: fixedPieces().concat([{ type: t }]), sel: fixedPieces().length }); draw(); };
    put.onclick = () => {
      const ps = tl.getState().pieces, p = ps[ps.length - 1];
      if (!st.cur || !p || p.fixed || p.x == null) { say.textContent = T('du.notyet'); return; }
      p.fixed = true; st.used.push(st.cur); st.cur = null; st.turn = 1 - st.turn; tl.setState({ pieces: ps, sel: -1 });
      const rest = TL.PENTOMINOS.filter(t => !st.used.includes(t)), taken = ps.reduce((a, q) => a.concat(TL.keys(q)), []);
      if (!rest.length || !TL.canPlace(8, 8, taken, rest)) { st.over = true; st.winner = 1 - st.turn; tl.setInteractive(false); say.textContent = T('du.over', { l: who(st.turn), w: who(st.winner) }); LA.feedback.tone(); }
      else say.textContent = T('du.turn', { k: who(st.turn) });
      draw();
    };
    const start = () => { if (tl) tl.destroy(); st = { turn: 0, used: [], over: false, winner: null, cur: null }; tl = new TL(host, { w: 8, h: 8, grid: true, pieces: [], flip: true, minRows: 14 }); say.textContent = T('du.turn', { k: who(0) }); draw(); };
    fresh.onclick = start;
    if (ctx.onLeave) ctx.onLeave(() => tl && tl.destroy());
    start();
  }

  /* 8  Flächen-Fuchs (AB III) */
  const FO = ['gross', 'klein', 'begruende', 'alle', 'umfang'];
  const minPer = n => 2 * Math.ceil(2 * Math.sqrt(n));
  const snake = n => { const out = []; for (let row = 0; out.length < n; row++) { if (row % 2) out.push([row % 4 === 1 ? 6 : 0, row]); else for (let i = 0; i < 7 && out.length < n; i++) out.push([row % 4 === 0 ? i : 6 - i, row]); } return out.slice(0, n); };
  const block = n => { const w = Math.ceil(Math.sqrt(n)), out = []; for (let i = 0; i < n; i++) out.push([1 + i % w, 1 + Math.floor(i / w)]); return out; };
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'gross' || kind === 'klein') { const n = rng.pick([6, 8, 9, 10, 12]), p = kind === 'gross' ? 2 * n + 2 : minPer(n), ex = kind === 'gross' ? snake(n) : block(n), v = { n, p }; return { key: kind + n, kind, prompt: T('fo.' + kind + '.p', v), data: { n, p, ex, vars: v }, answerType: 'component', solution: { cells: ex }, hints: [hint(1, 'fo.' + kind + '.h1', v, {}), hint(2, 'fo.' + kind + '.h2', v, { show: true })], meta }; }
      if (kind === 'begruende') {
        for (;;) {
          const n = rng.int(4, 8), A = poly(n, rng, 4, 3), B = poly(n, rng, rng.pick([3, 6]), rng.pick([2, 3])), p1 = TL.perimeter(A), p2 = TL.perimeter(B);
          if (p1 === p2) continue;
          const v = { name: rng.pick(NAMES), n, p1, p2 }, order = rng.shuffle(['a', 'b', 'c']);
          return { key: 'begruende' + A.join('') + '|' + B.join('') + order[0], kind, prompt: T('fo.begruende.p'), data: { A, B, story: T('fo.begruende.s', v), vars: v }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T('fo.begruende.' + o, v) })), hints: [hint(1, 'fo.begruende.h1', v, {}), hint(2, 'fo.begruende.h2', v, {})], meta };
        }
      }
      if (kind === 'alle') {
        for (;;) {
          const figs = [], seen = new Set(); while (figs.length < 6) { const f = poly(rng.int(4, 6), rng, 4, 3), k = f.join(';'); if (!seen.has(k)) { seen.add(k); figs.push(f); } }
          const crit = rng.pick(['umfang', 'flaeche']), val = f => (crit === 'umfang' ? TL.perimeter(f) : f.length), value = val(rng.pick(figs)), sol = figs.map((f, i) => (val(f) === value ? i : -1)).filter(i => i >= 0);
          if (sol.length < 2 || sol.length > 4) continue;
          const v = { v: value, list: sol.map(i => ABC[i]).join(', ') };
          return { key: 'alle' + crit + value + figs.map(f => f.length).join(''), kind, prompt: T('fo.alle.p.' + crit, v), data: { figs, crit, value, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.alle.h1.' + crit, v, {}), hint(2, 'fo.alle.h2', v, { show: true })], meta };
        }
      }
      for (;;) { const n = rng.int(5, 9), cells = poly(n, rng, 5, 4), p = TL.perimeter(cells); if (p === n) continue; const v = { n, p }; return { key: 'umfang' + cells.join(''), kind: 'umfang', prompt: T('fo.umfang.p'), data: { cells, n, p, vars: v }, answerType: 'number', solution: p, maxLen: 2, hints: [hint(1, 'fo.umfang.h1', v, {}), hint(2, 'fo.umfang.h2', v, {})], meta }; }
    },
    check(task, ans) {
      const k = task.kind, d = task.data;
      if (k === 'gross' || k === 'klein') return res(ans.cells.length === d.n && TL.connected(ans.cells) && TL.perimeter(ans.cells) === d.p);
      if (k === 'begruende') return ans === 'a' ? res(true) : res(false, ans === 'b' ? 'UMFANG_FLAECHE' : undefined);
      if (k === 'alle') return res(same(ans, task.solution));
      const a = Number(ans); return a === d.p ? res(true) : res(false, a === d.n ? 'UMFANG_FLAECHE' : undefined);
    },
    brief: (ans, task) => (task.kind === 'alle' ? (ans.length ? ans.map(i => ABC[i]).join(', ') : 'nichts gewählt') : ans && ans.cells ? ans.cells.length + ' Quadrate, Umfang ' + TL.perimeter(ans.cells) + (TL.connected(ans.cells) ? '' : ', nicht zusammenhängend') : String(ans)),
    solve: task => (task.kind === 'alle' ? task.solution.slice() : task.kind === 'gross' || task.kind === 'klein' ? { cells: task.data.ex.map(c => c.slice()) } : task.solution),
    label: task => { const d = task.data; return { gross: 'Größter Umfang mit ' + d.n + ' Quadraten', klein: 'Kleinster Umfang mit ' + d.n + ' Quadraten', begruende: 'Begründe: gleiche Fläche, gleicher Umfang?', alle: 'Finde alle Figuren mit ' + (d.crit === 'umfang' ? 'Umfang ' : 'Fläche ') + d.value, umfang: 'Umfang einer Figur aus ' + d.n + ' Quadraten' }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'gross' || k === 'klein') {
        const count = h('p', { class: 'f5-count', 'aria-live': 'polite' }), t = tiles({ w: 7, h: 6, grid: true, paint: d.n }), upd = () => { const v = t.getValue(); count.textContent = T('fo.count', { a: v.cells.length, p: v.perimeter }); };
        t.on('change', upd); cur.wrap.append(count, h('p', { class: 'f5-rule', text: T('fo.rule') })); upd();
      } else if (k === 'begruende') { const row = h('div', { class: 'f5-pair' }, ['A', 'B'].map(x => { const fig = h('div', { class: 'f5-fig' }); fig.innerHTML = TL.mini(d[x], { s: 30, color: x === 'A' ? '#f6c453' : '#8fb8ee' }); return h('div', { class: 'f5-figbox' }, h('b', { text: T('gr.' + x) }), fig); })); cur.wrap.append(row); story(d.story); }
      else if (k === 'alle') {
        cur.sel = [];
        const btns = d.figs.map((f, i) => { const b = h('button', { type: 'button', class: 'btn f5-card', 'aria-pressed': 'false', 'aria-label': 'Figur ' + ABC[i], onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(y => y !== i) : cur.sel.concat(i).sort((p, q) => p - q); cur.draw(); } }); b.innerHTML = '<b>' + ABC[i] + '</b>' + TL.mini(f, { s: 24 }); return b; });
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(h('div', { class: 'f5-cards', role: 'group' }, btns));
      } else { cur.wrap.classList.add('f5-small'); const s = size(d.cells); tiles({ w: s.w, h: s.h, target: TL.cellMask(d.cells), grid: true, interactive: false }); }
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => (task.kind === 'alle' ? cur.sel.slice() : { cells: cur.tl.getValue().cells })),
    applyHint(hi, task) { if (!(hi.action || {}).show) return; if (task.kind === 'alle') { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } else if (cur.tl) { cur.locked = true; cur.tl.setInteractive(false); cur.tl.animateSolution([{ clear: true }, { cells: task.data.ex }]); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     9  Formen (W-F5, Stufe 0, Kl. 1): Kreis, Dreieck, Viereck sortieren · Ecken zählen · Muster fortsetzen
     ===================================================================================================== */
  const FK = ['kreis', 'dreieck', 'viereck'], ECKEN = { kreis: 0, dreieck: 3, viereck: 4 };
  const FV = {
    dreieck: [[[50, 12], [90, 84], [10, 84]], [[16, 14], [16, 86], [86, 86]], [[8, 74], [92, 74], [62, 24]], [[36, 8], [80, 90], [18, 78]]],
    viereck: [[[16, 16], [84, 16], [84, 84], [16, 84]], [[6, 30], [94, 30], [94, 70], [6, 70]], [[50, 6], [92, 50], [50, 94], [8, 50]], [[26, 24], [74, 24], [94, 78], [6, 78]]]
  };
  const FCOL = ['#e0453a', '#3d7fd8', '#43a35a', '#f2b632', '#8e62c4'];
  /** Form: { k Art, v Variante, r Drehung in Grad, c Farbe, s Größe 0.6–1 } */
  const fRand = (rng, k) => ({ k, v: k === 'kreis' ? 0 : rng.int(0, 3), r: k === 'kreis' ? 0 : rng.pick([0, 0, 90, 180, 270, 30]), c: rng.int(0, FCOL.length - 1), s: rng.pick([0.62, 0.8, 1]) });
  const fKey = f => f.k[0] + f.v + f.r + f.c + Math.round(f.s * 10);
  function formSvg(f) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), el = document.createElementNS(NS, f.k === 'kreis' ? 'circle' : 'polygon');
    svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('class', 'f5-form'); svg.setAttribute('aria-hidden', 'true');
    const tr = 'translate(50 50) scale(' + f.s + ') rotate(' + f.r + ') translate(-50 -50)';
    if (f.k === 'kreis') { el.setAttribute('cx', 50); el.setAttribute('cy', 50); el.setAttribute('r', 40); } else el.setAttribute('points', FV[f.k][f.v].map(q => q.join(',')).join(' '));
    el.setAttribute('transform', tr); el.setAttribute('fill', FCOL[f.c]); el.setAttribute('stroke', '#22262a'); el.setAttribute('stroke-width', 3 / f.s); el.setAttribute('stroke-linejoin', 'round');
    svg.append(el); return svg;
  }
  const MUSTER = { AB: [0, 1], ABC: [0, 1, 2], AAB: [0, 0, 1], ABB: [0, 1, 1] };
  const formen = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['finde', 'ecken', 'muster']), meta = { ab: 'I', competence: 'formen' };
      if (kind === 'ecken') {
        const k = rng.pick(FK), f = fRand(rng, k), v = { n: ECKEN[k], art: T('fo0.art.' + k) };
        return { key: 'fe' + fKey(f), kind, prompt: T('fo0.p.ecken'), data: { forms: [f], k, vars: v }, answerType: 'number', solution: ECKEN[k], maxLen: 1,
          hints: [hint(1, 'fo0.h1.ecken', v, {}), hint(2, 'fo0.h2.ecken.' + k, v, {})], meta };
      }
      if (kind === 'muster') {
        const typ = rng.pick(Object.keys(MUSTER)), ks = rng.shuffle(FK.slice()), cs = rng.shuffle([0, 1, 2, 3, 4]), unit = MUSTER[typ].map(i => ({ k: ks[i], v: 0, r: 0, c: cs[i], s: 0.8 })), row = [];
        while (row.length < 6) row.push(unit[row.length % unit.length]);
        const next = unit[6 % unit.length], others = FK.filter(k => k !== next.k).map(k => { const u = unit.find(x => x.k === k); return u || { k, v: 0, r: 0, c: cs[3], s: 0.8 }; });
        const opts = { a: next, b: others[0], c: others[1] }, order = rng.shuffle(['a', 'b', 'c']), v = { art: T('fo0.art.' + next.k) };
        return { key: 'fm' + typ + ks.join('') + cs.slice(0, 3).join('') + order.join(''), kind, prompt: T('fo0.p.muster'), data: { forms: row, opts, order, k: next.k, typ, vars: v }, answerType: 'component', solution: 'a',
          hints: [hint(1, 'fo0.h1.muster', v, {}), hint(2, 'fo0.h2.muster', v, { show: true })], meta };
      }
      const k = rng.pick(FK), n = lp === 'F' ? 6 : 8, hit = rng.int(2, lp === 'F' ? 3 : 4), forms = [];
      for (let i = 0; i < hit; i++) forms.push(fRand(rng, k));
      while (forms.length < n) forms.push(fRand(rng, rng.pick(FK.filter(x => x !== k))));
      const order = rng.shuffle(forms), sol = order.map((f, i) => (f.k === k ? i : -1)).filter(i => i >= 0), v = { art: T('fo0.arten.' + k), n: sol.length };
      return { key: 'ff' + k + order.map(fKey).join(''), kind, prompt: T('fo0.p.finde.' + k), data: { forms: order, k, vars: v }, answerType: 'component', solution: sol,
        hints: [hint(1, 'fo0.h1.' + k, v, {}), hint(2, 'fo0.h2.finde', v, { show: true })], meta };
    },
    check(task, ans) {
      if (task.kind === 'ecken') return res(Number(ans) === task.solution);
      if (task.kind === 'muster') return res(ans === 'a');
      const a = (ans || []).slice().sort((x, y) => x - y);
      return res(same(a, task.solution));
    },
    brief: (ans, task) => (task.kind === 'ecken' ? ans + ' Ecken' : task.kind === 'muster' ? (ans == null ? 'nichts gewählt' : T('fo0.name.' + task.data.opts[ans].k)) : (ans || []).length + ' Formen gewählt'),
    solve: task => task.solution,
    label: task => ({ finde: 'Finde alle: ', ecken: 'Ecken zählen: ', muster: 'Muster fortsetzen: ' }[task.kind]) + T('fo0.name.' + task.data.k),
    praise: task => T('fo0.ok.' + task.kind, task.data.vars),
    variant: (task, rng, lp) => formen.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      if (task.kind === 'ecken') { cur.wrap.append(h('div', { class: 'f5-formbig' }, formSvg(d.forms[0]))); return; }
      if (task.kind === 'muster') {
        cur.wrap.append(h('div', { class: 'f5-row', role: 'img', 'aria-label': T('fo0.reihe') }, d.forms.map(f => h('span', { class: 'f5-cell' }, formSvg(f))), h('span', { class: 'f5-cell f5-q', text: '?' })));
        cur.pick = null;
        const btns = d.order.map((o, i) => h('button', { type: 'button', class: 'btn f5-pick', 'aria-pressed': 'false', 'aria-label': T('fo0.name.' + d.opts[o].k), onclick: () => { if (cur.locked) return; cur.pick = i; cur.draw(); } }, formSvg(d.opts[o])));
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.pick === i)); b.classList.toggle('is-sel', cur.pick === i); });
        cur.wrap.append(h('div', { class: 'f5-picks', role: 'group' }, btns));
        return;
      }
      cur.sel = [];
      const btns = d.forms.map((f, i) => h('button', { type: 'button', class: 'btn f5-pick', 'aria-pressed': 'false', 'aria-label': T('fo0.card', { i: i + 1 }), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i); cur.draw(); } }, formSvg(f)));
      cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
      cur.wrap.append(h('div', { class: 'f5-picks f5-many', role: 'group' }, btns));
    },
    input(entry, task, submit) {
      if (task.kind === 'ecken') return undefined;
      return doneInput(entry, submit, () => (task.kind === 'muster' ? (cur.pick == null ? null : task.data.order[cur.pick]) : cur.sel.slice().sort((x, y) => x - y)));
    },
    applyHint(hi, task) {
      if (!(hi.action || {}).show) return;
      cur.locked = true;
      if (task.kind === 'muster') cur.pick = task.data.order.indexOf('a'); else cur.sel = task.solution.slice();
      cur.draw();
    },
    resultText: resultText('formen')
  };

  /* =====================================================================================================
     Erweiterung 1.1 (W-F5): Parkettierung · Parallelogramm zerschneiden und zum Rechteck legen
     ===================================================================================================== */
  const NSV = 'http://www.w3.org/2000/svg';
  const P2 = pts => pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  const reg = (n, r, rot) => Array.from({ length: n }, (_, i) => { const a = (rot || 0) + i * 2 * Math.PI / n; return [r * Math.cos(a), r * Math.sin(a)]; });
  const mv = (pts, dx, dy) => pts.map(p => [p[0] + dx, p[1] + dy]);
  /** Formen für das Parkett: tiles = ob sie die Ebene lückenlos füllen; Winkel an einer Ecke (für die Begründung) */
  const PARK = {
    quadrat: { tiles: true, winkel: '4 · 90°' }, rechteck: { tiles: true, winkel: '4 · 90°' }, dreieck: { tiles: true, winkel: '6 · 60°' },
    sechseck: { tiles: true, winkel: '3 · 120°' }, parallelogramm: { tiles: true, winkel: '2 spitze + 2 stumpfe Winkel' }, trapez: { tiles: true, winkel: '2 spitze + 2 stumpfe Winkel' },
    fuenfeck: { tiles: false, winkel: '108°' }, achteck: { tiles: false, winkel: '135°' }, kreis: { tiles: false, winkel: 'keine Ecken' }
  };
  /** Ausschnitt einer Parkettierung (bzw. eines Versuchs mit Lücken) als SVG-Polygone im Rahmen W × H */
  function parkett(kind, W, H) {
    const out = [], gaps = [], u = 34;
    const fill = (shape, vx, vy, extra) => { for (let j = -2; j < H / vy[1] + 3; j++) for (let i = -3; i < W / vx[0] + 3; i++) { const dx = i * vx[0] + j * vy[0], dy = i * vx[1] + j * vy[1]; out.push(mv(shape, dx, dy)); if (extra) out.push(mv(extra, dx, dy)); } };
    if (kind === 'quadrat') fill([[0, 0], [u, 0], [u, u], [0, u]], [u, 0], [0, u]);
    else if (kind === 'rechteck') fill([[0, 0], [2 * u, 0], [2 * u, u], [0, u]], [2 * u, 0], [u, u]);
    else if (kind === 'parallelogramm') fill([[0, 0], [1.6 * u, 0], [2.3 * u, u], [0.7 * u, u]], [1.6 * u, 0], [0.7 * u, u]);
    else if (kind === 'dreieck') { const hh = u * Math.sqrt(3) / 2; fill([[0, 0], [u, 0], [u / 2, hh]], [u, 0], [u / 2, hh], [[u, 0], [u / 2, hh], [1.5 * u, hh]]); }
    else if (kind === 'trapez') { const hh = u * Math.sqrt(3) / 2; fill([[0, 0], [2 * u, 0], [1.5 * u, hh], [u / 2, hh]], [3 * u, 0], [1.5 * u, hh], [[2 * u, 0], [3 * u, 0], [3.5 * u, hh], [1.5 * u, hh]]); }
    else if (kind === 'sechseck') { const r = u * 0.62, w = Math.sqrt(3) * r; fill(reg(6, r, Math.PI / 6), [w, 0], [w / 2, 1.5 * r]); }
    else if (kind === 'kreis') { const r = u * 0.5; for (let j = 0; j < H / u + 1; j++) for (let i = 0; i < W / u + 1; i++) { out.push({ c: [i * u + r, j * u + r, r] }); gaps.push([[i * u + u, j * u + u - r * 0.35], [i * u + u + r * 0.35, j * u + u], [i * u + u, j * u + u + r * 0.35], [i * u + u - r * 0.35, j * u + u]]); } }
    else if (kind === 'achteck') { const s = u * 0.6, a = s / Math.SQRT2, w = s + 2 * a; for (let j = 0; j < H / w + 1; j++) for (let i = 0; i < W / w + 1; i++) { const x = i * w, y = j * w; out.push([[x + a, y], [x + a + s, y], [x + w, y + a], [x + w, y + a + s], [x + a + s, y + w], [x + a, y + w], [x, y + a + s], [x, y + a]]); gaps.push([[x + w, y + a + s], [x + w + a, y + w], [x + w, y + w + a], [x + w - a, y + w]]); } }
    else if (kind === 'fuenfeck') { const r = u * 0.62, pts = reg(5, r, -Math.PI / 2); for (let j = 0; j < H / (1.7 * r) + 1; j++) for (let i = 0; i < W / (1.9 * r) + 1; i++) out.push(mv(pts, i * 1.9 * r + r + (j % 2) * 0.95 * r, j * 1.7 * r + r)); }
    return { out, gaps };
  }
  function parkettSvg(kind, W, H, cls) {
    const svg = document.createElementNS(NSV, 'svg'), { out, gaps } = parkett(kind, W, H), cols = ['#f2b632', '#3d7fd8', '#43a35a', '#e0453a'];
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('class', 'f5-park ' + (cls || '')); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', T('pk.bild'));
    svg.innerHTML = out.map((p, i) => (p.c ? `<circle cx="${p.c[0]}" cy="${p.c[1]}" r="${p.c[2]}" fill="${cols[i % 2]}" class="f5-pk"/>` : `<polygon points="${P2(p)}" fill="${cols[(i + Math.floor(i / 7)) % 3]}" class="f5-pk"/>`)).join('') + gaps.map(g => `<polygon points="${P2(g)}" class="f5-gap"/>`).join('');
    return svg;
  }
  /** eine einzelne Form groß zeigen */
  function shapeSvg(kind) {
    const { out } = parkett(kind, 400, 400), svg = document.createElementNS(NSV, 'svg'), p = out.find(q => q.c || q.every(v => v[0] > 60 && v[1] > 60)) || out[0];
    const pts = p.c ? null : p, xs = pts ? pts.map(v => v[0]) : [p.c[0] - p.c[2], p.c[0] + p.c[2]], ys = pts ? pts.map(v => v[1]) : [p.c[1] - p.c[2], p.c[1] + p.c[2]];
    const x0 = Math.min(...xs) - 4, y0 = Math.min(...ys) - 4, w = Math.max(...xs) - x0 + 4, hh = Math.max(...ys) - y0 + 4;
    svg.setAttribute('viewBox', `${x0} ${y0} ${w} ${hh}`); svg.setAttribute('width', w * 3.4); svg.setAttribute('height', hh * 3.4); svg.setAttribute('class', 'f5-shape'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', T('pk.form.' + kind));
    svg.innerHTML = p.c ? `<circle cx="${p.c[0]}" cy="${p.c[1]}" r="${p.c[2]}" class="f5-pk1"/>` : `<polygon points="${P2(pts)}" class="f5-pk1"/>`;
    return svg;
  }
  const PK = Object.keys(PARK);
  const parkettMode = {
    generate(level, lp, rng) {
      const pool = lp === 'F' ? ['quadrat', 'rechteck', 'dreieck', 'sechseck', 'kreis', 'fuenfeck', 'achteck'] : PK, kind = rng.pick(pool), sol = PARK[kind].tiles ? 'ja' : 'nein', v = { f: T('pk.form.' + kind), w: PARK[kind].winkel };
      return { key: 'pk' + kind, kind: sol, prompt: T('pk.p', v), data: { form: kind, vars: v }, answerType: 'choice', solution: sol,
        choices: [{ value: 'ja', label: T('pk.ja') }, { value: 'nein', label: T('pk.nein') }], hints: [hint(1, 'pk.h1', v, {}), hint(2, 'pk.h2.' + sol, v, { show: true })], meta: { ab: 'II', competence: 'parkett' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, 'PARKETT')),
    solve: task => task.solution,
    label: task => 'Parkett mit ' + task.data.form + ': ' + task.solution,
    praise: task => T('pk.ok.' + task.solution, task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'f5-figbox' }, shapeSvg(task.data.form))); },
    applyHint(hi, task) { if ((hi.action || {}).show) cur.wrap.append(parkettSvg(task.data.form, 300, 180)); },
    afterOk(task) { if (!cur.wrap.querySelector('.f5-park')) cur.wrap.append(parkettSvg(task.data.form, 300, 180)); },
    resultText: resultText('parkett')
  };

  /** Parallelogramm zerschneiden: wo schneiden, damit ein Rechteck entsteht? · Fläche = Grundseite · Höhe */
  const ZS = ['hoehe', 'diagonale', 'mitte'];
  const zerschneiden = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['schnitt', 'flaeche']);
      let b, hh; do { b = rng.int(3, 6); hh = rng.int(2, 4); } while (b * hh === 2 * (b + hh));          // Fläche ≠ Umfang (eindeutige Diagnose)
      const sh = rng.int(1, Math.min(3, b - 1)), v = { b, h: hh, a: b * hh, s: sh };
      if (kind === 'schnitt') {
        const order = rng.shuffle(ZS.slice());
        return { key: 'zs' + b + hh + sh + order.join(''), kind, prompt: T('zs.p.schnitt'), data: { b, h: hh, sh, order, vars: v }, answerType: 'choice', solution: 'hoehe',
          choices: order.map((x, i) => ({ value: x, label: T('zs.linie', { n: i + 1 }) })), hints: [hint(1, 'zs.h1.schnitt', v, {}), hint(2, 'zs.h2.schnitt', v, { move: true })], meta: { ab: 'II', competence: 'zerlegen' } };
      }
      return { key: 'zf' + b + hh + sh, kind, prompt: T('zs.p.flaeche', v), data: { b, h: hh, sh, order: ['hoehe'], vars: v }, answerType: 'number', solution: b * hh, maxLen: 2,
        hints: [hint(1, 'zs.h1.flaeche', v, {}), hint(2, 'zs.h2.flaeche', v, { move: true })], meta: { ab: 'II', competence: 'zerlegen' } };
    },
    check(task, ans) {
      if (task.kind === 'schnitt') return ans === 'hoehe' ? res(true) : res(false, 'SCHNITT_FALSCH');
      const n = Number(ans), d = task.data, side = Math.hypot(d.sh, d.h);
      if (n === task.solution) return res(true);
      if (n === (d.b + d.h) * 2 || Math.abs(n - 2 * (d.b + side)) < 0.5) return res(false, 'UMFANG_FLAECHE');
      if (Math.abs(n - d.b * side) < 0.6 && n !== task.solution) return res(false, 'SCHNITT_FALSCH');
      return res(false);
    },
    solve: task => task.solution,
    label: task => 'Parallelogramm ' + task.data.b + ' × ' + task.data.h + ' (' + task.kind + ')',
    praise: task => T('zs.ok.' + task.kind, task.data.vars),
    variant: (task, rng, lp) => zerschneiden.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, u = 44, W = (d.b + d.sh + 1) * u, H = (d.h + 1) * u, svg = document.createElementNS(NSV, 'svg');
      mount(stage, ctx);
      svg.setAttribute('viewBox', `${-u / 2} ${-u / 2} ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('class', 'f5-zs'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', T('zs.aria', d.vars));
      let s = '';
      for (let x = 0; x <= d.b + d.sh; x++) s += `<line class="f5-zg" x1="${x * u}" y1="0" x2="${x * u}" y2="${d.h * u}"/>`;
      for (let y = 0; y <= d.h; y++) s += `<line class="f5-zg" x1="0" y1="${y * u}" x2="${(d.b + d.sh) * u}" y2="${y * u}"/>`;
      // Parallelogramm: unten links (0, h), unten rechts (b, h), oben rechts (b + sh, 0), oben links (sh, 0); abgeschnittenes Dreieck links
      s += `<polygon class="f5-zp" points="${P2([[d.sh * u, 0], [(d.b + d.sh) * u, 0], [d.b * u, d.h * u], [d.sh * u, d.h * u]])}"/>`;
      // beim Schneiden-Raten verrät die Farbe nichts: das Dreieck sieht zunächst aus wie der Rest
      s += `<polygon class="f5-zt${task.kind === 'schnitt' ? ' is-same' : ''}" points="${P2([[0, d.h * u], [d.sh * u, 0], [d.sh * u, d.h * u]])}"/>`;
      if (task.kind === 'schnitt') {
        s = s.replace('class="f5-zp"', 'class="f5-zp is-plain"') + `<polygon class="f5-zo" points="${P2([[0, d.h * u], [d.b * u, d.h * u], [(d.b + d.sh) * u, 0], [d.sh * u, 0]])}"/>`;      // nur der äußere Rand
        const L = { hoehe: [[d.sh * u, 0], [d.sh * u, d.h * u]], diagonale: [[d.sh * u, 0], [d.b * u, d.h * u]], mitte: [[d.sh * u / 2, d.h * u / 2], [(d.b + d.sh / 2) * u, d.h * u / 2]] };
        const AT = { hoehe: 0.72, diagonale: 0.28, mitte: 0.86 };
        d.order.forEach((k, i) => { const [a, b] = L[k], m = [a[0] + (b[0] - a[0]) * AT[k], a[1] + (b[1] - a[1]) * AT[k]]; s += `<line class="f5-zcut" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/><circle class="f5-znum-bg" cx="${m[0] + 14}" cy="${m[1] - 14}" r="13"/><text class="f5-znum" x="${m[0] + 14}" y="${m[1] - 14}">${i + 1}</text>`; });
      } else s += `<line class="f5-zh" x1="${d.sh * u}" y1="0" x2="${d.sh * u}" y2="${d.h * u}"/>`;
      svg.innerHTML = s;
      cur.wrap.append(svg); cur.zs = svg;
      LA.app.zs = { moved: false };
    },
    /** das abgeschnittene Dreieck wandert nach rechts: aus dem Parallelogramm wird ein Rechteck b × h */
    applyHint(hi, task) { if ((hi.action || {}).move) zerschneiden.move(task); },
    afterOk(task) { zerschneiden.move(task); },
    move(task) { const t = cur.zs && cur.zs.querySelector('.f5-zt'); if (!t) return; t.classList.remove('is-same'); t.classList.add('is-moving'); t.style.transform = `translateX(${task.data.b * 44}px)`; LA.app.zs = { moved: true }; },
    resultText: resultText('zerschneiden')
  };

  LA.app = { modes: { umriss, wieviele, groesser, quadrate, tangram, pentomino, duell: { free: duell }, forscher, formen, parkett: parkettMode, zerschneiden }, FIG, FK, ECKEN, countSquares, PARK, parkett };
})(typeof globalThis !== 'undefined' ? globalThis : this);
