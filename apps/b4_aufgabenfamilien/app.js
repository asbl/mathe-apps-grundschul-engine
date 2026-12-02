/* B4 Ergänzen, Unterschied, Umkehr- und Aufgabenfamilien – App-Karte B4 in LERNAPPS.md.
   Übungsformen: familie (Haus) · pfeil (Pfeilbild) · ergaenzen · unterschied (Streifen) · fremd · geschichte · quartett (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const near = (a, n) => (Math.abs(a - n) === 1 ? 'Z±1' : Math.abs(a - n) === 10 ? 'Z±10' : undefined);
  const eq = (x, op, y, z) => x + ' ' + op + ' ' + y + ' = ' + z;
  const ZR = { 1: 10, 2: 20, 3: 100, 4: 1000, 5: 10000, 6: 1000000 };
  const F = n => LA.fmt(n);
  const NAMES = ['Lea', 'Tom', 'Mia', 'Ben', 'Ela', 'Jan'], THINGS = ['Murmeln', 'Karten', 'Sticker', 'Perlen'];

  /** Zahlen einer Familie [a, b, s] mit a + b = s. equal: 'no' (a ≠ b) · 'only' (a = b) · sonst beliebig */
  function fam(level, lp, rng, equal) {
    for (;;) {
      let a, b;
      if (equal === 'only') { a = b = level === 1 ? rng.int(1, 5) : level === 2 ? rng.int(6, 10) : level === 3 ? (lp === 'F' ? 10 * rng.int(1, 5) : rng.int(11, 50)) : 10 * (lp === 'F' ? 10 * rng.int(1, 5) : rng.int(11, 50)); return [a, b, a + b]; }
      if (level === 1) { const s = rng.int(3, 10); a = rng.int(1, s - 1); b = s - a; }
      else if (level === 2) { const s = rng.int(11, 20); a = rng.int(2, Math.min(s - 2, lp === 'F' ? 10 : 18)); b = s - a; if (lp === 'F' && b > 10) continue; }
      else if (level >= 5) {                              // W-B4: bis 10 000 (Hunderter-Vielfache) und bis 1 000 000 (Zehntausender-Vielfache)
        const u = level === 5 ? 100 : 10000, s = lp === 'F' ? 10 * rng.int(3, 10) : rng.int(31, 100); a = rng.int(lp === 'F' ? 1 : 12, (lp === 'F' ? s / 10 - 1 : s - 12)) * (lp === 'F' ? 10 : 1); b = s - a; if (a <= 0 || b <= 0) continue; if (lp !== 'F' && (a % 10 === 0 || b % 10 === 0)) continue; if (lp === 'Fuchs' && a % 10 + b % 10 < 10) continue; a *= u; b *= u;
      } else {
        const u = level === 3 ? 1 : 10;
        if (lp === 'F') { const s = rng.int(3, 10); a = rng.int(1, s - 1) * 10 * u; b = s * 10 * u - a; }
        else { const s = rng.int(31, 100); a = rng.int(12, s - 12); b = s - a; const cross = a % 10 + b % 10 >= 10; if (lp === 'Fuchs' && !cross) continue; if (a % 10 === 0 || b % 10 === 0) continue; a *= u; b *= u; }
      }
      if (equal === 'no' && a === b) continue;
      return [a, b, a + b];
    }
  }
  /** alle verschiedenen Aufgaben einer Familie als [x, op, y, z] – bei gleichen Summanden nur zwei */
  function tasksOf(a, b, s) { return a === b ? [[a, '+', a, s], [s, '−', a, a]] : [[a, '+', b, s], [b, '+', a, s], [s, '−', a, b], [s, '−', b, a]]; }
  const tname = t => eq(t[0], t[1], t[2], t[3]);
  const isFamily = t => { const q = t.slice().sort((x, y) => x - y); return q[0] + q[1] === q[2]; };

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'b4-mat' }), zone = h('div', { class: 'b4-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [] };
    ctx.onLeave(() => zone.remove());
    return cur;
  }
  const doneInput = (entry, submit, getAnswer) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; } });
  /** Lücken-Zeilen: Ziffernblock rechts, die Zeilen stehen im Arbeitsbereich beim Material */
  function slotInput(entry, tpl, submit, maxLen, host) {
    tpl.maxLen = maxLen;
    const api = LA.inputs.slots(entry, tpl.length, submit, null, tpl), box = entry.querySelector('.slots');
    if (box) (host || cur.wrap).append(box);
    const sol = api.solution; api.solution = t => sol(t.solution);      // die Schale übergibt die Aufgabe
    return api;
  }
  /** Karten zum Antippen (mehrere wählbar) */
  function cards(labels, cls) {
    cur.sel = [];
    const btns = labels.map((l, i) => h('button', { type: 'button', class: 'btn b4-card', 'aria-pressed': 'false', text: l, onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }));
    cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
    cur.wrap.append(h('div', { class: 'b4-cards ' + (cls || ''), role: 'group' }, btns));
  }
  const house = (a, b, s, windows) => h('div', { class: 'b4-house' },
    h('div', { class: 'b4-roof', 'aria-label': T('fa.roof') + ' ' + a + ', ' + b + ', ' + s }, [a, b, s].map(x => h('span', { class: 'b4-roofnum', text: String(x) }))),
    h('div', { class: 'b4-windows' }, windows));

  /* =====================================================================================================
     1  Familie vervollständigen (P4, AB I): Haus mit drei Zahlen im Dach, vier Aufgaben in den Fenstern
     ===================================================================================================== */
  const familie = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || (rng.chance(0.15) ? 'gleich' : 'vier');
      const [a, b, s] = fam(level, lp, rng, kind === 'gleich' ? 'only' : 'no'), all = tasksOf(a, b, s);
      // gegeben: die erste Plusaufgabe (und bei vier Aufgaben eine Minusaufgabe); gesucht: Tausch- und Umkehraufgabe
      const given = kind === 'gleich' ? [all[0]] : [all[0], all[2]], miss = kind === 'gleich' ? [all[1]] : [all[1], all[3]];
      const v = { a, b, s, list: miss.map(tname).join(', ') }, full = { a, b, s, list: all.map(tname).join(', ') };
      return { key: 'fa' + a + ':' + b, kind, prompt: T(kind === 'gleich' ? 'fa.p.gleich' : 'fa.p'), data: { a, b, s, given, miss, vars: full }, answerType: 'component', solution: miss.map(t => [t[2], t[3]]),
        hints: [hint(1, kind === 'gleich' ? 'fa.h1.gleich' : 'fa.h1', v, {}), hint(2, 'fa.h2', v, {})], meta: { ab: 'I', competence: 'familie' } };
    },
    check(task, ans) {
      const d = task.data, rows = ans || [], good = (t, r) => r && r[0] === t[2] && r[1] === t[3];
      if (d.miss.every((t, i) => good(t, rows[i]))) return res(true);
      const mi = d.miss.findIndex(t => t[1] === '−');
      return res(false, !good(d.miss[mi], rows[mi]) ? 'UMKEHR_FALSCH' : undefined);
    },
    brief: (ans, task) => (ans || []).map((r, i) => { const t = task.data.miss[i]; return t ? eq(t[0], t[1], r[0], r[1]) : r.join(' '); }).join(', '),
    solve: task => task.solution,
    label: task => 'Familie ' + [task.data.a, task.data.b, task.data.s].join(', '),
    praise: task => T(task.kind === 'gleich' ? 'fa.ok.gleich' : 'fa.ok', task.data.vars),
    variant: (task, rng, lp) => familie.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.slotHost = h('div', { class: 'b4-window b4-open' });
      cur.wrap.append(house(d.a, d.b, d.s, d.given.map(t => h('div', { class: 'b4-window', text: tname(t) })).concat(cur.slotHost)));
    },
    input: (entry, task, submit) => slotInput(entry, task.data.miss.map(t => [String(t[0]), t[1], '_', '=', '_']), submit, 4, cur.slotHost),
    resultText: resultText('familie')
  };

  /* =====================================================================================================
     2  Pfeilbild umkehren (P2, AB I)
     ===================================================================================================== */
  const pfeil = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || (rng.chance(0.5) ? 'umkehr' : 'start'), [a, b, s] = fam(level, lp, rng), plus = rng.chance(0.5);
      // vorwärts: x op k = y
      const x = plus ? a : s, k = b, y = plus ? s : a, op = plus ? '+' : '−', rop = plus ? '−' : '+', v = { x, k, y, op, rop };
      const base = { kind, data: { x, k, y, op, rop, vars: v }, meta: { ab: 'I', competence: 'familie' }, hints: [hint(1, 'pf.h1.' + kind, v, {}), hint(2, 'pf.h2', v, { show: true })] };
      if (kind === 'umkehr') return Object.assign(base, { key: 'pu' + x + op + k, prompt: T('pf.p.umkehr'), answerType: 'component', solution: [[k, x]] });
      return Object.assign(base, { key: 'ps' + x + op + k, prompt: T('pf.p.start'), answerType: 'number', solution: x, maxLen: 4 });
    },
    check(task, ans) {
      const d = task.data, same = d.op === '+' ? d.y + d.k : d.y - d.k;      // dieselbe Richtung noch einmal statt zurück
      if (task.kind === 'umkehr') { const r = (ans || [])[0] || []; return r[0] === d.k && r[1] === d.x ? res(true) : res(false, r[1] === same || r[0] !== d.k ? 'UMKEHR_FALSCH' : near(r[1], d.x)); }
      const a = Number(ans);
      return a === d.x ? res(true) : res(false, a === same || a === d.y || a === d.k ? 'UMKEHR_FALSCH' : near(a, d.x));
    },
    brief: (ans, task) => (task.kind === 'umkehr' ? eq(task.data.y, task.data.rop, ((ans || [])[0] || [])[0], ((ans || [])[0] || [])[1]) : String(ans)),
    solve: task => task.solution,
    label: task => (task.kind === 'umkehr' ? 'Umkehraufgabe zu ' : 'Anfangszahl bei ') + (task.kind === 'umkehr' ? task.data.x : '_') + ' ' + task.data.op + ' ' + task.data.k + ' = ' + task.data.y,
    praise: task => T('pf.ok', task.data.vars),
    variant: (task, rng, lp) => pfeil.generate(task.level, lp, rng, task.kind),
    arrow: (from, label, to, back) => h('div', { class: 'b4-arrowrow' + (back ? ' is-back' : '') }, h('span', { class: 'b4-box', text: from }), h('span', { class: 'b4-arrow' }, h('span', { class: 'b4-arrowlabel', text: label })), h('span', { class: 'b4-box', text: to })),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.wrap.append(pfeil.arrow(task.kind === 'start' ? '?' : String(d.x), d.op + ' ' + d.k, String(d.y)));
      cur.back = h('div', { class: 'b4-backhost' }); cur.wrap.append(cur.back);
    },
    input: (entry, task, submit) => slotInput(entry, [[String(task.data.y), task.data.rop, '_', '=', '_']], submit, 4, cur.back),
    applyHint(hi, task) { const d = task.data; if ((hi.action || {}).show && task.kind === 'start') cur.back.replaceChildren(pfeil.arrow(String(d.y), d.rop + ' ' + d.k, String(d.x), true)); },
    afterOk(task) { const d = task.data; if (task.kind === 'start') cur.back.replaceChildren(pfeil.arrow(String(d.y), d.rop + ' ' + d.k, String(d.x), true)); },
    resultText: resultText('pfeil')
  };

  /* =====================================================================================================
     3  Ergänzen mit Plättchen oder Strahl (P1, AB I)
     ===================================================================================================== */
  /** Streifen aus Einheiten (bis 20) oder maßstäblicher Balken mit Beschriftung */
  function strip(n, cls, total, label, mark) {
    if (total <= 20) return h('div', { class: 'b4-strip ' + cls }, range(1, total).map(i => h('span', { class: 'b4-unit' + (i <= n ? ' is-on' : '') + (mark && i > mark[0] && i <= mark[1] ? ' is-diff' : '') + (i % 5 === 0 && i < total ? ' b4-gap' : '') })), h('span', { class: 'b4-striplabel', text: label }));
    const pct = x => (100 * x / total).toFixed(2) + '%';
    return h('div', { class: 'b4-bar ' + cls }, h('span', { class: 'b4-barfill', style: 'width:' + pct(n) }), mark ? h('span', { class: 'b4-bardiff', style: 'left:' + pct(mark[0]) + ';width:' + pct(mark[1] - mark[0]) }) : null, h('span', { class: 'b4-striplabel', text: label }));
  }
  const ergaenzen = {
    generate(level, lp, rng) {
      const [a, b, s] = fam(level, lp, rng), step = level === 4 ? 100 : level === 5 ? 1000 : level === 6 ? 100000 : 10, z = Math.ceil((a + 1) / step) * step, v = { a: F(a), b: F(b), s: F(s), z: F(z) };
      return { key: 'er' + a + ':' + s, prompt: T('er.p', v), data: { a, b, s, vars: v }, answerType: 'number', solution: b, maxLen: level >= 5 ? 7 : 4,
        hints: [hint(1, level >= 3 && z < s && a % step ? 'er.h1.zehner' : 'er.h1', v, {}), hint(2, 'er.h2', v, { show: true })], meta: { ab: 'I', competence: 'ergaenzen' } };
    },
    check(task, ans) { const a = Number(LA.unfmt(ans)), d = task.data; return a === d.b ? res(true) : res(false, a === d.s || a === d.a + d.s ? 'ERG_ALS_ZIEL' : near(a, d.b)); },
    solve: task => task.solution,
    label: task => task.data.a + ' + _ = ' + task.data.s,
    praise: task => T('er.ok', task.data.vars),
    draw(task, show) { const d = task.data; cur.wrap.replaceChildren(h('div', { class: 'b4-term', text: F(d.a) + ' + ? = ' + F(d.s) }), h('div', { class: 'b4-strips' }, strip(d.a, 'b4-red', d.s, '', show ? [d.a, d.s] : null), h('div', { class: 'b4-ends' }, h('span', { text: '0' }), h('span', { text: F(d.s) })))); },
    render(stage, task, ctx) { mount(stage, ctx); ergaenzen.draw(task, false); },
    applyHint(hi, task) { if ((hi.action || {}).show) ergaenzen.draw(task, true); },
    afterOk(task) { ergaenzen.draw(task, true); },
    resultText: resultText('ergaenzen')
  };

  /* =====================================================================================================
     4  Unterschied an Streifen (P1/P2, AB I): Vergleich, nicht Wegnehmen
     ===================================================================================================== */
  const unterschied = {
    generate(level, lp, rng) {
      let [x, y] = fam(level, lp, rng, 'no'); if (level <= 2) { const t = fam(level, lp, rng, 'no'); x = t[2]; y = t[0]; }
      const a = Math.max(x, y), b = Math.min(x, y), d = a - b, n = rng.shuffle(NAMES), v = { a, b, d, n1: n[0], n2: n[1], ding: rng.pick(THINGS) };
      return { key: 'un' + a + ':' + b, prompt: T('un.p', v), data: { a, b, d, vars: v }, answerType: 'number', solution: d, maxLen: 4,
        hints: [hint(1, 'un.h1', v, {}), hint(2, 'un.h2', v, { show: true })], meta: { ab: 'I', competence: 'unterschied' } };
    },
    check(task, ans) { const a = Number(ans), d = task.data; return a === d.d ? res(true) : res(false, a === d.a + d.b ? 'UNTERSCHIED_SUMME' : near(a, d.d)); },
    solve: task => task.solution,
    label: task => 'Unterschied zwischen ' + task.data.a + ' und ' + task.data.b,
    praise: task => T('un.ok', task.data.vars),
    draw(task, show) { const d = task.data, v = d.vars; cur.wrap.replaceChildren(h('div', { class: 'b4-strips' }, strip(d.a, 'b4-red', d.a, v.n1 + ': ' + d.a, show ? [d.b, d.a] : null), strip(d.b, 'b4-blue', d.a, v.n2 + ': ' + d.b)), h('p', { class: 'b4-info', text: show ? T('un.diff') + ': ' + d.d : '' })); },
    render(stage, task, ctx) { mount(stage, ctx); unterschied.draw(task, false); },
    applyHint(hi, task) { if ((hi.action || {}).show) unterschied.draw(task, true); },
    afterOk(task) { unterschied.draw(task, true); },
    resultText: resultText('unterschied')
  };

  /* =====================================================================================================
     5  Wer gehört nicht zur Familie? (P4, AB II)
     ===================================================================================================== */
  const fremd = {
    generate(level, lp, rng) {
      let a, b, s, c;
      for (;;) { [a, b, s] = fam(level, lp, rng, 'no'); const u = level === 3 && lp === 'F' ? 10 : 1, cs = range(1, s / u - 1).map(x => x * u).filter(x => x !== a && x !== b); if (cs.length) { c = rng.pick(lp === 'F' ? cs : cs.filter(x => Math.abs(x - a) <= 3 * u || Math.abs(x - b) <= 3 * u).concat(cs.slice(0, 1))); break; } }
      // Eindringling: eine richtige Aufgabe mit derselben größten Zahl, aber anderen Teilen
      const intr = rng.chance(0.5) ? [s, '−', c, s - c] : [c, '+', s - c, s], fam3 = rng.shuffle(tasksOf(a, b, s)).slice(0, 3), order = rng.shuffle(fam3.map(t => ({ value: 'f', t })).concat([{ value: 'x', t: intr }]));
      let f = 0; const choices = order.map(o => ({ value: o.value === 'x' ? 'x' : 'f' + (f++), label: tname(o.t) })), v = { a, b, s, x: tname(intr) };
      return { key: 'fr' + a + ':' + b + ':' + choices.map(c2 => c2.label).join('|'), prompt: T('fr.p', v), data: { a, b, s, intr, vars: v }, answerType: 'choice', solution: 'x', choices,
        hints: [hint(1, 'fr.h1', v, {}), hint(2, 'fr.h2', v, {})], meta: { ab: 'II', competence: 'familie' } };
    },
    check: (task, ans) => res(ans === 'x'),
    solve: task => task.solution,
    label: task => 'Nicht zur Familie ' + [task.data.a, task.data.b, task.data.s].join(', '),
    praise: task => T('fr.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.wrap.append(house(d.a, d.b, d.s, [])); },
    resultText: resultText('fremd')
  };

  /* =====================================================================================================
     6  Rechengeschichte zur Aufgabe wählen (P2, AB II, Darstellungswechsel)
     ===================================================================================================== */
  const geschichte = {
    generate(level, lp, rng) {
      const [a, b, s] = fam(level, lp, rng, 'no'), plus = rng.chance(0.5), n = rng.shuffle(NAMES), w = { n1: n[0], n2: n[1], ding: rng.pick(THINGS) };
      const st = (key, x, y) => T(key, Object.assign({ x, y }, w));
      const task = plus ? eq(a, '+', b, s) : eq(s, '−', b, a);
      // richtig: dieselben Zahlen in derselben Rolle · falsch: andere Aufgabe der Familie bzw. falscher Anfang
      const good = plus ? st('ge.dazu', a, b) : st(lp !== 'F' && rng.chance(0.35) ? 'ge.mehr' : 'ge.weg', s, b);
      const bad = plus ? [st('ge.weg', s, b), st('ge.dazu', s, b)] : [st('ge.dazu', a, b), st('ge.dazu', s, b)];
      const order = rng.shuffle(['a', 'b', 'c']), text = { a: good, b: bad[0], c: bad[1] }, v = { task, story: good };
      return { key: 'ge' + task + order.join('') + w.n1 + w.ding, prompt: T('ge.p', v), data: { a, b, s, plus, task, vars: v }, answerType: 'choice', solution: 'a',
        choices: order.map(o => ({ value: o, label: text[o] })), hints: [hint(1, plus ? 'ge.h1.plus' : 'ge.h1.minus', v, {}), hint(2, 'ge.h2', v, {})], meta: { ab: 'II', competence: 'geschichte' } };
    },
    check: (task, ans) => res(ans === 'a'),
    solve: task => task.solution,
    label: task => 'Geschichte zu ' + task.data.task,
    praise: task => T('ge.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'b4-term', text: task.data.task })); },
    resultText: resultText('geschichte')
  };

  /* =====================================================================================================
     7  Familien-Quartett (zu zweit): die vier Aufgaben einer Familie sammeln
     ===================================================================================================== */
  const QSETS = [[[3, 5, 8], [4, 9, 13], [6, 11, 17]], [[2, 7, 9], [5, 8, 13], [4, 12, 16]], [[3, 4, 7], [6, 9, 15], [8, 11, 19]]];
  function quartett(box, ctx) {
    box.classList.add('b4-quartett');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), score = [h('span', { class: 'b4-score' }), h('span', { class: 'b4-score' })], again = h('button', { type: 'button', class: 'btn btn-primary', text: T('qu.again'), hidden: true });
    const grid = h('div', { class: 'b4-qgrid' }), hands = [h('div', { class: 'b4-hand' }), h('div', { class: 'b4-hand' })];
    box.append(h('div', { class: 'b4-qtop' }, say, h('div', { class: 'b4-scores' }, score), again), grid, h('div', { class: 'b4-hands' }, hands));
    let cardsQ, fams, turn, pts, hand;
    const fname = f => fams[f].join(', ');
    const draw = () => {
      grid.replaceChildren(...cardsQ.map((c, i) => h('button', { type: 'button', class: 'btn b4-qcard' + (c.taken != null ? ' is-taken' : ''), disabled: c.taken != null, text: tname(c.t), onclick: () => take(i) })));
      score.forEach((s, p) => { s.textContent = T('qu.player', { p: p + 1, n: pts[p] }); s.classList.toggle('is-turn', p === turn && cardsQ.some(c => c.taken == null)); });
      hands.forEach((el, p) => el.replaceChildren(h('span', { class: 'b4-handlabel', text: T('qu.hand', { p: p + 1 }) }), ...cardsQ.filter(c => c.taken === p && c.f === hand[p]).map(c => h('span', { class: 'b4-chip', text: tname(c.t) }))));
      LA.app.quartett = { cards: cardsQ.map(c => ({ t: c.t.slice(), f: c.f, taken: c.taken })), fams: fams.map(f => f.slice()), turn, pts: pts.slice(), hand: hand.slice(), over: cardsQ.every(c => c.taken != null) };
    };
    /** Wer ist als Nächstes dran? Ein Kind ohne Familie setzt aus, wenn nur noch Karten der Familie des anderen Kindes liegen. */
    const pass = p => (hand[p] == null && hand[1 - p] != null && cardsQ.every(c => c.taken != null || c.f === hand[1 - p]) ? 1 - p : p);
    const take = i => {
      const c = cardsQ[i], p = turn;
      if (c.taken != null) return;
      if (hand[p] == null && hand[1 - p] === c.f) { say.textContent = T('qu.other') + ' ' + T('qu.turn', { p: p + 1 }); return; }      // kein Zug verbraucht
      if (hand[p] != null && hand[p] !== c.f) { turn = pass(1 - p); say.textContent = T('qu.miss', { f: fname(hand[p]) }) + ' ' + T('qu.turn', { p: turn + 1 }); draw(); return; }
      c.taken = p; hand[p] = c.f;
      const full = cardsQ.filter(x => x.f === c.f && x.taken === p).length === 4;
      if (full) { pts[p]++; hand[p] = null; }
      turn = pass(1 - p);
      if (cardsQ.every(x => x.taken != null)) { say.textContent = T('qu.end', { a: pts[0], b: pts[1] }); again.hidden = false; LA.feedback.tone(); }
      else say.textContent = (full ? T('qu.full', { p: p + 1, f: fname(c.f) }) : T('qu.take', { p: p + 1, f: fname(c.f) })) + ' ' + T('qu.turn', { p: turn + 1 });
      draw();
    };
    const start = () => {
      const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
      fams = rng.pick(QSETS);
      cardsQ = rng.shuffle(fams.flatMap((f, fi) => tasksOf(f[0], f[1], f[2]).map(t => ({ t, f: fi, taken: null }))));
      turn = 0; pts = [0, 0]; hand = [null, null]; again.hidden = true; say.textContent = T('qu.p') + ' ' + T('qu.turn', { p: 1 });
      draw();
    };
    again.onclick = start;
    start();
  }

  /* =====================================================================================================
     8  Familien-Forscher (Fuchs, AB III)
     ===================================================================================================== */
  const FO = ['zwei', 'anzahl', 'finde', 'dritte', 'doppelt'];
  const tri = t => t.join(', ');
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'zwei') {
        const a = rng.int(2, 10), order = rng.shuffle(['a', 'b', 'c']), v = { a, s: 2 * a };
        return { key: 'zwei' + a + order.join(''), kind, prompt: T('fo.zwei.p', v), data: { a, vars: v }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.zwei.' + o, v) })), hints: [hint(1, 'fo.zwei.h1', v, {}), hint(2, 'fo.zwei.h2', v, {})], meta };
      }
      if (kind === 'anzahl') {
        const [a, b, s] = fam(2, 'S', rng, rng.chance(0.5) ? 'only' : 'no'), all = tasksOf(a, b, s), v = { a, b, s, n: all.length, list: all.map(tname).join(', ') };
        return { key: 'anzahl' + a + ':' + b, kind, prompt: T('fo.anzahl.p', v), data: { a, b, s, vars: v }, answerType: 'number', solution: all.length, maxLen: 2,
          hints: [hint(1, 'fo.anzahl.h1', v, {}), hint(2, 'fo.anzahl.h2', v, {})], meta };
      }
      if (kind === 'finde' || kind === 'doppelt') {
        const list = [], has = t => list.some(q => tri(q) === tri(t)), nGood = rng.int(2, 4);
        for (let i = 0; list.length < 6 && i < 400; i++) {
          const good = list.length < nGood, f = fam(rng.int(1, 2), 'S', rng, kind === 'doppelt' ? (good ? 'only' : 'no') : undefined);
          const t = kind === 'finde' && !good ? [f[0], f[1], f[2] + rng.pick([-2, -1, 1, 2])] : f.slice();
          if (kind === 'finde' && !good && isFamily(t)) continue;
          if (!has(t)) list.push(t);
        }
        const order = rng.shuffle(list), ok = t => (kind === 'finde' ? isFamily(t) : t[0] === t[1]), sol = order.map((t, i) => (ok(t) ? i : -1)).filter(i => i >= 0), v = { list: sol.map(i => tri(order[i])).join(' · ') };
        return { key: kind + order.map(t => t.join('.')).join('-'), kind, prompt: T('fo.' + kind + '.p'), data: { triples: order, vars: v }, answerType: 'component', solution: sol,
          hints: [hint(1, 'fo.' + kind + '.h1', v, {}), hint(2, 'fo.' + kind + '.h2', v, { show: true })], meta };
      }
      let a, b;
      do { a = rng.int(6, 15); b = rng.int(2, a - 2); } while (a - b === b);
      const s = a + b, d = a - b, set = new Set([d, s]);
      for (const x of rng.shuffle([a, b, s + 1, s - 1, d + 1, d + 2, s + 2, 2 * a])) if (set.size < 6 && x > 0) set.add(x);
      const nums = [...set].sort((x, y) => x - y), v = { a, b, s, d };
      return { key: 'dritte' + a + ':' + b + ':' + nums.join('-'), kind, prompt: T('fo.dritte.p', v), data: { a, b, nums, vars: v }, answerType: 'multi', solution: [d, s],
        hints: [hint(1, 'fo.dritte.h1', v, {}), hint(2, 'fo.dritte.h2', v, {})], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'zwei') return res(ans === 'a');
      if (k === 'anzahl') return res(Number(ans) === task.solution);
      return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]));
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? (task.data.triples ? ans.map(i => tri(task.data.triples[i])).join(' · ') : ans.join(', ')) : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => ({ zwei: 'Begründe: Familie mit zwei Aufgaben', anzahl: 'Anzahl der Aufgaben der Familie ' + [task.data.a, task.data.b, task.data.s].join(', '), finde: 'Finde alle Familien', dritte: 'Finde alle dritten Zahlen zu ' + task.data.a + ' und ' + task.data.b, doppelt: 'Finde alle Familien mit zwei Aufgaben' }[task.kind]),
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'finde' || k === 'doppelt') cards(d.triples.map(tri), 'b4-grid');
      else if (k === 'zwei') cur.wrap.append(house(d.a, d.a, 2 * d.a, tasksOf(d.a, d.a, 2 * d.a).map(t => h('div', { class: 'b4-window', text: tname(t) }))));
      else if (k === 'anzahl') cur.wrap.append(house(d.a, d.b, d.s, []));
      else cur.wrap.append(h('div', { class: 'b4-house' }, h('div', { class: 'b4-roof' }, [d.a, d.b, '?'].map(x => h('span', { class: 'b4-roofnum', text: String(x) })))));
    },
    input(entry, task, submit) {
      if (task.kind === 'dritte') { const api = LA.inputs.multi(entry, task.data.nums, submit), sol = api.solution; api.solution = t => sol(t.solution); return api; }
      return doneInput(entry, submit, () => cur.sel.slice());
    },
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     9  Freunde-Blitz (W-B4, AB I): Zehnerfreunde → Hunderterfreunde (37 + 63) → Tausenderfreunde (370 + 630) → bis 1 000 000,
        mit Leitner-Kartei wie C3 (richtig und schnell → ein Fach weiter, falsch → Fach 1)
     ===================================================================================================== */
  /** Zielzahlen je Stufe: 1–2 Zehnerfreunde · 3 Hunderterfreunde · 4 Tausenderfreunde · 5 Tausender- und Zehntausenderfreunde (2450 + 7550) · 6 Hunderttausender- und Millionenfreunde */
  const TARGETS = { 1: [10], 2: [10], 3: [100], 4: [1000], 5: [1000, 10000], 6: [100000, 1000000] };
  /** Schritt der Karten: 10 → 1 · 100 → 1 · 1000 → 10 · 10 000 → 50 · 100 000 → 1000 · 1 000 000 → 5000 (je 9 bis 99 Karten) */
  const STEP = { 10: 1, 100: 1, 1000: 10, 10000: 50, 100000: 1000, 1000000: 5000 };
  let forcedNow = null;                                     // nur für Tests
  const now = () => (forcedNow != null ? forcedNow : Date.now());
  function kartei() { const s = LA.shell && LA.shell.session; return s && s.pdata ? { L: new LA.engine.Leitner(s.pdata.leitner), s } : null; }
  const frKey = (T0, a) => 'fr:' + T0 + ':' + a;
  const freunde = {
    generate(level, lp, rng) {
      const T0 = rng.pick(TARGETS[level]), st = STEP[T0], all = range(1, T0 / st - 1).map(k => k * st);
      const K = kartei();
      let a;
      if (K) {                                              // fällige Karten zuerst, niedrige Fächer vor hohen
        const day = LA.engine.Leitner.day(), c = K.L.cards; for (const x of all) K.L.add(frKey(T0, x), day);
        const order = rng.shuffle(all).sort((x, y) => { const p = c[frKey(T0, x)], q = c[frKey(T0, y)]; return (p.d > day) - (q.d > day) || p.b - q.b; });
        a = rng.pick(order.slice(0, 8));
      } else a = rng.pick(all);
      const b = T0 - a, v = { a: F(a), b: F(b), t: F(T0) };
      return { key: 'fr' + T0 + ':' + a, kind: 't' + T0, prompt: T('fb.p', v), data: { a, b, T: T0, vars: v }, answerType: 'number', solution: b, maxLen: 7, t0: now(),
        hints: [hint(1, 'fb.h1.' + (T0 <= 100 ? 'klein' : 'gross'), v, {}), hint(2, 'fb.h2', v, {})], meta: { ab: 'I', competence: 'ergaenzen' } };
    },
    check(task, ans) { const x = Number(LA.unfmt(ans)), d = task.data; return x === d.b ? res(true) : res(false, x === d.T || x === d.a ? 'ERG_ALS_ZIEL' : near(x, d.b)); },
    solve: task => task.solution,
    label: task => 'Freunde: ' + task.data.a + ' + _ = ' + task.data.T,
    praise: task => T('fb.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'b4-term', text: F(task.data.a) + ' + ? = ' + F(task.data.T) })); task.t0 = now(); },
    /** Kartei fortschreiben (einmal je Aufgabe, auch bei falscher Antwort) */
    onResult(task, r) {
      if (task.carded) return; task.carded = true;
      const K = kartei(); if (!K) return;
      const ok = r.result === 'ok', lp = LA.shell.lp, fast = ok && (lp === 'F' || now() - task.t0 < 5000), day = LA.engine.Leitner.day();
      K.L.answer(frKey(task.data.T, task.data.a), ok, fast, day);
      K.s.pdata.leitner = K.L.toJSON(); LA.shell.save();
      LA.app.kartei = K.L.count();
    },
    resultText: resultText('freunde')
  };

  LA.app = { modes: { familie, pfeil, ergaenzen, unterschied, fremd, geschichte, quartett: { free: quartett }, forscher, freunde }, fam, tasksOf, isFamily, QSETS, TARGETS, STEP, setNow: v => { forcedNow = v; } };
})(typeof globalThis !== 'undefined' ? globalThis : this);
