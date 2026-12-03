/* E3 Kalender – App-Karte E3 in LERNAPPS.md.
   Übungsformen: ordnen · gestern · monate · datum · tage · geburtstage (frei, nur lokal) · raetsel (zu zweit) · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, C = LA.Calendar;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const DAYS = C.DAYS, MONTHS = C.MONTHS, mod = (n, m) => ((n % m) + m) % m;
  const fmt = dt => dt.d + '. ' + MONTHS[dt.m - 1];
  const YEARS = range(2020, 2035);

  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'e3-mat' }), zone = h('div', { class: 'e3-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); zone.remove(); });
    return cur;
  }
  const sheet = opts => { const c = new C(cur.wrap, opts); cur.parts.push(c); return c; };
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.cal) cur.cal.setInteractive(false); if (onLock) onLock(); } });
  /** Karten der Reihe nach antippen (wie Zahlen ordnen) */
  function orderCards(items) {
    cur.seq = [];
    const pool = h('div', { class: 'e3-pool', role: 'group', 'aria-label': 'Karten' }), row = h('div', { class: 'e3-row', role: 'group', 'aria-label': 'Deine Reihenfolge' }), back = h('button', { type: 'button', class: 'btn e3-back', text: T('back'), onclick: () => { if (cur.locked || !cur.seq.length) return; cur.seq.pop(); cur.draw(); } });
    cur.draw = () => {
      pool.replaceChildren(...items.map(x => h('button', { type: 'button', class: 'btn e3-card', text: x, disabled: !!cur.locked || cur.seq.includes(x), onclick: () => { cur.seq.push(x); cur.draw(); } })));
      row.replaceChildren(...items.map((_, i) => h('span', { class: 'e3-place' + (cur.seq[i] != null ? ' is-set' : ''), text: cur.seq[i] != null ? cur.seq[i] : '' })));
      back.disabled = !!cur.locked || !cur.seq.length; LA.app.seq = cur.seq.slice();
    };
    cur.wrap.append(pool, row, back); cur.draw();
  }

  /* 1  Wochentage ordnen (P1, AB I) */
  const ordnen = {
    generate(level, lp, rng) {
      const n = lp === 'F' ? 4 : lp === 'S' ? rng.int(5, 7) : 7, start = lp === 'F' ? rng.int(0, 3) : rng.int(0, 6), sol = range(0, n - 1).map(i => DAYS[mod(start + i, 7)]);
      let cards; do cards = rng.shuffle(sol); while (cards.every((x, i) => x === sol[i]));
      const v = { start: sol[0], next: sol[1], list: sol.join(', ') };
      return { key: 'or' + start + ':' + n + cards.map(x => x[0] + x[1]).join(''), prompt: T('or.p', v), data: { cards, start, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'or.h1', v, {}), hint(2, 'or.h2', v, { show: true })], meta: { ab: 'I', competence: 'woche' } };
    },
    check(task, ans) { const s = task.solution; if (ans.length === s.length && ans.every((x, i) => x === s[i])) return res(true); const idx = ans.map(x => DAYS.indexOf(x)); return res(false, ans.length === s.length && ans[0] === s[0] && idx.every((x, i) => i === 0 || mod(idx[i - 1] - x, 7) === 1) ? 'TAG_RICHTUNG' : undefined); },
    brief: ans => (ans.length ? ans.join(', ') : 'nichts geordnet'),
    solve: task => task.solution.slice(),
    label: task => 'Wochentage ordnen ab ' + task.solution[0] + ' (' + task.solution.length + ' Karten)',
    praise: task => T('or.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); orderCards(task.data.cards); },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.seq.slice(), () => cur.draw()),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.seq = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('ordnen')
  };

  /* 2  Gestern, heute, morgen, übermorgen (P4, AB I) */
  const gestern = {
    generate(level, lp, rng) {
      const today = rng.int(0, 6), rel = rng.pick(lp === 'F' ? [-1, 1] : lp === 'S' ? [-1, 1, 2] : [-2, -1, 1, 2]), sol = mod(today + rel, 7), wrong = mod(today - rel, 7);
      const opts = [...new Set([sol, wrong, mod(sol + 1, 7), mod(sol - 1, 7)])].filter(x => x !== today).slice(0, 4);
      const order = rng.shuffle(opts), v = { heute: DAYS[today], rel: T('rel.' + rel), tag: DAYS[sol] };
      return { key: 'ge' + today + ':' + rel, prompt: T(rel < 0 ? 'ge.p.war' : 'ge.p', v), data: { today, rel, sol, wrong, vars: v }, answerType: 'choice', solution: DAYS[sol], choices: order.map(x => ({ value: DAYS[x], label: DAYS[x] })), hints: [hint(1, rel > 0 ? 'ge.h1.vor' : 'ge.h1.zurueck', v, {}), hint(2, 'ge.h2', v, {})], meta: { ab: 'I', competence: 'woche' } };
    },
    check(task, ans) { const d = task.data; if (ans === task.solution) return res(true); const a = DAYS.indexOf(ans); return res(false, a === d.wrong ? 'TAG_RICHTUNG' : Math.min(mod(a - d.sol, 7), mod(d.sol - a, 7)) === 1 ? 'TAG_EINS_DANEBEN' : undefined); },
    solve: task => task.solution,
    label: task => 'Heute ' + DAYS[task.data.today] + ': ' + task.data.vars.rel,
    praise: task => T('ge.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.wrap.append(h('div', { class: 'e3-week', role: 'img', 'aria-label': 'Wochenstreifen, heute ist ' + DAYS[d.today] }, DAYS.map((x, i) => h('span', { class: 'e3-wd' + (i === d.today ? ' is-today' : ''), text: C.SHORT[i] })))); },
    resultText: resultText('gestern')
  };

  /* 3  Monate im Jahreskreis (P2, AB I) */
  const monate = {
    generate(level, lp, rng) {
      const kind = rng.pick(level === 1 ? (lp === 'F' ? ['nach', 'nach', 'zeit'] : ['nach', 'vor', 'zeit']) : ['nach', 'vor', 'nummer', 'zeit']), m = rng.int(1, 12), meta = { ab: 'I', competence: 'jahr' };
      if (kind === 'nach' || kind === 'vor') { const sol = mod(m - 1 + (kind === 'nach' ? 1 : -1), 12) + 1, v = { monat: MONTHS[m - 1], sol: MONTHS[sol - 1] }; return { key: 'mo' + kind + m, prompt: T('mo.p.' + kind, v), data: { kind, m, wrong: mod(m - 1 + (kind === 'nach' ? -1 : 1), 12) + 1, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'mo.h1', v, {}), hint(2, 'mo.h2.' + kind, v, { show: true })], meta }; }
      if (kind === 'nummer') { const v = { monat: MONTHS[m - 1], sol: m }; return { key: 'monummer' + m, prompt: T('mo.p.nummer', v), data: { kind, m, vars: v }, answerType: 'number', solution: m, maxLen: 2, hints: [hint(1, 'mo.h1', v, {}), hint(2, 'mo.h2.nummer', v, {})], meta }; }
      const s = C.season(m), v = { monat: MONTHS[m - 1], sol: T('season.' + s) };
      return { key: 'mozeit' + m, prompt: T('mo.p.zeit', v), data: { kind, m, vars: v }, answerType: 'choice', solution: s, choices: ['fruehling', 'sommer', 'herbst', 'winter'].map(x => ({ value: x, label: T('season.' + x) })), hints: [hint(1, 'mo.h1.zeit', v, {}), hint(2, 'mo.h2.zeit', v, {})], meta };
    },
    check(task, ans) { const d = task.data; if (d.kind === 'zeit') return res(ans === task.solution); const a = Number(ans); if (a === task.solution) return res(true); return res(false, d.kind !== 'nummer' && a === d.wrong ? 'TAG_RICHTUNG' : d.kind === 'nummer' && Math.abs(a - d.m) === 1 ? 'TAG_EINS_DANEBEN' : undefined); },
    brief: (ans, task) => (task.data.kind === 'zeit' ? T('season.' + ans) : task.data.kind === 'nummer' ? String(ans) : ans ? MONTHS[ans - 1] : 'nichts gewählt'),
    solve: task => task.solution,
    label: task => ({ nach: 'Monat nach ', vor: 'Monat vor ', nummer: 'Nummer des Monats ', zeit: 'Jahreszeit von ' }[task.data.kind]) + MONTHS[task.data.m - 1],
    praise: task => T('mo.ok.' + task.data.kind, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, pick = d.kind === 'nach' || d.kind === 'vor';
      mount(stage, ctx); cur.pickM = null;
      const circ = C.circle({ mark: d.m, pick: pick ? m => { if (cur.locked) return; cur.pickM = cur.pickM === m ? null : m; circ.update({ sel: cur.pickM }); LA.app.month = cur.pickM; } : null });
      cur.circ = circ; cur.wrap.append(circ); LA.app.month = null;
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.pickM),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.locked = true; cur.pickM = task.solution; cur.circ.update({ sel: task.solution }); } },
    resultText: resultText('monate')
  };

  /* 4  Datum lesen und finden (P2, AB I): Monatsblatt eines echten Jahres */
  const datum = {
    generate(level, lp, rng) {
      const y = rng.pick(YEARS), m = rng.int(1, 12), d = rng.int(1, C.daysIn(y, m)), dt = { y, m, d }, kind = rng.pick(lp === 'F' ? ['finden', 'finden', 'wochentag'] : ['lesen', 'finden', 'wochentag']), wd = C.weekday(dt);
      const v = { datum: fmt(dt), d, m, monat: MONTHS[m - 1], tag: DAYS[wd] }, meta = { ab: 'I', competence: 'datum' }, key = 'da' + kind + y + '-' + m + '-' + d;
      if (kind === 'lesen') return { key, prompt: T('da.p.lesen'), data: { kind, dt, vars: v }, answerType: 'component', solution: [d, m], hints: [hint(1, 'da.h1.lesen', v, {}), hint(2, 'da.h2.lesen', v, {})], meta };
      if (kind === 'finden') return { key, prompt: T('da.p.finden', v), data: { kind, dt, vars: v }, answerType: 'component', solution: d, hints: [hint(1, 'da.h1.finden', v, {}), hint(2, 'da.h2.finden', v, { show: true })], meta };
      const opts = rng.shuffle([...new Set([wd, mod(wd + 1, 7), mod(wd - 1, 7), mod(wd + rng.int(2, 5), 7)])]);
      return { key, prompt: T('da.p.wochentag', v), data: { kind, dt, vars: v }, answerType: 'choice', solution: DAYS[wd], choices: opts.map(x => ({ value: DAYS[x], label: DAYS[x] })), hints: [hint(1, 'da.h1.wochentag', v, {}), hint(2, 'da.h2.wochentag', v, { show: true })], meta };
    },
    check(task, ans) {
      const d = task.data, dt = d.dt;
      if (d.kind === 'lesen') { const a = ans.map(x => (x === '' || x == null ? null : Number(x))); return a[0] === dt.d && a[1] === dt.m ? res(true) : res(false, a[0] === dt.m && a[1] === dt.d && dt.d !== dt.m ? 'DATUM_VERTAUSCHT' : undefined); }
      if (d.kind === 'finden') return ans === dt.d ? res(true) : res(false, ans != null && Math.abs(ans - dt.d) === 1 ? 'TAG_EINS_DANEBEN' : undefined);
      if (ans === task.solution) return res(true); const a = DAYS.indexOf(ans), wd = C.weekday(dt); return res(false, Math.min(mod(a - wd, 7), mod(wd - a, 7)) === 1 ? 'TAG_EINS_DANEBEN' : undefined);
    },
    brief: (ans, task) => (task.data.kind === 'lesen' ? (ans[0] || '–') + '.' + (ans[1] || '–') + '.' : task.data.kind === 'finden' ? (ans == null ? 'nichts angetippt' : ans + '. angetippt') : String(ans)),
    solve: task => (Array.isArray(task.solution) ? task.solution.slice() : task.solution),
    label: task => ({ lesen: 'Datum lesen: ', finden: 'Datum finden: ', wochentag: 'Wochentag bestimmen: ' }[task.data.kind]) + C.fmt(task.data.dt),
    praise: task => T('da.ok.' + task.data.kind, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, dt = d.dt;
      mount(stage, ctx);
      cur.cal = sheet({ y: dt.y, m: dt.m, marks: d.kind === 'lesen' ? [dt] : [], pick: d.kind === 'finden' });
      if (d.kind === 'lesen') { cur.wrap.classList.add('e3-two'); cur.targets = [h('span', { class: 'e3-slot' }), h('span', { class: 'e3-slot' })]; cur.wrap.append(h('div', { class: 'e3-date' }, cur.targets[0], h('span', { class: 'e3-dot', text: '.' }), cur.targets[1], h('span', { class: 'e3-dot', text: '.' }))); }
    },
    input(entry, task, submit) {
      const d = task.data;
      if (d.kind === 'finden') return doneInput(entry, submit, () => { const s = cur.cal.getValue().sel; return s ? s.d : null; });
      const tpl = [['_'], ['_']]; tpl.maxLen = 2;
      const api = LA.inputs.slots(entry, 2, rows => submit(rows.map(r => r[0])), null, tpl), box = entry.querySelector('.slots'), slots = [...box.querySelectorAll('.slot')];
      slots.forEach((s, i) => { s.setAttribute('aria-label', T(i ? 'da.month' : 'da.day')); cur.targets[i].replaceChildren(s); }); box.hidden = true;
      const sol = api.solution; api.solution = t => sol([t.solution]); api.mark = k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); };
      return api;
    },
    applyHint(hi, task) { const d = task.data; if ((hi.action || {}).show) { if (d.kind === 'finden') { cur.locked = true; cur.cal.setInteractive(false); cur.cal.setState({ sel: d.dt }); } else cur.cal.highlight([d.dt.d]); } },
    resultText: resultText('datum')
  };

  /* 5  Wie viele Tage bis …? (P4, AB II) */
  const tage = {
    generate(level, lp, rng) {
      const y = rng.pick(YEARS), kind = rng.pick(lp === 'F' ? ['im', 'im', 'wochen'] : ['im', 'ueber', 'wochen']), meta = { ab: 'II', competence: 'datum' };
      for (;;) {
        const m = rng.int(1, 11), n = C.daysIn(y, m);
        if (kind === 'wochen') { const w = rng.int(1, 2), d = rng.int(1, n - 7 * w), from = { y, m, d }, to = C.add(from, 7 * w), v = { von: fmt(from), bis: fmt(to), w, tage: 7 * w }; return { key: 'taw' + y + '-' + m + '-' + d + ':' + w, prompt: T('ta.p.wochen', v), data: { kind, from, to, w, vars: v }, answerType: 'component', solution: to.d, hints: [hint(1, 'ta.h1.wochen', v, {}), hint(2, 'ta.h2.wochen', v, { show: true })], meta }; }
        const d = kind === 'im' ? rng.int(1, n - 4) : rng.int(n - 9, n - 1), from = { y, m, d }, s = kind === 'im' ? rng.int(3, Math.min(lp === 'F' ? 10 : 20, n - d)) : rng.int(n - d + 2, n - d + 12), to = C.add(from, s);
        if (kind === 'im' ? to.m !== m : to.m !== m + 1) continue;
        const v = { von: fmt(from), bis: fmt(to), s, monat: MONTHS[m - 1], n };
        return { key: 'ta' + y + '-' + m + '-' + d + ':' + s, prompt: T('ta.p', v), data: { kind, from, to, vars: v }, answerType: 'number', solution: s, maxLen: 2, hints: [hint(1, kind === 'im' ? 'ta.h1' : 'ta.h1.monat', v, { mark: true }), hint(2, 'ta.h2', v, { mark: true })], meta };
      }
    },
    check(task, ans) { const d = task.data; if (d.kind === 'wochen') return ans === task.solution ? res(true) : res(false, ans != null && Math.abs(ans - task.solution) === 1 ? 'TAG_EINS_DANEBEN' : undefined); const a = Number(ans); return a === task.solution ? res(true) : res(false, a === task.solution + 1 ? 'TAGE_MITGEZAEHLT' : a === task.solution - 1 ? 'TAG_EINS_DANEBEN' : undefined); },
    brief: (ans, task) => (task.data.kind === 'wochen' ? (ans == null ? 'nichts angetippt' : ans + '. angetippt') : ans + ' Tage'),
    solve: task => task.solution,
    label: task => (task.data.kind === 'wochen' ? 'In ' + task.data.w + ' Wochen ab ' : 'Tage vom ') + fmt(task.data.from) + (task.data.kind === 'wochen' ? '' : ' bis ' + fmt(task.data.to)),
    praise: task => T(task.data.kind === 'wochen' ? 'ta.ok.wochen' : 'ta.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx); cur.wrap.classList.add('e3-two');
      cur.cal = sheet({ y: d.from.y, m: d.from.m, today: d.from, marks: d.kind === 'im' ? [d.to] : [], pick: d.kind === 'wochen', small: d.kind === 'ueber' });
      if (d.kind === 'ueber') cur.cal2 = sheet({ y: d.to.y, m: d.to.m, marks: [d.to], small: true });
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => { const s = cur.cal.getValue().sel; return s ? s.d : null; }),
    applyHint(hi, task) { const a = hi.action || {}, d = task.data; if (a.mark && d.kind !== 'wochen') { if (d.kind === 'im') cur.cal.highlight(range(d.from.d + 1, d.to.d)); else { cur.cal.highlight(range(d.from.d + 1, C.daysIn(d.from.y, d.from.m))); cur.cal2.highlight(range(1, d.to.d)); } } if (a.show) { cur.locked = true; cur.cal.setInteractive(false); cur.cal.setState({ sel: d.to }); } },
    resultText: resultText('tage')
  };

  /* 6  Geburtstagskalender der Klasse (frei): nur Vornamen, nur auf diesem Gerät gespeichert */
  function geburtstage(box, ctx) {
    box.classList.add('e3-free');
    const KEY = 'e3_geburtstage', load = () => { try { const v = LA.storage.load(KEY); return v && Array.isArray(v.list) ? v.list : []; } catch (e) { return []; } }, save = l => { try { LA.storage.save(KEY, { list: l }); } catch (e) { /* ohne Speicher bleibt die Liste bis zum Schließen */ } };
    let list = load(), mark = null;
    const say = h('p', { class: 'prompt', 'aria-live': 'polite', text: T('bd.p') }), name = h('input', { type: 'text', class: 'e3-name', maxlength: '14', 'aria-label': T('bd.name'), placeholder: T('bd.name'), autocomplete: 'off' });
    const day = h('select', { class: 'e3-sel', 'aria-label': T('bd.day') }, range(1, 31).map(d => h('option', { value: String(d), text: String(d) }))), month = h('select', { class: 'e3-sel', 'aria-label': T('bd.month') }, MONTHS.map((m, i) => h('option', { value: String(i + 1), text: m })));
    const add = h('button', { type: 'button', class: 'btn btn-primary e3-add', text: T('bd.add') }), out = h('div', { class: 'e3-bdlist' }), count = h('p', { class: 'e3-count' }), circ = C.circle({});
    const draw = () => {
      list.sort((a, b) => a.m - b.m || a.d - b.d || a.name.localeCompare(b.name));
      count.textContent = list.length ? T('bd.count', { n: list.length }) : T('bd.none');
      out.replaceChildren(...list.map((e, i) => h('div', { class: 'e3-bd' }, h('span', { text: T('bd.entry', { name: e.name, d: e.d, monat: MONTHS[e.m - 1] }) }), h('button', { type: 'button', class: 'btn e3-del', 'aria-label': T('bd.del', { name: e.name }), text: '✕', onclick: () => { list.splice(i, 1); save(list); draw(); } }))));
      circ.update({ mark });
      LA.app.birthdays = list.map(e => Object.assign({}, e));
    };
    add.onclick = () => {
      const n = name.value.trim().split(/\s+/)[0] || '', d = Number(day.value), m = Number(month.value);
      if (!n) { say.textContent = T('bd.noname'); return; }
      if (d > C.daysIn(2024, m)) { say.textContent = T('bd.bad'); return; }              // 29. Februar ist erlaubt
      list.push({ name: n.slice(0, 14), d, m }); save(list); mark = m; name.value = ''; say.textContent = T('bd.in', { monat: MONTHS[m - 1], names: list.filter(e => e.m === m).map(e => e.name).join(', ') }); draw();
    };
    box.append(h('div', { class: 'e3-left' }, say, h('div', { class: 'e3-form' }, name, day, month, add), count, out), h('div', { class: 'e3-right' }, circ));
    draw();
  }

  /* 7  Kalender-Rätsel (zu zweit): Kind 1 versteckt einen Tag, Kind 2 findet ihn mit Hinweisen */
  function raetsel(box, ctx) {
    box.classList.add('e3-free');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), host = h('div', { class: 'e3-host' }), clues = h('ul', { class: 'e3-clues' }), go = h('button', { type: 'button', class: 'btn btn-primary e3-go' });
    box.append(h('div', { class: 'e3-left' }, say, host, go), h('div', { class: 'e3-right' }, clues));
    let cal, secret, phase, tries, y, m;
    const fits = d => { const wd = C.weekday({ y, m, d }); return wd === C.weekday(secret) && (d <= 15) === (secret.d <= 15) && d % 2 === secret.d % 2; };
    const pub = () => { LA.app.raetsel = { phase, secret: secret ? Object.assign({}, secret) : null, tries, y, m, fits: secret ? range(1, C.daysIn(y, m)).filter(fits) : [] }; };
    const onPick = sel => { if (phase !== 'guess' || !sel) return; tries++; if (C.same(sel, secret)) { phase = 'done'; cal.setInteractive(false); say.textContent = T('ra.good', { datum: fmt(secret), n: tries }); go.textContent = T('ra.new'); go.hidden = false; LA.feedback.tone(); } else say.textContent = T('ra.bad'); pub(); };
    const start = () => { if (cal) cal.destroy(); y = rng.pick(YEARS); m = rng.int(1, 12); cal = new C(host, { y, m, pick: true }); cal.on('pick', onPick); secret = null; phase = 'hide'; tries = 0; clues.replaceChildren(); say.textContent = T('ra.p'); go.textContent = T('ra.hide'); go.hidden = false; pub(); };
    go.onclick = () => {
      if (phase === 'done') return start();
      if (phase !== 'hide') return;
      const sel = cal.getValue().sel; if (!sel) { say.textContent = T('ra.pick'); return; }
      secret = sel; cal.setState({ sel: null }); phase = 'guess'; say.textContent = T('ra.guess'); go.hidden = true;
      clues.replaceChildren(h('li', { text: T('ra.clue.wd', { tag: DAYS[C.weekday(secret)] }) }), h('li', { text: T('ra.clue.half.' + (secret.d <= 15 ? 1 : 2)) }), h('li', { text: T(secret.d % 2 ? 'ra.clue.odd' : 'ra.clue.even') })); pub();
    };
    if (ctx.onLeave) ctx.onLeave(() => cal && cal.destroy());
    start();
  }

  /* 8  Kalender-Fuchs (AB III) */
  const FO = ['dreizehn', 'warum', 'lang', 'februar', 'erster'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' }, dayChoices = (sol, r) => r.shuffle([...new Set([sol, mod(sol + 1, 7), mod(sol - 1, 7), mod(sol + 2, 7)])]).map(x => ({ value: DAYS[x], label: DAYS[x] }));
      if (kind === 'dreizehn') { const wd = rng.int(0, 6), sol = mod(wd + 12, 7), v = { tag: DAYS[wd], sol: DAYS[sol] }; return { key: 'dreizehn' + wd, kind, prompt: T('fo.dreizehn.p', v), data: { wd, vars: v }, answerType: 'choice', solution: DAYS[sol], choices: dayChoices(sol, rng), hints: [hint(1, 'fo.dreizehn.h1', v, {}), hint(2, 'fo.dreizehn.h2', v, {})], meta }; }
      if (kind === 'warum') { const wd = rng.int(0, 6), v = { tag: DAYS[wd] }, order = rng.shuffle(['a', 'b', 'c']); return { key: 'warum' + wd + order[0], kind, prompt: T('fo.warum.p', v), data: { wd, vars: v }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T('fo.warum.' + o) })), hints: [hint(1, 'fo.warum.h1', v, {}), hint(2, 'fo.warum.h2', v, {})], meta }; }
      if (kind === 'lang') { const want = rng.pick([31, 30]), cards = rng.shuffle(range(1, 12)).slice(0, 8).sort((a, b) => a - b), sol = cards.map((m, i) => (C.daysIn(2025, m) === want ? i : -1)).filter(i => i >= 0); if (sol.length < 2) return forscher.generate(level, lp, rng, kind); const v = { list: sol.map(i => MONTHS[cards[i] - 1]).join(', ') }; return { key: 'lang' + want + cards.join('.'), kind, prompt: T(want === 31 ? 'fo.lang.p' : 'fo.lang.p.30'), data: { want, cards, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.lang.h1', v, {}), hint(2, 'fo.lang.h2', v, { show: true })], meta }; }
      if (kind === 'februar') { const y = rng.pick(YEARS), s = C.daysIn(y, 2), v = { y, s }; return { key: 'februar' + y, kind, prompt: T('fo.februar.p', v), data: { y, vars: v }, answerType: 'number', solution: s, maxLen: 2, hints: [hint(1, 'fo.februar.h1', v, {}), hint(2, s === 29 ? 'fo.februar.h2.ja' : 'fo.februar.h2.nein', v, {})], meta }; }
      let y, m; do { y = rng.pick(YEARS); m = rng.int(1, 11); } while (C.daysIn(y, m) === 28);
      const n = C.daysIn(y, m), wd = C.weekday({ y, m, d: 1 }), sol = C.weekday({ y, m: m + 1, d: 1 }), v = { m1: MONTHS[m - 1], m2: MONTHS[m], y, n, tag: DAYS[wd], rest: n - 28, sol: DAYS[sol] };
      return { key: 'erster' + y + '-' + m, kind: 'erster', prompt: T('fo.erster.p', v), data: { y, m, vars: v }, answerType: 'choice', solution: DAYS[sol], choices: dayChoices(sol, rng), hints: [hint(1, 'fo.erster.h1', v, {}), hint(2, 'fo.erster.h2', v, {})], meta };
    },
    check(task, ans) { const k = task.kind; if (k === 'lang') return res(ans.length === task.solution.length && ans.every((x, i) => x === task.solution[i])); if (k === 'februar') return res(Number(ans) === task.solution); return res(ans === task.solution); },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => MONTHS[task.data.cards[i] - 1]).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { dreizehn: 'Wochentag des 13., wenn der 1. ein ' + (d.vars || {}).tag + ' ist', warum: 'Begründe: 1., 8., 15., 22., 29. – derselbe Wochentag', lang: 'Finde alle Monate mit ' + d.want + ' Tagen', februar: 'Tage im Februar ' + d.y, erster: 'Wochentag des 1. ' + (d.vars || {}).m2 + ' ' + d.y }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'lang') {
        cur.sel = [];
        const btns = d.cards.map((m, i) => h('button', { type: 'button', class: 'btn e3-card', 'aria-pressed': 'false', text: MONTHS[m - 1], onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }));
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        cur.wrap.append(h('div', { class: 'e3-pool e3-months', role: 'group' }, btns));
      } else if (k === 'erster') sheet({ y: d.y, m: d.m, today: { y: d.y, m: d.m, d: 1 } });
      else if (k === 'februar') cur.wrap.append(h('div', { class: 'e3-big', text: 'Februar ' + d.y }));
      else cur.wrap.append(h('div', { class: 'e3-week' }, DAYS.map((x, i) => h('span', { class: 'e3-wd' + (i === d.wd ? ' is-today' : ''), text: C.SHORT[i] }))), h('div', { class: 'e3-big', text: '1. → ' + (k === 'dreizehn' ? '13.' : '8. → 15. → 22. → 29.') }));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     Erweiterung 1.1 (W-E3): Zeitspannen in Tagen und Wochen zwischen zwei Daten; die Zählweise wird ausdrücklich genannt
     („einschließlich“: erster und letzter Tag zählen mit · „bis“: der Starttag zählt nicht)
     ===================================================================================================== */
  const ZK = ['ferien', 'bis', 'wochen'];
  const zeitraum = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(lp === 'F' ? ['ferien', 'bis'] : ZK), y = rng.pick(YEARS), meta = { ab: 'II', competence: 'datum' };
      for (;;) {
        const m = rng.int(1, 11), d = rng.int(1, C.daysIn(y, m)), from = { y, m, d }, span = kind === 'wochen' ? rng.int(8, 45) : rng.int(lp === 'F' ? 5 : 8, lp === 'F' ? 20 : 40), to = C.add(from, span - (kind === 'bis' ? 0 : 1));
        if (to.m - from.m > 1 || to.y !== y) continue;
        const incl = kind !== 'bis', n = incl ? C.diff(from, to) + 1 : C.diff(from, to);
        const anlass = kind === 'bis' ? rng.pick(['geburtstag', 'ausflug', 'fest']) : rng.pick(['ferien', 'kur', 'lager']);
        const v = { von: fmt(from), bis: fmt(to), n, w: Math.floor(n / 7), r: n % 7, a: T('zr.anlass.' + anlass) };
        const base = { key: 'zr' + kind + y + '-' + m + '-' + d + ':' + span, kind, prompt: T('zr.p.' + kind, v), data: { from, to, n, incl, vars: v }, meta,
          hints: [hint(1, 'zr.h1.' + kind, v, { mark: true }), hint(2, 'zr.h2.' + kind, v, { mark: true })] };
        if (kind === 'wochen') return Object.assign(base, { answerType: 'component', solution: [[v.w, v.r]] });
        return Object.assign(base, { answerType: 'number', solution: n, maxLen: 2 });
      }
    },
    check(task, ans) {
      const d = task.data, n = task.kind === 'wochen' ? (((ans || [])[0] || [])[0] * 7 + ((ans || [])[0] || [])[1]) : Number(ans);
      if (task.kind === 'wochen') { const r = (ans || [])[0] || []; if (r[0] === task.solution[0][0] && r[1] === task.solution[0][1]) return res(true); if (n === d.n && r[1] >= 7) return res(false); }
      else if (n === task.solution) return res(true);
      // falsche Zählweise: einschließlich ohne den letzten (bzw. ersten) Tag · „bis“ mit dem Starttag
      if (d.incl && n === d.n - 1) return res(false, 'ZAEHLWEISE');
      if (!d.incl && n === d.n + 1) return res(false, 'TAGE_MITGEZAEHLT');
      if (Math.abs(n - d.n) === 1) return res(false, 'TAG_EINS_DANEBEN');
      return res(false);
    },
    brief: (ans, task) => (task.kind === 'wochen' ? ((ans || [])[0] || []).join(' Wochen ') + ' Tage' : ans + ' Tage'),
    solve: task => task.solution,
    label: task => (task.data.incl ? 'einschließlich ' : 'bis ') + fmt(task.data.from) + ' – ' + fmt(task.data.to),
    praise: task => T('zr.ok.' + task.kind, task.data.vars),
    variant: (task, rng, lp) => zeitraum.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx); cur.wrap.classList.add('e3-two');
      cur.cal = sheet({ y: d.from.y, m: d.from.m, marks: d.from.m === d.to.m ? [d.from, d.to] : [d.from], small: true, pick: false });
      if (d.to.m !== d.from.m) cur.cal2 = sheet({ y: d.to.y, m: d.to.m, marks: [d.to], small: true, pick: false });
    },
    input(entry, task, submit) {
      if (task.kind !== 'wochen') return;
      const api = LA.inputs.slots(entry, 1, submit, null, [['_', T('zr.wochen'), '_', T('zr.tage')]]);
      const sol = api.solution; api.solution = t => sol(t.solution);
      return api;
    },
    applyHint(hi, task) {
      if (!(hi.action || {}).mark) return;
      const d = task.data, first = d.incl ? d.from.d : d.from.d + 1;
      if (d.from.m === d.to.m) cur.cal.highlight(range(first, d.to.d));
      else { cur.cal.highlight(range(first, C.daysIn(d.from.y, d.from.m))); cur.cal2.highlight(range(1, d.to.d)); }
    },
    resultText: resultText('zeitraum')
  };

  LA.app = { modes: { ordnen, gestern, monate, datum, tage, geburtstage: { free: geburtstage }, raetsel: { free: raetsel }, forscher, zeitraum }, fmt };
})(typeof globalThis !== 'undefined' ? globalThis : this);
