/* D6 Forscher-Labor (Fuchs) – App-Karte D6 in LERNAPPS_ERWEITERUNG.md (X4).
   Die Forscherseiten der Fuchs-Hefte als digitale Forschungsumgebung: Die App rechnet viele Beispiele, das Kind stellt
   Vermutungen auf, prüft sie systematisch und begründet. Jede Station: Startfrage → Experimentierfeld → Tabelle, die mitschreibt →
   „Meine Vermutung“ (Bausteine, Q8) → Prüfauftrag → Fuchs-Impuls zum Begründen. Keine Wertung richtig/falsch bei Vermutungen;
   protokolliert werden Anzahl der Beispiele, Systematik und gewählte Bausteine (Laborbuch, im Lehrkraftbereich sichtbar).
   Stationen (freie Übungsformen): spiegel · kaprekar · zauber · gauss · folgen · hanoi · rueckwaerts · logical · quadrate · invariante */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const F = n => LA.fmt(n);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

  /* ---------- Rechnen (rein, in Node testbar) ---------- */
  const rev = n => Number(String(n).split('').reverse().join(''));
  /** Spiegelzahl-Differenz |n − Spiegelzahl| */
  const spiegel = n => Math.abs(n - rev(n));
  /** Kaprekar-Kette: Ziffern absteigend minus aufsteigend (mit führenden Nullen), bis sich nichts mehr ändert */
  function kaprekar(n, digits) {
    const chain = [n]; let x = n;
    for (let i = 0; i < 20; i++) {
      const ds = String(x).padStart(digits, '0').split('').map(Number), hi = Number(ds.slice().sort((a, b) => b - a).join('')), lo = Number(ds.slice().sort((a, b) => a - b).join('')), y = hi - lo;
      chain.push(y); if (y === x) break; x = y;
    }
    return chain;
  }
  const kSteps = (n, digits) => { const c = kaprekar(n, digits); const target = digits === 3 ? 495 : 6174; const i = c.indexOf(target); return i < 0 ? null : i; };
  const ZZ = 142857, zauber = k => ZZ * k;
  const gauss = n => n * (n + 1) / 2;
  /** alle Darstellungen von m als Summe aufeinanderfolgender Zahlen (mindestens zwei Summanden, ab 1) */
  function folgen(m) { const out = []; for (let a = 1; a < m; a++) { let s = 0; for (let b = a; s < m; b++) { s += b; if (s === m && b > a) out.push([a, b]); } } return out; }
  const hanoiMin = n => 2 ** n - 1;
  const quadrate = n => range(1, n).reduce((s, k) => s + k * k, 0);
  /** Logicals: 3 Kinder, 3 Dinge; Hinweise ergeben genau eine Zuordnung */
  const LOGICALS = [
    { kids: ['Ida', 'Ben', 'Mia'], things: ['Hund', 'Katze', 'Hase'], sol: [1, 0, 2], clues: ['lg.c1.a', 'lg.c1.b', 'lg.c1.c'] },
    { kids: ['Ali', 'Lina', 'Tom'], things: ['rot', 'blau', 'grün'], sol: [2, 0, 1], clues: ['lg.c2.a', 'lg.c2.b', 'lg.c2.c'] },
    { kids: ['Noah', 'Elif', 'Zoe'], things: ['Fußball', 'Schwimmen', 'Tanzen'], sol: [1, 2, 0], clues: ['lg.c3.a', 'lg.c3.b', 'lg.c3.c'] }
  ];
  /** Invariante: Zahlen 1 … n; zwei wegwischen, Differenz anschreiben – die Parität der Summe bleibt */
  const invParity = n => gauss(n) % 2;

  /* ---------- Laborbuch (je Kind gespeichert) ---------- */
  const book = () => { const s = LA.shell && LA.shell.session; if (!s) return {}; s.pdata.labor = s.pdata.labor || {}; return s.pdata.labor; };
  const save = () => { try { LA.shell.save(); } catch (e) { /* ohne Profil nur im Speicher */ } };
  /** geordnet: die letzten drei Beispiele haben gleiche Abstände (systematisches Vorgehen) */
  const systematic = xs => xs.length >= 3 && xs.slice(-3).every((x, i, a) => i === 0 || x - a[i - 1] === a[1] - a[0]) && xs[xs.length - 1] !== xs[xs.length - 2];

  /* ---------- Rahmen einer Station ---------- */
  /** def: { id, blocksV, blocksB, build(exp, api) } – api.row(cells, x), api.table(heads) */
  function station(box, ctx, def) {
    box.classList.add('d6-station');
    const lb = book(), rec = lb[def.id] = Object.assign({ n: 0, xs: [], rows: [], verm: [], begr: [], sys: false }, lb[def.id] || {});
    const tabs = ['entdecken', 'vermuten', 'begruenden'].map(k => h('button', { type: 'button', class: 'btn d6-tab', 'data-tab': k, role: 'tab', text: T('tab.' + k), onclick: () => show(k) }));
    const panes = { entdecken: h('div', { class: 'd6-pane' }), vermuten: h('div', { class: 'd6-pane', hidden: true }), begruenden: h('div', { class: 'd6-pane', hidden: true }) };
    const q = h('p', { class: 'prompt d6-q', text: T(def.id + '.frage') });
    box.append(h('div', { class: 'd6-tabs', role: 'tablist' }, tabs), q, panes.entdecken, panes.vermuten, panes.begruenden);
    const show = k => { for (const [id, p] of Object.entries(panes)) p.hidden = id !== k; tabs.forEach(t => t.classList.toggle('is-on', t.dataset.tab === k)); q.textContent = T(def.id + '.' + (k === 'entdecken' ? 'frage' : k === 'vermuten' ? 'pruef' : 'impuls')); LA.app.tab = k; };
    // Tabelle, die automatisch mitschreibt
    const exp = h('div', { class: 'd6-exp' }), tbody = h('tbody'), count = h('p', { class: 'd6-count', 'aria-live': 'polite' });
    let heads = [];
    const tableEl = h('table', { class: 'd6-table' });
    const api = {
      table(hs) { heads = hs; tableEl.replaceChildren(h('thead', {}, h('tr', {}, hs.map(x => h('th', { text: x })))), tbody); for (const r of rec.rows.slice(-8)) tbody.append(h('tr', {}, r.map(c => h('td', { text: String(c) })))); },
      row(cells, x) {
        rec.rows.push(cells.map(String)); if (rec.rows.length > 40) rec.rows.shift();
        rec.n++; if (x != null) { rec.xs.push(x); if (rec.xs.length > 20) rec.xs.shift(); rec.sys = rec.sys || systematic(rec.xs); }
        tbody.prepend(h('tr', { class: 'is-new' }, cells.map(c => h('td', { text: String(c) })))); while (tbody.children.length > 8) tbody.lastChild.remove();
        count.textContent = T(rec.n === 1 ? 'lb.anzahl1' : 'lb.anzahl', { n: rec.n }) + (rec.sys ? ' · ' + T('lb.systematisch') : '');
        save(); LA.app.labor = JSON.parse(JSON.stringify(rec));
      },
      rec
    };
    const side = h('div', { class: 'd6-side' }, h('div', { class: 'd6-tablewrap' }, tableEl), count);
    panes.entdecken.append(exp, side);
    def.build(exp, api, ctx);
    // Ergebnisanzeige neben den Ziffernblock (rechts über die Tabelle), damit alles ohne Scrollen passt
    if (exp.querySelector('.d6-input')) for (const el of [...exp.querySelectorAll(':scope > .d6-result, :scope > .d6-chain')].reverse()) side.prepend(el);
    if (!heads.length) api.table([]);
    count.textContent = rec.n ? T(rec.n === 1 ? 'lb.anzahl1' : 'lb.anzahl', { n: rec.n }) + (rec.sys ? ' · ' + T('lb.systematisch') : '') : T('lb.leer');
    // Vermutung und Begründung mit Bausteinen (Q8) – ohne Wertung
    const rv = new LA.Reasons(panes.vermuten, { blocks: def.blocksV.map(id => ({ id, text: T(def.id + '.v.' + id) })), max: 2, record: { mode: def.id, task: 'vermutung', q: T(def.id + '.frage') }, onChange: ids => { rec.verm = ids.slice(); save(); LA.app.labor = JSON.parse(JSON.stringify(rec)); } });
    const rb = new LA.Reasons(panes.begruenden, { blocks: def.blocksB.map(id => ({ id, text: T(def.id + '.b.' + id) })), max: 2, record: { mode: def.id, task: 'begruendung', q: T(def.id + '.impuls') }, onChange: ids => { rec.begr = ids.slice(); save(); LA.app.labor = JSON.parse(JSON.stringify(rec)); } });
    rec.verm.forEach(id => rv.toggle(id)); rec.begr.forEach(id => rb.toggle(id));
    panes.vermuten.append(h('p', { class: 'd6-note', text: T('lb.keinewertung') }));
    LA.shell.currentText = () => q.textContent;
    LA.app.labor = JSON.parse(JSON.stringify(rec));
    show('entdecken');
  }
  /** Zahl eingeben (Ziffernblock) */
  function numberInput(exp, maxLen, onOk, label) {
    const box = h('div', { class: 'd6-input' }, h('span', { class: 'd6-label', text: label }));
    const np = new LA.Numpad(box, { maxLen, okLabel: T('lb.rechne'), onOk: (v, t) => { const n = Number(String(t).replace(/\D/g, '')); if (t !== '' && Number.isFinite(n)) onOk(n); np.clear ? np.clear() : null; } });
    exp.append(box);
    return np;
  }
  const stepper = (exp, min, max, val, onSet, label) => {
    let v = val; const out = h('output', { class: 'd6-val', text: String(v) });
    const set = x => { v = Math.max(min, Math.min(max, x)); out.textContent = String(v); onSet(v); };
    exp.append(h('div', { class: 'd6-stepper' }, h('span', { class: 'd6-label', text: label }), h('button', { type: 'button', class: 'btn d6-minus', text: '−', 'aria-label': T('lb.weniger'), onclick: () => set(v - 1) }), out, h('button', { type: 'button', class: 'btn d6-plus', text: '+', 'aria-label': T('lb.mehr'), onclick: () => set(v + 1) })));
    return { set, get: () => v };
  };
  const levelOf = ctx => (ctx && ctx.level) || 3;

  /* =====================================================================================================
     Stationen
     ===================================================================================================== */
  const DEFS = {
    spiegel: {
      blocksV: ['neun', 'neunzehn', 'gerade', 'null'], blocksB: ['stellen', 'zehner', 'beispiel'],
      build(exp, api, ctx) {
        const max = levelOf(ctx) >= 3 ? 4 : 3; api.table([T('spiegel.h.zahl'), T('spiegel.h.spiegel'), T('spiegel.h.diff'), ': 9']);
        const out = h('p', { class: 'd6-result', 'aria-live': 'polite' });
        numberInput(exp, max, n => { if (n < 10) { out.textContent = T('spiegel.zuklein'); return; } const r = rev(n), d = spiegel(n); out.textContent = F(n) + ' − ' + F(r) + ' = ' + F(d); api.row([F(n), F(r), F(d), d % 9 === 0 ? F(d / 9) : '–'], n); }, T('spiegel.eingabe'));
        exp.append(out);
      }
    },
    kaprekar: {
      blocksV: ['immer', 'schritte', 'gleich', 'null'], blocksB: ['geordnet', 'probiert', 'sonderfall'],
      build(exp, api, ctx) {
        const digits = levelOf(ctx) >= 3 ? 4 : 3, target = digits === 3 ? 495 : 6174; api.table([T('kaprekar.h.start'), T('kaprekar.h.kette'), T('kaprekar.h.schritte')]);
        const chain = h('div', { class: 'd6-chain', 'aria-live': 'polite' });
        numberInput(exp, digits, n => {
          if (n < 10 ** (digits - 1)) { chain.textContent = T('kaprekar.stellen', { d: digits }); return; }
          const c = kaprekar(n, digits), st = c.indexOf(target), same = c[c.length - 1] === 0;
          chain.replaceChildren(...c.map((x, i) => h('span', { class: 'd6-bead' + (x === target ? ' is-target' : '') + (x === 0 ? ' is-zero' : ''), text: String(x).padStart(digits, '0'), style: '--d:' + i })));
          api.row([String(n), c.slice(0, 6).map(x => String(x).padStart(digits, '0')).join(' → ') + (c.length > 6 ? ' …' : ''), same ? T('kaprekar.sonderfall') : String(st)], n);
        }, T('kaprekar.eingabe', { d: digits }));
        exp.append(chain);
      }
    },
    zauber: {
      blocksV: ['dreh', 'gleich', 'sieben', 'neun'], blocksB: ['kreis', 'beispiel', 'sieben'],
      build(exp, api) {
        api.table(['k', '142 857 · k']);
        const circle = h('div', { class: 'd6-circle', role: 'img', 'aria-label': T('zauber.kreis') }); '142857'.split('').forEach((d, i) => circle.append(h('span', { class: 'd6-digit', style: '--i:' + i, text: d })));
        const out = h('p', { class: 'd6-result', 'aria-live': 'polite' });
        exp.append(circle, h('div', { class: 'd6-row' }, range(1, 7).map(k => h('button', { type: 'button', class: 'btn d6-k', 'data-k': k, text: '· ' + k, onclick: () => { const r = zauber(k); out.textContent = '142 857 · ' + k + ' = ' + F(r); api.row([k, F(r)], k); } }))), out);
      }
    },
    gauss: {
      blocksV: ['haelfte', 'rechteck', 'plus'], blocksB: ['verdoppeln', 'paare', 'beispiel'],
      build(exp, api, ctx) {
        const max = levelOf(ctx) >= 3 ? 30 : 20; api.table(['n', '1 + … + n', 'n · (n + 1)']);
        const st = h('div', { class: 'd6-stairs', role: 'img' }), out = h('p', { class: 'd6-result', 'aria-live': 'polite' });
        let dbl = false;
        const draw = n => { st.replaceChildren(...range(1, Math.min(n, 15)).map(i => h('div', { class: 'd6-stair' }, range(1, i).map(() => h('i', { class: 'd6-chip' })), dbl ? range(1, Math.min(n, 15) + 1 - i).map(() => h('i', { class: 'd6-chip is-copy' })) : []))); st.setAttribute('aria-label', T('gauss.aria', { n })); out.textContent = '1 + 2 + … + ' + n + ' = ' + F(gauss(n)); };
        const sp = stepper(exp, 1, max, 5, n => { draw(n); api.row([n, F(gauss(n)), F(n * (n + 1))], n); }, 'n =');
        exp.append(h('button', { type: 'button', class: 'btn d6-dbl', text: T('gauss.verdoppeln'), onclick: () => { dbl = !dbl; draw(sp.get()); } }), st, out);
        draw(5);
      }
    },
    folgen: {
      blocksV: ['ungerade', 'zweier', 'drei', 'alle'], blocksB: ['tabelle', 'beispiel', 'zweier'],
      build(exp, api) {
        api.table([T('folgen.h.zahl'), T('folgen.h.summen')]);
        const out = h('p', { class: 'd6-result', 'aria-live': 'polite' });
        numberInput(exp, 2, n => { if (n < 1 || n > 50) { out.textContent = T('folgen.bereich'); return; } const f = folgen(n), txt = f.length ? f.map(([a, b]) => range(a, b).join(' + ')).join(' · ') : T('folgen.keine'); out.textContent = n + ': ' + txt; api.row([n, f.length ? f.map(([a, b]) => range(a, b).join('+')).join(' / ') : '–'], n); }, T('folgen.eingabe'));
        exp.append(out);
      }
    },
    hanoi: {
      blocksV: ['verdoppeln', 'plus', 'zweier'], blocksB: ['rekursiv', 'tabelle', 'beispiel'],
      build(exp, api) {
        api.table([T('hanoi.h.scheiben'), T('hanoi.h.zuege'), T('hanoi.h.min')]);
        let n = 3, towers, moves, pick = null;
        const field = h('div', { class: 'd6-hanoi' }), info = h('p', { class: 'd6-result', 'aria-live': 'polite' });
        const reset = () => { towers = [range(1, n).reverse(), [], []]; moves = 0; pick = null; draw(); };
        const draw = () => {
          field.replaceChildren(...towers.map((t, i) => h('button', { type: 'button', class: 'btn d6-peg' + (pick === i ? ' is-pick' : ''), 'data-peg': i, 'aria-label': T('hanoi.stab', { i: i + 1, n: t.length }), onclick: () => tap(i) }, h('span', { class: 'd6-rod' }), ...t.map(d => h('span', { class: 'd6-disk', style: '--w:' + (30 + d * 14) + 'px' })))));
          info.textContent = T('hanoi.zuege', { m: moves, min: hanoiMin(n) });
          LA.app.hanoi = { n, moves, towers: JSON.parse(JSON.stringify(towers)) };
        };
        const tap = i => {
          if (pick == null) { if (towers[i].length) pick = i; draw(); return; }
          if (pick === i) { pick = null; draw(); return; }
          const d = towers[pick][towers[pick].length - 1], top = towers[i][towers[i].length - 1];
          if (top != null && top < d) { info.textContent = T('hanoi.regel'); pick = null; LA.app.hanoiRegel = (LA.app.hanoiRegel || 0) + 1; return; }      // Regel: nie eine größere auf eine kleinere Scheibe
          towers[i].push(towers[pick].pop()); moves++; pick = null; draw();
          if (towers[2].length === n) { info.textContent = T('hanoi.fertig', { m: moves, min: hanoiMin(n) }); api.row([n, moves, hanoiMin(n)], n); }
        };
        stepper(exp, 3, 6, 3, v => { n = v; reset(); }, T('hanoi.scheiben'));
        exp.append(field, info, h('button', { type: 'button', class: 'btn d6-reset', text: T('hanoi.neu'), onclick: reset }));
        reset();
      }
    },
    rueckwaerts: {
      blocksV: ['umkehr', 'hinten', 'probe'], blocksB: ['umkehr', 'probe', 'beispiel'],
      build(exp, api, ctx) {
        const rng = LA.rng.mulberry32(ctx && ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
        api.table([T('rueck.h.raetsel'), T('rueck.h.antwort'), T('rueck.h.start')]);
        const say = h('p', { class: 'd6-riddle' }), out = h('p', { class: 'd6-result', 'aria-live': 'polite' });
        let cur;
        const neu = () => {
          for (;;) { const s = rng.int(2, 30), ops = [['+', rng.int(3, 20)], ['·', rng.pick([2, 3])], ['−', rng.int(2, 15)]].slice(0, rng.int(2, 3)); let x = s; for (const [o, k] of ops) x = o === '+' ? x + k : o === '·' ? x * k : x - k; if (x > 0 && x <= 200) { cur = { s, ops, end: x }; break; } }
          say.textContent = T('rueck.raetsel', { ops: cur.ops.map(([o, k]) => o + ' ' + k).join(', dann '), end: cur.end }); out.textContent = '';
          LA.app.rueck = JSON.parse(JSON.stringify(cur));
        };
        exp.append(say);
        numberInput(exp, 3, n => { const ok = n === cur.s; out.textContent = ok ? T('rueck.ok', { s: cur.s }) : T('rueck.probe', { n, r: cur.ops.reduce((x, [o, k]) => (o === '+' ? x + k : o === '·' ? x * k : x - k), n) }); api.row([cur.ops.map(([o, k]) => o + k).join(' ') + ' = ' + cur.end, n, ok ? '✓' : '–'], null); if (ok) setTimeout(neu, 900); }, T('rueck.eingabe'));
        exp.append(out, h('button', { type: 'button', class: 'btn d6-new', text: T('rueck.neu'), onclick: neu }));
        neu();
      }
    },
    logical: {
      blocksV: ['ausschluss', 'eindeutig', 'reihe'], blocksB: ['ausschluss', 'tabelle', 'probe'],
      build(exp, api, ctx) {
        const rng = LA.rng.mulberry32(ctx && ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff));
        api.table([T('lg.h.raetsel'), T('lg.h.ergebnis')]);
        let L, grid;
        const clues = h('ol', { class: 'd6-clues' }), tbl = h('table', { class: 'd6-logic' }), out = h('p', { class: 'd6-result', 'aria-live': 'polite' });
        const draw = () => {
          tbl.replaceChildren(h('thead', {}, h('tr', {}, h('th'), L.things.map(t => h('th', { text: t })))), h('tbody', {}, L.kids.map((k, r) => h('tr', {}, h('th', { text: k }), L.things.map((t, c) => h('td', {}, h('button', { type: 'button', class: 'btn d6-cell', 'data-r': r, 'data-c': c, 'aria-label': k + ' – ' + t + ': ' + T('lg.s' + grid[r][c]), text: ['', '✗', '✓'][grid[r][c]], onclick: () => { grid[r][c] = (grid[r][c] + 1) % 3; draw(); check(); } })))))));
          LA.app.logical = { grid: JSON.parse(JSON.stringify(grid)), sol: L.sol };
        };
        const check = () => {
          const pick = grid.map(row => row.indexOf(2)), done = pick.every(x => x >= 0) && grid.every(row => row.filter(x => x === 2).length === 1);
          if (!done) { out.textContent = ''; return; }
          const ok = pick.every((x, i) => x === L.sol[i]);
          out.textContent = T(ok ? 'lg.ok' : 'lg.nochmal'); if (ok) api.row([L.kids.join(', '), L.kids.map((k, i) => k + ': ' + L.things[L.sol[i]]).join(', ')], null);
        };
        const neu = () => { L = rng.pick(LOGICALS); grid = L.kids.map(() => [0, 0, 0]); clues.replaceChildren(...L.clues.map(c => h('li', { text: T(c) }))); out.textContent = ''; draw(); };
        exp.append(clues, tbl, out, h('button', { type: 'button', class: 'btn d6-new', text: T('lg.neu'), onclick: neu }));
        neu();
      }
    },
    quadrate: {
      blocksV: ['quadratzahlen', 'summe', 'mehr'], blocksB: ['groessen', 'tabelle', 'beispiel'],
      build(exp, api) {
        api.table(['n × n', T('quadrate.h.anzahl'), T('quadrate.h.groessen')]);
        const grid = h('div', { class: 'd6-qgrid' }), out = h('p', { class: 'd6-result', 'aria-live': 'polite' });
        let n = 3, k = 1;
        const draw = () => {
          grid.style.setProperty('--n', n); grid.replaceChildren(...range(0, n * n - 1).map(i => h('span', { class: 'd6-q' + ((i % n) < k && Math.floor(i / n) < k ? ' is-hl' : '') })));
          out.textContent = T('quadrate.info', { k, c: (n - k + 1) ** 2, n, s: quadrate(n) });
        };
        stepper(exp, 1, 8, 3, v => { n = v; k = Math.min(k, n); draw(); api.row([n + ' × ' + n, quadrate(n), range(1, n).map(j => (n - j + 1) ** 2).join(' + ')], n); }, T('quadrate.groesse'));
        stepper(exp, 1, 8, 1, v => { k = Math.min(v, n); draw(); }, T('quadrate.k'));
        exp.append(grid, out); draw();
      }
    },
    invariante: {
      blocksV: ['gerade', 'ungerade', 'bleibt'], blocksB: ['paritaet', 'summe', 'beispiel'],
      build(exp, api) {
        api.table(['n', T('inv.h.rest'), T('inv.h.summe')]);
        let n = 6, nums, sel = null;
        const board = h('div', { class: 'd6-board' }), out = h('p', { class: 'd6-result', 'aria-live': 'polite' });
        const reset = () => { nums = range(1, n); sel = null; draw(); out.textContent = T('inv.start', { n, s: gauss(n) }); };
        const draw = () => { board.replaceChildren(...nums.map((x, i) => h('button', { type: 'button', class: 'btn d6-num' + (sel === i ? ' is-sel' : ''), text: String(x), onclick: () => tap(i) }))); LA.app.inv = { n, nums: nums.slice() }; };
        const tap = i => {
          if (sel == null) { sel = i; draw(); return; }
          if (sel === i) { sel = null; draw(); return; }
          const d = Math.abs(nums[sel] - nums[i]); nums = nums.filter((_, k) => k !== sel && k !== i).concat([d]); sel = null; draw();
          if (nums.length === 1) { out.textContent = T('inv.ende', { r: nums[0], p: T(nums[0] % 2 ? 'inv.ungerade' : 'inv.gerade') }); api.row([n, nums[0], F(gauss(n)) + (gauss(n) % 2 ? ' (u)' : ' (g)')], n); }
        };
        stepper(exp, 3, 12, 6, v => { n = v; reset(); }, 'n =');
        exp.append(board, out, h('button', { type: 'button', class: 'btn d6-reset', text: T('inv.neu'), onclick: reset }));
        reset();
      }
    }
  };

  /** Lehrkraftbereich (Auswertung): Laborbuch des Kindes */
  function teacherView(sec, pd) {
    const lb = (pd && pd.labor) || {};
    sec.append(h('h3', { text: T('lb.titel') }));
    const ids = Object.keys(DEFS).filter(id => lb[id] && lb[id].n);
    if (!ids.length) { sec.append(h('p', { class: 't-mute', text: T('lb.nichts') })); return; }
    sec.append(h('table', { class: 't-table d6-tview' }, h('thead', {}, h('tr', {}, [T('lb.station'), T('lb.beispiele'), T('lb.vorgehen'), T('lb.vermutung'), T('lb.begruendung')].map(x => h('th', { text: x })))),
      h('tbody', {}, ids.map(id => { const r = lb[id]; return h('tr', {}, h('td', { text: T(id + '.titel') }), h('td', { text: String(r.n) }), h('td', { text: T(r.sys ? 'lb.geordnet' : 'lb.ungeordnet') }), h('td', { text: (r.verm || []).map(b => T(id + '.v.' + b)).join(' ') || '–' }), h('td', { text: (r.begr || []).map(b => T(id + '.b.' + b)).join(' ') || '–' })); }))));
  }

  const modes = {};
  for (const id of Object.keys(DEFS)) modes[id] = { free: (box, ctx) => station(box, ctx, Object.assign({ id }, DEFS[id])) };
  LA.app = { modes, teacherView, rev, spiegel, kaprekar, kSteps, zauber, gauss, folgen, hanoiMin, quadrate, invParity, LOGICALS, systematic, DEFS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
