/* A3 Hunderter-Rechenrahmen – App-Karte A3 in LERNAPPS.md.
   Übungsformen: frei · stelle · wieviele · dreher · nachbar · rechnen · analogie · ergaenzen · suche · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, AB = LA.Abacus;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const zw = n => LA.speech.zahlwort(n);

  const PALETTES = { 'rot-blau': { c: ['#d0312d', '#3f72af'], n: ['rot', 'blau'] }, 'rot-gelb': { c: ['#d0312d', '#f0c330'], n: ['rot', 'gelb'] }, 'blau-gelb': { c: ['#3f72af', '#f0c330'], n: ['blau', 'gelb'] } };
  const palette = key => PALETTES[key] || PALETTES['rot-blau'];
  const ze = n => ({ z: Math.floor(n / 10), e: n % 10 });
  const rev = n => (n % 10) * 10 + Math.floor(n / 10);
  const canon = n => AB.canonical(n, 10);
  const near = (a, s) => (Math.abs(a - s) === 1 ? 'Z±1' : Math.abs(a - s) === 10 ? 'Z±10' : undefined);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const gripsText = n => (n === 1 ? T('grips.1') : T('grips.n', { n }));
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const showPattern = text => { const el = LA.shell.patternEl; if (el && text) { el.textContent = text; el.hidden = false; } };
  /** Fehlertyp beim Ablesen/Einstellen einer Zahl n (Antwort a): Zahlendreher, Zehner wie Einer, falsche Seite, ±1, ±10 */
  function numberError(n, a) {
    const { z, e } = ze(n);
    if (n >= 12 && n <= 98 && e !== 0 && z !== e && a === rev(n)) return 'DREHER';
    if (z > 0 && (a === z + e || (e === 0 && a === z))) return 'ZEHNER_ALS_EINER';
    if (a === 100 - n && a !== n) return 'RICHTUNG';
    return near(a, n);
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx, o) {
    const s = ctx.settings, pal = palette(s.colors);
    const wrap = h('div', { class: 'a3-frame' + (o.interactive ? ' is-act' : '') });
    const zone = h('div', { class: 'a3-zone', 'aria-live': 'polite' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);              // Zusatzzeile bei der Aufgabe (Griffzähler, Blitz-Knopf, Z/E-Anzeige) – der Rahmen behält die volle Höhe
    const f = new AB(wrap, { rows: 10, direction: s.direction, colors: pal.c, colorNames: pal.n, interactive: !!o.interactive, swapLower: true, sweep: true, beadRem: 3 });
    if (o.state != null) f.setState({ rows: canon(o.state) });
    f.resetStats();
    ctx.onLeave(() => { f.destroy(); zone.remove(); });
    cur = { f, wrap, zone, stage };
    if (o.grips && s.showGrips) {
      const badge = h('span', { class: 'tag a3-grips', text: gripsText(0) });
      zone.append(badge);
      f.on('gesture', gs => { badge.textContent = gripsText(gs.stats.grips); });
    }
    return f;
  }
  const answerOf = f => { const v = f.getValue(); return { rows: v.rows, total: v.total, grips: f.stats.grips }; };
  /** Fertig-Knopf; nach einer falschen Antwort wird gezeigt, was eingestellt ist (mit Zahlendreher-Warnung). */
  function doneInput(entry, submit, task) {
    const api = LA.inputs.done(entry, submit, () => answerOf(cur.f), { markEl: cur.wrap, onLock: () => cur.f.setInteractive(false) });
    const mark = api.mark;
    api.mark = k => {
      mark(k);
      const old = cur.zone.querySelector('.a3-you'); if (old) old.remove();
      if (k !== 'again' || !task || task.solution == null) return;
      const v = cur.f.getValue(), full = v.rows.filter(x => x === 10).length, rest = v.total - 10 * full;
      cur.zone.append(h('span', { class: 'a3-you', text: T(v.total === rev(task.solution) && numberError(task.solution, v.total) === 'DREHER' ? 'st.you.dreher' : 'st.you', { z: full, e: rest }) }));
    };
    return api;
  }
  const flash = (f, ms, ctx, done) => LA.Cover.flash(f, ms, ctx.onLeave, m => { LA.app.lastFlash = m; if (done) done(); });
  const zeTag = n => h('span', { class: 'tag a3-ze', text: T('ze', Object.assign({ n }, ze(n))) });
  const obsFor = (ans, ideal, strict) => { const o = []; if (strict !== false && !AB.isReadable(ans.rows)) o.push('UEBERGANG_FEHLT'); if (ans.grips >= ideal + 3) o.push('GRIFF_EINZEL'); return o; };
  const A = n => ({ rows: canon(n), total: n, grips: AB.gripsSweep(n, 10) });        // Musterantwort
  let strict = true;                                         // Einstellung „Konvention prüfen“ (wird beim Darstellen gesetzt)

  /* =====================================================================================================
     2  Stelle ein (P1, AB I): Zahl, Zahlwort (vorgelesen) oder Z/E-Angabe einstellen; Griffwertung
     ===================================================================================================== */
  const stelle = {
    generate(level, lp, rng) {
      const n = level === 1 ? 10 * rng.int(1, 10) : (() => { let x; do { x = rng.int(11, 99); } while (x % 10 === 0 && rng.chance(0.8)); return x; })();
      const { z, e } = ze(n), u = rng.next();
      let variant = lp === 'F' ? (u < 0.6 ? 'zahl' : 'wort') : lp === 'Fuchs' ? (u < 0.4 ? 'wort' : 'ez') : (u < 0.4 ? 'zahl' : u < 0.7 ? 'wort' : 'ze');
      if (e === 0 && (variant === 'ze' || variant === 'ez')) variant = 'z';
      const vars = { n, z, e, wort: zw(n) };
      return {
        key: 'st' + n + variant[0] + variant.length, kind: variant, prompt: T('st.p.' + variant, vars), say: T('st.p.' + variant, vars), data: { n, z, e, variant, vars, wort: zw(n), ideal: AB.gripsSweep(n, 10) }, answerType: 'component', solution: n,
        hints: [hint(1, e ? 'st.h1' : 'st.h1.z', vars, { tens: true }), hint(2, e ? 'st.h2' : 'st.h2.z', vars, { show: true })],
        meta: { ab: 'I', competence: 'einstellen100' }
      };
    },
    check(task, ans) {
      const d = task.data;
      if (ans.total !== d.n) return res(false, numberError(d.n, ans.total));
      const obs = obsFor(ans, d.ideal, strict);
      const praise = obs.includes('UEBERGANG_FEHLT') ? T('st.ok.rod', d.vars) : ans.grips > d.ideal ? T('st.ok.more', d.vars) : T(d.ideal === 1 ? 'st.ok.1' : 'st.ok.2', d.vars);
      return { ok: true, obs, praise };
    },
    brief: ans => ans.total,
    solve: task => A(task.data.n),
    label: task => ({ zahl: 'Stelle ', wort: 'Zahlwort: ', ze: 'Z/E: ', ez: 'E/Z: ', z: 'Zehner: ' }[task.kind]) + task.data.n,
    render(stage, task, ctx) {
      strict = ctx.settings.strict;
      mount(stage, ctx, { interactive: true, grips: true });
      if (task.kind === 'wort') {                            // Zahlwort wird vorgelesen (Zahlendreher!)
        cur.zone.append(ctx.speech.button(task.data.wort));
        if (ctx.settings.zahlwort && ctx.lp !== 'F') ctx.speech.speak(task.say);
      }
    },
    input: (entry, task, submit) => doneInput(entry, submit, task),
    applyHint(hi, task) {
      const f = cur.f, a = hi.action || {};
      if (a.tens) f.setShowTens(true);
      if (a.show) { f.setInteractive(false); f.reset(); f.setShowTens(true); f.setState({ rows: canon(task.data.n) }, { animate: true }).then(() => f.svg.isConnected && f.highlight('tens', 'still')); cur.zone.append(zeTag(task.data.n)); }
    },
    example: (level, lp, rng) => stelle.generate(level, lp, rng),
    resultText: resultText('stelle')
  };

  /* =====================================================================================================
     3  Wie viele? / Blitzblick (P2/P3, AB I)
     ===================================================================================================== */
  const wieviele = {
    generate(level, lp, rng) {
      const n = level === 1 ? 10 * rng.int(1, 10) : rng.int(11, 99), { z, e } = ze(n), vars = { n, z, e };
      const isFlash = lp !== 'F' && rng.chance(lp === 'Fuchs' ? 0.7 : 0.4);
      return {
        key: 'wv' + n + (isFlash ? 'b' : ''), kind: isFlash ? 'blitz' : 'sicht', prompt: T(isFlash ? 'wv.p.flash' : 'wv.p'), data: { n, z, e, flash: isFlash, vars }, answerType: 'number', solution: n, maxLen: 3,
        hints: [isFlash ? hint(1, 'wv.h1.flash', vars, { flash: 2 }) : hint(1, 'wv.h1', vars, { tens: true, pattern: true }), hint(2, e ? 'wv.h2' : 'wv.h2.z', vars, { uncover: true, tens: true, ze: true })],
        meta: { ab: 'I', competence: 'ablesen100' }
      };
    },
    check(task, a) { a = Number(a); return a === task.data.n ? res(true) : res(false, numberError(task.data.n, a)); },
    solve: task => task.solution,
    label: task => task.data.n + (task.data.flash ? ' (Blitz)' : ''),
    praise: task => T(task.data.e ? 'wv.ok' : 'wv.ok.z', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, f = mount(stage, ctx, { state: d.n });
      if (d.flash && LA.profiles.settings.timedModes !== false) {
        f.cover(true, { instant: true });
        const start = h('button', { type: 'button', class: 'btn btn-primary', text: T('wv.start'), onclick: () => { start.disabled = true; flash(f, ctx.settings.flashMs, ctx); } });
        cur.zone.append(start);
      }
      if (ctx.lp === 'F') showPattern(T('wv.pattern'));
    },
    applyHint(hi, task, ctx) {
      const f = cur.f, a = hi.action || {};
      if (a.uncover) { if (f.cancelFlash) f.cancelFlash(); f.cover(false); }
      if (a.flash && f.covered) flash(f, a.flash * ctx.settings.flashMs, ctx);
      if (a.tens && !f.covered) { f.setShowTens(true); f.highlight('tens', a.uncover ? 'still' : 'pulse'); }
      if (a.ze) cur.zone.replaceChildren(zeTag(task.data.n));
      if (a.pattern) showPattern(T('wv.pattern'));
    },
    afterOk() { const f = cur.f; if (f.cancelFlash) f.cancelFlash(); f.cover(false); },
    example: (level, lp, rng) => wieviele.generate(level, 'F', rng),
    resultText: resultText('wieviele')
  };

  /* =====================================================================================================
     4  Zahlendreher-Falle (P2, AB II): zwei Rahmen, z. B. 46 und 64 – Zahlwort wird vorgelesen
     ===================================================================================================== */
  const dreher = {
    generate(level, lp, rng) {
      let n; do { n = rng.int(12, 98); } while (n % 10 === 0 || n % 11 === 0);
      const leftFirst = rng.chance(0.5), a = leftFirst ? n : rev(n), b = rev(a);
      const kind = rng.pick(lp === 'F' ? ['welcher', 'rechts'] : ['welcher', 'anders', 'rechts']);
      const A_ = ze(a), B_ = ze(b), vars = { a, b, za: A_.z, ea: A_.e, zb: B_.z, eb: B_.e };
      const base = { kind, data: { a, b, vars }, hints: [hint(1, 'dr.h1', vars, { label: 'z' }), hint(2, 'dr.h2', vars, { label: 'ze' })], meta: { ab: 'II', competence: 'ablesen100' } };
      if (kind === 'welcher') {
        const target = rng.chance(0.5) ? a : b, wort = zw(target);
        Object.assign(base.data, { target, wort });
        return Object.assign(base, { key: 'dw' + a + '-' + target, prompt: T('dr.p.welcher', { wort }), say: T('dr.p.welcher', { wort }), answerType: 'choice', solution: target === a ? 'L' : 'R',
          choices: [{ value: 'L', label: T('dr.left') }, { value: 'R', label: T('dr.right') }] });
      }
      if (kind === 'anders') {
        const order = rng.shuffle(['ok', 'swap', 'same']);
        return Object.assign(base, { key: 'da' + a + order.map(x => x[1]).join(''), prompt: T('dr.p.anders', vars), answerType: 'choice', solution: 'ok', choices: order.map(v => ({ value: v, label: T('dr.o.' + v, vars) })) });
      }
      return Object.assign(base, { key: 'dr' + a, prompt: T('dr.p.rechts', vars), answerType: 'number', solution: b, maxLen: 3 });
    },
    check(task, ans) {
      const d = task.data;
      if (task.kind === 'rechts') { const x = Number(ans); return x === d.b ? res(true) : res(false, x === d.a ? 'DREHER' : numberError(d.b, x)); }
      return ans === task.solution ? res(true) : res(false, ans === 'same' ? undefined : 'DREHER');
    },
    solve: task => task.solution,
    label: task => task.data.a + ' / ' + task.data.b + ' (' + task.kind + ')',
    praise: task => (task.kind === 'welcher' ? T('dr.ok.welcher', Object.assign({ wort: task.data.wort }, ze(task.data.target))) : T('dr.ok', task.data.vars)),
    render(stage, task, ctx) {
      const d = task.data, pal = palette(ctx.settings.colors), pair = h('div', { class: 'a3-pair' });
      const zone = h('div', { class: 'a3-zone', 'aria-live': 'polite' });
      LA.shell.promptEl.parentNode.append(zone);
      ctx.onLeave(() => zone.remove());
      const labels = [];
      for (const [n, side] of [[d.a, 'dr.left'], [d.b, 'dr.right']]) {
        const pic = h('div', { class: 'a3-pic', role: 'img', 'aria-label': T(side) }), cap = h('div', { class: 'a3-cap' });
        pic.innerHTML = AB.picture(canon(n), { colors: pal.c, direction: ctx.settings.direction, swapLower: true });
        pair.append(h('div', { class: 'a3-picbox' }, pic, cap)); labels.push([cap, n]);
      }
      stage.append(pair);
      cur = { zone, labels };
      if (task.kind === 'welcher') { zone.append(ctx.speech.button(d.wort)); if (ctx.settings.zahlwort && ctx.lp !== 'F') ctx.speech.speak(task.say); }
    },
    applyHint(hi) {
      const mode = (hi.action || {}).label;
      for (const [cap, n] of cur.labels) { const x = ze(n); cap.textContent = mode === 'z' ? x.z + ' Z' : T('ze', Object.assign({ n }, x)); }
    },
    example: (level, lp, rng) => dreher.generate(level, 'F', rng),
    resultText: resultText('dreher')
  };

  /* =====================================================================================================
     5  Nachbarzehner (P2, AB I): „Zwischen welchen Zehnerzahlen liegt 47?“
     ===================================================================================================== */
  const nachbar = {
    generate(level, lp, rng) {
      let n; do { n = rng.int(11, 99); } while (n % 10 === 0);
      const lo = n - n % 10, hi = lo + 10, vars = { n, lo, hi };
      return { key: 'nb' + n, prompt: T('nb.p', vars), data: { n, lo, hi, vars }, answerType: 'slots', solution: [[lo, hi]],
        hints: [hint(1, 'nb.h1', vars, { tens: true }), hint(2, 'nb.h2', vars, { tens: true, mark: true })], meta: { ab: 'I', competence: 'nachbarzehner' } };
    },
    check(task, rows) {
      const d = task.data, [lo, hi] = rows[0];
      if (lo === d.lo && hi === d.hi) return res(true);
      if (lo === d.lo / 10 && hi === d.hi / 10) return res(false, 'ZEHNER_ALS_EINER');
      if (lo === d.n - 1 && hi === d.n + 1) return res(false, 'Z±1');
      return res(false, Math.abs(lo - d.lo) === 10 || Math.abs(hi - d.hi) === 10 ? 'Z±10' : undefined);
    },
    brief: rows => rows[0].join('/'),
    solve: task => task.solution,
    label: task => 'Nachbarzehner von ' + task.data.n,
    praise: task => T('nb.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx, { state: task.data.n }); },
    input(entry, task, submit) { const tpl = [['_', '<', String(task.data.n), '<', '_']]; tpl.maxLen = 3; const api = LA.inputs.slots(entry, 1, submit, null, tpl), sol = api.solution; api.solution = t => sol(t.solution); return api; },
    applyHint(hi) { const f = cur.f, a = hi.action || {}; if (a.tens) { f.setShowTens(true); f.highlight('tens', a.mark ? 'still' : 'pulse'); } },
    example: (level, lp, rng) => nachbar.generate(level, lp, rng),
    resultText: resultText('nachbar')
  };

  /* =====================================================================================================
     6  Rechnen am Rahmen (P1 → P3, AB I): ZE ± E, ZE ± Z, ZE ± ZE, ohne/mit Übergang; erst Zehner, dann Einer
     ===================================================================================================== */
  function calcData(level, rng) {
    const crossing = level === 5 ? rng.chance(0.5) : level === 4;
    const type = crossing ? rng.pick(['E', 'ZE']) : rng.pick(['E', 'Z', 'ZE']), op = rng.chance(0.5) ? '+' : '−';
    let a, b;
    for (let i = 0; i < 500; i++) {
      a = rng.int(11, 99); const ea = a % 10;
      if (type === 'E') b = rng.int(1, 9); else if (type === 'Z') b = 10 * rng.int(1, 8); else b = rng.int(11, 79);
      if (type === 'ZE' && b % 10 === 0) continue;
      const eb = b % 10, s = op === '+' ? a + b : a - b;
      if (s < 0 || s > 100 || (op === '−' && s < 1)) continue;
      const cross = type === 'Z' ? false : op === '+' ? ea + eb > 10 : ea < eb;
      const exact = type !== 'Z' && op === '+' && ea + eb === 10;               // genau bis zum Zehner: zählt als ohne Übergang
      if (cross !== crossing) continue;
      if (crossing && ea === 0) continue;
      if (!crossing && type === 'E' && ea === 0 && op === '−') continue;
      void exact; break;
    }
    const s = op === '+' ? a + b : a - b, sg = op === '+' ? 1 : -1, bz = b - b % 10, be = b % 10, mid = a + sg * bz;
    const d = { a, b, op, s, type, cross: crossing, o: op === '+' ? 'plus' : 'minus' };
    // Teilschritte: erst die Zehner, dann die Einer; bei Übergang die Einer in zwei Schritten (bis zum Zehner, dann weiter)
    const steps = [];
    if (bz) steps.push([a, bz, mid]);
    if (be) {
      const em = mid % 10, toTen = op === '+' ? 10 - em : em;
      if (crossing && toTen > 0 && toTen < be) { const ten = mid + sg * toTen; steps.push([mid, toTen, ten], [ten, be - toTen, s]); d.d = toTen; d.rest = be - toTen; d.ten = ten; }
      else steps.push([mid, be, s]);
    }
    d.steps = steps; d.mid = mid; d.bz = bz; d.be = be;
    d.vars = { a, b, s, op, ea: a % 10, zb: bz / 10, bz, mid, d: d.d, rest: d.rest, ten: d.ten };
    d.ideal = (bz ? 1 : 0) + (be ? (steps.length - (bz ? 1 : 0)) : 0);      // ein Griff je Teilschritt (alle Zehner mit einem Zehner-Griff)
    return d;
  }
  const stepsText = (d, pre) => d.steps.map(st => st[0] + ' ' + d.op + ' ' + st[1] + ' = ' + st[2]).join(pre ? ', dann ' : '. ') + '.';
  const calcH1 = d => (d.type === 'Z' ? 're.h1.z' : d.type === 'ZE' ? 're.h1.ze' : d.cross ? 're.h1.ex.' + d.o : 're.h1.e');
  const calcWrong = (d, x) => (x === (d.op === '+' ? Math.abs(d.a - d.b) : d.a + d.b) ? 'MINUS_PLUS' : d.type === 'Z' && x === (d.op === '+' ? d.a + d.b / 10 : d.a - d.b / 10) ? 'ZEHNER_ALS_EINER' : (d.s >= 12 && d.s % 10 && d.s % 11 && x === rev(d.s)) ? 'DREHER' : near(x, d.s));
  /** Ein Teilschritt so, wie man ihn am Rahmen schiebt: ganze Stangen dazu/weg, Einer auf der angefangenen Stange. Liefert die neuen Stangen. */
  function pushStep(rows, op, y) {
    rows = rows.slice();
    const part = () => rows.findIndex(v => v > 0 && v < 10);
    if (y % 10 === 0 && y >= 10) {
      for (let k = y / 10; k > 0; k--) { const r = op === '+' ? rows.indexOf(0) : rows.lastIndexOf(10); if (r < 0) break; rows[r] = op === '+' ? 10 : 0; }
      return rows;
    }
    let p = part();
    if (op === '+') { if (p < 0) p = rows.indexOf(0); rows[p] += y; }
    else { if (p < 0) p = rows.lastIndexOf(10); rows[p] -= y; }
    return rows;
  }
  const finalRows = d => d.steps.reduce((rows, st) => pushStep(rows, d.op, st[1]), canon(d.a));
  const animSteps = (f, d) => { const seq = [{ pause: 300 }]; let prev = canon(d.a); for (const st of d.steps) { const to = pushStep(prev, d.op, st[1]); to.forEach((v, r) => { if (v !== prev[r]) seq.push({ row: r, to: v }); }); seq.push({ pause: 250 }); prev = to; } return f.animateSolution(seq); };

  const rechnen = {
    generate(level, lp, rng) {
      const d = calcData(level, rng), phase = level === 5 ? 4 : lp === 'Fuchs' ? 3 : 1;
      d.phase = phase;
      const t = {
        key: 're' + d.a + d.op + d.b, kind: d.o, prompt: T((phase === 4 ? 're.p4.' : phase === 3 ? 're.p3.' : 're.p.') + d.o, d.vars), data: d,
        answerType: phase === 1 ? 'component' : 'number', solution: d.s, maxLen: 3,
        hints: [phase === 1 ? hint(1, calcH1(d), d.vars, { tens: true }) : hint(1, 're.h1.az', d.vars, { uncover: true }),
          { stage: 2, text: (d.steps.length === 1 ? T('re.h2.one', d.vars) : stepsText(d)), action: { uncover: true, show: true } }],
        meta: { ab: 'I', competence: 'rechnen100' }
      };
      if (d.op === '+') t.swapKey = 're' + d.b + '+' + d.a;
      return t;
    },
    check(task, ans) {
      const d = task.data;
      if (d.phase !== 1) { const x = Number(ans); return x === d.s ? res(true) : res(false, calcWrong(d, x)); }
      if (ans.total !== d.s) return res(false, calcWrong(d, ans.total));
      const obs = obsFor(ans, d.ideal, strict);
      const praise = obs.includes('UEBERGANG_FEHLT') ? T('re.ok.rod', d.vars) : ans.grips > d.ideal + 1 ? T('re.ok.more', d.vars) : rechnen.praise(task);
      return { ok: true, obs, praise };
    },
    brief: ans => (typeof ans === 'object' ? ans.total : ans),
    solve: task => (task.data.phase === 1 ? { rows: finalRows(task.data), total: task.data.s, grips: task.data.ideal } : task.solution),
    label: task => task.data.a + ' ' + task.data.op + ' ' + task.data.b + (task.data.phase === 4 ? ' (im Kopf)' : task.data.phase === 3 ? ' (Augen zu)' : ''),
    praise: task => { const d = task.data; return d.steps.length === 1 ? T('re.ok.one', d.vars) : 'Richtig. ' + stepsText(d, true); },
    render(stage, task, ctx) {
      const d = task.data;
      strict = ctx.settings.strict;
      const f = mount(stage, ctx, { state: d.a, interactive: d.phase === 1, grips: d.phase === 1 });
      cur.zone.prepend(h('span', { class: 'a3-term', text: d.a + ' ' + d.op + ' ' + d.b + ' = ?' }));
      if (d.phase === 3) f.cover(true, { instant: true });
      if (d.phase === 4) cur.wrap.hidden = true;             // Phase 4: Material nur als Hilfe auf Abruf
    },
    input: (entry, task, submit) => doneInput(entry, submit, task),
    reveal(task, animate) { const f = cur.f; cur.wrap.hidden = false; if (f.cancelFlash) f.cancelFlash(); f.cover(false); if (animate && f.getValue().total !== task.data.s) { f.setInteractive(false); f.setState({ rows: canon(task.data.a) }); animSteps(f, task.data); } },
    applyHint(hi, task) {
      const f = cur.f, a = hi.action || {};
      if (a.uncover) rechnen.reveal(task, false);
      if (a.tens) { f.setShowTens(true); f.highlight('tens'); }
      if (a.show) rechnen.reveal(task, true);
    },
    afterOk(task) { if (task.data.phase !== 1) rechnen.reveal(task, true); },
    example: (level, lp, rng) => rechnen.generate(level, 'F', rng),
    resultText: resultText('rechnen')
  };

  /* =====================================================================================================
     7  Analogie-Leiter (P2, AB II): 3 + 4, 33 + 4, 53 + 4 … – „Was bleibt gleich?“
     ===================================================================================================== */
  const analogie = {
    generate(level, lp, rng) {
      const op = rng.chance(0.6) ? '+' : '−', kind = rng.chance(0.55) ? 'einer' : 'zehner', sg = op === '+' ? 1 : -1;
      let a, b;
      if (op === '+') { a = rng.int(1, 7); b = rng.int(1, 8 - a); } else { a = rng.int(3, 9); b = rng.int(1, a - 1); }
      const s1 = a + sg * b;
      let rows;
      if (kind === 'einer') { const ks = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 2).sort((x, y) => x - y); rows = [[a, b], [10 * ks[0] + a, b], [10 * ks[1] + a, b]]; }
      else { const c = rng.int(1, 9); rows = [[a, b], [10 * a, 10 * b], [10 * a + c, 10 * b]]; }
      const sol = rows.map(r => [r[0] + sg * r[1]]), vars = { a, b, s1, op, word: T(op === '+' ? 'an.plus' : 'an.minus') };
      return { key: 'an' + rows.map(r => r.join(op)).join(','), kind, prompt: T('an.p'), data: { rows, op, a, b, s1, vars, last: rows[2][0] }, answerType: 'slots', solution: sol,
        hints: [hint(1, 'an.h1', vars, { row: 0 }), hint(2, 'an.h2.' + kind, vars, {})], meta: { ab: 'II', competence: 'rechnen100' } };
    },
    check(task, ans) {
      const sol = task.solution, i = sol.findIndex((r, k) => r[0] !== ans[k][0]);
      if (i < 0) return res(true);
      const x = ans[i][0], s = sol[i][0], r = task.data.rows[i];
      return res(false, i > 0 && x === task.data.s1 ? 'ZEHNER_ALS_EINER' : x === (task.data.op === '+' ? Math.abs(r[0] - r[1]) : r[0] + r[1]) ? 'MINUS_PLUS' : near(x, s));
    },
    brief: ans => ans.map(r => r[0]).join('/'),
    solve: task => task.solution,
    label: task => task.data.rows.map(r => r[0] + ' ' + task.data.op + ' ' + r[1]).join(' · '),
    praise: task => T('an.ok.' + task.kind, task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx, { state: task.data.rows[0][0] }); },
    input(entry, task, submit) {
      const d = task.data, tpl = d.rows.map(r => [String(r[0]), d.op, String(r[1]), '=', '_']); tpl.maxLen = 3;
      const api = LA.inputs.slots(entry, 3, submit, null, tpl), sol = api.solution; api.solution = t => sol(t.solution); return api;
    },
    applyHint(hi, task) {
      const f = cur.f, d = task.data;
      if (hi.stage === 1) f.animateSolution([{ pause: 200 }].concat(canon(d.s1).map((to, row) => ({ row, to })).filter(s => s.to !== canon(d.rows[0][0])[s.row])));
      else { f.setState({ rows: canon(task.solution[2][0]) }, { animate: true }); f.setShowTens(true); }
    },
    example: (level, lp, rng) => analogie.generate(level, lp, rng),
    resultText: resultText('analogie')
  };

  /* =====================================================================================================
     8  Zur nächsten Zehnerzahl / bis 100 (P1/P3, AB I)
     ===================================================================================================== */
  const ergaenzen = {
    generate(level, lp, rng) {
      let n, Tg;
      if (level === 1) { n = 10 * rng.int(1, 9); Tg = 100; }
      else { do { n = rng.int(11, 99); } while (n % 10 === 0); Tg = rng.chance(0.6) ? n - n % 10 + 10 : 100; }
      const m = Tg - n, ten = n - n % 10 + 10, dd = ten - n, kind = n % 10 === 0 ? 'z' : Tg === 100 && ten !== 100 ? '100' : 'ten';
      const covered = lp === 'Fuchs' || (lp === 'S' && rng.chance(0.4)), vars = { n, m, T: Tg, ten, d: dd, rest: 100 - ten };
      return { key: 'er' + n + '-' + Tg, kind, prompt: T(covered ? 'er.p3.ten' : 'er.p.ten', vars), data: { n, m, target: Tg, kind, covered, vars }, answerType: 'number', solution: m, maxLen: 3,
        hints: [hint(1, 'er.h1.' + kind, vars, { uncover: true, tens: true }), hint(2, kind === '100' ? 'er.h2.100' : 'er.h2', vars, { uncover: true, fill: true })], meta: { ab: 'I', competence: 'nachbarzehner' } };
    },
    check(task, a) { a = Number(a); const s = task.solution; return a === s ? res(true) : res(false, (s >= 12 && s % 10 && s % 11 && a === rev(s)) ? 'DREHER' : near(a, s)); },
    solve: task => task.solution,
    label: task => task.data.n + ' → ' + task.data.target,
    praise: task => T('er.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, f = mount(stage, ctx, { state: d.n });
      if (d.covered) f.cover(true, { instant: true });
      if (ctx.lp === 'F') showPattern(T('er.pattern', d.vars));
    },
    applyHint(hi, task) {
      const f = cur.f, a = hi.action || {}, d = task.data;
      if (a.uncover) f.cover(false);
      if (a.tens) { f.setShowTens(true); f.highlight('ones'); }
      if (a.fill) f.setState({ rows: canon(d.target) }, { animate: true });
    },
    afterOk(task) { const f = cur.f; f.cover(false); f.setState({ rows: canon(task.data.target) }, { animate: true }); },
    example: (level, lp, rng) => ergaenzen.generate(level, 'F', rng),
    resultText: resultText('ergaenzen')
  };

  /* =====================================================================================================
     10  Gleiche Griffe (Fuchs, AB II/III)
     ===================================================================================================== */
  const FO = ['griffe', 'zwei', 'sina', 'anders', 'vgl'];
  const NAMES = ['Sina', 'Ben', 'Ali', 'Mia', 'Samet', 'Lina', 'Ida'];
  const gripChoices = () => [1, 2, 3].map(v => ({ value: v, label: T('fo.g' + v) }));
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), base = { kind, meta: { ab: kind === 'sina' || kind === 'zwei' ? 'III' : 'II', competence: 'forschen' } };
      if (kind === 'griffe') {
        const n = rng.chance(0.4) ? (rng.chance(0.5) ? rng.int(1, 9) : 10 * rng.int(1, 10)) : rng.int(11, 99), sol = AB.gripsSweep(n, 10), vars = Object.assign({ n }, ze(n));
        return Object.assign(base, { key: 'griffe' + n, prompt: T('fo.griffe.p', vars), data: { n, vars, start: 0 }, answerType: 'choice', solution: sol, choices: gripChoices(),
          hints: [hint(1, 'fo.griffe.h1', vars), hint(2, 'fo.griffe.h2.' + sol, vars, { show: n })] });
      }
      if (kind === 'zwei') {
        const pool = new Set();
        while (pool.size < 3) pool.add(10 * rng.int(1, 10));
        while (pool.size < 4) pool.add(rng.int(1, 9));
        while (pool.size < 8) { const x = rng.int(11, 99); if (x % 10) pool.add(x); }
        const nums = [...pool].sort((x, y) => x - y), sol = nums.filter(x => AB.gripsSweep(x, 10) === 2), vars = { list: sol.join(', ') };
        return Object.assign(base, { key: 'zwei' + nums.join('-'), prompt: T('fo.zwei.p'), data: { nums, vars, start: 0 }, answerType: 'multi', solution: sol, hints: [hint(1, 'fo.zwei.h1', vars), hint(2, 'fo.zwei.h2', vars)] });
      }
      if (kind === 'sina') {
        let x; do { x = rng.int(23, 99); } while (x % 10 === 0);
        const vars = { name: rng.pick(NAMES), k: rng.int(2, 4), x, gx: x }, order = rng.shuffle(['a', 'b', 'c']);
        return Object.assign(base, { key: 'sina' + vars.name + vars.k + x + order.join(''), prompt: T('fo.sina.p', vars), data: { n: x, vars, start: 0 }, answerType: 'choice', solution: 'a',
          choices: order.map(v => ({ value: v, label: T('fo.sina.' + v, vars) })), hints: [hint(1, 'fo.sina.h1', vars), hint(2, 'fo.sina.h2', vars, { show: x })] });
      }
      if (kind === 'anders') {
        let n; do { n = rng.int(21, 89); } while (n % 10 < 2 || n % 10 > 8);
        const vars = Object.assign({ n, z1: ze(n).z - 1 }, ze(n));
        return Object.assign(base, { key: 'anders' + n, prompt: T('fo.anders.p', vars), data: { n, vars, start: 0 }, answerType: 'component', solution: n,
          hints: [hint(1, 'fo.anders.h1', vars), hint(2, 'fo.anders.h2', vars, { rows: canon(n - 10).map((v, r) => (r === ze(n).z - 1 ? 9 : r === ze(n).z ? ze(n).e + 1 : v)) })] });
      }
      let b; do { b = rng.int(11, 99); } while (b % 10 === 0);
      let a; do { a = 10 * rng.int(1, 10); } while (Math.abs(a - b) < 3);
      const vars = { a, b, zb: ze(b).z, eb: ze(b).e }, order = rng.shuffle(['a', 'b', 'c']);
      return Object.assign(base, { key: 'vgl' + a + '-' + b + order.join(''), prompt: T('fo.vgl.p', vars), data: { a, b, n: b, vars, start: 0 }, answerType: 'choice', solution: 'a',
        choices: order.map(v => ({ value: v, label: T('fo.vgl.' + v, vars) })), hints: [hint(1, 'fo.vgl.h1', vars), hint(2, 'fo.vgl.h2', vars, { show: b })] });
    },
    check(task, ans) {
      const k = task.kind, d = task.data;
      if (k === 'zwei') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]));
      if (k === 'anders') return ans.total === d.n && ans.rows.filter(v => v === 10).length !== d.vars.z ? res(true) : res(false, ans.total === d.n ? undefined : numberError(d.n, ans.total));
      return res(ans === task.solution);
    },
    brief(ans, task) { return task.kind === 'anders' ? ans.rows.filter(Boolean).join('+') : Array.isArray(ans) ? ans.join(',') : ans; },
    solve(task) { const d = task.data; if (task.kind !== 'anders') return task.solution; const rows = task.hints[1].action.rows; return { rows, total: AB.total(rows), grips: 3 }; },
    label: task => ({ griffe: 'Griffe für ', zwei: 'Genau 2 Griffe: ', sina: 'Begründe (höchstens Griffe): ', anders: 'Anders einstellen: ', vgl: 'Griffe vergleichen: ' }[task.kind]) + (task.kind === 'zwei' ? task.data.nums.join(', ') : task.kind === 'vgl' ? task.data.a + ' / ' + task.data.b : task.data.n),
    praise(task) { const k = task.kind, v = task.data.vars; return k === 'griffe' ? T('fo.griffe.ok.' + task.solution) : T('fo.' + k + '.ok', v); },
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { strict = ctx.settings.strict; mount(stage, ctx, { state: task.data.start, interactive: true, grips: true }); },
    input(entry, task, submit) {
      if (task.kind === 'zwei') { const api = LA.inputs.multi(entry, task.data.nums, submit), sol = api.solution; api.solution = t => sol(t.solution); return api; }
      return doneInput(entry, submit, null);
    },
    applyHint(hi) { const f = cur.f, a = hi.action || {}; if (a.show != null) { f.setInteractive(false); f.reset(); f.setState({ rows: canon(a.show) }, { animate: true }); } if (a.rows) { f.setInteractive(false); f.reset(); f.setState({ rows: a.rows }, { animate: true }); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     1  Freies Schieben (auch Werkzeugmodus): Z/E-Anzeige, Zahlwort, Stangen beschriften, Griffe, Tuch, Blitz
     ===================================================================================================== */
  function tool(box, ctx) {
    const s = ctx.settings, pal = palette(s.colors), rows = s.raum === '20' ? 2 : 10;
    box.classList.add('a3-free');
    let showNumber = true, showWord = false, showGrips = !!s.showGrips, tens = false, hinted = false;
    const holder = h('div', { class: 'a3-frame is-free' }), side = h('div', { class: 'a3-side' });
    const line = h('div', { class: 'a3-live', 'aria-live': 'polite' }), word = h('div', { class: 'a3-word' }), grips = h('span', { class: 'tag a3-grips' }), bar = h('div', { class: 'a3-tools', role: 'toolbar' });
    const f = new AB(holder, { rows, direction: s.direction, colors: pal.c, colorNames: pal.n, interactive: true, swapLower: rows === 10, sweep: rows === 10, beadRem: 3 });
    const draw = () => {
      const v = f.getValue(), full = v.rows.filter(x => x === 10).length;
      line.textContent = showNumber ? (AB.isCanonical(v.rows) && rows === 10 ? T('ze', { z: full, e: v.total - 10 * full, n: v.total }) : String(v.total)) : '';
      word.replaceChildren();
      if (showWord) word.append(h('span', { text: zw(v.total) }), ctx.speech.button(() => zw(f.getValue().total)));
      grips.textContent = gripsText(f.stats.grips); grips.hidden = !showGrips;
      if (!hinted && rows === 10 && f.stats.grips >= 4 && f.stats.log.slice(-4).every(e => e.to === 10 && e.from === 0) && new Set(f.stats.log.slice(-4).map(e => e.grip)).size === 4) { hinted = true; LA.shell.toast(T('free.sweep')); }
    };
    const toggle = (label, get, set) => { const b = h('button', { type: 'button', class: 'btn', 'aria-pressed': String(get()), text: label, onclick: () => { set(!get()); b.setAttribute('aria-pressed', String(get())); b.classList.toggle('is-sel', get()); draw(); } }); b.classList.toggle('is-sel', get()); return b; };
    f.on('change', draw);
    const coverBtn = toggle(T('tb.cover'), () => f.covered, v => { if (f.cancelFlash) f.cancelFlash(); f.cover(v); });
    bar.append(h('button', { type: 'button', class: 'btn', text: T('tb.reset'), onclick: () => f.reset() }),
      toggle(T('tb.number'), () => showNumber, v => { showNumber = v; }), toggle(T('tb.word'), () => showWord, v => { showWord = v; if (v && s.zahlwort) ctx.speech.speak(zw(f.getValue().total)); }),
      toggle(T('tb.tens'), () => tens, v => { tens = v; f.setShowTens(v); }), toggle(T('tb.grips'), () => showGrips, v => { showGrips = v; }), coverBtn,
      h('button', { type: 'button', class: 'btn', text: T('tb.flash'), onclick: () => flash(f, s.flashMs, ctx, () => { coverBtn.setAttribute('aria-pressed', 'true'); coverBtn.classList.add('is-sel'); }) }));
    side.append(line, word, grips, bar);
    box.append(holder, side);
    ctx.onLeave(() => f.destroy());
    draw();
    LA.app.freeFrame = f;
  }

  /* =====================================================================================================
     9  Zahlensuche (Partnerspiel, auch allein gegen die App): Raten mit „größer/kleiner“ (Intervallhalbierung)
     ===================================================================================================== */
  function suche(box, ctx) {
    const s = ctx.settings, pal = palette(s.colors);
    box.classList.add('a3-free', 'a3-search');
    const holder = h('div', { class: 'a3-frame is-free' }), side = h('div', { class: 'a3-side' });
    const say = h('p', { class: 'prompt su-say', 'aria-live': 'polite' }), list = h('div', { class: 'su-list', 'aria-live': 'polite' }), ctrl = h('div', { class: 'su-ctrl' }), pad = h('div', { class: 'su-pad' });
    side.append(say, ctrl, list, pad);
    box.append(holder, side);
    const f = new AB(holder, { rows: 10, direction: s.direction, colors: pal.c, colorNames: pal.n, interactive: true, swapLower: true, sweep: true, beadRem: 3 });
    ctx.onLeave(() => { f.destroy(); if (LA.shell.numpad) { LA.shell.numpad.destroy(); LA.shell.numpad = null; } });
    LA.shell.currentText = () => say.textContent;
    let setter = 1, np = null, tries = 0;
    const phaseSet = () => {
      tries = 0;
      if (np) { np.destroy(); np = LA.shell.numpad = null; }
      pad.replaceChildren(); list.replaceChildren();
      f.cover(false); f.reset(); f.setInteractive(true);
      say.textContent = T('su.set', { p: setter, q: 3 - setter });
      ctrl.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary', text: T('su.hide'), onclick: () => phaseGuess(false) }),
        h('button', { type: 'button', class: 'btn', text: T('su.app'), onclick: () => { f.setState({ rows: canon(LA.rng.fair.int(1, 100)) }); phaseGuess(true); } }));
      LA.app.search = { phase: 'set' };
    };
    const phaseGuess = byApp => {
      const n = f.getValue().total;
      f.setInteractive(false); f.cover(true, { instant: byApp });
      say.textContent = byApp ? T('su.guess.app') : T('su.guess', { q: 3 - setter });
      ctrl.replaceChildren();
      np = LA.shell.numpad = new LA.Numpad(pad, { maxLen: 3, onOk: guess => {
        tries++;
        if (guess === n) {
          f.cover(false); np.mark('ok'); LA.feedback.tone();
          say.textContent = T(tries === 1 ? 'su.found.1' : 'su.found', { n, k: tries });
          np.confirm(T('su.again'), () => { if (!byApp) setter = 3 - setter; phaseSet(); });
          LA.app.search = { phase: 'done', n, tries };
          return;
        }
        list.prepend(h('span', { class: 'tag su-a', text: T(n > guess ? 'su.bigger' : 'su.smaller', { g: guess }) }));
        np.stale = true;
        LA.app.search = { phase: 'guess', n, tries };
      } });
      LA.app.search = { phase: 'guess', n, tries };
    };
    phaseSet();
  }

  LA.app = {
    PALETTES, calcData, numberError, ze, rev, canon, pushStep, finalRows,          // für Tests
    tool,
    modes: { frei: { free: tool }, stelle, wieviele, dreher, nachbar, rechnen, analogie, ergaenzen, suche: { free: suche }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
