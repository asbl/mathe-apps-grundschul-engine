/* B5 Schriftliche Addition – App-Karte B5 in LERNAPPS.md.
   Übungsformen: material · begleitet · selbst · untereinander · ueberschlag · kleckse · zielzahl (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, S = LA.Scheme;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

  /* ---------- Einstellungen ---------- */
  let forced = {};
  const setting = (k, def) => { if (k in forced) return forced[k]; try { const a = LA.profiles.settings.app; return a && a[k] != null ? a[k] : def; } catch (e) { return def; } };
  const carryPos = () => (setting('uebertrag', 'unten') === 'oben' ? 'oben' : 'unten');

  /* ---------- Zahlen ---------- */
  /** Anzeige: mit Komma als Geldbetrag (Cent → „12,45 €“) */
  const fmt = (n, dec) => (dec ? (n / 100).toFixed(2).replace('.', ',') + ' €' : LA.fmt(n));      // Q1: 340 000 mit schmalem Leerzeichen
  const term = (nums, dec) => nums.map(n => fmt(n, dec)).join(' + ');
  /** Ziffernfolge fürs Schema (mit Komma mindestens drei Ziffern: 0,85 → „085“) */
  const str = (n, dec) => (dec ? String(n).padStart(3, '0') : String(n));
  const carries = nums => S.add(nums).carry.filter(Boolean).length;
  /** Summanden einer Stufe: { nums, dec, sum } */
  function gen(level, lp, rng) {
    for (;;) {
      let nums, dec = 0;
      const F = lp === 'F', X = lp === 'Fuchs';
      if (level === 1) nums = F ? [rng.int(11, 78), rng.int(11, 78)] : [rng.int(101, 788), rng.int(101, 788)];
      else if (level === 2) nums = F ? [rng.int(15, 79), rng.int(12, 79)] : [rng.int(104, 799), rng.int(104, 799)];
      else if (level === 3) nums = X ? [rng.int(1005, 4899), rng.int(1005, 4899)] : [rng.int(125, 899), rng.int(125, 899)];
      else if (level === 4) nums = F ? [rng.int(12, 99), rng.int(12, 99), rng.int(12, 99)] : [rng.int(105, 499), rng.int(105, 399), rng.int(12, 299)];
      else if (level === 5) { dec = 2; nums = F ? [5 * rng.int(21, 399), 5 * rng.int(11, 199)] : [rng.int(105, 4999), rng.int(55, 2999)]; }
      else if (level === 7) nums = F ? [rng.int(1105, 4899), rng.int(1105, 4899)] : [rng.int(1005, 7999), rng.int(1005, 7999)];      // W-B5: bis 10 000
      else if (level === 8) nums = F ? [rng.int(10050, 449999), rng.int(10050, 449999)] : [rng.int(100050, 599999), rng.int(10050, 399999)];      // bis 1 000 000
      else if (level === 9) { const k = F ? 3 : rng.int(3, 4); nums = range(1, k).map(i => (i === 1 ? rng.int(1050, 39999) : rng.int(105, 19999))); }      // bis zu vier Summanden
      else nums = rng.shuffle(X ? [rng.int(1005, 4999), rng.int(12, 899)] : [rng.int(105, 899), rng.int(12, 99)]);
      const t = S.add(nums), c = t.carry.filter(Boolean).length;
      if (t.sum > (dec ? 99999 : level === 8 ? 999999 : level === 9 ? 99999 : 9999)) continue;
      if (level >= 7 && c < (level === 8 ? 2 : 1)) continue;
      if (level === 1 && c !== 0) continue;
      if (level === 2 && (c !== 1 || (F && !t.carry[1]))) continue;
      if (level === 3 && c < 2) continue;
      if (level >= 4 && level <= 6 && c < 1) continue;
      if (level === 6 && String(nums[0]).length === String(nums[1]).length) continue;
      return { nums, dec, sum: t.sum };
    }
  }
  /** Lösung als Zellen des Schemas: Ergebnis und Überträge je Spalte von rechts */
  function solState(nums, dec, width) {
    const t = S.add(nums), digs = str(t.sum, dec).split('').reverse(), r = new Array(width).fill(''), c = new Array(width).fill('');
    digs.forEach((d, i) => { r[i] = d; });
    t.carry.forEach((x, i) => { if (x && i < width) c[i] = String(x); });
    return { res: r, car: c };
  }
  const widthOf = (nums, dec) => Math.max(...nums.map(n => str(n, dec).length)) + 1;
  const COLN = i => T('col.' + Math.min(i, 6));
  /** Hinweis 1: erste Spalte mit Übertrag (sonst die Einer) */
  function colHint(nums, dec) {
    const t = S.add(nums), ds = nums.map(S.digits), i = t.carry.findIndex((x, k) => x && k < t.width);
    const col = i > 0 ? i : 0, parts = ds.map(d => d[col] || 0).filter((x, k) => x || k < 2).concat(i > 0 ? [t.carry[col]] : []);
    return { key: i > 0 ? 'h1.carry' : 'h1', vars: { name: dec ? (col < 2 ? 'Cent-Spalte ' + (2 - col) : COLN(col - 2)) : COLN(col), a: parts.join(' + ') } };
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'b5-mat' }), zone = h('div', { class: 'b5-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); zone.remove(); });
    return cur;
  }
  function scheme(opts) { const f = cur.f = new S(cur.wrap, Object.assign({ carry: carryPos() }, opts)); cur.parts.push(f); return f; }
  /** Ziffernblock fürs Schema: jede Taste schreibt genau eine Ziffer in die aktive Zelle */
  function schemeInput(entry, submit, answer, solution) {
    const np = new LA.Numpad(entry, { maxLen: 1, onChange: t => { const f = cur.f; if (!f) return; if (t) f.put(t); else f.erase(); } });
    np.el.classList.add('np-nodisplay');
    const sync = id => { np.text = id && cur.f ? cur.f.cellGet(id) : ''; np.stale = !!np.text; np.render(); };
    cur.sync = sync;
    if (cur.f) { cur.f.on('active', sync); const first = cur.f.order()[0]; if (first) cur.f.setActive(first); }
    const orig = np.submit.bind(np);
    np.submit = () => (np.mode === 'input' ? submit(answer()) : orig());
    LA.shell.numpad = np; cur.np = np;
    return {
      mark: k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); },
      retry: () => {},
      solution: task => solution(task),
      lock: () => { if (cur.f) cur.f.setInteractive(false); }
    };
  }
  const doneInput = (entry, submit, getAnswer) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.bar) cur.bar.hidden = true; } });

  /** Material: Plättchen einer Spalte. state: 'apart' (je Zahl eine Reihe) · 'pushed' (zusammengeschoben) · 'bundled' (10 gebündelt) */
  function material(box, nums, col, state) {
    const t = S.add(nums), ds = nums.map(S.digits), parts = ds.map(d => d[col] || 0), cin = t.carry[col] || 0, s = t.cols[col] != null ? t.cols[col] : cin;
    const plate = cls => h('span', { class: 'b5-plate b5-c' + Math.min(col, 3) + (cls || '') });
    const rows = [];
    if (state === 'apart') { parts.forEach(n => rows.push(h('div', { class: 'b5-prow' }, range(1, n).map(() => plate())))); if (cin) rows.push(h('div', { class: 'b5-prow' }, range(1, cin).map(() => plate(' is-carry')))); }
    else if (state === 'pushed' || s < 10) rows.push(h('div', { class: 'b5-prow b5-all' }, range(1, s).map(i => plate(i % 5 === 0 ? ' b5-gap' : ''))));
    else { rows.push(h('div', { class: 'b5-prow b5-bundle' }, range(1, 10).map(i => plate(i === 5 ? ' b5-gap' : '')), h('span', { class: 'b5-arrow', 'aria-hidden': 'true', text: '→ 1 ' + COLN(Math.min(col + 1, 3)) }))); rows.push(h('div', { class: 'b5-prow b5-all' }, range(1, s - 10 * Math.floor(s / 10)).map(() => plate()))); if (s >= 20) rows.unshift(h('div', { class: 'b5-prow b5-bundle' }, range(1, 10).map(i => plate(i === 5 ? ' b5-gap' : '')))); }
    box.replaceChildren(h('div', { class: 'b5-mhead', text: COLN(Math.min(col, 3)) }), ...rows);
    box.hidden = false;
    return { parts, cin, s };
  }

  /* ---------- gemeinsame Aufgabe „im Schema rechnen“ ---------- */
  function sumTask(modeId, level, lp, rng, comp, promptKey) {
    const d = gen(level, lp, rng), w = widthOf(d.nums, d.dec), v = { term: term(d.nums, d.dec), sum: fmt(d.sum, d.dec) }, hc = colHint(d.nums, d.dec);
    return { key: modeId[0] + d.nums.join('+') + (d.dec ? 'c' : ''), prompt: T(promptKey || 'task', v), data: { nums: d.nums, dec: d.dec, sum: d.sum, width: w, vars: v }, answerType: 'component', solution: d.sum,
      hints: [hint(1, hc.key, hc.vars, { col: true }), hint(2, 'h2', v, { show: true })], meta: { ab: 'I', competence: comp } };
  }
  const sumCheck = (task, ans) => { const d = task.data, n = S.number(ans.res); return n === d.sum ? res(true) : res(false, S.judgeAdd(d.nums, ans.res)); };
  const sumBrief = (ans, task) => { const n = S.number(ans.res); return n == null ? (ans.res.slice().reverse().join('').trim() || 'nichts eingetragen') : fmt(n, task.data.dec); };
  const sumSolve = task => Object.assign({ rows: [] }, solState(task.data.nums, task.data.dec, task.data.width));
  const showSolution = task => { const d = task.data, sol = solState(d.nums, d.dec, d.width); cur.f.highlight(null); cur.f.setState({ res: sol.res, car: sol.car, active: null }); };
  const sumBase = modeId => ({
    check: sumCheck, brief: sumBrief, solve: sumSolve,
    label: task => term(task.data.nums, task.data.dec),
    praise: task => T('ok', task.data.vars),
    resultText: resultText(modeId)
  });

  /* =====================================================================================================
     1  Verstehen mit Material (P1, AB I): Material bündeln, das Schema füllt sich mit
     ===================================================================================================== */
  const materialMode = Object.assign(sumBase('material'), {
    generate: (level, lp, rng) => sumTask('material', level, lp, rng, 'verstehen', 'ma.p'),
    render(stage, task, ctx) {
      const d = task.data, t = S.add(d.nums);
      mount(stage, ctx);
      const f = scheme({ rows: d.nums.map(n => str(n, d.dec)), dec: d.dec, width: d.width, edit: { res: false, carry: false } });
      const box = h('div', { class: 'b5-material' }), info = h('p', { class: 'b5-info', 'aria-live': 'polite' }), btn = h('button', { type: 'button', class: 'btn btn-primary b5-step' }), bar = h('div', { class: 'b5-tools' }, btn);
      cur.wrap.append(h('div', { class: 'b5-side' }, box, info, bar)); cur.bar = bar;
      const st = cur.st = { col: 0, state: 'apart', done: false };
      const draw = () => {
        if (st.done) { box.hidden = true; btn.hidden = true; info.textContent = T('ma.done'); f.highlight(null); }
        else {
          const m = material(box, d.nums, st.col, st.state), name = COLN(st.col);
          f.highlight(st.col);
          btn.textContent = T(st.state === 'apart' ? 'ma.push' : st.state === 'pushed' && m.s >= 10 ? 'ma.bundle' : 'ma.next');
          info.textContent = st.state === 'apart' ? '' : st.state === 'bundled' ? T('ma.bundled', { name, next: COLN(st.col + 1), r: m.s % 10 }) : T('ma.count', { name, a: m.parts.concat(m.cin ? [m.cin] : []).join(' + '), s: m.s });
        }
        LA.app.material = Object.assign({}, st);
      };
      const write = () => { const s = t.cols[st.col], set = { ['res:' + st.col]: s % 10 }; if (s >= 10) set['car:' + (st.col + 1)] = Math.floor(s / 10); f.animateSolution([{ set, ms: 10 }]); };
      btn.onclick = () => {
        if (cur.locked || st.done) return;
        const s = t.cols[st.col];
        if (st.state === 'apart') { st.state = 'pushed'; if (s < 10) write(); }
        else if (st.state === 'pushed' && s >= 10) { st.state = 'bundled'; write(); }
        else {
          st.col++; st.state = 'apart';
          if (st.col >= t.width) { if (t.carry[t.width]) f.animateSolution([{ set: { ['res:' + t.width]: t.carry[t.width] }, ms: 10 }]); st.done = true; }
        }
        draw();
      };
      cur.draw = draw; draw();
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => { const v = cur.f.getValue(); return { res: v.res, car: v.car, rows: [] }; }),
    applyHint(hi, task) { if ((hi.action || {}).show) { showSolution(task); cur.st.done = true; cur.draw(); cur.locked = true; } }
  });

  /* =====================================================================================================
     2  Begleitet rechnen (P2) · 3  Selbst rechnen (P4): Schema mit Ziffernblock
     ===================================================================================================== */
  function calcMode(modeId, comp, guided) {
    return Object.assign(sumBase(modeId), {
      generate: (level, lp, rng) => sumTask(modeId, level, lp, rng, comp),
      render(stage, task, ctx) {
        const d = task.data;
        mount(stage, ctx);
        const f = scheme({ rows: d.nums.map(n => str(n, d.dec)), dec: d.dec, width: d.width });
        cur.box = h('div', { class: 'b5-material', hidden: true }); cur.wrap.append(cur.box);
        // begleitet: Nach jeder Ergebnisziffer zeigt das Material die Spalte (ohne Komma)
        if (guided && !d.dec) { let prev = f.res.slice(); f.on('change', v => { const i = v.res.findIndex((x, k) => x !== prev[k] && x !== ''); prev = v.res.slice(); if (i >= 0 && i < S.add(d.nums).width) material(cur.box, d.nums, i, 'bundled'); }); }
      },
      input: (entry, task, submit) => schemeInput(entry, submit, () => { const v = cur.f.getValue(); return { res: v.res, car: v.car, rows: [] }; }, showSolution),
      applyHint(hi, task) {
        const a = hi.action || {}, d = task.data, t = S.add(d.nums);
        if (a.col) { const i = t.carry.findIndex((x, k) => x && k < t.width), col = i > 0 ? i : 0; cur.f.highlight(col); if (!d.dec) material(cur.box, d.nums, col, 'bundled'); }
        if (a.show) { showSolution(task); cur.f.setInteractive(false); }
      }
    });
  }
  const begleitet = calcMode('begleitet', 'verstehen', true);
  const selbst = calcMode('selbst', 'verfahren', false);

  /* =====================================================================================================
     4  Untereinander schreiben (P4, AB I): stellengerecht eintragen
     ===================================================================================================== */
  const rowCells = (n, dec, width) => { const c = new Array(width).fill(''); str(n, dec).split('').reverse().forEach((d, i) => { c[i] = d; }); return c; };
  const untereinander = {
    generate(level, lp, rng) {
      const d = gen(level, lp, rng), w = widthOf(d.nums, d.dec), v = { term: term(d.nums, d.dec) };
      return { key: 'un' + d.nums.join('+'), prompt: T('un.p', v), data: { nums: d.nums, dec: d.dec, width: w, vars: v }, answerType: 'component', solution: d.nums.map(n => rowCells(n, d.dec, w)),
        hints: [hint(1, d.dec ? 'un.h1.komma' : 'un.h1', v, {}), hint(2, 'un.h2', v, { show: true })], meta: { ab: 'I', competence: 'stellen' } };
    },
    check(task, ans) {
      const d = task.data, rows = ans.rows || [];
      // führende Null bei „0,85“ darf fehlen
      const same = (got, want) => { const top = want.reduce((a, x, i) => (x !== '' ? i : a), -1); return want.every((x, i) => (got[i] || '') === x || (d.dec && i === top && x === '0' && (got[i] || '') === '')); };
      const good = r => same(rows[r] || [], task.solution[r]);
      if (d.nums.every((n, r) => good(r))) return res(true);
      // richtige Ziffernfolge, aber an falschen Stellen
      const written = r => (rows[r] || []).slice().reverse().join(''), shifted = d.nums.some((n, r) => !good(r) && (written(r) === str(n, d.dec) || written(r) === String(n)));
      return res(false, shifted ? 'STELLEN_VERSCHOBEN' : undefined);
    },
    brief: (ans, task) => (ans.rows || []).map(r => r.slice().reverse().map(x => x || '·').join('')).join(' / '),
    solve: task => ({ rows: task.solution, res: [], car: [] }),
    label: task => 'Untereinander: ' + term(task.data.nums, task.data.dec),
    praise: () => T('un.ok'),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); scheme({ rows: d.nums.map(() => '_'.repeat(d.width)), dec: d.dec, width: d.width, carry: 'none', edit: { res: false, carry: false } }); },
    input: (entry, task, submit) => schemeInput(entry, submit, () => ({ rows: cur.f.getValue().rows, res: [], car: [] }), t => cur.f.setState({ rows: t.solution, active: null })),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.f.setState({ rows: task.solution, active: null }); cur.f.setInteractive(false); } },
    resultText: resultText('untereinander')
  };

  /* =====================================================================================================
     5  Überschlag zuerst (P4, AB II): Überschlag → rechnen → vergleichen
     ===================================================================================================== */
  const roundUnit = nums => (nums.some(n => n >= 100) ? 100 : 10);
  const rounded = nums => { const u = roundUnit(nums); return nums.map(n => Math.round(n / u) * u); };
  const estOk = (nums, est) => { const sum = nums.reduce((a, b) => a + b, 0), u = roundUnit(nums); return est === rounded(nums).reduce((a, b) => a + b, 0) || (est % 10 === 0 && Math.abs(est - sum) <= u); };
  const ueberschlag = {
    generate(level, lp, rng) {
      const t = sumTask('ueberschlag', level, lp, rng, 'ueberschlag', 'ue.p'), d = t.data, r = rounded(d.nums);
      d.rsum = r.reduce((a, b) => a + b, 0);
      const v = Object.assign(d.vars, { unit: T('unit.' + roundUnit(d.nums)), rounded: r.join(' + '), rsum: d.rsum });
      t.meta.ab = 'II';
      t.hints = [hint(1, 'ue.h1', v, {}), hint(2, 'ue.h2', v, { show: true })];
      return t;
    },
    check(task, ans) {
      const d = task.data, n = S.number(ans.res || []);
      if (n !== d.sum) return res(false, ans.est == null || !(ans.res || []).some(x => x !== '') ? (ans.est != null && !estOk(d.nums, ans.est) ? 'UEBERSCHLAG_FALSCH' : undefined) : S.judgeAdd(d.nums, ans.res));
      if (!estOk(d.nums, ans.est)) return res(false, 'UEBERSCHLAG_FALSCH');
      return { ok: true, praise: T('ue.ok', Object.assign({ est: ans.est }, d.vars)) };
    },
    brief: (ans, task) => 'Überschlag ' + (ans.est == null ? '–' : ans.est) + ', Ergebnis ' + sumBrief({ res: ans.res || [] }, task),
    solve: task => Object.assign({ est: task.data.rsum, rows: [] }, solState(task.data.nums, 0, task.data.width)),
    label: task => 'Überschlag und ' + term(task.data.nums, 0),
    praise: task => T('ue.ok', Object.assign({ est: task.data.rsum }, task.data.vars)),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'b5-term', text: term(task.data.nums, 0) })); cur.phase = 'est'; cur.est = null; },
    input(entry, task, submit) {
      const d = task.data;
      const np = new LA.Numpad(entry, { maxLen: 4, onChange: t => { if (cur.phase !== 'calc') return; const f = cur.f; if (t) f.put(t); else f.erase(); } });
      const chip = h('button', { type: 'button', class: 'btn b5-chip', hidden: true, 'aria-label': T('ue.change'), onclick: () => { if (!cur.locked) toEst(); } }), note = h('p', { class: 'b5-note', hidden: true, text: T('ue.p2') });
      cur.wrap.append(h('div', { class: 'b5-est' }, chip, note));      // im Arbeitsbereich: rechts bleiben Auftrag und Ziffernblock
      const toCalc = est => {
        cur.est = est; cur.phase = 'calc'; chip.textContent = T('ue.chip', { est }); chip.hidden = false; note.hidden = false;
        if (!cur.f) { const f = scheme({ rows: d.nums.map(String), width: d.width }); f.on('active', id => { np.text = id ? f.cellGet(id) : ''; np.stale = !!np.text; np.render(); }); }
        cur.f.host.hidden = false; cur.f.setInteractive(true);
        np.o.maxLen = 1; np.el.classList.add('np-nodisplay'); np.clear();
        cur.f.setActive(cur.f.order().find(id => cur.f.cellGet(id) === '') || cur.f.order()[0]);
      };
      const toEst = () => { cur.phase = 'est'; if (cur.f) { cur.f.setInteractive(false); cur.f.host.hidden = true; } chip.hidden = true; note.hidden = true; np.o.maxLen = 4; np.el.classList.remove('np-nodisplay'); np.stale = false; np.text = cur.est == null ? '' : String(cur.est); np.stale = !!np.text; np.render(); };
      const orig = np.submit.bind(np);
      np.submit = () => {
        if (np.mode !== 'input') return orig();
        if (cur.phase === 'est') { if (np.value == null) return orig(); return toCalc(np.value); }
        const v = cur.f.getValue(); submit({ est: cur.est, res: v.res, car: v.car, rows: [] });
      };
      LA.shell.numpad = np; cur.np = np; cur.toCalc = toCalc;
      return {
        mark: k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); },
        retry: () => {},
        solution: t => { toCalc(t.data.rsum); showSolution(t); },
        lock: () => { cur.locked = true; if (cur.f) cur.f.setInteractive(false); }
      };
    },
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.toCalc(task.data.rsum); showSolution(task); cur.f.setInteractive(false); cur.locked = true; } },
    resultText: resultText('ueberschlag')
  };

  /* =====================================================================================================
     6  Ziffern-Kleckse (P4, AB II): fehlende Ziffern in Summanden und Summe
     ===================================================================================================== */
  const kleckse = {
    generate(level, lp, rng) {
      const d = gen(level, lp, rng), w = widthOf(d.nums, 0), t = S.add(d.nums), sumStr = String(d.sum);
      // je Spalte höchstens ein Klecks – so ist die Lösung eindeutig
      let blots;
      do { blots = []; for (let i = 0; i < t.width; i++) { const who = rng.pick(lp === 'F' ? ['res', 'none', 'none', 'r0'] : ['r0', 'r1', 'res', 'none']); if (who === 'none') continue; if (who !== 'res' && i >= String(d.nums[+who[1]]).length) continue; blots.push(who + ':' + i); } } while (blots.length < 2 || blots.length > (lp === 'F' ? 2 : 4));
      const v = { term: term(d.nums, 0), sum: String(d.sum) };
      return { key: 'kl' + d.nums.join('+') + ':' + blots.join(','), prompt: T('kl.p'), data: { nums: d.nums, sum: d.sum, width: w, blots, sumStr, vars: v }, answerType: 'component', solution: blots.map(id => kleckse.truth(d.nums, d.sum, id)),
        hints: [hint(1, 'kl.h1', v, {}), hint(2, 'kl.h2', v, { show: true })], meta: { ab: 'II', competence: 'verfahren' } };
    },
    truth(nums, sum, id) { const [k, i] = id.split(':'); return String(S.digits(k === 'res' ? sum : nums[+k[1]])[+i]); },
    get(ans, id) { const [k, i] = id.split(':'); return k === 'res' ? (ans.res || [])[+i] || '' : ((ans.rows || [])[+k[1]] || [])[+i] || ''; },
    check(task, ans) {
      const d = task.data, t = S.add(d.nums), wrong = d.blots.filter((id, k) => kleckse.get(ans, id) !== task.solution[k]);
      if (!wrong.length) return res(true);
      // Übertrag nicht bedacht: Ergebnisziffer um 1 zu klein bzw. Summandenziffer um 1 zu groß in einer Spalte mit Übertrag
      const forgot = wrong.every(id => { const [k, i] = id.split(':'), got = kleckse.get(ans, id), tr = +kleckse.truth(d.nums, d.sum, id); return got !== '' && t.carry[+i] && +got === (k === 'res' ? (tr + 9) % 10 : (tr + 1) % 10); });
      return res(false, forgot ? 'UEBERTRAG_VERGESSEN' : undefined);
    },
    brief: (ans, task) => task.data.blots.map(id => kleckse.get(ans, id) || '·').join(', '),
    solve(task) { const d = task.data; return { rows: d.nums.map(n => rowCells(n, 0, d.width)), res: solState(d.nums, 0, d.width).res, car: [] }; },
    label: task => 'Kleckse in ' + term(task.data.nums, 0) + ' = ' + task.data.sum,
    praise: task => T('kl.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, has = id => d.blots.includes(id);
      mount(stage, ctx);
      const f = scheme({ rows: d.nums.map((n, r) => String(n).split('').map((ch, k, a) => (has('r' + r + ':' + (a.length - 1 - k)) ? '_' : ch)).join('')), width: d.width, carry: 'none', edit: { res: true, carry: false } });
      const sol = solState(d.nums, 0, d.width).res;
      f.res = sol.map((x, i) => (has('res:' + i) ? '' : x));
      f.lock(range(0, d.width - 1).filter(i => !has('res:' + i)).map(i => 'res:' + i));
      cur.wrap.classList.add('b5-blots');
    },
    input: (entry, task, submit) => schemeInput(entry, submit, () => { const v = cur.f.getValue(); return { rows: v.rows, res: v.res, car: [] }; }, t => { const s = kleckse.solve(t); cur.f.setState({ rows: s.rows, res: s.res, active: null }); }),
    applyHint(hi, task) { if ((hi.action || {}).show) { const s = kleckse.solve(task); cur.f.setState({ rows: s.rows, res: s.res, active: null }); cur.f.setInteractive(false); } },
    resultText: resultText('kleckse')
  };

  /* =====================================================================================================
     7  Zielzahl-Spiel (zu zweit): Ziffern setzen, Summe möglichst nahe an 1000
     ===================================================================================================== */
  function zielzahl(box, ctx) {
    box.classList.add('b5-ziel');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), card = h('div', { class: 'b5-digit', 'aria-live': 'polite' }), drawBtn = h('button', { type: 'button', class: 'btn btn-primary', text: T('zi.draw') });
    const boards = [0, 1].map(p => ({ el: h('div', { class: 'b5-board' }), cells: new Array(6).fill(null) }));
    box.append(h('div', { class: 'b5-ztop' }, say, card, drawBtn), h('div', { class: 'b5-boards' }, boards.map(b => b.el)));
    let rng, turn, digit, over;
    const num = (b, r) => b.cells.slice(3 * r, 3 * r + 3).reduce((a, x) => a * 10 + (x == null ? 0 : x), 0), sum = b => num(b, 0) + num(b, 1);
    const draw = () => {
      boards.forEach((b, p) => {
        const cell = i => h('button', { type: 'button', class: 'btn b5-zcell' + (b.cells[i] != null ? ' is-set' : ''), 'aria-label': T('zi.cell', { i: i + 1 }) + (b.cells[i] != null ? ': ' + b.cells[i] : ''), disabled: over || b.cells[i] != null || p !== turn || digit == null, text: b.cells[i] == null ? '' : String(b.cells[i]), onclick: () => place(p, i) });
        b.el.className = 'b5-board' + (p === turn && !over ? ' is-turn' : '');
        b.el.replaceChildren(h('div', { class: 'b5-bhead', text: T('zi.player', { p: p + 1 }) }), h('div', { class: 'b5-zrow' }, h('span', { class: 'b5-zsign' }), [0, 1, 2].map(cell)), h('div', { class: 'b5-zrow' }, h('span', { class: 'b5-zsign', text: '+' }), [3, 4, 5].map(cell)), h('div', { class: 'b5-zline' }), h('div', { class: 'b5-zsum', text: over ? T('zi.sum', { s: sum(b) }) : '' }));
      });
      card.textContent = digit == null ? '' : String(digit); drawBtn.hidden = over ? false : digit != null; drawBtn.textContent = T(over ? 'zi.again' : 'zi.draw');
      LA.app.ziel = { turn, digit, over, cells: boards.map(b => b.cells.slice()), sums: boards.map(sum) };
    };
    const place = (p, i) => {
      if (over || p !== turn || digit == null || boards[p].cells[i] != null) return;
      boards[p].cells[i] = digit; digit = null; turn = 1 - turn;
      if (boards.every(b => b.cells.every(x => x != null))) {
        over = true; const d = boards.map(b => Math.abs(1000 - sum(b)));
        say.textContent = d[0] === d[1] ? T('zi.tie', { d: d[0] }) : T('zi.end', { p: d[0] < d[1] ? 1 : 2, d: Math.min(d[0], d[1]) }); LA.feedback.tone();
      } else say.textContent = T('zi.wait', { p: turn + 1 });
      draw();
    };
    const start = () => { rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff)); boards.forEach(b => b.cells.fill(null)); turn = 0; digit = null; over = false; say.textContent = T('zi.p') + ' ' + T('zi.wait', { p: 1 }); draw(); };
    drawBtn.onclick = () => { if (over) return start(); if (digit != null) return; digit = rng.int(0, 9); say.textContent = T('zi.turn', { p: turn + 1, d: digit }); draw(); };
    start();
  }

  /* =====================================================================================================
     W-B5  Probe (AB II): Eine Rechnung wird mit der Tauschaufgabe geprüft – stimmt sie?
     ===================================================================================================== */
  /** typische falsche Ergebnisse: Übertrag vergessen · Spaltensumme als Ganzes hingeschrieben */
  function wrongSum(nums, kind) {
    const ds = nums.map(S.digits), w = Math.max(...ds.map(d => d.length)), cols = range(0, w - 1).map(i => ds.reduce((a, d) => a + (d[i] || 0), 0));
    const x = kind === 'vergessen' ? Number(cols.map(c => c % 10).reverse().join('')) : Number(cols.slice().reverse().join(''));
    return x === nums.reduce((a, b) => a + b, 0) ? null : x;
  }
  const probe = {
    generate(level, lp, rng) {
      for (;;) {
        const d = gen(level, lp, rng), right = rng.chance(0.5), claim = right ? d.sum : wrongSum(d.nums, rng.pick(['vergessen', 'zehn']));
        if (claim == null || claim > 9999999) continue;
        const swap = d.nums.slice().reverse(), v = { term: term(d.nums, 0), claim: fmt(claim, 0), swap: term(swap, 0), sum: fmt(d.sum, 0) };
        return { key: 'p' + d.nums.join('+') + '=' + claim, prompt: T('pb.p', v), data: { nums: d.nums, swap, claim, sum: d.sum, right, dec: 0, width: widthOf(swap, 0), vars: v }, answerType: 'component', solution: { sum: d.sum, verdict: right ? 'ja' : 'nein' },
          hints: [hint(1, 'pb.h1', v, {}), hint(2, right ? 'pb.h2.ja' : 'pb.h2.nein', v, { show: true })], meta: { ab: 'II', competence: 'verfahren' } };
      }
    },
    check(task, ans) { const d = task.data, n = S.number(ans.res || []); if (n === d.sum && ans.verdict === (d.right ? 'ja' : 'nein')) return res(true); return res(false, n != null && n !== d.sum ? S.judgeAdd(d.swap, ans.res) || 'PROBE_FALSCH' : ans.verdict ? 'PROBE_FALSCH' : undefined); },
    brief: (ans, task) => { const n = S.number(ans.res || []); return 'Probe ' + (n == null ? '–' : fmt(n, 0)) + ', Urteil: ' + (ans.verdict === 'ja' ? 'stimmt' : ans.verdict === 'nein' ? 'stimmt nicht' : '–'); },
    solve(task) { const sol = solState(task.data.swap, 0, task.data.width); return { res: sol.res, car: sol.car, verdict: task.data.right ? 'ja' : 'nein', rows: [] }; },
    label: task => 'Probe zu ' + task.data.nums.join(' + ') + ' = ' + task.data.claim + (task.data.right ? ' (stimmt)' : ' (stimmt nicht)'),
    praise: task => T(task.data.right ? 'pb.ok.ja' : 'pb.ok.nein', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.wrap.append(h('div', { class: 'b5-term', text: d.vars.term + ' = ' + d.vars.claim }));
      scheme({ rows: d.swap.map(n => str(n, 0)), width: d.width });
      cur.verdict = null;
      const btns = ['ja', 'nein'].map(k => h('button', { type: 'button', class: 'btn b5-verdict', 'aria-pressed': 'false', 'data-v': k, text: T('pb.' + k), onclick: () => { if (cur.locked) return; cur.verdict = k; cur.drawV(); } }));
      cur.drawV = () => btns.forEach(b => { const on = b.dataset.v === cur.verdict; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('is-sel', on); });
      cur.wrap.append(h('div', { class: 'b5-verdicts', role: 'group', 'aria-label': T('pb.verdict') }, btns));
    },
    input: (entry, task, submit) => schemeInput(entry, submit, () => { const v = cur.f.getValue(); return { res: v.res, car: v.car, verdict: cur.verdict, rows: [] }; }, t => probe.show(t)),
    show(task) { const sol = probe.solve(task); cur.f.setState({ res: sol.res, car: sol.car, active: null }); cur.verdict = sol.verdict; cur.drawV(); },
    applyHint(hi, task) { if ((hi.action || {}).show) { probe.show(task); cur.f.setInteractive(false); cur.locked = true; } },
    resultText: resultText('probe')
  };

  /* =====================================================================================================
     8  Ziffernforscher (Fuchs, AB III)
     ===================================================================================================== */
  const FO = ['groesste', 'kleinste', 'paare', 'warum', 'tausch'];
  const n3 = (x, y, z) => 100 * x + 10 * y + z;
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' }, b = rng.int(1, 4), [a1, a2, a3, a4, a5, a6] = range(b, b + 5), ds = b + ' bis ' + (b + 5);
      if (kind === 'groesste' || kind === 'kleinste') {
        const big = kind === 'groesste', x = big ? n3(a6, a4, a2) : n3(a1, a3, a5), y = big ? n3(a5, a3, a1) : n3(a2, a4, a6), v = { ds, x, y, s: x + y };
        return { key: kind + b, kind, prompt: T('fo.' + kind + '.p', v), data: { b, vars: v }, answerType: 'number', solution: x + y, maxLen: 4,
          hints: [hint(1, 'fo.' + kind + '.h1', v, {}), hint(2, 'fo.' + kind + '.h2', v, {})], meta };
      }
      if (kind === 'warum') {
        const order = rng.shuffle(['a', 'b', 'c']), v = { ds, f: a6, e: a5, fh: a6 * 100 };
        return { key: 'warum' + b + order.join(''), kind, prompt: T('fo.warum.p', v), data: { b, vars: v }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.warum.' + o, v) })), hints: [hint(1, 'fo.warum.h1', v, {}), hint(2, 'fo.warum.h2', v, {})], meta };
      }
      const p = rng.shuffle([a1, a2, a3, a4, a5, a6]), cols = [[p[0], p[1]], [p[2], p[3]], [p[4], p[5]]];      // Hunderter-, Zehner-, Einerziffern
      const x = n3(cols[0][0], cols[1][0], cols[2][0]), y = n3(cols[0][1], cols[1][1], cols[2][1]), s = x + y;
      if (kind === 'tausch') {
        const x2 = n3(cols[0][0], cols[1][1], cols[2][0]), y2 = n3(cols[0][1], cols[1][0], cols[2][1]), order = rng.shuffle(['a', 'b', 'c']), v = { x, y, s, x2, y2 };
        return { key: 'tausch' + x + ':' + y + order.join(''), kind, prompt: T('fo.tausch.p', v), data: { b, vars: v }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.tausch.' + o, v) })), hints: [hint(1, 'fo.tausch.h1', v, {}), hint(2, 'fo.tausch.h2', v, {})], meta };
      }
      // paare: Varianten mit denselben Spaltenziffern (gleiche Summe) und Ablenker mit vertauschten Stellen
      const all = [];
      for (let m = 0; m < 8; m++) { const c = cols.map((q, i) => ((m >> i) & 1 ? [q[1], q[0]] : q)); all.push([n3(c[0][0], c[1][0], c[2][0]), n3(c[0][1], c[1][1], c[2][1])]); }
      const good = rng.shuffle(all).slice(0, rng.int(2, 4)), bad = [];
      for (let i = 0; bad.length < 6 - good.length && i < 200; i++) { const q = rng.shuffle(p), t2 = [n3(q[0], q[2], q[4]), n3(q[1], q[3], q[5])]; if (t2[0] + t2[1] !== s && !bad.some(z => z[0] === t2[0] && z[1] === t2[1])) bad.push(t2); }
      const cards = rng.shuffle(good.concat(bad)), sol = cards.map((c, i) => (c[0] + c[1] === s ? i : -1)).filter(i => i >= 0), v = { s, list: sol.map(i => cards[i].join(' + ')).join(', ') };
      return { key: 'paare' + cards.map(c => c.join('.')).join('-'), kind, prompt: T('fo.paare.p', v), data: { b, s, cards, vars: v }, answerType: 'component', solution: sol,
        hints: [hint(1, 'fo.paare.h1', v, {}), hint(2, 'fo.paare.h2', v, { show: true })], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'warum' || k === 'tausch') return res(ans === 'a');
      if (k === 'paare') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]));
      const a = Number(ans); return a === task.solution ? res(true) : res(false, S.judgeAdd([task.data.vars.x, task.data.vars.y], String(a).split('').reverse()) || undefined);
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => task.data.cards[i].join(' + ')).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => ({ groesste: 'Größte Summe aus den Ziffern ', kleinste: 'Kleinste Summe aus den Ziffern ', paare: 'Finde alle Aufgaben mit Summe ' + task.data.s + ', Ziffern ', warum: 'Begründe die Hunderterstelle, Ziffern ', tausch: 'Begründe: Zehnerziffern tauschen, Ziffern ' }[task.kind]) + task.data.b + '–' + (task.data.b + 5),
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'paare') {
        cur.sel = [];
        const btns = d.cards.map((c, i) => h('button', { type: 'button', class: 'btn b5-card', 'aria-pressed': 'false', text: c.join(' + '), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }));
        cur.draw = () => btns.forEach((b2, i) => { b2.setAttribute('aria-pressed', String(cur.sel.includes(i))); b2.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(h('div', { class: 'b5-cards', role: 'group' }, btns));
      } else if (k === 'tausch') { const v = d.vars; scheme({ rows: [String(v.x), String(v.y)], carry: 'none', edit: { res: false, carry: false }, interactive: false }); cur.f.setState({ res: solState([v.x, v.y], 0, 4).res }); }
      else cur.wrap.append(h('div', { class: 'b5-digits' }, range(d.b, d.b + 5).map(x => h('span', { class: 'b5-dcard', text: String(x) }))));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  LA.app = {
    setSetting(k, v) { if (v === undefined) delete forced[k]; else forced[k] = v; },
    modes: { material: materialMode, begleitet, selbst, untereinander, ueberschlag, kleckse, zielzahl: { free: zielzahl }, forscher, probe },
    gen, carries, solState, estOk, rounded, fmt, str, wrongSum
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
