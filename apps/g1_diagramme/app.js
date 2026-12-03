/* G1 Strichliste und Diagramm – App-Karte G1 in LERNAPPS.md.
   Übungsformen: zaehlen · uebertragen · lesen · fehler · skala · umfrage (frei) · forscher
   Summen und Differenzen werden immer aus den Daten berechnet, nie hinterlegt. */
(function (g) {
  'use strict';
  const LA = g.LA, CH = LA.Chart;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode) => (ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }));
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const sum = l => l.reduce((a, b) => a + b, 0);
  const ABC = 'ABCDEF', COLORS = ['#e4572e', '#2f7fd0', '#4c9f50', '#f2c230', '#8e6bbf'];
  const TOPICS = [['Lieblingsobst', ['Apfel', 'Banane', 'Birne', 'Kirsche', 'Traube']], ['Haustiere', ['Hund', 'Katze', 'Fisch', 'Vogel', 'Hase']], ['Lieblingsfarbe', ['Rot', 'Blau', 'Grün', 'Gelb', 'Lila']], ['Schulweg', ['zu Fuß', 'Rad', 'Bus', 'Auto', 'Roller']], ['Hobbys', ['Fußball', 'Tanzen', 'Lesen', 'Malen', 'Turnen']], ['Lieblingseis', ['Vanille', 'Schoko', 'Erdbeere', 'Zitrone', 'Nuss']]];
  const topic = (rng, n) => { const t = rng.pick(TOPICS), names = rng.shuffle(t[1]).slice(0, n); return { title: t[0], cats: names.map((name, i) => ({ name, color: COLORS[i] })) }; };
  const listOf = (cats, values) => cats.map((c, i) => c.name + ' ' + values[i]).join(', ');
  /** n verschiedene Werte (Vielfache von mult) zwischen lo und hi; distinct: alle verschieden */
  const vals = (rng, n, lo, hi, mult, distinct) => { for (;;) { const v = Array.from({ length: n }, () => rng.int(Math.ceil(lo / mult), Math.floor(hi / mult)) * mult); if (!distinct || new Set(v).size === n) return v; } };

  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'g1-mat' });
    stage.append(wrap);
    cur = { wrap, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); });
    return cur;
  }
  const chart = (opts, host) => { const c = new CH(host || cur.wrap, opts); cur.parts.push(c); cur.ch = c; return c; };
  const story = text => cur.wrap.prepend(h('div', { class: 'g1-story' }, h('p', { text })));
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.ch) cur.ch.setInteractive(false); if (onLock) onLock(); } });
  /** Tabelle: Was | Striche | Anzahl – flat: Kategorien nebeneinander (spart Höhe) */
  const table = (cats, values, o) => {
    const name = c => h('th', {}, h('span', { class: 'g1-dot', style: 'background:' + c.color }), c.name), tl = i => h('td', { class: 'g1-tally' }, CH.tally(values[i], { h: 26 })), num = i => h('td', { class: 'g1-n', text: String(values[i]) });
    if (o.flat) return h('table', { class: 'g1-table g1-flat' }, h('tbody', {}, h('tr', {}, cats.map(name)), o.tally ? h('tr', {}, cats.map((_, i) => tl(i))) : null, o.nums ? h('tr', {}, cats.map((_, i) => num(i))) : null));
    return h('table', { class: 'g1-table' }, h('tbody', {}, h('tr', {}, h('th', { text: T('tab.name') }), o.tally ? h('th', { text: T('tab.tally') }) : null, o.nums ? h('th', { text: T('tab.n') }) : null), cats.map((c, i) => h('tr', {}, name(c), o.tally ? tl(i) : null, o.nums ? num(i) : null))));
  };

  /* 1  Zählen mit Strichliste (Wimmelbild, AB I) */
  const THINGS = { k: ['Kreise', '#e4572e'], q: ['Quadrate', '#2f7fd0'], d: ['Dreiecke', '#f2c230'], s: ['Sterne', '#4c9f50'] };
  const thingSvg = (k, cx, cy, r) => { const c = THINGS[k][1], st = `fill="${c}" stroke="#22262a" stroke-width="2" stroke-linejoin="round"`; if (k === 'k') return `<circle cx="${cx}" cy="${cy}" r="${r}" ${st}/>`; if (k === 'q') return `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" ${st}/>`; if (k === 'd') return `<polygon points="${cx},${cy - r} ${cx + r},${cy + r} ${cx - r},${cy + r}" ${st}/>`; const pts = []; for (let i = 0; i < 10; i++) { const a = Math.PI * i / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r * 1.1; pts.push((cx + rr * Math.cos(a)).toFixed(1) + ',' + (cy + rr * Math.sin(a)).toFixed(1)); } return `<polygon points="${pts.join(' ')}" ${st}/>`; };
  const zaehlen = {
    generate(level, lp, rng) {
      const kinds = rng.shuffle(['k', 'q', 'd', 's']).slice(0, lp === 'Fuchs' || (level === 2 && lp === 'S') ? 4 : 3), lo = level === 1 ? (lp === 'F' ? 2 : 3) : (lp === 'F' ? 4 : 5), hi = level === 1 ? (lp === 'F' ? 5 : 8) : (lp === 'F' ? 8 : 9), counts = vals(rng, kinds.length, lo, hi, 1, lp !== 'F');
      const spots = rng.shuffle(Array.from({ length: 40 }, (_, i) => [i % 8, Math.floor(i / 8)])), items = []; kinds.forEach((k, j) => { for (let i = 0; i < counts[j]; i++) { const sp = spots[items.length]; items.push({ k, x: sp[0], y: sp[1], dx: rng.int(-8, 8), dy: rng.int(-7, 7) }); } });
      const v = { list: kinds.map((k, i) => counts[i] + ' ' + THINGS[k][0]).join(', ') };
      return { key: 'za' + kinds.join('') + counts.join('.') + items.slice(0, 6).map(i => i.x + '' + i.y).join(''), prompt: T('za.p'), data: { kinds, items: rng.shuffle(items), vars: v }, answerType: 'component', solution: counts, hints: [hint(1, 'za.h1', v, {}), hint(2, 'za.h2', v, { show: true })], meta: { ab: 'I', competence: 'erfassen' } };
    },
    check(task, ans) { const a = ans.map(x => (x === '' || x == null ? NaN : Number(x))), s = task.solution; if (same(a, s)) return res(true); const off = a.map((x, i) => x - s[i]).filter(x => x !== 0); return res(false, off.length === 1 && Math.abs(off[0]) === 1 ? 'EINS_DANEBEN' : undefined); },
    brief: (ans, task) => task.data.kinds.map((k, i) => THINGS[k][0] + ' ' + (ans[i] === '' || ans[i] == null ? '–' : ans[i])).join(', '),
    solve: task => task.solution.slice(),
    label: task => 'Zählen mit Strichliste: ' + task.data.vars.list,
    praise: task => T('za.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx); cur.marked = d.items.map(() => false);
      const fig = h('div', { class: 'g1-scene' }), cols = h('div', { class: 'g1-cols' }); cur.targets = []; cur.tallies = [];
      d.kinds.forEach(k => { const icon = h('span', { class: 'g1-icon' }), tl = h('span', { class: 'g1-tl' }), slot = h('span', { class: 'g1-slot' }); icon.innerHTML = `<svg viewBox="0 0 30 30" width="30" height="30" aria-hidden="true">${thingSvg(k, 15, 15, 10)}</svg>`; cur.targets.push(slot); cur.tallies.push(tl); cols.append(h('div', { class: 'g1-colbox' }, h('div', { class: 'g1-kind' }, icon, h('b', { text: THINGS[k][0] })), tl, slot)); });
      cur.draw = () => {
        fig.innerHTML = '<svg class="g1-svg" viewBox="0 0 480 300" role="group" aria-label="Wimmelbild">' + d.items.map((it, i) => { const cx = it.x * 60 + 30 + it.dx, cy = it.y * 60 + 30 + it.dy; return `<g class="g1-thing${cur.marked[i] ? ' is-marked' : ''}" data-i="${i}" role="img" aria-label="${THINGS[it.k][0]}"><rect x="${it.x * 60}" y="${it.y * 60}" width="60" height="60" fill="transparent"/>${thingSvg(it.k, cx, cy, 15)}${cur.marked[i] ? `<path d="M${cx - 9} ${cy} l6 7 l11 -14" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M${cx - 9} ${cy} l6 7 l11 -14" fill="none" stroke="#22262a" stroke-width="3.5" stroke-linecap="round"/>` : ''}</g>`; }).join('') + '</svg>';
        const n = d.kinds.map(k => d.items.filter((it, i) => it.k === k && cur.marked[i]).length); cur.tallies.forEach((el, j) => el.replaceChildren(CH.tally(n[j], { h: 28 }))); LA.app.marks = n;
      };
      fig.addEventListener('click', e => { const gEl = e.target.closest ? e.target.closest('.g1-thing') : null; if (!gEl || cur.locked) return; const i = Number(gEl.getAttribute('data-i')); cur.marked[i] = !cur.marked[i]; cur.draw(); });
      cur.wrap.append(fig, cols); cur.draw();
    },
    input(entry, task, submit) {
      const n = task.data.kinds.length, tpl = Array.from({ length: n }, () => ['_']); tpl.maxLen = 2;
      const api = LA.inputs.slots(entry, n, rows => submit(rows.map(r => r[0])), null, tpl), box = entry.querySelector('.slots'), slots = [...box.querySelectorAll('.slot')];
      slots.forEach((s, i) => { s.setAttribute('aria-label', T('za.slot', { c: THINGS[task.data.kinds[i]][0] })); cur.targets[i].replaceChildren(s); }); box.hidden = true;
      const sol = api.solution; api.solution = t => sol(t.solution.map(x => [x])); api.mark = k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); };
      const lock = api.lock; api.lock = () => { cur.locked = true; if (lock) lock(); };
      return api;
    },
    applyHint(hi) { if ((hi.action || {}).show) { cur.marked = cur.marked.map(() => true); cur.locked = true; cur.draw(); } },
    resultText: resultText('zaehlen')
  };

  /* 2  Strichliste → Tabelle → Diagramm (AB I) */
  const uebertragen = {
    generate(level, lp, rng) {
      const n = lp === 'F' ? 3 : rng.int(3, 4), tp = topic(rng, n), step = level === 2 && lp !== 'F' ? 2 : 1, rows = level === 1 ? (lp === 'F' ? 6 : 8) : (lp === 'F' ? 10 : 8), snap = step === 2 && lp === 'Fuchs' ? 1 : step, values = vals(rng, n, snap, rows * step, snap, false);
      const v = { list: listOf(tp.cats, values) };
      return { key: 'ue' + step + tp.cats.map(c => c.name[0]).join('') + values.join('.'), prompt: T('ue.p'), data: { title: tp.title, cats: tp.cats, values, step, rows, snap, nums: lp === 'F', vars: v }, answerType: 'component', solution: values, hints: [hint(1, 'ue.h1', v, {}), hint(2, 'ue.h2', v, { show: true })], meta: { ab: 'I', competence: 'darstellen' } };
    },
    check(task, ans) { const d = task.data, s = d.values; if (same(ans, s)) return res(true); const diff = ans.map((x, i) => x - s[i]).filter(x => x !== 0); if (d.step > 1 && same(ans, s.map(x => Math.min(x * d.step, d.rows * d.step)))) return res(false, 'SKALA_SCHRITT'); return res(false, diff.length === 1 && Math.abs(diff[0]) === d.snap ? 'EINS_DANEBEN' : undefined); },
    brief: (ans, task) => listOf(task.data.cats, ans),
    solve: task => task.solution.slice(),
    label: task => 'Diagramm zur Strichliste (' + task.data.step + 'er-Schritte): ' + task.data.vars.list,
    praise: task => T('ue.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.wrap.classList.add('g1-two'); cur.wrap.append(table(d.cats, d.values, { tally: true, nums: d.nums })); chart({ cats: d.cats, step: d.step, rows: d.rows, box: d.step === 1, edit: true, snap: d.snap, title: d.title }); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.ch.getValue().values),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.locked = true; cur.ch.setInteractive(false); cur.ch.animateSolution([{ values: task.solution }]); } },
    resultText: resultText('uebertragen')
  };

  /* 3  Diagramm lesen (AB I/II) */
  const dataFor = (level, lp, rng, n) => { const step = level === 1 ? 1 : level === 2 ? rng.pick(lp === 'F' ? [2] : [2, 5]) : rng.pick(lp === 'F' ? [5] : [5, 10]), mult = step === 2 ? (lp === 'Fuchs' ? 1 : 2) : step === 10 ? 5 : step; return { step, rows: 10, values: vals(rng, n, mult, 10 * step, mult, true) }; };
  const lesen = {
    generate(level, lp, rng) {
      const n = lp === 'F' ? 3 : lp === 'S' ? 4 : rng.int(4, 5), tp = topic(rng, n), dt = dataFor(level, lp, rng, n), vs = dt.values, kind = rng.pick(lp === 'F' ? ['wert', 'wert', 'meisten'] : ['wert', 'meisten', 'wenigsten', 'mehr', 'mehr', 'gesamt']), meta = { ab: kind === 'wert' ? 'I' : 'II', competence: 'lesen' };
      const order = vs.map((_, i) => i).sort((a, b) => vs[b] - vs[a]), base = { title: tp.title, cats: tp.cats, values: vs, step: dt.step, rows: dt.rows, kind }, h1 = hint(1, dt.step > 1 ? 'le.h1.step' : 'le.h1', { s: dt.step }, {}), key = 'le' + kind + dt.step + tp.cats.map(c => c.name[0]).join('') + vs.join('.');
      if (kind === 'meisten' || kind === 'wenigsten') { const i = kind === 'meisten' ? order[0] : order[n - 1], v = { a: tp.cats[i].name, x: vs[i] }; v.way = T('le.w.' + kind, v); return { key, prompt: T('le.p.wahl'), data: Object.assign(base, { q: T('le.q.' + kind), i, vars: v }), answerType: 'choice', solution: tp.cats[i].name, choices: tp.cats.map(c => ({ value: c.name, label: c.name })), hints: [h1, hint(2, 'le.h2', v, { hl: i })], meta }; }
      let sol, v, i = rng.int(0, n - 1), j = -1;
      if (kind === 'wert') { sol = vs[i]; v = { a: tp.cats[i].name, x: sol }; }
      else if (kind === 'mehr') { const a = rng.int(0, n - 2), b = rng.int(a + 1, n - 1); i = order[a]; j = order[b]; sol = vs[i] - vs[j]; v = { a: tp.cats[i].name, b: tp.cats[j].name, x: vs[i], y: vs[j], s: sol }; }
      else { sol = sum(vs); v = { sum: vs.join(' + '), s: sol }; i = -1; }
      v.way = T('le.w.' + kind, v);
      return { key: key + i + j, prompt: T('le.p'), data: Object.assign(base, { q: T('le.q.' + kind, v), i, j, vars: v }), answerType: 'number', solution: sol, maxLen: 3, hints: [h1, hint(2, 'le.h2', v, { hl: i })], meta };
    },
    check(task, ans) { const d = task.data; if (d.kind === 'meisten' || d.kind === 'wenigsten') return res(ans === task.solution); const a = Number(ans), s = task.solution; return a === s ? res(true) : res(false, d.step > 1 && a > 0 && a * d.step === s ? 'SKALA_SCHRITT' : Math.abs(a - s) === 1 ? 'EINS_DANEBEN' : undefined); },
    solve: task => task.solution,
    label: task => 'Diagramm lesen (' + task.data.step + 'er-Schritte): ' + task.data.q,
    praise: task => T('le.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); chart({ cats: d.cats, values: d.values, step: d.step, rows: d.rows, box: d.step === 1, title: d.title, interactive: false }); story(d.q); },
    applyHint(hi) { const a = hi.action || {}; if (a.hl != null && a.hl >= 0) cur.ch.highlight(a.hl); },
    resultText: resultText('lesen')
  };

  /* 4  Fehler im Diagramm finden (AB II) */
  const fehler = {
    generate(level, lp, rng) {
      const n = lp === 'F' ? 3 : 4, tp = topic(rng, n), step = lp === 'F' ? (level === 2 ? 1 : 2) : level === 2 ? 2 : 5, rows = 10, values = vals(rng, n, step, rows * step, step, false);
      for (;;) { const i = rng.int(0, n - 1), y = values[i] + rng.pick([-2, -1, 1, 2]) * step; if (y < 0 || y > rows * step) continue; const shown = values.slice(); shown[i] = y; const v = { a: tp.cats[i].name, x: values[i], y }; return { key: 'fe' + step + tp.cats.map(c => c.name[0]).join('') + values.join('.') + ':' + i + y, prompt: T('fe.p'), data: { title: tp.title, cats: tp.cats, values, shown, step, rows, i, vars: v }, answerType: 'choice', solution: tp.cats[i].name, choices: tp.cats.map(c => ({ value: c.name, label: c.name })), hints: [hint(1, 'fe.h1', v, {}), hint(2, 'fe.h2', v, { wrong: i })], meta: { ab: 'II', competence: 'lesen' } }; }
    },
    check(task, ans) { return res(ans === task.solution); },
    solve: task => task.solution,
    label: task => 'Fehler im Diagramm: ' + task.data.vars.a + ' (' + task.data.vars.x + ', Säule zeigt ' + task.data.vars.y + ')',
    praise: task => T('fe.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.wrap.classList.add('g1-two'); cur.wrap.append(table(d.cats, d.values, { nums: true, flat: true })); chart({ cats: d.cats, values: d.shown, step: d.step, rows: d.rows, box: d.step === 1, title: d.title, interactive: false }); },
    applyHint(hi) { const a = hi.action || {}; if (a.wrong != null) cur.ch.highlight(-1, a.wrong); },
    resultText: resultText('fehler')
  };

  /* 5  Skalierung wählen (AB II): Achse mit 10 Linien */
  const skala = {
    generate(level, lp, rng) {
      const s = rng.pick(lp === 'F' ? [2, 5, 10] : [1, 2, 5, 10]), prev = { 1: 0, 2: 1, 5: 2, 10: 5 }[s], mult = lp === 'Fuchs' ? 1 : s, n = lp === 'F' ? 3 : 4, tp = topic(rng, n);
      for (;;) {
        const values = vals(rng, n, Math.max(mult, s * 2), s * 10, mult, false), m = Math.max(...values);
        if (m <= prev * 10) continue;
        const start = rng.pick(CH.STEPS.filter(x => x !== s)), v = { s, m, top: s * 10 };
        return { key: 'sk' + s + tp.cats.map(c => c.name[0]).join('') + values.join('.') + start, prompt: T('sk.p'), data: { title: tp.title, cats: tp.cats, values, start, max: m, vars: v }, answerType: 'component', solution: s, hints: [hint(1, 'sk.h1', v, {}), hint(2, 'sk.h2', v, { show: true })], meta: { ab: 'II', competence: 'darstellen' } };
      }
    },
    check(task, ans) { return res(ans === task.solution); },
    brief: ans => T('sk.step', { s: ans }),
    solve: task => task.solution,
    label: task => 'Skalierung wählen: größter Wert ' + task.data.max + ' → ' + task.solution + 'er-Schritte',
    praise: task => T('sk.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx); cur.step = d.start; cur.wrap.classList.add('g1-two');
      const c = chart({ cats: d.cats, values: d.values, step: d.start, rows: 10, title: d.title, interactive: false }), btns = CH.STEPS.map(s => h('button', { type: 'button', class: 'btn g1-step', 'aria-pressed': String(s === cur.step), 'data-s': String(s), text: T('sk.step', { s }), onclick: () => { if (cur.locked) return; cur.setStep(s); } }));
      cur.setStep = s => { cur.step = s; c.setState({ step: s }); btns.forEach(b => { const on = Number(b.getAttribute('data-s')) === s; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('is-sel', on); }); LA.app.step = s; };
      cur.wrap.append(h('div', { class: 'g1-side' }, table(d.cats, d.values, { nums: true, flat: true }), h('div', { class: 'g1-steps', role: 'group' }, btns))); cur.setStep(d.start);
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.step),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.setStep(task.solution); cur.locked = true; } },
    resultText: resultText('skala')
  };

  /* 6  Klassen-Umfrage (frei): nur Zählung, keine Namen, nichts wird gespeichert */
  function umfrage(box) {
    box.classList.add('g1-free');
    const say = h('p', { class: 'prompt', text: T('uf.p') }), topics = h('div', { class: 'g1-topics', role: 'group', 'aria-label': T('uf.topic') }), votes = h('div', { class: 'g1-votes', role: 'group' }), tab = h('div', { class: 'g1-tab' }), host = h('div', { class: 'g1-host' }), total = h('p', { class: 'g1-total', 'aria-live': 'polite' });
    const undo = h('button', { type: 'button', class: 'btn g1-undo', text: T('uf.undo') }), reset = h('button', { type: 'button', class: 'btn g1-reset', text: T('uf.reset') });
    box.append(h('div', { class: 'g1-left' }, say, topics, votes, h('div', { class: 'g1-tools' }, undo, reset), total, tab), h('div', { class: 'g1-right' }, host));
    let st, ch = null;
    const draw = () => {
      tab.replaceChildren(table(st.cats, st.counts, { tally: true, nums: true, flat: true })); total.textContent = T('uf.total', { n: sum(st.counts) }); undo.disabled = !st.log.length;
      const step = CH.bestStep(Math.max(1, ...st.counts), 10); if (!ch) ch = new CH(host, { cats: st.cats, values: st.counts, step, rows: 10, title: st.title, interactive: false }); else ch.setState({ cats: st.cats, values: st.counts, step });
      LA.app.umfrage = { topic: st.title, counts: st.counts.slice(), step };
    };
    const start = ti => { const t = TOPICS[ti]; st = { ti, title: t[0], cats: t[1].slice(0, 4).map((name, i) => ({ name, color: COLORS[i] })), counts: [0, 0, 0, 0], log: [] };
      topics.replaceChildren(...TOPICS.map((tt, i) => h('button', { type: 'button', class: 'btn g1-topic' + (i === ti ? ' is-sel' : ''), 'aria-pressed': String(i === ti), text: tt[0], onclick: () => start(i) })));
      votes.replaceChildren(...st.cats.map((c, i) => h('button', { type: 'button', class: 'btn g1-vote', 'aria-label': T('uf.vote', { c: c.name }), onclick: () => { if (st.counts[i] >= 99) return; st.counts[i]++; st.log.push(i); draw(); } }, h('span', { class: 'g1-dot', style: 'background:' + c.color }), c.name)));
      if (ch) { ch.destroy(); ch = null; } draw(); };
    undo.onclick = () => { if (!st.log.length) return; st.counts[st.log.pop()]--; draw(); };
    reset.onclick = () => start(st.ti);
    start(0);
  }

  /* 7  Diagramm-Fuchs (AB III) */
  const FO = ['skalen', 'gleich', 'fehlend', 'doppelt', 'aussage'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'skalen') {
        const [s1, s2] = rng.pick([[1, 2], [5, 10]]), tp = topic(rng, 3), values = vals(rng, 3, s2, s2 * 5, s2, true), flip = rng.chance(0.5), order = rng.shuffle(['a', 'b', 'c']), v = { s1, s2, list: listOf(tp.cats, values) };
        return { key: 'skalen' + s1 + values.join('.') + flip + order[0], kind, prompt: T('fo.skalen.p'), data: { title: tp.title, cats: tp.cats, values, steps: flip ? [s2, s1] : [s1, s2], vars: v }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T('fo.skalen.' + o, v) })), hints: [hint(1, 'fo.skalen.h1', v, {}), hint(2, 'fo.skalen.h2', v, {})], meta };
      }
      if (kind === 'gleich') {
        for (;;) {
          const tp = topic(rng, 3), values = vals(rng, 3, 2, 8, 2, true), i = rng.int(0, 2), wrong = values.slice(); wrong[i] += rng.pick([-2, 2]); if (wrong[i] < 2 || wrong[i] > 8) continue;
          const third = rng.chance(0.5), perm = rng.shuffle([0, 1, 2]);
          const cards = rng.shuffle([{ cats: tp.cats, values, step: 1, ok: true }, { cats: tp.cats, values, step: 2, ok: true }, { cats: tp.cats, values: values.map(x => x * 2), step: 2, ok: false }, third ? { cats: perm.map(p => tp.cats[p]), values: perm.map(p => values[p]), step: rng.pick([1, 2]), ok: true } : { cats: tp.cats, values: wrong, step: rng.pick([1, 2]), ok: false }]);
          const sol = cards.map((c, k) => (c.ok ? k : -1)).filter(k => k >= 0), v = { list: sol.map(k => ABC[k]).join(', ') };
          return { key: 'gleich' + values.join('.') + cards.map(c => c.step + (c.ok ? 'j' : 'n')).join(''), kind, prompt: T('fo.gleich.p'), data: { title: tp.title, cats: tp.cats, values, cards, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.gleich.h1', v, {}), hint(2, 'fo.gleich.h2', v, { show: true })], meta };
        }
      }
      if (kind === 'fehlend') { const tp = topic(rng, 4), step = rng.pick([1, 2]), values = vals(rng, 4, step, 10 * step, step, false), i = rng.int(0, 3), rest = values.filter((_, k) => k !== i), t = sum(values), v = { t, a: tp.cats[i].name, sum: rest.join(' + '), r: sum(rest), s: values[i] }; return { key: 'fehlend' + step + values.join('.') + i, kind, prompt: T('fo.fehlend.p'), data: { title: tp.title, cats: tp.cats, values, step, i, story: T('fo.fehlend.s', v), vars: v }, answerType: 'number', solution: values[i], maxLen: 2, hints: [hint(1, 'fo.fehlend.h1', v, {}), hint(2, 'fo.fehlend.h2', v, {})], meta }; }
      if (kind === 'doppelt') { const tp = topic(rng, 3), step = rng.pick([1, 2]), x = rng.int(2, 5) * step, y = 2 * x, k = rng.int(1, Math.min(6, y - 1)), v = { a: tp.cats[0].name, b: tp.cats[1].name, c: tp.cats[2].name, x, y, k, s: y - k }; return { key: 'doppelt' + step + x + ':' + k + tp.cats[0].name, kind, prompt: T('fo.doppelt.p', v), data: { title: tp.title, cats: tp.cats, x, k, step, story: T('fo.doppelt.s', v), vars: v }, answerType: 'number', solution: y - k, maxLen: 2, hints: [hint(1, 'fo.doppelt.h1', v, {}), hint(2, 'fo.doppelt.h2', v, {})], meta }; }
      for (;;) {
        const tp = topic(rng, 4), step = rng.pick([2, 5]), values = vals(rng, 4, step, 10 * step, step, false), nm = i => tp.cats[i].name, pair = () => { const a = rng.int(0, 3); let b = rng.int(0, 2); if (b >= a) b++; return [a, b]; }, mx = Math.max(...values);
        if (values.filter(x => x === mx).length > 1) continue;
        const st = rng.shuffle(['meisten', 'mehr', 'gesamt', 'gleich', 'doppelt']).map(type => {
          const lie = rng.chance(0.5), [a, b] = pair();
          if (type === 'meisten') { const i = lie ? rng.pick([0, 1, 2, 3].filter(k => values[k] !== mx)) : values.indexOf(mx); return { text: T('fo.s.meisten', { a: nm(i) }), ok: values[i] === mx }; }
          if (type === 'mehr') { const [hi, lo] = values[a] >= values[b] ? [a, b] : [b, a], n = values[hi] - values[lo] + (lie ? step : 0); return { text: T('fo.s.mehr', { a: nm(hi), b: nm(lo), n }), ok: n === values[hi] - values[lo] }; }
          if (type === 'gesamt') { const n = sum(values) + (lie ? rng.pick([-step, step]) : 0); return { text: T('fo.s.gesamt', { n }), ok: n === sum(values) }; }
          if (type === 'gleich') return { text: T('fo.s.gleich', { a: nm(a), b: nm(b) }), ok: values[a] === values[b] };
          return { text: T('fo.s.doppelt', { a: nm(a), b: nm(b) }), ok: values[a] === 2 * values[b] };
        });
        const sol = st.map((s, i) => (s.ok ? i : -1)).filter(i => i >= 0); if (sol.length < 2 || sol.length > 3) continue;
        const v = { list: sol.map(i => ABC[i]).join(', ') };
        return { key: 'aussage' + step + values.join('.') + st.map(s => (s.ok ? 'j' : 'n')).join(''), kind: 'aussage', prompt: T('fo.aussage.p'), data: { title: tp.title, cats: tp.cats, values, step, st, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.aussage.h1', v, {}), hint(2, 'fo.aussage.h2', v, { show: true })], meta };
      }
    },
    check(task, ans) { const k = task.kind; if (k === 'gleich' || k === 'aussage') return res(same(ans, task.solution)); if (k === 'skalen') return res(ans === 'a'); const a = Number(ans), s = task.solution, d = task.data; return a === s ? res(true) : res(false, d.step > 1 && a > 0 && a * d.step === s ? 'SKALA_SCHRITT' : Math.abs(a - s) === 1 ? 'EINS_DANEBEN' : undefined); },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => ABC[i]).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => (Array.isArray(task.solution) ? task.solution.slice() : task.solution),
    label: task => { const d = task.data; return { skalen: 'Begründe: gleiche Daten, ' + (d.steps || []).join('er- und ') + 'er-Schritte', gleich: 'Finde alle Diagramme zur Tabelle', fehlend: 'Fehlende Säule bei Summe ' + (d.vars || {}).t, doppelt: 'Doppelt so viele und ' + d.k + ' weniger', aussage: 'Finde alle passenden Sätze zum Diagramm' }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      const pick = (els) => { cur.sel = []; cur.draw = () => els.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); }); els.forEach((b, i) => { b.onclick = () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(y => y !== i) : cur.sel.concat(i).sort((p, q) => p - q); cur.draw(); }; }); };
      if (k === 'skalen') { const row = h('div', { class: 'g1-pair' }); cur.wrap.append(row); d.steps.forEach(s => { const bx = h('div', { class: 'g1-pairbox' }); row.append(bx); chart({ cats: d.cats, values: d.values, step: s, rows: Math.max(...d.values) / s <= 5 ? 5 : 10, mini: true, interactive: false }, bx); }); }
      else if (k === 'gleich') { cur.wrap.classList.add('g1-two'); cur.wrap.append(table(d.cats, d.values, { nums: true, flat: true })); const btns = d.cards.map((c, i) => { const b = h('button', { type: 'button', class: 'btn g1-card', 'aria-pressed': 'false', 'aria-label': 'Diagramm ' + ABC[i] }, h('b', { text: ABC[i] })); chart({ cats: c.cats, values: c.values, step: c.step, rows: Math.max(Math.ceil(8 / c.step), Math.ceil(Math.max(...c.values) / c.step)), mini: true, short: true, interactive: false }, b); return b; }); pick(btns); cur.wrap.append(h('div', { class: 'g1-cards', role: 'group' }, btns)); }
      else if (k === 'fehlend') { const shown = d.values.slice(); shown[d.i] = 0; chart({ cats: d.cats.map((c, i) => (i === d.i ? { name: c.name + ' ?', color: c.color } : c)), values: shown, step: d.step, rows: 10, title: d.title, interactive: false }); cur.ch.highlight(d.i); story(d.story); }
      else if (k === 'doppelt') { chart({ cats: d.cats.map((c, i) => (i ? { name: c.name + ' ?', color: c.color } : c)), values: [d.x, 0, 0], step: d.step, rows: 10, title: d.title, interactive: false }); story(d.story); }
      else { cur.wrap.classList.add('g1-two', 'g1-compact'); chart({ cats: d.cats, values: d.values, step: d.step, rows: 10, title: d.title, interactive: false }); const btns = d.st.map((s, i) => h('button', { type: 'button', class: 'btn g1-stmt', 'aria-pressed': 'false' }, h('b', { text: ABC[i] }), h('span', { text: s.text }))); pick(btns); cur.wrap.append(h('div', { class: 'g1-stmts', role: 'group' }, btns)); }
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     Erweiterung 1.1 (W-G1): Diagramme kritisch lesen · große Werte mit Runden · Mittelwert („gerecht verteilen“)
     ===================================================================================================== */
  const NS = 'http://www.w3.org/2000/svg', F = n => LA.fmt(n);
  /** Säulendiagramm als SVG. opts: { vals, names, base (Achsenstart), ticks (Beschriftungen, evtl. ungleichmäßig), pict (Bildsymbole, in beiden Richtungen skaliert) } */
  function critSvg(o) {
    const W = 380, H = 230, x0 = 58, y0 = 200, top = 20, n = o.vals.length, bw = 64, gap = (W - x0 - 20 - n * bw) / Math.max(1, n);
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H + 30}`); svg.setAttribute('width', W); svg.setAttribute('height', H + 30); svg.setAttribute('class', 'g1-crit'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', T('kr.aria', { list: o.names.map((nm, i) => nm + ' ' + F(o.vals[i])).join(', ') }));
    let s = `<line class="g1-ax" x1="${x0}" y1="${top - 6}" x2="${x0}" y2="${y0}"/><line class="g1-ax" x1="${x0}" y1="${y0}" x2="${W - 10}" y2="${y0}"/>`;
    // Höhe: bei ungleichen Schritten liegen die Beschriftungen in gleichen Abständen (wie im Fehlerdiagramm)
    const ticks = o.ticks, ypos = v => { if (o.uneven) { let i = 0; while (i < ticks.length - 1 && ticks[i + 1] < v) i++; const a = ticks[i], b = ticks[Math.min(i + 1, ticks.length - 1)], t = b > a ? (v - a) / (b - a) : 0; return y0 - (i + t) * (y0 - top) / (ticks.length - 1); } return y0 - (v - o.base) / (ticks[ticks.length - 1] - o.base) * (y0 - top); };
    for (const t of ticks) { const y = ypos(t); s += `<line class="g1-grid" x1="${x0}" y1="${y}" x2="${W - 10}" y2="${y}"/><text class="g1-tick" x="${x0 - 6}" y="${y}">${F(t)}</text>`; }
    if (o.base > 0) s += `<path class="g1-cut" d="M${x0 - 8} ${y0 - 14} l16 -6 M${x0 - 8} ${y0 - 6} l16 -6"/>`;
    o.vals.forEach((v, i) => {
      const x = x0 + gap / 2 + i * (bw + gap), y = ypos(v);
      if (o.pict) { const k = v / o.vals[0], sz = 46 * k; s += `<text class="g1-pict" x="${x + bw / 2}" y="${y0 - 4}" font-size="${sz}">${o.pict}</text>`; }
      else s += `<rect class="g1-bar c${i}" x="${x}" y="${y}" width="${bw}" height="${y0 - y}"/>`;
      s += `<text class="g1-name" x="${x + bw / 2}" y="${y0 + 22}">${LA.esc(o.names[i])}</text>`;
    });
    svg.innerHTML = s;
    return svg;
  }
  const KR = ['abgeschnitten', 'ungleich', 'bild', 'fair'];
  const NAMES2 = [['Klasse 4a', 'Klasse 4b'], ['Montag', 'Dienstag'], ['Firma A', 'Firma B'], ['Eis Vanille', 'Eis Schoko']];
  const kritisch = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(KR), names = rng.pick(NAMES2);
      let vals, base = 0, ticks, uneven = false, pict = null, claim, ok;
      if (kind === 'abgeschnitten') { const a = 10 * rng.int(8, 12); vals = [a, a + 10 * rng.int(1, 2)]; base = a - 10 * rng.int(1, 2); ticks = [base, base + 10, base + 20, base + 30, base + 40].filter(t => t <= Math.max(...vals) + 10); claim = 'doppelt'; ok = false; }
      else if (kind === 'ungleich') { vals = [rng.pick([20, 30, 40]), rng.pick([60, 80, 100])]; ticks = [0, 10, 20, 50, 100]; uneven = true; claim = 'fast'; ok = false; }
      else if (kind === 'bild') { const a = rng.int(2, 5) * 10; vals = [a, 2 * a]; ticks = [0, a, 2 * a]; pict = rng.pick(['🍎', '🚲', '📚']); claim = 'vier'; ok = false; }
      else { const a = rng.int(2, 5) * 10; vals = [a, 2 * a]; ticks = [0, a / 2, a, 3 * a / 2, 2 * a]; claim = 'doppelt'; ok = true; }
      const v = { a: names[0], b: names[1], va: F(vals[0]), vb: F(vals[1]), f: (vals[1] / vals[0]).toString().replace('.', ','), base: F(base), claim: T('kr.claim.' + claim, { b: names[1], a: names[0] }) };
      return { key: 'kr' + kind + vals.join('.') + names[0], kind, prompt: T('kr.p', v), data: { kind, vals, names, base, ticks, uneven, pict, ok, vars: v }, answerType: 'choice', solution: ok ? 'stimmt' : 'taeuscht',
        choices: [{ value: 'stimmt', label: T('kr.stimmt') }, { value: 'taeuscht', label: T('kr.taeuscht') }], hints: [hint(1, 'kr.h1.' + kind, v, {}), hint(2, 'kr.h2.' + kind, v, {})], meta: { ab: kind === 'bild' ? 'III' : 'II', competence: 'kritisch' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, task.data.ok ? undefined : 'DIAGRAMM_TAEUSCHT')),
    solve: task => task.solution,
    label: task => 'Kritisch lesen: ' + task.kind,
    praise: task => T('kr.ok.' + task.kind, task.data.vars),
    variant: (task, rng, lp) => kritisch.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.wrap.append(critSvg(d)); },
    resultText: resultText('kritisch')
  };

  /** Große Werte runden (Stufe 4): Besucherzahlen ablesen und sinnvoll gerundet angeben */
  const GROSS = [['zoo', 'Besucher im Zoo'], ['stadion', 'Zuschauer im Stadion'], ['buecherei', 'ausgeliehene Bücher'], ['fahrrad', 'gezählte Fahrräder']];
  const grosswerte = {
    generate(level, lp, rng) {
      const [id, what] = rng.pick(GROSS), place = rng.pick(lp === 'F' ? [1000] : [1000, 1000, 10000]), x = rng.int(12000, 98000) + rng.int(0, 999), r = Math.round(x / place) * place;
      if (r === x) return grosswerte.generate(level, lp, rng);
      const down = Math.floor(x / place) * place, v = { x: F(x), r: F(r), p: F(place), w: what, d: F(down) };
      return { key: 'gw' + id + x + ':' + place, kind: 'p' + place + (r > x ? 'u' : 'd'), prompt: T('gw.p', v), data: { x, place, r, down, vars: v }, answerType: 'number', solution: r, maxLen: 6,
        hints: [hint(1, 'gw.h1', v, {}), hint(2, 'gw.h2', v, {})], meta: { ab: 'I', competence: 'lesen' } };
    },
    check: (task, ans) => { const a = Number(ans), d = task.data; return a === d.r ? res(true) : res(false, a === d.down && d.down !== d.r ? 'RUNDEN_ABGESCHNITTEN' : undefined); },
    solve: task => task.solution,
    label: task => 'Runden ' + task.data.x + ' auf ' + task.data.place,
    praise: task => T('gw.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'g1-big', text: task.data.vars.x }), h('p', { class: 'g1-unit', text: task.data.vars.w })); },
    resultText: resultText('grosswerte')
  };

  /** Mittelwert informell: „Wenn alle gleich viel hätten …“ – gerecht verteilen */
  const mittel = {
    generate(level, lp, rng) {
      for (;;) {
        const n = rng.int(3, lp === 'F' ? 3 : 5), m = rng.int(3, 9), vals = Array.from({ length: n }, () => m);
        for (let k = 0; k < 6; k++) { const i = rng.int(0, n - 1), j = rng.int(0, n - 1), d = rng.int(1, 3); if (i !== j && vals[i] - d >= 1) { vals[i] -= d; vals[j] += d; } }
        if (vals.every(x => x === m) || Math.max(...vals) > 12) continue;
        const names = rng.shuffle(['Ida', 'Ben', 'Lina', 'Ali', 'Mia', 'Tom']).slice(0, n), v = { n, m, sum: vals.reduce((a, b) => a + b, 0), list: vals.join(' + ') };
        return { key: 'mi' + vals.join('.'), kind: 'n' + n, prompt: T('mi.p', v), data: { vals, names, m, vars: v }, answerType: 'number', solution: m, maxLen: 2,
          hints: [hint(1, 'mi.h1', v, {}), hint(2, 'mi.h2', v, { even: true })], meta: { ab: 'II', competence: 'mittel' } };
      }
    },
    check: (task, ans) => { const a = Number(ans), d = task.data; return a === d.m ? res(true) : res(false, a === d.vars.sum ? 'MITTEL_SUMME' : undefined); },
    solve: task => task.solution,
    label: task => 'Gerecht verteilen: ' + task.data.vals.join(', '),
    praise: task => T('mi.ok', task.data.vars),
    stacks(task, even) {
      const d = task.data, box = h('div', { class: 'g1-stacks', role: 'img', 'aria-label': T(even ? 'mi.aria.gleich' : 'mi.aria', { list: d.names.map((nm, i) => nm + ' ' + (even ? d.m : d.vals[i])).join(', ') }) });
      d.vals.forEach((v, i) => box.append(h('div', { class: 'g1-stack' }, h('div', { class: 'g1-col' }, Array.from({ length: even ? d.m : v }, () => h('i', { class: 'g1-block c' + (i % 4) }))), h('span', { class: 'g1-sname', text: d.names[i] }))));
      return box;
    },
    render(stage, task, ctx) { mount(stage, ctx); cur.stHost = h('div', {}, mittel.stacks(task, false)); cur.wrap.append(cur.stHost); },
    applyHint(hi, task) { if ((hi.action || {}).even) cur.stHost.replaceChildren(mittel.stacks(task, true)); },
    afterOk(task) { cur.stHost.replaceChildren(mittel.stacks(task, true)); },
    resultText: resultText('mittel')
  };

  LA.app = { modes: { zaehlen, uebertragen, lesen, fehler, skala, umfrage: { free: umfrage }, forscher, kritisch, grosswerte, mittel }, TOPICS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
