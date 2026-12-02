/* A4 Zahlenhaus und Schüttelbox – App-Karte A4 in LERNAPPS.md.
   Übungsformen: schuetteln · haus · versteckt · ordnen · falsch · blitz · raetsel (zu zweit) · forscher
   W-A4: Stufe 6 (vor Stufe 1) Hauszahlen 2 bis 5 mit Bildern statt Plättchen und vorgelesenen Aufträgen; Ordnen erst ab Hauszahl 3. */
(function (g) {
  'use strict';
  const LA = g.LA, NH = LA.NumberHouse, SB = LA.ShakeBox, TF = LA.TokenField;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const hausN = (level, rng) => (level === 1 || level === 6 ? rng.int(2, 5) : level === 2 ? rng.int(6, 10) : level === 3 ? 10 : level === 4 ? rng.int(11, 20) : 20);
  const fl = s => ({ a: s[0], b: s[1] });

  /* W-A4: Bilder statt Plättchen (Stufe 6). Ein Gegenstand pro Bild; Mehrzahl für Text und Ansage. */
  const BILD = { apfel: 'Äpfel', ball: 'Bälle', ente: 'Enten', fisch: 'Fische', stern: 'Sterne', herz: 'Herzen', auto: 'Autos', kaefer: 'Marienkäfer' };
  const BILD_IDS = Object.keys(BILD);
  const isBild = level => level === 6;
  /** Text mit Bild-Variante: in Stufe 6 der Schlüssel „….b“ mit {w} = Mehrzahl des Gegenstands */
  const TB = (key, vars) => T(vars && vars.w ? key + '.b' : key, vars);
  /** Optionen für die Schüttelbox: Bild (falls eingebettet) und Wort */
  const boxPic = d => { if (!d.sym) return {}; const e = (LA.data && LA.data.symbole || {})[d.sym]; return e ? { img: e.src, word: BILD[d.sym] } : {}; };
  const pickBild = (level, rng) => (isBild(level) ? rng.pick(BILD_IDS) : null);

  /* Einstellung der Lehrkraft: Tauschzerlegungen (3 | 4 und 4 | 3) zählen als gleiche Zerlegung */
  let forced = null;                                        // nur für Tests
  const tausch = () => (forced != null ? forced : !!(LA.profiles && LA.profiles.settings && LA.profiles.settings.app && LA.profiles.settings.app.tausch === 'gleich'));

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx, o) {
    const wrap = h('div', { class: 'a4-mat' }), zone = h('div', { class: 'a4-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx };
    if (o.box) cur.box = new SB(h('div', { class: 'a4-box' }), Object.assign({ motion: false, interactive: false }, o.box));
    if (o.house) cur.house = new NH(h('div', { class: 'a4-house' }), o.house);
    if (cur.box) wrap.append(cur.box.host.parentNode);
    if (cur.house) wrap.append(cur.house.host.parentNode);
    cur.fieldBox = h('div', { class: 'a4-field', hidden: true });
    wrap.append(cur.fieldBox);
    ctx.onLeave(() => { if (cur.box) cur.box.destroy(); if (cur.house) cur.house.destroy(); zone.remove(); });
    return cur;
  }
  /** Plättchenfeld als Hilfe: a rote und b blaue Plättchen im Zehner- bzw. Zwanzigerfeld */
  function showField(a, b) {
    const field = a + b <= 10 ? '10' : '20';
    cur.fieldBox.innerHTML = TF.picture(field, TF.layout(field, a, b));
    cur.fieldBox.setAttribute('role', 'img'); cur.fieldBox.setAttribute('aria-label', T('field.label', { a, b }));
    cur.fieldBox.hidden = false;
  }
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock });
  /** Eingabe „_ | _“ mit Ziffernblock; die Antwort ist [links, rechts] */
  function pairInput(entry, submit, guard) {
    const api = LA.inputs.slots(entry, 1, rows => { if (!guard || guard()) submit(rows[0]); }, null, [['_', '|', '_']]), sol = api.solution;
    api.solution = task => sol([Array.isArray(task.solution) ? task.solution : [task.data.a, task.data.b]]);
    return api;
  }

  /* =====================================================================================================
     1  Schütteln und eintragen (P1, AB I): Zerlegung ablesen, doppelte erkennen
     ===================================================================================================== */
  const schuetteln = {
    generate(level, lp, rng) {
      const n = hausN(level, rng), all = rng.shuffle(NH.splits(n));
      const x = rng.next(), kind0 = x < 0.6 ? 'neu' : x < 0.82 ? 'dup' : 'tausch';
      const k = rng.int(1, Math.min(3, n));
      let kind = kind0, a, b, house;
      if (kind === 'tausch') {
        const p = all.find(s => s[0] !== s[1]);
        [a, b] = p;
        house = [[b, a]].concat(all.filter(s => s[0] !== a && s[0] !== b).slice(0, k - 1));
      } else if (kind === 'dup') {
        house = all.slice(0, k); [a, b] = rng.pick(house);
      } else {
        [a, b] = all[0];
        house = all.filter(s => s[0] !== a && s[0] !== b).slice(0, k);
        if (!house.length) { house = [all[1]]; if (all[1][0] === b) kind = 'tausch'; }      // nur bei der 2 möglich: 0 | 2 und 2 | 0
      }
      house = rng.shuffle(house);
      // steht die geschüttelte Zerlegung schon im Haus? Bei Tauschzerlegungen entscheidet die Einstellung der Lehrkraft.
      const sym = pickBild(level, rng), dup = kind === 'dup' || (kind === 'tausch' && tausch()), vars = { n, a, b, w: sym ? BILD[sym] : undefined };
      const h2 = kind === 'neu' ? 'sc.h2' : kind === 'dup' ? 'sc.h2.dup' : dup ? 'sc.h2.tausch' : 'sc.h2.tauschneu';
      return { key: 'sc' + n + kind[0] + a + ':' + house.map(s => s[0]).join('.') + (sym ? ':' + sym : ''), kind, prompt: T('sc.p'), data: { n, a, b, house, dup, vars, sym }, answerType: 'slots', solution: dup ? 'dup' : [a, b],
        hints: [hint(1, kind === 'neu' ? (sym ? 'sc.h1.b' : 'sc.h1') : 'sc.h1.dup', vars, { look: true }), hint(2, h2, vars, { show: true })], meta: { ab: 'I', competence: 'zerlegen' } };
    },
    isDup: task => task.data.dup,
    check(task, ans) {
      const d = task.data, dup = d.dup;
      if (ans === 'dup') return dup ? { ok: true, praise: T(task.kind === 'dup' ? 'sc.ok.dup' : 'sc.ok.tausch', d.vars) } : res(false, 'DOPPELT');
      if (!Array.isArray(ans)) return res(false);
      if (dup) return res(false, 'DOPPELT');                                   // schon vorhandene Zerlegung noch einmal eingetragen
      if (ans[0] === d.a && ans[1] === d.b) return { ok: true, praise: T(task.kind === 'tausch' ? 'sc.ok.tauschneu' : 'sc.ok', d.vars) };
      return res(false, ans[0] + ans[1] !== d.n ? 'TEIL_GANZES' : undefined);
    },
    brief: ans => (Array.isArray(ans) ? ans.join(' | ') : 'schon im Haus'),
    solve: task => (schuetteln.isDup(task) ? 'dup' : [task.data.a, task.data.b]),
    label: task => 'Schütteln ' + task.data.n + ': ' + task.data.a + ' | ' + task.data.b + (task.kind === 'neu' ? '' : task.kind === 'dup' ? ' (schon im Haus)' : ' (Tauschzerlegung im Haus)'),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx, { box: Object.assign({ n: d.n, motion: true, rng: ctx.rng }, boxPic(d)), house: { n: d.n, floors: d.house.map(fl) } });
      const shake = () => { SB.askMotion(); cur.box.shake(d.a, true); };
      cur.shakeBtn = LA.symLabel(h('button', { type: 'button', class: 'btn btn-primary a4-shake', onclick: shake }), T('shake'), 'hand');
      cur.zone.append(cur.shakeBtn);
      cur.box.on('motion', shake);
    },
    input(entry, task, submit) {
      const guard = () => { if (cur.box.getValue().shaken) return true; LA.shell.toast(T('shake.first')); return false; };
      const api = pairInput(entry, submit, guard), lock = api.lock, sol = api.solution;
      const dupBtn = LA.symLabel(h('button', { type: 'button', class: 'btn a4-dup', onclick: () => { if (guard()) submit('dup'); } }), T('sc.dup'), 'home');
      entry.append(dupBtn);
      api.lock = () => { lock(); dupBtn.disabled = true; cur.shakeBtn.disabled = true; };
      api.solution = t => { if (!schuetteln.isDup(t)) sol(t); };
      return api;
    },
    applyHint(hi, task) {
      const d = task.data, a = hi.action || {}, dup = schuetteln.isDup(task);
      if (!cur.box.getValue().shaken) cur.box.shake(d.a, true);
      const at = cur.house.getState().floors.findIndex(f => (f.a === d.a && f.b === d.b) || (task.kind === 'tausch' && f.a === d.b && f.b === d.a));
      if (a.look) { if (dup || task.kind !== 'neu') cur.house.highlight(at); else cur.box.highlight('left'); }
      if (a.show) { cur.box.highlight(''); if (dup) cur.house.highlight(at); else if (at < 0 || task.kind === 'tausch') { cur.house.highlight(null); cur.house.addFloor(d.a, d.b); } }
    },
    afterOk(task) { if (!schuetteln.isDup(task) && !NH.has(cur.house.getState().floors, task.data.a, task.data.b)) cur.house.addFloor(task.data.a, task.data.b); cur.shakeBtn.disabled = true; },
    resultText: resultText('schuetteln')
  };

  /* =====================================================================================================
     2  Haus vervollständigen (P4, AB I): fehlende Fensterzahl
     ===================================================================================================== */
  const freundErr = (level, a, s) => (level === 3 || level === 5 ? 'ZEHNERFREUND' : Math.abs(a - s) === 1 ? 'Z±1' : undefined);
  const haus = {
    generate(level, lp, rng) {
      const n = hausN(level, rng), side = rng.pick(['a', 'b']);
      const a = level === 4 ? rng.pick([10, n - 10]) : rng.int(0, n), b = n - a;
      const others = rng.shuffle(NH.splits(n).filter(s => s[0] !== a)).slice(0, lp === 'F' ? 1 : 2);
      const at = rng.int(0, others.length), floors = others.map(fl);
      floors.splice(at, 0, { a: side === 'a' ? null : a, b: side === 'b' ? null : b, ask: side });
      const s = side === 'a' ? a : b, gv = side === 'a' ? b : a, vars = { n, a, b, s, g: gv };
      return { key: 'ha' + n + '-' + a + side, prompt: T('ha.p'), data: { n, a, b, s, g: gv, side, at, floors, level, vars }, answerType: 'number', solution: s, maxLen: 2,
        hints: [hint(1, 'ha.h1', vars, { field: true }), hint(2, 'ha.h2', vars, { fill: true })], meta: { ab: 'I', competence: 'zerlegen' } };
    },
    check(task, ans) {
      const d = task.data, a = Number(ans);
      if (a === d.s) return res(true);
      return res(false, a === d.n || a === d.n + d.g ? 'TEIL_GANZES' : freundErr(d.level, a, d.s));
    },
    solve: task => task.solution,
    label: task => 'Haus ' + task.data.n + ': ' + (task.data.side === 'a' ? '_ | ' + task.data.b : task.data.a + ' | _'),
    praise: task => T(task.data.level === 3 ? 'ha.ok.freund' : task.data.level === 5 ? 'ha.ok.freund20' : 'ha.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx, { house: { n: d.n, floors: d.floors } });
      if (ctx.settings.feld) showField(d.side === 'a' ? 0 : d.a, d.side === 'a' ? d.b : 0);
    },
    fill(task) { const d = task.data, f = cur.house.floors[d.at]; if (f.a == null || f.b == null) cur.house.animateSolution([{ set: { i: d.at, a: d.a, b: d.b } }, { hl: d.at }]); },
    applyHint(hi, task) {
      const d = task.data, a = hi.action || {};
      if (a.field) { showField(d.side === 'a' ? 0 : d.a, d.side === 'a' ? d.b : 0); cur.house.highlight(d.at); }
      if (a.fill) { showField(d.a, d.b); haus.fill(task); }
    },
    afterOk(task) { haus.fill(task); },
    example: (level, lp, rng) => haus.generate(level, lp, rng),
    resultText: resultText('haus')
  };

  /* =====================================================================================================
     3  Versteckte Plättchen (P3, AB I): Box halb abgedeckt
     ===================================================================================================== */
  const versteckt = {
    generate(level, lp, rng) {
      const n = hausN(level, rng), a = rng.int(0, n), b = n - a, side = rng.chance(0.7) ? 'rechts' : 'links';
      const sym = pickBild(level, rng), s = side === 'rechts' ? b : a, gv = n - s, vars = { n, a, b, s, g: gv, w: sym ? BILD[sym] : undefined };
      return { key: 'vs' + n + '-' + a + side[0] + (sym ? ':' + sym : ''), kind: side, prompt: TB('vs.p.' + side, vars), data: { n, a, b, s, g: gv, side, level, vars, sym }, answerType: 'number', solution: s, maxLen: 2,
        hints: [hint(1, sym ? 'vs.h1.b' : 'vs.h1', vars, { field: !sym, look: true }), hint(2, 'vs.h2', vars, { reveal: true })], meta: { ab: 'I', competence: 'zerlegen' } };
    },
    check(task, ans) {
      const d = task.data, a = Number(ans);
      if (a === d.s) return res(true);
      return res(false, a === d.n || a === d.n + d.g ? 'TEIL_GANZES' : freundErr(d.level, a, d.s));
    },
    solve: task => task.solution,
    label: task => 'Box ' + task.data.n + ': ' + (task.data.side === 'rechts' ? task.data.a + ' | ?' : '? | ' + task.data.b),
    praise: task => T('vs.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx, { box: Object.assign({ n: d.n, left: d.a, rng: ctx.rng }, boxPic(d)) });
      cur.box.cover(d.side === 'rechts' ? 'right' : 'left');
      if (ctx.settings.feld && !d.sym) showField(d.g, 0);
    },
    applyHint(hi, task) {
      const d = task.data, a = hi.action || {};
      if (a.field) showField(d.g, 0);
      if (a.look) cur.box.highlight(d.side === 'rechts' ? 'left' : 'right');
      if (a.reveal) { cur.box.highlight(''); if (!d.sym) showField(d.side === 'rechts' ? d.a : d.b, d.s); cur.box.animateSolution([{ reveal: true }]); }
    },
    afterOk() { cur.box.animateSolution([{ reveal: true }]); },
    example: (level, lp, rng) => versteckt.generate(level, lp, rng),
    resultText: resultText('versteckt')
  };

  /* =====================================================================================================
     4  Ordnen (P2, AB II): Zerlegungen ordnen („links immer 1 mehr“), Lücke in der Reihe finden
     ===================================================================================================== */
  const ordnen = {
    generate(level, lp, rng) {
      const n = level === 1 ? rng.int(3, 5) : hausN(level, rng), m = Math.min(n + 1, lp === 'F' ? 4 : lp === 'Fuchs' ? 6 : 5), start = rng.int(0, n + 1 - m);
      const run = NH.splits(n).slice(start, start + m);
      if (rng.chance(0.6)) {
        let order; do { order = rng.shuffle(run); } while (NH.isSorted(order.map(fl)));
        const vars = { n };
        return { key: 'os' + n + ':' + order.map(s => s[0]).join('.'), kind: 'sort', prompt: T('or.p.sort'), data: { n, run, order, vars }, answerType: 'component', solution: run.map(s => s[0]),
          hints: [hint(1, 'or.h1.sort', vars, { top: true }), hint(2, 'or.h2.sort', vars, { sort: true })], meta: { ab: 'II', competence: 'system' } };
      }
      const gi = m >= 3 ? rng.int(1, m - 2) : rng.int(0, m - 1), [a, b] = run[gi], vars = { n, a, b };
      return { key: 'of' + n + ':' + start + '-' + gi, kind: 'fehlt', prompt: T('or.p.fehlt'), data: { n, a, b, run, gi, vars }, answerType: 'slots', solution: [a, b],
        hints: [hint(1, 'or.h1.fehlt', vars, { gap: true }), hint(2, 'or.h2.fehlt', vars, { fill: true })], meta: { ab: 'II', competence: 'system' } };
    },
    check(task, ans) {
      const d = task.data;
      if (task.kind === 'sort') {
        const same = Array.isArray(ans) && ans.length === d.run.length && d.run.every(s => ans.includes(s[0]));
        if (!same || !NH.isSorted(ans.map(a => ({ a, b: d.n - a })))) return res(false, 'UNVOLLST');
        return { ok: true, praise: T(ans[0] < ans[1] ? 'or.ok.sort' : 'or.ok.sort.rev') };
      }
      if (!Array.isArray(ans)) return res(false);
      if (ans[0] === d.a && ans[1] === d.b) return { ok: true, praise: T('or.ok.fehlt', d.vars) };
      if (ans[0] + ans[1] !== d.n) return res(false, 'TEIL_GANZES');
      return res(false, d.run.some(s => s[0] === ans[0]) ? 'DOPPELT' : 'UNVOLLST');
    },
    brief: ans => (Array.isArray(ans) ? ans.join(' ') : String(ans)),
    solve: task => task.solution,
    label: task => (task.kind === 'sort' ? 'Ordnen: Haus ' + task.data.n : 'Lücke im Haus ' + task.data.n + ': ' + task.data.a + ' | ' + task.data.b),
    render(stage, task, ctx) {
      const d = task.data;
      if (task.kind === 'sort') mount(stage, ctx, { house: { n: d.n, floors: d.order.map(fl), sortable: true } });
      else mount(stage, ctx, { house: { n: d.n, floors: d.run.map((s, i) => (i === d.gi ? { a: null, b: null, ask: 'a' } : fl(s))) } });
    },
    input(entry, task, submit) {
      if (task.kind === 'sort') return doneInput(entry, submit, () => cur.house.getValue().order, () => cur.house.setInteractive(false));
      return pairInput(entry, submit);
    },
    applyHint(hi, task) {
      const d = task.data, a = hi.action || {}, H = cur.house;
      if (a.top) H.highlight(H.getValue().order.indexOf(d.run[0][0]));
      if (a.sort) { H.setInteractive(false); H.highlight(null); H.animateSolution([{ floors: d.run.map(fl) }]); }
      if (a.gap) H.highlight(d.gi);
      if (a.fill) H.animateSolution([{ set: { i: d.gi, a: d.a, b: d.b } }, { hl: d.gi }]);
    },
    afterOk(task) { const d = task.data; if (task.kind === 'fehlt') cur.house.animateSolution([{ set: { i: d.gi, a: d.a, b: d.b } }]); },
    resultText: resultText('ordnen')
  };

  /* =====================================================================================================
     5  Falsches Fenster (P4, AB II): Fehler im Haus finden
     ===================================================================================================== */
  const falsch = {
    generate(level, lp, rng) {
      const n = hausN(level, rng), m = Math.min(n + 1, lp === 'F' ? 3 : 4);
      let list = rng.shuffle(NH.splits(n)).slice(0, m);
      if (level === 4 && !list.some(s => s[0] === 10)) list[0] = [10, n - 10];
      list = rng.shuffle(list);
      const wi = rng.int(0, m - 1), [a, b] = list[wi];
      let w; do { w = b + rng.pick([-2, -1, 1, 2]); } while (w < 0);
      const floors = list.map((s, i) => (i === wi ? { a, b: w } : fl(s))), vars = { n, a, b, w, sum: a + w };
      return { key: 'fa' + n + ':' + list.map(s => s[0]).join('.') + 'x' + wi + '-' + w, prompt: T('fa.p'), data: { n, a, b, w, wi, floors, vars }, answerType: 'component', solution: wi,
        hints: [hint(1, 'fa.h1', vars, {}), hint(2, 'fa.h2', vars, { show: true })], meta: { ab: 'II', competence: 'system' } };
    },
    check(task, ans) {
      if (ans === task.data.wi) return res(true);
      return res(false, ans == null ? undefined : 'TEIL_GANZES');
    },
    brief: (ans, task) => (ans == null ? 'nichts gewählt' : task.data.floors[ans].a + ' | ' + task.data.floors[ans].b),
    solve: task => task.solution,
    label: task => 'Falsches Fenster im Haus ' + task.data.n + ': ' + task.data.a + ' | ' + task.data.w,
    praise: task => T('fa.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, { house: { n: d.n, floors: d.floors, select: true } }); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.house.getValue().selected, () => cur.house.setInteractive(false)),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.house.setInteractive(false); cur.house.setState({ floors: task.data.floors, selected: task.data.wi }); cur.house.mark(task.data.wi, 'again'); } },
    afterOk(task) { cur.house.mark(task.data.wi, 'ok'); },
    resultText: resultText('falsch')
  };

  /* =====================================================================================================
     6  Zehnerfreunde-Blitz (P4, AB I): Automatisieren mit Leitner-Kartei (Fächer 1–5 im Profil des Kindes)
     ===================================================================================================== */
  const FAST_MS = 3000;
  const cardKey = (n, a) => 'a4:' + n + ':' + a;
  /** Kartei des angemeldeten Kindes (im Test ohne Oberfläche: keine) */
  function kartei() { const s = LA.shell && LA.shell.session; return s && s.pdata ? { L: new LA.engine.Leitner(s.pdata.leitner), s } : null; }
  const blitz = {
    generate(level, lp, rng) {
      const n = level === 3 ? 10 : 20, K = kartei();
      let a = rng.int(0, n);
      if (K) {                                                // fällige Karten zuerst (niedrige Fächer vor hohen)
        const day = LA.engine.Leitner.day(), keys = [];
        for (let i = 0; i <= n; i++) { K.L.add(cardKey(n, i), day); keys.push(cardKey(n, i)); }
        const c = K.L.cards, order = rng.shuffle(keys).sort((x, y) => (c[x].d > day) - (c[y].d > day) || c[x].b - c[y].b);      // gleich dringliche Karten in zufälliger Reihenfolge
        a = Number(rng.pick(order.slice(0, 7)).split(':')[2]);
      }
      const b = n - a, vars = { n, a, b };
      return { key: 'bl' + n + '-' + a, prompt: T('bl.p', vars), say: T('bl.p', vars).replace('_', 'wie viel'), data: { n, a, b, vars }, answerType: 'number', solution: b, maxLen: 2,
        hints: [hint(1, 'bl.h1', vars, { field: true }), hint(2, n === 10 ? 'bl.h2' : 'bl.h2.20', vars, { full: true })], meta: { ab: 'I', competence: 'freunde' } };
    },
    check(task, ans) {
      const d = task.data, a = Number(ans);
      if (a === d.b) return { ok: true, praise: T(blitz.t0 && Date.now() - blitz.t0 < FAST_MS && !task.slow ? 'bl.ok.fast' : 'bl.ok', d.vars) };
      return res(false, a === d.n || a === d.n + d.a ? 'TEIL_GANZES' : 'ZEHNERFREUND');
    },
    solve: task => task.solution,
    label: task => task.data.a + ' + _ = ' + task.data.n,
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx, {});
      cur.wrap.append(h('div', { class: 'a4-term', text: T('bl.p', d.vars) }));
      if (ctx.settings.feld) showField(d.a, 0);
      blitz.t0 = Date.now();
    },
    /** Kartei fortschreiben: sofort richtig und schnell → ein Fach weiter; richtig, aber langsam → bleibt; sonst zurück in Fach 1 */
    onResult(task, r) {
      if (task.carded) { task.slow = true; return; }
      task.carded = true;
      const ok = r.result === 'ok', fast = ok && Date.now() - blitz.t0 < FAST_MS;
      if (!ok) task.slow = true;
      const K = kartei(); if (!K) return;
      K.L.answer(cardKey(task.data.n, task.data.a), ok, fast, LA.engine.Leitner.day());
      K.s.pdata.leitner = K.L.toJSON(); LA.shell.save();
    },
    applyHint(hi, task) { const d = task.data, a = hi.action || {}; if (a.field) showField(d.a, 0); if (a.full) showField(d.a, d.b); },
    resultText(sum) {
      const K = kartei(); if (!K) return null;
      const keys = Object.keys(K.L.cards).filter(k => k.startsWith('a4:'));
      return T('bl.res', { k: keys.filter(k => K.L.cards[k].b >= 2).length, all: keys.length });
    }
  };

  /* =====================================================================================================
     8  Zerlegungsforscher (Fuchs, AB II/III)
     ===================================================================================================== */
  const FO = ['anzahl', 'warum', 'finde', 'drei', 'dreianz'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), base = { kind, meta: { ab: kind === 'drei' ? 'II' : 'III', competence: 'forschen' } };
      if (kind === 'anzahl') {
        const n = rng.int(5, 12), x = rng.int(1, Math.floor((n - 1) / 2)), vars = { n, s: n + 1, x, y: n - x };
        return Object.assign(base, { key: 'anzahl' + n + '-' + x, prompt: T('fo.anzahl.p', vars), data: { n, vars }, answerType: 'number', solution: n + 1, maxLen: 2,
          hints: [hint(1, 'fo.anzahl.h1', vars, { begin: true }), hint(2, 'fo.anzahl.h2', vars, { begin: true })] });
      }
      if (kind === 'warum') {
        const n = rng.int(4, 12), order = rng.shuffle(['a', 'b', 'c']), vars = { n, s: n + 1 };
        return Object.assign(base, { key: 'warum' + n + order.join(''), prompt: T('fo.warum.p', vars), data: { n, vars }, answerType: 'choice', solution: 'a',
          choices: order.map(v => ({ value: v, label: T('fo.warum.' + v, vars) })), hints: [hint(1, 'fo.warum.h1', vars, { begin: true }), hint(2, 'fo.warum.h2', vars, { begin: true })] });
      }
      if (kind === 'finde') {
        const n = rng.int(6, 12), fits = x => x <= n && (n - x) % 2 === 0;
        const good = rng.shuffle(NH.splits(n).map(s => s[0]).filter(fits)).slice(0, rng.int(2, 3));
        const trap = n + 2, bad = rng.shuffle(NH.splits(n).map(s => s[0]).filter(x => !fits(x))).slice(0, 6 - good.length);
        const nums = good.concat(bad, [trap], [n + 1, n + 3, n + 4]).slice(0, 7).sort((x, y) => x - y), sol = nums.filter(fits), vars = { n, list: sol.join(', ') };
        return Object.assign(base, { key: 'finde' + n + ':' + nums.join('.'), prompt: T('fo.finde.p', vars), data: { n, nums, vars }, answerType: 'multi', solution: sol,
          hints: [hint(1, 'fo.finde.h1', vars, {}), hint(2, 'fo.finde.h2', vars, {})] });
      }
      if (kind === 'drei') {
        const n = rng.int(6, 12), a = rng.int(1, n - 3), b = rng.int(1, n - a - 1), s = n - a - b, vars = { n, a, b, ab: a + b, s };
        return Object.assign(base, { key: 'drei' + n + '-' + a + '-' + b, prompt: T('fo.drei.p', vars), data: { n, a, b, vars, term: a + ' + ' + b + ' + _ = ' + n }, answerType: 'number', solution: s, maxLen: 2,
          hints: [hint(1, 'fo.drei.h1', vars, {}), hint(2, 'fo.drei.h2', vars, {})] });
      }
      const n = rng.int(4, 9), m = n - 1, vars = { n, m, s: n };
      return Object.assign(base, { key: 'dreianz' + n + '-' + rng.int(1, 6), prompt: T('fo.dreianz.p', vars), data: { n, m, vars, term: '1 + _ + _ = ' + n }, answerType: 'number', solution: n, maxLen: 2,
        hints: [hint(1, 'fo.dreianz.h1', vars, {}), hint(2, 'fo.dreianz.h2', vars, {})] });
    },
    check(task, ans) {
      const k = task.kind, d = task.data;
      if (k === 'finde') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]), ans.includes(d.n + 2) ? 'TEIL_GANZES' : undefined);
      if (k === 'warum') return res(ans === 'a', ans === 'c' ? 'UNVOLLST' : undefined);
      const a = Number(ans);
      if (a === task.solution) return res(true);
      if (k === 'drei') return res(false, a === d.n - d.a || a === d.n - d.b || a === d.n ? 'TEIL_GANZES' : Math.abs(a - task.solution) === 1 ? 'Z±1' : undefined);
      return res(false, Math.abs(a - task.solution) <= 2 ? 'UNVOLLST' : undefined);        // die 0 vergessen oder ein Stockwerk doppelt gezählt
    },
    brief: ans => (Array.isArray(ans) ? ans.join(',') : ans),
    solve: task => task.solution,
    label: task => ({ anzahl: 'Wie viele Zerlegungen hat ', warum: 'Begründe die Anzahl der Zerlegungen von ', finde: 'Finde alle: rechts gerade im Haus ', drei: 'Drei Teile: ', dreianz: 'Wie viele Zerlegungen in drei Teile hat ' }[task.kind]) + task.data.n,
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data;
      if (d.term) { mount(stage, ctx, {}); cur.wrap.append(h('div', { class: 'a4-term', text: d.term })); return; }
      mount(stage, ctx, { house: { n: d.n, floors: [] } });
    },
    input(entry, task, submit) { const api = LA.inputs.multi(entry, task.data.nums, submit), sol = api.solution; api.solution = t => sol(t.solution); return api; },
    applyHint(hi, task) {
      const d = task.data, a = hi.action || {};
      if (a.begin && cur.house && !cur.house.floors.length) cur.house.animateSolution([0, 1, 2].map(i => ({ add: { a: i, b: d.n - i } })));
      if (hi.stage === 2 && d.term && task.kind === 'drei') cur.wrap.querySelector('.a4-term').textContent = d.term.replace('_', String(task.solution));
    },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     Werkzeug (?werkzeug=1): Schüttelbox und Haus – jede neue Zerlegung kommt ins Haus
     ===================================================================================================== */
  function tool(box, ctx) {
    const tauschGleich = tausch();
    box.classList.add('a4-tool');
    let n = ctx.level === 1 || ctx.level === 6 ? 5 : 10;
    const say = h('p', { class: 'prompt', 'aria-live': 'polite', text: T('tool.p') }), left = h('div', { class: 'a4-col' }), right = h('div', { class: 'a4-col' });
    let sb, house;
    const build = () => {
      if (sb) sb.destroy(); if (house) house.destroy();
      sb = new SB(h('div', { class: 'a4-box' }), { n, rng: LA.rng.fair }); house = new NH(h('div', { class: 'a4-house' }), { n, floors: [] });
      left.replaceChildren(say, sb.host.parentNode, bar); right.replaceChildren(house.host.parentNode);
      nLabel.textContent = T('ra.n') + ' ' + n;
      sb.on('motion', shake);
      sb.on('shake', v => {
        const all = NH.splits(n).filter((s, i, arr) => !tauschGleich || s[0] <= s[1]).length;
        if (NH.has(house.getState().floors, v.left, v.right, tauschGleich)) say.textContent = T('tool.old', { a: v.left, b: v.right });
        else { house.addFloor(v.left, v.right); say.textContent = house.floors.length >= all ? T('tool.full', { k: all }) : T('tool.new', { a: v.left, b: v.right }); }
      });
    };
    const shake = () => { SB.askMotion(); sb.shake(); };
    const nLabel = h('span', { class: 'a4-n' });
    const bar = h('div', { class: 'a4-bar', role: 'toolbar' },
      h('button', { type: 'button', class: 'btn btn-primary a4-shake', text: T('shake'), onclick: shake }),
      h('span', { class: 'a4-ngroup' }, h('button', { type: 'button', class: 'btn a4-step', 'aria-label': T('ra.less'), text: '−', onclick: () => { if (n > 2) { n--; build(); } } }), nLabel,
        h('button', { type: 'button', class: 'btn a4-step', 'aria-label': T('ra.more'), text: '+', onclick: () => { if (n < 10) { n++; build(); } } })),
      h('button', { type: 'button', class: 'btn', text: T('tool.clear'), onclick: () => build() }));
    box.append(left, right);
    build();
    ctx.onLeave(() => { sb.destroy(); house.destroy(); });
    LA.shell.currentText = () => say.textContent;
  }

  /* =====================================================================================================
     7  Hausnummer-Rätsel (zu zweit): A schüttelt verdeckt und deckt eine Seite zu, B nennt die andere
     ===================================================================================================== */
  function raetsel(box, ctx) {
    box.classList.add('a4-riddle');
    const small = ctx.level === 1 || ctx.level === 6, lo = small ? 2 : 6, hi = small ? 5 : 10, sym = isBild(ctx.level) ? LA.rng.fair.pick(BILD_IDS) : null;
    let n = hi, p = 1, phase = 'start', side = 'rechts';
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), ctrl = h('div', { class: 'a4-bar' }), holder = h('div', { class: 'a4-box' }), nLabel = h('span', { class: 'a4-n' });
    let sb = null;
    const btn = (label, fn, primary) => h('button', { type: 'button', class: 'btn' + (primary ? ' btn-primary' : ''), text: label, onclick: fn });
    const state = () => { LA.app.riddle = { n, p, phase, side, left: sb.getValue().left, right: sb.getValue().right }; };
    const shake = async () => { if (phase !== 'start') return; SB.askMotion(); await sb.shake(); phase = 'look'; draw(); };
    const draw = () => {
      const q = 3 - p, v = sb.getValue(), a = v.left, b = v.right, s = side === 'rechts' ? b : a;
      nLabel.textContent = T('ra.n') + ' ' + n;
      if (phase === 'start') { say.textContent = T('ra.start', { p, q }); ctrl.replaceChildren(btn(T('shake'), shake, true), h('button', { type: 'button', class: 'btn a4-step', 'aria-label': T('ra.less'), text: '−', onclick: () => { if (n > lo) { n--; fresh(); } } }), nLabel, h('button', { type: 'button', class: 'btn a4-step', 'aria-label': T('ra.more'), text: '+', onclick: () => { if (n < hi) { n++; fresh(); } } })); }
      if (phase === 'look') { say.textContent = T('ra.look', { p }); ctrl.replaceChildren(btn(T('ra.cover'), () => { side = LA.rng.fair.chance(0.5) ? 'rechts' : 'links'; sb.cover(side === 'rechts' ? 'right' : 'left'); phase = 'ask'; draw(); }, true)); }
      if (phase === 'ask') { say.textContent = T('ra.ask.' + side, { q, n, g: n - s }); ctrl.replaceChildren(btn(T('ra.open'), () => { sb.animateSolution([{ reveal: true }]); phase = 'done'; draw(); }, true)); }
      if (phase === 'done') { say.textContent = T('ra.done', { n, a, b, s }); ctrl.replaceChildren(btn(T('ra.again'), () => { p = 3 - p; fresh(); }, true)); }
      state();
    };
    const fresh = () => { if (sb) sb.destroy(); sb = new SB(holder, Object.assign({ n, rng: LA.rng.fair }, boxPic({ sym }))); sb.on('motion', shake); phase = 'start'; draw(); };
    box.append(say, holder, ctrl);
    fresh();
    ctx.onLeave(() => sb.destroy());
    LA.shell.currentText = () => say.textContent;
  }

  LA.app = {
    setTausch: v => { forced = v; }, cardKey, FAST_MS, BILD,    // für Tests
    tool,
    modes: { schuetteln, haus, versteckt, ordnen, falsch, blitz, raetsel: { free: raetsel }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
