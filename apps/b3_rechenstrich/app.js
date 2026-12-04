/* B3 Rechenstrich (halbschriftliches Rechnen bis 100 und 1000) – App-Karte B3 in LERNAPPS.md.
   Übungsformen: strahl · schritt · meinweg · passt · geschickt · ergaenzen · karten (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, OL = LA.OpenLine, NL = LA.NumberLine, PV = LA.PlaceValue;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const W = op => (op === '+' ? 'plus' : 'minus');
  const sgn = op => (op === '+' ? 1 : -1);

  /* ---------- Einstellung: Rechenart ---------- */
  let forced = {};
  const setting = (k, def) => { if (k in forced) return forced[k]; try { const a = LA.profiles.settings.app; return a && a[k] != null ? a[k] : def; } catch (e) { return def; } };
  /** Rechenart der Lehrkraft: 'plus' · 'minus' · 'beides' (Voreinstellung, dann zufällig) */
  const pickOp = rng => { const r = setting('rechenart', 'beides'); return r === 'plus' ? '+' : r === 'minus' ? '−' : rng.pick(['+', '−']); };

  /* ---------- Rechnen ---------- */
  /** Aufgabe a ± b für eine Stufe (siehe Manifest) */
  function gen(level, rng) {
    const op = pickOp(rng), plus = op === '+';
    let a, b;
    if (level === 1) { do { a = plus ? rng.int(11, 79) : rng.int(21, 99); } while (a % 10 === 0); b = 10 * rng.int(1, plus ? Math.floor((99 - a) / 10) : Math.floor((a - 1) / 10)); }
    else if (level === 2) { if (plus) { const u = rng.int(1, 7); a = 10 * rng.int(1, 9) + u; b = rng.int(1, 9 - u); } else { const u = rng.int(2, 9); a = 10 * rng.int(1, 9) + u; b = rng.int(1, u); } }
    else if (level === 3) { if (plus) { const u = rng.int(2, 9); a = 10 * rng.int(1, 8) + u; b = rng.int(11 - u, 9); } else { const u = rng.int(1, 8); a = 10 * rng.int(2, 9) + u; b = rng.int(u + 1, 9); } }
    else if (level === 4) {
      if (plus) { const ua = rng.int(1, 7), ta = rng.int(1, 7); a = 10 * ta + ua; b = 10 * rng.int(1, 8 - ta) + rng.int(1, 9 - ua); }
      else { const ua = rng.int(2, 9), ta = rng.int(2, 9); a = 10 * ta + ua; b = 10 * rng.int(1, ta - 1) + rng.int(1, ua); }
    } else if (level === 5) {
      if (plus) { const ua = rng.int(2, 9), ta = rng.int(1, 6); a = 10 * ta + ua; b = 10 * rng.int(1, 8 - ta) + rng.int(11 - ua, 9); }
      else { const ua = rng.int(1, 8), ta = rng.int(3, 9); a = 10 * ta + ua; b = 10 * rng.int(1, ta - 2) + rng.int(ua + 1, 9); }
    } else if (level === 7) { if (plus) { a = rng.int(120, 780); b = rng.int(110, 999 - a); } else { a = rng.int(320, 990); b = rng.int(110, a - 10); } }
    else if (level >= 9) return genBig(level, rng, op);
    else {                                                  // Stufe 8: zweite Zahl knapp unter einem Zehner (Hilfsaufgabe)
      b = 10 * rng.int(1, 4) + rng.pick([8, 9]);
      if (plus) { do { a = rng.int(12, 98 - b); } while (a % 10 < 2 || a % 10 > 7); } else { do { a = rng.int(b + 12, 99); } while (a % 10 >= b % 10); }
    }
    return { op, a, b, r: plus ? a + b : a - b, w: W(op) };
  }
  /** W-B3 Klasse 4: Stufe 9 bis 10 000 (über den Tausender, Tausenderfreunde) · 10 bis 100 000 · 11 bis 1 000 000 (glatte Zahlen, 340 000 + 70 000) */
  function genBig(level, rng, op) {
    const plus = op === '+', u = level === 9 ? 10 : level === 10 ? 100 : 10000, top = level === 9 ? 10000 : level === 10 ? 100000 : 1000000, big = level === 9 ? 1000 : level === 10 ? 10000 : 100000;
    for (;;) {
      const a = u * rng.int(Math.ceil(big / u) + 1, top / u - 1);
      const b = level === 11 ? u * rng.int(1, 9) * (rng.chance(0.4) ? 10 : 1) : u * rng.int(11, 99) + (level === 9 && rng.chance(0.25) ? 0 : 0);
      const r = plus ? a + b : a - b;
      if (r <= 0 || r >= top || a % (10 * u) === 0) continue;
      if (Math.floor(a / big) === Math.floor(r / big) && rng.chance(0.75)) continue;      // meist über den Tausender (Zehntausender, Hunderttausender)
      return { op, a, b, r, w: W(op), big: true };
    }
  }
  /** Stellenwerte von b, größter zuerst (4300 → 4000, 300) */
  const placeParts = b => { const out = []; let p = 1; while (p * 10 <= b) p *= 10; for (; p >= 1; p /= 10) { const d = Math.floor(b / p) % 10; if (d) out.push(d * p); } return out; };
  /** üblicher Weg „erst die Hunderter, dann die Zehner, dann die Einer“ (F-Profil: Einer am Zehner teilen) */
  function stdSteps(t, lp) {
    if (t.big) return placeParts(t.b).map(x => sgn(t.op) * x);      // große Zahlen: Stellenwert für Stellenwert
    const s = sgn(t.op), parts = [Math.floor(t.b / 100) * 100, Math.floor(t.b % 100 / 10) * 10].filter(x => x), e = t.b % 10, u = (t.a + s * (t.b - e)) % 10;
    if (e) {
      const cross = s > 0 ? u + e > 10 : u < e && u !== 0, x = s > 0 ? 10 - u : u;
      if (lp === 'F' && cross) parts.push(x, e - x); else parts.push(e);
    }
    return parts.map(x => s * x);
  }
  /** kurzer Weg mit Hilfsaufgabe: 47 + 29 = 47 + 30 − 1 */
  const helpSteps = t => { const rund = Math.ceil(t.b / 10) * 10, s = sgn(t.op); return [s * rund, -s * (rund - t.b)]; };
  /** Prüft einen gezeichneten Weg zu a ± b: jeder mathematisch richtige Weg zählt */
  function judge(t, start, jumps) {
    if (start !== t.a || !jumps.length) return { ok: false };
    const c = OL.check(start, jumps);
    if (!c.ok) return { ok: false, code: 'SPRUNG_FALSCH', bad: c.bad };
    if (c.end === t.r) return { ok: true, count: jumps.length, weg: OL.text(start, jumps) };
    const last = jumps[jumps.length - 1], s = sgn(t.op);
    if (jumps.length > 1 && c.end - 2 * last.sign * last.size === t.r) return { ok: false, code: 'HILFSAUFG_KORREKTUR', bad: jumps.length - 1 };
    if (c.sum * s < 0) return { ok: false, code: 'RICHTUNG' };
    return { ok: false, code: Math.abs(c.end - t.r) === 10 ? 'Z±10' : undefined };
  }
  const way = (t, steps) => ({ start: t.a, jumps: OL.path(t.a, steps) });
  const wayText = w => OL.text(w.start, w.jumps);

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'b3-mat' }), zone = h('div', { class: 'b3-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); zone.remove(); });
    return cur;
  }
  const line = (box, o) => { const f = new OL(box, o); cur.parts.push(f); return f; };
  /** Begleitnotation: jeder fertige Sprung als Gleichung */
  function notes(f) {
    const v = f.getState(), out = []; let c = v.start;
    for (const j of v.jumps) { if (c != null && j.size != null && j.to != null) out.push(LA.fmt(c) + (j.sign > 0 ? ' + ' : ' − ') + LA.fmt(j.size) + ' = ' + LA.fmt(j.to)); c = j.to; }
    return out;
  }
  /** Eingabe mit Ziffernblock in die Lücken des Rechenstrichs (und in ein zusätzliches Ergebnisfeld). Antwort: { start, jumps, ans } */
  function lineInput(entry, f, submit, opts) {
    opts = opts || {};
    const t = cur && cur.task ? cur.task.data.t : null;
    const extra = opts.extra || null;
    let onExtra = false, locked = false;
    const list = h('ol', { class: 'b3-notes', 'aria-label': T('notes.label') });
    const draw = () => { list.replaceChildren(...notes(f).map(x => h('li', { text: x }))); if (opts.onChange) opts.onChange(); };
    cur.notes = list;
    cur.wrap.append(list);                                 // Begleitnotation unter dem Rechenstrich
    const np = new LA.Numpad(entry, {
      maxLen: t && t.big ? 7 : 3,
      onChange: text => { if (onExtra) { extra.textContent = text; extra.closest('.b3-term').classList.remove('fb-ok', 'fb-again'); } else f.write(text); cur.wrap.classList.remove('fb-ok', 'fb-again'); },
      onOk: () => {
        if (f.o.mode === 'draw' && !f.jumps.length) return LA.shell.toast(T('draw.first'));
        const empty = f.firstEmpty();
        if (empty) return f.setActive(empty);
        if (extra && !extra.textContent) return pickExtra();
        const v = f.getState();
        submit({ start: v.start, jumps: v.jumps, ans: extra ? parseInt(extra.textContent, 10) : null });
      }
    });
    np.el.classList.add('np-nodisplay');
    LA.shell.numpad = np;
    const pickExtra = () => { if (locked) return; onExtra = true; f.active = null; f.render(); extra.classList.add('is-active'); np.text = extra.textContent; np.stale = !!np.text; np.render(); };
    if (extra) extra.addEventListener('click', pickExtra);
    f.on('focus', ({ text }) => { onExtra = false; if (extra) extra.classList.remove('is-active'); np.text = text; np.stale = !!text; np.render(); });
    f.on('change', draw);
    const first = f.firstEmpty(); if (first) f.setActive(first);
    draw();
    return {
      mark: k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); },
      retry: () => { np.stale = true; },
      lock: () => { locked = true; f.setInteractive(false); if (extra) { extra.disabled = true; extra.classList.remove('is-active'); } for (const b of cur.zone.querySelectorAll('button')) b.disabled = true; }
    };
  }
  /** Knöpfe zum Zeichnen: Sprung nach rechts, Sprung nach links, Zurück */
  function drawBar(f) {
    const bar = h('div', { class: 'b3-bar', role: 'toolbar' },
      h('button', { type: 'button', class: 'btn b3-right', text: T('tb.right') + ' →', onclick: () => f.addJump(1) }),
      h('button', { type: 'button', class: 'btn b3-left', text: '← ' + T('tb.left'), onclick: () => f.addJump(-1) }),
      h('button', { type: 'button', class: 'btn b3-undo', text: T('tb.undo'), onclick: () => f.undo() }));
    cur.zone.append(bar);
  }
  const showWay = (f, w) => { f.setInteractive(false); return f.animateSolution([{ clear: true }, { start: w.start }].concat(w.jumps.map(j => ({ jump: j })))); };
  const vars = (t, more) => Object.assign({}, t, t.big ? { a: LA.fmt(t.a), b: LA.fmt(t.b), r: LA.fmt(t.r) } : {}, more);

  /* =====================================================================================================
     1  Vom Zahlenstrahl zum Rechenstrich (P1, AB I): am Strahl springen, der Rechenstrich zeigt denselben Weg
     ===================================================================================================== */
  const strahl = {
    generate(level, lp, rng) {
      const t = gen(level, rng), w = way(t, stdSteps(t, lp)), v = vars(t, { weg: wayText(w) });
      return { key: 'sr' + t.a + t.op + t.b, kind: t.w, prompt: T('sr.p.' + t.w, v), data: { t, w, vars: v }, answerType: 'component', wide: true, solution: w,
        hints: [hint(1, 'sr.h1.' + t.w, v, { from: true }), hint(2, 'h2', v, { show: true })], meta: { ab: 'I', competence: 'schritte' } };
    },
    check(task, ans) {
      const j = judge(task.data.t, ans.start, ans.jumps);
      return j.ok ? { ok: true, praise: T('sr.ok', { weg: j.weg }) } : res(false, j.code);
    },
    brief: ans => (ans.jumps.length ? OL.text(ans.start, ans.jumps) : 'kein Weg'),
    solve: task => task.solution,
    label: task => 'Strahl und Rechenstrich: ' + task.data.t.a + ' ' + task.data.t.op + ' ' + task.data.t.b,
    /** Sprünge am Strahl als Weg ab der Startzahl (oder leer, wenn sie nicht dort beginnen und aneinanderhängen) */
    read() { const v = cur.nl.getValue(), a = cur.task.data.t.a; if (!v.jumps.length || v.path.start !== a || !v.path.chained) return { start: a, jumps: [] }; return { start: a, jumps: v.jumps.map(j => ({ sign: j.to > j.from ? 1 : -1, size: Math.abs(j.to - j.from), to: j.to })) }; },
    render(stage, task, ctx) {
      const t = task.data.t, c = mount(stage, ctx);
      c.task = task;
      const top = h('div', { class: 'b3-strahl' }), low = h('div', { class: 'b3-line' });
      c.wrap.append(top, low);
      // Ausschnitt des Strahls um Start und Ziel: so bleiben die Striche groß genug zum Springen
      const lo = Math.max(0, Math.floor((Math.min(t.a, t.r) - 6) / 10) * 10), hi = Math.min(100, Math.ceil((Math.max(t.a, t.r) + 6) / 10) * 10);
      c.nl = new NL(top, { mode: 'line', min: lo, max: hi, unit: 1, tool: 'jump', figure: ctx.lp === 'Fuchs' ? 'fuchs' : 'eule-grau' });
      c.nl.setFigure(t.a);
      c.parts.push(c.nl);
      c.f = line(low, { start: t.a, mode: 'none' });
      c.nl.on('change', () => { c.f.setState(strahl.read()); LA.app.mirror = c.f.getValue(); });
      c.zone.append(h('button', { type: 'button', class: 'btn b3-undo', text: T('tb.undo'), onclick: () => c.nl.undo() }));
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => strahl.read(), { markEl: cur.wrap, onLock: () => cur.nl.setInteractive(false) }),
    applyHint(hi, task) {
      const a = hi.action || {}, w = task.data.w;
      if (a.from) cur.nl.highlight(task.data.t.a);
      if (a.show) { cur.nl.setInteractive(false); cur.nl.clear(); cur.nl.setFigure(w.start); let c = w.start; cur.nl.animateSolution(w.jumps.map(j => { const hop = { hop: [c, j.to] }; c = j.to; return hop; })); showWay(cur.f, w); }
    },
    resultText: resultText('strahl')
  };

  /* =====================================================================================================
     2  Schrittweise (P2, AB I): Bögen vorgegeben, Zielzahlen eintragen
     ===================================================================================================== */
  /** Hilfe 1 bei offenen Bögen: was der erste Sprung macht (Zehner springen · bis zum Zehner · alles auf einmal) */
  function firstHint(t, w) {
    const j = w.jumps[0], z = j.to;
    if (w.jumps.length === 1) return 'st.h1f.ganz.';
    return (!t.big && z % 10 === 0 && Math.abs(t.a - z) < 10 && t.a % 10 !== 0) ? 'st.h1f.bis.' : 'st.h1f.zehner.';
  }
  /* Lernweg F (lila): Bögen beschriftet, nur die Zielzahlen eintragen. S und Fuchs: gleiche Bögen (Einer am Zehner geteilt),
     aber Sprung und Zielzahl selbst bestimmen – jeder richtige Weg über die vorgegebenen Bögen zählt. */
  const schritt = {
    generate(level, lp, rng) {
      const open = lp !== 'F', t = gen(level, rng), w = way(t, stdSteps(t, 'F')), j0 = w.jumps[0], v = vars(t, { weg: wayText(w), s1: j0.size, z: LA.fmt(j0.to) });
      const h1 = open ? hint(1, firstHint(t, w) + t.w, v, { first: true }) : hint(1, 'st.h1.' + t.w, v, { first: true });
      return { key: 'st' + t.a + t.op + t.b, kind: t.w, prompt: T((open ? 'st.po.' : 'st.p.') + t.w, v), data: { t, w, vars: v, open }, answerType: 'slots', solution: w,
        hints: [h1, hint(2, 'h2', v, { show: true })], meta: { ab: 'I', competence: 'schritte' } };
    },
    check(task, ans) {
      const w = task.data.w, t = task.data.t;
      if (task.data.open) {
        const js = ans.jumps || [];
        let prev = t.a;
        for (let i = 0; i < w.jumps.length; i++) {
          const j = js[i];
          if (!j || j.size == null || j.to == null || j.size <= 0) return res(false, 'SPRUNG_FALSCH', { bad: i });
          const want = prev + j.sign * j.size;
          if (j.to !== want) return res(false, j.to === prev - j.sign * j.size ? 'RICHTUNG' : Math.abs(j.to - want) === 10 ? 'Z±10' : 'SPRUNG_FALSCH', { bad: i });
          prev = j.to;
        }
        if (prev !== t.r) return res(false, Math.abs(prev - t.r) === 10 ? 'Z±10' : 'SPRUNG_FALSCH', { bad: w.jumps.length - 1 });
        return { ok: true, praise: T('st.ok.' + t.w, Object.assign({}, task.data.vars, { weg: OL.text(t.a, js) })) };
      }
      const bad = w.jumps.findIndex((j, i) => !ans.jumps[i] || ans.jumps[i].to !== j.to);
      if (bad < 0) return res(true);
      const got = ans.jumps[bad] ? ans.jumps[bad].to : null, prev = bad ? w.jumps[bad - 1].to : t.a, j = w.jumps[bad];
      return res(false, got === prev - j.sign * j.size ? 'RICHTUNG' : got != null && Math.abs(got - j.to) === 10 ? 'Z±10' : 'SPRUNG_FALSCH', { bad });      // gilt unverändert auch für große Zahlen
    },
    brief: (ans, task) => (task && task.data.open ? OL.text(task.data.t.a, ans.jumps.map(j => ({ sign: j.sign, size: j.size == null ? '?' : j.size, to: j.to == null ? '?' : j.to }))) : ans.jumps.map(j => j.to).join(' ')),
    solve: task => task.solution,
    label: task => 'Schrittweise: ' + task.data.t.a + ' ' + task.data.t.op + ' ' + task.data.t.b,
    praise: task => T('st.ok.' + task.data.t.w, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, c = mount(stage, ctx), low = h('div', { class: 'b3-line' });
      c.task = task;
      c.wrap.append(low);
      c.f = line(low, { start: d.t.a, jumps: d.w.jumps.map(j => ({ sign: j.sign, size: d.open ? null : j.size, to: null })), mode: 'fill' });
      if (ctx.settings.material && d.t.r <= 999 && d.t.a <= 999) {      // Material-Brücke: zeigt immer die zuletzt eingetragene Zahl
        const box = h('div', { class: 'b3-pv' }); c.wrap.append(box);
        c.pv = new PV(box, { places: d.t.a > 99 || d.t.r > 99 ? 'HZE' : 'ZE', view: 'material', interactive: false, controls: false, exchange: false });
        c.parts.push(c.pv);
        c.sync = () => { const v = c.f.getState(), tos = v.jumps.map(j => j.to).filter(x => x != null), n = tos.length ? tos[tos.length - 1] : v.start; c.pv.setState(PV.canonical(Math.max(0, Math.min(999, n)), c.pv.o.places)); LA.app.material = n; };
        c.sync();
      }
    },
    input: (entry, task, submit) => lineInput(entry, cur.f, submit, { onChange: () => cur.sync && cur.sync() }),
    applyHint(hi, task) { const a = hi.action || {}; if (a.first) cur.f.highlight(0); if (a.show) { cur.f.highlight(null); showWay(cur.f, task.data.w).then(() => cur.sync && cur.sync()); } },
    example: (level, lp, rng) => schritt.generate(level, lp, rng),
    resultText: resultText('schritt')
  };

  /* =====================================================================================================
     3  Mein Weg (P4, AB II) und 5  Geschickt rechnen: Sprünge selbst zeichnen – jeder richtige Weg zählt
     ===================================================================================================== */
  function drawMode(id, opts) {
    const mode = {
      generate(level, lp, rng) {
        const t = gen(level, rng), w = way(t, opts.short ? helpSteps(t) : stdSteps(t, lp)), rund = Math.ceil(t.b / 10) * 10;
        const v = vars(t, { weg: wayText(w), rund, c: rund - t.b });
        return { key: id.slice(0, 2) + t.a + t.op + t.b, kind: t.w, prompt: T(opts.p + t.w, v), data: { t, w, vars: v }, answerType: 'slots', solution: w,
          hints: [hint(1, opts.h1 + t.w, v, {}), hint(2, 'h2', v, { show: true })], meta: { ab: 'II', competence: 'wege' } };
      },
      check(task, ans) {
        const j = judge(task.data.t, ans.start, ans.jumps);
        if (!j.ok) return res(false, j.code, { bad: j.bad });
        if (!opts.short) return { ok: true, praise: T(j.count === 1 ? 'mw.ok.1' : 'mw.ok', { weg: j.weg, k: j.count }) };
        return j.count <= 2 ? { ok: true, praise: T('ge.ok.kurz', { weg: j.weg, k: j.count }) } : { ok: true, obs: ['VIELE_SPRUENGE'], praise: T('ge.ok.lang', { weg: j.weg, kurz: task.data.vars.weg }) };
      },
      brief: ans => (ans.jumps.length ? OL.text(ans.start, ans.jumps.map(j => ({ sign: j.sign, size: j.size == null ? '?' : j.size, to: j.to == null ? '?' : j.to }))) : 'kein Weg'),
      solve: task => task.solution,
      label: task => (opts.short ? 'Geschickt: ' : 'Mein Weg: ') + task.data.t.a + ' ' + task.data.t.op + ' ' + task.data.t.b,
      render(stage, task, ctx) {
        const c = mount(stage, ctx), low = h('div', { class: 'b3-line' });
        c.task = task;
        c.wrap.append(low);
        c.f = line(low, { start: task.data.t.a, mode: 'draw' });
        drawBar(c.f);
      },
      input: (entry, task, submit) => lineInput(entry, cur.f, submit),
      applyHint(hi, task) { if ((hi.action || {}).show) showWay(cur.f, task.data.w); },
      afterOk() { cur.f.setInteractive(false); },
      resultText: resultText(id)
    };
    return mode;
  }
  const meinweg = drawMode('meinweg', { p: 'mw.p.', h1: 'mw.h1.' });
  const geschickt = drawMode('geschickt', { p: 'ge.p.', h1: 'ge.h1.', short: true });

  /* =====================================================================================================
     6  Ergänzen am Strich (P2/P4, AB I/II): 38 + _ = 75 · Minus als Ergänzen (72 − 68)
     ===================================================================================================== */
  const ergaenzen = {
    generate(level, lp, rng) {
      const r = setting('rechenart', 'beides'), minus = r === 'plus' ? false : r === 'minus' ? true : rng.chance(0.4);
      let a, z;
      do { a = rng.int(12, 78); z = a + (minus ? rng.int(3, 15) : rng.int(13, 45)); } while (a % 10 === 0 || z > 99 || z % 10 === 0 || Math.floor(a / 10) === Math.floor(z / 10));
      const tn = Math.floor(a / 10) * 10 + 10, s = z - a, steps = [tn - a]; if (z - z % 10 > tn) steps.push(z - z % 10 - tn); steps.push(z % 10);
      const w = { start: a, jumps: OL.path(a, steps) }, kind = minus ? 'minus' : 'plus', v = { a, z, s, t: tn, weg: wayText(w) };
      return { key: 'er' + kind[0] + a + '-' + z, kind, prompt: T('er.p.' + kind, v), data: { a, z, s, w, vars: v, term: T('er.term.' + kind, v) }, answerType: 'slots', solution: Object.assign({ ans: s }, w),
        hints: [hint(1, 'er.h1', v, {}), hint(2, 'er.h2', v, { show: true })], meta: { ab: minus ? 'II' : 'I', competence: 'ergaenzen' } };
    },
    check(task, ans) {
      const d = task.data;
      if (ans.start !== d.a || !ans.jumps.length) return res(false);
      const c = OL.check(ans.start, ans.jumps);
      if (!c.ok) return res(false, 'SPRUNG_FALSCH', { bad: c.bad });
      if (c.end !== d.z) return res(false, Math.abs(c.end - d.z) === 10 ? 'Z±10' : c.sum < 0 ? 'RICHTUNG' : undefined);
      if (ans.ans === d.s) return { ok: true, praise: T('er.ok', { weg: OL.text(ans.start, ans.jumps), s: d.s }) };
      return res(false, ans.ans === d.z ? 'ERG_ALS_ZIEL' : Math.abs(ans.ans - d.s) === 10 ? 'Z±10' : undefined);
    },
    brief: ans => (ans.jumps.length ? OL.text(ans.start, ans.jumps.map(j => ({ sign: j.sign, size: j.size == null ? '?' : j.size, to: j.to == null ? '?' : j.to }))) : 'kein Weg') + ' | ' + ans.ans,
    solve: task => task.solution,
    label: task => 'Ergänzen: ' + task.data.term,
    render(stage, task, ctx) {
      const d = task.data, c = mount(stage, ctx), low = h('div', { class: 'b3-line' });
      const parts = d.term.split('_');
      c.extra = h('button', { type: 'button', class: 'b3-ans', 'aria-label': T('er.ans') });
      c.wrap.append(low);
      c.f = line(low, { start: d.a, mode: 'draw' });
      drawBar(c.f);
      c.wrap.prepend(h('div', { class: 'b3-term' }, h('span', { text: parts[0] }), c.extra, h('span', { text: parts[1] || '' })));      // Gleichung mit Ergebnisfeld über dem Rechenstrich
    },
    input: (entry, task, submit) => lineInput(entry, cur.f, submit, { extra: cur.extra }),
    applyHint(hi, task) { if ((hi.action || {}).show) { showWay(cur.f, task.data.w); cur.extra.textContent = String(task.data.s); } },
    afterOk() { cur.f.setInteractive(false); },
    resultText: resultText('ergaenzen')
  };

  /* =====================================================================================================
     4  Welcher Weg passt? (P2, AB II): drei gezeichnete Wege – alle richtigen antippen
     ===================================================================================================== */
  /** falsche Wege: Zielzahl verrechnet · in die falsche Richtung gesprungen · letzter Sprung zu groß */
  function wrongWays(t, lp) {
    const std = stdSteps(t, lp), s = sgn(t.op), w1 = way(t, std), w2 = way(t, std.map(x => -x)), w3 = way(t, std.slice(0, -1).concat([std[std.length - 1] + s]));
    w1.jumps[w1.jumps.length - 1].to += 10 * s;              // Sprung stimmt, Zielzahl um 10 daneben
    w3.jumps[w3.jumps.length - 1].size -= 1;                 // Beschriftung passt nicht zur Zielzahl
    return [w1, w2, w3];
  }
  const passt = {
    generate(level, lp, rng) {
      const t = gen(level, rng), std = stdSteps(t, lp), rev = std.slice().reverse(), alt = std.length > 1 && rev.join() !== std.join() ? rev : helpSteps({ op: t.op, a: t.a, b: t.b });
      const good = [way(t, std)], two = rng.chance(0.5);
      if (two) good.push(way(t, alt));
      const bad = rng.shuffle(wrongWays(t, lp)).slice(0, 3 - good.length), ways = rng.shuffle(good.concat(bad));
      const sol = ways.map((w, i) => (judge(t, w.start, w.jumps).ok ? i : -1)).filter(i => i >= 0), v = vars(t, { list: sol.map(i => T('way', { i: i + 1 })).join(', ') });
      return { key: 'pa' + t.a + t.op + t.b + ':' + ways.map(w => w.jumps.map(j => j.to).join('.')).join('|'), kind: t.w, prompt: T('pa.p.' + t.w, v), data: { t, ways, vars: v }, answerType: 'component', wide: true, solution: sol,
        hints: [hint(1, 'pa.h1', v, {}), hint(2, 'pa.h2', v, { show: true })], meta: { ab: 'II', competence: 'wege' } };
    },
    check(task, ans) {
      const sol = task.solution;
      if (ans.length === sol.length && ans.every((v, i) => v === sol[i])) return res(true);
      return res(false, ans.some(i => !sol.includes(i)) ? 'SPRUNG_FALSCH' : undefined);
    },
    brief: ans => (ans.length ? ans.map(i => T('way', { i: i + 1 })).join(', ') : 'nichts gewählt'),
    solve: task => task.solution,
    label: task => 'Welcher Weg passt zu ' + task.data.t.a + ' ' + task.data.t.op + ' ' + task.data.t.b,
    praise: task => T('pa.ok', task.data.vars),
    render(stage, task, ctx) {
      const c = mount(stage, ctx);
      c.chosen = new Set();
      c.btns = task.data.ways.map((w, i) => {
        const b = h('button', { type: 'button', class: 'b3-way', 'aria-pressed': 'false', 'aria-label': T('way', { i: i + 1 }) + ': ' + wayText(w) }, h('span', { class: 'b3-way-n', text: String(i + 1) }));
        const box = h('span', { class: 'b3-way-pic' }); b.append(box);
        line(box, { start: w.start, jumps: w.jumps, mode: 'none' });
        b.addEventListener('click', () => { if (c.chosen.has(i)) c.chosen.delete(i); else c.chosen.add(i); b.classList.toggle('is-sel', c.chosen.has(i)); b.setAttribute('aria-pressed', String(c.chosen.has(i))); c.wrap.classList.remove('fb-ok', 'fb-again'); });
        return b;
      });
      c.wrap.classList.add('b3-ways');
      c.wrap.append(...c.btns);
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => [...cur.chosen].sort((x, y) => x - y), { markEl: cur.wrap, onLock: () => { for (const b of cur.btns) b.disabled = true; } }),
    applyHint(hi, task) { if ((hi.action || {}).show) cur.btns.forEach((b, i) => { const on = task.solution.includes(i); if (on) cur.chosen.add(i); else cur.chosen.delete(i); b.classList.toggle('is-sel', on); b.setAttribute('aria-pressed', String(on)); b.disabled = true; }); },
    resultText: resultText('passt')
  };

  /* =====================================================================================================
     8  Wege vergleichen (Fuchs, AB III)
     ===================================================================================================== */
  const FO = ['finde', 'warum', 'gleich', 'hilf', 'kurz'];
  /** Aufgabe bis 1000, bei der die erste Zahl knapp unter einem Hunderter liegt (398 + 245) */
  const nearHundred = rng => { const c = rng.int(1, 4), a = 100 * rng.int(2, 5) - c, b = rng.int(120, 880 - a - 1); return { op: '+', a, b: b % 10 < c ? b + c : b, r: 0, c, w: 'plus' }; };
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      const t = nearHundred(rng); t.r = t.a + t.b;
      const a2 = t.a + t.c, b2 = t.b - t.c, short = way(t, [t.c, b2]), std = stdSteps(t, 'S'), long = way(t, std.length >= 3 ? std : [t.c, b2 - 10, 10]),      // der lange Weg hat immer mindestens 3 Sprünge
        v = vars(t, { a2, b2, weg: wayText(short), k: 2 });
      if (kind === 'finde' || kind === 'kurz') {
        const bad1 = way(t, [t.c, t.b]), bad2 = way(t, [t.c, b2]); bad2.jumps[1].to += 10;
        if (kind === 'kurz') {
          const order = rng.shuffle(['a', 'b', 'c']), opt = { a: short, b: long, c: bad1 };
          return { key: 'kurz' + t.a + '+' + t.b + order.join(''), kind, prompt: T('fo.kurz.p', v), data: { t, vars: v }, answerType: 'choice', solution: 'a',
            choices: order.map(o => ({ value: o, label: wayText(opt[o]) })), hints: [hint(1, 'fo.kurz.h1', v, {}), hint(2, 'fo.kurz.h2', v, {})], meta };
        }
        const items = rng.shuffle([short, long, bad1, bad2].map(w => ({ label: wayText(w), ok: judge(t, w.start, w.jumps).ok }))).map((it, i) => Object.assign({ value: i }, it));
        const sol = items.filter(it => it.ok).map(it => it.value); v.list = items.filter(it => it.ok).map(it => it.label).join(' | ');
        return { key: 'finde' + t.a + '+' + t.b + ':' + sol.join(''), kind, prompt: T('fo.finde.p', v), data: { t, vars: v, items }, answerType: 'multi', solution: sol,
          hints: [hint(1, 'fo.finde.h1', v, {}), hint(2, 'fo.finde.h2', v, {})], meta };
      }
      if (kind === 'warum') {
        const order = rng.shuffle(['a', 'b', 'c']);
        return { key: 'warum' + t.a + '+' + t.b + order.join(''), kind, prompt: T('fo.warum.p', v), data: { t, vars: v }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.warum.' + o, v) })), hints: [hint(1, 'fo.warum.h1', v, {}), hint(2, 'fo.warum.h2', v, {})], meta };
      }
      if (kind === 'gleich') return { key: 'gleich' + t.a + '+' + t.b, kind, prompt: T('fo.gleich.p', v), data: { t, vars: v, term: t.a + ' + ' + t.b + ' = ' + a2 + ' + _' }, answerType: 'number', solution: b2, maxLen: 3,
        hints: [hint(1, 'fo.gleich.h1', v, {}), hint(2, 'fo.gleich.h2', v, {})], meta };
      const c = rng.int(1, 3), rund = 100 * rng.int(1, 3), b = rund - c, a = rng.int(215, 880 - rund), hv = { a, b, rund, c, r: a + b };
      return { key: 'hilf' + a + '+' + b, kind, prompt: T('fo.hilf.p', hv), data: { t: { op: '+', a, b, r: a + b }, vars: hv, term: a + ' + ' + b }, answerType: 'number', solution: c, maxLen: 3,
        hints: [hint(1, 'fo.hilf.h1', hv, {}), hint(2, 'fo.hilf.h2', hv, {})], meta };
    },
    check(task, ans) {
      const k = task.kind, d = task.data;
      if (k === 'finde') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]), ans.some(i => !task.solution.includes(i)) ? 'SPRUNG_FALSCH' : undefined);
      if (k === 'warum' || k === 'kurz') return res(ans === 'a', k === 'kurz' && ans === 'c' ? 'SPRUNG_FALSCH' : undefined);
      const a = Number(ans);
      if (a === task.solution) return res(true);
      if (k === 'gleich') return res(false, a === d.t.b + d.t.c ? 'HILFSAUFG_KORREKTUR' : Math.abs(a - task.solution) === 10 ? 'Z±10' : undefined);
      return res(false, a === d.vars.rund ? 'ERG_ALS_ZIEL' : undefined);
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => task.data.items[i].label).join(' | ') : 'nichts gewählt') : ans),
    solve: task => task.solution,
    label: task => ({ finde: 'Finde alle Wege zu ', warum: 'Begründe das Verändern: ', gleich: 'Gegensinnig verändern: ', hilf: 'Hilfsaufgabe: ', kurz: 'Kürzester richtiger Weg zu ' }[task.kind]) + task.data.t.a + ' + ' + task.data.t.b,
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, c = mount(stage, ctx);
      c.wrap.append(h('div', { class: 'b3-term b3-big', text: d.term || d.t.a + ' + ' + d.t.b }));
    },
    /** Mehrfachauswahl mit Texten (Rechenwege), dann „Fertig“ */
    input(entry, task, submit) {
      const chosen = new Set(), box = h('div', { class: 'choices b3-multi' });
      const btns = task.data.items.map(it => { const b = h('button', { type: 'button', class: 'btn choice b3-item', 'aria-pressed': 'false', text: it.label, onclick: () => { if (chosen.has(it.value)) chosen.delete(it.value); else chosen.add(it.value); b.classList.toggle('is-sel', chosen.has(it.value)); b.setAttribute('aria-pressed', String(chosen.has(it.value))); box.classList.remove('fb-ok', 'fb-again'); } }); return b; });
      box.append(...btns);
      const go = h('button', { type: 'button', class: 'btn btn-primary btn-go', text: T('input.done'), onclick: () => submit([...chosen].sort((x, y) => x - y)) });
      entry.append(box, go);
      return { mark: k => { box.classList.remove('fb-ok', 'fb-again'); if (k) box.classList.add('fb-' + k); },
        solution: t => btns.forEach((b, i) => { const on = t.solution.includes(t.data.items[i].value); b.classList.toggle('is-sel', on); b.setAttribute('aria-pressed', String(on)); }),
        lock: () => { for (const b of btns) b.disabled = true; go.disabled = true; } };
    },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     7  Sprungkarten-Spiel (zu zweit): wer mit seinen Karten genau die Zielzahl erreicht, gewinnt die Runde
     ===================================================================================================== */
  const CARDS = [10, 10, 20, 5, 5, 2, 1, 1, -1, -1, -5, -10];
  function karten(box, ctx) {
    box.classList.add('b3-cards');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), goalEl = h('p', { class: 'b3-goal' }), again = h('button', { type: 'button', class: 'btn btn-primary', text: T('ka.again'), hidden: true });
    const panels = [1, 2].map(p => { const el = h('div', { class: 'b3-panel' }), head = h('div', { class: 'b3-phead' }), pic = h('div', { class: 'b3-line' }), hand = h('div', { class: 'b3-hand', role: 'group' }); el.append(head, pic, hand); return { el, head, pic, hand, f: null, cards: [], at: 0 }; });
    box.append(h('div', { class: 'b3-ctop' }, say, goalEl, again), h('div', { class: 'b3-panels' }, panels.map(p => p.el)));
    let turn = 0, goal = 0, start = 0, won = false;
    const deal = () => LA.rng.fair.pick(CARDS);
    const draw = () => {
      panels.forEach((p, i) => {
        p.head.textContent = T('ka.player', { p: i + 1 }) + ': ' + p.at;
        p.el.classList.toggle('is-turn', i === turn && !won);
        p.hand.replaceChildren(...p.cards.map((d, k) => h('button', { type: 'button', class: 'btn b3-card' + (d < 0 ? ' b3-neg' : ''), 'aria-label': T('ka.card', { d: (d > 0 ? '+' : '−') + Math.abs(d) }), text: (d > 0 ? '+' : '−') + Math.abs(d), disabled: i !== turn || won || p.at + d < 0 || p.at + d > 100,
          onclick: () => play(i, k) })));
      });
      say.textContent = won ? T('ka.won', { p: turn + 1, z: goal }) : T('ka.turn', { p: turn + 1 });
      goalEl.textContent = T('ka.goal', { z: goal });
      again.hidden = !won;
      LA.app.cards = { turn, goal, won, at: panels.map(p => p.at), hands: panels.map(p => p.cards.slice()) };
    };
    const play = (i, k) => {
      const p = panels[i], d = p.cards[k];
      p.at += d; p.cards[k] = deal();
      const js = p.f.getState().jumps.concat([{ sign: d < 0 ? -1 : 1, size: Math.abs(d), to: p.at }]).slice(-2), st = js.length ? js[0].to - js[0].sign * js[0].size : start;
      p.f.setState({ start: st, jumps: js });                // der Strich zeigt die letzten zwei Sprünge
      if (p.at === goal) { won = true; LA.feedback.tone(); } else { turn = 1 - turn; while (panels[turn].cards.every(c => panels[turn].at + c < 0 || panels[turn].at + c > 100)) panels[turn].cards = panels[turn].cards.map(deal); }   // nie ohne legbare Karte
      draw();
    };
    const fresh = () => {
      start = 10 * LA.rng.fair.int(2, 5); goal = start + LA.rng.fair.int(17, 38); won = false;
      panels.forEach(p => { if (p.f) p.f.destroy(); p.at = start; p.cards = [0, 1, 2, 3].map(deal); p.f = new OL(p.pic, { start, mode: 'none' }); });
      draw();
    };
    again.addEventListener('click', () => { turn = 1 - turn; fresh(); });
    ctx.onLeave(() => panels.forEach(p => p.f && p.f.destroy()));
    LA.shell.currentText = () => say.textContent;
    fresh();
  }

  LA.app = {
    gen, stdSteps, helpSteps, judge, notes,                  // für Tests
    force: o => { forced = o || {}; },
    modes: { strahl, schritt, meinweg, passt, geschickt, ergaenzen, karten: { free: karten }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
