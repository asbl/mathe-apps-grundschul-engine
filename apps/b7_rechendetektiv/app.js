/* B7 Rechendetektiv und Überschlag – App-Karte B7 in LERNAPPS.md.
   Übungsformen: stimmt · antippen · warum · schnell (mit Zeit) · ueberschlag · fallen (zu zweit) · forscher
   Fehler entstehen aus Rechenmodellen typischer Fehler (ZEHNER, UEBERTRAG, HERUM, STELLE, NULL, TEIL), nicht aus Zufallszahlen. */
(function (g) {
  'use strict';
  const LA = g.LA, S = LA.Scheme;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const dig = (n, i) => Math.floor(n / 10 ** i) % 10;
  const len = n => String(n).length;
  const SIGN = { '+': '+', '-': '−', '*': '·', '/': ':' };
  const term = c => c.a + ' ' + SIGN[c.op] + ' ' + c.b;
  const exact = (op, a, b) => (op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b);
  const CAUSES = { 1: ['ZEHNER', 'STELLE', 'HERUM'], 2: ['ZEHNER', 'HERUM', 'STELLE'], 3: ['UEBERTRAG', 'HERUM', 'STELLE'], 4: ['TEIL', 'NULL', 'ZEHNER'] };
  /** Fehler, die in einer Stufe wirklich vorkommen (in Stufe 2 ist „Stelle verschoben“ nur Auswahlmöglichkeit) */
  const GEN = { 1: ['ZEHNER', 'STELLE', 'HERUM'], 2: ['ZEHNER', 'HERUM'], 3: ['UEBERTRAG', 'HERUM', 'STELLE'], 4: ['TEIL', 'NULL', 'ZEHNER'] };

  /* ---------- Rechenwege und Fehlermodelle ----------
     Jede Funktion liefert { shown, steps:[Zeilen] | null (schriftlich), errStep: Zeile oder Liste von 'col:i' / 'row', shift } – oder null, wenn der Fehler hier nicht passieren kann. */
  const parts = n => range(0, len(n) - 1).map(i => dig(n, i) * 10 ** i).reverse();          // 347 → [300, 40, 7]
  /** richtiger Rechenweg in Schritten */
  function steps(level, op, a, b) {
    if (level === 3) return null;
    if (op === '+') { const pa = parts(a), pb = parts(b), n = pa.length, sums = pa.map((x, i) => x + (pb[i - (n - pb.length)] || 0)); return sums.map((s, i) => pa[i] + ' + ' + (pb[i - (n - pb.length)] || 0) + ' = ' + s).concat([sums.join(' + ') + ' = ' + (a + b)]); }
    if (op === '-') { const out = []; let cur = a; for (const p of parts(b).filter(Boolean)) { out.push(cur + ' − ' + p + ' = ' + (cur - p)); cur -= p; } return out; }
    if (op === '*') { if (b % 10 === 0) return [a + ' · ' + b / 10 + ' = ' + a * b / 10, a + ' · ' + b + ' = ' + a * b]; const t = b - b % 10, o = b % 10; return [a + ' · ' + t + ' = ' + a * t, a + ' · ' + o + ' = ' + a * o, a * t + ' + ' + a * o + ' = ' + a * b]; }
    const o = a % (10 * b) % (10 * b), first = a - (a % (10 * b)), rest = a - first; return [first + ' : ' + b + ' = ' + first / b, rest + ' : ' + b + ' = ' + rest / b, first / b + ' + ' + rest / b + ' = ' + a / b];
  }
  /** Rechnung mit einem typischen Fehler */
  function wrong(level, op, a, b, err) {
    const right = exact(op, a, b);
    if (level === 3) {
      const w = len(a), cols = n => range(0, w - 1).map(i => dig(n, i)), num = ds => Number(ds.slice().reverse().join(''));
      if (err === 'STELLE') { if (len(b) >= len(a)) return null; const shown = op === '+' ? a + 10 * b : a - 10 * b; return shown > 0 && shown !== right ? { shown, steps: null, errStep: ['row'], shift: true } : null; }
      if (op === '+' && err === 'UEBERTRAG') { const t = S.add([a, b]); if (!t.carry.slice(1, w + 1).some(Boolean)) return null; const ds = cols(a).map((x, i) => (x + dig(b, i)) % 10), shown = num(ds); return { shown, steps: null, errStep: ds.map((x, i) => (x !== dig(right, i) ? 'col:' + i : null)).filter(Boolean) }; }
      if (op === '-') { const t = S.sub(a, b); if (!t.borrow.some(Boolean)) return null; const ds = err === 'HERUM' ? t.top.map((x, i) => Math.abs(x - t.bot[i])) : err === 'UEBERTRAG' ? t.res.map((r, i) => (i > 0 && t.borrow[i - 1] ? (r + 1) % 10 : r)) : null; if (!ds) return null; const shown = num(ds); return shown !== right ? { shown, steps: null, errStep: ds.map((x, i) => (x !== t.res[i] ? 'col:' + i : null)).filter(Boolean) } : null; }
      return null;
    }
    const st = steps(level, op, a, b);
    if (op === '+') {
      const pa = parts(a), pb = parts(b), n = pa.length, sums = pa.map((x, i) => x + (pb[i - (n - pb.length)] || 0));
      if (err === 'ZEHNER') { const i = sums.length - 1 - range(0, n - 1).find(k => dig(a, k) + dig(b, k) >= 10); if (!(i >= 0) || Number.isNaN(i)) return null; const unit = 10 ** (n - i), cut = sums.slice(); cut[i] -= unit; const out = st.slice(); out[i] = pa[i] + ' + ' + (pb[i - (n - pb.length)] || 0) + ' = ' + cut[i]; out[n] = cut.join(' + ') + ' = ' + (right - unit); return { shown: right - unit, steps: out, errStep: i }; }
      if (err === 'STELLE') { if (n !== 2 || len(b) !== 2 || dig(a, 0) + dig(b, 0) < 10) return null; const shown = Number(String(sums[0] / 10) + String(sums[1])), out = st.slice(); out[n] = sums.join(' + ') + ' = ' + shown; return { shown, steps: out, errStep: n }; }
      return null;
    }
    if (op === '-') {
      if (err === 'HERUM') { const n = len(a), ks = range(0, n - 1).filter(k => dig(a, k) < dig(b, k)); if (!ks.length) return null; const out = [], vals = []; let errStep = -1; for (let k = n - 1; k >= 0; k--) { const x = dig(a, k) * 10 ** k, y = dig(b, k) * 10 ** k; if (!x && !y) continue; if (x < y) { if (errStep < 0) errStep = out.length; out.push(y + ' − ' + x + ' = ' + (y - x)); vals.push(y - x); } else { out.push(x + ' − ' + y + ' = ' + (x - y)); vals.push(x - y); } } const shown = vals.reduce((s, x) => s + x, 0); out.push(vals.join(' + ') + ' = ' + shown); return shown !== right ? { shown, steps: out, errStep } : null; }
      if (err === 'ZEHNER') { const ps = parts(b).filter(Boolean); let cur = a; for (let i = 0; i < ps.length; i++) { const p = ps[i], k = len(p) - 1; if (dig(cur, k) < dig(p, k)) { const unit = 10 ** (k + 1), out = st.slice(0, i); out.push(cur + ' − ' + p + ' = ' + (cur - p + unit)); let c2 = cur - p + unit; for (const q of ps.slice(i + 1)) { out.push(c2 + ' − ' + q + ' = ' + (c2 - q)); c2 -= q; } return { shown: right + unit, steps: out, errStep: i }; } cur -= p; } return null; }
      return null;
    }
    if (op === '*') {
      if (b % 10 === 0) return err === 'NULL' ? { shown: right / 10, steps: [st[0], a + ' · ' + b + ' = ' + right / 10], errStep: 1 } : null;
      const t = b - b % 10, o = b % 10;
      if (err === 'TEIL') return { shown: a * t + o, steps: [st[0], a * t + ' + ' + o + ' = ' + (a * t + o)], errStep: 1 };
      if (err === 'NULL') return { shown: a * t / 10 + a * o, steps: [a + ' · ' + t + ' = ' + a * t / 10, st[1], a * t / 10 + ' + ' + a * o + ' = ' + (a * t / 10 + a * o)], errStep: 0 };
      if (err === 'ZEHNER') return a * o >= 10 ? { shown: right - 10, steps: [st[0], st[1], a * t + ' + ' + a * o + ' = ' + (right - 10)], errStep: 2 } : null;
      return null;
    }
    const first = a - (a % (10 * b)), rest = a - first;
    if (err === 'NULL') return { shown: first / b / 10 + rest / b, steps: [first + ' : ' + b + ' = ' + first / b / 10, st[1], first / b / 10 + ' + ' + rest / b + ' = ' + (first / b / 10 + rest / b)], errStep: 0 };
    if (err === 'TEIL') return { shown: first / b, steps: [st[0], a + ' : ' + b + ' = ' + first / b], errStep: 1 };
    return null;
  }
  /** Zahlen einer Stufe */
  function numbers(level, lp, rng) {
    const F = lp === 'F';
    if (level === 1) { const op = rng.pick(['+', '-']), a = rng.int(F ? 23 : 25, op === '+' ? 68 : 98), b = rng.int(13, op === '+' ? 97 - a : a - 11); return { op, a, b }; }
    if (level === 2) { const op = rng.pick(['+', '-']), a = rng.int(215, op === '+' ? 680 : 980), b = rng.int(113, op === '+' ? 990 - a : a - 105); return { op, a, b }; }
    if (level === 3) { const op = rng.pick(['+', '-']), short = rng.chance(0.3), a = rng.int(215, op === '+' ? 680 : 980), b = short ? rng.int(13, 68) : rng.int(113, op === '+' ? 990 - a : a - 105); return { op, a, b }; }
    const kind = rng.pick(['mal', 'mal', 'zehner', 'geteilt']);
    if (kind === 'zehner') return { op: '*', a: rng.int(2, 9), b: 10 * rng.int(2, 9) };
    if (kind === 'mal') return { op: '*', a: rng.int(2, F ? 5 : 9), b: 10 * rng.int(1, F ? 4 : 9) + rng.int(2, 9) };
    const d = rng.int(2, F ? 5 : 9), qt = rng.int(1, Math.floor(9 / 1)), qo = rng.int(1, 9); return { op: '/', a: d * (10 * qt + qo), b: d };
  }
  /** Rechnung für die Detektivakte: richtig (err = null) oder mit dem Fehler err; ohne Vorgabe wird ein passender Fehler gewählt */
  function calc(level, lp, rng, mode) {
    const causes = GEN[level];
    for (let tries = 0; tries < 3000; tries++) {
      const n = numbers(level, lp, rng), right = exact(n.op, n.a, n.b);
      if (!Number.isInteger(right) || right <= 0 || right > 999 || (level === 4 && n.op === '/' && (n.a > 500 || n.a % (10 * n.b) === 0 || n.a < 10 * n.b))) continue;
      const models = {}; for (const c of causes) { const w = wrong(level, n.op, n.a, n.b, c); if (w && w.shown > 0 && w.shown !== right) models[c] = w; }
      if (mode === 'right') { if (!Object.keys(models).length) continue; return Object.assign({ level, right, shown: right, err: null, steps: steps(level, n.op, n.a, n.b), errStep: null }, n); }
      const err = mode && mode !== 'wrong' ? mode : rng.pick(causes), w = models[err];
      if (!w) continue;
      if (Object.keys(models).filter(c => models[c].shown === w.shown).length !== 1) continue;         // das falsche Ergebnis passt nur zu einem Fehler
      return Object.assign({ level, right, err }, w, n);
    }
    throw new Error('keine Rechnung für Stufe ' + level + ' ' + mode);
  }
  /** Ort des Fehlers als Text */
  function where(c) { if (c.steps) return T('line', { i: c.errStep + 1 }) + ' (' + c.steps[c.errStep] + ')'; const e = c.errStep[0]; return e === 'row' ? T('second') : T('col.' + e.split(':')[1]); }
  /** welcher typische Fehler führt bei dieser Aufgabe zu diesem Ergebnis? (für „Fallen stellen“) */
  function diagnose(level, op, a, b, shown) { return GEN[level].find(c => { const w = wrong(level, op, a, b, c); return w && w.shown === shown; }) || null; }

  /* ---------- Darstellung ---------- */
  let cur = null, fast = 0;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'b7-mat' }), zone = h('div', { class: 'b7-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [], timers: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); for (const t of cur.timers) clearTimeout(t); zone.remove(); });
    return cur;
  }
  /** Detektivakte: Aufgabe, Rechenweg (Zeilen oder Schema), behauptetes Ergebnis. tap(i): Zeilen sind Knöpfe */
  function file(c, tap) {
    const box = h('div', { class: 'b7-file' }, h('div', { class: 'b7-fhead', text: T('file') }), h('div', { class: 'b7-task', text: term(c) + ' = ' + c.shown }));
    cur.items = [];
    if (c.steps) {
      const list = h('div', { class: 'b7-steps', role: tap ? 'group' : 'list' });
      c.steps.forEach((line, i) => { const el = tap ? h('button', { type: 'button', class: 'btn b7-line', 'aria-pressed': 'false', 'aria-label': T('line', { i: i + 1 }) + ': ' + line, text: line, onclick: () => tap(i) }) : h('div', { class: 'b7-line', role: 'listitem', text: line }); cur.items.push({ id: i, el }); list.append(el); });
      box.append(list);
    } else {
      const w = Math.max(len(c.a), len(c.b) + (c.shift ? 1 : 0), len(c.shown)) + 1, sh = h('div', { class: 'b7-scheme' }); box.append(sh);
      const f = new S(sh, { rows: [String(c.a), String(c.b) + (c.shift ? ' ' : '')], op: SIGN[c.op], width: w, carry: 'none', interactive: false }); cur.parts.push(f); cur.f = f;
      const cells = new Array(w).fill(''); String(c.shown).split('').reverse().forEach((x, i) => { cells[i] = x; }); f.setState({ res: cells });
      if (tap) { const row = h('div', { class: 'b7-cols', role: 'group' }); range(0, len(c.a) - 1).reverse().forEach(i => { const el = h('button', { type: 'button', class: 'btn b7-col', 'aria-pressed': 'false', text: T('col.' + i), onclick: () => tap('col:' + i) }); cur.items.push({ id: 'col:' + i, el }); row.append(el); }); const el = h('button', { type: 'button', class: 'btn b7-col b7-row', 'aria-pressed': 'false', text: T('second'), onclick: () => tap('row') }); cur.items.push({ id: 'row', el }); row.append(el); box.append(row); }
    }
    return box;
  }
  const markItem = (id, cls) => { for (const it of cur.items || []) { const on = String(it.id) === String(id); it.el.classList.toggle(cls, on); if (cls === 'is-sel') it.el.setAttribute('aria-pressed', String(on)); } };
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (onLock) onLock(); } });
  const vars = c => ({ term: term(c), shown: c.shown, right: c.right, cause: c.err ? T('cause.' + c.err) : '', why: c.err ? T('why.' + c.err) : '', where: c.err ? where(c) : '' });

  /* =====================================================================================================
     1  Stimmt das? (P4, AB II)
     ===================================================================================================== */
  const stimmt = {
    generate(level, lp, rng) {
      const c = calc(level, lp, rng, rng.chance(0.45) ? 'right' : 'wrong'), v = vars(c), ok = !c.err;
      return { key: 'st' + term(c) + '=' + c.shown, prompt: T('st.p', v), data: { c, vars: v }, answerType: 'choice', solution: ok ? 'ja' : 'nein', choices: [{ value: 'ja', label: T('st.ja') }, { value: 'nein', label: T('st.nein') }],
        hints: [hint(1, 'st.h1', v, {}), hint(2, ok ? 'st.h2.ja' : 'st.h2.nein', v, { mark: true })], meta: { ab: 'II', competence: 'fehler' } };
    },
    check(task, ans) { const c = task.data.c; return ans === task.solution ? res(true) : res(false, c.err ? 'F_' + c.err : 'F_RICHTIG'); },
    solve: task => task.solution,
    label: task => 'Stimmt das? ' + task.data.vars.term + ' = ' + task.data.c.shown + (task.data.c.err ? ' (' + T('cause.' + task.data.c.err) + ')' : ' (richtig)'),
    praise: task => T(task.data.c.err ? 'st.ok.nein' : 'st.ok.ja', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(file(task.data.c)); },
    applyHint(hi, task) { const c = task.data.c; if ((hi.action || {}).mark && c.err) { if (c.steps) markItem(c.errStep, 'is-err'); else if (cur.f) for (const e of c.errStep) { if (e !== 'row') { cur.f.highlight(+e.split(':')[1]); break; } } } },
    resultText: resultText('stimmt')
  };

  /* =====================================================================================================
     2  Fehler antippen (P4, AB II): die Zeile oder Spalte mit dem Fehler
     ===================================================================================================== */
  const antippen = {
    generate(level, lp, rng) {
      const c = calc(level, lp, rng, 'wrong'), v = vars(c);
      return { key: 'an' + term(c) + '=' + c.shown, prompt: T('an.p'), data: { c, vars: v }, answerType: 'component', solution: c.steps ? c.errStep : c.errStep[0],
        hints: [hint(1, c.steps ? 'an.h1' : 'an.h1.schrift', v, {}), hint(2, 'an.h2', v, { show: true })], meta: { ab: 'II', competence: 'fehler' } };
    },
    check(task, ans) { const c = task.data.c, ok = ans != null && (c.steps ? ans === c.errStep : c.errStep.includes(ans)); return ok ? res(true) : res(false, 'F_' + c.err); },
    brief: (ans, task) => (ans == null ? 'nichts angetippt' : task.data.c.steps ? T('line', { i: ans + 1 }) : ans === 'row' ? T('second') : T('col.' + String(ans).split(':')[1])),
    solve: task => task.solution,
    label: task => 'Fehler antippen: ' + task.data.vars.term + ' = ' + task.data.c.shown + ' (' + T('cause.' + task.data.c.err) + ')',
    praise: task => T('an.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.pick = null; cur.wrap.append(file(task.data.c, id => { if (cur.locked) return; cur.pick = id; markItem(id, 'is-sel'); })); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.pick),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.locked = true; cur.pick = task.solution; markItem(task.solution, 'is-sel'); markItem(task.solution, 'is-err'); } },
    resultText: resultText('antippen')
  };

  /* =====================================================================================================
     3  Warum falsch? (AB II): Grund aus Bausteinen wählen und das Ergebnis verbessern
     ===================================================================================================== */
  const warum = {
    generate(level, lp, rng) {
      const c = calc(level, lp, rng, 'wrong'), v = vars(c), causes = rng.shuffle(CAUSES[level]);
      return { key: 'wa' + term(c) + '=' + c.shown, prompt: T('wa.p', v), data: { c, causes, vars: v }, answerType: 'component', solution: { cause: c.err, value: c.right },
        hints: [hint(1, 'wa.h1', v, {}), hint(2, 'wa.h2', v, { show: true })], meta: { ab: 'II', competence: 'fehler' } };
    },
    check(task, ans) { const c = task.data.c; if (ans && ans.cause === c.err && Number(ans.value) === c.right) return res(true); return res(false, !ans || ans.cause !== c.err ? 'F_' + c.err : undefined); },
    brief: ans => (ans && ans.cause ? T('cause.' + ans.cause) : 'kein Grund') + ', verbessert: ' + (ans && ans.value != null ? ans.value : '–'),
    solve: task => task.solution,
    label: task => 'Warum falsch? ' + task.data.vars.term + ' = ' + task.data.c.shown + ' (' + T('cause.' + task.data.c.err) + ')',
    praise: task => T('wa.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx); cur.cause = null;
      const btns = d.causes.map(k => h('button', { type: 'button', class: 'btn b7-cause', 'aria-pressed': 'false', 'data-cause': k, text: T('cause.' + k), onclick: () => { if (cur.locked) return; cur.cause = k; cur.drawC(); } }));
      cur.drawC = () => btns.forEach(b => { const on = b.dataset.cause === cur.cause; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('is-sel', on); });
      cur.wrap.append(file(d.c), h('p', { class: 'b7-note', text: T('wa.note') }), h('div', { class: 'b7-causes', role: 'group', 'aria-label': T('wa.causes') }, btns));
    },
    input(entry, task, submit) {
      const np = new LA.Numpad(entry, { maxLen: 4 }), orig = np.submit.bind(np);
      np.submit = () => (np.mode === 'input' ? submit({ cause: cur.cause, value: np.value }) : orig());
      LA.shell.numpad = np; cur.np = np;
      return { mark: k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); np.mark(k); }, retry: () => {}, solution: t => { cur.cause = t.solution.cause; cur.drawC(); np.text = String(t.solution.value); np.stale = true; np.render(); }, lock: () => { cur.locked = true; } };
    },
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.cause = task.solution.cause; cur.locked = true; cur.drawC(); } },
    resultText: resultText('warum')
  };

  /* =====================================================================================================
     4  Überschlags-Schnellcheck (mit Zeit, AB II) · 5  Überschlag rechnen (AB I)
     ===================================================================================================== */
  const unitOf = level => (level === 1 ? 10 : 100);
  const rnd = (n, u) => Math.floor(n / u + 0.5) * u;
  function estimate(level, lp, rng) {
    const u = unitOf(level);
    for (;;) {
      const op = rng.pick(['+', '-']), a = level === 1 ? rng.int(21, 78) : rng.int(210, 780), b = level === 1 ? rng.int(12, op === '+' ? 98 - a : a - 5) : rng.int(120, op === '+' ? 980 - a : a - 50);
      const ra = rnd(a, u), rb = rnd(b, u), est = op === '+' ? ra + rb : ra - rb, ex = exact(op, a, b);
      if (b <= 0 || est <= 0 || ex <= 0 || a % u === 0 || b % u === 0) continue;
      return { op, a, b, u, ra, rb, est, exact: ex, rounded: ra + ' ' + SIGN[op] + ' ' + rb };
    }
  }
  const LIMIT_MS = 12000;
  const schnell = {
    generate(level, lp, rng) {
      const e = estimate(level, lp, rng), can = rng.chance(0.5);
      let shown = e.exact;
      if (!can) { do shown = e.exact + rng.pick([-1, 1]) * e.u * rng.int(2, 4); while (shown <= 0 || Math.abs(shown - e.est) < 1.5 * e.u); }
      else if (Math.abs(e.exact - e.est) > e.u) return schnell.generate(level, lp, rng);
      const v = { term: term(e), shown, est: e.est, rounded: e.rounded };
      return { key: 'sc' + term(e) + '=' + shown, prompt: T('sc.p', v), data: { e, shown, can, vars: v }, answerType: 'choice', solution: can ? 'ja' : 'nein', choices: [{ value: 'ja', label: T('sc.ja') }, { value: 'nein', label: T('sc.nein') }],
        hints: [hint(1, 'sc.h1', v, {}), hint(2, can ? 'sc.h2.ja' : 'sc.h2.nein', v, {})], meta: { ab: 'II', competence: 'ueberschlag' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, 'PLAUSIBEL_FALSCH')),
    solve: task => task.solution,
    label: task => 'Schnellcheck: ' + task.data.vars.term + ' = ' + task.data.shown + (task.data.can ? ' (kann stimmen)' : ' (kann nicht stimmen)'),
    /** Lob; beim ersten Versuch innerhalb der Zeit mit „Blitzschnell!“ (Zeitablauf hat keine Folgen) */
    praise(task) { const quick = !!cur && cur.t0 != null && !cur.tried && Date.now() - cur.t0 <= LIMIT_MS; if (quick && !cur.counted) { cur.counted = true; fast++; LA.app.fast = fast; } return (quick ? T('sc.fast') + ' ' : '') + T(task.data.can ? 'sc.ok.ja' : 'sc.ok.nein', task.data.vars); },
    render(stage, task, ctx) {
      mount(stage, ctx);
      const bar = h('div', { class: 'b7-timebar', role: 'img', 'aria-label': T('sc.time') }, h('span', { class: 'b7-timefill', style: 'animation-duration:' + LIMIT_MS + 'ms' }));
      cur.wrap.append(h('div', { class: 'b7-quick' }, h('div', { class: 'b7-task', text: task.data.vars.term + ' = ' + task.data.shown }), bar));
      cur.t0 = Date.now(); LA.app.fast = fast;
    },
    onResult(task, r) { if (!r || r.result !== 'ok') cur.tried = true; },
    resultText: sum => (sum.stars === 3 ? T('res.schnell.3') : null)
  };
  const ueberschlag = {
    generate(level, lp, rng) {
      const e = estimate(level, lp, rng), v = { term: term(e), unit: T('unit.' + e.u), a: e.a, ra: e.ra, rounded: e.rounded, est: e.est };
      return { key: 'ue' + term(e), prompt: T('ue.p', v), data: { e, vars: v }, answerType: 'number', solution: e.est, maxLen: 4, hints: [hint(1, 'ue.h1', v, {}), hint(2, 'ue.h2', v, {})], meta: { ab: 'I', competence: 'ueberschlag' } };
    },
    check(task, ans) {
      const e = task.data.e, a = Number(ans);
      if (a === e.est) return res(true);
      // falsch gerundet: eine der Zahlen in die falsche Richtung (zum Beispiel immer abgerundet)
      const lo = n => Math.floor(n / e.u) * e.u, combos = []; for (const x of [lo(e.a), lo(e.a) + e.u]) for (const y of [lo(e.b), lo(e.b) + e.u]) combos.push(e.op === '+' ? x + y : x - y);
      return res(false, a !== e.exact && combos.includes(a) ? 'UEBERSCHLAG_RUNDUNG' : undefined);
    },
    solve: task => task.solution,
    label: task => 'Überschlag: ' + task.data.vars.term + ' (auf ' + task.data.vars.unit + ')',
    praise: task => T('ue.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'b7-task b7-big', text: task.data.vars.term + ' ≈ ?' })); },
    resultText: resultText('ueberschlag')
  };

  /* =====================================================================================================
     6  Fallen stellen (zu zweit): Kind A rechnet absichtlich falsch, Kind B findet den Fehler
     ===================================================================================================== */
  function fallen(box, ctx) {
    box.classList.add('b7-fallen');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff)), lp = (ctx && ctx.lp) || 'S';
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), mid = h('div', { class: 'b7-fmid' }), score = h('p', { class: 'b7-score' }), entry = h('div', { class: 'b7-fentry' });
    box.append(h('div', { class: 'b7-fleft' }, say, mid, score), entry);
    let n, setter, scores = [0, 0], phase, shown, cause, np = null;
    const pub = () => { LA.app.fallen = { phase, setter, scores: scores.slice(), task: n ? Object.assign({ right: exact(n.op, n.a, n.b) }, n) : null, shown, cause }; };
    const draw = () => { score.textContent = T('fa.score', { a: scores[0], b: scores[1] }); pub(); };
    const begin = () => {
      do n = numbers(1, lp, rng); while (!GEN[1].some(c => wrong(1, n.op, n.a, n.b, c)));
      phase = 'set'; shown = null; cause = null;
      say.textContent = T('fa.p', { term: term(n) }).replace('Kind 1', 'Kind ' + (setter + 1));
      mid.replaceChildren(h('div', { class: 'b7-task b7-big', text: term(n) + ' = ?' }));
      entry.replaceChildren(); np = new LA.Numpad(entry, { maxLen: 3 });
      np.submit = () => { const v = np.value; if (v == null) return; if (v === exact(n.op, n.a, n.b)) { say.textContent = T('fa.notwrong'); np.clear(); return; } shown = v; cause = diagnose(1, n.op, n.a, n.b, v) || 'other'; find(); };
      draw();
    };
    const find = () => {
      phase = 'find'; entry.replaceChildren();
      say.textContent = T('fa.find', { term: term(n), shown }).replace('Kind 2', 'Kind ' + (2 - setter));
      const opts = CAUSES[1].concat(['other']);
      mid.replaceChildren(h('div', { class: 'b7-task b7-big', text: term(n) + ' = ' + shown }), h('div', { class: 'b7-causes', role: 'group' }, opts.map(k => h('button', { type: 'button', class: 'btn b7-cause', 'data-cause': k, text: k === 'other' ? T('fa.other') : T('cause.' + k), onclick: () => {
        if (phase !== 'find') return;
        const name = cause === 'other' ? T('fa.other') : T('cause.' + cause), good = k === cause;
        scores[good ? 1 - setter : setter]++; say.textContent = T(good ? 'fa.good' : 'fa.bad', { cause: name }).replace('Kind 2', 'Kind ' + (2 - setter)); if (good) LA.feedback.tone();
        phase = 'shown'; mid.append(h('button', { type: 'button', class: 'btn btn-primary b7-next', text: T('fa.next'), onclick: () => { setter = 1 - setter; begin(); } })); draw();
      } }))));
      draw();
    };
    setter = 0; begin();
  }

  /* =====================================================================================================
     7  Fehler-Fuchs (AB III)
     ===================================================================================================== */
  const FO = ['erfinde', 'warum', 'finde', 'gleich', 'kann'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' }, lv = rng.pick([1, 2, 3]);
      if (kind === 'erfinde') { const c = calc(lv, lp, rng, 'wrong'), v = Object.assign(vars(c), { s: c.shown }); return { key: 'erfinde' + term(c) + c.err, kind, prompt: T('fo.erfinde.p', v), data: { c, vars: v }, answerType: 'number', solution: c.shown, maxLen: 4, hints: [hint(1, 'fo.erfinde.h1', v, {}), hint(2, 'fo.erfinde.h2', v, {})], meta }; }
      if (kind === 'warum') { const c = calc(lv, lp, rng, 'wrong'), v = vars(c), order = rng.shuffle(CAUSES[lv]); return { key: 'warum' + term(c) + '=' + c.shown + order[0], kind, prompt: T('fo.warum.p', v), data: { c, vars: v }, answerType: 'choice', solution: c.err, choices: order.map(k => ({ value: k, label: T('why.' + k) })), hints: [hint(1, 'fo.warum.h1', v, {}), hint(2, 'fo.warum.h2', v, {})], meta }; }
      if (kind === 'finde') {
        const n = rng.int(2, 4), cards = [];
        for (let i = 0; i < 6; i++) { let c; do c = calc(rng.pick([1, 2]), lp, rng, i < n ? 'wrong' : 'right'); while (cards.some(q => term(q) === term(c))); cards.push(c); }
        const order = rng.shuffle(cards), sol = order.map((c, i) => (c.err ? i : -1)).filter(i => i >= 0), text = c => term(c) + ' = ' + c.shown, v = { list: sol.map(i => text(order[i])).join(' · ') };
        return { key: 'finde' + order.map(c => c.a + c.op + c.b).join(','), kind, prompt: T('fo.finde.p'), data: { cards: order.map(c => ({ text: text(c), err: c.err, right: c.right })), vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.finde.h1', v, {}), hint(2, 'fo.finde.h2', v, { show: true })], meta };
      }
      if (kind === 'gleich') {
        for (;;) {
          const lg = lv === 2 ? 1 : lv, c = calc(lg, lp, rng, 'wrong'), same = calc(lg, lp, rng, c.err), others = GEN[lg].filter(k => k !== c.err).map(k => { try { return calc(lg, lp, rng, k); } catch (e) { return null; } });
          if (others.some(o => !o) || term(same) === term(c)) continue;
          const opts = rng.shuffle([same].concat(others)), text = q => term(q) + ' = ' + q.shown, v = Object.assign(vars(c), { pick: text(same) });
          return { key: 'gleich' + term(c) + '>' + term(same), kind, prompt: T('fo.gleich.p', v), data: { c, opts: opts.map(q => ({ text: text(q), err: q.err })), vars: v }, answerType: 'choice', solution: text(same), choices: opts.map(q => ({ value: text(q), label: text(q) })), hints: [hint(1, 'fo.gleich.h1', v, {}), hint(2, 'fo.gleich.h2', v, {})], meta };
        }
      }
      const e = estimate(2, lp, rng), far = new Set(), near = new Set([e.exact]);
      while (far.size < rng.int(2, 4) && far.size < 4) { const x = e.exact + rng.pick([-1, 1]) * 100 * rng.int(2, 4) + rng.int(-9, 9); if (x > 0 && Math.abs(x - e.est) >= 150) far.add(x); }
      while (near.size + far.size < 6) { const x = e.exact + rng.int(-40, 40); if (x > 0 && Math.abs(x - e.est) <= 100) near.add(x); }
      const cards = rng.shuffle([...far].concat([...near])), sol = cards.map((x, i) => (far.has(x) ? i : -1)).filter(i => i >= 0), v = { term: term(e), rounded: e.rounded, est: e.est, list: sol.map(i => cards[i]).join(', ') };
      return { key: 'kann' + term(e) + ':' + cards.join('.'), kind: 'kann', prompt: T('fo.kann.p', v), data: { e, cards: cards.map(x => ({ text: String(x), value: x })), vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.kann.h1', v, {}), hint(2, 'fo.kann.h2', v, { show: true })], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'erfinde') return res(Number(ans) === task.solution);
      if (k === 'warum' || k === 'gleich') return res(ans === task.solution);
      return res(ans.length === task.solution.length && ans.every((x, i) => x === task.solution[i]));
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => task.data.cards[i].text).join(' · ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { erfinde: 'Fehler vorhersagen: ' + (d.c ? term(d.c) + ' mit „' + T('cause.' + d.c.err) + '“' : ''), warum: 'Begründe den Fehler: ' + (d.c ? term(d.c) + ' = ' + d.c.shown : ''), finde: 'Finde alle falschen Rechnungen', gleich: 'Derselbe Fehler wie bei ' + (d.c ? term(d.c) + ' = ' + d.c.shown : ''), kann: 'Finde alle Ergebnisse, die nicht stimmen können: ' + (d.e ? term(d.e) : '') }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'finde' || k === 'kann') {
        cur.sel = [];
        const btns = d.cards.map((c, i) => h('button', { type: 'button', class: 'btn b7-card', 'aria-pressed': 'false', text: c.text, onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }));
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        if (k === 'kann') cur.wrap.append(h('div', { class: 'b7-task b7-big', text: term(d.e) + ' ≈ ?' }));
        cur.wrap.append(h('div', { class: 'b7-cards' + (k === 'kann' ? ' b7-three' : ''), role: 'group' }, btns));
      } else if (k === 'erfinde') cur.wrap.append(h('div', { class: 'b7-task b7-big', text: term(d.c) + ' = ?' }), h('div', { class: 'b7-cause is-static', text: T('cause.' + d.c.err) }));
      else cur.wrap.append(file(d.c));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     W-B7  Rechner oder Kopf? (Klasse 4, Stufe 5): Aufgaben sortieren · Rechnerergebnis mit Überschlag prüfen
           (Tippfehler-Fallen) · mit dem Rechner rechnen. Überschlag mit der Rundungslogik aus A12 (Mitte: aufrunden).
     ===================================================================================================== */
  const F = n => LA.fmt(n);
  const roundHalfUp = (n, p) => Math.floor((n + p / 2) / p) * p;
  /** Überschlag: jede Zahl auf ihre höchste Stelle runden (bei Mal: beide Faktoren) */
  const lead = n => { let p = 1; while (p * 10 <= n) p *= 10; return roundHalfUp(n, p); };
  const OPS = { '+': (a, b) => a + b, '−': (a, b) => a - b, '·': (a, b) => a * b };
  const glatt = (rng, lo, hi) => { const k = rng.int(lo, hi); return rng.int(1, 9) * 10 ** k; };
  function sortTask(rng, cat) {
    for (;;) {
      let a, b, op;
      if (cat === 'kopf') { op = rng.pick(['+', '−', '·']); if (op === '·') { a = rng.int(2, 9); b = glatt(rng, 2, 4); } else { const k = rng.int(2, 5); a = rng.int(2, 9) * 10 ** k; b = rng.int(1, 9) * 10 ** k; } }
      else if (cat === 'halb') { op = rng.pick(['+', '−']); a = rng.int(1200, 98000); b = rng.int(11, 99) * 10 ** rng.int(1, 2); }
      else if (cat === 'schr') { op = rng.pick(['+', '−']); a = rng.int(123456, 899999); b = rng.int(102345, 699999); }
      else { op = '·'; a = rng.int(1234, 98765); b = rng.int(123, 987); }
      if (op === '−' && b >= a) [a, b] = [b, a];
      const r = OPS[op](a, b);
      if (r <= 0 || (cat !== 'rech' && r > 1000000) || a === b) continue;
      if ((cat === 'rech' || cat === 'schr') && (a % 10 === 0 || b % 10 === 0)) continue;      // eindeutig: krumme Zahlen
      if (cat === 'halb' && a % 10 === 0) continue;
      return { a, b, op, r };
    }
  }
  const CATS = ['kopf', 'halb', 'schr', 'rech'];
  /** Tippfehler am Rechner: Ziffer vergessen · Ziffer doppelt · falsche Rechenart */
  function typo(t, rng) {
    const s = String(t.r), kind = rng.pick(['weg', 'doppelt', 'art']);
    if (kind === 'weg' && s.length > 3) { const i = rng.int(1, s.length - 1); return Number(s.slice(0, i) + s.slice(i + 1)); }
    if (kind === 'doppelt') { const i = rng.int(1, s.length - 1); return Number(s.slice(0, i) + s[i] + s.slice(i)); }
    return t.op === '+' ? t.a - t.b : t.op === '−' ? t.a + t.b : t.a + t.b;
  }
  const rechner = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['sortieren', 'pruefen', 'pruefen', 'rechnen']), meta = { ab: 'II', competence: 'ueberschlag' };
      if (kind === 'sortieren') {
        const cat = rng.pick(CATS), t = sortTask(rng, cat), v = { term: F(t.a) + ' ' + t.op + ' ' + F(t.b), how: T('re.' + cat) };
        return { key: 'rs' + cat + t.a + t.op + t.b, kind, prompt: T('re.p.sort', v), data: { t, cat, vars: v }, answerType: 'choice', solution: cat,
          choices: CATS.map(c => ({ value: c, label: T('re.' + c) })), hints: [hint(1, 're.h1.sort', v, {}), hint(2, 're.h2.' + cat, v, {})], meta: Object.assign({}, meta, { ab: 'II' }) };
      }
      for (;;) {
        const t = sortTask(rng, rng.pick(kind === 'rechnen' ? ['schr', 'rech'] : ['halb', 'schr', 'rech'])), est = OPS[t.op](lead(t.a), lead(t.b));
        if (kind === 'rechnen') {
          const v = { term: F(t.a) + ' ' + t.op + ' ' + F(t.b), r: F(t.r), est: F(est), ra: F(lead(t.a)), rb: F(lead(t.b)), op: t.op };
          return { key: 'rr' + t.a + t.op + t.b, kind, prompt: T('re.p.rechnen', v), data: { t, est, vars: v }, answerType: 'number', solution: t.r, maxLen: 9,
            hints: [hint(1, 're.h1.rechnen', v, {}), hint(2, 're.h2.rechnen', v, {})], meta: Object.assign({}, meta, { ab: 'I' }) };
        }
        const ok = rng.chance(0.4), shown = ok ? t.r : typo(t, rng);
        if (shown <= 0 || shown === t.r) continue;
        const far = Math.abs(shown - est) / est, near = Math.abs(t.r - est) / est;
        if (near > 0.35 || (!ok && far < 0.6)) continue;                      // der Überschlag muss sicher entscheiden
        const v = { term: F(t.a) + ' ' + t.op + ' ' + F(t.b), shown: F(shown), est: F(est), ra: F(lead(t.a)), rb: F(lead(t.b)), op: t.op, r: F(t.r) };
        return { key: 'rp' + t.a + t.op + t.b + '=' + shown, kind, prompt: T('re.p.pruefen', v), data: { t, est, shown, ok, vars: v }, answerType: 'choice', solution: ok ? 'ja' : 'nein',
          choices: [{ value: 'ja', label: T('re.ja') }, { value: 'nein', label: T('re.nein') }], hints: [hint(1, 're.h1.pruefen', v, {}), hint(2, ok ? 're.h2.ja' : 're.h2.nein', v, {})], meta };
      }
    },
    check(task, ans) {
      if (task.kind === 'sortieren') return res(ans === task.solution);
      if (task.kind === 'pruefen') return ans === task.solution ? res(true) : res(false, ans === 'ja' ? 'RECHNER_UNGEPRUEFT' : 'PLAUSIBEL_FALSCH');
      const x = Number(LA.unfmt(ans)); return res(x === task.solution);
    },
    solve: task => task.solution,
    label: task => ({ sortieren: 'Sortieren: ', pruefen: 'Rechner prüfen: ', rechnen: 'Mit dem Rechner: ' }[task.kind]) + task.data.vars.term + (task.kind === 'pruefen' ? ' → ' + task.data.vars.shown : ''),
    praise: task => T('re.ok.' + (task.kind === 'pruefen' ? (task.data.ok ? 'ja' : 'nein') : task.kind), task.data.vars),
    variant: (task, rng, lp) => rechner.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.wrap.append(h('div', { class: 'b7-task', text: d.vars.term + (task.kind === 'pruefen' ? ' = ?' : '') }));
      if (task.kind === 'pruefen') cur.wrap.append(h('div', { class: 'b7-calcshow' }, h('span', { class: 'b7-calclabel', text: T('re.zeigt') }), h('output', { class: 'calc-display b7-shown', text: d.vars.shown })));
      if (task.kind === 'rechnen') { const box = h('div', { class: 'b7-calc' }); cur.wrap.append(box); cur.calc = new LA.Calculator(box, { enabled: true, onUse: e => { LA.app.calcUsed = (LA.app.calcUsed || 0) + 1; LA.app.lastCalc = e; } }); }
    },
    resultText: sum => (sum.stars === 3 ? T('res.rechner.3') : null)
  };

  LA.app = { modes: { stimmt, antippen, warum, schnell, ueberschlag, fallen: { free: fallen }, forscher, rechner }, lead, typo, sortTask, CATS, calc, wrong, steps, numbers, diagnose, estimate, exact, term, CAUSES, GEN, rnd };
})(typeof globalThis !== 'undefined' ? globalThis : this);
