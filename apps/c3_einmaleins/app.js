/* C3 Einmaleins-Tafel und Blitzrechnen – App-Karte C3 in LERNAPPS.md.
   Übungsformen: tafel · blitz · reihe · umkehr · puzzle · bingo (zu zweit) · rennen (zu zweit, Zeitspiel) · detektiv · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, MT = LA.MulTable, DF = LA.DotField;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);

  /* ---------- Stufen: Freigabe wie in den Heften ---------- */
  const NEW = { 1: [2, 5, 10], 3: [4, 8], 4: [3, 6], 5: [9, 7] };      // neue Reihen je Stufe (Stufe 2: Quadrataufgaben)
  /** Aufgaben [r, c], die auf einer Stufe neu dazukommen (mit Tauschaufgaben) */
  function newTasks(level) {
    const out = [];
    if (level === 2) { for (let q = 1; q <= 10; q++) out.push([q, q]); return out; }
    for (const c of NEW[level] || []) for (let r = 1; r <= 10; r++) { out.push([r, c]); if (r !== c) out.push([c, r]); }
    return out;
  }
  /** alle bis zur Stufe freigegebenen Aufgaben (ohne Doppelte) */
  function pool(level) {
    const seen = new Set(), out = [];
    for (let l = 1; l <= Math.min(level, 5); l++) for (const t of newTasks(l)) { const k = MT.key(t[0], t[1]); if (!seen.has(k)) { seen.add(k); out.push(t); } }
    return out;
  }
  /** Ableitungshilfe (wie in C2): nächste Kernaufgabe zu r – [k, Abstand] */
  const helper = r => ({ 3: [2, 1], 4: [5, -1], 6: [5, 1], 7: [5, 2], 8: [10, -2], 9: [10, -1] }[r] || null);
  const neighbours = (r, c) => [r * (c + 1), r * (c - 1), (r + 1) * c, (r - 1) * c].filter(x => x > 0);

  /* ---------- Einstellungen und Kartei ---------- */
  let forced = {};                                          // nur für Tests
  const setting = (k, def) => { if (k in forced) return forced[k]; try { const a = LA.profiles.settings.app; return a && a[k] != null ? a[k] : def; } catch (e) { return def; } };      // ohne geladene Profile (Tests): Voreinstellung
  /** Zeitgrenze in ms – im F-Profil standardmäßig keine (null) */
  const limit = lp => (lp === 'F' && !setting('zeitF', false) ? null : 1000 * setting('zeit', 4));
  const cardKey = (kind, r, c) => kind + ':' + r + ':' + c;
  function kartei() { const s = LA.shell && LA.shell.session; return s && s.pdata ? { L: new LA.engine.Leitner(s.pdata.leitner), s } : null; }
  /** Karte aus der Kartei wählen: fällige zuerst, niedrige Fächer vor hohen; ohne Kartei (Tests) zufällig */
  function choose(kind, tasks, rng) {
    const K = kartei();
    if (!K) return rng.pick(tasks);
    const day = LA.engine.Leitner.day(), c = K.L.cards;
    for (const t of tasks) K.L.add(cardKey(kind, t[0], t[1]), day);
    // gleich dringliche Karten in zufälliger Reihenfolge (sonst kämen bei einer neuen Kartei immer dieselben Aufgaben zuerst)
    const order = rng.shuffle(tasks).sort((x, y) => { const a = c[cardKey(kind, x[0], x[1])], b = c[cardKey(kind, y[0], y[1])]; return (a.d > day) - (b.d > day) || a.b - b.b; });
    return rng.pick(order.slice(0, 8));
  }
  /** Kartei fortschreiben: sofort richtig und schnell → ein Fach weiter · richtig, aber langsam → bleibt · sonst zurück in Fach 1 */
  function record(kind, task, r, lp, t0) {
    if (task.carded) return;
    task.carded = true;
    const K = kartei(); if (!K) return;
    const ok = r.result === 'ok', lim = limit(lp), fast = ok && (lim == null || Date.now() - t0 < lim), d = task.data, day = LA.engine.Leitner.day();
    const keys = [cardKey(kind, d.r, d.c)];
    if (setting('tausch', true) && d.r !== d.c) keys.push(cardKey(kind, d.c, d.r));
    for (const k of keys) { K.L.answer(k, ok, fast, day); K.L.cards[k].t = 1; }      // t: Karte wurde wirklich geübt (färbt das Feld der Tafel)
    K.s.pdata.leitner = K.L.toJSON(); LA.shell.save();
  }
  /** Färbung eines Feldes aus dem Fach: 0 nichts · 1 hell (geübt, Fach 1–2) · 2 mittel (Fach 3) · 3 kräftig (sicher, Fach 4–5) */
  const shade = b => (!b ? 0 : b <= 2 ? 1 : b === 3 ? 2 : 3);
  function levelsFrom(leitner, onlyTouched) {
    const out = {}, cards = (leitner && leitner.cards) || {};
    for (const k in cards) { const m = /^m:(\d+):(\d+)$/.exec(k); if (m && (!onlyTouched || cards[k].t || cards[k].b > 1)) out[MT.key(+m[1], +m[2])] = shade(cards[k].b); }
    return out;
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'c3-mat' }), zone = h('div', { class: 'c3-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); zone.remove(); });
    return cur;
  }
  const doneInput = (entry, submit, getAnswer) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => cur.f && cur.f.setInteractive(false) });
  /** Punktefeld als Ableitungshilfe einblenden */
  function showField(r, c, k) {
    if (!cur.field) { const box = h('div', { class: 'c3-field' }); cur.wrap.append(box); cur.field = new DF(box, { r, c, interactive: false }); cur.parts.push(cur.field); }
    cur.field.setState({ r, c, split: k && k < r ? { dir: 'h', at: k } : null });
  }

  /* =====================================================================================================
     2  Tägliche Blitzrunde und 3  Reihe üben (P4, AB I): Malaufgaben aus der Kartei
     ===================================================================================================== */
  function drill(id, tasksOf) {
    const mode = {
      generate(level, lp, rng) {
        const [r, c] = choose('m', tasksOf(level), rng), p = r * c, hp = helper(r);
        const v = { r, c, p }, h1 = hp ? (hp[1] > 0 ? 'bl.h1.plus' : 'bl.h1.minus') : 'bl.h1.kern';
        if (hp) Object.assign(v, { k: hp[0], kp: hp[0] * c, d: Math.abs(hp[1]) });
        const task = { key: 'm' + r + 'x' + c, prompt: T('bl.q'), say: T('bl.say', v), data: { r, c, p, k: hp ? Math.min(hp[0], r) : null, vars: v }, answerType: 'number', solution: p, maxLen: 3,
          hints: [hint(1, h1, v, { field: true }), hint(2, 'bl.h2', v, { field: true })], meta: { ab: 'I', competence: 'auswendig' } };
        if (lp === 'F') {                                   // früh: Auswahl aus vier Ergebnissen
          const opts = new Set([p]);
          for (const x of rng.shuffle(neighbours(r, c).concat([r + c, p + 1, p + 10, p + 2]))) if (opts.size < 4 && x !== p && x > 0) opts.add(x);
          Object.assign(task, { answerType: 'choice', choices: [...opts].sort((a, b) => a - b).map(x => ({ value: x, label: String(x) })) });
        }
        return task;
      },
      check(task, ans) {
        const d = task.data, a = Number(ans);
        if (a !== d.p) return res(false, neighbours(d.r, d.c).includes(a) ? 'REIHE_VERWECHSELT' : undefined);
        const ms = mode.t0 ? Date.now() - mode.t0 : 0, lim = limit(mode.lp), fast = !task.slow && (lim == null || ms < lim);
        // lange Zeit, die mit dem kleineren Faktor wächst: das Kind sagt vermutlich die Reihe auf
        const small = Math.min(d.r, d.c), counts = mode.lp !== 'F' && small >= 4 && ms > 1500 * small;
        return { ok: true, obs: counts ? ['ZAEHLT_REIHE'] : [], praise: T(fast && lim != null ? 'bl.ok.fast' : 'bl.ok', d.vars) };
      },
      solve: task => task.solution,
      label: task => task.data.r + ' · ' + task.data.c,
      render(stage, task, ctx) {
        mount(stage, ctx);
        cur.wrap.append(h('div', { class: 'c3-term', text: T('bl.p', task.data.vars) }));
        mode.t0 = Date.now(); mode.lp = ctx.lp;
      },
      onResult(task, r, ctx) { if (r.result !== 'ok') task.slow = true; record('m', task, r, ctx.lp, mode.t0); },
      applyHint(hi, task) { const d = task.data; if ((hi.action || {}).field) showField(d.r, d.c, d.k); },
      resultText(sum, ctx) {
        const K = kartei(); if (!K) return null;
        const keys = tasksOf(ctx.level).map(t => cardKey('m', t[0], t[1]));
        return T('bl.res', { k: keys.filter(k => K.L.cards[k] && K.L.cards[k].b >= 2).length, all: keys.length });
      }
    };
    return mode;
  }
  const blitz = drill('blitz', pool);
  const reihe = drill('reihe', newTasks);

  /* =====================================================================================================
     4  Umkehraufgaben (P4, AB I): 42 : 6 und _ · 7 = 56
     ===================================================================================================== */
  const umkehr = {
    generate(level, lp, rng) {
      const [r, c] = choose('d', pool(level).filter(t => t[0] > 1 && t[1] > 1), rng), p = r * c, kind = level === 6 || rng.chance(0.5) ? 'geteilt' : 'luecke', v = { r, c, p };
      return { key: 'u' + kind[0] + p + ':' + c, kind, prompt: T('um.q'), say: T('um.say.' + kind, v), data: { r, c, p, vars: v }, answerType: 'number', solution: r, maxLen: 3,
        hints: [hint(1, 'um.h1', v, {}), hint(2, 'um.h2', v, { field: true })], meta: { ab: 'I', competence: 'umkehr' } };
    },
    check(task, ans) {
      const d = task.data, a = Number(ans);
      if (a === d.r) return res(true);
      if (a === d.p || (a === d.c && d.c !== d.r) || a === d.p * d.c || a === d.p - d.c) return res(false, 'UMKEHR_FALSCH');
      return res(false, Math.abs(a - d.r) === 1 ? 'REIHE_VERWECHSELT' : undefined);
    },
    solve: task => task.solution,
    label: task => (task.kind === 'geteilt' ? task.data.p + ' : ' + task.data.c : '_ · ' + task.data.c + ' = ' + task.data.p),
    praise: task => T('um.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'c3-term', text: T('um.p.' + task.kind, task.data.vars) })); umkehr.t0 = Date.now(); },
    onResult(task, r, ctx) { record('d', task, r, ctx.lp, umkehr.t0); },
    applyHint(hi, task) { const d = task.data; if ((hi.action || {}).field) showField(d.r, d.c, null); },
    resultText: resultText('umkehr')
  };

  /* =====================================================================================================
     5  Tafel-Puzzle (P2, AB II): Ergebnis an die richtige Stelle der leeren Tafel
     ===================================================================================================== */
  const cellNames = keys => keys.map(k => { const x = MT.parse(k); return x.r + ' · ' + x.c; }).join(', ');
  const nextTo = (k, good) => good.some(gk => { const a = MT.parse(k), b = MT.parse(gk); return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1; });
  const puzzle = {
    generate(level, lp, rng) {
      const [r, c] = rng.pick(pool(level).filter(t => t[0] > 1 && t[1] > 1)), p = r * c, cells = MT.cellsFor(p);
      // einige Ergebnisse stehen schon da (Kernaufgaben geben Halt), aber keines mit dem gesuchten Ergebnis
      const anchors = [];
      for (const a of lp === 'Fuchs' ? [1] : lp === 'F' ? [1, 2, 5, 10] : [1, 5, 10]) for (let i = 1; i <= 10; i++) for (const k of [MT.key(a, i), MT.key(i, a)]) if (a * i !== p && !anchors.includes(k)) anchors.push(k);
      const v = { r, c, p, list: cellNames(cells) };
      return { key: 'pu' + p + ':' + r, prompt: T('pu.p', v), data: { r, c, p, cells, shown: anchors, vars: v }, answerType: 'component', solution: MT.key(r, c),
        hints: [hint(1, 'pu.h1', v, { rows: true }), hint(2, 'pu.h2', v, { show: true })], meta: { ab: 'II', competence: 'struktur' } };
    },
    check(task, ans) {
      const d = task.data;
      if (ans == null) return res(false);
      if (d.cells.includes(ans)) { const k = MT.parse(ans), rest = d.cells.filter(x => x !== ans); return { ok: true, praise: T(rest.length ? 'pu.ok.mehr' : 'pu.ok', { r: k.r, c: k.c, p: d.p, list: cellNames(rest) }) }; }
      return res(false, nextTo(ans, d.cells) ? 'REIHE_VERWECHSELT' : undefined);
    },
    brief: ans => (ans == null ? 'nichts gewählt' : cellNames([ans])),
    solve: task => task.solution,
    label: task => 'Tafel-Puzzle: ' + task.data.p,
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.zone.append(h('div', { class: 'c3-card', text: String(d.p) })); cur.f = new MT(cur.wrap, { mode: 'pick', shown: d.shown }); cur.parts.push(cur.f); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.f.getValue().picked),
    applyHint(hi, task) {
      const d = task.data, a = hi.action || {}, f = cur.f;
      if (a.rows) { const k = MT.parse(d.cells[0]); f.highlight(Array.from({ length: 10 }, (_, i) => MT.key(k.r, i + 1))); }
      if (a.show) { f.setInteractive(false); f.highlight([]); f.reveal(d.cells); f.setState({ selected: [task.solution] }); }
    },
    afterOk(task) { cur.f.reveal(task.data.cells); },
    resultText: resultText('puzzle')
  };

  /* =====================================================================================================
     8  Zahlen-Detektiv (P4, AB II): alle Aufgaben mit einem Ergebnis finden
     ===================================================================================================== */
  const detektiv = {
    generate(level, lp, rng) {
      const cands = [...new Set(pool(level).map(t => t[0] * t[1]))].filter(p => { const n = MT.cellsFor(p).length; return n >= 2 && n <= 4; });
      const p = rng.pick(cands), cells = MT.sort(MT.cellsFor(p)), v = { p, n: cells.length, list: cellNames(cells) };
      return { key: 'de' + p, prompt: T('de.p', v), data: { p, cells, vars: v }, answerType: 'component', solution: cells,
        hints: [hint(1, 'de.h1', v, {}), hint(2, 'de.h2', v, { show: true })], meta: { ab: 'II', competence: 'struktur' } };
    },
    check(task, ans) {
      const d = task.data;
      if (ans.length === d.cells.length && ans.every((k, i) => k === d.cells[i])) return res(true);
      const wrong = ans.filter(k => !d.cells.includes(k));
      return res(false, wrong.some(k => nextTo(k, d.cells)) ? 'REIHE_VERWECHSELT' : undefined);
    },
    brief: ans => (ans.length ? cellNames(ans) : 'nichts gewählt'),
    solve: task => task.solution,
    label: task => 'Detektiv: Ergebnis ' + task.data.p,
    praise: task => T('de.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.f = new MT(cur.wrap, { mode: 'multi', shown: 'none' }); cur.parts.push(cur.f); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.f.getValue().selected),
    applyHint(hi, task) { if ((hi.action || {}).show) { const f = cur.f; f.setInteractive(false); f.reveal(task.data.cells); f.setState({ selected: task.data.cells }); } },
    afterOk(task) { cur.f.reveal(task.data.cells); },
    resultText: resultText('detektiv')
  };

  /* =====================================================================================================
     9  Tafel-Muster (Fuchs, AB III)
     ===================================================================================================== */
  const FO = ['gerade', 'warum', 'quer', 'halb', 'ungerade'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'gerade') {
        const c = rng.int(2, 9), nums = Array.from({ length: 7 }, (_, i) => (i + 1 + (c > 5 ? 0 : 2)) * c).filter(x => x <= 10 * c), sol = nums.filter(x => x % 2 === 0), v = { c, list: sol.join(', ') };
        return { key: 'gerade' + c, kind, prompt: T('fo.gerade.p', v), data: { c, nums, vars: v }, answerType: 'multi', solution: sol,
          hints: [hint(1, 'fo.gerade.h1', v, {}), hint(2, 'fo.gerade.h2', v, {})], meta };
      }
      if (kind === 'warum') {
        const i = rng.int(2, 8), order = rng.shuffle(['a', 'b', 'c']), v = { x: 9 * i, y: 9 * (i + 1) };
        return { key: 'warum' + i + order.join(''), kind, prompt: T('fo.warum.p'), data: { vars: v }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.warum.' + o, v) })), hints: [hint(1, 'fo.warum.h1', v, {}), hint(2, 'fo.warum.h2', v, {})], meta };
      }
      if (kind === 'quer') {
        const r = rng.int(2, 10), p = 9 * r, v = { r, p, z: Math.floor(p / 10), e: p % 10 };
        return { key: 'quer' + r, kind, prompt: T('fo.quer.p', v), data: { vars: v }, answerType: 'number', solution: 9, maxLen: 2,
          hints: [hint(1, 'fo.quer.h1', v, {}), hint(2, 'fo.quer.h2', v, {})], meta };
      }
      if (kind === 'halb') {
        const n = rng.int(3, 10), s = n * (n + 1) / 2, v = { n, nn: n * n, rest: n * n - n, h: (n * n - n) / 2, s };
        return { key: 'halb' + n, kind, prompt: T('fo.halb.p', v), data: { vars: v }, answerType: 'number', solution: s, maxLen: 3,
          hints: [hint(1, 'fo.halb.h1', v, {}), hint(2, 'fo.halb.h2', v, {})], meta };
      }
      const c = rng.int(2, 9), odd = []; for (let i = 1; i <= 10; i++) if ((i * c) % 2) odd.push(i * c);
      const v = { c, s: odd.length, list: odd.join(', ') };
      return { key: 'ungerade' + c, kind, prompt: T('fo.ungerade.p', v), data: { c, vars: v }, answerType: 'number', solution: odd.length, maxLen: 2,
        hints: [hint(1, 'fo.ungerade.h1', v, {}), hint(2, odd.length ? 'fo.ungerade.h2' : 'fo.ungerade.h2.null', v, {})], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'gerade') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]));
      if (k === 'warum') return res(ans === 'a');
      return res(Number(ans) === task.solution);
    },
    brief: ans => (Array.isArray(ans) ? ans.join(',') : ans),
    solve: task => task.solution,
    label: task => ({ gerade: 'Finde alle geraden Ergebnisse der Reihe ', warum: 'Begründe: Ziffernsumme der 9er-Reihe', quer: 'Ziffernsumme in der 9er-Reihe: ', halb: 'Aufgaben ohne Tauschaufgaben, Tafel bis ', ungerade: 'Ungerade Ergebnisse der Reihe ' }[task.kind]) + (task.data.c || task.data.vars.r || task.data.vars.n || ''),
    praise: task => (task.kind === 'gerade' && task.solution.length === task.data.nums.length ? T('fo.gerade.ok.alle', task.data.vars) : T('fo.' + task.kind + '.ok', task.data.vars)),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {                              // die Reihe als Streifen (passt auch neben den Ziffernblock)
      mount(stage, ctx);
      const c = task.data.c || (task.kind === 'halb' ? null : 9);
      if (c) cur.wrap.append(h('ol', { class: 'c3-strip' }, Array.from({ length: 10 }, (_, i) => h('li', { text: (i + 1) + ' · ' + c + ' = ' + (i + 1) * c }))));
      else cur.wrap.append(h('div', { class: 'c3-term', text: task.data.vars.n + ' · ' + task.data.vars.n }));
    },
    input(entry, task, submit) { const api = LA.inputs.multi(entry, task.data.nums, submit), sol = api.solution; api.solution = t => sol(t.solution); return api; },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     1  Meine Tafel: Sammelbild aus der Kartei – Antippen zeigt das Punktefeld
     ===================================================================================================== */
  function tafel(box, ctx) {
    box.classList.add('c3-free');
    const s = LA.shell.session, levels = levelsFrom(s && s.pdata && s.pdata.leitner, true), cards = (s && s.pdata && s.pdata.leitner && s.pdata.leitner.cards) || {};
    const holder = h('div', { class: 'c3-mat' }), side = h('div', { class: 'c3-side' }), say = h('p', { class: 'prompt', 'aria-live': 'polite', text: T('ta.p') }), info = h('p', { class: 'c3-info' }), fieldBox = h('div', { class: 'c3-field' });
    const f = new MT(holder, { mode: 'pick', levels });
    let field = null;
    f.on('pick', ({ key }) => {
      const k = MT.parse(key), card = cards[cardKey('m', k.r, k.c)], b = card && levels[key] ? card.b : 0;
      say.textContent = T('ta.cell', { r: k.r, c: k.c, p: k.r * k.c });
      info.textContent = b ? T('ta.box', { b }) : T('ta.box0');
      if (!field) field = new DF(fieldBox, { r: k.r, c: k.c, interactive: false }); else field.setState({ r: k.r, c: k.c, split: null });
    });
    const legend = h('div', { class: 'c3-legend' }, [1, 2, 3].map(i => h('span', { class: 'c3-leg' }, h('span', { class: 'mt-cell mt-l' + i + ' c3-swatch', 'aria-hidden': 'true' }), h('span', { text: T('ta.leg' + i) }))));
    side.append(say, info, fieldBox, legend, h('p', { class: 'c3-count', text: T('ta.count', { n: Object.keys(levels).length }) }));
    box.append(holder, side);
    ctx.onLeave(() => { f.destroy(); if (field) field.destroy(); });
    LA.shell.currentText = () => say.textContent;
    LA.app.board = { levels, colored: Object.keys(levels).length };
  }

  /* =====================================================================================================
     6  Bingo (zu zweit): 3 × 3-Karten mit Ergebnissen, die App ruft Aufgaben
     ===================================================================================================== */
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  function bingo(box, ctx) {
    box.classList.add('c3-bingo');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), call = h('div', { class: 'c3-term c3-call' }), nextBtn = h('button', { type: 'button', class: 'btn btn-primary', text: T('bi.next') });
    const cards = [1, 2].map(p => ({ el: h('div', { class: 'c3-bcard' }), head: h('div', { class: 'c3-phead', text: T('bi.player', { p }) }), grid: h('div', { class: 'c3-bgrid' }), nums: [], hit: [] }));
    cards.forEach(c => c.el.append(c.head, c.grid));
    box.append(h('div', { class: 'c3-btop' }, say, call, nextBtn), h('div', { class: 'c3-bcards' }, cards.map(c => c.el)));
    let deck = [], current = null, won = 0;
    const draw = () => {
      cards.forEach((c, ci) => c.grid.replaceChildren(...c.nums.map((n, i) => h('button', { type: 'button', class: 'btn c3-bcell' + (c.hit[i] ? ' is-hit' : ''), 'aria-pressed': String(!!c.hit[i]), text: String(n), disabled: !!won || c.hit[i],
        onclick: () => { if (!current || n !== current[0] * current[1]) return; c.hit[i] = true; if (LINES.some(l => l.every(x => c.hit[x]))) { won = ci + 1; say.textContent = T('bi.won', { p: won }); LA.feedback.tone(); nextBtn.textContent = T('bi.again'); } draw(); } }))));
      call.textContent = current ? T('bi.call', { r: current[0], c: current[1] }) : '';
      LA.app.bingo = { cards: cards.map(c => ({ nums: c.nums.slice(), hit: c.hit.slice() })), current, won, left: deck.length };
    };
    const fresh = () => {
      const all = pool(5).filter(t => t[0] > 1 && t[1] > 1), products = [...new Set(all.map(t => t[0] * t[1]))];
      cards.forEach(c => { c.nums = LA.rng.fair.shuffle(products).slice(0, 9); c.hit = new Array(9).fill(false); });
      const need = new Set(cards.flatMap(c => c.nums));
      deck = LA.rng.fair.shuffle([...need].map(p => LA.rng.fair.pick(all.filter(t => t[0] * t[1] === p))));      // jedes Ergebnis der Karten wird einmal gerufen
      current = null; won = 0; say.textContent = T('bi.start'); nextBtn.textContent = T('bi.next'); draw();
    };
    nextBtn.addEventListener('click', () => { if (won || !deck.length) return fresh(); current = deck.pop(); draw(); });
    LA.shell.currentText = () => say.textContent;
    fresh();
  }

  /* =====================================================================================================
     7  Einmaleins-Rennen (zu zweit, Zeitspiel): geteilter Bildschirm, gleiche Aufgabe – nur wenn freigeschaltet
     ===================================================================================================== */
  function rennen(box, ctx) {
    box.classList.add('c3-race');
    if (!ctx.settings.rennen) { box.append(h('p', { class: 'prompt', text: T('rn.locked') })); LA.app.race = { locked: true }; return; }
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), term = h('div', { class: 'c3-term' }), go = h('button', { type: 'button', class: 'btn btn-primary', text: T('rn.start') });
    const sides = [1, 2].map(p => ({ el: h('div', { class: 'c3-rside' }), head: h('div', { class: 'c3-phead' }), opts: h('div', { class: 'c3-ropts' }), n: 0 }));
    sides.forEach(s => s.el.append(s.head, s.opts));
    box.append(sides[0].el, h('div', { class: 'c3-rmid' }, say, term, go), sides[1].el);
    let task = null, over = false;
    const draw = () => {
      sides.forEach((s, i) => {
        s.head.textContent = T('rn.player', { p: i + 1, n: s.n });
        s.opts.replaceChildren(...(task ? task.opts.map(x => h('button', { type: 'button', class: 'btn c3-ropt', text: String(x), onclick: () => answer(i, x) })) : []));
      });
      term.textContent = task ? T('rn.task', { r: task.r, c: task.c }) : '';
      go.hidden = !!task && !over;
      LA.app.race = { task, scores: sides.map(s => s.n), over };
    };
    const next = () => {
      const [r, c] = LA.rng.fair.pick(pool(5).filter(t => t[0] > 1 && t[1] > 1)), p = r * c, opts = new Set([p]);
      for (const x of LA.rng.fair.shuffle(neighbours(r, c).concat([r + c, p + 1, p + 10]))) if (opts.size < 4 && x !== p) opts.add(x);
      task = { r, c, p, opts: LA.rng.fair.shuffle([...opts]) }; over = false; say.textContent = ''; draw();
    };
    const answer = (i, x) => {
      if (!task || over || x !== task.p) return;            // falsche Antwort: nichts passiert, kein Abzug
      sides[i].n++;
      say.textContent = T('rn.point', { p: i + 1, r: task.r, c: task.c, res: task.p });
      if (sides[i].n >= 5) { over = true; say.textContent = T('rn.won', { p: i + 1 }); go.textContent = T('rn.again'); LA.feedback.tone(); task = null; draw(); go.hidden = false; return; }
      next(); say.textContent = T('rn.point', { p: i + 1, r: task.r, c: task.c, res: x });
    };
    go.addEventListener('click', () => { if (over) { sides.forEach(s => { s.n = 0; }); go.textContent = T('rn.start'); } next(); });
    LA.shell.currentText = () => say.textContent || term.textContent;
    draw();
  }

  /* ---------- Lehrkraftbereich: Stand der Kartei nachvollziehbar ---------- */
  /* =====================================================================================================
     W-C3  Zehnereinmaleins und Stufenzahlen (Klasse 4): eigene Leitner-Kästen (Schlüssel z:… und s:…), getrennt vom
           kleinen Einmaleins (m:…, d:…) – dessen Fortschritt bleibt unverändert (Abnahme). Eigene Sammeltafel „Zehner-Tafel“.
     ===================================================================================================== */
  const F = n => LA.fmt(n);
  const ZTYPES = ['rz', 'zr', 'zz', 'div'];
  /** 7 · 80 (rz) · 60 · 9 (zr) · 40 · 30 (zz) · 560 : 70 (div) aus den Kernzahlen r, c */
  function zTask(type, r, c) {
    if (type === 'rz') return { a: r, b: 10 * c, p: 10 * r * c, op: '·', zeros: 1 };
    if (type === 'zr') return { a: 10 * r, b: c, p: 10 * r * c, op: '·', zeros: 1 };
    if (type === 'zz') return { a: 10 * r, b: 10 * c, p: 100 * r * c, op: '·', zeros: 2 };
    return { a: 10 * r * c, b: 10 * c, p: r, op: ':', zeros: 0 };
  }
  const STYPES = ['m10', 'm100', 'm1000', 'd10', 'd100', 'd1000'];
  function sTask(type, a) { const f = Number(type.slice(1)); return type[0] === 'm' ? { a, b: f, p: a * f, op: '·' } : { a: a * f, b: f, p: a, op: ':' }; }
  const zKey = (type, r, c) => 'z:' + type + ':' + r + ':' + c, sKey = (type, a) => 's:' + type + ':' + a;
  /** fällige Karte wählen (niedrige Fächer zuerst), ohne Kartei zufällig */
  function chooseKey(keys, rng) {
    const K = kartei(); if (!K) return rng.pick(keys);
    const day = LA.engine.Leitner.day(), c = K.L.cards; for (const k of keys) K.L.add(k, day);
    const order = rng.shuffle(keys).sort((x, y) => (c[x].d > day) - (c[y].d > day) || c[x].b - c[y].b);
    return rng.pick(order.slice(0, 8));
  }
  function recordKey(key, task, r, lp, t0) {
    if (task.carded) return; task.carded = true;
    const K = kartei(); if (!K) return;
    const ok = r.result === 'ok', lim = limit(lp), fast = ok && !task.slow && (lim == null || Date.now() - t0 < lim + 2000), day = LA.engine.Leitner.day();
    K.L.answer(key, ok, fast, day); K.L.cards[key].t = 1;
    K.s.pdata.leitner = K.L.toJSON(); LA.shell.save();
  }
  const ALLZ = []; for (const t of ZTYPES) for (let r = 2; r <= 9; r++) for (let c = 2; c <= 9; c++) ALLZ.push(zKey(t, r, c));
  const ALLS = []; for (const t of STYPES) for (let a = 2; a <= 99; a++) ALLS.push(sKey(t, a));
  function bigDrill(id, all, parse, h1) {
    const mode = {
      generate(level, lp, rng) {
        const key = chooseKey(all, rng), q = parse(key), v = Object.assign({ a: F(q.a), b: F(q.b), p: F(q.p), op: q.op }, q.vars);
        return { key: id + ':' + key, prompt: T('zb.q'), data: { card: key, q, vars: v }, answerType: 'number', solution: q.p, maxLen: 7,
          hints: [hint(1, h1(q), v, {}), hint(2, 'zb.h2', v, {})], meta: { ab: 'I', competence: 'zehner' } };
      },
      check(task, ans) { const a = Number(LA.unfmt(ans)), p = task.solution; return a === p ? res(true) : res(false, a === p * 10 || a * 10 === p || a === p * 100 || a * 100 === p ? 'NULLEN_FALSCH' : undefined); },
      solve: task => task.solution,
      label: task => task.data.q.a + ' ' + task.data.q.op + ' ' + task.data.q.b,
      praise: task => T('zb.ok', task.data.vars),
      render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'c3-term', text: task.data.vars.a + ' ' + task.data.q.op + ' ' + task.data.vars.b + ' = ?' })); mode.t0 = Date.now(); mode.lp = ctx.lp; },
      onResult(task, r, ctx) { if (r.result !== 'ok') task.slow = true; recordKey(task.data.card, task, r, ctx.lp, mode.t0); },
      resultText() { const K = kartei(); if (!K) return null; return T('zb.res', { k: all.filter(k => K.L.cards[k] && K.L.cards[k].b >= 2).length, all: all.length }); }
    };
    return mode;
  }
  const zehner = bigDrill('z', ALLZ, key => { const [, t, r, c] = key.split(':'), q = zTask(t, +r, +c); q.vars = { r: +r, c: +c, k: (+r) * (+c), kern: t === 'div' ? F(q.a / 10) + ' : ' + (+c) : r + ' · ' + c }; q.type = t; return q; },
    q => (q.type === 'div' ? 'zb.h1.div' : q.type === 'zz' ? 'zb.h1.zz' : 'zb.h1.z'));
  const stufen = bigDrill('s', ALLS, key => { const [, t, a] = key.split(':'), q = sTask(t, +a); q.vars = { f: F(q.b), n: String(q.b).length - 1 }; q.type = t; return q; },
    q => (q.op === '·' ? 'zb.h1.mal' : 'zb.h1.durch'));
  /** Zehner-Tafel: Produkte 20 … 810 (r · c0), gefärbt nach dem Fach der Karte r · c0 */
  function zehnertafel(box, ctx) {
    box.classList.add('c3-free');
    const s = LA.shell.session, cards = (s && s.pdata && s.pdata.leitner && s.pdata.leitner.cards) || {};
    const say = h('p', { class: 'prompt', 'aria-live': 'polite', text: T('zt.p') }), grid = h('div', { class: 'c3-ztafel', role: 'grid' });
    let colored = 0;
    for (let r = 2; r <= 9; r++) for (let c = 2; c <= 9; c++) {
      const card = cards[zKey('rz', r, c)], b = card && (card.t || card.b > 1) ? card.b : 0, lv = shade(b); if (lv) colored++;
      grid.append(h('button', { type: 'button', class: 'c3-zcell mt-cell' + (lv ? ' mt-l' + lv : ''), 'aria-label': r + ' · ' + (10 * c) + ' = ' + (10 * r * c), text: String(10 * r * c), onclick: () => { say.textContent = T('zt.cell', { r, z: 10 * c, p: 10 * r * c }) + ' ' + (b ? T('ta.box', { b }) : T('ta.box0')); } }));
    }
    box.append(h('div', { class: 'c3-mat' }, grid), h('div', { class: 'c3-side' }, say, h('p', { class: 'c3-count', text: T('zt.count', { n: colored }) })));
    LA.shell.currentText = () => say.textContent;
    LA.app.zboard = { colored };
  }

  function teacherView(box, pd) {
    const cards = (pd.leitner && pd.leitner.cards) || {}, day = LA.engine.Leitner.day(), count = [0, 0, 0, 0, 0, 0], due = [0, 0, 0, 0, 0, 0];
    const keys = Object.keys(cards).filter(k => /^[md]:/.test(k)), zkeys = Object.keys(cards).filter(k => /^[zs]:/.test(k));
    for (const k of keys) { count[cards[k].b]++; if (cards[k].d <= day) due[cards[k].b]++; }
    box.append(h('h3', { text: 'Leitner-Kartei' }));
    if (!keys.length) { box.append(h('p', { text: 'Noch keine Karten in der Kartei.' })); return; }
    box.append(h('p', { class: 't-mute', text: 'Sofort richtig und schneller als die Blitz-Zeit: ein Fach weiter. Richtig, aber langsamer: Karte bleibt. Falsch: zurück in Fach 1. Wiedervorlage: Fach 1 täglich, Fach 2 nach 2 Tagen, Fach 3 nach 4, Fach 4 nach 8, Fach 5 (sicher) nach 16 Tagen.' }));
    box.append(h('div', { class: 't-scroll' }, h('table', { class: 't-table' },
      h('thead', {}, h('tr', {}, ['Fach', 'Karten', 'davon heute fällig'].map(x => h('th', { text: x })))),
      h('tbody', {}, [1, 2, 3, 4, 5].map(b => h('tr', {}, h('td', { text: 'Fach ' + b + (b === 5 ? ' (sicher)' : '') }), h('td', { text: String(count[b]) }), h('td', { text: String(due[b]) })))))));
    const weak = keys.filter(k => cards[k].b === 1 && cards[k].t).slice(0, 12).map(k => { const p = k.split(':'); return p[0] === 'm' ? p[1] + ' · ' + p[2] : (p[1] * p[2]) + ' : ' + p[2]; });
    if (weak.length) box.append(h('p', { text: 'Zuletzt zurück in Fach 1: ' + weak.join(', ') }));
    if (zkeys.length) {                                  // W-C3: eigene Kästen für Zehnereinmaleins und Stufenzahlen
      const zc = [0, 0, 0, 0, 0, 0]; for (const k of zkeys) zc[cards[k].b]++;
      box.append(h('h3', { text: 'Zehnereinmaleins und Stufenzahlen (eigene Kartei)' }), h('p', { text: [1, 2, 3, 4, 5].map(b => 'Fach ' + b + ': ' + zc[b]).join(' · ') }));
    }
  }

  LA.app = {
    setSetting: (k, v) => { if (v === undefined) delete forced[k]; else forced[k] = v; }, newTasks, pool, limit, shade, levelsFrom, cardKey, record, helper,      // für Tests
    teacherView,
    zTask, sTask, ALLZ, ALLS,
    modes: { tafel: { free: tafel }, blitz, reihe, umkehr, puzzle, bingo: { free: bingo }, rennen: { free: rennen }, detektiv, forscher, zehner, stufen, zehnertafel: { free: zehnertafel } }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
