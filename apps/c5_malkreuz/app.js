/* C5 Malkreuz und halbschriftliches Multiplizieren und Dividieren – App-Karte C5 in LERNAPPS.md.
   Übungsformen: rechteck · malkreuz · zehner · teilen · notiz · kleckse · wettstreit (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

  /* ---------- Zahlen ---------- */
  /** Stellenwert-Teile einer Zahl: 247 → [200, 40, 7] */
  const parts = n => String(n).split('').map((d, i, a) => +d * 10 ** (a.length - 1 - i)).filter(Boolean);
  const strip = x => Number(String(x).replace(/0+$/, '')) || 0;
  /** Malaufgabe a · n einer Stufe */
  function mul(level, lp, rng) {
    const F = lp === 'F';
    if (level === 7) for (;;) { const a = rng.int(12, F ? 49 : 99), n = rng.int(12, F ? 49 : 99); if (a % 10 && n % 10) return { a, n, p: a * n }; }      // W-C5: ZE · ZE (Malkreuz 2 × 2)
    if (level === 8) for (;;) { const a = rng.int(2, F ? 5 : 9), n = rng.int(1012, Math.floor(9999 / a)), zero = String(n).includes('0'); if (n % 10 !== 0 && !(F && n % 10 > 5) && (!zero || rng.chance(0.2))) return { a, n, p: a * n }; }      // E · TZHE bis 10 000 (selten mit Null)
    for (;;) {
      const a = rng.int(2, F ? 5 : 9);
      const n = level === 2 ? rng.int(12, F ? 49 : 99) : rng.int(112, F ? 399 : 999);
      if (n % 10 === 0 || (level === 3 && n % 100 < 10 && !F && rng.chance(0.7)) || (F && n % 10 > 5)) continue;
      if (a * n > 9999) continue;
      return { a, n, p: a * n };
    }
  }
  /** Fehlertyp eines falschen Produkts */
  function mulCode(a, n, ans) {
    const ps = parts(n), p = a * n, big = ps[0], rest = n - big;
    if (ps.length > 1 && (ans === a * big + rest || ans === a * big || ans === big + a * rest)) return 'TEILPRODUKT_FEHLT';
    if (ans * 10 === p || ans === p * 10 || ans * 100 === p || ans === ps.reduce((s, x) => s + a * strip(x), 0)) return 'NULL_FEHLER';
    return undefined;
  }
  /** Geteiltaufgabe n : k = q Rest r einer Stufe */
  function divi(level, lp, rng) {
    const F = lp === 'F';
    for (;;) {
      // erst der Divisor, dann ein Quotient aus dem dazu passenden Bereich (sonst käme der Divisor 2 viel häufiger vor)
      const k = rng.int(2, F ? 5 : 9), r = level === 5 ? rng.int(1, k - 1) : 0;
      const lo = level === 9 ? Math.ceil(1000 / k) : level === 6 ? Math.max(21, Math.ceil(100 / k)) : 11, hi = level === 9 ? Math.min(F ? 999 : 4999, Math.floor(9999 / k)) : level === 6 ? Math.min(F ? 99 : 199, Math.floor(999 / k)) : Math.floor((99 - r) / k);      // Stufe 9: TZHE : E bis 10 000
      if (hi < lo) continue;
      const q = rng.int(lo, hi), n = k * q + r;
      if (q % 10 === 0 || (F && level === 6 && q % 10 > 3)) continue;
      return { n, k, q, r };
    }
  }
  /** Notizzettel: Vielfache des Divisors (1, 2, 5, 10, 20, 50, 100 mal), die in n passen */
  const zettel = (n, k) => [1, 2, 5, 10, 20, 50, 100].concat(n >= 1000 ? [200, 500, 1000] : []).map(m => m * k).filter(x => x <= n);
  /** geschickte Zerlegung: größtes Zehnerfaches des Divisors und der Rest */
  function split(n, k) { const q = Math.floor(n / k), big = q >= 1000 ? 1000 * Math.floor(q / 1000) : q >= 100 ? 100 * Math.floor(q / 100) : 10 * Math.floor(q / 10), p1 = big * k; return { p1, p2: q * k - p1, q1: big, q2: q - big }; }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'c5-mat' }), zone = h('div', { class: 'c5-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx };
    ctx.onLeave(() => zone.remove());
    return cur;
  }
  /** Lücken mit Ziffernblock; die Lücken werden an die Stellen targets (Elemente) im Arbeitsbereich gesetzt */
  function cellInput(entry, count, submit, maxLen, targets) {
    const tpl = range(1, count).map(() => ['_']); tpl.maxLen = maxLen;
    const api = LA.inputs.slots(entry, count, rows => submit(rows.map(r => r[0])), null, tpl), box = entry.querySelector('.slots'), slots = [...box.querySelectorAll('.slot')];
    slots.forEach((s, i) => { if (targets[i]) targets[i].replaceChildren(s); });
    box.hidden = true;
    const sol = api.solution;
    api.solution = t => sol([Array.isArray(t.solution) ? t.solution : t.solution.v]);      // die Schale übergibt die Aufgabe
    api.mark = k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); };
    return api;
  }
  const doneInput = (entry, submit, getAnswer) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; } });
  /** Malkreuz: Faktor links, Teile oben, Teilprodukte, Summe. cells: Inhalte der Produktfelder, sum: Inhalt des Summenfeldes */
  function cross(a, ps, cells, sum, opt) {
    const o = opt || {}, cell = (c, cls) => h('div', { class: 'c5-cell ' + (cls || '') }, c == null ? '' : c);
    const grid = h('div', { class: 'c5-cross', style: '--c5-n:' + (ps.length + 1), role: 'img', 'aria-label': 'Malkreuz ' + a + ' · ' + ps.join(' + ') },
      cell('·', 'c5-head c5-corner'), ps.map((x, i) => cell(o.blot === 'kopf' && o.at === i ? h('span', { class: 'c5-blot', 'aria-label': 'Klecks' }) : String(x), 'c5-head')),
      cell(o.blot === 'faktor' ? h('span', { class: 'c5-blot', 'aria-label': 'Klecks' }) : String(a), 'c5-head'), ps.map((x, i) => cell(o.blot === 'prod' && o.at === i ? h('span', { class: 'c5-blot', 'aria-label': 'Klecks' }) : cells[i], 'c5-prod')));
    return h('div', { class: 'c5-crossbox' }, grid, sum === undefined ? null : h('div', { class: 'c5-sumrow' }, h('span', { class: 'c5-sumlabel', text: T('mk.sum') }), cell(sum, 'c5-sum')));
  }
  /** Malkreuz 2 × 2 (W-C5): Zeilen = Teile des ersten Faktors, Spalten = Teile des zweiten; Spalten farbig (gleiche Farbe wie die Zeile im schriftlichen Verfahren) */
  function cross2(rs, cs, cells, sum, colored) {
    const cell = (c, cls) => h('div', { class: 'c5-cell ' + (cls || '') }, c == null ? '' : c);
    const grid = h('div', { class: 'c5-cross', style: '--c5-n:' + (cs.length + 1), role: 'img', 'aria-label': 'Malkreuz ' + rs.join(' + ') + ' · ' + cs.join(' + ') },
      cell('·', 'c5-head c5-corner'), cs.map((x, j) => cell(String(x), 'c5-head' + (colored ? ' c5-col' + j : ''))),
      rs.flatMap((r, i) => [cell(String(r), 'c5-head')].concat(cs.map((x, j) => cell(cells[i * cs.length + j], 'c5-prod' + (colored ? ' c5-col' + j : ''))))));
    return h('div', { class: 'c5-crossbox' }, grid, sum === undefined ? null : h('div', { class: 'c5-sumrow' }, h('span', { class: 'c5-sumlabel', text: T('mk.sum') }), cell(sum, 'c5-sum')));
  }
  const note = (n, k) => h('div', { class: 'c5-zettel' }, h('div', { class: 'c5-zhead', text: T('te.zettel') }), zettel(n, k).map(x => h('div', { class: 'c5-zrow', text: x / k + ' · ' + k + ' = ' + x })));

  /* =====================================================================================================
     1  Rechteck zerlegen (P1, AB I): Rechteck und Malkreuz zeigen immer dieselbe Zerlegung
     ===================================================================================================== */
  const rechteck = {
    generate(level, lp, rng) {
      const d = mul(2, lp, rng), ps = parts(d.n), v = Object.assign({ t: ps[0], e: ps[1], pt: d.a * ps[0], pe: d.a * ps[1], x: ps[0], y: ps[1] }, d);
      return { key: 're' + d.a + 'x' + d.n, prompt: T('re.p', v), data: Object.assign({ vars: v }, d), answerType: 'number', solution: d.p, maxLen: 4,
        hints: [hint(1, 're.h1', v, { split: true }), hint(2, 're.h2', v, { show: true })], meta: { ab: 'I', competence: 'mal' } };
    },
    /** eingetippte Zahl + aktuelle Zerlegung */
    collect: (ans, task) => (ans && typeof ans === 'object' ? ans : { n: Number(ans), x: cur && cur.st ? cur.st.x : null }),
    check(task, ans) {
      const d = task.data, a = typeof ans === 'object' ? ans : { n: Number(ans), x: null };
      if (a.n !== d.p) return res(false, mulCode(d.a, d.n, a.n));
      const x = a.x && a.x > 0 && a.x < d.n ? a.x : null;
      return { ok: true, praise: x ? T('re.ok', { a: d.a, n: d.n, x, y: d.n - x, p: d.p }) : T('re.ok.eins', d) };
    },
    brief: ans => (typeof ans === 'object' ? ans.n + (ans.x ? ' (zerlegt bei ' + ans.x + ')' : '') : String(ans)),
    solve: task => ({ n: task.solution, x: task.data.vars.t }),
    label: task => task.data.a + ' · ' + task.data.n + ' am Rechteck',
    praise: task => T('re.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      const st = cur.st = { x: 10 }, rect = h('div', { class: 'c5-rect' }), crossBox = h('div', { class: 'c5-crosshost' }), bar = h('div', { class: 'c5-tools' });
      const draw = showProd => {
        const x = st.x, y = d.n - x;
        rect.setAttribute('role', 'img'); rect.setAttribute('aria-label', T('re.aria', { a: d.a, n: d.n, x, y }));
        rect.replaceChildren(h('div', { class: 'c5-rlabels' }, h('span', { style: 'flex:' + x, text: String(x) }), h('span', { style: 'flex:' + y, text: String(y) })),
          h('div', { class: 'c5-rbody' }, h('span', { class: 'c5-rside', text: String(d.a) }), h('div', { class: 'c5-rpart c5-r1', style: 'flex:' + x + ';--c5-rows:' + d.a + ';--c5-tens:' + (x / 10) }), h('div', { class: 'c5-rpart c5-r2', style: 'flex:' + y + ';--c5-rows:' + d.a + ';--c5-tens:' + (y / 10) })));
        // Malkreuz liest dieselbe Zerlegung (Abnahme: immer konsistent)
        crossBox.replaceChildren(cross(d.a, [x, y], showProd ? [String(d.a * x), String(d.a * y)] : [d.a + ' · ' + x, d.a + ' · ' + y], showProd ? String(d.p) : '?'));
        LA.app.rect = { x, y, head: [x, y] };
      };
      const move = dx => { if (cur.locked) return; st.x = Math.max(1, Math.min(d.n - 1, st.x + dx)); draw(false); };
      for (const [label, dx] of [['− 10', -10], ['− 1', -1], ['+ 1', 1], ['+ 10', 10]]) bar.append(h('button', { type: 'button', class: 'btn c5-btn', text: label, 'aria-label': 'Linie ' + label, onclick: () => move(dx) }));
      cur.wrap.append(rect, bar, crossBox); cur.draw = draw; cur.bar = bar;
      draw(false);
    },
    applyHint(hi, task) { const a = hi.action || {}; if (a.split || a.show) { cur.st.x = task.data.vars.t; cur.draw(!!a.show); } if (a.show) { cur.locked = true; cur.bar.hidden = true; } },
    afterOk() { cur.locked = true; cur.bar.hidden = true; cur.draw(true); },
    resultText: resultText('rechteck')
  };

  /* =====================================================================================================
     2  Malkreuz füllen (P2 → P4, AB I)
     ===================================================================================================== */
  const malkreuz = {
    generate(level, lp, rng) {
      if (level === 7) {
        const d = mul(7, lp, rng), rs = parts(d.a), cs = parts(d.n), prods = rs.flatMap(r => cs.map(c => r * c));
        const v = Object.assign({ terms: rs.flatMap(r => cs.map(c => r + ' · ' + c)).join(', '), list: rs.flatMap((r, i) => cs.map((c, j) => r + ' · ' + c + ' = ' + prods[i * cs.length + j])).join(', '), sum: prods.join(' + ') }, d);
        return { key: 'mk2' + d.a + 'x' + d.n, kind: 'zwei', prompt: T('mk.p', v), data: Object.assign({ rs, cs, ps: cs, prods, vars: v }, d), answerType: 'component', solution: prods.concat([d.p]),
          hints: [hint(1, 'mk.h1', v, {}), hint(2, 'mk.h2', v, {})], meta: { ab: 'I', competence: 'mal' } };
      }
      const d = mul(level, lp, rng), ps = parts(d.n), prods = ps.map(x => d.a * x);
      const v = Object.assign({ terms: ps.map(x => d.a + ' · ' + x).join(', '), list: ps.map((x, i) => d.a + ' · ' + x + ' = ' + prods[i]).join(', '), sum: prods.join(' + ') }, d);
      return { key: 'mk' + d.a + 'x' + d.n, prompt: T('mk.p', v), data: Object.assign({ ps, prods, vars: v }, d), answerType: 'component', solution: prods.concat([d.p]),
        hints: [hint(1, 'mk.h1', v, {}), hint(2, 'mk.h2', v, {})], meta: { ab: 'I', competence: 'mal' } };
    },
    check(task, ans) {
      const d = task.data, a = ans || [], s = task.solution;
      if (s.every((x, i) => a[i] === x)) return res(true);
      if (d.rs) {                                         // 2 × 2: Null-Fehler in einem Feld · ein Teilprodukt fehlt in der Summe
        const k2 = d.prods.length;
        if (d.prods.some((x, i) => a[i] !== x && x % 10 === 0 && (a[i] * 10 === x || a[i] * 100 === x || a[i] === x * 10))) return res(false, 'NULL_FEHLER');
        if (d.prods.every((x, i) => a[i] === x) && a[k2] !== d.p && d.prods.some(x => a[k2] === d.p - x)) return res(false, 'TEILPRODUKT_FEHLT');
        return res(false, d.prods.every((x, i) => a[i] === x) ? mulCode(d.a, d.n, a[k2]) : undefined);
      }
      const k = d.ps.length;
      if (d.ps.some((x, i) => x >= 10 && a[i] !== s[i] && (a[i] === d.a * strip(x) || a[i] * 10 === s[i] || a[i] === s[i] * 10 || a[i] * 100 === s[i]))) return res(false, 'NULL_FEHLER');
      if (d.ps.some((x, i) => a[i] === x) || (d.ps.every((x, i) => a[i] === s[i]) && a[k] !== d.p && a[k] < d.p && s.slice(0, k).some(x => a[k] === d.p - x || a[k] === x))) return res(false, 'TEILPRODUKT_FEHLT');
      return res(false, a[k] !== d.p && d.ps.every((x, i) => a[i] === s[i]) ? mulCode(d.a, d.n, a[k]) : undefined);
    },
    brief: ans => (ans || []).join(', '),
    solve: task => task.solution,
    label: task => 'Malkreuz ' + task.data.a + ' · ' + task.data.n,
    praise: task => T('mk.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      if (d.rs) { cur.targets = d.prods.map(() => h('span', { class: 'c5-slot' })).concat([h('span', { class: 'c5-slot' })]); cur.wrap.append(cross2(d.rs, d.cs, cur.targets.slice(0, d.prods.length), cur.targets[d.prods.length])); return; }
      cur.targets = d.ps.map(() => h('span', { class: 'c5-slot' })).concat([h('span', { class: 'c5-slot' })]);
      cur.wrap.append(cross(d.a, d.ps, cur.targets.slice(0, d.ps.length), cur.targets[d.ps.length]));
    },
    input: (entry, task, submit) => cellInput(entry, task.solution.length, submit, 4, cur.targets),
    resultText: resultText('malkreuz')
  };

  /* =====================================================================================================
     3  Mal 10, mal 100 und Zehnerzahlen (P1, AB I)
     ===================================================================================================== */
  const zehner = {
    generate(level, lp, rng) {
      const kind = rng.pick(lp === 'F' ? ['z10', 'zm', 'zm'] : ['z10', 'z100', 'zm', 'zm', 'hm']), a = rng.int(2, 9);
      const m = kind === 'z10' || kind === 'z100' ? 1 : rng.int(2, lp === 'F' ? 5 : 9), u = kind === 'z100' || kind === 'hm' ? 100 : 10, n = m * u, p = a * n;
      const v = { a, n, m, p, am: a * m, unit: T('unit.' + u) };
      return { key: 'ze' + a + 'x' + n, kind, prompt: T('ze.p', v), data: { a, n, m, u, p, vars: v }, answerType: 'number', solution: p, maxLen: 4,
        hints: [hint(1, 'ze.h1', v, {}), hint(2, 'ze.h2', v, {})], meta: { ab: 'I', competence: 'zehner' } };
    },
    check(task, ans) { const d = task.data, a = Number(ans); return a === d.p ? res(true) : res(false, a === d.a * d.m || a * 10 === d.p || a === d.p * 10 || a * 100 === d.p ? 'NULL_FEHLER' : undefined); },
    solve: task => task.solution,
    label: task => task.data.a + ' · ' + task.data.n,
    praise: task => T('ze.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.wrap.append(h('div', { class: 'c5-term', text: d.a + ' · ' + d.n }), h('div', { class: 'c5-rods', role: 'img', 'aria-label': d.a + ' mal ' + d.m + ' ' + d.vars.unit }, range(1, d.a).map(() => h('div', { class: 'c5-rodrow' }, range(1, d.m).map(() => h('span', { class: 'c5-rod c5-u' + d.u, text: String(d.u) }))))));
    },
    resultText: resultText('zehner')
  };

  /* =====================================================================================================
     4  Geschickt zerlegen beim Teilen (P2, AB II) – ungeschickte Zerlegungen bekommen einen Hinweis, keinen Fehler
     ===================================================================================================== */
  const teilen = {
    generate(level, lp, rng) {
      const d = divi(level, lp, rng), s = split(d.n, d.k), v = Object.assign({}, d, s);
      return { key: 'te' + d.n + ':' + d.k, prompt: T('te.p', v), data: Object.assign({ vars: v }, d, s), answerType: 'component', solution: { v: [s.p1, s.p2, s.q1, s.q2, d.q], soft: false },
        hints: [hint(1, 'te.h1', v, {}), hint(2, 'te.h2', v, {})], meta: { ab: 'II', competence: 'teilen' } };
    },
    /** Zerlegung prüfen, bevor gewertet wird: null (in Ordnung) oder Hinweistext */
    advise(task, vals) {
      const d = task.data, [x, y] = vals;
      if (x + y !== d.n) return T('te.note.sum', { x, y, s: x + y, n: d.n });
      const bad = [x, y].find(z => z % d.k !== 0);
      return bad == null ? null : T('te.note.teil', { x: bad, k: d.k });
    },
    check(task, ans) {
      const d = task.data, a = (ans && ans.v) || [], [x, y, q1, q2, q] = a;
      if (x + y === d.n && x > 0 && y > 0 && x % d.k === 0 && y % d.k === 0 && q1 === x / d.k && q2 === y / d.k && q === d.q) return { ok: true, obs: ans.soft ? ['ZERL_UNGESCHICKT'] : [], praise: T('te.ok', { n: d.n, k: d.k, a: q1, b: q2, q: d.q }) };
      return res(false, x + y === d.n && (x % d.k || y % d.k) ? 'ZERL_UNGESCHICKT' : undefined);
    },
    brief: (ans, task) => { const a = (ans && ans.v) || []; return task.data.n + ' = ' + a[0] + ' + ' + a[1] + ' → ' + a[2] + ' + ' + a[3] + ' = ' + a[4]; },
    solve: task => task.solution,
    label: task => 'Zerlegen: ' + task.data.n + ' : ' + task.data.k,
    praise: task => T('te.ok', { n: task.data.n, k: task.data.k, a: task.data.q1, b: task.data.q2, q: task.data.q }),
    render(stage, task, ctx) {
      const d = task.data, s = () => h('span', { class: 'c5-slot' });
      mount(stage, ctx);
      cur.targets = [s(), s(), s(), s(), s()];
      cur.note = h('p', { class: 'c5-note', 'aria-live': 'polite' });
      cur.wrap.append(h('div', { class: 'c5-work' },
        h('div', { class: 'c5-line' }, h('span', { text: d.n + ' =' }), cur.targets[0], h('span', { text: '+' }), cur.targets[1]),
        h('div', { class: 'c5-line' }, h('span', { text: d.n + ' : ' + d.k + ' =' }), cur.targets[2], h('span', { text: '+' }), cur.targets[3], h('span', { text: '=' }), cur.targets[4]), cur.note), note(d.n, d.k));
      cur.soft = false;
    },
    input(entry, task, submit) {
      const api = cellInput(entry, 5, vals => {
        const msg = teilen.advise(task, vals);
        if (msg) { cur.note.textContent = msg; cur.soft = true; LA.app.softNotes = (LA.app.softNotes || 0) + 1; return; }      // Hinweis statt „falsch“
        cur.note.textContent = ''; submit({ v: vals, soft: cur.soft });
      }, task.data.n >= 1000 ? 4 : 3, cur.targets);
      return api;
    },
    resultText: resultText('teilen')
  };

  /* =====================================================================================================
     5  Notizzettel nutzen (P4, AB I/II)
     ===================================================================================================== */
  const notiz = {
    generate(level, lp, rng) {
      const d = divi(level, lp, rng), s = split(d.n, d.k), v = Object.assign({ m: d.q * d.k }, d, s), rest = d.r > 0;
      return { key: 'no' + d.n + ':' + d.k, prompt: T('no.p', v), data: Object.assign({ vars: v }, d, s), answerType: rest ? 'component' : 'number', solution: rest ? [d.q, d.r] : d.q, maxLen: d.n >= 1000 ? 4 : 3,
        hints: [hint(1, 'no.h1', v, {}), hint(2, rest ? 'no.h2.rest' : 'no.h2', v, {})], meta: { ab: level === 4 ? 'I' : 'II', competence: 'teilen' } };
    },
    check(task, ans) {
      const d = task.data;
      if (d.r) { const [q, r] = ans || []; if (q === d.q && r === d.r) return res(true); return res(false, q >= 0 && r >= d.k && q * d.k + r === d.n ? 'REST_ZU_GROSS' : undefined); }
      const a = Number(ans); return a === d.q ? res(true) : res(false, a * 10 === d.q || a === d.q * 10 ? 'NULL_FEHLER' : undefined);
    },
    brief: ans => (Array.isArray(ans) ? ans.join(' R ') : String(ans)),
    solve: task => task.solution,
    label: task => task.data.n + ' : ' + task.data.k + (task.data.r ? ' mit Rest' : ''),
    praise: task => T(task.data.r ? 'no.ok.rest' : 'no.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.targets = [h('span', { class: 'c5-slot' }), h('span', { class: 'c5-slot' })];
      cur.wrap.append(d.r ? h('div', { class: 'c5-work' }, h('div', { class: 'c5-line' }, h('span', { text: d.n + ' : ' + d.k + ' =' }), cur.targets[0], h('span', { text: 'R' }), cur.targets[1])) : h('div', { class: 'c5-term', text: d.n + ' : ' + d.k }), note(d.n, d.k));
    },
    input: (entry, task, submit) => cellInput(entry, 2, submit, 2, cur.targets),
    resultText: resultText('notiz')
  };

  /* =====================================================================================================
     W-C5  Malkreuz → schriftlich (Verstehensbrücke zu C6): 34 · 26 im Malkreuz und schriftlich; gleiche Teilprodukte gleichfarbig
           (Spalte 20 im Malkreuz = Zeile 34 · 20 = 680 im schriftlichen Verfahren, Spalte 6 = Zeile 34 · 6 = 204)
     ===================================================================================================== */
  const bruecke = {
    generate(level, lp, rng) {
      const d = mul(7, lp, rng), rs = parts(d.a), cs = parts(d.n), prods = rs.flatMap(r => cs.map(c => r * c)), rows = cs.map(c => d.a * c);
      const v = Object.assign({ r1: rows[0], r2: rows[1], t: cs[0], e: cs[1], c1: rs.map(r => r * cs[0]).join(' + '), c2: rs.map(r => r * cs[1]).join(' + ') }, d);
      return { key: 'br' + d.a + 'x' + d.n, prompt: T('br.p', v), data: Object.assign({ rs, cs, prods, rows, vars: v }, d), answerType: 'component', solution: rows.concat([d.p]),
        hints: [hint(1, 'br.h1', v, {}), hint(2, 'br.h2', v, {})], meta: { ab: 'II', competence: 'mal' } };
    },
    check(task, ans) {
      const d = task.data, a = ans || [];
      if (a[0] === d.rows[0] && a[1] === d.rows[1] && a[2] === d.p) return res(true);
      if (a[0] * 10 === d.rows[0]) return res(false, 'NULL_FEHLER');                       // 34 · 2 statt 34 · 20
      if (a[0] === d.rows[0] && a[1] === d.rows[1] && (a[2] === d.rows[0] || a[2] === d.rows[1])) return res(false, 'TEILPRODUKT_FEHLT');
      return res(false);
    },
    brief: ans => (ans || []).join(', '),
    solve: task => task.solution,
    label: task => 'Malkreuz → schriftlich: ' + task.data.a + ' · ' + task.data.n,
    praise: task => T('br.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, s = cls => h('span', { class: 'c5-slot ' + (cls || '') });
      mount(stage, ctx);
      cur.targets = [s('c5-col0'), s('c5-col1'), s('')];
      const written = h('div', { class: 'c5-written', role: 'group', 'aria-label': T('br.written') },
        h('div', { class: 'c5-wline c5-whead', text: d.a + ' · ' + d.n }),
        h('div', { class: 'c5-wline c5-col0' }, cur.targets[0], h('span', { class: 'c5-wnote', text: '(' + d.a + ' · ' + d.cs[0] + ')' })),
        h('div', { class: 'c5-wline c5-col1' }, cur.targets[1], h('span', { class: 'c5-wnote', text: '(' + d.a + ' · ' + d.cs[1] + ')' })),
        h('div', { class: 'c5-wline c5-wsum' }, cur.targets[2]));
      cur.wrap.append(h('div', { class: 'c5-bridge' }, cross2(d.rs, d.cs, d.prods.map(String), undefined, true), written));
    },
    input: (entry, task, submit) => cellInput(entry, 3, submit, 4, cur.targets),
    resultText: resultText('bruecke')
  };

  /* =====================================================================================================
     6  Klecksaufgaben (P4, AB II)
     ===================================================================================================== */
  const kleckse = {
    generate(level, lp, rng) {
      const d = mul(level, lp, rng), ps = parts(d.n), prods = ps.map(x => d.a * x), kind = rng.pick(lp === 'F' ? ['prod', 'prod', 'kopf'] : ['kopf', 'prod', 'faktor']), at = rng.int(0, ps.length - 1);
      const sol = kind === 'kopf' ? ps[at] : kind === 'prod' ? prods[at] : d.a, v = Object.assign({ x: ps[at], prod: prods[at], s: sol }, d);
      return { key: 'kl' + kind[0] + at + ':' + d.a + 'x' + d.n, kind, prompt: T('kl.p'), data: Object.assign({ ps, prods, at, vars: v }, d), answerType: 'number', solution: sol, maxLen: 4,
        hints: [hint(1, 'kl.h1.' + kind, v, {}), hint(2, 'kl.h2', v, { show: true })], meta: { ab: 'II', competence: 'mal' } };
    },
    check(task, ans) { const a = Number(ans), s = task.solution; return a === s ? res(true) : res(false, a * 10 === s || a === s * 10 || a * 100 === s || a === s * 100 ? 'NULL_FEHLER' : undefined); },
    solve: task => task.solution,
    label: task => 'Klecks im Malkreuz ' + task.data.a + ' · ' + task.data.n,
    praise: task => T('kl.ok', task.data.vars),
    draw(task, open) { const d = task.data; cur.wrap.replaceChildren(cross(d.a, d.ps, d.prods.map(String), String(d.p), open ? {} : { blot: task.kind, at: d.at })); },
    render(stage, task, ctx) { mount(stage, ctx); kleckse.draw(task, false); },
    applyHint(hi, task) { if ((hi.action || {}).show) kleckse.draw(task, true); },
    afterOk(task) { kleckse.draw(task, true); },
    resultText: resultText('kleckse')
  };

  /* =====================================================================================================
     7  Zerlegungs-Wettstreit (zu zweit): Wer zerlegt in weniger Teilschritten?
     ===================================================================================================== */
  function wettstreit(box, ctx) {
    box.classList.add('c5-wett');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), term = h('div', { class: 'c5-term' }), fresh = h('button', { type: 'button', class: 'btn btn-primary', text: T('we.new') }), panels = h('div', { class: 'c5-panels' });
    box.append(h('div', { class: 'c5-wtop' }, say, term, fresh), panels);
    let rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff)), n, k, pl;
    const draw = () => {
      panels.replaceChildren(...pl.map((p, i) => h('div', { class: 'c5-panel' + (p.left ? '' : ' is-done') },
        h('div', { class: 'c5-phead', text: T('we.player', { p: i + 1 }) }),
        h('div', { class: 'c5-pstate' }, h('span', { text: p.left ? T('we.left', { r: p.left }) : T('we.done') }), h('span', { text: T('we.steps', { s: p.steps.length }) })),
        h('div', { class: 'c5-psteps', text: p.steps.join(' + ') }),
        h('div', { class: 'c5-pbtns' }, zettel(n, k).map(x => h('button', { type: 'button', class: 'btn c5-take', text: String(x), disabled: x > p.left, onclick: () => { if (x > p.left) return; p.left -= x; p.steps.push(x); done(); draw(); } }))))));
      LA.app.wett = { n, k, left: pl.map(p => p.left), steps: pl.map(p => p.steps.slice()) };
    };
    const done = () => { if (pl.every(p => !p.left)) { say.textContent = T('we.end', { a: pl[0].steps.length, b: pl[1].steps.length, n, k, q: n / k }); LA.feedback.tone(); } };
    const start = () => { k = rng.int(3, 8); n = k * rng.int(12, Math.floor(99 / k) > 12 ? Math.min(29, Math.floor(99 / k)) : 12); pl = [0, 1].map(() => ({ left: n, steps: [] })); term.textContent = n + ' : ' + k; say.textContent = T('we.p', { n, k }); draw(); };
    fresh.onclick = start;
    start();
  }

  /* =====================================================================================================
     8  Zerlege-Forscher (Fuchs, AB III)
     ===================================================================================================== */
  const FO = ['ida', 'minus', 'geschickt', 'anzahl', 'kreuz'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'ida' || kind === 'minus') {
        const a = rng.int(3, 9), m = 10 * rng.int(2, 7), n = m - 1, v = { a, m, n, pm: a * m, p: a * n };
        if (kind === 'minus') return { key: 'minus' + a + 'x' + n, kind, prompt: T('fo.minus.p', v), data: { a, n, vars: v }, answerType: 'number', solution: v.p, maxLen: 4, hints: [hint(1, 'fo.minus.h1', v, {}), hint(2, 'fo.minus.h2', v, {})], meta };
        const order = rng.shuffle(['a', 'b', 'c']);
        return { key: 'ida' + a + 'x' + n + order.join(''), kind, prompt: T('fo.ida.p', v), data: { a, n, vars: v }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.ida.' + o, v) })), hints: [hint(1, 'fo.ida.h1', v, {}), hint(2, 'fo.ida.h2', v, {})], meta };
      }
      if (kind === 'geschickt') {
        const k = rng.int(3, 8), q = rng.int(12, 19), n = k * q, norm = c => [Math.max(c[0], c[1]), Math.min(c[0], c[1])], cards = [], has = c => cards.some(z => z[0] === c[0]);
        const add = c => { const z = norm(c); if (z[1] > 0 && !has(z)) cards.push(z); };
        // geschickt: beide Teile aus der Reihe (größerer Teil zuerst, keine Zerlegung doppelt)
        for (const i of rng.shuffle(range(1, Math.floor(q / 2))).slice(0, rng.int(2, 4))) add([i * k, n - i * k]);
        if (n % 10 && (10 * Math.floor(n / 10)) % k) add([10 * Math.floor(n / 10), n % 10]);      // Zehner + Einer lockt, ist hier aber ungeschickt
        for (let i = 0; cards.length < 6 && i < 300; i++) { const x = rng.int(5, n - 5); if (x % k) add([x, n - x]); }
        const order = rng.shuffle(cards), sol = order.map((c, i) => (c[0] % k === 0 && c[1] % k === 0 ? i : -1)).filter(i => i >= 0), v = { n, k, list: sol.map(i => order[i].join(' + ')).join(', ') };
        return { key: 'geschickt' + n + ':' + k + ':' + order.map(c => c[0]).join('-'), kind, prompt: T('fo.geschickt.p', v), data: { n, k, cards: order, vars: v }, answerType: 'component', solution: sol,
          hints: [hint(1, 'fo.geschickt.h1', v, {}), hint(2, 'fo.geschickt.h2', v, { show: true })], meta };
      }
      if (kind === 'anzahl') {
        const k = rng.int(3, 9), q = rng.int(4, 9), n = k * q, list = range(1, Math.floor(q / 2)).map(i => (q - i) * k + ' + ' + i * k), v = { n, k, s: list.length, list: list.join(', '), ex: (q - 1) * k + ' + ' + k, ex2: k + ' + ' + (q - 1) * k };
        return { key: 'anzahl' + n + ':' + k, kind, prompt: T('fo.anzahl.p', v), data: { n, k, vars: v }, answerType: 'number', solution: list.length, maxLen: 2,
          hints: [hint(1, 'fo.anzahl.h1', v, {}), hint(2, 'fo.anzahl.h2', v, {})], meta };
      }
      const xe = rng.int(1, 9), ye = rng.int(1, 9), x = 10 + xe, y = 10 + ye, cells = [[10, 10], [10, ye], [xe, 10], [xe, ye]], v = { x, y, xt: 10, xe, yt: 10, ye, p: x * y, list: cells.map(c => c[0] + ' · ' + c[1] + ' = ' + c[0] * c[1]).join(', ') };
      return { key: 'kreuz' + x + 'x' + y, kind, prompt: T('fo.kreuz.p', v), data: { x, y, xe, ye, vars: v }, answerType: 'number', solution: x * y, maxLen: 3,
        hints: [hint(1, 'fo.kreuz.h1', v, {}), hint(2, 'fo.kreuz.h2', v, {})], meta };
    },
    check(task, ans) {
      const k = task.kind, d = task.data;
      if (k === 'ida') return res(ans === 'a');
      if (k === 'geschickt') return res(ans.length === task.solution.length && ans.every((x, i) => x === task.solution[i]));
      const a = Number(ans);
      if (a === task.solution) return res(true);
      if (k === 'minus') return res(false, a === d.vars.pm ? 'TEILPRODUKT_FEHLT' : mulCode(d.a, d.n, a));
      if (k === 'kreuz') return res(false, a === 100 + d.xe * d.ye || a === 100 + 10 * d.xe + d.xe * d.ye || a === 100 + 10 * d.ye + d.xe * d.ye ? 'TEILPRODUKT_FEHLT' : undefined);
      return res(false);
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => task.data.cards[i].join(' + ')).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { ida: 'Begründe: ' + d.a + ' · ' + d.n + ' über die Nachbaraufgabe', minus: d.a + ' · ' + d.n + ' über die Nachbaraufgabe', geschickt: 'Finde alle geschickten Zerlegungen für ' + d.n + ' : ' + d.k, anzahl: 'Anzahl der Zerlegungen von ' + d.n + ' in der ' + d.k + 'er-Reihe', kreuz: 'Großes Malkreuz ' + d.x + ' · ' + d.y }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'geschickt') {
        cur.sel = [];
        const btns = d.cards.map((c, i) => h('button', { type: 'button', class: 'btn c5-card', 'aria-pressed': 'false', text: c.join(' + '), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }));
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(h('div', { class: 'c5-term', text: d.n + ' : ' + d.k }), h('div', { class: 'c5-cards', role: 'group' }, btns), note(d.n, d.k));
      } else if (k === 'kreuz') {
        const cell = (t2, cls) => h('div', { class: 'c5-cell ' + cls, text: t2 });
        cur.wrap.append(h('div', { class: 'c5-cross', style: '--c5-n:3', role: 'img', 'aria-label': 'Malkreuz ' + d.x + ' · ' + d.y }, cell('·', 'c5-head c5-corner'), cell('10', 'c5-head'), cell(String(d.ye), 'c5-head'), cell('10', 'c5-head'), cell('?', 'c5-prod'), cell('?', 'c5-prod'), cell(String(d.xe), 'c5-head'), cell('?', 'c5-prod'), cell('?', 'c5-prod')));
      } else if (k === 'anzahl') cur.wrap.append(h('div', { class: 'c5-term', text: d.n + ' = ? + ?' }), note(d.n, d.k));
      else cur.wrap.append(h('div', { class: 'c5-term', text: d.a + ' · ' + d.n + ' = ' + d.a + ' · ' + d.vars.m + ' − ' + d.a }));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  LA.app = { modes: { rechteck, malkreuz, zehner, teilen, notiz, kleckse, wettstreit: { free: wettstreit }, forscher, bruecke }, parts, mul, divi, mulCode, zettel, split };
})(typeof globalThis !== 'undefined' ? globalThis : this);
