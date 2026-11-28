/* B1 Zehnerübergang („Erst bis 10“) – App-Karte B1 in LERNAPPS.md.
   Übungsformen: zeig · zerlege · schritt · augenzu · wie · kette · bruecke · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, TF = LA.TokenField, AB = LA.Abacus, NL = LA.NumberLine;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const SIGN = { '+': 1, '−': -1 };

  /* ---------- Rechnen ---------- */
  /** Weg über den Zehner: a + b = a + x + y mit a + x = t (nächster Zehner) bzw. a − b = a − x − y mit a − x = t */
  function plan(op, a, b) {
    const t = op === '+' ? Math.floor(a / 10) * 10 + 10 : Math.ceil(a / 10) * 10 - 10, x = Math.abs(t - a);
    return { op, a, b, t, x, y: b - x, r: op === '+' ? a + b : a - b, w: op === '+' ? 'plus' : 'minus' };
  }
  /** Aufgabe mit Zehnerübergang für eine Stufe */
  function pair(level, rng) {
    const op = level === 4 ? '−' : level === 5 || level === 6 ? rng.pick(['+', '−']) : '+';
    let a, b;
    if (level === 6) {
      if (op === '+') { const u = rng.int(2, 9); a = 10 * rng.int(1, 8) + u; b = rng.int(Math.max(2, 11 - u), 9); }
      else { const u = rng.int(1, 8); a = 10 * rng.int(2, 9) + u; b = rng.int(u + 1, 9); }
    } else if (op === '+') { a = rng.int(2, 9); b = rng.int(Math.max(2, 11 - a), 9); }
    else { a = rng.int(11, 18); b = rng.int(Math.max(2, a - 9), 9); }
    return plan(op, a, b);
  }
  const eq = (p, x, s, r) => p + ' ' + x + ' ' + s + ' = ' + r;
  /** Prüft einen frei notierten Rechenweg (ein oder zwei Zeilen „p ○ s = r“) zu a ± b. Jede richtige Strategie zählt:
      Zeilen stimmen · zweite Zeile beginnt mit dem Ergebnis der ersten · Start ist eine der beiden Zahlen · die Schritte ergeben zusammen die andere Zahl. */
  function judgePath(pl, lines) {
    if (!lines.length) return { ok: false };
    for (const l of lines) if (l.p + SIGN[l.o] * l.s !== l.r) return { ok: false, code: Math.abs(l.p + SIGN[l.o] * l.s - l.r) === 1 ? 'ERG±1' : undefined };
    if (lines.length === 2 && lines[1].p !== lines[0].r) return { ok: false };
    const last = lines[lines.length - 1].r, steps = lines.reduce((s, l) => s + SIGN[l.o] * l.s, 0), start = lines[0].p;
    if (last !== pl.r) return { ok: false, code: pl.op === '−' && last === pl.a + pl.b ? 'MINUS_RICHTUNG' : Math.abs(last - pl.r) === 1 ? 'ERG±1' : undefined };
    const fits = pl.op === '+' ? (start === pl.a && steps === pl.b) || (start === pl.b && steps === pl.a) : start === pl.a && steps === -pl.b;
    if (!fits) return { ok: false, code: 'ZERL_FALSCH' };
    const kind = lines.length === 1 ? 'direkt' : lines[0].r % 10 === 0 ? 'zehn' : lines[0].p === lines[0].s && lines[0].o === '+' ? 'doppel' : 'anders';
    return { ok: true, kind, weg: lines.map(l => eq(l.p, l.o, l.s, l.r)).join(', ') };
  }

  /* ---------- Rechenblatt: Zeilen mit Lücken, Zerlegungsbaum, Rechenzeichen zum Umschalten ---------- */
  function sheet(lines) {
    const el = h('div', { class: 'b1-sheet' }), slots = {}, ops = {}, order = [];
    const tokEl = tok => {
      if (typeof tok === 'string' || typeof tok === 'number') return h('span', { class: /^\d+$/.test(String(tok)) ? 'b1-num' : 'b1-op', text: String(tok) });
      if (tok.slot) { const b = h('button', { type: 'button', class: 'b1-slot', 'data-id': tok.slot, 'aria-label': T('sheet.slot') }); slots[tok.slot] = b; order.push(tok.slot); return b; }
      if (tok.mirror) return h('span', { class: 'b1-num b1-mirror', 'data-mirror': tok.mirror, text: '_' });
      if (tok.op) {
        const name = () => T('sheet.op', { op: T(b.textContent === '+' ? 'sheet.plus' : 'sheet.minus') });
        const b = h('button', { type: 'button', class: 'b1-opbtn', 'data-id': tok.op, text: tok.init || '+' });
        b.setAttribute('aria-label', name());
        b.addEventListener('click', () => { b.textContent = b.textContent === '+' ? '−' : '+'; b.setAttribute('aria-label', name()); el.classList.remove('fb-ok', 'fb-again'); });
        ops[tok.op] = b; return b;
      }
      if (tok.tree) return h('span', { class: 'b1-tree' }, h('span', { class: 'b1-num', text: String(tok.top) }),
        (() => { const s = h('span', { class: 'b1-branch', 'aria-hidden': 'true' }); s.innerHTML = '<svg viewBox="0 0 60 22"><path d="M30 1 10 21M30 1 50 21" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>'; return s; })(),
        h('span', { class: 'b1-leaves' }, tok.tree.map(tokEl)));
      return h('span');
    };
    for (const line of lines) el.append(h('div', { class: 'b1-line ' + (line.cls || '') }, line.t.map(tokEl)));
    const sync = () => { for (const m of el.querySelectorAll('[data-mirror]')) { const s = slots[m.dataset.mirror]; m.textContent = s && s.textContent ? s.textContent : '_'; } };
    const fill = vals => { for (const k in vals) { if (slots[k]) slots[k].textContent = vals[k] == null ? '' : String(vals[k]); if (ops[k]) ops[k].textContent = vals[k]; } sync(); };
    return { el, slots, ops, order, sync, fill };
  }
  /** Eingabe in die Lücken des Rechenblatts mit dem Ziffernblock. Antwort: { Lücke: Zahl, Zeichen: '+' | '−' } */
  function boxInput(entry, sh, submit, opts) {
    opts = opts || {};
    let active = null, locked = false;
    const ids = sh.order;
    const activate = id => { if (locked) return; active = id; for (const k of ids) sh.slots[k].classList.toggle('is-active', k === id); np.text = sh.slots[id].textContent; np.stale = !!np.text; np.render(); };
    ids.forEach(id => sh.slots[id].addEventListener('click', () => activate(id)));
    const values = () => { const v = {}; for (const id of ids) { const s = sh.slots[id].textContent; v[id] = s === '' ? null : parseInt(s, 10); } for (const k in sh.ops) v[k] = sh.ops[k].textContent; return v; };
    const np = new LA.Numpad(entry, {
      maxLen: opts.maxLen || 2,
      onChange: text => { if (active) { sh.slots[active].textContent = text; sh.sync(); sh.el.classList.remove('fb-ok', 'fb-again'); } },
      onOk: () => {
        const opt = opts.optional || [], optUsed = opt.some(id => sh.slots[id].textContent);      // freiwillige Zeile: ganz leer oder ganz gefüllt
        const empty = ids.find(id => !sh.slots[id].textContent && (!opt.includes(id) || optUsed));
        if (empty) return activate(empty);
        submit(values());
      }
    });
    np.el.classList.add('np-nodisplay');
    LA.shell.numpad = np;
    activate(ids[0]);
    return {
      mark: k => { sh.el.classList.remove('fb-ok', 'fb-again'); if (k) sh.el.classList.add('fb-' + k); },
      retry: () => { np.stale = true; },
      solution: task => { sh.fill(task.data.fill); sh.el.classList.remove('fb-again'); },
      lock: () => { locked = true; for (const id of ids) { sh.slots[id].disabled = true; sh.slots[id].classList.remove('is-active'); } for (const k in sh.ops) sh.ops[k].disabled = true; }
    };
  }

  /* ---------- Material: Zwanzigerfeld, Rechenrahmen oder Zahlenreihe (einheitlich bedienbar) ---------- */
  const MATS = ['feld', 'rahmen', 'reihe'];
  function material(kind, box, pl, interactive) {
    const minus = pl.op === '−', range = (a, b) => { const out = []; for (let i = a; i < b; i++) out.push(i); return out; };
    if (kind === 'rahmen') {
      const f = new AB(box, { rows: 2, interactive });
      f.setState({ rows: AB.canonical(pl.a, 2) });
      return { f, kind, cur: () => AB.total(f.getState().rows), reset: () => f.setState({ rows: AB.canonical(pl.a, 2) }),
        show: () => f.animateSolution(minus ? [{ row: 1, to: 0 }, { row: 0, to: pl.r }] : [{ row: 0, to: 10 }, { row: 1, to: pl.r - 10 }]), mark: () => f.highlight('row0') };
    }
    if (kind === 'reihe') {
      const f = new NL(box, { mode: 'row', min: 0, max: 20, tool: interactive ? 'jump' : 'none', interactive, figure: 'eule-grau' });
      f.setFigure(pl.a);                                  // die Eule steht auf der Startzahl
      const cur = () => { const v = f.getValue(); if (!v.jumps.length) return pl.a; return v.path.start === pl.a && v.path.chained ? v.path.end : null; };
      return { f, kind, cur, reset: () => { f.clear(); f.setFigure(pl.a); }, show: () => { f.clear(); return f.animateSolution([{ figure: pl.a }, { hop: [pl.a, pl.t] }, { pause: 300 }, { hop: [pl.t, pl.r] }]); }, mark: () => f.highlight(pl.t) };
    }
    const f = new TF(box, { field: '20', interactive, fillRule: 'row', color: 2, mode: minus ? 'cross' : 'place' });
    const start = () => f.setState({ field: '20', cells: TF.layout('20', pl.a, 0, { rule: 'row' }) });
    start();
    // Antippen wendet im Feld ein Plättchen. Hier heißt das: ein dazugelegtes Plättchen wieder wegnehmen; die Startplättchen bleiben rot.
    let fixing = false;
    if (!minus) f.on('change', () => {
      if (fixing) return;
      const st = f.getState(), cells = st.cells.map((c, i) => (i < pl.a ? 1 : c === 1 ? 0 : c));
      if (cells.some((c, i) => c !== st.cells[i])) { fixing = true; f.setState({ field: '20', cells }); fixing = false; }
    });
    return { f, kind: 'feld', cur: () => { const v = f.getValue(); return minus ? v.rest : v.total; }, reset: start,
      show: () => { start(); return f.animateSolution(minus ? [{ cross: range(pl.t, pl.a).reverse() }, { pause: 300 }, { cross: range(pl.r, pl.t).reverse() }] : [{ cells: range(pl.a, pl.t), color: 2 }, { pause: 300 }, { cells: range(pl.t, pl.r), color: 2 }]); },
      mark: () => f.highlight('row0') };
  }
  /** Schrittprotokoll aus dem Stand am Material (immer synchron): bis zum Zehner, dann der Rest */
  function protocol(pl, cur) {
    if (cur == null) return [];
    const up = pl.op === '+', past = up ? cur >= pl.t : cur <= pl.t, lines = [];
    if (!past) { if (cur !== pl.a) lines.push(eq(pl.a, pl.op, Math.abs(cur - pl.a), cur)); return lines; }
    lines.push(eq(pl.a, pl.op, pl.x, pl.t));
    if (cur !== pl.t) lines.push(eq(pl.t, pl.op, Math.abs(cur - pl.t), cur));
    return lines;
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  const matKind = ctx => (cur && cur.pick) || (MATS.includes(ctx.settings.material) ? ctx.settings.material : 'feld');
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'b1-mat' }), zone = h('div', { class: 'b1-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    const pick = cur && cur.pick;
    cur = { wrap, zone, stage, ctx, pick };
    ctx.onLeave(() => { if (cur.m) cur.m.f.destroy(); zone.remove(); });
    return cur;
  }
  const term = pl => h('div', { class: 'b1-term', text: pl.a + ' ' + pl.op + ' ' + pl.b });
  const base = (pl, key, extra) => Object.assign({ key, data: Object.assign({ pl, vars: pl }, extra), meta: { ab: 'I', competence: 'schritte' } });

  /* =====================================================================================================
     1  Zeig es mir (P1, AB I): am Material handeln, das Schrittprotokoll schreibt mit
     ===================================================================================================== */
  const zeig = {
    generate(level, lp, rng) {
      const pl = pair(level, rng);
      return Object.assign(base(pl, 'ze' + pl.a + pl.op + pl.b), { kind: pl.w, prompt: T('ze.p.' + pl.w, pl), answerType: 'component', solution: pl.r,
        hints: [hint(1, 'ze.h1.' + pl.w, pl, { mark: true }), hint(2, 'ze.h2.' + pl.w, pl, { show: true })] });
    },
    check(task, ans) {
      const pl = task.data.pl, v = ans && ans.total;
      if (v === pl.r) return res(true);
      return res(false, v == null ? undefined : pl.op === '−' && v > pl.a ? 'MINUS_RICHTUNG' : Math.abs(v - pl.r) === 1 ? 'ERG±1' : undefined);
    },
    brief: ans => (ans && ans.total != null ? ans.total : 'kein Stand'),
    solve: task => ({ total: task.solution }),
    label: task => 'Am Material: ' + task.data.pl.a + ' ' + task.data.pl.op + ' ' + task.data.pl.b,
    praise: task => T('ze.ok.' + task.data.pl.w, task.data.pl),
    build(task, ctx, kind) {
      const pl = task.data.pl, c = cur;
      if (c.m) c.m.f.destroy();
      c.box.replaceChildren();
      c.box.classList.toggle('b1-box-wide', kind === 'reihe');            // die Zahlenreihe nutzt die ganze Breite
      c.m = material(kind, c.box, pl, true);
      const draw = () => {
        const v = c.m.cur(), lines = protocol(pl, v);
        c.log.replaceChildren(...lines.map(l => h('li', { text: l })));
        c.say.textContent = v === pl.r ? T('ze.say.done', pl) : v === pl.t ? T('ze.say.ten.' + pl.w, pl) : v === pl.a ? T('ze.say.start.' + pl.w, pl) : '';
        LA.app.zeig = { cur: v, lines, kind };
      };
      c.m.f.on('change', draw);
      draw();
    },
    render(stage, task, ctx) {
      const pl = task.data.pl, c = mount(stage, ctx);
      c.box = h('div', { class: 'b1-box' }); c.say = h('p', { class: 'b1-say', 'aria-live': 'polite' }); c.log = h('ol', { class: 'b1-log' });
      c.wrap.append(term(pl), c.box, c.say, c.log);
      const kind = matKind(ctx);
      const bar = h('div', { class: 'b1-pick', role: 'group', 'aria-label': T('mat.pick') }, MATS.map(k => h('button', { type: 'button', class: 'btn b1-matbtn' + (k === kind ? ' is-sel' : ''), 'aria-pressed': String(k === kind), text: T('mat.' + k),
        onclick: e => { cur.pick = k; for (const b of bar.children) { const on = b === e.currentTarget; b.classList.toggle('is-sel', on); b.setAttribute('aria-pressed', String(on)); } zeig.build(task, ctx, k); } })));
      c.zone.append(bar);
      zeig.build(task, ctx, kind);
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => ({ total: cur.m.cur() }), { markEl: cur.wrap, onLock: () => cur.m.f.setInteractive(false) }),
    applyHint(hi) { const a = hi.action || {}; if (a.mark) cur.m.mark(); if (a.show) { cur.m.f.setInteractive(false); cur.m.show(); } },
    example: (level, lp, rng) => zeig.generate(level, lp, rng),
    resultText: resultText('zeig')
  };

  /* =====================================================================================================
     2  Zerlege richtig (P2, AB I): Ergänzen zur 10 bzw. den Zerlegungsbaum füllen
     ===================================================================================================== */
  const zerlege = {
    generate(level, lp, rng) {
      if (level === 1) {
        const a = rng.int(1, 9), pl = { a, x: 10 - a, t: 10, zehn: true };
        return { key: 'zz' + a, kind: 'zehn', prompt: T('zl.p.zehn'), data: { pl, vars: pl, term: a + ' + _ = 10' }, answerType: 'number', solution: 10 - a, maxLen: 2,
          hints: [hint(1, 'zl.h1.zehn', pl, { field: true }), hint(2, 'zl.h2.zehn', pl, { field: true, full: true })], meta: { ab: 'I', competence: 'zerlegen' } };
      }
      const pl = pair(level, rng);
      return { key: 'zl' + pl.a + pl.op + pl.b, kind: pl.w, prompt: T('zl.p.' + pl.w, pl), data: { pl, vars: pl, fill: { x: pl.x, y: pl.y } }, answerType: 'slots', solution: { x: pl.x, y: pl.y },
        hints: [hint(1, 'zl.h1.' + pl.w, pl, {}), hint(2, 'zl.h2', pl, {})], meta: { ab: 'I', competence: 'zerlegen' } };
    },
    check(task, ans) {
      const pl = task.data.pl;
      if (pl.zehn) { const a = Number(ans); return a === pl.x ? res(true) : res(false, 'ZEHNERFREUND'); }
      if (ans.x === pl.x && ans.y === pl.y) return res(true);
      return res(false, ans.x + ans.y !== pl.b ? 'ZERL_FALSCH' : 'ZEHNERFREUND');      // Summe stimmt, aber der erste Teil führt nicht zum Zehner
    },
    brief: ans => (typeof ans === 'object' ? ans.x + ' und ' + ans.y : ans),
    solve: task => task.solution,
    label: task => (task.data.pl.zehn ? task.data.term : 'Zerlegen: ' + task.data.pl.a + ' ' + task.data.pl.op + ' ' + task.data.pl.b),
    praise: task => T(task.data.pl.zehn ? 'zl.ok.zehn' : 'zl.ok', task.data.pl),
    render(stage, task, ctx) {
      const pl = task.data.pl, c = mount(stage, ctx);
      if (pl.zehn) { c.wrap.append(h('div', { class: 'b1-term', text: task.data.term })); c.pic = h('div', { class: 'b1-pic', hidden: true }); c.wrap.append(c.pic); return; }
      c.sh = sheet([{ cls: 'b1-big', t: [pl.a, pl.op, { tree: [{ slot: 'x' }, { slot: 'y' }], top: pl.b }] }]);
      c.wrap.append(c.sh.el);
    },
    input: (entry, task, submit) => boxInput(entry, cur.sh, submit),
    applyHint(hi, task) {
      const pl = task.data.pl, a = hi.action || {};
      if (a.field) { cur.pic.innerHTML = TF.picture('10', TF.layout('10', pl.a, a.full ? pl.x : 0, { rule: 'row' })); cur.pic.hidden = false; }
    },
    example: (level, lp, rng) => zerlege.generate(level, lp, rng),
    resultText: resultText('zerlege')
  };

  /* =====================================================================================================
     3  Schritt für Schritt (P2 → P4, AB I): Baum und Teilschritte, später nur noch das Ergebnis
     ===================================================================================================== */
  function stepError(pl, ans) {
    if ('x' in ans && ans.x != null) { if (ans.x + ans.y !== pl.b) return 'ZERL_FALSCH'; if (ans.x !== pl.x) return 'ZEHNERFREUND'; }
    if ('t' in ans && ans.t !== pl.t) return 'ZWISCHEN_10';
    if (ans.r !== pl.r) return pl.op === '−' && (ans.r === pl.a + pl.b || ans.r === pl.t + pl.y) ? 'MINUS_RICHTUNG' : Math.abs(ans.r - pl.r) === 1 ? 'ERG±1' : undefined;
    return null;
  }
  const schritt = {
    generate(level, lp, rng) {
      const pl = pair(level, rng), form = lp === 'Fuchs' && level >= 5 && rng.chance(0.5) ? 'kopf' : level === 2 ? 'vor' : 'baum';
      const sol = form === 'kopf' ? { r: pl.r } : form === 'vor' ? { t: pl.t, r: pl.r } : { x: pl.x, y: pl.y, t: pl.t, r: pl.r };
      return { key: 'st' + form[0] + pl.a + pl.op + pl.b, kind: form, prompt: T(form === 'kopf' ? 'st.p.kopf' : 'st.p'), data: { pl, vars: pl, form, fill: sol }, answerType: 'slots', solution: sol,
        hints: [hint(1, 'st.h1.' + pl.w, pl, {}), hint(2, 'ze.h2.' + pl.w, pl, {})], meta: { ab: 'I', competence: 'schritte' } };
    },
    check(task, ans) { const e = stepError(task.data.pl, ans); return e === null ? res(true) : res(false, e); },
    brief: ans => ['x', 'y', 't', 'r'].filter(k => k in ans).map(k => ans[k]).join(' '),
    solve: task => task.solution,
    label: task => 'In Schritten: ' + task.data.pl.a + ' ' + task.data.pl.op + ' ' + task.data.pl.b,
    praise: task => T('st.ok.' + task.data.pl.w, task.data.pl),
    render(stage, task, ctx) {
      const pl = task.data.pl, f = task.data.form, c = mount(stage, ctx);
      const lines = f === 'kopf' ? [{ cls: 'b1-big', t: [pl.a, pl.op, pl.b, '=', { slot: 'r' }] }]
        : [{ cls: 'b1-big', t: [pl.a, pl.op, { tree: f === 'vor' ? [pl.x, pl.y] : [{ slot: 'x' }, { slot: 'y' }], top: pl.b }] },
          { t: [pl.a, pl.op, f === 'vor' ? pl.x : { mirror: 'x' }, '=', { slot: 't' }] }, { t: [f === 'vor' ? pl.t : { mirror: 't' }, pl.op, f === 'vor' ? pl.y : { mirror: 'y' }, '=', { slot: 'r' }] }];
      c.sh = sheet(lines);
      c.wrap.append(c.sh.el);
    },
    input: (entry, task, submit) => boxInput(entry, cur.sh, submit, { maxLen: 3 }),
    example: (level, lp, rng) => schritt.generate(level, 'S', rng),
    resultText: resultText('schritt')
  };

  /* =====================================================================================================
     4  Augen zu (P3, AB II): Material verdeckt – Zwischenhalt und Ergebnis ansagen
     ===================================================================================================== */
  const augenzu = {
    generate(level, lp, rng) {
      const pl = pair(level, rng), sol = { t: pl.t, r: pl.r };
      return { key: 'az' + pl.a + pl.op + pl.b, kind: pl.w, prompt: T('az.p'), data: { pl, vars: pl, fill: sol }, answerType: 'slots', solution: sol,
        hints: [hint(1, 'az.h1', pl, { flash: true }), hint(2, 'ze.h2.' + pl.w, pl, { show: true })], meta: { ab: 'II', competence: 'schritte' } };
    },
    check(task, ans) { const e = stepError(task.data.pl, ans); return e === null ? res(true) : res(false, e); },
    brief: ans => ans.t + ' ' + ans.r,
    solve: task => task.solution,
    label: task => 'Augen zu: ' + task.data.pl.a + ' ' + task.data.pl.op + ' ' + task.data.pl.b,
    praise: task => T('st.ok.' + task.data.pl.w, task.data.pl),
    render(stage, task, ctx) {
      const pl = task.data.pl, c = mount(stage, ctx);
      c.box = h('div', { class: 'b1-box' });
      c.sh = sheet([{ cls: 'b1-big', t: [pl.a, pl.op, pl.b, '=', { slot: 'r' }] }, { t: [T('sheet.halt'), { slot: 't' }] }]);
      c.sh.order.reverse();                                 // erst der Halt, dann das Ergebnis
      c.wrap.append(c.box, c.sh.el);
      c.m = material(matKind(ctx), c.box, pl, false);
      c.m.f.cover(true);
    },
    input: (entry, task, submit) => boxInput(entry, cur.sh, submit, { maxLen: 3 }),
    applyHint(hi) {
      const a = hi.action || {}, f = cur.m.f;
      if (a.flash) LA.Cover.flash(f, 2500, fn => cur.ctx.onLeave(fn));
      if (a.show) { f.cover(false); cur.m.show(); }
    },
    afterOk() { cur.m.f.cover(false); cur.m.show(); },
    example: (level, lp, rng) => augenzu.generate(level, lp, rng),
    resultText: resultText('augenzu')
  };

  /* =====================================================================================================
     5  Wie rechnest du? (P4, AB II): eigener Weg in ein oder zwei Zeilen – jede richtige Strategie zählt
     ===================================================================================================== */
  const toLines = ans => { const out = [{ p: ans.p1, o: ans.o1, s: ans.s1, r: ans.r1 }]; if (ans.p2 != null) out.push({ p: ans.p2, o: ans.o2, s: ans.s2, r: ans.r2 }); return out; };
  const wie = {
    generate(level, lp, rng) {
      const pl = pair(level, rng), sol = { p1: pl.a, o1: pl.op, s1: pl.x, r1: pl.t, p2: pl.t, o2: pl.op, s2: pl.y, r2: pl.r };
      return { key: 'wi' + pl.a + pl.op + pl.b, kind: pl.w, prompt: T('wi.p.' + pl.w, pl), data: { pl, vars: pl, fill: sol }, answerType: 'slots', solution: sol,
        hints: [hint(1, 'wi.h1', pl, {}), hint(2, 'ze.h2.' + pl.w, pl, {})], meta: { ab: 'II', competence: 'strategie' } };
    },
    check(task, ans) {
      const j = judgePath(task.data.pl, toLines(ans));
      if (!j.ok) return res(false, j.code);
      return { ok: true, obs: ['WEG_' + j.kind.toUpperCase()], praise: T('wi.ok.' + j.kind, { t: task.data.pl.t, weg: j.weg }) };
    },
    brief: ans => toLines(ans).map(l => eq(l.p, l.o, l.s, l.r)).join(', '),
    solve: task => task.solution,
    label: task => 'Eigener Weg: ' + task.data.pl.a + ' ' + task.data.pl.op + ' ' + task.data.pl.b,
    render(stage, task, ctx) {
      const pl = task.data.pl, c = mount(stage, ctx);
      c.sh = sheet([{ t: [{ slot: 'p1' }, { op: 'o1', init: pl.op }, { slot: 's1' }, '=', { slot: 'r1' }] }, { t: [{ slot: 'p2' }, { op: 'o2', init: pl.op }, { slot: 's2' }, '=', { slot: 'r2' }] }]);
      c.wrap.append(term(pl), c.sh.el);
    },
    input: (entry, task, submit) => boxInput(entry, cur.sh, submit, { maxLen: 3, optional: ['p2', 's2', 'r2'] }),
    resultText: resultText('wie')
  };

  /* =====================================================================================================
     6  Ableiten-Kette (P4, AB II): 9 + 5 → 9 + 6 → 9 + 7
     ===================================================================================================== */
  const kette = {
    generate(level, lp, rng) {
      const op = level === 4 ? '−' : '+';
      let a, b;
      if (op === '+') { a = rng.int(6, 9); b = rng.int(Math.max(2, 11 - a), 7); } else { a = rng.int(13, 16); b = rng.int(Math.max(2, a - 9), 7); }
      const list = [0, 1, 2].map(i => plan(op, a, b + i)), sol = { r1: list[0].r, r2: list[1].r, r3: list[2].r }, pl = list[0];
      const vars = Object.assign({}, pl, { list: list.map(q => eq(q.a, q.op, q.b, q.r)).join(', ') });
      return { key: 'ke' + a + op + b, kind: pl.w, prompt: T('ke.p'), data: { pl, list, vars, fill: sol }, answerType: 'slots', solution: sol,
        hints: [hint(1, 'ke.h1', vars, {}), hint(2, 'ke.h2', vars, {})], meta: { ab: 'II', competence: 'strategie' } };
    },
    check(task, ans) {
      const l = task.data.list, got = [ans.r1, ans.r2, ans.r3];
      if (got.every((v, i) => v === l[i].r)) return res(true);
      const minusDir = l[0].op === '−' && got.every((v, i) => v === l[i].a + l[i].b);
      return res(false, minusDir ? 'MINUS_RICHTUNG' : got.every((v, i) => Math.abs(v - l[i].r) <= 1) ? 'ERG±1' : undefined);
    },
    brief: ans => [ans.r1, ans.r2, ans.r3].join(' '),
    solve: task => task.solution,
    label: task => 'Kette ab ' + task.data.pl.a + ' ' + task.data.pl.op + ' ' + task.data.pl.b,
    praise: task => T('ke.ok.' + task.data.pl.w),
    render(stage, task, ctx) {
      const c = mount(stage, ctx);
      c.sh = sheet(task.data.list.map((q, i) => ({ t: [q.a, q.op, q.b, '=', { slot: 'r' + (i + 1) }] })));
      c.wrap.append(c.sh.el);
    },
    input: (entry, task, submit) => boxInput(entry, cur.sh, submit, { maxLen: 3 }),
    resultText: resultText('kette')
  };

  /* =====================================================================================================
     7  Brücke bauen (P4, AB I, Zeitspiel): der richtige Zerlegungsstein führt zum Zehner
     ===================================================================================================== */
  const bruecke = {
    generate(level, lp, rng) {
      let pl, key;
      if (level === 1) { const a = rng.int(1, 9); pl = { a, b: 0, x: 10 - a, y: -1, t: 10, op: '+', w: 'plus', zehn: true }; key = 'br.p.zehn'; } else { pl = pair(level, rng); key = 'br.p.' + pl.w; }
      const opts = new Set([pl.x]);
      for (const v of rng.shuffle([pl.y, pl.x + 1, pl.x - 1, pl.b, pl.x + 2]).concat([pl.x - 2, pl.x - 3])) if (opts.size < 4 && v >= 1 && v <= 9) opts.add(v);
      const stones = rng.shuffle([...opts]);
      return { key: 'br' + pl.a + pl.op + pl.b + ':' + stones.join(''), kind: pl.zehn ? 'zehn' : pl.w, prompt: T(key, pl), data: { pl, vars: pl, stones }, answerType: 'choice', solution: pl.x,
        choices: stones.map(v => ({ value: v, label: String(v) })), hints: [hint(1, 'br.h1.' + pl.w, pl, {}), hint(2, 'br.h2.' + pl.w, pl, {})], meta: { ab: 'I', competence: 'zerlegen' } };
    },
    check(task, ans) {
      const pl = task.data.pl;
      if (ans === pl.x) return res(true);
      return res(false, !pl.zehn && (ans === pl.y || ans === pl.b) ? 'ZERL_FALSCH' : 'ZEHNERFREUND');
    },
    solve: task => task.solution,
    label: task => 'Brücke: ' + task.data.pl.a + (task.data.pl.zehn ? ' + _ = 10' : ' ' + task.data.pl.op + ' ' + task.data.pl.b),
    praise: task => T('br.ok.' + task.data.pl.w, task.data.pl),
    render(stage, task, ctx) {
      const pl = task.data.pl, c = mount(stage, ctx);
      const scene = h('div', { class: 'b1-river', role: 'img', 'aria-label': task.prompt });
      scene.innerHTML = '<svg viewBox="0 0 400 190" class="b1-river-svg" aria-hidden="true"><rect width="400" height="190" fill="#bfe3f7"/><path d="M0 0h70v190H0z" fill="#9ccc7a"/><path d="M330 0h70v190h-70z" fill="#9ccc7a"/>'
        + '<path d="M70 40q65 14 130 0t130 0M70 95q65 14 130 0t130 0M70 150q65 14 130 0t130 0" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>'
        + '<ellipse class="b1-stone" cx="200" cy="120" rx="46" ry="20" fill="#9aa2a8" stroke="#2f3437" stroke-width="3" opacity=".25"/>'
        + '<text x="35" y="178" text-anchor="middle" font-size="26" font-weight="700" fill="#2f3437">' + pl.a + '</text><text x="365" y="178" text-anchor="middle" font-size="26" font-weight="700" fill="#2f3437">' + pl.t + '</text>'
        + '<text class="b1-stone-n" x="200" y="129" text-anchor="middle" font-size="26" font-weight="700" fill="#fff"></text></svg>';
      const owl = h('div', { class: 'b1-owl' }); owl.innerHTML = (LA_DATA.assets.mascots || {})[ctx.lp === 'Fuchs' ? 'fuchs' : 'eule-grau'] || '';
      scene.append(owl);
      c.scene = scene;
      c.wrap.append(scene);
    },
    cross(task) { const s = cur.scene; s.querySelector('.b1-stone').setAttribute('opacity', '1'); s.querySelector('.b1-stone-n').textContent = String(task.data.pl.x); s.classList.add('is-across'); },
    applyHint(hi, task) { if (hi.stage === 2) bruecke.cross(task); },
    afterOk(task) { bruecke.cross(task); },
    resultText: resultText('bruecke')
  };

  /* =====================================================================================================
     8  Strategie-Vergleich (Fuchs, AB II/III)
     ===================================================================================================== */
  const FO = ['wege', 'geschickt', 'ueber', 'doppel', 'gleich'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'wege') {                               // Finde alle: Wege, die zu a + b passen
        let a, b; do { a = rng.int(6, 8); b = a + 1; } while (false);
        if (rng.chance(0.5)) { a = rng.int(5, 8); b = rng.int(a + 1, 9); }
        const pl = plan('+', a, b), good = [[eq(a, '+', pl.x, 10), eq(10, '+', pl.y, pl.r)], [eq(a, '+', a, 2 * a), eq(2 * a, '+', b - a, pl.r)], [eq(b, '+', b, 2 * b), eq(2 * b, '−', b - a, pl.r)]];
        const bad = [[eq(a, '+', pl.x, 10), eq(10, '+', b, 10 + b)], [eq(a, '+', a, 2 * a), eq(2 * a, '−', b - a, 2 * a - (b - a))], [eq(a, '+', pl.x + 1, 11), eq(11, '+', pl.y, 11 + pl.y)]];
        const uniq = good.filter((w, i) => good.findIndex(v => v.join() === w.join()) === i);      // bei 5 + b ist „erst bis 10“ zugleich das Verdoppeln
        const pick = rng.shuffle(uniq).slice(0, rng.int(2, 3)).map(w => ({ w, ok: true })).concat(rng.shuffle(bad).slice(0, 2).map(w => ({ w, ok: false })));
        const items = rng.shuffle(pick).map((it, i) => ({ value: i, label: it.w.join(' · '), ok: it.ok })), sol = items.filter(it => it.ok).map(it => it.value);
        const vars = Object.assign({}, pl, { list: items.filter(it => it.ok).map(it => it.label).join(' | ') });
        return { key: 'wege' + a + '+' + b + ':' + items.map(it => it.label.length % 7).join('') + sol.join(''), kind, prompt: T('fo.wege.p', vars), data: { pl, vars, items }, answerType: 'multi', solution: sol,
          hints: [hint(1, 'fo.wege.h1', vars, {}), hint(2, 'fo.wege.h2', vars, {})], meta };
      }
      if (kind === 'geschickt') {                          // Begründe: welcher Weg passt zu den Zahlen?
        const neun = rng.chance(0.5), a = neun ? 9 : rng.int(6, 8), b = neun ? rng.int(3, 7) : a + 1, pl = plan('+', a, b), order = rng.shuffle(['a', 'b', 'c']);
        const vars = Object.assign({}, pl, { d: a, dd: 2 * a, e: 'noch 1 dazu' }), v = neun ? 'neun' : 'doppel';
        return { key: 'geschickt' + a + '+' + b + order.join(''), kind, prompt: T('fo.geschickt.p', vars), data: { pl, vars, v }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T(o === 'a' ? 'fo.geschickt.a.' + v : 'fo.geschickt.' + o, vars) })), hints: [hint(1, 'fo.geschickt.h1', vars, {}), hint(2, 'fo.geschickt.h2.' + v, vars, {})], meta };
      }
      if (kind === 'ueber') {                              // Finde alle: Aufgaben mit Zehnerübergang
        const items = [], seen = new Set();
        while (items.length < 6) { const a = rng.int(3, 9), b = rng.int(2, 8), want = items.length < 3; if ((a + b > 10) !== want || seen.has(a + '+' + b)) continue; seen.add(a + '+' + b); items.push({ label: a + ' + ' + b, ok: a + b > 10 }); }
        const list = rng.shuffle(items).map((it, i) => Object.assign({ value: i }, it)), sol = list.filter(it => it.ok).map(it => it.value), vars = { list: list.filter(it => it.ok).map(it => it.label).join(', ') };
        return { key: 'ueber' + list.map(it => it.label.replace(/ /g, '')).join(','), kind, prompt: T('fo.ueber.p'), data: { vars, items: list }, answerType: 'multi', solution: sol,
          hints: [hint(1, 'fo.ueber.h1', vars, {}), hint(2, 'fo.ueber.h2', vars, {})], meta };
      }
      if (kind === 'doppel') {
        const a = rng.int(5, 8), s = rng.int(1, 2), b = a + s, pl = plan('+', a, b), vars = Object.assign({}, pl, { dd: 2 * a, s });
        return { key: 'doppel' + a + '+' + b, kind, prompt: T('fo.doppel.p', vars), data: { pl, vars }, answerType: 'number', solution: s, maxLen: 2,
          hints: [hint(1, 'fo.doppel.h1', vars, {}), hint(2, 'fo.doppel.h2', vars, {})], meta };
      }
      const a = rng.int(6, 9), b = rng.int(12 - a, 9), pl = plan('+', a, b), vars = Object.assign({}, pl, { s: pl.y });
      return { key: 'gleich' + a + '+' + b, kind, prompt: T('fo.gleich.p', vars), data: { pl, vars, term: a + ' + ' + b + ' = 10 + _' }, answerType: 'number', solution: pl.y, maxLen: 2,
        hints: [hint(1, 'fo.gleich.h1', vars, {}), hint(2, 'fo.gleich.h2', vars, {})], meta };
    },
    check(task, ans) {
      const k = task.kind, d = task.data;
      if (k === 'wege' || k === 'ueber') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]));
      if (k === 'geschickt') return res(ans === 'a');
      const a = Number(ans);
      if (a === task.solution) return res(true);
      if (k === 'gleich') return res(false, a === d.pl.b ? 'ZERL_FALSCH' : Math.abs(a - task.solution) === 1 ? 'ERG±1' : undefined);
      return res(false, a === d.pl.b || a === d.pl.r ? 'ZERL_FALSCH' : undefined);
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => task.data.items[i].label).join(' | ') : 'nichts gewählt') : ans),
    solve: task => task.solution,
    label: task => ({ wege: 'Finde alle Wege zu ', geschickt: 'Begründe den geschickten Weg: ', ueber: 'Finde alle Aufgaben über die 10', doppel: 'Verdoppeln: ', gleich: 'Gegensinnig verändern: ' }[task.kind]) + (task.data.pl ? task.data.pl.a + ' + ' + task.data.pl.b : ''),
    praise: task => T('fo.' + task.kind + '.ok' + (task.kind === 'geschickt' ? '.' + task.data.v : ''), task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, c = mount(stage, ctx);
      c.wrap.append(h('div', { class: 'b1-term', text: d.term || (d.pl ? d.pl.a + ' + ' + d.pl.b : '?') }));
    },
    /** Mehrfachauswahl mit Texten (Rechenwege, Aufgaben), dann „Fertig“ */
    input(entry, task, submit) {
      const chosen = new Set(), box = h('div', { class: 'choices b1-multi' });
      const btns = task.data.items.map(it => { const b = h('button', { type: 'button', class: 'btn choice b1-item', 'aria-pressed': 'false', text: it.label, onclick: () => { if (chosen.has(it.value)) chosen.delete(it.value); else chosen.add(it.value); b.classList.toggle('is-sel', chosen.has(it.value)); b.setAttribute('aria-pressed', String(chosen.has(it.value))); box.classList.remove('fb-ok', 'fb-again'); } }); return b; });
      box.append(...btns);
      const go = h('button', { type: 'button', class: 'btn btn-primary btn-go', text: T('input.done'), onclick: () => submit([...chosen].sort((x, y) => x - y)) });
      entry.append(box, go);
      return { mark: k => { box.classList.remove('fb-ok', 'fb-again'); if (k) box.classList.add('fb-' + k); },
        solution: t => btns.forEach((b, i) => { const on = t.solution.includes(t.data.items[i].value); b.classList.toggle('is-sel', on); b.setAttribute('aria-pressed', String(on)); }),
        lock: () => { for (const b of btns) b.disabled = true; go.disabled = true; } };
    },
    resultText: resultText('forscher')
  };

  LA.app = {
    plan, judgePath, protocol, pair,                         // für Tests
    modes: { zeig, zerlege, schritt, augenzu, wie, kette, bruecke, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
