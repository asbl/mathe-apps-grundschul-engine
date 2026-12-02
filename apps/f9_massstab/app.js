/* F9 Maßstab und Pläne – App-Karte F9 in LERNAPPS_ERWEITERUNG.md (X4).
   Vergrößern und Verkleinern im Gitter (alle Längen mit demselben Faktor), Maßstab als Verhältnis (1 : 100, 1 : 1000, 2 : 1),
   Entfernungen auf Plänen messen und umrechnen (Mess-Modul Q6, Faden für krumme Wege), Pläne lesen.
   Figuren sind Vielecke auf Gitterpunkten [x, y]. Übungsformen: vergroessern · verkleinern · detektiv · umrechnen · messen ·
   moebel · schatzkarte (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, MS = LA.Measure;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const NS = 'http://www.w3.org/2000/svg';
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const F = n => LA.fmt(n);
  const RATIO = m => '1\u00a0:\u00a0' + F(m);          // Maßstab ohne Umbruch

  /* ---------- Vielecke auf dem Gitter (rein rechnerisch) ---------- */
  /** Grundfiguren (Gitterpunkte, im Uhrzeigersinn); höchstens 4 × 4, damit sie mit 3 vergrößert noch passen */
  const SHAPES = {
    haus: [[0, 1], [1, 0], [2, 1], [2, 3], [0, 3]],
    L: [[0, 0], [1, 0], [1, 2], [3, 2], [3, 3], [0, 3]],
    pfeil: [[0, 1], [2, 1], [2, 0], [4, 2], [2, 4], [2, 3], [0, 3]],
    treppe: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2], [3, 3], [0, 3]],
    T: [[0, 0], [3, 0], [3, 1], [2, 1], [2, 3], [1, 3], [1, 1], [0, 1]],
    rechteck: [[0, 0], [3, 0], [3, 2], [0, 2]],
    dreieck: [[0, 0], [2, 2], [0, 2]],
    fahne: [[0, 0], [2, 1], [1, 1], [1, 3], [0, 3]],
    stufe: [[0, 0], [2, 0], [2, 1], [4, 1], [4, 2], [0, 2]],
    kreuz: [[1, 0], [2, 0], [2, 1], [3, 1], [3, 2], [2, 2], [2, 3], [1, 3], [1, 2], [0, 2], [0, 1], [1, 1]]
  };
  const scale = (poly, kx, ky) => poly.map(([x, y]) => [x * kx, y * (ky == null ? kx : ky)]);
  const bb = poly => { const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]); return { x0: Math.min(...xs), y0: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; };
  /** Gleichheit zweier Vielecke bis auf Verschiebung, Startpunkt und Umlaufsinn; Punkte auf geraden Kanten werden entfernt */
  function simplify(poly) {
    let p = poly.slice(); if (p.length > 1 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]) p.pop();
    let changed = true;
    while (changed && p.length > 2) {
      changed = false;
      for (let i = 0; i < p.length; i++) {
        const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
        if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) === 0) { p.splice(i, 1); changed = true; break; }
      }
    }
    return p;
  }
  function samePoly(p, q) {
    const a = simplify(p), b = simplify(q); if (a.length !== b.length || !a.length) return false;
    const A = bb(a), B = bb(b), na = a.map(([x, y]) => (x - A.x0) + ',' + (y - A.y0)), nb = b.map(([x, y]) => (x - B.x0) + ',' + (y - B.y0));
    const n = na.length;
    for (const dir of [nb, nb.slice().reverse()]) for (let s = 0; s < n; s++) if (na.every((v, i) => v === dir[(i + s) % n])) return true;
    return false;
  }
  /** Bewertung einer Abzeichnung: richtig · nur eine Richtung · addiert statt multipliziert */
  function judgeScale(orig, k, drawn) {
    if (!drawn || simplify(drawn).length < 3) return res(false);
    if (samePoly(drawn, scale(orig, k))) return res(true);
    if (samePoly(drawn, scale(orig, k, 1)) || samePoly(drawn, scale(orig, 1, k))) return res(false, 'NUR_EINE_RICHTUNG');
    const O = bb(orig), D = bb(drawn), add = k >= 1 ? 2 : -2;
    if (k !== 1 && D.w === O.w + add && D.h === O.h + add) return res(false, 'ADDIERT_STATT_MULT');
    return res(false);
  }
  /** Figur mit +2 je Länge (nur für Rechtecke und Rechtecks-Figuren eindeutig): Randpunkte nach außen verschieben */
  const added = (poly, d) => { const B = bb(poly); return poly.map(([x, y]) => [x + (x - B.x0 > B.w / 2 ? d : x - B.x0 === B.w / 2 ? d / 2 : 0), y + (y - B.y0 > B.h / 2 ? d : y - B.y0 === B.h / 2 ? d / 2 : 0)]); };

  /* ---------- Gitter-Zeichenfläche ---------- */
  let cur = null;
  /** opts: cols, rows, cell, poly (gezeigte Figur), draw (Punkte antippen), cls */
  function grid(container, o) {
    const W = o.cols * o.cell, H = o.rows * o.cell, pad = 8;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'f9-grid' + (o.cls ? ' ' + o.cls : '')); svg.setAttribute('viewBox', `${-pad} ${-pad} ${W + 2 * pad} ${H + 2 * pad}`);
    svg.setAttribute('width', W + 2 * pad); svg.setAttribute('height', H + 2 * pad); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', o.label || T('grid.aria'));
    const st = { svg, pts: [], closed: false, o };
    const P = ([x, y]) => (x * o.cell) + ',' + (y * o.cell);
    st.draw = () => {
      let s = '';
      for (let x = 0; x <= o.cols; x++) s += `<line class="f9-line" x1="${x * o.cell}" y1="0" x2="${x * o.cell}" y2="${H}"/>`;
      for (let y = 0; y <= o.rows; y++) s += `<line class="f9-line" x1="0" y1="${y * o.cell}" x2="${W}" y2="${y * o.cell}"/>`;
      if (o.poly) s += `<polygon class="f9-poly${o.polyCls ? ' ' + o.polyCls : ''}" points="${o.poly.map(P).join(' ')}"/>`;
      if (st.ghost) s += `<polygon class="f9-poly is-ghost" points="${st.ghost.map(P).join(' ')}"/>`;
      if (st.pts.length) s += st.closed ? `<polygon class="f9-poly is-drawn" points="${st.pts.map(P).join(' ')}"/>` : `<polyline class="f9-drawn" points="${st.pts.map(P).join(' ')}"/>`;
      st.pts.forEach((p, i) => { s += `<circle class="f9-pt${i === 0 ? ' is-first' : ''}" cx="${p[0] * o.cell}" cy="${p[1] * o.cell}" r="${i === 0 ? 7 : 5}"/>`; });
      if (o.draw) for (let x = 0; x <= o.cols; x++) for (let y = 0; y <= o.rows; y++) s += `<circle class="f9-hit" data-x="${x}" data-y="${y}" cx="${x * o.cell}" cy="${y * o.cell}" r="${o.cell * 0.48}"/>`;
      svg.innerHTML = s;
      if (st.onChange) st.onChange(st);
    };
    if (o.draw) svg.addEventListener('click', e => {
      const t = e.target; if (!t.dataset || t.dataset.x == null || st.locked) return;
      const p = [Number(t.dataset.x), Number(t.dataset.y)];
      if (st.closed) return;
      if (st.pts.length >= 3 && p[0] === st.pts[0][0] && p[1] === st.pts[0][1]) st.closed = true;
      else if (!st.pts.length || p[0] !== st.pts[st.pts.length - 1][0] || p[1] !== st.pts[st.pts.length - 1][1]) st.pts.push(p);
      st.draw();
    });
    st.undo = () => { if (st.closed) st.closed = false; else st.pts.pop(); st.draw(); };
    container.append(svg); st.draw();
    return st;
  }

  /* =====================================================================================================
     1  Vergrößern im Gitter (P1, AB I) · 2 Verkleinern (P1, AB I)
     ===================================================================================================== */
  const NAMES = Object.keys(SHAPES);
  function scaleTask(mode, level, lp, rng) {
    const big = mode === 'vergroessern', name = rng.pick(NAMES.filter(n => { const B = bb(SHAPES[n]); return big ? true : B.w <= 4 && B.h <= 4; }));
    let k = big ? (level === 1 || lp === 'F' ? 2 : rng.pick([2, 3])) : (level === 1 || lp === 'F' ? 2 : rng.pick([2, 3]));
    if (big && k === 3 && Math.max(bb(SHAPES[name]).w, bb(SHAPES[name]).h) > 4) k = 2;
    const base = SHAPES[name], orig = big ? base : scale(base, k), want = big ? scale(base, k) : base, f = big ? k : 1 / k;
    const v = { k2: String(k), k: big ? String(k) : '1/' + k, kw: T(big ? 'k.gross.' + k : 'k.klein.' + k), w: bb(orig).w, hh: bb(orig).h, w2: bb(want).w, h2: bb(want).h };
    return { key: mode + name + k, kind: name + k, prompt: T(mode + '.p', v), data: { name, k, f, orig, want, vars: v }, answerType: 'component', solution: want,
      hints: [hint(1, mode + '.h1', v, {}), hint(2, mode + '.h2', v, { show: true })], meta: { ab: 'I', competence: big ? 'vergroessern' : 'verkleinern' } };
  }
  function scaleMode(mode) {
    return {
      generate: (level, lp, rng) => scaleTask(mode, level, lp, rng),
      check: (task, ans) => judgeScale(task.data.orig, task.data.f, ans),
      brief: ans => (ans ? ans.length + ' Ecken' : 'nichts gezeichnet'),
      solve: task => task.solution,
      label: task => (mode === 'vergroessern' ? 'Vergrößern ' : 'Verkleinern ') + task.data.vars.k + ': ' + task.data.name,
      praise: task => T(mode + '.ok', task.data.vars),
      render(stage, task, ctx) {
        const d = task.data, wrap = h('div', { class: 'f9-mat f9-pair' }), left = h('figure', { class: 'f9-cap' }), right = h('figure', { class: 'f9-cap' });
        stage.append(wrap); wrap.append(left, right);
        const ob = bb(d.orig);
        grid(left, { cols: ob.w + 2, rows: ob.h + 2, cell: mode === 'vergroessern' ? 22 : 18, poly: d.orig.map(([x, y]) => [x + 1, y + 1]), label: T('grid.orig') });
        left.append(h('figcaption', { text: T('cap.orig') }));
        const st = grid(right, { cols: mode === 'vergroessern' ? 13 : 8, rows: mode === 'vergroessern' ? 13 : 7, cell: mode === 'vergroessern' ? 26 : 30, draw: true, label: T('grid.bild') });
        right.append(h('figcaption', { text: T('cap.bild') }));
        const tools = h('div', { class: 'f9-tools' }, h('button', { type: 'button', class: 'btn f9-undo', text: T('tb.undo'), onclick: () => st.undo() }), h('button', { type: 'button', class: 'btn f9-clear', text: T('tb.clear'), onclick: () => { st.pts = []; st.closed = false; st.draw(); } }));
        right.append(tools);
        const info = h('p', { class: 'f9-info', 'aria-live': 'polite' }); right.append(info);
        st.onChange = s => { info.textContent = s.closed ? T('info.zu') : s.pts.length ? T('info.ecken', { n: s.pts.length }) : T('info.start'); };
        st.draw();
        cur = { wrap, st, ctx };
        LA.app.drawGrid = st;
      },
      input: (entry, task, submit) => LA.inputs.done(entry, submit, () => (cur.st.closed ? cur.st.pts.map(p => p.slice()) : null), { markEl: cur.wrap, onLock: () => { cur.st.locked = true; } }),
      applyHint(hi, task) { if ((hi.action || {}).show) { cur.st.ghost = task.solution.map(([x, y]) => [x + 1, y + 1]); cur.st.draw(); } },
      resultText: resultText(mode)
    };
  }
  const vergroessern = scaleMode('vergroessern'), verkleinern = scaleMode('verkleinern');

  /* =====================================================================================================
     3  Stimmt die Vergrößerung? (Fehlerdetektiv, AB II)
     ===================================================================================================== */
  const DET = ['ok', 'NUR_EINE_RICHTUNG', 'ADDIERT_STATT_MULT'];
  const detektiv = {
    generate(level, lp, rng) {
      const name = rng.pick(['rechteck', 'L', 'stufe', 'T', 'treppe']), base = SHAPES[name], type = rng.pick(DET), k = 2;
      const shown = type === 'ok' ? scale(base, k) : type === 'NUR_EINE_RICHTUNG' ? (rng.chance(0.5) ? scale(base, k, 1) : scale(base, 1, k)) : added(base, 2);
      const v = { w: bb(base).w, hh: bb(base).h, w2: bb(shown).w, h2: bb(shown).h };
      return { key: 'de' + name + type + bb(shown).w, kind: type, prompt: T('de.p'), data: { name, base, shown, type, vars: v }, answerType: 'choice', solution: type,
        choices: DET.map(x => ({ value: x, label: T('de.' + x) })), hints: [hint(1, 'de.h1', v, {}), hint(2, 'de.h2', v, {})], meta: { ab: 'II', competence: 'vergroessern' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, ans === 'ok' ? task.solution : null)),
    solve: task => task.solution,
    label: task => 'Detektiv: ' + task.data.name + ' ' + task.kind,
    praise: task => T('de.ok.' + task.solution, task.data.vars),
    render(stage, task) {
      const d = task.data, wrap = h('div', { class: 'f9-mat f9-pair' }), l = h('figure', { class: 'f9-cap' }), r = h('figure', { class: 'f9-cap' });
      stage.append(wrap); wrap.append(l, r);
      grid(l, { cols: 6, rows: 6, cell: 22, poly: d.base.map(([x, y]) => [x + 1, y + 1]) }); l.append(h('figcaption', { text: T('cap.orig') }));
      grid(r, { cols: 10, rows: 9, cell: 22, poly: d.shown.map(([x, y]) => [x + 1, y + 1]), polyCls: 'is-drawn' }); r.append(h('figcaption', { text: T('cap.mal2') }));
      cur = { wrap };
    },
    resultText: resultText('detektiv')
  };

  /* =====================================================================================================
     4  Maßstab lesen und umrechnen (AB I/II): Stufe 3 1 : 10, 1 : 100, 2 : 1 · Stufe 4 1 : 1000 bis 1 : 100 000
     ===================================================================================================== */
  /** Einheiten in cm */
  const U = { mm: 0.1, cm: 1, m: 100, km: 100000 };
  /** Aufgabe: Planlänge (cm) ↔ Wirklichkeit; Antwort ganzzahlig in der verlangten Einheit */
  function scaleProblem(level, lp, rng) {
    const dir = rng.chance(0.65) ? 'wirklich' : 'plan';
    if (level === 3) {
      const m = rng.pick(lp === 'F' ? [10, 100] : [10, 100, 100, '2:1']);
      if (m === '2:1') { const real = rng.int(1, 9), plan = 2 * real; return { m, label: '2\u00a0:\u00a01', dir, plan, planU: 'cm', real, realU: 'cm' }; }
      const plan = rng.int(2, 12), realCm = plan * m, realU = m === 10 ? 'cm' : 'm', real = realCm / U[realU];
      return { m, label: RATIO(m), dir, plan, planU: 'cm', real, realU };
    }
    const m = rng.pick([1000, 1000, 10000, 25000, 50000, 100000]), plan = rng.int(2, 12), realCm = plan * m;
    const realU = realCm % U.km === 0 && rng.chance(0.6) ? 'km' : 'm', real = realCm / U[realU];
    return { m, label: RATIO(m), dir, plan, planU: 'cm', real, realU };
  }
  const umrechnen = {
    generate(level, lp, rng) {
      const p = scaleProblem(level, lp, rng), wirk = p.dir === 'wirklich', sol = wirk ? p.real : p.plan, unit = wirk ? p.realU : p.planU;
      const v = { m: p.label, plan: F(p.plan), pu: p.planU, real: F(p.real), ru: p.realU, sol: F(sol), u: unit, mm: F(typeof p.m === 'number' ? p.m : 2) };
      // häufige Fehler: umgekehrt gerechnet (geteilt statt mal), falsche Einheit (Zahl in cm statt m/km)
      // r: Zentimeter in Wirklichkeit je Zentimeter auf dem Plan (1 : m → m, 2 : 1 → 0,5)
      const realCm = p.real * U[p.realU], r = typeof p.m === 'number' ? p.m : 0.5;
      const wrongDir = wirk ? Math.round(p.plan / r / U[p.realU] * 1e6) / 1e6 : Math.round(realCm * r * 1e6) / 1e6;
      const wrongUnit = wirk && p.realU !== 'cm' ? [realCm, p.realU === 'km' ? realCm / 100 : null].filter(x => x != null) : [];
      return { key: 'um' + p.label + p.dir + p.plan + p.realU, kind: (typeof p.m === 'number' ? 'm' + p.m : '2:1') + p.dir, prompt: T('um.p.' + p.dir, v), data: { p, vars: v, wrongDir, wrongUnit },
        answerType: 'number', solution: sol, maxLen: 7, unit,
        hints: [hint(1, (p.m === '2:1' ? 'um.h1.gross' : 'um.h1') + '.' + p.dir, v, {}), hint(2, 'um.h2.' + p.dir, v, {})], meta: { ab: level === 3 ? 'I' : 'II', competence: 'massstab' } };
    },
    check(task, ans) {
      const n = Number(LA.unfmt ? LA.unfmt(String(ans)) : ans), d = task.data;
      if (n === task.solution) return res(true);
      if (d.wrongUnit.includes(n)) return res(false, 'EINHEIT');
      if (n === d.wrongDir) return res(false, 'MASSSTAB_UMGEKEHRT');
      return res(false);
    },
    solve: task => task.solution,
    label: task => 'Maßstab ' + task.data.p.label + ': ' + task.data.vars.plan + ' cm ↔ ' + task.data.vars.real + ' ' + task.data.p.realU,
    praise: task => T('um.ok.' + task.data.p.dir, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, wrap = h('div', { class: 'f9-mat' }); stage.append(wrap); cur = { wrap };
      wrap.append(h('div', { class: 'f9-scale', text: T('um.massstab', d.vars) }));
      // Maßstabsleiste: 1 cm auf dem Plan entspricht …
      const per = typeof d.p.m === 'number' ? d.p.m : 0.5, perU = per * 1 >= U.km ? 'km' : per >= U.m ? 'm' : 'cm', perV = per / U[perU];
      const bar = h('div', { class: 'f9-bar', role: 'img', 'aria-label': T('um.leiste', { v: F(perV), u: perU }) });
      for (let i = 0; i <= 4; i++) bar.append(h('span', { class: 'f9-bar-seg', text: i ? String(Math.round(perV * i * 100) / 100).replace('.', ',') + (i === 4 ? ' ' + perU : '') : '0' }));
      wrap.append(bar, h('p', { class: 'f9-info', text: T('um.leiste', { v: String(Math.round(perV * 100) / 100).replace('.', ','), u: perU }) }));
    },
    resultText: resultText('umrechnen')
  };

  /* =====================================================================================================
     5  Wie weit ist es wirklich? (Plan messen, AB II): Mess-Modul Q6, Faden für Wege mit Knicken
     ===================================================================================================== */
  const PLACES = ['schule', 'see', 'kirche', 'bahnhof', 'turm', 'muehle', 'spielplatz', 'baeckerei'];
  function planTask(rng, lp) {
    const m = rng.pick([1000, 10000, 5000]), names = rng.shuffle(PLACES.slice()), kind = lp === 'F' || rng.chance(0.55) ? 'gerade' : 'weg';
    // Strecke(n) mit Längen in ganzen bzw. halben cm
    const segs = kind === 'gerade' ? [rng.int(4, 12) * 10] : [rng.int(2, 5) * 10, rng.int(2, 5) * 10, rng.int(2, 4) * 10];
    const totalMm = segs.reduce((s, x) => s + x, 0), realM = totalMm / 10 * m / 100;
    // Weg zeichnen: abwechselnd waagerecht und senkrecht ab Start
    const pts = [[15, 20]]; segs.forEach((l, i) => { const [x, y] = pts[pts.length - 1]; pts.push(i % 2 === 0 ? [x + l, y] : [x, y + l]); });
    if (kind === 'gerade') { pts[0] = [15, 20 + rng.int(0, 3) * 10]; pts[1] = [15 + segs[0], pts[0][1] + rng.pick([0, 0, 30, -30])]; }
    const lenMm = kind === 'gerade' ? Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) : totalMm;
    return { m, kind, pts, a: names[0], b: names[1], lenMm, realM: Math.round(lenMm / 10 * m / 100) };
  }
  const messen = {
    generate(level, lp, rng) {
      for (;;) {
        const p = planTask(rng, lp);
        if (p.kind === 'gerade' && Math.abs(p.lenMm - Math.round(p.lenMm / 5) * 5) > 0.01) continue;      // nur ganze oder halbe cm
        if (p.pts.some(q => q[1] < 8 || q[1] > 54 || q[0] > 142)) continue;
        const v = { a: T('ort.' + p.a + '.von'), b: T('ort.' + p.b + '.zu'), m: RATIO(p.m), cm: MS.fmtLen(p.lenMm), real: F(p.realM), per: F(p.m / 100) };
        return { key: 'me' + p.kind + p.m + p.pts.flat().join(','), kind: p.kind, prompt: T('me.p.' + p.kind, v) + ' ' + T('me.massstab', v), data: { p, vars: v }, answerType: 'number', solution: p.realM, maxLen: 6, unit: 'm',
          hints: [hint(1, 'me.h1.' + p.kind, v, {}), hint(2, 'me.h2', v, { show: true })], meta: { ab: 'II', competence: 'plaene' } };
      }
    },
    check: (task, ans) => { const n = Number(ans), p = task.data.p; if (n === task.solution) return res(true); if (n === Math.round(p.lenMm / 10 * p.m)) return res(false, 'EINHEIT'); return res(false); },
    solve: task => task.solution,
    label: task => 'Plan ' + task.data.vars.m + ': ' + task.data.vars.cm,
    praise: task => T('me.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, p = d.p, wrap = h('div', { class: 'f9-mat' }), holder = h('div', { class: 'f9-plan' }), info = h('p', { class: 'f9-info', 'aria-live': 'polite' });
      stage.append(wrap); wrap.append(holder);
      const sheet = new MS.Sheet(holder, { grid: 'blanko', widthMm: 150, heightMm: 62, tool: 'line', snap: false, showLengths: true });
      const route = p.pts.slice(1).map((q, i) => ({ a: { x: p.pts[i][0], y: p.pts[i][1] }, b: { x: q[0], y: q[1] }, given: true, noLen: true }));
      sheet.setValue({ segments: route, points: [{ x: p.pts[0][0], y: p.pts[0][1], name: T('ort.' + p.a) }, { x: p.pts[p.pts.length - 1][0], y: p.pts[p.pts.length - 1][1], name: T('ort.' + p.b) }] });
      // Einrasten an den Wegpunkten: Messen beginnt und endet genau an Orten und Knicken
      const snapPts = p.pts.map(q => ({ x: q[0], y: q[1] }));
      sheet.o.snap = true;
      const near = q => snapPts.reduce((b, s) => (MS.dist(s, q) < MS.dist(b, q) ? s : b), snapPts[0]);
      sheet.toMm = function (ev) { const r = this.svg.getBoundingClientRect(), q = { x: (ev.clientX - r.left) / this.px, y: (ev.clientY - r.top) / this.px }, s = near(q); return MS.dist(s, q) < 6 ? { x: s.x, y: s.y } : q; };
      const faden = () => { const ss = sheet.getValue().segments.filter(s => !s.given), sum = ss.reduce((t, s) => t + MS.dist(s.a, s.b), 0); info.textContent = ss.length ? T(p.kind === 'weg' ? 'me.faden' : 'me.lineal', { l: MS.fmtLen(sum) }) : T('me.tipp'); };
      sheet.on('change', faden); faden();
      wrap.append(h('div', { class: 'f9-tools f9-row' }, info, h('button', { type: 'button', class: 'btn f9-undo', text: T('tb.undo'), onclick: () => sheet.undo() })));
      cur = { wrap, sheet, info };
      LA.app.sheet = sheet;
      ctx.onLeave(() => sheet.destroy());
    },
    applyHint(hi, task) { if ((hi.action || {}).show) { const v = cur.sheet.getValue(), p = task.data.p; v.segments = v.segments.filter(s => s.given).concat(p.pts.slice(1).map((q, i) => ({ a: { x: p.pts[i][0], y: p.pts[i][1] }, b: { x: q[0], y: q[1] } }))); cur.sheet.setValue(v); cur.sheet.emit('change', v); } },
    resultText: resultText('messen')
  };

  /* =====================================================================================================
     6  Möbel einrichten (AB II/III): Welches Möbelstück ist im Maßstab 1 : 50 bzw. 1 : 100 richtig gezeichnet?
     ===================================================================================================== */
  const MOEBEL = [['bett', 200, 100], ['schrank', 180, 60], ['tisch', 150, 100], ['sofa', 200, 90], ['regal', 100, 40], ['schreibtisch', 120, 70]];
  const moebel = {
    generate(level, lp, rng) {
      const [name, L, B] = rng.pick(MOEBEL), m = rng.pick([50, 100]), pl = L / m, pb = B / m;     // Plan in cm
      // falsch: mit dem anderen Maßstab gezeichnet · eine: nur eine Seite richtig verkleinert
      const opts = { ok: [pl, pb], falsch: m === 50 ? [pl / 2, pb / 2] : [pl * 2, pb * 2], eine: [pl, pb * 2] };
      const order = rng.shuffle(['ok', 'falsch', 'eine']);
      const v = { n: T('mo.' + name), l: F(L), b: F(B), m: RATIO(m), pl: String(pl).replace('.', ','), pb: String(pb).replace('.', ',') };
      return { key: 'mo' + name + m + order.join(''), kind: name, prompt: T('mo.p', v), data: { name, m, opts, order, vars: v }, answerType: 'choice', solution: 'ok',
        choices: order.map((o, i) => ({ value: o, label: T('mo.wahl', { i: String.fromCharCode(65 + i) }) })), hints: [hint(1, 'mo.h1', v, {}), hint(2, 'mo.h2', v, {})], meta: { ab: 'II', competence: 'plaene' } };
    },
    check: (task, ans) => (ans === 'ok' ? res(true) : res(false, ans === 'eine' ? 'NUR_EINE_RICHTUNG' : null)),
    solve: () => 'ok',
    label: task => 'Möbel ' + task.data.name + ' ' + task.data.vars.m,
    praise: task => T('mo.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, wrap = h('div', { class: 'f9-mat' }), holder = h('div', { class: 'f9-plan' }); stage.append(wrap); wrap.append(holder);
      // Zimmer 5 m × 3 m im Plan-Maßstab ist zu groß für 1 : 50 – daher nur die Möbel nebeneinander, in echten cm (Q6)
      const sheet = new MS.Sheet(holder, { grid: 'karo', widthMm: 150, heightMm: 80, tool: 'none', showLengths: false, interactive: false });
      let x = 8; const pts = [];
      d.order.forEach((o, i) => { const [a, b] = d.opts[o], w = a * 10, hh = b * 10, y = 14; pts.push({ x: x + 1, y: y - 4, name: String.fromCharCode(65 + i) }); sheet.objs.segments.push(...[[x, y, x + w, y], [x + w, y, x + w, y + hh], [x + w, y + hh, x, y + hh], [x, y + hh, x, y]].map(q => ({ a: { x: q[0], y: q[1] }, b: { x: q[2], y: q[3] }, given: true }))); x += w + 10; });
      sheet.objs.points = pts; sheet.render();
      wrap.append(h('p', { class: 'f9-scale', text: T('mo.info', d.vars) }));
      cur = { wrap };
      ctx.onLeave(() => sheet.destroy());
    },
    resultText: resultText('moebel')
  };

  /* =====================================================================================================
     8  Forscher (Fuchs, AB III): Fläche beim Vergrößern (Brücke F8), Papierfalten
     ===================================================================================================== */
  const FALT = [[1, 14], [10, 17], [100, 20], [157, 21]];        // Höhe in m → Anzahl Faltungen (0,1 mm Papier)
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['flaeche', 'flaeche', 'falten']), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'falten') {
        const [hm, n] = rng.pick(FALT), v = { h: F(hm), n, w: T('falt.' + hm) };
        return { key: 'falt' + hm, kind, prompt: T('fo.falten.p', v), data: { vars: v }, answerType: 'number', solution: n, maxLen: 2,
          hints: [hint(1, 'fo.falten.h1', v, {}), hint(2, 'fo.falten.h2', v, {})], meta };
      }
      const k = rng.pick([2, 3, 4, 10]), v = { k, a: k * k };
      return { key: 'fl' + k, kind, prompt: T('fo.flaeche.p', v), data: { vars: v }, answerType: 'number', solution: k * k, maxLen: 3,
        hints: [hint(1, 'fo.flaeche.h1', v, {}), hint(2, 'fo.flaeche.h2', v, {})], meta };
    },
    check: (task, ans) => (Number(ans) === task.solution ? res(true) : task.kind === 'flaeche' && Number(ans) === task.data.vars.k ? res(false, 'NUR_EINE_RICHTUNG') : res(false)),
    solve: task => task.solution,
    label: task => 'Forscher: ' + task.kind,
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task) {
      const wrap = h('div', { class: 'f9-mat' }); stage.append(wrap); cur = { wrap };
      if (task.kind === 'flaeche' && task.data.vars.k <= 4) { const k = task.data.vars.k, st = grid(wrap, { cols: k + 4, rows: k + 2, cell: 28, poly: [[1, 1], [2, 1], [2, 2], [1, 2]] }); st.ghost = [[3, 1], [3 + k, 1], [3 + k, 1 + k], [3, 1 + k]]; st.draw(); }
      else if (task.kind === 'flaeche') wrap.append(h('div', { class: 'f9-scale', text: T('fo.flaeche.bild', task.data.vars) }));
      else wrap.append(h('div', { class: 'f9-scale', text: T('fo.falten.bild') }));
    },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     7  Schatzkarte (zu zweit): Kind A versteckt einen Schatz und beschreibt den Weg (Richtung und Meter), Kind B sucht
     ===================================================================================================== */
  const DIRS = { N: [0, -1], O: [1, 0], S: [0, 1], W: [-1, 0] };
  function schatzkarte(box, ctx) {
    box.classList.add('f9-free');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
    const COLS = 10, ROWS = 7, step = rng.pick([10, 20, 50]);
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), holder = h('div', { class: 'f9-mat' }), desc = h('p', { class: 'f9-desc', 'aria-live': 'polite' }), ctrl = h('div', { class: 'f9-tools' }), scaleP = h('p', { class: 'f9-scale', text: T('sk.massstab', { m: step }) });
    box.append(say, holder, scaleP, desc, ctrl);
    const st = { phase: 'verstecken', start: [1, 5], treasure: null, path: [], guess: null };
    const pos = () => st.path.reduce((p, d) => [p[0] + DIRS[d][0], p[1] + DIRS[d][1]], st.start);
    const words = () => { const out = []; for (const d of st.path) { const l = out[out.length - 1]; if (l && l.d === d) l.n++; else out.push({ d, n: 1 }); } return out.map(x => T('sk.schritt', { m: x.n * step, r: T('sk.dir.' + x.d) })).join(', '); };
    const pub = () => { LA.app.schatz = JSON.parse(JSON.stringify(Object.assign({ pos: pos(), step }, st))); };
    const draw = () => {
      holder.replaceChildren();
      const svg = document.createElementNS(NS, 'svg'), c = 44; svg.setAttribute('class', 'f9-map'); svg.setAttribute('viewBox', `0 0 ${COLS * c} ${ROWS * c}`); svg.setAttribute('width', COLS * c); svg.setAttribute('height', ROWS * c); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', T('sk.aria'));
      let s = '';
      for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) s += `<rect class="f9-cellmap" data-x="${x}" data-y="${y}" x="${x * c}" y="${y * c}" width="${c}" height="${c}"/>`;
      s += `<text class="f9-compass" x="${COLS * c - 22}" y="22">N</text><path class="f9-compass-arrow" d="M${COLS * c - 22} 28v22M${COLS * c - 28} 34l6-6 6 6"/>`;
      s += `<circle class="f9-start" cx="${(st.start[0] + 0.5) * c}" cy="${(st.start[1] + 0.5) * c}" r="${c * 0.3}"/>`;
      if (st.phase !== 'suchen' && st.path.length) { const pts = [st.start]; let p = st.start; for (const d of st.path) { p = [p[0] + DIRS[d][0], p[1] + DIRS[d][1]]; pts.push(p); } s += `<polyline class="f9-weg" points="${pts.map(q => (q[0] + 0.5) * c + ',' + (q[1] + 0.5) * c).join(' ')}"/>`; }
      if (st.treasure && st.phase !== 'suchen') s += `<text class="f9-x" x="${(st.treasure[0] + 0.5) * c}" y="${(st.treasure[1] + 0.5) * c}">✕</text>`;
      if (st.guess) s += `<circle class="f9-guess" cx="${(st.guess[0] + 0.5) * c}" cy="${(st.guess[1] + 0.5) * c}" r="${c * 0.32}"/>`;
      svg.innerHTML = s;
      svg.addEventListener('click', e => { const t = e.target; if (t.dataset.x == null) return; tap([Number(t.dataset.x), Number(t.dataset.y)]); });
      holder.append(svg);
      pub();
    };
    const tap = p => {
      if (st.phase === 'verstecken') { if (p[0] === st.start[0] && p[1] === st.start[1]) return; st.treasure = p; st.phase = 'beschreiben'; say.textContent = T('sk.beschreiben'); controls(); draw(); }
      else if (st.phase === 'suchen') { st.guess = p; st.phase = 'fertig'; const ok = p[0] === st.treasure[0] && p[1] === st.treasure[1]; st.ok = ok; say.textContent = T(ok ? 'sk.gefunden' : 'sk.daneben'); ctrl.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary f9-neu', text: T('sk.neu'), onclick: reset })); draw(); }
    };
    const controls = () => {
      const p = pos();
      ctrl.replaceChildren(...Object.keys(DIRS).map(d => h('button', { type: 'button', class: 'btn f9-dir', 'data-d': d, text: T('sk.btn.' + d, { m: step }), disabled: (() => { const q = [p[0] + DIRS[d][0], p[1] + DIRS[d][1]]; return q[0] < 0 || q[1] < 0 || q[0] >= COLS || q[1] >= ROWS; })(), onclick: () => { st.path.push(d); desc.textContent = words(); controls(); draw(); } })),
        h('button', { type: 'button', class: 'btn f9-back', text: T('tb.undo'), onclick: () => { st.path.pop(); desc.textContent = words(); controls(); draw(); } }),
        h('button', { type: 'button', class: 'btn btn-primary f9-hide', text: T('sk.fertig'), disabled: !(p[0] === st.treasure[0] && p[1] === st.treasure[1]), onclick: () => { st.phase = 'suchen'; say.textContent = T('sk.suchen'); ctrl.replaceChildren(); draw(); } }));
    };
    const reset = () => { st.phase = 'verstecken'; st.treasure = null; st.path = []; st.guess = null; st.ok = null; desc.textContent = ''; ctrl.replaceChildren(); say.textContent = T('sk.verstecken'); draw(); };
    LA.shell.currentText = () => say.textContent + ' ' + desc.textContent;
    reset();
  }

  LA.app = {
    SHAPES, scale, simplify, samePoly, judgeScale, added, bb, scaleProblem,      // für Tests
    modes: { vergroessern, verkleinern, detektiv, umrechnen, messen, moebel, schatzkarte: { free: schatzkarte }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
