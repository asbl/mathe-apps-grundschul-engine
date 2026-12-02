/* E1 Rechengeld – App-Karte E1 in LERNAPPS.md. Alle Beträge sind ganze Cent.
   Übungsformen: wieviel · lege · tauschen · reicht · einkaufen · rueckgeld · komma · kaufladen (zu zweit) · schaetzen · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, MO = LA.Money;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const sum = MO.sum;

  /* ---------- Beträge, Geldbörse, Waren ---------- */
  /** W-E1 Stufe 0 (Kl. 1, mit Bildern, liest vor): 7 Euro bis 10 € · 8 Cent bis 10 ct */
  const KL = l => l === 7 || l === 8, EU = l => l === 1 || l === 7, CE = l => l === 2 || l === 8, ZAHL = l => l <= 2 || KL(l);      // ZAHL: Antwort als ganze Zahl
  /** Vorlesen: „3 €“ → „3 Euro“, „5 ct“ → „5 Cent“ */
  const spk = x => String(x).replace(/(\d)\s*€/g, '$1 Euro').replace(/(\d)\s*ct\b/g, '$1 Cent');
  /** Betrag anzeigen: Stufe 1 in Euro, Stufe 2 in Cent, sonst mit Komma */
  const show = (c, level) => (EU(level) ? c / 100 + ' €' : CE(level) ? c + ' ct' : MO.fmt(c));
  /** Werte, die die Geldbörse einer Stufe anbietet */
  const purse = (level, lp) => (level === 7 ? [100, 200, 500, 1000] : level === 8 ? [1, 2, 5, 10] : level === 1 ? [100, 200, 500, 1000, 2000] : level === 2 ? [1, 2, 5, 10, 20, 50] : lp === 'F' ? [10, 20, 50, 100, 200, 500, 1000, 2000] : [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000]);
  /** kleinste Einheit einer Stufe (Beträge sind Vielfache davon) */
  const unit = (level, lp) => (level === 7 ? 100 : level === 8 ? 1 : level === 1 ? 100 : level === 2 ? (lp === 'F' ? 5 : 1) : lp === 'F' ? 10 : lp === 'Fuchs' ? 1 : 5);
  /** Betrag einer Stufe in Cent */
  function amt(level, lp, rng, max) {
    const u = unit(level, lp), F = lp === 'F';
    if (KL(level)) return u * rng.int(2, 10);
    const hi = max || (level === 1 ? (F ? 1000 : 2000) : level === 2 ? 99 : F ? 2000 : 5000), lo = level === 1 ? 200 : level === 2 ? 11 : 150;
    for (;;) { const c = u * rng.int(Math.ceil(lo / u), Math.floor(hi / u)); if (level >= 3 && c % 100 === 0) continue; return c; }
  }
  const ITEMS = [['ein Apfel', 'Der Apfel'], ['ein Heft', 'Das Heft'], ['ein Ball', 'Der Ball'], ['ein Buch', 'Das Buch'], ['ein Stift', 'Der Stift'], ['eine Banane', 'Die Banane'], ['ein Saft', 'Der Saft'], ['ein Brot', 'Das Brot'], ['eine Kerze', 'Die Kerze'], ['ein Spiel', 'Das Spiel']];
  const price = (level, lp, rng) => (level === 1 ? 100 * rng.int(1, 8) : level === 2 ? unit(2, lp) * rng.int(Math.ceil(8 / unit(2, lp)), Math.floor(45 / unit(2, lp))) : amt(level, lp, rng, lp === 'F' ? 900 : 1500));
  /** Einkauf: zwei bis drei Waren mit Preisen */
  /** Waren der Stufe 0 mit Bildern (Q3), wie im Heft */
  const ITEMS0 = [['ball', 'ein Ball', 'Der Ball'], ['buch', 'ein Buch', 'Das Buch'], ['auto', 'ein Auto', 'Das Auto'], ['pinsel', 'ein Pinsel', 'Der Pinsel'], ['eimer', 'ein Eimer', 'Der Eimer'], ['muffin', 'ein Muffin', 'Der Muffin'], ['apfel', 'ein Apfel', 'Der Apfel'], ['schultuete', 'eine Schultüte', 'Die Schultüte']];
  function basket(level, lp, rng, n) {
    if (KL(level)) {      // eine Ware (2 bis 10) oder zwei Waren (je 1 bis 5): die Summe bleibt bis 10
      const k = n || (rng.chance(0.6) ? 1 : 2), u = unit(level, lp), items = rng.shuffle(ITEMS0).slice(0, k).map(it => ({ sym: it[0], name: it[1], cap: it[2], p: u * (k === 1 ? rng.int(2, 10) : rng.int(1, 5)) }));
      return { items, total: sum(items.map(i => i.p)), list: items.map(i => i.name + ' für ' + show(i.p, level)).join(' und ') };
    }
    const items = rng.shuffle(ITEMS).slice(0, n || (level <= 2 ? 2 : rng.int(2, lp === 'F' ? 2 : 3)))      /* Stufe 1 und 2: zwei Waren, damit die Summe im Zahlenraum bleibt */.map(it => ({ name: it[0], cap: it[1], p: price(level, lp, rng) }));
    return { items, total: sum(items.map(i => i.p)), list: items.map(i => i.name + ' für ' + show(i.p, level)).join(', ') };
  }
  /** Stücke aufzählen: „2 €, 1 €, 20 ct“ */
  const names = list => list.map(MO.label).join(', ');
  /** Zählkette beim Zusammenrechnen: „2 €, 3 €, 3,20 €“ */
  const chain = (list, level, from) => { let s = from || 0; return list.map(d => show(s += d, level)).join(', '); };      // Schreibweise der Stufe: Euro, Cent oder mit Komma

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'e1-mat' }), zone = h('div', { class: 'e1-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); zone.remove(); });
    return cur;
  }
  function money(opts, host) { const f = cur.f = new MO(host || cur.wrap, opts); cur.parts.push(f); return f; }
  const doneInput = (entry, submit, getAnswer) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.f) cur.f.setInteractive(false); } });
  const laid = () => { const v = cur.f.getValue(); return { total: v.total, count: v.count, pieces: v.pieces }; };
  const showPieces = list => { cur.f.setInteractive(false); cur.f.animateSolution([{ clear: true }, { add: list.slice().sort((a, b) => b - a) }]); };
  function slotInput(entry, tpl, submit, maxLen) {
    tpl.maxLen = maxLen;
    const api = LA.inputs.slots(entry, tpl.length, submit, null, tpl), box = entry.querySelector('.slots');
    if (box) cur.wrap.append(box);
    const sol = api.solution; api.solution = t => sol(t.solution);
    return api;
  }
  const tag = (label, value) => h('div', { class: 'e1-tag' }, h('span', { class: 'e1-taglabel', text: label }), h('span', { class: 'e1-tagval', text: value }));

  /* =====================================================================================================
     1  Wie viel Geld? (P2, AB I)
     ===================================================================================================== */
  const wieviel = {
    generate(level, lp, rng) {
      const c = amt(level, lp, rng); let pieces = MO.fewest(c, purse(level, lp));
      // manchmal ein Stück in kleinere getauscht (nicht immer die kürzeste Darstellung)
      if (lp !== 'F' && rng.chance(0.4)) { const i = pieces.findIndex(d => MO.split(d) && MO.split(d).every(x => purse(level, lp).includes(x))); if (i >= 0) pieces.splice(i, 1, ...MO.split(pieces[i])); }
      pieces = pieces.sort((a, b) => b - a);
      const v = { amt: show(c, level), chain: chain(pieces, level) }, base = { key: 'wv' + c + ':' + pieces.length, data: { c, pieces, level, vars: v }, hints: [hint(1, 'wv.h1', v, {}), hint(2, 'wv.h2', v, {})], meta: { ab: 'I', competence: 'betrag' } };
      if (ZAHL(level)) return Object.assign(base, { prompt: T(EU(level) ? 'wv.p.euro' : 'wv.p.cent'), answerType: 'number', solution: EU(level) ? c / 100 : c, maxLen: 3 });
      return Object.assign(base, { prompt: T('wv.p'), answerType: 'component', solution: [[Math.floor(c / 100), c % 100]] });
    },
    check(task, ans) {
      const d = task.data, n = d.pieces.length;
      if (ZAHL(d.level)) { const a = Number(ans); return a === task.solution ? res(true) : res(false, a === n && n !== task.solution ? 'MUENZE_ANZAHL' : undefined); }
      const [e, c] = (ans || [])[0] || [], we = Math.floor(d.c / 100), wc = d.c % 100;
      if (e === we && c === wc) return res(true);
      return res(false, (e === wc && c === we) || e * 100 + c === d.c || e + c * 100 === d.c || e === d.c ? 'EURO_CENT' : e === n || c === n ? 'MUENZE_ANZAHL' : undefined);
    },
    brief: (ans, task) => (ZAHL(task.data.level) ? String(ans) : (((ans || [])[0] || []).join(' € ') + ' ct')),
    solve: task => task.solution,
    label: task => 'Betrag bestimmen: ' + show(task.data.c, task.data.level),
    praise: task => T('wv.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); money({ tray: task.data.pieces, interactive: false }); },
    input: (entry, task, submit) => slotInput(entry, [['_', '€', '_', 'ct']], submit, 2),
    resultText: resultText('wieviel')
  };

  /* =====================================================================================================
     2  Lege den Betrag (P1, AB I) – mit möglichst wenigen Stücken gibt es einen Stern
     ===================================================================================================== */
  const lege = {
    generate(level, lp, rng) {
      const c = amt(level, lp, rng), few = MO.fewest(c, purse(level, lp)), v = { amt: show(c, level), first: MO.label(few[0]), list: names(few), few: names(few) };
      return { key: 'le' + c, prompt: T('le.p', v), data: { c, few, level, lp, vars: v }, answerType: 'component', solution: c,
        hints: [hint(1, 'le.h1', v, {}), hint(2, 'le.h2', v, { show: true })], meta: { ab: 'I', competence: 'betrag' } };
    },
    check(task, ans) {
      const d = task.data;
      if (ans.total === d.c) return { ok: true, star: ans.count === d.few.length, praise: T(ans.count === d.few.length ? 'le.ok.stern' : 'le.ok', d.vars) };
      const num = EU(d.level) ? d.c / 100 : CE(d.level) ? d.c : null, e = Math.floor(d.c / 100), ct = d.c % 100;
      if (num != null && ans.count === num && num > 1) return res(false, 'MUENZE_ANZAHL');
      return res(false, !ZAHL(d.level) && (ans.total === e + ct * 100 || ans.total === e * 100 + ct * 10 || ans.total === ct * 100 + e || ans.total === e * 10 + ct) ? 'EURO_CENT' : undefined);
    },
    brief: (ans, task) => show(ans.total, 3) + ' mit ' + ans.count + ' Stücken',
    solve: task => ({ total: task.data.c, count: task.data.few.length, pieces: task.data.few }),
    label: task => 'Lege ' + show(task.data.c, task.data.level),
    praise: task => T('le.ok.stern', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); money({ purse: purse(task.data.level, task.data.lp) }); },
    input: (entry, task, submit) => doneInput(entry, submit, laid),
    applyHint(hi, task) { if ((hi.action || {}).show) showPieces(task.data.few); },
    resultText: resultText('lege')
  };

  /* =====================================================================================================
     3  Tauschen (P1, AB I): denselben Betrag anders legen, bündeln
     ===================================================================================================== */
  const same = (a, b) => a.length === b.length && a.slice().sort((x, y) => x - y).every((x, i) => x === b.slice().sort((p, q) => p - q)[i]);
  const tauschen = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || (rng.chance(0.5) ? 'anders' : 'buendeln'), ps = purse(level, lp), okSplit = d => MO.split(d) && MO.split(d).every(x => ps.includes(x));
      for (;;) {
        const c = amt(level, lp, rng, level === 1 ? 1200 : level === 2 ? 99 : 1000), few = MO.fewest(c, ps);
        let start = few.slice();
        if (kind === 'buendeln') { for (let k = 0; k < 3; k++) { const i = start.findIndex(d => okSplit(d) && start.length - 1 + MO.split(d).length <= 9); if (i >= 0) start.splice(i, 1, ...MO.split(start[i])); } if (start.length < few.length + 2) continue; }      // höchstens neun Stücke auf der Theke
        else if (!few.some(okSplit)) continue;
        start.sort((a, b) => b - a);
        const alt = kind === 'anders' ? (() => { const a = few.slice(), i = a.findIndex(okSplit); a.splice(i, 1, ...MO.split(a[i])); return a; })() : few;
        const v = { amt: show(c, level), list: names(alt), ex: names(MO.split(few.find(okSplit) || 200) || []) + ' → ' + MO.label(few.find(okSplit) || 200), n: few.length, old: start.length };
        return { key: 'ta' + kind[0] + c + ':' + start.length, kind, prompt: T('ta.p.' + kind, v), data: { c, start, few, alt, level, lp, vars: v }, answerType: 'component', solution: c,
          hints: [hint(1, 'ta.h1.' + kind, v, {}), hint(2, 'ta.h2', v, { show: true })], meta: { ab: 'I', competence: 'betrag' } };
      }
    },
    check(task, ans) {
      const d = task.data;
      if (ans.total !== d.c) return res(false);
      if (task.kind === 'anders') return same(ans.pieces, d.start) ? res(false) : { ok: true, praise: T('ta.ok.anders', d.vars) };
      if (ans.count >= d.start.length) return res(false);
      return { ok: true, star: ans.count === d.few.length, praise: ans.count === d.few.length ? T('ta.ok.stern', d.vars) : T('ta.ok.buendeln', Object.assign({}, d.vars, { n: ans.count })) };
    },
    brief: (ans, task) => show(ans.total, 3) + ' mit ' + ans.count + ' Stücken',
    solve: task => ({ total: task.data.c, count: task.data.alt.length, pieces: task.data.alt }),
    label: task => (task.kind === 'anders' ? 'Anders legen: ' : 'Bündeln: ') + show(task.data.c, task.data.level),
    praise: task => T(task.kind === 'anders' ? 'ta.ok.anders' : 'ta.ok.stern', task.data.vars),
    variant: (task, rng, lp) => tauschen.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); money({ tray: d.start, purse: purse(d.level, d.lp), exchange: task.kind === 'anders' }); },
    input: (entry, task, submit) => doneInput(entry, submit, laid),
    applyHint(hi, task) { if ((hi.action || {}).show) showPieces(task.data.alt); },
    resultText: resultText('tauschen')
  };

  /* =====================================================================================================
     4  Reicht das Geld? (P2, AB I/II)
     ===================================================================================================== */
  const reicht = {
    generate(level, lp, rng) {
      const lv = level === 5 ? 3 : level, b = basket(lv, lp, rng), u = unit(lv, lp), ps = purse(lv, lp), yes = rng.chance(0.5);
      // knapp: ein bis vier Einheiten Unterschied
      let have; do have = b.total + (yes ? rng.int(0, 4) : -rng.int(1, 4)) * (lv === 1 ? 100 : lv === 2 ? Math.max(u, 5) : 50); while (have <= 0 || !MO.fewest(have, ps));
      const v = { have: show(have, lv), list: b.list, sum: show(b.total, lv), rest: show(Math.abs(have - b.total), lv) };
      return { key: 'rc' + have + ':' + b.items.map(i => i.p).join('+'), prompt: T('rc.p', v), data: { have, total: b.total, items: b.items, pieces: MO.fewest(have, ps), level: lv, vars: v }, answerType: 'choice', solution: have >= b.total ? 'ja' : 'nein',
        choices: [{ value: 'ja', label: T('rc.ja') }, { value: 'nein', label: T('rc.nein') }], hints: [hint(1, 'rc.h1', v, {}), hint(2, 'rc.h2', v, {})], meta: { ab: 'II', competence: 'einkaufen' } };
    },
    check: (task, ans) => res(ans === task.solution),
    solve: task => task.solution,
    label: task => 'Reicht ' + show(task.data.have, task.data.level) + ' für ' + show(task.data.total, task.data.level) + '?',
    praise: task => T('rc.ok.' + task.solution, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      const left = h('div', { class: 'e1-col' }, h('div', { class: 'e1-head', text: T('rc.have') }));
      money({ tray: d.pieces, interactive: false }, left);
      cur.wrap.append(left, h('div', { class: 'e1-col' }, h('div', { class: 'e1-head', text: T('rc.list') }), h('ul', { class: 'e1-list' }, d.items.map(i => h('li', {}, h('span', { text: i.name }), h('span', { class: 'e1-price', text: show(i.p, d.level) }))))));
    },
    resultText: resultText('reicht')
  };

  /* =====================================================================================================
     5  Einkaufen (P1, AB I): Preise zusammenrechnen, passend bezahlen
     ===================================================================================================== */
  const einkaufen = {
    generate(level, lp, rng) {
      const lv = level === 5 ? 3 : level, b = basket(lv, lp, rng), few = MO.fewest(b.total, purse(lv, lp)), v = { list: b.list, sum: show(b.total, lv), pieces: names(few) };
      return { key: 'ek' + b.items.map(i => i.p).join('+'), prompt: T('ek.p', v), data: { total: b.total, items: b.items, few, level: lv, lp, vars: v }, answerType: 'component', solution: b.total,
        hints: [hint(1, 'ek.h1', v, {}), hint(2, 'ek.h2', v, { show: true })], meta: { ab: 'I', competence: 'einkaufen' } };
    },
    check(task, ans) { const d = task.data; return ans.total === d.total ? res(true) : res(false, !ZAHL(d.level) && ans.total !== d.total && Math.floor(ans.total / 100) + (ans.total % 100) * 100 === d.total ? 'EURO_CENT' : undefined); },
    brief: ans => show(ans.total, 3) + ' gelegt',
    solve: task => ({ total: task.data.total, count: task.data.few.length, pieces: task.data.few }),
    label: task => 'Einkauf für ' + show(task.data.total, task.data.level),
    praise: task => T('ek.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      if (KL(d.level)) cur.wrap.append(h('div', { class: 'e1-goods' }, d.items.map(i => h('div', { class: 'e1-good' }, LA.symbol(i.sym, i.cap.replace(/^\S+ /, '')) || h('span', { class: 'e1-goodname', text: i.cap }), h('span', { class: 'e1-price', text: show(i.p, d.level) })))));
      else cur.wrap.append(h('ul', { class: 'e1-list e1-row' }, d.items.map(i => h('li', {}, h('span', { text: i.name }), h('span', { class: 'e1-price', text: show(i.p, d.level) })))));
      money({ purse: purse(d.level, d.lp) });
    },
    input: (entry, task, submit) => doneInput(entry, submit, laid),
    applyHint(hi, task) { if ((hi.action || {}).show) showPieces(task.data.few); },
    resultText: resultText('einkaufen')
  };

  /* =====================================================================================================
     6  Rückgeld (P1/P4, AB II): ergänzend herausgeben
     ===================================================================================================== */
  const rueckgeld = {
    generate(level, lp, rng) {
      const lv = level === 5 ? 3 : level, it = rng.pick(ITEMS), ps = purse(lv, lp);
      let p, paid;
      for (;;) { p = price(lv, lp, rng); const cand = (lv === 1 ? [500, 1000, 2000] : lv === 2 ? [50, 100] : [500, 1000, 2000, 5000]).filter(x => x > p); if (!cand.length) continue; paid = rng.chance(0.7) ? cand[0] : rng.pick(cand); if (MO.fewest(paid - p, lv === 2 ? ps : ps)) break; }
      const change = paid - p, up = MO.fewest(change, ps).reverse();      // ergänzend: kleine Stücke zuerst
      const v = { item: it[1], price: show(p, lv), paid: show(paid, lv), change: show(change, lv), chain: show(p, lv) + ' … ' + chain(up, lv, p) };
      return { key: 'rg' + p + ':' + paid, prompt: T('rg.p', v), data: { p, paid, change, up, level: lv, lp, vars: v }, answerType: 'component', solution: change,
        hints: [hint(1, 'rg.h1', v, {}), hint(2, 'rg.h2', v, { show: true })], meta: { ab: 'II', competence: 'einkaufen' } };
    },
    check(task, ans) { const d = task.data; return ans.total === d.change ? res(true) : res(false, ans.total === d.p + d.paid || ans.total === d.paid ? 'RUECKGELD_SUMME' : undefined); },
    brief: ans => show(ans.total, 3) + ' Rückgeld',
    solve: task => ({ total: task.data.change, count: task.data.up.length, pieces: task.data.up }),
    label: task => 'Rückgeld: ' + show(task.data.paid, task.data.level) + ' − ' + show(task.data.p, task.data.level),
    praise: task => T('rg.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.back = tag(T('rg.zurueck'), '?');
      cur.wrap.append(h('div', { class: 'e1-table' }, tag(T('rg.hat'), show(d.paid, d.level)), tag(T('rg.kauft'), show(d.p, d.level)), cur.back));
      money({ purse: purse(d.level, d.lp) });
    },
    input: (entry, task, submit) => doneInput(entry, submit, laid),
    /** ergänzend vorspielen: kleine Stücke zuerst */
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.f.setInteractive(false); cur.f.animateSolution([{ clear: true }, { add: task.data.up, ms: 420 }]); } },
    afterOk(task) { cur.back.querySelector('.e1-tagval').textContent = show(task.data.change, task.data.level); },
    resultText: resultText('rueckgeld')
  };

  /* =====================================================================================================
     7  Komma-Werkstatt (P4, AB I): 3 € 45 ct ↔ 3,45 € ↔ 345 ct; Falle 3,5 € = 3,50 €
     ===================================================================================================== */
  const KO = ['ct', 'euroct', 'falle', 'komma'];
  const komma = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(KO), meta = { ab: 'I', competence: 'komma' }, e = rng.int(1, lp === 'F' ? 9 : 49);
      // Beträge mit „schwierigen“ Cent: einstellig (3,05 €) oder glatte Zehner (3,50 €)
      const c = kind === 'falle' ? 10 * rng.int(1, 9) : rng.chance(0.5) ? rng.int(1, 9) : rng.chance(0.5) || kind === 'komma' ? 10 * rng.int(1, 9) : rng.int(11, 99), total = e * 100 + c;
      const v = { amt: MO.fmt(total), e, c, total, short: e + ',' + c / 10 + ' €' };
      const base = { kind, data: { e, c, total, vars: v }, meta, hints: [hint(1, 'ko.' + kind + '.h1', v, {}), hint(2, 'ko.' + kind + '.h2', v, {})] };
      if (kind === 'ct') return Object.assign(base, { key: 'koc' + total, prompt: T('ko.ct.p', v), answerType: 'number', solution: total, maxLen: 4 });
      if (kind === 'euroct') return Object.assign(base, { key: 'koe' + total, prompt: T('ko.euroct.p', v), answerType: 'component', solution: [[e, c]] });
      // Auswahl: richtig geschrieben, Null an falscher Stelle, Komma verrutscht
      const opts = kind === 'falle' ? [['a', MO.fmt(total)], ['b', MO.fmt(e * 100 + c / 10)], ['c', MO.fmt(e * 10 + c / 10)]] : [['a', MO.fmt(total)], ['b', MO.fmt(c < 10 ? e * 100 + c * 10 : e * 100 + c / 10)], ['c', MO.fmt(e * 1000 + c)]];
      const seen = new Set(), list = opts.filter(o => !seen.has(o[1]) && seen.add(o[1]));
      if (list.length < 3) return komma.generate(level, lp, rng, kind);
      return Object.assign(base, { key: 'ko' + kind[0] + total + ':' + rng.int(0, 5), prompt: T('ko.' + kind + '.p', v), answerType: 'choice', solution: 'a', choices: rng.shuffle(list).map(o => ({ value: o[0], label: o[1] })) });
    },
    check(task, ans) {
      const d = task.data, k = task.kind;
      if (k === 'ct') { const a = Number(ans); return a === d.total ? res(true) : res(false, a === d.e * 100 + d.c * 10 || a === d.e * 100 + d.c / 10 || a === d.e * 10 + d.c ? 'KOMMA_NULL' : a === d.e || a === d.c || a === d.e + d.c ? 'EURO_CENT' : undefined); }
      if (k === 'euroct') { const [e, c] = (ans || [])[0] || []; return e === d.e && c === d.c ? res(true) : res(false, e === d.e && (c === d.c * 10 || c * 10 === d.c) ? 'KOMMA_NULL' : e === d.c && c === d.e ? 'EURO_CENT' : undefined); }
      return ans === 'a' ? res(true) : res(false, ans === 'b' ? 'KOMMA_NULL' : 'EURO_CENT');
    },
    brief: (ans, task) => (task.kind === 'euroct' ? ((ans || [])[0] || []).join(' € ') + ' ct' : task.kind === 'ct' ? ans + ' ct' : (task.choices.find(c => c.value === ans) || {}).label || String(ans)),
    solve: task => task.solution,
    label: task => ({ ct: 'In Cent: ', euroct: 'In Euro und Cent: ', falle: 'Gleicher Betrag wie ' + task.data.vars.short + ': ', komma: 'Mit Komma: ' }[task.kind]) + MO.fmt(task.data.total),
    praise: task => T('ko.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => komma.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { const d = task.data, k = task.kind; mount(stage, ctx); cur.wrap.append(h('div', { class: 'e1-term', text: k === 'falle' ? d.vars.short : k === 'komma' ? d.e + ' € ' + d.c + ' ct' : MO.fmt(d.total) })); if (k !== 'falle' && k !== 'komma') money({ tray: MO.fewest(d.total), interactive: false }); },
    input: (entry, task, submit) => slotInput(entry, [['_', '€', '_', 'ct']], submit, 2),
    resultText: resultText('komma')
  };

  /* =====================================================================================================
     11  Euro oder Cent? (W-E1, Stufe 0): 10-ct- und 1-€-Münze sind beide goldfarben – auf die Schrift achten (K1-44)
     ===================================================================================================== */
  const MU = { 7: [20, 50], 8: [1, 2, 5] };      // weitere Cent-Münzen der Stufe
  const muenze = {
    generate(level, lp, rng) {
      // halb Euro, halb Cent; jeweils zur Hälfte die goldfarbene Münze 1 € bzw. 10 ct
      const euro = rng.chance(0.5), d = rng.chance(0.5) ? (euro ? 100 : 10) : rng.pick(euro ? [200] : MU[level] || MU[7]);
      const v = { lab: MO.label(d), name: euro ? d / 100 + ' Euro' : d + ' Cent' };
      return { key: 'mu' + d, prompt: T('mu.p'), data: { d, level, vars: v }, answerType: 'choice', solution: euro ? 'euro' : 'cent',
        choices: [{ value: 'euro', label: T('mu.euro') }, { value: 'cent', label: T('mu.cent') }],
        hints: [hint(1, 'mu.h1', v, {}), hint(2, 'mu.h2', v, {})], meta: { ab: 'I', competence: 'betrag' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, 'EURO_CENT')),
    solve: task => task.solution,
    label: task => 'Euro oder Cent: ' + task.data.vars.lab,
    praise: task => T('mu.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'e1-coinbig' }, MO.piece(task.data.d, 'span', { role: 'img', 'aria-label': T('mu.coin') }))); },
    resultText: resultText('muenze')
  };

  /* =====================================================================================================
     8  Kaufladen (zu zweit): ein Kind ist Kunde, eines an der Kasse, die App prüft
     ===================================================================================================== */
  function kaufladen(box, ctx) {
    box.classList.add('e1-shop');
    const lp = (ctx && ctx.lp) || 'S', ps = purse(3, 'F'), rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), item = h('div', { class: 'e1-term' }), go = h('button', { type: 'button', class: 'btn btn-primary e1-go' }), host = h('div', { class: 'e1-shophost' });
    box.append(h('div', { class: 'e1-shoptop' }, item, say, go), host);
    let f = null, st;
    const pub = () => { LA.app.shop = Object.assign({ laid: f ? f.getValue().total : 0 }, st); };
    const table = () => { if (f) f.destroy(); host.replaceChildren(); f = new MO(host, { purse: ps }); f.on('change', pub); };
    const begin = customer => {
      const it = rng.pick(ITEMS), p = 10 * rng.int(lp === 'F' ? 5 : 12, lp === 'F' ? 90 : 190);
      st = { phase: 'pay', customer, name: it[1], p, paid: 0 };
      item.textContent = it[1] + ': ' + MO.fmt(p); say.textContent = T('kl.kunde', { p: customer }); go.textContent = T('kl.pay'); table(); pub();
    };
    go.onclick = () => {
      const total = f.getValue().total, v = { item: st.name, price: MO.fmt(st.p), paid: MO.fmt(st.paid), change: MO.fmt(st.paid - st.p), p: 3 - st.customer };
      if (st.phase === 'done') return begin(3 - st.customer);
      if (st.phase === 'pay') {
        if (total < st.p) { say.textContent = T('kl.less', v); return; }
        st.paid = total;
        if (total === st.p) { st.phase = 'done'; say.textContent = T('kl.exact', v); go.textContent = T('kl.next'); f.setInteractive(false); LA.feedback.tone(); pub(); return; }
        st.phase = 'change'; say.textContent = T('kl.kasse', { p: 3 - st.customer, paid: MO.fmt(total) }); go.textContent = T('kl.give'); table(); pub(); return;
      }
      if (total !== st.paid - st.p) { say.textContent = T('kl.wrong', v); return; }
      st.phase = 'done'; say.textContent = T('kl.right', v); go.textContent = T('kl.next'); f.setInteractive(false); LA.feedback.tone(); pub();
    };
    if (ctx.onLeave) ctx.onLeave(() => f && f.destroy());
    begin(1);
  }

  /* =====================================================================================================
     9  Preise schätzen (P2, AB II): Stützpunktwissen, Bereichswertung
     ===================================================================================================== */
  /** Ware, ungefährer Preis in Cent – die Auswahl nennt drei Größenordnungen */
  const GOODS = [['ein Brötchen', 40], ['eine Kugel Eis', 150], ['ein Bleistift', 50], ['ein Liter Milch', 120], ['ein Kinderbuch', 900], ['eine Kinokarte', 800], ['ein Fahrrad', 30000], ['ein Fußball', 2000], ['ein Paar Schuhe', 5000], ['eine Tafel Schokolade', 130], ['ein Radiergummi', 60], ['ein Schulranzen', 9000]];
  const rough = c => (c >= 100 ? Math.round(c / 100) + ' €' : c + ' ct');
  const schaetzen = {
    generate(level, lp, rng) {
      const [name, c] = rng.pick(GOODS), opts = [['a', c], ['b', c * 10], ['c', c >= 500 ? Math.round(c / 10) : c * 100]], v = { item: name[0].toUpperCase() + name.slice(1), amt: rough(c) };
      const sorted = rng.chance(0.5) ? opts.slice().sort((x, y) => x[1] - y[1]) : opts.slice().sort((x, y) => y[1] - x[1]);
      return { key: 'sc' + name + sorted[0][0], prompt: T('sc.p', { item: name }), data: { name, c, vars: v }, answerType: 'choice', solution: 'a',
        choices: sorted.map(o => ({ value: o[0], label: rough(o[1]) })), hints: [hint(1, 'sc.h1', v, {}), hint(2, 'sc.h2', v, {})], meta: { ab: 'II', competence: 'schaetzen' } };
    },
    check: (task, ans) => res(ans === 'a'),
    solve: task => task.solution,
    label: task => 'Preis schätzen: ' + task.data.name,
    praise: task => T('sc.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'e1-term', text: task.data.vars.item })); },
    resultText: resultText('schaetzen')
  };

  /* =====================================================================================================
     10  Geld-Forscher (Fuchs, AB III)
     ===================================================================================================== */
  const FO = ['wege', 'finde', 'wenig', 'warum', 'alle'];
  const PAIRS = [[50, 10, 20], [60, 10, 20], [70, 10, 20], [20, 5, 10], [30, 5, 10], [100, 20, 50], [200, 50, 100], [40, 10, 20], [25, 5, 10], [12, 2, 5], [20, 2, 5]];      // Betrag, zwei Münzwerte
  const wayName = (w, ds) => w.map((k, i) => (k ? k + ' × ' + MO.label(ds[i]) : null)).filter(Boolean).join(' + ');
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'wenig') {
        const c = rng.int(21, 99), few = MO.fewest(c, [1, 2, 5, 10, 20, 50]), v = { amt: c + ' ct', n: few.length, list: names(few) };
        return { key: 'wenig' + c, kind, prompt: T('fo.wenig.p', v), data: { c, vars: v }, answerType: 'number', solution: few.length, maxLen: 2, hints: [hint(1, 'fo.wenig.h1', v, {}), hint(2, 'fo.wenig.h2', v, {})], meta };
      }
      let c, a, b, ways;
      do { [c, a, b] = rng.pick(PAIRS); ways = MO.allWays(c, [a, b]); } while (ways.length < 2 || ways.length > 5);
      const coin = d => (d < 100 ? d + '-ct' : d / 100 + '-€'), ds = [a, b], v = { amt: MO.short(c), a: coin(a), b: coin(b),      /* „5-ct- und 10-ct-Münzen“ */ n: ways.length, list: ways.map(w => wayName(w, ds)).join(' · ') };
      if (kind === 'wege') return { key: 'wege' + c + ':' + a, kind, prompt: T('fo.wege.p', v), data: { c, ds, ways, vars: v }, answerType: 'number', solution: ways.length, maxLen: 2, hints: [hint(1, 'fo.wege.h1', v, {}), hint(2, 'fo.wege.h2', v, {})], meta };
      if (kind === 'warum') {
        const order = rng.shuffle(['a', 'b', 'c']);
        return { key: 'warum' + c + ':' + a + order.join(''), kind, prompt: T('fo.warum.p', v), data: { c, ds, ways, vars: v }, answerType: 'choice', solution: 'a',
          choices: order.map(o => ({ value: o, label: T('fo.warum.' + o, v) })), hints: [hint(1, 'fo.warum.h1', v, {}), hint(2, 'fo.warum.h2', v, {})], meta };
      }
      if (kind === 'alle') return { key: 'alle' + c + ':' + a, kind, prompt: T('fo.alle.p', v), data: { c, ds, ways, vars: v }, answerType: 'component', solution: ways.map(w => w.join(':')).sort(),
        hints: [hint(1, 'fo.alle.h1', v, {}), hint(2, 'fo.alle.h2', v, { show: true })], meta };
      // finde: Karten mit Anzahlen; zwei bis vier ergeben genau den Betrag
      const good = rng.shuffle(ways).slice(0, Math.min(ways.length, rng.int(2, 4))), cards = good.slice(), has = w => cards.some(z => z[0] === w[0] && z[1] === w[1]);
      for (let i = 0; cards.length < 6 && i < 300; i++) { const w = [rng.int(0, Math.floor(c / a) + 1), rng.int(0, Math.floor(c / b) + 1)]; if (w[0] * a + w[1] * b !== c && w[0] + w[1] > 0 && Math.abs(w[0] * a + w[1] * b - c) <= 2 * b && !has(w)) cards.push(w); }
      const order = rng.shuffle(cards), sol = order.map((w, i) => (w[0] * a + w[1] * b === c ? i : -1)).filter(i => i >= 0), v2 = Object.assign({}, v, { list: sol.map(i => wayName(order[i], ds)).join(' · ') });
      return { key: 'finde' + c + ':' + order.map(w => w.join('.')).join('-'), kind, prompt: T('fo.finde.p', v2), data: { c, ds, cards: order, vars: v2 }, answerType: 'component', solution: sol,
        hints: [hint(1, 'fo.finde.h1', v2, {}), hint(2, 'fo.finde.h2', v2, { show: true })], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'warum') return res(ans === 'a');
      if (k === 'wege' || k === 'wenig') return res(Number(ans) === task.solution);
      const a = (ans || []).slice().sort((x, y) => (x < y ? -1 : x > y ? 1 : 0)), s = task.solution.slice().sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
      return res(a.length === s.length && a.every((x, i) => x === s[i]));
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? (task.kind === 'finde' ? ans.map(i => wayName(task.data.cards[i], task.data.ds)) : ans.map(w => wayName(w.split(':').map(Number), task.data.ds))).join(' · ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { wege: 'Anzahl der Möglichkeiten für ' + d.vars.amt, finde: 'Finde alle Karten mit ' + d.vars.amt, wenig: 'Wenigste Stücke für ' + d.vars.amt, warum: 'Begründe: sicher alle Möglichkeiten finden', alle: 'Finde alle Möglichkeiten für ' + d.vars.amt }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    /** Merken prüfen (Form „alle“): null (gemerkt) oder Hinweistext */
    keep(task, kept, pieces) {
      const d = task.data, t = sum(pieces);
      if (t !== d.c) return T('fo.alle.not', { t: MO.short(t), amt: d.vars.amt });
      const key = d.ds.map(x => pieces.filter(p => p === x).length).join(':');
      if (kept.includes(key)) return T('fo.alle.dup');
      kept.push(key); return null;
    },
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'finde') {
        cur.sel = [];
        const btns = d.cards.map((w, i) => h('button', { type: 'button', class: 'btn e1-card', 'aria-pressed': 'false', text: wayName(w, d.ds), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }));
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(h('div', { class: 'e1-cards', role: 'group' }, btns));
      } else if (k === 'alle') {
        cur.kept = [];
        const list = h('div', { class: 'e1-kept', hidden: true }), note = h('p', { class: 'e1-note', 'aria-live': 'polite' });
        money({ purse: d.ds, max: 30 });
        cur.showKept = () => { list.replaceChildren(h('span', { text: T('fo.alle.kept') }), ...cur.kept.map(key => h('span', { class: 'e1-chip', text: wayName(key.split(':').map(Number), d.ds) }))); list.hidden = !cur.kept.length; LA.app.kept = cur.kept.slice(); };
        cur.keepBtn = h('button', { type: 'button', class: 'btn btn-primary e1-keep', text: T('fo.alle.keep'), onclick: () => { if (cur.locked) return; const msg = forscher.keep(task, cur.kept, cur.f.getValue().pieces); note.textContent = msg || ''; if (!msg) { cur.f.clear(); cur.showKept(); } } });
        cur.wrap.append(cur.keepBtn, list, note);
      } else { cur.wrap.append(h('div', { class: 'e1-term', text: d.vars.amt })); if (d.ds) cur.wrap.append(h('div', { class: 'e1-coins' }, d.ds.map(x => MO.piece(x, 'span', { role: 'img', 'aria-label': MO.label(x) })))); }
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => (task.kind === 'alle' ? cur.kept.slice() : cur.sel.slice()), { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.f) cur.f.setInteractive(false); if (cur.keepBtn) cur.keepBtn.hidden = true; } }),
    applyHint(hi, task) {
      if (!(hi.action || {}).show) return;
      cur.locked = true;
      if (task.kind === 'finde') { cur.sel = task.solution.slice(); cur.draw(); }
      if (task.kind === 'alle') { cur.kept = task.solution.slice(); cur.showKept(); cur.f.setInteractive(false); cur.keepBtn.hidden = true; }
    },
    resultText: resultText('forscher')
  };

  /** Stufe 0 liest vor: Euro und Cent als Wörter (nicht „ct“) */
  for (const mode of [wieviel, lege, einkaufen, muenze]) {
    const gen = mode.generate, chk = mode.check;
    mode.generate = function (level, lp, rng, ...more) {
      const t = gen.call(this, level, lp, rng, ...more);
      if (KL(level)) { t.spoken = spk(t.prompt); for (const x of t.hints) x.spoken = spk(x.text); }
      return t;
    };
    mode.check = function (task, ans) {
      const r = chk.call(this, task, ans);
      if (r.ok && KL(task.data.level)) r.praiseSpoken = spk(r.praise || mode.praise(task));
      return r;
    };
  }

  LA.app = { modes: { wieviel, lege, tauschen, reicht, einkaufen, rueckgeld, komma, kaufladen: { free: kaufladen }, schaetzen, forscher, muenze }, show, purse, unit, amt, basket, GOODS, PAIRS, ITEMS0, spk };
})(typeof globalThis !== 'undefined' ? globalThis : this);
