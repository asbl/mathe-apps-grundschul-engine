/* D2 Rechendreiecke – App-Karte D2 in LERNAPPS.md.
   Innen drei Felder a (oben), b (unten links), c (unten rechts); außen die Summen der Nachbarn: ab (links), bc (unten), ac (rechts).
   Übungsformen: plaettchen · aussen · luecken · nuraussen · wenn · tausch (zu zweit, Editor mit Code) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const NS = 'http://www.w3.org/2000/svg';
  const ORDER = ['a', 'b', 'c', 'ab', 'bc', 'ac'], INNER = ['a', 'b', 'c'], OUTER = ['ab', 'bc', 'ac'];
  const PARTS = { ab: ['a', 'b'], bc: ['b', 'c'], ac: ['a', 'c'] };
  const ZR = { 1: 10, 2: 20, 3: 100, 4: 1000, 5: 10000, 6: 1000000 };      // 5–6: Erweiterung 1.1 (W-D2)
  const maxLenOf = level => (ZR[level] >= 1000000 ? 7 : ZR[level] >= 10000 ? 5 : ZR[level] >= 1000 ? 4 : ZR[level] >= 100 ? 3 : 2);

  /* ---------- Rechnen ---------- */
  const full = (a, b, c) => ({ a, b, c, ab: a + b, bc: b + c, ac: a + c });
  /** Aus gegebenen Feldern das ganze Dreieck bestimmen. Liefert { vals } (eindeutig), { many: true } oder null (geht nicht auf / keine Zahlen ab 0). */
  function solve(given) {
    const v = {}; for (const id of INNER) if (given[id] != null) v[id] = given[id];
    for (let again = true; again;) {
      again = false;
      for (const o of OUTER) { const [p, q] = PARTS[o]; if (given[o] == null) continue; if (given[o] === 0 && (v[p] == null || v[q] == null)) { if (v[p] == null) v[p] = 0; if (v[q] == null) v[q] = 0; again = true; continue; }      // Außenzahl 0: beide Nachbarn sind 0
        if (v[p] != null && v[q] == null) { v[q] = given[o] - v[p]; again = true; } else if (v[q] != null && v[p] == null) { v[p] = given[o] - v[q]; again = true; } }
    }
    if (INNER.every(id => v[id] == null) && OUTER.every(o => given[o] != null)) { v.a = (given.ab + given.ac - given.bc) / 2; v.b = (given.ab + given.bc - given.ac) / 2; v.c = (given.bc + given.ac - given.ab) / 2; }
    // Widersprüche zählen auch dann, wenn noch nicht alle Innenzahlen feststehen
    if (INNER.some(id => v[id] != null && (!Number.isInteger(v[id]) || v[id] < 0))) return null;
    if (OUTER.some(o => given[o] != null && v[PARTS[o][0]] != null && v[PARTS[o][1]] != null && v[PARTS[o][0]] + v[PARTS[o][1]] !== given[o])) return null;
    if (INNER.some(id => v[id] == null)) return { many: true };
    const vals = full(v.a, v.b, v.c);
    return ORDER.every(id => given[id] == null || given[id] === vals[id]) ? { vals } : null;
  }
  /** Innenzahlen einer Stufe */
  function inner(level, lp, rng) {
    const F = lp === 'F';
    for (;;) {
      // Stufe 5/6: glatte Innenzahlen (Stufenzahlen), damit Kopfrechnen möglich bleibt
      const one = () => (level === 5 ? (F ? 500 * rng.int(1, 9) : 100 * rng.int(2, 49)) : level === 6 ? (F ? 50000 * rng.int(1, 9) : 5000 * rng.int(2, 99)) : level === 1 ? rng.int(F ? 1 : 0, F ? 4 : 5) : level === 2 ? rng.int(1, F ? 6 : 12) : level === 3 ? (F ? 10 * rng.int(1, 4) : rng.int(5, 60)) : (rng.chance(0.5) || F ? 100 * rng.int(1, 5) : 10 * rng.int(2, 50)));
      const a = one(), b = one(), c = one(), v = full(a, b, c);
      if (a === b && b === c) continue;
      if (Math.max(v.ab, v.bc, v.ac) > ZR[level]) continue;
      return v;
    }
  }
  /* ---------- Code zum Weitergeben: RD-a-b-c-ab-bc-ac, x = Lücke ---------- */
  const encode = vals => 'RD-' + ORDER.map(id => (vals[id] == null ? 'x' : String(vals[id]))).join('-');
  function decode(code) {
    const m = /^\s*RD((?:-(?:\d{1,4}|x)){6})\s*$/i.exec(String(code || '')); if (!m) return null;
    const parts = m[1].slice(1).split('-'), v = {}; parts.forEach((p, i) => { if (!/^x$/i.test(p)) v[ORDER[i]] = Number(p); }); return v;
  }
  /** lässt sich ein erfundenes Dreieck weitergeben? 'ok' · 'few' (mehrere Lösungen) · 'full' (keine Lücke) · 'bad' (geht nicht auf) */
  function judge(given) { const n = ORDER.filter(id => given[id] != null).length, s = solve(given); if (!s) return 'bad'; if (n === 6) return 'full'; return s.many ? 'few' : 'ok'; }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'd2-mat' }), zone = h('div', { class: 'd2-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, timers: [] };
    ctx.onLeave(() => { for (const t of cur.timers) clearTimeout(t); zone.remove(); });
    return cur;
  }
  const dots = n => h('span', { class: 'd2-dots', role: 'img', 'aria-label': T('dots', { n }) }, range(1, n).map(() => h('span', { class: 'd2-dot' })));
  /** Dreieck zeichnen. cell(id) liefert { text } | { el } | { dots } und optional cls */
  function tri(cell) {
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 300 250'); svg.setAttribute('class', 'd2-svg'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<polygon class="d2-in d2-ta" points="150,8 215,128 150,168 85,128"/><polygon class="d2-in d2-tb" points="20,248 85,128 150,168 150,248"/><polygon class="d2-in d2-tc" points="280,248 150,248 150,168 215,128"/><polygon class="d2-frame" points="150,8 280,248 20,248"/>';
    const box = h('div', { class: 'd2-tri' }); box.append(svg);
    cur.cells = {};
    for (const id of ORDER) {
      const c = cell(id) || {}, el = h('div', { class: 'd2-cell d2-' + id + (INNER.includes(id) ? ' d2-inner' : ' d2-outer') + (c.cls ? ' ' + c.cls : ''), 'data-id': id });
      if (c.el) el.append(c.el); else if (c.dots != null) el.append(dots(c.dots)); else el.append(h('span', { class: 'd2-val' + (typeof c.text === 'number' && c.text >= 10000 ? ' is-big' : ''), text: c.text == null ? '' : typeof c.text === 'number' ? LA.fmt(c.text) : String(c.text) }));
      cur.cells[id] = el; box.append(el);
    }
    return box;
  }
  /** Lücken als Eingabefelder im Dreieck (Reihenfolge = open) */
  function gapTri(vals, open, asDots) {
    cur.targets = open.map(() => h('span', { class: 'd2-slot' }));
    cur.wrap.append(tri(id => { const k = open.indexOf(id); return k >= 0 ? { el: cur.targets[k], cls: 'is-open' } : asDots && INNER.includes(id) ? { dots: vals[id] } : { text: vals[id] }; }));
  }
  function cellInput(entry, count, submit, maxLen, targets) {
    const tpl = range(1, count).map(() => ['_']); tpl.maxLen = maxLen;
    const api = LA.inputs.slots(entry, count, rows => submit(rows.map(r => r[0])), null, tpl), box = entry.querySelector('.slots'), slots = [...box.querySelectorAll('.slot')];
    slots.forEach((s, i) => { if (targets[i]) { s.setAttribute('aria-label', T(INNER.includes(cur.open[i]) ? 'field.in' : 'field.out', { pos: T('pos.' + cur.open[i]) })); targets[i].replaceChildren(s); } });
    box.hidden = true;
    const sol = api.solution;
    api.solution = t => sol([t.solution]);
    api.mark = k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); };
    return api;
  }
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (onLock) onLock(); } });

  /* ---------- gemeinsame Füll-Aufgabe ---------- */
  function fillTask(prefix, level, vals, open, promptKey, h1, comp, ab) {
    const v = Object.assign({ sum: vals.ab + vals.bc + vals.ac, half: vals.a + vals.b + vals.c }, vals);
    return { key: prefix + ORDER.map(id => (open.includes(id) ? '_' : vals[id])).join('.'), prompt: T(promptKey), data: { vals, open, level, vars: v }, answerType: 'component', solution: open.map(id => vals[id]),
      hints: [hint(1, h1.key, Object.assign({}, v, h1.vars), {}), hint(2, 'h2', v, { show: true })], meta: { ab, competence: comp } };
  }
  function fillCheck(task, ans) {
    const d = task.data, got = {}; d.open.forEach((id, i) => { got[id] = ans[i] == null || ans[i] === '' ? null : Number(ans[i]); });
    if (d.open.every(id => got[id] === d.vals[id])) return res(true);
    const bad = d.open.find(id => got[id] !== d.vals[id]);
    if (got[bad] == null) return res(false);
    if (INNER.includes(bad)) return res(false, 'ERGAENZ_FEHLER');
    // Außenzahl: Summe der falschen Nachbarn?
    const others = OUTER.filter(o => o !== bad).map(o => d.vals[o]);
    return res(false, others.includes(got[bad]) ? 'NACHBAR_FALSCH' : 'ADD_FEHLER');
  }
  const fillBase = modeId => ({
    check: fillCheck,
    brief: (ans, task) => task.data.open.map((id, i) => T('pos.' + id) + ' ' + (ans[i] == null || ans[i] === '' ? '–' : ans[i])).join(', '),
    solve: task => task.solution.slice(),
    label: task => 'Innen ' + INNER.map(id => (task.data.open.includes(id) ? '_' : task.data.vals[id])).join(', ') + ' · außen ' + OUTER.map(id => (task.data.open.includes(id) ? '_' : task.data.vals[id])).join(', '),
    praise: task => (modeId === 'nuraussen' ? T('ok.na', task.data.vars) : T('ok')),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.open = d.open; gapTri(d.vals, d.open, d.level === 1); cur.wrap.append(h('p', { class: 'd2-rule', text: T('rule') })); },
    input: (entry, task, submit) => cellInput(entry, task.data.open.length, submit, maxLenOf(task.data.level), cur.targets),
    resultText: resultText(modeId)
  });

  /* 1  Plättchen legen (P1) · 2  Außenzahlen berechnen (P4, AB I) */
  const plaettchen = Object.assign(fillBase('plaettchen'), { generate(level, lp, rng) { const v = inner(1, lp, rng); return fillTask('pl', 1, v, OUTER.slice(), 'pl.p', { key: 'pl.h1', vars: {} }, 'rechnen', 'I'); } });
  const aussen = Object.assign(fillBase('aussen'), { generate(level, lp, rng) { const v = inner(level, lp, rng); return fillTask('au', level, v, OUTER.slice(), 'au.p', { key: 'au.h1', vars: {} }, 'rechnen', 'I'); } });
  /* 3  Gemischte Lücken (P4, AB II): drei Felder gegeben, eindeutig lösbar – nicht nur innen, nicht nur außen */
  const luecken = Object.assign(fillBase('luecken'), {
    generate(level, lp, rng) {
      for (;;) {
        const v = inner(level, lp, rng), given = rng.shuffle(ORDER).slice(0, 3), g2 = {}; for (const id of given) g2[id] = v[id];
        if (given.every(id => INNER.includes(id)) || given.every(id => OUTER.includes(id))) continue;
        const s = solve(g2); if (!s || s.many) continue;
        const open = ORDER.filter(id => !given.includes(id));
        // erster Schritt: eine Außenzahl mit zwei bekannten Nachbarn (addieren) oder mit einem bekannten Nachbarn (ergänzen)
        const add = OUTER.find(o => !given.includes(o) && PARTS[o].every(p => given.includes(p))), erg = OUTER.find(o => given.includes(o) && PARTS[o].some(p => given.includes(p)));
        const h1 = add ? { key: 'lu.h1.add', vars: { x: v[PARTS[add][0]], y: v[PARTS[add][1]] } } : { key: 'lu.h1.erg', vars: { x: v[PARTS[erg].find(p => given.includes(p))], s: v[erg] } };
        return fillTask('lu', level, v, open, 'lu.p', h1, 'rechnen', 'II');
      }
    }
  });
  /* 4  Nur außen gegeben (AB III, Umkehrproblem) – immer lösbar */
  const nuraussen = Object.assign(fillBase('nuraussen'), { generate(level, lp, rng) { const v = inner(level, lp, rng); return fillTask('na', level, v, INNER.slice(), 'na.p', { key: 'na.h1', vars: {} }, 'umkehr', 'III'); } });

  /* =====================================================================================================
     5  Was passiert, wenn innen eine Zahl größer wird? (AB II)
     ===================================================================================================== */
  const wenn = {
    generate(level, lp, rng) {
      for (;;) {
        const v = inner(level, lp, rng), pos = rng.pick(INNER), d = level === 2 ? rng.int(1, 3) : rng.pick([5, 10, 20]), sub = rng.pick(lp === 'F' ? ['neu', 'welche'] : ['summe', 'neu', 'welche']);
        const near = OUTER.filter(o => PARTS[o].includes(pos)), after = full(v.a + (pos === 'a' ? d : 0), v.b + (pos === 'b' ? d : 0), v.c + (pos === 'c' ? d : 0));
        if (Math.max(after.ab, after.bc, after.ac) > ZR[level]) continue;
        const opos = rng.pick(near), vars = { pos: T('pos.' + pos), d, opos: T('pos.' + opos), old: v[opos], s: sub === 'summe' ? 2 * d : v[opos] + d, list: near.map(o => T('pos.' + o)).join(' und ') };
        const sol = sub === 'summe' ? 2 * d : sub === 'neu' ? v[opos] + d : near.slice();
        return { key: 'we' + sub + [v.a, v.b, v.c].join('.') + pos + d + (sub === 'neu' ? opos : ''), prompt: T('we.p.' + sub, vars), data: { vals: v, after, pos, d, sub, opos, near, level, vars }, answerType: sub === 'welche' ? 'component' : 'number', solution: sol, maxLen: maxLenOf(level),
          hints: [hint(1, 'we.h1', vars, { mark: true }), hint(2, 'we.h2.' + sub, vars, { show: true })], meta: { ab: 'II', competence: 'struktur' } };
      }
    },
    check(task, ans) {
      const d = task.data;
      if (d.sub !== 'welche') return res(Number(ans) === task.solution);
      const ok = ans.length === 2 && d.near.every(o => ans.includes(o));
      return ok ? res(true) : res(false, ans.some(o => !d.near.includes(o)) ? 'NACHBAR_FALSCH' : undefined);
    },
    brief: ans => (Array.isArray(ans) ? (ans.length ? ans.map(o => T('pos.' + o)).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => (Array.isArray(task.solution) ? task.solution.slice() : task.solution),
    label: task => { const d = task.data; return 'Innen ' + [d.vals.a, d.vals.b, d.vals.c].join(', ') + ': ' + T('pos.' + d.pos) + ' +' + d.d + ' → ' + ({ summe: 'Summe außen', neu: 'neue Außenzahl ' + T('pos.' + d.opos), welche: 'welche Außenzahlen' }[d.sub]); },
    praise: task => T('we.ok.' + task.data.sub, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, pick = d.sub === 'welche';
      mount(stage, ctx); cur.sel = [];
      cur.wrap.append(tri(id => {
        if (pick && OUTER.includes(id)) return { el: h('button', { type: 'button', class: 'btn d2-pick', 'aria-pressed': 'false', 'aria-label': T('field.out', { pos: T('pos.' + id) }) + ': ' + d.vals[id], text: String(d.vals[id]), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(id) ? cur.sel.filter(x => x !== id) : cur.sel.concat(id); cur.draw(); } }) };
        return id === d.pos ? { el: h('span', { class: 'd2-val' }, String(d.vals[id]), h('span', { class: 'd2-plus', text: '+' + d.d })), cls: 'is-change' } : { text: d.vals[id] };
      }));
      cur.draw = () => { for (const o of OUTER) { const b = cur.cells[o].querySelector('.d2-pick'); if (b) { b.setAttribute('aria-pressed', String(cur.sel.includes(o))); b.classList.toggle('is-sel', cur.sel.includes(o)); } } };
      // nach der Lösung: neue Zahlen zeigen, die beiden Nachbarn hervorheben
      cur.reveal = () => { for (const id of ORDER) { const el = cur.cells[id]; if (id === d.pos || d.near.includes(id)) { el.classList.add('is-new'); const t = el.querySelector('.d2-pick') || el.querySelector('.d2-val'); t.textContent = String(d.after[id]); } } LA.app.revealed = true; };
      LA.app.revealed = false;
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => OUTER.filter(o => cur.sel.includes(o))),
    applyHint(hi, task) { const a = hi.action || {}, d = task.data; if (a.mark) for (const o of d.near) cur.cells[o].classList.add('is-near'); if (a.show) { cur.locked = true; if (d.sub === 'welche') { cur.sel = d.near.slice(); cur.draw(); } cur.reveal(); } },
    afterOk() { cur.reveal(); },
    resultText: resultText('wenn')
  };

  /* =====================================================================================================
     6  Dreieck-Tausch (zu zweit): Editor – eigenes Dreieck erfinden, weitergeben (auch als Code), lösen
     ===================================================================================================== */
  function tausch(box, ctx) {
    box.classList.add('d2-free');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), triHost = h('div', { class: 'd2-host' }), go = h('button', { type: 'button', class: 'btn btn-primary d2-go' }), codeOut = h('p', { class: 'd2-code' });
    const codeIn = h('input', { type: 'text', class: 'd2-codein', 'aria-label': T('ta.codein'), placeholder: 'RD-3-x-x-8-x-7', autocomplete: 'off', spellcheck: 'false' }), loadBtn = h('button', { type: 'button', class: 'btn d2-load', text: T('ta.load') }), entry = h('div', { class: 'd2-entry' });
    box.append(h('div', { class: 'd2-left' }, say, triHost, h('div', { class: 'd2-btns' }, go), codeOut, h('div', { class: 'd2-coderow' }, codeIn, loadBtn)), entry);
    let vals = {}, fixed = {}, phase = 'edit', active = null, sol = null, bad = [];
    const np = new LA.Numpad(entry, { maxLen: 3, onChange: t => { if (!active || phase === 'done') return; if (t === '') delete vals[active]; else vals[active] = Number(t); draw(); } });
    np.el.classList.add('np-nodisplay'); np.submit = () => go.click();
    const pub = () => { LA.app.tausch = { phase, vals: Object.assign({}, vals), fixed: Object.assign({}, fixed), active, code: codeOut.dataset.code || '' }; };
    const draw = () => {
      cur = cur || {}; const fake = { cells: {} }; const keep = cur; cur = fake;
      const t = tri(id => { const fx = fixed[id] != null, text = fx ? fixed[id] : vals[id] == null ? '' : vals[id]; return fx || phase === 'done' ? { text, cls: (fx ? 'is-fixed' : '') + (bad.includes(id) ? ' is-bad' : '') } : { el: h('button', { type: 'button', class: 'btn d2-edit' + (active === id ? ' is-active' : '') + (bad.includes(id) ? ' is-bad' : ''), 'aria-label': T(INNER.includes(id) ? 'field.in' : 'field.out', { pos: T('pos.' + id) }) + (text === '' ? '' : ': ' + text), 'aria-pressed': String(active === id), text: String(text), onclick: () => { active = id; np.text = vals[id] == null ? '' : String(vals[id]); np.stale = !!np.text; np.render(); draw(); } }) }; });
      cur = keep; triHost.replaceChildren(t);
      go.textContent = T(phase === 'edit' ? 'ta.give' : phase === 'solve' ? 'ta.check' : 'ta.new');
      pub();
    };
    const give = given => { fixed = Object.assign({}, given); sol = solve(given).vals; vals = {}; active = ORDER.find(id => fixed[id] == null); bad = []; phase = 'solve'; say.textContent = T('ta.solve'); const code = encode(fixed); codeOut.textContent = T('ta.code') + ' ' + code; codeOut.dataset.code = code; np.clear(); draw(); };
    const reset = () => { vals = {}; fixed = {}; phase = 'edit'; active = 'a'; sol = null; bad = []; say.textContent = T('ta.p'); codeOut.textContent = ''; codeOut.dataset.code = ''; np.clear(); draw(); };
    go.onclick = () => {
      if (phase === 'edit') { const j = judge(vals); if (j !== 'ok') { say.textContent = T('ta.' + j); return; } give(vals); }
      else if (phase === 'solve') { bad = ORDER.filter(id => fixed[id] == null && vals[id] !== sol[id]); if (bad.length) { say.textContent = T('ta.again'); draw(); } else { phase = 'done'; say.textContent = T('ta.good'); LA.feedback.tone(); draw(); } }
      else reset();
    };
    loadBtn.onclick = () => { const v = decode(codeIn.value); if (!v || judge(v) !== 'ok') { say.textContent = T('ta.badcode'); return; } codeIn.value = ''; give(v); };
    reset();
  }

  /* =====================================================================================================
     7  Dreieck-Fuchs (AB III) – nur hier gibt es unlösbare Dreiecke, und sie sind als solche zu erkennen
     ===================================================================================================== */
  /** Außenzahlen ohne Lösung: 'ungerade' (Summe ungerade) oder 'gross' (eine Außenzahl größer als die beiden anderen zusammen) */
  function unsolvable(rng, why) {
    for (;;) {
      const x = rng.int(3, 20), y = rng.int(3, 20), z = why === 'gross' ? x + y + 2 * rng.int(1, 3) : rng.int(3, 20), o = rng.shuffle([x, y, z]), given = { ab: o[0], bc: o[1], ac: o[2] };
      const odd = (x + y + z) % 2 === 1, big = Math.max(x, y, z) > x + y + z - Math.max(x, y, z);
      if (why === 'ungerade' ? odd && !big : !odd && big) { if (solve(given) !== null) continue; return given; }
    }
  }
  const FO = ['doppelt', 'loesbar', 'finde', 'summe', 'gleich'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' }, card = o => T('card', o);
      if (kind === 'doppelt') { const v = inner(2, 'S', rng), vars = Object.assign({ out: v.ab + v.bc + v.ac, inn: v.a + v.b + v.c }, v), order = rng.shuffle(['a', 'b', 'c']); return { key: 'doppelt' + [v.a, v.b, v.c].join('.') + order[0], kind, prompt: T('fo.doppelt.p', vars), data: { vals: v, vars }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T('fo.doppelt.' + o) })), hints: [hint(1, 'fo.doppelt.h1', vars, {}), hint(2, 'fo.doppelt.h2', vars, {})], meta }; }
      if (kind === 'loesbar') {
        const why = rng.pick(['ja', 'ungerade', 'gross']), given = why === 'ja' ? (() => { const v = inner(2, 'S', rng); return { ab: v.ab, bc: v.bc, ac: v.ac }; })() : unsolvable(rng, why), s = solve(given), sum = given.ab + given.bc + given.ac;
        const vars = Object.assign({ sum, half: String(sum / 2).replace('.', ',') }, given, s && s.vals ? { a: s.vals.a, b: s.vals.b, c: s.vals.c } : {});
        return { key: 'loesbar' + [given.ab, given.bc, given.ac].join('.'), kind, prompt: T('fo.loesbar.p', vars), data: { given, why, vars }, answerType: 'choice', solution: why, choices: ['ja', 'ungerade', 'gross'].map(o => ({ value: o, label: T('fo.loesbar.' + o) })), hints: [hint(1, 'fo.loesbar.h1', vars, {}), hint(2, 'fo.loesbar.h2.' + why, vars, { show: true })], meta };
      }
      if (kind === 'finde') {
        const n = rng.int(2, 4), cards = [];
        while (cards.length < 6) { const good = cards.length < n, o = good ? (() => { const v = inner(2, 'S', rng); return { ab: v.ab, bc: v.bc, ac: v.ac }; })() : unsolvable(rng, rng.pick(['ungerade', 'ungerade', 'gross'])); if (!cards.some(c => card(c) === card(o))) cards.push(o); }
        const order = rng.shuffle(cards), sol = order.map((o, i) => { const s = solve(o); return s && s.vals ? i : -1; }).filter(i => i >= 0), vars = { list: sol.map(i => card(order[i])).join(' · ') };
        return { key: 'finde' + order.map(card).join('|'), kind, prompt: T('fo.finde.p'), data: { cards: order, vars }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.finde.h1', vars, {}), hint(2, 'fo.finde.h2', vars, { show: true })], meta };
      }
      if (kind === 'summe') { const v = inner(3, 'S', rng), sum = v.ab + v.bc + v.ac, vars = Object.assign({ sum, half: sum / 2 }, v); return { key: 'summe' + [v.ab, v.bc, v.ac].join('.'), kind, prompt: T('fo.summe.p', vars), data: { given: { ab: v.ab, bc: v.bc, ac: v.ac }, vars }, answerType: 'number', solution: sum / 2, maxLen: 3, hints: [hint(1, 'fo.summe.h1', vars, {}), hint(2, 'fo.summe.h2', vars, {})], meta }; }
      const half = rng.int(3, 45), vars = { s: 2 * half, half };
      return { key: 'gleich' + half, kind: 'gleich', prompt: T('fo.gleich.p', vars), data: { given: { ab: 2 * half, bc: 2 * half, ac: 2 * half }, vars }, answerType: 'number', solution: half, maxLen: 2, hints: [hint(1, 'fo.gleich.h1', vars, {}), hint(2, 'fo.gleich.h2', vars, {})], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'doppelt' || k === 'loesbar') return res(ans === task.solution);
      if (k === 'finde') return res(ans.length === task.solution.length && ans.every((x, i) => x === task.solution[i]));
      return res(Number(ans) === task.solution);
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => T('card', task.data.cards[i])).join(' · ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data, o = d.given ? [d.given.ab, d.given.bc, d.given.ac].join(', ') : ''; return { doppelt: 'Begründe: Summe außen = 2 · Summe innen', loesbar: 'Lösbar? Außen ' + o, finde: 'Finde alle lösbaren Dreiecke', summe: 'Summe innen aus den Außenzahlen ' + o, gleich: 'Außen überall ' + (d.vars || {}).s }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'finde') {
        cur.sel = [];
        const btns = d.cards.map((c, i) => h('button', { type: 'button', class: 'btn d2-card', 'aria-pressed': 'false', text: T('card', c), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }));
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(h('div', { class: 'd2-cards', role: 'group' }, btns));
      } else if (k === 'doppelt') cur.wrap.append(tri(id => ({ text: d.vals[id] })));
      else cur.wrap.append(tri(id => (OUTER.includes(id) ? { text: d.given[id] } : { text: '?', cls: 'is-unknown' })));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { const a = hi.action || {}, d = task.data; if (a.show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } if (a.show && task.kind === 'loesbar' && d.why === 'ja') for (const id of INNER) { cur.cells[id].querySelector('.d2-val').textContent = String(d.vars[id]); cur.cells[id].classList.remove('is-unknown'); } },
    resultText: resultText('forscher')
  };

  LA.app = { modes: { plaettchen, aussen, luecken, nuraussen, wenn, tausch: { free: tausch }, forscher }, full, solve, inner, encode, decode, judge, unsolvable, ORDER, INNER, OUTER, PARTS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
