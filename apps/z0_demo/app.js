/* z0_demo – Demo-App für den Kern. Ein Modus „Zahl eintippen“:
   Ein Zahlwort wird gezeigt (und vorgelesen), das Kind tippt die Zahl. Typische Fehler: Zahlendreher (siebenundvierzig → 74).
   F/Standard: Zahlwort → Zahl. Forscher (Fuchs): zusätzlich Nachbarzahlen, 10 mehr/weniger, Zehner und Einer vertauschen. */
(function (g) {
  'use strict';
  const LA = g.LA;
  const zw = n => LA.speech.zahlwort(n);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const ZR = { 1: 10, 2: 20, 3: 100, 4: 100 };

  /* ---------- Zahlen und Aufgabenarten je Stufe ---------- */
  function baseNumber(level, rng) {
    if (level === 1) return rng.int(1, 10);
    if (level === 2) return rng.chance(0.8) ? rng.int(11, 20) : rng.int(1, 10);
    if (level === 3) return 10 * rng.int(1, 10);
    let n; do { n = rng.int(21, 99); } while (n % 10 === 0);
    return n;
  }
  /* Forscher-Aufgaben: [Art, kleinste Ausgangszahl, größte Ausgangszahl, Schrittweite] – Ergebnis bleibt im Zahlenraum der Stufe. */
  const FUCHS = {
    1: [['nach', 1, 9, 1], ['vor', 1, 10, 1]],
    2: [['nach', 9, 19, 1], ['vor', 11, 20, 1]],
    3: [['zehnmehr', 10, 90, 10], ['zehnweniger', 20, 100, 10]],
    4: [['nach', 21, 98, 1], ['vor', 21, 99, 1], ['zehnmehr', 21, 89, 1], ['zehnweniger', 21, 99, 1], ['dreher', 21, 98, 1]]
  };
  const swapDigits = n => (n % 10) * 10 + Math.floor(n / 10);
  const solve = { wort: b => b, nach: b => b + 1, vor: b => b - 1, zehnmehr: b => b + 10, zehnweniger: b => b - 10, dreher: swapDigits };

  /** Zahlwort in Teile zerlegen: [{text, role: 'E'|'Z'|'H'|'', digit}] in Sprechreihenfolge. */
  function wordParts(n) {
    const z = Math.floor(n / 10), e = n % 10, w = zw(n);
    if (n === 100) return [{ text: w, role: 'H', digit: 1 }];
    if (n <= 12) return [{ text: w, role: '', digit: n }];
    if (n < 20) return [{ text: w.slice(0, -4), role: 'E', digit: e }, { text: 'zehn', role: 'Z', digit: 1 }];
    if (e === 0) return [{ text: w, role: 'Z', digit: z }];
    const tens = zw(z * 10);
    return [{ text: w.slice(0, w.length - tens.length - 3), role: 'E', digit: e }, { text: 'und', role: '', digit: null }, { text: tens, role: 'Z', digit: z }];
  }
  const shape = n => (n === 100 ? 'hundert' : n <= 12 ? 'small' : n < 20 ? 'teen' : n % 10 === 0 ? 'tens' : 'ze');

  function makeTask(level, kind, b) {
    const s = solve[kind](b), w = zw(b), z = Math.floor(b / 10), e = b % 10;
    const vars = { wort: w, Wort: cap(w), n: b, b, s, z, e, teil: wordParts(b)[0].text };
    const sh = shape(b);
    const hints = kind === 'wort'
      ? [{ stage: 1, text: LA.t('h1.' + sh, vars), action: { show: sh === 'small' ? 'dots' : 'parts' } },
         { stage: 2, text: LA.t('h2.' + sh, vars), action: { show: sh === 'small' ? 'dots+n' : 'table' } }]
      : [{ stage: 1, text: LA.t('h1.fuchs', vars), action: { show: 'base' } },
         { stage: 2, text: LA.t('h2.' + kind, vars), action: { show: 'step' } }];
    const prompt = LA.t('p.' + kind);
    return {
      key: kind + '-' + b, kind, prompt, say: prompt + ' ' + w,
      data: { n: b, wort: w, shape: sh, vars },
      answerType: 'number', solution: s, maxLen: 3, hints,
      meta: { ab: kind === 'wort' ? 'I' : 'II', competence: kind === 'wort' ? 'zahlwort' : 'zahlbeziehung' }
    };
  }

  function generate(level, lp, rng, forceKind) {
    let kind = forceKind || 'wort';
    if (!forceKind && lp === 'Fuchs' && !rng.chance(0.25)) kind = rng.pick(FUCHS[level])[0];
    if (kind === 'wort') return makeTask(level, 'wort', baseNumber(level, rng));
    const [, lo, hi, step] = FUCHS[level].find(k => k[0] === kind);
    let b;
    do { b = lo + step * rng.int(0, Math.floor((hi - lo) / step)); }
    while (kind === 'dreher' && (b % 10 === 0 || b % 11 === 0));     // Einer ≠ 0 und Zehner ≠ Einer
    return makeTask(level, kind, b);
  }

  /** Prüfung mit Fehlertyp-Erkennung (Codes im Manifest). */
  function check(task, answer) {
    const s = task.solution, b = task.data.n, a = Number(answer);
    if (a === s) return { ok: true };
    let errorCode;
    const z = Math.floor(s / 10), e = s % 10;
    if (task.kind !== 'dreher' && s >= 12 && s <= 99 && e !== 0 && a === swapDigits(s)) errorCode = 'DREHER';
    else if (s > 20 && s < 100 && e !== 0 && (a === Number('' + e + z * 10) || a === Number('' + z * 10 + e))) errorCode = 'WIE_GESPROCHEN';
    else if (s >= 20 && s % 10 === 0 && a === s / 10) errorCode = 'ZEHNER_ALS_EINER';
    else if ((task.kind === 'nach' && a === b - 1) || (task.kind === 'vor' && a === b + 1)) errorCode = 'NACHBAR_RICHTUNG';
    else if (Math.abs(a - s) === 1) errorCode = 'Z±1';
    else if (Math.abs(a - s) === 10) errorCode = 'Z±10';
    return errorCode ? { ok: false, errorCode } : { ok: false };
  }

  /* ---------- Darstellung ---------- */
  const h = (...a) => LA.h(...a);

  function wordEl(n, split) {
    const el = h('span', { class: 'word' });
    if (!split) { el.textContent = zw(n); return el; }
    const names = { E: 'E', Z: 'Z', H: 'H' };
    for (const p of wordParts(n)) {
      const part = h('span', { class: 'part part-' + (p.role || 'x'), text: p.text });
      if (p.role) part.append(h('small', { text: p.digit + ' ' + names[p.role] }));
      el.append(part);
    }
    return el;
  }
  /** Stellentafel (H) Z E mit Buchstaben und Farben – Farbe ist nie die einzige Information. */
  function placeTable(n) {
    const digits = String(n).split(''), roles = ['H', 'Z', 'E'].slice(3 - digits.length);
    const full = { H: LA.t('label.hunderter'), Z: LA.t('label.zehner'), E: LA.t('label.einer') };
    return h('table', { class: 'pv', 'aria-label': roles.map((r, i) => digits[i] + ' ' + full[r]).join(', ') },
      h('thead', {}, h('tr', {}, roles.map(r => h('th', { class: 'pv-' + r, scope: 'col', title: full[r], text: r })))),
      h('tbody', {}, h('tr', {}, digits.map(d => h('td', { text: d })))));
  }
  /** Punktebild mit Fünferstruktur (Lücke nach 5, zweite Reihe ab 11). */
  function dots(n) {
    const R = 10, D = 26, GAP = 12, cols = Math.min(n, 10), rows = Math.ceil(n / 10);
    const x = i => 14 + (i % 10) * D + ((i % 10) >= 5 ? GAP : 0), y = i => 14 + Math.floor(i / 10) * D;
    const w = 28 + (cols - 1) * D + (cols > 5 ? GAP : 0), ht = 28 + (rows - 1) * D;
    let s = '';
    for (let i = 0; i < n; i++) s += '<circle cx="' + x(i) + '" cy="' + y(i) + '" r="' + R + '" fill="#3f72af" stroke="#1f4777" stroke-width="2"/><circle cx="' + x(i) + '" cy="' + y(i) + '" r="5" fill="none" stroke="#fff" stroke-width="1.6"/>';
    const el = h('div', { role: 'img', 'aria-label': n + ' Punkte' });
    el.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" class="dots" viewBox="0 0 ' + w + ' ' + ht + '" style="width:' + (w / 13) + 'rem;max-width:100%">' + s + '</svg>';
    return el;
  }
  const eq = text => h('span', { class: 'eq', text });

  function render(stage, task, ctx) {
    const card = h('div', { class: 'wordcard' }, wordEl(task.data.n, false), ctx.speech.button(task.data.wort));
    stage.append(card, h('div', { class: 'helpzone', 'aria-live': 'polite' }));
  }

  function applyHint(hint, task, ctx) {
    const stage = ctx.stage, zone = stage.querySelector('.helpzone'), word = stage.querySelector('.word');
    const n = task.data.n, show = (hint.action || {}).show;
    const split = ctx.settings.wortTeile !== false;
    if (!zone || !show) return;
    if (show === 'dots') zone.replaceChildren(dots(n));
    if (show === 'dots+n') zone.replaceChildren(dots(n), eq('= ' + n));
    if (show === 'parts' || show === 'table') word.replaceWith(wordEl(n, split));
    if (show === 'table') zone.replaceChildren(placeTable(n));
    if (show === 'base') zone.replaceChildren(eq(String(n)));
    if (show === 'step') {
      const s = task.solution;
      if (task.kind === 'dreher') zone.replaceChildren(placeTable(n), placeTable(s));
      else zone.replaceChildren(eq(n + (s > n ? ' + ' : ' − ') + Math.abs(s - n) + ' = ' + s));
    }
  }

  function praise(task) {
    return LA.t('ok.' + (task.kind === 'wort' ? task.data.shape : task.kind), task.data.vars);
  }
  const KIND_LABEL = { nach: 'nach ', vor: 'vor ', zehnmehr: '10 mehr als ', zehnweniger: '10 weniger als ', dreher: 'Zehner/Einer tauschen: ' };

  /* ---------- Werkzeug (werkzeug=1): Zahl eintippen → Zahlwort und Stellentafel ---------- */
  function tool(box, ctx) {
    const out = h('div', { class: 'tool-out' }, h('p', { class: 'prompt', text: LA.t('tool.prompt') }));
    const card = h('div', { class: 'tool-card' });
    out.append(card);
    const inp = h('div', { class: 'tool-in' });
    box.append(out, inp);
    const np = new LA.Numpad(inp, { maxLen: 3, okLabel: LA.t('tool.show'), onOk: n => {
      const w = zw(n);
      card.replaceChildren(h('div', { class: 'wordcard' }, wordEl(n, n <= 100 && ctx.settings.wortTeile !== false), ctx.speech.button(w)), h('div', { class: 'helpzone' }, placeTable(n)));
      ctx.speech.speak(w);
      np.stale = true;
    } });
    LA.shell.numpad = np;
  }

  LA.app = {
    wordParts, shape, ZR, FUCHS,           // für Tests
    tool,
    modes: {
      tippen: {
        generate, check, render, applyHint, praise,
        variant: (task, rng, lp) => generate(task.level, lp, rng, task.kind),     // Wiederholung: gleiche Art, andere Zahl
        example: (level, lp, rng) => makeTask(level, 'wort', baseNumber(level, rng)),
        label: task => (KIND_LABEL[task.kind] || '') + task.data.wort,
        resultText: sum => LA.t('res.' + sum.stars)
      }
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
