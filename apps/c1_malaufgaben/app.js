/* C1 Malaufgaben verstehen – App-Karte C1 in LERNAPPS.md.
   Übungsformen: gleich · gruppen · bild · legen · passt · geschichte · tausch · markt (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, GR = LA.Groups;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);

  /* Einstellung der Lehrkraft: Malzeichen eingeführt? Vorher steht überall „mal“ (auch auf der Stufe „Malzeichen“). */
  let forced = null;                                        // nur für Tests
  const point = () => (forced != null ? forced : !!(LA.profiles && LA.profiles.settings && LA.profiles.settings.app && LA.profiles.settings.app.malzeichen));
  const style = level => (level >= 3 && point() ? 'punkt' : 'mal');
  const word = level => (style(level) === 'punkt' ? '·' : 'mal');
  const mal = (k, n, level) => GR.term(k, n, style(level));
  const plus = (k, n) => GR.term(k, n, 'plus');
  const PAIRS = [['teller', 'apfel'], ['teller', 'ei'], ['tuete', 'bonbon'], ['tuete', 'apfel'], ['kiste', 'ei'], ['kiste', 'apfel']];
  /** Anzahl der Gruppen k und Gruppengröße n (verschieden, damit Vertauschen auffällt) */
  function kn(lp, rng, maxN) {
    const kMax = lp === 'F' ? 4 : 5, nMax = maxN || (lp === 'F' ? 5 : lp === 'Fuchs' ? 8 : 6);
    let k, n; do { k = rng.int(2, kMax); n = rng.int(2, nMax); } while (k === n);
    return { k, n, total: k * n };
  }
  function vars(k, n, level, pair) {
    return { k, n, total: k * n, plus: plus(k, n), mal: mal(k, n, level), mal2: mal(n, k, level), box: T('gr.box.' + pair[0]), item: T('gr.item.' + pair[1]), box1: 'Teller' };
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx, o) {
    const wrap = h('div', { class: 'c1-mat' }), zone = h('div', { class: 'c1-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx };
    if (o) cur.f = new GR(wrap, o);
    ctx.onLeave(() => { if (cur.f) cur.f.destroy(); zone.remove(); });
    return cur.f;
  }
  const doneInput = (entry, submit, getAnswer) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => cur.f && cur.f.setInteractive(false) });
  /** Eingabe in Lücken („_ mal _ = _“ oder Satz-Bausteine) mit dem Ziffernblock; die Antwort ist die Liste aller Lücken */
  function slotInput(entry, rows, submit, solution) {
    const api = LA.inputs.slots(entry, rows.length, r => submit(r.flat()), null, rows), sol = api.solution;
    api.solution = () => { let i = 0; sol(rows.map(r => r.filter(x => x === '_').map(() => solution[i++]))); };
    return api;
  }

  /* =====================================================================================================
     1  Gleich viele machen (P1, AB I): umverteilen, bis auf jedem Teller gleich viele liegen
     ===================================================================================================== */
  const gleich = {
    generate(level, lp, rng) {
      const k = rng.int(lp === 'Fuchs' ? 3 : 2, lp === 'F' ? 3 : lp === 'Fuchs' ? 5 : 4), n = rng.int(2, lp === 'F' ? 4 : 6), item = rng.pick(['apfel', 'ei']);
      let start;
      do { start = new Array(k).fill(n); for (let i = 0; i < rng.int(2, 5); i++) { const a = rng.int(0, k - 1), b = rng.int(0, k - 1); if (a !== b && start[a] > 0 && start[b] < 10) { start[a]--; start[b]++; } } } while (GR.equal(start));
      const v = vars(k, n, level, ['teller', item]);
      return { key: 'gl' + start.join('.') + item[0], prompt: T('gl.p', v), data: { k, n, start, item, vars: v }, answerType: 'component', solution: { groups: new Array(k).fill(n), pool: 0 },
        hints: [hint(1, 'gl.h1', v, { full: true }), hint(2, 'gl.h2', v, { show: true })], meta: { ab: 'I', competence: 'gruppen' } };
    },
    check(task, ans) {
      const d = task.data;
      if (ans.pool > 0 || GR.total(ans.groups) !== d.k * d.n) return res(false);
      return GR.equal(ans.groups) ? res(true) : res(false, 'UNGLEICH_GRUPPEN');
    },
    brief: ans => ans.groups.join(' ') + (ans.pool ? ' (Vorrat ' + ans.pool + ')' : ''),
    solve: task => task.solution,
    label: task => 'Gleich viele machen: ' + task.data.start.join(', '),
    praise: task => T('gl.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, { groups: d.start, view: 'teller', box: 'teller', item: d.item, controls: 'each', pool: 0 }); },
    input: (entry, task, submit) => doneInput(entry, submit, () => { const v = cur.f.getValue(); return { groups: v.groups, pool: v.pool }; }),
    applyHint(hi, task) {
      const a = hi.action || {}, f = cur.f, d = task.data;
      if (a.full) { const gr = f.getValue().groups; f.highlight(gr.indexOf(Math.max(...gr))); }
      if (a.show) { f.highlight(null); f.setInteractive(false); f.animateSolution([{ groups: new Array(d.k).fill(d.n), pool: 0 }]); }
    },
    example: (level, lp, rng) => gleich.generate(level, lp, rng),
    resultText: resultText('gleich')
  };

  /* =====================================================================================================
     2  Gruppen legen (P1, AB I) und 4  Aufgabe legen (P1, AB I): gleiche Gruppen mit zwei Zählern legen
     ===================================================================================================== */
  function layCheck(d, ans, strict) {
    const gr = ans.groups;
    if (gr.length === d.k && gr.every(x => x === d.n)) return { ok: true };
    if (gr.length === d.n && gr.every(x => x === d.k)) return strict ? { ok: false, code: 'FAKTOR_ROLLE' } : { ok: true, rolle: true };
    return { ok: false, code: gr.length > 1 && !GR.equal(gr) ? 'UNGLEICH_GRUPPEN' : undefined };
  }
  const gruppen = {
    generate(level, lp, rng) {
      const { k, n } = kn(lp, rng), pair = rng.pick(PAIRS), v = vars(k, n, level, pair);
      return { key: 'gp' + k + 'x' + n + pair[0][1] + pair[1][0], prompt: T('gp.p', v), data: { k, n, pair, vars: v }, answerType: 'component', solution: { groups: new Array(k).fill(n) },
        hints: [hint(1, 'gp.h1', v, {}), hint(2, 'gp.h2', v, { show: true })], meta: { ab: 'I', competence: 'gruppen' } };
    },
    check(task, ans) { const c = layCheck(task.data, ans, true); return c.ok ? res(true) : res(false, c.code); },
    brief: ans => (ans.groups.length ? ans.groups.join(' ') : 'nichts gelegt'),
    solve: task => task.solution,
    label: task => 'Gruppen legen: ' + task.data.k + ' mit je ' + task.data.n,
    praise: task => T('gp.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, { groups: [], view: 'teller', box: d.pair[0], item: d.pair[1], controls: 'equal' }); },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ groups: cur.f.getValue().groups })),
    applyHint(hi, task) { if ((hi.action || {}).show) { const d = task.data, f = cur.f; f.setInteractive(false); f.setState({ groups: [] }); f.animateSolution([{ add: new Array(d.k).fill(d.n) }]); } },
    example: (level, lp, rng) => gruppen.generate(level, lp, rng),
    resultText: resultText('gruppen')
  };
  const VIEWS = ['teller', 'kette', 'feld'];
  const legen = {
    generate(level, lp, rng) {
      const { k, n } = kn(lp, rng), v = vars(k, n, level, ['teller', 'apfel']);
      return { key: 'le' + k + 'x' + n, prompt: T('le.p', v), data: { k, n, vars: v }, answerType: 'component', solution: { groups: new Array(k).fill(n) },
        hints: [hint(1, 'le.h1', v, {}), hint(2, 'le.h2', v, { show: true })], meta: { ab: 'I', competence: 'gruppen' } };
    },
    check(task, ans) {
      const c = layCheck(task.data, ans, false);
      if (!c.ok) return res(false, c.code);
      return c.rolle ? { ok: true, obs: ['FAKTOR_ROLLE'], praise: T('le.ok.rolle', task.data.vars) } : { ok: true, praise: T('le.ok', task.data.vars) };
    },
    brief: ans => (ans.groups.length ? ans.groups.join(' ') : 'nichts gelegt'),
    solve: task => task.solution,
    label: task => 'Legen: ' + task.data.vars.mal,
    render(stage, task, ctx) {
      const view = (cur && cur.view) || 'teller';
      const f = mount(stage, ctx, { groups: [], view, box: 'teller', item: view === 'teller' ? 'apfel' : 'perle', controls: 'equal' });
      cur.view = view;
      const bar = h('div', { class: 'c1-pick', role: 'group', 'aria-label': T('view.pick') }, VIEWS.map(v => h('button', { type: 'button', class: 'btn c1-viewbtn' + (v === view ? ' is-sel' : ''), 'aria-pressed': String(v === view), text: T('view.' + v),
        onclick: e => { cur.view = v; for (const b of bar.children) { const on = b === e.currentTarget; b.classList.toggle('is-sel', on); b.setAttribute('aria-pressed', String(on)); } f.setView(v); } })));
      cur.zone.append(bar);
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ groups: cur.f.getValue().groups })),
    applyHint(hi, task) { if ((hi.action || {}).show) { const d = task.data, f = cur.f; f.setInteractive(false); f.setState({ groups: [] }); f.animateSolution([{ add: new Array(d.k).fill(d.n) }]); } },
    resultText: resultText('legen')
  };

  /* =====================================================================================================
     3  Bild → Aufgabe (P2, AB I): Malaufgabe zu einem Bild; die Plusaufgabe steht im Lob
     ===================================================================================================== */
  const bild = {
    generate(level, lp, rng) {
      const { k, n } = kn(lp, rng), view = rng.pick(VIEWS), pair = view === 'teller' ? rng.pick(PAIRS) : ['teller', 'perle'], v = vars(k, n, level, pair);
      return { key: 'bi' + view[0] + k + 'x' + n + pair[0][1], kind: view, prompt: T('bi.p', v), data: { k, n, view, pair, vars: v, rows: [['_', word(level), '_', '=', '_']] }, answerType: 'slots', solution: [k, n, k * n],
        hints: [hint(1, 'bi.h1', v, { hl: true }), hint(2, 'bi.h2', v, {})], meta: { ab: 'I', competence: 'term' } };
    },
    check(task, ans) {
      const d = task.data, [x, y, z] = ans;
      if (x === d.k && y === d.n && z === d.k * d.n) return { ok: true, praise: T('bi.ok', d.vars) };
      if (x === d.n && y === d.k && z === d.k * d.n) return { ok: true, obs: ['FAKTOR_ROLLE'], praise: T('bi.ok.rolle', d.vars) };      // Tausch gilt: richtig, aber mit Hinweis auf die Sprechweise
      return res(false, z === x + y ? 'ADDIERT_FAKTOREN' : undefined);
    },
    brief: ans => ans.join(' '),
    solve: task => task.solution,
    label: task => 'Bild (' + task.data.view + '): ' + task.data.vars.mal,
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, { groups: new Array(d.k).fill(d.n), view: d.view, box: d.pair[0], item: d.pair[1], interactive: false }); },
    input: (entry, task, submit) => slotInput(entry, task.data.rows, submit, task.solution),
    applyHint(hi) { if ((hi.action || {}).hl && cur.f.o.view === 'teller') cur.f.highlight(0); },
    example: (level, lp, rng) => bild.generate(level, lp, rng),
    resultText: resultText('bild')
  };

  /* =====================================================================================================
     5  Passt das? (P2, AB II): Bild oder Geschichte und Aufgabe – auch Nicht-Beispiele mit ungleichen Gruppen
     ===================================================================================================== */
  const passt = {
    generate(level, lp, rng) {
      const { k, n } = kn(lp, rng, 5), x = rng.next(), kind = x < 0.4 ? 'ja' : x < 0.7 ? (level === 4 ? 'plus' : 'ungleich') : 'zahl';
      const pair = rng.pick(PAIRS), v = vars(k, n, level, pair);
      let groups = new Array(k).fill(n), term = v.mal;
      if (kind === 'ungleich') { const a = rng.int(0, k - 1), b = (a + rng.int(1, k - 1)) % k; groups[a]--; groups[b]++; }      // gleiche Gesamtzahl, aber ungleiche Gruppen
      if (kind === 'zahl') { const more = rng.chance(0.5); groups = more ? new Array(k).fill(n + 1) : new Array(k + 1).fill(n); Object.assign(v, { k2: groups.length, n2: groups[0], mal2: mal(groups.length, groups[0], level) }); }
      if (kind === 'plus') term = k + ' + ' + n;
      const story = T('ge.story', { k: groups.length, n: groups[0], box: v.box, item: v.item });
      v.mal = term;
      return { key: 'pa' + kind[0] + groups.join('.') + ':' + k + 'x' + n + (level === 4 ? 's' : pair[0][1]), kind, prompt: T('pa.p', v), data: { k, n, groups, pair, story: level === 4 ? story : null, vars: v }, answerType: 'choice', solution: kind === 'ja' ? 'ja' : 'nein',
        choices: [{ value: 'ja', label: T('yes') }, { value: 'nein', label: T('no') }],
        hints: [hint(1, 'pa.h1', v, {}), hint(2, kind === 'ja' ? 'pa.h2.ja' : kind === 'ungleich' ? 'pa.h2.ungleich' : kind === 'plus' ? 'ge.h2' : 'pa.h2.zahl', kind === 'plus' ? Object.assign({}, v, { mal: mal(k, n, level) }) : v, {})], meta: { ab: 'II', competence: 'term' } };
    },
    check(task, ans) {
      if (ans === task.solution) return res(true);
      return res(false, task.kind === 'ungleich' ? 'UNGLEICH_GRUPPEN' : task.kind === 'plus' ? 'ADDIERT_FAKTOREN' : undefined);
    },
    solve: task => task.solution,
    label: task => 'Passt ' + task.data.vars.mal + '? (' + (task.data.story ? 'Geschichte' : 'Bild') + ': ' + task.data.groups.join(', ') + ')',
    praise: task => (task.kind === 'plus' ? T('ge.ok', Object.assign({}, task.data.vars, { mal: mal(task.data.k, task.data.n, 4) })) : T('pa.ok.' + task.kind, task.data.vars)),
    render(stage, task, ctx) {
      const d = task.data;
      if (d.story) { mount(stage, ctx, null); cur.wrap.append(h('p', { class: 'c1-story', text: d.story }), h('div', { class: 'c1-term', text: d.vars.mal })); return; }
      mount(stage, ctx, { groups: d.groups, view: 'teller', box: d.pair[0], item: d.pair[1], interactive: false });
      cur.wrap.append(h('div', { class: 'c1-term', text: d.vars.mal }));
    },
    example: (level, lp, rng) => passt.generate(level, lp, rng),
    resultText: resultText('passt')
  };

  /* =====================================================================================================
     6  Rechengeschichte (P2, AB II): Aufgabe zur Geschichte wählen · Geschichte aus Bausteinen bauen
     ===================================================================================================== */
  const geschichte = {
    generate(level, lp, rng) {
      const { k, n } = kn(lp, rng), pair = rng.pick(PAIRS), v = vars(k, n, level, pair);
      v.story = T('ge.story', v);
      if (rng.chance(0.5)) {
        const order = rng.shuffle(['a', 'b', 'c']), opt = { a: v.mal, b: k + ' + ' + n, c: rng.chance(0.5) ? mal(k + 1, n, level) : mal(k, n + 1, level) };
        return { key: 'gt' + k + 'x' + n + pair[0][1] + pair[1][0] + order.join(''), kind: 'term', prompt: T('ge.p.term', v), data: { k, n, pair, vars: v }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: opt[o] })), hints: [hint(1, 'ge.h1.term', v, {}), hint(2, 'ge.h2', v, {})], meta: { ab: 'II', competence: 'geschichte' } };
      }
      const rows = [['_', v.box, T('ge.je'), '_', v.item], ['=', '_']];      // kurze Bausteine am Ziffernblock; der ganze Satz steht links
      return { key: 'gb' + k + 'x' + n + pair[0][1] + pair[1][0], kind: 'bau', prompt: T('ge.p.bau', v), data: { k, n, pair, vars: v, rows }, answerType: 'slots', solution: [k, n, k * n],
        hints: [hint(1, 'ge.h1.bau', v, {}), hint(2, 'ge.h2', v, {})], meta: { ab: 'II', competence: 'geschichte' } };
    },
    check(task, ans) {
      const d = task.data;
      if (task.kind === 'term') return res(ans === 'a', ans === 'b' ? 'ADDIERT_FAKTOREN' : undefined);
      const [x, y, z] = ans;
      if (x === d.k && y === d.n && z === d.k * d.n) return { ok: true, praise: T('ge.ok', d.vars) };
      if (x === d.n && y === d.k && z === d.k * d.n) return { ok: true, obs: ['FAKTOR_ROLLE'], praise: T('ge.ok.rolle', d.vars) };
      return res(false, z === x + y ? 'ADDIERT_FAKTOREN' : undefined);
    },
    brief: ans => (Array.isArray(ans) ? ans.join(' ') : ans),
    solve: task => task.solution,
    label: task => (task.kind === 'term' ? 'Aufgabe zur Geschichte: ' : 'Geschichte bauen: ') + task.data.vars.mal,
    praise: task => T('ge.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx, null);
      if (task.kind === 'term') cur.wrap.append(h('p', { class: 'c1-story', text: d.vars.story }));
      else cur.wrap.append(h('div', { class: 'c1-term', text: d.vars.mal }), h('p', { class: 'c1-story', text: T('ge.frame', d.vars) }));
    },
    input: (entry, task, submit) => slotInput(entry, task.data.rows, submit, task.solution),
    resultText: resultText('geschichte')
  };

  /* =====================================================================================================
     7  Tausch sehen (P1, AB II): Punktefeld drehen – 3 mal 4 = 4 mal 3
     ===================================================================================================== */
  const tausch = {
    generate(level, lp, rng) {
      const { k, n } = kn(lp, rng), v = vars(k, n, level, ['teller', 'perle']);
      return { key: 'ta' + k + 'x' + n, prompt: T('ta.p', v), data: { k, n, vars: v, rows: [['_', word(level), '_']] }, answerType: 'slots', solution: [n, k],
        hints: [hint(1, 'ta.h1', v, {}), hint(2, 'ta.h2', v, { turn: true })], meta: { ab: 'II', competence: 'term' } };
    },
    check(task, ans) { const d = task.data; return ans[0] === d.n && ans[1] === d.k ? res(true) : res(false); },
    brief: ans => ans.join(' '),
    solve: task => task.solution,
    label: task => 'Tausch: ' + task.data.vars.mal + ' → ' + task.data.vars.mal2,
    praise: task => T('ta.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, f = mount(stage, ctx, { groups: new Array(d.k).fill(d.n), view: 'feld', interactive: false });
      cur.zone.append(h('button', { type: 'button', class: 'btn btn-primary c1-turn', text: T('turn'), onclick: () => f.rotate() }));
    },
    input: (entry, task, submit) => slotInput(entry, task.data.rows, submit, task.solution),
    applyHint(hi) { if ((hi.action || {}).turn && !cur.f.getValue().rotated) cur.f.rotate(); },
    afterOk() { if (!cur.f.getValue().rotated) cur.f.rotate(); },
    example: (level, lp, rng) => tausch.generate(level, lp, rng),
    resultText: resultText('tausch')
  };

  /* =====================================================================================================
     9  Gleich viele, aber anders (Fuchs, AB II/III)
     ===================================================================================================== */
  const FO = ['arten', 'warum', 'finde', 'je', 'mehr'];
  const waysText = total => GR.ways(total).map(w => w[0] + ' mal ' + w[1]).join(', ');
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'arten') {
        const total = rng.pick([6, 8, 9, 10, 12, 14, 15, 16, 18, 20]), s = GR.ways(total).length, v = { total, s, list: waysText(total) };
        return { key: 'arten' + total, kind, prompt: T('fo.arten.p', v), data: { total, vars: v, explore: true }, answerType: 'number', solution: s, maxLen: 2,
          hints: [hint(1, 'fo.arten.h1', v, {}), hint(2, 'fo.arten.h2', v, {})], meta };
      }
      if (kind === 'warum') {
        const total = rng.pick([5, 7, 11, 13, 17, 19]), order = rng.shuffle(['a', 'b', 'c']), v = { total };
        return { key: 'warum' + total + order.join(''), kind, prompt: T('fo.warum.p', v), data: { total, vars: v, explore: true }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.warum.' + o, v) })), hints: [hint(1, 'fo.warum.h1', v, {}), hint(2, 'fo.warum.h2', v, {})], meta };
      }
      if (kind === 'finde') {
        const k = rng.int(2, 5), good = rng.shuffle([2, 3, 4, 5, 6, 7].map(m => m * k)).slice(0, 3), bad = new Set();
        while (bad.size < 4) { const x = rng.int(k + 1, 7 * k); if (x % k !== 0) bad.add(x); }
        const nums = good.concat([...bad]).sort((a, b) => a - b), sol = nums.filter(x => x % k === 0), v = { k, k2: 2 * k, k3: 3 * k, list: sol.join(', ') };
        return { key: 'finde' + k + ':' + nums.join('.'), kind, prompt: T('fo.finde.p', v), data: { k, nums, vars: v }, answerType: 'multi', solution: sol,
          hints: [hint(1, 'fo.finde.h1', v, {}), hint(2, 'fo.finde.h2', v, {})], meta };
      }
      if (kind === 'je') {
        const k = rng.int(2, 6), n = rng.int(2, 6), v = { k, n, total: k * n };
        return { key: 'je' + k + 'x' + n, kind, prompt: T('fo.je.p', v), data: { k, n, total: k * n, vars: v, groups: new Array(k).fill(0) }, answerType: 'number', solution: n, maxLen: 2,
          hints: [hint(1, 'fo.je.h1', v, {}), hint(2, 'fo.je.h2', v, { fill: true })], meta };
      }
      let a, b; do { a = rng.int(6, 20); b = rng.int(6, 20); } while (a === b || GR.ways(a).length === GR.ways(b).length);
      const v = { a, b, wa: GR.ways(a).length, wb: GR.ways(b).length }, best = v.wa > v.wb ? a : b;
      return { key: 'mehr' + a + '-' + b, kind, prompt: T('fo.mehr.p', v), data: { vars: v }, answerType: 'choice', solution: best,
        choices: [a, b].map(x => ({ value: x, label: String(x) })), hints: [hint(1, 'fo.mehr.h1', v, {}), hint(2, 'fo.mehr.h2', v, {})], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'finde') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]));
      if (k === 'warum' || k === 'mehr') return res(ans === task.solution);
      const a = Number(ans);
      if (a === task.solution) return res(true);
      return res(false, k === 'je' && a === task.data.total - task.data.k ? 'ADDIERT_FAKTOREN' : undefined);
    },
    brief: ans => (Array.isArray(ans) ? ans.join(',') : ans),
    solve: task => task.solution,
    label: task => ({ arten: 'Wie viele Arten: ', warum: 'Begründe: nur 2 Arten bei ', finde: 'Finde alle: ohne Rest in Gruppen zu ', je: 'Wie viele je Gruppe: ', mehr: 'Mehr Arten: ' }[task.kind]) + (task.kind === 'mehr' ? task.data.vars.a + ' oder ' + task.data.vars.b : task.kind === 'finde' ? task.data.k : task.data.total),
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data;
      if (d.explore) {                                      // ausprobieren: gleiche Gruppen legen, passende Arten werden gesammelt
        const f = mount(stage, ctx, { groups: [], view: 'feld', controls: 'equal', maxG: d.total, maxN: d.total });
        cur.wrap.classList.add('c1-small');
        const list = h('span', { class: 'c1-found' }, h('span', { text: T('fo.arten.found') })), seen = new Set();
        cur.zone.append(list);
        f.on('change', v => { if (v.equal && v.total === d.total && !seen.has(v.k)) { seen.add(v.k); list.append(h('span', { class: 'tag', text: v.k + ' mal ' + v.n })); } });
        return;
      }
      if (d.groups) { mount(stage, ctx, { groups: d.groups, view: 'teller', box: 'teller', item: 'perle', interactive: false }); return; }
      mount(stage, ctx, null);
    },
    input(entry, task, submit) { const api = LA.inputs.multi(entry, task.data.nums, submit), sol = api.solution; api.solution = t => sol(t.solution); return api; },
    applyHint(hi, task) { if ((hi.action || {}).fill) cur.f.setState({ groups: new Array(task.data.k).fill(task.data.n) }); },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     8  Markt-Spiel (zu zweit): Würfel (Tüten) mal Würfel (je Tüte) – wer hat mehr Äpfel? Die Kinder setzen das Zeichen
     ===================================================================================================== */
  function markt(box, ctx) {
    box.classList.add('c1-market');
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), mid = h('div', { class: 'c1-signs', role: 'group' }), again = h('button', { type: 'button', class: 'btn btn-primary', text: T('mk.again'), hidden: true });
    const panels = [1, 2].map(p => { const el = h('div', { class: 'c1-panel' }), head = h('div', { class: 'c1-phead' }), pic = h('div', { class: 'c1-ppic' }), roll = h('button', { type: 'button', class: 'btn btn-primary', text: T('mk.roll') }); el.append(head, pic, roll); return { el, head, pic, roll, f: null, k: 0, n: 0 }; });
    box.append(say, h('div', { class: 'c1-row' }, panels[0].el, mid, panels[1].el), again);
    let done = false;
    const draw = () => {
      const both = panels.every(p => p.k), turn = panels.findIndex(p => !p.k);
      panels.forEach((p, i) => { p.head.textContent = T('mk.player', { p: i + 1 }) + (p.k ? ': ' + GR.term(p.k, p.n, 'mal') : ''); p.roll.hidden = !!p.k; p.roll.disabled = i !== turn; p.el.classList.toggle('is-turn', i === turn); });
      if (!both) say.textContent = T('mk.turn', { p: turn + 1 }); else if (!done) say.textContent = T('mk.sign');
      mid.replaceChildren(...(both ? [['<', T('mk.less')], ['=', T('mk.same')], ['>', T('mk.more')]].map(([z, name]) => h('button', { type: 'button', class: 'btn c1-sign', 'aria-label': name, text: z, disabled: done, onclick: () => choose(z) })) : []));
      again.hidden = !done;
      LA.app.market = { totals: panels.map(p => p.k * p.n), ks: panels.map(p => p.k), ns: panels.map(p => p.n), done };
    };
    const choose = z => { const a = panels[0].k * panels[0].n, b = panels[1].k * panels[1].n, right = a < b ? '<' : a > b ? '>' : '='; if (z === right) { done = true; say.textContent = T('mk.right', { a, z, b }); LA.feedback.tone(); } else say.textContent = T('mk.wrong'); draw(); if (z !== right) say.textContent = T('mk.wrong'); };
    panels.forEach(p => p.roll.addEventListener('click', () => {
      p.k = LA.rng.fair.int(1, 6); p.n = LA.rng.fair.int(1, 6);
      if (p.f) p.f.destroy();
      p.f = new GR(p.pic, { groups: new Array(p.k).fill(p.n), view: 'teller', box: 'tuete', item: 'apfel', interactive: false });
      draw();
    }));
    again.addEventListener('click', () => { panels.forEach(p => { if (p.f) p.f.destroy(); p.f = null; p.k = p.n = 0; }); done = false; draw(); });
    ctx.onLeave(() => panels.forEach(p => p.f && p.f.destroy()));
    LA.shell.currentText = () => say.textContent;
    draw();
  }

  LA.app = {
    setPoint: v => { forced = v; }, style, mal,              // für Tests
    modes: { gleich, gruppen, bild, legen, passt, geschichte, tausch, markt: { free: markt }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
