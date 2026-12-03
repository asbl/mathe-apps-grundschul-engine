/* D3 Entdeckerpäckchen, Zahlenketten, Rechenzüge – App-Karte D3 in LERNAPPS.md.
   Ein Päckchen entsteht immer aus einer Regel { op, a0, b0, da, db, n }: Aufgabe i ist (a0 + i·da) op (b0 + i·db).
   Übungsformen: fortsetzen · regel · stoerer · wenn · erfinden · kette · zug · raten (zu zweit, Editor mit Code) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const ZR = { 1: 20, 2: 100, 3: 1000, 4: 10000, 5: 1000000 };      // 4–5: Erweiterung 1.1 (W-D3)
  const maxLenOf = level => (level === 5 ? 7 : level === 4 ? 5 : level === 3 ? 4 : level === 2 ? 3 : 2);
  const SIGN = { '+': '+', '-': '−' };

  /* ---------- Päckchen aus Regeln ---------- */
  const calc = (op, a, b) => (op === '+' ? a + b : a - b);
  /** Aufgaben eines Päckchens */
  const pack = R => range(0, R.n - 1).map(i => { const a = R.a0 + i * R.da, b = R.b0 + i * R.db; return { a, b, r: calc(R.op, a, b) }; });
  /** Veränderung des Ergebnisses von Aufgabe zu Aufgabe */
  const dr = R => (R.op === '+' ? R.da + R.db : R.da - R.db);
  const inRange = (R, max) => pack(R).every(t => t.a >= 0 && t.b >= 0 && t.r >= 0 && t.a <= max && t.b <= max && t.r <= max);
  const text = (R, t) => t.a + ' ' + SIGN[R.op] + ' ' + t.b + ' = ' + t.r;
  const steps = level => (level === 1 ? [1, 2] : level === 2 ? [1, 2, 3, 5, 10] : level === 4 ? [50, 100, 200, 500, 1000] : level === 5 ? [5000, 10000, 20000, 50000, 100000] : [5, 10, 20, 50, 100]);
  /** Regel einer Stufe. kind: 'const' (Ergebnis bleibt gleich) · 'one' (nur eine Zahl ändert sich) · 'both' (beide ändern sich, Ergebnis auch) */
  function rule(level, lp, rng, kind) {
    const max = ZR[level], st = steps(level), k = kind || rng.pick(lp === 'F' ? ['one', 'one', 'const'] : ['const', 'one', 'both']);
    for (;;) {
      const op = rng.pick(['+', '-']), x = rng.pick(st) * rng.pick([1, -1]), y = rng.pick(st) * rng.pick([1, -1]);
      const da = k === 'one' ? (rng.chance(0.5) ? x : 0) : x, db = k === 'one' ? (da ? 0 : y) : k === 'const' ? (op === '+' ? -x : x) : y;
      const u = level === 5 ? 5000 : level === 4 ? 50 : 0;                        // Stufe 4/5: glatte Zahlen (Kopfrechnen bleibt möglich)
      const R = u ? { op, a0: u * rng.int(Math.round(max / 10 / u), max / u - 1), b0: u * rng.int(1, max / u - 1), da, db, n: 5 } : { op, a0: rng.int(Math.round(max / 10), max - 1), b0: rng.int(1, max - 1), da, db, n: 5 };
      if (k === 'both' && (dr(R) === 0 || Math.abs(da) === Math.abs(db) && op === '-' && da === db)) continue;
      if (!inRange(R, max) || (!da && !db)) continue;
      if (level === 3 && (R.a0 % 5 || R.b0 % 5)) continue;                      // Stufe 3: glatte Zahlen
      return R;
    }
  }
  const dirOf = d => (d > 0 ? 'up' : d < 0 ? 'down' : 'same');
  const who = k => T(k === 'a' ? 'first' : k === 'b' ? 'second' : 'result');
  const sentence = R => [['a', R.da], ['b', R.db], ['r', dr(R)]].map(([k, d]) => T('rg.s.' + dirOf(d), { who: who(k), n: Math.abs(d) })).join(' ');
  /* ---------- Zahlenketten ---------- */
  const chain = (a, b, n) => { const c = [a, b]; while (c.length < n) c.push(c[c.length - 1] + c[c.length - 2]); return c; };
  /* ---------- Rechenzug ---------- */
  const OPTXT = o => (o.op === '+' ? '+ ' : o.op === '-' ? '− ' : o.op === '*' ? '· ' : ': ') + o.n;
  const apply = (x, o) => (o.op === '+' ? x + o.n : o.op === '-' ? x - o.n : o.op === '*' ? x * o.n : x / o.n);
  const run = (s, ops) => ops.reduce((v, o) => apply(v, o), s);
  /* ---------- Code zum Weitergeben: EP-P-12-5-2-m1 (P/M = Plus/Minus; a0, b0, da, db; m = minus) ---------- */
  const enc = n => (n < 0 ? 'm' + -n : String(n));
  const encode = R => 'EP-' + (R.op === '+' ? 'P' : 'M') + '-' + [R.a0, R.b0, R.da, R.db].map(enc).join('-');
  function decode(code) {
    const m = /^\s*EP-([PM])-(\d{1,4})-(\d{1,4})-(m?\d{1,3})-(m?\d{1,3})\s*$/i.exec(String(code || '')); if (!m) return null;
    const num = s => (/^m/i.test(s) ? -Number(s.slice(1)) : Number(s)), R = { op: /p/i.test(m[1]) ? '+' : '-', a0: +m[2], b0: +m[3], da: num(m[4]), db: num(m[5]), n: 5 };
    return (R.da || R.db) && inRange(R, 1000) ? R : null;
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'd3-mat' }), zone = h('div', { class: 'd3-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, timers: [] };
    ctx.onLeave(() => { for (const t of cur.timers) clearTimeout(t); zone.remove(); });
    return cur;
  }
  /** Karteikarte mit Aufgaben. cell(i, part) kann für 'a' | 'b' | 'r' ein Element liefern (Lücke); tap(i): Zeilen sind Knöpfe */
  function card(R, tasks, cell, tap) {
    const box = h('div', { class: 'd3-card', role: tap ? 'group' : 'list', 'aria-label': T('card') });
    cur.lines = tasks.map((t, i) => {
      const part = k => { const el = cell && cell(i, k); return el ? h('span', { class: 'd3-num is-open' }, el) : h('span', { class: 'd3-num' + (t[k] >= 10000 ? ' is-big' : ''), text: LA.fmt(t[k]) }); };
      const kids = [part('a'), h('span', { class: 'd3-op', text: SIGN[R.op] }), part('b'), h('span', { class: 'd3-op', text: '=' }), part('r')];
      const el = tap ? h('button', { type: 'button', class: 'btn d3-line', 'aria-pressed': 'false', 'aria-label': T('task.n', { i: i + 1 }) + ': ' + text(R, t), onclick: () => tap(i) }, kids) : h('div', { class: 'd3-line', role: 'listitem' }, kids);
      box.append(el); return el;
    });
    return box;
  }
  function cellInput(entry, count, submit, maxLen, targets, labels) {
    const tpl = range(1, count).map(() => ['_']); tpl.maxLen = maxLen;
    const api = LA.inputs.slots(entry, count, rows => submit(rows.map(r => r[0])), null, tpl), box = entry.querySelector('.slots'), slots = [...box.querySelectorAll('.slot')];
    slots.forEach((s, i) => { if (targets[i]) { if (labels && labels[i]) s.setAttribute('aria-label', labels[i]); targets[i].replaceChildren(s); } });
    box.hidden = true;
    const sol = api.solution;
    api.solution = t => sol([Array.isArray(t.solution) ? t.solution : t.data.example]);
    api.mark = k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); };
    return api;
  }
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (onLock) onLock(); } });
  /** Zahl mit „−“ und „+“ einstellen */
  function stepper(label, get, set, step, min, max, signed) {
    const val = h('span', { class: 'd3-sval' }), minus = h('button', { type: 'button', class: 'btn d3-sbtn', 'aria-label': label + ': ' + T('less'), text: '−' }), plus = h('button', { type: 'button', class: 'btn d3-sbtn', 'aria-label': label + ': ' + T('more'), text: '+' });
    const draw = () => { const v = get(); val.textContent = signed && v > 0 ? '+' + v : signed && v < 0 ? '−' + -v : String(v); minus.disabled = v - step < min; plus.disabled = v + step > max; };
    minus.onclick = () => { if (cur && cur.locked) return; set(get() - step); draw(); }; plus.onclick = () => { if (cur && cur.locked) return; set(get() + step); draw(); };
    draw();
    const el = h('div', { class: 'd3-stepper' }, h('span', { class: 'd3-slabel', text: label }), minus, val, plus); el.redraw = draw; return el;
  }

  /* =====================================================================================================
     1  Rechnen und fortsetzen (P4, AB I/II): drei Ergebnisse und die nächste Aufgabe
     ===================================================================================================== */
  const fortsetzen = {
    generate(level, lp, rng) {
      const R = rule(level, lp, rng), t = pack(R), v = { a0: t[0].a, a1: t[1].a, a2: t[2].a, next: text(R, t[3]) };
      return { key: 'fs' + encode(R), prompt: T('fs.p'), data: { R, tasks: t, level, vars: v }, answerType: 'component', solution: [t[0].r, t[1].r, t[2].r, t[3].a, t[3].b, t[3].r],
        hints: [hint(1, 'fs.h1', v, {}), hint(2, 'fs.h2', v, { show: true })], meta: { ab: lp === 'F' ? 'I' : 'II', competence: 'muster' } };
    },
    check(task, ans) {
      const d = task.data, s = task.solution, a = ans.map(x => (x === '' || x == null ? null : Number(x)));
      if (a.every((x, i) => x === s[i])) return res(true);
      if ([0, 1, 2].some(i => a[i] !== s[i])) return res(false, a.slice(0, 3).some(x => x != null) ? 'RECHENFEHLER' : undefined);
      if (a[3] == null || a[4] == null || a[5] == null) return res(false);
      if (a[3] === s[3] && a[4] === s[4]) return res(false, 'RECHENFEHLER');
      return res(false, calc(d.R.op, a[3], a[4]) === a[5] ? 'MUSTER_NICHT_FORTGESETZT' : undefined);
    },
    brief: (ans, task) => 'Ergebnisse ' + ans.slice(0, 3).map(x => (x === '' || x == null ? '–' : x)).join(', ') + '; nächste Aufgabe ' + (ans[3] || '–') + ' ' + SIGN[task.data.R.op] + ' ' + (ans[4] || '–') + ' = ' + (ans[5] || '–'),
    solve: task => task.solution.slice(),
    label: task => 'Fortsetzen: ' + task.data.tasks.slice(0, 3).map(t => t.a + ' ' + SIGN[task.data.R.op] + ' ' + t.b).join(' · '),
    praise: task => T('fs.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.targets = range(0, 5).map(() => h('span', { class: 'd3-slot' }));
      cur.wrap.append(card(d.R, d.tasks.slice(0, 4), (i, k) => (i < 3 ? (k === 'r' ? cur.targets[i] : null) : cur.targets[3 + ['a', 'b', 'r'].indexOf(k)])));
    },
    input: (entry, task, submit) => cellInput(entry, 6, submit, maxLenOf(task.data.level), cur.targets),
    resultText: resultText('fortsetzen')
  };

  /* =====================================================================================================
     2  Regel beschreiben (AB II): Lückensatz aus Bausteinen – stimmt immer mit der Regel des Päckchens überein
     ===================================================================================================== */
  const regel = {
    generate(level, lp, rng) {
      const R = rule(level, lp, rng), t = pack(R), sol = { a: [dirOf(R.da), Math.abs(R.da)], b: [dirOf(R.db), Math.abs(R.db)], r: [dirOf(dr(R)), Math.abs(dr(R))] };
      // Bausteine für die Beträge: die echten Schritte und Ablenker
      const need = [...new Set([Math.abs(R.da), Math.abs(R.db), Math.abs(dr(R))].filter(Boolean))], extra = [...new Set([Math.abs(R.da) + Math.abs(R.db)].concat(steps(level), level === 1 ? [3, 4] : []))].filter(x => x && !need.includes(x));
      const amounts = need.concat(extra.slice(0, Math.max(0, 5 - need.length))).sort((x, y) => x - y);
      const v = { a0: t[0].a, a1: t[1].a, b0: t[0].b, b1: t[1].b, sentence: sentence(R) };
      return { key: 'rg' + encode(R), prompt: T('rg.p'), data: { R, tasks: t, amounts, level, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'rg.h1', v, {}), hint(2, 'rg.h2', v, { show: true })], meta: { ab: 'II', competence: 'regel' } };
    },
    check(task, ans) {
      const s = task.solution, okRow = k => ans && ans[k] && ans[k][0] === s[k][0] && (s[k][0] === 'same' || ans[k][1] === s[k][1]);
      if (['a', 'b', 'r'].every(okRow)) return res(true);
      if (!ans) return res(false);
      const amt = k => ans[k] && ((s[k][0] === 'same' && ans[k][0] === 'same') || (ans[k][0] !== 'same' && s[k][0] !== 'same' && ans[k][1] === s[k][1]));
      if (['a', 'b', 'r'].every(amt)) return res(false, 'REGEL_RICHTUNG');
      return res(false, okRow('a') && okRow('b') ? 'REGEL_ERGEBNIS' : undefined);
    },
    brief: ans => (ans ? ['a', 'b', 'r'].map(k => who(k) + ': ' + (ans[k] && ans[k][0] ? T('dir.' + ans[k][0]) + (ans[k][0] !== 'same' && ans[k][1] ? ' ' + T('by') + ' ' + ans[k][1] : '') : '–')).join('; ') : '–'),
    solve: task => JSON.parse(JSON.stringify(task.solution)),
    label: task => 'Regel beschreiben: ' + task.data.tasks.slice(0, 3).map(t => text(task.data.R, t)).join(' · '),
    praise: task => T('rg.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.ans = { a: [null, null], b: [null, null], r: [null, null] };
      const rows = h('div', { class: 'd3-rules' });
      cur.drawR = () => rows.replaceChildren(...['a', 'b', 'r'].map(k => h('div', { class: 'd3-rule', role: 'group', 'aria-label': who(k) },
        h('span', { class: 'd3-who', text: who(k) }),
        h('div', { class: 'd3-dirs' }, ['up', 'down', 'same'].map(dir => h('button', { type: 'button', class: 'btn d3-dir' + (cur.ans[k][0] === dir ? ' is-sel' : ''), 'aria-pressed': String(cur.ans[k][0] === dir), text: T('dirs.' + dir), 'aria-label': T('dir.' + dir), disabled: !!cur.locked, onclick: () => { cur.ans[k][0] = dir; if (dir === 'same') cur.ans[k][1] = null; cur.drawR(); } }))),
        cur.ans[k][0] && cur.ans[k][0] !== 'same' ? h('div', { class: 'd3-amts', role: 'group', 'aria-label': T('rg.amount', { who: who(k) }) }, h('span', { class: 'd3-by', text: T('by') }), d.amounts.map(n => h('button', { type: 'button', class: 'btn d3-amt' + (cur.ans[k][1] === n ? ' is-sel' : ''), 'aria-pressed': String(cur.ans[k][1] === n), text: String(n), disabled: !!cur.locked, onclick: () => { cur.ans[k][1] = n; cur.drawR(); } }))) : null)));
      cur.wrap.classList.add('d3-wide'); cur.wrap.append(card(d.R, d.tasks), rows); cur.drawR();
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => JSON.parse(JSON.stringify(cur.ans)), () => cur.drawR()),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.ans = JSON.parse(JSON.stringify(task.solution)); cur.locked = true; cur.drawR(); } },
    resultText: resultText('regel')
  };

  /* =====================================================================================================
     3  Störenfried finden (AB II): eine Aufgabe passt nicht ins Muster (sie ist richtig gerechnet)
     ===================================================================================================== */
  const stoerer = {
    generate(level, lp, rng) {
      for (;;) {
        const R = rule(level, lp, rng), good = pack(R), j = rng.int(2, 4), part = rng.pick(['a', 'b']), shift = rng.pick(steps(level)) * rng.pick([1, -1]), t = good.map(x => Object.assign({}, x));
        t[j][part] += shift; t[j].r = calc(R.op, t[j].a, t[j].b);
        if (t[j].a < 0 || t[j].b < 0 || t[j].r < 0 || Math.max(t[j].a, t[j].b, t[j].r) > ZR[level]) continue;
        // nur eine Aufgabe darf auffallen: Ohne sie ergeben die übrigen vier wieder genau die Regel
        const v = { i: j + 1, want: text(R, good[j]) };
        return { key: 'sf' + encode(R) + ':' + j + part + enc(shift), prompt: T('sf.p'), data: { R, tasks: t, good, j, level, vars: v }, answerType: 'component', solution: j, hints: [hint(1, 'sf.h1', v, {}), hint(2, 'sf.h2', v, { show: true })], meta: { ab: 'II', competence: 'muster' } };
      }
    },
    check: (task, ans) => res(ans === task.solution),
    brief: ans => (ans == null ? 'nichts angetippt' : T('task.n', { i: ans + 1 })),
    solve: task => task.solution,
    label: task => 'Störenfried: ' + task.data.tasks.map(t => text(task.data.R, t)).join(' · '),
    praise: task => T('sf.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx); cur.pick = null;
      cur.mark = () => cur.lines.forEach((el, i) => { el.classList.toggle('is-sel', i === cur.pick); el.setAttribute('aria-pressed', String(i === cur.pick)); });
      cur.wrap.append(card(d.R, d.tasks, null, i => { if (cur.locked) return; cur.pick = i; cur.mark(); }));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.pick),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.locked = true; cur.pick = task.solution; cur.mark(); } },
    resultText: resultText('stoerer')
  };

  /* =====================================================================================================
     4  Was passiert, wenn …? (AB II): Wirkung einer Veränderung vorhersagen
     ===================================================================================================== */
  const wenn = {
    generate(level, lp, rng) {
      const max = ZR[level], st = steps(level);
      if (level >= 2 && lp !== 'F' && rng.chance(0.3)) {                                 // Zahlenkette: Startzahl + 1
        const n = rng.pick([4, 5]), which = rng.pick([1, 2]), a = rng.int(1, 9), b = rng.int(1, 9), c0 = chain(a, b, n), c1 = chain(a + (which === 1 ? 1 : 0), b + (which === 2 ? 1 : 0), n), s = c1[n - 1] - c0[n - 1];
        const v = { which: T('we.which.' + which), chain: c1.join(', '), s };
        return { key: 'wek' + n + which + a + '.' + b, prompt: T('we.p.kette', v), data: { kind: 'kette', n, which, a, b, c0, c1, vars: v }, answerType: 'number', solution: s, maxLen: 1, hints: [hint(1, 'we.h1.kette', v, {}), hint(2, 'we.h2.kette', v, { show: true })], meta: { ab: 'II', competence: 'regel' } };
      }
      for (;;) {
        const op = rng.pick(['+', '-']), a = rng.int(Math.round(max / 5), max - 1), b = rng.int(Math.round(max / 20) + 1, Math.round(max / 2)), how = rng.pick(lp === 'F' ? ['first', 'second'] : ['both', 'both', 'first', 'second']);
        const x = how === 'second' ? 0 : rng.pick(st) * rng.pick([1, -1]), y = how === 'first' ? 0 : how === 'both' && rng.chance(0.5) ? (op === '+' ? -x : x) : rng.pick(st) * rng.pick([1, -1]);
        const a2 = a + x, b2 = b + y, r = calc(op, a, b), r2 = calc(op, a2, b2), d = r2 - r;
        if (Math.min(a2, b2, r, r2) < 0 || Math.max(a, b, r, a2, b2, r2) > max || r < 0) continue;
        const word = n => T(n > 0 ? 'we.groesser' : 'we.kleiner'), change = T('we.c.' + how, { x: Math.abs(x), dx: word(x), y: Math.abs(y), dy: word(y) });
        const label = n => (n === 0 ? T('we.a.same') : T(n > 0 ? 'we.a.up' : 'we.a.down', { n: Math.abs(n) }));
        // Ablenker: Änderungen falsch verrechnet (zusammengezählt statt ausgeglichen, Richtung vertauscht)
        const opts = [...new Set([d, -d, Math.abs(x) + Math.abs(y), -(Math.abs(x) + Math.abs(y)), 0, Math.abs(x) - Math.abs(y)])].filter(n => n === d || n !== d);
        const wrongs = rng.shuffle(opts.filter(n => n !== d)).slice(0, 2); if (wrongs.length < 2) continue;
        const order = rng.shuffle([d].concat(wrongs)), v = { change, old: a + ' ' + SIGN[op] + ' ' + b + ' = ' + r, new: a2 + ' ' + SIGN[op] + ' ' + b2 + ' = ' + r2, answer: label(d) };
        return { key: 'wep' + op + a + '.' + b + ':' + x + ':' + y, prompt: T('we.p.pack', v), data: { kind: 'pack', op, a, b, x, y, r, r2, d, vars: v }, answerType: 'choice', solution: String(d), choices: order.map(n => ({ value: String(n), label: label(n) })), hints: [hint(1, 'we.h1', v, {}), hint(2, 'we.h2', v, { show: true })], meta: { ab: 'II', competence: 'regel' } };
      }
    },
    check: (task, ans) => res(task.data.kind === 'kette' ? Number(ans) === task.solution : ans === task.solution),
    solve: task => task.solution,
    label: task => { const d = task.data; return d.kind === 'kette' ? 'Zahlenkette ' + d.c0.join(', ') + ': ' + d.which + '. Startzahl +1' : d.vars.old + ' → ' + d.vars.new; },
    praise: task => T(task.data.kind === 'kette' ? 'we.ok.kette' : 'we.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.after = h('div', { class: 'd3-after', hidden: true });
      if (d.kind === 'kette') { cur.wrap.append(beads(d.c0), cur.after); cur.reveal = () => { cur.after.replaceChildren(beads(d.c1, d.c0)); cur.after.hidden = false; }; }
      else { cur.wrap.append(h('div', { class: 'd3-term', text: d.vars.old }), cur.after); cur.reveal = () => { cur.after.replaceChildren(h('div', { class: 'd3-term is-new', text: d.vars.new })); cur.after.hidden = false; }; }
      LA.app.revealed = false; const rv = cur.reveal; cur.reveal = () => { rv(); LA.app.revealed = true; };
    },
    applyHint(hi) { if ((hi.action || {}).show) cur.reveal(); },
    afterOk() { cur.reveal(); },
    resultText: resultText('wenn')
  };

  /* =====================================================================================================
     5  Päckchen erfinden (AB III): Regel so einstellen, dass das Ergebnis das Gewünschte tut
     ===================================================================================================== */
  function editor(R, level, onChange) {
    const max = ZR[level], st = level === 3 ? 10 : 1, lim = level === 3 ? 100 : level === 2 ? 10 : 3, box = h('div', { class: 'd3-editor' }), list = h('div', { class: 'd3-edcard' });
    const upd = () => { const fake = cur; const keep = cur.lines; list.replaceChildren(card(R, pack(R))); cur.lines = keep; list.classList.toggle('is-out', !inRange(R, max)); if (onChange) onChange(R); void fake; };
    const s = [stepper(T('er.a0'), () => R.a0, v => { R.a0 = v; upd(); }, st, 0, max), stepper(T('er.b0'), () => R.b0, v => { R.b0 = v; upd(); }, st, 0, max), stepper(T('er.da'), () => R.da, v => { R.da = v; upd(); }, st, -lim, lim, true), stepper(T('er.db'), () => R.db, v => { R.db = v; upd(); }, st, -lim, lim, true)];
    box.append(h('div', { class: 'd3-steppers' }, s), list); box.redraw = () => { s.forEach(x => x.redraw()); upd(); }; upd();
    return box;
  }
  const erfinden = {
    generate(level, lp, rng) {
      const op = rng.pick(['+', '-']), st = steps(level), max = ZR[level];
      // Wunsch und Beispiel-Lösung zusammen suchen (nicht jeder Wunsch geht in jedem Zahlenraum auf)
      let ex, want; for (;;) { want = rng.pick([0, 0, 1, -1]) * rng.pick(st); const da = rng.pick(st) * rng.pick([1, -1]), db = op === '+' ? want - da : da - want; ex = { op, a0: rng.int(Math.round(max / 4), Math.round(max / 2)), b0: rng.int(Math.round(max / 10), Math.round(max / 4)), da, db, n: 5 }; if (inRange(ex, max) && (level !== 3 || (ex.a0 % 10 === 0 && ex.b0 % 10 === 0)) && Math.abs(db) <= (level === 3 ? 100 : 10)) break; }
      const start = { op, a0: ex.a0, b0: ex.b0, da: 0, db: 0, n: 5 }, v = { n: Math.abs(want), max };
      return { key: 'er' + op + want + ':' + ex.a0 + '.' + ex.b0, prompt: T(want === 0 ? 'er.p.same' : want > 0 ? 'er.p.up' : 'er.p.down', v), data: { op, want, start, example: ex, level, vars: v }, answerType: 'component', solution: ex,
        hints: [hint(1, op === '+' ? 'er.h1.plus' : 'er.h1.minus', v, {}), hint(2, 'er.h2', v, { show: true })], meta: { ab: 'III', competence: 'regel' } };
    },
    check(task, ans) { const d = task.data, R = Object.assign({}, ans, { op: d.op, n: 5 }); return (R.da || R.db) && dr(R) === d.want && inRange(R, ZR[d.level]) ? { ok: true, praise: T('er.ok', { sentence: sentence(R) }) } : res(false); },
    brief: (ans, task) => { const R = Object.assign({}, ans, { op: task.data.op, n: 5 }); return pack(R).slice(0, 3).map(t => text(R, t)).join(' · ') + ' …'; },
    solve: task => Object.assign({}, task.solution),
    label: task => 'Päckchen erfinden (' + (task.data.op === '+' ? 'plus' : 'minus') + '): Ergebnis ' + (task.data.want === 0 ? 'bleibt gleich' : (task.data.want > 0 ? '+' : '−') + Math.abs(task.data.want)),
    praise: task => T('er.ok', { sentence: sentence(task.data.example) }),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.R = Object.assign({}, d.start); cur.wrap.classList.add('d3-wide');
      cur.ed = editor(cur.R, d.level, R => { LA.app.editor = Object.assign({}, R); }); cur.wrap.append(cur.ed, h('p', { class: 'd3-note', text: T('er.range', d.vars) }));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => Object.assign({}, cur.R)),
    applyHint(hi, task) { if ((hi.action || {}).show) { Object.assign(cur.R, task.data.example); cur.ed.redraw(); cur.locked = true; cur.ed.redraw(); } },
    resultText: resultText('erfinden')
  };

  /* =====================================================================================================
     6  Zahlenkette mit Zielzahl (AB II/III) · 7  Rechenzug rückwärts (AB II)
     ===================================================================================================== */
  /** Perlenschnur. old: frühere Werte (geänderte Perlen werden hervorgehoben); cell(i): Element für eine Lücke */
  function beads(vals, old, cell) {
    return h('div', { class: 'd3-beads', role: 'list', 'aria-label': 'Zahlenkette' }, vals.map((v, i) => { const el = cell && cell(i); return h('span', { class: 'd3-bead' + (i === vals.length - 1 ? ' is-goal' : '') + (old && old[i] !== v ? ' is-new' : '') + (el ? ' is-open' : ''), role: 'listitem' }, el || String(v == null ? '?' : v)); }));
  }
  const kette = {
    generate(level, lp, rng) {
      const n = level === 1 ? 4 : lp === 'F' ? 4 : 5;
      for (;;) {
        const a = rng.int(1, level === 1 ? 6 : 20), b = rng.int(1, level === 1 ? 6 : 20), c = chain(a, b, n), z = c[n - 1];
        if (z > ZR[level]) continue;
        const v = { z, chain: c.join(', ') };
        return { key: 'ke' + n + ':' + z, prompt: T('ke.p', v), data: { n, z, example: [a, b], level, vars: v }, answerType: 'component', solution: null, hints: [hint(1, 'ke.h1', v, {}), hint(2, 'ke.h2', v, { show: true })], meta: { ab: n === 5 ? 'III' : 'II', competence: 'ketten' } };
      }
    },
    check(task, ans) { const d = task.data, a = ans[0] === '' || ans[0] == null ? null : Number(ans[0]), b = ans[1] === '' || ans[1] == null ? null : Number(ans[1]); if (a == null || b == null) return res(false); const c = chain(a, b, d.n); return c[d.n - 1] === d.z ? { ok: true, praise: T('ke.ok', { chain: c.join(', ') }) } : res(false, 'KETTE_ZIEL'); },
    brief: (ans, task) => { const a = Number(ans[0]), b = Number(ans[1]); return ans[0] === '' || ans[1] === '' || ans[0] == null || ans[1] == null ? 'Startzahlen fehlen' : 'Kette ' + chain(a, b, task.data.n).join(', '); },
    solve: task => task.data.example.slice(),
    label: task => 'Zahlenkette mit ' + task.data.n + ' Zahlen, Zielzahl ' + task.data.z,
    praise: task => T('ke.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.targets = [h('span', { class: 'd3-slot' }), h('span', { class: 'd3-slot' })];
      const host = h('div', { class: 'd3-chainhost' }), mine = h('p', { class: 'd3-note', 'aria-live': 'polite' });
      host.append(beads(range(0, d.n - 1).map(i => (i === d.n - 1 ? d.z : null)), null, i => (i < 2 ? cur.targets[i] : null)));
      cur.wrap.append(host, mine);
      cur.showMine = (a, b) => { mine.textContent = a == null || b == null ? '' : chain(a, b, d.n).join(', '); LA.app.mine = mine.textContent; };
    },
    // die eigene Kette wird nach jeder Antwort ausgerechnet gezeigt
    input: (entry, task, submit) => cellInput(entry, 2, a => { if (a[0] !== '' && a[1] !== '' && a[0] != null && a[1] != null) cur.showMine(Number(a[0]), Number(a[1])); submit(a); }, 2, cur.targets, [T('start') + ' 1', T('start') + ' 2']),
    resultText: resultText('kette')
  };
  const zug = {
    generate(level, lp, rng) {
      const max = ZR[level], st = level === 1 ? range(1, 9) : level === 2 ? range(2, 30) : [10, 20, 30, 50, 100, 200, 250], k = lp === 'F' ? 2 : rng.int(2, 3);
      for (;;) {
        const s = rng.int(Math.round(max / 10), Math.round(max * 0.8)), ops = range(1, k).map(() => (lp === 'Fuchs' && level >= 2 && rng.chance(0.25) ? { op: '*', n: 2 } : { op: rng.pick(['+', '-']), n: rng.pick(st) }));
        let x = s, okk = true; const way = [s]; for (const o of ops) { x = apply(x, o); way.push(x); if (x < 0 || x > max) okk = false; }
        if (!okk || level === 3 && s % 10) continue;
        const fwdWrong = run(x, ops); if (fwdWrong === s) continue;
        const inv = o => ({ op: o.op === '+' ? '-' : o.op === '-' ? '+' : '/', n: o.n }), back = ops.slice().reverse().map((o, i) => way[k - i] + ' ' + OPTXT(inv(o)) + ' = ' + way[k - i - 1]).join(', '), fwd = ops.map((o, i) => way[i] + ' ' + OPTXT(o) + ' = ' + way[i + 1]).join(', ');
        const v = { z: x, s, back, fwd };
        return { key: 'zu' + s + ops.map(o => o.op + o.n).join(''), prompt: T('zu.p', v), data: { s, ops, z: x, wrong: fwdWrong, level, vars: v }, answerType: 'number', solution: s, maxLen: maxLenOf(level), hints: [hint(1, 'zu.h1', v, {}), hint(2, 'zu.h2', v, {})], meta: { ab: 'II', competence: 'ketten' } };
      }
    },
    check(task, ans) { const a = Number(ans); return a === task.solution ? res(true) : res(false, a === task.data.wrong ? 'ZUG_VORWAERTS' : undefined); },
    solve: task => task.solution,
    label: task => 'Rechenzug: ? ' + task.data.ops.map(OPTXT).join(' ') + ' = ' + task.data.z,
    praise: task => T('zu.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.wrap.append(h('div', { class: 'd3-train', role: 'img', 'aria-label': 'Rechenzug: Start unbekannt, ' + d.ops.map(OPTXT).join(', ') + ', Ziel ' + d.z },
        h('span', { class: 'd3-loco' }, h('span', { class: 'd3-lab', text: T('start') }), h('span', { class: 'd3-big', text: '?' })), d.ops.map(o => h('span', { class: 'd3-wagon', text: OPTXT(o) })), h('span', { class: 'd3-station' }, h('span', { class: 'd3-lab', text: T('goal') }), h('span', { class: 'd3-big', text: String(d.z) }))));
    },
    resultText: resultText('zug')
  };

  /* =====================================================================================================
     8  Muster-Raten (zu zweit): Kind 1 baut ein Päckchen (Editor), Kind 2 sieht zwei Aufgaben und setzt fort; Code zum Weitergeben
     ===================================================================================================== */
  function raten(box, ctx) {
    box.classList.add('d3-free');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), mid = h('div', { class: 'd3-rmid' }), go = h('button', { type: 'button', class: 'btn btn-primary d3-go' }), codeOut = h('p', { class: 'd3-code' });
    const codeIn = h('input', { type: 'text', class: 'd3-codein', 'aria-label': T('ra.codein'), placeholder: 'EP-P-12-5-2-m1', autocomplete: 'off', spellcheck: 'false' }), loadBtn = h('button', { type: 'button', class: 'btn d3-load', text: T('ra.load') }), entry = h('div', { class: 'd3-entry' });
    box.append(h('div', { class: 'd3-left' }, say, mid, h('div', { class: 'd3-btns' }, go), codeOut, h('div', { class: 'd3-coderow' }, codeIn, loadBtn)), entry);
    let R, phase, guess, active;
    const np = new LA.Numpad(entry, { maxLen: 3, onChange: t => { if (phase !== 'guess' || !active) return; guess[active] = t === '' ? null : Number(t); draw(); } });
    np.el.classList.add('np-nodisplay'); np.submit = () => go.click();
    const pub = () => { LA.app.raten = { phase, R: Object.assign({}, R), guess: Object.assign({}, guess), code: codeOut.dataset.code || '' }; };
    const draw = () => {
      cur = cur || { lines: [] };
      if (phase === 'edit') { const opBtn = op => h('button', { type: 'button', class: 'btn d3-opbtn' + (R.op === op ? ' is-sel' : ''), 'aria-pressed': String(R.op === op), text: T(op === '+' ? 'ra.plus' : 'ra.minus'), onclick: () => { R.op = op; draw(); } }); mid.replaceChildren(h('div', { class: 'd3-ops', role: 'group' }, opBtn('+'), opBtn('-')), editor(R, 2, () => pub())); }
      else {
        const t = pack(R), shown = phase === 'done' ? t : t.slice(0, 3);
        mid.replaceChildren(card(R, shown, (i, k) => (phase === 'guess' && i === 2 ? h('button', { type: 'button', class: 'btn d3-gcell' + (active === k ? ' is-active' : ''), 'aria-pressed': String(active === k), 'aria-label': T('task.n', { i: 3 }) + ', ' + who(k), text: guess[k] == null ? '' : String(guess[k]), onclick: () => { active = k; np.text = guess[k] == null ? '' : String(guess[k]); np.stale = !!np.text; np.render(); draw(); } }) : null)));
      }
      go.textContent = T(phase === 'edit' ? 'ra.give' : phase === 'guess' ? 'ra.check' : 'ra.new'); entry.hidden = phase !== 'guess';
      pub();
    };
    const give = rule2 => { R = Object.assign({}, rule2, { n: 5 }); phase = 'guess'; guess = { a: null, b: null, r: null }; active = 'a'; say.textContent = T('ra.guess'); const code = encode(R); codeOut.textContent = T('ra.code') + ' ' + code; codeOut.dataset.code = code; np.clear(); draw(); };
    const reset = () => { R = { op: '+', a0: 20, b0: 10, da: 0, db: 0, n: 5 }; phase = 'edit'; guess = {}; say.textContent = T('ra.p'); codeOut.textContent = ''; codeOut.dataset.code = ''; draw(); };
    go.onclick = () => {
      if (phase === 'edit') { if ((!R.da && !R.db) || !inRange(R, 100)) { say.textContent = T('er.range', { max: 100 }); return; } give(R); }
      else if (phase === 'guess') { const t = pack(R)[2]; if (guess.a === t.a && guess.b === t.b && guess.r === t.r) { phase = 'done'; say.textContent = T('ra.good'); LA.feedback.tone(); draw(); } else say.textContent = T('ra.bad'); }
      else reset();
    };
    loadBtn.onclick = () => { const v = decode(codeIn.value); if (!v) { say.textContent = T('ra.badcode'); return; } codeIn.value = ''; give(v); };
    reset();
  }

  /* =====================================================================================================
     9  Muster-Fuchs (AB III)
     ===================================================================================================== */
  const FO = ['finde', 'anzahl', 'warum', 'max', 'schritt'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'finde') {
        const z = rng.pick([20, 30, 40, 50, 60, 100]), n = rng.int(2, 4), good = rng.shuffle(range(1, Math.floor(z / 2) - 1)).slice(0, n).map(b => [z - 2 * b, b]), bad = [];
        while (bad.length < 6 - n) { const b = rng.int(1, Math.floor(z / 2) - 1), a = z - 2 * b + rng.pick([-2, -1, 1, 2, b, -b]); if (a >= 0 && a + 2 * b !== z && !bad.some(q => q[0] === a && q[1] === b) && !good.some(q => q[0] === a && q[1] === b)) bad.push([a, b]); }
        const cards = rng.shuffle(good.concat(bad)), sol = cards.map((c, i) => (c[0] + 2 * c[1] === z ? i : -1)).filter(i => i >= 0), v = { z, list: sol.map(i => cards[i].join(' und ')).join(' · ') };
        return { key: 'finde' + z + ':' + cards.map(c => c.join('.')).join(','), kind, prompt: T('fo.finde.p', v), data: { z, cards, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.finde.h1', v, {}), hint(2, 'fo.finde.h2', v, { show: true })], meta };
      }
      if (kind === 'anzahl') { const z = rng.int(8, 40), max = Math.floor(z / 2), v = { z, max, s: max + 1 }; return { key: 'anzahl' + z, kind, prompt: T('fo.anzahl.p', v), data: { z, vars: v }, answerType: 'number', solution: max + 1, maxLen: 2, hints: [hint(1, 'fo.anzahl.h1', v, {}), hint(2, 'fo.anzahl.h2', v, {})], meta }; }
      if (kind === 'warum') {
        const op = rng.pick(['+', '-']), n = rng.pick([1, 2, 5, 10]), a = rng.int(20, 60), b = rng.int(12, 19 + (op === '+' ? 20 : 0)), a2 = a + n, b2 = op === '+' ? b - n : b + n, tp = op === '+' ? 'plus' : 'minus';
        const v = { t1: a + ' ' + SIGN[op] + ' ' + b, t2: a2 + ' ' + SIGN[op] + ' ' + b2, n }, order = rng.shuffle(['a', 'b', 'c']);
        return { key: 'warum' + op + a + '.' + b + '.' + n + order[0], kind, prompt: T('fo.warum.p.' + tp, v), data: { op, a, b, a2, b2, vars: v }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T(o === 'c' ? 'fo.warum.c' : 'fo.warum.' + tp + '.' + o) })), hints: [hint(1, 'fo.warum.h1', v, {}), hint(2, 'fo.warum.h2.' + tp, v, {})], meta };
      }
      if (kind === 'max') { let z, bmax, a; do { z = rng.int(20, 100); bmax = -1; for (let b = Math.floor(z / 3); b >= 0; b--) if ((z - 3 * b) % 2 === 0) { bmax = b; a = (z - 3 * b) / 2; break; } } while (bmax < 2); const v = { z, s: bmax, a, chain: chain(a, bmax, 5).join(', ') }; return { key: 'max' + z, kind, prompt: T('fo.max.p', v), data: { z, a, vars: v }, answerType: 'number', solution: bmax, maxLen: 2, hints: [hint(1, 'fo.max.h1', v, {}), hint(2, 'fo.max.h2', v, {})], meta }; }
      let x, y; do { x = rng.pick([1, 2, 3, 5, 10]) * rng.pick([1, -1]); y = rng.pick([1, 2, 3, 5, 10]) * rng.pick([1, -1]); } while (x + y === 0);
      const R = { op: '+', a0: 40, b0: 30, da: x, db: y, n: 2 }, t = pack(R), word = n => T(n > 0 ? 'we.groesser' : 'we.kleiner'), v = { x: Math.abs(x), dx: word(x), y: Math.abs(y), dy: word(y), s: Math.abs(x + y), t1: text(R, t[0]), t2: text(R, t[1]) };
      return { key: 'schritt' + x + ':' + y, kind: 'schritt', prompt: T('fo.schritt.p', v), data: { x, y, vars: v }, answerType: 'number', solution: Math.abs(x + y), maxLen: 2, hints: [hint(1, 'fo.schritt.h1', v, {}), hint(2, 'fo.schritt.h2', v, {})], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'warum') return res(ans === 'a');
      if (k === 'finde') return res(ans.length === task.solution.length && ans.every((x, i) => x === task.solution[i]));
      return res(Number(ans) === task.solution);
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => task.data.cards[i].join(' und ')).join(' · ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { finde: 'Finde alle Startzahlen zur Zielzahl ' + d.z, anzahl: 'Anzahl der Startpaare zur Zielzahl ' + d.z, warum: 'Begründe: gleiches Ergebnis bei ' + (d.vars || {}).t1 + ' und ' + (d.vars || {}).t2, max: 'Größte zweite Startzahl, 5 Zahlen, Ziel ' + d.z, schritt: 'Schritt des Ergebnisses: erste Zahl ' + d.x + ', zweite ' + d.y }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'finde') {
        cur.sel = [];
        const btns = d.cards.map((c, i) => h('button', { type: 'button', class: 'btn d3-pair', 'aria-pressed': 'false', text: c.join(' · '), 'aria-label': c.join(' und '), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }));
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(beads([null, null, null, d.z]), h('div', { class: 'd3-pairs', role: 'group' }, btns));
      } else if (k === 'anzahl' || k === 'max') cur.wrap.append(beads(range(0, k === 'max' ? 4 : 3).map(i => (i === (k === 'max' ? 4 : 3) ? d.z : null))));
      else if (k === 'warum') cur.wrap.append(h('div', { class: 'd3-term', text: d.vars.t1 }), h('div', { class: 'd3-term', text: d.vars.t2 }));
      else cur.wrap.append(h('div', { class: 'd3-term', text: '? + ? = ?' }));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     Erweiterung 1.1 (W-D3): Summen aufeinanderfolgender Zahlen und Gauß-Summen (Fuchs; Verbindung zu D6)
     ===================================================================================================== */
  const SK = ['zwei', 'drei', 'gauss'];
  const summen = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(SK), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'zwei') {
        // Summe zweier aufeinanderfolgender Zahlen n + (n + 1) = 2n + 1: genau die ungeraden Zahlen ab 3
        const odd = 2 * rng.int(1, 24) + 1, evens = rng.shuffle(range(2, 25).map(x => 2 * x)).slice(0, 2), opts = rng.shuffle([odd, ...evens]), v = { z: odd, n: (odd - 1) / 2, n1: (odd + 1) / 2 };
        return { key: 'zwei' + opts.join('.'), kind, prompt: T('su.zwei.p'), data: { vars: v }, answerType: 'choice', solution: String(odd), choices: opts.map(o => ({ value: String(o), label: String(o) })), hints: [hint(1, 'su.zwei.h1', v, {}), hint(2, 'su.zwei.h2', v, {})], meta };
      }
      if (kind === 'drei') {
        // n + (n + 1) + (n + 2) = 3n + 3: Vielfache von 3 (ab 6); gesucht die erste Zahl
        const z = 3 * rng.int(2, 16), n = z / 3 - 1, v = { z, n, n1: n + 1, n2: n + 2 };
        return { key: 'drei' + z, kind, prompt: T('su.drei.p', v), data: { z, vars: v }, answerType: 'number', solution: n, maxLen: 2, hints: [hint(1, 'su.drei.h1', v, {}), hint(2, 'su.drei.h2', v, {})], meta };
      }
      const n = rng.int(10, 20), s = n * (n + 1) / 2, v = { n, s, d: n + 1, h: n / 2 };
      return { key: 'gauss' + n, kind, prompt: T('su.gauss.p', v), data: { n, vars: v }, answerType: 'number', solution: s, maxLen: 3, hints: [hint(1, 'su.gauss.h1', v, {}), hint(2, 'su.gauss.h2', v, {})], meta };
    },
    check: (task, ans) => res(task.answerType === 'choice' ? ans === task.solution : Number(ans) === task.solution),
    solve: task => task.solution,
    label: task => 'Summen: ' + task.kind,
    praise: task => T('su.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => summen.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      mount(stage, ctx);
      if (task.kind === 'gauss') {
        // Plättchentreppe 1 … n, verdoppelt zum Rechteck n · (n + 1)
        const n = task.data.n, st = h('div', { class: 'd3-stairs', role: 'img', 'aria-label': T('su.treppe', task.data.vars) });
        for (let i = 1; i <= Math.min(n, 12); i++) st.append(h('div', { class: 'd3-stair' }, Array.from({ length: i }, () => h('i', { class: 'd3-chip' }))));
        cur.wrap.append(st);
      } else cur.wrap.append(h('div', { class: 'd3-term', text: task.kind === 'drei' ? '__ + __ + __ = ' + task.data.z : 'n + (n + 1)' }));
    },
    resultText: resultText('summen')
  };

  LA.app = { modes: { fortsetzen, regel, stoerer, wenn, erfinden, kette, zug, raten: { free: raten }, forscher, summen }, rule, pack, dr, inRange, sentence, chain, run, apply, encode, decode, steps, calc };
})(typeof globalThis !== 'undefined' ? globalThis : this);
