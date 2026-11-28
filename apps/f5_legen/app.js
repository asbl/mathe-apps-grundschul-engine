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

  LA.app = { modes: { umriss, wieviele, groesser, quadrate, tangram, pentomino, duell: { free: duell }, forscher }, FIG, countSquares };
})(typeof globalThis !== 'undefined' ? globalThis : this);
