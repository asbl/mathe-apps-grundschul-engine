/* E6 Sachaufgaben-Werkstatt – App-Karte E6 in LERNAPPS.md. Die Sachsituationen stehen in data.js (LA_E6_DB).
   Übungsformen: zuordnen · wichtig · frage · fra (Frage – Rechnung – Antwort) · zwei · skizze · kapitaen · erfinden · fermi */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

  /* ---------- Datenbank ---------- */
  const DB = String(g.LA_E6_DB || '').split('\n').map(l => l.trim()).filter(Boolean).map((l, i) => { const p = l.split('|'); return { id: i + 1, type: p[0], unit: p[1], text: p[2], q: p[3], ans: p[4] }; });
  /** je Typ: Rechnung, Rechenweg und mögliche Fehlvorstellung (Abnahme: zu jeder Aufgabe hinterlegt) */
  const TYPES = {
    P: { calc: (a, b) => a + b, term: (a, b) => a + ' + ' + b, way: 'zusammenzählen', wrong: 'zieht ab, statt zusammenzuzählen' },
    M: { calc: (a, b) => a - b, term: (a, b) => a + ' − ' + b, way: 'abziehen', wrong: 'zählt zusammen, statt abzuziehen' },
    V: { calc: (a, b) => a - b, term: (a, b) => a + ' − ' + b, way: 'Unterschied bestimmen', wrong: 'zählt beide Zahlen zusammen (Vergleich als Summe)' },
    W: { calc: (a, b) => a + b, term: (a, b) => a + ' + ' + b, way: 'zusammenzählen, obwohl „weniger“ im Text steht', wrong: 'zieht ab, weil „weniger“ im Text steht (Signalwort)', key: (a, b) => Math.abs(a - b) },
    U: { calc: (a, b) => a - b, term: (a, b) => a + ' − ' + b, way: 'abziehen, obwohl „mehr“ im Text steht', wrong: 'zählt zusammen, weil „mehr“ im Text steht (Signalwort)', key: (a, b) => a + b },
    E: { calc: (a, b) => b - a, term: (a, b) => b + ' − ' + a, way: 'ergänzen oder abziehen', wrong: 'zählt beide Zahlen zusammen' },
    X: { calc: (a, b) => a * b, term: (a, b) => a + ' · ' + b, way: 'malnehmen', wrong: 'zählt die beiden Zahlen zusammen' },
    D: { calc: (a, b) => a / b, term: (a, b) => a + ' : ' + b, way: 'teilen', wrong: 'zieht ab, statt zu teilen' },
    Z: { calc: (a, b, c) => a + b - c, term: (a, b, c) => a + ' + ' + b + ' − ' + c, way: 'erst zusammenzählen, dann abziehen', wrong: 'nennt nur das Zwischenergebnis', step: (a, b) => ({ t1: a + ' + ' + b, r1: a + b }) },
    Y: { calc: (a, b, c) => a * b + c, term: (a, b, c) => a + ' · ' + b + ' + ' + c, way: 'erst malnehmen, dann dazuzählen', wrong: 'nennt nur das Zwischenergebnis oder zählt alle Zahlen zusammen', step: (a, b) => ({ t1: a + ' · ' + b, r1: a * b }) }
  };
  const LEVEL_TYPES = { 1: 'PMVE', 2: 'PMVWUEXD', 3: 'ZY', 5: 'PMVWUEXDZY' };
  const NAMES = ['Ida', 'Ben', 'Samet', 'Lina', 'Ali', 'Mia', 'Noah', 'Elif', 'Tom', 'Zoe'];
  const NOISE = ['{N} ist {x} Jahre alt.', 'Es ist {x} Uhr.', 'In der Klasse sind {x} Kinder.', 'Die Hausnummer ist {x}.', 'Heute ist der {x}. Tag im Monat.'];
  const NOQ = ['Wie alt ist {N}?', 'Wie heißt die Lehrerin von {N}?', 'Wie spät ist es?', 'Welche Farbe hat der Schulranzen von {N}?', 'Wie alt ist der Busfahrer?', 'Wie viele Geschwister hat {N}?'];
  /** nicht berechenbare Frage – mit Namen nur, wenn in der Geschichte ein Name vorkommt */
  const noQuestion = (st, rng) => fill(rng.pick(st.raw.text.includes('{N}') ? NOQ : NOQ.filter(q => !q.includes('{N}'))), { N: st.names[0] });
  const fill = (s, v) => s.replace(/\{(\w)\}/g, (m, k) => (v[k] != null ? v[k] : m));

  /** Zahlen zu einem Typ und einer Stufe */
  function nums(type, level, lp, rng) {
    const F = lp === 'F', max = level === 1 ? 20 : level === 5 ? 1000 : F ? 50 : 100, u = level === 5 ? (F ? 10 : lp === 'Fuchs' ? 1 : 5) : 1, lo = level === 1 ? 2 : level === 5 ? 20 : 5;
    const pick = (a, b) => u * rng.int(Math.ceil(a / u), Math.floor(b / u));
    for (let i = 0; i < 500; i++) {
      let a, b, c;
      if (type === 'P' || type === 'W') { a = pick(lo, max - lo); b = pick(lo, max - a); }
      else if (type === 'M' || type === 'U' || type === 'V') { a = pick(2 * lo, max); b = pick(lo, a - lo); }
      else if (type === 'E') { b = pick(2 * lo, max); a = pick(lo, b - lo); }
      else if (type === 'X') { a = rng.int(2, F ? 5 : 9); b = level === 5 ? 10 * rng.int(2, 10) : F ? rng.pick([2, 5, 10]) : rng.int(2, 10); }
      else if (type === 'D') { b = rng.int(2, F ? 5 : 9); a = b * (level === 5 ? 10 * rng.int(2, 10) : rng.int(2, 10)); }
      else if (type === 'Z') { a = pick(lo, max - lo); b = pick(lo, max - a); c = pick(lo, a + b - lo); }
      else { a = rng.int(2, F ? 5 : 9); b = level === 5 ? 10 * rng.int(2, 9) : rng.int(2, F ? 5 : 10); if (a * b > max - 2) continue; c = pick(Math.max(2, u), Math.min(max - a * b, level === 5 ? 200 : 30)); }
      if ([a, b, c].some(x => x != null && (!(x > 0) || !Number.isInteger(x)))) continue;
      if (a === b || a === c || b === c) continue;
      const r = TYPES[type].calc(a, b, c);
      if (!Number.isInteger(r) || r < 1 || r > max || r === a || r === b) continue;
      return { a, b, c: c == null ? null : c };
    }
    throw new Error('keine Zahlen für ' + type + level);
  }
  /** Sachsituation mit Zahlen und Namen. opts: { types:'PM…', unit:true|false|undefined, noise:true } */
  function situation(level, lp, rng, opts) {
    const o = opts || {}, lv = LEVEL_TYPES[level] ? level : 2, types = (o.types || LEVEL_TYPES[lv]).split('');
    const pool = DB.filter(s => types.includes(s.type) && (lv === 1 ? !s.unit : lv === 5 ? !!s.unit : true) && (o.unit == null || !!s.unit === o.unit));
    const s = rng.pick(pool), n = nums(s.type, lv, lp, rng), nm = rng.shuffle(NAMES), ty = TYPES[s.type], v = { N: nm[0], M: nm[1], a: n.a, b: n.b, c: n.c };
    const r = ty.calc(n.a, n.b, n.c), term = ty.term(n.a, n.b, n.c), step = ty.step ? ty.step(n.a, n.b) : null;
    const out = { id: s.id, type: s.type, unit: s.unit, a: n.a, b: n.b, c: n.c, r, term, step, key: ty.key ? ty.key(n.a, n.b) : null, way: ty.way, wrong: ty.wrong, names: [nm[0], nm[1]],
      text: fill(s.text, v), q: fill(s.q, v), ans: fill(s.ans, v), raw: s, vars: v, nums: [n.a, n.b].concat(n.c == null ? [] : [n.c]) };
    if (o.noise) { let x; do x = rng.int(6, 31); while (out.nums.includes(x) || x === r); out.x = x; out.noiseRaw = rng.pick(NOISE); out.noise = fill(out.noiseRaw, { N: nm[0], x }); }
    return out;
  }
  /** Infotafel (Stufe 4): Preisliste mit vier Waren und eine Frage dazu */
  const WARES = ['Ball', 'Buch', 'Spiel', 'Puzzle', 'Mütze', 'Schal', 'Rucksack', 'Lampe'];
  function infoTask(lp, rng) {
    const items = rng.shuffle(WARES).slice(0, 4), prices = [];
    while (prices.length < 4) { const p = rng.int(3, lp === 'F' ? 20 : 38); if (!prices.includes(p)) prices.push(p); }
    const table = items.map((it, i) => ({ name: it, p: prices[i] })), N = rng.pick(NAMES), kind = rng.pick(lp === 'F' ? ['sum', 'diff'] : ['sum', 'diff', 'mal', 'pay']);
    const [i, j] = rng.shuffle([0, 1, 2, 3]), hi = prices[i] >= prices[j] ? i : j, lw = hi === i ? j : i;
    let text, q, ans, a, b, c = null, type, r, term, step = null;
    if (kind === 'sum') { a = prices[i]; b = prices[j]; type = 'P'; r = a + b; term = a + ' + ' + b; text = N + ' kauft: ' + items[i] + ' und ' + items[j] + '.'; q = 'Wie viel bezahlt ' + N + '?'; ans = N + ' bezahlt ___ €.'; }
    else if (kind === 'diff') { a = prices[hi]; b = prices[lw]; type = 'V'; r = a - b; term = a + ' − ' + b; text = N + ' vergleicht: ' + items[hi] + ' und ' + items[lw] + '.'; q = 'Wie groß ist der Preisunterschied?'; ans = 'Der Unterschied ist ___ €.'; }
    else if (kind === 'mal') { b = prices[i]; a = rng.int(2, Math.max(2, Math.min(4, Math.floor(100 / b))));      /* Ergebnis bleibt bis 100 */ type = 'X'; r = a * b; term = a + ' · ' + b; text = N + ' kauft ' + a + '-mal: ' + items[i] + '.'; q = 'Wie viel bezahlt ' + N + '?'; ans = N + ' bezahlt ___ €.'; }
    else { a = prices[i]; b = prices[j]; c = [50, 100].find(x => x > a + b && x - a - b !== a + b);      /* Rückgeld ist nie zufällig gleich dem Zwischenergebnis */ if (!c) return infoTask(lp, rng); type = 'K'; r = c - a - b; term = c + ' − ' + a + ' − ' + b; step = { t1: a + ' + ' + b, r1: a + b }; text = N + ' kauft: ' + items[i] + ' und ' + items[j] + '. ' + N + ' bezahlt mit ' + c + ' €.'; q = 'Wie viel Geld bekommt ' + N + ' zurück?'; ans = N + ' bekommt ___ € zurück.'; }
    return { id: 0, type, unit: '€', a, b, c, r, term, step, key: null, text, q, ans, table, names: [N], nums: [a, b].concat(c == null ? [] : [c]), all: prices.reduce((s, x) => s + x, 0), way: 'Preise aus der Liste lesen und rechnen', wrong: 'verrechnet alle Preise der Liste' };
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'e6-mat' }), zone = h('div', { class: 'e6-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx };
    ctx.onLeave(() => zone.remove());
    return cur;
  }
  const story = (s, withQ) => h('div', { class: 'e6-story' }, h('p', { class: 'e6-text', text: s.text }), withQ === false ? null : h('p', { class: 'e6-q', text: s.q }));
  const priceTable = s => h('table', { class: 'e6-table' }, h('tbody', {}, s.table.map(t => h('tr', {}, h('td', { text: t.name }), h('td', { class: 'e6-price', text: t.p + ' €' })))));
  /** einfaches Bild zur Geschichte (Stufe 1): Plättchen */
  function picture(s) {
    const dot = cls => h('span', { class: 'e6-dot ' + (cls || '') }), row = (n, cls) => h('div', { class: 'e6-dots' }, range(1, n).map(i => dot(cls + (i % 5 === 0 ? ' e6-gap' : ''))));
    if (s.type === 'P') return h('div', { class: 'e6-pic', role: 'img', 'aria-label': 'Bild: ' + s.a + ' und ' + s.b }, row(s.a, 'e6-red'), row(s.b, 'e6-blue'));
    if (s.type === 'M') return h('div', { class: 'e6-pic', role: 'img', 'aria-label': 'Bild: ' + s.a + ', davon ' + s.b + ' weg' }, h('div', { class: 'e6-dots' }, range(1, s.a).map(i => dot('e6-red' + (i > s.a - s.b ? ' e6-out' : '') + (i % 5 === 0 ? ' e6-gap' : '')))));
    if (s.type === 'V') return h('div', { class: 'e6-pic', role: 'img', 'aria-label': 'Bild: ' + s.a + ' und ' + s.b + ' untereinander' }, row(s.a, 'e6-red'), row(s.b, 'e6-blue'));
    return h('div', { class: 'e6-pic', role: 'img', 'aria-label': 'Bild: ' + s.a + ' von ' + s.b }, h('div', { class: 'e6-dots' }, range(1, s.b).map(i => dot((i <= s.a ? 'e6-red' : 'e6-empty') + (i % 5 === 0 ? ' e6-gap' : '')))));
  }
  /** Lücke mit Ziffernblock an einer Stelle im Arbeitsbereich */
  function cellInput(entry, submit, maxLen, target) {
    const tpl = [['_']]; tpl.maxLen = maxLen;
    const api = LA.inputs.slots(entry, 1, rows => submit(rows[0][0]), null, tpl), box = entry.querySelector('.slots'), slot = box.querySelector('.slot');
    target.replaceChildren(slot); box.hidden = true;
    const sol = api.solution;
    api.fillNumber = n => sol([[n]]);
    api.mark = k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); };
    return api;
  }
  /** Karten zum Antippen: eine (pick) oder mehrere (multi) */
  function cards(items, multi, cls) {
    cur.sel = [];
    const btns = items.map((it, i) => { const b = h('button', { type: 'button', class: 'btn e6-card ' + (cls || ''), 'aria-pressed': 'false', onclick: () => { if (cur.locked) return; cur.sel = multi ? (cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y)) : [i]; cur.draw(); } }); b.append(it); return b; });
    cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
    return h('div', { class: 'e6-cards', role: 'group' }, btns);
  }
  const doneInput = (entry, submit, getAnswer) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; } });
  const meta = (ab, competence, s) => ({ ab, competence, way: s ? s.way : undefined, misconception: s ? s.wrong : undefined, situation: s ? s.id : undefined });

  /* =====================================================================================================
     1  Bild – Text – Aufgabe (AB I): passende Aufgabe zur Geschichte
     ===================================================================================================== */
  const opposite = s => ({ P: Math.max(s.a, s.b) + ' − ' + Math.min(s.a, s.b), W: Math.max(s.a, s.b) + ' − ' + Math.min(s.a, s.b), M: s.a + ' + ' + s.b, V: s.a + ' + ' + s.b, U: s.a + ' + ' + s.b, E: s.a + ' + ' + s.b, X: s.a + ' + ' + s.b, D: s.a + ' − ' + s.b }[s.type]);
  const zuordnen = {
    generate(level, lp, rng) {
      const s = situation(level, lp, rng), third = 'XD'.includes(s.type) ? (s.type === 'X' ? Math.max(s.a, s.b) + ' − ' + Math.min(s.a, s.b) : s.a + ' + ' + s.b) : level === 1 ? null : s.a + ' · ' + s.b;
      const opts = [['a', s.term], ['b', opposite(s)]].concat(third && third !== s.term && third !== opposite(s) ? [['c', third]] : []), v = { term: s.term };
      return { key: 'zu' + s.id + ':' + s.a + ':' + s.b, prompt: T('zu.p'), data: { s, level, vars: v }, answerType: 'choice', solution: 'a', choices: rng.shuffle(opts).map(o => ({ value: o[0], label: o[1] })),
        hints: [hint(1, 'zu.h1', v, {}), hint(2, 'zu.h2', v, {})], meta: meta('I', 'verstehen', s) };
    },
    check: (task, ans) => (ans === 'a' ? res(true) : res(false, 'WU'.includes(task.data.s.type) && ans === 'b' ? 'SCHLUESSELWORT' : undefined)),
    solve: task => task.solution,
    label: task => 'Aufgabe zur Geschichte Nr. ' + task.data.s.id + ': ' + task.data.s.term,
    praise: task => T('zu.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.wrap.append(story(d.s)); if (d.level === 1) cur.wrap.append(picture(d.s)); },
    resultText: resultText('zuordnen')
  };

  /* =====================================================================================================
     2  Was ist wichtig? (AB II): wichtige Zahlen markieren, überflüssige erkennen
     ===================================================================================================== */
  const wichtig = {
    generate(level, lp, rng) {
      const s = situation(level, lp, rng, { noise: true }), first = rng.chance(0.5), mark = (str, v) => str.replace(/\{([abcx])\}/g, (m, k) => '⟦' + k + ':' + v[k] + '⟧');
      const v = { a: s.a, b: s.b, c: s.c, x: s.x }, body = mark(s.raw.text, v), noise = mark(s.noiseRaw, v), full = fill((first ? noise + ' ' + body : body + ' ' + noise) + ' ' + s.raw.q, { N: s.names[0], M: s.names[1] });
      // Text in Stücke: Zahlen sind antippbar
      const parts = full.split(/(⟦[abcx]:\d+⟧)/).filter(Boolean).map(p => { const m = /^⟦([abcx]):(\d+)⟧$/.exec(p); return m ? { k: m[1], n: +m[2] } : { text: p }; });
      const tokens = parts.filter(p => p.k), sol = tokens.map((t, i) => (t.k !== 'x' ? i : -1)).filter(i => i >= 0), vv = { list: sol.map(i => tokens[i].n).join(', '), x: s.x };
      return { key: 'wi' + s.id + ':' + s.a + ':' + s.x + (first ? 'f' : 'l'), prompt: T('wi.p'), data: { s, parts, tokens: tokens.map(t => t.n), level, vars: vv }, answerType: 'component', solution: sol,
        hints: [hint(1, 'wi.h1', vv, {}), hint(2, 'wi.h2', vv, { show: true })], meta: meta('II', 'verstehen', s) };
    },
    check(task, ans) { const s = task.solution, a = ans || []; return a.length === s.length && a.every((x, i) => x === s[i]) ? res(true) : res(false, a.length === task.data.tokens.length ? 'ALLE_ZAHLEN' : undefined); },
    brief: (ans, task) => ((ans || []).length ? ans.map(i => task.data.tokens[i]).join(', ') : 'nichts markiert'),
    solve: task => task.solution,
    label: task => 'Wichtige Zahlen in Geschichte Nr. ' + task.data.s.id,
    praise: task => T('wi.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.sel = []; let k = 0;
      const btns = [], p = h('p', { class: 'e6-text e6-mark' }, d.parts.map(part => { if (part.text) return part.text; const i = k++, b = h('button', { type: 'button', class: 'e6-num', 'aria-pressed': 'false', 'aria-label': T('wi.num', { n: part.n }), text: String(part.n), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }); btns.push(b); return b; }));
      cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
      cur.wrap.append(h('div', { class: 'e6-story' }, p));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('wichtig')
  };

  /* =====================================================================================================
     3  Welche Frage passt? (AB II)
     ===================================================================================================== */
  const frage = {
    generate(level, lp, rng) {
      const s = situation(level, lp, rng), noq = noQuestion(s, rng);
      // dritte Frage: aus einer anderen Geschichte (andere Dinge)
      let other; do other = rng.pick(DB); while (other.id === s.id || other.q.split(' ').slice(0, 3).join(' ') === s.raw.q.split(' ').slice(0, 3).join(' '));
      const misfit = fill(other.q, { N: s.names[0], M: s.names[1] }), v = { q: s.q, term: s.term, r: s.r };
      return { key: 'fr' + s.id + ':' + s.a + ':' + s.b, prompt: T('fr.p'), data: { s, vars: v }, answerType: 'choice', solution: 'a', choices: rng.shuffle([['a', s.q], ['b', noq], ['c', misfit]]).map(o => ({ value: o[0], label: o[1] })),
        hints: [hint(1, 'fr.h1', v, {}), hint(2, 'fr.h2', v, {})], meta: meta('II', 'verstehen', s) };
    },
    check: (task, ans) => res(ans === 'a'),
    solve: task => task.solution,
    label: task => 'Frage zu Geschichte Nr. ' + task.data.s.id,
    praise: task => T('fr.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(story(task.data.s, false)); },
    resultText: resultText('frage')
  };

  /* =====================================================================================================
     4  Frage – Rechnung – Antwort (AB I/II): vollständiger Ablauf mit Antwortsatz und Einheit
     ===================================================================================================== */
  const UNITS = ['€', 'm', 'cm', 'kg', 'l', 'min'];
  const fra = {
    generate(level, lp, rng) {
      const s = level === 4 ? infoTask(lp, rng) : situation(level, lp, rng, level === 5 && rng.chance(0.3) ? { noise: true, types: 'PMVWUEXD' } : undefined);
      const units = s.unit ? rng.shuffle([s.unit].concat(rng.shuffle(UNITS.filter(u => u !== s.unit)).slice(0, 2))) : [];
      const answer = s.ans.replace('___', String(s.r)), v = { term: s.term, r: s.r, answer, t1: s.step ? s.step.t1 : '' };
      return { key: 'fa' + s.id + ':' + s.type + s.a + ':' + s.b + (s.x || ''), prompt: T(s.unit ? 'fa.p.einheit' : 'fa.p'), data: { s, units, level, vars: v }, answerType: 'component', solution: { n: s.r, unit: s.unit || null },
        hints: [hint(1, s.key != null ? 'fa.h1.wort' : s.step ? 'fa.h1.zwei' : 'fa.h1', v, {}), hint(2, 'fa.h2', v, {})], meta: meta(s.step || s.key != null ? 'II' : 'I', 'loesen', s) };
    },
    check(task, ans) {
      const s = task.data.s, a = ans || {};
      if (a.n === s.r) return !s.unit || a.unit === s.unit ? res(true) : res(false, 'EINHEIT_FEHLT');
      if (s.key != null && a.n === s.key) return res(false, 'SCHLUESSELWORT');
      if (s.step && a.n === s.step.r1) return res(false, 'ANTWORT_FEHLT');
      if ((s.x != null && a.n === s.nums.reduce((p, x) => p + x, 0) + s.x) || (s.all != null && a.n === s.all) || (s.c != null && a.n === s.a + s.b + s.c && a.n !== s.r)) return res(false, 'ALLE_ZAHLEN');
      return res(false);
    },
    brief: ans => String((ans || {}).n) + ((ans || {}).unit ? ' ' + ans.unit : ''),
    solve: task => task.solution,
    label: task => (task.data.s.id ? 'Geschichte Nr. ' + task.data.s.id : 'Infotafel') + ': ' + task.data.s.term,
    praise: task => T('fa.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, s = d.s, parts = s.ans.split('___');
      mount(stage, ctx);
      cur.target = h('span', { class: 'e6-slot' }); cur.unit = null;
      const chips = d.units.map(u => h('button', { type: 'button', class: 'btn e6-unit', 'aria-pressed': 'false', text: u, onclick: () => { if (cur.locked) return; cur.unit = cur.unit === u ? null : u; drawUnits(); } }));
      const drawUnits = () => chips.forEach((b, i) => { const on = d.units[i] === cur.unit; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('is-sel', on); });
      cur.drawUnits = drawUnits;
      // im Antwortsatz steht die Einheit erst, wenn das Kind sie gewählt hat
      const tail = s.unit ? parts[1].replace(' ' + s.unit, '') : parts[1];
      cur.unitSpot = h('span', { class: 'e6-unitspot', text: s.unit ? '…' : '' });
      if (s.table) cur.wrap.append(priceTable(s));
      cur.wrap.append(story(s), h('p', { class: 'e6-answer' }, parts[0], cur.target, s.unit ? cur.unitSpot : null, tail));
      if (chips.length) cur.wrap.append(h('div', { class: 'e6-units', role: 'group' }, chips));
      const upd = drawUnits; cur.drawUnits = () => { upd(); if (s.unit) cur.unitSpot.textContent = ' ' + (cur.unit || '…'); };
      chips.forEach(b => b.addEventListener('click', () => cur.drawUnits()));
    },
    input(entry, task, submit) {
      const api = cellInput(entry, n => submit({ n, unit: cur.unit }), 4, cur.target);
      api.solution = t => { api.fillNumber(t.data.s.r); cur.unit = t.data.s.unit || null; cur.drawUnits(); };
      const lock = api.lock; api.lock = () => { cur.locked = true; if (lock) lock(); };
      return api;
    },
    resultText: resultText('fra')
  };

  /* =====================================================================================================
     5  Zwei Rechenschritte (AB II)
     ===================================================================================================== */
  const zwei = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || (rng.chance(0.5) ? 'zuerst' : 'rechne'), s = situation(3, lp, rng, kind === 'zuerst' ? { types: 'Y' } : undefined);
      const v = { term: s.term, r: s.r, t1: s.step.t1, r1: s.step.r1, answer: s.ans.replace('___', String(s.r)) };
      if (kind === 'zuerst') return { key: 'zwz' + s.id + ':' + s.a + ':' + s.b + ':' + s.c, kind, prompt: T('zw.p.zuerst'), data: { s, vars: v }, answerType: 'choice', solution: 'a',
        choices: rng.shuffle([['a', s.a + ' · ' + s.b], ['b', s.b + ' + ' + s.c], ['c', s.a + ' + ' + s.c]]).map(o => ({ value: o[0], label: o[1] })), hints: [hint(1, 'zw.h1', v, {}), hint(2, 'zw.h2.zuerst', v, {})], meta: meta('II', 'loesen', s) };
      return { key: 'zwr' + s.id + ':' + s.a + ':' + s.b + ':' + s.c, kind, prompt: T('zw.p'), data: { s, vars: v }, answerType: 'number', solution: s.r, maxLen: 3,
        hints: [hint(1, 'fa.h1.zwei', v, {}), hint(2, 'fa.h2', v, {})], meta: meta('II', 'loesen', s) };
    },
    check(task, ans) {
      const s = task.data.s;
      if (task.kind === 'zuerst') return res(ans === 'a');
      const a = Number(ans); return a === s.r ? res(true) : res(false, a === s.step.r1 ? 'ANTWORT_FEHLT' : a === s.a + s.b + s.c && a !== s.r ? 'ALLE_ZAHLEN' : undefined);
    },
    solve: task => task.solution,
    label: task => 'Zwei Schritte, Geschichte Nr. ' + task.data.s.id + ': ' + task.data.s.term,
    praise: task => T(task.kind === 'zuerst' ? 'zw.ok.zuerst' : 'fa.ok', task.data.vars),
    variant: (task, rng, lp) => zwei.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(story(task.data.s)); },
    resultText: resultText('zwei')
  };

  /* =====================================================================================================
     6  Skizze hilft (AB II): Streifenbild zur Aufgabe wählen
     ===================================================================================================== */
  const SK = { P: 'ganz', W: 'ganz', M: 'teil', U: 'teil', E: 'teil', V: 'diff' };
  /** Streifenbild: 'ganz' (zwei Teile, Ganzes gesucht) · 'teil' (Ganzes und ein Teil, anderer Teil gesucht) · 'diff' (zwei Streifen, Unterschied gesucht) */
  function strip(kind, big, small) {
    const pct = Math.max(22, Math.min(78, Math.round(100 * small / big)));
    if (kind === 'ganz') return h('div', { class: 'e6-strip', role: 'img', 'aria-label': 'Streifenbild: Teile ' + big + ' und ' + small + ', Ganzes gesucht' }, h('div', { class: 'e6-brace', text: '?' }), h('div', { class: 'e6-bar' }, h('span', { class: 'e6-seg e6-s1', style: 'flex:' + Math.max(big, small * 0.6), text: String(big) }), h('span', { class: 'e6-seg e6-s2', style: 'flex:' + Math.max(small, big * 0.3), text: String(small) })));
    if (kind === 'teil') return h('div', { class: 'e6-strip', role: 'img', 'aria-label': 'Streifenbild: Ganzes ' + big + ', ein Teil ' + small + ', anderer Teil gesucht' }, h('div', { class: 'e6-brace', text: String(big) }), h('div', { class: 'e6-bar' }, h('span', { class: 'e6-seg e6-s1', style: 'flex:' + pct, text: String(small) }), h('span', { class: 'e6-seg e6-s0', style: 'flex:' + (100 - pct), text: '?' })));
    return h('div', { class: 'e6-strip e6-two', role: 'img', 'aria-label': 'Streifenbild: ' + big + ' und ' + small + ' untereinander, Unterschied gesucht' }, h('div', { class: 'e6-bar' }, h('span', { class: 'e6-seg e6-s1', style: 'flex:1', text: String(big) })), h('div', { class: 'e6-bar' }, h('span', { class: 'e6-seg e6-s2', style: 'flex:' + pct, text: String(small) }), h('span', { class: 'e6-seg e6-s0 e6-open', style: 'flex:' + (100 - pct), text: '?' })));
  }
  const skizze = {
    generate(level, lp, rng) {
      const s = situation(level, lp, rng, { types: 'PMVWU' }), kind = SK[s.type]      /* ohne Ergänzen: dort passen zwei Skizzen */, order = rng.shuffle(['ganz', 'teil', 'diff']), v = { term: s.term, r: s.r };
      return { key: 'sk' + s.id + ':' + s.a + ':' + s.b + order[0], prompt: T('sk.p'), data: { s, order, kind, vars: v }, answerType: 'component', solution: kind,
        hints: [hint(1, 'sk.h1', v, {}), hint(2, 'sk.h2.' + kind, v, { show: true })], meta: meta('II', 'verstehen', s) };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, 'WU'.includes(task.data.s.type) && ((task.data.s.type === 'W' && ans !== 'ganz') || (task.data.s.type === 'U' && ans === 'ganz')) ? 'SCHLUESSELWORT' : undefined)),
    brief: ans => ({ ganz: 'Ganzes gesucht', teil: 'Teil gesucht', diff: 'Unterschied gesucht' }[ans] || 'nichts gewählt'),
    solve: task => task.solution,
    label: task => 'Skizze zu Geschichte Nr. ' + task.data.s.id,
    praise: task => T('sk.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, s = d.s, big = Math.max(s.a, s.b), small = Math.min(s.a, s.b);
      mount(stage, ctx);
      // jede Skizze zeigt die Zahlen der Geschichte in ihrer Rolle: Bei „Ganzes gesucht“ sind beide Zahlen Teile
      cur.wrap.append(story(s), cards(d.order.map(k => strip(k, big, small)), false, 'e6-skcard'));
      [...cur.wrap.querySelectorAll('.e6-skcard')].forEach((b, i) => b.setAttribute('aria-label', T('sk.card', { i: i + 1 })));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => (cur.sel.length ? task.data.order[cur.sel[0]] : null)),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.sel = [task.data.order.indexOf(task.solution)]; cur.locked = true; cur.draw(); } },
    resultText: resultText('skizze')
  };

  /* =====================================================================================================
     7  Kapitänsaufgaben (AB II/III): unlösbare Aufgaben erkennen
     ===================================================================================================== */
  const kapitaen = {
    generate(level, lp, rng) {
      const s = situation(level, lp, rng), nein = rng.chance(0.5), q = nein ? noQuestion(s, rng) : s.q, v = { term: s.term, r: s.r };
      return { key: 'ka' + s.id + ':' + s.a + ':' + s.b + (nein ? 'n' : 'j'), prompt: T('ka.p'), data: { s, q, nein, vars: v }, answerType: 'choice', solution: nein ? 'nein' : 'ja',
        choices: [{ value: 'ja', label: T('ka.ja') }, { value: 'nein', label: T('ka.nein') }], hints: [hint(1, 'ka.h1', v, {}), hint(2, 'ka.h2.' + (nein ? 'nein' : 'ja'), v, {})], meta: meta('II', 'verstehen', s) };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, task.data.nein ? 'ALLE_ZAHLEN' : undefined)),
    solve: task => task.solution,
    label: task => (task.data.nein ? 'Kapitänsaufgabe (nicht lösbar)' : 'Lösbare Aufgabe') + ', Geschichte Nr. ' + task.data.s.id,
    praise: task => T('ka.ok.' + task.solution, task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.wrap.append(h('div', { class: 'e6-story' }, h('p', { class: 'e6-text', text: d.s.text }), h('p', { class: 'e6-q', text: d.q }))); },
    resultText: resultText('kapitaen')
  };

  /* =====================================================================================================
     8  Rechengeschichte erfinden (AB III): zu einem Term eine Geschichte aus Bausteinen bauen
     ===================================================================================================== */
  const THINGS = ['Karten', 'Murmeln', 'Sticker', 'Perlen'];
  const erfinden = {
    generate(level, lp, rng) {
      const plus = rng.chance(0.5), a = rng.int(12, 60), b = rng.int(3, a - 4), N = rng.pick(NAMES), ding = rng.pick(THINGS);
      const rows = [
        rng.shuffle([['a', N + ' hat ' + a + ' ' + ding + '.'], ['b', N + ' hat ' + b + ' ' + ding + '.']]),
        rng.shuffle([['plus', N + ' bekommt ' + b + ' ' + ding + ' dazu.'], ['minus', N + ' gibt ' + b + ' ' + ding + ' ab.'], ['minusA', N + ' gibt ' + a + ' ' + ding + ' ab.']]),
        rng.shuffle([['ok', 'Wie viele ' + ding + ' hat ' + N + ' jetzt?'], ['no', 'Wie alt ist ' + N + '?']])
      ];
      const sol = ['a', plus ? 'plus' : 'minus', 'ok'], story = sol.map((x, i) => rows[i].find(r => r[0] === x)[1]).join(' '), v = { term: a + (plus ? ' + ' : ' − ') + b, a, b, story };
      return { key: 'er' + (plus ? 'p' : 'm') + a + ':' + b + N + ding, prompt: T('er.p', v), data: { a, b, plus, rows, vars: v }, answerType: 'component', solution: sol,
        hints: [hint(1, 'er.h1', v, {}), hint(2, 'er.h2', v, { show: true })], meta: { ab: 'III', competence: 'erfinden' } };
    },
    check(task, ans) {
      const a = ans || [], s = task.solution;
      if (s.every((x, i) => a[i] === x)) return res(true);
      return res(false, a[0] === 'a' && a[2] === 'ok' && a[1] !== s[1] && a[1] !== 'minusA' ? 'SCHLUESSELWORT' : a[2] === 'no' ? 'ANTWORT_FEHLT' : undefined);
    },
    brief: (ans, task) => (ans || []).map((x, i) => (task.data.rows[i].find(r => r[0] === x) || [0, '–'])[1]).join(' '),
    solve: task => task.solution,
    label: task => 'Geschichte erfinden zu ' + task.data.vars.term,
    praise: task => T('er.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.pick = [null, null, null];
      const groups = d.rows.map((row, ri) => { const btns = row.map(r => h('button', { type: 'button', class: 'btn e6-brick', 'aria-pressed': 'false', text: r[1], onclick: () => { if (cur.locked) return; cur.pick[ri] = r[0]; cur.draw(); } })); return { row, btns }; });
      cur.draw = () => groups.forEach((gp, ri) => gp.btns.forEach((b, i) => { const on = gp.row[i][0] === cur.pick[ri]; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('is-sel', on); }));
      cur.wrap.append(h('div', { class: 'e6-term', text: d.vars.term }), ...groups.map((gp, ri) => h('div', { class: 'e6-brickrow', role: 'group', 'aria-label': T('er.row' + (ri + 1)) }, h('span', { class: 'e6-rowlabel', text: T('er.row' + (ri + 1)) }), gp.btns)));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.pick.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.pick = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('erfinden')
  };

  /* =====================================================================================================
     9  Schätz-Forscher / Fermi (Fuchs, AB III): offene Schätzaufgaben mit Begründungsschritten
     ===================================================================================================== */
  /** Frage, Annahmen [Bezeichnung, vernünftiger Wert, zwei unvernünftige Werte], Dinge ohne Belang */
  const FERMI = [
    { q: 'Wie viele Brötchen isst eine Schule in einer Woche?', f: [['Kinder an der Schule', 200, [20, 20000]], ['Brötchen je Kind am Tag', 1, [20, 100]], ['Schultage in der Woche', 5, [2, 30]]], no: ['Farbe der Brötchentüte', 'Name der Schule', 'Wetter am Montag'] },
    { q: 'Wie viele Schritte gehst du in einer Woche auf dem Schulweg?', f: [['Schritte für einen Weg', 1000, [10, 1000000]], ['Wege am Tag', 2, [20, 50]], ['Schultage in der Woche', 5, [1, 50]]], no: ['Farbe der Schuhe', 'Name der Straße', 'Gewicht des Schulranzens'] },
    { q: 'Wie viele Bücher stehen in einer Schulbücherei?', f: [['Regale', 10, [1000, 100000]], ['Bretter je Regal', 5, [100, 500]], ['Bücher je Brett', 30, [3000, 1]]], no: ['Farbe der Regale', 'Name der Bücherei', 'Uhrzeit der Pause'] },
    { q: 'Wie viele Minuten putzt du in einem Monat die Zähne?', f: [['Minuten für einmal Putzen', 3, [60, 300]], ['Mal am Tag', 2, [20, 50]], ['Tage im Monat', 30, [3, 300]]], no: ['Farbe der Zahnbürste', 'Geschmack der Zahnpasta', 'Größe des Spiegels'] },
    { q: 'Wie viele Gläser Wasser trinkt eine Klasse an einem Schultag?', f: [['Kinder in der Klasse', 25, [2, 2500]], ['Gläser je Kind am Vormittag', 2, [40, 100]], ['Schultage', 1, [10, 30]]], no: ['Farbe der Gläser', 'Name der Lehrerin', 'Größe des Klassenraums'] }
  ];
  const FO = ['annahme', 'rechne', 'warum', 'finde', 'bereich'];
  const big = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const fermi = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), ti = rng.int(0, FERMI.length - 1), F = FERMI[ti], r = F.f.reduce((p, x) => p * x[1], 1), mt = { ab: 'III', competence: 'forschen' };
      const list = F.f.map(x => x[0] + ' ' + x[1]).join(', '), calc = F.f.map(x => x[1]).join(' · '), v = { q: F.q, list, calc, r: big(r) };
      if (kind === 'annahme') {
        const fi = rng.int(0, 2), f = F.f[fi], opts = rng.shuffle([['a', f[1]], ['b', f[2][0]], ['c', f[2][1]]]), vv = Object.assign({ label: f[0], val: big(f[1]) }, v);
        return { key: 'an' + ti + ':' + fi + opts[0][0], kind, prompt: T('fe.annahme.p', vv), data: { ti, vars: vv }, answerType: 'choice', solution: 'a', choices: opts.map(o => ({ value: o[0], label: 'ungefähr ' + big(o[1]) })), hints: [hint(1, 'fe.annahme.h1', vv, {}), hint(2, 'fe.annahme.h2', vv, {})], meta: mt };
      }
      if (kind === 'rechne') return { key: 're' + ti, kind, prompt: T('fe.rechne.p', v), data: { ti, r, vars: v }, answerType: 'number', solution: r, maxLen: 5, hints: [hint(1, 'fe.rechne.h1', v, {}), hint(2, 'fe.rechne.h2', v, {})], meta: mt };
      if (kind === 'warum') { const order = rng.shuffle(['a', 'b', 'c']); return { key: 'wa' + ti + order.join(''), kind, prompt: T('fe.warum.p', v), data: { ti, vars: v }, answerType: 'choice', solution: 'a', choices: order.map(o => ({ value: o, label: T('fe.warum.' + o) })), hints: [hint(1, 'fe.warum.h1', v, {}), hint(2, 'fe.warum.h2', v, {})], meta: mt }; }
      if (kind === 'finde') {
        const items = rng.shuffle(F.f.map(x => ({ t: x[0], ok: true })).concat(F.no.map(t => ({ t, ok: false })))), sol = items.map((it, i) => (it.ok ? i : -1)).filter(i => i >= 0), vv = Object.assign({}, v, { list: sol.map(i => items[i].t).join(', ') });
        return { key: 'fi' + ti + ':' + items.map(i => (i.ok ? 1 : 0)).join(''), kind, prompt: T('fe.finde.p', vv), data: { ti, items, vars: vv }, answerType: 'component', solution: sol, hints: [hint(1, 'fe.finde.h1', vv, {}), hint(2, 'fe.finde.h2', vv, { show: true })], meta: mt };
      }
      const opts = rng.shuffle([['a', r], ['b', Math.max(1, Math.round(r / 100))], ['c', r * 100]]);
      return { key: 'be' + ti + opts[0][0], kind, prompt: T('fe.bereich.p', v), data: { ti, r, vars: v }, answerType: 'choice', solution: 'a', choices: opts.map(o => ({ value: o[0], label: 'ungefähr ' + big(o[1]) })), hints: [hint(1, 'fe.bereich.h1', v, {}), hint(2, 'fe.bereich.h2', v, {})], meta: mt };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'rechne') return res(Number(ans) === task.solution);
      if (k === 'finde') { const s = task.solution; return ans.length === s.length && ans.every((x, i) => x === s[i]) ? res(true) : res(false, ans.length === task.data.items.length ? 'ALLE_ZAHLEN' : undefined); }
      return res(ans === 'a');
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => task.data.items[i].t).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => ({ annahme: 'Annahme wählen: ', rechne: 'Mit Annahmen rechnen: ', warum: 'Begründe das Schätzen: ', finde: 'Finde alle nötigen Angaben: ', bereich: 'Größenordnung: ' }[task.kind]) + FERMI[task.data.ti].q,
    praise: task => T('fe.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => fermi.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, F = FERMI[d.ti];
      mount(stage, ctx);
      cur.wrap.append(h('div', { class: 'e6-story' }, h('p', { class: 'e6-q', text: F.q })));
      if (task.kind === 'finde') cur.wrap.append(cards(d.items.map(it => it.t), true));
      else if (task.kind !== 'annahme' && task.kind !== 'warum') cur.wrap.append(h('ul', { class: 'e6-assume' }, F.f.map(x => h('li', {}, h('span', { text: x[0] }), h('span', { class: 'e6-price', text: big(x[1]) })))));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('fermi')
  };

  /* =====================================================================================================
     Erweiterung 1.1 (W-E6): Stufe K4 bis 1 000 000 mit allen Größen (auch Hohlmaße), Zuordnungstabelle (Proportionalität),
     Rückwärts-Pfeilkette, Fuchs-Formate „Was musst du noch wissen?“ und „Stimmt etwas nicht?“, Rechner zuschaltbar (Q9)
     ===================================================================================================== */
  let forced = {};
  const setting = (k, def) => { if (k in forced) return forced[k]; try { const a = LA.profiles.settings.app; return a && a[k] != null ? a[k] : def; } catch (e) { return def; } };
  const F = n => LA.fmt(n);
  const nm2 = rng => rng.shuffle(NAMES).slice(0, 2);
  /** Sachaufgaben bis 1 000 000: Zahlen, Rechnung, Einheit; step = Zwischenergebnis bei zwei Schritten */
  const GROSS = {
    lkw: rng => { const a = 10 * rng.int(20, 60), b = rng.int(50, 300); return { a, b, r: a * b, unit: 'km', term: F(a) + ' · ' + b }; },
    wasser: rng => { const a = 1000 * rng.int(300, 900), b = 1000 * rng.int(50, Math.floor(a / 1000) - 50); return { a, b, r: a - b, unit: 'l', term: F(a) + ' − ' + F(b) }; },
    kartoffeln: rng => { const b = rng.pick([25, 50]), n = rng.int(100, 2000), a = b * n; return { a, b, r: n, unit: null, term: F(a) + ' : ' + b }; },
    auto: rng => { for (;;) { const c = rng.pick([12, 24, 36, 48]), q = 10 * rng.int(20, 90), b = 1000 * rng.int(2, 9), a = b + c * q; if (a <= 60000) return { a, b, c, r: q, unit: '€', step: a - b, term: '(' + F(a) + ' − ' + F(b) + ') : ' + c }; } },
    zug: rng => { const a = rng.int(40, 90), b = rng.int(20, 60); return { a, b, r: a * b, unit: 't', term: b + ' · ' + a }; },
    saft: rng => { const a = 10 * rng.int(10, 200); return { a, b: 250, r: a * 4, unit: null, term: F(a * 1000) + ' ml : 250 ml' }; },
    stadt: rng => { const a = 1000 * rng.int(300, 990) + rng.int(0, 999), b = 1000 * rng.int(50, 290) + rng.int(0, 999); return { a, b, r: a - b, unit: null, term: F(a) + ' − ' + F(b) }; },
    flug: rng => { const a = 100 * rng.int(20, 95), b = rng.int(10, 50); return { a, b, r: 2 * a * b, unit: 'km', step: 2 * a, term: '2 · ' + F(a) + ' · ' + b }; }
  };
  const GK = Object.keys(GROSS);
  const UNITS6 = ['€', 'km', 'm', 'kg', 't', 'l', 'ml'];
  const gross = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(lp === 'F' ? ['lkw', 'wasser', 'kartoffeln', 'zug', 'stadt'] : GK), n = GROSS[kind](rng), [N, Mn] = nm2(rng);
      const v = { N, M: Mn, a: F(n.a), b: F(n.b), c: n.c, r: F(n.r), term: n.term, z: n.step != null ? F(n.step) : '' };
      const units = n.unit ? rng.shuffle([n.unit].concat(rng.shuffle(UNITS6.filter(u => u !== n.unit)).slice(0, 2))) : [];
      return { key: 'gr' + kind + n.a + ':' + n.b + ':' + (n.c || ''), kind, prompt: T('gr.p'), data: { n, units, text: T('gr.t.' + kind, v), q: T('gr.q.' + kind, v), ans: T('gr.a.' + kind, v), vars: v }, answerType: 'component', solution: { n: n.r, unit: n.unit },
        hints: [hint(1, n.step != null ? 'gr.h1.zwei' : 'gr.h1', v, {}), hint(2, 'gr.h2', v, {})], meta: { ab: n.step != null ? 'II' : 'I', competence: 'loesen' } };
    },
    check(task, ans) {
      const d = task.data.n, a = ans || {};
      if (a.n === d.r) return !d.unit || a.unit === d.unit ? res(true) : res(false, 'EINHEIT_FEHLT');
      if (d.step != null && a.n === d.step) return res(false, 'ANTWORT_FEHLT');
      return res(false);
    },
    brief: ans => F((ans || {}).n) + ((ans || {}).unit ? ' ' + ans.unit : ''),
    solve: task => task.solution,
    label: task => 'Bis 1 000 000 (' + task.kind + '): ' + task.data.vars.term,
    praise: task => T('gr.ok', task.data.vars),
    variant: (task, rng, lp) => gross.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, parts = d.ans.split('___');
      mount(stage, ctx);
      cur.target = h('span', { class: 'e6-slot' }); cur.unit = null;
      cur.unitSpot = h('span', { class: 'e6-unitspot', text: d.n.unit ? '…' : '' });
      cur.wrap.append(h('div', { class: 'e6-story' }, h('p', { class: 'e6-text', text: d.text }), h('p', { class: 'e6-q', text: d.q })), h('p', { class: 'e6-answer' }, parts[0], cur.target, d.n.unit ? cur.unitSpot : null, parts[1] || ''));
      const chips = d.units.map(u => h('button', { type: 'button', class: 'btn e6-unit', 'aria-pressed': 'false', text: u, onclick: () => { if (cur.locked) return; cur.unit = cur.unit === u ? null : u; cur.drawUnits(); } }));
      cur.drawUnits = () => { chips.forEach((b, i) => { const on = d.units[i] === cur.unit; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('is-sel', on); }); if (d.n.unit) cur.unitSpot.textContent = ' ' + (cur.unit || '…'); };
      if (chips.length) cur.wrap.append(h('div', { class: 'e6-units', role: 'group' }, chips));
      if (setting('rechner', false)) {
        // als schwebendes Fenster, damit Aufgabe und Ziffernblock sichtbar bleiben
        const inner = h('div', { class: 'e6-calcbody' }), box = h('div', { class: 'e6-calc', role: 'dialog', 'aria-label': T('gr.rechner'), hidden: true }, inner);
        const toggle = () => { box.hidden = !box.hidden; tg.setAttribute('aria-expanded', String(!box.hidden)); if (!cur.calc) cur.calc = new LA.Calculator(inner, { enabled: true, onUse: e => { LA.app.calcUsed = (LA.app.calcUsed || 0) + 1; LA.app.lastCalc = e; } }); };
        const tg = h('button', { type: 'button', class: 'btn e6-calctoggle', text: T('gr.rechner'), 'aria-expanded': 'false', onclick: toggle });
        box.prepend(h('button', { type: 'button', class: 'btn e6-calcclose', text: T('gr.schliessen'), onclick: toggle }));
        cur.zone.append(tg); document.body.append(box); ctx.onLeave(() => box.remove());
      }
    },
    input(entry, task, submit) {
      const api = cellInput(entry, n => submit({ n, unit: cur.unit }), 7, cur.target);
      api.solution = t => { api.fillNumber(t.data.n.r); cur.unit = t.data.n.unit || null; cur.drawUnits(); };
      const lock = api.lock; api.lock = () => { cur.locked = true; if (lock) lock(); };
      return api;
    },
    resultText: resultText('gross')
  };

  /** Zuordnungstabelle (Proportionalität): über die Einheit (1 Stück) zur gesuchten Menge – informeller Dreisatz */
  const ZUO = [['hefte', 'Hefte', '€'], ['aepfel', 'kg Äpfel', '€'], ['tropfen', 'Minuten', 'ml'], ['fahrt', 'Stunden', 'km'], ['saft', 'Flaschen', 'l'], ['kekse', 'Packungen', 'Kekse']];
  const tabelle = {
    generate(level, lp, rng) {
      for (;;) {
        const [id, what, unit] = rng.pick(ZUO), u = id === 'fahrt' ? 10 * rng.int(4, 9) : id === 'kekse' ? rng.pick([12, 15, 20, 24]) : rng.int(2, 9), n0 = rng.int(2, 5), n1 = rng.int(lp === 'F' ? 2 : 6, lp === 'F' ? 10 : 12);
        if (n1 === n0 || n1 === 1) continue;
        const v = { n0, n1, w: what, u, p0: F(n0 * u), p1: F(n1 * u), e: unit, add: F(n0 * u + (n1 - n0)) };
        return { key: 'tb' + id + u + ':' + n0 + ':' + n1, kind: id, prompt: T('tb.p.' + id, v), data: { id, u, n0, n1, unit, what, vars: v }, answerType: 'component', solution: [u, n1 * u],
          hints: [hint(1, 'tb.h1', v, {}), hint(2, 'tb.h2', v, {})], meta: { ab: 'II', competence: 'loesen' } };
      }
    },
    check(task, ans) {
      const d = task.data, a = ans || [];
      if (a[1] === d.n1 * d.u) return a[0] === d.u ? res(true) : res(false);
      if (a[1] === d.n0 * d.u + (d.n1 - d.n0)) return res(false, 'ZUORDNUNG_ADDITIV');
      return res(false);
    },
    brief: ans => (ans || []).join(' / '),
    solve: task => task.solution,
    label: task => 'Tabelle: ' + task.data.n0 + ' → ' + task.data.vars.p0 + ', ' + task.data.n1 + ' → ?',
    praise: task => T('tb.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data; mount(stage, ctx);
      cur.cells = [h('span', { class: 'e6-slot' }), h('span', { class: 'e6-slot' })];
      const row = (a, b, cls) => h('tr', { class: cls || '' }, h('td', { text: a }), h('td', {}, b));
      cur.wrap.append(h('table', { class: 'e6-ztab' }, h('thead', {}, h('tr', {}, h('th', { text: d.what }), h('th', { text: d.unit }))),
        h('tbody', {}, row(String(d.n0), d.vars.p0), row('1', cur.cells[0], 'is-step'), row(String(d.n1), cur.cells[1]))));
      cur.wrap.append(h('p', { class: 'e6-hinttxt', text: T('tb.tipp', d.vars) }));
    },
    input(entry, task, submit) {
      const tpl = [['_'], ['_']]; tpl.maxLen = 4;
      const api = LA.inputs.slots(entry, 2, rows => submit(rows.map(r => r[0])), null, tpl), box = entry.querySelector('.slots'), slots = [...box.querySelectorAll('.slot')];
      slots.forEach((sl, i) => cur.cells[i].replaceChildren(sl)); box.hidden = true;
      const sol = api.solution; api.solution = t => sol(t.solution.map(x => [x]));
      api.mark = k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); };
      return api;
    },
    resultText: resultText('tabelle')
  };

  /** Rückwärts-Pfeilkette: Startzahl gesucht; Operationen rückwärts mit der Umkehraufgabe */
  const OPS = { add: (x, k) => x + k, sub: (x, k) => x - k, mul: (x, k) => x * k, div: (x, k) => x / k };
  const INV = { add: 'sub', sub: 'add', mul: 'div', div: 'mul' }, SYM = { add: '+', sub: '−', mul: '·', div: ':' };
  const rueckwaerts = {
    generate(level, lp, rng) {
      for (;;) {
        const kind = rng.pick(['zahl', 'geld']), n = lp === 'F' ? 2 : rng.int(2, 3), ops = [];
        for (let i = 0; i < n; i++) { const o = kind === 'geld' ? rng.pick(['add', 'sub']) : rng.pick(['add', 'sub', 'mul', 'div']); ops.push([o, o === 'mul' || o === 'div' ? rng.pick([2, 3, 4]) : rng.int(3, 25)]); }
        const start = rng.int(kind === 'geld' ? 10 : 2, kind === 'geld' ? 60 : 40), vals = [start];
        let ok = true; for (const [o, k] of ops) { const x = OPS[o](vals[vals.length - 1], k); if (!Number.isInteger(x) || x <= 0 || x > 500) ok = false; vals.push(x); }
        if (!ok) continue;
        const end = vals[vals.length - 1]; let fwd = end; for (const [o, k] of ops.slice().reverse()) fwd = OPS[o](fwd, k);
        const [N] = nm2(rng), words = ops.map(([o, k]) => T('rw.' + kind + '.' + o, { k })).join(', ');
        const v = { N, words, end: F(end), start, chain: ops.map(([o, k]) => SYM[o] + ' ' + k).join(' → '), back: ops.slice().reverse().map(([o, k]) => SYM[INV[o]] + ' ' + k).join(' → ') };
        return { key: 'rw' + kind + start + ops.map(x => x.join('')).join(''), kind, prompt: T('rw.p.' + kind, v), data: { ops, vals, end, fwd: Number.isInteger(fwd) && fwd > 0 ? fwd : null, vars: v }, answerType: 'number', solution: start, maxLen: 3,
          hints: [hint(1, 'rw.h1', v, { back: true }), hint(2, 'rw.h2', v, { back: true, show: true })], meta: { ab: 'II', competence: 'loesen' } };
      }
    },
    check: (task, ans) => { const a = Number(ans), d = task.data; return a === task.solution ? res(true) : res(false, d.fwd != null && a === d.fwd && d.fwd !== task.solution ? 'VORWAERTS' : undefined); },
    solve: task => task.solution,
    label: task => 'Rückwärts: ? ' + task.data.vars.chain + ' = ' + task.data.end,
    praise: task => T('rw.ok', task.data.vars),
    chain(task, mode) {
      const d = task.data, box = (txt, cls) => h('span', { class: 'e6-rbox ' + (cls || ''), text: txt });
      const kids = [box(mode === 2 ? String(d.vals[0]) : '?', 'is-start')];
      d.ops.forEach(([o, k], i) => { kids.push(h('span', { class: 'e6-rarrow' }, h('span', { class: 'e6-rop', text: SYM[o] + ' ' + k }), mode ? h('span', { class: 'e6-rinv', text: '← ' + SYM[INV[o]] + ' ' + k }) : null)); kids.push(box(i === d.ops.length - 1 ? F(d.end) : mode === 2 ? String(d.vals[i + 1]) : '', i === d.ops.length - 1 ? 'is-end' : '')); });
      return h('div', { class: 'e6-rchain', role: 'img', 'aria-label': T('rw.aria', d.vars) }, kids);
    },
    render(stage, task, ctx) { mount(stage, ctx); cur.chainHost = h('div', { class: 'e6-rhost' }, rueckwaerts.chain(task, 0)); cur.wrap.append(cur.chainHost); },
    applyHint(hi, task) { const a = hi.action || {}; if (a.back) cur.chainHost.replaceChildren(rueckwaerts.chain(task, a.show ? 2 : 1)); },
    afterOk(task) { cur.chainHost.replaceChildren(rueckwaerts.chain(task, 2)); },
    resultText: resultText('rueckwaerts')
  };

  /** Fuchs: Was musst du noch wissen? · Stimmt etwas nicht? */
  const FEHLT = [
    ['hefte', ['preis', 'alter', 'farbe']], ['kino', ['eintritt', 'uhr', 'film']], ['weg', ['tempo', 'schuhe', 'wetter']], ['pizza', ['stuecke', 'belag', 'ofen']],
    ['zaun', ['laenge', 'farbe2', 'nachbar']], ['bus', ['plaetze', 'fahrer', 'nummer']], ['tank', ['verbrauch', 'marke', 'sitze']], ['beet', ['abstand', 'blume', 'giessen']]
  ];
  const fehlt = {
    generate(level, lp, rng) {
      const [id, opts] = rng.pick(FEHLT), [N] = nm2(rng), x = rng.int(3, 9), order = rng.shuffle(opts.slice()), v = { N, x };
      return { key: 'fe' + id + x + order.join(''), kind: id, prompt: T('fw.p'), data: { id, text: T('fw.t.' + id, v), q: T('fw.q.' + id, v), vars: v }, answerType: 'choice', solution: opts[0],
        choices: order.map(o => ({ value: o, label: T('fw.o.' + o, v) })), hints: [hint(1, 'fw.h1', v, {}), hint(2, 'fw.h2.' + id, v, {})], meta: { ab: 'III', competence: 'verstehen' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false)),
    solve: task => task.solution,
    label: task => 'Was fehlt? ' + task.kind,
    praise: task => T('fw.ok', Object.assign({ o: T('fw.o.' + task.solution, task.data.vars) }, task.data.vars)),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'e6-story' }, h('p', { class: 'e6-text', text: task.data.text }), h('p', { class: 'e6-q', text: task.data.q }))); },
    resultText: resultText('fehlt')
  };
  const WID = ['klasse', 'geld', 'zeit', 'alter', 'kugeln'];
  const widerspruch = {
    generate(level, lp, rng) {
      const id = rng.pick(WID), bad = rng.chance(0.55), [N, Mn] = nm2(rng);
      let v;
      if (id === 'klasse') { const m = rng.int(10, 15), j = rng.int(9, 14), t = m + j + (bad ? rng.pick([-1, 1, 2]) : 0); v = { m, j, t }; }
      else if (id === 'geld') { const g = 5 * rng.int(4, 10), a = rng.int(3, 9), b = rng.int(3, 9), r = g - a - b + (bad ? rng.pick([-2, 1, 3]) : 0); v = { g, a, b, r }; }
      else if (id === 'zeit') { const s = rng.int(8, 10), d = rng.int(2, 4), e = s + d + (bad ? rng.pick([-1, 1]) : 0); v = { s, d, e }; }
      else if (id === 'alter') { const a = rng.int(7, 10), b = rng.int(2, 5), c = a - b + (bad ? rng.pick([1, 2, -1]) : 0); v = { a, b, c }; }
      else { const r = rng.int(5, 12), b2 = rng.int(5, 12), t = r + b2 + (bad ? rng.pick([-1, 2]) : 0), x = r + b2 === t ? rng.int(1, r - 1) : 0; v = { r, b: b2, t }; void x; }
      Object.assign(v, { N, M: Mn });
      return { key: 'wi' + id + JSON.stringify(v), kind: id, prompt: T('wd.p'), data: { id, bad, text: T('wd.t.' + id, v), vars: v }, answerType: 'choice', solution: bad ? 'nein' : 'ja',
        choices: [{ value: 'ja', label: T('wd.ja') }, { value: 'nein', label: T('wd.nein') }], hints: [hint(1, 'wd.h1', v, {}), hint(2, 'wd.h2.' + id, v, {})], meta: { ab: 'III', competence: 'verstehen' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, task.solution === 'nein' ? 'WIDERSPRUCH' : undefined)),
    solve: task => task.solution,
    label: task => 'Widerspruch? ' + task.kind + ' (' + (task.data.bad ? 'ja' : 'nein') + ')',
    praise: task => T(task.data.bad ? 'wd.ok.nein' : 'wd.ok.ja', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(h('div', { class: 'e6-story' }, h('p', { class: 'e6-text', text: task.data.text }))); },
    resultText: resultText('widerspruch')
  };

  LA.app = { setSetting(k, v) { if (v === undefined) delete forced[k]; else forced[k] = v; }, modes: { zuordnen, wichtig, frage, fra, zwei, skizze, kapitaen, erfinden, fermi, gross, tabelle, rueckwaerts, fehlt, widerspruch }, DB, TYPES, LEVEL_TYPES, situation, nums, infoTask, fill, FERMI, NOQ, NOISE, GROSS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
