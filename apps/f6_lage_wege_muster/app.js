/* F6 Lage, Wege und Muster – App-Karte F6 in LERNAPPS.md.
   Übungsformen: wo · lege · ziel · programmieren · kuerzester · muster · wachsend · schatz (zu zweit, frei) · forscher
   Links und rechts gelten immer aus Sicht des Kindes vor dem Bildschirm; ein Perspektivwechsel kommt nur in der
   gekennzeichneten Forscheraufgabe „perspektive“ und in „Was sieht der Hase?“ (Genau hinsehen, Stufe 0) vor. */
(function (g) {
  'use strict';
  const LA = g.LA, GP = LA.GridPlan;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode) => (ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }));
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const eqC = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
  const K = c => c[0] + ',' + c[1];
  const NAMES = ['Ida', 'Ben', 'Samet', 'Lina', 'Ali', 'Mia'], ABC = 'ABCDEF', DIR = ['r', 'd', 'l', 'u'], STEP = GP.STEP;
  /* Gegenstände: Name, Artikel im Nominativ, Akkusativ, Dativ */
  const OBJ = [['Ball', 'der', 'den', 'dem'], ['Stuhl', 'der', 'den', 'dem'], ['Buch', 'das', 'das', 'dem'], ['Tasse', 'die', 'die', 'der'], ['Lampe', 'die', 'die', 'der'], ['Schuh', 'der', 'den', 'dem'], ['Auto', 'das', 'das', 'dem'], ['Teddy', 'der', 'den', 'dem'], ['Blume', 'die', 'die', 'der'], ['Hut', 'der', 'den', 'dem']]
    .map((o, i) => ({ name: o[0], nom: o[1] + ' ' + o[0], Nom: o[1][0].toUpperCase() + o[1].slice(1) + ' ' + o[0], akk: o[2] + ' ' + o[0], dat: o[3] + ' ' + o[0], color: ['#ffd6a5', '#caffbf', '#bde0fe', '#ffc6ff', '#fdffb6', '#d0f4de', '#e2cfea', '#ffe5b4', '#cdeac0', '#f1c0e8'][i] }));
  const obj = name => OBJ.find(o => o.name === name);
  const REL = { links: [-1, 0], rechts: [1, 0], ueber: [0, -1], unter: [0, 1] }, MIRROR = { links: 'rechts', rechts: 'links', ueber: 'ueber', unter: 'unter' };

  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'f6-mat' });
    stage.append(wrap);
    cur = { wrap, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); });
    return cur;
  }
  const plan = opts => { const p = new GP(cur.wrap, opts); cur.parts.push(p); cur.gp = p; return p; };
  const story = text => cur.wrap.prepend(h('div', { class: 'f6-story' }, h('p', { text })));
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.gp) cur.gp.setInteractive(false); if (onLock) onLock(); } });
  const arrowRow = (code, cls) => h('div', { class: 'f6-code ' + (cls || ''), role: 'img', 'aria-label': code.map(c => T('pr.' + c)).join(', ') }, code.map(c => h('span', { class: 'f6-arrow', text: GP.ARROW[c] })));

  /** Szene: Bezugsgegenstand in der Mitte, Nachbarn nach Wunsch, dazu weitere Gegenstände */
  function scene(rng, need, extra) {
    const names = rng.shuffle(OBJ.map(o => o.name)), ref = [rng.int(1, 2), 1], items = [{ x: ref[0], y: ref[1], name: names[0] }], used = new Set([K(ref)]);
    need.forEach((r, i) => { const c = [ref[0] + REL[r][0], ref[1] + REL[r][1]]; items.push({ x: c[0], y: c[1], name: names[i + 1], rel: r }); used.add(K(c)); });
    for (let i = 0, guard = 0; i < extra && guard < 50; guard++) { const c = [rng.int(0, 3), rng.int(0, 2)]; if (used.has(K(c)) || (Math.abs(c[0] - ref[0]) + Math.abs(c[1] - ref[1]) === 1)) continue; used.add(K(c)); items.push({ x: c[0], y: c[1], name: names[need.length + 1 + i] }); i++; }
    return { ref, items: items.map(it => Object.assign({ color: obj(it.name).color }, it)), free: names.slice(need.length + 1 + extra) };
  }

  /* 1  Wo liegt …? (AB I) */
  const wo = {
    generate(level, lp, rng) {
      const kind = rng.pick(['wo', 'was']), rels = lp === 'F' ? ['links', 'rechts'] : ['links', 'rechts', 'ueber', 'unter'], r = rng.pick(rels), meta = { ab: 'I', competence: 'lage' };
      const need = kind === 'was' ? (r === 'links' || r === 'rechts' ? ['links', 'rechts'] : ['ueber', 'unter']).concat(lp === 'F' ? [] : [rng.pick(r === 'links' || r === 'rechts' ? ['ueber', 'unter'] : ['links', 'rechts'])]) : [r], sc = scene(rng, need, kind === 'wo' ? rng.int(1, 2) : 0);
      const ref = obj(sc.items[0].name), target = obj(sc.items.find(it => it.rel === r).name), v = { A: target.Nom, rel: T('rel.' + r), dem: ref.dat };
      if (kind === 'wo') return { key: 'wo' + target.name + r + ref.name + sc.ref[0], prompt: T('wo.p.wo', v), data: { kind, r, items: sc.items, vars: v }, answerType: 'choice', solution: r, choices: rels.map(x => ({ value: x, label: T('rel.' + x) + ' ' + ref.dat })), hints: [hint(1, 'wo.h1', v, {}), hint(2, 'wo.h2', v, { hl: true })], meta };
      const order = rng.shuffle(sc.items.slice(1));
      return { key: 'was' + target.name + r + ref.name + sc.ref[0] + order[0].name, prompt: T('wo.p.was', v), data: { kind, r, items: sc.items, vars: v }, answerType: 'choice', solution: target.name, choices: order.map(it => ({ value: it.name, label: it.name })), hints: [hint(1, 'wo.h1', v, {}), hint(2, 'wo.h2', v, { hl: true })], meta };
    },
    check(task, ans) { const d = task.data; if (ans === task.solution) return res(true); const m = MIRROR[d.r]; return res(false, m !== d.r && (d.kind === 'wo' ? ans === m : (d.items.find(it => it.name === ans) || {}).rel === m) ? 'LINKS_RECHTS' : undefined); },
    brief: (ans, task) => (task.data.kind === 'wo' ? T('rel.' + ans) : String(ans)),
    solve: task => task.solution,
    label: task => (task.data.kind === 'wo' ? 'Wo liegt ' + task.data.vars.A + '? (' : 'Was liegt ' + task.data.vars.rel + ' ' + task.data.vars.dem + '? (') + task.data.vars.rel + ')',
    praise: task => T('wo.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.classList.add('f6-scene'); plan({ w: 4, h: 3, labels: false, items: task.data.items, interactive: false }); },
    applyHint(hi, task) { if ((hi.action || {}).hl) { const d = task.data, it = d.items.find(x => x.rel === d.r); cur.gp.highlight([[it.x, it.y]]); } },
    resultText: resultText('wo')
  };

  /* 2  Lege nach Anweisung (AB I) */
  const lege = {
    generate(level, lp, rng) {
      const r = rng.pick(lp === 'F' ? ['links', 'rechts'] : ['links', 'rechts', 'ueber', 'unter']), sc = scene(rng, [], lp === 'F' ? 0 : rng.int(1, 2)), ref = obj(sc.items[0].name), tok = obj(sc.free[0]), sol = [sc.ref[0] + REL[r][0], sc.ref[1] + REL[r][1]], m = [sc.ref[0] + REL[MIRROR[r]][0], sc.ref[1] + REL[MIRROR[r]][1]];
      const v = { den: tok.akk, A: tok.Nom, rel: T('rel.' + r), denRef: ref.akk, dem: ref.dat, f: GP.name(sol[0], sol[1]) };
      return { key: 'le' + tok.name + r + ref.name + K(sc.ref), prompt: T('le.p', v), data: { r, items: sc.items, token: { name: tok.name, color: tok.color }, mirror: eqC(m, sol) ? null : m, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'le.h1', v, { ref: true }), hint(2, 'le.h2', v, { show: true })], meta: { ab: 'I', competence: 'lage' } };
    },
    check(task, ans) { const s = task.solution; if (eqC(ans, s)) return res(true); return res(false, eqC(ans, task.data.mirror) ? 'LINKS_RECHTS' : ans && Math.abs(ans[0] - s[0]) + Math.abs(ans[1] - s[1]) === 1 ? 'EIN_FELD_DANEBEN' : undefined); },
    brief: ans => (ans ? 'Feld ' + GP.name(ans[0], ans[1]) : 'nichts gelegt'),
    solve: task => task.solution.slice(),
    label: task => 'Lege ' + task.data.vars.den + ' ' + task.data.vars.rel + ' ' + task.data.vars.denRef,
    praise: task => T('le.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.wrap.classList.add('f6-scene'); plan({ w: 4, h: 3, labels: false, items: d.items, pick: true, token: d.token }); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.gp.getValue().sel),
    applyHint(hi, task) { const a = hi.action || {}, d = task.data; if (a.ref) cur.gp.highlight([[d.items[0].x, d.items[0].y]]); if (a.show) { cur.locked = true; cur.gp.setInteractive(false); cur.gp.highlight(null); cur.gp.setState({ sel: task.solution }); } },
    resultText: resultText('lege')
  };

  /* 3  Wegbeschreibung lesen → Ziel (AB I) */
  const ziel = {
    generate(level, lp, rng) {
      const w = level === 1 ? (lp === 'F' ? 4 : 5) : 6, hh = w, len = level === 1 ? (lp === 'F' ? rng.int(2, 3) : rng.int(3, 4)) : (lp === 'F' ? rng.int(4, 5) : rng.int(5, 7));
      for (;;) {
        const start = [rng.int(0, w - 1), rng.int(0, hh - 1)], code = [], seen = new Set([K(start)]); let p = start, ok = true;
        for (let i = 0; i < len; i++) { const opts = DIR.filter(d => { const q = [p[0] + STEP[d][0], p[1] + STEP[d][1]]; return q[0] >= 0 && q[1] >= 0 && q[0] < w && q[1] < hh && !seen.has(K(q)); }); if (!opts.length) { ok = false; break; } const d = i > 0 && opts.includes(code[i - 1]) && rng.chance(0.45) ? code[i - 1] : rng.pick(opts); code.push(d); p = [p[0] + STEP[d][0], p[1] + STEP[d][1]]; seen.add(K(p)); }
        if (!ok || new Set(code).size < (len >= 3 ? 2 : 1) || (lp !== 'F' && !code.some(c => c === 'l' || c === 'r'))) continue;
        const mir = GP.walk({ w, h: hh }, start, code.map(c => (c === 'l' ? 'r' : c === 'r' ? 'l' : c))), v = { s: GP.name(start[0], start[1]), f: GP.name(p[0], p[1]) };
        return { key: 'zi' + w + K(start) + code.join(''), prompt: T('zi.p'), data: { w, h: hh, start, code, mirror: mir.ok && !eqC(mir.end, p) ? mir.end : null, vars: v }, answerType: 'component', solution: p, hints: [hint(1, 'zi.h1', v, {}), hint(2, 'zi.h2', v, { show: true })], meta: { ab: 'I', competence: 'wege' } };
      }
    },
    check(task, ans) { const s = task.solution; if (eqC(ans, s)) return res(true); return res(false, eqC(ans, task.data.mirror) ? 'LINKS_RECHTS' : ans && Math.abs(ans[0] - s[0]) + Math.abs(ans[1] - s[1]) === 1 ? 'EIN_FELD_DANEBEN' : undefined); },
    brief: ans => (ans ? 'Feld ' + GP.name(ans[0], ans[1]) : 'kein Feld gewählt'),
    solve: task => task.solution.slice(),
    label: task => 'Weg lesen ab ' + task.data.vars.s + ': ' + GP.arrows(task.data.code),
    praise: task => T('zi.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.wrap.append(arrowRow(d.code)); plan({ w: d.w, h: d.h, start: d.start, pick: true }); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.gp.getValue().sel),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.locked = true; cur.gp.setInteractive(false); cur.gp.animateSolution([{ code: task.data.code }, { sel: task.solution }]); } },
    resultText: resultText('ziel')
  };

  /* 4/5  Weg programmieren · Kürzester Weg (AB II) */
  /** ein kürzester Weg als Pfeilcode (Breitensuche mit Vorgängern) */
  function route(pl, a, b) {
    const blocks = new Set((pl.blocks || []).map(K)), prev = new Map([[K(a), null]]); let layer = [a];
    while (layer.length && !prev.has(K(b))) { const next = []; for (const p of layer) for (const d of DIR) { const q = [p[0] + STEP[d][0], p[1] + STEP[d][1]], k = K(q); if (q[0] < 0 || q[1] < 0 || q[0] >= pl.w || q[1] >= pl.h || blocks.has(k) || prev.has(k)) continue; prev.set(k, { p, d }); next.push(q); } layer = next; }
    if (!prev.has(K(b))) return null;
    const code = []; for (let c = b; prev.get(K(c)); c = prev.get(K(c)).p) code.unshift(prev.get(K(c)).d); return code;
  }
  const progMode = shortest => ({
    generate(level, lp, rng) {
      const w = level === 2 ? 5 : 6, hh = w, nb = shortest ? (lp === 'F' ? rng.int(2, 3) : rng.int(4, 7)) : level === 2 ? (lp === 'F' ? 0 : rng.int(1, 3)) : (lp === 'F' ? rng.int(2, 3) : rng.int(4, 7)), minD = level === 2 ? 3 : 5;
      for (;;) {
        const all = rng.shuffle(Array.from({ length: w * hh }, (_, i) => [i % w, Math.floor(i / w)])), start = all[0], goal = all[1], blocks = all.slice(2, 2 + nb), pl = { w, h: hh, blocks }, sh = GP.shortest(pl, start, goal), man = Math.abs(start[0] - goal[0]) + Math.abs(start[1] - goal[1]);
        if (sh.dist < minD || sh.dist > 10 || (shortest && lp !== 'F' && sh.dist === man && rng.chance(0.6))) continue;
        const code = route(pl, start, goal), v = { n: sh.dist, code: GP.arrows(code) };
        return { key: (shortest ? 'kw' : 'pr') + w + K(start) + K(goal) + blocks.map(K).join(';'), prompt: T(shortest ? 'pr.p.kurz' : 'pr.p'), data: { w, h: hh, start, goal, blocks, dist: sh.dist, detour: sh.dist > man, route: code, shortest, vars: v }, answerType: 'component', solution: code, hints: [hint(1, shortest ? 'pr.h1.kurz' : 'pr.h1', v, {}), hint(2, 'pr.h2', v, { show: true })], meta: { ab: 'II', competence: 'wege' } };
      }
    },
    check(task, ans) { const d = task.data, r = GP.walk(d, d.start, ans); if (r.ok && eqC(r.end, d.goal) && (!d.shortest || ans.length === d.dist)) return res(true); return res(false, r.ok && Math.abs(r.end[0] - d.goal[0]) + Math.abs(r.end[1] - d.goal[1]) === 1 ? 'EIN_FELD_DANEBEN' : undefined); },
    brief: ans => (ans.length ? GP.arrows(ans) : 'kein Weg gebaut'),
    solve: task => task.data.route.slice(),
    label: task => (task.data.shortest ? 'Kürzester Weg: ' : 'Weg programmieren: ') + GP.name(task.data.start[0], task.data.start[1]) + ' nach ' + GP.name(task.data.goal[0], task.data.goal[1]) + ', ' + task.data.blocks.length + ' Hindernisse',
    praise: (task) => T('pr.ok', { n: (LA.app.code || task.data.route).length }),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx); cur.code = [];
      plan({ w: d.w, h: d.h, start: d.start, goal: d.goal, blocks: d.blocks });
      const strip = h('div', { class: 'f6-strip', role: 'img' }), del = h('button', { type: 'button', class: 'btn f6-del', text: T('pr.del'), onclick: () => { if (cur.locked || cur.busy || !cur.code.length) return; cur.code.pop(); cur.gp.reset(); cur.draw(); } });
      const keys = DIR.map(c => h('button', { type: 'button', class: 'btn f6-key', 'aria-label': T('pr.' + c), text: GP.ARROW[c], onclick: () => { if (cur.locked || cur.busy || cur.code.length >= 14) return; cur.code.push(c); cur.gp.reset(); cur.draw(); } }));
      cur.draw = () => { strip.replaceChildren(...(cur.code.length ? cur.code.map(c => h('span', { class: 'f6-arrow', text: GP.ARROW[c] })) : [h('span', { class: 'f6-empty', text: T('pr.strip') })])); strip.setAttribute('aria-label', T('pr.strip') + ': ' + cur.code.map(c => T('pr.' + c)).join(', ')); del.disabled = !!cur.locked || !cur.code.length; keys.forEach(k => { k.disabled = !!cur.locked || cur.code.length >= 14; }); LA.app.code = cur.code.slice(); };
      cur.wrap.append(strip, h('div', { class: 'f6-keys' }, keys, del)); cur.draw();
    },
    input(entry, task, submit) {
      const api = doneInput(entry, ans => { if (cur.busy) return; cur.busy = LA.app.busy = true; cur.gp.run(ans).then(() => { cur.busy = LA.app.busy = false; submit(ans); }); }, () => cur.code.slice(), () => cur.draw());
      entry.querySelector('.btn-go').textContent = T('pr.go'); return api;
    },
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.locked = true; cur.code = task.data.route.slice(); cur.draw(); cur.gp.run(task.data.route); } },
    resultText: resultText(shortest ? 'kuerzester' : 'programmieren')
  });
  const programmieren = progMode(false), kuerzester = progMode(true);

  /* 6  Muster fortsetzen · Fehler finden (AB I/II) */
  const SHAPES = { k: ['Kreis', 'er'], q: ['Quadrat', 'es'], d: ['Dreieck', 'es'] }, COLORS = { r: ['rot', '#e4572e'], b: ['blau', '#2f7fd0'], g: ['gelb', '#f2c230'], n: ['grün', '#4c9f50'] };
  const tokName = id => COLORS[id[1]][0] + SHAPES[id[0]][1] + ' ' + SHAPES[id[0]][0];
  const tokSvg = id => { const c = COLORS[id[1]][1], s = id[0]; return '<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">' + (s === 'k' ? `<circle cx="20" cy="20" r="15" fill="${c}" stroke="#22262a" stroke-width="2"/>` : s === 'q' ? `<rect x="6" y="6" width="28" height="28" fill="${c}" stroke="#22262a" stroke-width="2"/>` : `<polygon points="20,5 36,34 4,34" fill="${c}" stroke="#22262a" stroke-width="2" stroke-linejoin="round"/>`) + '</svg>'; };
  const tokEl = (id, tag, attrs) => { const el = h(tag || 'span', Object.assign({ class: 'f6-tok' }, attrs)); el.innerHTML = tokSvg(id); return el; };
  const UNITS = { 1: ['AB', 'ABB', 'AAB', 'ABC'], 2: ['ABAC', 'AABB', 'ABCC', 'ABCD', 'ABBC'] };
  const muster = {
    generate(level, lp, rng) {
      const pat = rng.pick(lp === 'F' ? (level === 1 ? ['AB', 'ABB'] : ['ABC', 'AABB']) : UNITS[level]), kind = rng.pick(lp === 'F' ? ['weiter'] : ['weiter', 'weiter', 'fehler']), shapes = rng.shuffle(['k', 'q', 'd']), cols = rng.shuffle(['r', 'b', 'g', 'n']);
      const toks = [0, 1, 2, 3].map(i => shapes[i % 3] + cols[i]), unit = pat.split('').map(ch => toks[ch.charCodeAt(0) - 65]), n = unit.length, meta = { ab: 'II', competence: 'muster' };
      if (kind === 'weiter') {
        const shown = n * 2 + rng.int(0, n - 1), blanks = lp === 'F' ? 2 : rng.int(2, 4), seq = Array.from({ length: shown + blanks }, (_, i) => unit[i % n]), sol = seq.slice(shown), used = [...new Set(unit)], extra = toks.find(x => !used.includes(x)) || shapes[0] + cols.find(c => !used.some(u => u === shapes[0] + c)), palette = rng.shuffle(used.concat(lp === 'F' ? [] : [extra])), v = { n };
        return { key: 'muw' + seq.join('') + shown, prompt: T('mu.p.weiter'), data: { kind, unit, shown: seq.slice(0, shown), palette, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'mu.h1', v, { unit: true }), hint(2, 'mu.h2.weiter', v, { show: true })], meta };
      }
      const reps = n <= 2 ? 4 : 3, good = Array.from({ length: n * reps }, (_, i) => unit[i % n]), pos = rng.int(n, good.length - 1), wrong = rng.pick([...new Set(unit)].filter(x => x !== good[pos])), seq = good.slice(); seq[pos] = wrong;
      const v = { n, i: pos + 1 };
      return { key: 'muf' + seq.join('') + pos, prompt: T('mu.p.fehler'), data: { kind, unit, seq, pos, vars: v }, answerType: 'component', solution: pos, hints: [hint(1, 'mu.h1', v, { unit: true }), hint(2, 'mu.h2.fehler', v, { show: true })], meta };
    },
    check(task, ans) { const d = task.data; if (d.kind === 'weiter') return res(same(ans, task.solution)); return ans === d.pos ? res(true) : res(false, ans != null && Math.abs(ans - d.pos) === 1 ? 'EIN_FELD_DANEBEN' : undefined); },
    brief: (ans, task) => (task.data.kind === 'weiter' ? (ans.length ? ans.map(tokName).join(', ') : 'nichts gelegt') : ans == null ? 'nichts angetippt' : 'Stelle ' + (ans + 1)),
    solve: task => (Array.isArray(task.solution) ? task.solution.slice() : task.solution),
    label: task => (task.data.kind === 'weiter' ? 'Muster fortsetzen: Stück aus ' + task.data.unit.length + ' Formen, ' + task.solution.length + ' Lücken' : 'Fehler im Muster an Stelle ' + (task.data.pos + 1)),
    praise: task => T('mu.ok.' + task.data.kind, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      if (d.kind === 'weiter') {
        cur.fill = [];
        const band = h('div', { class: 'f6-band', role: 'group', 'aria-label': 'Musterband' }), pal = h('div', { class: 'f6-pal', role: 'group' }), del = h('button', { type: 'button', class: 'btn f6-del', text: T('mu.del'), onclick: () => { if (cur.locked || !cur.fill.length) return; cur.fill.pop(); cur.draw(); } });
        const btns = d.palette.map(id => tokEl(id, 'button', { type: 'button', class: 'btn f6-tok f6-pick', 'aria-label': tokName(id), 'data-t': id, onclick: () => { if (cur.locked || cur.fill.length >= task.solution.length) return; cur.fill.push(id); cur.draw(); } }));
        cur.draw = () => { band.replaceChildren(...d.shown.map((id, i) => tokEl(id, 'span', { class: 'f6-tok' + (cur.unitHl && i < d.unit.length ? ' is-unit' : ''), role: 'img', 'aria-label': tokName(id) })), ...task.solution.map((_, i) => (cur.fill[i] ? tokEl(cur.fill[i], 'span', { class: 'f6-tok is-new', role: 'img', 'aria-label': tokName(cur.fill[i]) }) : h('span', { class: 'f6-tok f6-blank', role: 'img', 'aria-label': 'Lücke' })))); del.disabled = !!cur.locked || !cur.fill.length; btns.forEach(b => { b.disabled = !!cur.locked || cur.fill.length >= task.solution.length; }); LA.app.fill = cur.fill.slice(); };
        pal.append(...btns, del); cur.wrap.append(band, pal); cur.draw();
      } else {
        cur.pos = null;
        const band = h('div', { class: 'f6-band', role: 'group', 'aria-label': 'Musterband' });
        cur.draw = () => { band.replaceChildren(...d.seq.map((id, i) => tokEl(id, 'button', { type: 'button', class: 'btn f6-tok f6-pick' + (cur.pos === i ? ' is-sel' : '') + (cur.unitHl && i < d.unit.length ? ' is-unit' : ''), 'aria-label': (i + 1) + '. ' + tokName(id), 'aria-pressed': String(cur.pos === i), onclick: () => { if (cur.locked) return; cur.pos = cur.pos === i ? null : i; cur.draw(); } }))); LA.app.pos = cur.pos; };
        cur.wrap.append(band); cur.draw();
      }
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => (task.data.kind === 'weiter' ? cur.fill.slice() : cur.pos), () => cur.draw()),
    applyHint(hi, task) { const a = hi.action || {}; if (a.unit) { cur.unitHl = true; cur.draw(); } if (a.show) { cur.locked = true; if (task.data.kind === 'weiter') cur.fill = task.solution.slice(); else cur.pos = task.data.pos; cur.draw(); } },
    resultText: resultText('muster')
  };

  /* 7  Wachsende Muster → Tabelle (AB II/III) */
  const GROW = {
    reihe: { f: n => 2 * n, d: 2, calc: k => '2 · ' + k, cells: n => Array.from({ length: 2 * n }, (_, i) => [i % n, Math.floor(i / n)]) },
    dreier: { f: n => 3 * n, d: 3, calc: k => '3 · ' + k, cells: n => Array.from({ length: 3 * n }, (_, i) => [i % n, Math.floor(i / n)]) },
    tee: { f: n => 3 * n + 1, d: 3, calc: k => '3 · ' + k + ' + 1', cells: n => Array.from({ length: 2 * n + 1 }, (_, i) => [i, 0]).concat(Array.from({ length: n }, (_, j) => [n, j + 1])) },
    winkel: { f: n => 2 * n - 1, d: 2, calc: k => '2 · ' + k + ' − 1', cells: n => Array.from({ length: n }, (_, j) => [0, j]).concat(Array.from({ length: n - 1 }, (_, i) => [i + 1, n - 1])) },
    kreuz: { f: n => 4 * n + 1, d: 4, calc: k => '4 · ' + k + ' + 1', cells: n => [[n, n]].concat(...Array.from({ length: n }, (_, i) => [[n + i + 1, n], [n - i - 1, n], [n, n + i + 1], [n, n - i - 1]])) },
    rahmen: { f: n => 4 * n + 4, d: 4, calc: k => '4 · ' + k + ' + 4', cells: n => { const m = n + 2, out = []; for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) if (x === 0 || y === 0 || x === m - 1 || y === m - 1) out.push([x, y]); return out; } },
    quadrat: { f: n => n * n, quad: true, calc: k => k + ' · ' + k, cells: n => Array.from({ length: n * n }, (_, i) => [i % n, Math.floor(i / n)]) },
    treppe: { f: n => n * (n + 1) / 2, quad: true, calc: k => '1 + 2 + … + ' + k, cells: n => { const out = []; for (let y = 0; y < n; y++) for (let x = 0; x <= y; x++) out.push([x, y]); return out; } }
  };
  const dots = (cells, s) => { const w = Math.max(...cells.map(c => c[0])) + 1, hh = Math.max(...cells.map(c => c[1])) + 1; return `<svg viewBox="0 0 ${w * s} ${hh * s}" width="${w * s}" height="${hh * s}" aria-hidden="true">` + cells.map(c => `<circle cx="${c[0] * s + s / 2}" cy="${c[1] * s + s / 2}" r="${s * 0.4}" fill="#2f7fd0" stroke="#22262a" stroke-width="1"/>`).join('') + '</svg>'; };
  const wachsend = {
    generate(level, lp, rng) {
      const type = rng.pick(level === 2 ? (lp === 'F' ? ['reihe', 'dreier', 'winkel'] : ['reihe', 'dreier', 'winkel', 'tee', 'kreuz', 'rahmen']) : (lp === 'F' ? ['reihe', 'dreier', 'winkel', 'tee'] : lp === 'S' ? ['dreier', 'winkel', 'tee', 'kreuz', 'rahmen', 'quadrat'] : ['tee', 'kreuz', 'rahmen', 'quadrat', 'treppe', 'winkel'])), G = GROW[type], k = level === 2 ? (lp === 'F' ? rng.int(4, 5) : rng.int(5, 7)) : (lp === 'F' ? rng.int(5, 7) : rng.pick([10, 10, 12, 20])), s = G.f(k);
      const v = { k, d: G.d, calc: G.calc(k), s };
      return { key: 'wa' + type + k, prompt: T('wa.p', v), data: { type, k, table: [1, 2, 3].map(n => G.f(n)), vars: v }, answerType: 'number', solution: s, maxLen: 3, hints: [hint(1, G.quad ? 'wa.h1.quad' : 'wa.h1.lin', v, {}), hint(2, 'wa.h2', v, {})], meta: { ab: level === 3 ? 'III' : 'II', competence: 'muster' } };
    },
    check(task, ans) { const a = Number(ans), d = task.data, G = GROW[d.type]; return a === task.solution ? res(true) : res(false, a === G.f(d.k - 1) || a === G.f(d.k + 1) ? 'EIN_FELD_DANEBEN' : undefined); },
    solve: task => task.solution,
    label: task => 'Wachsendes Muster (' + task.data.table.join(', ') + ', …): Stufe ' + task.data.k,
    praise: task => T('wa.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, G = GROW[d.type]; mount(stage, ctx);
      cur.wrap.append(h('div', { class: 'f6-stages' }, [1, 2, 3].map(n => { const fig = h('div', { class: 'f6-stage', role: 'img', 'aria-label': T('wa.stufe') + ' ' + n + ': ' + G.f(n) }); fig.innerHTML = dots(G.cells(n), d.type === 'kreuz' || d.type === 'rahmen' || d.type === 'tee' ? 15 : 20); return h('div', { class: 'f6-stagebox' }, fig, h('b', { text: T('wa.stufe') + ' ' + n })); })));
      const cols = [1, 2, 3].concat(d.k > 4 ? ['…', d.k] : [d.k]);
      cur.wrap.append(h('table', { class: 'f6-table' }, h('tbody', {}, h('tr', {}, h('th', { text: T('wa.stufe') }), cols.map(c => h('td', { text: String(c) }))), h('tr', {}, h('th', { text: T('wa.anzahl') }), cols.map(c => h('td', { class: c === d.k ? 'f6-ask' : '', text: c === '…' ? '…' : c === d.k ? '?' : String(G.f(c)) }))))));
    },
    resultText: resultText('wachsend')
  };

  /* 8  Schatzsuche (zu zweit): A versteckt, B fragt nach Feldern; Hinweise „wärmer / kälter“ */
  function schatz(box, ctx) {
    box.classList.add('f6-free');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), host = h('div', { class: 'f6-host' }), go = h('button', { type: 'button', class: 'btn btn-primary f6-go' }), log = h('ul', { class: 'f6-log' });
    box.append(h('div', { class: 'f6-left' }, host), h('div', { class: 'f6-right' }, say, go, log));
    let gp = null, st;
    const pub = () => { LA.app.schatz = { phase: st.phase, secret: st.secret, tries: st.tries, last: st.last }; };
    const start = () => { if (gp) gp.destroy(); st = { phase: 'hide', secret: null, tries: 0, last: null, marks: {} }; gp = new GP(host, { w: 6, h: 6, pick: true }); gp.on('pick', onPick); say.textContent = T('sz.p'); go.textContent = T('sz.hide'); go.hidden = false; log.replaceChildren(); pub(); };
    const onPick = v => {
      if (st.phase !== 'seek' || !v.sel) return;
      const dist = Math.abs(v.sel[0] - st.secret[0]) + Math.abs(v.sel[1] - st.secret[1]), f = v.name; st.tries++;
      if (!dist) { st.phase = 'done'; gp.setInteractive(false); gp.highlight([st.secret]); say.textContent = T('sz.found', { f, n: st.tries }); go.textContent = T('sz.new'); go.hidden = false; LA.feedback.tone(); pub(); return; }
      const msg = T(st.last == null ? 'sz.first' : dist < st.last ? 'sz.warm' : dist > st.last ? 'sz.cold' : 'sz.same', { f });
      st.marks[v.sel[0] + ',' + v.sel[1]] = '×'; st.last = dist; say.textContent = msg; log.prepend(h('li', { text: msg })); gp.setState({ sel: null, marks: st.marks }); pub();
    };
    go.onclick = () => {
      if (st.phase === 'done') return start();
      const sel = gp.getValue().sel; if (!sel) { say.textContent = T('sz.pick'); return; }
      st.secret = sel; st.phase = 'seek'; gp.setState({ sel: null }); say.textContent = T('sz.seek'); go.hidden = true; pub();
    };
    if (ctx.onLeave) ctx.onLeave(() => gp && gp.destroy());
    start();
  }

  /* 9  Wege-Fuchs (AB III) */
  const FO = ['wege', 'allewege', 'streichholz', 'begruende', 'perspektive'];
  const MATCH = { quadrate: { a: 4, d: 3 }, dreiecke: { a: 3, d: 2 } };
  const matchSvg = (type, n) => { const S = 26, L = []; if (type === 'quadrate') { for (let i = 0; i < n; i++) { L.push([i, 0, i + 1, 0], [i, 1, i + 1, 1], [i + 1, 0, i + 1, 1]); } L.push([0, 0, 0, 1]); } else { for (let i = 0; i < n; i++) { const up = i % 2 === 0, x = i / 2; L.push(up ? [x, 1, x + 1, 1] : [x, 0, x + 1, 0], up ? [x + 0.5, 0, x + 1, 1] : [x + 0.5, 1, x + 1, 0]); } L.push([0, 1, 0.5, 0]); } const w = Math.max(...L.map(l => Math.max(l[0], l[2]))); return { count: L.length, svg: `<svg viewBox="-3 -3 ${w * S + 6} ${S + 6}" width="${w * S + 6}" height="${S + 6}" aria-hidden="true">` + L.map(l => `<line x1="${l[0] * S}" y1="${l[1] * S}" x2="${l[2] * S}" y2="${l[3] * S}" stroke="#b5651d" stroke-width="4" stroke-linecap="round"/>`).join('') + '</svg>' }; };
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'wege') { const [dx, dy] = rng.pick([[1, 2], [2, 1], [2, 2], [3, 1], [1, 3], [3, 2], [2, 3], [3, 3]]), n = GP.shortest({ w: dx + 1, h: dy + 1 }, [0, 0], [dx, dy]).count, v = { a: 'A1', b: GP.name(dx, dy), n }; return { key: 'wege' + dx + dy, kind, prompt: T('fo.wege.p'), data: { dx, dy, story: T('fo.wege.s', v), vars: v }, answerType: 'number', solution: n, maxLen: 2, hints: [hint(1, 'fo.wege.h1', v, {}), hint(2, 'fo.wege.h2', v, { marks: true })], meta }; }
      if (kind === 'allewege') {
        for (;;) {
          const w = 4, hh = 4, start = [rng.int(0, 3), rng.int(0, 3)], goal = [rng.int(0, 3), rng.int(0, 3)], dx = goal[0] - start[0], dy = goal[1] - start[1], dist = Math.abs(dx) + Math.abs(dy);
          if (!dx || !dy || dist < 3 || dist > 4) continue;
          const base = Array(Math.abs(dx)).fill(dx > 0 ? 'r' : 'l').concat(Array(Math.abs(dy)).fill(dy > 0 ? 'd' : 'u')), good = new Set(); for (let i = 0; i < 40 && good.size < rng.int(2, 3); i++) good.add(rng.shuffle(base).join(''));
          const bad = new Set(); for (let i = 0; i < 80 && bad.size < 6 - good.size; i++) { const c = rng.shuffle(base), t = rng.int(0, 2); if (t === 0) c[rng.int(0, c.length - 1)] = rng.pick(DIR); else if (t === 1) { const d = rng.pick(DIR), back = { r: 'l', l: 'r', u: 'd', d: 'u' }[d], p = rng.int(0, c.length); c.splice(p, 0, d, back); } else c.pop(); const r = GP.walk({ w, h: hh }, start, c); if (!(r.ok && eqC(r.end, goal) && c.length === dist)) bad.add(c.join('')); }
          if (good.size < 2 || good.size + bad.size < 6) continue;
          const cards = rng.shuffle([...good].concat([...bad])).map(s => s.split('')), sol = cards.map((c, i) => (good.has(c.join('')) ? i : -1)).filter(i => i >= 0), v = { n: dist, list: sol.map(i => ABC[i]).join(', ') };
          return { key: 'allewege' + K(start) + K(goal) + cards.map(c => c.join('')).join('|'), kind, prompt: T('fo.allewege.p'), data: { w, h: hh, start, goal, dist, cards, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.allewege.h1', v, {}), hint(2, 'fo.allewege.h2', v, { show: true })], meta };
        }
      }
      if (kind === 'streichholz') { const type = rng.pick(['quadrate', 'dreiecke']), M = MATCH[type], k = rng.int(5, 10), s = M.a + (k - 1) * M.d, v = { k, a: M.a, d: M.d, m: k - 1, s }; return { key: 'streichholz' + type + k, kind, prompt: T('fo.streichholz.p', v), data: { type, k, vars: v }, answerType: 'number', solution: s, maxLen: 2, hints: [hint(1, 'fo.streichholz.h1', v, {}), hint(2, 'fo.streichholz.h2', v, {})], meta }; }
      if (kind === 'begruende') {
        const d = rng.int(2, 4), c = rng.int(1, 3), a = n => d * n + c, t = a(10), truth = rng.chance(0.4), claim = truth ? t : 10 * a(1), v = { name: rng.pick(NAMES), c: claim, d, a1: a(1), a3: a(3), t, m: 10 * a(1), p: a(3) + 10 };
        const opts = truth ? [['a', T('fo.begruende.ja', v)], ['b', 'Nein. ' + T('fo.begruende.x.mal', v)], ['c', 'Nein. ' + T('fo.begruende.x.plus', v)]] : [['a', T('fo.begruende.nein', v)], ['b', 'Ja. ' + T('fo.begruende.x.mal', v)], ['c', 'Nein. ' + T('fo.begruende.x.plus', v)]], order = rng.shuffle(opts);
        return { key: 'begruende' + d + c + truth + order[0][0], kind, prompt: T('fo.begruende.p'), data: { d, c, truth, claim, table: [a(1), a(2), a(3)], story: T('fo.begruende.s', v), vars: v }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o[0], label: o[1] })), hints: [hint(1, 'fo.begruende.h1', v, {}), hint(2, 'fo.begruende.h2', v, {})], meta };
      }
      const sc = scene(rng, ['links', 'rechts'], 1), ref = obj(sc.items[0].name), right = obj(sc.items.find(it => it.rel === 'rechts').name), name = rng.pick(NAMES), v = { name, dem: ref.dat, A: right.Nom }, order = rng.shuffle(sc.items.slice(1));
      return { key: 'perspektive' + ref.name + right.name + order[0].name + sc.ref[0], kind: 'perspektive', prompt: T('fo.perspektive.p', v), data: { items: sc.items, story: T('fo.perspektive.s', v), vars: v }, answerType: 'choice', solution: right.name, choices: order.map(it => ({ value: it.name, label: it.name })), hints: [hint(1, 'fo.perspektive.h1', v, {}), hint(2, 'fo.perspektive.h2', v, { hl: true })], meta };
    },
    check(task, ans) {
      const k = task.kind, d = task.data;
      if (k === 'allewege') return res(same(ans, task.solution));
      if (k === 'begruende') return res(ans === 'a');
      if (k === 'perspektive') return ans === task.solution ? res(true) : res(false, (d.items.find(it => it.name === ans) || {}).rel === 'links' ? 'LINKS_RECHTS' : undefined);
      const a = Number(ans); return a === task.solution ? res(true) : res(false, k === 'streichholz' && Math.abs(a - task.solution) === MATCH[d.type].d ? 'EIN_FELD_DANEBEN' : undefined);
    },
    brief: (ans, task) => (task.kind === 'allewege' ? (ans.length ? ans.map(i => ABC[i]).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => (Array.isArray(task.solution) ? task.solution.slice() : task.solution),
    label: task => { const d = task.data; return { wege: 'Kürzeste Wege von A1 nach ' + (d.vars || {}).b + ' zählen', allewege: 'Finde alle kürzesten Wege (' + d.dist + ' Schritte)', streichholz: 'Streichholzmuster (' + d.type + '), Stufe ' + d.k, begruende: 'Begründe: Stufe 10 hat ' + d.claim + ' Plättchen?', perspektive: 'Perspektivwechsel: links neben ' + (d.vars || {}).dem + ' aus Sicht von gegenüber' }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'wege') { plan({ w: d.dx + 1, h: d.dy + 1, start: [0, 0], goal: [d.dx, d.dy], interactive: false }); story(d.story); }
      else if (k === 'allewege') {
        cur.sel = []; plan({ w: d.w, h: d.h, start: d.start, goal: d.goal, interactive: false }); cur.wrap.classList.add('f6-two');
        const btns = d.cards.map((c, i) => h('button', { type: 'button', class: 'btn f6-card', 'aria-pressed': 'false', 'aria-label': 'Weg ' + ABC[i] + ': ' + c.map(x => T('pr.' + x)).join(', '), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(y => y !== i) : cur.sel.concat(i).sort((p, q) => p - q); cur.draw(); } }, h('b', { text: ABC[i] }), h('span', { class: 'f6-cardcode', text: GP.arrows(c) })));
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(h('div', { class: 'f6-cards', role: 'group' }, btns));
      } else if (k === 'streichholz') cur.wrap.append(h('div', { class: 'f6-stages f6-match' }, [1, 2, 3].map(n => { const m = matchSvg(d.type, n), fig = h('div', { class: 'f6-stage', role: 'img', 'aria-label': T('wa.stufe') + ' ' + n + ': ' + m.count }); fig.innerHTML = m.svg; return h('div', { class: 'f6-stagebox' }, fig, h('b', { text: T('wa.stufe') + ' ' + n + ': ' + m.count })); })));
      else if (k === 'begruende') { cur.wrap.append(h('table', { class: 'f6-table' }, h('tbody', {}, h('tr', {}, h('th', { text: T('wa.stufe') }), [1, 2, 3, '…', 10].map(c => h('td', { text: String(c) }))), h('tr', {}, h('th', { text: T('wa.anzahl') }), d.table.concat(['…', '?']).map(c => h('td', { text: String(c) })))))); story(d.story); }
      else { cur.wrap.classList.add('f6-scene'); cur.wrap.append(h('div', { class: 'f6-seat', text: T('fo.gegenueber', d.vars) })); plan({ w: 4, h: 3, labels: false, items: d.items, interactive: false }); cur.wrap.append(h('div', { class: 'f6-seat', text: T('fo.du') })); story(d.story); }
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) {
      const a = hi.action || {}, d = task.data;
      if (a.marks) { const m = {}; for (let y = 0; y <= d.dy; y++) for (let x = 0; x <= d.dx; x++) m[x + ',' + y] = String(GP.shortest({ w: d.dx + 1, h: d.dy + 1 }, [0, 0], [x, y]).count); cur.gp.setState({ marks: m, fig: null }); }
      if (a.hl) { const it = d.items.find(x => x.rel === 'rechts'); cur.gp.highlight([[it.x, it.y]]); }
      if (a.show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); }
    },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     10  Genau hinsehen (W-F6, Stufe 0, Kl. 1): gleich groß · was passt nicht · was sieht der Hase (Blickrichtung) ·
         Wege nachspuren · gleiches Muster · Muster ins leere Gitter übertragen. Bilder: symbole.urff.app (Q3)
     ===================================================================================================== */
  const GRUPPEN = {
    tiere: ['hund', 'katze', 'hase', 'maus', 'pferd', 'igel', 'ente', 'fisch', 'vogel', 'schnecke'],
    essen: ['apfel', 'birne', 'banane', 'muffin'],
    spielzeug: ['ball', 'puppe', 'kuschelbaer', 'wuerfel', 'luftballon'],
    geschirr: ['becher', 'teller', 'loeffel', 'glas', 'flasche', 'kuechenkanne']
  };
  const WORT = { hund: 'der Hund', katze: 'die Katze', hase: 'der Hase', maus: 'die Maus', pferd: 'das Pferd', igel: 'der Igel', ente: 'die Ente', fisch: 'der Fisch', vogel: 'der Vogel', schnecke: 'die Schnecke',
    apfel: 'der Apfel', birne: 'die Birne', banane: 'die Banane', muffin: 'der Muffin', ball: 'der Ball', puppe: 'die Puppe', kuschelbaer: 'der Teddy', wuerfel: 'der Würfel', luftballon: 'der Luftballon',
    becher: 'der Becher', teller: 'der Teller', loeffel: 'der Löffel', glas: 'das Glas', flasche: 'die Flasche', kuechenkanne: 'die Kanne' };
  const DAT = w => w.replace(/^der /, 'dem ').replace(/^die /, 'der ').replace(/^das /, 'dem ');      // Dativ (alle Wörter im Singular)
  const CAP = w => w[0].toUpperCase() + w.slice(1);
  const SE_KINDS = ['gross', 'passt', 'blick', 'weg', 'gleich', 'gitter'];
  const SE_COL = ['#e0453a', '#3d7fd8', '#43a35a'];
  const symEl = (id, cls) => h('span', { class: 'f6-sym ' + (cls || '') }, LA.symbol(id, '') || h('span', { text: WORT[id] || id }));
  /** Muster im 3 × 3-Gitter: Liste von [Feld 0–8, Farbe 1–3] */
  function pat(rng, n) { const cells = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, n).sort((a, b) => a - b); return cells.map(c => [c, rng.int(1, 3)]); }
  const patArr = p => { const a = Array(9).fill(0); for (const [c, f] of p) a[c] = f; return a; };
  const patKey = p => patArr(p).join('');
  function patEl(p, cls) { const a = patArr(p); return h('span', { class: 'f6-pat ' + (cls || ''), role: 'img', 'aria-label': T('se.muster') }, a.map(f => h('span', { class: 'f6-pc' + (f ? ' f' + f : '') }))); }
  /** Wege: von Start i nach Ende perm[i]; Kurven über eine zufällige Mitte */
  const wegPath = (i, j, m) => { const sx = 50 + 100 * i, ex = 50 + 100 * j; return 'M' + sx + ' 8 C' + sx + ' 60 ' + m + ' 50 ' + m + ' 100 S' + ex + ' 140 ' + ex + ' 192'; };
  const sehen = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(SE_KINDS), meta = { ab: 'I', competence: 'sehen' }, order = rng.shuffle(['a', 'b', 'c']), H2 = (k, v) => hint(2, k, v, { show: true });
      if (kind === 'gross') {
        const sym = rng.pick(Object.keys(WORT)), z = rng.shuffle([0.55, 0.77, 1]), base = z[0], opts = { a: z[0], b: z[1], c: z[2] }, v = { w: WORT[sym] };      // drei deutlich verschiedene Größen
        return { key: 'sg' + sym + base + order.join(''), kind, prompt: T('se.p.gross'), data: { sym, base, opts, order, vars: v }, answerType: 'component', solution: 'a', hints: [hint(1, 'se.h1.gross', v, {}), H2('se.h2.gross', v)], meta };
      }
      if (kind === 'passt') {
        const gs = rng.shuffle(Object.keys(GRUPPEN)), three = rng.shuffle(GRUPPEN[gs[0]].slice()).slice(0, 3), odd = rng.pick(GRUPPEN[gs[1]]), items = rng.shuffle(three.concat(odd)), v = { w: CAP(WORT[odd]), gruppe: T('se.gruppe.' + gs[0]) };
        return { key: 'sp' + items.join(''), kind, prompt: T('se.p.passt'), data: { items, odd, gruppe: gs[0], vars: v }, answerType: 'component', solution: odd, hints: [hint(1, 'se.h1.passt', v, {}), H2('se.h2.passt', v)], meta };
      }
      if (kind === 'blick') {
        const row = rng.shuffle(Object.keys(WORT).filter(x => x !== 'hase')).slice(0, 3), opts = { a: row.slice().reverse(), b: row.slice(), c: [row[1], row[0], row[2]] }, v = { links: WORT[row[0]], rechts: WORT[row[2]] };
        return { key: 'sb' + row.join('') + order.join(''), kind, prompt: T('se.p.blick'), data: { row, opts, order, vars: v }, answerType: 'component', solution: 'a', hints: [hint(1, 'se.h1.blick', v, {}), H2('se.h2.blick', v)], meta };
      }
      if (kind === 'weg') {
        const tiere = rng.shuffle(['hund', 'katze', 'hase', 'maus', 'igel']).slice(0, 3), ziele = rng.shuffle(GRUPPEN[rng.pick(['essen', 'spielzeug'])].slice()).slice(0, 3);
        let perm; do perm = rng.shuffle([0, 1, 2]); while (perm.some((p, i) => p === i));      // kein Weg geht gerade hinunter
        const mids = rng.shuffle([60, 150, 240]), who = rng.int(0, 2), v = { w: DAT(WORT[tiere[who]]), ziel: DAT(WORT[ziele[perm[who]]]) };
        return { key: 'sw' + tiere.join('') + ziele.join('') + perm.join('') + who, kind, prompt: T('se.p.weg', v), data: { tiere, ziele, perm, mids, who, colored: lp === 'F', vars: v }, answerType: 'component', solution: perm[who],
          hints: [hint(1, 'se.h1.weg', v, {}), H2('se.h2.weg', v)], meta };
      }
      const n = lp === 'F' ? 3 : 4, p = pat(rng, n);
      if (kind === 'gitter') return { key: 'sm' + patKey(p), kind, prompt: T('se.p.gitter'), data: { p, vars: { n } }, answerType: 'component', solution: patKey(p), hints: [hint(1, 'se.h1.gitter', { n }, {}), H2('se.h2.gitter', { n })], meta };
      // gleiches Muster: richtig · gespiegelt · ein Kästchen anders
      const mir = p.map(([c, f]) => [Math.floor(c / 3) * 3 + 2 - (c % 3), f]), free = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(c => !p.some(q => q[0] === c)), moved = p.slice(0, -1).concat([[rng.pick(free), p[p.length - 1][1]]]);
      const opts = { a: p, b: mir, c: moved };
      if (new Set([patKey(p), patKey(mir), patKey(moved)]).size < 3) return sehen.generate(level, lp, rng, kind);
      return { key: 'sl' + patKey(p) + order.join(''), kind, prompt: T('se.p.gleich'), data: { p, opts, order, vars: {} }, answerType: 'component', solution: 'a', hints: [hint(1, 'se.h1.gleich', {}, {}), H2('se.h2.gleich', {})], meta };
    },
    check(task, ans) {
      if (task.kind === 'blick') return ans === 'a' ? res(true) : res(false, ans === 'b' ? 'LINKS_RECHTS' : undefined);
      return res(ans === task.solution);
    },
    brief: (ans, task) => (ans == null ? 'nichts gewählt' : task.kind === 'gitter' ? 'Muster ' + ans : String(ans)),
    solve: task => task.solution,
    label: task => ({ gross: 'Gleich groß: ', passt: 'Was passt nicht: ', blick: 'Was sieht der Hase: ', weg: 'Weg nachspuren: ', gleich: 'Gleiches Muster', gitter: 'Muster übertragen' }[task.kind]) + ({ gross: task.data.sym, passt: task.data.odd, blick: (task.data.row || []).join(' '), weg: (task.data.tiere || [])[task.data.who] }[task.kind] || ''),
    praise: task => T('se.ok.' + task.kind, task.data.vars),
    variant: (task, rng, lp) => sehen.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      cur.wrap.classList.add('f6-sehen');
      const picks = (items, values) => {
        cur.pick = null; cur.values = values;
        const btns = items.map((it, i) => h('button', { type: 'button', class: 'btn f6-pick', 'aria-pressed': 'false', 'aria-label': T('se.card', { i: i + 1 }), onclick: () => { if (cur.locked) return; cur.pick = i; cur.draw(); } }, it));
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.pick === i)); b.classList.toggle('is-sel', cur.pick === i); });
        return h('div', { class: 'f6-picks', role: 'group' }, btns);
      };
      if (k === 'gross') {
        const sized = f => { const el = symEl(d.sym); el.style.setProperty('--f6-z', f.toFixed(3)); return el; };
        cur.wrap.append(h('div', { class: 'f6-target' }, sized(d.base)), picks(d.order.map(o => sized(d.opts[o])), d.order));
      } else if (k === 'passt') cur.wrap.append(picks(d.items.map(x => symEl(x)), d.items));
      else if (k === 'blick') {
        const rowEl = r => h('span', { class: 'f6-trow' }, r.map(x => symEl(x, 'is-small')));
        cur.wrap.append(h('div', { class: 'f6-tisch' }, h('div', { class: 'f6-hase' }, symEl('hase', 'is-small'), h('span', { text: T('se.hase') })), h('div', { class: 'f6-table' }, rowEl(d.row)), h('div', { class: 'f6-du', text: T('se.du') })),
          picks(d.order.map(o => rowEl(d.opts[o])), d.order));
      } else if (k === 'weg') {
        const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 300 200'); svg.setAttribute('class', 'f6-wege'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', T('se.wege'));
        cur.paths = d.perm.map((j, i) => { const pa = document.createElementNS(NS, 'path'); pa.setAttribute('d', wegPath(i, j, d.mids[i])); pa.setAttribute('class', 'f6-weg'); pa.setAttribute('stroke', d.colored ? SE_COL[i] : '#6b7178'); svg.append(pa); return pa; });
        cur.wrap.append(h('div', { class: 'f6-wegbox' }, h('div', { class: 'f6-wrow' }, d.tiere.map((x, i) => symEl(x, 'is-small' + (i === d.who ? ' is-who' : '')))), svg, picks(d.ziele.map(x => symEl(x, 'is-small')), [0, 1, 2])));
      } else if (k === 'gleich') cur.wrap.append(h('div', { class: 'f6-target' }, patEl(d.p)), picks(d.order.map(o => patEl(d.opts[o], 'is-small')), d.order));
      else {
        cur.cells = Array(9).fill(0); cur.color = 1;
        const btns = cur.cells.map((_, i) => h('button', { type: 'button', class: 'f6-gc', 'aria-label': T('se.feld', { i: i + 1 }), onclick: () => { if (cur.locked) return; cur.cells[i] = cur.cells[i] === cur.color ? 0 : cur.color; cur.drawGrid(); } }));
        const cols = [1, 2, 3].map(c => h('button', { type: 'button', class: 'btn f6-col f' + c, 'aria-label': T('se.farbe', { i: c }), onclick: () => { cur.color = c; cur.drawGrid(); } }));
        cur.drawGrid = () => { btns.forEach((b, i) => { b.className = 'f6-gc' + (cur.cells[i] ? ' f' + cur.cells[i] : ''); }); cols.forEach((b, i) => b.classList.toggle('is-sel', cur.color === i + 1)); };
        cur.wrap.append(h('div', { class: 'f6-copy' }, h('div', { class: 'f6-target' }, patEl(d.p)), h('span', { class: 'f6-arrowto', text: '→' }), h('div', { class: 'f6-grid', role: 'group', 'aria-label': T('se.leer') }, btns)), h('div', { class: 'f6-cols', role: 'group' }, cols));
        cur.drawGrid();
      }
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => (task.kind === 'gitter' ? cur.cells.join('') : cur.pick == null ? null : cur.values[cur.pick])),
    applyHint(hi, task) {
      if (!(hi.action || {}).show) return;
      cur.locked = true;
      if (task.kind === 'gitter') { cur.cells = patArr(task.data.p); cur.drawGrid(); return; }
      cur.pick = cur.values.indexOf(task.solution); cur.draw();
      if (task.kind === 'weg') cur.paths[task.data.who].classList.add('is-show');
    },
    afterOk(task) { if (task.kind === 'weg') cur.paths[task.data.who].classList.add('is-show'); },
    resultText: resultText('sehen')
  };

  LA.app = { modes: { wo, lege, ziel, programmieren, kuerzester, muster, wachsend, schatz: { free: schatz }, forscher, sehen }, GRUPPEN, WORT, SE_KINDS, patKey, GROW, MATCH, matchSvg, tokName, route };
})(typeof globalThis !== 'undefined' ? globalThis : this);
