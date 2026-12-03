/* G2 Zufallslabor – App-Karte G2 in LERNAPPS.md.
   Übungsformen: sicher · wahrscheinlicher · bauen · vermuten · labor (frei) · rennen (zu zweit, frei) · fair · forscher
   Aufgaben entstehen mit dem Aufgaben-Zufall der Runde; jeder Versuch (Drehen, Ziehen, Würfeln, Serien) nutzt LA.Chance
   und damit crypto.getRandomValues – ohne festen Startwert. */
(function (g) {
  'use strict';
  const LA = g.LA, C = LA.Chance, CH = LA.Chart;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode) => (ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }));
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const COL = C.COLORS, cn = c => (COL[c] ? COL[c][0] : String(c)), adj = c => COL[c][2], hex = c => (COL[c] ? COL[c][1] : '#9db4c8');
  const NAMES = ['Ida', 'Ben', 'Samet', 'Lina', 'Ali', 'Mia'], ABC = 'ABCDEFGH';
  const ways = s => 6 - Math.abs(7 - s);
  const fill = (rng, counts) => rng.shuffle(Object.keys(counts).reduce((a, c) => a.concat(Array(counts[c]).fill(c)), []));
  const model = (kind, list) => (kind === 'jar' ? { kind, balls: list } : { kind, sectors: list });
  const countsOf = m => C.dist(m).count;
  const listCounts = (m, order) => (order || C.labels(m)).map(c => cn(c) + ' ' + (countsOf(m)[c] || 0)).join(', ');
  const cats = m => C.labels(m).map(l => ({ name: cn(l), color: hex(l) }));

  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'g2-mat' });
    stage.append(wrap);
    cur = { wrap, stage, ctx, parts: [] };
    ctx.onLeave(() => { cur.gone = true; for (const p of cur.parts) p.destroy(); });
    return cur;
  }
  const device = (m, opts, host) => { const d = new C(host || cur.wrap, Object.assign({ model: m }, opts)); cur.parts.push(d); cur.dev = d; return d; };
  const story = text => cur.wrap.prepend(h('div', { class: 'g2-story' }, h('p', { text })));
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.dev) cur.dev.setInteractive(false); if (onLock) onLock(); } });

  /* 1  Sicher – möglich – unmöglich (AB I) */
  const SOFT = { sicher: ['wahrscheinlich', 'moeglich'], unmoeglich: ['unwahrscheinlich', 'moeglich'] };
  const sicher = {
    generate(level, lp, rng) {
      const classes = level === 1 ? ['sicher', 'moeglich', 'unmoeglich'] : ['sicher', 'wahrscheinlich', 'unwahrscheinlich', 'unmoeglich'], kl = rng.pick(classes), kind = rng.pick(['jar', 'wheel']), n = kind === 'jar' ? rng.int(4, 8) : rng.pick(lp === 'F' ? [4, 6] : [4, 6, 8]), cols = rng.shuffle(C.ORDER), X = cols[0];
      for (;;) {
        const k = kl === 'sicher' ? n : kl === 'unmoeglich' ? 0 : rng.int(1, n - 1);
        if ((kl === 'wahrscheinlich' && k * 2 <= n) || (kl === 'unwahrscheinlich' && k * 2 >= n)) continue;
        const counts = {}; if (k) counts[X] = k; let rest = n - k; if (rest) { const two = rest >= 2 && rng.chance(0.5), a = two ? rng.int(1, rest - 1) : rest; counts[cols[1]] = a; if (rest - a) counts[cols[2]] = rest - a; }
        const m = model(kind, fill(rng, counts)), v = { k, n, c: cn(X), adj: adj(X), kl: T('kl.' + kl) };
        return { key: 'si' + kind + n + X + k + (m.balls || m.sectors).join('').length + classes.length + Object.keys(counts).join(''), prompt: T('si.p'), data: { model: m, X, k, n, kl, event: T('ev.' + kind, v), vars: v }, answerType: 'choice', solution: kl, choices: classes.map(x => ({ value: x, label: T('kl.' + x) })), hints: [hint(1, 'si.h1.' + kind, v, { hl: true }), hint(2, 'si.h2', v, { hl: true })], meta: { ab: 'I', competence: 'einschaetzen' } };
      }
    },
    check(task, ans) { const s = task.solution; if (ans === s) return res(true); return res(false, (SOFT[ans] && SOFT[ans].includes(s)) || (SOFT[s] && SOFT[s].includes(ans)) ? 'SICHER_MOEGLICH' : undefined); },
    brief: ans => T('kl.' + ans),
    solve: task => task.solution,
    label: task => task.data.event + ' (' + task.data.k + ' von ' + task.data.n + ': ' + task.data.vars.kl + ')',
    praise: task => T('si.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); device(d.model, { interactive: false }); story(d.event); },
    applyHint(hi, task) { if ((hi.action || {}).hl) cur.dev.highlight(task.data.X); },
    resultText: resultText('sicher')
  };

  /* 2  Was ist wahrscheinlicher? (AB II) */
  const wahrscheinlicher = {
    generate(level, lp, rng) {
      const cols = rng.shuffle(C.ORDER), X = cols[0], Y = cols[1], meta = { ab: 'II', competence: 'einschaetzen' };
      if (level === 2) {
        for (;;) {
          const kind = rng.pick(['jar', 'wheel']), n = kind === 'jar' ? rng.int(5, 8) : rng.pick([6, 8]), eq = lp !== 'F' && rng.chance(0.2), k1 = rng.int(1, n - 1), k2 = eq ? k1 : rng.int(1, n - 1), rest = n - k1 - k2;
          if (rest < 0 || (!eq && k1 === k2) || (lp === 'F' && Math.abs(k1 - k2) < 2)) continue;
          const counts = { [X]: k1, [Y]: k2 }; if (rest) counts[cols[2]] = rest;
          const m = model(kind, fill(rng, counts)), v = { c1: cn(X), c2: cn(Y), k1, k2, n }, sol = k1 > k2 ? X : k2 > k1 ? Y : 'gleich';
          return { key: 'wa' + kind + n + X + k1 + Y + k2, prompt: T('wa.p'), data: { kind: 'farben', model: m, X, Y, vars: v }, answerType: 'choice', solution: sol, choices: [{ value: X, label: cn(X) }, { value: Y, label: cn(Y) }, { value: 'gleich', label: T('wa.gleich') }], hints: [hint(1, 'wa.h1', v, {}), hint(2, 'wa.h2', v, {})], meta };
        }
      }
      for (;;) {
        const cas = rng.pick(lp === 'F' ? ['total'] : lp === 'S' ? ['total', 'same', 'half'] : ['same', 'half', 'share', 'share']);
        let k1, n1, k2, n2;
        if (cas === 'total') { n1 = n2 = rng.int(4, 8); k1 = rng.int(1, n1 - 1); k2 = rng.int(1, n1 - 1); if (k1 === k2) continue; }
        else if (cas === 'same') { k1 = k2 = rng.int(1, 3); n1 = rng.int(k1 + 1, 8); n2 = rng.int(k1 + 1, 8); if (n1 === n2) continue; }
        else if (cas === 'half') { [k1, n1, k2, n2] = rng.pick([[1, 2, 2, 4], [1, 2, 3, 6], [2, 4, 3, 6], [1, 3, 2, 6], [1, 4, 2, 8], [2, 4, 4, 8], [1, 2, 4, 8], [3, 6, 4, 8]]); if (rng.chance(0.5)) [k1, n1, k2, n2] = [k2, n2, k1, n1]; }
        else { k1 = rng.int(1, 4); n1 = rng.int(k1 + 1, 6); k2 = rng.int(k1 + 1, 6); n2 = rng.int(k2 + 1, 8); if (k1 * n2 <= k2 * n1) continue; if (rng.chance(0.5)) [k1, n1, k2, n2] = [k2, n2, k1, n1]; }
        const a = fill(rng, { [X]: k1, [Y]: n1 - k1 }), b = fill(rng, { [X]: k2, [Y]: n2 - k2 }), sol = k1 * n2 > k2 * n1 ? 'A' : k1 * n2 < k2 * n1 ? 'B' : 'gleich', v = { adj: adj(X), k1, n1, k2, n2 }; v.why = T('wa.why.' + cas, v);
        return { key: 'wag' + X + [k1, n1, k2, n2].join('.'), prompt: T('wa.p.glas', v), data: { kind: 'glaeser', cas, A: model('jar', a), B: model('jar', b), X, k1, n1, k2, n2, vars: v }, answerType: 'choice', solution: sol, choices: ['A', 'B', 'gleich'].map(x => ({ value: x, label: T('wa.' + x) })), hints: [hint(1, 'wa.h1.glas', v, {}), hint(2, 'wa.h2.glas', v, {})], meta };
      }
    },
    check(task, ans) {
      const d = task.data; if (ans === task.solution) return res(true);
      if (d.kind === 'glaeser') { const byCount = d.k1 > d.k2 ? 'A' : d.k2 > d.k1 ? 'B' : 'gleich'; if (ans === byCount) return res(false, 'ANZAHL_STATT_ANTEIL'); }
      return res(false, ans === 'gleich' ? 'GLEICHVERTEILUNG' : undefined);
    },
    brief: (ans, task) => (ans === 'gleich' ? T('wa.gleich') : task.data.kind === 'glaeser' ? T('wa.' + ans) : cn(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data, v = d.vars; return d.kind === 'farben' ? 'Wahrscheinlicher: ' + v.c1 + ' (' + v.k1 + ' von ' + v.n + ') oder ' + v.c2 + ' (' + v.k2 + ' von ' + v.n + ')' : 'Zwei Gläser: ' + v.k1 + ' von ' + v.n1 + ' und ' + v.k2 + ' von ' + v.n2; },
    praise: task => T(task.data.kind === 'farben' ? 'wa.ok' : 'wa.ok.glas', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      if (d.kind === 'farben') return void device(d.model, { interactive: false });
      const row = h('div', { class: 'g2-pair' }); cur.wrap.append(row);
      ['A', 'B'].forEach(k => { const bx = h('div', { class: 'g2-pairbox' }, h('b', { text: T('wa.' + k) })); row.append(bx); device(d[k], { interactive: false, size: 190 }, bx); });
    },
    resultText: resultText('wahrscheinlicher')
  };

  /* 3  Glücksrad bauen (AB II) */
  const COND = {
    meist: (c, X, Y, n, pal) => pal.every(p => p === X || (c[p] || 0) < (c[X] || 0)),
    gleich: (c, X, Y) => (c[X] || 0) >= 1 && (c[X] || 0) === (c[Y] || 0),
    unmoeglich: (c, X) => !(c[X] || 0),
    sicher: (c, X, Y, n) => (c[X] || 0) === n,
    selten: (c, X, Y, n, pal) => (c[X] || 0) >= 1 && pal.some(p => p !== X && (c[p] || 0) > 0) && pal.every(p => p === X || !(c[p] || 0) || c[p] > c[X]),
    doppelt: (c, X, Y) => (c[Y] || 0) >= 1 && (c[X] || 0) === 2 * (c[Y] || 0)
  };
  const condOk = (d, sectors) => { const c = {}; for (const s of sectors) c[s] = (c[s] || 0) + 1; return COND[d.cond](c, d.X, d.Y, d.n, d.palette); };
  const bauen = {
    generate(level, lp, rng) {
      const n = level === 2 ? (lp === 'F' ? 4 : lp === 'S' ? 6 : 8) : (lp === 'F' ? 6 : 8), palette = C.ORDER.slice(0, level === 2 ? 3 : 4), cond = rng.pick(level === 2 ? (lp === 'F' ? ['meist', 'sicher', 'unmoeglich'] : ['meist', 'gleich', 'unmoeglich', 'sicher']) : (lp === 'F' ? ['meist', 'gleich', 'unmoeglich'] : ['selten', 'doppelt', 'gleich', 'meist'])), [X, Y, Z] = rng.shuffle(palette);
      const d = { n, palette, cond, X, Y };
      const ex = cond === 'meist' ? fill(rng, { [X]: n - 2, [Y]: 1, [Z]: 1 }) : cond === 'gleich' ? fill(rng, n === 4 ? { [X]: 2, [Y]: 2 } : { [X]: 2, [Y]: 2, [Z]: n - 4 }) : cond === 'unmoeglich' ? fill(rng, { [Y]: Math.ceil(n / 2), [Z]: Math.floor(n / 2) }) : cond === 'sicher' ? Array(n).fill(X) : cond === 'selten' ? fill(rng, { [X]: 1, [Y]: n - 1 }) : fill(rng, { [X]: 2, [Y]: 1, [Z]: n - 3 });
      let start; do start = Array.from({ length: n }, () => rng.pick(palette)); while (condOk(d, start));
      const v = { c: cn(X), c2: cn(Y), list: listCounts({ kind: 'wheel', sectors: ex }, palette) };
      return { key: 'ba' + cond + n + X + Y + start.join('').length + start.map(s => s[0]).join(''), prompt: T('ba.p.' + cond, v), data: Object.assign(d, { start, ex, vars: v }), answerType: 'component', solution: ex, hints: [hint(1, 'ba.h1', v, {}), hint(2, 'ba.h2', v, { show: true })], meta: { ab: 'II', competence: 'versuche' } };
    },
    check(task, ans) { return res(ans.length === task.data.n && ans.every(s => task.data.palette.includes(s)) && condOk(task.data, ans)); },
    brief: (ans, task) => listCounts({ kind: 'wheel', sectors: ans }, task.data.palette),
    solve: task => task.data.ex.slice(),
    label: task => 'Glücksrad bauen (' + task.data.n + ' Felder): ' + task.prompt.replace('Baue ein Glücksrad: ', ''),
    praise: task => T('ba.ok', { list: listCounts({ kind: 'wheel', sectors: cur && cur.task === task && cur.dev ? cur.dev.getValue().model.sectors : task.data.ex }, task.data.palette) }),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx); cur.task = task;
      const dev = device({ kind: 'wheel', sectors: d.start }, { edit: true, palette: d.palette, size: 250 }), count = h('p', { class: 'g2-count', 'aria-live': 'polite' }), spin = h('button', { type: 'button', class: 'btn g2-spin', text: T('ba.spin'), onclick: () => { if (!cur.busy) { cur.busy = true; dev.try().then(() => { cur.busy = false; }); } } });
      const upd = () => { count.textContent = T('ba.count', { list: listCounts(dev.getValue().model, d.palette) }); LA.app.sectors = dev.getValue().model.sectors.slice(); };
      dev.on('change', upd); cur.wrap.append(count, spin); upd();
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.dev.getValue().model.sectors.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.locked = true; cur.dev.setInteractive(false); cur.dev.animateSolution([{ model: { kind: 'wheel', sectors: task.data.ex } }]); } },
    resultText: resultText('bauen')
  };

  /* 4  Vermuten – Versuch – Vergleich (AB II): erst vermuten, dann laufen 100 echte Versuche */
  function runSeries(m, n, chart, out) {
    const labs = C.labels(m), total = labs.map(() => 0); let done = 0;
    const step = () => { if (cur.gone || !chart.host.isConnected) return; const part = C.series(m, n / 10); part.forEach((x, i) => { total[i] += x; }); done += n / 10; chart.setValues(total, true); LA.app.series = total.slice(); if (done < n) g.setTimeout(step, 70); else out.textContent = T('ve.result', { list: labs.map((l, i) => cn(l) + ' ' + total[i]).join(', ') }); };
    step();
  }
  const vermuten = {
    generate(level, lp, rng) {
      const q = lp === 'F' ? 'oft' : rng.pick(['oft', 'oft', 'selten']), kind = rng.pick(q === 'oft' ? ['wheel', 'jar', 'die'] : ['wheel', 'jar']), cols = rng.shuffle(C.ORDER);
      let m, top, k, n;
      if (kind === 'die') { const f = rng.shuffle([1, 2, 3, 4, 5, 6]), four = rng.chance(0.5); m = { kind: 'die', faces: (four ? [f[0], f[0], f[0], f[0], f[1], f[2]] : [f[0], f[0], f[0], f[1], f[2], f[3]]).sort((a, b) => a - b) }; top = String(f[0]); k = four ? 4 : 3; n = 6; }
      else { n = 8; const counts = q === 'oft' ? rng.pick([{ [cols[0]]: 4, [cols[1]]: 2, [cols[2]]: 2 }, { [cols[0]]: 5, [cols[1]]: 2, [cols[2]]: 1 }, { [cols[0]]: 6, [cols[1]]: 1, [cols[2]]: 1 }]) : { [cols[0]]: 1, [cols[1]]: rng.pick([3, 4]), [cols[2]]: 0 }; if (q === 'selten') counts[cols[2]] = 7 - counts[cols[1]]; m = model(kind, fill(rng, counts)); top = cols[0]; k = counts[cols[0]]; }
      const labs = C.labels(m), v = { c: cn(top), k, n };
      return { key: 've' + q + kind + (m.faces || m.balls || m.sectors).slice().sort().join(''), prompt: T('ve.p.' + q), data: { model: m, q, top, vars: v }, answerType: 'choice', solution: top, choices: labs.map(l => ({ value: l, label: cn(l) })), hints: [hint(1, 've.h1', v, {}), hint(2, 've.h2', v, { run: true })], meta: { ab: 'II', competence: 'versuche' } };
    },
    check(task, ans) { return res(ans === task.solution); },
    brief: ans => cn(ans),
    solve: task => task.solution,
    label: task => 'Vermuten (' + (task.data.q === 'oft' ? 'am häufigsten' : 'am seltensten') + '): ' + listCounts(task.data.model),
    praise: task => T('ve.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx); cur.wrap.classList.add('g2-two');
      device(d.model, { interactive: false, size: 200 });
      const side = h('div', { class: 'g2-side' }), out = h('p', { class: 'g2-result', 'aria-live': 'polite' }); cur.wrap.append(side);
      cur.chart = new CH(side, { cats: cats(d.model), values: C.labels(d.model).map(() => 0), step: 5, rows: 10, title: T('ve.run'), interactive: false }); cur.parts.push(cur.chart); side.append(out);
      cur.run = () => { if (cur.ran) return; cur.ran = true; runSeries(d.model, 100, cur.chart, out); };
    },
    onResult(task, r) { if (r.result === 'ok' && cur.run) cur.run(); },
    applyHint(hi) { if ((hi.action || {}).run) cur.run(); },
    resultText: resultText('vermuten')
  };

  /* Frei experimentieren: Gerät wählen, Einzelversuch mit Bewegung, Serien mit mitlaufendem Diagramm */
  const LAB = { die: { kind: 'die' }, sum2: { kind: 'sum2' }, coin: { kind: 'coin' }, wheel: { kind: 'wheel', sectors: ['rot', 'rot', 'blau', 'rot', 'gelb', 'rot', 'blau', 'gelb'] }, jar: { kind: 'jar', balls: ['rot', 'rot', 'rot', 'blau', 'blau', 'gelb'] } };
  function labor(box, ctx) {
    box.classList.add('g2-free');
    const say = h('p', { class: 'prompt', text: T('la.p') }), kinds = h('div', { class: 'g2-kinds', role: 'group' }), devHost = h('div', { class: 'g2-dev' }), runs = h('div', { class: 'g2-runs', role: 'group' }), info = h('p', { class: 'g2-info', 'aria-live': 'polite' }), chHost = h('div', { class: 'g2-chart' }), reset = h('button', { type: 'button', class: 'btn g2-reset', text: T('la.reset') });
    box.append(h('div', { class: 'g2-left' }, say, kinds, devHost, runs, reset), h('div', { class: 'g2-right' }, chHost, info));
    let st, dev = null, ch = null, busy = false;
    const draw = last => { ch.setValues(st.counts, true); const n = st.counts.reduce((a, b) => a + b, 0); info.textContent = T('la.total', { n }) + (last != null ? ' · ' + T('la.last', { x: cn(last) }) : ''); LA.app.labor = { kind: st.kind, counts: st.counts.slice(), total: n, last: last != null ? last : null }; };
    const fresh = () => { const m = dev.getValue().model, labs = C.labels(m.kind === 'wheel' ? { kind: 'wheel', sectors: C.ORDER.slice(0, 3) } : m); st.model = m; st.labs = labs; st.counts = labs.map(() => 0); if (ch) ch.destroy(); chHost.classList.toggle('g2-wide', labs.length > 6); ch = new CH(chHost, { cats: labs.map(l => ({ name: cn(l), color: hex(l) })), values: st.counts, step: 1, rows: 10, interactive: false }); draw(null); };
    const start = kind => { st = { kind }; if (dev) dev.destroy(); dev = new C(devHost, { model: LAB[kind], edit: kind === 'wheel', palette: C.ORDER.slice(0, 3), size: 190 }); dev.on('change', () => { if (!busy) fresh(); });
      kinds.replaceChildren(...Object.keys(LAB).map(k => h('button', { type: 'button', class: 'btn g2-kind' + (k === kind ? ' is-sel' : ''), 'aria-pressed': String(k === kind), 'data-k': k, text: T('la.' + k), onclick: () => { if (!busy) start(k); } }))); fresh(); };
    const add = label => { st.counts[st.labs.indexOf(label)]++; };
    runs.append(...[1, 10, 100, 1000].map(n => h('button', { type: 'button', class: 'btn g2-run', 'data-n': String(n), text: n === 1 ? T('la.one') : T('la.n', { n }), onclick: () => {
      if (busy) return;
      if (n === 1) { busy = true; dev.try().then(out => { busy = false; if (out == null) return; add(out); draw(out); }); return; }
      const m = dev.getValue().model, labs = C.labels(m), part = C.series(m, n); labs.forEach((l, i) => { st.counts[st.labs.indexOf(l)] += part[i]; }); draw(null);
    } })));
    reset.onclick = () => { if (!busy) fresh(); };
    if (ctx.onLeave) ctx.onLeave(() => { if (dev) dev.destroy(); if (ch) ch.destroy(); });
    start('die');
  }

  /* 5  Augensummen-Rennen (zu zweit): Pferde 2–12, das Pferd mit der gewürfelten Summe läuft ein Feld; Ziel bei 10 */
  function rennen(box, ctx) {
    box.classList.add('g2-free');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), picks = h('div', { class: 'g2-picks' }), devHost = h('div', { class: 'g2-dev' }), chHost = h('div', { class: 'g2-chart g2-wide' }), why = h('div', { class: 'g2-why' });
    const roll = h('button', { type: 'button', class: 'btn btn-primary g2-roll', text: T('re.roll') }), roll10 = h('button', { type: 'button', class: 'btn g2-roll10', text: T('re.roll10') }), fresh = h('button', { type: 'button', class: 'btn g2-new', text: T('re.new') });
    box.append(h('div', { class: 'g2-left' }, say, picks, devHost, h('div', { class: 'g2-runs' }, roll, roll10, fresh)), h('div', { class: 'g2-right' }, chHost, why));
    const SUMS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; let st, dev = null, ch = null, busy = false;
    const pub = () => { LA.app.rennen = { pos: st.pos.slice(), picks: st.picks.slice(), over: st.over, winner: st.winner, rolls: st.rolls }; };
    const draw = () => {
      picks.replaceChildren(...[0, 1].map(k => h('div', { class: 'g2-pickrow', role: 'group', 'aria-label': T(k ? 're.k2' : 're.k1') }, h('b', { text: T(k ? 're.k2' : 're.k1') }), SUMS.map(s => { const b = h('button', { type: 'button', class: 'btn g2-horse' + (st.picks[k] === s ? ' is-sel' : ''), 'aria-pressed': String(st.picks[k] === s), 'aria-label': T('re.pick', { k: T(k ? 're.k2' : 're.k1'), n: s }), text: String(s), onclick: () => { if (st.rolls || busy) return; st.picks[k] = s; draw(); } }); b.disabled = !!st.rolls; return b; }))));
      ch.setState({ values: st.pos, cats: SUMS.map(s => ({ name: String(s) + (st.picks[0] === s ? ' ①' : '') + (st.picks[1] === s ? ' ②' : ''), color: st.winner === s ? '#4c9f50' : st.picks.includes(s) ? '#f08a24' : '#9db4c8' })) });
      roll.disabled = roll10.disabled = st.over; why.hidden = !st.over; pub();
    };
    const move = (a, b) => { const s = a + b; st.rolls++; st.pos[s - 2]++; if (st.pos[s - 2] >= 10) { st.over = true; st.winner = s; say.textContent = T('re.win', { s }); LA.feedback.tone(); } else say.textContent = T('re.sum', { a, b, s }); };
    const start = () => { st = { pos: SUMS.map(() => 0), picks: [7, 6], over: false, winner: null, rolls: 0 }; if (dev) dev.destroy(); if (ch) ch.destroy(); dev = new C(devHost, { model: { kind: 'sum2' }, size: 150 }); ch = new CH(chHost, { cats: SUMS.map(s => ({ name: String(s) })), values: st.pos, step: 1, rows: 10, interactive: false }); say.textContent = T('re.p');
      why.replaceChildren(h('b', { text: T('re.why') }), h('table', { class: 'g2-table' }, h('tbody', {}, h('tr', {}, SUMS.map(s => h('th', { text: String(s) }))), h('tr', {}, SUMS.map(s => h('td', { text: String(ways(s)) })))))); draw(); };
    roll.onclick = () => { if (busy || st.over) return; busy = true; dev.try().then(() => { busy = false; const p = dev.pair; if (!p) return; move(p[0], p[1]); draw(); }); };
    roll10.onclick = () => { if (busy || st.over) return; for (let i = 0; i < 10 && !st.over; i++) move(C.int(6) + 1, C.int(6) + 1); draw(); };
    fresh.onclick = () => { if (!busy) start(); };
    if (ctx.onLeave) ctx.onLeave(() => { if (dev) dev.destroy(); if (ch) ch.destroy(); });
    start();
  }

  /* 6  Ist das Spiel fair? (AB III) */
  const SETS = { even: [2, 4, 6], odd: [1, 3, 5], low: [1, 2, 3], high: [4, 5, 6], two: [1, 2], four: [3, 4, 5, 6], six: [6], one: [1], big: [5, 6], small: [1, 2, 3, 4] };
  const PAIRS = [['even', 'odd'], ['low', 'high'], ['two', 'four'], ['six', 'one'], ['big', 'small'], ['two', 'big'], ['one', 'big'], ['six', 'low'], ['odd', 'six'], ['two', 'high']];
  const fair = {
    generate(level, lp, rng) {
      const type = rng.pick(lp === 'F' ? ['farbe', 'wuerfel'] : lp === 'S' ? ['farbe', 'wuerfel', 'wuerfel', 'summe'] : ['farbe', 'wuerfel', 'summe', 'summe']); let m, a, b, ka, kb, n, key;
      if (type === 'farbe') { const kind = rng.pick(['jar', 'wheel']), cols = rng.shuffle(C.ORDER); n = rng.pick([6, 8]); ka = rng.int(1, 3); kb = rng.chance(0.4) ? ka : rng.int(1, 3); const counts = { [cols[0]]: ka, [cols[1]]: kb }; if (n - ka - kb) counts[cols[2]] = n - ka - kb; m = model(kind, fill(rng, counts)); a = cn(cols[0]); b = cn(cols[1]); key = kind + n + cols[0] + ka + cols[1] + kb; }
      else if (type === 'wuerfel') { let p = rng.pick(PAIRS); if (rng.chance(0.5)) p = [p[1], p[0]]; m = { kind: 'die' }; n = 6; ka = SETS[p[0]].length; kb = SETS[p[1]].length; a = T('fa.' + p[0]); b = T('fa.' + p[1]); key = p.join('-'); }
      else { let sa, sb; do { sa = rng.int(2, 12); sb = rng.chance(0.4) ? 14 - sa : rng.int(2, 12); } while (sa === sb); m = { kind: 'sum2' }; n = 36; ka = ways(sa); kb = ways(sb); a = T('fa.sum', { s: sa }); b = T('fa.sum', { s: sb }); key = 's' + sa + '-' + sb; }
      const v = { a, b, ka, kb, n };
      return { key: 'fa' + type + key, prompt: T('fa.p'), data: { type, model: m, ka, kb, n, rule: T('fa.rule', v), vars: v }, answerType: 'choice', solution: ka === kb ? 'fair' : ka > kb ? 'A' : 'B', choices: ['fair', 'A', 'B'].map(x => ({ value: x, label: T('fa.' + x) })), hints: [hint(1, 'fa.h1', v, {}), hint(2, 'fa.h2', v, {})], meta: { ab: 'III', competence: 'fair' } };
    },
    check(task, ans) { return ans === task.solution ? res(true) : res(false, ans === 'fair' ? 'GLEICHVERTEILUNG' : undefined); },
    brief: ans => T('fa.' + ans),
    solve: task => task.solution,
    label: task => 'Fair? ' + task.data.rule + ' (' + task.data.ka + ' und ' + task.data.kb + ' von ' + task.data.n + ')',
    praise: task => T('fa.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); device(d.model, { interactive: false, size: 200 }); story(d.rule); },
    resultText: resultText('fair')
  };

  /* 7  Zufalls-Fuchs (AB III) */
  const FO = ['erfinde', 'erfindesumme', 'summen', 'begruende', 'wieviele'];
  const subsetFor = (target, pool) => { let best = null; for (let mask = 1; mask < (1 << pool.length); mask++) { const sel = pool.filter((_, i) => mask & (1 << i)); if (sel.reduce((x, s) => x + ways(s), 0) === target && (!best || sel.length < best.length)) best = sel; } return best; };
  const pairName = p => p[0] + ' und ' + p[1];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'erfinde') { const [a, b] = rng.shuffle([1, 2, 3, 4, 5, 6]), rest = [1, 2, 3, 4, 5, 6].filter(x => x !== a && x !== b), A = [a, rest[0], rest[1]].sort((x, y) => x - y), B = [b, rest[2], rest[3]].sort((x, y) => x - y), v = { a, b, la: A.join(', '), lb: B.join(', '), k: 3 }; return { key: 'erfinde' + a + b, kind, prompt: T('fo.erfinde.p'), data: { a, b, story: T('fo.erfinde.s', v), vars: v }, answerType: 'component', solution: { A, B }, hints: [hint(1, 'fo.erfinde.h1', v, {}), hint(2, 'fo.erfinde.h2', v, { show: true })], meta }; }
      if (kind === 'erfindesumme') { const a = rng.pick([5, 6, 7, 8, 9]), w = ways(a), B = subsetFor(w, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(s => s !== a)), v = { a, w, lb: B.join(', ') }; return { key: 'erfindesumme' + a, kind, prompt: T('fo.erfindesumme.p'), data: { a, w, story: T('fo.erfindesumme.s', v), vars: v }, answerType: 'component', solution: { A: [a], B }, hints: [hint(1, 'fo.erfindesumme.h1', v, { table: true }), hint(2, 'fo.erfindesumme.h2', v, { show: true })], meta }; }
      if (kind === 'summen') {
        const s = rng.int(5, 9), good = [], bad = []; for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) { if (a + b === s) good.push([a, b]); else if (Math.abs(a + b - s) === 1) bad.push([a, b]); }
        const cards = rng.shuffle(good.concat(rng.shuffle(bad).slice(0, 6 - good.length))), sol = cards.map((c, i) => (c[0] + c[1] === s ? i : -1)).filter(i => i >= 0), v = { s, list: sol.map(i => pairName(cards[i])).join('; ') };
        return { key: 'summen' + s + cards.map(c => c.join('')).join('.'), kind, prompt: T('fo.summen.p', v), data: { s, cards, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.summen.h1', v, {}), hint(2, 'fo.summen.h2', v, { show: true })], meta };
      }
      if (kind === 'begruende') { const a = rng.pick([6, 7, 8]), b = rng.pick([2, 3, 11, 12]), v = { name: rng.pick(NAMES), a, b, wa: ways(a), wb: ways(b) }, order = rng.shuffle(['a', 'b', 'c']); return { key: 'begruende' + a + ':' + b + order[0], kind, prompt: T('fo.begruende.p'), data: { a, b, story: T('fo.begruende.s', v), vars: v }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T('fo.begruende.' + o, v) })), hints: [hint(1, 'fo.begruende.h1', v, {}), hint(2, 'fo.begruende.h2', v, {})], meta }; }
      const s = rng.pick([3, 4, 5, 6, 7, 8, 9, 10, 11]), list = []; for (let a = 1; a <= 6; a++) if (s - a >= 1 && s - a <= 6) list.push(a + ' + ' + (s - a));
      const v = { s, n: list.length, list: list.join(', ') };
      return { key: 'wieviele' + s, kind: 'wieviele', prompt: T('fo.wieviele.p', v), data: { s, story: T('fo.wieviele.s'), vars: v }, answerType: 'number', solution: list.length, maxLen: 2, hints: [hint(1, 'fo.wieviele.h1', v, {}), hint(2, 'fo.wieviele.h2', v, {})], meta };
    },
    check(task, ans) {
      const k = task.kind, d = task.data;
      if (k === 'erfinde') return res(ans.A.length === 3 && ans.B.length === 3 && ans.A.includes(d.a) && ans.B.includes(d.b) && new Set(ans.A.concat(ans.B)).size === 6);
      if (k === 'erfindesumme') { const wb = ans.B.reduce((x, s) => x + ways(s), 0); return res(ans.B.length > 0 && !ans.B.includes(d.a) && new Set(ans.B).size === ans.B.length && wb === d.w); }
      if (k === 'summen') return res(same(ans, task.solution));
      if (k === 'begruende') return ans === 'a' ? res(true) : res(false, ans === 'b' ? 'GLEICHVERTEILUNG' : undefined);
      return res(Number(ans) === task.solution);
    },
    brief: (ans, task) => (task.kind === 'summen' ? (ans.length ? ans.map(i => pairName(task.data.cards[i])).join('; ') : 'nichts gewählt') : ans && ans.B ? 'A: ' + (ans.A.join(', ') || '–') + ' · B: ' + (ans.B.join(', ') || '–') : String(ans)),
    solve: task => (task.kind === 'summen' ? task.solution.slice() : task.solution && task.solution.B ? { A: task.solution.A.slice(), B: task.solution.B.slice() } : task.solution),
    label: task => { const d = task.data; return { erfinde: 'Faires Würfelspiel erfinden (' + d.a + ' für A, ' + d.b + ' für B)', erfindesumme: 'Faires Summenspiel: A hat die ' + d.a, summen: 'Finde alle Würfelpaare mit Summe ' + d.s, begruende: 'Begründe: Summe ' + d.a + ' und Summe ' + d.b + ' gleich oft?', wieviele: 'Möglichkeiten für die Summe ' + d.s }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'erfinde' || k === 'erfindesumme') {
        const nums = k === 'erfinde' ? [1, 2, 3, 4, 5, 6] : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], fixed = k === 'erfinde' ? { [d.a]: 'A', [d.b]: 'B' } : { [d.a]: 'A' }, cyc = k === 'erfinde' ? ['0', 'A', 'B'] : ['0', 'B'];
        cur.own = Object.assign({}, fixed);
        const chips = h('div', { class: 'g2-chips', role: 'group' }), sums = h('p', { class: 'g2-count', 'aria-live': 'polite' }), tab = h('div', { class: 'g2-why', hidden: true }, h('b', { text: T('re.why') }), h('table', { class: 'g2-table' }, h('tbody', {}, h('tr', {}, nums.map(s => h('th', { text: String(s) }))), h('tr', {}, nums.map(s => h('td', { text: String(ways(s)) }))))));
        cur.get = () => ({ A: nums.filter(x => cur.own[x] === 'A'), B: nums.filter(x => cur.own[x] === 'B') });
        cur.draw = () => { chips.replaceChildren(...nums.map(x => { const o = cur.own[x] || '0', b = h('button', { type: 'button', class: 'btn g2-chip is-' + o, 'aria-label': T('fo.chip.' + o, { n: x }), 'data-n': String(x) }, k === 'erfinde' ? (() => { const sp = h('span', { class: 'g2-chipdie' }); sp.innerHTML = C.dieSvg(x, 34); return sp; })() : h('b', { text: String(x) }), h('span', { class: 'g2-owner', text: o === '0' ? '–' : o })); b.disabled = !!cur.locked || !!fixed[x]; b.onclick = () => { cur.own[x] = cyc[(cyc.indexOf(o) + 1) % cyc.length]; if (cur.own[x] === '0') delete cur.own[x]; cur.draw(); }; return b; })); const v = cur.get(); sums.textContent = 'A: ' + (v.A.join(', ') || '–') + ' · B: ' + (v.B.join(', ') || '–'); LA.app.own = v; };
        cur.tab = tab; cur.wrap.append(chips, sums, tab); cur.draw(); story(d.story);
      } else if (k === 'summen') {
        cur.sel = [];
        const btns = d.cards.map((c, i) => { const b = h('button', { type: 'button', class: 'btn g2-card', 'aria-pressed': 'false', 'aria-label': 'Karte ' + ABC[i] + ': ' + pairName(c), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(y => y !== i) : cur.sel.concat(i).sort((p, q) => p - q); cur.draw(); } }); b.innerHTML = C.dieSvg(c[0], 44, '#ffd9cf') + C.dieSvg(c[1], 44, '#d6e6fb'); return b; });
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(h('div', { class: 'g2-cards', role: 'group' }, btns));
      } else { device({ kind: 'sum2' }, { interactive: false, size: 170 }); story(d.story); }
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => (task.kind === 'summen' ? cur.sel.slice() : cur.get()), () => cur.draw()),
    applyHint(hi, task) {
      const a = hi.action || {};
      if (a.table && cur.tab) cur.tab.hidden = false;
      if (!a.show) return;
      cur.locked = true;
      if (task.kind === 'summen') cur.sel = task.solution.slice(); else { cur.own = {}; task.solution.A.forEach(x => { cur.own[x] = 'A'; }); task.solution.B.forEach(x => { cur.own[x] = 'B'; }); }
      cur.draw();
    },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     Erweiterung 1.1 (W-G2): Wahrscheinlichkeiten als Anteil („3 von 8“), Glücksräder vergleichen · Galileis Würfelrätsel (Fuchs)
     ===================================================================================================== */
  const anteil = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['anteil', 'anteil', 'vergleich']), cols = rng.shuffle(C.ORDER.slice(0, 3)), X = cols[0];
      if (kind === 'anteil') {
        const n = rng.pick(lp === 'F' ? [4, 6] : [6, 8, 10]), k = rng.int(1, n - 1), sectors = rng.shuffle(Array.from({ length: n }, (_, i) => (i < k ? X : rng.pick(cols.slice(1))))), v = { k, n, f: C.COLORS[X][0], fa: C.COLORS[X][2], F: C.COLORS[X][0] };
        return { key: 'an' + sectors.join(''), kind, prompt: T('an.p', v), data: { sectors, X, k, n, vars: v }, answerType: 'component', solution: [k, n],
          hints: [hint(1, 'an.h1', v, {}), hint(2, 'an.h2', v, {})], meta: { ab: 'II', competence: 'anteil' } };
      }
      // zwei Glücksräder mit verschiedener Felderzahl: Anteil entscheidet, nicht die Anzahl
      for (;;) {
        const n1 = rng.pick([4, 6, 8]), n2 = rng.pick([6, 8, 10, 12]), k1 = rng.int(1, n1 - 1), k2 = rng.int(1, n2 - 1);
        if (n1 === n2 || k1 * n2 === k2 * n1 && !rng.chance(0.25)) continue;
        const sol = k1 * n2 > k2 * n1 ? 'A' : k1 * n2 < k2 * n1 ? 'B' : 'gleich', more = k1 > k2 ? 'A' : k2 > k1 ? 'B' : null;
        if (more === sol && rng.chance(0.6)) continue;                        // oft die Falle: mehr Felder heißt nicht wahrscheinlicher
        const mk = (n, k) => rng.shuffle(Array.from({ length: n }, (_, i) => (i < k ? X : cols[1])));
        const v = { k1, n1, k2, n2, f: C.COLORS[X][0] };
        return { key: 'av' + n1 + k1 + ':' + n2 + k2, kind, prompt: T('av.p', v), data: { w1: mk(n1, k1), w2: mk(n2, k2), sol, more, vars: v }, answerType: 'choice', solution: sol,
          choices: ['A', 'B', 'gleich'].map(x => ({ value: x, label: T('av.' + x) })), hints: [hint(1, 'av.h1', v, {}), hint(2, 'av.h2', v, {})], meta: { ab: 'II', competence: 'anteil' } };
      }
    },
    check(task, ans) {
      if (task.kind === 'vergleich') return ans === task.solution ? res(true) : res(false, ans === task.data.more ? 'ANZAHL_STATT_ANTEIL' : undefined);
      const a = ans || [], d = task.data; if (a[0] === d.k && a[1] === d.n) return res(true);
      return res(false, a[0] === d.k && a[1] === d.n - d.k ? 'ANZAHL_STATT_ANTEIL' : undefined);
    },
    brief: (ans, task) => (task.kind === 'vergleich' ? String(ans) : (ans || []).join(' von ')),
    solve: task => task.solution,
    label: task => (task.kind === 'vergleich' ? 'Glücksräder vergleichen' : 'Anteil ' + task.data.k + ' von ' + task.data.n),
    praise: task => T(task.kind === 'vergleich' ? 'av.ok.' + task.solution : 'an.ok', task.data.vars),
    variant: (task, rng, lp) => anteil.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      if (task.kind === 'anteil') { device({ kind: 'wheel', sectors: d.sectors }, { size: 220, interactive: false }); cur.target = [h('span', { class: 'g2-slot' }), h('span', { class: 'g2-slot' })]; cur.wrap.append(h('p', { class: 'g2-frac' }, cur.target[0], h('span', { text: ' ' + T('an.von') + ' ' }), cur.target[1])); return; }
      const row = h('div', { class: 'g2-row' }), a = h('figure', { class: 'g2-fig' }), b = h('figure', { class: 'g2-fig' }); row.append(a, b); cur.wrap.append(row);
      device({ kind: 'wheel', sectors: d.w1 }, { size: 170, interactive: false }, a); a.append(h('figcaption', { text: 'A' }));
      device({ kind: 'wheel', sectors: d.w2 }, { size: 170, interactive: false }, b); b.append(h('figcaption', { text: 'B' }));
    },
    input(entry, task, submit) {
      if (task.kind !== 'anteil') return;
      const tpl = [['_'], ['_']]; tpl.maxLen = 2;
      const api = LA.inputs.slots(entry, 2, rows => submit(rows.map(r => r[0])), null, tpl), box = entry.querySelector('.slots'), slots = [...box.querySelectorAll('.slot')];
      slots.forEach((sl, i) => cur.target[i].replaceChildren(sl)); box.hidden = true;
      const sol = api.solution; api.solution = t => sol(t.solution.map(x => [x]));
      api.mark = k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); };
      return api;
    },
    resultText: resultText('anteil')
  };

  /** Galileis Würfelrätsel: Augensumme 9 oder 10 mit drei Würfeln? Vermuten – 1000-mal simulieren – alle Möglichkeiten zählen */
  const count3 = s => { let n = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) if (a + b + c === s) n++; return n; };
  const galilei = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['vermuten', 'zaehlen9', 'zaehlen10']), v = { n9: count3(9), n10: count3(10) };
      if (kind === 'vermuten') return { key: 'ga' + kind, kind, prompt: T('ga.p.vermuten'), data: { vars: v }, answerType: 'choice', solution: '10', choices: ['9', '10', 'gleich'].map(x => ({ value: x, label: T('ga.c.' + x) })), hints: [hint(1, 'ga.h1.vermuten', v, { sim: true }), hint(2, 'ga.h2.vermuten', v, {})], meta: { ab: 'III', competence: 'forschen' } };
      const s = kind === 'zaehlen9' ? 9 : 10;
      return { key: 'ga' + kind, kind, prompt: T('ga.p.zaehlen', { s }), data: { s, vars: Object.assign({ s, n: count3(s) }, v) }, answerType: 'number', solution: count3(s), maxLen: 2, hints: [hint(1, 'ga.h1.zaehlen', { s }, {}), hint(2, 'ga.h2.zaehlen', Object.assign({ s, n: count3(s) }, v), {})], meta: { ab: 'III', competence: 'forschen' } };
    },
    check: (task, ans) => (task.kind === 'vermuten' ? (ans === '10' ? res(true) : res(false, ans === 'gleich' ? 'GLEICHVERTEILUNG' : undefined)) : Number(ans) === task.solution ? res(true) : res(false)),
    solve: task => task.solution,
    label: task => 'Galilei: ' + task.kind,
    praise: task => T(task.kind === 'vermuten' ? 'ga.ok.vermuten' : 'ga.ok.zaehlen', task.data.vars),
    variant: (task, rng, lp) => galilei.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      mount(stage, ctx);
      const out = h('p', { class: 'g2-sim', 'aria-live': 'polite' }), btn = h('button', { type: 'button', class: 'btn g2-sim1000', text: T('ga.sim'), onclick: () => {
        let a9 = 0, a10 = 0; for (let i = 0; i < 1000; i++) { const s = C.int(6) + C.int(6) + C.int(6) + 3; if (s === 9) a9++; if (s === 10) a10++; }
        cur.simN = (cur.simN || 0) + 1; cur.sums = [(cur.sums || [0, 0])[0] + a9, (cur.sums || [0, 0])[1] + a10];
        out.textContent = T('ga.simout', { n: cur.simN * 1000, a: cur.sums[0], b: cur.sums[1] }); LA.app.galilei = { runs: cur.simN, s9: cur.sums[0], s10: cur.sums[1] };
      } });
      cur.wrap.append(h('div', { class: 'g2-dice3', 'aria-hidden': 'true', text: '🎲 🎲 🎲' }), btn, out);
    },
    applyHint(hi) { if ((hi.action || {}).sim) cur.wrap.querySelector('.g2-sim1000').click(); },
    resultText: resultText('galilei')
  };

  LA.app = { modes: { sicher, wahrscheinlicher, bauen, vermuten, labor: { free: labor }, rennen: { free: rennen }, fair, forscher, anteil, galilei }, ways, condOk, SETS, count3 };
})(typeof globalThis !== 'undefined' ? globalThis : this);
