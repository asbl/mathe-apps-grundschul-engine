/* F8 Fläche und Umfang – App-Karte F8 in LERNAPPS_ERWEITERUNG.md (X4).
   Flächeninhalt als Anzahl gleicher Einheitsquadrate (auslegen → zählen → bei Rechtecken Reihen · Spalten),
   Umfang als Länge des Randes (Rand ablaufen); Verwechslung beider Größen gezielt bearbeiten; cm² und m².
   Figuren sind Polyominos: Liste von Kästchen [x, y]. Fläche = Anzahl, Umfang = Kästchenkanten zwischen Figur und
   Nicht-Figur (auch an Löchern). Übungsformen: auslegen · rand · situation · rechteck · gleich · wasPassiert ·
   schaetzen · einheit · werkstatt (frei) · bauen (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const NS = 'http://www.w3.org/2000/svg';
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);

  /* ---------- Polyominos (rein rechnerisch) ---------- */
  const K = (x, y) => x + ',' + y;
  const setOf = cells => new Set(cells.map(c => K(c[0], c[1])));
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function area(cells) { return cells.length; }
  function perimeter(cells) { const s = setOf(cells); let p = 0; for (const [x, y] of cells) for (const [dx, dy] of N4) if (!s.has(K(x + dx, y + dy))) p++; return p; }
  /** Kästchen am Rand (mindestens eine Seite grenzt an Nicht-Figur) – typischer Fehler RAND_KAESTCHEN */
  function borderCells(cells) { const s = setOf(cells); return cells.filter(([x, y]) => N4.some(([dx, dy]) => !s.has(K(x + dx, y + dy)))).length; }
  /** Ecken des Randes, an denen eine Figur nach außen zeigt (konvexe Ecken) – Fehler ECKE_DOPPELT: Umfang + konvexe Ecken */
  function convexCorners(cells) {
    const s = setOf(cells), has = (x, y) => s.has(K(x, y)); let c = 0;
    for (const [x, y] of cells) for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (!has(x + dx, y) && !has(x, y + dy)) c++;
    return c;
  }
  function bbox(cells) { const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]); return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }; }
  function connected(cells) {
    if (!cells.length) return false;
    const s = setOf(cells), seen = new Set([K(...cells[0])]), st = [cells[0]];
    while (st.length) { const [x, y] = st.pop(); for (const [dx, dy] of N4) { const k = K(x + dx, y + dy); if (s.has(k) && !seen.has(k)) { seen.add(k); st.push([x + dx, y + dy]); } } }
    return seen.size === cells.length;
  }
  /** Anzahl der Löcher (Nicht-Figur-Gebiete, die den Rahmen nicht erreichen) */
  function holes(cells) {
    const s = setOf(cells), b = bbox(cells), seen = new Set(); let n = 0;
    for (let y = b.y0 - 1; y <= b.y1 + 1; y++) for (let x = b.x0 - 1; x <= b.x1 + 1; x++) {
      if (s.has(K(x, y)) || seen.has(K(x, y))) continue;
      let outside = false; const st = [[x, y]]; seen.add(K(x, y));
      while (st.length) {
        const [a, c] = st.pop(); if (a <= b.x0 - 1 || a >= b.x1 + 1 || c <= b.y0 - 1 || c >= b.y1 + 1) outside = true;
        for (const [dx, dy] of N4) { const nx = a + dx, ny = c + dy, k = K(nx, ny); if (nx < b.x0 - 1 || nx > b.x1 + 1 || ny < b.y0 - 1 || ny > b.y1 + 1 || s.has(k) || seen.has(k)) continue; seen.add(k); st.push([nx, ny]); }
      }
      if (!outside) n++;
    }
    return n;
  }
  /** Randwege: geschlossene Wege entlang der Randkanten (Figur liegt rechts in Laufrichtung, im Uhrzeigersinn). Für die Ameise. */
  function boundaryLoops(cells) {
    const s = setOf(cells), out = new Map(), edges = [];
    const add = (a, b) => { const e = { a, b, used: false }; edges.push(e); const k = K(a[0], a[1]); (out.get(k) || out.set(k, []).get(k)).push(e); };
    for (const [x, y] of cells) {
      if (!s.has(K(x, y - 1))) add([x, y], [x + 1, y]);
      if (!s.has(K(x + 1, y))) add([x + 1, y], [x + 1, y + 1]);
      if (!s.has(K(x, y + 1))) add([x + 1, y + 1], [x, y + 1]);
      if (!s.has(K(x - 1, y))) add([x, y + 1], [x, y]);
    }
    const loops = [];
    for (const e0 of edges) {
      if (e0.used) continue;
      const loop = [e0.a]; let e = e0;
      while (e && !e.used) { e.used = true; loop.push(e.b); e = (out.get(K(e.b[0], e.b[1])) || []).find(x => !x.used); }
      loops.push(loop);
    }
    return loops;
  }
  /** Zufällige Figur ohne Loch: wächst von einem Kästchen aus innerhalb von w × hgt */
  function grow(rng, n, w, hgt) {
    for (;;) {
      const cells = [[rng.int(0, w - 1), rng.int(0, hgt - 1)]], s = setOf(cells);
      let guard = 0;
      while (cells.length < n && guard++ < 500) {
        const [x, y] = rng.pick(cells), [dx, dy] = rng.pick(N4), nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= hgt || s.has(K(nx, ny))) continue;
        cells.push([nx, ny]); s.add(K(nx, ny));
      }
      if (cells.length === n && !holes(cells)) return norm(cells);
    }
  }
  const norm = cells => { const b = bbox(cells); return cells.map(([x, y]) => [x - b.x0, y - b.y0]).sort((p, q) => p[1] - q[1] || p[0] - q[0]); };
  const rect = (w, hgt, x0, y0) => { const c = []; for (let y = 0; y < hgt; y++) for (let x = 0; x < w; x++) c.push([x + (x0 || 0), y + (y0 || 0)]); return c; };
  const union = (...parts) => { const s = new Set(), out = []; for (const p of parts) for (const c of p) if (!s.has(K(c[0], c[1]))) { s.add(K(c[0], c[1])); out.push(c); } return norm(out); };
  /** Zusammengesetzte Figur aus zwei oder drei Rechtecken (L, T, U, Treppe) */
  function composite(rng) {
    const kind = rng.pick(['L', 'T', 'U', 'S']);
    const a = rng.int(2, 4), b = rng.int(2, 4), c = rng.int(2, 4), d = rng.int(1, 3);
    if (kind === 'L') return { kind, cells: union(rect(a + c, b), rect(a, d + b, 0, 0)) };
    if (kind === 'T') return { kind, cells: union(rect(2 * a + 1, b), rect(1 + (a > 2 ? 1 : 0), c + b, a, 0)) };
    if (kind === 'U') return { kind, cells: union(rect(a + 2 * d + 1, b), rect(d, c + b, 0, 0), rect(d, c + b, a + d + 1, 0)) };
    return { kind, cells: union(rect(a, b), rect(a + c, d, 0, b), rect(a + c + 1, 1, 0, b + d)) };
  }
  const code = (ans, sol, kind, cells) => {          // Diagnose bei Fläche oder Umfang
    const A = area(cells), P = perimeter(cells);
    if (ans === sol) return null;
    if (kind === 'area' && ans === P) return 'FLAECHE_UMFANG';
    if (kind === 'perim') {
      if (ans === A) return 'FLAECHE_UMFANG';
      if (ans === borderCells(cells)) return 'RAND_KAESTCHEN';
      if (ans === P + convexCorners(cells)) return 'ECKE_DOPPELT';
    }
    return 'SONST';
  };
  /** Der Umfang unterscheidet sich von Fläche, Randkästchen und Umfang + Ecken (Lösung und Diagnose eindeutig).
      Sind Fläche und Randkästchen gleich (schmale Figuren), gilt die Antwort als Verwechslung von Fläche und Umfang. */
  const distinct = cells => { const P = perimeter(cells), E = P + convexCorners(cells); return P !== area(cells) && P !== borderCells(cells) && E !== area(cells) && E !== borderCells(cells); };

  /* ---------- Darstellung: Kästchenpapier mit Figur ---------- */
  let cur = null;
  /** opts: cells, cell (px), lay (Kästchen antippen = Quadrat legen), edges (Randkanten antippen), grid (Rahmen w × h), fill, cls */
  function figure(container, cells, opts) {
    const o = Object.assign({ cell: 44, lay: false, edges: false, pad: 1, fill: true }, opts);
    const b = cells.length ? bbox(cells) : { x0: 0, y0: 0, x1: 0, y1: 0 };
    const W = (o.grid ? o.grid[0] : b.x1 + 1) + 2 * o.pad, H = (o.grid ? o.grid[1] : b.y1 + 1) + 2 * o.pad, c = o.cell;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'f8-fig' + (o.cls ? ' ' + o.cls : '')); svg.setAttribute('viewBox', '0 0 ' + W * c + ' ' + H * c);
    svg.setAttribute('width', W * c); svg.setAttribute('height', H * c); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', T('fig.aria', { n: cells.length }));
    const st = { svg, laid: new Set(), marked: new Set(), cells, o };
    const P = v => (v + o.pad) * c;
    st.draw = () => {
      let s = '';
      for (let x = 0; x <= W; x++) s += `<line class="f8-grid" x1="${x * c}" y1="0" x2="${x * c}" y2="${H * c}"/>`;
      for (let y = 0; y <= H; y++) s += `<line class="f8-grid" x1="0" y1="${y * c}" x2="${W * c}" y2="${y * c}"/>`;
      for (const [x, y] of st.cells) s += `<rect class="f8-cell${o.fill ? '' : ' is-empty'}${st.laid.has(K(x, y)) ? ' is-laid' : ''}" data-k="${K(x, y)}" x="${P(x)}" y="${P(y)}" width="${c}" height="${c}"/>`;
      for (const [x, y] of st.cells) if (st.laid.has(K(x, y))) s += `<rect class="f8-tile" x="${P(x) + 3}" y="${P(y) + 3}" width="${c - 6}" height="${c - 6}" rx="3"/>`;
      const loops = boundaryLoops(st.cells);
      for (const L of loops) s += `<polyline class="f8-rand" points="${L.map(p => P(p[0]) + ',' + P(p[1])).join(' ')}"/>`;
      if (o.edges) for (const L of loops) for (let i = 1; i < L.length; i++) { const a = L[i - 1], bb = L[i], k = a.join(',') + '-' + bb.join(','); s += `<line class="f8-edge${st.marked.has(k) ? ' is-marked' : ''}" data-e="${k}" x1="${P(a[0])}" y1="${P(a[1])}" x2="${P(bb[0])}" y2="${P(bb[1])}"/>`; }
      if (st.ant) s += `<circle class="f8-ant" cx="${st.ant.x}" cy="${st.ant.y}" r="${c * 0.22}"/>`;
      svg.innerHTML = s;
      if (st.onDraw) st.onDraw(st);
    };
    svg.addEventListener('click', e => {
      const t = e.target;
      if (o.lay && t.dataset.k) { const k = t.dataset.k; if (st.laid.has(k)) st.laid.delete(k); else st.laid.add(k); st.draw(); }
      else if (o.edges && t.dataset.e) { const k = t.dataset.e; if (st.marked.has(k)) st.marked.delete(k); else st.marked.add(k); st.draw(); }
      else if (o.toggle) { const r = svg.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * W) - o.pad, y = Math.floor((e.clientY - r.top) / r.height * H) - o.pad; if (x >= 0 && y >= 0 && x < W - 2 * o.pad && y < H - 2 * o.pad) o.toggle(x, y); }
    });
    /** Ameise läuft den Rand ab und zählt Kästchenlängen */
    st.walk = (onStep, done) => {
      const loops = boundaryLoops(st.cells), path = []; for (const L of loops) for (let i = 1; i < L.length; i++) path.push([L[i - 1], L[i], i === 1]);
      let i = 0, n = 0;
      const step = () => {
        if (!svg.isConnected) return;
        if (i >= path.length) { st.ant = null; st.draw(); if (onStep) onStep(n); if (done) done(n); return; }
        const [a, bb] = path[i++]; n++; st.ant = { x: P(bb[0]), y: P(bb[1]) }; st.marked.add(a.join(',') + '-' + bb.join(','));
        st.draw(); if (onStep) onStep(n);
        st.timer = setTimeout(step, LA.reducedMotion ? 60 : 280);
      };
      step();
    };
    container.append(svg);
    st.draw();
    return st;
  }
  const cellPx = cells => { const b = bbox(cells), m = Math.max(b.x1 + 3, (b.y1 + 3) * 1.4); return Math.max(30, Math.min(52, Math.floor(560 / m))); };

  function mount(stage, ctx, cells, opts) {
    const wrap = h('div', { class: 'f8-mat' }), info = h('p', { class: 'f8-info', 'aria-live': 'polite' });
    stage.append(wrap);
    const fig = figure(wrap, cells, Object.assign({ cell: cellPx(cells) }, opts));
    wrap.append(info);
    cur = { wrap, fig, info, stage, ctx };
    ctx.onLeave(() => clearTimeout(fig.timer));
    return cur;
  }

  /* =====================================================================================================
     1  Auslegen und zählen (P1, AB I) – Stufe 1 einfache Figuren, Stufe 4 zusammengesetzte Figuren
     ===================================================================================================== */
  function figFor(level, lp, rng) {
    if (level === 4) { for (;;) { const f = composite(rng); if (f.cells.length <= 28 && distinct(f.cells)) return f; } }
    for (;;) {
      const n = lp === 'F' ? rng.int(4, 9) : rng.int(5, 14), cells = rng.chance(0.3) ? rect(rng.int(2, 4), rng.int(2, 4)) : grow(rng, n, 5, 4);
      if (distinct(cells)) return { kind: 'frei', cells };
    }
  }
  const unitA = level => (level >= 3 ? T('u.cm2') : T('u.kaestchen'));
  const auslegen = {
    generate(level, lp, rng) {
      const f = figFor(level, lp, rng), A = area(f.cells), v = { a: A, u: unitA(level) };
      return { key: 'au' + level + ':' + f.cells.map(c => c.join('.')).join('|'), kind: f.kind, prompt: T(level === 4 ? 'au.p4' : 'au.p'), data: { cells: f.cells, A, P: perimeter(f.cells), vars: v },
        answerType: 'number', solution: A, maxLen: 2, unit: T('u.kaestchen'),
        hints: [hint(1, level === 4 ? 'au.h1.4' : 'au.h1', v, {}), hint(2, 'au.h2', v, { lay: true })], meta: { ab: 'I', competence: 'flaeche' } };
    },
    check: (task, ans) => { const c = code(Number(ans), task.solution, 'area', task.data.cells); return c ? res(false, c === 'SONST' ? null : c) : res(true); },
    solve: task => task.solution,
    label: task => 'Fläche zählen (' + task.data.A + ')',
    praise: task => T('au.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx, task.data.cells, { lay: true }); cur.fig.onDraw = st => { cur.info.textContent = st.laid.size ? T('au.gelegt', { n: st.laid.size }) : T('au.tipp'); }; cur.fig.draw(); },
    applyHint(hi, task) { if ((hi.action || {}).lay) { for (const [x, y] of task.data.cells) cur.fig.laid.add(K(x, y)); cur.fig.draw(); } },
    resultText: resultText('auslegen')
  };

  /* =====================================================================================================
     2  Rand ablaufen (P1, AB I): Umfang in Kästchenlängen
     ===================================================================================================== */
  const rand = {
    generate(level, lp, rng) {
      const f = figFor(level === 2 ? 1 : level, lp, rng), P = perimeter(f.cells), v = { p: P };
      return { key: 'ra' + level + ':' + f.cells.map(c => c.join('.')).join('|'), kind: f.kind, prompt: T('ra.p'), data: { cells: f.cells, A: area(f.cells), P, vars: v },
        answerType: 'number', solution: P, maxLen: 2,
        hints: [hint(1, 'ra.h1', v, {}), hint(2, 'ra.h2', v, { ant: true })], meta: { ab: 'I', competence: 'umfang' } };
    },
    check: (task, ans) => { const c = code(Number(ans), task.solution, 'perim', task.data.cells); return c ? res(false, c === 'SONST' ? null : c) : res(true); },
    solve: task => task.solution,
    label: task => 'Umfang zählen (' + task.data.P + ')',
    praise: task => T('ra.ok', task.data.vars),
    render(stage, task, ctx) {
      mount(stage, ctx, task.data.cells, { edges: true });
      cur.fig.onDraw = st => { cur.info.textContent = st.marked.size ? T('ra.markiert', { n: st.marked.size }) : T('ra.tipp'); };
      cur.fig.draw();
    },
    applyHint(hi) { if ((hi.action || {}).ant) { cur.fig.marked.clear(); cur.fig.walk(n => { cur.info.textContent = T('ra.ameise', { n }); }); } },
    resultText: resultText('rand')
  };

  /* =====================================================================================================
     3  Fläche oder Umfang? (AB II): Situationen zuordnen
     ===================================================================================================== */
  const SIT = { zaun: 'u', teppich: 'f', rahmen: 'u', fliesen: 'f', lichter: 'u', rasen: 'f', borte: 'u', stoff: 'f', wand: 'f', band: 'u', laufen: 'u', folie: 'f' };
  const situation = {
    generate(level, lp, rng) {
      const s = rng.pick(Object.keys(SIT)), sol = SIT[s], v = { s: T('si.' + s) };
      return { key: 'si' + s, kind: sol, prompt: T('si.p', v), data: { s, vars: v }, answerType: 'choice', solution: sol,
        choices: [{ value: 'f', label: T('w.flaeche') }, { value: 'u', label: T('w.umfang') }],
        hints: [hint(1, 'si.h1', v, {}), hint(2, 'si.h2.' + sol, v, {})], meta: { ab: 'II', competence: 'unterscheiden' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, 'FLAECHE_UMFANG')),
    solve: task => task.solution,
    label: task => 'Situation: ' + task.data.s,
    praise: task => T('si.ok.' + task.solution, task.data.vars),
    render(stage, task, ctx) { const wrap = h('div', { class: 'f8-mat' }); stage.append(wrap); cur = { wrap }; wrap.append(h('div', { class: 'f8-sit', text: task.data.vars.s })); },
    resultText: resultText('situation')
  };

  /* =====================================================================================================
     4  Rechtecke rechnen (AB I): Reihen · Spalten; nur erste Reihe und Spalte eingezeichnet
     ===================================================================================================== */
  const rechteck = {
    generate(level, lp, rng) {
      for (;;) {
        const w = rng.int(lp === 'F' ? 2 : 3, lp === 'F' ? 6 : 9), hh = rng.int(2, lp === 'F' ? 5 : 7);
        if (w * hh === 2 * (w + hh)) continue;
        const v = { w, h: hh, a: w * hh, p: 2 * (w + hh) };
        return { key: 're' + w + 'x' + hh, kind: 'r', prompt: T('re.p', v), data: { w, h: hh, cells: rect(w, hh), vars: v }, answerType: 'number', solution: w * hh, maxLen: 2,
          hints: [hint(1, 're.h1', v, {}), hint(2, 're.h2', v, { lay: true })], meta: { ab: 'I', competence: 'rechnen' } };
      }
    },
    check: (task, ans) => { const n = Number(ans), d = task.data; return n === task.solution ? res(true) : n === 2 * (d.w + d.h) ? res(false, 'FLAECHE_UMFANG') : res(false); },
    solve: task => task.solution,
    label: task => 'Rechteck ' + task.data.w + ' · ' + task.data.h,
    praise: task => T('re.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx, d.cells, { fill: false });
      // nur die erste Reihe und die erste Spalte als Quadrate zeigen
      for (const [x, y] of d.cells) if (x === 0 || y === 0) cur.fig.laid.add(K(x, y));
      cur.fig.draw(); cur.info.textContent = T('re.info');
    },
    applyHint(hi, task) { if ((hi.action || {}).lay) { for (const [x, y] of task.data.cells) cur.fig.laid.add(K(x, y)); cur.fig.draw(); } },
    resultText: resultText('rechteck')
  };

  /* =====================================================================================================
     5  Gleiche Fläche – anderer Umfang (AB II): zwei Figuren gleicher Fläche
     ===================================================================================================== */
  const gleich = {
    generate(level, lp, rng) {
      for (;;) {
        const n = rng.int(6, 12), a = rng.chance(0.4) ? (() => { const w = rng.pick([2, 3, 4]); return n % w ? null : rect(w, n / w); })() : grow(rng, n, 5, 4);
        if (!a) continue;
        const b = grow(rng, n, 6, 3), pa = perimeter(a), pb = perimeter(b), sol = pa > pb ? 'a' : pb > pa ? 'b' : 'g';
        if (sol === 'g' && !rng.chance(0.3)) continue;
        const v = { n, pa, pb };
        return { key: 'gl' + n + ':' + pa + ':' + pb + ':' + a.length + b.map(c => c.join('')).join(''), kind: sol, prompt: T('gl.p'), data: { a, b, vars: v }, answerType: 'choice', solution: sol,
          choices: [{ value: 'a', label: T('gl.a') }, { value: 'b', label: T('gl.b') }, { value: 'g', label: T('gl.g') }],
          hints: [hint(1, 'gl.h1', v, {}), hint(2, 'gl.h2', v, {})], meta: { ab: 'II', competence: 'unterscheiden' } };
      }
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, ans === 'g' ? 'FLAECHE_UMFANG' : null)),
    solve: task => task.solution,
    label: task => 'gleiche Fläche ' + task.data.vars.n + ', Umfang ' + task.data.vars.pa + '/' + task.data.vars.pb,
    praise: task => T('gl.ok', task.data.vars),
    render(stage, task, ctx) {
      const wrap = h('div', { class: 'f8-mat f8-two' }); stage.append(wrap);
      const ca = h('figure', { class: 'f8-cap' }), cb = h('figure', { class: 'f8-cap' });
      wrap.append(ca, cb);
      const px = Math.min(cellPx(task.data.a), cellPx(task.data.b), 34);
      figure(ca, task.data.a, { cell: px }); ca.append(h('figcaption', { text: 'A' }));
      figure(cb, task.data.b, { cell: px }); cb.append(h('figcaption', { text: 'B' }));
      cur = { wrap };
    },
    resultText: resultText('gleich')
  };

  /* =====================================================================================================
     6  Was passiert, wenn …? (AB III): ein Quadrat an der Ecke / in der Mitte einer Seite wegnehmen oder anlegen
     ===================================================================================================== */
  const OPS = ['eckeWeg', 'seiteWeg', 'anlegen', 'einbuchtung'];
  const CH = ['groesser', 'kleiner', 'gleich'];
  const cmp = (a, b) => (a > b ? 'groesser' : a < b ? 'kleiner' : 'gleich');
  const wasPassiert = {
    generate(level, lp, rng) {
      const op = rng.pick(OPS), ask = rng.chance(0.65) ? 'u' : 'f', w = rng.int(3, 5), hh = rng.int(3, 4);
      let before = rect(w, hh), after, mark;
      if (op === 'eckeWeg') { mark = [w - 1, 0]; after = before.filter(c => !(c[0] === mark[0] && c[1] === mark[1])); }
      else if (op === 'seiteWeg') { mark = [rng.int(1, w - 2), 0]; after = before.filter(c => !(c[0] === mark[0] && c[1] === mark[1])); }
      else if (op === 'anlegen') { mark = [w, rng.int(0, hh - 1)]; after = before.concat([mark]); }
      else { before = before.filter(c => !(c[0] === w - 1 && c[1] === 0)); mark = [w - 1, 0]; after = rect(w, hh); }
      const sol = ask === 'u' ? cmp(perimeter(after), perimeter(before)) : cmp(area(after), area(before));
      const v = { q: T('wp.q.' + ask), op: T('wp.op.' + op), pa: perimeter(before), pb: perimeter(after), fa: area(before), fb: area(after) };
      return { key: 'wp' + op + ask + w + hh + mark.join(''), kind: op + ':' + ask, prompt: T('wp.p', v), data: { op, ask, before, after, mark, other: ask === 'u' ? cmp(area(after), area(before)) : cmp(perimeter(after), perimeter(before)), vars: v },
        answerType: 'choice', solution: sol, choices: CH.map(c => ({ value: c, label: T('wp.' + c) })),
        hints: [hint(1, 'wp.h1.' + ask, v, {}), hint(2, 'wp.h2.' + ask, v, { show: true })], meta: { ab: 'III', competence: 'unterscheiden' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, ans === task.data.other ? 'FLAECHE_UMFANG' : null)),
    solve: task => task.solution,
    label: task => task.data.op + ' → ' + (task.data.ask === 'u' ? 'Umfang' : 'Fläche'),
    praise: task => T('wp.ok.' + task.data.ask + '.' + task.solution, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, wrap = h('div', { class: 'f8-mat f8-two' }); stage.append(wrap);
      const ca = h('figure', { class: 'f8-cap' }), cb = h('figure', { class: 'f8-cap' }); wrap.append(ca, cb);
      const grid = [6, 4];
      const fa = figure(ca, d.before, { cell: 34, grid }); ca.append(h('figcaption', { text: T('wp.vorher') }));
      const fb = figure(cb, d.after, { cell: 34, grid }); cb.append(h('figcaption', { text: T('wp.nachher') }));
      const m = d.op === 'anlegen' || d.op === 'einbuchtung' ? fb : fa; m.laid.add(K(d.mark[0], d.mark[1])); m.draw();
      cur = { wrap, fa, fb, info: h('p', { class: 'f8-info' }) }; wrap.append(cur.info);
    },
    applyHint(hi, task) { if ((hi.action || {}).show) { const v = task.data.vars; cur.info.textContent = task.data.ask === 'u' ? T('wp.zahlen.u', v) : T('wp.zahlen.f', v); for (const f of [cur.fa, cur.fb]) { f.o.edges = true; f.draw(); } } },
    resultText: resultText('wasPassiert')
  };

  /* =====================================================================================================
     7  cm² und m² schätzen (AB II) · Einheit wählen (cm statt cm²: EINHEIT_QUADRAT)
     ===================================================================================================== */
  const OBJ = [['briefmarke', 6, 'cm²'], ['handy', 80, 'cm²'], ['heft', 600, 'cm²'], ['tafelchen', 300, 'cm²'], ['buch', 400, 'cm²'], ['tisch', 1, 'm²'], ['tuer', 2, 'm²'], ['tafel', 4, 'm²'], ['zimmer', 60, 'm²'], ['turnhalle', 400, 'm²'], ['fussball', 7000, 'm²'], ['fingernagel', 1, 'cm²']];
  const schaetzen = {
    generate(level, lp, rng) {
      const [o, n, u] = rng.pick(OBJ), other = u === 'cm²' ? 'm²' : 'cm²', fmt = (x, uu) => LA.fmt(x) + ' ' + uu;
      const wrong1 = fmt(n, other), wrong2 = fmt(n * 100, u), right = fmt(n, u);
      const opts = rng.shuffle([right, wrong1, wrong2]), v = { o: T('ob.' + o), r: right };
      return { key: 'sc' + o + opts.join(''), kind: u, prompt: T('sc.p', v), data: { o, vars: v }, answerType: 'choice', solution: right,
        choices: opts.map(x => ({ value: x, label: x })), hints: [hint(1, 'sc.h1', v, {}), hint(2, 'sc.h2.' + (u === 'cm²' ? 'cm' : 'm'), v, {})], meta: { ab: 'II', competence: 'einheiten' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false)),
    solve: task => task.solution,
    label: task => 'schätzen: ' + task.data.o,
    praise: task => T('sc.ok', task.data.vars),
    render(stage, task) { const wrap = h('div', { class: 'f8-mat' }); stage.append(wrap); cur = { wrap }; wrap.append(h('div', { class: 'f8-sit', text: task.data.vars.o })); },
    resultText: resultText('schaetzen')
  };
  const EINH = ['cm', 'cm²', 'm', 'm²'];
  const einheit = {
    generate(level, lp, rng) {
      const kind = rng.pick(['f', 'f', 'u']), big = rng.chance(0.4), w = rng.int(2, 9), hh = rng.int(2, 7), u = big ? 'm' : 'cm';
      const val = kind === 'f' ? w * hh : 2 * (w + hh), sol = kind === 'f' ? u + '²' : u, v = { w, h: hh, u, val, q: T('w.' + (kind === 'f' ? 'flaeche' : 'umfang')) };
      return { key: 'ei' + kind + u + w + 'x' + hh, kind: kind + u, prompt: T('ei.p', v), data: { kind, u, vars: v }, answerType: 'choice', solution: sol,
        choices: EINH.map(e => ({ value: e, label: LA.fmt(val) + ' ' + e })), hints: [hint(1, 'ei.h1.' + kind, v, {}), hint(2, 'ei.h2.' + kind, v, {})], meta: { ab: 'I', competence: 'einheiten' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, task.data.kind === 'f' && ans === task.data.u ? 'EINHEIT_QUADRAT' : task.data.kind === 'u' && ans === task.data.u + '²' ? 'FLAECHE_UMFANG' : null)),
    solve: task => task.solution,
    label: task => 'Einheit ' + task.solution,
    praise: task => T('ei.ok', Object.assign({ e: task.solution }, task.data.vars)),
    render(stage, task, ctx) { const d = task.data.vars; mount(stage, ctx, rect(d.w, d.h), { fill: true }); cur.info.textContent = T('ei.info', d); },
    resultText: resultText('einheit')
  };

  /* =====================================================================================================
     9  Forscher (Fuchs, AB III)
     ===================================================================================================== */
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['zaun', 'zaun', 'mehr', 'loch', 'loch']), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'mehr') {
        const order = rng.shuffle(['ja', 'nein']);
        return { key: 'mehr' + order.join(''), kind, prompt: T('fo.mehr.p'), data: { vars: {} }, answerType: 'choice', solution: 'ja',
          choices: order.map(o => ({ value: o, label: T('fo.mehr.' + o) })), hints: [hint(1, 'fo.mehr.h1', {}, {}), hint(2, 'fo.mehr.h2', {}, {})], meta };
      }
      if (kind === 'loch') {
        for (;;) {
          const w = rng.int(3, 6), hh = rng.int(3, 5), hx = rng.int(1, w - 2), hy = rng.int(1, hh - 2), cells = rect(w, hh).filter(c => !(c[0] === hx && c[1] === hy));
          const extra = rng.chance(0.5) && w > 3 && hx + 1 < w - 1 ? cells.filter(c => !(c[0] === hx + 1 && c[1] === hy)) : cells;
          const P = perimeter(extra), v = { p: P, a: 2 * (w + hh), l: P - 2 * (w + hh) };
          return { key: 'loch' + w + hh + hx + hy + extra.length, kind, prompt: T('fo.loch.p'), data: { cells: extra, vars: v }, answerType: 'number', solution: P, maxLen: 2,
            hints: [hint(1, 'fo.loch.h1', v, {}), hint(2, 'fo.loch.h2', v, {})], meta };
        }
      }
      const P = rng.pick([12, 16, 20, 24, 28]), s = P / 4, v = { p: P, s, a: s * s };
      return { key: 'zaun' + P, kind, prompt: T('fo.zaun.p', v), data: { vars: v }, answerType: 'number', solution: s * s, maxLen: 3, unit: 'cm²',
        hints: [hint(1, 'fo.zaun.h1', v, {}), hint(2, 'fo.zaun.h2', v, {})], meta };
    },
    check: (task, ans) => (task.answerType === 'choice' ? res(ans === task.solution) : Number(ans) === task.solution ? res(true) : task.kind === 'loch' && Number(ans) === task.data.vars.a ? res(false, 'RAND_KAESTCHEN') : res(false)),
    solve: task => task.solution,
    label: task => 'Forscher: ' + task.kind,
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      if (task.kind === 'loch') { mount(stage, ctx, task.data.cells, { edges: true }); cur.info.textContent = T('ra.tipp'); return; }
      const wrap = h('div', { class: 'f8-mat' }); stage.append(wrap); cur = { wrap };
      if (task.kind === 'zaun') wrap.append(h('div', { class: 'f8-sit', text: T('fo.zaun.bild', task.data.vars) }));
    },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     Werkstatt (frei): Kästchen antippen → Fläche und Umfang live
     ===================================================================================================== */
  const GW = 10, GH = 6;
  function werkstatt(box, ctx) {
    box.classList.add('f8-free');
    let cells = rect(3, 2, 3, 2);
    const holder = h('div', { class: 'f8-mat' }), out = h('p', { class: 'prompt f8-live', 'aria-live': 'polite' });
    box.append(h('p', { class: 'prompt', text: T('ws.p') }), holder, out, h('div', { class: 'f8-tools' }, h('button', { type: 'button', class: 'btn f8-clear', text: T('ws.leer'), onclick: () => { cells = []; show(); } })));
    let fig;
    const show = () => {
      holder.replaceChildren();
      fig = figure(holder, cells, { cell: 46, grid: [GW, GH], pad: 0, toggle });
      out.textContent = cells.length ? T('ws.live', { a: area(cells), p: perimeter(cells) }) : T('ws.leer.info');
      LA.app.werkstatt = { cells: cells.slice(), A: area(cells), P: perimeter(cells) };
    };
    const toggle = (x, y) => { const i = cells.findIndex(c => c[0] === x && c[1] === y); if (i >= 0) cells.splice(i, 1); else cells.push([x, y]); show(); };
    LA.shell.currentText = () => out.textContent;
    show();
  }

  /* =====================================================================================================
     8  Bau-Wettstreit (zu zweit): beide bauen eine Figur aus 12 Quadraten; Punkte für den größeren bzw. kleineren Umfang
     ===================================================================================================== */
  function bauen(box, ctx) {
    box.classList.add('f8-free');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), holder = h('div', { class: 'f8-mat' }), info = h('p', { class: 'f8-info', 'aria-live': 'polite' }), ctrl = h('div', { class: 'f8-tools' }), score = h('p', { class: 'f8-score' });
    box.append(say, holder, info, ctrl, score);
    const st = { round: 0, turn: 0, goal: null, figs: [[], []], points: [0, 0] };
    const pub = () => { LA.app.bauen = JSON.parse(JSON.stringify(st)); };
    const draw = () => {
      holder.replaceChildren();
      figure(holder, st.figs[st.turn], { cell: 44, grid: [GW, GH], pad: 0, toggle: (x, y) => { const f = st.figs[st.turn], i = f.findIndex(c => c[0] === x && c[1] === y); if (i >= 0) f.splice(i, 1); else if (f.length < 12) f.push([x, y]); draw(); } });
      const f = st.figs[st.turn];
      info.textContent = T('ba.zaehler', { n: f.length });
      const okFig = f.length === 12 && connected(f);
      ctrl.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary f8-fertig', text: T('ba.fertig'), disabled: !okFig, onclick: done }));
      if (f.length === 12 && !connected(f)) info.textContent = T('ba.zusammen');
      score.textContent = T('ba.stand', { a: st.points[0], b: st.points[1] });
      pub();
    };
    const newRound = () => { st.goal = rng.pick(['gross', 'klein']); st.figs = [[], []]; st.turn = 0; say.textContent = T('ba.p.' + st.goal, { k: 1 }); draw(); };
    const done = () => {
      if (st.turn === 0) { st.turn = 1; say.textContent = T('ba.p.' + st.goal, { k: 2 }); draw(); return; }
      const p = st.figs.map(perimeter), win = p[0] === p[1] ? -1 : (st.goal === 'gross') === (p[0] > p[1]) ? 0 : 1;
      if (win >= 0) st.points[win]++;
      st.round++;
      say.textContent = T(win < 0 ? 'ba.gleich' : 'ba.sieg', { k: win + 1, a: p[0], b: p[1] });
      holder.replaceChildren();
      const two = h('div', { class: 'f8-two' }); holder.append(two);
      st.figs.forEach((f, i) => { const c = h('figure', { class: 'f8-cap' }); two.append(c); figure(c, f, { cell: 24 }); c.append(h('figcaption', { text: T('ba.kind', { k: i + 1, p: p[i] }) })); });
      info.textContent = '';
      score.textContent = T('ba.stand', { a: st.points[0], b: st.points[1] });
      ctrl.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary f8-weiter', text: T('ba.weiter'), onclick: newRound }));
      st.last = { p, win }; pub();
    };
    LA.shell.currentText = () => say.textContent;
    newRound();
  }

  LA.app = {
    area, perimeter, borderCells, convexCorners, holes, connected, boundaryLoops, grow, composite, rect, union, distinct,      // für Tests
    modes: { auslegen, rand, situation, rechteck, gleich, wasPassiert, schaetzen, einheit, werkstatt: { free: werkstatt }, bauen: { free: bauen }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
