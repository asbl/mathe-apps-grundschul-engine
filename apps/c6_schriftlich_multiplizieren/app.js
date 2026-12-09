/* C6 Schriftliche Multiplikation – App-Karte C6 in LERNAPPS_ERWEITERUNG.md (X4).
   Normalverfahren verstehen über das Malkreuz (C5): Teilprodukte stellengerecht, Überträge als gebündelte Stellenwerte;
   bei mehrstelligem zweitem Faktor eine Zeile je Ziffer, die Zeile endet unter ihrer Ziffer (rückt ein).
   Überträge: klein über der Ziffer des ersten Faktors (schulinterne Festlegung X6), nach Gebrauch durchgestrichen.
   Übungsformen: malkreuz · begleitet · selbst · zeilen · ueberschlag · kleckse · detektiv · duell (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const F = n => LA.fmt(n);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const digits = n => String(n).split('').reverse().map(Number);      // von rechts
  const STELLE = ['Einer', 'Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender'];

  /* ---------- Rechnen (ohne DOM) ---------- */
  /** Zeile a · d (einstellig): Ziffern von rechts, Übertrag je Stelle, Sprechweise je Schritt */
  function row(a, d) {
    const ds = digits(a), out = [], car = [0], say = [];
    for (let i = 0; i < ds.length; i++) {
      const p = ds[i] * d + car[i];
      out.push(p % 10); car.push(Math.floor(p / 10));
      say.push({ i, x: ds[i], d, c: car[i], p, w: p % 10, m: Math.floor(p / 10) });
    }
    if (car[ds.length]) out.push(...digits(car[ds.length]));
    return { value: a * d, digits: out, carry: car, say };
  }
  /** Normalverfahren a · b: eine Zeile je Ziffer von b (von links nach rechts geschrieben), die Zeile zur Stelle k ist a · d · 10^k */
  function model(a, b) {
    const bd = digits(b), rows = bd.map((d, k) => ({ d, k, value: a * d * 10 ** k, plain: a * d })).reverse();
    return { a, b, rows, p: a * b, multi: bd.filter(Boolean).length > 1 };      // · 40: eine Zeile (· 4, dann 0) – kein Zeilenschema
  }
  /** Zeilenwert im Schema: eingerückt ohne Nullen (Zeile endet unter ihrer Ziffer); mit Nullen wird auch angenommen */
  const rowOk = (r, x) => x === r.plain || x === r.value || (r.d === 0 && (x === 0 || x == null));
  /* typische Fehler (für die Diagnose, den Detektiv und die Tests) */
  const noCarry = (a, d) => Number(digits(a).map(x => (x * d) % 10).reverse().join(''));
  function carryFirst(a, d) {                    // Übertrag zuerst addiert, dann multipliziert: (4 + 2) · 7 statt 4 · 7 + 2
    const ds = digits(a), out = []; let c = 0;
    for (const x of ds) { const p = (x + c) * d; out.push(p % 10); c = Math.floor(p / 10); }
    if (c) out.push(...digits(c));
    return Number(out.reverse().join(''));
  }
  const zeroAsOne = (a, b) => { const bd = digits(b); return bd.reduce((s, d, k) => s + a * (d === 0 ? 1 : d) * 10 ** k, 0); };      // · 0 als · 1 (Ziffer 0 im zweiten Faktor)
  const zeroAsOneA = (a, d) => digits(a).reduce((s, x, i) => s + (x === 0 ? d : x * d) * 10 ** i, 0);                                 // 0 · d als d (Ziffer 0 im ersten Faktor)
  const noShift = (a, b) => model(a, b).rows.reduce((s, r) => s + r.plain, 0);                                                         // Zeilen nicht eingerückt
  /** Fehlertyp eines falschen Ergebnisses (Zeilen optional). rowsAns: Werte der Zeilen von oben (wie im Schema), sumAns: Ergebnis */
  function judgeMul(a, b, rowsAns, sumAns) {
    const m = model(a, b), p = m.p;
    if (sumAns === p && (!rowsAns || rowsAns.every((x, i) => rowOk(m.rows[i], x)))) return null;
    const x = sumAns;
    if (m.multi && x === noShift(a, b)) return 'ZEILE_NICHT_VERSCHOBEN';                     // Zeilen beim Addieren nicht eingerückt
    if (m.multi && rowsAns && rowsAns.every((v, i) => rowOk(m.rows[i], v)) && sumAns !== p) return 'ADD_ZEILEN';
    if (!m.multi && b % 10 === 0 && b > 9 && x * 10 === p) return 'ZEILE_NICHT_VERSCHOBEN';                        // · 40: die 0 vergessen
    if (digits(b).includes(0) && x === zeroAsOne(a, b)) return 'NULL_MULT';
    if (!m.multi) {
      if (digits(a).includes(0) && x === zeroAsOneA(a, b)) return 'NULL_MULT';
      if (x === noCarry(a, b)) return 'UEBERTRAG_VERGESSEN';
      if (x === carryFirst(a, b)) return 'UEBERTRAG_VOR_MULT';
      // eine Einmaleins-Aufgabe um eine Stufe daneben: Abstand d · 10^i
      if (digits(a).some((_, i) => Math.abs(x - p) === b * 10 ** i)) return 'EINMALEINS';
    } else if (rowsAns) {
      const bad = rowsAns.findIndex((v, i) => !rowOk(m.rows[i], v)), r = m.rows[bad];
      if (r && r.d > 0) { const v = rowsAns[bad], sub = judgeMul(a, r.d, null, v % 10 ** r.k === 0 && v >= 10 ** r.k ? v / 10 ** r.k : v); if (sub && sub !== 'ADD_ZEILEN') return sub; }
    }
    return undefined;
  }
  /** Sprechweise eines Schritts: „7 mal 4 Zehner sind 28 Zehner (plus 2): schreibe 8, merke 2 Hunderter“ */
  const sayStep = s => T((s.c ? 'say.c' : 'say') + (s.m ? '' : '.0'), { x: s.x, d: s.d, st: STELLE[s.i], p: s.p, c: s.c, w: s.w, m: s.m, nx: STELLE[s.i + 1] || '' });

  /* ---------- Aufgaben je Stufe ---------- */
  /** 1 HZE · E ohne Übertrag · 2 mit Übertrag · 3 TZHE · E bis 10 000 · 4 · Zehnerzahl · 5 · ZE · 6 · HZE bis 1 000 000 · 7 Sachaufgaben */
  function gen(level, lp, rng) {
    const Fp = lp === 'F';
    for (;;) {
      let a, b;
      if (level === 1) { a = rng.int(111, 444); b = rng.int(2, 3); if (digits(a).some(x => x * b >= 10)) continue; }
      else if (level === 2) { a = rng.int(112, Fp ? 499 : 999); b = rng.int(2, Fp ? 5 : 9); if (row(a, b).carry.filter(Boolean).length < 1) continue; }
      else if (level === 3) { a = rng.int(1012, 4999); b = rng.int(2, Fp ? 4 : 9); }
      else if (level === 4) { a = rng.int(112, 999); b = 10 * rng.int(2, Fp ? 5 : 9); }
      else if (level === 5) { a = rng.int(112, Fp ? 499 : 999); b = rng.int(12, Fp ? 39 : 99); if (b % 10 === 0) continue; }
      else if (level === 6) { a = rng.int(112, 999); b = rng.int(102, 999); if (b % 10 === 0) continue; }
      else { a = rng.int(112, 999); b = rng.int(2, 9); }
      const p = a * b;
      if (p > (level === 3 ? 9999 * 9 : 999999) || (level === 3 && a * b > 39996)) continue;
      return { a, b, p };
    }
  }
  /** Sachaufgaben (Stufe 7, Brücke E6): Text, Faktoren */
  const SACH = ['bus', 'kisten', 'saal', 'heft'];

  /* ---------- Darstellung: Karopapier-Schema ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'c6-mat' }), zone = h('div', { class: 'c6-zone', 'aria-live': 'polite' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx };
    ctx.onLeave(() => zone.remove());
    return cur;
  }
  /** Schema als Raster: Zeile 0 „a · b“, Übertragszeile (klein, über a), Teilproduktzeilen (enden unter ihrer Ziffer von b), Strich, Summe.
      slots: { rows: [Element|Text], sum: Element|Text }; opts.carry: Überträge zeigen (Lösung); opts.hl: Stelle von a hervorheben */
  function scheme(m, slots, opts) {
    const o = opts || {}, as = String(m.a), bs = String(m.b), pad = Math.max(0, String(m.p).length - (as.length + 1 + bs.length) + 1), W = pad + as.length + 1 + bs.length + 1;
    const grid = h('div', { class: 'c6-scheme', style: '--c6-w:' + W, role: 'group', 'aria-label': T('scheme', { a: m.a, b: m.b }) });
    const put = (r, c, content, cls) => { const el = h('span', { class: 'c6-c ' + (cls || ''), style: 'grid-row:' + r + ';grid-column:' + c }); if (content != null) el.append(content); grid.append(el); return el; };
    // Überträge klein über dem ersten Faktor (nur in Lösung/Hilfe)
    const c0 = 1 + pad;                                   // Spalte vor der ersten Ziffer von a
    if (o.carry && !m.multi && m.b < 10) { const car = row(m.a, m.b).carry; for (let i = 1; i < car.length; i++) if (car[i] && i < as.length) put(1, c0 + as.length - i, String(car[i]), 'c6-carry' + (o.used ? ' is-used' : '')); }      // klein über der nächsten Ziffer von a (X6)
    [...as].forEach((ch, i) => put(2, c0 + 1 + i, ch, 'c6-dig' + (o.hl != null && as.length - 1 - i === o.hl ? ' is-hl' : '')));
    put(2, c0 + 1 + as.length, '·', 'c6-op');
    [...bs].forEach((ch, i) => put(2, c0 + 2 + as.length + i, ch, 'c6-dig' + (o.hlb === i ? ' is-hlb' : '')));
    put(3, '1 / span ' + W, null, 'c6-line');
    let r = 4;
    /** Zahl ziffernweise ins Karo, letzte Ziffer in Spalte end (sonst eine Lücke über die Breite) */
    const line = (rr, end, content, cls) => {
      if (typeof content === 'number') { const t = String(content); [...t].forEach((ch, k) => put(rr, end - t.length + 1 + k, ch, 'c6-dig c6-sold ' + cls)); return; }
      put(rr, '1 / ' + (end + 1), content, 'c6-rowslot ' + cls);
    };
    const last = c0 + 1 + as.length + bs.length;
    if (m.multi) m.rows.forEach((rw, i) => { line(r, last - rw.k, slots.rows[i], 'c6-row' + i); r++; });
    if (m.multi) { put(r, '1 / span ' + W, null, 'c6-line'); r++; }
    line(r, last, slots.sum, 'c6-sumslot');
    return grid;
  }
  /** Malkreuz zu a · b (Teile von a in den Spalten, Teile von b in den Zeilen); Zeilen farbig wie die Zeilen im Schema */
  function malkreuz(a, b, filled) {
    const pa = digits(a).map((x, i) => x * 10 ** i).reverse().filter(Boolean), pb = digits(b).map((x, i) => x * 10 ** i).reverse().filter(Boolean);
    const cell = (c, cls) => h('div', { class: 'c6-kc ' + (cls || '') }, c == null ? '' : String(c));
    return h('div', { class: 'c6-kreuz', style: '--c6-n:' + (pa.length + 1), role: 'img', 'aria-label': T('kreuz', { a, b }) },
      cell('·', 'c6-kh'), pa.map(x => cell(F(x), 'c6-kh')),
      pb.flatMap((y, j) => [cell(F(y), 'c6-kh')].concat(pa.map(x => cell(filled ? F(x * y) : '', 'c6-kp c6-row' + j)))));
  }
  /** Lücken (Ziffernblock) an die Stellen des Schemas setzen */
  function slotsInto(entry, n, submit, maxLen, targets) {
    const tpl = range(1, n).map(() => ['_']); tpl.maxLen = maxLen;
    const api = LA.inputs.slots(entry, n, rows => submit(rows.map(r => r[0])), null, tpl), box = entry.querySelector('.slots'), slots = [...box.querySelectorAll('.slot')];
    slots.forEach((s, i) => { if (targets[i]) targets[i].replaceChildren(s); });
    box.hidden = true;
    const sol = api.solution; api.solution = t => sol([t.solution]);
    api.mark = k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); };
    return api;
  }
  const slotEl = cls => h('span', { class: 'c6-slot ' + (cls || '') });

  /* ---------- gemeinsame Rechenaufgabe ---------- */
  function calcTask(id, level, lp, rng, promptKey) {
    const d = gen(level, lp, rng), m = model(d.a, d.b), est = round1(d.a) * round1(d.b);
    const zeile = r => T(r.k === 0 ? 'h2.zeile' : r.k === 1 ? 'h2.zeile1' : 'h2.zeilek', { a: F(d.a), d: r.d, w: F(r.plain), v: F(r.value), k: r.k });
    const v = { a: F(d.a), b: F(d.b), p: F(d.p), ra: F(round1(d.a)), rb: F(round1(d.b)), zeilen: m.rows.filter(r => r.d).map(zeile).join(' '), summe: m.rows.filter(r => r.d).map(r => F(r.value)).join(' + '), rows: m.rows.map(r => F(r.value)).join(' + '), est: F(est), plain: m.rows.map(r => r.plain).join(', '), b1: String(d.b).replace(/0+$/, ''), z: (String(d.b).match(/0+$/) || [''])[0] };
    const sol = m.multi ? m.rows.map(r => r.plain).concat([d.p]) : [d.p];
    return { key: id + d.a + 'x' + d.b, prompt: T(promptKey || 'p.calc', v), data: { a: d.a, b: d.b, p: d.p, multi: m.multi, level, est, vars: v }, answerType: 'component', solution: sol,
      hints: [hint(1, m.multi ? 'h1.multi' : d.b % 10 === 0 ? 'h1.zehner' : 'h1', v, { kreuz: true }), hint(2, m.multi ? 'h2.multi' : 'h2', v, { show: true })], meta: { ab: 'I', competence: m.multi ? 'mehrstellig' : 'einstellig' } };
  }
  const round1 = n => { const p = 10 ** (String(n).length - 1); return Math.floor((n + p / 2) / p) * p; };
  function calcCheck(task, ans) {
    const d = task.data, a = ans || [], m = model(d.a, d.b);
    const rows = m.multi ? a.slice(0, m.rows.length) : null, sum = a[a.length - 1];
    if (sum === d.p && (!m.multi || m.rows.every((r, i) => rowOk(r, a[i])))) return res(true);
    return res(false, judgeMul(d.a, d.b, rows, sum));
  }
  function calcRender(task, ctx, opts) {
    const d = task.data, m = model(d.a, d.b), o = opts || {};
    mount(task.__stage, ctx);
    cur.targets = (m.multi ? m.rows.map((r, i) => slotEl('c6-row' + i)) : []).concat([slotEl('c6-sumc')]);
    cur.box = h('div', { class: 'c6-views' });
    cur.schemeHost = h('div', { class: 'c6-schemehost' });
    cur.schemeHost.append(scheme(m, { rows: cur.targets.slice(0, -1), sum: cur.targets[cur.targets.length - 1] }, o));
    cur.box.append(cur.schemeHost);
    if (o.kreuz) cur.box.prepend(malkreuz(d.a, d.b, true));
    cur.wrap.append(cur.box);
  }
  function showSolution(task) {
    const d = task.data, m = model(d.a, d.b);
    cur.schemeHost.replaceChildren(scheme(m, { rows: m.rows.map(r => r.plain), sum: d.p }, { carry: true, used: true }));
  }
  const calcBase = id => ({
    check: calcCheck,
    brief: ans => (ans || []).join(' | '),
    solve: task => task.solution,
    label: task => task.data.a + ' · ' + task.data.b,
    praise: task => T('ok', task.data.vars),
    input: (entry, task, submit) => slotsInto(entry, task.solution.length, submit, 7, cur.targets),
    applyHint(hi, task) {
      const a = hi.action || {};
      if (a.kreuz && !cur.box.querySelector('.c6-kreuz')) cur.box.prepend(malkreuz(task.data.a, task.data.b, true));
      if (a.show) showSolution(task);
    },
    resultText: resultText(id)
  });

  /* =====================================================================================================
     1  Vom Malkreuz zum Schema (P1/P2): Malkreuz fertig, Teilprodukte farbgleich – das Ergebnis im Schema eintragen
     ===================================================================================================== */
  const malkreuzMode = Object.assign(calcBase('malkreuz'), {
    generate: (level, lp, rng) => calcTask('mk', level, lp, rng, 'p.kreuz'),
    render(stage, task, ctx) { task.__stage = stage; calcRender(task, ctx, { kreuz: true }); }
  });

  /* =====================================================================================================
     2  Begleitet rechnen (P2): Schritt für Schritt mit Sprechweise, die aktuelle Stelle ist in Schema und Malkreuz markiert
     ===================================================================================================== */
  const begleitet = Object.assign(calcBase('begleitet'), {
    generate: (level, lp, rng) => calcTask('be', level, lp, rng, 'p.begleitet'),
    render(stage, task, ctx) {
      task.__stage = stage; calcRender(task, ctx, {});
      const d = task.data, steps = row(d.a, d.b).say, list = h('ol', { class: 'c6-steps' }), btn = h('button', { type: 'button', class: 'btn c6-next', text: T('step.next') });
      let i = -1;
      const go = () => {
        i = Math.min(i + 1, steps.length - 1);
        list.append(h('li', { text: sayStep(steps[i]) }));
        cur.schemeHost.querySelectorAll('.c6-dig.is-hl').forEach(e => e.classList.remove('is-hl'));
        const digs = [...cur.schemeHost.querySelectorAll('.c6-dig')].slice(0, String(d.a).length); const el = digs[digs.length - 1 - steps[i].i]; if (el) el.classList.add('is-hl');
        if (i >= steps.length - 1) btn.hidden = true;
        LA.app.step = i;
      };
      btn.onclick = go;
      cur.box.append(h('div', { class: 'c6-guide' }, btn, list));      // neben dem Schema: rechts bleiben Auftrag und Ziffernblock
      go();
    }
  });

  /* =====================================================================================================
     3  Selbst rechnen (P4) · 4  Zeile für Zeile (mehrstellig) · 7 Sachaufgaben
     ===================================================================================================== */
  const selbst = Object.assign(calcBase('selbst'), {
    generate(level, lp, rng) {
      if (level !== 7) return calcTask('se', level, lp, rng);
      const t = calcTask('se', 7, lp, rng), s = rng.pick(SACH), v = Object.assign({}, t.data.vars);
      t.prompt = T('sach.' + s, v); t.kind = s; t.key = 'sa' + s + t.data.a + 'x' + t.data.b; t.meta.competence = 'einstellig';
      return t;
    },
    render(stage, task, ctx) { task.__stage = stage; calcRender(task, ctx, {}); }
  });
  const zeilen = Object.assign(calcBase('zeilen'), {
    generate: (level, lp, rng) => calcTask('ze', level, lp, rng, 'p.zeilen'),
    render(stage, task, ctx) { task.__stage = stage; calcRender(task, ctx, {}); }
  });

  /* =====================================================================================================
     5  Überschlag zuerst (P4, AB II): erst überschlagen, dann rechnen – beides muss passen
     ===================================================================================================== */
  const ueberschlag = Object.assign(calcBase('ueberschlag'), {
    generate(level, lp, rng) { const t = calcTask('ue', level, lp, rng, 'p.ueberschlag'); t.solution = [t.data.est].concat(t.solution); t.meta.ab = 'II'; t.hints[0] = hint(1, 'h1.ue', t.data.vars, {}); return t; },
    check(task, ans) {
      const d = task.data, a = ans || [];
      if (a[0] !== d.est) return res(false, 'UEBERSCHLAG_FALSCH');
      return calcCheck(Object.assign({}, task, { solution: task.solution.slice(1) }), a.slice(1));
    },
    render(stage, task, ctx) {
      task.__stage = stage; calcRender(task, ctx, {});
      cur.estSlot = slotEl('c6-est'); cur.targets.unshift(cur.estSlot);
      cur.wrap.prepend(h('div', { class: 'c6-estrow' }, h('span', { text: T('est.label', task.data.vars) }), cur.estSlot));
    }
  });

  /* =====================================================================================================
     6  Ziffern-Kleckse (P4, AB II): fehlende Ziffer im ersten Faktor oder im Ergebnis
     ===================================================================================================== */
  const kleckse = {
    generate(level, lp, rng) {
      for (;;) {
        const d = gen(Math.min(level, 3), lp, rng), where = rng.pick(['faktor', 'ergebnis']), s = String(where === 'faktor' ? d.a : d.p), i = rng.int(0, s.length - 1), x = Number(s[i]);
        if (where === 'faktor' && i === 0) continue;
        // eindeutig: keine andere Ziffer passt
        const fits = range(0, 9).filter(y => { const t = s.slice(0, i) + y + s.slice(i + 1); return where === 'faktor' ? Number(t) * d.b === d.p : Number(t) === d.a * d.b; });
        if (fits.length !== 1) continue;
        const shown = s.slice(0, i) + '▢' + s.slice(i + 1), v = { a: where === 'faktor' ? shown : F(d.a), b: d.b, p: where === 'ergebnis' ? shown : F(d.p), x };
        return { key: 'kl' + where + d.a + 'x' + d.b + ':' + i, kind: where, prompt: T('kl.p'), data: Object.assign({ where, i, x, shown, vars: v }, d), answerType: 'number', solution: x, maxLen: 1,
          hints: [hint(1, 'kl.h1.' + where, v, {}), hint(2, 'kl.h2', v, {})], meta: { ab: 'II', competence: 'einstellig' } };
      }
    },
    check: (task, ans) => res(Number(ans) === task.solution),
    solve: task => task.solution,
    label: task => 'Klecks: ' + task.data.vars.a + ' · ' + task.data.b + ' = ' + task.data.vars.p,
    praise: task => T('kl.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'c6-term', text: task.data.vars.a + ' · ' + task.data.b + ' = ' + task.data.vars.p })); },
    resultText: resultText('kleckse')
  };

  /* =====================================================================================================
     7  Fehlerdetektiv (P4, AB II): Was ist hier passiert?
     ===================================================================================================== */
  const DETEKTIV = ['UEBERTRAG_VERGESSEN', 'UEBERTRAG_VOR_MULT', 'ZEILE_NICHT_VERSCHOBEN', 'NULL_MULT'];
  function wrongFor(type, a, b) {
    if (type === 'UEBERTRAG_VERGESSEN') return noCarry(a, b);
    if (type === 'UEBERTRAG_VOR_MULT') return carryFirst(a, b);
    if (type === 'ZEILE_NICHT_VERSCHOBEN') return noShift(a, b);
    if (type === 'NULL_MULT') return digits(b).length > 1 ? zeroAsOne(a, b) : zeroAsOneA(a, b);
    return null;
  }
  const detektiv = {
    generate(level, lp, rng) {
      for (;;) {
        const type = rng.pick(DETEKTIV);
        let a, b;
        if (type === 'ZEILE_NICHT_VERSCHOBEN') { a = rng.int(112, 999); b = rng.int(12, 99); if (b % 10 === 0) continue; }
        else if (type === 'NULL_MULT') { if (rng.chance(0.5)) { a = rng.int(112, 999); b = rng.int(2, 9) * 100 + rng.int(1, 9); } else { a = rng.int(1, 9) * 100 + rng.int(1, 9); b = rng.int(2, 9); } }
        else { a = rng.int(112, 999); b = rng.int(3, 9); }
        const shown = wrongFor(type, a, b);
        if (shown == null || shown === a * b || judgeMul(a, b, null, shown) !== type) continue;       // das gezeigte Ergebnis passt eindeutig zu diesem Fehler
        const order = rng.shuffle(DETEKTIV.slice()).slice(0, 3); if (!order.includes(type)) order[rng.int(0, 2)] = type;
        const v = { a: F(a), b: F(b), shown: F(shown), p: F(a * b) };
        return { key: 'de' + type + a + 'x' + b, kind: type, prompt: T('de.p', v), data: { a, b, shown, type, vars: v }, answerType: 'choice', solution: type,
          choices: order.map(c => ({ value: c, label: T('err.' + c) })), hints: [hint(1, 'de.h1', v, {}), hint(2, 'de.h2.' + type, v, {})], meta: { ab: 'II', competence: 'fehler' } };
      }
    },
    check: (task, ans) => res(ans === task.solution),
    solve: task => task.solution,
    label: task => 'Detektiv: ' + task.data.a + ' · ' + task.data.b + ' = ' + task.data.shown + ' (' + task.data.type + ')',
    praise: task => T('de.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.wrap.append(h('div', { class: 'c6-file' }, h('div', { class: 'c6-fhead', text: T('de.file') }), h('div', { class: 'c6-term', text: d.vars.a + ' · ' + d.vars.b + ' = ' + d.vars.shown }))); },
    resultText: resultText('detektiv')
  };

  /* =====================================================================================================
     9  Produkt-Forscher (Fuchs, AB III)
     ===================================================================================================== */
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(['gross', 'klein', 'null']), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'null') {
        const d = rng.int(2, 9) * 10, a = rng.int(112, 999), order = rng.shuffle(['a', 'b', 'c']), v = { a: F(a), z: d, t: d / 10 };
        return { key: 'null' + a + ':' + d + order.join(''), kind, prompt: T('fo.null.p', v), data: { a, d, vars: v }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.null.' + o, v) })), hints: [hint(1, 'fo.null.h1', v, {}), hint(2, 'fo.null.h2', v, {})], meta };
      }
      const ds = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).sort((x, y) => x - y);
      // unabhängig von einer Regel: alle Anordnungen ZE · ZE durchprobieren
      let best = null;
      const perms = arr => (arr.length < 2 ? [arr] : arr.flatMap((x, i) => perms(arr.slice(0, i).concat(arr.slice(i + 1))).map(r => [x].concat(r))));
      for (const p of perms(ds)) { const x = 10 * p[0] + p[1], y = 10 * p[2] + p[3], q = x * y; if (!best || (kind === 'gross' ? q > best.q : q < best.q)) best = { x: Math.max(x, y), y: Math.min(x, y), q }; }
      const v = { list: ds.join(', '), x: best.x, y: best.y, q: F(best.q) };
      return { key: kind + ds.join(''), kind, prompt: T('fo.' + kind + '.p', v), data: { ds, best, vars: v }, answerType: 'number', solution: best.q, maxLen: 4,
        hints: [hint(1, 'fo.' + kind + '.h1', v, {}), hint(2, 'fo.h2', v, {})], meta };
    },
    check: (task, ans) => (task.kind === 'null' ? res(ans === 'a') : res(Number(LA.unfmt(ans)) === task.solution)),
    solve: task => task.solution,
    label: task => (task.kind === 'null' ? 'Begründe die Null beim Malnehmen mit ' + task.data.d : (task.kind === 'gross' ? 'Größtes' : 'Kleinstes') + ' Produkt aus ' + task.data.ds.join(', ')),
    praise: task => T('fo.' + (task.kind === 'null' ? 'null' : 'pq') + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { mount(stage, ctx); if (task.kind !== 'null') cur.wrap.append(h('div', { class: 'c6-cards' }, task.data.ds.map(x => h('span', { class: 'c6-card', text: String(x) })))); else cur.wrap.append(h('div', { class: 'c6-term', text: task.data.vars.a + ' · ' + task.data.d })); },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     8  Größtes Produkt (zu zweit): Ziffernkarten ziehen und abwechselnd setzen: _ _ _ · _
     ===================================================================================================== */
  function duell(box, ctx) {
    box.classList.add('c6-duell');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), card = h('div', { class: 'c6-draw' }), boards = h('div', { class: 'c6-boards' }), ctrl = h('div', { class: 'c6-ctrl' });
    box.append(h('div', { class: 'c6-dtop' }, say, card, ctrl), boards);
    let st;
    const pub = () => { LA.app.duell = JSON.parse(JSON.stringify(st)); };
    const val = c => (c.every(x => x != null) ? Number(c.slice(0, 3).join('')) * c[3] : null);
    const draw = () => {
      boards.replaceChildren(...[0, 1].map(p => h('div', { class: 'c6-board' + (st.turn === p && !st.over ? ' is-turn' : '') }, h('div', { class: 'c6-bhead', text: T('du.kind', { p: p + 1 }) }),
        h('div', { class: 'c6-brow' }, st.cells[p].map((x, i) => h('button', { type: 'button', class: 'btn c6-bcell' + (i === 3 ? ' c6-bmul' : ''), text: x == null ? '' : String(x), 'aria-label': T('du.feld', { i: i + 1 }), disabled: st.over || st.turn !== p || x != null || st.digit == null, onclick: () => { st.cells[p][i] = st.digit; st.digit = null; st.turn = 1 - st.turn; finish(); } })).flatMap((b, i) => (i === 3 ? [h('span', { class: 'c6-dot', text: '·' }), b] : [b]))),
        h('div', { class: 'c6-bres', text: val(st.cells[p]) == null ? '' : '= ' + F(val(st.cells[p])) }))));
      card.textContent = st.digit == null ? '' : String(st.digit);
      ctrl.replaceChildren(st.over ? h('button', { type: 'button', class: 'btn btn-primary c6-new', text: T('du.neu'), onclick: start }) : h('button', { type: 'button', class: 'btn btn-primary c6-ziehen', text: T('du.ziehen'), disabled: st.digit != null, onclick: () => { st.digit = rng.int(1, 9); say.textContent = T('du.setzen', { p: st.turn + 1, d: st.digit }); draw(); } }));
      pub();
    };
    const finish = () => {
      if (st.cells.every(c => c.every(x => x != null))) {
        st.over = true; const v = st.cells.map(val); st.vals = v;
        say.textContent = v[0] === v[1] ? T('du.gleich', { a: F(v[0]) }) : T('du.sieg', { p: v[0] > v[1] ? 1 : 2, a: F(Math.max(...v)), b: F(Math.min(...v)) });
        LA.feedback.tone();
      } else say.textContent = T('du.zug', { p: st.turn + 1 });
      draw();
    };
    function start() { st = { cells: [[null, null, null, null], [null, null, null, null]], turn: 0, digit: null, over: false }; say.textContent = T('du.zug', { p: 1 }); draw(); }
    LA.shell.currentText = () => say.textContent;
    start();
  }

  LA.app = {
    sayStep, row, model, judgeMul, noCarry, carryFirst, zeroAsOne, zeroAsOneA, noShift, wrongFor, gen, round1,      // für Tests
    modes: { malkreuz: malkreuzMode, begleitet, selbst, zeilen, ueberschlag, kleckse, detektiv, duell: { free: duell }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
