/* A5 Zahlenstrahl (Zahlenreihe bis 20, Strahl bis 100 und 1000, Ausschnitte) – App-Karte A5 in LERNAPPS.md.
   Übungsformen: frei · ablesen · setzen · nachbarn · ordnen · schritte · springen · schaetzen · versteck · raetsel · forscher
   W-A5 (Klasse 1): Stufe 12 „Zahlenreihe bis 10 mit Bildkarten“ (Spezifikation: s0) (vor Stufe 1) – Würfelbilder an die passende Zahl legen; wird vorgelesen. */
(function (g) {
  'use strict';
  const LA = g.LA, NL = LA.NumberLine;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const isPic = level => level === 12;
  /** W-A5 Klasse 4: Stufe 8 bis 10 000 · 9 bis 100 000 · 10 bis 1 000 000 · 11 Ausschnitte ohne Nullpunkt (Schritt 1 bis 10 000) */
  const BIG = level => level >= 8 && level <= 11;
  const F = n => LA.fmt(n);
  /** Bildkarte: Würfelbild der Zahl (7–10 als zwei Würfel 5 + Rest) */
  const picCard = (id, n) => ({ id, label: n, pic: LA.Zahlbild.dice(n).outerHTML, picAspect: n > 6 ? 2.1 : 1, picLabel: T('pic.card', { n }) });

  /* ---------- Strahl je Stufe ---------- */
  /** Einstellungen des Strahls: unit = Strichabstand, labelStep = Abstand der beschrifteten Zahlen (für Hilfen und Fehlertypen) */
  function lineCfg(level, lo, hideRowNumbers) {
    if (level === 12) return { mode: 'row', min: 0, max: 10, unit: 1, labelStep: 5, labels: 'major' };            // Bildkarten: alle Zahlen stehen da
    if (level === 1) return { mode: 'row', min: 0, max: 10, unit: 1, labelStep: 5, labels: hideRowNumbers ? [0, 5, 10] : 'major' };
    if (level === 2) return { mode: 'row', min: 0, max: 20, unit: 1, labelStep: 5, labels: hideRowNumbers ? [0, 5, 10, 15, 20] : 'major' };
    if (level === 3) return { mode: 'line', min: 0, max: 100, unit: 1, labelStep: 10, labels: 'major' };
    if (level === 4) return { mode: 'line', min: 0, max: 100, unit: 1, labelStep: 50, labels: [0, 50, 100] };
    if (level === 5) return { mode: 'line', min: 0, max: 1000, unit: 10, labelStep: 100, labels: 'major' };
    if (level >= 8 && level <= 10) { const max = 10 ** (level - 4), u = max / 100; return { mode: 'line', min: 0, max, unit: u, labelStep: 10 * u, labels: 'major' }; }
    if (level === 11) { const step = hideRowNumbers || 1; return { mode: 'line', min: lo, max: lo + 20 * step, unit: step, labelStep: 10 * step, labels: 'major' }; }
    return { mode: 'line', min: lo, max: lo + 20, unit: 1, labelStep: 10, labels: 'major' };                 // Stufe 6: Ausschnitt
  }
  /** Zahl, die am Strahl nicht beschriftet ist (für Ablesen und Setzen) */
  function hiddenNumber(level, rng) {
    if (BIG(level)) {                                       // große Zahlen: n auf einem Strich, aber nicht beschriftet
      const step = level === 11 ? rng.pick([1, 10, 100, 1000, 10000]) : null, lo = level === 11 ? 10 * step * rng.int(1, Math.floor((1000000 - 20 * step) / (10 * step))) : 0, c = lineCfg(level, lo, step);
      let n; do { n = c.min + c.unit * rng.int(1, (c.max - c.min) / c.unit - 1); } while (n % c.labelStep === 0);
      const base = Math.floor(n / c.labelStep) * c.labelStep;
      return { n, lo, cfg: c, base, rest: n - base, step };
    }
    const lo = level === 6 ? 10 * rng.int(10, 97) : 0, c = lineCfg(level, lo, true);
    let n;
    do { n = c.min + c.unit * rng.int(1, (c.max - c.min) / c.unit - 1); } while (n % c.labelStep === 0 || (level === 3 && n % 10 === 0));
    return { n, lo, cfg: c, base: Math.floor(n / c.labelStep) * c.labelStep, rest: n - Math.floor(n / c.labelStep) * c.labelStep };
  }
  /** Skalenwert falsch gedeutet: Striche als 1 statt 10 gezählt oder umgekehrt */
  function skala(n, a, c) { const base = Math.floor(n / c.labelStep) * c.labelStep, d = n - base; return a !== n && d !== 0 && ((d % 10 === 0 && a === base + d / 10) || a === base + d * 10); }
  const tickOff = (n, a, u) => Math.abs(a - n) === u;
  const lineError = (n, a, c) => (skala(n, a, c) ? 'SKALA' : tickOff(n, a, c.unit) ? 'Z±1' : undefined);
  /** große Zahlen: Null-Stelle vergessen (40 500 → 4500) · Schrittweite falsch · ein Strich daneben */
  function bigError(n, a, c) {
    if (a === n || a == null || !isFinite(a)) return undefined;
    const sn = String(n), sa = String(a);
    if (a * 10 === n || (sa.length === sn.length - 1 && [...sn].some((ch, i) => ch === '0' && sn.slice(0, i) + sn.slice(i + 1) === sa))) return 'STELLE_FEHLT';
    if (skala(n, a, c)) return 'SKALA_GROSS';
    return tickOff(n, a, c.unit) ? 'Z±1' : undefined;
  }
  const errOf = (level, n, a, c) => (BIG(level) ? bigError(n, a, c) : lineError(n, a, c));
  /** Sprünge von base zu n in großen und kleinen Schritten (für die Hilfe „Figur springt den Weg“) */
  function hopsTo(base, n, u) { const out = []; let p = base; for (const s of [10 * u, 5 * u, u]) while (n - p >= s) { out.push([p, p + s]); p += s; } return out; }

  /* ---------- Darstellung ---------- */
  let cur = null;
  const figName = lp => (lp === 'Fuchs' ? 'fuchs' : lp === 'F' ? 'eule-lila' : 'eule-grau');
  function mount(stage, ctx, opts) {
    const wrap = h('div', { class: 'a5-line' }), zone = h('div', { class: 'a5-zone', 'aria-live': 'polite' });
    stage.append(wrap, zone);
    const f = new NL(wrap, Object.assign({ figure: ctx.settings.figur !== false ? figName(ctx.lp) : null, tool: 'none' }, opts));
    ctx.onLeave(() => f.destroy());
    cur = { f, wrap, zone, stage };
    return f;
  }
  const doneInput = (entry, submit, getAnswer) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => cur.f.setInteractive(false) });
  const slotInput = (entry, task, submit, tpl, maxLen) => { tpl.maxLen = maxLen; const api = LA.inputs.slots(entry, tpl.length, submit, null, tpl), sol = api.solution; api.solution = t => sol(t.solution); return api; };
  const hopSteps = (start, hops) => [{ figure: start }, { pause: 250 }].concat(hops.map(hp => ({ hop: hp })));

  /* =====================================================================================================
     1  Zahl ablesen (P2, AB I)
     ===================================================================================================== */
  const ablesen = {
    generate(level, lp, rng) {
      const d = hiddenNumber(level, rng), row = d.cfg.mode === 'row', vars = { n: F(d.n), base: F(d.base), rest: F(d.rest) };
      return { key: 'ab' + level + '-' + d.n, prompt: T('ab.p'), data: Object.assign(d, { level, vars }), answerType: 'number', solution: d.n, maxLen: BIG(level) ? 7 : d.cfg.max >= 1000 ? 4 : 3,
        hints: [hint(1, row ? 'ab.h1.row' : 'ab.h1', vars, { labels: true }), hint(2, d.rest ? 'ab.h2' : 'ab.h2.on', vars, { hops: true })], meta: { ab: 'I', competence: 'lage' } };
    },
    check(task, a) { a = Number(LA.unfmt(a)); const d = task.data; return a === d.n ? res(true) : res(false, errOf(d.level, d.n, a, d.cfg)); },
    solve: task => task.solution,
    label: task => 'Ablesen: ' + task.data.n,
    praise: task => T(task.data.rest ? 'ab.ok' : 'ab.ok.on', task.data.vars),
    render(stage, task, ctx) { const f = mount(stage, ctx, task.data.cfg); f.setPointer(task.data.n); },
    applyHint(hi, task) {
      const f = cur.f, d = task.data, a = hi.action || {};
      if (a.labels) f.highlight('labels');
      if (a.hops) { f.highlight('labels'); f.animateSolution(hopSteps(d.base, hopsTo(d.base, d.n, d.cfg.unit))); }
    },
    example: (level, lp, rng) => ablesen.generate(level, lp, rng),
    resultText: resultText('ablesen')
  };

  /* =====================================================================================================
     2  Zahl setzen (P1, AB I): Kärtchen an die richtige Stelle (rastet auf den Strich ein)
     ===================================================================================================== */
  const setzen = {
    generate(level, lp, rng) {
      if (isPic(level)) {
        const n = rng.int(1, 10), vars = { n, base: 0, rest: n };
        return { key: 'se' + level + '-' + n, prompt: T('se.p.b', vars), data: { n, lo: 0, base: 0, rest: n, cfg: lineCfg(level), level, vars, pic: true }, answerType: 'component', solution: n, wide: true,
          hints: [hint(1, 'se.h1.b', vars, {}), hint(2, 'se.h2.b', vars, { hops: true })], meta: { ab: 'I', competence: 'lage' } };
      }
      const d = hiddenNumber(level, rng), row = d.cfg.mode === 'row', vars = { n: F(d.n), base: F(d.base), rest: F(d.rest) };
      if (BIG(level) && level !== 11) Object.assign(d.cfg, { zoom: true, minSpan: d.cfg.unit * 10 });      // Zoom über vier Zehnerpotenzen; der Finger-Mittelpunkt bleibt fest
      return { key: 'se' + level + '-' + d.n, prompt: T('se.p', vars), data: Object.assign(d, { level, vars }), answerType: 'component', solution: d.n, wide: true,
        hints: [hint(1, row ? 'se.h1.row' : 'se.h1', vars, { labels: true }), hint(2, 'se.h2', vars, { hops: true })], meta: { ab: 'I', competence: 'lage' } };
    },
    check(task, ans) {
      const d = task.data;
      if (ans.pos == null) return res(false);
      if (BIG(d.level)) return Math.abs(ans.pos - d.n) <= d.cfg.unit / 2 ? res(true) : res(false, bigError(d.n, ans.pos, d.cfg));      // Toleranz: halbe Schrittweite des Strahls (auch gezoomt)
      return ans.pos === d.n ? res(true) : res(false, lineError(d.n, ans.pos, d.cfg));
    },
    brief: ans => (ans.pos == null ? '–' : ans.pos),
    solve: task => ({ pos: task.data.n }),
    label: task => 'Setzen: ' + task.data.n,
    praise: task => T('se.ok', task.data.vars),
    render(stage, task, ctx) {
      const f = mount(stage, ctx, Object.assign({}, task.data.cfg, { tool: 'pick' }));
      f.setCards([task.data.pic ? picCard('c', task.data.n) : { id: 'c', label: task.data.n }]);
      if (task.data.cfg.zoom) cur.zone.append(h('button', { type: 'button', class: 'btn', text: T('tb.zoomin'), onclick: () => f.zoomBy(2, f.marks.c) }), h('button', { type: 'button', class: 'btn', text: T('tb.zoomout'), onclick: () => f.zoomBy(0.5, f.marks.c) }), h('button', { type: 'button', class: 'btn', text: T('tb.all'), onclick: () => f.setView(f.o.min, f.o.max) }));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ pos: cur.f.marks.c != null ? cur.f.marks.c : null })),
    applyHint(hi, task) {
      const f = cur.f, d = task.data, a = hi.action || {};
      if (a.labels) f.highlight('labels');
      if (a.hops) { f.setInteractive(false); f.clear(); f.highlight('labels'); f.animateSolution(hopSteps(d.base, hopsTo(d.base, d.n, d.cfg.unit)).concat([{ mark: { id: 'c', value: d.n } }])); }
    },
    example: (level, lp, rng) => setzen.generate(level, lp, rng),
    resultText: resultText('setzen')
  };

  /* =====================================================================================================
     3  Nachbarn (P2, AB I): Vorgänger/Nachfolger, Nachbarzehner, Nachbarhunderter
     ===================================================================================================== */
  /** Strahl für die Hilfe im Lernweg F: Zahlenreihe bis 20 bleibt, sonst ein Ausschnitt von 20 Schritten um die Nachbarn */
  function nbHelpCfg(level, n, lo, hi, step) {
    const range = (a, b, u) => { const out = []; for (let x = a; x <= b; x += u) out.push(x); return out; };
    if (level === 2) return Object.assign(lineCfg(2, 0, true), { labels: step === 1 ? range(0, 20, 1).filter(x => x !== lo && x !== hi) : [0, 5, 10, 15, 20, n] });
    const max = level === 3 ? 100 : 1000, u = step === 100 ? 10 : 1, span = 20 * u, min = Math.max(0, Math.min(max - span, step === 1 ? Math.round((n - 10) / 5) * 5 : lo - 5 * u));
    return { mode: 'line', min, max: min + span, unit: u, labelStep: 10 * u, labels: step === 1 ? range(min, min + span, 1).filter(x => x !== lo && x !== hi) : range(Math.ceil(min / (10 * u)) * 10 * u, min + span, 10 * u).concat([n]) };      // Nachbarzehner: Zehner und die Zahl selbst beschriftet
  }
  const nachbarn = {
    generate(level, lp, rng) {
      // beide Formen (Nachbarzahlen und Nachbarzehner) in jedem Lernweg; bis 1000 auch Nachbarhunderter
      const u = rng.next(), kind = level === 2 ? (u < 0.6 ? 'zahl' : 'zehner') : level === 3 ? (u < 0.5 ? 'zahl' : 'zehner') : (u < 0.45 ? 'hunderter' : u < 0.75 ? 'zehner' : 'zahl');
      const step = kind === 'zahl' ? 1 : kind === 'zehner' ? 10 : 100, max = level === 2 ? 20 : level === 3 ? 100 : 1000;
      let n; do { n = rng.int(step === 100 ? 101 : step === 10 ? 11 : 1, max - 1); if (lp === 'F' && step === 100) n -= n % 10; } while (step > 1 && n % step === 0);      // F: Nachbarhunderter von Zehnerzahlen (sie stehen am Strich)
      const lo = step === 1 ? n - 1 : n - n % step, hi = step === 1 ? n + 1 : lo + step, vars = { n, lo, hi };
      // Lernweg F (lila Eule): mehr Unterstützung – vergrößerter Ausschnitt; bei Nachbarzahlen fehlen nur die beiden Nachbarn in der Beschriftung,
      // bei Nachbarzehnern und -hundertern zeigen Fragezeichen, wo sie liegen
      const help = lp === 'F' ? (step === 1 ? 'gap' : 'flags') : null, cfg = help ? nbHelpCfg(level, n, lo, hi, step) : lineCfg(level, 0, true);
      return { key: 'nb' + kind[0] + kind.length + '-' + n, kind, prompt: T('nb.p.' + kind, vars) + (help ? ' ' + T('nb.f.' + help) : ''), data: { n, lo, hi, step, level, vars, cfg, help }, answerType: 'slots', solution: [[lo, hi]],
        hints: [hint(1, 'nb.h1.' + kind, vars, { point: true }), hint(2, 'nb.h2', vars, { flags: true })], meta: { ab: 'I', competence: 'nachbarn' } };
    },
    check(task, rows) {
      const d = task.data, [lo, hi] = rows[0];
      if (lo === d.lo && hi === d.hi) return res(true);
      if (lo === d.hi && hi === d.lo) return res(false, 'NACHBAR_RICHTUNG');
      if (d.step > 1 && ((lo === d.lo / 10 && hi === d.hi / 10) || (lo === d.n - 1 && hi === d.n + 1))) return res(false, 'SKALA');      // Zehnerziffern oder Nachbarzahlen statt Nachbarzehner
      if (lo > d.n || hi < d.n) return res(false, 'GROESSER_KLEINER');
      return res(false, Math.abs(lo - d.lo) + Math.abs(hi - d.hi) === 1 ? 'Z±1' : undefined);
    },
    brief: rows => rows[0].join('/'),
    solve: task => task.solution,
    label: task => ({ zahl: 'Nachbarzahlen von ', zehner: 'Nachbarzehner von ', hunderter: 'Nachbarhunderter von ' }[task.kind]) + task.data.n,
    praise: task => T('nb.ok.' + task.kind, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, f = mount(stage, ctx, d.cfg);
      f.active = null;
      if (d.help) {                                          // Lernweg F: die Zahl ist auf dem Strahl eingekreist, so bleibt über ihr Platz
        f.cards = []; f.marks = {}; f.hl = d.n;
        if (d.help === 'flags') { f.cards.push({ id: 'qlo', label: '?' }, { id: 'qhi', label: '?' }); f.marks.qlo = d.lo; f.marks.qhi = d.hi; }
      } else { f.cards = [{ id: 'n', label: d.n, cls: 'is-target' }]; f.marks = { n: d.n }; }
      f.render();
    },
    input: (entry, task, submit) => slotInput(entry, task, submit, [['_', '<', String(task.data.n), '<', '_']], 4),
    applyHint(hi, task) {
      const f = cur.f, d = task.data, a = hi.action || {};
      if (a.point) { f.highlight('labels'); f.highlight(d.n); }
      if (a.flags) { f.cards = f.cards.filter(c => c.id[0] !== 'q'); delete f.marks.qlo; delete f.marks.qhi; f.cards.push({ id: 'lo', label: d.lo, cls: 'is-ok' }, { id: 'hi', label: d.hi, cls: 'is-ok' }); f.marks.lo = d.lo; f.marks.hi = d.hi; f.highlight('labels'); }
    },
    example: (level, lp, rng) => nachbarn.generate(level, lp, rng),
    resultText: resultText('nachbarn')
  };

  /* =====================================================================================================
     12  Nachbarzahlen groß (W-A5, AB I): Nachbartausender, Nachbarzehntausender, Nachbarhunderttausender (Vorbereitung A12)
     ===================================================================================================== */
  const NG = { tausender: 1000, zehntausender: 10000, hunderttausender: 100000 };
  const nachbarng = {
    generate(level, lp, rng) {
      const kinds = level === 8 ? ['tausender'] : level === 9 ? ['tausender', 'zehntausender'] : ['tausender', 'zehntausender', 'hunderttausender'], kind = rng.pick(kinds), step = NG[kind], max = 10 ** (level - 4);
      let n; do { n = rng.int(step + 1, max - 1); if (rng.chance(0.4)) n -= n % (step / 10); } while (n % step === 0);
      const lo = n - n % step, hi = lo + step, vars = { n: F(n), lo: F(lo), hi: F(hi) };
      return { key: 'ng' + kind[0] + '-' + n, kind, prompt: T('ng.p.' + kind, vars), data: { n, lo, hi, step, level, vars, cfg: lineCfg(level) }, answerType: 'slots', solution: [[lo, hi]], wide: true,
        hints: [hint(1, 'ng.h1.' + kind, vars, { point: true }), hint(2, 'nb.h2', vars, { flags: true })], meta: { ab: 'I', competence: 'nachbarn' } };
    },
    check(task, rows) {
      const d = task.data, [lo, hi] = rows[0];
      if (lo === d.lo && hi === d.hi) return res(true);
      if (lo === d.hi && hi === d.lo) return res(false, 'NACHBAR_RICHTUNG');
      if (lo * 10 === d.lo || hi * 10 === d.hi) return res(false, 'STELLE_FEHLT');
      if (hi - lo !== d.step && lo < d.n && hi > d.n && [1, 10, 100, 1000, 10000, 100000].includes(hi - lo) && lo % (hi - lo) === 0) return res(false, 'SKALA_GROSS');      // Nachbarn mit der falschen Schrittweite
      if (lo > d.n || hi < d.n) return res(false, 'GROESSER_KLEINER');
      return res(false);
    },
    brief: rows => rows[0].join('/'),
    solve: task => task.solution,
    label: task => ({ tausender: 'Nachbartausender von ', zehntausender: 'Nachbarzehntausender von ', hunderttausender: 'Nachbarhunderttausender von ' }[task.kind]) + task.data.n,
    praise: task => T('ng.ok.' + task.kind, task.data.vars),
    render(stage, task, ctx) { const f = mount(stage, ctx, task.data.cfg); f.cards = [{ id: 'n', label: task.data.n, cls: 'is-target' }]; f.marks = { n: task.data.n }; f.active = null; f.render(); },
    input: (entry, task, submit) => slotInput(entry, task, submit, [['_', '<', F(task.data.n), '<', '_']], 7),
    applyHint(hi, task) {
      const f = cur.f, d = task.data, a = hi.action || {};
      if (a.point) f.highlight(d.n);
      if (a.flags) { f.cards.push({ id: 'lo', label: d.lo, cls: 'is-ok' }, { id: 'hi', label: d.hi, cls: 'is-ok' }); f.marks.lo = d.lo; f.marks.hi = d.hi; f.highlight(''); }
    },
    example: (level, lp, rng) => nachbarng.generate(level, lp, rng),
    resultText: resultText('nachbarng')
  };

  /* =====================================================================================================
     4  Ordnen (P1, AB I): 5 Zahlkärtchen in Reihenfolge auf den Strahl
     ===================================================================================================== */
  const ordnen = {
    generate(level, lp, rng) {
      const c = lineCfg(level, 0, true), u = c.unit, gap = level === 2 || level === 12 ? 2 : level === 3 ? 7 : 70, pic = isPic(level), k = pic ? (lp === 'F' ? 3 : 4) : 5;
      let vals;
      do { vals = Array.from({ length: k }, () => u * rng.int(pic ? 1 : 0, c.max / u)); vals.sort((x, y) => x - y); } while (vals.some((v, i) => i > 0 && v - vals[i - 1] < gap) || vals.some(v => v % c.labelStep === 0 && level !== 2 && !pic));
      const sorted = vals.slice(), order = rng.shuffle(vals), vars = { list: sorted.join(', ') };
      return { key: 'or' + (pic ? 'b' : '') + sorted.join('-'), prompt: T(pic ? 'or.p.b' : 'or.p'), data: { vals: order, sorted, level, cfg: c, vars, pic }, answerType: 'component', solution: sorted, wide: true,
        hints: [hint(1, pic ? 'or.h1.b' : 'or.h1', vars, { labels: !pic }), hint(2, 'or.h2', vars, { place: true })], meta: { ab: 'I', competence: 'nachbarn' } };
    },
    check(task, ans) {
      const d = task.data, pos = d.vals.map((v, i) => ans.marks['c' + i]);
      if (pos.some(p => p == null)) return res(false);
      if (pos.every((p, i) => p === d.vals[i])) return res(true);
      const byPos = d.vals.map((v, i) => i).sort((x, y) => pos[x] - pos[y] || d.vals[x] - d.vals[y]), byVal = d.vals.map((v, i) => i).sort((x, y) => d.vals[x] - d.vals[y]);
      if (byPos.some((x, i) => x !== byVal[i])) return res(false, 'GROESSER_KLEINER');
      if (pos.some((p, i) => skala(d.vals[i], p, d.cfg))) return res(false, 'SKALA');
      return res(false, pos.every((p, i) => Math.abs(p - d.vals[i]) <= d.cfg.unit) ? 'Z±1' : undefined);
    },
    brief: (ans, task) => task.data.vals.map((v, i) => v + '→' + (ans.marks['c' + i] == null ? '–' : ans.marks['c' + i])).join(' '),
    solve: task => ({ marks: Object.fromEntries(task.data.vals.map((v, i) => ['c' + i, v])) }),
    label: task => 'Ordnen: ' + task.data.vals.join(', '),
    praise: task => T('or.ok', task.data.vars),
    render(stage, task, ctx) { const f = mount(stage, ctx, Object.assign({}, task.data.cfg, { tool: 'cards' })); f.setCards(task.data.vals.map((v, i) => (task.data.pic ? picCard('c' + i, v) : { id: 'c' + i, label: v }))); },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ marks: Object.assign({}, cur.f.marks) })),
    applyHint(hi, task) {
      const f = cur.f, d = task.data, a = hi.action || {};
      if (a.labels) f.highlight('labels');
      if (a.place) { f.setInteractive(false); f.clear(); f.highlight('labels'); f.animateSolution(d.sorted.map(v => ({ mark: { id: 'c' + d.vals.indexOf(v), value: v } }))); }
    },
    example: (level, lp, rng) => ordnen.generate(level, lp, rng),
    resultText: resultText('ordnen')
  };

  /* =====================================================================================================
     5  Schritte zählen (P1, AB I): Zweier-, Fünfer-, Zehner-, Hunderterschritte vorwärts und rückwärts
     ===================================================================================================== */
  const schritte = {
    generate(level, lp, rng) {
      const c = lineCfg(level, 0), step = level <= 2 ? 2 : level === 3 ? rng.pick([5, 10]) : rng.pick([50, 100]);
      const back = rng.chance(lp === 'F' ? 0.25 : 0.4), dir = back ? -1 : 1, grid = level <= 2 ? 1 : step === 10 && lp === 'Fuchs' ? 1 : step;
      const span = 4 * step, s0 = back ? grid * rng.int(Math.ceil(span / grid), c.max / grid) : grid * rng.int(0, (c.max - span) / grid);
      const seq = [0, 1, 2, 3, 4].map(i => s0 + dir * i * step), k = back ? 'rueck' : 'vor', vars = { step, last: seq[1], next: seq[2], list: seq.join(', ') };
      return { key: 'sc' + step + (back ? 'r' : 'v') + s0, kind: k, prompt: T('sc.p.' + k, vars), data: { seq, step, dir, level, cfg: c, vars }, answerType: 'slots', solution: [seq.slice(2)],
        hints: [hint(1, 'sc.h1.' + k, vars, { point: true }), hint(2, 'sc.h2', vars, { hops: true })], meta: { ab: 'I', competence: 'schritte' } };
    },
    check(task, rows) {
      const d = task.data, got = rows[0], want = d.seq.slice(2), i = want.findIndex((v, k) => v !== got[k]);
      if (i < 0) return res(true);
      const prev = i === 0 ? d.seq[1] : got[i - 1], x = got[i];
      if (x === prev - d.dir * d.step) return res(false, 'NACHBAR_RICHTUNG');
      if (x === prev + d.dir * d.step * 10 || (d.step > 1 && x === prev + d.dir)) return res(false, 'SKALA');
      return res(false, Math.abs(x - want[i]) === 1 ? 'Z±1' : undefined);
    },
    brief: rows => rows[0].join(','),
    solve: task => task.solution,
    label: task => task.data.step + 'er-Schritte ' + (task.data.dir < 0 ? 'rückwärts' : 'vorwärts') + ' ab ' + task.data.seq[0],
    praise: task => T('sc.ok.' + task.kind, task.data.vars),
    render(stage, task, ctx) { const d = task.data, f = mount(stage, ctx, d.cfg); f.jumps = [{ from: d.seq[0], to: d.seq[1] }]; f.setFigure(d.seq[1]); },
    input(entry, task, submit) { const s = task.data.seq; return slotInput(entry, task, submit, [[String(s[0]), ',', String(s[1]), ',', '_', ',', '_', ',', '_']], 4); },
    applyHint(hi, task) {
      const f = cur.f, d = task.data, a = hi.action || {};
      if (a.point) f.highlight(d.seq[1]);
      if (a.hops) { f.highlight(''); f.animateSolution([2, 3, 4].map(i => ({ hop: [d.seq[i - 1], d.seq[i]] }))); }
    },
    example: (level, lp, rng) => schritte.generate(level, lp, rng),
    resultText: resultText('schritte')
  };

  /* =====================================================================================================
     6  Springen = Rechnen (P1 → P3, AB I): Sprünge zeichnen; Fuchs: Strahl ohne Zahlen, nur Sprungbögen
     ===================================================================================================== */
  function jumpData(level, rng) {
    const op = rng.chance(0.55) ? '+' : '−', sg = op === '+' ? 1 : -1, max = level === 2 ? 20 : level === 3 ? 100 : 1000, u = level === 5 ? 10 : 1;
    let a, b;
    for (let i = 0; i < 400; i++) {
      if (level === 2) { a = rng.int(1, 19); b = rng.int(2, 9); }
      else if (level === 3) { a = rng.int(11, 89); b = rng.pick([10 * rng.int(1, 6), rng.int(2, 9), rng.int(11, 59)]); }
      else { a = 10 * rng.int(10, 90); b = rng.pick([100 * rng.int(1, 5), 10 * rng.int(1, 9), 10 * rng.int(11, 59)]); }
      const s = a + sg * b;
      if (s >= 0 && s <= max && !(level === 3 && b > 10 && b % 10 === 0 && false)) break;
    }
    const s = a + sg * b, big = 10 * u * (level === 2 ? 100 : 1), parts = [];
    // Zerlegung für die Hilfe: erst der große Stellenwert, dann der kleine; über den Zehner (Hunderter) in zwei Schritten
    const bigPart = level === 2 ? 0 : b - b % big, small = b - bigPart, ten = 10 * u;
    let p = a;
    if (bigPart) { parts.push([p, p + sg * bigPart]); p += sg * bigPart; }
    if (small) {
      const inTen = ((p % ten) + ten) % ten, toTen = sg > 0 ? (ten - inTen) % ten : inTen;
      if (toTen > 0 && toTen < small) { parts.push([p, p + sg * toTen]); p += sg * toTen; parts.push([p, p + sg * (small - toTen)]); }
      else parts.push([p, p + sg * small]);
    }
    return { a, b, op, s, sg, level, u, parts, o: op === '+' ? 'plus' : 'minus' };
  }
  const partsText = d => d.parts.map(p => p[0] + ' ' + d.op + ' ' + Math.abs(p[1] - p[0]) + ' = ' + p[1]).join('. ') + '.';
  const springen = {
    generate(level, lp, rng) {
      const d = jumpData(level, rng), p3 = lp === 'Fuchs';
      d.p3 = p3;
      d.cfg = Object.assign(lineCfg(level, 0), p3 ? { labels: 'none' } : {});
      const vars = { a: d.a, b: d.b, s: d.s, op: d.op, first: Math.abs(d.parts[0][1] - d.parts[0][0]), steps: partsText(d) };
      d.vars = vars;
      const t = { key: 'sp' + d.a + d.op + d.b, kind: d.o, prompt: T((p3 ? 'sp.p3.' : 'sp.p.') + d.o, vars), data: d, answerType: p3 ? 'number' : 'component', solution: d.s, maxLen: 4, wide: !p3,
        hints: [p3 ? hint(1, 'sp.h1.p3', vars, { labels: true }) : hint(1, 'sp.h1.' + d.o, vars, { point: true }), hint(2, 'sp.h2', vars, { hops: true })], meta: { ab: 'I', competence: 'schritte' } };
      if (d.op === '+') t.swapKey = 'sp' + d.b + '+' + d.a;
      return t;
    },
    wrongCode(d, end) {
      if ((end - d.a) * d.sg < 0) return 'GROESSER_KLEINER';
      if (Math.abs(end - d.a) === d.b * 10 || (d.b % 10 === 0 && Math.abs(end - d.a) === d.b / 10)) return 'SKALA';
      return tickOff(d.s, end, d.u) ? 'Z±1' : undefined;
    },
    check(task, ans) {
      const d = task.data;
      if (d.p3) { const x = Number(ans); return x === d.s ? res(true) : res(false, springen.wrongCode(d, x)); }
      const path = NL.path(ans.jumps);
      if (!ans.jumps.length || path.start !== d.a || !path.chained) return res(false);
      if (path.end !== d.s) return res(false, springen.wrongCode(d, path.end));
      return { ok: true, praise: T(ans.jumps.length === 1 ? 'sp.ok.1' : 'sp.ok.n', Object.assign({ k: ans.jumps.length }, d.vars)) };
    },
    brief: ans => (typeof ans === 'object' ? ans.jumps.map(NL.jumpLabel).join(' ') || '–' : ans),
    solve: task => (task.data.p3 ? task.solution : { jumps: task.data.parts.map(p => ({ from: p[0], to: p[1] })) }),
    label: task => task.data.a + ' ' + task.data.op + ' ' + task.data.b + (task.data.p3 ? ' (ohne Zahlen)' : ''),
    praise: task => T('sp.ok.p3', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, f = mount(stage, ctx, Object.assign({}, d.cfg, { tool: d.p3 ? 'none' : 'jump', snap: d.u }));
      if (!d.p3) f.setFigure(d.a);
      if (d.p3) { f.cards = [{ id: 'a', label: d.a, cls: 'is-target' }]; f.marks = { a: d.a }; f.active = null; f.jumps = d.parts.map(p => ({ from: p[0], to: p[1] })); f.render(); }
      else cur.zone.append(h('span', { class: 'a5-term', text: d.a + ' ' + d.op + ' ' + d.b + ' = ?' }), h('button', { type: 'button', class: 'btn', text: T('sp.undo'), onclick: () => f.undo() }));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ jumps: cur.f.getValue().jumps })),
    applyHint(hi, task) {
      const f = cur.f, d = task.data, a = hi.action || {};
      if (a.labels) f.highlight('labels');
      if (a.point) f.highlight(d.a);
      if (a.hops) { f.setInteractive(false); f.jumps = []; f.highlight(''); if (d.p3) f.highlight('labels'); f.animateSolution(hopSteps(d.a, d.parts)); }
    },
    afterOk(task) { if (task.data.p3) cur.f.highlight('labels'); },
    example: (level, lp, rng) => springen.generate(level, 'F', rng),
    resultText: resultText('springen')
  };

  /* =====================================================================================================
     7  Schätzstrahl (P2, AB II): Strahl nur mit 0 und 100 bzw. 1000 – keine Richtig/Falsch-Wertung, die Abweichung wird genannt
     ===================================================================================================== */
  const schaetzen = {
    generate(level, lp, rng) {
      const R = lp === 'F' ? 100 : rng.chance(lp === 'Fuchs' ? 0.6 : 0.4) ? 1000 : 100, n = R === 100 ? rng.int(5, 95) : 10 * rng.int(5, 95), vars = { n, mid: R / 2 };
      return { key: 'sz' + R + '-' + n, prompt: T('sz.p', vars), data: { n, R, vars, cfg: { mode: 'line', min: 0, max: R, ticks: false, labels: 'ends', snap: R / 100, tool: 'pick' } }, answerType: 'component', solution: n, wide: true,
        hints: [hint(1, 'sz.h1', vars, { mid: true }), hint(2, 'sz.h2', vars, { target: true })], meta: { ab: 'II', competence: 'schaetzen' } };
    },
    check(task, ans) {
      const d = task.data;
      if (ans.pos == null) return res(false);
      const dev = Math.abs(ans.pos - d.n), pct = dev / d.R, k = dev === 0 ? 0 : pct <= 0.03 ? 1 : pct <= 0.1 ? 2 : 3;
      return { ok: true, praise: T('sz.ok.' + k, { d: dev, n: d.n }), dev };              // geschätzt wird nicht „falsch“: jede gesetzte Marke zählt
    },
    brief: ans => (ans.pos == null ? '–' : ans.pos),
    solve: task => ({ pos: task.data.n }),
    label: task => 'Schätzen: ' + task.data.n + ' (0 bis ' + task.data.R + ')',
    target(task) { const f = cur.f; if (!f.cards.some(c => c.id === 't')) f.cards.push({ id: 't', label: task.data.n, cls: 'is-ok' }); f.marks.t = task.data.n; f.active = null; f.render(); },
    render(stage, task, ctx) { const f = mount(stage, ctx, task.data.cfg); f.setCards([{ id: 'c', label: '?' }]); },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ pos: cur.f.marks.c != null ? cur.f.marks.c : null })),
    applyHint(hi, task) {
      const f = cur.f, d = task.data, a = hi.action || {};
      if (a.mid) { f.o.labels = [0, d.R / 2, d.R]; f.render(); }
      if (a.target) { f.setInteractive(false); schaetzen.target(task); }
    },
    afterOk(task) { schaetzen.target(task); },
    example: (level, lp, rng) => schaetzen.generate(level, lp, rng),
    resultText: resultText('schaetzen')
  };

  /* =====================================================================================================
     9  Welche Zahl ist gemeint? (P2, AB II): Rätsel mit eindeutiger Lösung
     ===================================================================================================== */
  const fits = (x, c) => (c.t === 'between' ? x > c.A && x < c.B : c.t === 'gerade' ? x % 2 === 0 : c.t === 'ungerade' ? x % 2 === 1 : c.t === 'zehner' ? x % 10 === 0 : c.t === 'gt' ? x > c.x : c.t === 'lt' ? x < c.x : c.t === 'einer' ? x % 10 === c.e : true);
  const raetsel = {
    generate(level, lp, rng) {
      const step = level === 5 ? 10 : 1, width = 10 * step, base = level === 3 ? 0 : level === 5 ? 0 : 10 * rng.int(10, 96), top = level === 3 ? 100 : level === 5 ? 1000 : base + 20;
      let n; do { n = base + step * rng.int(1, (top - base) / step - 1); } while (n % width === 0);
      const A = n - n % width, B = A + width, clues = [{ t: 'between', A, B }];
      let cand = []; for (let x = A + step; x < B; x += step) cand.push(x);
      const add = c => { clues.push(c); cand = cand.filter(x => fits(x, c)); };
      if (step === 10) add({ t: 'zehner' });
      else if (rng.chance(0.3)) add({ t: 'einer', e: n % 10 });
      else add({ t: n % 2 ? 'ungerade' : 'gerade' });
      while (cand.length > 1) { const below = cand.filter(x => x < n), above = cand.filter(x => x > n); if (below.length && (!above.length || rng.chance(0.5))) add({ t: 'gt', x: below[below.length - 1] }); else add({ t: 'lt', x: above[0] }); }
      const texts = clues.map(c => T('rz.c.' + c.t, c)), lo = level === 6 ? (A % 20 === 0 ? A : A - 10) : 0, vars = { n };
      return { key: 'rz' + level + '-' + n + '-' + clues.map(c => c.t[0] + (c.x || '')).join(''), prompt: T('rz.p'), say: texts.join(' ') + ' ' + T('rz.p'), data: { n, A, B, step, clues, texts, level, vars, cfg: lineCfg(level, lo) },
        answerType: 'number', solution: n, maxLen: 4, hints: [hint(1, 'rz.h1', vars, { window: true }), hint(2, 'rz.h2', vars, { show: true })], meta: { ab: 'II', competence: 'schaetzen' } };
    },
    check(task, a) {
      a = Number(a); const d = task.data;
      if (a === d.n) return res(true);
      const broken = d.clues.find(c => !fits(a, c));
      return res(false, broken && ['between', 'gt', 'lt'].includes(broken.t) ? 'GROESSER_KLEINER' : tickOff(d.n, a, d.step) ? 'Z±1' : undefined);
    },
    solve: task => task.solution,
    label: task => 'Rätsel: ' + task.data.texts.join(' '),
    praise: task => T('rz.ok', task.data.vars),
    render(stage, task, ctx) {
      mount(stage, ctx, task.data.cfg);
      // Die Hinweise stehen neben der Eingabe: so behält der Strahl die volle Breite (die Eingabe wird direkt nach dem Darstellen aufgebaut)
      const clues = h('ul', { class: 'a5-clues' }, task.data.texts.map(x => h('li', { text: x })));
      Promise.resolve().then(() => { if (cur.f.svg.isConnected) { LA.shell.entry.prepend(clues); LA.shell.entry.classList.add('a5-has-clues'); } });
      ctx.onLeave(() => LA.shell.entry.classList.remove('a5-has-clues'));
    },
    applyHint(hi, task) {
      const f = cur.f, d = task.data, a = hi.action || {};
      if (a.window) { f.cards = [{ id: 'A', label: d.A, cls: 'is-target' }, { id: 'B', label: d.B, cls: 'is-target' }]; f.marks = { A: d.A, B: d.B }; f.active = null; f.highlight('labels'); }
      if (a.show) { f.cards.push({ id: 'n', label: d.n, cls: 'is-ok' }); f.marks.n = d.n; f.setFigure(d.n); }
    },
    example: (level, lp, rng) => raetsel.generate(level, lp, rng),
    resultText: resultText('raetsel')
  };

  /* =====================================================================================================
     10  Strahl-Detektiv (Fuchs, AB II/III): Ausschnitt mit zwei bekannten Zahlen und unbekannter Skala
     ===================================================================================================== */
  const FO = ['pfeil', 'schritt', 'warum', 'finde', 'mitte'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), base = { kind, meta: { ab: kind === 'warum' || kind === 'finde' ? 'III' : 'II', competence: 'forschen' } };
      let d; do { d = rng.pick([2, 5, 10, 20, 25, 50, 100]); } while (kind === 'warum' && d === 10);
      const N = kind === 'mitte' ? rng.pick([4, 6, 8]) : rng.int(5, 8), s0 = d * rng.int(0, Math.floor(1000 / d) - N);
      const i = kind === 'mitte' ? 0 : rng.int(0, 2), j = kind === 'mitte' ? N : Math.min(N, i + rng.int(2, 4)), m = j - i, p = s0 + i * d, q = s0 + j * d, diff = q - p;
      let k; do { k = rng.int(0, N); } while (k === i || k === j);
      if (kind === 'mitte') k = N / 2;
      const n = s0 + k * d, cfg = { mode: 'line', min: s0, max: s0 + N * d, unit: d, plainTicks: true, labels: [p, q], snap: d };
      const vars = { p, q, m, diff, d, n, half: diff / 2 }, data = { p, q, m, d, n, k, i, N, s0, diff, cfg, vars, pointer: kind === 'pfeil' || kind === 'mitte' ? n : null };
      const hints = [hint(1, kind === 'mitte' ? 'fo.mitte.h1' : 'fo.h1', vars, {}), hint(2, kind === 'mitte' ? 'fo.mitte.h2' : kind === 'pfeil' ? 'fo.h2.pfeil' : kind === 'finde' ? 'fo.finde.h2' : 'fo.h2.schritt', vars, { labels: true })];
      if (kind === 'pfeil' || kind === 'mitte') return Object.assign(base, { key: kind + p + '-' + q + '-' + n, prompt: T('fo.' + kind + '.p', vars), data, answerType: 'number', solution: n, maxLen: 4, hints });
      if (kind === 'schritt') return Object.assign(base, { key: 'schritt' + p + '-' + q + '-' + m, prompt: T('fo.schritt.p', vars), data, answerType: 'number', solution: d, maxLen: 4, hints });
      if (kind === 'warum') {
        const order = rng.shuffle(['a', 'b', 'c']);
        return Object.assign(base, { key: 'warum' + p + '-' + q + '-' + m + order.join(''), prompt: T('fo.warum.p', vars), data, answerType: 'choice', solution: 'a', choices: order.map(v => ({ value: v, label: T('fo.warum.' + v, vars) })), hints });
      }
      // finde: Zahlen, die genau an einem Strich stehen
      const on = rng.shuffle(Array.from({ length: N + 1 }, (_, x) => x).filter(x => x !== i && x !== j)).slice(0, 4).map(x => s0 + x * d), off = new Set();
      while (off.size < 3) { const x = s0 + d * rng.int(0, N - 1) + rng.int(1, d - 1); if (x > 0) off.add(x); }
      const nums = on.concat([...off]).sort((x, y) => x - y), sol = nums.filter(x => (x - s0) % d === 0);
      vars.list = sol.join(', '); hints[1] = hint(2, 'fo.finde.h2', vars, { labels: true });
      return Object.assign(base, { key: 'finde' + nums.join('-'), prompt: T('fo.finde.p', vars), data: Object.assign(data, { nums }), answerType: 'multi', solution: sol, hints });
    },
    check(task, ans) {
      const k = task.kind, d = task.data;
      if (k === 'finde') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]));
      if (k === 'warum') return res(ans === 'a', ans === 'a' ? undefined : 'SKALA');
      const a = Number(ans);
      if (a === task.solution) return res(true);
      if (k === 'schritt') return res(false, a === d.diff || a === 1 || a === 10 ? 'SKALA' : Math.abs(a - d.d) === 1 ? 'Z±1' : undefined);
      if (k === 'pfeil') return res(false, (a === d.p + (d.k - d.i) || a === d.p + (d.k - d.i) * 10) ? 'SKALA' : Math.abs(a - d.n) === 1 ? 'Z±1' : undefined);
      return res(false, Math.abs(a - d.n) === 1 ? 'Z±1' : a < d.p || a > d.q ? 'GROESSER_KLEINER' : undefined);
    },
    brief: ans => (Array.isArray(ans) ? ans.join(',') : ans),
    solve: task => task.solution,
    label: task => ({ pfeil: 'Zahl am Pfeil: ', schritt: 'Schrittgröße: ', warum: 'Begründe Schritt: ', finde: 'Zahlen am Strich: ', mitte: 'Mitte: ' }[task.kind]) + task.data.p + ' und ' + task.data.q,
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { const f = mount(stage, ctx, task.data.cfg); if (task.data.pointer != null) f.setPointer(task.data.pointer); },
    input(entry, task, submit) { const api = LA.inputs.multi(entry, task.data.nums, submit), sol = api.solution; api.solution = t => sol(t.solution); return api; },
    applyHint(hi, task) { const f = cur.f, d = task.data; if (hi.stage === 1) { f.jumps = [{ from: d.p, to: d.q }]; f.render(); } if ((hi.action || {}).labels) { f.jumps = []; f.highlight('labels'); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     Zahlenstrahl erkunden (auch Werkzeugmodus): Zoom und Verschieben, Sprünge zeichnen und löschen
     ===================================================================================================== */
  function tool(box, ctx) {
    box.classList.add('a5-free');
    const top = h('div', { class: 'a5-bar', role: 'radiogroup' }), holder = h('div', { class: 'a5-line' }), bar = h('div', { class: 'a5-bar', role: 'toolbar' }), note = h('p', { class: 'a5-note', text: T('free.hint') });
    let range = '100', f = null, mode = 'jump';
    const build = () => {
      if (f) f.destroy();
      holder.replaceChildren();
      const opts = range === '20' ? { mode: 'row', min: 0, max: 20 } : { mode: 'line', min: 0, max: +range, zoom: true, minSpan: range === '1000' ? 20 : +range >= 10000 ? +range / 10000 : 10 };      // große Strahlen: Zoom über vier Zehnerpotenzen
      f = new NL(holder, Object.assign({ figure: ctx.settings.figur !== false ? figName(ctx.lp) : null, tool: mode }, opts));
      f.on('gesture', gs => { if (gs.kind === 'jump') { const j = f.jumps[f.jumps.length - 1]; f.setFigure(j.to); } });
      const sel = (b, on) => { b.classList.toggle('is-sel', on); b.setAttribute('aria-pressed', String(on)); };
      const jumpBtn = h('button', { type: 'button', class: 'btn', text: T('tb.jump'), onclick: () => { mode = 'jump'; f.setTool('jump'); sel(jumpBtn, true); sel(panBtn, false); } });
      const panBtn = h('button', { type: 'button', class: 'btn', text: T('tb.pan'), onclick: () => { mode = 'pan'; f.setTool('pan'); sel(jumpBtn, false); sel(panBtn, true); } });
      sel(jumpBtn, mode === 'jump'); sel(panBtn, mode === 'pan');
      const zoomable = range !== '20';
      bar.replaceChildren(...[jumpBtn, zoomable ? panBtn : null, zoomable ? h('button', { type: 'button', class: 'btn', text: T('tb.zoomin'), onclick: () => f.zoomBy(2) }) : null,
        zoomable ? h('button', { type: 'button', class: 'btn', text: T('tb.zoomout'), onclick: () => f.zoomBy(0.5) }) : null, zoomable ? h('button', { type: 'button', class: 'btn', text: T('tb.all'), onclick: () => f.setView(f.o.min, f.o.max) }) : null,
        h('button', { type: 'button', class: 'btn', text: T('tb.undo'), onclick: () => f.undo() }), h('button', { type: 'button', class: 'btn', text: T('tb.clear'), onclick: () => { f.clear(); f.setFigure(null); } })].filter(Boolean));      // ohne Zoom entfallen Knöpfe (replaceChildren würde null als Text einsetzen)
      if (!zoomable && mode === 'pan') { mode = 'jump'; f.setTool('jump'); sel(jumpBtn, true); }
      for (const b of top.children) { const on = b.dataset.range === range; b.classList.toggle('is-sel', on); b.setAttribute('aria-checked', String(on)); }
      LA.app.freeLine = f;
    };
    for (const r of ['20', '100', '1000', '10000', '1000000']) top.append(h('button', { type: 'button', class: 'btn', role: 'radio', 'data-range': r, text: T('range.' + r), onclick: () => { range = r; build(); } }));
    box.append(top, holder, bar, note);
    ctx.onLeave(() => f && f.destroy());
    build();
  }

  /* =====================================================================================================
     8  Zahlen-Versteck (Partnerspiel, auch allein gegen die App): Positionen antippen, Antwort „größer/kleiner“
     ===================================================================================================== */
  function versteck(box, ctx) {
    const c = lineCfg(ctx.level === 5 ? 5 : 3, 0);
    box.classList.add('a5-free');
    const say = h('p', { class: 'prompt a5-say', 'aria-live': 'polite' }), holder = h('div', { class: 'a5-line' }), ctrl = h('div', { class: 'a5-bar' }), list = h('div', { class: 'a5-list', 'aria-live': 'polite' });
    box.append(say, holder, ctrl, list);
    const f = new NL(holder, Object.assign({ figure: ctx.settings.figur !== false ? figName(ctx.lp) : null, tool: 'pick' }, c));
    ctx.onLeave(() => f.destroy());
    LA.shell.currentText = () => say.textContent;
    let setter = 1, secret = null, tries = 0, phase = 'set', byApp = false;
    const state = () => { LA.app.hide = { phase, secret, tries }; };
    const startSet = () => {
      phase = 'set'; secret = null; tries = 0; byApp = false;
      list.replaceChildren(); f.setInteractive(true); f.setFigure(null); f.setCards([{ id: 's', label: '?' }]);
      say.textContent = T('vs.set', { p: setter, q: 3 - setter });
      const hide = h('button', { type: 'button', class: 'btn btn-primary', text: T('vs.hide'), disabled: true, onclick: () => { secret = f.marks.s; startGuess(); } });
      ctrl.replaceChildren(hide, h('button', { type: 'button', class: 'btn', text: T('vs.app'), onclick: () => { byApp = true; secret = c.unit * LA.rng.fair.int(1, (c.max - c.min) / c.unit - 1); startGuess(); } }));
      cur = { hideBtn: hide };
      state();
    };
    const startGuess = () => {
      phase = 'guess';
      f.setCards([{ id: 'g0', label: '?' }]);
      say.textContent = byApp ? T('vs.guess.app') : T('vs.guess', { q: 3 - setter });
      ctrl.replaceChildren();
      state();
    };
    f.on('gesture', gs => {
      if (gs.kind !== 'place') return;
      if (phase === 'set') { const b = cur && cur.hideBtn; if (b) b.disabled = false; f.cards[0].label = f.marks.s; f.render(); return; }
      if (phase !== 'guess') return;
      const id = 'g' + tries, guess = f.marks[id];
      tries++;
      const card = f.cards.find(k => k.id === id);
      card.label = guess;
      if (guess === secret) {
        phase = 'done'; card.cls = 'is-ok'; f.active = null; f.setInteractive(false); f.setFigure(secret); LA.feedback.tone();
        say.textContent = T(tries === 1 ? 'vs.found.1' : 'vs.found', { n: secret, k: tries });
        ctrl.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary', text: T('vs.again'), onclick: () => { if (!byApp) setter = 3 - setter; startSet(); } }));
      } else {
        list.prepend(h('span', { class: 'tag a5-a', text: T(secret > guess ? 'vs.bigger' : 'vs.smaller', { g: guess }) }));
        f.cards.push({ id: 'g' + tries, label: '?' }); f.active = 'g' + tries; f.render();
      }
      state();
    });
    startSet();
  }

  // Der Strahl braucht die volle Breite: alle Aufgaben nutzen das breite Layout (Eingabe unter dem Arbeitsbereich)
  for (const m of [ablesen, setzen, nachbarn, ordnen, schritte, springen, schaetzen, raetsel, forscher]) { const gen = m.generate; m.generate = (...a) => Object.assign(gen(...a), { wide: true }); }

  LA.app = {
    lineCfg, hiddenNumber, skala, hopsTo, jumpData, fits,      // für Tests
    tool,
    bigError, BIG,
    modes: { nachbarng, frei: { free: tool }, ablesen, setzen, nachbarn, ordnen, schritte, springen, schaetzen, versteck: { free: versteck }, raetsel, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
