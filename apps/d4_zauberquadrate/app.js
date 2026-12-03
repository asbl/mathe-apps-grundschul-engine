/* D4 Zauberquadrate und Ziffernkarten – App-Karte D4 in LERNAPPS.md.
   Ein Quadrat ist eine Liste von 9 Zahlen (Zeile für Zeile). Geprüft wird die Eigenschaft (alle 8 Summen gleich), nie eine hinterlegte Lösung.
   Übungsformen: fuellen · legen · wenn · groesste · ziel · duell (zu zweit) · tausch (zu zweit, Editor mit Code) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

  /* ---------- Zauberquadrate ---------- */
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const sums = q => LINES.map(l => (l.some(i => q[i] == null) ? null : l.reduce((s, i) => s + q[i], 0)));
  /** Zauberquadrat? Alle Felder belegt und alle acht Summen gleich. */
  const isMagic = q => q.length === 9 && q.every(x => Number.isInteger(x)) && sums(q).every((s, _, a) => s === a[0]);
  /** allgemeines 3×3-Zauberquadrat aus Mitte c und zwei Schritten a, b */
  const square = (c, a, b) => [c - b, c + a + b, c - a, c - a + b, c, c + a - b, c + a, c - a - b, c + b];
  /** Lücken Schritt für Schritt füllen: immer eine Linie mit genau einer Lücke (Zauberzahl s bekannt oder aus einer vollen Linie). Liefert das volle Quadrat oder null. */
  function deduce(q, s) {
    const v = q.slice(); let sum = s;
    if (sum == null) { const full = sums(v).find(x => x != null); if (full == null) return null; sum = full; }
    for (let again = true; again;) { again = false; for (const l of LINES) { const gaps = l.filter(i => v[i] == null); if (gaps.length === 1) { v[gaps[0]] = sum - l.reduce((t, i) => t + (v[i] == null ? 0 : v[i]), 0); again = true; } } }
    return v.every(x => x != null) && isMagic(v) ? v : null;
  }
  /** Für den Editor: Legen die eingetragenen Zahlen genau ein Zauberquadrat fest? { vals } · { many:true } · null (Widerspruch).
      Jedes Zauberquadrat hat die Form square(c, a, b); gesucht sind c, a, b aus linearen Gleichungen. */
  const COEF = [[1, 0, -1], [1, 1, 1], [1, -1, 0], [1, -1, 1], [1, 0, 0], [1, 1, -1], [1, 1, 0], [1, -1, -1], [1, 0, 1]];
  function solve(given) {
    const rows = []; given.forEach((x, i) => { if (x != null) rows.push(COEF[i].concat([x])); });
    let rank = 0; const m = rows.map(r => r.slice());
    for (let col = 0; col < 3 && rank < m.length; col++) {
      let p = -1; for (let r = rank; r < m.length; r++) if (Math.abs(m[r][col]) > 1e-9) { p = r; break; }
      if (p < 0) continue; [m[rank], m[p]] = [m[p], m[rank]];
      const d = m[rank][col]; for (let k = 0; k < 4; k++) m[rank][k] /= d;
      for (let r = 0; r < m.length; r++) if (r !== rank && Math.abs(m[r][col]) > 1e-9) { const f = m[r][col]; for (let k = 0; k < 4; k++) m[r][k] -= f * m[rank][k]; }
      rank++;
    }
    if (m.some(r => r.slice(0, 3).every(x => Math.abs(x) < 1e-9) && Math.abs(r[3]) > 1e-9)) return null;
    if (rank < 2) return { many: true };
    if (rank === 2) {
      // eine freie Größe: ganzzahlige Lösungen ab 0 durchsuchen (es kann keine, eine oder viele geben – z. B. passen manchmal nur halbe Zahlen)
      const piv = m.filter(r => r.slice(0, 3).some(x => Math.abs(x) > 1e-9)).map(r => ({ col: r.slice(0, 3).findIndex(x => Math.abs(x - 1) < 1e-9), r })), free = [0, 1, 2].find(c => !piv.some(q => q.col === c)), found = [];
      for (let v = free === 0 ? 0 : -400; v <= 400 && found.length < 2; v++) { const sol = [0, 0, 0]; sol[free] = v; for (const q of piv) sol[q.col] = q.r[3] - q.r[free] * v; if (sol.some(x => Math.abs(x - Math.round(x)) > 1e-9)) continue; const vals = square(Math.round(sol[0]), Math.round(sol[1]), Math.round(sol[2])); if (vals.every(x => x >= 0) && given.every((x, i) => x == null || x === vals[i])) found.push(vals); }
      return found.length === 0 ? null : found.length === 1 ? { vals: found[0] } : { many: true };
    }
    const sol = [0, 0, 0]; for (const r of m) { const c = r.slice(0, 3).findIndex(x => Math.abs(x - 1) < 1e-9); if (c >= 0 && r.slice(0, 3).filter(x => Math.abs(x) > 1e-9).length === 1) sol[c] = r[3]; }
    const vals = square(sol[0], sol[1], sol[2]).map(x => Math.round(x * 1000) / 1000);
    return vals.every(x => Number.isInteger(x) && x >= 0) && given.every((x, i) => x == null || x === vals[i]) ? { vals } : null;
  }
  const judge = given => { const n = given.filter(x => x != null).length, s = solve(given); return !s ? 'bad' : n === 9 ? 'full' : s.many ? 'few' : 'ok'; };
  /* Code: ZQ-x-9-x-x-5-x-x-x-x */
  const encode = q => 'ZQ-' + q.map(x => (x == null ? 'x' : String(x))).join('-');
  function decode(code) { const m = /^\s*ZQ((?:-(?:\d{1,3}|x)){9})\s*$/i.exec(String(code || '')); return m ? m[1].slice(1).split('-').map(p => (/^x$/i.test(p) ? null : Number(p))) : null; }
  /** Zauberquadrat einer Stufe mit verschiedenen Zahlen */
  function magic(level, lp, rng) {
    // Stufe 3/4 (Erweiterung 1.1, W-D4): Zauberquadrat der Stufe 2 mal 100 bzw. 10 000 – Stufenzahlen, Kopfrechnen bleibt möglich
    if (level >= 3) { const f = level === 3 ? 100 : 10000; return magic(2, lp, rng).map(x => x * f); }
    for (;;) {
      const c = level === 1 ? rng.int(5, 12) : rng.int(12, 50), a = rng.int(1, level === 1 ? 3 : 12), b = rng.int(1, level === 1 ? 4 : 20), q0 = square(c, a, b);
      if (new Set(q0).size < 9 || Math.min(...q0) < 1 || Math.max(...q0) > (level === 1 ? 20 : 100)) continue;
      // zufällig drehen und spiegeln
      let q = q0; for (let i = rng.int(0, 3); i > 0; i--) q = [6, 3, 0, 7, 4, 1, 8, 5, 2].map(k => q[k]); if (rng.chance(0.5)) q = [2, 1, 0, 5, 4, 3, 8, 7, 6].map(k => q[k]);
      return q;
    }
  }

  /* ---------- Ziffernkarten ---------- */
  const numOf = ds => ds.reduce((n, d2) => n * 10 + d2, 0);
  const perms = ds => { if (ds.length <= 1) return [ds.slice()]; const out = []; ds.forEach((d2, i) => { for (const p of perms(ds.filter((_, k) => k !== i))) out.push([d2].concat(p)); }); return out; };
  /** größte / kleinste Zahl mit allen Karten (ohne führende Null) */
  const extreme = (ds, max) => { const all = perms(ds).filter(p => p[0] !== 0 || ds.length === 1).map(numOf); return max ? Math.max(...all) : Math.min(...all); };
  /** beste Summe zweier Zahlen aus allen Karten (je half Ziffern) nahe am Ziel */
  function best(ds, t) { const half = ds.length / 2; let b = null; for (const p of perms(ds)) { if (p[0] === 0 || p[half] === 0) continue; const x = numOf(p.slice(0, half)), y = numOf(p.slice(half)), dist = Math.abs(x + y - t); if (!b || dist < b.dist) b = { x, y, s: x + y, dist }; } return b; }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'd4-mat' }), zone = h('div', { class: 'd4-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, timers: [] };
    ctx.onLeave(() => { for (const t of cur.timers) clearTimeout(t); zone.remove(); });
    return cur;
  }
  /** 3×3-Quadrat. cell(i) liefert { text } | { el } und optional cls. small: kleine Anzeige */
  function grid(cell, small) {
    const box = h('div', { class: 'd4-grid' + (small ? ' d4-small' : ''), role: 'group', 'aria-label': 'Zauberquadrat' });
    const cells = range(0, 8).map(i => { const c = cell(i) || {}, el = h('div', { class: 'd4-cell' + (c.cls ? ' ' + c.cls : '') }); if (c.el) el.append(c.el); else el.textContent = c.text == null ? '' : typeof c.text === 'number' ? LA.fmt(c.text) : String(c.text); if (typeof c.text === 'number' && c.text >= 10000) el.classList.add('is-big'); box.append(el); return el; });
    box.cells = cells; return box;
  }
  /** Summenanzeige: Reihen rechts, Spalten unten, Diagonalen an den Ecken; gleich große Summen (alle acht) werden grün */
  function sumBox(q) {
    const s = sums(q), all = s.every(x => x != null && x === s[0]);
    const item = (key, i, v) => h('span', { class: 'd4-sum' + (all ? ' is-ok' : ''), text: v == null ? '·' : String(v), 'aria-label': T(key, { i: i + 1, s: v == null ? '–' : v }) });
    return { rows: [0, 1, 2].map(i => item('sum.row', i, s[i])), cols: [0, 1, 2].map(i => item('sum.col', i, s[3 + i])), d1: item('sum.d1', 0, s[6]), d2: item('sum.d2', 0, s[7]), all };
  }
  function cellInput(entry, count, submit, maxLen, targets, labels) {
    const tpl = range(1, count).map(() => ['_']); tpl.maxLen = maxLen;
    const api = LA.inputs.slots(entry, count, rows => submit(rows.map(r => r[0])), null, tpl), box = entry.querySelector('.slots'), slots = [...box.querySelectorAll('.slot')];
    slots.forEach((s2, i) => { if (targets[i]) { if (labels && labels[i]) s2.setAttribute('aria-label', labels[i]); targets[i].replaceChildren(s2); } });
    box.hidden = true;
    const sol = api.solution;
    api.solution = t => sol([t.solution]);
    api.mark = k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); };
    return api;
  }
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (onLock) onLock(); } });
  const cellLabel = i => T('cell', { r: Math.floor(i / 3) + 1, c: i % 3 + 1 });

  /* =====================================================================================================
     1  Zauberquadrat vervollständigen (AB I/II)
     ===================================================================================================== */
  const fuellen = {
    generate(level, lp, rng) {
      const k = lp === 'F' ? rng.int(2, 3) : lp === 'S' ? 4 : 5, showSum = lp !== 'Fuchs';
      for (;;) {
        const q = magic(level, lp, rng), open = rng.shuffle(range(0, 8)).slice(0, k).sort((x, y) => x - y), given = q.map((x, i) => (open.includes(i) ? null : x)), s = q[0] + q[1] + q[2];
        const d = deduce(given, showSum ? s : null); if (!d) continue;
        const line = LINES.find(l => l.filter(i => given[i] == null).length === 1), fm = x => (level >= 3 ? LA.fmt(x) : x), v = { s: fm(s), known: line.filter(i => given[i] != null).map(i => fm(given[i])).join(' + ') };
        return { key: 'fu' + encode(given), prompt: T('fu.p'), data: { q, given, open, s, showSum, level, vars: v }, answerType: 'component', solution: open.map(i => q[i]), hints: [hint(1, 'fu.h1', v, {}), hint(2, 'fu.h2', v, { show: true })], meta: { ab: lp === 'F' ? 'I' : 'II', competence: 'zauber' } };
      }
    },
    check(task, ans) { const d = task.data, q = d.given.slice(); d.open.forEach((i, k) => { q[i] = ans[k] === '' || ans[k] == null ? null : Number(ans[k]); }); if (q.some(x => x == null)) return res(false); return isMagic(q) && (!d.showSum || q[0] + q[1] + q[2] === d.s) ? res(true) : res(false, 'ZAUBER_SUMME'); },
    brief: (ans, task) => task.data.open.map((i, k) => cellLabel(i) + ': ' + (ans[k] === '' || ans[k] == null ? '–' : ans[k])).join(', '),
    solve: task => task.solution.slice(),
    label: task => 'Zauberquadrat ' + task.data.given.map(x => (x == null ? '_' : x)).join(' ') + (task.data.showSum ? ' (Zauberzahl ' + task.data.s + ')' : ''),
    praise: task => T('fu.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.targets = d.open.map(() => h('span', { class: 'd4-slot' }));
      cur.wrap.append(d.showSum ? h('div', { class: 'd4-magic', text: T('magic', { s: LA.fmt(d.s) }) }) : '', grid(i => { const k = d.open.indexOf(i); return k >= 0 ? { el: cur.targets[k], cls: 'is-open' } : { text: d.given[i] }; }));
    },
    input: (entry, task, submit) => cellInput(entry, task.data.open.length, submit, { 2: 3, 3: 5, 4: 7 }[task.data.level] || 2, cur.targets, task.data.open.map(cellLabel)),
    resultText: resultText('fuellen')
  };

  /* =====================================================================================================
     2  Zauberquadrat aus 1 bis 9 legen (AB II): Karte antippen, dann Feld; Summenanzeige läuft mit
     ===================================================================================================== */
  const LOSHU = [2, 7, 6, 9, 5, 1, 4, 3, 8];
  const legen = {
    generate(level, lp, rng) {
      let q = LOSHU; for (let i = rng.int(0, 3); i > 0; i--) q = [6, 3, 0, 7, 4, 1, 8, 5, 2].map(k => q[k]); if (rng.chance(0.5)) q = [2, 1, 0, 5, 4, 3, 8, 7, 6].map(k => q[k]);
      const fixedIdx = lp === 'F' ? [4, 0, 2] : lp === 'S' ? [4] : [], given = q.map((x, i) => (fixedIdx.includes(i) ? x : null));
      return { key: 'le' + encode(given), prompt: T('le.p'), data: { example: q, given, vars: {} }, answerType: 'component', solution: q, hints: [hint(1, 'le.h1', {}, {}), hint(2, 'le.h2', {}, { show: true })], meta: { ab: 'II', competence: 'zauber' } };
    },
    check(task, ans) { const q = ans.q; if (q.some(x => x == null)) return res(false); if (new Set(q).size < 9 || q.some(x => x < 1 || x > 9)) return res(false, 'ZAUBER_DOPPELT'); return isMagic(q) && task.data.given.every((x, i) => x == null || x === q[i]) ? res(true) : res(false, 'ZAUBER_SUMME'); },
    brief: ans => ans.q.map(x => (x == null ? '_' : x)).join(' '),
    solve: task => ({ q: task.solution.slice() }),
    label: task => 'Zauberquadrat aus 1 bis 9 legen' + (task.data.given.some(x => x != null) ? ' (vorgegeben: ' + task.data.given.filter(x => x != null).join(', ') + ')' : ''),
    praise: () => T('le.ok'),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.q = d.given.slice(); cur.card = null;
      const host = h('div', { class: 'd4-board' }), pool = h('div', { class: 'd4-pool', role: 'group', 'aria-label': 'Zahlenkarten' });
      cur.draw = () => {
        const sb = sumBox(cur.q);
        const gr = grid(i => (d.given[i] != null ? { text: d.given[i], cls: 'is-fixed' } : { el: h('button', { type: 'button', class: 'btn d4-drop' + (cur.q[i] != null ? ' is-set' : ''), 'aria-label': cellLabel(i) + (cur.q[i] != null ? ': ' + cur.q[i] : ''), disabled: !!cur.locked, text: cur.q[i] == null ? '' : String(cur.q[i]), onclick: () => { if (cur.q[i] != null) { cur.q[i] = null; } else if (cur.card != null) { cur.q[i] = cur.card; cur.card = null; } cur.draw(); } }) }));
        host.replaceChildren(h('div', { class: 'd4-withsums' }, sb.d2, h('div', { class: 'd4-gridrow' }, gr, h('div', { class: 'd4-rowsums' }, sb.rows)), h('div', { class: 'd4-colsums' }, sb.cols, sb.d1)));
        pool.replaceChildren(...range(1, 9).filter(n => !cur.q.includes(n)).map(n => h('button', { type: 'button', class: 'btn d4-card' + (cur.card === n ? ' is-sel' : ''), 'aria-pressed': String(cur.card === n), 'aria-label': T('card', { n }), disabled: !!cur.locked, text: String(n), onclick: () => { cur.card = cur.card === n ? null : n; cur.draw(); } })));
        LA.app.board = { q: cur.q.slice(), sums: sums(cur.q), all: sb.all };
      };
      cur.wrap.append(host, pool); cur.draw();
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ q: cur.q.slice() }), () => cur.draw()),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.q = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('legen')
  };

  /* =====================================================================================================
     3  Was passiert, wenn …? (AB II/III): + k überall, verdoppeln, Mitte aus der Zauberzahl
     ===================================================================================================== */
  const wenn = {
    generate(level, lp, rng) {
      const q = magic(level, lp, rng), s = q[0] + q[1] + q[2], kind = rng.pick(lp === 'F' ? ['plus', 'mitte'] : ['plus', 'mal', 'mitte']), k = rng.pick(level === 1 ? [1, 2, 5, 10] : [5, 10, 20, 100]);
      const n = kind === 'plus' ? s + 3 * k : kind === 'mal' ? 2 * s : s / 3, after = kind === 'plus' ? q.map(x => x + k) : kind === 'mal' ? q.map(x => 2 * x) : q, v = { s, k, n };
      return { key: 'we' + kind + q.join('.') + (kind === 'plus' ? k : ''), prompt: T('we.p.' + kind, v), data: { q, s, kind, k, after, vars: v }, answerType: 'number', solution: n, maxLen: 3, hints: [hint(1, 'we.h1.' + kind, v, {}), hint(2, 'we.h2.' + kind, v, { show: true })], meta: { ab: 'II', competence: 'struktur' } };
    },
    check: (task, ans) => res(Number(ans) === task.solution),
    solve: task => task.solution,
    label: task => { const d = task.data; return 'Zauberzahl ' + d.s + ': ' + ({ plus: 'überall + ' + d.k, mal: 'verdoppeln', mitte: 'Mitte gesucht' }[d.kind]); },
    praise: task => T('we.ok.' + task.data.kind, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      const gr = grid(i => (d.kind === 'mitte' ? (i === 4 ? { text: '?', cls: 'is-ask' } : { text: '' }) : { text: d.q[i] }));
      cur.wrap.append(h('div', { class: 'd4-magic', text: T('magic', { s: d.s }) }), gr);
      cur.reveal = () => { gr.cells.forEach((el, i) => { el.textContent = String(d.after[i]); el.classList.add('is-new'); el.classList.remove('is-ask'); }); LA.app.revealed = true; };
      LA.app.revealed = false;
    },
    applyHint(hi) { if ((hi.action || {}).show) cur.reveal(); },
    afterOk() { cur.reveal(); },
    resultText: resultText('wenn')
  };

  /* =====================================================================================================
     4  Größte und kleinste Zahl (AB I) · 5  Ziffernkarten-Ziele (AB II): Karten der Reihe nach antippen
     ===================================================================================================== */
  /** Karten in Stellen legen. groups: Stellenzahlen je Zahl, z. B. [3] oder [3, 3] (mit Pluszeichen dazwischen) */
  function places(ds, groups, onChange) {
    const total = groups.reduce((s, x) => s + x, 0), row = h('div', { class: 'd4-places', role: 'group', 'aria-label': 'Stellen' }), pool = h('div', { class: 'd4-pool', role: 'group', 'aria-label': 'Ziffernkarten' }), back = h('button', { type: 'button', class: 'btn d4-back', text: T('back') });
    cur.seq = [];
    cur.draw = () => {
      const kids = []; let i = 0;
      groups.forEach((n, gi) => { if (gi) kids.push(h('span', { class: 'd4-plus', text: '+' })); for (let k = 0; k < n; k++, i++) kids.push(h('span', { class: 'd4-place' + (cur.seq[i] != null ? ' is-set' : ''), 'aria-label': T('place', { i: i + 1 }) + (cur.seq[i] != null ? ': ' + ds[cur.seq[i]] : ''), text: cur.seq[i] != null ? String(ds[cur.seq[i]]) : '' })); });
      row.replaceChildren(...kids);
      pool.replaceChildren(...ds.map((d2, k) => h('button', { type: 'button', class: 'btn d4-card', 'aria-label': T('card', { n: d2 }), text: String(d2), disabled: !!cur.locked || cur.seq.includes(k) || cur.seq.length >= total, onclick: () => { cur.seq.push(k); cur.draw(); } })));
      back.disabled = !!cur.locked || !cur.seq.length;
      LA.app.seq = cur.seq.map(k => ds[k]); if (onChange) onChange(cur.seq.map(k => ds[k]));
    };
    back.onclick = () => { if (cur.locked || !cur.seq.length) return; cur.seq.pop(); cur.draw(); };
    cur.setDigits = list => { const used = []; cur.seq = list.map(d2 => { const k = ds.findIndex((x, idx) => x === d2 && !used.includes(idx)); used.push(k); return k; }); cur.draw(); };
    cur.wrap.append(row, pool, back); cur.draw();
  }
  const groesste = {
    generate(level, lp, rng) {
      const n = level === 1 ? (lp === 'F' ? 2 : 3) : (lp === 'F' ? 3 : 4), max = rng.chance(0.5);
      for (;;) {
        const ds = range(1, n).map(() => rng.int(lp === 'F' || max ? 1 : 0, 9));
        if (new Set(ds).size < Math.min(n, 3) || ds.filter(x => x === 0).length > 1) continue;
        const sol = extreme(ds, max), sorted = String(sol).split('').map(Number);
        if (ds.every((x, i) => x === sorted[i])) continue;                         // Karten liegen nicht schon in der Lösung
        const v = { n: sol };
        return { key: 'gr' + (max ? 'max' : 'min') + ds.join(''), prompt: T(max ? 'gr.p.max' : 'gr.p.min'), data: { ds, max, zero: !max && ds.includes(0), vars: v }, answerType: 'component', solution: String(sol).split('').map(Number), hints: [hint(1, max ? 'gr.h1.max' : ds.includes(0) ? 'gr.h1.null' : 'gr.h1.min', v, {}), hint(2, 'gr.h2', v, { show: true })], meta: { ab: 'I', competence: 'ziffern' } };
      }
    },
    check(task, ans) {
      const d = task.data; if (ans.length !== d.ds.length) return res(false);
      if (numOf(ans) === numOf(task.solution) && ans[0] === task.solution[0]) return res(true);
      return res(false, ans[0] === 0 ? 'NULL_VORN' : 'STELLENWERT');
    },
    brief: ans => (ans.length ? ans.join('') : 'nichts gelegt'),
    solve: task => task.solution.slice(),
    label: task => (task.data.max ? 'Größte' : 'Kleinste') + ' Zahl aus den Karten ' + task.data.ds.join(', '),
    praise: task => T(task.data.max ? 'gr.ok.max' : 'gr.ok.min', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); places(task.data.ds, [task.data.ds.length]); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.seq.map(k => task.data.ds[k]), () => cur.draw()),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.locked = true; cur.setDigits(task.solution); } },
    resultText: resultText('groesste')
  };
  const ziel = {
    generate(level, lp, rng) {
      const half = lp === 'F' ? 2 : 3, t = half === 2 ? rng.pick([50, 80, 100, 120]) : rng.pick([400, 500, 600, 800, 1000]);
      for (;;) {
        const ds = rng.shuffle(range(lp === 'Fuchs' ? 0 : 1, 9)).slice(0, 2 * half), b = best(ds, t);
        if (!b || b.dist > (half === 2 ? 15 : 60)) continue;
        const v = { t, x: b.x, y: b.y, s: b.s };
        return { key: 'zi' + t + ':' + ds.join(''), prompt: T('zi.p', v), data: { ds, t, half, best: b, tol: half === 2 ? 3 : 10, vars: v }, answerType: 'component', solution: String(b.x).split('').concat(String(b.y).split('')).map(Number), hints: [hint(1, 'zi.h1', v, {}), hint(2, 'zi.h2', v, { show: true })], meta: { ab: 'II', competence: 'ziffern' } };
      }
    },
    check(task, ans) {
      const d = task.data; if (ans.length !== d.ds.length) return res(false);
      if (ans[0] === 0 || ans[d.half] === 0) return res(false, 'NULL_VORN');
      const x = numOf(ans.slice(0, d.half)), y = numOf(ans.slice(d.half)), dist = Math.abs(x + y - d.t);
      if (dist > d.best.dist + d.tol) return res(false);
      return { ok: true, praise: T(dist === d.best.dist ? 'zi.ok.best' : 'zi.ok.near', { x, y, s: x + y, t: d.t, bx: d.best.x, by: d.best.y, bs: d.best.s }) };
    },
    brief: (ans, task) => { const hf = task.data.half; return ans.length === 2 * hf ? numOf(ans.slice(0, hf)) + ' + ' + numOf(ans.slice(hf)) + ' = ' + (numOf(ans.slice(0, hf)) + numOf(ans.slice(hf))) : 'nicht alle Karten gelegt'; },
    solve: task => task.solution.slice(),
    label: task => 'Ziffernkarten ' + task.data.ds.join(', ') + ': Summe nah an ' + task.data.t,
    praise: task => T('zi.ok.best', Object.assign({ t: task.data.t }, task.data.vars)),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      const out = h('p', { class: 'd4-note', 'aria-live': 'polite' });
      places(d.ds, [d.half, d.half], seq => { out.textContent = seq.length === 2 * d.half ? T('zi.sum', { s: numOf(seq.slice(0, d.half)) + numOf(seq.slice(d.half)) }) : ''; });
      cur.wrap.append(out);
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.seq.map(k => task.data.ds[k]), () => cur.draw()),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.locked = true; cur.setDigits(task.solution); } },
    resultText: resultText('ziel')
  };

  /* =====================================================================================================
     6  Ziffern-Duell (zu zweit): abwechselnd Ziffern ziehen und in die eigene dreistellige Zahl setzen
     ===================================================================================================== */
  function duell(box, ctx) {
    box.classList.add('d4-duell');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), card = h('div', { class: 'd4-digit', 'aria-live': 'polite' }), drawBtn = h('button', { type: 'button', class: 'btn btn-primary d4-draw' });
    const boards = [0, 1].map(() => ({ el: h('div', { class: 'd4-pboard' }), cells: [null, null, null] }));
    box.append(h('div', { class: 'd4-dtop' }, say, card, drawBtn), h('div', { class: 'd4-boards' }, boards.map(b => b.el)));
    let rng, turn, digit, over;
    const val = b => numOf(b.cells.map(x => x || 0));
    const draw = () => {
      boards.forEach((b, p) => { b.el.className = 'd4-pboard' + (p === turn && !over ? ' is-turn' : ''); b.el.replaceChildren(h('div', { class: 'd4-bhead', text: T('du.player', { p: p + 1 }) }), h('div', { class: 'd4-prow' }, [0, 1, 2].map(i => h('button', { type: 'button', class: 'btn d4-pcell' + (b.cells[i] != null ? ' is-set' : ''), 'aria-label': T('place', { i: i + 1 }) + (b.cells[i] != null ? ': ' + b.cells[i] : ''), disabled: over || b.cells[i] != null || p !== turn || digit == null, text: b.cells[i] == null ? '' : String(b.cells[i]), onclick: () => place(p, i) })))); });
      card.textContent = digit == null ? '' : String(digit); drawBtn.hidden = over ? false : digit != null; drawBtn.textContent = T(over ? 'du.again' : 'du.draw');
      LA.app.duell = { turn, digit, over, cells: boards.map(b => b.cells.slice()), values: boards.map(val) };
    };
    const place = (p, i) => {
      if (over || p !== turn || digit == null || boards[p].cells[i] != null) return;
      boards[p].cells[i] = digit; digit = null; turn = 1 - turn;
      if (boards.every(b => b.cells.every(x => x != null))) { over = true; const a = val(boards[0]), b2 = val(boards[1]); say.textContent = a === b2 ? T('du.tie', { a }) : T('du.end', { p: a > b2 ? 1 : 2, a: Math.max(a, b2), b: Math.min(a, b2) }); LA.feedback.tone(); }
      else say.textContent = T('du.wait', { p: turn + 1 });
      draw();
    };
    const start = () => { rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff)); boards.forEach(b => b.cells.fill(null)); turn = 0; digit = null; over = false; say.textContent = T('du.p') + ' ' + T('du.wait', { p: 1 }); draw(); };
    drawBtn.onclick = () => { if (over) return start(); if (digit != null) return; digit = rng.int(1, 9); say.textContent = T('du.turn', { p: turn + 1, d: digit }); draw(); };
    start();
  }

  /* =====================================================================================================
     7  Quadrat-Tausch (zu zweit): Editor – Zauberquadrat mit Lücken erfinden, weitergeben (auch als Code), lösen
     ===================================================================================================== */
  function tausch(box, ctx) {
    box.classList.add('d4-free');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), host = h('div', { class: 'd4-host' }), go = h('button', { type: 'button', class: 'btn btn-primary d4-go' }), codeOut = h('p', { class: 'd4-code' });
    const codeIn = h('input', { type: 'text', class: 'd4-codein', 'aria-label': T('ta.codein'), placeholder: 'ZQ-x-9-x-x-5-x-x-x-8', autocomplete: 'off', spellcheck: 'false' }), loadBtn = h('button', { type: 'button', class: 'btn d4-load', text: T('ta.load') }), entry = h('div', { class: 'd4-entry' });
    box.append(h('div', { class: 'd4-left' }, say, host, h('div', { class: 'd4-btns' }, go), codeOut, h('div', { class: 'd4-coderow' }, codeIn, loadBtn)), entry);
    let vals, fixed, phase, active;
    const np = new LA.Numpad(entry, { maxLen: 3, onChange: t => { if (active == null || phase === 'done') return; vals[active] = t === '' ? null : Number(t); draw(); } });
    np.el.classList.add('np-nodisplay'); np.submit = () => go.click();
    const pub = () => { LA.app.tausch = { phase, vals: vals.slice(), fixed: fixed.slice(), code: codeOut.dataset.code || '' }; };
    const draw = () => {
      host.replaceChildren(grid(i => (fixed[i] != null || phase === 'done' ? { text: fixed[i] != null ? fixed[i] : vals[i], cls: fixed[i] != null ? 'is-fixed' : '' } : { el: h('button', { type: 'button', class: 'btn d4-edit' + (active === i ? ' is-active' : ''), 'aria-pressed': String(active === i), 'aria-label': cellLabel(i) + (vals[i] == null ? '' : ': ' + vals[i]), text: vals[i] == null ? '' : String(vals[i]), onclick: () => { active = i; np.text = vals[i] == null ? '' : String(vals[i]); np.stale = !!np.text; np.render(); draw(); } }) })));
      go.textContent = T(phase === 'edit' ? 'ta.give' : phase === 'solve' ? 'ta.check' : 'ta.new'); pub();
    };
    const give = given => { fixed = given.slice(); vals = new Array(9).fill(null); active = fixed.findIndex(x => x == null); phase = 'solve'; say.textContent = T('ta.solve'); const code = encode(fixed); codeOut.textContent = T('ta.code') + ' ' + code; codeOut.dataset.code = code; np.clear(); draw(); };
    const reset = () => { vals = new Array(9).fill(null); fixed = new Array(9).fill(null); phase = 'edit'; active = 4; say.textContent = T('ta.p'); codeOut.textContent = ''; codeOut.dataset.code = ''; np.clear(); draw(); };
    go.onclick = () => {
      if (phase === 'edit') { const j = judge(vals); if (j !== 'ok') { say.textContent = T('ta.' + j); return; } give(vals); }
      else if (phase === 'solve') { const q = fixed.map((x, i) => (x != null ? x : vals[i])); if (isMagic(q)) { phase = 'done'; say.textContent = T('ta.good', { s: q[0] + q[1] + q[2] }); LA.feedback.tone(); draw(); } else say.textContent = T('ta.again'); }
      else reset();
    };
    loadBtn.onclick = () => { const v = decode(codeIn.value); if (!v || judge(v) !== 'ok') { say.textContent = T('ta.badcode'); return; } codeIn.value = ''; give(v); };
    reset();
  }

  /* =====================================================================================================
     8  Zauber-Fuchs (AB III)
     ===================================================================================================== */
  const FO = ['mitte', 'anzahl', 'finde', 'zahl', 'ecke'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'mitte') { const order = rng.shuffle(['a', 'b', 'c']); return { key: 'mitte' + order.join(''), kind, prompt: T('fo.mitte.p'), data: { vars: {} }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T('fo.mitte.' + o) })), hints: [hint(1, 'fo.mitte.h1', {}, {}), hint(2, 'fo.mitte.h2', {}, {})], meta }; }
      if (kind === 'anzahl') {
        const type = rng.pick(['verschieden', 'null', 'doppelt']), a = rng.int(1, 9); let ds;
        do ds = type === 'verschieden' ? rng.shuffle(range(1, 9)).slice(0, 3) : type === 'null' ? [0].concat(rng.shuffle(range(1, 9)).slice(0, 2)) : [a, a, rng.int(1, 9)]; while (type === 'doppelt' && ds[2] === a);
        const all = [...new Set(perms(ds).filter(p => p[0] !== 0).map(numOf))].sort((x, y) => x - y), v = { ds: ds.slice().sort((x, y) => x - y).join(', '), s: all.length, list: all.join(', ') };
        return { key: 'anzahl' + ds.slice().sort().join(''), kind, prompt: T('fo.anzahl.p', v), data: { ds, all, vars: v }, answerType: 'number', solution: all.length, maxLen: 1, hints: [hint(1, 'fo.anzahl.h1', v, {}), hint(2, 'fo.anzahl.h2', v, {})], meta };
      }
      if (kind === 'finde') {
        const n = rng.int(1, 3), cards = [];
        while (cards.length < 4) { const q = magic(1, 'S', rng); if (cards.length >= n) { const i = rng.int(0, 8), j = (i + rng.int(1, 8)) % 9; [q[i], q[j]] = [q[j], q[i]]; if (isMagic(q)) continue; } cards.push(q); }
        const order = rng.shuffle(cards), sol = order.map((q, i) => (isMagic(q) ? i : -1)).filter(i => i >= 0), v = { n: sol.length };
        return { key: 'finde' + order.map(q => q.join('.')).join('|'), kind, prompt: T('fo.finde.p'), data: { cards: order, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.finde.h1', v, {}), hint(2, 'fo.finde.h2', v, { show: true })], meta };
      }
      if (kind === 'zahl') { const a = rng.int(2, 12), v = { a, b: a + 8, m: a + 4, s: 3 * (a + 4) }; return { key: 'zahl' + a, kind, prompt: T('fo.zahl.p', v), data: { a, vars: v }, answerType: 'number', solution: v.s, maxLen: 2, hints: [hint(1, 'fo.zahl.h1', v, {}), hint(2, 'fo.zahl.h2', v, {})], meta }; }
      return { key: 'ecke', kind: 'ecke', prompt: T('fo.ecke.p'), data: { vars: {} }, answerType: 'component', solution: [2, 4, 6, 8], hints: [hint(1, 'fo.ecke.h1', {}, {}), hint(2, 'fo.ecke.h2', {}, { show: true })], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'mitte') return res(ans === 'a');
      if (k === 'finde' || k === 'ecke') return res(ans.length === task.solution.length && ans.every((x, i) => x === task.solution[i]));
      return res(Number(ans) === task.solution);
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? (task.kind === 'ecke' ? ans.join(', ') : 'Quadrate ' + ans.map(i => i + 1).join(', ')) : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { mitte: 'Begründe: 5 in der Mitte', anzahl: 'Anzahl dreistelliger Zahlen aus ' + (d.vars || {}).ds, finde: 'Finde alle Zauberquadrate', zahl: 'Zauberzahl für die Zahlen ' + d.a + ' bis ' + (d.a + 8), ecke: 'Finde alle Eckzahlen im Zauberquadrat 1 bis 9' }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'finde' || k === 'ecke') {
        cur.sel = [];
        const items = k === 'ecke' ? range(1, 9) : d.cards.map((_, i) => i);
        const btns = items.map(v => { const b = h('button', { type: 'button', class: 'btn ' + (k === 'ecke' ? 'd4-card' : 'd4-qcard'), 'aria-pressed': 'false', 'aria-label': k === 'ecke' ? T('card', { n: v }) : 'Quadrat ' + (v + 1), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(v) ? cur.sel.filter(x => x !== v) : cur.sel.concat(v).sort((x, y) => x - y); cur.draw(); } }); if (k === 'ecke') b.textContent = String(v); else b.append(grid(i => ({ text: d.cards[v][i] }), true)); return b; });
        cur.draw = () => btns.forEach((b, i) => { const on = cur.sel.includes(items[i]); b.setAttribute('aria-pressed', String(on)); b.classList.toggle('is-sel', on); });
        if (k === 'ecke') cur.wrap.append(grid(i => ([0, 2, 6, 8].includes(i) ? { text: '?', cls: 'is-ask' } : i === 4 ? { text: 5 } : { text: '' })));
        cur.wrap.append(h('div', { class: k === 'ecke' ? 'd4-pool' : 'd4-qcards', role: 'group' }, btns));
      } else if (k === 'mitte') cur.wrap.append(grid(i => ({ text: LOSHU[i], cls: i === 4 ? 'is-ask' : '' })));
      else if (k === 'anzahl') cur.wrap.append(h('div', { class: 'd4-pool' }, d.ds.map(x => h('span', { class: 'd4-card is-static', text: String(x) }))));
      else cur.wrap.append(grid(i => (i === 4 ? { text: d.a + 4, cls: 'is-ask' } : { text: '' })));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     Erweiterung 1.1 (W-D4): Ziffernkarten-Puzzle für die schriftliche Multiplikation – größtes bzw. kleinstes Produkt ZE · ZE
     ===================================================================================================== */
  function bestProduct(ds, max) {
    let b = null;
    for (const p of perms(ds)) { if (p[0] === 0 || p[2] === 0) continue; const x = numOf(p.slice(0, 2)) * numOf(p.slice(2)); if (b == null || (max ? x > b : x < b)) b = x; }
    return b;
  }
  const malkarten = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['gross', 'gross', 'klein']), ds = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).sort((x, y) => x - y), best = bestProduct(ds, kind === 'gross');
      const v = { ds: ds.join(', '), p: LA.fmt(best) };
      return { key: 'mk' + kind + ds.join(''), kind, prompt: T('mk.p.' + kind, v), data: { ds, best, vars: v }, answerType: 'component', solution: (() => { for (const p of perms(ds)) if (numOf(p.slice(0, 2)) * numOf(p.slice(2)) === best) return p; return null; })(),
        hints: [hint(1, 'mk.h1.' + kind, v, {}), hint(2, 'mk.h2', v, {})], meta: { ab: 'III', competence: 'karten' } };
    },
    check(task, ans) {
      const a = ans || []; if (a.length !== 4 || a.some(x => x == null) || new Set(a).size !== 4 || !a.every(x => task.data.ds.includes(x))) return res(false);
      return numOf(a.slice(0, 2)) * numOf(a.slice(2)) === task.data.best ? res(true) : res(false, 'PRODUKT_NICHT_BEST');
    },
    brief: ans => ((ans || []).length === 4 ? numOf(ans.slice(0, 2)) + ' · ' + numOf(ans.slice(2)) : 'unvollständig'),
    solve: task => task.solution.slice(),
    label: task => (task.kind === 'gross' ? 'größtes' : 'kleinstes') + ' Produkt aus ' + task.data.ds.join(', '),
    praise: task => T('mk.ok', Object.assign({ t: numOf(task.solution.slice(0, 2)) + ' · ' + numOf(task.solution.slice(2)) }, task.data.vars)),
    variant: (task, rng, lp) => malkarten.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx); cur.pos = [null, null, null, null]; cur.selCard = null;
      const slots = [0, 1, 2, 3].map(i => h('button', { type: 'button', class: 'btn d4-mslot', 'aria-label': T('mk.platz', { i: i + 1 }), onclick: () => { if (cur.locked) return; if (cur.selCard != null) { const k = cur.pos.indexOf(cur.selCard); if (k >= 0) cur.pos[k] = null; cur.pos[i] = cur.selCard; cur.selCard = null; } else cur.pos[i] = null; draw(); } }));
      const cards = d.ds.map(x => h('button', { type: 'button', class: 'btn d4-card', 'aria-pressed': 'false', text: String(x), onclick: () => { if (cur.locked) return; cur.selCard = cur.selCard === x ? null : x; draw(); } }));
      const out = h('p', { class: 'd4-prod', 'aria-live': 'polite' });
      const draw = () => {
        slots.forEach((b, i) => { b.textContent = cur.pos[i] == null ? '' : String(cur.pos[i]); });
        cards.forEach((b, i) => { const x = d.ds[i]; b.setAttribute('aria-pressed', String(cur.selCard === x)); b.classList.toggle('is-sel', cur.selCard === x); b.classList.toggle('is-used', cur.pos.includes(x)); });
        out.textContent = cur.pos.every(x => x != null) ? numOf(cur.pos.slice(0, 2)) + ' · ' + numOf(cur.pos.slice(2)) + ' = ' + LA.fmt(numOf(cur.pos.slice(0, 2)) * numOf(cur.pos.slice(2))) : '';
        LA.app.karten = cur.pos.slice();
      };
      cur.wrap.append(h('div', { class: 'd4-mrow' }, slots[0], slots[1], h('span', { class: 'd4-times', text: '·' }), slots[2], slots[3]), out, h('div', { class: 'd4-cards' }, cards));
      cur.drawMk = draw; draw();
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.pos.slice()),
    applyHint(hi) { void hi; },
    resultText: resultText('malkarten')
  };

  LA.app = { modes: { fuellen, legen, wenn, groesste, ziel, duell: { free: duell }, tausch: { free: tausch }, forscher, malkarten }, bestProduct, isMagic, sums, square, deduce, solve, judge, encode, decode, magic, extreme, best, perms, numOf, LINES };
})(typeof globalThis !== 'undefined' ? globalThis : this);
