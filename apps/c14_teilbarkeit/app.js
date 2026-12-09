/* C14 Teiler, Vielfache und Teilbarkeit – Klasse 5 (Division verstehen und Teilbarkeit entdecken).
   Übungsformen: teilt (Ist a ein Teiler von b? – mit Rest als Hilfe) · teilerzahl (Wie viele Teiler hat n? – Teilerpaare) ·
   vielfache (nächstes Vielfaches nach einer Grenze) · regeln (Teilbarkeitsregeln: Endziffer, Quersumme) ·
   prim (Primzahl oder nicht?). Die falschen Antworten sind die typischen Fehler und werden als Fehlertyp gemeldet. */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v) => LA.t(k, v);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = id => sum => (sum.stars === 3 ? T('res.' + id + '.3') : null);
  const fmt = n => LA.fmt(n);
  const YES_NO = () => [{ value: true, label: T('c14.ja') }, { value: false, label: T('c14.nein') }];

  /* ---------- Zahlen ---------- */
  const teiler = n => { const d = []; for (let i = 1; i <= n; i++) if (n % i === 0) d.push(i); return d; };
  const paare = n => teiler(n).filter(d => d * d <= n).map(d => d + ' · ' + n / d);
  const quersumme = n => String(n).split('').reduce((s, c) => s + +c, 0);
  const isPrime = n => n > 1 && teiler(n).length === 2;
  const quer = n => String(n).split('').join(' + ') + ' = ' + quersumme(n);

  /** Aufgabe: Anzeige-Term, Lösung, typische Fehler, Rechenweg für die Hilfe. */
  function mk(type, o) {
    const v = Object.assign({}, o.vars);
    return { key: type + o.key, prompt: T('td.p.' + type, v), data: Object.assign({ type, term: o.term, step: o.step || '', wrong: (o.wrong || []).filter((w, i, l) => w.v !== o.solution && l.findIndex(x => x.v === w.v) === i), fehler: o.fehler || null }, v),
      answerType: o.number ? 'number' : 'choice', choices: o.number ? undefined : YES_NO(), solution: o.solution, maxLen: o.number ? String(o.solution).length + 1 : undefined,
      hints: [hint(1, 'td.h1.' + type, v, { step: true }), hint(2, 'td.h2.' + type, v, { step: true })], meta: { ab: o.ab || 'I', competence: o.comp } };
  }

  /* ---------- 1 Teiler oder nicht? ---------- */
  function teilt(level, lp, rng) {
    const max = level === 1 ? 60 : 200;
    let a, b;
    do { a = rng.int(2, level === 1 ? 9 : 15); b = rng.chance(0.5) ? a * rng.int(2, Math.floor(max / a)) : rng.int(a + 1, max); } while (b <= a);
    const ja = b % a === 0, q = Math.floor(b / a), r = b % a;
    const phrase = rng.chance(0.5);
    const term = phrase ? 'Ist ' + fmt(a) + ' ein Teiler von ' + fmt(b) + '?' : 'Ist ' + fmt(b) + ' durch ' + fmt(a) + ' teilbar?';
    const step = fmt(b) + ' : ' + fmt(a) + ' = ' + q + (r ? ', Rest ' + r : ', Rest 0');
    return mk('teilt', { key: a + '|' + b + phrase, term, solution: ja, comp: 'teiler', fehler: ja ? 'TEILER_VERKANNT' : 'REST_UEBERSEHEN', step, vars: { a: fmt(a), b: fmt(b), q, r, step, term, ja: ja ? 'ja' : 'nein' } });
  }

  /* ---------- 2 Alle Teiler ---------- */
  function teilerzahl(level, lp, rng) {
    const n = rng.pick(level === 1 ? [6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24] : [28, 30, 32, 36, 40, 42, 45, 48, 50, 60, 72]);
    const t = teiler(n), p = paare(n);
    const wrong = [[p.length, 'NUR_PAARE_GEZAEHLT'], [t.length - 2, 'EINS_ODER_ZAHL_VERGESSEN'], [t.length - 1, 'TEILER_VERGESSEN'], [t.length + 1, 'TEILER_VERGESSEN']]
      .filter(([x], i, l) => x > 0 && x !== t.length && l.findIndex(y => y[0] === x) === i).map(([v, c]) => ({ v, c }));
    return mk('teilerzahl', { key: String(n), term: 'Teiler von ' + fmt(n), number: true, solution: t.length, wrong, comp: 'teiler', step: p.join(',  '),
      vars: { n: fmt(n), k: t.length, paare: p.join(', '), alle: t.join(', ') } });
  }

  /* ---------- 3 Vielfache ---------- */
  function vielfache(level, lp, rng) {
    const a = rng.int(level === 1 ? 3 : 6, level === 1 ? 9 : 15), grenze = rng.int(level === 1 ? 20 : 60, level === 1 ? 70 : 200);
    const next = (Math.floor(grenze / a) + 1) * a, vor = next - a;
    const wrong = [[vor, 'VIELFACHES_DAVOR'], [grenze, 'VIELFACHES_ZAHL_SELBST']].filter(([x]) => x !== next && x > 0).map(([v, c]) => ({ v, c }));
    return mk('vielfache', { key: a + '|' + grenze, term: 'Kleinstes Vielfaches von ' + a + ' über ' + fmt(grenze), number: true, solution: next, wrong, comp: 'vielfache',
      step: 'Vielfache von ' + a + ': ' + [vor - a, vor, next].filter(x => x > 0).map(fmt).join(', ') + ' …', vars: { a, grenze: fmt(grenze), next: fmt(next), vor: fmt(vor) } });
  }

  /* ---------- 4 Teilbarkeitsregeln ---------- */
  function regeln(level, lp, rng) {
    const d = rng.pick(level === 1 ? [2, 5, 10] : [3, 4, 6, 9]);
    const base = level === 1 ? rng.int(12, 998) : rng.int(112, 9999);
    const n = d === 10 ? base * (rng.chance(0.5) ? 10 : 1) + (rng.chance(0.5) ? 0 : rng.int(1, 9)) : base;
    const ja = n % d === 0;
    const qs = quersumme(n);
    const last = n % 10, last2 = n % 100;
    let step, fehler;
    if (d === 3 || d === 9) { step = quer(n) + (qs % d === 0 ? ' → durch ' + d + ' teilbar' : ' → nicht durch ' + d + ' teilbar'); fehler = ja ? 'ENDZIFFER_STATT_QUERSUMME' : (qs % 3 === 0 && d === 9 ? 'QUERSUMME_REGEL_VERWECHSELT' : 'ENDZIFFER_STATT_QUERSUMME'); }
    else if (d === 4) { step = 'Die letzten zwei Ziffern: ' + (last2 < 10 ? '0' + last2 : last2) + ' : 4 → ' + (last2 % 4 === 0 ? 'ohne Rest' : 'mit Rest'); fehler = 'ENDZIFFERN_REGEL_FALSCH'; }
    else if (d === 6) { step = 'gerade? ' + (n % 2 === 0 ? 'ja' : 'nein') + '; Quersumme: ' + quer(n) + (qs % 3 === 0 ? ' (durch 3)' : ' (nicht durch 3)'); fehler = 'QUERSUMME_REGEL_VERWECHSELT'; }
    else { step = 'Endziffer ' + last + (ja ? ' → durch ' : ' → nicht durch ') + d + ' teilbar'; fehler = 'ENDZIFFERN_REGEL_FALSCH'; }
    const term = 'Ist ' + fmt(n) + ' durch ' + d + ' teilbar?';
    return mk('regeln', { key: n + '|' + d, term, solution: ja, ab: 'II', comp: 'regeln_prim', fehler, step, vars: { n: fmt(n), d, step, qs, last, ja: ja ? 'ja' : 'nein', term } });
  }

  /* ---------- 5 Primzahl oder nicht? ---------- */
  function prim(level, lp, rng) {
    let n;
    if (level === 1) n = rng.pick([1, 2, 3, 4, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31]);
    else n = rng.pick(rng.chance(0.5) ? [37, 41, 43, 47, 51, 53, 57, 59, 61, 67, 71, 73, 77, 79, 83, 87, 89, 91, 93, 97] : [49, 51, 57, 63, 69, 77, 81, 87, 91, 93, 99, 33, 39, 45, 55]);
    const p = isPrime(n), t = teiler(n);
    const kleinster = t.find(x => x > 1 && x < n);
    const fehler = p ? 'PRIM_VERKANNT' : n === 1 ? 'EINS_IST_PRIM' : (n % 2 === 1 ? 'UNGERADE_FUER_PRIM' : 'PRIM_VERKANNT');
    const step = n === 1 ? '1 hat nur einen Teiler: die 1' : p ? fmt(n) + ' hat nur die Teiler 1 und ' + fmt(n) : fmt(n) + ' = ' + kleinster + ' · ' + n / kleinster;
    const term = 'Ist ' + fmt(n) + ' eine Primzahl?';
    return mk('prim', { key: String(n), term, solution: p, ab: 'II', comp: 'regeln_prim', fehler, step, vars: { n: fmt(n), k: kleinster || 0, step, term, ja: p ? 'ja' : 'nein' } });
  }

  /* ---------- Darstellung und Prüfung ---------- */
  let cur = null;
  function render(stage, task) {
    const wrap = h('div', { class: 'td-mat' });
    cur = { wrap, d: task.data, step: h('div', { class: 'td-step', hidden: true }) };
    wrap.append(h('div', { class: 'td-term', text: task.data.term }), cur.step);
    stage.append(wrap);
  }
  const common = {
    check(task, ans) {
      const d = task.data;
      if (task.answerType === 'number') {
        const x = Number(ans);
        if (x === task.solution) return res(true);
        const hit = d.wrong.find(w => w.v === x);
        return res(false, hit && hit.c, { tip: T('c14.tip.' + (hit ? hit.c : 'ALLGEMEIN'), d) });
      }
      if (ans === task.solution) return res(true);
      return res(false, d.fehler, { tip: T('c14.tip.' + d.fehler, d) });
    },
    label: task => task.data.term,
    praise: task => T('td.ok.' + task.data.type, task.data),
    render,
    applyHint(hi) { if ((hi.action || {}).step && cur) { cur.step.textContent = cur.d.step; cur.step.hidden = false; } }
  };
  const mode = (gen, id) => Object.assign({ generate: gen, resultText: resultText(id) }, common);

  LA.app = { modes: { teilt: mode(teilt, 'teilt'), teilerzahl: mode(teilerzahl, 'teilerzahl'), vielfache: mode(vielfache, 'vielfache'), regeln: mode(regeln, 'regeln'), prim: mode(prim, 'prim') },
    teiler, quersumme, isPrime, paare };
})(typeof globalThis !== 'undefined' ? globalThis : this);
