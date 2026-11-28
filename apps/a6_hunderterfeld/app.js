/* A6 Hunderterfeld – App-Karte A6 in LERNAPPS.md.
   Übungsformen: zeigen · wieviele (auch Blitzblick) · bis100 · rechnen · zerlegen · forscher (Abdeckblatt) */
(function (g) {
  'use strict';
  const LA = g.LA, PF = LA.PointField;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);      // a … b−1
  const reverse = n => (n >= 10 && n <= 99 && n % 10 && n % 11 ? (n % 10) * 10 + Math.floor(n / 10) : null);
  /** Fehlertyp einer falschen Zahl */
  const numCode = (a, n) => (reverse(n) != null && a === reverse(n) ? 'DREHER' : Math.abs(a - n) === 1 ? 'Z±1' : Math.abs(a - n) === 10 ? 'Z±10' : undefined);
  const ze = n => ({ n, z: Math.floor(n / 10), e: n % 10 });
  const FLASH = 2500;

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx, opts, tools) {
    const wrap = h('div', { class: 'a6-mat' }), zone = h('div', { class: 'a6-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); zone.remove(); });
    if (opts) {
      const f = cur.f = new PF(wrap, opts); cur.parts.push(f);
      if (tools) {
        const bar = h('div', { class: 'a6-tools' });
        const cols = tools.colors || [];
        const btns = cols.map(c => h('button', { type: 'button', class: 'btn a6-col a6-col' + c, 'aria-pressed': String(c === opts.color), onclick: () => { f.setColor(c); btns.forEach((b, i) => b.setAttribute('aria-pressed', String(cols[i] === c))); } }, h('span', { class: 'a6-sw' }), T('col.' + c)));
        if (btns.length) bar.append(h('div', { class: 'a6-cols', role: 'group', 'aria-label': T('col.pick') }, btns));
        bar.append(h('button', { type: 'button', class: 'btn a6-clear', text: T('clear'), onclick: () => { f.clear(); if (tools.onClear) tools.onClear(); } }));
        wrap.append(bar); cur.bar = bar;
      }
      fitField(cur);
    }
    return cur;
  }
  /** Feld so groß wie möglich, aber ohne Scrollen: Breite aus der freien Höhe des Arbeitsbereichs (Feld 434 : 404) */
  function fitField(c) {
    const fit = () => {
      if (!c.f || !c.f.box.isConnected) return;
      const cs = g.getComputedStyle(c.stage), padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      // Hochformat: Knöpfe stehen neben dem Feld (spart Höhe), sonst darunter
      const row = c.bar && g.getComputedStyle(c.wrap).flexDirection === 'row', side = row ? c.bar.offsetWidth + 16 : 0;
      const other = row ? 10 : c.wrap.offsetHeight - c.f.box.offsetHeight, w = Math.min(c.stage.clientWidth - padX - 8 - side, (c.stage.clientHeight - padY - other - 4) * 434 / 404);
      c.wrap.style.setProperty('--pf-w', Math.max(180, Math.floor(w)) + 'px');
    };
    fit();
    if (g.ResizeObserver) { const ro = new g.ResizeObserver(fit); ro.observe(c.stage); c.ctx.onLeave(() => ro.disconnect()); }
    if (g.requestAnimationFrame) g.requestAnimationFrame(fit);
  }
  const lockAll = () => { if (cur.f) cur.f.setInteractive(false); if (cur.bar) cur.bar.hidden = true; };
  const doneInput = (entry, submit, getAnswer) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: lockAll });

  /* =====================================================================================================
     1  Zahl zeigen (P1, AB I) – mit Wertung, ob strukturiert
     ===================================================================================================== */
  const zeigen = {
    generate(level, lp, rng) {
      let n;
      if (level === 1) n = 10 * rng.int(1, 10);
      else do n = rng.int(11, lp === 'F' ? 59 : 99); while (n % 10 === 0);
      const v = ze(n), s = v.e ? '' : '.z';
      return { key: 'ze' + n, prompt: T('ze.p', v), data: { n, vars: v }, answerType: 'component', solution: n,
        hints: [hint(1, 'ze.h1' + s, v, { heads: true }), hint(2, 'ze.h2' + s, v, { show: true })], meta: { ab: 'I', competence: 'darstellen' } };
    },
    check(task, ans) {
      const n = task.data.n, v = task.data.vars;
      if (ans.total !== n) return res(false, numCode(ans.total, n));
      if (!ans.structured) return { ok: true, obs: ['STRUKT_IGN'], praise: T('ze.ok.unstrukt', v) };
      if (ans.stats.taps >= 10 && ans.stats.taps > v.e) return { ok: true, obs: ['ZAEHLT'], praise: T('ze.ok.einzeln', v) };
      return { ok: true, praise: T(v.e ? 'ze.ok' : 'ze.ok.z', v) };
    },
    brief: ans => ans.total + ' Punkte' + (ans.structured ? '' : ' (verstreut)'),
    solve: task => ({ total: task.data.n, structured: true, cells: PF.layout(task.data.n), stats: { taps: 0, rects: task.data.n % 10 ? 1 : 0, rows: Math.floor(task.data.n / 10) } }),
    label: task => 'Zeige ' + task.data.n,
    praise: task => T(task.data.vars.e ? 'ze.ok' : 'ze.ok.z', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx, { mode: 'mark', color: 1 }, {}); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.f.getValue()),
    applyHint(hi, task) {
      const a = hi.action || {}, v = task.data.vars, f = cur.f;
      if (a.show) { f.clear(); lockAll(); f.animateSolution([{ rows: range(0, v.z), color: 1 }, { cells: range(v.z * 10, v.n), color: 1 }]); }
    },
    resultText: resultText('zeigen')
  };

  /* =====================================================================================================
     2  Wie viele? (P2/P3, AB I) – strukturiert, verstreut, Blitzblick
     ===================================================================================================== */
  const wieviele = {
    generate(level, lp, rng) {
      const q = rng.next();
      let kind = 'strukt', n;
      if (level === 2 && lp !== 'F') kind = q < 0.25 ? 'blitz' : q < (lp === 'Fuchs' ? 0.55 : 0.4) ? 'streu' : 'strukt';
      if (kind === 'streu') n = rng.int(6, lp === 'Fuchs' ? 24 : 15);
      else if (level === 1) n = 10 * rng.int(1, 10);
      else do n = rng.int(11, lp === 'F' ? 59 : 99); while (n % 10 === 0);
      const v = ze(n), cells = kind === 'streu' ? PF.scatter(n, rng) : PF.layout(n);
      return { key: 'wv' + kind[0] + n, kind, prompt: T(kind === 'blitz' ? 'wv.p.blitz' : 'wv.p'), data: { n, cells, vars: v }, answerType: 'number', solution: n, maxLen: 3,
        hints: [hint(1, kind === 'streu' ? 'wv.h1.streu' : kind === 'blitz' ? 'wv.h1.blitz' : 'wv.h1', v, kind === 'blitz' ? { again: true } : {}), hint(2, 'wv.h2', v, { uncover: true })], meta: { ab: 'I', competence: 'darstellen' } };
    },
    check: (task, ans) => { const a = Number(ans), n = task.data.n; return a === n ? res(true) : res(false, numCode(a, n)); },
    solve: task => task.solution,
    label: task => ({ strukt: 'Wie viele? ', streu: 'Wie viele (verstreut)? ', blitz: 'Blitzblick: ' }[task.kind]) + task.data.n,
    praise: task => T(task.kind === 'streu' ? 'wv.ok.streu' : 'wv.ok', task.data.vars),
    render(stage, task, ctx) {
      mount(stage, ctx, { mode: 'none', cells: task.data.cells });
      if (task.kind !== 'blitz') return;
      const f = cur.f; f.cover(true, { instant: true });
      const show = () => { start.disabled = true; LA.Cover.flash(f, FLASH, fn => ctx.onLeave(fn), info => { LA.app.lastFlash = info; start.disabled = false; }); };
      const start = h('button', { type: 'button', class: 'btn btn-primary', text: T('wv.start'), onclick: show });
      cur.zone.append(start); cur.show = show;
    },
    applyHint(hi, task) {
      const a = hi.action || {}, f = cur.f;
      if (a.again && cur.show) cur.show();
      if (a.uncover) { if (f.cancelFlash) f.cancelFlash(); f.cover(false); }
    },
    afterOk() { const f = cur.f; if (f.cancelFlash) f.cancelFlash(); f.cover(false); },
    resultText: resultText('wieviele')
  };

  /* =====================================================================================================
     3  Bis 100 (P1/P3, AB I)
     ===================================================================================================== */
  const bis100 = {
    generate(level, lp, rng) {
      const n = lp === 'F' ? 5 * rng.int(2, 19) : rng.int(lp === 'Fuchs' ? 3 : 11, 97), s = 100 - n, e2 = (10 - n % 10) % 10;
      const v = { n, s, e2, z2: (s - e2) / 10 };
      return { key: 'b1' + n, prompt: T('b1.p', v), data: { n, vars: v }, answerType: 'number', solution: s, maxLen: 3,
        hints: [hint(1, e2 ? 'b1.h1' : 'b1.h1.z', v, { next: true }), hint(2, 'b1.h2', v, { show: true })], meta: { ab: 'I', competence: 'ergaenzen' } };
    },
    check: (task, ans) => { const a = Number(ans), s = task.solution; return a === s ? res(true) : res(false, a === s + 10 || a === s - 10 ? 'Z±10' : Math.abs(a - s) === 1 ? 'Z±1' : undefined); },
    solve: task => task.solution,
    label: task => task.data.n + ' + _ = 100',
    praise: task => T('b1.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx, { mode: 'none', cells: PF.layout(task.data.n) }); },
    applyHint(hi, task) {
      const a = hi.action || {}, v = task.data.vars, f = cur.f;
      if (a.next) f.highlight(range(v.n, v.n + v.e2));
      if (a.show) { f.highlight(null); f.animateSolution([{ cells: range(v.n, v.n + v.e2), color: 2 }, { rows: range((v.n + v.e2) / 10, 10), color: 2 }]); }
    },
    resultText: resultText('bis100')
  };

  /* =====================================================================================================
     4  Plus und Minus im Feld (P1, AB I): in zwei Farben markieren
     ===================================================================================================== */
  const rechnen = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || (rng.chance(0.5) ? 'plus' : 'minus');
      let a, b;
      for (;;) {
        if (kind === 'plus') { a = rng.int(11, lp === 'F' ? 60 : 78); b = lp === 'F' ? (rng.chance(0.5) ? rng.int(2, 8) : 10 * rng.int(1, 3)) : rng.int(11, 39); }
        else { a = rng.int(lp === 'F' ? 20 : 31, 99); b = lp === 'F' ? (rng.chance(0.5) ? rng.int(2, 8) : 10 * rng.int(1, 3)) : rng.int(11, 39); }
        const cross = kind === 'plus' ? a % 10 + b % 10 >= 10 : b % 10 > a % 10;
        if (kind === 'plus' ? a + b > 100 : a - b < 1) continue;
        if ((lp === 'F' && cross) || (lp === 'Fuchs' && !cross)) continue;
        break;
      }
      const r = kind === 'plus' ? a + b : a - b, v = { a, b, r, bz: Math.floor(b / 10), be: b % 10 };
      return { key: 're' + kind[0] + a + ':' + b, kind, prompt: T('re.p.' + kind, v), data: { a, b, r, vars: v }, answerType: 'number', solution: r, maxLen: 3,
        hints: [hint(1, 're.h1.' + kind, v, {}), hint(2, 're.h2.' + kind, v, { show: true })], meta: { ab: 'I', competence: 'rechnen' } };
    },
    /** eingetippte Zahl + Zahl der blauen Punkte im Feld */
    collect: (ans, task) => (ans && typeof ans === 'object' ? ans : { n: Number(ans), blue: cur && cur.f ? cur.f.getValue().c2 : null }),
    check(task, ans) { const a = typeof ans === 'object' ? ans.n : Number(ans), d = task.data; return a === d.r ? res(true) : res(false, numCode(a, d.r)); },
    brief: ans => (typeof ans === 'object' ? ans.n + (ans.blue != null ? ' (blau: ' + ans.blue + ')' : '') : String(ans)),
    solve: task => ({ n: task.solution, blue: task.data.b }),
    label: task => task.data.a + (task.kind === 'plus' ? ' + ' : ' − ') + task.data.b,
    praise: task => T('re.ok.' + task.kind, task.data.vars),
    variant: (task, rng, lp) => rechnen.generate(task.level, lp, rng, task.kind),
    blueCells: task => (task.kind === 'plus' ? range(task.data.a, task.data.a + task.data.b) : range(task.data.a - task.data.b, task.data.a)),
    render(stage, task, ctx) {
      const d = task.data, minus = task.kind === 'minus';
      mount(stage, ctx, { mode: 'mark', color: 2, cells: PF.layout(d.a), lock: minus ? range(d.a, 100) : range(0, d.a) }, { onClear: () => fix() });
      const f = cur.f;
      // Minus: Blau liegt auf roten Punkten – wird Blau weggenommen, ist der Punkt wieder rot
      const fix = () => { if (!minus) return; let ch = false; for (let i = 0; i < d.a; i++) if (f.cells[i] === 0) { f.cells[i] = 1; ch = true; } if (ch) f.render(); };
      f.on('change', fix);
    },
    applyHint(hi, task) { if ((hi.action || {}).show) { const f = cur.f; f.clear(); lockAll(); if (task.kind === 'minus') { f.cells = PF.layout(task.data.a); f.render(); } f.animateSolution([{ cells: rechnen.blueCells(task), color: 2 }]); } },
    resultText: resultText('rechnen')
  };

  /* =====================================================================================================
     5  Zerlegungen (P2, AB II): eine Zahl auf drei Arten zeigen
     ===================================================================================================== */
  const pairKey = p => Math.min(p[0], p[1]) + '+' + Math.max(p[0], p[1]);
  const pairList = ps => ps.map(p => p[0] + ' + ' + p[1]).join(', ');
  const zerlegen = {
    generate(level, lp, rng) {
      const n = lp === 'F' ? rng.int(12, 40) : lp === 'Fuchs' ? rng.int(41, 99) : rng.int(21, 80), v = ze(n);
      // drei verschiedene Beispiele: Zehner + Einer, dann glatte Teile
      const ex = [];
      for (const c of [v.e ? [v.z * 10, v.e] : null, [n - 10, 10], [n - 5, 5], n % 2 ? null : [n / 2, n / 2], [n - 1, 1], [n - 2, 2]]) if (c && ex.length < 3 && !ex.some(x => pairKey(x) === pairKey(c))) ex.push(c);
      const vars = { n, a: ex[0][0], b: ex[0][1], list: pairList(ex) };
      return { key: 'zl' + n, prompt: T('zl.p', vars), data: { n, ex, vars }, answerType: 'component', solution: ex,
        hints: [hint(1, 'zl.h1', vars, {}), hint(2, 'zl.h2', vars, { show: true })], meta: { ab: 'II', competence: 'rechnen' } };
    },
    /** Antwort: gemerkte Zerlegungen [[rot, blau], …] */
    valid: (task, ans) => { const seen = new Set(); for (const p of ans || []) if (p[0] > 0 && p[1] > 0 && p[0] + p[1] === task.data.n) seen.add(pairKey(p)); return seen.size; },
    check(task, ans) { return zerlegen.valid(task, ans) >= 3 && ans.length === zerlegen.valid(task, ans) ? { ok: true, praise: T('zl.ok', { n: task.data.n, list: pairList(ans) }) } : res(false); },
    brief: ans => (ans.length ? pairList(ans) : 'nichts gemerkt'),
    solve: task => task.solution,
    label: task => 'Zerlege ' + task.data.n + ' auf drei Arten',
    praise: task => T('zl.ok', task.data.vars),
    /** Merken prüfen: liefert null (gemerkt) oder den Hinweistext */
    keep(task, kept, c1, c2) {
      const n = task.data.n;
      if (c1 + c2 !== n) return T('zl.not', { t: c1 + c2, n });
      if (!c1 || !c2) return T('zl.one');
      if (kept.some(p => pairKey(p) === pairKey([c1, c2]))) return T('zl.dup');
      kept.push([c1, c2]); return null;
    },
    render(stage, task, ctx) {
      mount(stage, ctx, { mode: 'mark', color: 1 }, { colors: [1, 2, 0] });
      const note = h('p', { class: 'a6-note', 'aria-live': 'polite' }), list = h('div', { class: 'a6-kept' });
      cur.kept = []; cur.note = note;
      cur.showKept = () => { list.replaceChildren(h('span', { text: T('kept') }), ...cur.kept.map(p => h('span', { class: 'a6-chip', text: p[0] + ' + ' + p[1] }))); list.hidden = !cur.kept.length; };
      const keep = h('button', { type: 'button', class: 'btn btn-primary a6-keep', text: T('keep'), onclick: () => {
        const val = cur.f.getValue(), msg = zerlegen.keep(task, cur.kept, val.c1, val.c2);
        note.textContent = msg || '';
        if (!msg) { cur.f.clear(); cur.showKept(); if (cur.kept.length >= 3) keep.disabled = true; }
      } });
      cur.bar.append(keep); cur.zone.append(list, note); cur.showKept();
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.kept.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show) { const ex = task.data.ex; cur.kept = ex.slice(); cur.showKept(); cur.note.textContent = ''; lockAll(); cur.f.setState({ cells: PF.layout(ex[0][0], ex[0][1]) }); } },
    resultText: resultText('zerlegen')
  };

  /* =====================================================================================================
     6  Punkte-Rätsel (Fuchs, AB II/III): Abdeckblatt
     ===================================================================================================== */
  /** alle Abdeckungen [Zeilen, Punkte je Zeile], bei denen genau p Punkte zu sehen sind */
  const covers = p => { const out = []; for (let r = 1; r <= 10; r++) if (p % r === 0 && p / r <= 10) out.push([r, p / r]); return out; };
  const coverList = cs => cs.map(c => T('fo.blatt.one', { r: c[0], c: c[1] })).join(', ');
  const FO = ['blatt', 'warum', 'finde', 'rest', 'lang'];
  const PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'blatt') {
        const p = rng.pick(range(12, 91).filter(x => { const n = covers(x).length; return n >= 2 && n <= 4; })), cs = covers(p), v = { p, s: cs.length, list: coverList(cs) };
        return { key: 'blatt' + p, kind, prompt: T('fo.blatt.p', v), data: { p, covers: cs, vars: v }, answerType: 'number', solution: cs.length, maxLen: 2,
          hints: [hint(1, 'fo.blatt.h1', v, {}), hint(2, 'fo.blatt.h2', v, { show: true })], meta };
      }
      if (kind === 'warum') {
        const p = rng.pick(PRIMES), order = rng.shuffle(['a', 'b', 'c']), v = { p };
        return { key: 'warum' + p + order.join(''), kind, prompt: T('fo.warum.p', v), data: { p, vars: v }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.warum.' + o, v) })), hints: [hint(1, 'fo.warum.h1', v, {}), hint(2, 'fo.warum.h2', v, {})], meta };
      }
      if (kind === 'finde') {
        const all = range(11, 100), yes = rng.shuffle(all.filter(x => covers(x).length)).slice(0, rng.int(2, 4)), no = rng.shuffle(all.filter(x => !covers(x).length)).slice(0, 6 - yes.length);
        const nums = yes.concat(no).sort((a, b) => a - b), sol = yes.slice().sort((a, b) => a - b), v = { list: sol.join(', ') };
        return { key: 'finde' + nums.join('-'), kind, prompt: T('fo.finde.p'), data: { nums, vars: v }, answerType: 'multi', solution: sol,
          hints: [hint(1, 'fo.finde.h1', v, {}), hint(2, 'fo.finde.h2', v, {})], meta };
      }
      if (kind === 'rest') {
        const r = rng.int(2, 9), c = rng.int(2, 9), v = { r, c, v: r * c, s: 100 - r * c };
        return { key: 'rest' + r + ':' + c, kind, prompt: T('fo.rest.p', v), data: { r, c, vars: v }, answerType: 'number', solution: v.s, maxLen: 3,
          hints: [hint(1, 'fo.rest.h1', v, {}), hint(2, 'fo.rest.h2', v, {})], meta };
      }
      const r = rng.int(2, 9), c = rng.int(2, 10), v = { r, c, p: r * c };
      return { key: 'lang' + r + ':' + c, kind, prompt: T('fo.lang.p', v), data: { r, c, vars: v }, answerType: 'number', solution: c, maxLen: 2,
        hints: [hint(1, 'fo.lang.h1', v, {}), hint(2, 'fo.lang.h2', v, { show: true })], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'finde') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]));
      if (k === 'warum') return res(ans === 'a');
      return res(Number(ans) === task.solution);
    },
    brief: ans => (Array.isArray(ans) ? ans.join(',') : ans),
    solve: task => task.solution,
    label: task => ({ blatt: 'Finde alle Abdeckungen für ', warum: 'Begründe: nie genau ', finde: 'Finde alle Anzahlen, die als Rechteck gehen', rest: 'Abgedeckte Punkte bei ', lang: 'Punkte je Zeile bei ' }[task.kind]) + (task.kind === 'finde' ? '' : task.data.p || task.data.r + ' · ' + task.data.c),
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      if (k === 'lang') { mount(stage, ctx); cur.wrap.append(h('div', { class: 'a6-card', text: T('fo.lang.card', d.vars) })); return; }
      mount(stage, ctx, { mode: k === 'rest' ? 'none' : 'sheet', sheet: k === 'rest' ? { r: d.r, c: d.c } : { r: 5, c: 5 } });
      if (k !== 'blatt') return;
      const list = h('div', { class: 'a6-kept', hidden: true }), found = [];
      cur.zone.append(list);
      cur.f.on('change', val => {
        const s = val.sheet; if (!s || s.r * s.c !== d.p || found.some(x => x[0] === s.r && x[1] === s.c)) return;
        found.push([s.r, s.c]); found.sort((a, b) => a[0] - b[0]);
        list.hidden = false; list.replaceChildren(h('span', { text: T('fo.found') }), ...found.map(x => h('span', { class: 'a6-chip', text: x[0] + ' · ' + x[1] })));
      });
      cur.found = found;
    },
    input(entry, task, submit) { if (task.kind !== 'finde') return null; const api = LA.inputs.multi(entry, task.data.nums, submit), sol = api.solution; api.solution = t => sol(t.solution); return api; },
    applyHint(hi, task) {
      if (!(hi.action || {}).show || !cur.f && task.kind !== 'lang') return;
      if (task.kind === 'blatt') { const c = task.data.covers[0]; cur.f.setSheet(c[0], c[1]); }
      if (task.kind === 'lang') { const f = new PF(cur.wrap, { mode: 'none', sheet: { r: task.data.r, c: task.data.c } }); cur.parts.push(f); }
    },
    resultText: resultText('forscher')
  };

  LA.app = { modes: { zeigen, wieviele, bis100, rechnen, zerlegen, forscher }, covers, numCode, reverse };
})(typeof globalThis !== 'undefined' ? globalThis : this);
