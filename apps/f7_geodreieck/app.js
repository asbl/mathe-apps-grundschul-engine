/* F7 Geodreieck-Werkstatt – App-Karte F7 in LERNAPPS_ERWEITERUNG.md (X4).
   Grundbegriffe (Strecke, Gerade, Halbgerade), senkrecht und parallel, rechter Winkel; Umgang mit dem Geodreieck
   (Nullpunkt in der Mitte, Mittellinie, Parallelen-Linien) als Vorbereitung auf das echte Werkzeug.
   Zeichenblatt und Maße: Mess-Modul Q6 (LA.Measure, alle Koordinaten in mm); Geodreieck: LA.Geodreieck.
   Übungsformen: tour · strecke · begriff · senkrecht · parallel · erkennen · viereck · muster · diktat (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, MS = LA.Measure, GD = LA.Geodreieck;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const W = 150, H = 95;                                    // Zeichenblatt in mm

  /* ---------- Einstellungen (Lehrkraft): Toleranzen, Einrasten ---------- */
  let forced = {};
  const setting = (k, def) => { if (k in forced) return forced[k]; try { const a = LA.profiles.settings.app; return a && a[k] != null ? a[k] : def; } catch (e) { return def; } };
  const tolMm = () => Number(setting('toleranzMm', 1));
  const tolDeg = () => Number(setting('toleranzGrad', 2));

  /* ---------- Geometrie (rein rechnerisch) ---------- */
  const seg = (ax, ay, bx, by, extra) => Object.assign({ a: { x: ax, y: ay }, b: { x: bx, y: by } }, extra || {});
  const len = s => MS.dist(s.a, s.b);
  const fmtCm = mm => MS.fmtLen(mm);
  /** Strecke in Richtung w (Grad) durch p mit Länge L (mittig) */
  const through = (p, w, L) => { const r = w * Math.PI / 180, dx = Math.cos(r) * L / 2, dy = Math.sin(r) * L / 2; return seg(p.x - dx, p.y - dy, p.x + dx, p.y + dy); };
  const round1 = v => Math.round(v * 10) / 10;
  const drawn = ans => ((ans && ans.segments) || []).filter(s => !s.given);
  /** Strecke: Länge L ± tol; Nullpunkt-Fehler: vom Rand (−7) statt von der 0 gemessen */
  function judgeStrecke(L, ans) {
    const ss = drawn(ans); if (!ss.length) return res(false);
    const l = len(ss[ss.length - 1]);
    if (Math.abs(l - L) <= tolMm() + 0.05) return res(true);
    if (Math.abs(l - (L + 70)) <= 2 || Math.abs(l - Math.abs(70 - L)) <= 2) return res(false, 'NULLPUNKT_GEO');
    return res(false, 'LAENGE');
  }
  /** Senkrechte zu g durch P */
  function judgeSenk(gl, P, ans) {
    const ss = drawn(ans); if (!ss.length) return res(false);
    const s = ss[ss.length - 1];
    if (!MS.isPerpendicular(s, gl, tolDeg())) return res(false, 'NICHT_SENKRECHT');
    return MS.distToLine(P, s) <= Math.max(1.5, tolMm() + 0.5) ? res(true) : res(false);
  }
  /** Parallele zu g durch P bzw. im Abstand dist */
  function judgePar(gl, P, dist, ans) {
    const ss = drawn(ans); if (!ss.length) return res(false);
    const s = ss[ss.length - 1];
    if (!MS.isParallel(s, gl, tolDeg())) return res(false, 'NICHT_PARALLEL');
    if (P) return MS.distToLine(P, s) <= Math.max(1.5, tolMm() + 0.5) ? res(true) : res(false);
    return Math.abs(MS.distToLine(s.a, gl) - dist) <= tolMm() + 0.05 ? res(true) : res(false, 'LAENGE');
  }
  /** Rechteck aus vier Strecken: geschlossen (Ecken ± 1,5 mm), rechte Winkel, Seiten a und b */
  function judgeRect(a, b, ans) {
    const ss = drawn(ans); if (ss.length < 4) return res(false);
    const s4 = ss.slice(-4), close = (p, q) => MS.dist(p, q) <= 1.6;
    // Ecken: jeder Endpunkt muss einen Partner bei einer anderen Strecke haben
    for (let i = 0; i < 4; i++) for (const p of [s4[i].a, s4[i].b]) if (!s4.some((t, j) => j !== i && (close(p, t.a) || close(p, t.b)))) return res(false);
    const ls = s4.map(len).sort((x, y) => x - y), want = [a, a, b, b].sort((x, y) => x - y);
    const angOk = s4.every((s, i) => s4.some((t, j) => j !== i && MS.isPerpendicular(s, t, tolDeg())) && s4.some((t, j) => j !== i && MS.isParallel(s, t, tolDeg())));
    if (!angOk) return res(false, 'NICHT_SENKRECHT');
    return ls.every((l, i) => Math.abs(l - want[i]) <= tolMm() + 0.05) ? res(true) : res(false, 'LAENGE');
  }
  /** Muster: gezeichnete Strecken (auf dem Karo eingerastet) = erwartete Strecken im Rahmen (Reihenfolge und Richtung egal) */
  const key = s => { const p = [s.a, s.b].map(q => Math.round(q.x) + ',' + Math.round(q.y)).sort(); return p.join('-'); };
  function judgeMuster(want, ans) {
    const got = new Set(drawn(ans).map(key)), need = new Set(want.map(key));
    if (got.size === need.size && [...need].every(k => got.has(k))) return res(true);
    return res(false);
  }

  /* ---------- Aufgaben ---------- */
  function gLine(rng) {                                    // gegebene Gerade g: schräg oder achsenparallel
    const w = rng.pick([0, 90, 30, -30, 60, -60, 15, -15]), c = { x: rng.int(55, 95), y: rng.int(40, 55) };
    return Object.assign(through(c, w, 110), { given: true, w, name: 'g', noLen: true });
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx, opts) {
    const wrap = h('div', { class: 'f7-mat' }), zone = h('div', { class: 'f7-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx };
    const o = Object.assign({ grid: 'blanko', tool: 'none', geo: true }, opts || {});
    cur.sheet = new MS.Sheet(wrap, { grid: o.grid, widthMm: W, heightMm: H, tool: o.tool, snap: true, showLengths: setting('laengen', true) });
    if (o.given) cur.sheet.setValue(o.given);
    if (o.geo) { cur.geo = new GD(cur.sheet, { x: o.gx || 75, y: o.gy || 85, angle: 0, snap: setting('einrasten', true), pencil: true }); }
    const bar = h('div', { class: 'f7-tools', role: 'toolbar' },
      h('button', { type: 'button', class: 'btn f7-undo', text: T('tb.undo'), onclick: () => cur.sheet.undo() }),
      o.geo ? h('button', { type: 'button', class: 'btn f7-turn', text: T('tb.turn'), 'aria-label': T('tb.turn.aria'), onclick: () => cur.geo.setPose({ angle: cur.geo.pose.angle + 45 }) }) : null,
      o.geo ? h('button', { type: 'button', class: 'btn f7-reset', text: T('tb.reset'), onclick: () => cur.geo.setPose({ x: o.gx || 75, y: o.gy || 85, angle: 0 }) }) : null);
    zone.append(bar);
    ctx.onLeave(() => { if (cur.geo) cur.geo.destroy(); cur.sheet.destroy(); zone.remove(); });
    LA.app.sheet = cur.sheet;
    return cur;
  }
  const doneInput = (entry, submit) => LA.inputs.done(entry, submit, () => cur.sheet.getValue(), { markEl: cur.wrap, onLock: () => { cur.locked = true; cur.sheet.setTool('none'); if (cur.geo) cur.geo.setPencil(false); } });
  const showSegs = (segs, cls) => { const v = cur.sheet.getValue(); for (const s of segs) v.segments.push(Object.assign({}, s, { given: true, hint: cls || 'loesung' })); cur.sheet.setValue(v); };

  /* =====================================================================================================
     2  Strecke zeichnen (P1, AB I): Länge ± Toleranz (Voreinstellung 1 mm)
     ===================================================================================================== */
  const strecke = {
    generate(level, lp, rng) {
      const L = lp === 'F' ? 10 * rng.int(3, 8) : 5 * rng.int(5, 22), v = { l: fmtCm(L) };
      return { key: 'st' + L, prompt: T('st.p', v), data: { L, vars: v }, answerType: 'component', solution: { segments: [seg(40, 60, 40 + L, 60)] },
        hints: [hint(1, 'st.h1', v, {}), hint(2, 'st.h2', v, { show: true })], meta: { ab: 'I', competence: 'zeichnen' } };
    },
    check: (task, ans) => judgeStrecke(task.data.L, ans),
    brief: ans => drawn(ans).map(s => fmtCm(len(s))).join(', ') || 'nichts gezeichnet',
    solve: task => task.solution,
    label: task => 'Strecke ' + task.data.vars.l,
    praise: task => T('st.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); },
    input: (entry, task, submit) => doneInput(entry, submit),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.geo.setPose({ x: 40 + task.data.L / 2, y: 60, angle: 0 }); showSegs(task.solution.segments); } },
    resultText: resultText('strecke')
  };

  /* =====================================================================================================
     3  Strecke, Gerade, Halbgerade? (P2, AB I)
     ===================================================================================================== */
  const BEGRIFFE = ['strecke', 'gerade', 'halbgerade'];
  const begriff = {
    generate(level, lp, rng) {
      const kind = rng.pick(BEGRIFFE), w = rng.pick([0, 20, -25, 40, 90]), v = { k: T('b.' + kind) };
      return { key: 'be' + kind + w + rng.int(0, 3), kind, prompt: T('be.p'), data: { kind, w, vars: v }, answerType: 'choice', solution: kind,
        choices: BEGRIFFE.map(b => ({ value: b, label: T('b.' + b) })), hints: [hint(1, 'be.h1', v, {}), hint(2, 'be.h2.' + kind, v, {})], meta: { ab: 'I', competence: 'begriffe' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, 'BEGRIFF')),
    solve: task => task.solution,
    label: task => 'Begriff: ' + task.kind,
    praise: task => T('be.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, NS = 'http://www.w3.org/2000/svg';
      const wrap = h('div', { class: 'f7-mat' }); stage.append(wrap); cur = { wrap, stage, ctx };
      const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 200 100'); svg.setAttribute('class', 'f7-begriff'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', T('be.bild'));
      const r = d.w * Math.PI / 180, cx = 100, cy = 50, dx = Math.cos(r) * 70, dy = Math.sin(r) * 70 * (d.w === 90 ? 0.55 : 1);
      const a = { x: cx - dx, y: cy - dy }, b = { x: cx + dx, y: cy + dy };
      const arrow = (p, q) => { const ang = Math.atan2(p.y - q.y, p.x - q.x), s = 7; return `<path d="M${p.x} ${p.y}l${-s * Math.cos(ang - 0.45)} ${-s * Math.sin(ang - 0.45)}M${p.x} ${p.y}l${-s * Math.cos(ang + 0.45)} ${-s * Math.sin(ang + 0.45)}" class="f7-arrow"/>`; };
      let s = `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="f7-line"/>`;
      if (d.kind === 'strecke') s += `<circle cx="${a.x}" cy="${a.y}" r="3" class="f7-end"/><circle cx="${b.x}" cy="${b.y}" r="3" class="f7-end"/>`;
      if (d.kind === 'gerade') s += arrow(a, b) + arrow(b, a);
      if (d.kind === 'halbgerade') s += `<circle cx="${a.x}" cy="${a.y}" r="3" class="f7-end"/>` + arrow(b, a);
      svg.innerHTML = s; wrap.append(svg);
    },
    resultText: resultText('begriff')
  };

  /* =====================================================================================================
     4  Senkrecht zeichnen (P1, AB I) · 5 Parallel zeichnen (P1, AB I)
     ===================================================================================================== */
  function pointOff(gl, rng, d) { const m = { x: (gl.a.x + gl.b.x) / 2, y: (gl.a.y + gl.b.y) / 2 }, r = (gl.w + 90) * Math.PI / 180, t = rng.int(-25, 25), u = gl.w * Math.PI / 180; return { x: round1(m.x + Math.cos(u) * t + Math.cos(r) * d), y: round1(m.y + Math.sin(u) * t + Math.sin(r) * d) }; }
  const inSheet = p => p.x > 8 && p.x < W - 8 && p.y > 8 && p.y < H - 8;
  const senkrecht = {
    generate(level, lp, rng) {
      for (;;) {
        const gl = gLine(rng), onLine = rng.chance(0.4), P = pointOff(gl, rng, onLine ? 0 : rng.pick([-1, 1]) * rng.int(12, 25));
        if (!inSheet(P)) continue;
        const v = { on: onLine ? T('se.auf') : T('se.neben') };
        return { key: 'se' + gl.w + ':' + P.x + ':' + P.y, kind: onLine ? 'auf' : 'neben', prompt: T('se.p', v), data: { gl, P, vars: v }, answerType: 'component', solution: { segments: [through(P, gl.w + 90, 60)] },
          hints: [hint(1, 'se.h1', v, {}), hint(2, 'se.h2', v, { show: true })], meta: { ab: 'I', competence: 'senkrecht' } };
      }
    },
    check: (task, ans) => judgeSenk(task.data.gl, task.data.P, ans),
    brief: (ans, task) => drawn(ans).map(s => Math.round(MS.between(s, task.data.gl)) + '°').join(', ') || 'nichts gezeichnet',
    solve: task => task.solution,
    label: task => 'Senkrechte zu g durch P (' + task.kind + ')',
    praise: () => T('se.ok'),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, { given: { segments: [d.gl], points: [Object.assign({ name: 'P' }, d.P)] } }); },
    input: (entry, task, submit) => doneInput(entry, submit),
    applyHint(hi, task) { if ((hi.action || {}).show) { const d = task.data; cur.geo.setPose({ x: d.P.x, y: d.P.y, angle: d.gl.w + 90 }); showSegs(task.solution.segments); } },
    resultText: resultText('senkrecht')
  };
  const parallel = {
    generate(level, lp, rng) {
      for (;;) {
        const gl = gLine(rng), kind = lp === 'F' || rng.chance(0.5) ? 'punkt' : 'abstand', dist = kind === 'abstand' ? 10 * rng.int(1, 3) : rng.int(12, 25), side = rng.pick([-1, 1]);
        const P = pointOff(gl, rng, side * dist);
        if (!inSheet(P) || !inSheet(pointOff(gl, { int: () => 40 }, side * dist)) || !inSheet(pointOff(gl, { int: () => -40 }, side * dist))) continue;
        const v = { dist: fmtCm(dist) };
        return { key: 'pa' + kind + gl.w + ':' + P.x + ':' + P.y, kind, prompt: T('pa.p.' + kind, v), data: { gl, P: kind === 'punkt' ? P : null, dist, side, vars: v }, answerType: 'component', solution: { segments: [through(P, gl.w, 80)] },
          hints: [hint(1, 'pa.h1', v, {}), hint(2, 'pa.h2', v, { show: true })], meta: { ab: 'I', competence: 'parallel' } };
      }
    },
    check: (task, ans) => judgePar(task.data.gl, task.data.P, task.data.dist, ans),
    brief: (ans, task) => drawn(ans).map(s => Math.round(MS.between(s, task.data.gl)) + '°, ' + fmtCm(MS.distToLine(s.a, task.data.gl))).join('; ') || 'nichts gezeichnet',
    solve: task => task.solution,
    label: task => 'Parallele zu g (' + task.kind + ')',
    praise: task => T('pa.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, { given: { segments: [d.gl], points: d.P ? [Object.assign({ name: 'P' }, d.P)] : [] } }); },
    input: (entry, task, submit) => doneInput(entry, submit),
    applyHint(hi, task) { if ((hi.action || {}).show) { const s = task.solution.segments[0]; cur.geo.setPose({ x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2, angle: task.data.gl.w }); showSegs(task.solution.segments); } },
    resultText: resultText('parallel')
  };

  /* =====================================================================================================
     6  Senkrecht oder parallel? (P2/P3, AB I/II): zwei markierte Strecken in einer Figur
     ===================================================================================================== */
  const REL = ['senkrecht', 'parallel', 'keins'];
  const erkennen = {
    generate(level, lp, rng) {
      const rel = rng.pick(REL), w = rng.pick([0, 15, 30, 45, 60, 90, 120, 150]), w2 = rel === 'senkrecht' ? w + 90 : rel === 'parallel' ? w : w + rng.pick([35, 55, 70, 110, 125]);
      const s1 = through({ x: 60, y: 45 }, w, 50), s2 = through({ x: rel === 'parallel' ? 95 : 92, y: rel === 'parallel' ? 62 : 50 }, w2, 50), v = { r: T('r.' + rel) };
      return { key: 'er' + rel + w + ':' + w2, kind: rel, prompt: T('er.p'), data: { rel, s1, s2, vars: v }, answerType: 'choice', solution: rel,
        choices: REL.map(r => ({ value: r, label: T('r.' + r) })), hints: [hint(1, 'er.h1', v, {}), hint(2, 'er.h2.' + rel, v, {})], meta: { ab: 'I', competence: 'erkennen' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, ans === 'senkrecht' ? 'NICHT_SENKRECHT' : ans === 'parallel' ? 'NICHT_PARALLEL' : 'BEGRIFF')),
    solve: task => task.solution,
    label: task => 'Erkennen: ' + task.kind,
    praise: task => T('er.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, { geo: true, given: { segments: [Object.assign({}, d.s1, { given: true }), Object.assign({}, d.s2, { given: true })], points: [] } }); cur.sheet.o.showLengths = false; cur.sheet.render(); },
    resultText: resultText('erkennen')
  };

  /* =====================================================================================================
     7  Rechteck und Quadrat konstruieren (P1, AB II)
     ===================================================================================================== */
  const viereck = {
    generate(level, lp, rng) {
      const quad = rng.chance(0.4), a = 5 * rng.int(lp === 'F' ? 6 : 5, 14), b = quad ? a : 5 * rng.int(4, 9), v = { a: fmtCm(a), b: fmtCm(b), f: T(quad ? 'vi.quadrat' : 'vi.rechteck') };
      if (!quad && a === b) return viereck.generate(level, lp, rng);
      const x0 = 30, y0 = 20, sol = [seg(x0, y0, x0 + a, y0), seg(x0 + a, y0, x0 + a, y0 + b), seg(x0 + a, y0 + b, x0, y0 + b), seg(x0, y0 + b, x0, y0)];
      return { key: 'vi' + a + 'x' + b, kind: quad ? 'quadrat' : 'rechteck', prompt: T(quad ? 'vi.p.q' : 'vi.p.r', v), data: { a, b, vars: v }, answerType: 'component', solution: { segments: sol },
        hints: [hint(1, 'vi.h1', v, {}), hint(2, 'vi.h2', v, { show: true })], meta: { ab: 'II', competence: 'konstruieren' } };
    },
    check: (task, ans) => judgeRect(task.data.a, task.data.b, ans),
    brief: ans => drawn(ans).map(s => fmtCm(len(s))).join(', ') || 'nichts gezeichnet',
    solve: task => task.solution,
    label: task => task.kind + ' ' + task.data.vars.a + ' × ' + task.data.vars.b,
    praise: task => T('vi.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx, { grid: 'blanko' }); },
    input: (entry, task, submit) => doneInput(entry, submit),
    applyHint(hi, task) { if ((hi.action || {}).show) showSegs(task.solution.segments); },
    resultText: resultText('viereck')
  };

  /* =====================================================================================================
     8  Muster fortsetzen (P1, AB II): Bandmuster aus Parallelen und Senkrechten auf Karo
     ===================================================================================================== */
  /** Einheiten der Bandmuster in mm (Karo 5 mm), w = Länge einer Einheit */
  const UNITS = [
    { w: 20, s: [[0, 0, 0, 10], [0, 10, 10, 10], [10, 10, 10, 0], [10, 0, 20, 0]] },      // Mäander
    { w: 20, s: [[0, 10, 10, 0], [10, 0, 20, 10]] },                                     // Zickzack (je 45°)
    { w: 20, s: [[0, 0, 10, 0], [10, 0, 10, 10], [10, 10, 20, 10], [20, 10, 20, 0]] },   // Zinnen
    { w: 10, s: [[0, 0, 0, 10], [0, 5, 10, 5]] }                                         // Leiter
  ];
  const muster = {
    generate(level, lp, rng) {
      const u = rng.int(0, UNITS.length - 1), unit = UNITS[u].s, wU = UNITS[u].w, y0 = 40, x0 = 15;
      const at = k => unit.map(q => seg(x0 + k * wU + q[0], y0 + q[1], x0 + k * wU + q[2], y0 + q[3]));
      const v = {};
      return { key: 'mu' + u, kind: 'u' + u, prompt: T('mu.p'), data: { u, wU, x0, y0, given: at(0).concat(at(1)), want: at(2), vars: v }, answerType: 'component', solution: { segments: at(2) },
        hints: [hint(1, 'mu.h1', v, {}), hint(2, 'mu.h2', v, { show: true })], meta: { ab: 'II', competence: 'muster' } };
    },
    check: (task, ans) => judgeMuster(task.data.want, ans),
    brief: ans => drawn(ans).length + ' Strecken',
    solve: task => task.solution,
    label: task => 'Muster ' + task.data.u,
    praise: () => T('mu.ok'),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx, { grid: 'karo', tool: 'line', geo: false, given: { segments: d.given.map(s => Object.assign({}, s, { given: true })), points: [] } });
      cur.sheet.o.showLengths = false; cur.sheet.render();
    },
    input: (entry, task, submit) => doneInput(entry, submit),
    applyHint(hi, task) { if ((hi.action || {}).show) showSegs(task.solution.segments); },
    resultText: resultText('muster')
  };

  /* =====================================================================================================
     10  Geraden-Forscher (Fuchs, AB III)
     ===================================================================================================== */
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['schnitt', 'schnitt', 'senk2']), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'senk2') {
        const order = rng.shuffle(['a', 'b', 'c']);
        return { key: 'senk2' + order.join(''), kind, prompt: T('fo.senk2.p'), data: { vars: {} }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.senk2.' + o) })), hints: [hint(1, 'fo.senk2.h1', {}, {}), hint(2, 'fo.senk2.h2', {}, {})], meta };
      }
      const n = rng.int(3, 7), v = { n, s: n * (n - 1) / 2, prev: (n - 1) * (n - 2) / 2, add: n - 1 };
      return { key: 'schnitt' + n, kind, prompt: T('fo.schnitt.p', v), data: { n, vars: v }, answerType: 'number', solution: v.s, maxLen: 2,
        hints: [hint(1, 'fo.schnitt.h1', v, {}), hint(2, 'fo.schnitt.h2', v, {})], meta };
    },
    check: (task, ans) => (task.kind === 'senk2' ? res(ans === 'a') : res(Number(ans) === task.solution)),
    solve: task => task.solution,
    label: task => (task.kind === 'senk2' ? 'Zwei Senkrechte zu einer Geraden' : 'Schnittpunkte von ' + task.data.n + ' Geraden'),
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { const wrap = h('div', { class: 'f7-mat' }); stage.append(wrap); cur = { wrap, stage, ctx }; if (task.kind === 'schnitt') wrap.append(h('div', { class: 'f7-term', text: task.data.n + ' Geraden' })); },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     1  Geodreieck kennenlernen (Werkzeug, geführte Tour)
     ===================================================================================================== */
  const TOUR = ['null', 'skala', 'mitte', 'parallel', 'drehen', 'bleistift'];
  function tour(box, ctx) {
    box.classList.add('f7-free');
    const holder = h('div', { class: 'f7-mat' }), side = h('div', { class: 'f7-side' }), say = h('p', { class: 'prompt', 'aria-live': 'polite' }), btn = h('button', { type: 'button', class: 'btn btn-primary f7-tnext', text: T('tour.next') });
    box.append(holder, side);
    const sheet = new MS.Sheet(holder, { grid: 'karo', widthMm: W, heightMm: H, tool: 'none' }), geo = new GD(sheet, { x: 75, y: 75, angle: 0, pencil: true });
    let i = 0;
    const show = () => { say.textContent = T('tour.' + TOUR[i]); btn.textContent = i < TOUR.length - 1 ? T('tour.next') : T('tour.again'); holder.dataset.focus = TOUR[i]; LA.app.tour = i; };
    btn.onclick = () => { i = (i + 1) % TOUR.length; show(); };
    side.append(say, btn, h('div', { class: 'f7-tools' }, h('button', { type: 'button', class: 'btn', text: T('tb.undo'), onclick: () => sheet.undo() }), h('button', { type: 'button', class: 'btn', text: T('tb.turn'), onclick: () => geo.setPose({ angle: geo.pose.angle + 45 }) })));
    LA.shell.currentText = () => say.textContent;
    LA.app.sheet = sheet;
    ctx.onLeave(() => { geo.destroy(); sheet.destroy(); });
    show();
  }

  /* =====================================================================================================
     9  Zeichen-Diktat (zu zweit): Kind A sieht die Vorlage und diktiert, Kind B zeichnet; die App vergleicht
     ===================================================================================================== */
  function diktat(box, ctx) {
    box.classList.add('f7-free');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
    const holder = h('div', { class: 'f7-mat' }), side = h('div', { class: 'f7-side' }), say = h('p', { class: 'prompt', 'aria-live': 'polite' }), ctrl = h('div', { class: 'f7-tools' });
    box.append(holder, side); side.append(say, ctrl);
    const sheet = new MS.Sheet(holder, { grid: 'karo', widthMm: W, heightMm: H, tool: 'none' }), geo = new GD(sheet, { x: 75, y: 85, angle: 0, pencil: true });
    let st;
    LA.app.sheet = sheet;
    const pub = () => { LA.app.diktat = JSON.parse(JSON.stringify(st)); };
    const newTask = () => {
      const gl = Object.assign(through({ x: 75, y: 40 }, rng.pick([0, 90]), 90), { given: true, name: 'g', noLen: true }), P = { x: 75 + rng.int(-20, 20), y: 40 + (gl.a.y === gl.b.y ? rng.pick([-15, 15]) : 0) + (gl.a.y === gl.b.y ? 0 : rng.int(-20, 20)) };
      const kind = rng.pick(['senk', 'par']), want = kind === 'senk' ? through(P, (gl.a.y === gl.b.y ? 0 : 90) + 90, 50) : through(P, gl.a.y === gl.b.y ? 0 : 90, 60);
      st = { phase: 'zeigen', kind, gl, P, want };
      sheet.setValue({ segments: [gl, Object.assign({}, want, { given: true })], points: [Object.assign({ name: 'P' }, P)] });
      say.textContent = T('di.zeigen.' + kind);
      ctrl.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary f7-dgo', text: T('di.verdecken'), onclick: () => { st.phase = 'zeichnen'; sheet.setValue({ segments: [gl], points: [Object.assign({ name: 'P' }, P)] }); say.textContent = T('di.zeichnen'); ctrl.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary f7-dcheck', text: T('di.vergleichen'), onclick: compare })); pub(); } }));
      pub();
    };
    const compare = () => {
      const v = sheet.getValue(), ok = st.kind === 'senk' ? judgeSenk(st.gl, st.P, v).ok : judgePar(st.gl, st.P, null, v).ok;
      st.phase = 'fertig'; st.ok = ok;
      sheet.setValue({ segments: v.segments.concat([Object.assign({}, st.want, { given: true })]), points: v.points });
      say.textContent = T(ok ? 'di.gut' : 'di.anders');
      ctrl.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary f7-dnext', text: T('di.neu'), onclick: newTask }));
      pub();
    };
    LA.shell.currentText = () => say.textContent;
    ctx.onLeave(() => { geo.destroy(); sheet.destroy(); });
    newTask();
  }

  LA.app = {
    setSetting: (k, v) => { if (v === undefined) delete forced[k]; else forced[k] = v; },
    judgeStrecke, judgeSenk, judgePar, judgeRect, judgeMuster, through, seg, UNITS,      // für Tests
    modes: { tour: { free: tour }, strecke, begriff, senkrecht, parallel, erkennen, viereck, muster, diktat: { free: diktat }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
