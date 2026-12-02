/* B6 Schriftliche Subtraktion – App-Karte B6 in LERNAPPS.md.
   Zwei Verfahren, nie gemischt: 'a' Abziehen mit Entbündeln (Wechselzeile über der ersten Zahl) · 'e' Ergänzen mit Erweitern (Übertrag unten).
   Welches gilt, wählt die Lehrkraft beim ersten Start (Pflicht-Einstellung „verfahren“).
   Übungsformen: material · begleitet · selbst · nullen · probe · detektiv · duell (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, S = LA.Scheme;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

  /* ---------- Einstellung: Verfahren ---------- */
  let forced = {};
  const setting = (k, def) => { if (k in forced) return forced[k]; try { const a = LA.profiles.settings.app; return a && a[k] != null ? a[k] : def; } catch (e) { return def; } };
  /** 'a' Abziehen · 'e' Ergänzen */
  const method = () => (setting('verfahren', '') === 'ergaenzen' ? 'e' : 'a');
  const METHOD = { a: 'abziehen', e: 'ergaenzen' };

  /* ---------- Zahlen ---------- */
  const fmt = (n, dec) => (dec ? (n / 100).toFixed(2).replace('.', ',') + ' €' : LA.fmt(n));      // Q1
  const term = (a, b, dec) => fmt(a, dec) + ' − ' + fmt(b, dec);
  const str = (n, dec) => (dec ? String(n).padStart(3, '0') : String(n));
  const COLN = i => T('col.' + Math.min(i, 6));
  /** Minuend und Subtrahend einer Stufe: { a, b, dec, diff } */
  function gen(level, lp, rng) {
    const F = lp === 'F', X = lp === 'Fuchs';
    for (;;) {
      let a, b, dec = 0;
      if (level === 6) { a = F ? rng.int(2105, 9899) : rng.int(2005, 9999); b = rng.int(1005, a - 101); }      // W-B6: bis 10 000
      else if (level === 7) { a = F ? rng.int(100050, 899999) : rng.int(200050, 999999); b = rng.int(F ? 10050 : 100005, a - 1001); }      // bis 1 000 000
      else if (level === 5) { dec = 2; a = F ? 5 * rng.int(60, 999) : rng.int(350, 9999); b = F ? 5 * rng.int(11, 600) : rng.int(55, 6999); }
      else if (level === 4) {
        const kind = rng.pick(F ? ['x00', 'xy0'] : X ? ['x00', 'x0y', 'x000', 'xy0', 'x00y'] : ['x00', 'x0y', 'xy0']);
        a = kind === 'x00' ? 100 * rng.int(2, 9) : kind === 'x0y' ? 100 * rng.int(2, 9) + rng.int(1, 9) : kind === 'xy0' ? 100 * rng.int(2, 9) + 10 * rng.int(1, 9) : kind === 'x000' ? 1000 * rng.int(1, 5) : 1000 * rng.int(1, 5) + rng.int(1, 9);
        b = rng.int(F ? 12 : 101, a - 11);
      }
      else if (F && level <= 2) { a = rng.int(31, 99); b = rng.int(11, 88); }
      else if (X && level === 3) { a = rng.int(2001, 9999); b = rng.int(1001, 8999); }
      else { a = rng.int(211, 999); b = rng.int(101, 899); }
      if (a - b < (dec ? 50 : 11)) continue;
      const t = S.sub(a, b), c = t.borrow.filter(Boolean).length;
      if (level === 1 && c !== 0) continue;
      if (level === 2 && c !== 1) continue;
      if (level === 3 && c < 2) continue;
      if (level === 5 && c < 1) continue;
      if (level >= 6 && c < (level === 7 ? 2 : 1)) continue;
      if (level !== 4 && level !== 5 && level < 6 && t.top.includes(0)) continue;                        // Nullen in der ersten Zahl erst in Stufe 4
      if (level === 4 && !t.top.some((x, i) => x === 0 && (t.borrow[i] || (i > 0 && t.borrow[i - 1])))) continue;
      return { a, b, dec, diff: a - b };
    }
  }
  const widthOf = (a, dec) => str(a, dec).length;
  /** Lösung als Zellen des Schemas: Ergebnis, Wechselzeile (Abziehen) oder Übertrag (Ergänzen) */
  function solState(a, b, dec, m) {
    const w = widthOf(a, dec), cells = v => { const c = new Array(w).fill(''); v.forEach((x, i) => { if (i < w) c[i] = x; }); return c; };
    return { res: cells(str(a - b, dec).split('').reverse()), ex: m === 'a' ? cells(S.exchange(a, b)) : new Array(w).fill(''), car: m === 'e' ? cells(S.carrySub(a, b)) : new Array(w).fill('') };
  }
  /** Rechnung einer Spalte: t oben, u unten (mit Übertrag beim Ergänzen), w Wert nach dem Wechseln bzw. Ziel beim Ergänzen, r Ergebnisziffer, x: reicht nicht */
  function colInfo(a, b, i, m) {
    const t = S.sub(a, b), x = t.borrow[i], cin = i > 0 && t.borrow[i - 1] ? 1 : 0;
    if (m === 'a') { const ex = S.exchange(a, b), w = ex[i] !== '' ? Number(ex[i]) : t.top[i]; return { t: x ? w - 10 : w, u: t.bot[i], w, r: t.res[i], x, name: COLN(i), next: COLN(i + 1) }; }
    return { t: t.top[i], u: t.bot[i] + cin, w: t.top[i] + (x ? 10 : 0), r: t.res[i], x, name: COLN(i), next: COLN(i + 1) };
  }
  const sayCol = (a, b, i, m) => { const c = colInfo(a, b, i, m); return T((c.x ? 'say.x.' : 'say.') + m, c); };
  /** Hinweis 1: die erste Spalte, die nicht reicht (sonst die Einer) */
  function colHint(a, b, dec, m) {
    if (dec) return { key: 'h1.dec', vars: {} };
    const t = S.sub(a, b), i = t.borrow.findIndex(Boolean), c = colInfo(a, b, Math.max(i, 0), m);
    const zero = i >= 0 && (t.top[i] === 0 || t.top[i + 1] === 0);
    return { key: (i < 0 ? 'h1.none.' : zero ? 'h1.null.' : 'h1.') + m, vars: c, col: Math.max(i, 0) };
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'b6-mat' }), zone = h('div', { class: 'b6-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); zone.remove(); });
    return cur;
  }
  /** Schema im gewählten Verfahren: Abziehen mit Wechselzeile, Ergänzen mit Übertragszeile unten */
  function scheme(d, opts) {
    const base = d.m === 'a' ? { exchange: true, carry: 'none' } : { exchange: false, carry: 'unten' };
    const f = cur.f = new S(cur.wrap, Object.assign({ rows: [str(d.a, d.dec), str(d.b, d.dec)], op: '−', dec: d.dec, width: widthOf(d.a, d.dec) }, base, opts));
    cur.parts.push(f); return f;
  }
  /** Ziffernblock fürs Schema */
  function schemeInput(entry, submit, answer, solution) {
    const np = new LA.Numpad(entry, { maxLen: 1, onChange: t => { const f = cur.f; if (!f) return; if (t) f.put(t); else f.erase(); } });
    np.el.classList.add('np-nodisplay');
    const sync = id => { np.text = ''; np.stale = false; np.render(); };
    if (cur.f) { cur.f.on('active', sync); const first = cur.f.order()[0]; if (first) cur.f.setActive(first); }
    const orig = np.submit.bind(np);
    np.submit = () => (np.mode === 'input' ? submit(answer()) : orig());
    LA.shell.numpad = np; cur.np = np;
    return {
      mark: k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); },
      retry: () => {},
      solution: task => solution(task),
      lock: () => { cur.locked = true; if (cur.f) cur.f.setInteractive(false); }
    };
  }
  const doneInput = (entry, submit, getAnswer) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.bar) cur.bar.hidden = true; } });
  const value = () => { const v = cur.f.getValue(); return { res: v.res, ex: v.ex, car: v.car }; };
  const showSolution = task => { const d = task.data, sol = solState(d.a, d.b, d.dec, d.m); cur.f.highlight(null); cur.f.setState({ res: sol.res, ex: sol.ex, car: sol.car, active: null }); };

  /* ---------- gemeinsame Aufgabe „im Schema rechnen“ ---------- */
  function subTask(modeId, level, lp, rng, comp, promptKey) {
    const d = gen(level, lp, rng), m = method(), v = { term: term(d.a, d.b, d.dec), diff: fmt(d.diff, d.dec) }, hc = colHint(d.a, d.b, d.dec, m);
    return { key: modeId[0] + m + d.a + '-' + d.b + (d.dec ? 'c' : ''), prompt: T(promptKey || 'task', v), data: { a: d.a, b: d.b, dec: d.dec, diff: d.diff, m, vars: v }, answerType: 'component', solution: d.diff,
      hints: [hint(1, hc.key, hc.vars, { col: hc.col == null ? 0 : hc.col }), hint(2, 'h2', v, { show: true })], meta: { ab: level === 4 ? 'II' : 'I', competence: comp } };
  }
  const subCheck = (task, ans) => { const d = task.data, n = S.number(ans.res); return n === d.diff ? res(true) : res(false, S.judgeSub(d.a, d.b, ans.res, METHOD[d.m]) || undefined); };
  const subBrief = (ans, task) => { const n = S.number(ans.res); return n == null ? (ans.res.slice().reverse().join('').trim() || 'nichts eingetragen') : fmt(n, task.data.dec); };
  const subBase = modeId => ({
    check: subCheck, brief: subBrief,
    solve: task => solState(task.data.a, task.data.b, task.data.dec, task.data.m),
    label: task => term(task.data.a, task.data.b, task.data.dec),
    praise: task => T('ok', task.data.vars),
    resultText: resultText(modeId)
  });

  /* =====================================================================================================
     1  Verstehen mit Material (P1, AB I): Plättchen je Spalte, das Schema füllt sich mit
     Abziehen: zeigen → (Wechseln) → wegnehmen · Ergänzen: zeigen → ergänzen (und bündeln)
     ===================================================================================================== */
  function plates(box, i, groups) {
    const plate = cls => h('span', { class: 'b6-plate b6-c' + Math.min(i, 3) + (cls ? ' ' + cls : '') });
    box.replaceChildren(h('div', { class: 'b6-mhead', text: COLN(i) }), ...groups.filter(gr => gr.n > 0).map(gr => h('div', { class: 'b6-prow' + (gr.box ? ' b6-bundle' : '') }, range(1, gr.n).map(k => plate((gr.cls || '') + (k % 5 === 0 && k < gr.n ? ' b6-gap' : ''))), gr.note ? h('span', { class: 'b6-arrow', text: gr.note }) : null)));
    box.hidden = false;
  }
  const materialMode = Object.assign(subBase('material'), {
    generate: (level, lp, rng) => subTask('material', level, lp, rng, 'verstehen', 'ma.p.' + method()),
    render(stage, task, ctx) {
      const d = task.data, m = d.m, t = S.sub(d.a, d.b);
      mount(stage, ctx);
      const f = scheme(d, { edit: { res: false, carry: false, ex: false } });
      const box = h('div', { class: 'b6-material' }), info = h('p', { class: 'b6-info', 'aria-live': 'polite' }), btn = h('button', { type: 'button', class: 'btn btn-primary b6-step' }), bar = h('div', { class: 'b6-tools' }, btn);
      cur.wrap.append(h('div', { class: 'b6-side' }, box, info, bar)); cur.bar = bar;
      // Zustände je Spalte: 'show' → (Abziehen: 'changed') → 'done'
      const st = cur.st = { col: 0, state: 'show', done: false };
      const draw = () => {
        if (st.done) { box.hidden = true; btn.hidden = true; info.textContent = T('ma.done'); f.highlight(null); LA.app.material = Object.assign({}, st); return; }
        const c = colInfo(d.a, d.b, st.col, m);
        f.highlight(st.col);
        if (m === 'a') {
          if (st.state === 'show') { plates(box, st.col, [{ n: c.t }]); info.textContent = T(c.x ? 'ma.short.a' : 'ma.show.a', c); btn.textContent = c.x ? T('ma.change.a') : T('ma.take.a', c); }
          else if (st.state === 'changed') { plates(box, st.col, [{ n: 10, cls: 'is-new', box: true, note: '← 1 ' + c.next }, { n: c.t }]); info.textContent = T('ma.changed.a', c); btn.textContent = T('ma.take.a', c); }
          else { plates(box, st.col, [{ n: c.r }, { n: c.u, cls: 'is-gone' }]); info.textContent = T('ma.taken.a', c); btn.textContent = T('ma.next'); }
        } else if (st.state === 'show') { plates(box, st.col, [{ n: c.u }]); info.textContent = T(c.x ? 'ma.short.e' : 'ma.show.e', c); btn.textContent = T('ma.fill.e'); }
        else { plates(box, st.col, c.x ? [{ n: 10, box: true, note: '→ 1 ' + c.next }, { n: c.w - 10 }] : [{ n: c.u }, { n: c.r, cls: 'is-new' }]); info.textContent = T(c.x ? 'ma.filled.x.e' : 'ma.filled.e', c); btn.textContent = T('ma.next'); }
        LA.app.material = Object.assign({ info: info.textContent }, st);
      };
      const set = cells => f.animateSolution([{ set: cells, ms: 10 }]);
      btn.onclick = () => {
        if (cur.locked || st.done) return;
        const c = colInfo(d.a, d.b, st.col, m), i = st.col;
        if (m === 'a' && st.state === 'show' && c.x) { st.state = 'changed'; set({ ['ex:' + i]: String(c.w), ['ex:' + (i + 1)]: String(t.top[i + 1] - 1) }); }
        else if (st.state !== 'done') { st.state = 'done'; const cells = { ['res:' + i]: String(c.r) }; if (m === 'e' && c.x) cells['car:' + (i + 1)] = '1'; set(cells); }
        else { st.col++; st.state = 'show'; if (st.col >= t.width) st.done = true; }
        draw();
      };
      cur.draw = draw; draw();
    },
    input: (entry, task, submit) => doneInput(entry, submit, value),
    applyHint(hi, task) { if ((hi.action || {}).show) { showSolution(task); cur.st.done = true; cur.draw(); cur.locked = true; } }
  });

  /* =====================================================================================================
     2  Begleitet rechnen (P2) · 3  Selbst rechnen (P4) · 4  Nullen in der ersten Zahl (P4, AB II)
     ===================================================================================================== */
  function calcMode(modeId, comp, guided, promptKey) {
    return Object.assign(subBase(modeId), {
      generate: (level, lp, rng) => subTask(modeId, level, lp, rng, comp, promptKey),
      render(stage, task, ctx) {
        const d = task.data;
        mount(stage, ctx);
        const f = scheme(d, {});
        cur.info = h('p', { class: 'b6-say', 'aria-live': 'polite', hidden: true }); cur.sayText = '';
        cur.wrap.append(h('div', { class: 'b6-saybox' }, cur.info, guided ? LA.speech.button(() => cur.sayText) : null));
        cur.wrap.lastChild.hidden = true;
        // begleitet: Nach jeder Ergebnisziffer wird die Sprechweise der Spalte gezeigt (und lässt sich vorlesen)
        if (guided && !d.dec) { let prev = f.res.slice(); f.on('change', v => { const i = v.res.findIndex((x, k) => x !== prev[k] && x !== ''); prev = v.res.slice(); if (i >= 0 && i < S.sub(d.a, d.b).width) cur.say(sayCol(d.a, d.b, i, d.m)); }); }
        cur.say = text => { cur.sayText = text; cur.info.textContent = text; cur.info.hidden = false; cur.info.parentNode.hidden = false; LA.app.say = text; };
      },
      input: (entry, task, submit) => schemeInput(entry, submit, value, showSolution),
      applyHint(hi, task) {
        const a = hi.action || {}, d = task.data;
        if ('col' in a) cur.f.highlight(a.col);
        if (a.show) { showSolution(task); cur.f.setInteractive(false); }
      }
    });
  }
  const begleitet = calcMode('begleitet', 'verstehen', true);
  const selbst = calcMode('selbst', 'verfahren', false);
  const nullen = calcMode('nullen', 'verfahren', false, 'nu.p');

  /* ---------- typische Fehler als Rechenmodelle (für Probe und Fehlerdetektiv) ---------- */
  const fromDigits = ds => Number(ds.slice().reverse().join(''));
  /** falsches Ergebnis nach einem Fehlermuster, oder null, wenn das Muster hier nichts ändert oder keine Ziffer ergibt */
  function wrongResult(a, b, kind) {
    const t = S.sub(a, b);
    let ds;
    if (kind === 'klein') ds = t.top.map((x, i) => Math.abs(x - t.bot[i]));
    else if (kind === 'vergessen') ds = t.res.map((r, i) => (i > 0 && t.borrow[i - 1] ? (r + 1) % 10 : r));
    else { const ex = S.exchange(a, b); ds = t.res.map((r, i) => (t.top[i] === 0 && ex[i] === '9' ? r + 1 : r)); if (ds.some(x => x > 9)) return null; }      // null: aus der 0 wird eine 10 statt einer 9
    const n = fromDigits(ds);
    return n === t.diff ? null : n;
  }

  /* =====================================================================================================
     5  Probe mit Plus (P4, AB II): Umkehraddition rechnen, dann entscheiden
     ===================================================================================================== */
  const probe = {
    generate(level, lp, rng) {
      for (;;) {
        const d = gen(level, lp, rng), right = rng.chance(0.5), claim = right ? d.diff : wrongResult(d.a, d.b, rng.pick(['klein', 'vergessen']));
        if (claim == null || claim < 10) continue;
        const sum = claim + d.b, v = { term: term(d.a, d.b, 0), a: d.a, b: d.b, claim, sum };
        return { key: 'p' + d.a + '-' + d.b + '=' + claim, prompt: T('pr.p', v), data: { a: d.a, b: d.b, claim, sum, right, width: Math.max(String(claim).length, String(d.b).length) + 1, vars: v }, answerType: 'component', solution: { sum, verdict: right ? 'ja' : 'nein' },
          hints: [hint(1, 'pr.h1', v, {}), hint(2, right ? 'pr.h2.ja' : 'pr.h2.nein', v, { show: true })], meta: { ab: 'II', competence: 'pruefen' } };
      }
    },
    check(task, ans) { const d = task.data; return S.number(ans.res || []) === d.sum && ans.verdict === (d.right ? 'ja' : 'nein') ? res(true) : res(false, (ans.res || []).some(x => x !== '') || ans.verdict ? 'PROBE_FALSCH' : undefined); },
    brief: (ans, task) => { const n = S.number(ans.res || []); return 'Probe ' + (n == null ? '–' : n) + ', Urteil: ' + (ans.verdict === 'ja' ? 'stimmt' : ans.verdict === 'nein' ? 'stimmt nicht' : '–'); },
    solve(task) { const d = task.data, cells = new Array(d.width).fill(''); String(d.sum).split('').reverse().forEach((x, i) => { cells[i] = x; }); return { res: cells, verdict: d.right ? 'ja' : 'nein' }; },
    label: task => 'Probe zu ' + task.data.vars.term + ' = ' + task.data.claim + (task.data.right ? ' (stimmt)' : ' (stimmt nicht)'),
    praise: task => T(task.data.right ? 'pr.ok.ja' : 'pr.ok.nein', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.wrap.append(h('div', { class: 'b6-term', text: d.vars.term + ' = ' + d.claim }));
      const f = cur.f = new S(cur.wrap, { rows: [String(d.claim), String(d.b)], op: '+', width: d.width, carry: 'unten' }); cur.parts.push(f);
      cur.verdict = null;
      const btns = ['ja', 'nein'].map(k => h('button', { type: 'button', class: 'btn b6-verdict', 'aria-pressed': 'false', 'data-v': k, text: T('pr.' + k), onclick: () => { if (cur.locked) return; cur.verdict = k; cur.drawV(); } }));
      cur.drawV = () => btns.forEach(b => { const on = b.dataset.v === cur.verdict; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('is-sel', on); });
      cur.wrap.append(h('div', { class: 'b6-verdicts', role: 'group', 'aria-label': T('pr.verdict') }, btns));
    },
    input: (entry, task, submit) => schemeInput(entry, submit, () => ({ res: cur.f.getValue().res, verdict: cur.verdict }), t => probe.show(t)),
    show(task) { const sol = probe.solve(task), car = S.add([task.data.claim, task.data.b]).carry.map(x => (x ? String(x) : '')); cur.f.setState({ res: sol.res, car: car.slice(0, task.data.width), active: null }); cur.verdict = sol.verdict; cur.drawV(); },
    applyHint(hi, task) { if ((hi.action || {}).show) { probe.show(task); cur.f.setInteractive(false); cur.locked = true; } },
    resultText: resultText('probe')
  };

  /* =====================================================================================================
     6  Fehlerdetektiv (P4, AB II): fertige Rechnung – was ist passiert?
     ===================================================================================================== */
  const detektiv = {
    generate(level, lp, rng) {
      const m = method(), kinds = ['klein', 'vergessen'].concat(m === 'a' && level === 4 ? ['null'] : []);
      for (;;) {
        const d = gen(level, lp, rng), kind = rng.chance(0.2) ? 'stimmt' : rng.pick(kinds), shown = kind === 'stimmt' ? d.diff : wrongResult(d.a, d.b, kind);
        if (shown == null) continue;
        // das gezeigte Ergebnis darf nur zu einem Fehlermuster passen
        if (kind !== 'stimmt' && kinds.filter(k => wrongResult(d.a, d.b, k) === shown).length !== 1) continue;
        const t = S.sub(d.a, d.b), got = S.digits(shown), i = t.res.findIndex((r, k) => (got[k] || 0) !== r), c = Math.max(i, 0);
        const v = { term: term(d.a, d.b, 0), diff: d.diff, name: COLN(c), got: got[c] || 0, want: t.res[c], t: t.top[c], u: t.bot[c] };
        const order = kinds.concat(['stimmt']);
        return { key: 'd' + m + d.a + '-' + d.b + '=' + shown, prompt: T('de.p'), data: { a: d.a, b: d.b, dec: 0, diff: d.diff, shown, kind, m, col: c, vars: v }, answerType: 'choice', solution: kind,
          choices: order.map(k => ({ value: k, label: T(k === 'vergessen' ? 'de.vergessen.' + m : k === 'null' ? 'de.null.a' : 'de.' + k) })),
          hints: [hint(1, 'de.h1', v, {}), hint(2, 'de.h2.' + kind, v, { col: true })], meta: { ab: 'II', competence: 'pruefen' } };
      }
    },
    check: (task, ans) => res(ans === task.solution),
    solve: task => task.solution,
    label: task => 'Fehlerdetektiv: ' + task.data.vars.term + ' = ' + task.data.shown + ' (' + ({ klein: 'unten minus oben', vergessen: task.data.m === 'a' ? 'Ziffer nicht vermindert' : 'Übertrag vergessen', null: 'Null: 10 statt 9', stimmt: 'stimmt' }[task.data.kind]) + ')',
    praise: task => T('de.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, w = widthOf(d.a, 0), cells = new Array(w).fill('');
      mount(stage, ctx);
      String(d.shown).split('').reverse().forEach((x, i) => { cells[i] = x; });
      const f = cur.f = new S(cur.wrap, { rows: [String(d.a), String(d.b)], op: '−', width: w, carry: 'none', interactive: false }); cur.parts.push(f);
      f.setState({ res: cells });
    },
    applyHint(hi, task) { if ((hi.action || {}).col && task.data.kind !== 'stimmt') { cur.f.highlight(task.data.col); cur.f.mark('res:' + task.data.col, 'again'); } },
    resultText: resultText('detektiv')
  };

  /* =====================================================================================================
     7  Differenz-Duell (zu zweit): Ziffern ziehen, in die eigene Rechnung setzen – Unterschied möglichst nahe bei 100
     ===================================================================================================== */
  function duell(box, ctx) {
    box.classList.add('b6-duell');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), card = h('div', { class: 'b6-digit', 'aria-live': 'polite' }), drawBtn = h('button', { type: 'button', class: 'btn btn-primary b6-draw', text: T('du.draw') });
    const boards = [0, 1].map(() => ({ el: h('div', { class: 'b6-board' }), cells: new Array(6).fill(null) }));
    box.append(h('div', { class: 'b6-dtop' }, say, card, drawBtn), h('div', { class: 'b6-boards' }, boards.map(b => b.el)));
    let rng, turn, digit, over;
    const num = (b, r) => b.cells.slice(3 * r, 3 * r + 3).reduce((a, x) => a * 10 + (x == null ? 0 : x), 0), diff = b => Math.abs(num(b, 0) - num(b, 1));
    const draw = () => {
      boards.forEach((b, p) => {
        const cell = i => h('button', { type: 'button', class: 'btn b6-zcell' + (b.cells[i] != null ? ' is-set' : ''), 'aria-label': T('du.cell', { i: i + 1 }) + (b.cells[i] != null ? ': ' + b.cells[i] : ''), disabled: over || b.cells[i] != null || p !== turn || digit == null, text: b.cells[i] == null ? '' : String(b.cells[i]), onclick: () => place(p, i) });
        b.el.className = 'b6-board' + (p === turn && !over ? ' is-turn' : '');
        b.el.replaceChildren(h('div', { class: 'b6-bhead', text: T('du.player', { p: p + 1 }) }), h('div', { class: 'b6-zrow' }, h('span', { class: 'b6-zsign' }), [0, 1, 2].map(cell)), h('div', { class: 'b6-zrow' }, h('span', { class: 'b6-zsign', text: '−' }), [3, 4, 5].map(cell)), h('div', { class: 'b6-zline' }), h('div', { class: 'b6-zsum', text: over ? T('du.diff', { s: diff(b) }) : '' }));
      });
      card.textContent = digit == null ? '' : String(digit); drawBtn.hidden = over ? false : digit != null; drawBtn.textContent = T(over ? 'du.again' : 'du.draw');
      LA.app.duell = { turn, digit, over, cells: boards.map(b => b.cells.slice()), diffs: boards.map(diff) };
    };
    const place = (p, i) => {
      if (over || p !== turn || digit == null || boards[p].cells[i] != null) return;
      boards[p].cells[i] = digit; digit = null; turn = 1 - turn;
      if (boards.every(b => b.cells.every(x => x != null))) {
        over = true; const d = boards.map(b => Math.abs(100 - diff(b)));
        say.textContent = d[0] === d[1] ? T('du.tie', { d: d[0] }) : T('du.end', { p: d[0] < d[1] ? 1 : 2, d: Math.min(d[0], d[1]) }); LA.feedback.tone();
      } else say.textContent = T('du.wait', { p: turn + 1 });
      draw();
    };
    const start = () => { rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff)); boards.forEach(b => b.cells.fill(null)); turn = 0; digit = null; over = false; say.textContent = T('du.p') + ' ' + T('du.wait', { p: 1 }); draw(); };
    drawBtn.onclick = () => { if (over) return start(); if (digit != null) return; digit = rng.int(0, 9); say.textContent = T('du.turn', { p: turn + 1, d: digit }); draw(); };
    start();
  }

  /* =====================================================================================================
     8  Zahlenforscher (Fuchs, AB III): Spiegelzahlen und 99 · Geheimnis der 495 · größte und kleinste Differenz
     ===================================================================================================== */
  const n3 = (x, y, z) => 100 * x + 10 * y + z;
  /** Kette zum Geheimnis der 495: Ziffern ordnen, groß minus klein – bis 495 */
  function kaprekar(ds) { const out = []; let cur3 = ds.slice(); for (let i = 0; i < 10; i++) { const s = cur3.slice().sort((p, q) => q - p), big = n3(s[0], s[1], s[2]), small = n3(s[2], s[1], s[0]), r = big - small; out.push([big, small, r]); if (r === 495 || r === 0) break; cur3 = String(r).padStart(3, '0').split('').map(Number); } return out; }
  /** größte und kleinste Differenz zweier dreistelliger Zahlen aus sechs verschiedenen Ziffern (durch Probieren aller Möglichkeiten) */
  function extremes(ds) {
    let max = null, min = null;
    const rec = (used, list) => { if (list.length === 6) { const x = n3(list[0], list[1], list[2]), y = n3(list[3], list[4], list[5]); if (x > y) { if (!max || x - y > max[2]) max = [x, y, x - y]; if (!min || x - y < min[2]) min = [x, y, x - y]; } return; } for (let i = 0; i < 6; i++) if (!used[i]) { used[i] = true; rec(used, list.concat(ds[i])); used[i] = false; } };
    rec([], []);
    return { max, min };
  }
  const FO = ['spiegel', 'warum', 'kaprekar', 'finde', 'groesste'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'spiegel' || kind === 'warum') {
        const e = rng.int(1, 6), hd = rng.int(e + 2, 9), z = rng.int(0, 9), a = n3(hd, z, e), b = n3(e, z, hd), v = { a, b, s: a - b, k: hd - e, h: hd, e };
        if (kind === 'spiegel') return { key: 'spiegel' + a, kind, prompt: T('fo.spiegel.p', v), data: { a, b, vars: v }, answerType: 'number', solution: a - b, maxLen: 3, hints: [hint(1, 'fo.spiegel.h1', v, {}), hint(2, 'fo.spiegel.h2', v, {})], meta };
        const order = rng.shuffle(['a', 'b', 'c']);
        return { key: 'warum' + a + order.join(''), kind, prompt: T('fo.warum.p', v), data: { a, b, vars: v }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T('fo.warum.' + o, v) })), hints: [hint(1, 'fo.warum.h1', v, {}), hint(2, 'fo.warum.h2', v, {})], meta };
      }
      if (kind === 'kaprekar') {
        for (;;) {
          const ds = rng.shuffle(range(1, 9)).slice(0, 3); if (Math.max(...ds) - Math.min(...ds) < 2) continue;
          const chain = kaprekar(ds), s = chain.length, text = chain.map(c => c[0] + ' − ' + c[1] + ' = ' + c[2]).join(', '), v = { ds: ds.join(', '), s, chain: text, first: chain[0][0] + ' − ' + chain[0][1] };
          if (chain[s - 1][2] !== 495) continue;
          return { key: 'kaprekar' + ds.slice().sort().join(''), kind, prompt: T('fo.kaprekar.p', v), data: { ds, chain, vars: v }, answerType: 'number', solution: s, maxLen: 1, hints: [hint(1, 'fo.kaprekar.h1', v, {}), hint(2, s === 1 ? 'fo.kaprekar.h2.1' : 'fo.kaprekar.h2', v, {})], meta };
        }
      }
      if (kind === 'finde') {
        const k = rng.int(2, 5), n = rng.int(2, 3), mk = kk => { const e = rng.int(1, 9 - kk), hd = e + kk, z = rng.int(0, 9); return [n3(hd, z, e), n3(e, z, hd)]; }, cards = [];
        for (let guard = 0; cards.length < 6 && guard < 500; guard++) { const good = cards.filter(c => c[0] - c[1] === 99 * k).length, c = mk(good < n ? k : rng.pick([k - 1, k + 1])); if (!cards.some(q => q[0] === c[0])) cards.push(c); }
        const order = rng.shuffle(cards), sol = order.map((c, i) => (c[0] - c[1] === 99 * k ? i : -1)).filter(i => i >= 0), v = { r: 99 * k, list: sol.map(i => order[i].join(' − ')).join(', ') };
        return { key: 'finde' + order.map(c => c[0]).join('.'), kind, prompt: T('fo.finde.p', v), data: { k, cards: order, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.finde.h1', v, {}), hint(2, 'fo.finde.h2', v, { show: true })], meta };
      }
      const ds = rng.shuffle(range(1, 9)).slice(0, 6).sort((p, q) => p - q), which = rng.pick(['max', 'min']), ex = extremes(ds)[which], v = { ds: ds.join(', '), x: ex[0], y: ex[1], s: ex[2] };
      return { key: 'groesste' + which + ds.join(''), kind: 'groesste', prompt: T('fo.groesste.p.' + which, v), data: { ds, which, vars: v }, answerType: 'number', solution: ex[2], maxLen: 3, hints: [hint(1, 'fo.groesste.h1.' + which, v, {}), hint(2, 'fo.groesste.h2', v, {})], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'warum') return res(ans === 'a');
      if (k === 'finde') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]));
      return res(Number(ans) === task.solution);
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => task.data.cards[i].join(' − ')).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { spiegel: 'Spiegelzahlen: ' + d.a + ' − ' + d.b, warum: 'Begründe: Spiegelzahlen und 99 (' + d.a + ' − ' + d.b + ')', kaprekar: 'Geheimnis der 495, Ziffern ' + (d.ds || []).join(', '), finde: 'Finde alle Aufgaben mit Ergebnis ' + (d.vars || {}).r, groesste: (d.which === 'max' ? 'Größte' : 'Kleinste') + ' Differenz aus den Ziffern ' + (d.ds || []).join(', ') }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'finde') {
        cur.sel = [];
        const btns = d.cards.map((c, i) => h('button', { type: 'button', class: 'btn b6-card', 'aria-pressed': 'false', text: c.join(' − '), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }));
        cur.draw = () => btns.forEach((b2, i) => { b2.setAttribute('aria-pressed', String(cur.sel.includes(i))); b2.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(h('div', { class: 'b6-cards', role: 'group' }, btns));
      } else if (k === 'spiegel' || k === 'warum') cur.wrap.append(h('div', { class: 'b6-term', text: d.a + ' − ' + d.b + (k === 'warum' ? ' = ' + d.vars.s : '') }));
      else cur.wrap.append(h('div', { class: 'b6-digits' }, d.ds.map(x => h('span', { class: 'b6-dcard', text: String(x) }))));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  LA.app = {
    setSetting(k, v) { if (v === undefined) delete forced[k]; else forced[k] = v; },
    modes: { material: materialMode, begleitet, selbst, nullen, probe, detektiv, duell: { free: duell }, forscher },
    gen, solState, colInfo, sayCol, wrongResult, kaprekar, extremes, fmt, str, method
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
