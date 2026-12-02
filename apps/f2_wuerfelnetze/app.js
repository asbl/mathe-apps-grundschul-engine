/* F2 Würfelnetze – App-Karte F2 in LERNAPPS.md.
   Übungsformen: istnetz · ergaenzen · gegenueber · spielwuerfel · kippweg · jagd (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, N = LA.Net;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const K = c => c[0] + ',' + c[1];
  const unK = k => k.split(',').map(Number);
  const sortCells = cells => cells.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]);

  /* ---------- Vorräte ---------- */
  const nets = level => (level === 1 ? N.nets().filter(n => N.longest(n) === 4) : N.nets());
  const nonNets = () => N.hexominoes().filter(x => !N.isNet(x));
  /** Figuren, die fast wie ein Netz aussehen: Stufe 1 mit Vierer-Reihe, Stufe 2 alle ohne Fünfer- und Sechser-Reihe */
  function nonPool(level, lp, rng) {
    const all = nonNets().filter(x => N.longest(x) <= 4), noBlock = all.filter(x => !N.block(x));
    if (level === 1) { const four = all.filter(x => N.longest(x) === 4); return lp === 'F' ? four : four.filter(x => !N.block(x)).concat(rng.chance(0.25) ? four.filter(N.block) : []); }
    return lp === 'F' || rng.chance(0.3) ? all : noBlock;
  }
  const variant = (cells, rng) => rng.pick(N.variants(cells));
  /** Netz mittig auf das Raster 6 × 5 legen */
  function place(cells) { const [w, hh] = N.size(cells); return N.shift(N.norm(cells), Math.floor((6 - w) / 2), Math.floor((5 - hh) / 2)); }
  /** Querformat bevorzugen (höchstens 5 breit, 4 hoch), damit das Netz auf das Raster passt */
  function variantFit(cells, rng) { const v = N.variants(cells).filter(c => { const [w, hh] = N.size(c); return w <= 6 && hh <= 4; }); return rng.pick(v); }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'f2-mat' }), zone = h('div', { class: 'f2-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [], scene: null };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); if (cur.scene) cur.scene.destroy(); zone.remove(); });
    return cur;
  }
  const part = p => { cur.parts.push(p); return p; };
  const panel = (label, ...kids) => h('div', { class: 'f2-panel' }, label ? h('div', { class: 'f2-label', text: label }) : null, ...kids);
  /** Netz am Platz falten: Das flache Netz wird durch die 3D-Ansicht ersetzt, die sich nach kurzer Pause faltet. */
  function foldInPlace(cells, marks) {
    if (cur.scene) cur.scene.destroy();
    cur.netHost.hidden = true;
    cur.scene = N.scene(cur.sceneHost, cells, marks);
    cur.sceneHost.hidden = false;
    const sc = cur.scene;
    setTimeout(() => { if (sc.el.isConnected) sc.fold(true); }, 350);
    LA.app.scene = { ok: sc.ok, cells: sortCells(cells) };
    return sc;
  }
  function unfold() { if (cur.scene) cur.scene.destroy(); cur.scene = null; cur.sceneHost.hidden = true; cur.netHost.hidden = false; LA.app.scene = null; }
  /** zwei Plätze übereinander: flaches Netz und Faltansicht */
  function netArea() { cur.netHost = h('div', { class: 'f2-host' }); cur.sceneHost = h('div', { class: 'f2-host f2-scene', hidden: true }); return [cur.netHost, cur.sceneHost]; }
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.net) cur.net.setInteractive(false); if (onLock) onLock(); } });

  /* =====================================================================================================
     1  Ist das ein Würfelnetz? (P3 → P1, AB I/II): vermuten, dann falten
     ===================================================================================================== */
  const istnetz = {
    generate(level, lp, rng) {
      const yes = rng.chance(0.5), cells = variantFit(rng.pick(yes ? nets(level) : nonPool(level, lp, rng)), rng);
      return { key: 'in' + N.str(cells), prompt: T('in.p'), data: { cells, yes, vars: {} }, answerType: 'choice', solution: yes ? 'ja' : 'nein',
        choices: [{ value: 'ja', label: T('in.ja') }, { value: 'nein', label: T('in.nein') }],
        hints: [hint(1, 'in.h1', {}, {}), hint(2, yes ? 'in.h2.ja' : 'in.h2.nein', {}, { fold: true })], meta: { ab: level === 1 ? 'I' : 'II', competence: 'netz' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, task.data.yes ? 'NETZ_NICHT_ERKANNT' : 'NETZ_UEBERLAPPT')),
    solve: task => task.solution,
    label: task => 'Würfelnetz? ' + N.str(task.data.cells) + (task.data.yes ? ' (ja)' : ' (nein)'),
    praise: task => T(task.data.yes ? 'in.ok.ja' : 'in.ok.nein'),
    render(stage, task, ctx) {
      mount(stage, ctx);
      cur.wrap.append(panel(null, ...netArea()));
      cur.net = part(new N(cur.netHost, { cells: task.data.cells, crop: true, interactive: false }));
    },
    applyHint(hi, task) { if ((hi.action || {}).fold) foldInPlace(task.data.cells); },
    afterOk(task) { foldInPlace(task.data.cells); },
    resultText: resultText('istnetz')
  };

  /* =====================================================================================================
     2  Ergänze das Netz (AB II): 1 bis 3 fehlende Quadrate – jede Ergänzung zu einem Würfelnetz zählt
     ===================================================================================================== */
  const ergaenzen = {
    generate(level, lp, rng) {
      const k = lp === 'F' || level === 1 ? (lp === 'Fuchs' ? 2 : 1) : rng.int(2, 3), full = place(variantFit(rng.pick(nets(level)), rng));
      let given = full.slice();
      for (let i = 0; i < k; i++) { const can = given.filter(c => N.connected(given.filter(x => x !== c))); const out = rng.pick(can); given = given.filter(x => x !== out); }
      given = sortCells(given);
      const v = { k };
      return { key: 'er' + given.map(K).join(';'), prompt: T(k === 1 ? 'er.p.1' : 'er.p.n', v), data: { given, full: sortCells(full), k, vars: v }, answerType: 'component', solution: sortCells(full),
        hints: [hint(1, 'er.h1', v, {}), hint(2, 'er.h2', v, { show: true })], meta: { ab: 'II', competence: 'netz' } };
    },
    check(task, ans) {
      const cells = ans.cells, have = new Set(cells.map(K));
      if (cells.length === 6 && task.data.given.every(c => have.has(K(c))) && N.isNet(cells)) return res(true);
      return res(false, cells.length === 6 && N.connected(cells) ? 'NETZ_UEBERLAPPT' : undefined);
    },
    brief: ans => ans.cells.length + ' Quadrate' + (ans.cells.length === 6 ? (N.isNet(ans.cells) ? ', Würfelnetz' : ', kein Würfelnetz') : ''),
    solve: task => ({ cells: task.solution }),
    label: task => 'Netz ergänzen (' + task.data.k + ' fehlen): ' + N.str(task.data.full),
    praise: () => T('er.ok'),
    render(stage, task, ctx) {
      const d = task.data, state = h('p', { class: 'f2-state', 'aria-live': 'polite' });
      mount(stage, ctx);
      cur.wrap.append(panel(null, ...netArea(), state));
      cur.net = part(new N(cur.netHost, { cells: d.given, fixed: d.given, edit: true, max: 6 }));
      const upd = () => { state.textContent = T('er.state', { c: cur.net.getValue().count }); };
      cur.net.on('change', upd); upd();
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ cells: cur.net.getValue().cells })),
    applyHint(hi, task) { if ((hi.action || {}).show) { const d = task.data; cur.net.setInteractive(false); cur.net.setState({ cells: d.given }); cur.net.animateSolution([{ cells: d.full }]).then(() => setTimeout(() => { if (cur.wrap.isConnected) foldInPlace(d.full); }, 500)); } },
    afterOk(task, ans) { foldInPlace(ans && ans.cells ? ans.cells : cur.net.getValue().cells); },
    resultText: resultText('ergaenzen')
  };

  /* =====================================================================================================
     3  Gegenüber (AB II): Stufe 1 ein Paar antippen · Stufe 2 alle drei Paare färben
     ===================================================================================================== */
  const colorMarks = cells => { const m = {}; N.pairs(cells).forEach((p, i) => { m[K(p[0])] = { color: i }; m[K(p[1])] = { color: i }; }); return m; };
  const gegenueber = {
    generate(level, lp, rng) {
      const cells = sortCells(variantFit(rng.pick(nets(lp === 'F' ? 1 : level)), rng)), all3 = level === 2;
      if (all3) return { key: 'ge3' + N.str(cells), prompt: T('ge.p.3'), data: { cells, all3, vars: {} }, answerType: 'component', solution: Object.fromEntries(Object.entries(colorMarks(cells)).map(([k, v]) => [k, v.color])),
        hints: [hint(1, 'ge.h1', {}, {}), hint(2, 'ge.h2.3', {}, { show: true })], meta: { ab: 'II', competence: 'gegenueber' } };
      const mark = rng.pick(cells), opp = N.opposite(cells, mark);
      return { key: 'ge1' + N.str(cells) + ':' + K(mark), prompt: T('ge.p.1'), data: { cells, mark, opp, all3, vars: {} }, answerType: 'component', solution: K(opp),
        hints: [hint(1, 'ge.h1', {}, {}), hint(2, 'ge.h2.1', {}, { show: true })], meta: { ab: 'II', competence: 'gegenueber' } };
    },
    check(task, ans) {
      const d = task.data;
      if (!d.all3) return ans === K(d.opp) ? res(true) : res(false, ans && N.adjacent(unK(ans), d.mark) ? 'GEGENUEBER_NACHBAR' : undefined);
      const groups = [0, 1, 2].map(c => d.cells.filter(x => ans && ans[K(x)] === c));
      if (groups.every(gr => gr.length === 2 && K(N.opposite(d.cells, gr[0])) === K(gr[1]))) return res(true);
      return res(false, groups.some(gr => gr.some(a => gr.some(b => N.adjacent(a, b)))) ? 'GEGENUEBER_NACHBAR' : undefined);
    },
    brief(ans, task) { if (!task.data.all3) return ans ? 'Feld ' + ans : 'nichts gewählt'; return [0, 1, 2].map(c => T('color.' + c) + ': ' + (task.data.cells.filter(x => ans && ans[K(x)] === c).map(K).join(' und ') || '–')).join(' · '); },
    solve: task => task.solution,
    label: task => (task.data.all3 ? 'Gegenseiten färben: ' : 'Gegenseite finden: ') + N.str(task.data.cells),
    praise: task => T(task.data.all3 ? 'ge.ok.3' : 'ge.ok.1'),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.pick = null; cur.colors = {}; cur.color = 0;
      const marks = () => { if (!d.all3) { const m = { [K(d.mark)]: { color: 0 } }; if (cur.pick) m[cur.pick] = { hl: true }; return m; } return Object.fromEntries(Object.entries(cur.colors).map(([k, c]) => [k, { color: c }])); };
      cur.marks = marks;
      const pal = d.all3 ? h('div', { class: 'f2-palette', role: 'group', 'aria-label': T('ge.palette') }, [0, 1, 2].map(c => h('button', { type: 'button', class: 'btn f2-color nt-c' + c, 'aria-pressed': String(c === 0), 'data-c': c, onclick: e => { if (cur.locked) return; cur.color = c; for (const b of pal.children) b.setAttribute('aria-pressed', String(+b.dataset.c === c)); } }, h('span', { 'aria-hidden': 'true', text: ['●', '▲', '■'][c] + ' ' }), T('color.' + c)))) : null;
      cur.wrap.append(panel(null, ...netArea(), ...(pal ? [pal] : [])));
      cur.net = part(new N(cur.netHost, { cells: d.cells, crop: true, pick: true, marks: marks() }));
      cur.net.on('pick', p => {
        if (cur.locked) return;
        if (!d.all3) { if (p.key === K(d.mark)) return; cur.pick = cur.pick === p.key ? null : p.key; }
        else if (cur.colors[p.key] === cur.color) delete cur.colors[p.key]; else cur.colors[p.key] = cur.color;
        cur.net.setMarks(marks());
      });
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => (task.data.all3 ? Object.assign({}, cur.colors) : cur.pick)),
    applyHint(hi, task) {
      if (!(hi.action || {}).show) return;
      const d = task.data; cur.locked = true;
      if (d.all3) cur.colors = Object.assign({}, task.solution); else cur.pick = K(d.opp);
      cur.net.setMarks(d.all3 ? cur.marks() : { [K(d.mark)]: { color: 0 }, [K(d.opp)]: { color: 0 } });
      setTimeout(() => { if (cur.wrap.isConnected) foldInPlace(d.cells, d.all3 ? colorMarks(d.cells) : { [K(d.mark)]: { color: 0 }, [K(d.opp)]: { color: 0 } }); }, 900);
    },
    afterOk(task) { const d = task.data; foldInPlace(d.cells, d.all3 ? colorMarks(d.cells) : { [K(d.mark)]: { color: 0 }, [K(d.opp)]: { color: 0 } }); },
    resultText: resultText('gegenueber')
  };

  /* =====================================================================================================
     4  Spielwürfel-Netz (AB II): Augen ergänzen, gegenüber zusammen 7
     ===================================================================================================== */
  const spielwuerfel = {
    generate(level, lp, rng) {
      const cells = sortCells(variantFit(rng.pick(nets(lp === 'F' ? 1 : 2)), rng)), pairs = N.pairs(cells), vals = rng.shuffle([[1, 6], [2, 5], [3, 4]]).map(p => (rng.chance(0.5) ? p : [p[1], p[0]]));
      const sol = {}, given = {};
      pairs.forEach((p, i) => { sol[K(p[0])] = vals[i][0]; sol[K(p[1])] = vals[i][1]; });
      // F: ein Paar ganz und je eine Zahl der anderen · S: je eine Zahl pro Paar · Fuchs: nur zwei Zahlen (das dritte Paar ist frei wählbar)
      const order = rng.shuffle([0, 1, 2]);
      order.forEach((i, n) => { const side = rng.int(0, 1), p = pairs[i]; if (lp === 'Fuchs' && n === 2) return; given[K(p[side])] = vals[i][side]; if (lp === 'F' && n === 0) given[K(p[1 - side])] = vals[i][1 - side]; });
      const first = pairs[order[lp === 'F' ? 1 : 0]], gk = K(first[0]) in given && !(K(first[1]) in given) ? K(first[0]) : K(first[1]), v = { a: sol[gk], b: 7 - sol[gk] };
      return { key: 'sw' + N.str(cells) + ':' + cells.map(c => given[K(c)] || 0).join(''), prompt: T(lp === 'Fuchs' ? 'sw.p.fuchs' : 'sw.p'), data: { cells, given, sol, open: cells.filter(c => !(K(c) in given)).map(K), vars: v }, answerType: 'component', solution: Object.fromEntries(cells.filter(c => !(K(c) in given)).map(c => [K(c), sol[K(c)]])),
        hints: [hint(1, 'sw.h1', v, {}), hint(2, 'sw.h2', v, { show: true })], meta: { ab: 'II', competence: 'wuerfel' } };
    },
    check(task, ans) {
      const d = task.data, all = Object.assign({}, d.given, ans || {}), vals = d.cells.map(c => all[K(c)] || 0);
      if (vals.some(x => x < 1 || x > 6)) return res(false);
      const sums = N.pairs(d.cells).every(p => all[K(p[0])] + all[K(p[1])] === 7);
      return sums && new Set(vals).size === 6 ? res(true) : res(false, sums ? undefined : 'AUGEN_SUMME');
    },
    brief: (ans, task) => task.data.open.map(k => (ans && ans[k]) || '–').join(', ') + ' Augen ergänzt',
    solve: task => task.solution,
    label: task => 'Spielwürfel-Netz: ' + task.data.cells.map(c => task.data.given[K(c)] || '_').join(' '),
    praise: () => T('sw.ok'),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.vals = {};
      const marks = () => { const m = {}; for (const c of d.cells) { const k = K(c), v = d.given[k] || cur.vals[k]; if (v) m[k] = { pips: v }; } return m; };
      cur.marks = marks;
      cur.wrap.append(panel(null, ...netArea()));
      cur.net = part(new N(cur.netHost, { cells: d.cells, crop: true, pick: true, marks: marks(), fixed: Object.keys(d.given).map(unK) }));
      cur.net.on('pick', p => { if (cur.locked || p.key in d.given) return; cur.vals[p.key] = ((cur.vals[p.key] || 0) + 1) % 7; if (!cur.vals[p.key]) delete cur.vals[p.key]; cur.net.setMarks(marks()); const el = cur.net.grid.querySelector(`[data-x="${p.x}"][data-y="${p.y}"]`); if (el) el.focus({ preventScroll: true }); });
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => Object.assign({}, cur.vals)),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.locked = true; cur.vals = Object.assign({}, task.solution); cur.net.setMarks(cur.marks()); } },
    afterOk(task) { foldInPlace(task.data.cells, cur.marks()); },
    resultText: resultText('spielwuerfel')
  };

  /* =====================================================================================================
     5  Kipp-Weg (AB II/III): Der Würfel kippt über Felder – welche Zahl liegt oben?
     ===================================================================================================== */
  const OPP = { E: 'W', W: 'E', N: 'S', S: 'N' }, ARROW = { E: '→', W: '←', N: '↑', S: '↓' };
  const rollAll = (o, dirs) => dirs.reduce((a, d) => N.roll(a, d), o);
  const kippweg = {
    generate(level, lp, rng) {
      const n = lp === 'F' ? rng.int(1, 2) : lp === 'S' ? rng.int(2, 3) : rng.int(3, 5), o = rng.pick(N.dieStates());
      for (;;) {
        // Weg ohne Umkehren, ohne ein Feld zweimal, höchstens 4 Felder breit und 3 Felder tief
        const dirs = [], path = [[0, 0]];
        while (dirs.length < n) { const d = rng.pick(['E', 'W', 'N', 'S']), p = path[path.length - 1], q = [p[0] + N.DIRS[d][0], p[1] + N.DIRS[d][1]]; if (path.some(c => K(c) === K(q))) { if (rng.chance(0.2)) break; continue; } dirs.push(d); path.push(q); }
        const [w, hh] = N.size(path);
        if (dirs.length < n || w > 4 || hh > 3) continue;
        const sol = rollAll(o, dirs).U, wrong = rollAll(o, dirs.map(d => OPP[d])).U;
        if (lp !== 'F' && sol === o.U) continue;                          // die Zahl oben soll sich ändern
        const words = dirs.map(d => T('dir.' + d)), v = { s: sol, weg: words.length > 1 ? words.slice(0, -1).join(', ') + ' ' + T('und') + ' ' + words[words.length - 1] : words[0] };
        return { key: 'kw' + o.U + o.S + o.E + dirs.join(''), prompt: T('kw.p', v), data: { o, dirs, path: N.norm(path), origin: path, wrong, vars: v }, answerType: 'number', solution: sol, maxLen: 1,
          hints: [hint(1, 'kw.h1', v, {}), hint(2, 'kw.h2', v, { play: true })], meta: { ab: dirs.length > 2 ? 'III' : 'II', competence: 'wuerfel' } };
      }
    },
    check(task, ans) { const a = Number(ans), d = task.data; return a === task.solution ? res(true) : res(false, a === d.wrong ? 'KIPPEN_RICHTUNG' : undefined); },
    solve: task => task.solution,
    label: task => 'Kipp-Weg: oben ' + task.data.o.U + ', vorn ' + task.data.o.S + ', rechts ' + task.data.o.E + ', Weg ' + task.data.dirs.map(d => ARROW[d]).join(' '),
    praise: task => T('kw.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, dieHost = h('div', { class: 'f2-host' }), mx = Math.min(...d.origin.map(c => c[0])), my = Math.min(...d.origin.map(c => c[1])), cells = d.origin.map(c => [c[0] - mx, c[1] - my]), [w, hh] = N.size(cells);
      mount(stage, ctx);
      const map = h('div', { class: 'f2-map', style: '--f2-cols:' + w, role: 'img', 'aria-label': T('way') + ': ' + d.vars.weg });
      cur.steps = [];
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const i = cells.findIndex(c => c[0] === x && c[1] === y), el = h('span', { class: 'f2-step' + (i < 0 ? ' is-void' : i === 0 ? ' is-start' : '') }, i < 0 ? '' : i < d.dirs.length ? ARROW[d.dirs[i]] : '?'); if (i >= 0) cur.steps[i] = el; map.append(el); }
      cur.wrap.append(panel(T('die'), dieHost), panel(T('way'), map));
      cur.die = N.die(dieHost, d.o); cur.parts.push(cur.die);
      LA.app.die = d.o;
    },
    applyHint(hi, task) {
      if (!(hi.action || {}).play) return;
      const d = task.data, token = cur; let o = d.o, i = 0;
      const step = () => { if (cur !== token || !cur.wrap.isConnected) return; cur.steps.forEach((el, k) => el.classList.toggle('is-now', k === i)); cur.die.set(o); LA.app.die = o; if (i < d.dirs.length) { o = N.roll(o, d.dirs[i]); i++; setTimeout(step, 1000); } else cur.steps[i].textContent = String(o.U); };
      step();
    },
    afterOk(task) { const d = task.data, o = rollAll(d.o, d.dirs); cur.die.set(o); LA.app.die = o; cur.steps.forEach((el, k) => el.classList.toggle('is-now', k === d.dirs.length)); cur.steps[d.dirs.length].textContent = String(o.U); },
    resultText: resultText('kippweg')
  };

  /* =====================================================================================================
     6  Netz-Jagd (zu zweit): abwechselnd ein neues der 11 Netze finden
     ===================================================================================================== */
  function jagd(box, ctx) {
    box.classList.add('f2-free');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), turnEl = h('p', { class: 'f2-turn' }), netHost = h('div', { class: 'f2-host' }), sceneHost = h('div', { class: 'f2-host f2-scene', hidden: true });
    const go = h('button', { type: 'button', class: 'btn btn-primary f2-go' }), clr = h('button', { type: 'button', class: 'btn f2-clear', text: T('jg.clear') }), gal = h('div', { class: 'f2-gallery' }), foundEl = h('p', { class: 'f2-state' }), scoreEl = h('p', { class: 'f2-score' });
    box.append(h('div', { class: 'f2-left' }, say, turnEl, netHost, sceneHost, h('div', { class: 'f2-btns' }, clr, go)), h('div', { class: 'f2-right' }, foundEl, scoreEl, gal));
    const net = new N(netHost, { cells: [], edit: true, max: 6 });
    let found = [], scores = [0, 0], turn = 0, phase = 'build', scene = null, minis = [];
    const pub = () => { LA.app.jagd = { found: found.map(f => f.canon), scores: scores.slice(), turn, phase, cells: net.getValue().cells }; };
    const draw = () => {
      turnEl.textContent = found.length === 11 ? '' : T('jg.turn', { k: turn + 1 });
      foundEl.textContent = T('jg.found', { n: found.length }); scoreEl.textContent = T('jg.score', { a: scores[0], b: scores[1] });
      go.textContent = T(phase === 'build' ? 'jg.check' : found.length === 11 ? 'jg.again' : 'jg.next'); clr.hidden = phase !== 'build';
      pub();
    };
    const addMini = (cells, canon) => { const b = h('div', { class: 'f2-mini', 'data-canon': canon }); gal.append(b); minis.push(new N(b, { cells: N.norm(cells), crop: true, small: true, interactive: false })); };
    const back = () => { if (scene) scene.destroy(); scene = null; sceneHost.hidden = true; netHost.hidden = false; for (const m of gal.children) m.classList.remove('is-hl'); };
    net.on('change', () => { if (phase === 'build') pub(); });
    clr.onclick = () => net.clear();
    go.onclick = () => {
      if (phase === 'build') {
        const cells = net.getValue().cells;
        if (cells.length !== 6 || !N.connected(cells)) { say.textContent = T('jg.six'); return; }
        netHost.hidden = true; sceneHost.hidden = false; scene = N.scene(sceneHost, cells); const sc = scene; setTimeout(() => { if (sc.el.isConnected) sc.fold(true); }, 350);
        const canon = N.canon(cells);
        if (!scene.ok) say.textContent = T('jg.no');
        else if (found.some(f => f.canon === canon)) { say.textContent = T('jg.known'); const m = gal.querySelector(`[data-canon="${canon}"]`); if (m) m.classList.add('is-hl'); }
        else { found.push({ canon, cells }); scores[turn]++; addMini(cells, canon); say.textContent = found.length === 11 ? T('jg.all') : T('jg.new', { k: turn + 1 }); LA.feedback.tone(); }
        phase = 'shown';
      } else {
        if (found.length === 11) { found = []; scores = [0, 0]; turn = 0; for (const m of minis) m.destroy(); minis = []; gal.replaceChildren(); } else turn = 1 - turn;
        back(); net.setState({ cells: [] }); phase = 'build'; say.textContent = T('jg.p');
      }
      draw();
    };
    say.textContent = T('jg.p'); draw();
    if (ctx.onLeave) ctx.onLeave(() => { net.destroy(); for (const m of minis) m.destroy(); if (scene) scene.destroy(); });
  }

  /* =====================================================================================================
     7  Netz-Fuchs (AB III)
     ===================================================================================================== */
  const FO = ['finde', 'gleich', 'warum', 'anzahl', 'ecke', 'turm'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'finde') {
        const n = rng.int(2, 4), good = rng.shuffle(N.nets()).slice(0, n), bad = rng.shuffle(nonNets().filter(x => N.longest(x) <= 4)).slice(0, 6 - n);
        const cards = rng.shuffle(good.concat(bad)).map(c => variantFit(c, rng)), sol = cards.map((c, i) => (N.isNet(c) ? i : -1)).filter(i => i >= 0), v = { n: sol.length };
        return { key: 'finde' + cards.map(c => N.canon(c).length + N.str(c)).join('|').length + ':' + sol.join('') + N.str(cards[0]), kind, prompt: T('fo.finde.p'), data: { cards, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.finde.h1', v, {}), hint(2, 'fo.finde.h2', v, { show: true })], meta };
      }
      if (kind === 'gleich') {
        for (;;) {
          const t = rng.pick(N.nets()), vs = N.variants(t), uniq = vs.filter((x, i) => vs.findIndex(y => N.str(y) === N.str(x)) === i), target = rng.pick(uniq), rest = rng.shuffle(uniq.filter(x => N.str(x) !== N.str(target)));
          const n = rng.int(2, 3); if (rest.length < n) continue;
          // andere Netze mit gleich langer Reihe sehen ähnlich aus
          const others = rng.shuffle(N.nets().filter(x => !N.same(x, t) && N.longest(x) === N.longest(t)).concat(rng.shuffle(N.nets().filter(x => !N.same(x, t) && N.longest(x) !== N.longest(t))).slice(0, 2))).slice(0, 6 - n).map(c => variantFit(c, rng));
          if (others.length < 6 - n) continue;
          const cards = rng.shuffle(rest.slice(0, n).concat(others)), sol = cards.map((c, i) => (N.same(c, target) ? i : -1)).filter(i => i >= 0), v = { n: sol.length };
          return { key: 'gleich' + N.str(target) + ':' + sol.join('') + N.str(cards[0]), kind, prompt: T('fo.gleich.p'), data: { target, cards, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.gleich.h1', v, {}), hint(2, 'fo.gleich.h2', v, { show: true })], meta };
        }
      }
      if (kind === 'warum') {
        const why = rng.pick(['block', 'reihe']), pool = nonNets().filter(x => (why === 'block' ? N.block(x) && N.longest(x) <= 4 : N.longest(x) === 5)), cells = variantFit(rng.pick(pool), rng), order = rng.shuffle(['block', 'reihe', 'fuenf']);
        return { key: 'warum' + N.str(cells) + order.join('').length + order[0], kind, prompt: T('fo.warum.p'), data: { cells, why, vars: {} }, answerType: 'choice', solution: why, choices: order.map(o => ({ value: o, label: T('fo.warum.' + o) })), hints: [hint(1, 'fo.warum.h1', {}, {}), hint(2, 'fo.warum.h2.' + why, {}, { fold: true })], meta };
      }
      if (kind === 'anzahl') { const len = rng.pick([4, 3]), s = N.nets().filter(x => N.longest(x) === len).length, v = { s }; return { key: 'anzahl' + len, kind, prompt: T('fo.anzahl.p.' + len), data: { len, vars: v }, answerType: 'number', solution: s, maxLen: 2, hints: [hint(1, 'fo.anzahl.h1', v, {}), hint(2, 'fo.anzahl.h2', v, {})], meta }; }
      if (kind === 'ecke') { const which = rng.pick(['max', 'min']), s = which === 'max' ? 15 : 6, v = { s, sum: which === 'max' ? '6 + 5 + 4' : '1 + 2 + 3' }; return { key: 'ecke' + which, kind, prompt: T('fo.ecke.p.' + which), data: { which, o: rng.pick(N.dieStates()), vars: v }, answerType: 'number', solution: s, maxLen: 2, hints: [hint(1, 'fo.ecke.h1', v, {}), hint(2, 'fo.ecke.h2', v, {})], meta }; }
      const k = rng.int(2, 4), top = rng.int(1, 6), v = { k, t: top, all: 7 * k, s: 7 * k - top };
      return { key: 'turm' + k + ':' + top, kind: 'turm', prompt: T('fo.turm.p', v), data: { k, top, dice: Array.from({ length: k }, (_, i) => rng.pick(N.dieStates().filter(o => i > 0 || o.U === top))), vars: v }, answerType: 'number', solution: v.s, maxLen: 2, hints: [hint(1, 'fo.turm.h1', v, {}), hint(2, 'fo.turm.h2', v, {})], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'warum') return res(ans === task.solution);
      if (k === 'finde' || k === 'gleich') return res(ans.length === task.solution.length && ans.every((x, i) => x === task.solution[i]));
      return res(Number(ans) === task.solution);
    },
    brief: ans => (Array.isArray(ans) ? (ans.length ? 'Figuren ' + ans.map(i => i + 1).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { finde: 'Finde alle Würfelnetze unter sechs Figuren', gleich: 'Finde alle gedrehten und gespiegelten Lagen eines Netzes', warum: 'Begründe: kein Würfelnetz (' + (d.why === 'block' ? 'Viererblock' : 'Fünfer-Reihe') + ')', anzahl: 'Anzahl der Netze mit längster Reihe ' + d.len, ecke: (d.which === 'max' ? 'Größte' : 'Kleinste') + ' Augensumme an einer Würfelecke', turm: 'Verdeckte Augen im Turm aus ' + d.k + ' Würfeln' }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'finde' || k === 'gleich') {
        cur.sel = [];
        const btns = d.cards.map((c, i) => { const b = h('button', { type: 'button', class: 'btn f2-card', 'aria-pressed': 'false', 'aria-label': T('card', { i: i + 1 }), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }); part(new N(b, { cells: c, crop: true, small: true, interactive: false })); return b; });
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        if (k === 'gleich') { const a = h('div', { class: 'f2-host' }); cur.wrap.append(panel(T('net'), a)); part(new N(a, { cells: d.target, crop: true, small: true, interactive: false })); }
        cur.wrap.append(h('div', { class: 'f2-cards', role: 'group' }, btns));
      } else if (k === 'warum') { cur.wrap.append(panel(null, ...netArea())); cur.net = part(new N(cur.netHost, { cells: d.cells, crop: true, interactive: false })); }
      else if (k === 'anzahl') {
        // Feld zum Ausprobieren mit Falten-Knopf
        const btn = h('button', { type: 'button', class: 'btn f2-fold', text: T('fold'), onclick: () => { if (cur.scene) { unfold(); btn.textContent = T('fold'); } else { const cells = cur.net.getValue().cells; if (cells.length && N.connected(cells)) { foldInPlace(cells); btn.textContent = T('unfold'); } } } });
        cur.wrap.append(panel(null, ...netArea(), btn));
        cur.net = part(new N(cur.netHost, { cells: [], edit: true, max: 6 }));
      } else if (k === 'ecke') { const a = h('div', { class: 'f2-host' }); cur.wrap.append(panel(T('die'), a)); part(N.die(a, d.o)); }
      else { const a = h('div', { class: 'f2-tower' }); cur.wrap.append(panel(null, a)); d.dice.slice().reverse().forEach(o => part(N.die(a, o, true))); }
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { const a = hi.action || {}; if (a.show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } if (a.fold) foldInPlace(task.data.cells); },
    afterOk(task) { if (task.kind === 'warum') foldInPlace(task.data.cells); },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     Erweiterung 1.1 (W-F2): Quadernetze · Kippfolgen mit markierter Fläche · Hexomino-Galerie (Fuchs)
     ===================================================================================================== */
  const NS = 'http://www.w3.org/2000/svg';
  /** Quadernetz aus einer Viererreihe: Mantel vorn (a × b), rechts (c × b), hinten (a × b), links (c × b);
      Deckel und Boden (a × c) hängen an Mantelflächen i bzw. j – an einer c-breiten Fläche um 90° gedreht (c breit, a hoch).
      flaw: 'kante' (ein Deckel nicht gedreht – Kanten passen nicht) · 'reihe' (Mantel a, a, c, c – Kanten passen nicht) · 'gleich' (beide Deckel oben – überlappt) */
  function cuboidNet(a, b, c, i, j, flaw) {
    const widths = flaw === 'reihe' ? [a, a, c, c] : [a, c, a, c], xs = []; let x = 0;
    for (const w of widths) { xs.push(x); x += w; }
    const capH = k => (widths[k] === a ? c : a), top = { k: i, w: widths[i], h: capH(i) }, bot = { k: j, w: widths[j], h: capH(j) };
    if (flaw === 'kante') { top.h = widths[i] === a ? a : c; top.w = widths[i]; top.bad = true; }      // Deckel nicht gedreht: Seite passt nicht zur Mantelkante
    const H = Math.max(top.h, flaw === 'gleich' ? 0 : 0), rects = [];
    const y0 = top.h;
    widths.forEach((w, k) => rects.push({ x: xs[k], y: y0, w, h: b, f: 'mantel' }));
    rects.push({ x: xs[top.k], y: y0 - top.h, w: top.w, h: top.h, f: 'deckel', bad: !!top.bad });
    if (flaw === 'gleich') rects.push({ x: xs[bot.k], y: y0 - bot.h, w: bot.w, h: bot.h, f: 'boden', bad: true });
    else rects.push({ x: xs[bot.k], y: y0 + b, w: bot.w, h: bot.h, f: 'boden' });
    void H;
    return rects;
  }
  /** Prüfung durch Nachrechnen: Netz ist ein Quadernetz, wenn der Mantel abwechselnd a- und c-breit ist, Deckel und Boden
      an verschiedenen Seiten hängen und ihre an der Mantelkante liegende Seite gleich lang wie die Kante ist und die andere Seite
      die Tiefe hat (a ↔ c). Ergebnis: 'ok' · 'KANTEN_LAENGE' · 'NETZ_UEBERLAPPT' */
  function judgeCuboid(rects, a, b, c) {
    const m = rects.filter(r => r.f === 'mantel').sort((p, q) => p.x - q.x), caps = rects.filter(r => r.f !== 'mantel');
    const y0 = m[0].y, ys = caps.map(r => (r.y < y0 ? 'oben' : 'unten'));
    if (ys[0] === ys[1]) return 'NETZ_UEBERLAPPT';
    for (let k = 0; k < 4; k++) if (m[k].w === m[(k + 1) % 4].w && a !== c) return 'KANTEN_LAENGE';
    for (const r of caps) { const host = m.find(q => q.x === r.x); if (!host || r.w !== host.w || r.h !== (host.w === a ? c : a)) return 'KANTEN_LAENGE'; }
    return 'ok';
  }
  const QF = ['ok', 'ok', 'kante', 'reihe', 'gleich'];
  const quader = {
    generate(level, lp, rng) {
      for (;;) {
        const a = rng.int(2, 3), c = rng.pick([1, 2, 3].filter(x => x !== a)), b = rng.int(1, 2), flaw = rng.pick(lp === 'F' ? ['ok', 'ok', 'kante', 'gleich'] : QF), i = rng.int(0, 3), j = rng.int(0, 3);
        const rects = cuboidNet(a, b, c, i, j, flaw === 'ok' ? null : flaw), sol = judgeCuboid(rects, a, b, c);
        const H = Math.max(...rects.map(r => r.y + r.h)) - Math.min(...rects.map(r => r.y));
        if (H > 9) continue;
        const v = { a, b, c };
        return { key: 'qu' + a + b + c + i + j + flaw, kind: sol, prompt: T('qu.p', v), data: { a, b, c, rects, flaw, vars: v }, answerType: 'choice', solution: sol,
          choices: ['ok', 'KANTEN_LAENGE', 'NETZ_UEBERLAPPT'].map(x => ({ value: x, label: T('qu.' + x) })),
          hints: [hint(1, 'qu.h1', v, {}), hint(2, 'qu.h2.' + sol, v, { show: true })], meta: { ab: 'II', competence: 'quader' } };
      }
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, ans === 'ok' ? task.solution : 'NETZ_NICHT_ERKANNT')),
    solve: task => task.solution,
    label: task => 'Quadernetz ' + task.data.a + ' × ' + task.data.b + ' × ' + task.data.c + ': ' + task.solution,
    praise: task => T('qu.ok.' + task.solution, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      const u = 28, minY = Math.min(...d.rects.map(r => r.y)), W = Math.max(...d.rects.map(r => r.x + r.w)), H = Math.max(...d.rects.map(r => r.y + r.h)) - minY;
      const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'f2-qnet'); svg.setAttribute('viewBox', `-4 -4 ${W * u + 8} ${H * u + 8}`); svg.setAttribute('width', W * u + 8); svg.setAttribute('height', H * u + 8); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', T('qu.netz'));
      let s = '';
      for (let x = 0; x <= W; x++) s += `<line class="f2-qgrid" x1="${x * u}" y1="0" x2="${x * u}" y2="${H * u}"/>`;
      for (let y = 0; y <= H; y++) s += `<line class="f2-qgrid" x1="0" y1="${y * u}" x2="${W * u}" y2="${y * u}"/>`;
      d.rects.forEach((r, k) => { s += `<rect class="f2-qface is-${r.f}" data-k="${k}" x="${r.x * u}" y="${(r.y - minY) * u}" width="${r.w * u}" height="${r.h * u}"/>`; });
      svg.innerHTML = s;
      // Quader schräg von vorn: a breit, b hoch, c tief
      const box = document.createElementNS(NS, 'svg'), k = 30, dx = d.c * k * 0.5, dy = d.c * k * 0.4, bw = d.a * k, bh = d.b * k;
      box.setAttribute('class', 'f2-qbox'); box.setAttribute('viewBox', `-4 -4 ${bw + dx + 8} ${bh + dy + 8}`); box.setAttribute('width', bw + dx + 8); box.setAttribute('height', bh + dy + 8); box.setAttribute('role', 'img'); box.setAttribute('aria-label', T('qu.box', d.vars));
      box.innerHTML = `<polygon class="f2-qb-top" points="0,${dy} ${dx},0 ${bw + dx},0 ${bw},${dy}"/><polygon class="f2-qb-side" points="${bw},${dy} ${bw + dx},0 ${bw + dx},${bh} ${bw},${bh + dy}"/><rect class="f2-qb-front" x="0" y="${dy}" width="${bw}" height="${bh}"/>`;
      cur.wrap.append(panel(T('qu.quader', d.vars), box), panel(T('qu.netz'), svg));
      cur.qnet = svg;
    },
    applyHint(hi, task) { if ((hi.action || {}).show) task.data.rects.forEach((r, k) => { if (r.bad) { const el = cur.qnet.querySelector(`[data-k="${k}"]`); if (el) el.classList.add('is-bad'); } }); },
    resultText: resultText('quader')
  };

  /** Kippfolge: Würfel mit einem Stern auf einer Fläche über einen Weg kippen – wo ist der Stern? */
  const POS = ['U', 'D', 'S', 'N', 'E', 'W'];
  const where = (o, f) => POS.find(k => o[k] === f);
  const kippen = {
    generate(level, lp, rng) {
      const n = lp === 'F' ? rng.int(1, 2) : lp === 'S' ? rng.int(2, 3) : rng.int(3, 4), o = rng.pick(N.dieStates()), startPos = rng.pick(['U', 'S', 'E']), f = o[startPos];
      for (;;) {
        const dirs = [], path = [[0, 0]];
        while (dirs.length < n) { const d = rng.pick(['E', 'W', 'N', 'S']), p = path[path.length - 1], q = [p[0] + N.DIRS[d][0], p[1] + N.DIRS[d][1]]; if (path.some(c => K(c) === K(q))) continue; dirs.push(d); path.push(q); }
        const [w, hh] = N.size(path); if (w > 4 || hh > 3) continue;
        const states = [o]; for (const d of dirs) states.push(N.roll(states[states.length - 1], d));
        const sol = where(states[states.length - 1], f), wrong = where(rollAll(o, dirs.map(d => OPP[d])), f);
        if (sol === startPos && lp !== 'F') continue;
        const words = dirs.map(d => T('dir.' + d)), v = { start: T('pos.' + startPos), weg: words.length > 1 ? words.slice(0, -1).join(', ') + ' ' + T('und') + ' ' + words[words.length - 1] : words[0], s: T('pos.' + sol), folge: states.map(st => T('pos.' + where(st, f))).join(' → ') };
        return { key: 'kp' + startPos + o.U + o.S + o.E + dirs.join(''), kind: sol, prompt: T('kp.p', v), data: { o, f, startPos, dirs, origin: path, wrong, vars: v }, answerType: 'choice', solution: sol,
          choices: POS.map(x => ({ value: x, label: T('pos.' + x) })), hints: [hint(1, 'kp.h1', v, {}), hint(2, 'kp.h2', v, {})], meta: { ab: 'III', competence: 'wuerfel' } };
      }
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, ans === task.data.wrong ? 'KIPPEN_RICHTUNG' : undefined)),
    solve: task => task.solution,
    label: task => 'Kippfolge: Stern ' + task.data.startPos + ', Weg ' + task.data.dirs.map(d => ARROW[d]).join(' ') + ' → ' + task.solution,
    praise: task => T('kp.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      const k = 64, dx = 30, dy = 24, cube = document.createElementNS(NS, 'svg');
      cube.setAttribute('class', 'f2-kcube'); cube.setAttribute('viewBox', `-4 -4 ${k + dx + 8} ${k + dy + 8}`); cube.setAttribute('width', k + dx + 8); cube.setAttribute('height', k + dy + 8); cube.setAttribute('role', 'img'); cube.setAttribute('aria-label', T('kp.aria', d.vars));
      const star = (cx, cy, r) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; p += (cx + rr * Math.cos(a)).toFixed(1) + ',' + (cy + rr * Math.sin(a)).toFixed(1) + ' '; } return `<polygon class="f2-star" points="${p}"/>`; };
      const at = { U: [k / 2 + dx / 2, dy / 2], S: [k / 2, dy + k / 2], E: [k + dx / 2, dy / 2 + k / 2] }[d.startPos];
      cube.innerHTML = `<polygon class="f2-kc-top" points="0,${dy} ${dx},0 ${k + dx},0 ${k},${dy}"/><polygon class="f2-kc-side" points="${k},${dy} ${k + dx},0 ${k + dx},${k} ${k},${k + dy}"/><rect class="f2-kc-front" x="0" y="${dy}" width="${k}" height="${k}"/>` + star(at[0], at[1], d.startPos === 'S' ? 18 : 11);
      const mx = Math.min(...d.origin.map(c => c[0])), my = Math.min(...d.origin.map(c => c[1])), cells = d.origin.map(c => [c[0] - mx, c[1] - my]), [w, hh] = N.size(cells);
      const map = h('div', { class: 'f2-map', style: '--f2-cols:' + w, role: 'img', 'aria-label': T('way') + ': ' + d.vars.weg });
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const i = cells.findIndex(c => c[0] === x && c[1] === y); map.append(h('span', { class: 'f2-step' + (i < 0 ? ' is-void' : i === 0 ? ' is-start' : '') }, i < 0 ? '' : i < d.dirs.length ? ARROW[d.dirs[i]] : '★?')); }
      cur.wrap.append(panel(T('kp.wuerfel'), cube), panel(T('way'), map));
    },
    resultText: resultText('kippen')
  };

  /** Hexomino-Galerie (Fuchs): Welche der 35 Hexominos sind Würfelnetze? Antippen, dann prüfen. */
  function hexominos(box, ctx) {
    box.classList.add('f2-free', 'f2-hexo');
    const all = N.hexominoes(), say = h('p', { class: 'prompt', 'aria-live': 'polite', text: T('hx.p') }), grid = h('div', { class: 'f2-hexgrid' }), out = h('p', { class: 'f2-state', 'aria-live': 'polite' }), ctrl = h('div', { class: 'f2-palette' });
    const picked = new Set(), btns = [];
    box.append(say, grid, out, ctrl);
    const u = 9;
    all.forEach((cells, i) => {
      const [w, hh] = N.size(cells), svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', `-1 -1 ${w * u + 2} ${hh * u + 2}`); svg.setAttribute('width', w * u + 2); svg.setAttribute('height', hh * u + 2); svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = cells.map(c => `<rect x="${c[0] * u}" y="${c[1] * u}" width="${u}" height="${u}"/>`).join('');
      const b = h('button', { type: 'button', class: 'btn f2-hex', 'aria-pressed': 'false', 'aria-label': T('hx.aria', { n: i + 1 }), onclick: () => { if (st.checked) return; if (picked.has(i)) picked.delete(i); else picked.add(i); b.setAttribute('aria-pressed', picked.has(i) ? 'true' : 'false'); count(); } }, svg);
      btns.push(b); grid.append(b);
    });
    const st = { checked: false };
    const count = () => { out.textContent = T('hx.zahl', { n: picked.size }); LA.app.hexo = { picked: [...picked], checked: st.checked }; };
    const check = () => {
      st.checked = true; let right = 0, wrong = 0;
      all.forEach((c, i) => { const net = N.isNet(c), p = picked.has(i); btns[i].classList.add(net ? 'is-net' : 'is-no'); if (p && net) right++; if (p && !net) wrong++; });
      const v = { r: right, f: wrong, m: 11 - right };
      out.textContent = T(right === 11 && !wrong ? 'hx.alle' : 'hx.ergebnis', v);
      LA.app.hexo = { picked: [...picked], checked: true, right, wrong };
      ctrl.replaceChildren(h('button', { type: 'button', class: 'btn f2-hxnew', text: T('hx.neu'), onclick: () => { st.checked = false; picked.clear(); btns.forEach(b => { b.classList.remove('is-net', 'is-no'); b.setAttribute('aria-pressed', 'false'); }); ctrl.replaceChildren(btnCheck); count(); } }));
    };
    const btnCheck = h('button', { type: 'button', class: 'btn btn-primary f2-hxcheck', text: T('hx.pruefen'), onclick: check });
    ctrl.append(btnCheck);
    LA.shell.currentText = () => say.textContent;
    count();
  }

  LA.app = { modes: { istnetz, ergaenzen, gegenueber, spielwuerfel, kippweg, jagd: { free: jagd }, forscher, quader, kippen, hexominos: { free: hexominos } }, nets, nonNets, rollAll, cuboidNet, judgeCuboid };
})(typeof globalThis !== 'undefined' ? globalThis : this);
