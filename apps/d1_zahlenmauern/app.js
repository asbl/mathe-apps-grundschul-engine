/* D1 Zahlenmauern – App-Karte D1 in LERNAPPS.md.
   Übungsformen: hoch · luecken · wenn (Was passiert, wenn …?) · ziel · alle · bauer (zu zweit, mit Code) · forscher (Zählzahlen) */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const ZR = { 1: 20, 2: 100, 3: 100, 4: 1000, 5: 100, 6: 10000, 7: 1000000, 8: 10 };      // 6–8: Erweiterung 1.1 (W-D1)

  /* ---------- Mauer rechnen ---------- */
  /** Reihen von unten nach oben: build([3, 5, 2]) → [[3, 5, 2], [8, 7], [15]] */
  function build(base, minus) { const rows = [base.slice()]; while (rows[rows.length - 1].length > 1) { const p = rows[rows.length - 1]; rows.push(p.slice(1).map((x, i) => (minus ? Math.abs(p[i] - x) : p[i] + x))); } return rows; }
  const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
  /** Zählzahlen der Grundsteine für den Deckstein: 1-2-1, 1-3-3-1 */
  const weights = b => range(0, b - 1).map(j => binom(b - 1, j));
  /** alle Steine als Kennungen „Reihe:Platz“ von unten nach oben */
  const ids = b => { const out = []; for (let r = 0; r < b; r++) for (let i = 0; i < b - r; i++) out.push(r + ':' + i); return out; };
  const at = (rows, id) => { const [r, i] = id.split(':').map(Number); return rows[r][i]; };
  /** Anteil der Grundsteine an einem Stein (Zeile der Gleichung) */
  const coef = (id, b) => { const [r, i] = id.split(':').map(Number); return range(0, b - 1).map(j => (j >= i && j - i <= r ? binom(r, j - i) : 0)); };
  /** Rang einer kleinen Matrix – legt eine Auswahl von Steinen die Mauer eindeutig fest? */
  function rank(m) {
    const a = m.map(r => r.slice()); let rk = 0;
    for (let c = 0; c < (a[0] || []).length && rk < a.length; c++) {
      let p = rk; while (p < a.length && Math.abs(a[p][c]) < 1e-9) p++;
      if (p === a.length) continue;
      [a[rk], a[p]] = [a[p], a[rk]];
      for (let r = 0; r < a.length; r++) if (r !== rk) { const f = a[r][c] / a[rk][c]; for (let k = c; k < a[r].length; k++) a[r][k] -= f * a[rk][k]; }
      rk++;
    }
    return rk;
  }
  const unique = (given, b) => rank(given.map(id => coef(id, b))) === b;
  /** Grundsteine einer Stufe – alle Steine bleiben im Zahlenraum */
  function genBase(level, lp, rng) {
    const F = lp === 'F', X = lp === 'Fuchs', b = (level >= 3 && level <= 4) || level === 6 ? 4 : level === 5 && X ? 4 : 3, minus = level === 5;
    for (;;) {
      // Stufe 6/7: glatte Grundsteine (Stufenzahlen), damit Kopfrechnen möglich bleibt; Stufe 8: Plättchen bis 10
      const one = () => (level === 6 ? (F ? 250 * rng.int(1, 5) : 50 * rng.int(2, 25)) : level === 7 ? (F ? 50000 * rng.int(1, 5) : 5000 * rng.int(2, 50)) : level === 8 ? rng.int(1, 3) : level === 1 ? rng.int(1, F ? 5 : 9) : level === 2 ? (F ? 5 * rng.int(1, 6) : rng.int(3, 40)) : level === 3 ? rng.int(1, F ? 10 : 20) : level === 4 ? (F ? 50 * rng.int(1, 4) : X ? rng.int(11, 150) : 5 * rng.int(1, 30)) : rng.int(1, F ? 20 : 50));
      const base = range(1, b).map(one), rows = build(base, minus), all = rows.flat();
      if (all.some(x => x > ZR[level] || x < (minus ? 1 : 0))) continue;
      if (minus && new Set(all).size < all.length - 1) continue;
      return { b, base, rows, minus, top: rows[b - 1][0] };
    }
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'd1-mat' }), zone = h('div', { class: 'd1-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx };
    ctx.onLeave(() => zone.remove());
    return cur;
  }
  /** Mauer zeichnen. cell(id, wert) liefert { text | el, cls } je Stein */
  function wall(rows, cell, cls) {
    const b = rows.length;
    return h('div', { class: 'd1-wall ' + (cls || '') + (rows.flat().some(x => x >= 10000) ? ' is-big' : ''), role: 'group', 'aria-label': 'Zahlenmauer' }, range(0, b - 1).reverse().map(r => h('div', { class: 'd1-row' }, rows[r].map((v, i) => { const c = cell(r + ':' + i, v) || {}; return h('div', { class: 'd1-stone ' + (c.cls || ''), 'data-id': r + ':' + i }, c.el || (c.text == null ? '' : typeof c.text === 'number' ? LA.fmt(c.text) : String(c.text))); }))));
  }
  /** Lücken mit Ziffernblock; die Lücken sitzen in den Steinen (targets) */
  function cellInput(entry, count, submit, maxLen, targets) {
    const tpl = range(1, count).map(() => ['_']); tpl.maxLen = maxLen;
    const api = LA.inputs.slots(entry, count, rows => submit(rows.map(r => r[0])), null, tpl), box = entry.querySelector('.slots'), slots = [...box.querySelectorAll('.slot')];
    slots.forEach((s, i) => { if (targets[i]) targets[i].replaceChildren(s); });
    box.hidden = true;
    const sol = api.solution;
    api.solution = t => sol([t.solution]);
    api.mark = k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); };
    return api;
  }
  /** Mauer mit offenen Steinen (open: Kennungen in Eingabereihenfolge) */
  function gapWall(rows, open, hide, dots) {
    cur.targets = open.map(() => h('span', { class: 'd1-slot' }));
    // Stufe 8 (Kl. 1): Grundsteine mit Plättchen und Zahl
    const pic = v => h('span', { class: 'd1-pic' }, h('span', { class: 'd1-dots', 'aria-hidden': 'true' }, Array.from({ length: v }, () => h('i', { class: 'd1-dot' }))), h('b', { text: String(v) }));
    cur.wrap.append(wall(rows, (id, v) => { const k = open.indexOf(id); return k >= 0 ? { el: cur.targets[k], cls: 'is-open' } : dots && id[0] === '0' ? { el: pic(v), cls: 'is-pic' } : { text: hide && hide(id) ? '?' : v, cls: hide && hide(id) ? 'is-calc' : '' }; }));
  }
  const maxLenOf = level => (ZR[level] >= 1000000 ? 7 : ZR[level] >= 10000 ? 5 : ZR[level] >= 1000 ? 4 : ZR[level] >= 100 ? 3 : 2);

  /* =====================================================================================================
     1  Von unten nach oben (P4, AB I) – auch Mauern mit Minus-Regel
     ===================================================================================================== */
  const hoch = {
    generate(level, lp, rng) {
      const d = genBase(level, lp, rng), open = ids(d.b).filter(id => id[0] !== '0'), v = { a: d.base[0], b: d.base[1], top: d.top };
      return { key: 'ho' + (d.minus ? 'm' : '') + d.base.join('-'), prompt: T(d.minus ? 'ho.p.minus' : level === 8 ? 'ho.p.bild' : 'ho.p'), spoken: level === 8 ? T('ho.s.bild') : undefined, data: Object.assign({ open, level, vars: v }, d), answerType: 'component', solution: open.map(id => at(d.rows, id)),
        hints: [hint(1, d.minus ? 'ho.h1.minus' : 'ho.h1', v, {}), hint(2, 'ho.h2', v, {})], meta: { ab: 'I', competence: 'rechnen' } };
    },
    check(task, ans) {
      const d = task.data, a = ans || [];
      if (task.solution.every((x, i) => a[i] === x)) return res(true);
      // erster falscher Stein, gemessen an den eigenen Steinen darunter
      const rows = [d.base.slice()]; let k = 0, code;
      for (let r = 1; r < d.b; r++) { rows.push([]); for (let i = 0; i < d.b - r; i++) { const x = rows[r - 1][i], y = rows[r - 1][i + 1], got = a[k++]; rows[r].push(got); if (code === undefined && got !== (d.minus ? Math.abs(x - y) : x + y)) code = got === (d.minus ? x + y : Math.abs(x - y)) ? 'RICHTUNG' : 'ADD_FEHLER'; } }
      return res(false, code);
    },
    brief: ans => (ans || []).join(', '),
    solve: task => task.solution,
    label: task => (task.data.minus ? 'Minus-Mauer ' : 'Mauer ') + task.data.base.join(' | '),
    praise: task => T('ho.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); gapWall(task.data.rows, task.data.open, null, task.data.level === 8); },
    input: (entry, task, submit) => cellInput(entry, task.data.open.length, submit, maxLenOf(task.data.level), cur.targets),
    resultText: resultText('hoch')
  };

  /* =====================================================================================================
     2  Lücken überall (P4, AB II): Ergänzen nötig – die gegebenen Steine legen die Mauer eindeutig fest
     ===================================================================================================== */
  const luecken = {
    generate(level, lp, rng) {
      const d = genBase(level, lp, rng), all = ids(d.b);
      let given;
      if (lp === 'F') { const j = rng.int(0, d.b - 1), i = j === 0 ? 0 : j === d.b - 1 ? j - 1 : rng.pick([j - 1, j]); given = all.filter(id => id[0] === '0' && id !== '0:' + j).concat(['1:' + i]); }      // eine Lücke unten, der Stein darüber ist gegeben
      else do given = rng.shuffle(all).slice(0, d.b); while (!unique(given, d.b) || given.every(id => id[0] === '0'));
      const open = all.filter(id => !given.includes(id));
      // Hilfe 1: ein Stein, unter dem genau eine Lücke ist
      let v = { base: d.base.join(', ') }, key = 'lu.h1.plus';
      for (const id of given) { const [r, i] = id.split(':').map(Number); if (!r) continue; const kids = [(r - 1) + ':' + i, (r - 1) + ':' + (i + 1)], kn = kids.filter(k => given.includes(k)); if (kn.length === 1) { v = Object.assign(v, { top: at(d.rows, id), known: at(d.rows, kn[0]) }); key = 'lu.h1'; break; } }
      return { key: 'lu' + d.base.join('-') + ':' + given.slice().sort().join(','), prompt: T('lu.p'), data: Object.assign({ given, open, level, vars: v }, d), answerType: 'component', solution: open.map(id => at(d.rows, id)),
        hints: [hint(1, key, v, {}), hint(2, 'lu.h2', v, {})], meta: { ab: 'II', competence: 'ergaenzen' } };
    },
    check(task, ans) {
      const d = task.data, a = ans || [];
      if (task.solution.every((x, i) => a[i] === x)) return res(true);
      // Mauer mit den Antworten des Kindes; falscher Stein unten = Ergänzfehler, „oben + Nachbar“ statt Unterschied = Richtung
      const val = id => { const k = d.open.indexOf(id); return k >= 0 ? a[k] : at(d.rows, id); };
      for (let k = 0; k < d.open.length; k++) {
        if (a[k] === task.solution[k]) continue;
        const [r, i] = d.open[k].split(':').map(Number);
        // Stein darüber (links oder rechts) und der Nachbar dazu: addiert statt ergänzt?
        for (const pi of [i - 1, i]) { if (pi < 0 || pi > d.b - r - 2) continue; const sib = pi === i ? i + 1 : i - 1; if (a[k] === val((r + 1) + ':' + pi) + val(r + ':' + sib)) return res(false, 'RICHTUNG'); }
        return res(false, r === 0 ? 'ERGAENZ_FEHLER' : 'ADD_FEHLER');
      }
      return res(false);
    },
    brief: ans => (ans || []).join(', '),
    solve: task => task.solution,
    label: task => 'Lückenmauer, unten ' + task.data.base.join(' | '),
    praise: () => T('lu.ok'),
    render(stage, task, ctx) { mount(stage, ctx); gapWall(task.data.rows, task.data.open); },
    input: (entry, task, submit) => cellInput(entry, task.data.open.length, submit, maxLenOf(task.data.level), cur.targets),
    resultText: resultText('luecken')
  };

  /* =====================================================================================================
     3  Was passiert, wenn …? (P2, AB II): Veränderung vorhersagen, dann prüfen
     ===================================================================================================== */
  const wenn = {
    generate(level, lp, rng) {
      let d, j, dd, w;
      do { d = genBase(level, lp, rng); j = rng.int(0, d.b - 1); dd = level === 4 ? 10 * rng.int(1, 5) : level === 6 ? 100 * rng.int(1, 5) : level === 7 ? 10000 * rng.int(1, 5) : rng.pick(lp === 'F' ? [1, 2, 10] : [1, 2, 3, 5, 10]); w = weights(d.b)[j]; } while (d.top + w * dd > ZR[level]);
      const v = { pos: T('pos.' + d.b + '.' + j), d: LA.fmt(dd), w, s: LA.fmt(w * dd), top: LA.fmt(d.top), top2: LA.fmt(d.top + w * dd) };
      return { key: 'we' + d.base.join('-') + ':' + j + ':' + dd, prompt: T('we.p', v), data: Object.assign({ j, dd, w, level, vars: v }, d), answerType: 'number', solution: w * dd, maxLen: level >= 6 ? 7 : 3,
        hints: [hint(1, 'we.h1', v, { path: true }), hint(2, 'we.h2', v, { show: true })], meta: { ab: 'II', competence: 'untersuchen' } };
    },
    check(task, ans) { const d = task.data, a = Number(ans); return a === task.solution ? res(true) : res(false, a === d.dd && d.w > 1 ? 'ADD_FEHLER' : undefined); },
    solve: task => task.solution,
    label: task => 'Grundstein ' + (task.data.j + 1) + ' um ' + task.data.dd + ' größer, Mauer ' + task.data.base.join(' | '),
    praise: task => T(task.data.w === 1 ? 'we.ok.rand' : 'we.ok', task.data.vars),
    /** Steine, in die der Grundstein j eingeht (farbige Spur) */
    path: (b, j) => ids(b).filter(id => coef(id, b)[j] > 0),
    draw(task, changed) {
      const d = task.data, p = wenn.path(d.b, d.j), base2 = d.base.map((x, i) => (i === d.j ? x + d.dd : x)), rows = changed ? build(base2) : d.rows;
      cur.wrap.replaceChildren(wall(rows, (id, v) => ({ text: v, cls: (cur.trail && p.includes(id) ? 'is-trail' : '') + (id === '0:' + d.j ? ' is-source' : '') })), h('p', { class: 'd1-info', text: changed ? '+ ' + d.dd + ' unten → + ' + d.w * d.dd + ' oben' : '' }));
      LA.app.wenn = { rows, trail: !!cur.trail, changed: !!changed };
    },
    render(stage, task, ctx) { mount(stage, ctx); cur.trail = false; wenn.draw(task, false); },
    applyHint(hi, task) { const a = hi.action || {}; if (a.path || a.show) { cur.trail = true; wenn.draw(task, !!a.show); } },
    afterOk(task) { cur.trail = true; wenn.draw(task, true); },
    resultText: resultText('wenn')
  };

  /* =====================================================================================================
     4  Zielzahl (P4, AB II): Grundsteine so wählen, dass der Deckstein stimmt – bewusst mehrdeutig
     ===================================================================================================== */
  const ziel = {
    generate(level, lp, rng) {
      const b = level === 3 ? 4 : 3, z = level === 1 ? rng.int(lp === 'F' ? 8 : 10, 20) : level === 2 ? (lp === 'F' ? 10 * rng.int(3, 10) : rng.int(30, 100)) : rng.int(40, 100);
      // Beispiel-Lösung: Mitte zuerst, Rest auf die Ränder
      const w = weights(b), ex = new Array(b).fill(0); let left = z;
      for (const j of [1, 0, b - 1].concat(b === 4 ? [2] : [])) { const x = j === b - 1 && b === 3 ? left : j === 2 ? 0 : Math.floor(left / (w[j] * 2)); ex[j] = x; left -= w[j] * x; }
      if (b === 4) { ex[3] += left; }
      const v = { z, base: ex.join(', ') };
      return { key: 'zi' + b + ':' + z, prompt: T('zi.p', v), data: { b, z, ex, level, many: true, vars: v }, answerType: 'component', solution: ex,
        hints: [hint(1, 'zi.h1', v, {}), hint(2, 'zi.h2', v, {})], meta: { ab: 'II', competence: 'untersuchen' } };
    },
    top: base => build(base)[base.length - 1][0],
    check(task, ans) {
      const d = task.data, a = ans || [];
      if (a.length === d.b && a.every(x => Number.isInteger(x) && x >= 0) && ziel.top(a) === d.z) return { ok: true, praise: T('zi.ok', { z: d.z, base: a.join(', ') }) };
      return res(false);
    },
    brief: ans => (ans || []).join(' | ') + ((ans || []).length && (ans || []).every(Number.isInteger) ? ' → ' + ziel.top(ans) : ''),
    solve: task => task.solution,
    label: task => 'Zielzahl ' + task.data.z + ' (' + task.data.b + 'er-Mauer)',
    praise: task => T('zi.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, rows = build(new Array(d.b).fill(0));
      mount(stage, ctx);
      cur.targets = range(1, d.b).map(() => h('span', { class: 'd1-slot' }));
      cur.wrap.append(wall(rows, id => (id[0] === '0' ? { el: cur.targets[+id.split(':')[1]], cls: 'is-open' } : id === (d.b - 1) + ':0' ? { text: d.z, cls: 'is-goal' } : { text: '?', cls: 'is-calc' })));
    },
    /** nach jeder Antwort: Die Mauer rechnet mit den Grundsteinen des Kindes nach oben (zeigt, was herauskommt) */
    onResult(task) {
      const a = cur.targets.map(t => parseInt(t.textContent, 10)); if (a.some(x => !Number.isInteger(x))) return;
      const rows = build(a);
      for (const el of cur.wrap.querySelectorAll('.d1-stone.is-calc, .d1-stone.is-goal')) { const id = el.dataset.id, v = at(rows, id); el.textContent = id === (task.data.b - 1) + ':0' && v !== task.data.z ? v + ' ≠ ' + task.data.z : String(v); el.classList.toggle('is-off', id === (task.data.b - 1) + ':0' && v !== task.data.z); }
    },
    input: (entry, task, submit) => cellInput(entry, task.data.b, submit, 3, cur.targets),
    resultText: resultText('ziel')
  };

  /* =====================================================================================================
     5  Alle Lösungen (P4, AB III): Deckstein mit Grundsteinen aus einer Menge
     ===================================================================================================== */
  const solutions = (set, z) => { const out = []; for (const a of set) for (const b of set) for (const c of set) if (a + 2 * b + c === z) out.push([a, b, c]); return out; };
  const wkey = w => w.join(' | ');
  const alle = {
    generate(level, lp, rng) {
      for (;;) {
        const pool = level === 1 ? range(1, 9) : range(2, 30), set = rng.shuffle(pool).slice(0, 3).sort((x, y) => x - y), cand = [...new Set(set.flatMap(a => set.flatMap(b => set.map(c => a + 2 * b + c))))].filter(z => z <= ZR[level]);
        if (!cand.length) continue;
        const z = rng.pick(cand), sols = solutions(set, z);
        if (sols.length < 2 || sols.length > 4) continue;
        const v = { z, set: set.join(', '), n: sols.length, list: sols.map(wkey).join(' · ') };
        return { key: 'al' + set.join('-') + ':' + z, prompt: T('al.p', v), data: { set, z, sols, level, vars: v }, answerType: 'component', solution: sols.map(wkey).sort(),
          hints: [hint(1, 'al.h1', v, {}), hint(2, 'al.h2', v, { show: true })], meta: { ab: 'III', competence: 'untersuchen' } };
      }
    },
    check(task, ans) { const s = task.solution, a = (ans || []).slice().sort(); return res(a.length === s.length && a.every((x, i) => x === s[i])); },
    brief: ans => ((ans || []).length ? ans.join(' · ') : 'nichts gemerkt'),
    solve: task => task.solution,
    label: task => 'Alle Mauern mit Deckstein ' + task.data.z + ' aus ' + task.data.set.join(', '),
    praise: task => T('al.ok', task.data.vars),
    /** Merken prüfen: null (gemerkt) oder Hinweistext */
    keep(task, kept, base) {
      const top = base[0] + 2 * base[1] + base[2];
      if (top !== task.data.z) return T('al.not', { top, z: task.data.z });
      if (kept.includes(wkey(base))) return T('al.dup');
      kept.push(wkey(base)); return null;
    },
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      const state = cur.state = { base: [d.set[0], d.set[0], d.set[0]], kept: [] }, host = h('div', { class: 'd1-wallhost' }), list = h('div', { class: 'd1-kept' }), noteEl = h('p', { class: 'd1-note', 'aria-live': 'polite' });
      const draw = () => {
        const rows = build(state.base);
        host.replaceChildren(wall(rows, (id, v) => (id[0] === '0' ? { el: h('button', { type: 'button', class: 'btn d1-pick', 'aria-label': T('ba.stone', { i: +id.split(':')[1] + 1 }) + ': ' + v, disabled: !!cur.locked, text: String(v), onclick: () => { if (cur.locked) return; const i = +id.split(':')[1]; state.base[i] = d.set[(d.set.indexOf(state.base[i]) + 1) % d.set.length]; noteEl.textContent = ''; draw(); } }), cls: 'is-open' } : { text: v, cls: id === '2:0' ? (v === d.z ? 'is-goal' : 'is-calc') : 'is-calc' })));
        list.replaceChildren(h('span', { text: T('al.kept') }), ...state.kept.map(k => h('span', { class: 'd1-chip', text: k }))); list.hidden = !state.kept.length;
        LA.app.alle = { base: state.base.slice(), kept: state.kept.slice(), top: rows[2][0] };
      };
      const keepBtn = h('button', { type: 'button', class: 'btn btn-primary d1-keep', text: T('al.keep'), onclick: () => { if (cur.locked) return; noteEl.textContent = alle.keep(task, state.kept, state.base) || ''; draw(); } });
      cur.wrap.append(host, keepBtn, list, noteEl); cur.draw = draw; cur.keepBtn = keepBtn;
      draw();
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => cur.state.kept.slice(), { markEl: cur.wrap, onLock: () => { cur.locked = true; cur.keepBtn.hidden = true; cur.draw(); } }),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.state.kept = task.solution.slice(); cur.locked = true; cur.keepBtn.hidden = true; cur.draw(); } },
    resultText: resultText('alle')
  };

  /* =====================================================================================================
     6  Mauerbauer (zu zweit): eigene Mauer erfinden, weitergeben (auch als Code), fertig bauen
     ===================================================================================================== */
  const ORDER = ids(3);
  /** Code: ZM-3-12-5-8 (Steine von unten nach oben, x = leer, leere Steine am Ende entfallen) */
  function encode(vals) { const a = ORDER.map(id => (vals[id] == null ? 'x' : String(vals[id]))); while (a.length && a[a.length - 1] === 'x') a.pop(); return 'ZM-3' + (a.length ? '-' + a.join('-') : ''); }
  function decode(code) {
    const m = /^\s*ZM-3((?:-(?:\d{1,3}|x))*)\s*$/i.exec(String(code || '')); if (!m) return null;
    const parts = m[1] ? m[1].slice(1).split('-') : []; if (parts.length > ORDER.length) return null;
    const vals = {}; parts.forEach((p, i) => { if (p.toLowerCase() !== 'x') vals[ORDER[i]] = Number(p); });
    return vals;
  }
  /** Lässt sich die Mauer mit den gegebenen Steinen fertig bauen (ganze Zahlen ab 0)? Liefert eine Lösung oder null. */
  function solvable(vals) {
    const M = Math.max(0, ...Object.values(vals)), fits = rows => ORDER.every(id => vals[id] == null || vals[id] === at(rows, id));
    const as = vals['0:0'] != null ? [vals['0:0']] : range(0, M), bs = vals['0:1'] != null ? [vals['0:1']] : range(0, M);
    for (const a of as) for (const b of bs) {
      const cs = vals['0:2'] != null ? [vals['0:2']] : vals['1:1'] != null ? [vals['1:1'] - b] : vals['2:0'] != null ? [vals['2:0'] - a - 2 * b] : [0];
      for (const c of cs) if (c >= 0) { const rows = build([a, b, c]); if (fits(rows)) return rows; }
    }
    return null;
  }
  const complete = vals => ORDER.every(id => vals[id] != null) && vals['1:0'] === vals['0:0'] + vals['0:1'] && vals['1:1'] === vals['0:1'] + vals['0:2'] && vals['2:0'] === vals['1:0'] + vals['1:1'];
  function bauer(box, ctx) {
    box.classList.add('d1-bauer');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), host = h('div', { class: 'd1-wallhost' }), codeOut = h('p', { class: 'd1-code' }), padBox = h('div', { class: 'd1-pad' });
    const codeIn = h('input', { type: 'text', class: 'd1-codein', 'aria-label': T('ba.codein'), placeholder: 'ZM-3-12-5-8', autocomplete: 'off', spellcheck: 'false' }), loadBtn = h('button', { type: 'button', class: 'btn', text: T('ba.load') }), fresh = h('button', { type: 'button', class: 'btn', text: T('ba.new') });
    box.append(h('div', { class: 'd1-bleft' }, say, host, codeOut, h('div', { class: 'd1-coderow' }, codeIn, loadBtn, fresh)), padBox);
    let phase, vals, fixed, active, maker = 1;
    const np = new LA.Numpad(padBox, { maxLen: 3, okLabel: T('ba.give'), onChange: t => { if (!active || fixed[active]) return; if (t === '') delete vals[active]; else vals[active] = Number(t); draw(true); } });
    np.el.classList.add('np-nodisplay');
    const draw = keep => {
      host.replaceChildren(wall(build([0, 0, 0]), id => ({ el: h('button', { type: 'button', class: 'btn d1-pick' + (active === id ? ' is-active' : '') + (fixed[id] ? ' is-fixed' : ''), 'aria-label': T('ba.stone', { i: ORDER.indexOf(id) + 1 }) + (vals[id] != null ? ': ' + vals[id] : ''), 'aria-pressed': String(active === id), disabled: !!fixed[id] || phase === 'done', text: vals[id] == null ? '' : String(vals[id]), onclick: () => select(id) }), cls: 'is-open' })));
      if (phase !== 'done') np.ok.textContent = T(phase === 'build' ? 'ba.give' : 'ba.check');
      if (!keep) { np.text = active && vals[active] != null ? String(vals[active]) : ''; np.stale = !!np.text; np.render(); }
      LA.app.bauer = { phase, vals: Object.assign({}, vals), fixed: Object.keys(fixed), active, maker, code: codeOut.dataset.code || '' };
    };
    const select = id => { if (fixed[id] || phase === 'done') return; active = id; draw(); };
    const begin = (given, who) => { phase = given ? 'solve' : 'build'; vals = Object.assign({}, given || {}); fixed = {}; for (const id in vals) fixed[id] = true; active = ORDER.find(id => !fixed[id]) || null; if (!given) { codeOut.textContent = ''; codeOut.dataset.code = ''; } say.textContent = given ? T('ba.solve') : T('ba.p'); if (who) maker = who; np.input(); draw(); };
    const give = () => {
      const n = Object.keys(vals).length;
      if (n < 2) { say.textContent = T('ba.few'); return; }
      if (n >= ORDER.length) { say.textContent = T('ba.full'); return; }
      if (!solvable(vals)) { say.textContent = T('ba.impossible'); return; }
      const code = encode(vals); codeOut.textContent = T('ba.code') + ' ' + code; codeOut.dataset.code = code;
      begin(vals);
    };
    const check = () => {
      if (!ORDER.every(id => vals[id] != null)) { say.textContent = T('ba.empty'); return; }
      if (!complete(vals)) { say.textContent = T('ba.wrong'); return; }
      phase = 'done'; active = null; say.textContent = T('ba.done', { a: 3 - maker, b: maker }); LA.feedback.tone(); np.confirm(T('ba.new'), () => begin(null, 3 - maker)); draw();
    };
    const orig = np.submit.bind(np);
    np.submit = () => (np.mode !== 'input' ? orig() : phase === 'build' ? give() : check());
    loadBtn.onclick = () => { const v = decode(codeIn.value); if (!v || Object.keys(v).length < 1 || !solvable(v)) { say.textContent = T('ba.badcode'); return; } codeOut.textContent = T('ba.code') + ' ' + encode(v); codeOut.dataset.code = encode(v); codeIn.value = ''; begin(v); };
    fresh.onclick = () => begin(null);
    if (ctx.onLeave) ctx.onLeave(() => document.removeEventListener('keydown', np._key));
    begin(null, 1);
  }

  /* =====================================================================================================
     7  Zählzahlen (Fuchs, AB III)
     ===================================================================================================== */
  const FO = ['deck3', 'deck4', 'warum', 'gerade', 'wachs'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'deck3' || kind === 'deck4') {
        const b = kind === 'deck3' ? 3 : 4, base = range(1, b).map(() => rng.int(2, b === 3 ? 25 : 12)), top = build(base)[b - 1][0], v = { a: base[0], b: base[1], c: base[2], d: base[3], top, base: base.join(', ') };
        return { key: kind + base.join('-'), kind, prompt: T('fo.' + kind + '.p', v), data: { base, top, vars: v }, answerType: 'number', solution: top, maxLen: 3,
          hints: [hint(1, 'fo.' + kind + '.h1', v, {}), hint(2, 'fo.' + kind + '.h2', v, { show: true })], meta };
      }
      if (kind === 'warum') {
        const order = rng.shuffle(['a', 'b', 'c']), base = range(1, 3).map(() => rng.int(2, 9));
        return { key: 'warum' + base.join('-') + order.join(''), kind, prompt: T('fo.warum.p'), data: { base, vars: {} }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.warum.' + o) })), hints: [hint(1, 'fo.warum.h1', {}, {}), hint(2, 'fo.warum.h2', {}, {})], meta };
      }
      if (kind === 'gerade') {
        const cards = [], even = c => (c[0] + c[2]) % 2 === 0, nGood = rng.int(2, 4);
        for (let i = 0; cards.length < 6 && i < 400; i++) { const c = range(1, 3).map(() => rng.int(1, 9)), wantGood = cards.filter(even).length < nGood; if (even(c) === wantGood && !cards.some(z => wkey(z) === wkey(c))) cards.push(c); }
        const order = rng.shuffle(cards), sol = order.map((c, i) => (build(c)[2][0] % 2 === 0 ? i : -1)).filter(i => i >= 0), v = { list: sol.map(i => wkey(order[i])).join(' · ') };
        return { key: 'gerade' + order.map(c => c.join('')).join('-'), kind, prompt: T('fo.gerade.p'), data: { cards: order, vars: v }, answerType: 'component', solution: sol,
          hints: [hint(1, 'fo.gerade.h1', v, {}), hint(2, 'fo.gerade.h2', v, { show: true })], meta };
      }
      const j = rng.int(0, 3), dd = rng.int(2, 9), w = weights(4)[j], v = { pos: T('pos.4.' + j), d: dd, w, s: w * dd };
      return { key: 'wachs' + j + ':' + dd, kind, prompt: T('fo.wachs.p', v), data: { j, dd, w, vars: v }, answerType: 'number', solution: w * dd, maxLen: 2,
        hints: [hint(1, 'fo.wachs.h1', v, {}), hint(2, 'fo.wachs.h2', v, {})], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'warum') return res(ans === 'a');
      if (k === 'gerade') return res(ans.length === task.solution.length && ans.every((x, i) => x === task.solution[i]));
      const a = Number(ans); return a === task.solution ? res(true) : res(false, (k === 'deck3' || k === 'deck4') && a === task.data.base.reduce((s, x) => s + x, 0) ? 'ADD_FEHLER' : undefined);
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => wkey(task.data.cards[i])).join(' · ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { deck3: 'Deckstein ohne Bauen: ' + (d.base || []).join(' | '), deck4: 'Deckstein der Vierer-Mauer ohne Bauen: ' + (d.base || []).join(' | '), warum: 'Begründe: Mittelstein zählt doppelt', gerade: 'Finde alle Mauern mit geradem Deckstein', wachs: 'Vierer-Mauer: Grundstein ' + (d.j + 1) + ' um ' + d.dd + ' größer' }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'gerade') {
        cur.sel = [];
        const btns = d.cards.map((c, i) => h('button', { type: 'button', class: 'btn d1-card', 'aria-pressed': 'false', text: wkey(c), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }));
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(h('div', { class: 'd1-cards', role: 'group' }, btns));
      } else if (k === 'wachs') cur.wrap.append(wall(build([0, 0, 0, 0]), id => (id === '0:' + d.j ? { text: '+ ' + d.dd, cls: 'is-source' } : id === '3:0' ? { text: '?', cls: 'is-goal' } : { text: '', cls: 'is-calc' })));
      else { const rows = build(d.base); cur.show = open => cur.wrap.replaceChildren(wall(rows, (id, v) => (id[0] === '0' ? { text: v } : { text: open ? v : id === (rows.length - 1) + ':0' ? '?' : '', cls: id === (rows.length - 1) + ':0' ? 'is-goal' : 'is-calc' }))); cur.show(false); }
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => cur.sel.slice(), { markEl: cur.wrap, onLock: () => { cur.locked = true; } }),
    applyHint(hi, task) { if (!(hi.action || {}).show) return; if (cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } else if (cur.show) cur.show(true); },
    afterOk() { if (cur.show) cur.show(true); },
    resultText: resultText('forscher')
  };

  LA.app = { modes: { hoch, luecken, wenn, ziel, alle, bauer: { free: bauer }, forscher }, build, weights, ids, coef, rank, unique, genBase, solutions, encode, decode, solvable, complete };
})(typeof globalThis !== 'undefined' ? globalThis : this);
