/* E7 Messbecher (Hohlmaße) – App-Karte E7 in LERNAPPS_ERWEITERUNG.md (X4).
   Rauminhalte vergleichen (Umschütten), Liter und Milliliter, Messbecher ablesen (50- und 100-ml-Schritte),
   Stützpunkte (Tasse ≈ 200 ml, Flasche 1 l, Eimer 10 l, Badewanne ≈ 150 l), Umwandeln (1 l = 1000 ml, ½ l, ¼ l, 1,25 l).
   Gefäße: LA.Vessel (Volumen-Höhe-Tabelle je Gefäßform). Übungsformen: vergleich · ablesen · abfuellen · umwandeln ·
   stuetz · umfuell (Fuchs) · duell (zu zweit) · sach */
(function (g) {
  'use strict';
  const LA = g.LA, VS = LA.Vessel;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const F = n => LA.fmt(n);
  /** Liter mit Komma: 1250 → „1,25“, 500 → „0,5“ */
  const L = ml => String(Math.round(ml) / 1000).replace('.', ',');

  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'e7-mat' }); stage.append(wrap);
    cur = { wrap, stage, ctx, views: [], timers: [] };
    ctx.onLeave(() => { for (const v of cur.views) v.destroy(); for (const t of cur.timers) clearInterval(t); });
    return cur;
  }
  const view = (box, o) => { const v = new VS.View(box, o); cur.views.push(v); return v; };
  /** Skala eines Messbechers nach Stufe: Stufe 2 ganze Liter, 3 100er, 4 50er oder 10er */
  function scaleFor(level, cap, rng) {
    if (level === 2) return { step: 1000, label: 1000, unit: 'l', fmt: m => L(m), read: 1000 };
    if (level === 3) return { step: 100, label: cap > 1000 ? 500 : 200, unit: 'ml', read: 100 };
    const fine = rng && rng.chance(0.35) && cap <= 500;
    return fine ? { step: 10, label: 50, unit: 'ml', read: 10 } : { step: 50, label: cap > 1000 ? 500 : 200, unit: 'ml', read: 50 };
  }

  /* =====================================================================================================
     1  Mehr oder weniger? Umschütten (P1, AB I) – ohne Einheit; Falle: hohes schmales Glas
     ===================================================================================================== */
  const vergleich = {
    generate(level, lp, rng) {
      const want = rng.pick(['A', 'B', 'gleich']);
      for (;;) {
        const kinds = rng.shuffle(['glas', 'schale', 'tasse', 'becher', 'kegel', 'flasche']).slice(0, 2);
        const base = rng.int(3, 8) * 50, d = want === 'gleich' ? 0 : rng.int(2, 4) * 50, a = want === 'A' ? base + d : base, b = want === 'B' ? base + d : base;
        const caps = kinds.map((k, i) => Math.max([a, b][i] + 100, 600)), va = VS.make(kinds[0], caps[0]), vb = VS.make(kinds[1], caps[1]);
        const ha = VS.heightFor(va, a), hb = VS.heightFor(vb, b), higher = ha > hb ? 'A' : 'B';
        // häufig die Falle: Das Gefäß mit dem höheren Wasserstand hat nicht mehr
        if (want !== 'gleich' && higher === want && !rng.chance(0.3)) continue;
        if (Math.abs(ha - hb) < 0.08) continue;
        const v = { a, b };
        return { key: 'vg' + kinds.join('') + a + ':' + b, kind: want, prompt: T('vg.p'), data: { kinds, caps, a, b, higher, vars: v }, answerType: 'choice', solution: want,
          choices: ['A', 'B', 'gleich'].map(x => ({ value: x, label: T('vg.' + x) })), hints: [hint(1, 'vg.h1', v, {}), hint(2, 'vg.h2', v, { pour: true })], meta: { ab: 'I', competence: 'vergleichen' } };
      }
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, ans === task.data.higher ? 'FORM_STATT_INHALT' : null)),
    solve: task => task.solution,
    label: task => 'Vergleichen: ' + task.data.kinds.join(' / ') + ' ' + task.data.a + ' / ' + task.data.b + ' ml',
    praise: task => T('vg.ok.' + task.solution),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      const row = h('div', { class: 'e7-row' }); cur.wrap.append(row);
      cur.a = view(row, { kind: d.kinds[0], cap: d.caps[0], ml: d.a, name: 'A', w: 130, h: 200 });
      cur.b = view(row, { kind: d.kinds[1], cap: d.caps[1], ml: d.b, name: 'B', w: 130, h: 200 });
      const pour = h('div', { class: 'e7-row e7-pour', hidden: true }); cur.wrap.append(pour);
      cur.pour = pour;
      cur.wrap.append(h('button', { type: 'button', class: 'btn e7-umschuetten', text: T('vg.umschuetten'), onclick: () => vergleich.pourOut(task) }));
    },
    /** in zwei gleiche Gläser umschütten: jetzt sieht man, wo mehr drin ist */
    pourOut(task) {
      const d = task.data; if (!cur.pour.hidden) return;
      cur.pour.hidden = false;
      const cap = Math.max(d.a, d.b) + 150, A = view(cur.pour, { kind: 'zylinder', cap, ml: 0, name: 'A', w: 90, h: 150 }), B = view(cur.pour, { kind: 'zylinder', cap, ml: 0, name: 'B', w: 90, h: 150 });
      cur.a.set(0, true); cur.b.set(0, true); A.set(d.a, true); B.set(d.b, true);
      LA.app.umgeschuettet = true;
    },
    applyHint(hi, task) { if ((hi.action || {}).pour) vergleich.pourOut(task); },
    resultText: resultText('vergleich')
  };

  /* =====================================================================================================
     2  Ablesen (P2, AB I): Messbecher mit Skala; Stufe 2 Liter, 3 100er, 4 50er/10er
     ===================================================================================================== */
  const ablesen = {
    generate(level, lp, rng) {
      const kind = rng.pick(level === 2 ? ['eimer', 'becher'] : ['becher', 'becher', 'zylinder']), cap = level === 2 ? rng.pick([5000, 10000]) : rng.pick(level === 4 ? [500, 1000, 2000] : [1000, 2000]);
      const sc = scaleFor(level, cap, rng);
      for (;;) {
        const n = rng.int(1, Math.round(cap / sc.read) - 1), ml = n * sc.read;
        if (ml % sc.label === 0 && rng.chance(0.75)) continue;         // meist zwischen den beschrifteten Strichen
        const unit = level === 2 ? 'l' : 'ml', sol = level === 2 ? ml / 1000 : ml;
        // häufiger Fehler: jeder kleine Strich als 100 (bzw. als 1 Liter) gezählt
        const lastLab = Math.floor(ml / sc.label) * sc.label, ticks = Math.round((ml - lastLab) / sc.step), wrongStep = sc.step === 100 ? lastLab + ticks * 50 : lastLab + ticks * 100;
        const v = { ml: F(ml), l: L(ml), u: unit, s: F(sc.step), lab: F(sc.label) };
        return { key: 'ab' + level + kind + cap + ':' + ml + sc.step, kind: 's' + sc.step, prompt: T('ab.p', v), data: { kind, cap, ml, sc, unit, wrongStep: level === 2 ? null : wrongStep, vars: v },
          answerType: 'number', solution: sol, maxLen: 4, unit,
          hints: [hint(1, level === 2 ? 'ab.h1.l' : 'ab.h1', v, {}), hint(2, level === 2 ? 'ab.h2.l' : 'ab.h2', v, {})], meta: { ab: 'I', competence: 'ablesen' } };
      }
    },
    check(task, ans) {
      const n = Number(ans), d = task.data;
      if (n === task.solution) return res(true);
      if (d.unit === 'ml' && n * 1000 === d.ml) return res(false, 'EINHEIT');
      if (d.unit === 'l' && n === d.ml) return res(false, 'EINHEIT');
      if (d.wrongStep != null && n === d.wrongStep && n !== d.ml) return res(false, 'SKALA_HM');
      return res(false);
    },
    solve: task => task.solution,
    label: task => 'Ablesen ' + task.data.ml + ' ml (Skala ' + task.data.sc.step + ')',
    praise: task => T('ab.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.v = view(cur.wrap, { kind: d.kind, cap: d.cap, ml: d.ml, scale: d.sc, w: 160, h: 260 }); },
    resultText: resultText('ablesen')
  };

  /* =====================================================================================================
     3  Genau abfüllen (Hahn, P1, AB I): Halten = Fließen, Loslassen = Stopp; Toleranz ± halber Skalenschritt
     ===================================================================================================== */
  const RATE = 160;                                 // ml je Sekunde
  const abfuellen = {
    generate(level, lp, rng) {
      const cap = rng.pick([500, 1000]), sc = scaleFor(level, cap, null), n = rng.int(2, Math.round(cap / sc.read) - 1), ml = n * sc.read, v = { ml: F(ml), s: F(sc.step) };
      return { key: 'af' + level + cap + ':' + ml, kind: 's' + sc.step, prompt: T('af.p', v), data: { cap, ml, sc, tol: sc.step / 2, vars: v }, answerType: 'component', solution: ml,
        hints: [hint(1, 'af.h1', v, {}), hint(2, 'af.h2', v, { show: true })], meta: { ab: 'I', competence: 'ablesen' } };
    },
    check(task, ans) { const d = task.data, m = Number(ans); return Math.abs(m - d.ml) <= d.tol + 1e-9 ? res(true) : res(false); },
    brief: ans => F(Math.round(Number(ans))) + ' ml',
    solve: task => task.solution,
    label: task => 'Abfüllen ' + task.data.ml + ' ml',
    praise: task => T('af.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      const row = h('div', { class: 'e7-row' }); cur.wrap.append(row);
      const tap = h('button', { type: 'button', class: 'btn e7-hahn', 'aria-label': T('af.hahn.aria') }, h('span', { class: 'e7-hahn-ico', 'aria-hidden': 'true', text: '🚰' }), h('span', { text: T('af.hahn') }));
      const ctrl = h('div', { class: 'e7-ctrl' }, tap,
        h('button', { type: 'button', class: 'btn e7-weg', text: T('af.weg', { s: F(d.sc.step) }), onclick: () => setMl(cur.v.ml - d.sc.step) }),
        h('button', { type: 'button', class: 'btn e7-leer', text: T('af.leer'), onclick: () => setMl(0) }));
      row.append(ctrl);
      cur.v = view(row, { kind: 'becher', cap: d.cap, ml: 0, scale: d.sc, w: 160, h: 260 });
      const out = h('p', { class: 'e7-info', 'aria-live': 'polite' }); cur.wrap.append(out);
      const setMl = m => { cur.v.set(Math.max(0, Math.min(d.cap, Math.round(m))), false); LA.app.fill = { ml: cur.v.ml }; out.textContent = cur.v.ml >= d.cap ? T('af.voll') : ''; };
      let timer = null, last = 0;
      const start = e => { if (cur.locked || timer) return; e.preventDefault(); try { tap.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } tap.classList.add('is-on'); last = performance.now(); timer = setInterval(() => { const now = performance.now(); setMl(cur.v.ml + RATE * (now - last) / 1000); last = now; }, 40); cur.timers.push(timer); };
      const stop = () => { if (!timer) return; clearInterval(timer); timer = null; tap.classList.remove('is-on'); };
      tap.addEventListener('pointerdown', start); tap.addEventListener('pointerup', stop); tap.addEventListener('pointercancel', stop); tap.addEventListener('pointerleave', stop);
      tap.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setMl(cur.v.ml + d.sc.step); } });       // Tastatur: je Druck ein Skalenschritt
      cur.setMl = setMl; LA.app.fill = { ml: 0 };
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => cur.v.ml, { markEl: cur.wrap, onLock: () => { cur.locked = true; } }),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.v.set(task.data.ml, true); } },
    resultText: resultText('abfuellen')
  };

  /* =====================================================================================================
     4  l und ml umwandeln (P4, AB I): Stufe 2 ganze Liter, 3 ½ l, ¼ l, 1500 ml, 5 mit Komma (1,25 l)
     ===================================================================================================== */
  const umwandeln = {
    generate(level, lp, rng) {
      let ml, dir = rng.chance(0.6) ? 'l2ml' : 'ml2l';
      if (level === 2) ml = rng.int(1, 9) * 1000;
      else if (level === 3) ml = rng.pick([500, 250, 750, 1500, 2500, rng.int(1, 9) * 1000]);
      else ml = rng.int(1, 9) * 1000 + rng.pick([250, 500, 750, 100, 200, 50]);
      const lt = ml / 1000, isInt = Number.isInteger(lt), frac = { 500: '½', 250: '¼', 750: '¾' }[ml];
      if (dir === 'ml2l' && !isInt) dir = 'ml2lc';
      const v = { ml: F(ml), l: frac || L(ml) };
      const sol = dir === 'l2ml' ? ml : dir === 'ml2l' ? lt : v.l;
      const task = { key: 'uw' + dir + ml, kind: dir, prompt: T('uw.p.' + dir, v), data: { ml, dir, vars: v }, solution: sol,
        hints: [hint(1, 'uw.h1', v, {}), hint(2, 'uw.h2', v, {})], meta: { ab: 'I', competence: 'umwandeln' } };
      if (dir === 'ml2lc') {
        // mit Komma: auswählen (der Ziffernblock hat kein Komma); falsche Nullen als Ablenker
        const opts = rng.shuffle([v.l, L(ml * 10), L(ml / 10)]);
        return Object.assign(task, { answerType: 'choice', choices: opts.map(o => ({ value: o, label: o + ' l' })) });
      }
      return Object.assign(task, { answerType: 'number', maxLen: 5, unit: dir === 'l2ml' ? 'ml' : 'l' });
    },
    check(task, ans) {
      const d = task.data;
      if (task.answerType === 'choice') return ans === task.solution ? res(true) : res(false, 'UMWANDLUNG_NULLEN');
      const n = Number(ans);
      if (n === task.solution) return res(true);
      const s = task.solution;
      if (n === s * 10 || n === s / 10 || n === s * 100 || n === s / 100) return res(false, 'UMWANDLUNG_NULLEN');
      if (d.dir === 'ml2l' && n === d.ml) return res(false, 'EINHEIT');
      return res(false);
    },
    solve: task => task.solution,
    label: task => 'Umwandeln ' + task.data.ml + ' ml (' + task.kind + ')',
    praise: task => T('uw.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'e7-term', text: T('uw.merke') })); },
    resultText: resultText('umwandeln')
  };

  /* =====================================================================================================
     5  Stützpunkte zuordnen (AB II)
     ===================================================================================================== */
  const STUETZ = [['loeffel', 5, 'ml'], ['tasse', 200, 'ml'], ['glas', 250, 'ml'], ['joghurt', 150, 'ml'], ['tetrapak', 1, 'l'], ['flasche', 1, 'l'], ['grossflasche', 1.5, 'l'], ['eimer', 10, 'l'], ['giesskanne', 10, 'l'], ['badewanne', 150, 'l'], ['aquarium', 60, 'l'], ['spuele', 20, 'l']];
  const stuetz = {
    generate(level, lp, rng) {
      const [o, n, u] = rng.pick(STUETZ), fmtv = (x, uu) => String(x).replace('.', ',') + ' ' + uu, other = u === 'ml' ? 'l' : 'ml', right = fmtv(n, u);
      const wrongUnit = fmtv(n, other), wrongSize = u === 'ml' ? fmtv(n >= 100 ? n / 10 : n * 10, 'ml') : fmtv(n >= 10 ? n * 10 : n * 10, 'l');
      const opts = rng.shuffle([right, wrongUnit, wrongSize]), v = { o: T('st.' + o), r: right };
      return { key: 'st' + o + opts.join('|'), kind: u, prompt: T('st.p', v), data: { o, right, wrongUnit, vars: v }, answerType: 'choice', solution: right,
        choices: opts.map(x => ({ value: x, label: x })), hints: [hint(1, 'st.h1', v, {}), hint(2, 'st.h2.' + u, v, {})], meta: { ab: 'II', competence: 'stuetzpunkte' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, ans === task.data.wrongUnit ? 'EINHEIT' : null)),
    solve: task => task.solution,
    label: task => 'Stützpunkt ' + task.data.o,
    praise: task => T('st.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'e7-term', text: task.data.vars.o })); },
    resultText: resultText('stuetz')
  };

  /* =====================================================================================================
     6  Umfüll-Rätsel (Fuchs, AB III): Mit einem a-l- und einem b-l-Krug genau z Liter abmessen
     ===================================================================================================== */
  /** kürzester Weg (Breitensuche) über die Zustände (x, y): füllen, leeren, umgießen */
  function solvePour(a, b, z) {
    const key = s => s[0] + ',' + s[1], start = [0, 0], prev = new Map([[key(start), null]]), q = [start];
    while (q.length) {
      const s = q.shift(); if (s[0] === z || s[1] === z) { const path = []; let k = key(s); while (k) { path.unshift(k.split(',').map(Number)); const p = prev.get(k); k = p ? p.k : null; } return path; }
      for (const n of pourMoves(s, a, b)) { const k = key(n.s); if (!prev.has(k)) { prev.set(k, { k: key(s), m: n.m }); q.push(n.s); } }
    }
    return null;
  }
  function pourMoves([x, y], a, b) {
    const t1 = Math.min(x, b - y), t2 = Math.min(y, a - x);
    return [{ m: 'fa', s: [a, y] }, { m: 'fb', s: [x, b] }, { m: 'ea', s: [0, y] }, { m: 'eb', s: [x, 0] }, { m: 'ab', s: [x - t1, y + t1] }, { m: 'ba', s: [x + t2, y - t2] }];
  }
  const PUZ = [[3, 5, 4], [3, 5, 1], [4, 7, 5], [4, 9, 6], [5, 8, 2], [3, 7, 2], [5, 7, 6], [4, 9, 1], [2, 7, 5], [6, 11, 4]];
  const umfuell = {
    generate(level, lp, rng) {
      const [a, b, z] = rng.pick(PUZ), path = solvePour(a, b, z), v = { a, b, z, n: path.length - 1 };
      return { key: 'uf' + a + b + z, kind: a + '/' + b, prompt: T('uf.p', v), data: { a, b, z, path, vars: v }, answerType: 'component', solution: path[path.length - 1],
        hints: [hint(1, 'uf.h1', v, {}), hint(2, 'uf.h2', Object.assign({ weg: path.map(s => '(' + s[0] + ' | ' + s[1] + ')').join(' → ') }, v), {})], meta: { ab: 'III', competence: 'forschen' } };
    },
    check: (task, ans) => (ans && (ans[0] === task.data.z || ans[1] === task.data.z) ? res(true) : res(false)),
    brief: ans => (ans ? ans[0] + ' l und ' + ans[1] + ' l' : '–'),
    solve: task => task.solution,
    label: task => 'Umfüllen ' + task.data.a + ' l / ' + task.data.b + ' l → ' + task.data.z + ' l',
    praise: task => T('uf.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      const st = { s: [0, 0], moves: 0 }, row = h('div', { class: 'e7-row' }), info = h('p', { class: 'e7-info', 'aria-live': 'polite' });
      cur.wrap.append(row, info);
      const scaleL = cap => ({ step: 1000, label: 1000, unit: 'l', fmt: m => String(m / 1000) });
      const A = view(row, { kind: 'zylinder', cap: d.a * 1000, ml: 0, scale: scaleL(d.a), name: d.a + ' l', w: 70, h: 30 * d.a }), B = view(row, { kind: 'zylinder', cap: d.b * 1000, ml: 0, scale: scaleL(d.b), name: d.b + ' l', w: 70, h: 30 * d.b });
      const show = () => { A.set(st.s[0] * 1000, true); B.set(st.s[1] * 1000, true); info.textContent = T('uf.stand', { x: st.s[0], y: st.s[1], m: st.moves }); LA.app.krug = { s: st.s.slice(), moves: st.moves }; };
      const act = m => { if (cur.locked) return; const n = pourMoves(st.s, d.a, d.b).find(x => x.m === m); st.s = n.s; st.moves++; show(); };
      const btn = (m, k) => h('button', { type: 'button', class: 'btn e7-act', 'data-m': m, text: T('uf.' + k, d.vars), onclick: () => act(m) });
      cur.wrap.append(h('div', { class: 'e7-acts' }, btn('fa', 'fa'), btn('fb', 'fb'), btn('ea', 'ea'), btn('eb', 'eb'), btn('ab', 'ab'), btn('ba', 'ba')));
      cur.st = st; show();
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => cur.st.s.slice(), { markEl: cur.wrap, onLock: () => { cur.locked = true; } }),
    resultText: resultText('umfuell')
  };

  /* =====================================================================================================
     8  Sachaufgaben mit Hohlmaßen (Brücke E6)
     ===================================================================================================== */
  const SACH = ['glaeser', 'tassen', 'rest', 'flaschen', 'tropf'];
  const sach = {
    generate(level, lp, rng) {
      const kind = rng.pick(SACH);
      let v, sol;
      if (kind === 'glaeser') { const fl = rng.pick([1000, 1500, 2000]), gl = rng.pick([200, 250, 500].filter(x => fl % x === 0)); v = { fl: L(fl), gl: F(gl) }; sol = fl / gl; }
      else if (kind === 'tassen') { const n = rng.int(3, 8), t = rng.pick([150, 200, 250]); v = { n, t: F(t) }; sol = n * t; }
      else if (kind === 'rest') { const fl = rng.pick([1000, 1500, 2000]), dr = rng.int(1, 3) * 250 + rng.pick([0, 100, 200]); v = { fl: L(fl), dr: F(dr) }; sol = fl - dr; }
      else if (kind === 'flaschen') { const n = rng.int(2, 6), f = rng.pick([500, 750, 1500]); v = { n, f: F(f) }; sol = n * f; }
      else { const dpm = rng.pick([2, 3, 5]), min = rng.pick([10, 20, 30, 60]); v = { d: dpm, m: min }; sol = dpm * min; }
      return { key: 'sa' + kind + JSON.stringify(v), kind, prompt: T('sa.p.' + kind, v), data: { vars: Object.assign({ s: F(sol) }, v) }, answerType: 'number', solution: sol, maxLen: 5,
        hints: [hint(1, 'sa.h1.' + kind, v, {}), hint(2, 'sa.h2.' + kind, Object.assign({ s: F(sol) }, v), {})], meta: { ab: 'II', competence: 'sachrechnen' } };
    },
    check: (task, ans) => { const n = Number(ans), s = task.solution; return n === s ? res(true) : res(false, n === s * 10 || n === s / 10 || n * 1000 === s ? 'UMWANDLUNG_NULLEN' : null); },
    solve: task => task.solution,
    label: task => 'Sachaufgabe ' + task.kind,
    praise: task => T('sa.ok.' + task.kind, task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'e7-term e7-small', text: T('uw.merke') })); },
    resultText: resultText('sach')
  };

  /* =====================================================================================================
     7  Schätz-Duell (zu zweit): Gefäß mit Wasser, beide schätzen, wer näher dran ist, bekommt den Punkt
     ===================================================================================================== */
  function duell(box, ctx) {
    box.classList.add('e7-free');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), holder = h('div', { class: 'e7-row' }), guesses = h('div', { class: 'e7-row' }), ctrl = h('div', { class: 'e7-acts' }), score = h('p', { class: 'e7-info' });
    box.append(say, holder, guesses, ctrl, score);
    cur = { views: [], timers: [] };
    const st = { round: 0, points: [0, 0], g: [500, 500], ml: 0 };
    const pub = () => { LA.app.duell = JSON.parse(JSON.stringify(st)); };
    const stepper = i => {
      const out = h('output', { class: 'e7-guess', text: F(st.g[i]) + ' ml' });
      const ch = d => { st.g[i] = Math.max(0, Math.min(2000, st.g[i] + d)); out.textContent = F(st.g[i]) + ' ml'; pub(); };
      return h('div', { class: 'e7-step', 'data-k': i }, h('span', { class: 'e7-kind', text: T('du.kind', { k: i + 1 }) }), h('button', { type: 'button', class: 'btn e7-minus', text: '− 50', onclick: () => ch(-50) }), out, h('button', { type: 'button', class: 'btn e7-plus', text: '+ 50', onclick: () => ch(50) }));
    };
    const round = () => {
      for (const v of cur.views) v.destroy(); cur.views = []; holder.replaceChildren();
      const kind = rng.pick(['flasche', 'kegel', 'tasse', 'schale', 'glas']), cap = rng.pick([1000, 1500, 2000]);
      st.ml = rng.int(2, Math.round(cap / 50) - 2) * 50; st.kind = kind; st.cap = cap; st.g = [500, 500]; st.phase = 'schaetzen';
      const v = new VS.View(holder, { kind, cap, ml: st.ml, w: 140, h: 220, name: T('du.voll', { c: L(cap) }) }); cur.views.push(v);
      guesses.replaceChildren(stepper(0), stepper(1));
      say.textContent = T('du.p');
      ctrl.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary e7-aufloesen', text: T('du.aufloesen'), onclick: reveal }));
      score.textContent = T('du.stand', { a: st.points[0], b: st.points[1] }); pub();
    };
    const reveal = () => {
      const d = st.g.map(x => Math.abs(x - st.ml)), win = d[0] === d[1] ? -1 : d[0] < d[1] ? 0 : 1;
      if (win >= 0) st.points[win]++;
      st.round++; st.phase = 'fertig'; st.win = win;
      say.textContent = T(win < 0 ? 'du.gleich' : 'du.sieg', { k: win + 1, ml: F(st.ml) });
      ctrl.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary e7-weiter', text: T('du.weiter'), onclick: round }));
      score.textContent = T('du.stand', { a: st.points[0], b: st.points[1] }); pub();
    };
    LA.shell.currentText = () => say.textContent;
    ctx.onLeave(() => { for (const v of cur.views) v.destroy(); });
    round();
  }

  LA.app = {
    solvePour, pourMoves, PUZ, scaleFor, L,                                         // für Tests
    modes: { vergleich, ablesen, abfuellen, umwandeln, stuetz, umfuell, duell: { free: duell }, sach }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
