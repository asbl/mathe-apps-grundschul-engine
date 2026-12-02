/* F3 Geobrett – App-Karte F3 in LERNAPPS.md.
   Übungsformen: frei · nachspannen · formen · spiegeln · flaechen · diktat (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, G = LA.Geoboard;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const str = p => p.map(v => v.join(',')).join(' ');
  const BLUE = 1, GREEN = 2;

  /* ---------- Figuren erzeugen ---------- */
  /** zufällig auf das Brett legen */
  function place(fig, n, rng) { const q = G.norm(fig), w = Math.max(...q.map(v => v[0])), hh = Math.max(...q.map(v => v[1])); return G.shift(q, rng.int(0, n - 1 - w), rng.int(0, n - 1 - hh)); }
  /** Figur mit geraden Seiten: Rechteck oder Winkel (L-Form), zufällig gedreht. box: [Breite, Höhe] in Nägeln, wenn das Feld nicht quadratisch ist */
  function straight(rng, n, onlyL, box) {
    const bw = box ? box[0] : n, bh = box ? box[1] : n, m = Math.max(bw, bh);
    for (;;) {
      const isL = onlyL || !rng.chance(0.4), w = rng.int(isL ? 2 : 1, m - 1), hh = rng.int(isL ? 2 : 1, m - 1);
      let fig;
      if (!isL) fig = [[0, 0], [w, 0], [w, hh], [0, hh]];
      else { const a = rng.int(1, w - 1), b = rng.int(1, hh - 1); fig = [[0, 0], [a, 0], [a, b], [w, b], [w, hh], [0, hh]]; }
      fig = G.norm(G.rotate(fig, rng.int(0, 3))); if (rng.chance(0.5)) fig = G.norm(G.mirror(fig, 'v', 0));
      const fw = Math.max(...fig.map(v => v[0])), fh = Math.max(...fig.map(v => v[1]));
      if (fw > bw - 1 || fh > bh - 1) continue;
      return G.shift(fig, rng.int(0, bw - 1 - fw), rng.int(0, bh - 1 - fh));
    }
  }
  /** Figur mit k Ecken aus zufälligen Nägeln (um den Schwerpunkt geordnet, dadurch überschneidungsfrei). o: { xmax, ymax, min2, slant } */
  function poly(rng, n, k, o) {
    const opt = o || {}, pegs = []; for (let y = 0; y <= (opt.ymax != null ? opt.ymax : n - 1); y++) for (let x = 0; x <= (opt.xmax != null ? opt.xmax : n - 1); x++) pegs.push([x, y]);
    for (let tries = 0; tries < 5000; tries++) {
      const pts = rng.shuffle(pegs).slice(0, k), cx = pts.reduce((a, v) => a + v[0], 0) / k, cy = pts.reduce((a, v) => a + v[1], 0) / k;
      pts.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
      const c = G.classify(pts);
      if (!c || c.n !== k || c.area2 < (opt.min2 || 3) || (opt.max2 && c.area2 > opt.max2)) continue;
      if (opt.slant && pts.every((v, i) => { const w = pts[(i + 1) % k]; return v[0] === w[0] || v[1] === w[1]; })) continue;
      if (opt.even && c.area2 % 2) continue;
      return pts;
    }
    throw new Error('keine Figur mit ' + k + ' Ecken');
  }
  /** Figur für eine Stufe: 1 gerade Seiten · 2 schräge Seiten */
  function figure(level, lp, rng, n) { return level === 1 ? straight(rng, n) : poly(rng, n, lp === 'F' ? 3 : lp === 'S' ? rng.int(3, 4) : rng.int(4, 5), { slant: true }); }
  const boardSize = (level, lp) => (level === 1 && lp === 'F' ? 4 : 5);

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'f3-mat' }), zone = h('div', { class: 'f3-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); zone.remove(); });
    return cur;
  }
  const board = (host, opts) => { const b = new G(host, opts); cur.parts.push(b); return b; };
  const panel = (label, ...kids) => h('div', { class: 'f3-panel' }, label ? h('div', { class: 'f3-label', text: label }) : null, ...kids);
  const host = () => h('div', { class: 'f3-host' });
  const show = (el, fig, n, color, extra) => board(el, Object.assign({ n, fixed: [{ pts: fig, closed: true, color: color || 0 }], interactive: false, small: true, tools: false }, extra));
  /** Antwort der Bau-Aufgaben: die erste geschlossene Figur (oder null) */
  const answer = () => { const v = cur.b.getValue(); return { fig: v.figures[0] || null, open: !!v.open }; };
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.b) cur.b.setInteractive(false); if (onLock) onLock(); } });
  /** Umfang in Kästchenlängen, wenn alle Seiten waagerecht oder senkrecht sind; sonst null (schräge Seiten: nicht in ganzen Kästchen messbar) */
  const perimeter = fig => { const q = G.corners(fig), n = q.length; let p = 0; for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; if (a[0] !== b[0] && a[1] !== b[1]) return null; p += Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); } return p; };
  const umfang = fig => { const p = perimeter(fig); return p == null ? T('info.u.schraeg') : T('info.u', { p }); };
  const info = fig => { const c = G.classify(fig); return c ? T('info', { name: T('name.' + c.name), n: c.n, a: G.fmtArea(c.area2) }) + ' · ' + umfang(fig) : T('info.cross'); };
  const briefFig = ans => (ans && ans.fig ? info(ans.fig) + ' (' + str(G.corners(ans.fig)) + ')' : ans && ans.open ? 'Figur nicht geschlossen' : 'keine Figur');
  const playSolution = fig => { cur.b.setInteractive(false); cur.b.animateSolution([{ clear: true }, { band: { pts: fig, color: 0 } }]); };

  /* =====================================================================================================
     2  Nachspannen (AB I): Stufe 1 gerade Seiten · 2 schräge Seiten · 3 um eine Vierteldrehung gedreht
     ===================================================================================================== */
  const nachspannen = {
    generate(level, lp, rng) {
      const turn = level === 3, n = boardSize(level, lp);
      let fig; do fig = turn ? (rng.chance(0.5) ? straight(rng, n, true) : poly(rng, n, lp === 'F' ? 3 : rng.int(3, 4), { slant: true })) : figure(level, lp, rng, n); while (turn && (G.same(fig, G.rotate(fig, 1), 'shift') || G.same(G.rotate(fig, 1), fig, 'all') && G.same(G.mirror(fig, 'v', 0), G.rotate(fig, 1), 'shift')));
      const target = turn ? G.norm(G.rotate(fig, 1)) : fig;
      return { key: 'ns' + (turn ? 't' : '') + n + ':' + str(fig), prompt: T(turn ? 'ns.p.turn' : 'ns.p'), data: { fig, target, n, turn, vars: {} }, answerType: 'component', solution: target,
        hints: [hint(1, turn ? 'ns.h1.turn' : 'ns.h1', {}, {}), hint(2, 'ns.h2', {}, { show: true })], meta: { ab: turn ? 'II' : 'I', competence: 'spannen' } };
    },
    check(task, ans) {
      const t = task.data.target;
      if (!ans || !ans.fig) return res(false, ans && ans.open ? 'FIGUR_OFFEN' : undefined);
      if (!G.simple(ans.fig)) return res(false);
      if (G.same(ans.fig, t, 'shift')) return res(true);
      return res(false, G.same(ans.fig, t, 'turn') ? 'FIGUR_GEDREHT' : G.same(ans.fig, t, 'all') ? 'FIGUR_GESPIEGELT' : undefined);
    },
    brief: briefFig,
    solve: task => ({ fig: task.solution, open: false }),
    label: task => (task.data.turn ? 'Gedreht nachspannen: ' : 'Nachspannen: ') + str(task.data.fig),
    praise: task => T(task.data.turn ? 'ns.ok.turn' : 'ns.ok'),
    render(stage, task, ctx) {
      const d = task.data, a = host(), b = host();
      mount(stage, ctx);
      cur.wrap.append(panel(T('template'), a), panel(T('yours'), b));
      show(a, d.fig, d.n, BLUE);
      cur.b = board(b, { n: d.n, single: true });
    },
    input: (entry, task, submit) => doneInput(entry, submit, answer),
    applyHint(hi, task) { if ((hi.action || {}).show) playSolution(task.data.target); },
    resultText: resultText('nachspannen')
  };

  /* =====================================================================================================
     3  Formen spannen (AB I/II): viele Lösungen, geprüft wird die Eigenschaft
     ===================================================================================================== */
  const SQ = { 1: [[0, 0], [1, 0], [1, 1], [0, 1]], 4: [[0, 0], [2, 0], [2, 2], [0, 2]], 9: [[0, 0], [3, 0], [3, 3], [0, 3]], 2: [[1, 0], [2, 1], [1, 2], [0, 1]], 5: [[2, 0], [3, 2], [1, 3], [0, 1]], 8: [[2, 0], [4, 2], [2, 4], [0, 2]], 10: [[3, 0], [4, 3], [1, 4], [0, 1]] };
  const RE = { 2: [1, 2], 3: [1, 3], 4: [1, 4], 6: [2, 3], 8: [2, 4] };
  /** Zielformen: n Ecken, Prüfung an der erkannten Form c, Beispiel, Hinweis */
  const FORMS = {
    dreieck: { n: 3, test: () => true, ex: () => [[0, 2], [3, 2], [1, 0]], h1: '3' },
    viereck: { n: 4, test: () => true, ex: () => [[0, 0], [3, 0], [2, 2], [0, 2]], h1: '4' },
    quadrat: { n: 4, test: c => c.name === 'quadrat', ex: () => SQ[4], h1: 'quadrat' },
    rechteck: { n: 4, test: c => c.right === 4, ex: () => [[0, 0], [3, 0], [3, 2], [0, 2]], h1: 'rechteck' },
    rechteck_a: { n: 4, test: (c, a) => c.right === 4 && c.area2 === 2 * a, ex: a => [[0, 0], [RE[a][1], 0], [RE[a][1], RE[a][0]], [0, RE[a][0]]], h1: 'flaeche' },
    quadrat_a: { n: 4, test: (c, a) => c.name === 'quadrat' && c.area2 === 2 * a, ex: a => SQ[a], h1: 'flaeche' },
    rechteck_kq: { n: 4, test: c => c.name === 'rechteck', ex: () => [[0, 0], [3, 0], [3, 1], [0, 1]], h1: 'rechteck' },
    viereck_kr: { n: 4, test: c => c.name === 'viereck', ex: () => [[1, 0], [3, 0], [2, 2], [0, 2]], h1: '4' },
    fuenfeck: { n: 5, test: () => true, ex: () => [[1, 0], [3, 1], [3, 3], [1, 3], [0, 2]], h1: '5' },
    sechseck: { n: 6, test: () => true, ex: () => [[1, 0], [3, 0], [4, 2], [3, 4], [1, 4], [0, 2]], h1: '6' },
    dreieck_r: { n: 3, test: c => c.right === 1, ex: () => [[0, 0], [0, 3], [2, 3]], h1: 'recht' },
    dreieck_a: { n: 3, test: (c, a) => c.area2 === 2 * a, ex: a => [[0, 0], [2, 0], [0, a]], h1: 'flaeche' },
    quadrat_s: { n: 4, test: c => c.name === 'quadrat' && c.tilted, ex: () => SQ[5], h1: 'schraeg' }
  };
  const formen = {
    generate(level, lp, rng) {
      const n = boardSize(level, lp), F = lp === 'F';
      const pool = level === 1 ? [['dreieck'], ['viereck'], ['quadrat'], ['rechteck']].concat((F ? [2, 3, 6] : [2, 3, 4, 6, 8]).map(a => ['rechteck_a', a]), [1, 4, 9].map(a => ['quadrat_a', a]))
        : [['rechteck_kq'], ['viereck_kr'], ['fuenfeck'], ['dreieck_r']].concat([1, 2, 3, 4].map(a => ['dreieck_a', a]), lp === 'Fuchs' ? [['quadrat_s'], ['sechseck']].concat([2, 5, 8].map(a => ['quadrat_a', a])) : []);
      const [id, a] = rng.pick(pool), f = FORMS[id], ex = f.ex(a), v = { a };
      return { key: 'fo' + id + (a || '') + ':' + n, prompt: T('fo.' + id, v), data: { id, a: a || null, n, ex, vars: v }, answerType: 'component', solution: ex,
        hints: [hint(1, 'fo.h1.' + f.h1, v, {}), hint(2, 'fo.h2', v, { show: true })], meta: { ab: level === 1 ? 'I' : 'II', competence: 'formen' } };
    },
    check(task, ans) {
      const d = task.data, f = FORMS[d.id];
      if (!ans || !ans.fig) return res(false, ans && ans.open ? 'FIGUR_OFFEN' : undefined);
      const c = G.classify(ans.fig);
      if (!c) return res(false);
      if (c.n === f.n && f.test(c, d.a)) return { ok: true, praise: T('fo.ok', { name: T('name.' + c.name), a: G.fmtArea(c.area2) }) };
      return res(false, c.n !== f.n ? 'FORM_ECKEN' : 'FORM_EIGENSCHAFT');
    },
    brief: briefFig,
    solve: task => ({ fig: task.solution, open: false }),
    label: task => task.prompt,
    praise: task => { const c = G.classify(task.data.ex); return T('fo.ok', { name: T('name.' + c.name), a: G.fmtArea(c.area2) }); },
    render(stage, task, ctx) { mount(stage, ctx); const b = host(); cur.wrap.append(panel(null, b)); cur.b = board(b, { n: task.data.n, single: true }); },
    input: (entry, task, submit) => doneInput(entry, submit, answer),
    applyHint(hi, task) { if ((hi.action || {}).show) playSolution(task.data.ex); },
    resultText: resultText('formen')
  };

  /* =====================================================================================================
     4  Spiegeln an einer Achse (AB II)
     ===================================================================================================== */
  const spiegeln = {
    generate(level, lp, rng) {
      const n = lp === 'Fuchs' && rng.chance(0.4) ? 7 : 5, at = (n - 1) / 2, type = lp === 'Fuchs' && rng.chance(0.4) ? 'h' : 'v';
      for (;;) {
        // Figur auf der linken (oberen) Seite der Achse, höchstens bis zur Achse
        let fig = lp === 'F' ? straight(rng, n, true, [at + 1, n]) : poly(rng, n, lp === 'S' ? rng.int(3, 4) : rng.int(3, 5), { xmax: at, slant: true });
        if (!G.fits(fig, n) || fig.some(v => v[0] > at) || fig.every(v => v[0] === at)) continue;
        if (lp === 'F' && G.area2(fig) === 6 && rng.chance(0.5)) continue;   // der kleinste Winkel käme sonst in jeder dritten Aufgabe
        if (type === 'h') fig = fig.map(v => [v[1], v[0]]);
        const target = G.mirror(fig, type, at);
        if (G.same(fig, target, 'shift')) continue;                      // sonst wären Verschieben und Spiegeln nicht zu unterscheiden
        return { key: 'sp' + type + n + ':' + str(fig), prompt: T('sp.p'), data: { fig, target, n, type, at, vars: {} }, answerType: 'component', solution: target,
          hints: [hint(1, 'sp.h1', {}, {}), hint(2, 'sp.h2', {}, { show: true })], meta: { ab: 'II', competence: 'spiegeln' } };
      }
    },
    check(task, ans) {
      const d = task.data;
      if (!ans || !ans.fig) return res(false, ans && ans.open ? 'FIGUR_OFFEN' : undefined);
      if (!G.simple(ans.fig)) return res(false);
      if (G.same(ans.fig, d.target, 'exact')) return res(true);
      return res(false, G.same(ans.fig, d.target, 'shift') ? 'SPIEGEL_ABSTAND' : G.same(ans.fig, d.fig, 'shift') ? 'SPIEGEL_VERSCHOBEN' : undefined);
    },
    brief: briefFig,
    solve: task => ({ fig: task.solution, open: false }),
    label: task => 'Spiegeln (' + (task.data.type === 'v' ? 'senkrechte' : 'waagerechte') + ' Achse): ' + str(task.data.fig),
    praise: () => T('sp.ok'),
    render(stage, task, ctx) {
      const d = task.data, b = host();
      mount(stage, ctx); cur.wrap.append(panel(null, b));
      cur.b = board(b, { n: d.n, single: true, fixed: [{ pts: d.fig, closed: true, color: BLUE }], axis: { type: d.type, at: d.at } });
    },
    input: (entry, task, submit) => doneInput(entry, submit, answer),
    applyHint(hi, task) { if ((hi.action || {}).show) playSolution(task.data.target); },
    resultText: resultText('spiegeln')
  };

  /* =====================================================================================================
     5  Flächen vergleichen (AB II)
     ===================================================================================================== */
  const bbox = p => (Math.max(...p.map(v => v[0])) - Math.min(...p.map(v => v[0]))) * (Math.max(...p.map(v => v[1])) - Math.min(...p.map(v => v[1])));
  const flaechen = {
    generate(level, lp, rng) {
      const n = lp === 'F' ? 4 : 5, want = rng.pick(['A', 'B', 'gleich']);
      const make = () => (lp === 'F' ? straight(rng, n) : lp === 'S' ? (rng.chance(0.5) ? straight(rng, n) : poly(rng, n, 3, { slant: true })) : poly(rng, n, rng.int(3, 4), { slant: true }));
      for (;;) {
        const A = make(), B = make(), a = G.area2(A), b = G.area2(B);
        if (G.same(A, B, 'all') || Math.abs(a - b) > 4 || (want === 'gleich' ? a !== b : want === 'A' ? a <= b : b <= a)) continue;
        const v = { a: G.fmtArea(a), b: G.fmtArea(b) };
        return { key: 'fl' + str(A) + '|' + str(B), prompt: T('fl.p'), data: { A, B, n, a2: a, b2: b, vars: v }, answerType: 'choice', solution: want,
          choices: ['A', 'B', 'gleich'].map(c => ({ value: c, label: T('fl.' + c) })), hints: [hint(1, 'fl.h1', v, {}), hint(2, 'fl.h2', v, {})], meta: { ab: 'II', competence: 'flaechen' } };
      }
    },
    check(task, ans) {
      if (ans === task.solution) return res(true);
      const d = task.data, mine = ans === 'A' ? d.A : ans === 'B' ? d.B : null, other = ans === 'A' ? d.B : d.A;
      return res(false, mine && bbox(mine) > bbox(other) ? 'FLAECHE_AUSDEHNUNG' : undefined);
    },
    solve: task => task.solution,
    label: task => 'Flächen vergleichen: ' + task.data.vars.a + ' und ' + task.data.vars.b,
    praise: task => T('fl.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, a = host(), b = host();
      mount(stage, ctx); cur.wrap.append(panel(T('blue'), a), panel(T('green'), b));
      show(a, d.A, d.n, BLUE, { small: false }); show(b, d.B, d.n, GREEN, { small: false });
    },
    resultText: resultText('flaechen')
  };

  /* =====================================================================================================
     1  Frei spannen · 6  Geobrett-Diktat (zu zweit)
     ===================================================================================================== */
  function frei(box, ctx) {
    box.classList.add('f3-free');
    const a = h('div', { class: 'f3-host' }), list = h('ul', { class: 'f3-list', 'aria-live': 'polite' }), sizeEl = h('span', { class: 'f3-size' });
    let n = 5, b = null;
    const draw = () => {
      const v = b.getValue(), names = [0, 1, 2, 3].map(i => T('gb.color.' + i));
      list.replaceChildren(...(v.bands.filter(x => x.closed).length ? v.bands.filter(x => x.closed).map(x => h('li', { text: names[x.color % 4] + ': ' + info(x.pts) })) : [h('li', { class: 'is-empty', text: T('fr.none') })]));
      LA.app.free = { n, figures: v.figures, bands: v.bands, infos: v.bands.filter(x => x.closed).map(x => G.classify(x.pts)) };
    };
    const make = () => { if (b) b.destroy(); b = new G(a, { n, colors: true }); b.on('change', draw); sizeEl.textContent = T('fr.size', { n }); less.disabled = n <= 3; more.disabled = n >= 7; draw(); };
    const less = h('button', { type: 'button', class: 'btn f3-step', 'aria-label': T('fr.smaller'), text: '−', onclick: () => { n--; make(); } }), more = h('button', { type: 'button', class: 'btn f3-step', 'aria-label': T('fr.bigger'), text: '+', onclick: () => { n++; make(); } });
    box.append(h('div', { class: 'f3-left' }, h('p', { class: 'prompt', text: T('fr.p') }), a), h('div', { class: 'f3-right' }, h('div', { class: 'f3-sizer' }, less, sizeEl, more), list));
    make();
    if (ctx.onLeave) ctx.onLeave(() => b.destroy());
  }
  function diktat(box, ctx) {
    box.classList.add('f3-free');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff)), say = h('p', { class: 'prompt', 'aria-live': 'polite' }), a = h('div', { class: 'f3-host' }), b = h('div', { class: 'f3-host' }), go = h('button', { type: 'button', class: 'btn btn-primary f3-go' });
    box.append(h('div', { class: 'f3-dtop' }, say, go), h('div', { class: 'f3-drow' }, panel(T('template'), a), panel(T('yours'), b)));
    let target, ft = null, fb = null, phase;
    const pub = () => { LA.app.diktat = { phase, target, built: fb ? fb.getValue().figures[0] || null : null, covered: ft ? ft.covered : false }; };
    const begin = () => {
      if (ft) ft.destroy(); if (fb) fb.destroy();
      const lp = (ctx && ctx.lp) || 'S';
      target = lp === 'F' ? straight(rng, 5) : poly(rng, 5, rng.int(3, 4), { slant: true }); phase = 'look';
      ft = new G(a, { n: 5, fixed: [{ pts: target, closed: true, color: BLUE }], interactive: false, tools: false }); fb = new G(b, { n: 5, single: true, interactive: false });
      fb.on('change', pub); say.textContent = T('di.p'); go.textContent = T('di.cover'); pub();
    };
    const same = () => { const f = fb.getValue().figures[0]; return !!f && G.same(f, target, 'exact'); };
    go.onclick = () => {
      if (phase === 'look') { ft.cover(true); fb.setInteractive(true); phase = 'build'; say.textContent = T('di.build'); go.textContent = T('di.compare'); }
      else if (phase === 'build' || phase === 'fix') { ft.cover(false); if (same()) { phase = 'done'; fb.setInteractive(false); say.textContent = T('di.same'); go.textContent = T('di.new'); LA.feedback.tone(); } else { say.textContent = T('di.diff'); phase = 'fix'; } }
      else return begin();
      pub();
    };
    if (ctx.onLeave) ctx.onLeave(() => { if (ft) ft.destroy(); if (fb) fb.destroy(); });
    begin();
  }

  /* =====================================================================================================
     7  Geobrett-Fuchs (AB III)
     ===================================================================================================== */
  /** alle Parallelogramme auf einem n × n-Brett nach Art: quadrat · raute (gleiche Seiten, schief) · rechteck (rechte Winkel, ungleiche Seiten) */
  const PARA = {};
  function paras(n) {
    if (PARA[n]) return PARA[n];
    const out = { quadrat: [], raute: [], rechteck: [] }, seen = new Set();
    for (let ux = -n; ux <= n; ux++) for (let uy = -n; uy <= n; uy++) for (let vx = -n; vx <= n; vx++) for (let vy = -n; vy <= n; vy++) {
      if (ux * vy - uy * vx <= 0) continue;
      const fig = G.norm([[0, 0], [ux, uy], [ux + vx, uy + vy], [vx, vy]]); if (!G.fits(fig, n)) continue;
      const c = G.classify(fig); if (!c || c.n !== 4) continue;
      const kind = c.name === 'quadrat' ? 'quadrat' : c.name === 'rechteck' ? 'rechteck' : c.equal ? 'raute' : null, k = G.key(fig, true);
      if (!kind || seen.has(k)) continue; seen.add(k); out[kind].push(fig);
    }
    return (PARA[n] = out);
  }
  /** Zahl verschieden großer Quadrate auf einem n × n-Brett */
  const squareSizes = n => new Set(paras(n).quadrat.map(G.area2)).size;
  /** Zahl verschiedener Dreiecke auf einem n × n-Brett (gedreht und gespiegelt zählen einmal) */
  const TRI = {};
  function triangles(n) { if (TRI[n]) return TRI[n]; const pegs = [], seen = new Set(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) pegs.push([x, y]); for (let i = 0; i < pegs.length; i++) for (let j = i + 1; j < pegs.length; j++) for (let k = j + 1; k < pegs.length; k++) { const t = [pegs[i], pegs[j], pegs[k]]; if (G.area2(t)) seen.add(G.canon(t, 'all')); } return (TRI[n] = seen.size); }
  const FO = ['quadrate', 'dreiecke', 'flaeche', 'finde', 'warum', 'gleich'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'quadrate') { const n = rng.pick([3, 4, 5]), v = { s: squareSizes(n) }; return { key: 'quadrate' + n, kind, prompt: T('fx.quadrate.p'), data: { n, vars: v }, answerType: 'number', solution: v.s, maxLen: 2, hints: [hint(1, 'fx.quadrate.h1', v, {}), hint(2, 'fx.quadrate.h2', v, {})], meta }; }
      if (kind === 'dreiecke') { const n = 3, v = { s: triangles(n) }; return { key: 'dreiecke' + n, kind, prompt: T('fx.dreiecke.p'), data: { n, vars: v }, answerType: 'number', solution: v.s, maxLen: 2, hints: [hint(1, 'fx.dreiecke.h1', v, {}), hint(2, 'fx.dreiecke.h2', v, {})], meta }; }
      if (kind === 'flaeche') { const fig = poly(rng, 5, rng.int(4, 5), { slant: true, even: true, min2: 6 }), v = { s: G.area2(fig) / 2 }; return { key: 'flaeche' + str(fig), kind, prompt: T('fx.flaeche.p'), data: { fig, n: 5, vars: v }, answerType: 'number', solution: v.s, maxLen: 2, hints: [hint(1, 'fx.flaeche.h1', v, {}), hint(2, 'fx.flaeche.h2', v, {})], meta }; }
      if (kind === 'finde') {
        const P = paras(4), n = rng.int(2, 4), sq = rng.shuffle(P.quadrat.filter(f => rng.chance(0.75) ? G.classify(f).tilted || G.area2(f) > 2 : true)), good = [], bad = [];
        for (const f of sq) if (good.length < n && !good.some(x => G.same(x, f, 'shift'))) good.push(f);
        for (const f of rng.shuffle(P.raute.concat(P.rechteck))) if (bad.length < 6 - n && !bad.some(x => G.same(x, f, 'shift'))) bad.push(f);
        const cards = rng.shuffle(good.concat(bad)).map(f => place(f, 4, rng)), sol = cards.map((c, i) => (G.classify(c).name === 'quadrat' ? i : -1)).filter(i => i >= 0), v = { n: sol.length };
        return { key: 'finde' + sol.join('') + ':' + str(cards[0]) + str(cards[1]), kind, prompt: T('fx.finde.p'), data: { cards, n: 4, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fx.finde.h1', v, {}), hint(2, 'fx.finde.h2', v, { show: true })], meta };
      }
      if (kind === 'warum') {
        const why = rng.pick(['ja', 'raute', 'rechteck']), P = paras(5), pool = why === 'ja' ? P.quadrat.filter(f => G.classify(f).tilted) : why === 'raute' ? P.raute : P.rechteck.filter(f => G.classify(f).tilted || rng.chance(0.3));
        const fig = place(rng.pick(pool), 5, rng), order = rng.shuffle(['ja', 'raute', 'rechteck']);
        return { key: 'warum' + str(fig) + order[0], kind, prompt: T('fx.warum.p'), data: { fig, n: 5, why, vars: {} }, answerType: 'choice', solution: why, choices: order.map(o => ({ value: o, label: T('fx.warum.' + o) })), hints: [hint(1, 'fx.warum.h1', {}, {}), hint(2, 'fx.warum.h2.' + why, {}, {})], meta };
      }
      // gleich: Figuren mit derselben Fläche wie die blaue Figur
      for (;;) {
        const target = poly(rng, 4, rng.int(3, 4), { min2: 4, max2: 10 }), a2 = G.area2(target), n = rng.int(2, 3), cards = [];
        for (let tries = 0; tries < 400 && cards.length < 6; tries++) { const f = poly(rng, 4, rng.int(3, 4), { min2: 2, max2: 14 }), same = G.area2(f) === a2, have = cards.filter(c => G.area2(c) === a2).length; if (cards.some(c => G.same(c, f, 'all')) || G.same(f, target, 'all') || (same ? have >= n : cards.length - have >= 6 - n || Math.abs(G.area2(f) - a2) > 3)) continue; cards.push(f); }
        if (cards.length < 6) continue;
        const order = rng.shuffle(cards), sol = order.map((c, i) => (G.area2(c) === a2 ? i : -1)).filter(i => i >= 0), v = { n: sol.length, a: G.fmtArea(a2) };
        return { key: 'gleich' + str(target) + ':' + sol.join(''), kind, prompt: T('fx.gleich.p'), data: { target, cards: order, n: 4, a2, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fx.gleich.h1', v, {}), hint(2, 'fx.gleich.h2', v, { show: true })], meta };
      }
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'warum') return res(ans === task.solution);
      if (k === 'finde' || k === 'gleich') return res(ans.length === task.solution.length && ans.every((x, i) => x === task.solution[i]));
      return res(Number(ans) === task.solution);
    },
    brief: ans => (Array.isArray(ans) ? (ans.length ? 'Bretter ' + ans.map(i => i + 1).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { quadrate: 'Verschieden große Quadrate auf dem Brett ' + d.n + ' × ' + d.n, dreiecke: 'Verschiedene Dreiecke auf dem Brett 3 × 3', flaeche: 'Fläche einer Figur mit schrägen Seiten', finde: 'Finde alle Quadrate (auch schräge)', warum: 'Begründe: Quadrat oder nicht', gleich: 'Finde alle gleich großen Figuren' }[task.kind]; },
    praise: task => T('fx.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'quadrate' || k === 'dreiecke') { const b = host(); cur.wrap.append(panel(null, b)); cur.wrap.classList.add('f3-num'); cur.b = board(b, { n: d.n }); }
      else if (k === 'flaeche' || k === 'warum') { const a = host(); cur.wrap.append(panel(null, a)); show(a, d.fig, d.n, BLUE, { small: false }); }
      else {
        cur.sel = [];
        const btns = d.cards.map((c, i) => { const b = h('button', { type: 'button', class: 'btn f3-card', 'aria-pressed': 'false', 'aria-label': T('card', { i: i + 1 }), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }); show(b, c, d.n, k === 'gleich' ? GREEN : 0); return b; });
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        if (k === 'gleich') { const a = host(); cur.wrap.append(panel(T('blue'), a)); show(a, d.target, d.n, BLUE); }
        cur.wrap.append(h('div', { class: 'f3-cards', role: 'group' }, btns));
      }
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     Erweiterung 1.1 (W-F3): Gleiche Fläche – anderer Umfang (Brücke F8)
     ===================================================================================================== */
  /** Vorlagen mit waagerechten und senkrechten Seiten (Fläche in Kästchen, Umfang); zu jeder gibt es auf dem 5er-Brett
      eine Figur mit gleicher Fläche und anderem Umfang */
  const GF = [
    [[0, 0], [2, 0], [2, 2], [0, 2]], [[0, 0], [4, 0], [4, 1], [0, 1]], [[0, 0], [3, 0], [3, 2], [0, 2]], [[0, 0], [2, 0], [2, 3], [0, 3]],
    [[0, 0], [4, 0], [4, 2], [0, 2]], [[0, 0], [3, 0], [3, 3], [0, 3]], [[0, 0], [1, 0], [1, 2], [3, 2], [3, 3], [0, 3]], [[0, 0], [2, 0], [2, 1], [3, 1], [3, 3], [0, 3]],
    [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]], [[0, 0], [2, 0], [2, 2], [3, 2], [3, 3], [0, 3]]
  ];
  /** Musterlösung: anderes Rechteck oder Treppenform gleicher Fläche (auf dem 5er-Brett, Umfang anders) */
  function otherFig(fig) {
    const a2 = G.area2(fig), A = a2 / 2, p = perimeter(fig), cand = [];
    for (let w = 1; w <= 4; w++) for (let hh = 1; hh <= 4; hh++) if (w * hh === A) cand.push([[0, 0], [w, 0], [w, hh], [0, hh]]);
    for (let w = 2; w <= 4; w++) for (let hh = 2; hh <= 4; hh++)           // Rechteck, an einer Ecke ein Rechteck weggenommen
      for (let cw = 1; cw < w; cw++) for (let ch = 1; ch < hh; ch++) if (w * hh - cw * ch === A) cand.push([[0, 0], [w - cw, 0], [w - cw, ch], [w, ch], [w, hh], [0, hh]]);
    return cand.find(c => perimeter(c) !== p) || null;
  }
  const gleichflaeche = {
    generate(level, lp, rng) {
      for (;;) {
        const base = rng.pick(GF), fig = G.norm(G.rotate(base, rng.int(0, 3))), sol = otherFig(fig);
        if (!sol) continue;
        const v = { a: G.fmtArea(G.area2(fig)), p: perimeter(fig), p2: perimeter(sol) };
        return { key: 'gf' + str(fig), prompt: T('gf.p', v), data: { fig, n: 5, a2: G.area2(fig), p: perimeter(fig), vars: v }, answerType: 'component', solution: sol,
          hints: [hint(1, 'gf.h1', v, {}), hint(2, 'gf.h2', v, { show: true })], meta: { ab: 'II', competence: 'umfang' } };
      }
    },
    check(task, ans) {
      const d = task.data;
      if (!ans || !ans.fig) return res(false, ans && ans.open ? 'FIGUR_OFFEN' : undefined);
      if (!G.simple(ans.fig)) return res(false);
      const p = perimeter(ans.fig);
      if (G.area2(ans.fig) !== d.a2) return res(false, 'FLAECHE_UNGLEICH');
      if (p == null) return res(false, 'UMFANG_SCHRAEG');
      return p === d.p ? res(false, 'UMFANG_GLEICH') : res(true);
    },
    brief: briefFig,
    solve: task => ({ fig: task.solution, open: false }),
    label: task => 'Gleiche Fläche ' + task.data.vars.a + ', Umfang nicht ' + task.data.p,
    praise: (task, ctx) => T('gf.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, a = host(), b = host(), out = h('p', { class: 'f3-live', 'aria-live': 'polite' });
      mount(stage, ctx);
      cur.wrap.append(panel(T('template'), a, h('p', { class: 'f3-live', text: info(d.fig) })), panel(T('yours'), b, out));
      show(a, d.fig, d.n, BLUE);
      cur.b = board(b, { n: d.n, single: true });
      const upd = () => { const v = cur.b.getValue(), f = v.figures[0]; out.textContent = f ? info(f) : T('gf.leer'); };
      cur.b.on('change', upd); upd();
    },
    input: (entry, task, submit) => doneInput(entry, submit, answer),
    applyHint(hi, task) { if ((hi.action || {}).show) playSolution(task.solution); },
    resultText: resultText('gleichflaeche')
  };

  LA.app = { modes: { frei: { free: frei }, nachspannen, formen, spiegeln, flaechen, diktat: { free: diktat }, forscher, gleichflaeche }, FORMS, paras, squareSizes, triangles, straight, poly, perimeter, otherFig, GF };
})(typeof globalThis !== 'undefined' ? globalThis : this);
