/* D5 Gleich-Werkstatt – App-Karte D5 in LERNAPPS_ERWEITERUNG.md (X4).
   Das Gleichheitszeichen heißt „ist so viel wie“ (relational), nicht „ergibt“. Gleichungen mit Termen auf beiden Seiten,
   wahre und falsche Gleichungen, Platzhalter, Symbolrätsel; die Balkenwaage als Modell (gleich viel = Gleichgewicht).
   Ein Term ist eine Liste von Summanden mit Vorzeichen: [[3, 1], [5, 1]] = 3 + 5, [[9, 1], [2, -1]] = 9 − 2.
   Übungsformen: waage · waagegleichung · stimmt · platzhalter · ketten · symbol · gewichte · duell (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const NS = 'http://www.w3.org/2000/svg';
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const F = n => LA.fmt(n);

  /* ---------- Terme ---------- */
  const val = t => t.reduce((s, [n, sg]) => s + sg * n, 0);
  const txt = t => t.map(([n, sg], i) => (i ? (sg > 0 ? ' + ' : ' − ') : sg < 0 ? '−' : '') + F(n)).join('');
  const eqTxt = (l, r, gap) => (gap === 'l' ? '__' : txt(l)) + ' = ' + (gap === 'r' ? '__' : txt(r));
  const MAX = { 1: 10, 2: 10, 3: 20, 6: 1000 };
  /** zwei Summanden mit Summe s (Plus) oder Differenz (Minus) im Zahlenraum */
  function split(s, rng, minus, max) {
    if (minus && rng.chance(0.4)) { const a = rng.int(s + 1, Math.min(max, s + Math.max(3, Math.floor(max / 2)))); return [[a, 1], [a - s, -1]]; }
    const a = rng.int(1, s - 1); return [[a, 1], [s - a, 1]];
  }
  /** Gleichung mit Termen auf beiden Seiten und gleichem Wert */
  function bothSides(level, rng) {
    const max = MAX[level] || 10, step = level === 6 ? 10 * rng.pick([1, 1, 5, 10]) : 1, s = step * rng.int(Math.ceil(4 / step) || 1, Math.floor(max / step) - (level === 6 ? 1 : 0));
    if (s < 4) return bothSides(level, rng);
    for (;;) {
      const l = split(s, rng, level >= 3, max), r = split(s, rng, level >= 3, max);
      if (txt(l) === txt(r) || l.some(x => x[0] <= 0) || r.some(x => x[0] <= 0)) continue;
      if (level === 6 && [...l, ...r].some(x => x[0] % 5)) continue;
      return { l, r, s };
    }
  }

  /* ---------- Darstellung: Balkenwaage mit Plättchen oder Symbolen ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'd5-mat' }); stage.append(wrap);
    cur = { wrap, stage, ctx };
    return cur;
  }
  /** Waage: left/right sind Listen von Gruppen { n, color } oder { sym, n }; Neigung nach Differenz */
  function scaleSvg(left, right, opts) {
    const o = Object.assign({ w: 460, h: 230 }, opts), L = left.reduce((s, x) => s + x.n * (x.w || 1), 0), R = right.reduce((s, x) => s + x.n * (x.w || 1), 0);
    const d = o.hideTilt ? 0 : R - L, ang = d === 0 ? 0 : Math.sign(d) * Math.min(14, 3 + 11 * Math.abs(d) / Math.max(L, R, 1)), rad = ang * Math.PI / 180;
    const cx = o.w / 2, cy = 70, arm = Math.min(170, o.w / 2 - 82), dy = arm * Math.sin(rad), dx = arm * Math.cos(rad), lx = cx - dx, ly = cy - dy, rx = cx + dx, ry = cy + dy;
    const pan = (x, y, groups, side) => {
      let s = `<line class="d5-str" x1="${x}" y1="${y}" x2="${x - 60}" y2="${y + 50}"/><line class="d5-str" x1="${x}" y1="${y}" x2="${x + 60}" y2="${y + 50}"/><path class="d5-pan" d="M${x - 72} ${y + 50} Q${x} ${y + 80} ${x + 72} ${y + 50} Z"/>`;
      // Inhalt: Plättchen in Reihen zu fünf oder Symbole; je Gruppe eigene Farbe
      let k = 0; const items = [];
      for (const gr of groups) for (let i = 0; i < gr.n; i++) items.push(gr);
      const per = items.length > 15 ? 8 : 5, size = items.length > 15 ? 13 : 18;
      items.forEach((gr, i) => { const col = i % per, row = Math.floor(i / per), px = x - (per - 1) * size / 2 + col * size, py = y + 40 - row * size; s += gr.sym ? `<text class="d5-sym" x="${px}" y="${py}" font-size="${size + 4}">${gr.sym}</text>` : `<circle class="d5-chip c${gr.c || 0}" cx="${px}" cy="${py}" r="${size * 0.42}"/>`; k++; });
      void k; void side;
      return s;
    };
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${o.w} ${o.h}`); svg.setAttribute('width', o.w); svg.setAttribute('height', o.h); svg.setAttribute('class', 'd5-scale' + (d === 0 ? ' is-even' : '')); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', d === 0 ? T('sc.aria.gleich') : T(d > 0 ? 'sc.aria.rechts' : 'sc.aria.links'));
    svg.innerHTML = `<path class="d5-stand" d="M${cx} ${cy} L${cx - 40} ${o.h - 10} L${cx + 40} ${o.h - 10} Z"/><line class="d5-beam" x1="${lx}" y1="${ly}" x2="${rx}" y2="${ry}"/><circle class="d5-pivot" cx="${cx}" cy="${cy}" r="7"/>` + pan(lx, ly, left, 'l') + pan(rx, ry, right, 'r');
    return svg;
  }
  const groupsOf = t => t.filter(x => x[1] > 0).map(([n], i) => ({ n, c: i % 3 }));

  /* =====================================================================================================
     1  Bring die Waage ins Gleichgewicht (P1, AB I): Plättchen auf eine Seite legen
     ===================================================================================================== */
  const waage = {
    generate(level, lp, rng) {
      const max = level === 3 ? 20 : 10;
      for (;;) {
        const l = split(rng.int(4, max), rng, false, max), r0 = rng.int(1, val(l) - 1), v = { l: txt(l), L: val(l), r: r0, fehlt: val(l) - r0 };
        return { key: 'wa' + level + txt(l) + ':' + r0, kind: 'w' + v.fehlt % 4, prompt: T('wa.p'), spoken: T('wa.s'), data: { l, r0, vars: v }, answerType: 'component', solution: { L: val(l), R: val(l) },
          hints: [hint(1, 'wa.h1', v, {}), hint(2, 'wa.h2', v, { show: true })], meta: { ab: 'I', competence: 'waage' } };
      }
    },
    check(task, ans) {
      const d = task.data, a = ans || {};
      if (a.L === a.R) return res(true);
      // auf die schwerere Seite gelegt: Die Waage neigt sich noch mehr
      if (a.L > val(d.l) || a.R - d.r0 < 0) return res(false, 'WAAGE_SEITE');
      return res(false);
    },
    brief: ans => 'links ' + (ans || {}).L + ', rechts ' + (ans || {}).R,
    solve: task => task.solution,
    label: task => 'Gleichgewicht: ' + task.data.vars.l + ' und ' + task.data.r0,
    praise: task => T('wa.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      cur.extraL = 0; cur.extraR = 0;
      const host = h('div', { class: 'd5-scalehost' }), eq = h('p', { class: 'd5-eq', 'aria-live': 'polite' });
      const draw = () => {
        const L = val(d.l) + cur.extraL, R = d.r0 + cur.extraR;
        host.replaceChildren(scaleSvg(groupsOf(d.l).concat(cur.extraL ? [{ n: cur.extraL, c: 3 }] : []), [{ n: d.r0, c: 1 }].concat(cur.extraR ? [{ n: cur.extraR, c: 3 }] : [])));
        eq.textContent = (txt(d.l) + (cur.extraL ? ' + ' + cur.extraL : '')) + ' ' + (L === R ? '=' : L > R ? '>' : '<') + ' ' + (d.r0 + (cur.extraR ? ' + ' + cur.extraR : ''));
        LA.app.waage = { L, R };
      };
      const btn = (side, dl, key) => h('button', { type: 'button', class: 'btn d5-add', 'data-side': side, 'data-d': dl, text: T(key), onclick: () => { if (cur.locked) return; if (side === 'l') cur.extraL = Math.max(0, cur.extraL + dl); else cur.extraR = Math.max(0, cur.extraR + dl); draw(); } });
      cur.wrap.append(host, eq, h('div', { class: 'd5-tools' }, h('div', { class: 'd5-side' }, btn('l', 1, 'wa.plusl'), btn('l', -1, 'wa.minusl')), h('div', { class: 'd5-side' }, btn('r', 1, 'wa.plusr'), btn('r', -1, 'wa.minusr'))));
      cur.draw = draw; draw();
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => Object.assign({}, LA.app.waage), { markEl: cur.wrap, onLock: () => { cur.locked = true; } }),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.extraL = 0; cur.extraR = task.data.vars.fehlt; cur.draw(); } },
    resultText: resultText('waage')
  };

  /* =====================================================================================================
     2  Waage → Gleichung (P2, AB I)
     ===================================================================================================== */
  const waagegleichung = {
    generate(level, lp, rng) {
      const e = bothSides(level, rng), right = eqTxt(e.l, e.r);
      // Ablenker: „ergibt“-Schreibweise (3 + 5 = 8 + 4) und eine falsch gezählte Seite
      const op = txt(e.l) + ' = ' + e.s + ' + ' + e.r[0][0], miss = txt(e.l) + ' = ' + txt([[e.r[0][0] + 1, 1]].concat(e.r.slice(1)));
      const opts = rng.shuffle([right, op, miss]), v = { e: right };
      return { key: 'wg' + level + right, kind: 'wg', prompt: T('wg.p'), spoken: T('wg.s'), data: { e, op, vars: v }, answerType: 'choice', solution: right,
        choices: opts.map(o => ({ value: o, label: o })), hints: [hint(1, 'wg.h1', v, {}), hint(2, 'wg.h2', v, {})], meta: { ab: 'I', competence: 'gleichung' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, ans === task.data.op ? 'GLEICH_ERGIBT' : undefined)),
    solve: task => task.solution,
    label: task => 'Waage → Gleichung: ' + task.solution,
    praise: task => T('wg.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.wrap.append(h('div', { class: 'd5-scalehost' }, scaleSvg(groupsOf(d.e.l), groupsOf(d.e.r).map(x => Object.assign({}, x, { c: x.c + 1 }))))); },
    resultText: resultText('waagegleichung')
  };

  /* =====================================================================================================
     3  Stimmt das? (P4, AB II): wahr oder falsch – auch 7 = 3 + 4, 8 = 8 und die „ergibt“-Falle 3 + 5 = 8 + 2
     ===================================================================================================== */
  const ST = ['beide', 'links', 'gleich', 'kette', 'falsch'];
  const stimmt = {
    generate(level, lp, rng) {
      const kind = rng.pick(ST), e = bothSides(level, rng), max = MAX[level] || 20;
      let t, ok;
      if (kind === 'beide') { t = eqTxt(e.l, e.r); ok = true; }
      else if (kind === 'links') { t = e.s + ' = ' + txt(e.l); ok = true; }                 // Ergebnis links: auch wahr
      else if (kind === 'gleich') { t = e.s + ' = ' + e.s; ok = true; }
      else if (kind === 'kette') { const b = rng.int(1, Math.max(2, Math.floor(max / 5))); t = txt(e.l) + ' = ' + e.s + ' + ' + b; ok = false; }   // „ergibt“ und weiterrechnen
      else { const r2 = e.r.map((x, i) => (i === 0 ? [x[0] + rng.pick([1, 2]), x[1]] : x)); t = eqTxt(e.l, r2); ok = false; }
      const v = { t };
      return { key: 'st' + level + kind + t, kind, prompt: T('st.p'), data: { t, ok, vars: v }, answerType: 'choice', solution: ok ? 'wahr' : 'falsch',
        choices: [{ value: 'wahr', label: T('st.wahr') }, { value: 'falsch', label: T('st.falsch') }], hints: [hint(1, 'st.h1', v, {}), hint(2, 'st.h2.' + kind, v, {})], meta: { ab: 'II', competence: 'gleichung' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, ['links', 'gleich', 'kette'].includes(task.kind) ? 'GLEICH_ERGIBT' : undefined)),
    solve: task => task.solution,
    label: task => 'Stimmt das? ' + task.data.t,
    praise: task => T('st.ok.' + task.kind, task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'd5-term', text: task.data.t })); },
    resultText: resultText('stimmt')
  };

  /* =====================================================================================================
     4  Platzhalter überall (P4, AB II): __ + 4 = 5 + 3 · 3 + 5 = __ + 4 · 9 − __ = 2 + 3; „ergibt“-Fehler mit der Waage erklärt
     ===================================================================================================== */
  const platzhalter = {
    generate(level, lp, rng) {
      for (;;) {
        const e = bothSides(level, rng), side = rng.pick(['l', 'r']), idx = rng.int(0, 1), tgt = side === 'l' ? e.l : e.r, other = side === 'l' ? e.r : e.l;
        if (tgt[idx][1] < 0 && idx === 0) continue;
        const sol = tgt[idx][0], shown = tgt.map((x, i) => (i === idx ? null : x));
        const tTxt = shown.map((x, i) => (i ? ((x || tgt[i])[1] > 0 ? ' + ' : ' − ') : '') + (x ? F(x[0]) : '__')).join('');
        const t = side === 'l' ? tTxt + ' = ' + txt(other) : txt(other) + ' = ' + tTxt;
        const ergibt = val(other);                                             // typisch: die Summe der anderen Seite eintragen
        if (ergibt === sol) continue;
        const v = { t, s: F(e.s), sol: F(sol), erg: F(ergibt), full: side === 'l' ? txt(tgt) + ' = ' + txt(other) : txt(other) + ' = ' + txt(tgt) };
        return { key: 'ph' + level + t, kind: side + idx, prompt: T('ph.p'), data: { e, side, idx, sol, ergibt, t, vars: v }, answerType: 'number', solution: sol, maxLen: 4,
          hints: [hint(1, 'ph.h1', v, {}), hint(2, 'ph.h2', v, { scale: true })], meta: { ab: 'II', competence: 'gleichung' } };
      }
    },
    check: (task, ans) => (Number(ans) === task.solution ? res(true) : res(false, Number(ans) === task.data.ergibt ? 'GLEICH_ERGIBT' : undefined)),
    solve: task => task.solution,
    label: task => 'Platzhalter: ' + task.data.t,
    praise: task => T('ph.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'd5-term', text: task.data.t })); cur.scaleHost = h('div', { class: 'd5-scalehost' }); cur.note = h('p', { class: 'd5-note', 'aria-live': 'polite' }); cur.wrap.append(cur.scaleHost, cur.note); },
    /** Waage zum eingetragenen Wert zeigen: Bei der „ergibt“-Antwort kippt sie */
    showScale(task, x) {
      const d = task.data, small = d.e.s <= 20, fill = t => t.map((p, i) => (d.side === (t === d.e.l ? 'l' : 'r') && i === d.idx ? [x, p[1]] : p));
      const L = fill(d.e.l), R = fill(d.e.r);
      if (small && L.every(p => p[1] > 0) && R.every(p => p[1] > 0)) cur.scaleHost.replaceChildren(scaleSvg(groupsOf(L), groupsOf(R).map(q => Object.assign({}, q, { c: q.c + 1 }))));
      else cur.scaleHost.replaceChildren(scaleSvg([{ n: Math.min(30, val(L)), c: 0 }], [{ n: Math.min(30, val(R)), c: 1 }], { hideTilt: false }));
      return [val(L), val(R)];
    },
    applyHint(hi, task) { if ((hi.action || {}).scale) platzhalter.showScale(task, task.solution); },
    onResult(task, r) {
      if (r && r.check && r.check.errorCode === 'GLEICH_ERGIBT') { const [L, R] = platzhalter.showScale(task, task.data.ergibt); cur.note.textContent = T('ph.waage', { l: F(L), r: F(R) }); LA.app.erklaert = true; }
    },
    resultText: resultText('platzhalter')
  };

  /* =====================================================================================================
     5  Gleich-Ketten (P2, AB II): alle Karten mit demselben Wert finden
     ===================================================================================================== */
  const ketten = {
    generate(level, lp, rng) {
      const max = MAX[level] || 20;
      for (;;) {
        const s = rng.int(5, max - 1), n = rng.int(3, 4), good = new Set(), bad = new Set();
        let guard = 0;
        while (good.size < n && guard++ < 200) good.add(txt(split(s, rng, true, max)));
        while (bad.size < 6 - n && guard++ < 400) { const s2 = s + rng.pick([-2, -1, 1, 2]); if (s2 < 2 || s2 > max) continue; const t = txt(split(s2, rng, true, max)); if (!good.has(t)) bad.add(t); }
        if (good.size < n || bad.size < 6 - n) continue;
        const cards = rng.shuffle([...good, ...bad]), sol = cards.map((c, i) => (good.has(c) ? i : -1)).filter(i => i >= 0), v = { s, n };
        return { key: 'ke' + level + cards.join('|'), kind: 'n' + n, prompt: T('ke.p', v), data: { s, cards, vars: v }, answerType: 'component', solution: sol,
          hints: [hint(1, 'ke.h1', v, {}), hint(2, 'ke.h2', v, { show: true })], meta: { ab: 'II', competence: 'gleichung' } };
      }
    },
    check: (task, ans) => { const a = (ans || []).slice().sort((x, y) => x - y); return a.length === task.solution.length && a.every((x, i) => x === task.solution[i]) ? res(true) : res(false); },
    brief: ans => (ans || []).length + ' Karten',
    solve: task => task.solution,
    label: task => 'Gleich-Kette zu ' + task.data.s,
    praise: task => T('ke.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx); cur.sel = [];
      const chain = h('p', { class: 'd5-eq', 'aria-live': 'polite' });
      const btns = d.cards.map((c, i) => h('button', { type: 'button', class: 'btn d5-card', 'aria-pressed': 'false', text: c, onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i); draw(); } }));
      const draw = () => { btns.forEach((b, i) => { const on = cur.sel.includes(i); b.setAttribute('aria-pressed', String(on)); b.classList.toggle('is-sel', on); }); chain.textContent = cur.sel.length ? cur.sel.map(i => d.cards[i]).join(' = ') : ''; };
      cur.wrap.append(h('div', { class: 'd5-cards', role: 'group' }, btns), chain); cur.btns = btns; cur.drawK = draw;
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => cur.sel.slice(), { markEl: cur.wrap, onLock: () => { cur.locked = true; } }),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.sel = task.solution.slice(); cur.drawK(); } },
    resultText: resultText('ketten')
  };

  /* =====================================================================================================
     6  Symbolrätsel (AB III): Stufe 4 ein Symbol, Stufe 5 zwei Symbole – eindeutig lösbar (Prüfung im Generator)
     ===================================================================================================== */
  const SYM = ['🍎', '🍐', '🍌', '⭐', '🐟', '🌸'];
  const symbol = {
    generate(level, lp, rng) {
      const two = level === 5, [A, B] = rng.shuffle(SYM.slice()).slice(0, 2);
      for (;;) {
        const a = rng.int(2, 9), b = rng.int(1, 9), k = rng.int(2, 3);
        if (!two) {
          const sum = k * a, eq1 = Array(k).fill(A).join(' + ') + ' = ' + sum, v = { A, eqs: eq1, a };
          return { key: 'sy1' + A + k + a, kind: 'k' + k, prompt: T('sy.p1', v), data: { two, A, B, eqs: [eq1], scales: [[{ sym: A, n: k, w: a }], [{ n: sum, c: 1 }]], sol: a, ask: A, wrong: sum, vars: v }, answerType: 'number', solution: a, maxLen: 2,
            hints: [hint(1, 'sy.h1.1', v, {}), hint(2, 'sy.h2.1', Object.assign({ k, s: sum }, v), {})], meta: { ab: 'III', competence: 'symbol' } };
        }
        if (a === b) continue;
        // A + A = 2a; A + B = a + b → B = ? (eindeutig: aus der ersten Gleichung folgt A)
        const e1 = A + ' + ' + A + ' = ' + 2 * a, e2 = A + ' + ' + B + ' = ' + (a + b), v = { A, B, eqs: e1 + ' · ' + e2, a, b };
        // Eindeutigkeit durch Probieren aller Werte 0 … 20
        let n = 0; for (let x = 0; x <= 20; x++) for (let y = 0; y <= 20; y++) if (x + x === 2 * a && x + y === a + b) n++;
        if (n !== 1) continue;
        return { key: 'sy2' + A + B + a + b, kind: 'zwei', prompt: T('sy.p2', v), data: { two, A, B, eqs: [e1, e2], scales: [[{ sym: A, n: 2, w: a }], [{ n: 2 * a, c: 1 }], [{ sym: A, n: 1, w: a }, { sym: B, n: 1, w: b }], [{ n: a + b, c: 2 }]], sol: b, ask: B, wrong: a + b, other: a, vars: v },
          answerType: 'number', solution: b, maxLen: 2, hints: [hint(1, 'sy.h1.2', v, {}), hint(2, 'sy.h2.2', v, {})], meta: { ab: 'III', competence: 'symbol' } };
      }
    },
    check: (task, ans) => { const a = Number(ans), d = task.data; return a === task.solution ? res(true) : res(false, a === d.wrong || (d.other != null && a === d.other) ? 'SYMBOL_FALSCH' : undefined); },
    solve: task => task.solution,
    label: task => 'Symbolrätsel: ' + task.data.eqs.join(' · '),
    praise: task => T('sy.ok', Object.assign({ x: task.data.ask, n: task.solution }, task.data.vars)),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      const row = h('div', { class: 'd5-row' });
      for (let i = 0; i < d.scales.length; i += 2) row.append(h('figure', { class: 'd5-fig' }, scaleSvg(d.scales[i], d.scales[i + 1], { w: 400, h: 150 }), h('figcaption', { text: d.eqs[i / 2] })));
      cur.wrap.append(row);
    },
    resultText: resultText('symbol')
  };

  /* =====================================================================================================
     6b  Gleichungs-Waage mit Gewichtsstücken (Stufe 6, Brücke W-E5): ? + 200 g = 500 g
     ===================================================================================================== */
  const gewichte = {
    generate(level, lp, rng) {
      const k = 10 * rng.pick([10, 20, 25, 30, 50]), x = 10 * rng.int(5, (1000 - k) / 10), tot = x + k, v = { k: F(k), tot: F(tot), x: F(x) };
      return { key: 'gw' + x + ':' + k, kind: 'g' + (x % 4), prompt: T('gw.p', v), data: { x, k, tot, vars: v }, answerType: 'number', solution: x, maxLen: 4, unit: 'g',
        hints: [hint(1, 'gw.h1', v, {}), hint(2, 'gw.h2', v, {})], meta: { ab: 'II', competence: 'waage' } };
    },
    check: (task, ans) => { const a = Number(ans), d = task.data; return a === d.x ? res(true) : res(false, a === d.tot + d.k || a === d.tot ? 'GLEICH_ERGIBT' : undefined); },
    solve: task => task.solution,
    label: task => 'Gewichte: ? + ' + task.data.k + ' g = ' + task.data.tot + ' g',
    praise: task => T('gw.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      const box = h('div', { class: 'd5-bal' }); cur.wrap.append(box);
      cur.bl = new LA.Balance(box, { left: [{ g: d.x, name: '?', size: 2 }, { g: d.k }], right: [{ g: d.tot }], palette: null, interactive: false });
      cur.wrap.append(h('div', { class: 'd5-term', text: '? + ' + d.vars.k + ' g = ' + d.vars.tot + ' g' }));
      ctx.onLeave(() => cur.bl && cur.bl.destroy());
    },
    resultText: resultText('gewichte')
  };

  /* =====================================================================================================
     8  Gleich-Forscher (Fuchs, AB III)
     ===================================================================================================== */
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['ben', 'anzahl', 'warum']), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'ben') {
        const a = rng.int(2, 6), b = rng.int(2, 6), c = rng.int(1, 5), v = { k: a + ' + ' + b + ' = ' + (a + b) + ' + ' + c + ' = ' + (a + b + c), r1: a + ' + ' + b + ' = ' + (a + b), r2: (a + b) + ' + ' + c + ' = ' + (a + b + c) };
        const order = rng.shuffle(['a', 'b', 'c']);
        return { key: 'ben' + a + b + c + order.join(''), kind, prompt: T('fo.ben.p', v), data: { vars: v }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T('fo.ben.' + o, v) })),
          hints: [hint(1, 'fo.ben.h1', v, {}), hint(2, 'fo.ben.h2', v, {})], meta };
      }
      if (kind === 'anzahl') {
        const p = rng.int(2, 6), q = rng.int(2, 6), s = p + q, v = { p, q, s, n: s + 1 };
        return { key: 'anz' + p + q, kind, prompt: T('fo.anzahl.p', v), data: { s, vars: v }, answerType: 'number', solution: s + 1, maxLen: 2, hints: [hint(1, 'fo.anzahl.h1', v, {}), hint(2, 'fo.anzahl.h2', v, {})], meta };
      }
      const order = rng.shuffle(['a', 'b', 'c']), v = {};
      return { key: 'warum' + order.join(''), kind, prompt: T('fo.warum.p'), data: { vars: v }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T('fo.warum.' + o) })), hints: [hint(1, 'fo.warum.h1', v, {}), hint(2, 'fo.warum.h2', v, {})], meta };
    },
    check: (task, ans) => (task.answerType === 'number' ? (Number(ans) === task.solution ? res(true) : res(false)) : ans === 'a' ? res(true) : res(false, task.kind === 'ben' ? 'GLEICH_KETTE' : undefined)),
    solve: task => task.solution,
    label: task => 'Forscher: ' + task.kind,
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { mount(stage, ctx); if (task.kind === 'ben') cur.wrap.append(h('div', { class: 'd5-term', text: task.data.vars.k })); if (task.kind === 'anzahl') cur.wrap.append(h('div', { class: 'd5-term', text: '__ + __ = ' + task.data.vars.p + ' + ' + task.data.vars.q })); },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     7  Waagen-Duell (zu zweit): abwechselnd 1, 2 oder 3 Plättchen rechts dazulegen; wer das Gleichgewicht schafft, bekommt den Punkt
     ===================================================================================================== */
  function duell(box, ctx) {
    box.classList.add('d5-free');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), host = h('div', { class: 'd5-scalehost' }), eq = h('p', { class: 'd5-eq' }), ctrl = h('div', { class: 'd5-tools' }), score = h('p', { class: 'd5-score' });
    box.append(say, host, eq, ctrl, score);
    const st = { L: 0, R: 0, turn: 0, points: [0, 0], round: 0 };
    const pub = () => { LA.app.duell = JSON.parse(JSON.stringify(st)); };
    const draw = () => {
      host.replaceChildren(scaleSvg([{ n: st.L, c: 0 }], [{ n: st.R, c: 1 }], { w: 420, h: 210 }));
      eq.textContent = st.L + ' ' + (st.L === st.R ? '=' : st.L > st.R ? '>' : '<') + ' ' + st.R;
      score.textContent = T('du.stand', { a: st.points[0], b: st.points[1] });
      pub();
    };
    const round = () => {
      st.L = rng.int(9, 17); st.R = 0; st.turn = st.round % 2; st.over = false;
      say.textContent = T('du.p', { k: st.turn + 1 });
      ctrl.replaceChildren(...[1, 2, 3].map(n => h('button', { type: 'button', class: 'btn d5-put', 'data-n': n, text: T('du.leg', { n }), onclick: () => put(n) })));
      draw(); upd();
    };
    const upd = () => { for (const b of ctrl.querySelectorAll('.d5-put')) b.disabled = st.over || st.R + Number(b.dataset.n) > st.L; };
    const put = n => {
      st.R += n;
      if (st.R === st.L) { st.points[st.turn]++; st.over = true; st.round++; say.textContent = T('du.sieg', { k: st.turn + 1 }); ctrl.append(h('button', { type: 'button', class: 'btn btn-primary d5-next', text: T('du.weiter'), onclick: round })); }
      else { st.turn = 1 - st.turn; say.textContent = T('du.p', { k: st.turn + 1 }); }
      draw(); upd();
    };
    LA.shell.currentText = () => say.textContent;
    round();
  }

  LA.app = {
    val, txt, eqTxt, bothSides, split,                                              // für Tests
    modes: { waage, waagegleichung, stimmt, platzhalter, ketten, symbol, gewichte, duell: { free: duell }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
