/* E2 Lernuhr und Zeitspannen – App-Karte E2 in LERNAPPS.md. Zeiten sind Minuten seit Mitternacht (0…1439).
   Übungsformen: stellen · lesen · zuordnen · vornach · spaeter · spanne · fahrplan · tag · memory (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, CK = LA.Clock;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const mod = (a, n) => ((a % n) + n) % n;

  /* ---------- Einstellungen ---------- */
  let forced = {};
  const setting = (k, def) => { if (k in forced) return forced[k]; try { const a = LA.profiles.settings.app; return a && a[k] != null ? a[k] : def; } catch (e) { return def; } };
  const style = () => (setting('sprechweise', 'nach') === 'ost' ? 'ost' : 'nach');

  /* ---------- Zeiten ---------- */
  const STEP = { 1: 60, 2: 30, 3: 15, 4: 5, 5: 1, 6: 5, 7: 5, 8: 5 };
  /** Uhrzeit einer Stufe: tagsüber 1:00 bis 12:59 (Stufe 6: 13:00 bis 23:55), nie ungültig */
  function timeOf(level, lp, rng) {
    const st = STEP[level], hr = level === 6 ? rng.int(13, 23) : rng.int(1, 12);
    let m;
    if (level === 1) m = 0;
    else if (level === 2) m = lp === 'F' ? 30 : rng.pick([0, 30, 30]);
    else if (level === 3) m = rng.pick(lp === 'F' ? [15, 45, 30] : [15, 45, 15, 45, 30, 0]);
    else do m = st * rng.int(0, 60 / st - 1); while (m % 15 === 0 && rng.chance(0.7));
    return hr * 60 + m;
  }
  /** Uhrzeit, bei der die Zeiger vertauscht gelesen werden (kurzer Zeiger als Minuten, langer als Stunde) */
  const swapped = t => { const { h: hh, m } = CK.hm(t); return mod(Math.round(m / 5), 12) * 60 + mod(hh, 12) * 5; };
  const h12 = t => { const x = CK.hm(t).h % 12; return x === 0 ? 12 : x; };
  /** Stunde gelesen wie auf der Analoguhr: 12 und 0 sind gleich */
  const sameHour = (a, b) => mod(a, 12) === mod(b, 12);

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'e2-mat' }), zone = h('div', { class: 'e2-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); zone.remove(); });
    return cur;
  }
  function clock(opts, host) { const f = new CK(host || cur.wrap, opts); cur.parts.push(f); if (!host) cur.f = f; return f; }
  function slotInput(entry, tpl, submit, maxLen) {
    tpl.maxLen = maxLen;
    const api = LA.inputs.slots(entry, tpl.length, submit, null, tpl), box = entry.querySelector('.slots');
    if (box) cur.wrap.append(box);
    const sol = api.solution; api.solution = t => sol(t.solution);
    return api;
  }

  /* =====================================================================================================
     1  Uhr stellen (P1, AB I)
     ===================================================================================================== */
  const stellen = {
    generate(level, lp, rng) {
      const t = timeOf(level, lp, rng), m = t % 60, word = level <= 3 && m % 15 === 0 && (level === 1 ? false : rng.chance(lp === 'F' ? 0.3 : 0.6));
      const v = { time: CK.fmt(t), say: CK.say(t, style()) };
      return { key: 'st' + t + (word ? 'w' : ''), prompt: T(word ? 'st.p.wort' : 'st.p', v), data: { t, level, word, vars: v }, answerType: 'component', solution: t,
        hints: [hint(1, m === 30 ? 'st.h1.halb' : 'st.h1', v, {}), hint(2, 'st.h2', v, { show: true })], meta: { ab: 'I', competence: 'uhr' } };
    },
    check(task, ans) {
      const t = task.data.t, a = ans.time;
      if (CK.sameFace(a, t)) return res(true);
      if (t % 60 === 30 && CK.sameFace(a, t + 60)) return res(false, 'HALB_FALSCH');
      if (t % 60 !== 0 && CK.sameFace(a, swapped(t))) return res(false, 'ZEIGER_VERTAUSCHT');
      return res(false, t % 60 !== 0 && a % 60 === t % 60 && Math.abs(mod(a, 720) - mod(t, 720)) === 60 ? 'STUNDE_NICHT_MITGEFUEHRT' : undefined);
    },
    brief: ans => CK.fmt(mod(ans.time, 720) === 0 ? 720 : mod(ans.time, 720)),
    solve: task => ({ time: task.data.t }),
    label: task => 'Uhr stellen: ' + (task.data.word ? task.data.vars.say : task.data.vars.time),
    praise: task => T(task.data.word ? 'st.ok.wort' : 'st.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); clock({ time: 720, step: STEP[d.level], minutes: d.level >= 4 }); },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => ({ time: cur.f.getValue().time }), { markEl: cur.wrap, onLock: () => cur.f.setInteractive(false) }),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.f.setInteractive(false); cur.f.animateSolution([{ to: task.data.t }]); } },
    resultText: resultText('stellen')
  };

  /* =====================================================================================================
     2  Uhr lesen (P2, AB I) – Stufe 6 mit den Stunden 13 bis 24
     ===================================================================================================== */
  const lesen = {
    generate(level, lp, rng) {
      const t = timeOf(level, lp, rng), { h: hh, m } = CK.hm(t), v = { time: CK.fmt(t), tag: T(hh >= 18 ? 'tag.eve' : 'tag.pm') };
      const base = { key: 'le' + t, data: { t, level, vars: v }, hints: [hint(1, level === 6 ? 'le.h1.24' : 'le.h1', v, {}), hint(2, 'le.h2', v, {})], meta: { ab: 'I', competence: 'uhr' } };
      if (level === 1) return Object.assign(base, { prompt: T('le.p.stunde'), answerType: 'number', solution: h12(t), maxLen: 2 });
      return Object.assign(base, { prompt: T(level === 6 ? 'le.p.24' : 'le.p', v), answerType: 'component', solution: [[level === 6 ? hh : h12(t), m]] });
    },
    check(task, ans) {
      const d = task.data, { h: hh, m } = CK.hm(d.t);
      if (d.level === 1) { const a = Number(ans); return sameHour(a, hh) && a >= 0 && a <= 23 ? res(true) : res(false); }      // 3 Uhr oder 15 Uhr: beides passt zur Zeigerstellung
      const [ah, am] = (ans || [])[0] || [];
      if (am === m && (d.level === 6 ? ah === hh : sameHour(ah, hh) && ah >= 0 && ah <= 23)) return res(true);
      const sw = CK.hm(swapped(d.t));
      if (m !== 0 && !CK.sameFace(swapped(d.t), d.t) && ah >= 0 && ah <= 23 && am === sw.m && sameHour(ah, sw.h)) return res(false, 'ZEIGER_VERTAUSCHT');
      if (m === 30 && am === 30 && ah >= 0 && ah <= 23 && sameHour(ah, hh + 1)) return res(false, 'HALB_FALSCH');
      return res(false);
    },
    brief: (ans, task) => (task.data.level === 1 ? ans + ' Uhr' : (((ans || [])[0] || []).join(':')) + ' Uhr'),
    solve: task => task.solution,
    label: task => 'Uhr lesen: ' + task.data.vars.time,
    praise: task => T('le.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); clock({ time: d.t, interactive: false, minutes: d.level >= 4 && d.level <= 5, ring24: d.level === 6, daynight: d.level === 6 }); },
    input: (entry, task, submit) => slotInput(entry, [['_', ':', '_', 'Uhr']], submit, 2),
    resultText: resultText('lesen')
  };

  /* =====================================================================================================
     3  Welche Uhr passt? (P2, AB I): analog ↔ digital – mit Uhren, wie Kinder sie falsch stellen
     ===================================================================================================== */
  const zuordnen = {
    generate(level, lp, rng) {
      let t; do t = timeOf(level, lp, rng); while (t % 60 === 0 || CK.sameFace(swapped(t), t));
      const { h: hh, m } = CK.hm(t), a = CK.angles(t), order = rng.shuffle(['a', 'b', 'c']);
      // a richtig · b Stundenzeiger steht genau auf der Stunde (nicht mitgeführt) · c Zeiger vertauscht
      const faces = { a: { time: t }, b: { raw: { hour: mod(hh, 12) * 30, minute: a.minute } }, c: { time: swapped(t) } };
      const v = { time: CK.fmt(t), mnum: m / 5 === 0 ? 12 : m % 5 === 0 ? String(m / 5) : m + ' Minuten', where: T('wo.zw', { h: h12(t), h2: h12(t + 60) }) };
      return { key: 'zu' + t + order.join(''), prompt: T('zu.p', v), data: { t, order, faces, level, vars: v }, answerType: 'component', solution: 'a',
        hints: [hint(1, 'zu.h1', v, {}), hint(2, 'zu.h2', v, { show: true })], meta: { ab: 'I', competence: 'uhr' } };
    },
    check: (task, ans) => (ans === 'a' ? res(true) : res(false, ans === 'b' ? 'STUNDE_NICHT_MITGEFUEHRT' : ans === 'c' ? 'ZEIGER_VERTAUSCHT' : undefined)),
    brief: (ans, task) => (ans == null ? 'nichts gewählt' : 'Uhr ' + (task.data.order.indexOf(ans) + 1) + ({ a: ' (richtig)', b: ' (Stundenzeiger nicht mitgeführt)', c: ' (Zeiger vertauscht)' }[ans] || '')),
    solve: task => task.solution,
    label: task => 'Passende Uhr zu ' + task.data.vars.time,
    praise: task => T('zu.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.pick = null;
      const cards = d.order.map((o, i) => { const b = h('button', { type: 'button', class: 'btn e2-face', 'aria-label': T('zu.card', { i: i + 1 }), 'aria-pressed': 'false', onclick: () => { if (cur.locked) return; cur.pick = o; cards.forEach((c, k) => { c.classList.toggle('is-sel', k === i); c.setAttribute('aria-pressed', String(k === i)); }); } }); clock(Object.assign({ small: true, interactive: false, buttons: false }, d.faces[o]), b); return b; });
      cur.cards = cards;
      cur.wrap.append(h('div', { class: 'e2-term', text: d.vars.time }), h('div', { class: 'e2-faces', role: 'group' }, cards));
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => cur.pick, { markEl: cur.wrap, onLock: () => { cur.locked = true; } }),
    applyHint(hi, task) { if ((hi.action || {}).show) { const i = task.data.order.indexOf('a'); cur.pick = 'a'; cur.locked = true; cur.cards.forEach((c, k) => c.classList.toggle('is-sel', k === i)); } },
    resultText: resultText('zuordnen')
  };

  /* =====================================================================================================
     4  Vormittag oder Nachmittag? (P4, AB I): 14 Uhr = 2 Uhr nachmittags
     ===================================================================================================== */
  const vornach = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || (rng.chance(0.5) ? 'zu12' : 'zu24'), hh = rng.int(13, 23), v = { h: hh, h12: hh - 12 };
      return { key: 'vn' + kind + hh, kind, prompt: T('vn.p.' + kind, v), data: { h: hh, vars: v }, answerType: 'number', solution: kind === 'zu12' ? hh - 12 : hh, maxLen: 2,
        hints: [hint(1, 'vn.h1.' + kind, v, {}), hint(2, 'vn.h2', v, {})], meta: { ab: 'I', competence: 'tag' } };
    },
    check: (task, ans) => res(Number(ans) === task.solution),
    solve: task => task.solution,
    label: task => (task.kind === 'zu12' ? task.data.h + ' Uhr → 12-Stunden-Uhr' : task.data.h - 12 + ' Uhr nachmittags → 24 Stunden'),
    praise: task => T('vn.ok', task.data.vars),
    variant: (task, rng, lp) => vornach.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { mount(stage, ctx); clock({ time: task.data.h * 60, interactive: false, ring24: true, daynight: true }); },
    resultText: resultText('vornach')
  };

  /* =====================================================================================================
     5  Später und früher (P1 → P3, AB I/II)
     ===================================================================================================== */
  const spaeter = {
    generate(level, lp, rng) {
      const back = lp === 'Fuchs' && rng.chance(0.4), kind = back ? 'frueher' : 'spaeter', st = STEP[level];
      let t, dd, goal;
      do { t = level === 3 ? 60 * rng.int(1, 12) + rng.pick([0, 15, 30, 45]) : timeOf(level, lp, rng); dd = level === 3 ? rng.pick([15, 30, 45]) : level === 4 ? 5 * rng.int(1, 11) : rng.int(2, 55); goal = t + (back ? -dd : dd); } while (goal < 60 || goal >= 780 || (lp === 'F' && Math.floor(goal / 60) !== Math.floor(t / 60)) || goal % st !== 0);
      const m = t % 60, cross = Math.floor(goal / 60) !== Math.floor(t / 60), a = back ? m : 60 - m, v = { time: CK.fmt(t), d: dd, goal: CK.fmt(goal), a, b: dd - a };
      return { key: 'sp' + kind[0] + t + ':' + dd, kind, prompt: T('sp.p.' + kind, v), data: { t, dd, goal, level, vars: v }, answerType: 'component', solution: [[h12(goal), goal % 60]],
        hints: [hint(1, cross && a > 0 && dd - a > 0 ? 'sp.h1.' + kind : 'sp.h1.kurz', v, {}), hint(2, 'sp.h2', v, { show: true })], meta: { ab: cross ? 'II' : 'I', competence: 'spanne' } };
    },
    check(task, ans) {
      const d = task.data, { h: gh, m: gm } = CK.hm(d.goal), [ah, am] = (ans || [])[0] || [], sh = CK.hm(d.t).h, sm = d.t % 60;
      if (am === gm && sameHour(ah, gh) && ah >= 0 && ah <= 23) return res(true);
      // 100 Minuten pro Stunde: Minuten nicht umgerechnet oder über 100 gebündelt
      if (task.kind === 'spaeter' && sm + d.dd >= 60 && ((sameHour(ah, sh) && am === sm + d.dd) || (sameHour(ah, sh + 1) && am === sm + d.dd - 100))) return res(false, 'ZEITSPANNE_100');
      if (task.kind === 'frueher' && sm - d.dd < 0 && sameHour(ah, sh - 1) && am === 100 + sm - d.dd) return res(false, 'ZEITSPANNE_100');
      return res(false);
    },
    brief: ans => (((ans || [])[0] || []).join(':')) + ' Uhr',
    solve: task => task.solution,
    label: task => task.data.vars.time + (task.kind === 'spaeter' ? ' + ' : ' − ') + task.data.dd + ' min',
    praise: task => T(task.kind === 'spaeter' ? 'sp.ok' : 'sp.ok.frueher', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); clock({ time: d.t, interactive: false, minutes: true, digital: true }); },
    input: (entry, task, submit) => slotInput(entry, [['_', ':', '_', 'Uhr']], submit, 2),
    applyHint(hi, task) { if ((hi.action || {}).show) cur.f.animateSolution([{ to: task.data.goal, ms: 60 }]); },
    afterOk(task) { cur.f.animateSolution([{ to: task.data.goal, ms: 40 }]); },
    resultText: resultText('spaeter')
  };

  /* =====================================================================================================
     6  Zeitspannen am Zeitstrahl (P2, AB II) · Stufe 8: Minuten und Sekunden
     ===================================================================================================== */
  /** Schritte am Zeitstrahl: bis zur vollen Stunde, ganze Stunden, Rest – als [von, bis] */
  function legs(a, b) {
    const up = Math.ceil(a / 60) * 60, down = Math.floor(b / 60) * 60, out = [];
    if (up > down) return [[a, b]];                        // keine volle Stunde dazwischen
    if (up > a) out.push([a, up]);
    if (down > up) out.push([up, down]);
    if (b > down) out.push([down, b]);
    return out;
  }
  const spanne = {
    generate(level, lp, rng, forceKind) {
      const meta = { ab: 'II', competence: 'spanne' };
      if (level === 8) {
        const kind = forceKind || (rng.chance(0.5) ? 'zu' : 'von'), m = rng.int(1, lp === 'F' ? 3 : 9), s = lp === 'F' ? 10 * rng.int(1, 5) : rng.int(1, 59), t = m * 60 + s, v = { m, s, t, ms: m * 60 };
        if (kind === 'zu') return { key: 'zs' + t, kind, prompt: T('za.s.zu.p', v), data: { m, s, t, sec: true, vars: v }, answerType: 'number', solution: t, maxLen: 3, hints: [hint(1, 'za.s.zu.h1', v, {}), hint(2, 'za.s.zu.h2', v, {})], meta };
        return { key: 'zv' + t, kind, prompt: T('za.s.von.p', v), data: { m, s, t, sec: true, vars: v }, answerType: 'component', solution: [[m, s]], hints: [hint(1, 'za.s.von.h1', v, {}), hint(2, 'za.s.von.h2', v, {})], meta };
      }
      const st = lp === 'Fuchs' ? 1 : 5;
      let a, b;
      do { a = 60 * rng.int(6, 18) + st * rng.int(1, 60 / st - 1); b = a + st * rng.int(Math.ceil(25 / st), Math.floor((lp === 'F' ? 90 : 200) / st)); } while (Math.floor(a / 60) === Math.floor(b / 60) || b % 60 === 0 && lp !== 'F' || b >= 1320);
      const dur = b - a, ls = legs(a, b), v = { a: CK.fmt(a), b: CK.fmt(b), span: CK.span(dur), steps: ls.map(x => CK.fmt(x[0]).replace(' Uhr', '') + ' → ' + CK.fmt(x[1]).replace(' Uhr', '') + ': ' + CK.span(x[1] - x[0])).join(', ') };
      return { key: 'za' + a + ':' + b, kind: 'spanne', prompt: T('za.p', v), data: { a, b, dur, legs: ls, vars: v }, answerType: 'component', solution: [[Math.floor(dur / 60), dur % 60]],
        hints: [hint(1, 'za.h1', v, { legs: true }), hint(2, 'za.h2', v, { show: true })], meta };
    },
    check(task, ans) {
      const d = task.data;
      if (d.sec) {
        if (task.kind === 'zu') { const x = Number(ans); return x === d.t ? res(true) : res(false, x === d.m * 100 + d.s ? 'ZEITSPANNE_100' : undefined); }
        const [m, s] = (ans || [])[0] || []; return m === d.m && s === d.s ? res(true) : res(false, m === Math.floor(d.t / 100) && s === d.t % 100 ? 'ZEITSPANNE_100' : undefined);
      }
      const [hh, m] = (ans || [])[0] || [];
      if (Number.isInteger(hh) && Number.isInteger(m) && hh * 60 + m === d.dur && m < 60) return res(true);
      // wie Kommazahlen gerechnet: 11:15 − 9:40 → 1115 − 940 = 175 → „1 h 75 min“
      const x = Math.floor(d.b / 60) * 100 + d.b % 60 - (Math.floor(d.a / 60) * 100 + d.a % 60);
      return res(false, (hh === Math.floor(x / 100) && m === x % 100) || (hh * 60 + m === d.dur && m >= 60) ? 'ZEITSPANNE_100' : undefined);
    },
    brief: (ans, task) => (task.data.sec ? (task.kind === 'zu' ? ans + ' s' : ((ans || [])[0] || []).join(' min ') + ' s') : ((ans || [])[0] || []).join(' h ') + ' min'),
    solve: task => task.solution,
    label: task => (task.data.sec ? (task.kind === 'zu' ? task.data.m + ' min ' + task.data.s + ' s in Sekunden' : task.data.t + ' s in Minuten und Sekunden') : 'Zeitspanne ' + task.data.vars.a + ' bis ' + task.data.vars.b),
    praise: task => T(task.data.sec ? 'za.s.' + task.kind + '.ok' : 'za.ok', task.data.vars),
    variant: (task, rng, lp) => spanne.generate(task.level, lp, rng, task.kind === 'spanne' ? null : task.kind),
    /** Zeitstrahl mit Bögen (wie am Rechenstrich) */
    line(task, mode) {
      const d = task.data, tot = d.b - d.a, pos = t => (100 * (t - d.a) / tot).toFixed(2) + '%';
      const pts = mode ? [...new Set(d.legs.flat())] : [d.a, d.b];
      return h('div', { class: 'e2-line', role: 'img', 'aria-label': 'Zeitstrahl von ' + d.vars.a + ' bis ' + d.vars.b },
        h('div', { class: 'e2-axis' }), pts.map(t => h('div', { class: 'e2-tick', style: 'left:' + pos(t) }, h('span', { text: CK.fmt(t).replace(' Uhr', '') }))),
        mode ? d.legs.map(l => h('div', { class: 'e2-arc', style: 'left:' + pos(l[0]) + ';width:' + (100 * (l[1] - l[0]) / tot).toFixed(2) + '%' }, h('span', { text: mode === 2 ? CK.span(l[1] - l[0]) : '?' }))) : null);
    },
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      if (d.sec) { cur.wrap.append(h('div', { class: 'e2-term', text: task.kind === 'zu' ? d.m + ' min ' + d.s + ' s' : d.t + ' s' })); return; }
      cur.lineHost = h('div', { class: 'e2-linehost' }, spanne.line(task, 0));
      cur.wrap.append(cur.lineHost);
    },
    input: (entry, task, submit) => slotInput(entry, [task.data.sec ? ['_', 'min', '_', 's'] : ['_', 'h', '_', 'min']], submit, 2),
    applyHint(hi, task) { const a = hi.action || {}; if (!cur.lineHost) return; if (a.legs) cur.lineHost.replaceChildren(spanne.line(task, 1)); if (a.show) cur.lineHost.replaceChildren(spanne.line(task, 2)); },
    afterOk(task) { if (cur.lineHost) cur.lineHost.replaceChildren(spanne.line(task, 2)); },
    resultText: resultText('spanne')
  };

  /* =====================================================================================================
     7  Fahrplan lesen (AB II)
     ===================================================================================================== */
  const STOPS = ['Schule', 'Markt', 'Bahnhof', 'Brücke', 'Rathaus', 'Zoo', 'Kirche', 'Schwimmbad'];
  const fahrplan = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || (rng.chance(0.5) ? 'dauer' : 'warten'), stops = rng.shuffle(STOPS).slice(0, 4), st = lp === 'Fuchs' ? 1 : 5;
      const times = [60 * rng.int(7, 16) + st * rng.int(Math.ceil(30 / st), Math.floor(55 / st))];
      for (let i = 1; i < 4; i++) times.push(times[i - 1] + st * rng.int(Math.ceil(6 / st), Math.floor(20 / st)));
      const plan = stops.map((s, i) => ({ stop: s, t: times[i] }));
      let i = rng.int(0, 2), j = rng.int(i + 1, 3), a, b;
      if (kind === 'dauer') { a = times[i]; b = times[j]; }
      else { b = times[i]; a = b - st * rng.int(Math.ceil(3 / st), Math.floor(25 / st)); }
      const s = b - a, v = { x: stops[i], y: stops[j], time: CK.fmt(a), a: CK.fmt(a), b: CK.fmt(b), s };
      return { key: 'fp' + kind[0] + a + ':' + b + ':' + stops.join(''), kind, prompt: T('fp.p.' + kind, v), data: { plan, a, b, s, i, j, vars: v }, answerType: 'number', solution: s, maxLen: 3,
        hints: [hint(1, 'fp.h1.' + kind, v, { rows: true }), hint(2, 'fp.h2.' + kind, v, { rows: true })], meta: { ab: 'II', competence: 'spanne' } };
    },
    check(task, ans) { const d = task.data, x = Number(ans), dec = Math.floor(d.b / 60) * 100 + d.b % 60 - (Math.floor(d.a / 60) * 100 + d.a % 60); return x === d.s ? res(true) : res(false, x === dec && dec !== d.s ? 'ZEITSPANNE_100' : undefined); },
    solve: task => task.solution,
    label: task => (task.kind === 'dauer' ? 'Fahrzeit ' : 'Wartezeit ') + task.data.vars.a + ' bis ' + task.data.vars.b,
    praise: task => T('fp.ok.' + task.kind, task.data.vars),
    variant: (task, rng, lp) => fahrplan.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.rows = d.plan.map(p => h('tr', {}, h('td', { text: p.stop }), h('td', { class: 'e2-time', text: CK.fmt(p.t) })));
      cur.wrap.append(h('table', { class: 'e2-plan' }, h('thead', {}, h('tr', {}, h('th', { text: T('fp.head.stop') }), h('th', { text: T('fp.head.time') }))), h('tbody', {}, cur.rows)));
    },
    applyHint(hi, task) { if ((hi.action || {}).rows) { const d = task.data; cur.rows.forEach((r, k) => r.classList.toggle('is-hl', k === d.i || (task.kind === 'dauer' && k === d.j))); } },
    resultText: resultText('fahrplan')
  };

  /* =====================================================================================================
     8  Mein Tag (P2, AB I): Tagesablauf und Uhrzeit
     ===================================================================================================== */
  /** Ereignis, übliche Uhrzeit (Minuten seit Mitternacht) */
  const DAYS = [['Du stehst auf.', 420], ['Die Schule beginnt.', 480], ['Du isst zu Mittag.', 780], ['Du machst Hausaufgaben.', 900], ['Du isst zu Abend.', 1080], ['Du gehst schlafen.', 1200], ['Die große Pause beginnt.', 600]];
  const dayTime = (t, level) => { const { h: hh, m } = CK.hm(t), part = hh < 10 ? 'morgens' : hh < 12 ? 'vormittags' : hh < 14 ? 'mittags' : hh < 18 ? 'nachmittags' : 'abends'; return h12(t) + (m ? ':' + (m < 10 ? '0' : '') + m : '') + ' Uhr ' + part; };
  const tag = {
    generate(level, lp, rng) {
      const [what, t0] = rng.pick(DAYS), t = t0 + (level === 2 && rng.chance(0.5) ? 30 : 0);
      // zwei deutlich andere Tageszeiten (mindestens vier Stunden Abstand)
      const others = rng.shuffle(DAYS.filter(x => Math.abs(x[1] - t0) >= 240)).slice(0, 2).map(x => x[1] + (level === 2 && rng.chance(0.5) ? 30 : 0)), order = rng.shuffle([['a', t], ['b', others[0]], ['c', others[1]]]);
      const v = { what, time: dayTime(t, level) };
      return { key: 'tg' + t + order.map(o => o[0]).join(''), prompt: T('tg.p', v), data: { what, t, vars: v }, answerType: 'choice', solution: 'a',
        choices: order.map(o => ({ value: o[0], label: dayTime(o[1], level) })), hints: [hint(1, 'tg.h1', v, {}), hint(2, 'tg.h2', v, {})], meta: { ab: 'I', competence: 'tag' } };
    },
    check: (task, ans) => res(ans === 'a'),
    solve: task => task.solution,
    label: task => 'Mein Tag: ' + task.data.what,
    praise: task => T('tg.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('p', { class: 'e2-story', text: task.data.what })); },
    resultText: resultText('tag')
  };

  /* =====================================================================================================
     9  Uhren-Memory (zu zweit): Uhr und passende Uhrzeit
     ===================================================================================================== */
  function memory(box, ctx) {
    box.classList.add('e2-memory');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), score = [h('span', { class: 'e2-score' }), h('span', { class: 'e2-score' })], again = h('button', { type: 'button', class: 'btn btn-primary', text: T('me.again'), hidden: true }), grid = h('div', { class: 'e2-mgrid' });
    box.append(h('div', { class: 'e2-mtop' }, say, h('div', { class: 'e2-scores' }, score), again), grid);
    let cards, open, turn, pts, busy, timer = null, clocks = [];
    const draw = () => {
      for (const c of clocks) c.destroy(); clocks = [];
      grid.replaceChildren(...cards.map((c, i) => {
        const up = c.open || c.done, b = h('button', { type: 'button', class: 'btn e2-mcard' + (up ? ' is-open' : '') + (c.done ? ' is-done' : ''), 'aria-label': up ? (c.kind === 'a' ? 'Uhr: ' : '') + CK.fmt(c.t) : T('me.card', { i: i + 1 }), disabled: c.done, onclick: () => flip(i) });
        if (!up) b.textContent = '?'; else if (c.kind === 'd') b.textContent = CK.fmt(c.t); else clocks.push(new CK(b, { time: c.t, small: true, interactive: false, buttons: false }));
        return b;
      }));
      score.forEach((s, p) => { s.textContent = T('me.player', { p: p + 1, n: pts[p] }); s.classList.toggle('is-turn', p === turn && !cards.every(c => c.done)); });
      pub();
    };
    const pub = () => { LA.app.memory = { cards: cards.map(c => ({ t: c.t, kind: c.kind, open: c.open, done: c.done })), turn, pts: pts.slice(), over: cards.every(c => c.done) }; };
    const flip = i => {
      const c = cards[i];
      if (busy || c.open || c.done) return;
      c.open = true; open.push(i); draw();
      if (open.length < 2) return;
      const [x, y] = open.map(k => cards[k]);
      if (x.t === y.t && x.kind !== y.kind) {
        x.done = y.done = true; x.open = y.open = false; pts[turn]++; open = [];
        if (cards.every(k => k.done)) { say.textContent = T('me.end', { a: pts[0], b: pts[1] }); again.hidden = false; LA.feedback.tone(); } else say.textContent = T('me.pair', { time: CK.fmt(x.t), p: turn + 1 });
        draw(); return;
      }
      busy = true; turn = 1 - turn; say.textContent = T('me.nopair', { p: turn + 1 }); pub();
      timer = setTimeout(() => { x.open = y.open = false; open = []; busy = false; draw(); }, 1700);
    };
    const start = () => {
      const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff)), times = [];
      while (times.length < 6) { const t = rng.int(1, 12) * 60 + rng.pick([0, 15, 30, 45]); if (!times.some(x => CK.sameFace(x, t))) times.push(t); }
      cards = rng.shuffle(times.flatMap(t => [{ t, kind: 'a' }, { t, kind: 'd' }])).map(c => Object.assign({ open: false, done: false }, c));
      open = []; turn = 0; pts = [0, 0]; busy = false; again.hidden = true; say.textContent = T('me.p') + ' ' + T('me.turn', { p: 1 });
      draw();
    };
    again.onclick = start;
    if (ctx.onLeave) ctx.onLeave(() => { clearTimeout(timer); for (const c of clocks) c.destroy(); });
    start();
  }

  /* =====================================================================================================
     10  Uhren-Forscher (Fuchs, AB III)
     ===================================================================================================== */
  const FO = ['ueber', 'umsteigen', 'warum', 'finde', 'zeiger'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'ueber') { const n = rng.pick([12, 24]), v = { n, s: n === 12 ? 11 : 22 }; return { key: 'ueber' + n, kind, prompt: T('fo.ueber.p', v), data: { n, vars: v }, answerType: 'number', solution: v.s, maxLen: 2, hints: [hint(1, 'fo.ueber.h1', v, {}), hint(2, 'fo.ueber.h2', v, {})], meta }; }
      if (kind === 'umsteigen') {
        const a = 60 * rng.int(7, 19) + rng.int(31, 58), s = rng.int(4, 28), b = a + s, v = { a: CK.fmt(a), b: CK.fmt(b), s };
        return { key: 'um' + a + ':' + b, kind, prompt: T('fo.umsteigen.p', v), data: { a, b, vars: v }, answerType: 'number', solution: s, maxLen: 2, hints: [hint(1, 'fo.umsteigen.h1', v, {}), hint(2, 'fo.umsteigen.h2', v, {})], meta };
      }
      if (kind === 'warum') {
        const hh = rng.int(1, 11), order = rng.shuffle(['a', 'b', 'c']), v = { h: hh, h2: hh + 1 };
        return { key: 'warum' + hh + order.join(''), kind, prompt: T('fo.warum.p', v), data: { h: hh, vars: v }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T('fo.warum.' + o, v) })), hints: [hint(1, 'fo.warum.h1', v, {}), hint(2, 'fo.warum.h2', v, {})], meta };
      }
      if (kind === 'finde') {
        const k = rng.pick([3, 6, 9, 12]), min = (k * 5) % 60, set = [], add = t => { if (!set.includes(t)) set.push(t); }, nGood = rng.int(2, 4);
        for (let i = 0; set.filter(t => t % 60 === min).length < nGood && i < 200; i++) add(60 * rng.int(1, 12) + min);
        for (let i = 0; set.length < 6 && i < 200; i++) { const t = 60 * rng.int(1, 12) + 5 * rng.int(0, 11); if (t % 60 !== min) add(t); }
        const times = rng.shuffle(set), sol = times.map((t, i) => (t % 60 === min ? i : -1)).filter(i => i >= 0), v = { k, min: min === 0 ? 60 : min, list: sol.map(i => CK.fmt(times[i])).join(', ') };
        return { key: 'finde' + k + ':' + times.join('-'), kind, prompt: T('fo.finde.p', v), data: { k, times, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.finde.h1', v, {}), hint(2, 'fo.finde.h2', v, { show: true })], meta };
      }
      let a, b; do { a = rng.int(1, 12); b = rng.int(1, 12); } while (a === b);
      const n = mod(b - a, 12), v = { a, b, n, s: n * 5 };
      return { key: 'zeiger' + a + ':' + b, kind, prompt: T('fo.zeiger.p', v), data: { a, b, vars: v }, answerType: 'number', solution: n * 5, maxLen: 2, hints: [hint(1, 'fo.zeiger.h1', v, {}), hint(2, 'fo.zeiger.h2', v, {})], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'warum') return res(ans === 'a');
      if (k === 'finde') return res(ans.length === task.solution.length && ans.every((x, i) => x === task.solution[i]));
      const x = Number(ans), d = task.data;
      if (x === task.solution) return res(true);
      if (k === 'umsteigen') { const dec = Math.floor(d.b / 60) * 100 + d.b % 60 - (Math.floor(d.a / 60) * 100 + d.a % 60); return res(false, x === dec ? 'ZEITSPANNE_100' : undefined); }
      return res(false);
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => CK.fmt(task.data.times[i])).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { ueber: 'Zeiger übereinander in ' + d.n + ' Stunden', umsteigen: 'Umsteigezeit ' + d.vars.a + ' bis ' + d.vars.b, warum: 'Begründe: Stundenzeiger um halb ' + (d.h + 1), finde: 'Finde alle Uhrzeiten mit dem langen Zeiger auf der ' + d.k, zeiger: 'Minuten von der ' + d.a + ' bis zur ' + d.b }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'finde') {
        cur.sel = [];
        const btns = d.times.map((t, i) => h('button', { type: 'button', class: 'btn e2-card', 'aria-pressed': 'false', text: CK.fmt(t), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }));
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(h('div', { class: 'e2-cards', role: 'group' }, btns));
      } else if (k === 'umsteigen') cur.wrap.append(h('div', { class: 'e2-term', text: d.vars.a + ' → ' + d.vars.b }));
      else { if (k === 'ueber') cur.wrap.classList.add('e2-compact'); clock(k === 'ueber' ? { time: 720, step: 1, digital: true } : k === 'warum' ? { time: d.h * 60 + 30, interactive: false } : { time: 720 + d.a * 5 % 60, interactive: false, minutes: true }); }
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => cur.sel.slice(), { markEl: cur.wrap, onLock: () => { cur.locked = true; } }),
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  LA.app = {
    setSetting(k, v) { if (v === undefined) delete forced[k]; else forced[k] = v; },
    modes: { stellen, lesen, zuordnen, vornach, spaeter, spanne, fahrplan, tag, memory: { free: memory }, forscher },
    timeOf, swapped, legs, dayTime, STEP, DAYS
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
