/* E4 Lineal und Längen – App-Karte E4 in LERNAPPS.md.
   Übungsformen: messen · zeichnen · ordnen · umwandeln · schaetzen · raetsel · duell (zu zweit, frei) · einstellen (Kalibrierung, frei) · forscher
   Alle Längen intern in Millimetern (ganze Zahlen). */
(function (g) {
  'use strict';
  const LA = g.LA, R = LA.Ruler;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode) => (ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }));
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const NAMES = ['Ida', 'Ben', 'Samet', 'Lina', 'Ali', 'Mia'];
  const UNIT = { mm: 1, cm: 10, m: 1000, km: 1000000 };
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'e4-mat' });
    stage.append(wrap);
    cur = { wrap, stage, ctx, parts: [] };
    const onResize = () => { if (cur.rl) cur.rl.fit(width()); };
    g.addEventListener('resize', onResize);
    ctx.onLeave(() => { g.removeEventListener('resize', onResize); for (const p of cur.parts) p.destroy(); });
    return cur;
  }
  const width = () => Math.max(280, (cur.wrap.clientWidth || 620) - 20);
  const ruler = opts => { const r = new R(cur.wrap, Object.assign({ need: 130, grow: true, width: width() }, opts)); cur.parts.push(r); cur.rl = r; return r; };
  const story = (text, q) => cur.wrap.append(h('div', { class: 'e4-story' }, h('p', { text }), q ? h('p', { class: 'e4-q', text: q }) : null));
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.rl) cur.rl.setInteractive(false); if (onLock) onLock(); } });
  function orderCards(items) {
    cur.seq = [];
    const pool = h('div', { class: 'e4-pool', role: 'group', 'aria-label': 'Karten' }), row = h('div', { class: 'e4-row', role: 'group', 'aria-label': 'Deine Reihenfolge' }), back = h('button', { type: 'button', class: 'btn e4-back', text: T('ol.back'), onclick: () => { if (cur.locked || !cur.seq.length) return; cur.seq.pop(); cur.draw(); } });
    cur.draw = () => {
      pool.replaceChildren(...items.map(x => h('button', { type: 'button', class: 'btn e4-card', text: x, disabled: !!cur.locked || cur.seq.includes(x), onclick: () => { cur.seq.push(x); cur.draw(); } })));
      row.replaceChildren(...items.map((_, i) => h('span', { class: 'e4-place' + (cur.seq[i] != null ? ' is-set' : ''), text: cur.seq[i] != null ? cur.seq[i] : '' })));
      back.disabled = !!cur.locked || !cur.seq.length; LA.app.seq = cur.seq.slice();
    };
    cur.wrap.append(pool, row, back); cur.draw();
  }

  /* 1  Messen (P1, AB I): Lineal bei 0 anlegen, Länge ablesen */
  const messen = {
    generate(level, lp, rng) {
      const fine = level === 2;
      for (;;) {
        const L = fine ? rng.int(2, 12) * 10 + rng.int(1, 9) : rng.int(2, 12) * 10;
        const zero = rng.pick(lp === 'F' ? [-10, -10, -20, 20] : fine && lp === 'Fuchs' ? [-10, -10, -15, -25, 12, 27, -8] : [-10, -10, -20, -30, 10, 20, 30]);
        if (L - zero < 10 || L - zero > 139) continue;
        const v = { r: R.fmt(L) }, c = Math.floor(L / 10), r = L % 10;
        return { key: 'me' + L + ':' + zero, prompt: T('me.p'), data: { L, zero, fine, vars: v }, answerType: fine ? 'component' : 'number', solution: fine ? [c, r] : c, maxLen: 2, hints: [hint(1, 'me.h1', v, {}), hint(2, 'me.h2', v, { align: true })], meta: { ab: 'I', competence: 'messen' } };
      }
    },
    check(task, ans) {
      const d = task.data, raw = d.fine ? ans.map(x => (x === '' || x == null ? NaN : Number(x))) : [Number(ans), 0], a = raw[0] * 10 + raw[1];
      if (a === d.L) return res(true);
      if (a === d.L - d.zero || a === d.L + 10) return res(false, 'NULLPUNKT');
      return res(false, d.fine && raw[0] * 10 + raw[1] !== d.L && raw[1] * 10 + raw[0] === d.L ? 'EINHEIT' : undefined);
    },
    brief: (ans, task) => (task.data.fine ? (ans[0] || '–') + ' cm ' + (ans[1] || '–') + ' mm' : ans + ' cm'),
    solve: task => (Array.isArray(task.solution) ? task.solution.slice() : task.solution),
    label: task => 'Streifen messen: ' + R.fmt(task.data.L) + ' (Lineal liegt zuerst ' + (task.data.zero < 0 ? 'mit der ' + R.fmt(-task.data.zero).replace(' cm', '').replace(' mm', ' mm') + ' am Anfang' : R.fmt(task.data.zero) + ' zu weit rechts') + ')',
    praise: task => T('me.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx); ruler({ obj: d.L, mode: 'measure', zero: d.zero, fine: d.fine });
      if (d.fine) { cur.targets = [h('span', { class: 'e4-slot' }), h('span', { class: 'e4-slot' })]; cur.wrap.append(h('div', { class: 'e4-ans' }, cur.targets[0], h('span', { class: 'e4-unit', text: 'cm' }), cur.targets[1], h('span', { class: 'e4-unit', text: 'mm' }))); }
    },
    input(entry, task, submit) {
      const tpl = [['_'], ['_']]; tpl.maxLen = 2;
      const api = LA.inputs.slots(entry, 2, rows => submit(rows.map(r => r[0])), null, tpl), box = entry.querySelector('.slots'), slots = [...box.querySelectorAll('.slot')];
      slots.forEach((s, i) => { s.setAttribute('aria-label', T(i ? 'me.mm' : 'me.cm')); cur.targets[i].replaceChildren(s); }); box.hidden = true;
      const sol = api.solution; api.solution = t => sol([t.solution]); api.mark = k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); };
      return api;
    },
    applyHint(hi) { if ((hi.action || {}).align) { cur.rl.setInteractive(false); cur.rl.highlight(true); cur.rl.animateSolution([{ zero: 0 }]); } },
    resultText: resultText('messen')
  };
  const messenInput = messen.input;
  messen.input = (entry, task, submit) => (task.data.fine ? messenInput(entry, task, submit) : null);

  /* 2  Strecke zeichnen (P1, AB I) */
  const zeichnen = {
    generate(level, lp, rng) {
      const fine = level === 2, L = fine ? rng.int(lp === 'F' ? 2 : 1, 11) * 10 + (lp === 'F' ? 5 : rng.int(1, 9)) : rng.int(2, 12) * 10, asMm = fine && lp !== 'F' && rng.chance(0.3);
      const v = { r: asMm ? L + ' mm' : R.fmt(L) };
      return { key: 'ze' + L + (asMm ? 'm' : ''), prompt: T('ze.p', v), data: { L, fine, asMm, vars: v }, answerType: 'component', solution: L, hints: [hint(1, 'ze.h1', v, {}), hint(2, 'ze.h2', v, { show: true })], meta: { ab: 'I', competence: 'messen' } };
    },
    check(task, ans) { const L = task.data.L; if (ans === L) return res(true); return res(false, ans === L - 10 || ans === L + 10 ? 'NULLPUNKT' : ans > 0 && (ans * 10 === L || ans === L * 10 || (L % 10 && ans === (L % 10) * 10 + Math.floor(L / 10))) ? 'EINHEIT' : undefined); },
    brief: ans => (ans ? R.fmt(ans) + ' gezeichnet' : 'nichts gezeichnet'),
    solve: task => task.solution,
    label: task => 'Strecke zeichnen: ' + task.data.vars.r,
    praise: task => T('ze.ok', { r: R.fmt(task.data.L) }),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); ruler({ mode: 'draw', fine: d.fine }); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.rl.getValue().draw),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.locked = true; cur.rl.setInteractive(false); cur.rl.animateSolution([{ draw: task.data.L }]); } },
    resultText: resultText('zeichnen')
  };

  /* 3  Ordnen nach Länge (AB I) */
  const numOf = txt => parseInt(txt, 10), unitOf = txt => txt.split(' ').pop();
  function lengths(level, lp, rng) {
    const n = lp === 'F' ? 3 : lp === 'S' ? 4 : 5, out = [], fam = rng.pick(['m', 'km']);
    for (let guard = 0; out.length < n && guard < 200; guard++) {
      let it;
      if (level === 1) { const c = rng.int(1, 30); it = { txt: c + ' cm', mm: c * 10 }; }
      else if (level === 2) { const c = rng.int(1, 15), r = lp === 'F' ? 0 : rng.pick([0, 0, rng.int(1, 9)]), mm = c * 10 + r; it = { mm, txt: r ? rng.pick([c + ' cm ' + r + ' mm', mm + ' mm']) : rng.pick([c + ' cm', mm + ' mm']) }; }
      else if (fam === 'm') { if (rng.chance(0.25)) { const c = rng.int(3, 9) * 10; it = { mm: c * 10, txt: c + ' cm' }; } else { const a = rng.int(1, 5), b = lp === 'F' ? 0 : rng.pick([0, 0, 5, 10, 20, 50, 80]), v = a * 100 + b; it = { mm: v * 10, txt: b ? rng.pick([a + ' m ' + b + ' cm', v + ' cm']) : rng.pick([a + ' m', v + ' cm']) }; } }
      else if (rng.chance(0.25)) { const c = rng.int(2, 9) * 100; it = { mm: c * 1000, txt: c + ' m' }; }
      else { const a = rng.int(1, 4), b = lp === 'F' ? 0 : rng.pick([0, 0, 100, 250, 500, 800]), v = a * 1000 + b; it = { mm: v * 1000, txt: b ? rng.pick([a + ' km ' + b + ' m', v + ' m']) : rng.pick([a + ' km', v + ' m']) }; }
      if (!out.some(o => o.mm === it.mm || o.txt === it.txt)) out.push(it);
    }
    return { items: out, fam };
  }
  const byNum = items => items.map((it, i) => ({ it, i })).sort((a, b) => numOf(a.it.txt) - numOf(b.it.txt) || a.i - b.i).map(x => x.it.txt);
  const ordnen = {
    generate(level, lp, rng) {
      for (;;) {
        const { items, fam } = lengths(level, lp, rng), sorted = items.slice().sort((a, b) => a.mm - b.mm), sol = sorted.map(x => x.txt);
        if (level > 1 && new Set(items.map(x => unitOf(x.txt))).size < 2) continue;
        if (level > 1 && lp !== 'F' && same(byNum(sorted), sol)) continue;
        let cards; do cards = rng.shuffle(sol); while (same(cards, sol));
        const v = { list: sol.join(' < '), u: level === 2 ? 'mm' : fam === 'm' ? 'cm' : 'm' };
        return { key: 'ol' + cards.join('|'), prompt: T('ol.p'), data: { items: sorted, cards, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, level === 1 ? 'ol.h1.cm' : 'ol.h1', v, {}), hint(2, 'ol.h2', v, { show: true })], meta: { ab: 'I', competence: 'vorstellen' } };
      }
    },
    check(task, ans) { if (same(ans, task.solution)) return res(true); return res(false, ans.length === task.solution.length && same(ans, byNum(task.data.items)) ? 'EINHEIT' : undefined); },
    brief: ans => (ans.length ? ans.join(', ') : 'nichts geordnet'),
    solve: task => task.solution.slice(),
    label: task => 'Ordnen: ' + task.solution.join(' < '),
    praise: task => T('ol.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); orderCards(task.data.cards); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.seq.slice(), () => cur.draw()),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.seq = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('ordnen')
  };

  /* 4  Umwandeln (AB I) mit Umwandlungs-Treppe */
  const RULE = { 'cm-mm': '1 cm = 10 mm', 'm-cm': '1 m = 100 cm', 'km-m': '1 km = 1000 m', 'm-mm': '1 m = 1000 mm' };
  const umwandeln = {
    generate(level, lp, rng) {
      const kind = rng.pick(level === 2 ? (lp === 'F' ? ['cm>mm', 'm>cm'] : lp === 'S' ? ['cm>mm', 'mm>cm', 'm>cm', 'cm>m', 'cmmm>mm'] : ['cm>mm', 'mm>cm', 'm>cm', 'cm>m', 'cmmm>mm', 'mcm>cm']) : (lp === 'F' ? ['km>m', 'm>cm', 'cm>mm'] : ['km>m', 'm>km', 'mcm>cm', 'kmm>m', 'm>mm']));
      const big = { 'cm>mm': 'cm', 'mm>cm': 'cm', 'cmmm>mm': 'cm', 'm>cm': 'm', 'cm>m': 'm', 'mcm>cm': 'm', 'km>m': 'km', 'm>km': 'km', 'kmm>m': 'km', 'm>mm': 'm' }[kind], small = { cm: 'mm', m: 'cm', km: 'm' }[big], lo = kind === 'm>mm' ? 'mm' : small, f = UNIT[big] / UNIT[lo];
      let from, to, sol, n = null, traps = [], way;
      if (kind === 'cmmm>mm' || kind === 'mcm>cm' || kind === 'kmm>m') {
        const a = rng.int(1, kind === 'cmmm>mm' ? 20 : kind === 'mcm>cm' ? 9 : 5), b = kind === 'cmmm>mm' ? rng.int(1, 9) : kind === 'mcm>cm' ? rng.pick([rng.int(1, 9), rng.int(1, 9), rng.int(10, 99)]) : rng.pick([5, 8, 20, 50, 75, 250, 400]);
        from = a + ' ' + big + ' ' + b + ' ' + lo; to = lo; sol = a * f + b; traps = [Number('' + a + b), a * f * 10 + b, a * 10 + b].filter(x => x !== sol); way = from + ' = ' + a * f + ' ' + lo + ' + ' + b + ' ' + lo + ' = ' + sol + ' ' + lo;
      } else if (kind === 'mm>cm' || kind === 'cm>m' || kind === 'm>km') { n = rng.int(1, kind === 'mm>cm' ? 30 : 9); from = n * f + ' ' + lo; to = big; sol = n; way = from + ' = ' + n + ' · ' + f + ' ' + lo + ' = ' + n + ' ' + big; n = n * f; }
      else { n = rng.int(1, kind === 'cm>mm' ? (lp === 'F' ? 10 : 30) : kind === 'km>m' && lp !== 'F' ? 20 : 9); from = n + ' ' + big; to = lo; sol = n * f; way = from + ' = ' + n + ' · ' + f + ' ' + lo + ' = ' + sol + ' ' + lo; }
      const v = { rule: RULE[big + '-' + lo], way };
      return { key: 'um' + from + '>' + to, prompt: T('um.p'), data: { kind, from, to, units: [big, lo], n, traps, vars: v }, answerType: 'number', solution: sol, maxLen: 5, hints: [hint(1, 'um.h1', v, { step: true }), hint(2, 'um.h2', v, { step: true })], meta: { ab: 'I', competence: 'umwandeln' } };
    },
    check(task, ans) {
      const a = Number(ans), s = task.solution, d = task.data;
      if (a === s) return res(true);
      if (d.n != null && a === d.n) return res(false, 'EINHEIT');
      const q = a > s ? a / s : a > 0 ? s / a : 0;
      return res(false, [10, 100, 1000].includes(q) || d.traps.includes(a) ? 'UMWANDLUNG_NULLEN' : undefined);
    },
    solve: task => task.solution,
    label: task => 'Umwandeln: ' + task.data.from + ' = ? ' + task.data.to,
    praise: task => T('um.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.wrap.append(h('div', { class: 'e4-eq' }, h('span', { text: d.from + ' = ' }), h('span', { class: 'e4-box', text: '?' }), h('span', { text: ' ' + d.to })));
      const steps = ['km', 'm', 'cm', 'mm'], fac = ['· 1000', '· 100', '· 10'];
      cur.stairs = h('div', { class: 'e4-stairs', role: 'img', 'aria-label': 'Umwandlungs-Treppe: 1 km = 1000 m, 1 m = 100 cm, 1 cm = 10 mm' }, steps.map((u, i) => h('div', { class: 'e4-step e4-s' + i + (d.units.includes(u) ? ' is-on' : '') }, h('b', { text: u }), i < 3 ? h('span', { class: 'e4-fac', text: fac[i] }) : null)));
      cur.wrap.append(cur.stairs);
    },
    applyHint(hi) { if ((hi.action || {}).step) cur.stairs.classList.add('is-hl'); },
    resultText: resultText('umwandeln')
  };

  /* 5  Schätzen mit Stützpunkten (AB II) */
  const THINGS = [
    { id: 'finger', q: 'Wie breit ist ein Finger ungefähr?', n: 1, u: 'cm', name: 'ein Finger (breit)', satz: 'Ein Finger ist ungefähr 1 cm breit.' },
    { id: 'stift', q: 'Wie lang ist ein Bleistift ungefähr?', n: 17, u: 'cm', name: 'ein Bleistift', satz: 'Ein Bleistift ist ungefähr 17 cm lang.' },
    { id: 'tuer', q: 'Wie hoch ist eine Tür ungefähr?', n: 2, u: 'm', name: 'eine Tür (hoch)', satz: 'Eine Tür ist ungefähr 2 m hoch.' },
    { id: 'schritt', q: 'Wie lang ist ein großer Schritt ungefähr?', n: 1, u: 'm', name: 'ein großer Schritt', satz: 'Ein großer Schritt ist ungefähr 1 m lang.' },
    { id: 'nagel', q: 'Wie dick ist ein Fingernagel ungefähr?', n: 1, u: 'mm', name: 'ein Fingernagel (dick)', satz: 'Ein Fingernagel ist ungefähr 1 mm dick.' },
    { id: 'ameise', q: 'Wie lang ist eine Ameise ungefähr?', n: 5, u: 'mm', name: 'eine Ameise', satz: 'Eine Ameise ist ungefähr 5 mm lang.' },
    { id: 'zimmer', q: 'Wie lang ist ein Klassenzimmer ungefähr?', n: 9, u: 'm', name: 'ein Klassenzimmer', satz: 'Ein Klassenzimmer ist ungefähr 9 m lang.' },
    { id: 'heft', q: 'Wie hoch ist ein Schulheft ungefähr?', n: 30, u: 'cm', name: 'ein Schulheft (hoch)', satz: 'Ein Schulheft ist ungefähr 30 cm hoch.' },
    { id: 'auto', q: 'Wie lang ist ein Auto ungefähr?', n: 4, u: 'm', name: 'ein Auto', satz: 'Ein Auto ist ungefähr 4 m lang.' },
    { id: 'klammer', q: 'Wie lang ist eine Büroklammer ungefähr?', n: 3, u: 'cm', name: 'eine Büroklammer', satz: 'Eine Büroklammer ist ungefähr 3 cm lang.' },
    { id: 'feld', q: 'Wie lang ist ein Fußballfeld ungefähr?', n: 100, u: 'm', name: 'ein Fußballfeld', satz: 'Ein Fußballfeld ist ungefähr 100 m lang.' },
    { id: 'gehen', q: 'Wie weit gehst du in 15 Minuten ungefähr?', n: 1, u: 'km', name: 'ein Weg von 15 Minuten', satz: 'In 15 Minuten gehst du ungefähr 1 km.' },
    { id: 'marathon', q: 'Wie lang ist ein Marathonlauf ungefähr?', n: 42, u: 'km', name: 'ein Marathonlauf', satz: 'Ein Marathonlauf ist ungefähr 42 km lang.' }
  ];
  const schaetzen = {
    generate(level, lp, rng) {
      const pool = THINGS.filter(t => level === 3 || t.u !== 'km'), kind = lp === 'F' ? 'einheit' : rng.pick(['einheit', 'einheit', 'ding']), th = rng.pick(pool), mm = th.n * UNIT[th.u], v = { satz: th.satz, l: th.n + ' ' + th.u }, meta = { ab: 'II', competence: 'vorstellen' }, hints = [hint(1, 'sc.h1', v, {}), hint(2, 'sc.h2', v, {})];
      if (kind === 'einheit') {
        const all = level === 3 ? ['mm', 'cm', 'm', 'km'] : ['mm', 'cm', 'm'], units = lp === 'F' ? all.filter(u => u === th.u || Math.abs(all.indexOf(u) - all.indexOf(th.u)) === 1).slice(0, 3) : all;
        return { key: 'sce' + th.id + units.join(''), prompt: th.q, data: { kind, th: th.id, units: all, vars: v }, answerType: 'choice', solution: th.n + ' ' + th.u, choices: units.map(u => ({ value: th.n + ' ' + u, label: th.n + ' ' + u })), hints, meta };
      }
      const others = rng.shuffle(pool.filter(t => { const m = t.n * UNIT[t.u]; return m >= mm * 4 || m * 4 <= mm; })).slice(0, 3), order = rng.shuffle([th].concat(others));
      return { key: 'scd' + order.map(t => t.id).join('.') + '>' + th.id, prompt: T('sc.p.ding', v), data: { kind, th: th.id, units: level === 3 ? ['mm', 'cm', 'm', 'km'] : ['mm', 'cm', 'm'], vars: v }, answerType: 'choice', solution: th.id, choices: order.map(t => ({ value: t.id, label: t.name })), hints, meta };
    },
    check(task, ans) { return ans === task.solution ? res(true) : res(false, task.data.kind === 'einheit' ? 'EINHEIT' : undefined); },
    brief: (ans, task) => (task.data.kind === 'ding' ? (THINGS.find(t => t.id === ans) || {}).name || String(ans) : String(ans)),
    solve: task => task.solution,
    label: task => (task.data.kind === 'einheit' ? 'Einheit schätzen: ' : 'Was passt zu ' + task.data.vars.l + '? ') + THINGS.find(t => t.id === task.data.th).name,
    praise: task => T('sc.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'e4-points' }, h('b', { text: T('sc.title') }), h('ul', {}, task.data.units.map(u => h('li', { text: T('sc.' + u) }))))); },
    resultText: resultText('schaetzen')
  };

  /* 6  Längen-Rätsel (AB II): Sachaufgaben mit Längen */
  const raetsel = {
    generate(level, lp, rng) {
      const kind = rng.pick(level === 2 ? (lp === 'F' ? ['rest', 'reihe'] : ['rest', 'reihe', 'groesser', 'unterschied']) : (lp === 'F' ? ['rest', 'reihe', 'weg'] : ['groesser', 'unterschied', 'weg', 'runden']));
      const [name, name2] = rng.shuffle(NAMES); let v, sol, traps = [], unit = [], h1 = 'lr.h1.m';
      if (kind === 'rest') { const a = lp === 'F' ? rng.int(1, 9) * 10 : rng.int(11, 89); sol = 100 - a; v = { name, a, s: sol }; traps = [1000 - a]; unit = [Math.abs(a - 1), a + 1]; }
      else if (kind === 'reihe') { const n = rng.int(2, lp === 'F' ? 5 : 9), a = rng.int(lp === 'F' ? 2 : 6, lp === 'F' ? 10 : 15); sol = n * a; v = { n, a, s: sol }; unit = [n + a]; h1 = 'lr.h1.mal'; }
      else if (kind === 'groesser') { const b = rng.int(5, 45), c = rng.int(3, 19), gg = 100 + b; sol = gg + c; v = { name, name2, b, c, g: gg, s: sol }; traps = [10 + b + c, 1000 + b + c]; unit = [1 + b + c]; }
      else if (kind === 'unterschied') { const a = rng.int(5, 12), b = rng.int(15, a * 10 - 6); sol = a * 10 - b; v = { a, b, A: a * 10, s: sol }; traps = [a * 100 - b]; unit = [Math.abs(a - b)]; h1 = 'lr.h1.mm'; }
      else if (kind === 'weg') { const a = lp === 'F' ? rng.int(1, 9) * 100 : rng.int(3, 18) * 50; sol = 1000 - a; v = { name, a, s: sol }; traps = [100 - a, 10000 - a].filter(x => x > 0); unit = [Math.abs(a - 1)]; h1 = 'lr.h1.km'; }
      else { const [a, n] = rng.pick([[250, 4], [500, 2], [200, 5], [500, 4], [250, 8], [400, 5], [200, 10], [500, 6], [1000, 3], [250, 12]]); sol = a * n / 1000; v = { name, a, n, T: a * n, s: sol }; traps = [a * n / 100, a * n / 10]; unit = [a * n]; h1 = 'lr.h1.km'; }
      v.way = T('lr.' + kind + '.w', v);
      return { key: 'lr' + kind + JSON.stringify([v.a, v.b, v.c, v.n]), prompt: T('lr.' + kind + '.q', v), data: { kind, traps: traps.filter(x => x !== sol), unit: unit.filter(x => x !== sol), story: T('lr.' + kind + '.s', v), vars: v }, answerType: 'number', solution: sol, maxLen: 4, hints: [hint(1, h1, v, {}), hint(2, 'lr.h2', v, {})], meta: { ab: 'II', competence: 'umwandeln' } };
    },
    check(task, ans) { const a = Number(ans), d = task.data; return a === task.solution ? res(true) : res(false, d.traps.includes(a) ? 'UMWANDLUNG_NULLEN' : d.unit.includes(a) ? 'EINHEIT' : undefined); },
    solve: task => task.solution,
    label: task => 'Längen-Rätsel: ' + task.data.story + ' ' + task.prompt,
    praise: task => T('lr.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); story(task.data.story); },
    resultText: resultText('raetsel')
  };

  /* 7  Schätz-Duell (zu zweit): beide schätzen die Länge eines Strichs, dann wird gemessen */
  function duell(box, ctx) {
    box.classList.add('e4-free');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), host = h('div', { class: 'e4-host' }), go = h('button', { type: 'button', class: 'btn btn-primary e4-go' }), score = h('p', { class: 'e4-score' }), kids = h('div', { class: 'e4-kids' });
    box.append(say, host, kids, go, score);
    const st = { L: 0, guess: [5, 5], score: [0, 0], phase: 'guess', winner: null }; let rl = null;
    const w = () => Math.max(280, (box.clientWidth || 640) - 40);
    const pub = () => { LA.app.duell = { L: st.L, guess: st.guess.slice(), score: st.score.slice(), phase: st.phase, winner: st.winner }; };
    const draw = () => {
      kids.replaceChildren(...[0, 1].map(i => { const k = T(i ? 'du.k2' : 'du.k1'), b = (txt, aria, dlt) => { const el = h('button', { type: 'button', class: 'btn e4-pm', 'aria-label': T(aria, { k }), text: txt, onclick: () => { st.guess[i] = Math.max(1, Math.min(20, st.guess[i] + dlt)); draw(); } }); el.disabled = st.phase !== 'guess'; return el; }; return h('div', { class: 'e4-kid' + (st.winner === i ? ' is-win' : '') }, h('b', { text: k }), b('−', 'du.less', -1), h('span', { class: 'e4-guess', text: st.guess[i] + ' cm' }), b('+', 'du.more', 1)); }));
      go.textContent = T(st.phase === 'guess' ? 'du.measure' : 'du.new'); score.textContent = T('du.score', { a: st.score[0], b: st.score[1] }); pub();
    };
    const start = () => { if (rl) rl.destroy(); const maxCm = Math.max(4, Math.min(14, Math.floor((w() - 48) / R.scale.px) - 1)); st.L = rng.int(2, maxCm); st.guess = [5, 5]; st.phase = 'guess'; st.winner = null; rl = new R(host, { obj: st.L * 10, mode: 'show', bare: true, interactive: false, need: st.L * 10, width: w() }); say.textContent = T('du.p'); draw(); };
    go.onclick = () => {
      if (st.phase !== 'guess') return start();
      const d = st.guess.map(x => Math.abs(x - st.L)); st.winner = d[0] === d[1] ? null : d[0] < d[1] ? 0 : 1; st.phase = 'done'; if (st.winner != null) st.score[st.winner]++;
      rl.o.bare = false; rl.render();
      say.textContent = st.winner == null ? T('du.tie', { l: st.L + ' cm' }) : T('du.win', { l: st.L + ' cm', k: T(st.winner ? 'du.k2' : 'du.k1') }); draw();
    };
    const onResize = () => rl && rl.fit(w()); g.addEventListener('resize', onResize);
    if (ctx.onLeave) ctx.onLeave(() => { g.removeEventListener('resize', onResize); if (rl) rl.destroy(); });
    start();
  }

  /* Lineal einstellen (Kalibrierung, je Gerät gespeichert) */
  function einstellen(box, ctx) {
    box.classList.add('e4-free');
    let px = R.scale.px;
    const say = h('p', { class: 'prompt', text: T('ka.p') }), status = h('p', { class: 'e4-status', 'aria-live': 'polite' }), line = h('div', { class: 'e4-cal', role: 'img', 'aria-label': T('ka.label') }, h('span', { text: T('ka.label') }));
    const draw = () => { line.style.width = (px * 10).toFixed(1) + 'px'; LA.app.kal = { px, saved: R.scale.px, calibrated: R.scale.calibrated }; };
    const b = (key, dlt, cls) => h('button', { type: 'button', class: 'btn e4-calbtn' + (cls || ''), text: T(key), onclick: () => { px = Math.max(24, Math.min(80, Math.round((px + dlt) * 10) / 10)); draw(); } });
    const save = h('button', { type: 'button', class: 'btn btn-primary e4-calbtn e4-save', text: T('ka.save'), onclick: () => { R.setScale(px); px = R.scale.px; status.textContent = T('ka.saved'); draw(); } });
    const reset = h('button', { type: 'button', class: 'btn e4-calbtn e4-reset', text: T('ka.reset'), onclick: () => { R.setScale(null); px = R.scale.px; status.textContent = T('ka.none'); draw(); } });
    status.textContent = T(R.scale.calibrated ? 'ka.is' : 'ka.none');
    box.append(say, h('div', { class: 'e4-calwrap' }, line), h('div', { class: 'e4-calbar' }, b('ka.less', -2), b('ka.less1', -0.2), b('ka.more1', 0.2), b('ka.more', 2)), h('div', { class: 'e4-calbar' }, save, reset), status);
    draw();
  }

  /* 8  Längen-Fuchs (AB III) */
  const FO = ['schulweg', 'stimmt', 'gleich', 'stapel', 'kette'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' }, name = rng.pick(NAMES);
      if (kind === 'schulweg' || kind === 'stimmt') {
        const w = rng.pick([200, 300, 400, 500, 600, 800, 1000, 1500]), W = w * 10, k = W / 1000;
        if (kind === 'schulweg') { const v = { name, w, W, k }; return { key: 'schulweg' + w + name, kind, prompt: T('fo.schulweg.p'), data: { w, story: T('fo.schulweg.s', v), vars: v }, answerType: 'number', solution: k, maxLen: 3, hints: [hint(1, 'fo.schulweg.h1', v, {}), hint(2, 'fo.schulweg.h2', v, {})], meta }; }
        const truth = rng.chance(0.4), c = truth ? k : k * 10, v = { name, w, W, k, c, h: w * 5 };
        const opts = truth ? [['a', 'fo.stimmt.ja'], ['b', 'fo.stimmt.x.fuenf'], ['c', 'fo.stimmt.x.nie']] : [['a', 'fo.stimmt.nein'], ['b', 'fo.stimmt.x.ja'], ['c', 'fo.stimmt.x.fast']], order = rng.shuffle(opts);
        return { key: 'stimmt' + w + ':' + c + order[0][0], kind, prompt: T('fo.stimmt.p'), data: { w, c, truth, story: T('fo.stimmt.s', v), vars: v }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o[0], label: T(o[1], v) })), hints: [hint(1, 'fo.stimmt.h1', v, {}), hint(2, 'fo.stimmt.h2', v, {})], meta };
      }
      if (kind === 'gleich') {
        const a = rng.int(1, 4), b = rng.int(2, 9), c = a * 100 + b, eq = rng.shuffle([c + ' cm', c * 10 + ' mm', a + ' m ' + b * 10 + ' mm']).slice(0, rng.int(2, 3)), ne = rng.shuffle([(a * 100 + b * 10) + ' cm', (a * 10 + b) + ' cm', (a * 1000 + b) + ' mm', a + ' m ' + b * 10 + ' cm', (c * 100) + ' mm']).slice(0, 6 - eq.length), cards = rng.shuffle(eq.concat(ne));
        const sol = cards.map((x, i) => (eq.includes(x) ? i : -1)).filter(i => i >= 0), v = { l: a + ' m ' + b + ' cm', c, list: sol.map(i => cards[i]).join(', ') };
        return { key: 'gleich' + c + cards.join('|'), kind, prompt: T('fo.gleich.p', v), data: { mm: c * 10, cards, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.gleich.h1', v, {}), hint(2, 'fo.gleich.h2', v, { show: true })], meta };
      }
      if (kind === 'stapel') { const t = rng.pick([2, 4, 5]), n = rng.pick(t === 5 ? [4, 6, 8, 10, 12, 20] : t === 4 ? [5, 10, 15, 20, 25] : [5, 10, 15, 20, 30, 40]), s = t * n, v = { t, n, s, k: s / 10 }; return { key: 'stapel' + t + ':' + n, kind, prompt: T('fo.stapel.p'), data: { t, n, story: T('fo.stapel.s', v), vars: v }, answerType: 'number', solution: s / 10, maxLen: 3, hints: [hint(1, 'fo.stapel.h1', v, {}), hint(2, 'fo.stapel.h2', v, {})], meta }; }
      const a = rng.pick([2, 4, 5, 10, 20, 25, 50]), v = { a, k: 100 / a };
      return { key: 'kette' + a, kind: 'kette', prompt: T('fo.kette.p'), data: { a, story: T('fo.kette.s', v), vars: v }, answerType: 'number', solution: 100 / a, maxLen: 3, hints: [hint(1, 'fo.kette.h1', v, {}), hint(2, 'fo.kette.h2', v, {})], meta };
    },
    check(task, ans) { if (task.kind === 'gleich') return res(same(ans, task.solution)); if (task.kind === 'stimmt') return res(ans === task.solution); const a = Number(ans), s = task.solution, q = a > s ? a / s : a > 0 ? s / a : 0; return a === s ? res(true) : res(false, [10, 100, 1000].includes(q) ? 'UMWANDLUNG_NULLEN' : undefined); },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => task.data.cards[i]).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => (Array.isArray(task.solution) ? task.solution.slice() : task.solution),
    label: task => { const d = task.data; return { schulweg: 'Fermi: Schulweg ' + d.w + ' m, km in einer Woche', stimmt: 'Begründe: ' + d.c + ' km in einer Woche bei ' + d.w + ' m Schulweg?', gleich: 'Finde alle Längen gleich ' + (d.vars || {}).l, stapel: 'Stapel aus ' + d.n + ' Heften je ' + d.t + ' mm in cm', kette: 'Stäbchen je ' + d.a + ' cm für 1 m' }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      if (task.kind !== 'gleich') return story(d.story);
      cur.sel = [];
      const btns = d.cards.map((x, i) => h('button', { type: 'button', class: 'btn e4-card', 'aria-pressed': 'false', text: x, onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(y => y !== i) : cur.sel.concat(i).sort((p, q) => p - q); cur.draw(); } }));
      cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
      cur.wrap.append(h('div', { class: 'e4-big', text: d.vars.l }), h('div', { class: 'e4-pool e4-grid', role: 'group' }, btns));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     Erweiterung 1.1 (W-E4): Stufe 0 Längen direkt und indirekt vergleichen (Kl. 1, ohne Maßeinheit) ·
     Stufe 5 Längen mit Komma (1,25 m) und Umwandeln in zwei Schritten
     ===================================================================================================== */
  const NSV = 'http://www.w3.org/2000/svg';
  const BAND = ['rot', 'blau'];
  const vergleich = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['direkt', 'direkt', 'indirekt']);
      for (;;) {
        const want = rng.pick(['rot', 'blau']), a = rng.int(3, 8), b = a + rng.pick([-2, -1, 1, 2, 3]);
        if (b < 2 || b > 9) continue;
        const len = { rot: want === 'rot' ? Math.max(a, b) : Math.min(a, b), blau: want === 'blau' ? Math.max(a, b) : Math.min(a, b) };
        // direkt: Die kürzere Schnur beginnt weiter rechts und endet weiter rechts – nur Anlegen an einem Ende zeigt die Länge
        const short = want === 'rot' ? 'blau' : 'rot', off = { rot: 0, blau: 0 }; off[short] = kind === 'direkt' ? len[want] - len[short] + rng.int(1, 2) : 0;
        const ends = { rot: off.rot + len.rot, blau: off.blau + len.blau }, endTrap = ends.rot > ends.blau ? 'rot' : ends.blau > ends.rot ? 'blau' : null;
        const v = { w: T('vl.' + want) };
        return { key: 'vl' + kind + len.rot + ':' + len.blau + ':' + off.rot + off.blau, kind, prompt: T('vl.p.' + kind), spoken: T('vl.s.' + kind), data: { len, off, endTrap, vars: v }, answerType: 'choice', solution: want,
          choices: BAND.map(x => ({ value: x, label: (x === 'rot' ? '🔴 ' : '🔵 ') + T('vl.' + x) })), hints: [hint(1, 'vl.h1.' + kind, v, {}), hint(2, 'vl.h2', v, { align: true })], meta: { ab: 'I', competence: 'vorstellen' } };
      }
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, ans === task.data.endTrap ? 'ENDE_STATT_LAENGE' : undefined)),
    solve: task => task.solution,
    label: task => 'Vergleichen (' + task.kind + '): rot ' + task.data.len.rot + ', blau ' + task.data.len.blau,
    praise: task => T('vl.ok.' + task.kind, task.data.vars),
    variant: (task, rng, lp) => vergleich.generate(task.level, lp, rng, task.kind),
    bands(task, aligned) {
      const d = task.data, u = 46, W = 12 * u, svg = document.createElementNS(NSV, 'svg'), col = { rot: '#dc2626', blau: '#2563eb' };
      svg.setAttribute('viewBox', `0 0 ${W} ${3 * u}`); svg.setAttribute('width', W); svg.setAttribute('height', 3 * u); svg.setAttribute('class', 'e4-bands'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', T('vl.aria'));
      let s = '';
      BAND.forEach((c, i) => {
        const x0 = (aligned ? 0 : d.off[c]) * u + u / 2, y = (i + 0.9) * u, L = d.len[c] * u;
        if (task.kind === 'indirekt') { for (let k = 0; k < d.len[c]; k++) s += `<rect class="e4-clip" x="${x0 + k * u + 3}" y="${y - 12}" width="${u - 6}" height="24" rx="12"/>`; s += `<line x1="${x0}" y1="${y + 20}" x2="${x0 + L}" y2="${y + 20}" stroke="${col[c]}" stroke-width="8" stroke-linecap="round"/>`; }
        else s += `<line x1="${x0}" y1="${y}" x2="${x0 + L}" y2="${y}" stroke="${col[c]}" stroke-width="14" stroke-linecap="round"/>`;
      });
      if (aligned) s += `<line class="e4-start" x1="${u / 2}" y1="6" x2="${u / 2}" y2="${3 * u - 6}"/>`;
      svg.innerHTML = s;
      return svg;
    },
    render(stage, task, ctx) { mount(stage, ctx); cur.bands = h('div', { class: 'e4-bandhost' }, vergleich.bands(task, false)); cur.wrap.append(cur.bands); },
    applyHint(hi, task) { if ((hi.action || {}).align) cur.bands.replaceChildren(vergleich.bands(task, true)); },
    afterOk(task) { cur.bands.replaceChildren(vergleich.bands(task, true)); },
    resultText: resultText('vergleich')
  };

  /** Längen mit Komma: 1,25 m = 125 cm; 3,5 cm = 35 mm; 2,5 km = 2500 m. Kommazahlen als Antwort werden ausgewählt (kein Komma im Ziffernblock). */
  const kz = (n, f) => String(n / f).replace('.', ',');
  const KM = ['m2cm', 'cm2mm', 'km2m', 'cm2m', 'm2km'];
  const komma = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(lp === 'F' ? ['m2cm', 'cm2mm', 'km2m'] : KM);
      const big = { m2cm: 'm', cm2mm: 'cm', km2m: 'km', cm2m: 'm', m2km: 'km' }[kind], small = { m: 'cm', cm: 'mm', km: 'm' }[big], f = UNIT[big] / UNIT[small];
      const whole = rng.int(1, 9), part = f === 10 ? rng.int(1, 9) : f === 100 ? rng.pick([5, 25, 50, 75, 20, 45, rng.int(1, 9) * 10]) : rng.pick([500, 250, 750, 100, 50]), n = whole * f + (f === 10 ? part : part);
      const dec = kz(n, f), v = { dec, big, small, n: LA.fmt(n), rule: RULE[big + '-' + small] };
      const toSmall = kind === 'm2cm' || kind === 'cm2mm' || kind === 'km2m';
      const base = { key: 'kz' + kind + n, kind, data: { n, f, big, small, toSmall, vars: v }, hints: [hint(1, 'kz.h1', v, {}), hint(2, 'kz.h2.' + (toSmall ? 'klein' : 'gross'), v, {})], meta: { ab: 'I', competence: 'umwandeln' } };
      if (toSmall) {
        // typische Kommafehler: Ziffern einfach hintereinander (1,5 m → 15 cm) oder Nachkommazahl als Rest (1,5 m → 105 cm)
        const [w, p2] = dec.split(','), traps = [Number(w + p2), whole * f + Number(p2)].filter(x => x !== n);
        return Object.assign(base, { prompt: T('kz.p.klein', v), solution: n, answerType: 'number', maxLen: 5, data: Object.assign(base.data, { traps }) });
      }
      const opts = rng.shuffle([dec, kz(n, f * 10), kz(n * 10, f)]);
      return Object.assign(base, { prompt: T('kz.p.gross', v), solution: dec, answerType: 'choice', choices: opts.map(o => ({ value: o, label: o + ' ' + big })) });
    },
    check(task, ans) {
      const d = task.data;
      if (!d.toSmall) return ans === task.solution ? res(true) : res(false, 'KOMMA_FALSCH');
      const a = Number(ans); if (a === task.solution) return res(true);
      if (d.traps.includes(a)) return res(false, 'KOMMA_FALSCH');
      const q = a > task.solution ? a / task.solution : a > 0 ? task.solution / a : 0;
      return res(false, [10, 100, 1000].includes(q) ? 'UMWANDLUNG_NULLEN' : undefined);
    },
    solve: task => task.solution,
    label: task => 'Komma: ' + task.data.vars.dec + ' ' + task.data.big + ' = ' + task.data.n + ' ' + task.data.small,
    praise: task => T('kz.ok', task.data.vars),
    variant: (task, rng, lp) => komma.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'e4-eq', text: task.data.vars.rule })); },
    resultText: resultText('komma')
  };

  /** Umwandeln in zwei Schritten: 3 km = ? m = ? cm · 2 m = ? cm = ? mm */
  const zweischritt = {
    generate(level, lp, rng) {
      const kind = rng.pick(['km-m-cm', 'm-cm-mm']), [a, b, c] = kind.split('-'), n = rng.int(2, 9), f1 = UNIT[a] / UNIT[b], f2 = UNIT[b] / UNIT[c];
      const v = { n, a, b, c, x: LA.fmt(n * f1), y: LA.fmt(n * f1 * f2) };
      return { key: 'zw' + kind + n, kind, prompt: T('zw.p', v), data: { n, f1, f2, units: [a, b, c], vars: v }, answerType: 'component', solution: [[n * f1, n * f1 * f2]],
        hints: [hint(1, 'zw.h1', v, {}), hint(2, 'zw.h2', v, {})], meta: { ab: 'II', competence: 'umwandeln' } };
    },
    check(task, ans) {
      const r = (ans || [])[0] || [], [x, y] = task.solution[0];
      if (r[0] === x && r[1] === y) return res(true);
      const z = (p, q) => p > 0 && [10, 100, 1000].includes(p > q ? p / q : q / p);
      return res(false, z(r[0], x) || (r[0] === x && z(r[1], y)) ? 'UMWANDLUNG_NULLEN' : undefined);
    },
    brief: ans => ((ans || [])[0] || []).join(' / '),
    solve: task => task.solution,
    label: task => 'Zwei Schritte: ' + task.data.n + ' ' + task.data.units.join(' → '),
    praise: task => T('zw.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      const steps = ['km', 'm', 'cm', 'mm'], fac = ['· 1000', '· 100', '· 10'];
      cur.wrap.append(h('div', { class: 'e4-stairs', role: 'img', 'aria-label': 'Umwandlungs-Treppe' }, steps.map((u, i) => h('div', { class: 'e4-step e4-s' + i + (d.units.includes(u) ? ' is-on' : '') }, h('b', { text: u }), i < 3 ? h('span', { class: 'e4-fac', text: fac[i] }) : null))));
    },
    input(entry, task, submit) {
      const d = task.data, tpl = [[String(d.n), d.units[0], '=', '_', d.units[1], '=', '_', d.units[2]]]; tpl.maxLen = 7;
      const api = LA.inputs.slots(entry, 1, submit, null, tpl), box = entry.querySelector('.slots');
      if (box) cur.wrap.append(box);                       // breite Zeile in den Arbeitsbereich, damit der Ziffernblock groß bleibt
      const sol = api.solution; api.solution = t => sol(t.solution);
      return api;
    },
    resultText: resultText('zweischritt')
  };

  LA.app = { modes: { messen, zeichnen, ordnen, umwandeln, schaetzen, raetsel, duell: { free: duell }, einstellen: { free: einstellen }, forscher, vergleich, komma, zweischritt }, THINGS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
