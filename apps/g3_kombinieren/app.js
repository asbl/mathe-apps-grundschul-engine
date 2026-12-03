/* G3 Kombinier-Werkstatt – App-Karte G3 in LERNAPPS.md.
   Übungsformen: finde · ordne · wieviele · reihenfolge · duell (zu zweit, frei) · forscher
   Vollständigkeit und Doppelte prüft LA.Combi durch Aufzählen aller Möglichkeiten; Anzahlen werden nie hinterlegt. */
(function (g) {
  'use strict';
  const LA = g.LA, CB = LA.Combi;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode) => (ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }));
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const ABC = 'ABCDEFGH';
  const opt = list => list.map(x => ({ id: x[0], label: x[1], color: x[2] }));
  const TOPS = [['r', 'rot', '#e4572e'], ['b', 'blau', '#2f7fd0'], ['g', 'gelb', '#f2c230'], ['n', 'grün', '#4c9f50']], PANTS = [['a', 'grau', '#8d99a3'], ['o', 'braun', '#8b5a2b'], ['l', 'lila', '#8e6bbf'], ['s', 'schwarz', '#3a4248'], ['w', 'weiß', '#fdfdfd']], HATS = [['e', 'orange', '#f08a24'], ['t', 'türkis', '#4fb7b3'], ['p', 'rosa', '#f29bb2']];
  const EIS = [['v', 'Vanille', '#f7e7a6'], ['c', 'Schoko', '#7b4a2d'], ['e', 'Erdbeere', '#f29bb2'], ['z', 'Zitrone', '#f2e05a'], ['m', 'Minze', '#a8e0c0']];
  /* Baupläne der Aufgaben; rng wählt nur, welche Teile mitspielen */
  const MAKE = {
    kleidung: (rng, a, b) => ({ look: 'kleidung', type: 'produkt', slots: [{ name: 'T-Shirt', options: opt(rng.shuffle(TOPS).slice(0, a)) }, { name: 'Hose', options: opt(rng.shuffle(PANTS).slice(0, b)) }], ctx: T('ctx.kleidung') }),
    kleidung3: (rng, c, a, b) => ({ look: 'kleidung', type: 'produkt', slots: [{ name: 'Mütze', options: opt(rng.shuffle(HATS).slice(0, c)) }, { name: 'T-Shirt', options: opt(rng.shuffle(TOPS).slice(0, a)) }, { name: 'Hose', options: opt(rng.shuffle(PANTS).slice(0, b)) }], ctx: T('ctx.kleidung3') }),
    turm: (rng, n, k, rep) => ({ look: 'turm', type: 'folge', items: opt(rng.shuffle(TOPS).slice(0, n)), k, rep: !!rep, ordered: true, ctx: T(rep ? 'ctx.turm.rep' : 'ctx.turm', { k }) }),
    zahl: (rng, n, k) => ({ look: 'zahl', type: 'folge', items: rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, n).sort((x, y) => x - y).map(d => ({ id: String(d), label: String(d), color: '#fff' })), k, rep: false, ordered: true, ctx: T('ctx.zahl', { k }) }),
    waffel: (rng, n, k) => ({ look: 'waffel', type: 'folge', items: opt(rng.shuffle(EIS).slice(0, n)), k, rep: false, ordered: true, ctx: T('ctx.waffel', { k }) }),
    becher: (rng, n, k, rep) => ({ look: 'becher', type: 'folge', items: opt(rng.shuffle(EIS).slice(0, n)), k, rep: !!rep, ordered: false, ctx: T(rep ? 'ctx.becher.rep' : 'ctx.becher', { k }) })
  };
  const make = (rng, r) => Object.assign(MAKE[r[0]](rng, ...r.slice(1)), { recipe: r });
  const keysOf = spec => CB.all(spec).map(c => CB.key(spec, c)).sort();
  const sig = spec => spec.recipe.join('') + (spec.type === 'produkt' ? spec.slots.map(s => s.options.map(o => o.id).join('')).join('|') : spec.items.map(o => o.id).join(''));
  const POOL = {
    1: { F: [['kleidung', 2, 2], ['turm', 2, 2, true]], S: [['kleidung', 2, 2], ['kleidung', 2, 3], ['kleidung', 3, 2], ['turm', 2, 2, true]], Fuchs: [['kleidung', 2, 3], ['kleidung', 3, 2], ['kleidung', 3, 3], ['turm', 3, 2], ['turm', 2, 2, true]] },
    2: { F: [['kleidung', 2, 3], ['kleidung', 3, 2]], S: [['kleidung', 3, 3], ['kleidung', 2, 4], ['zahl', 3, 3], ['turm', 3, 2]], Fuchs: [['kleidung', 3, 4], ['zahl', 3, 3], ['zahl', 3, 2], ['turm', 3, 3], ['kleidung', 2, 4]] },
    3: { F: [['zahl', 3, 3], ['kleidung', 3, 3], ['waffel', 3, 2]], S: [['kleidung3', 2, 2, 2], ['waffel', 3, 2], ['turm', 4, 2], ['turm', 2, 3, true], ['becher', 4, 2]], Fuchs: [['kleidung3', 2, 3, 2], ['waffel', 4, 2], ['becher', 4, 2], ['becher', 3, 2, true], ['zahl', 4, 2]] }
  };

  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'g3-mat' });
    stage.append(wrap);
    cur = { wrap, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); });
    return cur;
  }
  const builder = opts => { const b = new CB(cur.wrap, opts); cur.parts.push(b); cur.cb = b; return b; };
  const story = text => cur.wrap.prepend(h('div', { class: 'g3-story' }, h('p', { text })));
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.cb) cur.cb.setInteractive(false); if (onLock) onLock(); } });
  const fig = (spec, combo, s, part) => { const el = h('span', { class: 'g3-fig', role: 'img', 'aria-label': part != null ? '' : CB.label(spec, combo) }); el.innerHTML = CB.draw(spec, combo, s || 44, part); return el; };
  /* gemeinsame Teile der Sammel-Formen (Antwort = gefundene Möglichkeiten) */
  const collect = {
    check(task, ans) { return res(same(ans, task.solution)); },
    brief: (ans, task) => ans.length + ' von ' + task.solution.length + ' gefunden',
    solve: task => task.solution.slice(),
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.cb.getValue().found),
    applyHint(hi, task) { const a = hi.action || {}; if (a.tool) cur.cb.highlight(CB.size(task.data.spec) === 2 ? 'tabelle' : 'baum'); if (a.show) { cur.locked = true; cur.cb.setInteractive(false); cur.cb.animateSolution([{ add: CB.all(task.data.spec) }]); } }
  };

  /* 1  Finde alle (AB II) */
  const finde = Object.assign({}, collect, {
    generate(level, lp, rng) {
      const spec = make(rng, rng.pick(POOL[level][lp])), sol = keysOf(spec), v = { n: sol.length };
      return { key: 'fi' + sig(spec), prompt: T('fi.p'), data: { spec, n: sol.length, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fi.h1', v, { tool: true }), hint(2, 'fi.h2', v, { show: true })], meta: { ab: 'II', competence: 'finden' } };
    },
    label: task => 'Finde alle: ' + task.data.spec.ctx + ' (' + task.data.n + ')',
    praise: task => T('fi.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); builder({ spec: task.data.spec }); story(task.data.spec.ctx); },
    resultText: resultText('finde')
  });

  /* 2  Ordne deine Lösungen (AB II): die Ordnung zeigt Lücken – fehlende Möglichkeiten ergänzen */
  const ordne = Object.assign({}, collect, {
    generate(level, lp, rng) {
      for (;;) {
        const spec = make(rng, rng.pick(POOL[level][lp === 'F' ? 'S' : lp])), all = CB.all(spec); if (all.length < 6) continue;
        const m = lp === 'F' ? 1 : lp === 'S' ? 2 : 3, order = rng.shuffle(all.map((_, i) => i)), miss = order.slice(0, m).sort((x, y) => x - y), fixed = all.filter((_, i) => !miss.includes(i)), v = { n: all.length, m };
        return { key: 'or' + sig(spec) + ':' + miss.join('.'), prompt: T('or.p'), data: { spec, fixed, missing: miss.map(i => all[i]), n: all.length, vars: v }, answerType: 'component', solution: keysOf(spec), hints: [hint(1, 'or.h1', v, {}), hint(2, 'or.h2', v, { show: true })], meta: { ab: 'II', competence: 'finden' } };
      }
    },
    label: task => 'Ergänze ' + task.data.missing.length + ' fehlende von ' + task.data.n + ': ' + task.data.spec.ctx,
    praise: task => T('or.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); builder({ spec: d.spec, fixed: d.fixed, tool: CB.size(d.spec) === 2 ? 'tabelle' : 'baum', tools: false }); story(d.spec.ctx); },
    resultText: resultText('ordne')
  });

  /* 3  Wie viele sind es? Ohne alle zu legen (AB III) */
  const fall = (n, k) => Array.from({ length: k }, (_, i) => n - i).join(' · ');
  const wieviele = {
    generate(level, lp, rng) {
      const r = rng.pick(level === 2 ? (lp === 'F' ? [['kleidung', 2, 3], ['kleidung', 3, 2], ['kleidung', 2, 4]] : [['kleidung', rng.int(2, 4), rng.int(2, 5)], ['kleidung', rng.int(3, 4), rng.int(3, 5)], ['zahl', 3, 3], ['turm', 3, 2]]) : (lp === 'F' ? [['kleidung', rng.int(3, 4), rng.int(3, 5)], ['zahl', 3, 3]] : [['kleidung3', 2, rng.int(2, 3), rng.int(2, 4)], ['zahl', 4, 2], ['zahl', 4, 3], ['waffel', rng.int(3, 5), 2], ['becher', rng.int(3, 5), 2], ['turm', 4, 3]])), spec = make(rng, r), s = CB.count(spec);
      const sizes = spec.type === 'produkt' ? spec.slots.map(x => x.options.length) : null, n = spec.type === 'folge' ? spec.items.length : 0, k = spec.k, other = spec.type === 'folge' ? CB.count(Object.assign({}, spec, { ordered: !spec.ordered })) : null;
      const calc = sizes ? sizes.join(' · ') : spec.ordered ? fall(n, k) : fall(n, k) + ' : 2', v = { calc, s, n, k, a: sizes ? sizes[sizes.length - 2] : 0, b: sizes ? sizes[sizes.length - 1] : 0, c: sizes && sizes.length === 3 ? sizes[0] : 0 };
      return { key: 'wv' + sig(spec), prompt: T('wv.p'), data: { spec, story: T('wv.s.' + (r[0] === 'turm' ? 'turm' : r[0]), v), sumTrap: sizes ? sizes.reduce((x, y) => x + y, 0) : null, other, vars: v }, answerType: 'number', solution: s, maxLen: 3, hints: [hint(1, sizes ? 'wv.h1.produkt' : spec.ordered ? 'wv.h1.folge' : 'wv.h1.becher', v, {}), hint(2, 'wv.h2', v, {})], meta: { ab: 'III', competence: 'zaehlen' } };
    },
    check(task, ans) { const a = Number(ans), d = task.data; return a === task.solution ? res(true) : res(false, d.sumTrap != null && a === d.sumTrap ? 'SUMME_STATT_PRODUKT' : d.other != null && a === d.other ? 'REIHENFOLGE' : undefined); },
    solve: task => task.solution,
    label: task => 'Wie viele? ' + task.data.story + ' (' + task.data.vars.calc + ')',
    praise: task => T('wv.ok', task.data.vars),
    render(stage, task, ctx) {
      const sp = task.data.spec; mount(stage, ctx);
      const rows = sp.type === 'produkt' ? sp.slots.map((sl, p) => h('div', { class: 'g3-row', role: 'img', 'aria-label': sl.options.length + ' ' + sl.name }, h('b', { text: sl.name }), sl.options.map(o => fig(sp, [o.id], 44, p)))) : [h('div', { class: 'g3-row', role: 'img', 'aria-label': sp.items.map(o => o.label).join(', ') }, sp.items.map(o => fig(sp, [o.id], 44, 0)))];
      cur.wrap.append(h('div', { class: 'g3-items' }, rows)); story(task.data.story);
    },
    resultText: resultText('wieviele')
  };

  /* 4  Mit/ohne Reihenfolge: Eis in der Waffel oder im Becher (AB III) */
  const reihenfolge = Object.assign({}, collect, {
    generate(level, lp, rng) {
      const look = rng.pick(['waffel', 'becher']), kind = rng.pick(lp === 'F' ? ['gleich', 'gleich', 'bauen'] : ['gleich', 'bauen', 'bauen']), meta = { ab: 'III', competence: 'reihenfolge' };
      if (kind === 'gleich') { const spec = make(rng, [look, 2, 2]), a = spec.items[0], b = spec.items[1], v = { a: a.label, b: b.label }; return { key: 'rfg' + look + a.id + b.id, prompt: T('rf.p.gleich'), data: { kind, look, spec, pair: [a.id, b.id], story: T('rf.s.' + look, v), vars: v }, answerType: 'choice', solution: look === 'waffel' ? 'verschieden' : 'gleich', choices: ['verschieden', 'gleich'].map(x => ({ value: x, label: T('rf.' + x) })), hints: [hint(1, 'rf.h1.' + look, v, {}), hint(2, 'rf.h2.' + look, v, {})], meta }; }
      const spec = make(rng, [look, lp === 'Fuchs' ? 4 : 3, 2]), sol = keysOf(spec), v = { n: sol.length };
      return { key: 'rfb' + sig(spec), prompt: T('fi.p'), data: { kind, look, spec, n: sol.length, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'rf.h1.' + look, v, { tool: true }), hint(2, 'fi.h2', v, { show: true })], meta };
    },
    check(task, ans) { const d = task.data; if (d.kind === 'gleich') return ans === task.solution ? res(true) : res(false, 'REIHENFOLGE'); return res(same(ans, task.solution)); },
    brief: (ans, task) => (task.data.kind === 'gleich' ? T('rf.' + ans) : ans.length + ' von ' + task.solution.length + ' gefunden'),
    solve: task => (Array.isArray(task.solution) ? task.solution.slice() : task.solution),
    label: task => (task.data.kind === 'gleich' ? 'Gleich oder verschieden? ' : 'Finde alle: ') + (task.data.look === 'waffel' ? 'Eis in der Waffel' : 'Eis im Becher') + (task.data.n ? ' (' + task.data.n + ')' : ''),
    praise: task => (task.data.kind === 'gleich' ? T('rf.ok.' + task.data.look) : T('fi.ok', task.data.vars)),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      if (d.kind === 'bauen') { builder({ spec: d.spec }); return story(d.spec.ctx); }
      cur.wrap.append(h('div', { class: 'g3-pair' }, fig(d.spec, d.pair, 70), fig(d.spec, d.pair.slice().reverse(), 70))); story(d.story);
    },
    resultText: resultText('reihenfolge')
  });

  /* 5  Wer findet mehr? (zu zweit): abwechselnd eine neue Möglichkeit; Doppelte geben keinen Punkt */
  function duell(box, ctx) {
    box.classList.add('g3-free');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), task = h('p', { class: 'g3-task' }), score = h('p', { class: 'g3-score', 'aria-live': 'polite' }), host = h('div', { class: 'g3-host' }), again = h('button', { type: 'button', class: 'btn g3-again', text: T('du.again') });
    box.append(say, task, score, host, again);
    let cb = null, st;
    const who = i => T(i ? 'du.k2' : 'du.k1');
    const pub = () => { score.textContent = T('du.score', { a: st.score[0], b: st.score[1] }); LA.app.duell = { turn: st.turn, score: st.score.slice(), total: st.total, found: cb.getValue().count, over: st.over }; };
    const start = () => {
      if (cb) cb.destroy(); const spec = make(rng, rng.pick([['kleidung', 3, 3], ['kleidung', 2, 4], ['zahl', 3, 3], ['turm', 3, 2], ['waffel', 3, 2], ['kleidung', 3, 2]]));
      st = { turn: 0, score: [0, 0], total: CB.count(spec), over: false }; cb = new CB(host, { spec, tools: false }); task.textContent = spec.ctx; say.textContent = T('du.turn', { k: who(0) });
      cb.on('add', e => { if (st.over || e.result === 'ungueltig') return; const k = who(st.turn); if (e.result === 'neu') st.score[st.turn]++; st.turn = 1 - st.turn;
        if (cb.getValue().count === st.total) { st.over = true; cb.setInteractive(false); say.textContent = T('du.over', { n: st.total, w: st.score[0] === st.score[1] ? T('du.tie') : T('du.win', { k: who(st.score[0] > st.score[1] ? 0 : 1) }) }); LA.feedback.tone(); }
        else say.textContent = (e.result === 'neu' ? T('du.new', { k }) : T('du.dup')) + ' ' + T('du.turn', { k: who(st.turn) });
        pub(); });
      pub();
    };
    again.onclick = start;
    if (ctx.onLeave) ctx.onLeave(() => cb && cb.destroy());
    start();
  }

  /* 6  Kombinier-Fuchs (AB III) */
  const FO = ['neu', 'neuzahl', 'fehlend', 'rueck', 'tuerme'];
  /** dieselbe Aufgabe mit einem zusätzlichen Teil auf Platz pos */
  const plusOne = (spec, pos) => Object.assign({}, spec, { slots: spec.slots.map((sl, i) => (i === pos ? Object.assign({}, sl, { options: sl.options.concat([{ id: 'x', label: 'neu', color: '#f29bb2' }]) }) : sl)) });
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'neu' || kind === 'neuzahl') {
        const a = rng.int(2, 4), b = rng.int(2, 4), spec = make(rng, ['kleidung', a, b]), n = CB.count(spec);
        if (kind === 'neu') { const m = CB.count(plusOne(spec, 0)), v = { a, b, n, m }, order = rng.shuffle(['a', 'b', 'c']); return { key: 'neu' + a + b + order[0], kind, prompt: T('fo.neu.p'), data: { spec, a, b, story: T('fo.neu.s', v), vars: v }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T('fo.neu.' + o, v) })), hints: [hint(1, 'fo.neu.h1', v, {}), hint(2, 'fo.neu.h2', v, {})], meta }; }
        const what = rng.pick(['shirt', 'hose']), m = CB.count(plusOne(spec, what === 'shirt' ? 0 : 1)), v = { a, b, n, m, plus: m - n, what: T('fo.neuzahl.' + what) };
        return { key: 'neuzahl' + a + b + what, kind, prompt: T('fo.neuzahl.p'), data: { spec, a, b, what, story: T('fo.neuzahl.s', v), vars: v }, answerType: 'number', solution: m, maxLen: 2, hints: [hint(1, 'fo.neuzahl.h1', v, {}), hint(2, 'fo.neuzahl.h2', v, {})], meta };
      }
      if (kind === 'fehlend') {
        const spec = make(rng, rng.pick([['kleidung', 3, 3], ['zahl', 3, 3], ['turm', 3, 2], ['waffel', 3, 2], ['kleidung', 2, 4]])), all = CB.all(spec), order = rng.shuffle(all.map((_, i) => i)), m = rng.int(2, 3), miss = order.slice(0, m), have = order.slice(m), cards = rng.shuffle(miss.concat(have.slice(0, 6 - m))).map(i => all[i]), missKeys = miss.map(i => CB.key(spec, all[i]));
        const sol = cards.map((c, i) => (missKeys.includes(CB.key(spec, c)) ? i : -1)).filter(i => i >= 0), v = { list: sol.map(i => CB.label(spec, cards[i])).join('; ') };
        return { key: 'fehlend' + sig(spec) + cards.map(c => c.join('')).join('.'), kind, prompt: T('fo.fehlend.p'), data: { spec, have: rng.shuffle(have.map(i => all[i])), cards, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.fehlend.h1', v, {}), hint(2, 'fo.fehlend.h2', v, { show: true })], meta };
      }
      if (kind === 'rueck') { for (;;) { const a = rng.int(2, 5), b = rng.int(2, 6); if (a * b > 24 || a > 4 || b > 5) continue; const spec = make(rng, ['kleidung', a, b]), n = CB.count(spec), v = { a, b, n }; return { key: 'rueck' + a + ':' + b, kind, prompt: T('fo.rueck.p'), data: { spec, a, story: T('fo.rueck.s', v), vars: v }, answerType: 'number', solution: b, maxLen: 2, hints: [hint(1, 'fo.rueck.h1', v, {}), hint(2, 'fo.rueck.h2', v, {})], meta }; } }
      const [n, k] = rng.pick([[3, 2], [3, 3], [4, 2], [4, 3]]), spec = make(rng, ['turm', n, k]), s = CB.count(spec), v = { n, k, calc: fall(n, k), s };
      return { key: 'tuerme' + n + k, kind: 'tuerme', prompt: T('fo.tuerme.p'), data: { spec, other: CB.count(Object.assign({}, spec, { ordered: false })), story: T('fo.tuerme.s', v), vars: v }, answerType: 'number', solution: s, maxLen: 2, hints: [hint(1, 'fo.tuerme.h1', v, {}), hint(2, 'fo.tuerme.h2', v, {})], meta };
    },
    check(task, ans) {
      const k = task.kind, d = task.data;
      if (k === 'fehlend') return res(same(ans, task.solution));
      if (k === 'neu') return ans === 'a' ? res(true) : res(false, ans === 'b' ? 'SUMME_STATT_PRODUKT' : undefined);
      const a = Number(ans); if (a === task.solution) return res(true);
      return res(false, k === 'neuzahl' && a === d.vars.n + 1 ? 'SUMME_STATT_PRODUKT' : k === 'rueck' && a === d.vars.n - d.a ? 'SUMME_STATT_PRODUKT' : k === 'tuerme' && a === d.other ? 'REIHENFOLGE' : undefined);
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => ABC[i]).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => (Array.isArray(task.solution) ? task.solution.slice() : task.solution),
    label: task => { const d = task.data, v = d.vars || {}; return { neu: 'Begründe: neues T-Shirt bei ' + v.a + ' mal ' + v.b, neuzahl: 'Anzahl nach neuem Teil (' + v.a + ' mal ' + v.b + ')', fehlend: 'Finde alle fehlenden Möglichkeiten', rueck: v.n + ' Möglichkeiten mit ' + v.a + ' T-Shirts: Hosen?', tuerme: 'Türme: ' + v.k + ' aus ' + v.n + ' Farben' }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind, sp = d.spec; mount(stage, ctx);
      if (k === 'fehlend') {
        cur.sel = [];
        const btns = d.cards.map((c, i) => { const b = h('button', { type: 'button', class: 'btn g3-card', 'aria-pressed': 'false', 'aria-label': 'Karte ' + ABC[i] + ': ' + CB.label(sp, c), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(y => y !== i) : cur.sel.concat(i).sort((p, q) => p - q); cur.draw(); } }, h('b', { text: ABC[i] })); b.append(fig(sp, c, 40)); return b; });
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(h('div', { class: 'g3-have', role: 'group', 'aria-label': 'Sammlung' }, d.have.map(c => fig(sp, c, 40))), h('div', { class: 'g3-cards', role: 'group' }, btns)); return story(sp.ctx);
      }
      if (k === 'tuerme') cur.wrap.append(h('div', { class: 'g3-items' }, h('div', { class: 'g3-row' }, sp.items.map(o => fig(sp, [o.id], 60, 0)))));
      else cur.wrap.append(h('div', { class: 'g3-items' }, sp.slots.map((sl, p) => h('div', { class: 'g3-row' }, h('b', { text: sl.name }), (k === 'rueck' && p === 1 ? [h('span', { class: 'g3-unknown', text: '?' })] : sl.options.map(o => fig(sp, [o.id], 44, p)))))));
      story(d.story);
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     Erweiterung 1.1 (W-G3): größere Anzahlen – Produktregel mit drei Ebenen (Baum), mit/ohne Reihenfolge, mit/ohne Wiederholung
     ===================================================================================================== */
  const NSV = 'http://www.w3.org/2000/svg';
  const GZ = ['produkt3', 'code', 'hand', 'podest'];
  /** Baumdiagramm mit drei Ebenen (nur für kleine Anzahlen gezeichnet) */
  function treeSvg(sizes, names) {
    const leaves = sizes.reduce((a, b) => a * b, 1), W = Math.max(320, leaves * 26), H = 210, svg = document.createElementNS(NSV, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('class', 'g3-tree'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', T('gz.baum', { calc: sizes.join(' · '), n: leaves }));
    let s = '', level = [[W / 2, 14]];
    sizes.forEach((n, d) => {
      const next = [], y = 14 + (d + 1) * 60, count = level.length * n;
      level.forEach(([x0, y0], i) => { for (let k = 0; k < n; k++) { const idx = i * n + k, x = (idx + 0.5) * W / count; s += `<line class="g3-edge" x1="${x0}" y1="${y0}" x2="${x}" y2="${y}"/><circle class="g3-node d${d}" cx="${x}" cy="${y}" r="6"/>`; next.push([x, y]); } });
      s += `<text class="g3-lvl" x="4" y="${y - 10}">${LA.esc(names[d])}</text>`;
      level = next;
    });
    svg.innerHTML = `<circle class="g3-node" cx="${W / 2}" cy="14" r="6"/>` + s;
    return svg;
  }
  const grosszahl = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(lp === 'F' ? ['produkt3', 'code', 'hand'] : GZ), meta = { ab: 'II', competence: 'zaehlen' };
      if (kind === 'produkt3') {
        const a = rng.int(2, lp === 'F' ? 3 : 5), b = rng.int(2, lp === 'F' ? 3 : 6), c = rng.int(2, 4), v = { a, b, c, s: a * b * c, ab: a * b, sum: a + b + c };
        return { key: 'gz' + kind + a + b + c, kind, prompt: T('gz.p.produkt3', v), data: { sizes: [a, b, c], wrong: { sum: a + b + c, two: a * b }, vars: v }, answerType: 'number', solution: a * b * c, maxLen: 3,
          hints: [hint(1, 'gz.h1.produkt3', v, {}), hint(2, 'gz.h2.produkt3', v, { tree: true })], meta };
      }
      if (kind === 'code') {
        const rep = rng.chance(0.5), n = rep ? rng.pick([3, 4, 5]) : rng.pick([4, 5, 6]), k = 3, s = rep ? n ** k : n * (n - 1) * (n - 2), other = rep ? n * (n - 1) * (n - 2) : n ** k, v = { n, k, s, calc: rep ? n + ' · ' + n + ' · ' + n : n + ' · ' + (n - 1) + ' · ' + (n - 2), w: T(rep ? 'gz.mit' : 'gz.ohne') };
        return { key: 'gz' + kind + rep + n, kind: kind + (rep ? 'M' : 'O'), prompt: T('gz.p.code', v), data: { rep, n, k, other, vars: v }, answerType: 'number', solution: s, maxLen: 3,
          hints: [hint(1, rep ? 'gz.h1.code.mit' : 'gz.h1.code.ohne', v, {}), hint(2, 'gz.h2.code', v, {})], meta: { ab: 'III', competence: 'zaehlen' } };
      }
      const n = rng.int(4, kind === 'hand' ? 10 : 8), ord = kind === 'podest', s = ord ? n * (n - 1) : n * (n - 1) / 2, other = ord ? n * (n - 1) / 2 : n * (n - 1), v = { n, s, n1: n - 1, all: n * (n - 1) };
      return { key: 'gz' + kind + n, kind, prompt: T('gz.p.' + kind, v), data: { n, ord, other, vars: v }, answerType: 'number', solution: s, maxLen: 3,
        hints: [hint(1, 'gz.h1.' + kind, v, {}), hint(2, 'gz.h2.' + kind, v, {})], meta: { ab: 'III', competence: 'zaehlen' } };
    },
    check(task, ans) {
      const a = Number(ans), d = task.data;
      if (a === task.solution) return res(true);
      if (task.kind === 'produkt3') return res(false, a === d.wrong.sum ? 'SUMME_STATT_PRODUKT' : a === d.wrong.two ? 'EBENE_VERGESSEN' : undefined);
      if (task.kind.startsWith('code')) return res(false, a === d.other ? 'WIEDERHOLUNG' : undefined);
      return res(false, a === d.other ? 'REIHENFOLGE' : undefined);
    },
    solve: task => task.solution,
    label: task => 'Große Anzahlen: ' + task.kind + ' = ' + task.solution,
    praise: task => T('gz.ok.' + task.kind.replace(/[MO]$/, ''), task.data.vars),
    variant: (task, rng, lp) => grosszahl.generate(task.level, lp, rng, task.kind.replace(/[MO]$/, '')),
    render(stage, task, ctx) { mount(stage, ctx); cur.treeHost = h('div', { class: 'g3-treehost' }); cur.wrap.append(h('div', { class: 'g3-icon', 'aria-hidden': 'true', text: { produkt3: '👕👖🧢', code: '🔒', hand: '🤝', podest: '🥇🥈' }[task.kind.replace(/[MO]$/, '')] }), cur.treeHost); },
    applyHint(hi, task) { if ((hi.action || {}).tree && task.data.sizes && task.solution <= 36) cur.treeHost.replaceChildren(treeSvg(task.data.sizes, [T('gz.e1'), T('gz.e2'), T('gz.e3')])); },
    resultText: resultText('grosszahl')
  };

  LA.app = { modes: { finde, ordne, wieviele, reihenfolge, duell: { free: duell }, forscher, grosszahl }, MAKE, POOL };
})(typeof globalThis !== 'undefined' ? globalThis : this);
