/* A12 Große Zahlen und Runden – App-Karte A12 in LERNAPPS_ERWEITERUNG.md (X4).
   Runden als Entscheidung für den näheren Nachbarn am Zahlenstrahl; genau in der Mitte wird aufgerundet (X6).
   Übungsformen: kugel · runde · bereich · detektiv · sache · ueberschlag · galerie · duell (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, NL = LA.NumberLine;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const F = n => LA.fmt(n);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);

  /* ---------- Runden (ohne DOM) ---------- */
  const PLACES = [10, 100, 1000, 10000, 100000];
  const PNAME = { 10: 'Zehner', 100: 'Hunderter', 1000: 'Tausender', 10000: 'Zehntausender', 100000: 'Hunderttausender' };
  /** kaufmännisch: genau in der Mitte aufrunden (X6) */
  const round = (n, p) => Math.floor((n + p / 2) / p) * p;
  /** schrittweise runden: erst auf Zehner, dann Hunderter … bis p (der typische Fehler RUND_KETTE) */
  const chain = (n, p) => { let x = n; for (let q = 10; q <= p; q *= 10) x = round(x, q); return x; };
  /** Fehlertyp, wenn n auf p gerundet a ergibt */
  function roundError(n, p, a) {
    const r = round(n, p), down = Math.floor(n / p) * p;
    if (a === r || a == null || !isFinite(a)) return undefined;
    if (n % p === p / 2 && a === down) return 'RUND_MITTE';
    if (a === chain(n, p) && chain(n, p) !== r) return 'RUND_KETTE';
    if (a === down && r !== down) return 'RUND_ABSCHNEIDEN';
    if (a % p !== 0 && Math.floor(a / p) * p === r && a % p === n % p) return 'RUND_NULLEN';
    if (a % p !== 0 && Math.floor(a / p) * p === down && a % p === n % p && r === down) return 'RUND_NULLEN';
    if (PLACES.some(q => q !== p && a === round(n, q))) return 'RUND_STELLE';
    return undefined;
  }
  const LEVEL = { 1: { p: 10, lo: 101, hi: 999 }, 2: { p: 100, lo: 1001, hi: 9999 }, 3: { p: 1000, lo: 10001, hi: 99999 }, 4: { lo: 100001, hi: 999999 } };
  /** Zahl zum Runden auf p: manchmal genau die Mitte, manchmal eine Ketten-Falle (…4 mit 5 dahinter) */
  function pick(level, rng, p, opts) {
    const L = LEVEL[level], o = opts || {};
    for (;;) {
      let n = rng.int(L.lo, L.hi);
      const u = rng.next();
      if (u < (o.mitte != null ? o.mitte : 0.15)) n = Math.floor(n / p) * p + p / 2;
      else if (u < 0.15 + (o.kette != null ? o.kette : 0.2) && p >= 100) { const base = Math.floor(n / p) * p, tail = 0.45 * p + rng.int(0, p / 20 - 1); n = base + tail; }      // 4449 → 4450 → 4500
      if (n % p === 0 || n < L.lo || n > L.hi || round(n, p) > 1000000) continue;
      return n;
    }
  }
  const placeOf = (level, rng) => (LEVEL[level].p || rng.pick(PLACES));

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx, line) {
    const wrap = h('div', { class: 'a12-mat' }), zone = h('div', { class: 'a12-zone', 'aria-live': 'polite' });
    stage.append(wrap, zone);
    cur = { wrap, zone, stage, ctx, f: null };
    if (line) { cur.f = new NL(wrap, Object.assign({ tool: 'none' }, line)); ctx.onLeave(() => cur.f.destroy()); }
    return cur;
  }
  /** Strahl-Ausschnitt zwischen den Nachbarn mit markierter Mitte */
  const segment = (lo, hi) => ({ mode: 'line', min: lo, max: hi, unit: (hi - lo) / 10, labels: [lo, (lo + hi) / 2, hi] });
  const ball = (n, cls) => ({ id: 'n', label: n, cls: 'is-ball' + (cls ? ' ' + cls : '') });
  /** Kugel rollt zum näheren Nachbarn (genau in der Mitte nach rechts) */
  function roll(from, to) {
    const f = cur.f; if (!f) return;
    const t0 = performance.now(), dur = LA.reducedMotion() ? 0 : 700;
    const step = now => { if (!f.svg.isConnected) return; const k = dur ? Math.min(1, (now - t0) / dur) : 1, e = k * k * (3 - 2 * k); f.marks.n = from + (to - from) * e; f.render(); if (k < 1) requestAnimationFrame(step); else { f.marks.n = to; f.render(); LA.app.rolled = to; } };
    requestAnimationFrame(step);
  }
  /** Erklärung zum Fehler (Abnahme: Kettenrunden-Fehler wird erkannt und erklärt) */
  function explain(task, res) {
    const code = res && res.check && res.check.errorCode;
    if (!cur || !code || !LA.data.texts['why.' + code]) return;
    cur.zone.replaceChildren(h('p', { class: 'a12-why', text: T('why.' + code, task.data.vars) }));
  }

  /* =====================================================================================================
     1  Rollende Kugel (P1, AB I): Zu welchem Nachbarn rollt die Kugel?
     ===================================================================================================== */
  const kugel = {
    generate(level, lp, rng) {
      const p = placeOf(level, rng), n = pick(level, rng, p, { mitte: 0.2, kette: 0 }), lo = Math.floor(n / p) * p, hi = lo + p, r = round(n, p), mid = n === lo + p / 2;
      const vars = { n: F(n), lo: F(lo), hi: F(hi), r: F(r), stelle: PNAME[p], mid: F(lo + p / 2) };
      return { key: 'ku' + n + ':' + p, kind: mid ? 'mitte' : r === lo ? 'ab' : 'auf', prompt: T('ku.p', vars), data: { n, p, lo, hi, r, mid, vars }, answerType: 'choice', solution: r === lo ? 'lo' : 'hi',
        choices: [{ value: 'lo', label: T('ku.lo', vars) }, { value: 'hi', label: T('ku.hi', vars) }], wide: true,
        hints: [hint(1, 'ku.h1', vars, { mid: true }), hint(2, mid ? 'ku.h2.mitte' : 'ku.h2', vars, { roll: true })], meta: { ab: 'I', competence: 'runden' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, task.data.mid ? 'RUND_MITTE' : task.solution === 'hi' ? 'RUND_ABSCHNEIDEN' : undefined)),
    solve: task => task.solution,
    label: task => task.data.n + ' auf ' + task.data.vars.stelle + ': ' + task.data.r,
    praise: task => T(task.data.mid ? 'ku.ok.mitte' : 'ku.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, segment(d.lo, d.hi)); cur.f.cards = [ball(d.n)]; cur.f.marks = { n: d.n }; cur.f.active = null; cur.f.highlight(d.lo + d.p / 2); },
    applyHint(hi, task) { const d = task.data, a = hi.action || {}; if (a.mid) cur.f.highlight(d.lo + d.p / 2); if (a.roll) roll(d.n, d.r); },
    afterOk(task) { roll(task.data.n, task.data.r); },
    onResult: explain,
    example: (level, lp, rng) => kugel.generate(level, lp, rng),
    resultText: resultText('kugel')
  };

  /* =====================================================================================================
     2  Runde auf … (P4, AB I): gerundete Zahl eintippen; der Strahl zeigt die Nachbarn erst als Hilfe
     ===================================================================================================== */
  const runde = {
    generate(level, lp, rng) {
      const p = placeOf(level, rng), n = pick(level, rng, p), lo = Math.floor(n / p) * p, r = round(n, p);
      const vars = { n: F(n), stelle: PNAME[p], r: F(r), lo: F(lo), hi: F(lo + p), mid: F(lo + p / 2), ziffer: Math.floor(n / (p / 10)) % 10, kette: F(chain(n, p)) };
      return { key: 'ru' + n + ':' + p, kind: n % p === p / 2 ? 'mitte' : chain(n, p) !== r ? 'kette' : 'normal', prompt: T('ru.p', vars), data: { n, p, lo, r, level, vars }, answerType: 'number', solution: r, maxLen: 7,
        hints: [hint(1, 'ru.h1', vars, { line: true }), hint(2, 'ru.h2', vars, { roll: true })], meta: { ab: 'I', competence: 'runden' } };
    },
    check(task, a) { a = Number(LA.unfmt(a)); const d = task.data; return a === d.r ? res(true) : res(false, roundError(d.n, d.p, a)); },
    solve: task => task.solution,
    label: task => task.data.n + ' auf ' + task.data.vars.stelle + ' runden',
    praise: task => T('ru.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'a12-term', text: task.data.vars.n })); },
    showLine(task) { const d = task.data; if (cur.f) return; cur.wrap.replaceChildren(); cur.f = new NL(cur.wrap, Object.assign({ tool: 'none' }, segment(d.lo, d.lo + d.p))); cur.ctx.onLeave(() => cur.f && cur.f.destroy()); cur.f.cards = [ball(d.n)]; cur.f.marks = { n: d.n }; cur.f.active = null; cur.f.highlight(d.lo + d.p / 2); },
    applyHint(hi, task) { const a = hi.action || {}; runde.showLine(task); if (a.roll) roll(task.data.n, task.data.r); },
    afterOk(task) { runde.showLine(task); roll(task.data.n, task.data.r); },
    onResult: explain,
    example: (level, lp, rng) => runde.generate(level, lp, rng),
    resultText: resultText('runde')
  };

  /* =====================================================================================================
     3  Welche Zahlen werden zu …? (AB II): kleinste und größte Zahl eines Rundungsbereichs (eindeutige Grenzen)
     ===================================================================================================== */
  const bereich = {
    generate(level, lp, rng) {
      const p = rng.pick(lp === 'F' ? [10, 100] : [10, 100, 1000, 10000]), r = p * rng.int(lp === 'F' ? 2 : 11, Math.floor(999999 / p) > 990 ? 990 : Math.floor(999999 / p) - 1), lo = r - p / 2, hi = r + p / 2 - 1;
      const vars = { r: F(r), stelle: PNAME[p], lo: F(lo), hi: F(hi), mid1: F(r - p / 2), mid2: F(r + p / 2) };
      return { key: 'be' + r + ':' + p, prompt: T('be.p', vars), data: { r, p, lo, hi, vars }, answerType: 'slots', solution: [[lo, hi]],
        hints: [hint(1, 'be.h1', vars, { mids: true }), hint(2, 'be.h2', vars, { range: true })], meta: { ab: 'II', competence: 'bereich' } };
    },
    check(task, rows) {
      const d = task.data, [lo, hi] = rows[0];
      if (lo === d.lo && hi === d.hi) return res(true);
      if (lo === d.r && hi === d.r + d.p - 1) return res(false, 'RUND_ABSCHNEIDEN');
      if ((lo === d.lo + 1 || lo === d.lo) && (hi === d.hi + 1 || hi === d.hi)) return res(false, 'RUND_MITTE');      // Grenze an der Mitte falsch
      return res(false);
    },
    brief: rows => rows[0].join(' bis '),
    solve: task => task.solution,
    label: task => 'Bereich: auf ' + task.data.vars.stelle + ' gerundet ' + task.data.r,
    praise: task => T('be.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, { mode: 'line', min: d.r - d.p, max: d.r + d.p, unit: d.p / 10, labels: [d.r - d.p, d.r, d.r + d.p] }); cur.f.cards = [{ id: 'r', label: d.r, cls: 'is-target' }]; cur.f.marks = { r: d.r }; cur.f.active = null; cur.f.render(); },
    input(entry, task, submit) { const tpl = [['_', T('be.bis'), '_']]; tpl.maxLen = 7; const api = LA.inputs.slots(entry, 1, submit, null, tpl), sol = api.solution; api.solution = t => sol(t.solution); return api; },
    applyHint(hi, task) {
      const d = task.data, a = hi.action || {}, f = cur.f;
      if (a.mids) { f.o.labels = [d.r - d.p, d.r - d.p / 2, d.r, d.r + d.p / 2, d.r + d.p]; f.render(); }
      if (a.range) { f.cards.push({ id: 'lo', label: d.lo, cls: 'is-ok' }, { id: 'hi', label: d.hi, cls: 'is-ok' }); f.marks.lo = d.lo; f.marks.hi = d.hi; f.render(); }
    },
    onResult: explain,
    example: (level, lp, rng) => bereich.generate(level, lp, rng),
    resultText: resultText('bereich')
  };

  /* =====================================================================================================
     4  Richtig gerundet? (Detektiv, AB II): Behauptung prüfen – die Fehler sind die typischen Fehler
     ===================================================================================================== */
  const FALLEN = ['ok', 'RUND_ABSCHNEIDEN', 'RUND_NULLEN', 'RUND_KETTE', 'RUND_STELLE', 'RUND_MITTE'];
  function wrongClaim(n, p, type) {
    const r = round(n, p), down = Math.floor(n / p) * p;
    if (type === 'RUND_ABSCHNEIDEN') return r !== down ? down : null;
    if (type === 'RUND_NULLEN') { const x = r + n % p; return x !== n && x % p !== 0 ? x : null; }
    if (type === 'RUND_KETTE') return chain(n, p) !== r ? chain(n, p) : null;
    if (type === 'RUND_STELLE') { const q = p === 10 ? 100 : p / 10; const x = round(n, q); return x !== r ? x : null; }
    if (type === 'RUND_MITTE') return n % p === p / 2 ? down : null;
    return r;
  }
  const NAMES = ['Lina', 'Ben', 'Mia', 'Ali', 'Samet', 'Ida'];
  const detektiv = {
    generate(level, lp, rng) {
      for (;;) {
        const type = rng.pick(FALLEN), p = placeOf(level, rng), n = pick(level, rng, p, { mitte: type === 'RUND_MITTE' ? 1 : 0.1, kette: type === 'RUND_KETTE' ? 0.85 : 0.1 }), claim = wrongClaim(n, p, type);
        if (claim == null || claim > 1000000) continue;
        const r = round(n, p), ok = claim === r, vars = { name: rng.pick(NAMES), n: F(n), claim: F(claim), stelle: PNAME[p], r: F(r), kette: F(chain(n, p)) };
        return { key: 'de' + n + ':' + p + ':' + claim, kind: ok ? 'richtig' : type, prompt: T('de.p', vars), data: { n, p, claim, r, type, vars }, answerType: 'choice', solution: ok ? 'ja' : 'nein',
          choices: [{ value: 'ja', label: T('de.ja') }, { value: 'nein', label: T('de.nein') }],
          hints: [hint(1, 'de.h1', vars, {}), hint(2, ok ? 'de.h2.ok' : 'de.h2.' + type, vars, {})], meta: { ab: 'II', competence: 'runden' } };
      }
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, ans === 'ja' && task.data.type !== 'ok' ? task.data.type : undefined)),      // wer den Fehler übersieht, teilt ihn oft
    solve: task => task.solution,
    label: task => task.data.n + ' auf ' + task.data.vars.stelle + ' → ' + task.data.claim + ' (' + (task.solution === 'ja' ? 'richtig' : task.data.type) + ')',
    praise: task => T(task.solution === 'ja' ? 'de.ok.ja' : 'de.ok.nein', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'a12-term', text: task.data.vars.n + ' ≈ ' + task.data.vars.claim })); },
    onResult: explain,
    example: (level, lp, rng) => detektiv.generate(level, lp, rng),
    resultText: resultText('detektiv')
  };

  /* =====================================================================================================
     5  Runden im Alltag (AB II): Wann ist Runden sinnvoll? Auf welche Stelle?
     ===================================================================================================== */
  /** Sachsituationen: Text, Zahlbereich, sinnvolle Stelle */
  const SACHE = [
    { id: 'stadion', lo: 21000, hi: 79999, p: 1000 }, { id: 'stadt', lo: 120000, hi: 980000, p: 10000 }, { id: 'weg', lo: 120, hi: 980, p: 10 },
    { id: 'auto', lo: 12100, hi: 48900, p: 1000 }, { id: 'besucher', lo: 1200, hi: 9800, p: 100 }, { id: 'buch', lo: 110, hi: 690, p: 10 }
  ];
  const EXAKT = ['kasse', 'telefon', 'pin', 'hausnummer', 'bus'], RUND = ['zeitung', 'schaetzen', 'erzaehlen'];
  const sache = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || (rng.chance(0.65) ? 'zahl' : 'wann');
      if (kind === 'wann') {
        const good = rng.pick(RUND), bad = rng.shuffle(EXAKT.slice()).slice(0, 2), order = rng.shuffle([good].concat(bad)), vars = { good: T('sa.w.' + good) };
        return { key: 'sw' + order.join('-'), kind, prompt: T('sa.p.wann'), data: { good, order, vars }, answerType: 'choice', solution: good,
          choices: order.map(c => ({ value: c, label: T('sa.w.' + c) })), hints: [hint(1, 'sa.h1.wann', vars, {}), hint(2, 'sa.h2.wann', vars, {})], meta: { ab: 'II', competence: 'anwenden' } };
      }
      const s = rng.pick(SACHE), p = s.p;
      let n; do n = rng.int(s.lo, s.hi); while (n % p === 0);
      const r = round(n, p), vars = { n: F(n), r: F(r), stelle: PNAME[p], kette: F(chain(n, p)) };
      return { key: 'sz' + s.id + n, kind: s.id, prompt: T('sa.p.' + s.id, vars), data: { n, p, r, vars }, answerType: 'number', solution: r, maxLen: 7,
        hints: [hint(1, 'sa.h1', vars, {}), hint(2, 'sa.h2', vars, {})], meta: { ab: 'II', competence: 'anwenden' } };
    },
    check(task, a) {
      if (task.data.good) return res(a === task.solution);
      a = Number(LA.unfmt(a)); const d = task.data; return a === d.r ? res(true) : res(false, roundError(d.n, d.p, a));
    },
    solve: task => task.solution,
    label: task => (task.data.good ? 'Wann runden: ' + task.data.good : 'Sachsituation ' + task.kind + ': ' + task.data.n + ' → ' + task.data.r),
    praise: task => T(task.data.good ? 'sa.ok.wann' : 'sa.ok', task.data.vars),
    variant: (task, rng, lp) => sache.generate(task.level, lp, rng, task.kind === 'wann' ? 'wann' : 'zahl'),
    render(stage, task, ctx) { mount(stage, ctx); if (!task.data.good) cur.wrap.append(h('div', { class: 'a12-term', text: task.data.vars.n })); },
    onResult: explain,
    example: (level, lp, rng) => sache.generate(level, lp, rng, 'zahl'),
    resultText: resultText('sache')
  };

  /* =====================================================================================================
     6  Überschlag-Schnellrunde (AB I/II, Brücke B7): beide Zahlen runden, dann rechnen
     ===================================================================================================== */
  const ueberschlag = {
    generate(level, lp, rng) {
      const p = level === 2 ? 100 : level === 3 ? 1000 : 10000, L = LEVEL[level], plus = rng.chance(0.55);
      for (;;) {
        const a = rng.int(L.lo, L.hi), b = rng.int(Math.floor(L.lo / 2), Math.floor(L.hi / 2)), ra = round(a, p), rb = round(b, p), s = plus ? ra + rb : ra - rb;
        if (a % p === 0 || b % p === 0 || s <= 0 || s > 1000000 || (!plus && b >= a)) continue;
        const op = plus ? '+' : '−', ka = chain(a, p), kb = chain(b, p), vars = { a: F(a), b: F(b), ra: F(ra), rb: F(rb), s: F(s), op, stelle: PNAME[p], kette: F(ka) + ' ' + op + ' ' + F(kb) };
        return { key: 'ue' + a + op + b, kind: plus ? 'plus' : 'minus', prompt: T('ue.p', vars), data: { a, b, p, ra, rb, s, plus, vars }, answerType: 'number', solution: s, maxLen: 7,
          hints: [hint(1, 'ue.h1', vars, {}), hint(2, 'ue.h2', vars, {})], meta: { ab: level === 4 ? 'II' : 'I', competence: 'anwenden' } };
      }
    },
    check(task, x) {
      x = Number(LA.unfmt(x)); const d = task.data, calc = (u, v) => (d.plus ? u + v : u - v);
      if (x === d.s) return res(true);
      if (x === calc(chain(d.a, d.p), chain(d.b, d.p))) return res(false, 'RUND_KETTE');
      if (x === calc(Math.floor(d.a / d.p) * d.p, Math.floor(d.b / d.p) * d.p)) return res(false, 'RUND_ABSCHNEIDEN');
      return res(false, x === calc(d.a, d.b) ? undefined : PLACES.some(q => q !== d.p && x === calc(round(d.a, q), round(d.b, q))) ? 'RUND_STELLE' : undefined);
    },
    solve: task => task.solution,
    label: task => 'Überschlag ' + task.data.a + ' ' + task.data.vars.op + ' ' + task.data.b,
    praise: task => T('ue.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'a12-term', text: task.data.vars.a + ' ' + task.data.vars.op + ' ' + task.data.vars.b + ' ≈ ?' })); },
    onResult: explain,
    example: (level, lp, rng) => ueberschlag.generate(level, lp, rng),
    resultText: resultText('ueberschlag')
  };

  /* =====================================================================================================
     7  Millionen-Galerie (AB II): Stützpunkte zur Größenvorstellung – drei Größenordnungen zur Wahl
     ===================================================================================================== */
  /** Stützpunkt, ungefähre Zahl, drei Größenordnungen zur Wahl (alle bis 1 000 000) */
  const GALERIE = [['klasse', 25, [25, 250, 2500]], ['schule', 300, [30, 300, 3000]], ['fest', 1000, [100, 1000, 10000]], ['dorf', 3000, [300, 3000, 30000]], ['stadion', 50000, [5000, 50000, 500000]],
    ['grossstadt', 1000000, [10000, 100000, 1000000]], ['buch', 300, [30, 300, 3000]], ['tag', 86400, [8640, 86400, 864000]], ['haare', 100000, [1000, 10000, 100000]], ['schritte', 10000, [1000, 10000, 100000]], ['herz', 100000, [10000, 100000, 1000000]]];
  const galerie = {
    generate(level, lp, rng) {
      const [id, c, three] = rng.pick(GALERIE), wrong = three.filter(x => x !== c), opts = { a: c, b: wrong[0], c: wrong[1] }, order = rng.shuffle(['a', 'b', 'c']), vars = { item: T('ga.' + id), n: F(c) };
      return { key: 'ga' + id + order.join(''), prompt: T('ga.p', vars), data: { id, c, opts, order, vars }, answerType: 'choice', solution: 'a',
        choices: order.map(o => ({ value: o, label: T('ga.etwa', { n: F(opts[o]) }) })), hints: [hint(1, 'ga.h1.' + id, vars, {}), hint(2, 'ga.h2', vars, {})], meta: { ab: 'II', competence: 'groesse' } };
    },
    check: (task, ans) => res(ans === 'a'),
    solve: task => task.solution,
    label: task => 'Galerie: ' + task.data.id,
    praise: task => T('ga.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'a12-card', text: task.data.vars.item })); },
    example: (level, lp, rng) => galerie.generate(level, lp, rng),
    resultText: resultText('galerie')
  };

  /* =====================================================================================================
     9  Runden-Fuchs (AB III)
     ===================================================================================================== */
  const SEK = [[1000, 'min17'], [100000, 'tag1'], [1000000, 'tag12']];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || (rng.chance(0.7) ? 'doppelt' : 'sekunden'), meta = { ab: 'III', competence: 'bereich' };
      if (kind === 'sekunden') {
        const [n, right] = rng.pick(SEK), opts = [right].concat(rng.shuffle(['min17', 'tag1', 'tag12', 'jahr1'].filter(x => x !== right)).slice(0, 2)), vars = { n: F(n), ans: T('fo.s.' + right) };
        return { key: 'sek' + n + opts.join(''), kind, prompt: T('fo.sek.p', vars), data: { n, right, vars }, answerType: 'choice', solution: right,
          choices: rng.shuffle(opts).map(o => ({ value: o, label: T('fo.s.' + o) })), hints: [hint(1, 'fo.sek.h1', vars, {}), hint(2, 'fo.sek.h2.' + right, vars, {})], meta };
      }
      for (;;) {
        const x = rng.int(10500, 989499), [p1, p2] = rng.pick([[1000, 100], [10000, 1000], [100, 10]]), a = round(x, p1), b = round(x, p2);
        const lo = Math.max(a - p1 / 2, b - p2 / 2), hi = Math.min(a + p1 / 2 - 1, b + p2 / 2 - 1);
        if (lo > hi || a === b) continue;
        const vars = { a: F(a), b: F(b), s1: PNAME[p1], s2: PNAME[p2], lo: F(lo), hi: F(hi) };
        return { key: 'dp' + a + ':' + b, kind, prompt: T('fo.dp.p', vars), data: { a, b, p1, p2, lo, hi, vars }, answerType: 'slots', solution: [[lo, hi]],
          hints: [hint(1, 'fo.dp.h1', vars, {}), hint(2, 'fo.dp.h2', vars, {})], meta };
      }
    },
    check(task, ans) {
      if (task.kind === 'sekunden') return res(ans === task.solution);
      const d = task.data, [lo, hi] = ans[0];
      if (lo === d.lo && hi === d.hi) return res(true);
      return res(false, (lo === d.lo + 1 || hi === d.hi + 1) ? 'RUND_MITTE' : undefined);
    },
    brief: ans => (Array.isArray(ans) ? ans[0].join(' bis ') : ans),
    solve: task => task.solution,
    label: task => (task.kind === 'sekunden' ? 'Wie lange dauern ' + task.data.n + ' Sekunden?' : 'Auf ' + task.data.vars.s1 + ' ' + task.data.a + ', auf ' + task.data.vars.s2 + ' ' + task.data.b),
    praise: task => T('fo.' + (task.kind === 'sekunden' ? 'sek' : 'dp') + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { mount(stage, ctx); },
    input(entry, task, submit) {
      if (task.kind === 'sekunden') return undefined;
      const tpl = [['_', T('be.bis'), '_']]; tpl.maxLen = 7; const api = LA.inputs.slots(entry, 1, submit, null, tpl), sol = api.solution; api.solution = t => sol(t.solution); return api;
    },
    onResult: explain,
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     8  Rundungs-Duell (zu zweit): Ziffernkarten zu einer Zahl legen, die auf die Zielzahl gerundet wird
     ===================================================================================================== */
  function duell(box, ctx) {
    box.classList.add('a12-duell');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), goal = h('div', { class: 'a12-term' }), built = h('div', { class: 'a12-built', 'aria-live': 'polite' }), cards = h('div', { class: 'a12-cards', role: 'group' }), ctrl = h('div', { class: 'a12-ctrl' }), score = h('p', { class: 'a12-score' });
    box.append(say, goal, built, cards, ctrl, score);
    let st;
    const pub = () => { LA.app.duell = JSON.parse(JSON.stringify(st)); };
    const newRound = () => {
      let digits, x; do { digits = [0, 1, 2].map(() => rng.int(0, 9)).concat([rng.int(1, 9), rng.int(0, 9)]); const perm = rng.shuffle(digits.slice()); if (perm[0] === 0) continue; x = Number(perm.join('')); } while (!x);
      const p = rng.pick([100, 1000]), target = round(x, p);
      st = Object.assign(st || { turn: 0, points: [0, 0], round: 0 }, { digits: rng.shuffle(digits), used: [], p, target, phase: 'play' });
      st.round++;
      draw();
    };
    const value = () => Number(st.used.map(i => st.digits[i]).join('') || '0');
    const draw = () => {
      say.textContent = T('du.turn', { p: st.turn + 1 });
      goal.textContent = T('du.goal', { stelle: PNAME[st.p], t: F(st.target) });
      built.textContent = st.used.length ? F(value()) : '_ _ _ _ _';
      cards.replaceChildren(...st.digits.map((d, i) => h('button', { type: 'button', class: 'btn a12-digit', text: String(d), disabled: st.used.includes(i) || st.phase !== 'play', 'aria-label': T('du.card', { d }), onclick: () => { if (st.used.length === 0 && d === 0) { say.textContent = T('du.zero'); return; } st.used.push(i); draw(); } })));
      ctrl.replaceChildren(
        h('button', { type: 'button', class: 'btn', text: T('du.back'), disabled: !st.used.length || st.phase !== 'play', onclick: () => { st.used.pop(); draw(); } }),
        st.phase === 'play' ? h('button', { type: 'button', class: 'btn btn-primary a12-check', text: T('du.check'), disabled: st.used.length !== 5, onclick: check }) : h('button', { type: 'button', class: 'btn btn-primary a12-next', text: T('du.next'), onclick: () => { st.turn = 1 - st.turn; newRound(); } }));
      score.textContent = T('du.score', { a: st.points[0], b: st.points[1] });
      pub();
    };
    const check = () => {
      const x = value(), r = round(x, st.p), good = r === st.target;
      if (good) { st.points[st.turn]++; LA.feedback.tone(); }
      st.phase = 'done';
      draw();
      say.textContent = T(good ? 'du.right' : 'du.wrong', { p: st.turn + 1, x: F(x), r: F(r), stelle: PNAME[st.p], t: F(st.target) });
      pub();
    };
    LA.shell.currentText = () => say.textContent;
    newRound();
  }

  LA.app = {
    round, chain, roundError, wrongClaim, PLACES, PNAME, SACHE, GALERIE,      // für Tests
    modes: { kugel, runde, bereich, detektiv, sache, ueberschlag, galerie, duell: { free: duell }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
