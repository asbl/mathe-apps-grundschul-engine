/* E5 Balkenwaage – App-Karte E5 in LERNAPPS.md.
   Übungsformen: schwerer · gleichgewicht · bestimmen · einheit · ergaenzen · raetsel (zu zweit, frei) · forscher
   Alle Gewichte in ganzen Gramm. */
(function (g) {
  'use strict';
  const LA = g.LA, B = LA.Balance;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode) => (ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }));
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const NAMES = ['Ida', 'Ben', 'Samet', 'Lina', 'Ali', 'Mia'];
  /* Alltagsgegenstände mit hinterlegtem Gewicht (g) und Größe auf der Schale (1 klein … 3 groß) */
  const OBJ = [
    ['feder', 'Feder', 'die', 1, 1], ['ballon', 'Ballon', 'der', 3, 3, 1], ['nuss', 'Nuss', 'die', 5, 1], ['stift', 'Stift', 'der', 10, 1], ['gummi', 'Gummi', 'der', 20, 1], ['watte', 'Watte', 'die', 50, 3],
    ['ei', 'Ei', 'das', 60, 1, 1], ['heft', 'Heft', 'das', 80, 2], ['seife', 'Seife', 'die', 100, 1], ['banane', 'Banane', 'die', 120, 2], ['apfel', 'Apfel', 'der', 150, 2, 1], ['tasse', 'Tasse', 'die', 200, 2],
    ['ball', 'Ball', 'der', 250, 3, 1], ['kissen', 'Kissen', 'das', 300, 3], ['buch', 'Buch', 'das', 400, 2], ['stein', 'Stein', 'der', 500, 1], ['kugel', 'Kugel', 'die', 800, 1, 1], ['flasche', 'Flasche', 'die', 1000, 2]
  ].map((o, i) => ({ id: o[0], name: o[1], art: o[2], g: o[3], size: o[4], round: !!o[5], color: ['#8ecae6', '#ffd6a5', '#caffbf', '#ffc6ff', '#fdffb6', '#bde0fe'][i % 6] }));
  const byId = id => OBJ.find(o => o.id === id);
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const the = o => o.art + ' ' + o.name, The = o => cap(o.art) + ' ' + o.name;
  const item = (o, gOver) => ({ g: gOver != null ? gOver : o.g, name: o.name, size: o.size, round: o.round, color: o.color });
  const packet = n => ({ g: n, name: B.fmt(n), size: 2, color: '#e8c9a0' });
  const SET1 = [1, 2, 5, 10, 20, 50], SET2 = [10, 20, 50, 100, 200, 500];

  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'e5-mat' });
    stage.append(wrap);
    cur = { wrap, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); });
    return cur;
  }
  const balance = opts => { const b = new B(cur.wrap, opts); cur.parts.push(b); cur.bl = b; return b; };
  const story = text => cur.wrap.prepend(h('div', { class: 'e5-story' }, h('p', { text })));
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.bl) cur.bl.setInteractive(false); if (onLock) onLock(); } });
  const laid = () => { const v = cur.bl.getValue(); return { total: v.pieces.reduce((a, b) => a + b, 0), pieces: v.pieces }; };
  const plus = list => list.map(x => B.fmt(x)).join(' + ');

  /* 1  Schwerer oder leichter? (P1, AB I) – F liest die Waage ab, S und Fuchs sagen erst voraus */
  const schwerer = {
    generate(level, lp, rng) {
      const trapWanted = lp === 'F' ? false : rng.chance(lp === 'S' ? 0.5 : 0.7), q = lp === 'F' ? 'schwerer' : rng.pick(['schwerer', 'schwerer', 'leichter']);
      for (;;) {
        const [a, b] = rng.shuffle(OBJ).slice(0, 2), heavy = a.g > b.g ? a : b, light = heavy === a ? b : a, trap = light.size > heavy.size;
        if (trap !== trapWanted || heavy.g < light.g * 2 || (!trap && light.size > heavy.size)) continue;
        const sol = q === 'schwerer' ? heavy : light, other = sol === heavy ? light : heavy, v = { A: The(sol), b: the(other), rel: q === 'schwerer' ? 'schwerer' : 'leichter' };
        return { key: 'sw' + a.id + '-' + b.id + q, prompt: T('sw.p.' + q), data: { left: a.id, right: b.id, q, trap, hold: lp !== 'F', vars: v }, answerType: 'choice', solution: sol.id, choices: [a, b].map(o => ({ value: o.id, label: o.name })), hints: [hint(1, 'sw.h1', v, { release: true }), hint(2, 'sw.h2', v, { release: true })], meta: { ab: 'I', competence: 'vergleichen' } };
      }
    },
    check(task, ans) { return ans === task.solution ? res(true) : res(false, task.data.trap ? 'GROESSE_GEWICHT' : undefined); },
    brief: ans => (byId(ans) || {}).name || String(ans),
    solve: task => task.solution,
    label: task => (task.data.q === 'schwerer' ? 'Was ist schwerer: ' : 'Was ist leichter: ') + byId(task.data.left).name + ' oder ' + byId(task.data.right).name + '?' + (task.data.trap ? ' (groß und leicht gegen klein und schwer)' : ''),
    praise: task => T('sw.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); balance({ left: [item(byId(d.left))], right: [item(byId(d.right))], hold: d.hold, interactive: false }); },
    onResult(task, r) { if (r.result === 'ok' && cur.bl) cur.bl.release(); },
    applyHint(hi) { if ((hi.action || {}).release) cur.bl.release(); },
    resultText: resultText('schwerer')
  };

  /* 2  Ins Gleichgewicht bringen (P1, AB I/II): Paket mit aufgedrucktem Gewicht, rechts Gewichtsstücke */
  const gleichgewicht = {
    generate(level, lp, rng) {
      const set = level === 1 ? SET1 : SET2, maxPieces = lp === 'F' ? 2 : lp === 'S' ? 3 : 4;
      for (;;) {
        const t = level === 1 ? (lp === 'F' ? rng.int(1, 10) * 10 : rng.int(3, 99)) : (lp === 'F' ? rng.int(1, 10) * 100 : rng.int(10, 99) * 10), few = B.fewest(t, set);
        if (!few || few.length < (lp === 'F' ? 1 : 2) || few.length > maxPieces) continue;
        const v = { t: B.fmt(t), list: plus(few) };
        return { key: 'gl' + t, prompt: T('gl.p'), data: { t, set, few, vars: v }, answerType: 'component', solution: { total: t, pieces: few }, hints: [hint(1, 'gl.h1', v, { side: 'right' }), hint(2, 'gl.h2', v, { show: true })], meta: { ab: 'II', competence: 'wiegen' } };
      }
    },
    check(task, ans) { return res(ans.total === task.data.t); },
    brief: ans => (ans.pieces.length ? plus(ans.pieces) + ' = ' + B.fmt(ans.total) : 'nichts aufgelegt'),
    solve: task => ({ total: task.data.t, pieces: task.data.few.slice() }),
    label: task => 'Ausgleichen: ' + B.fmt(task.data.t),
    praise: task => T('gl.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); balance({ left: [packet(d.t)], palette: d.set, max: 8 }); },
    input: (entry, task, submit) => doneInput(entry, submit, laid),
    applyHint(hi, task) { const a = hi.action || {}; if (a.side) cur.bl.highlight('right'); if (a.show) { cur.locked = true; cur.bl.setInteractive(false); cur.bl.highlight(null); cur.bl.animateSolution([{ clear: true }, { add: task.data.few }]); } },
    resultText: resultText('gleichgewicht')
  };

  /* 3  Gewicht bestimmen mit Gewichtsstücken (AB I) */
  const bestimmen = {
    generate(level, lp, rng) {
      const set = level === 1 ? SET1 : SET2;
      for (;;) {
        const o = rng.pick(OBJ.filter(x => (level === 1 ? x.g <= 100 : x.g >= 100))), lo = Math.max(1, Math.round(o.g * 0.8)), hi = Math.round(o.g * 1.2), w0 = level === 1 ? (lp === 'F' && o.g >= 10 ? Math.round(rng.int(lo, hi) / 5) * 5 : rng.int(lo, hi)) : Math.round(rng.int(lo, hi) / (lp === 'F' ? 50 : 10)) * (lp === 'F' ? 50 : 10), w = w0, few = w >= 1 ? B.fewest(w, set) : null;
        if (w < 1 || w < o.g * 0.75 || w > o.g * 1.25 || !few || few.length > (lp === 'F' ? 3 : 5)) continue;
        const v = { a: the(o), A: The(o), t: B.fmt(w), list: plus(few) };
        return { key: 'be' + o.id + w, prompt: T('be.p', v), data: { obj: o.id, w, set, few, vars: v }, answerType: 'number', solution: w, maxLen: 4, hints: [hint(1, 'be.h1', v, {}), hint(2, 'be.h2', v, { show: true })], meta: { ab: 'I', competence: 'wiegen' } };
      }
    },
    check(task, ans) { return res(Number(ans) === task.solution); },
    solve: task => task.solution,
    label: task => 'Gewicht bestimmen: ' + byId(task.data.obj).name + ' (' + B.fmt(task.data.w) + ')',
    praise: task => T('be.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); balance({ left: [item(byId(d.obj), d.w)], palette: d.set, max: 8 }); cur.wrap.append(h('div', { class: 'e5-unit', text: '? g' })); },
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.bl.setInteractive(false); cur.bl.animateSolution([{ clear: true }, { add: task.data.few }]); } },
    resultText: resultText('bestimmen')
  };

  /* 4  g oder kg? (AB I) – passende Einheit wählen und umwandeln */
  const THINGS = [
    ['Ein Apfel wiegt ungefähr 150', 'g'], ['Ein Brief wiegt ungefähr 20', 'g'], ['Eine Tafel Schokolade wiegt 100', 'g'], ['Ein Kind in der 3. Klasse wiegt ungefähr 30', 'kg'],
    ['Ein voller Schulranzen wiegt ungefähr 4', 'kg'], ['Eine Katze wiegt ungefähr 4', 'kg'], ['Ein Sack Kartoffeln wiegt 5', 'kg'], ['Ein Ei wiegt ungefähr 60', 'g'],
    ['Ein Bleistift wiegt ungefähr 10', 'g'], ['Ein großer Hund wiegt ungefähr 30', 'kg'], ['Ein Fahrrad wiegt ungefähr 12', 'kg'], ['Ein Brötchen wiegt ungefähr 50', 'g'],
    ['Ein voller Eimer Wasser wiegt ungefähr 10', 'kg'], ['Eine Maus wiegt ungefähr 20', 'g'], ['Eine Packung Mehl wiegt 1', 'kg'], ['Ein Buch wiegt ungefähr 400', 'g']
  ];
  const einheit = {
    generate(level, lp, rng) {
      const kind = rng.pick(lp === 'F' ? ['wahl', 'wahl', 'kg>g'] : ['wahl', 'wahl', 'kg>g', 'g>kg', 'kgg>g']), meta = { ab: 'I', competence: 'einheiten' };
      if (kind === 'wahl') { const i = rng.int(0, THINGS.length - 1), th = THINGS[i], v = { satz: th[0] + ' ' + th[1] + '.' }; return { key: 'eiw' + i, prompt: T('ei.p'), data: { kind, text: th[0], vars: v }, answerType: 'choice', solution: th[1], choices: ['g', 'kg'].map(u => ({ value: u, label: u })), hints: [hint(1, 'ei.h1', v, {}), hint(2, 'ei.h2', v, {})], meta }; }
      let from, to, sol, n = null, traps = [], way;
      if (kind === 'kg>g') { n = rng.int(1, 9); from = n + ' kg'; to = 'g'; sol = n * 1000; way = from + ' = ' + n + ' · 1000 g = ' + sol + ' g'; }
      else if (kind === 'g>kg') { const k = rng.int(1, 9); n = k * 1000; from = n + ' g'; to = 'kg'; sol = k; way = from + ' = ' + k + ' · 1000 g = ' + k + ' kg'; }
      else { const k = rng.int(1, 5), r = rng.pick([5, 8, 20, 50, 75, 250, 500]); from = k + ' kg ' + r + ' g'; to = 'g'; sol = k * 1000 + r; traps = [Number('' + k + r), k * 100 + r, k * 10000 + r, Number('' + k + r) * 10].filter(x => x !== sol); way = from + ' = ' + k * 1000 + ' g + ' + r + ' g = ' + sol + ' g'; }
      const v = { way };
      return { key: 'eiu' + from, prompt: T('ei.p.um'), data: { kind, from, to, n, traps, vars: v }, answerType: 'number', solution: sol, maxLen: 5, hints: [hint(1, 'ei.h1.um', v, {}), hint(2, 'ei.h2.um', v, {})], meta };
    },
    check(task, ans) {
      const d = task.data; if (d.kind === 'wahl') return res(ans === task.solution);
      const a = Number(ans), s = task.solution, q = a > s ? a / s : a > 0 ? s / a : 0;
      return a === s ? res(true) : res(false, [10, 100, 1000].includes(q) || d.traps.includes(a) ? 'UMWANDLUNG_NULLEN' : undefined);
    },
    solve: task => task.solution,
    label: task => (task.data.kind === 'wahl' ? 'g oder kg: ' + task.data.text + ' …' : 'Umwandeln: ' + task.data.from + ' = ? ' + task.data.to),
    praise: task => T(task.data.kind === 'wahl' ? 'ei.ok' : 'ei.ok.um', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      if (d.kind === 'wahl') cur.wrap.append(h('div', { class: 'e5-story e5-big' }, h('p', {}, d.text + ' ', h('span', { class: 'e5-gap', text: '?' }), '.')));
      else cur.wrap.append(h('div', { class: 'e5-eq' }, h('span', { text: d.from + ' = ' }), h('span', { class: 'e5-box', text: '?' }), h('span', { text: ' ' + d.to })), h('div', { class: 'e5-ref', text: T('ei.ref') }));
    },
    resultText: resultText('einheit')
  };

  /* 5  Ergänzen zu 1 kg (AB I) */
  const ergaenzen = {
    generate(level, lp, rng) {
      const set = lp === 'Fuchs' ? [5, 10, 20, 50, 100, 200, 500] : SET2;
      for (;;) {
        const x = lp === 'F' ? rng.int(1, 9) * 100 : lp === 'S' ? rng.int(2, 19) * 50 : rng.int(10, 198) * 5, s = 1000 - x, few = B.fewest(s, set);
        if (few.length > 6) continue;
        const v = { x, s };
        return { key: 'er' + x, prompt: T('er.p'), data: { x, set, few, traps: [100 - x, 10000 - x, s * 10, s / 10].filter(n => n > 0 && Number.isInteger(n)), vars: v }, answerType: 'number', solution: s, maxLen: 4, hints: [hint(1, 'er.h1', v, {}), hint(2, 'er.h2', v, { show: true })], meta: { ab: 'I', competence: 'einheiten' } };
      }
    },
    check(task, ans) { const a = Number(ans); return a === task.solution ? res(true) : res(false, task.data.traps.includes(a) ? 'UMWANDLUNG_NULLEN' : undefined); },
    solve: task => task.solution,
    label: task => 'Ergänzen zu 1 kg: ' + task.data.x + ' g + ?',
    praise: task => T('er.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); balance({ left: [{ g: 1000 }], right: [packet(d.x)], palette: d.set, max: 6 }); cur.wrap.append(h('div', { class: 'e5-unit', text: d.x + ' g + ? g = 1 kg' })); },
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.bl.setInteractive(false); cur.bl.animateSolution([{ clear: true }, { add: task.data.few }]); } },
    resultText: resultText('ergaenzen')
  };

  /* 6  Waagen-Rätsel (zu zweit): Kind 1 legt verdeckt einen Gegenstand auf, Kind 2 wiegt und findet ihn */
  function raetsel(box, ctx) {
    box.classList.add('e5-free');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), host = h('div', { class: 'e5-host' }), cards = h('div', { class: 'e5-cards', role: 'group' }), go = h('button', { type: 'button', class: 'btn btn-primary e5-go' });
    box.append(say, cards, go, host);
    let bl = null, st;
    const pub = () => { LA.app.raetsel = { phase: st.phase, secret: st.secret, tries: st.tries, pool: st.pool.map(o => o.id) }; };
    const draw = () => {
      cards.replaceChildren(...st.pool.map(o => { const b = h('button', { type: 'button', class: 'btn e5-card' + (st.pick === o.id ? ' is-sel' : ''), 'aria-pressed': String(st.pick === o.id), 'data-id': o.id, onclick: () => tap(o) }, h('b', { text: o.name }), h('span', { text: B.fmt(o.g) })); b.disabled = st.phase === 'done'; return b; }));
      go.hidden = st.phase === 'guess'; go.textContent = T(st.phase === 'done' ? 'wr.new' : 'wr.hide'); pub();
    };
    const tap = o => {
      if (st.phase === 'hide') { st.pick = st.pick === o.id ? null : o.id; return draw(); }
      st.tries++;
      if (o.id === st.secret) { st.phase = 'done'; st.pick = o.id; bl.setInteractive(false); bl.setState({ left: [item(o)] }); say.textContent = T('wr.good', { a: the(o), t: B.fmt(o.g), n: st.tries }); LA.feedback.tone(); }
      else say.textContent = T('wr.bad');
      draw();
    };
    const start = () => { if (bl) bl.destroy(); bl = null; host.replaceChildren(); st = { phase: 'hide', pick: null, secret: null, tries: 0, pool: rng.shuffle(OBJ.filter(o => o.g >= 5)).slice(0, 6).sort((a, b) => a.g - b.g) }; say.textContent = T('wr.p'); draw(); };
    go.onclick = () => {
      if (st.phase === 'done') return start();
      if (!st.pick) { say.textContent = T('wr.pick'); return; }
      const o = byId(st.pick); st.secret = o.id; st.pick = null; st.phase = 'guess'; say.textContent = T('wr.guess');
      bl = new B(host, { left: [{ g: o.g, name: '?', size: 2, color: '#d9dde1' }], palette: [5, 10, 20, 50, 100, 200, 500], max: 8 }); draw();
    };
    if (ctx.onLeave) ctx.onLeave(() => bl && bl.destroy());
    start();
  }

  /* 7  Waagen-Fuchs (AB III) */
  const FO = ['gleichung', 'alle', 'vier', 'begruende', 'wenig'];
  const kug = n => n + (n === 1 ? ' Kugel' : ' Kugeln');
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'gleichung') {
        for (;;) {
          const x = rng.int(2, 20), n2 = rng.int(0, 1), n1 = n2 + rng.int(1, 2), a = rng.pick([0, 1, 2, 3, 5, 10]), b = a + (n1 - n2) * x, fa = a ? B.fewest(a) : [], fb = B.fewest(b);
          if ((!n2 && !a) || fa.length > 2 || fb.length > 3) continue;
          const eq = kug(n1) + (a ? ' + ' + a + ' g' : '') + ' = ' + (n2 ? kug(n2) + ' + ' : '') + b + ' g', v = { eq, rest: kug(n1 - n2), r: b - a, x };
          return { key: 'gleichung' + [n1, a, n2, b].join('.'), kind, prompt: T('fo.gleichung.p'), data: { x, n1, n2, a, b, fa, fb, story: eq, vars: v }, answerType: 'number', solution: x, maxLen: 3, hints: [hint(1, 'fo.gleichung.h1', v, {}), hint(2, 'fo.gleichung.h2', v, {})], meta };
        }
      }
      if (kind === 'alle') {
        const set = rng.pick([[1, 2, 2], [1, 2, 5], [2, 2, 5], [1, 5, 10], [2, 5, 10], [1, 2, 10]]), sums = B.sums(set), cards = Array.from({ length: 10 }, (_, i) => i + 1), sol = cards.map((c, i) => (sums.includes(c) ? i : -1)).filter(i => i >= 0), v = { set: set.map(x => x + ' g').join(', '), list: sol.map(i => cards[i] + ' g').join(', ') };
        return { key: 'alle' + set.join('.'), kind, prompt: T('fo.alle.p', v), data: { set, cards, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.alle.h1', v, {}), hint(2, 'fo.alle.h2', v, { show: true })], meta };
      }
      if (kind === 'vier') {
        const n = rng.pick([3, 4]), good = n === 4 ? [1, 2, 4, 8] : [1, 2, 4], bad = rng.shuffle(n === 4 ? [[1, 2, 5, 10], [1, 3, 5, 7], [2, 4, 6, 8], [1, 2, 3, 9]] : [[1, 2, 5], [1, 3, 5], [2, 3, 4], [1, 3, 4]]).slice(0, 3), txt = s => s.map(x => x + ' g').join(', '), order = rng.shuffle([good].concat(bad)), v = { n, max: n === 4 ? 15 : 7, set: txt(good) };
        return { key: 'vier' + n + order.map(s => s.join('')).join('|'), kind, prompt: T('fo.vier.p', v), data: { n, max: v.max, sets: order, vars: v }, answerType: 'choice', solution: txt(good), choices: order.map(s => ({ value: txt(s), label: txt(s) })), hints: [hint(1, 'fo.vier.h1', v, {}), hint(2, 'fo.vier.h2', v, {})], meta };
      }
      if (kind === 'begruende') {
        for (;;) {
          const big = rng.pick(OBJ.filter(o => o.size === 3)), small = rng.pick(OBJ.filter(o => o.size === 1 && o.g >= 100)), name = rng.pick(NAMES), flip = rng.chance(0.5);
          if (small.g < big.g * 1.5) continue;
          const v = { name, Big: The(big), big: the(big), Small: The(small) }, order = rng.shuffle(['a', 'b', 'c']);
          return { key: 'begruende' + big.id + small.id + (flip ? 'r' : 'l') + order[0], kind, prompt: T('fo.begruende.p'), data: { big: big.id, small: small.id, flip, story: T('fo.begruende.s', v), vars: v }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T('fo.begruende.' + o, v) })), hints: [hint(1, 'fo.begruende.h1', v, {}), hint(2, 'fo.begruende.h2', v, {})], meta };
        }
      }
      for (;;) {
        const set = [1, 2, 5, 10, 20, 50, 100, 200, 500], t = rng.int(12, 990), few = B.fewest(t, set);
        if (few.length < 3 || few.length > 5) continue;
        const v = { t: B.fmt(t), k: few.length, list: plus(few) };
        return { key: 'wenig' + t, kind: 'wenig', prompt: T('fo.wenig.p', v), data: { t, set, few, vars: v }, answerType: 'component', solution: { total: t, pieces: few }, hints: [hint(1, 'fo.wenig.h1', v, {}), hint(2, 'fo.wenig.h2', v, { show: true })], meta };
      }
    },
    check(task, ans) {
      const k = task.kind, d = task.data;
      if (k === 'alle') return res(same(ans, task.solution));
      if (k === 'wenig') return res(ans.total === d.t && ans.pieces.length === d.few.length);
      if (k === 'begruende') return ans === 'a' ? res(true) : res(false, 'GROESSE_GEWICHT');
      if (k === 'vier') return res(ans === task.solution);
      return res(Number(ans) === task.solution);
    },
    brief: (ans, task) => (task.kind === 'alle' ? (ans.length ? ans.map(i => task.data.cards[i] + ' g').join(', ') : 'nichts gewählt') : task.kind === 'wenig' ? (ans.pieces.length ? plus(ans.pieces) : 'nichts aufgelegt') : String(ans)),
    solve: task => (task.kind === 'alle' ? task.solution.slice() : task.kind === 'wenig' ? { total: task.data.t, pieces: task.data.few.slice() } : task.solution),
    label: task => { const d = task.data; return { gleichung: 'Gleichungswaage: ' + d.story, alle: 'Finde alle Gewichte mit ' + (d.vars || {}).set, vier: 'Welche ' + d.n + ' Stücke wiegen alles von 1 g bis ' + d.max + ' g?', begruende: 'Begründe: groß heißt nicht schwer (' + (byId(d.big) || {}).name + ' und ' + (byId(d.small) || {}).name + ')', wenig: (d.vars || {}).t + ' mit möglichst wenigen Stücken' }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'gleichung') { const ball = { g: d.x, name: '?', size: 1, round: true, color: '#bde0fe' }, rep = (n, it) => Array.from({ length: n }, () => Object.assign({}, it)); balance({ left: rep(d.n1, ball).concat(d.fa.map(x => ({ g: x }))), right: rep(d.n2, ball).concat(d.fb.map(x => ({ g: x }))), interactive: false }); story(d.story); }
      else if (k === 'begruende') { const big = item(byId(d.big)), small = item(byId(d.small)); balance({ left: [d.flip ? small : big], right: [d.flip ? big : small], interactive: false }); story(d.story); }
      else if (k === 'wenig') balance({ left: [packet(d.t)], palette: d.set, max: 8 });
      else if (k === 'alle') {
        cur.sel = [];
        const btns = d.cards.map((c, i) => h('button', { type: 'button', class: 'btn e5-num', 'aria-pressed': 'false', text: c + ' g', onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(y => y !== i) : cur.sel.concat(i).sort((p, q) => p - q); cur.draw(); } }));
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(h('div', { class: 'e5-set', role: 'img', 'aria-label': d.vars.set }, d.set.map(x => h('span', { class: 'e5-w', text: x + ' g' }))), h('div', { class: 'e5-nums', role: 'group' }, btns));
      } else cur.wrap.append(h('div', { class: 'e5-story e5-big' }, h('p', { text: '1 g, 2 g, 3 g, … ' + d.max + ' g' })));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => (task.kind === 'wenig' ? laid() : cur.sel.slice())),
    applyHint(hi, task) { if (!(hi.action || {}).show) return; if (task.kind === 'wenig') { cur.locked = true; cur.bl.setInteractive(false); cur.bl.animateSolution([{ clear: true }, { add: task.data.few }]); } else if (cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     Erweiterung 1.1 (W-E5): Tonne; Umwandeln t/kg/g mit Komma (Kommazahlen werden ausgewählt, der Ziffernblock hat kein Komma)
     ===================================================================================================== */
  const SCHWER = [['Ein Elefant wiegt etwa', 5, 't'], ['Ein Auto wiegt etwa', 1, 't'], ['Ein Lastwagen wiegt etwa', 20, 't'], ['Ein Wal wiegt etwa', 100, 't'],
    ['Ein Kind wiegt etwa', 30, 'kg'], ['Ein Fahrrad wiegt etwa', 15, 'kg'], ['Ein Apfel wiegt etwa', 150, 'g'], ['Ein Brief wiegt etwa', 20, 'g'], ['Ein Sack Kartoffeln wiegt etwa', 10, 'kg'], ['Eine Tafel Schokolade wiegt etwa', 100, 'g']];
  const kz = (n, f) => String(n / f).replace('.', ',');
  const TK = ['wahl3', 't2kg', 'kg2t', 'kgkomma', 'g2kg', 'tkomma'];
  const tonne = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(lp === 'F' ? ['wahl3', 't2kg', 'kgkomma'] : TK), meta = { ab: 'I', competence: 'einheiten' };
      if (kind === 'wahl3') {
        const i = rng.int(0, SCHWER.length - 1), [txt, n, u] = SCHWER[i], v = { satz: txt + ' ' + n + ' ' + u + '.' };
        return { key: 'tw' + i, kind, prompt: T('to.p.wahl'), data: { text: txt + ' ' + n, n, u, vars: v }, answerType: 'choice', solution: u, choices: ['g', 'kg', 't'].map(x => ({ value: x, label: x })), hints: [hint(1, 'to.h1.wahl', v, {}), hint(2, 'to.h2.wahl', v, {})], meta };
      }
      const big = kind === 'kgkomma' || kind === 'g2kg' ? 'kg' : 't', small = big === 't' ? 'kg' : 'g', f = 1000;
      const whole = rng.int(kind === 'g2kg' ? 0 : 1, 9), part = rng.pick([500, 250, 750, 100, 200, 50]), n = kind === 't2kg' ? whole * f : whole * f + part;
      const dec = kz(n, f), v = { dec, big, small, n: LA.fmt(n) };
      const toSmall = kind === 't2kg' || kind === 'kgkomma' || kind === 'tkomma';
      const base = { key: 'to' + kind + n, kind, data: { n, f, big, small, toSmall, vars: v }, meta, hints: [hint(1, 'to.h1', v, {}), hint(2, toSmall ? 'to.h2.klein' : 'to.h2.gross', v, {})] };
      if (toSmall) {
        const [w, p2] = dec.split(','), traps = p2 ? [Number(w + p2), whole * f + Number(p2)].filter(x => x !== n) : [];
        return Object.assign(base, { prompt: T('to.p.klein', v), answerType: 'number', solution: n, maxLen: 6, data: Object.assign(base.data, { traps }) });
      }
      const opts = rng.shuffle([dec, kz(n, f * 10), kz(n * 10, f)]);
      return Object.assign(base, { prompt: T('to.p.gross', v), answerType: 'choice', solution: dec, choices: opts.map(o => ({ value: o, label: o + ' ' + big })) });
    },
    check(task, ans) {
      const d = task.data;
      if (task.kind === 'wahl3') return ans === task.solution ? res(true) : res(false);
      if (!d.toSmall) return ans === task.solution ? res(true) : res(false, 'KOMMA_FALSCH');
      const a = Number(ans), s0 = task.solution; if (a === s0) return res(true);
      if (d.traps.includes(a)) return res(false, 'KOMMA_FALSCH');
      const q = a > s0 ? a / s0 : a > 0 ? s0 / a : 0;
      return res(false, [10, 100, 1000].includes(q) ? 'UMWANDLUNG_NULLEN' : undefined);
    },
    solve: task => task.solution,
    label: task => (task.kind === 'wahl3' ? 'g, kg oder t: ' + task.data.text : 'Umwandeln ' + task.data.vars.dec + ' ' + task.data.big + ' = ' + task.data.n + ' ' + task.data.small),
    praise: task => T(task.kind === 'wahl3' ? 'to.ok.wahl' : 'to.ok', task.data.vars),
    variant: (task, rng, lp) => tonne.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      if (task.kind === 'wahl3') cur.wrap.append(h('div', { class: 'e5-story e5-big' }, h('p', {}, d.text + ' ', h('span', { class: 'e5-gap', text: '?' }), '.')));
      cur.wrap.append(h('div', { class: 'e5-ref', text: T('to.ref') }));
    },
    resultText: resultText('tonne')
  };

  LA.app = { modes: { schwerer, gleichgewicht, bestimmen, einheit, ergaenzen, raetsel: { free: raetsel }, forscher, tonne }, OBJ, THINGS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
