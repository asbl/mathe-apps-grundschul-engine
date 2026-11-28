/* B2 Aufgaben-Werkstatt – App-Karte B2 in LERNAPPS.md.
   Übungsformen: doppel (Spiegel- und Teilungsfeld) · helfer · leiter · tafel · muster · leuchtturm · memory (zu zweit) · netz (Forscher) */
(function (g) {
  'use strict';
  const LA = g.LA, PT = LA.PlusTable;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);      // a … b
  const name = t => t[0] + ' + ' + t[1];
  const names = ts => ts.map(name).join(', ');
  const keyNames = keys => keys.map(k => { const x = PT.parse(k); return x.r + ' + ' + x.c; }).join(', ');
  const near = (a, n) => (Math.abs(a - n) === 1 ? 'Z±1' : Math.abs(a - n) === 10 ? 'Z±10' : undefined);

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'b2-mat' }), zone = h('div', { class: 'b2-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); zone.remove(); });
    return cur;
  }
  const doneInput = (entry, submit, getAnswer) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { if (cur.f) cur.f.setInteractive(false); if (cur.lock) cur.lock(); } });
  /** 1+1-Tafel einsetzen und so groß machen, wie der Arbeitsbereich erlaubt (Felder höchstens 48 px) */
  function table(opts) {
    cur.wrap.classList.add('b2-table');
    const f = cur.f = new PT(cur.wrap, opts); cur.parts.push(f);
    const c = cur, n = (opts.max == null ? 10 : opts.max) + 2;
    const fit = () => {
      if (!f.host.isConnected) return;
      const cs = g.getComputedStyle(c.stage), w = c.stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 24, ht = c.stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - (c.wrap.offsetHeight - f.host.offsetHeight) - 16;
      f.host.style.setProperty('--pt-cell', Math.max(24, Math.min(48, Math.floor(2 * (Math.min(w, ht) - (n - 1)) / n) / 2)) + 'px');
    };
    fit();
    if (g.ResizeObserver) { const ro = new g.ResizeObserver(fit); ro.observe(c.stage); c.ctx.onLeave(() => ro.disconnect()); }
    return f;
  }
  /** Plättchenreihe (Fünfergruppen); label: Beschriftung je Plättchen (Zehner in Stufe 3) */
  const tokenRow = (n, cls, label, cut) => h('div', { class: 'b2-row ' + cls }, range(1, n).map(i => h('span', { class: 'b2-tok' + (i % 5 === 0 && i < n ? ' b2-gap' : '') + (cut != null && i === cut ? ' b2-cut' : ''), text: label || '' })));

  /* =====================================================================================================
     1  Verdoppeln und Halbieren am Feld (P1, AB I): Spiegel- und Teilungsmodus
     ===================================================================================================== */
  const doppel = {
    generate(level, lp, rng, forceKind) {
      const unit = level === 3 ? 10 : 1;
      let kind = forceKind || (rng.chance(0.5) ? 'doppel' : 'halb');
      if (!forceKind && level === 2 && lp !== 'F' && rng.chance(0.25)) kind = 'gerecht';      // Abnahme: ungerade Zahlen nur als „geht nicht gerecht“
      const meta = { ab: 'I', competence: 'doppel' };
      if (kind === 'doppel') {
        const k = level === 1 ? rng.int(1, 5) : level === 2 ? rng.int(lp === 'F' ? 3 : 6, 10) : rng.int(1, 5), n = k * unit, v = { n, s: 2 * n };
        return { key: 'dd' + n, kind, prompt: T('do.p.doppel', v), data: { n, k, unit, vars: v }, answerType: 'number', solution: 2 * n, maxLen: 3,
          hints: [hint(1, 'do.h1.doppel', v, { lay: true }), hint(2, 'do.h2.doppel', v, { lay: true })], meta };
      }
      if (kind === 'halb') {
        const k = level === 1 ? rng.int(1, 5) : level === 2 ? rng.int(lp === 'F' ? 3 : 6, 10) : rng.int(1, 5), n = 2 * k * unit, v = { n, s: k * unit };
        return { key: 'dh' + n, kind, prompt: T('do.p.halb', v), data: { n, k: 2 * k, unit, vars: v }, answerType: 'number', solution: k * unit, maxLen: 3,
          hints: [hint(1, 'do.h1.halb', v, {}), hint(2, 'do.h2.halb', v, { cut: true })], meta };
      }
      const n = rng.int(3, 19), even = n % 2 === 0, v = { n, s: Math.floor(n / 2) };
      return { key: 'dg' + n, kind, prompt: T('do.p.gerecht', v), data: { n, k: n, unit: 1, vars: v }, answerType: 'choice', solution: even ? 'ja' : 'nein',
        choices: [{ value: 'ja', label: T('do.ja') }, { value: 'nein', label: T('do.nein') }],
        hints: [hint(1, 'do.h1.gerecht', v, {}), hint(2, 'do.h2.gerecht.' + (even ? 'ja' : 'nein'), v, { cut: true })], meta };
    },
    check(task, ans) {
      const d = task.data, k = task.kind;
      if (k === 'gerecht') return ans === task.solution ? res(true) : res(false, ans === 'ja' ? 'HALB_UNGERADE' : undefined);
      const a = typeof ans === 'object' ? ans.n : Number(ans), s = task.solution;
      if (a === s) return res(true);
      if (k === 'doppel') return res(false, a === d.n || a === d.n + d.unit || a === d.n + 2 * d.unit || a === 2 * d.n + d.unit || a === 2 * d.n - d.unit ? 'DOPPEL_FALSCH' : near(a, s));
      return res(false, a === 2 * d.n || a === d.n || a === s + d.unit || a === s - d.unit ? 'DOPPEL_FALSCH' : near(a, s));
    },
    brief: ans => (typeof ans === 'object' ? String(ans.n) : String(ans)),
    solve: task => task.solution,
    label: task => ({ doppel: 'Verdopple ', halb: 'Halbiere ', gerecht: 'Gerecht halbieren? ' }[task.kind]) + task.data.n,
    praise: task => T('do.ok.' + task.kind + (task.kind === 'gerecht' ? '.' + task.solution : ''), task.data.vars),
    variant: (task, rng, lp) => doppel.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, lab = d.unit === 10 ? '10' : '';
      mount(stage, ctx);
      const field = h('div', { class: 'b2-field' + (lab ? ' b2-tens' : '') }), info = h('p', { class: 'b2-info', 'aria-live': 'polite' }), bar = h('div', { class: 'b2-tools' });
      cur.wrap.append(field, info, bar);
      const st = cur.st = task.kind === 'doppel' ? { top: 0 } : { cut: 0 };
      const draw = () => {
        if (task.kind === 'doppel') {
          field.replaceChildren(tokenRow(st.top, 'b2-top', lab), h('div', { class: 'b2-mirror', 'aria-hidden': 'true' }), tokenRow(st.top, 'b2-bottom', lab));
          info.textContent = st.top ? T('do.top', { a: st.top * d.unit }) : '';
        } else {
          field.replaceChildren(tokenRow(d.k, 'b2-top b2-line', lab, st.cut || null));
          info.textContent = st.cut ? T('do.sides', { a: st.cut * d.unit, b: (d.k - st.cut) * d.unit }) : '';
        }
        // Plättchen so groß, dass alle in eine Reihe passen (höchstens 42 px)
        const k = task.kind === 'doppel' ? 10 : d.k, avail = stage.clientWidth - 90;
        field.style.setProperty('--b2-tok', Math.max(14, Math.min(lab ? 46 : 42, Math.floor(avail / (1.16 * k + 0.8)))) + 'px');
        LA.app.field = Object.assign({ kind: task.kind }, st);
      };
      const btn = (key, fn) => h('button', { type: 'button', class: 'btn b2-btn', text: T(key), onclick: () => { if (!cur.locked) { fn(); draw(); } } });
      if (task.kind === 'doppel') bar.append(btn('do.less', () => { st.top = Math.max(0, st.top - 1); }), btn('do.more', () => { st.top = Math.min(10, st.top + 1); }));
      else bar.append(btn('do.left', () => { st.cut = Math.max(0, st.cut - 1); }), btn('do.right', () => { st.cut = Math.min(d.k, st.cut + 1); }));
      cur.draw = draw; cur.lock = () => { cur.locked = true; bar.hidden = true; };
      draw();
    },
    applyHint(hi, task) {
      const a = hi.action || {}, d = task.data;
      if (a.lay) cur.st.top = d.k;
      if (a.cut) cur.st.cut = Math.floor(d.k / 2);
      cur.draw();
    },
    afterOk(task) { const d = task.data; if (task.kind === 'doppel') cur.st.top = d.k; else cur.st.cut = Math.floor(d.k / 2); cur.draw(); cur.lock(); },
    resultText: resultText('doppel')
  };

  /* =====================================================================================================
     2  Welche Aufgabe hilft? (P4, AB II): Helferaufgabe wählen, dann die Zielaufgabe rechnen
     ===================================================================================================== */
  /** hilft [x, y] bei [a, b]? – ein Summand gleich, der andere um 1 anders */
  const helps = (x, y, a, b) => (x === a && Math.abs(y - b) === 1) || (y === b && Math.abs(x - a) === 1);
  const isCore = (x, y) => x === y || x + y === 10 || x === 10 || y === 10;
  const helfer = {
    generate(level, lp, rng) {
      let a, b, good;
      for (;;) {
        if (level === 1) { a = rng.int(1, 5); b = rng.int(1, 5); } else { a = rng.int(lp === 'Fuchs' ? 5 : 3, 9); b = rng.int(lp === 'Fuchs' ? 5 : 3, 9); if (a + b <= 10) continue; }
        if (isCore(a, b)) continue;
        good = [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]].filter(t => t[0] >= 1 && t[1] >= 1 && t[0] <= 10 && t[1] <= 10 && isCore(t[0], t[1]));
        if (good.length) break;
      }
      good = rng.shuffle(good).slice(0, lp === 'F' ? 1 : rng.int(1, 2));
      const bad = [];
      for (let i = 0; bad.length < 3 - good.length && i < 200; i++) {
        const x = rng.int(1, level === 1 ? 5 : 10), t = rng.chance(0.6) ? [x, x] : [x, rng.int(1, level === 1 ? 5 : 10)];
        // Ablenker helfen wirklich nicht: keine Nachbaraufgabe (auch nicht vertauscht), nicht die Tauschaufgabe, nicht dasselbe Ergebnis
        if (!helps(t[0], t[1], a, b) && !helps(t[1], t[0], a, b) && t[0] + t[1] !== a + b && (level > 1 || t[0] + t[1] <= 10) && !bad.some(q => q[0] === t[0] && q[1] === t[1])) bad.push(t);
      }
      if (bad.length < 3 - good.length) return helfer.generate(level, lp, rng);
      const cards = rng.shuffle(good.concat(bad)), r = a + b, g0 = good[0], v = { a, b, r, x: g0[0], y: g0[1], h: g0[0] + g0[1] };
      const goodIdx = cards.map((c, i) => (helps(c[0], c[1], a, b) ? i : -1)).filter(i => i >= 0);
      return { key: 'he' + a + '+' + b + ':' + cards.map(c => c.join('')).join('-'), prompt: T('he.p', v), data: { a, b, r, cards, goodIdx, vars: v }, answerType: 'number', solution: r, maxLen: 2,
        hints: [hint(1, 'he.h1', v, {}), hint(2, 'he.h2.' + (r > v.h ? 'mehr' : 'weniger'), v, { show: true })], meta: { ab: 'II', competence: 'ableiten' } };
    },
    /** eingetippte Zahl + gewählte Helferkarte */
    collect: (ans, task) => (ans && typeof ans === 'object' ? ans : { n: Number(ans), helper: cur && cur.pick != null ? cur.pick : null }),
    check(task, ans) {
      const d = task.data, a = typeof ans === 'object' ? ans : { n: Number(ans), helper: null };
      const hc = a.helper != null ? d.cards[a.helper] : null, hGood = hc && d.goodIdx.includes(a.helper);
      if (a.n === d.r && hGood) { const hs = hc[0] + hc[1]; return { ok: true, praise: T('he.ok.' + (d.r > hs ? 'mehr' : 'weniger'), { x: hc[0], y: hc[1], h: hs, r: d.r }) }; }
      if (hGood && a.n === 2 * (hc[0] + hc[1]) - d.r) return res(false, 'NACHBAR_RICHTUNG');      // 8 + 8 = 16 → 17 statt 15
      if (a.n !== d.r && d.goodIdx.some(i => a.n === 2 * (d.cards[i][0] + d.cards[i][1]) - d.r)) return res(false, 'NACHBAR_RICHTUNG');
      return res(false, a.n === d.r ? undefined : near(a.n, d.r));
    },
    brief: ans => (typeof ans === 'object' ? ans.n + (ans.helper != null ? ' (Helfer: Karte ' + (ans.helper + 1) + ')' : ' (kein Helfer gewählt)') : String(ans)),
    solve: task => ({ n: task.solution, helper: task.data.goodIdx[0] }),
    label: task => name([task.data.a, task.data.b]) + ' mit Helferaufgabe',
    praise: task => T('he.ok.' + (task.data.r > task.data.vars.h ? 'mehr' : 'weniger'), task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      const target = h('div', { class: 'b2-term', text: name([d.a, d.b]) + ' = ?' }), band = h('div', { class: 'b2-band', 'aria-hidden': 'true' });
      const btns = d.cards.map((c, i) => h('button', { type: 'button', class: 'btn b2-card', 'aria-pressed': 'false', text: name(c), onclick: () => { if (cur.locked) return; cur.pick = cur.pick === i ? null : i; draw(); } }));
      const draw = () => { btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.pick === i)); b.classList.toggle('is-sel', cur.pick === i); }); band.classList.toggle('is-on', cur.pick != null); };
      cur.pick = null; cur.draw = draw; cur.btns = btns;
      cur.wrap.append(h('div', { class: 'b2-cards', role: 'group' }, btns), band, target);
    },
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.pick = task.data.goodIdx[0]; cur.locked = true; cur.draw(); } },
    resultText: resultText('helfer')
  };

  /* =====================================================================================================
     3  Kleine Aufgabe hilft (P2, AB I): Analogie-Leiter 3 + 4 → 13 + 4 → 30 + 40
     ===================================================================================================== */
  const leiter = {
    generate(level, lp, rng) {
      const minus = lp !== 'F' && rng.chance(0.4), op = minus ? '−' : '+';
      let x, y, s;
      do { x = rng.int(1, 8); y = rng.int(1, 8); s = x + y; } while (s > 9 || (level === 3 && s > (lp === 'F' ? 9 : 9)));
      // plus: x + y = s · minus: s − y = x
      const base = minus ? [s, y, x] : [x, y, s], f = (k, m) => (minus ? [base[0] * m + k, base[1] * m, base[2] * m + k] : [base[0] * m + k, base[1] * m, base[2] * m + k]);
      const rows = [];
      if (level === 2) rows.push(f(10, 1)); else { if (lp !== 'F') rows.push(f(10, 1)); rows.push(f(0, 10)); if (lp === 'Fuchs') rows.push(f(10 * rng.int(2, 8), 1)); }
      const good = rows.filter(r => r[0] <= 100 && r[2] <= 100 && r[2] >= 0);
      const v = { x: base[0], y: base[1], s: base[2], op, list: good.map(r => r[0] + ' ' + op + ' ' + r[1] + ' = ' + r[2]).join(', ') };
      return { key: 'le' + op + base.join(':') + ':' + good.map(r => r[0]).join('-'), prompt: T('le.p'), data: { base, op, rows: good, vars: v }, answerType: 'component', solution: good.map(r => [r[2]]),
        hints: [hint(1, good[0][1] >= 10 ? 'le.h1.z' : 'le.h1', v, {}), hint(2, 'le.h2', v, {})], meta: { ab: 'I', competence: 'analogie' } };
    },
    check(task, ans) {
      const d = task.data, a = (ans || []).map(r => (Array.isArray(r) ? r[0] : r));
      if (d.rows.every((r, i) => a[i] === r[2])) return res(true);
      // Analogie nicht genutzt: Die Ziffern der kleinen Aufgabe tauchen im Ergebnis nicht auf
      const lost = d.rows.some((r, i) => a[i] !== r[2] && (r[1] >= 10 ? a[i] % 10 !== 0 || a[i] / 10 !== d.base[2] : a[i] % 10 !== d.base[2] % 10));
      return res(false, lost ? 'ANALOGIE_NICHT' : 'Z±10');
    },
    brief: ans => (ans || []).map(r => (Array.isArray(r) ? r[0] : r)).join(', '),
    solve: task => task.solution,
    label: task => task.data.base[0] + ' ' + task.data.op + ' ' + task.data.base[1] + ' → ' + task.data.rows.map(r => r[0] + ' ' + task.data.op + ' ' + r[1]).join(', '),
    praise: task => T('le.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.wrap.append(h('div', { class: 'b2-base' }, h('span', { class: 'b2-baselabel', text: T('le.base') }), h('div', { class: 'b2-term', text: d.base[0] + ' ' + d.op + ' ' + d.base[1] + ' = ' + d.base[2] })), h('div', { class: 'b2-ladder', 'aria-hidden': 'true' }));
    },
    input(entry, task, submit) {
      const d = task.data, tpl = d.rows.map(r => [String(r[0]), d.op, String(r[1]), '=', '_']); tpl.maxLen = 3;
      const api = LA.inputs.slots(entry, tpl.length, submit, null, tpl), box = entry.querySelector('.slots');
      if (box) cur.wrap.append(box);                        // die großen Aufgaben stehen unter der Leiter im Arbeitsbereich, der Ziffernblock bleibt rechts
      const sol = api.solution; api.solution = t => sol(t.solution);      // die Schale übergibt die Aufgabe
      return api;
    },
    resultText: resultText('leiter')
  };

  /* =====================================================================================================
     4  1+1-Tafel füllen (P4, AB I): Aufgabenkarte an den richtigen Platz – Kernaufgaben zuerst
     ===================================================================================================== */
  const coreKeys = max => { const out = []; for (let r = 0; r <= max; r++) for (let c = 0; c <= max; c++) if (PT.core(r, c)) out.push(PT.key(r, c)); return out; };
  const tafel = {
    generate(level, lp, rng) {
      let a, b;
      do { a = rng.int(0, 10); b = rng.int(0, 10); } while (level === 1 ? !PT.core(a, b) : PT.core(a, b) || a + b === 0);
      const s = a + b, v = { a, b, s };
      // Stufe 1: Kernaufgaben einsetzen (die Tafel ist leer, Kernfelder sind farbig) · Stufe 2: Kernaufgaben stehen schon da
      return { key: 'ta' + a + '+' + b, prompt: T('ta.p', v), data: { a, b, s, shown: level === 1 ? [] : coreKeys(10), vars: v }, answerType: 'component', solution: PT.key(a, b),
        hints: [hint(1, 'ta.h1', v, { cross: true }), hint(2, 'ta.h2', v, { show: true })], meta: { ab: 'I', competence: 'tafel' } };
    },
    check(task, ans) { return ans === task.solution ? res(true) : res(false); },
    brief: ans => (ans == null ? 'nichts gewählt' : keyNames([ans])),
    solve: task => task.solution,
    label: task => '1+1-Tafel: ' + name([task.data.a, task.data.b]),
    praise: task => T('ta.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.zone.append(h('div', { class: 'b2-term b2-small', text: name([d.a, d.b]) })); table({ mode: 'pick', shown: d.shown, core: true }); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.f.getValue().picked),
    applyHint(hi, task) {
      const d = task.data, a = hi.action || {}, f = cur.f;
      if (a.cross) f.highlight(range(0, 10).map(i => PT.key(d.a, i)));
      if (a.show) { f.setInteractive(false); f.highlight([]); f.reveal([task.solution]); f.setState({ selected: [task.solution] }); }
    },
    afterOk(task) { cur.f.reveal([task.solution]); },
    resultText: resultText('tafel')
  };

  /* =====================================================================================================
     5  Tafel-Muster (P2, AB II): alle Aufgaben mit einer Eigenschaft färben
     ===================================================================================================== */
  const muster = {
    generate(level, lp, rng, forceKind) {
      const max = level === 1 ? 5 : 10, kind = forceKind || rng.pick(lp === 'F' ? ['ergebnis', 'ergebnis', 'doppel'] : ['ergebnis', 'ergebnis', 'doppel', 'nachbar']);
      let cells, v, key;
      if (kind === 'ergebnis') { const k = rng.int(lp === 'F' ? 2 : 3, lp === 'F' ? max : 2 * max - 3); cells = PT.cellsFor(k, max); const lo = Math.max(0, k - max); v = { k, lo, hi: k - lo }; key = 'e' + k; }
      else if (kind === 'doppel') { cells = range(0, max).map(i => PT.key(i, i)); v = {}; key = 'd'; }
      else { const a = rng.int(0, max), b = rng.int(0, max); cells = PT.sort(PT.neighbours(PT.key(a, b), max)); v = { a, b }; key = 'n' + a + ':' + b; }
      v.list = keyNames(cells);
      const h1 = kind === 'ergebnis' && v.lo > 0 ? 'mu.h1.ergebnis.gross' : 'mu.h1.' + kind;
      return { key: 'mu' + max + key, kind, prompt: T('mu.p.' + kind, v), data: { max, cells, vars: v }, answerType: 'component', solution: cells,
        hints: [hint(1, h1, v, { one: true }), hint(2, 'mu.h2', v, { show: true })], meta: { ab: 'II', competence: 'tafel' } };
    },
    check(task, ans) { const s = task.solution; return res(ans.length === s.length && ans.every((k, i) => k === s[i])); },
    brief: ans => (ans.length ? keyNames(ans) : 'nichts gewählt'),
    solve: task => task.solution,
    label: task => 'Tafel-Muster: ' + ({ ergebnis: 'Ergebnis ' + task.data.vars.k, doppel: 'Verdopplungen', nachbar: 'Nachbarn von ' + task.data.vars.a + ' + ' + task.data.vars.b }[task.kind]),
    praise: task => T('mu.ok.' + task.kind, task.data.vars),
    variant: (task, rng, lp) => muster.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { mount(stage, ctx); const f = table({ mode: 'multi', shown: 'none', max: task.data.max }); if (task.kind === 'nachbar') f.setLevels({ [PT.key(task.data.vars.a, task.data.vars.b)]: 1 }); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.f.getValue().selected),
    applyHint(hi, task) {
      const a = hi.action || {}, f = cur.f;
      if (a.one) f.highlight([task.data.cells[0]]);
      if (a.show) { f.setInteractive(false); f.highlight([]); f.setState({ selected: task.data.cells }); f.reveal(task.data.cells); }
    },
    afterOk(task) { cur.f.reveal(task.data.cells); },
    resultText: resultText('muster')
  };

  /* =====================================================================================================
     6  Leuchtturm-Spiel (P4, AB I): Aufgaben, die zur 10 (20, 100) führen, anleuchten
     ===================================================================================================== */
  const leuchtturm = {
    generate(level, lp, rng) {
      const z = level === 1 ? 10 : level === 2 ? 20 : 100, unit = level === 3 ? 10 : 1;
      const make = sum => { const lo = level === 2 ? Math.max(1, sum - 19) : 1, a = rng.int(Math.max(lo, level === 2 ? 11 : 1), Math.min(sum / unit - 1, level === 2 ? 19 : 9)) * unit; return [a, sum - a]; };
      const nGood = rng.int(2, lp === 'F' ? 2 : 4), cards = [], has = t => cards.some(c => c[0] === t[0] && c[1] === t[1]);
      for (let i = 0; cards.length < nGood && i < 300; i++) { const t = make(z); if (!has(t)) cards.push(t); }
      const goodN = cards.length;
      for (let i = 0; cards.length < 6 && i < 300; i++) { const t = make(z - rng.pick(lp === 'F' ? [2, 3, 4] : [1, 1, 2, 3]) * unit)      /* Ablenker bleiben im Zahlenraum: knapp unter dem Ziel */; if (!has(t) && t[1] > 0) cards.push(t); }
      const order = rng.shuffle(cards), sol = order.map((c, i) => (c[0] + c[1] === z ? i : -1)).filter(i => i >= 0), v = { z, list: names(sol.map(i => order[i])) };
      return { key: 'lt' + z + ':' + order.map(c => c[0]).join('-') + (goodN ? '' : 'x'), prompt: T('lt.p', v), data: { z, cards: order, vars: v }, answerType: 'component', solution: sol,
        hints: [hint(1, 'lt.h1', v, {}), hint(2, 'lt.h2', v, { show: true })], meta: { ab: 'I', competence: 'tafel' } };
    },
    check(task, ans) {
      const s = task.solution, d = task.data;
      if (ans.length === s.length && ans.every((k, i) => k === s[i])) return res(true);
      const wrong = ans.filter(i => !s.includes(i)).map(i => d.cards[i][0] + d.cards[i][1]);
      return res(false, wrong.some(x => Math.abs(x - d.z) === 1) ? 'Z±1' : wrong.some(x => Math.abs(x - d.z) === 10) ? 'Z±10' : undefined);
    },
    brief: (ans, task) => (ans.length ? names(ans.map(i => task.data.cards[i])) : 'nichts gewählt'),
    solve: task => task.solution,
    label: task => 'Leuchttürme zur ' + task.data.z,
    praise: task => T('lt.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.sel = [];
      const btns = d.cards.map((c, i) => h('button', { type: 'button', class: 'btn b2-card b2-light', 'aria-pressed': 'false', onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); draw(); } }, h('span', { class: 'b2-tower', 'aria-hidden': 'true' }), name(c)));
      const draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
      cur.draw = draw; cur.lock = () => { cur.locked = true; };
      cur.wrap.append(h('div', { class: 'b2-cards b2-grid', role: 'group' }, btns));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('leuchtturm')
  };

  /* =====================================================================================================
     7  Nachbar-Memory (zu zweit): Paare aus Aufgabe und Nachbaraufgabe
     ===================================================================================================== */
  /** Kartensätze ohne Verwechslung: Jede Karte hat im Satz genau eine Nachbaraufgabe. */
  const SETS = [
    [[[1, 1], [1, 2]], [[3, 3], [3, 4]], [[5, 5], [5, 6]], [[7, 7], [7, 8]], [[9, 9], [9, 10]], [[8, 2], [8, 3]]],
    [[[2, 2], [2, 3]], [[4, 4], [4, 5]], [[6, 6], [6, 7]], [[8, 8], [8, 9]], [[10, 1], [10, 2]], [[7, 3], [7, 4]]]
  ];
  const isPair = (p, q) => helps(p[0], p[1], q[0], q[1]);
  function memory(box, ctx) {
    box.classList.add('b2-memory');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), score = [h('span', { class: 'b2-score' }), h('span', { class: 'b2-score' })], again = h('button', { type: 'button', class: 'btn btn-primary', text: T('me.again'), hidden: true }), grid = h('div', { class: 'b2-mgrid' });
    box.append(h('div', { class: 'b2-mtop' }, say, h('div', { class: 'b2-scores' }, score), again), grid);
    let cards, open, turn, pts, busy, timer = null;
    const state = () => { LA.app.memory = { cards: cards.map(c => ({ t: c.t.slice(), open: c.open, done: c.done })), turn, pts: pts.slice(), over: cards.every(c => c.done) }; };
    const draw = () => {
      grid.replaceChildren(...cards.map((c, i) => h('button', { type: 'button', class: 'btn b2-mcard' + (c.open || c.done ? ' is-open' : '') + (c.done ? ' is-done' : ''), 'aria-label': c.open || c.done ? name(c.t) : T('me.card', { i: i + 1 }), disabled: c.done, text: c.open || c.done ? name(c.t) : '?', onclick: () => flip(i) })));
      score.forEach((s, p) => { s.textContent = T('me.player', { p: p + 1, n: pts[p] }); s.classList.toggle('is-turn', p === turn && !cards.every(c => c.done)); });
      state();
    };
    const flip = i => {
      const c = cards[i];
      if (busy || c.open || c.done) return;
      c.open = true; open.push(i); draw();
      if (open.length < 2) return;
      const [x, y] = open.map(k => cards[k]);
      if (isPair(x.t, y.t)) {
        x.done = y.done = true; x.open = y.open = false; pts[turn]++; open = [];
        if (cards.every(k => k.done)) { say.textContent = T('me.end', { a: pts[0], b: pts[1] }); again.hidden = false; LA.feedback.tone(); }
        else say.textContent = T('me.pair', { a: name(x.t), b: name(y.t), p: turn + 1 });
        draw(); return;
      }
      busy = true; turn = 1 - turn; say.textContent = T('me.nopair', { p: turn + 1 }); state();
      timer = setTimeout(() => { x.open = y.open = false; open = []; busy = false; draw(); }, 1600);
    };
    const start = () => {
      const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
      cards = rng.shuffle(rng.pick(SETS).flat()).map(t => ({ t, open: false, done: false }));
      open = []; turn = 0; pts = [0, 0]; busy = false; again.hidden = true; say.textContent = T('me.p') + ' ' + T('me.turn', { p: 1 });
      draw();
    };
    again.onclick = start;
    if (ctx.onLeave) ctx.onLeave(() => clearTimeout(timer));
    start();
  }

  /* =====================================================================================================
     8  Ableitungsnetz (Fuchs, AB III)
     ===================================================================================================== */
  const FO = ['finde', 'zahl', 'warum', 'diag', 'weg'];
  const netz = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'finde') {
        const a = rng.int(2, 8), b = rng.int(2, 8), good = rng.shuffle([[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]]).slice(0, rng.int(2, 4));
        const bad = rng.shuffle([[a + 1, b + 1], [a - 1, b - 1], [a + 2, b], [a, b - 2], [a - 1, b + 1], [b + 2, a + 2]]).filter(t => !helps(t[0], t[1], a, b) && !(t[0] === a && t[1] === b)).slice(0, 6 - good.length);
        const cards = rng.shuffle(good.concat(bad)), sol = cards.map((c, i) => (helps(c[0], c[1], a, b) ? i : -1)).filter(i => i >= 0), v = { a, b, list: names(sol.map(i => cards[i])) };
        return { key: 'finde' + a + ':' + b + ':' + cards.map(c => c.join('')).join('-'), kind, prompt: T('nz.finde.p', v), data: { a, b, cards, vars: v }, answerType: 'component', solution: sol,
          hints: [hint(1, 'nz.finde.h1', v, {}), hint(2, 'nz.finde.h2', v, { show: true })], meta };
      }
      if (kind === 'zahl') {
        const edge = rng.next(), a = edge < 0.3 ? rng.pick([0, 10]) : rng.int(0, 10), b = edge > 0.75 ? rng.pick([0, 10]) : rng.int(0, 10), nb = PT.sort(PT.neighbours(PT.key(a, b))), v = { a, b, s: nb.length, list: keyNames(nb) };
        return { key: 'zahl' + a + ':' + b, kind, prompt: T('nz.zahl.p', v), data: { a, b, vars: v }, answerType: 'number', solution: nb.length, maxLen: 2,
          hints: [hint(1, 'nz.zahl.h1', v, {}), hint(2, 'nz.zahl.h2', v, { show: true })], meta };
      }
      if (kind === 'warum') {
        const a = rng.int(2, 9), b = rng.int(2, 8), order = rng.shuffle(['a', 'b', 'c']), v = { a, b, c: b + 1 };
        return { key: 'warum' + a + ':' + b + order.join(''), kind, prompt: T('nz.warum.p', v), data: { a, b, vars: v }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('nz.warum.' + o, v) })), hints: [hint(1, 'nz.warum.h1', v, {}), hint(2, 'nz.warum.h2', v, {})], meta };
      }
      if (kind === 'diag') {
        const k = rng.int(2, 18), cells = PT.cellsFor(k), lo = Math.max(0, k - 10), v = { k, s: cells.length, lo, hi: k - lo, list: keyNames(cells) };
        return { key: 'diag' + k, kind, prompt: T('nz.diag.p', v), data: { k, cells, vars: v }, answerType: 'number', solution: cells.length, maxLen: 2,
          hints: [hint(1, 'nz.diag.h1', v, {}), hint(2, 'nz.diag.h2', v, { show: true })], meta };
      }
      let a, b, c, d;
      do { a = rng.int(1, 9); b = rng.int(1, 9); c = rng.int(1, 9); d = rng.int(1, 9); } while (a === c || b === d);
      const v = { a, b, c, d, da: Math.abs(a - c), db: Math.abs(b - d), s: Math.abs(a - c) + Math.abs(b - d) };
      return { key: 'weg' + [a, b, c, d].join(':'), kind, prompt: T('nz.weg.p', v), data: { a, b, c, d, vars: v }, answerType: 'number', solution: v.s, maxLen: 2,
        hints: [hint(1, 'nz.weg.h1', v, {}), hint(2, 'nz.weg.h2', v, {})], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'finde') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]));
      if (k === 'warum') return res(ans === 'a');
      return res(Number(ans) === task.solution);
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? names(ans.map(i => task.data.cards[i])) : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { finde: 'Finde alle Ableitungen aus ' + d.a + ' + ' + d.b, zahl: 'Zahl der Nachbaraufgaben von ' + d.a + ' + ' + d.b, warum: 'Begründe: ' + d.a + ' + ' + (d.b + 1) + ' ist 1 größer', diag: 'Aufgaben mit Ergebnis ' + d.k, weg: 'Schritte von ' + d.a + ' + ' + d.b + ' zu ' + d.c + ' + ' + d.d }[task.kind]; },
    praise: task => T('nz.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => netz.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'finde') {
        cur.sel = [];
        const btns = d.cards.map((c, i) => h('button', { type: 'button', class: 'btn b2-card', 'aria-pressed': 'false', text: name(c), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); draw(); } }));
        const draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.draw = draw; cur.lock = () => { cur.locked = true; };
        cur.wrap.append(h('div', { class: 'b2-term', text: name([d.a, d.b]) }), h('div', { class: 'b2-cards b2-grid', role: 'group' }, btns));
        return;
      }
      if (k === 'warum') { cur.wrap.append(h('div', { class: 'b2-pairbox' }, h('div', { class: 'b2-term', text: name([d.a, d.b]) + ' = ' + (d.a + d.b) }), h('div', { class: 'b2-term', text: name([d.a, d.b + 1]) + ' = ' + (d.a + d.b + 1) }))); return; }
      const f = table({ mode: 'none', shown: 'none', core: false }), lv = {};
      if (k === 'zahl') lv[PT.key(d.a, d.b)] = 1;
      if (k === 'weg') { lv[PT.key(d.a, d.b)] = 1; lv[PT.key(d.c, d.d)] = 2; }
      f.setLevels(lv);
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) {
      if (!(hi.action || {}).show) return;
      const d = task.data, k = task.kind;
      if (k === 'finde') { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); }
      if (k === 'zahl') cur.f.highlight(PT.neighbours(PT.key(d.a, d.b)));
      if (k === 'diag') { cur.f.highlight(d.cells); cur.f.reveal(d.cells); }
    },
    resultText: resultText('netz')
  };

  LA.app = { modes: { doppel, helfer, leiter, tafel, muster, leuchtturm, memory: { free: memory }, netz }, helps, isPair, SETS, coreKeys };
})(typeof globalThis !== 'undefined' ? globalThis : this);
