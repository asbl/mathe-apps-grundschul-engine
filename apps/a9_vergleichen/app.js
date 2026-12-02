/* A9 Vergleichen und Ordnen – App-Karte A9 in LERNAPPS.md.
   Übungsformen: mehr · gleich · zeichen · paare · ordnung · ordnen · duell (zu zweit) · forscher · zuordnen
   W-A9: Stufe 3 „bis 6 mit Bildern“ (vor Stufe 1): Bildmengen strukturiert und verstreut, Eins-zu-eins-Zuordnen durch Linien;
   Relationszeichen in Stufe 3 erst nach Freigabe (Manifest mode.freigabe: „Wer hat mehr?“ sicher). */
(function (g) {
  'use strict';
  const LA = g.LA, TW = LA.Towers;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const NS = 'http://www.w3.org/2000/svg';
  const top = level => (level === 1 ? 10 : level === 3 ? 6 : 20);

  /* ---------- W-A9: Bildmengen (Stufe 3) ---------- */
  const PICS = [['apfel', 'Äpfel'], ['birne', 'Birnen'], ['ente', 'Enten'], ['fisch', 'Fische'], ['ball', 'Bälle'], ['stern', 'Sterne'], ['auto', 'Autos'], ['hase', 'Hasen']];
  const PL = Object.fromEntries(PICS);
  const isPic = level => level === 3;
  const symSrc = id => { const e = (LA.data && LA.data.symbole || {})[id]; return e ? e.src : null; };
  /** zwei Bildmengen (a, b ≥ 2) mit verschiedenen Gegenständen; want = 'A' (a > b) · 'B' · 'gleich' */
  function picPair(rng, want) {
    let a, b;
    do { a = rng.int(2, 6); b = want === 'gleich' ? a : rng.int(2, 6); } while ((want === 'A' && a <= b) || (want === 'B' && b <= a));
    const [pa, pb] = rng.shuffle(PICS.map(x => x[0])).slice(0, 2);
    return { a, b, pa, pb, struct: rng.chance(0.5), seed: rng.int(1, 999999), vars: { a, b, wa: PL[pa], wb: PL[pb] } };
  }
  /** Bildfeld: Menge A oben, Menge B unten in einem SVG; Linien verbinden je ein Bild oben mit einem unten.
      opts.link = true: Antippen (oder Ziehen) eines Bildes oben und eines unten zieht eine Linie; nochmal antippen löst sie. */
  function picField(el, d, opts) {
    const o = Object.assign({ link: false }, opts), W = 100, HH = 74, band = 26, rng = LA.rng.mulberry32(d.seed);
    const place = (n, y0) => LA.Zahlbild.layout(n, d.struct ? 'row' : 'scatter', rng, { h: band, size: 13 }).map(p => ({ x: p.x, y: p.y + y0, s: p.s }));
    const pos = [place(d.a, 2), place(d.b, HH - band - 2)];
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${HH}`); svg.setAttribute('class', 'a9-pics' + (o.link ? ' is-link' : ''));
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', T('mp.label', d.vars));
    const lines = document.createElementNS(NS, 'g'); lines.setAttribute('class', 'a9-lines');
    svg.append(lines);
    const els = [[], []], src = [symSrc(d.pa), symSrc(d.pb)];
    pos.forEach((list, set) => list.forEach((p, i) => {
      const gEl = document.createElementNS(NS, 'g');
      gEl.setAttribute('class', 'a9-pic'); gEl.dataset.set = set; gEl.dataset.i = i;
      gEl.setAttribute('transform', `translate(${p.x} ${p.y})`);
      gEl.innerHTML = `<rect class="a9-pic-hit" x="${-p.s / 2 - 1}" y="${-p.s / 2 - 1}" width="${p.s + 2}" height="${p.s + 2}" rx="2"/>` +
        (src[set] ? `<image href="${src[set]}" x="${-p.s / 2}" y="${-p.s / 2}" width="${p.s}" height="${p.s}" preserveAspectRatio="xMidYMid meet"/>` : `<circle r="${p.s * 0.42}" class="a9-pic-dot a9-pic-dot${set}"/>`);
      if (o.link) { gEl.setAttribute('role', 'button'); gEl.setAttribute('tabindex', '0'); gEl.setAttribute('aria-label', (set ? PL[d.pb] : PL[d.pa]) + ' ' + (i + 1)); }
      svg.append(gEl); els[set].push(gEl);
    }));
    el.append(svg);
    const api = { svg, pairs: [], sel: null, locked: false };
    const draw = () => {
      lines.innerHTML = api.pairs.map(([i, j]) => { const p = pos[0][i], q = pos[1][j]; return `<line x1="${p.x}" y1="${p.y + p.s / 2}" x2="${q.x}" y2="${q.y - q.s / 2}"/>`; }).join('');
      els.forEach((list, set) => list.forEach((e, i) => {
        const linked = api.pairs.some(pr => pr[set] === i);
        e.classList.toggle('is-linked', linked); e.classList.toggle('is-sel', !!api.sel && api.sel[0] === set && api.sel[1] === i);
        e.classList.toggle('is-alone', !!api.showAlone && !linked);
      }));
      if (o.onChange) o.onChange(api.pairs.slice());
    };
    api.tap = (set, i) => {
      if (api.locked) return;
      const at = api.pairs.findIndex(pr => pr[set] === i);
      if (at >= 0) { api.pairs.splice(at, 1); api.sel = null; }                        // verbundenes Bild antippen: Linie lösen
      else if (api.sel && api.sel[0] !== set) { const pr = []; pr[set] = i; pr[api.sel[0]] = api.sel[1]; api.pairs.push(pr); api.sel = null; }
      else api.sel = api.sel && api.sel[0] === set && api.sel[1] === i ? null : [set, i];
      draw();
    };
    /** alle möglichen Paare der Reihe nach verbinden (Hilfe), übrig gebliebene Bilder markieren */
    api.redraw = draw;
    api.autoLink = () => { api.pairs = []; for (let k = 0; k < Math.min(d.a, d.b); k++) api.pairs.push([k, k]); api.sel = null; api.showAlone = true; draw(); };
    if (o.link) {
      let down = null;
      const itemAt = e => { const t = (e.target.closest ? e.target : null); const g0 = t && t.closest('.a9-pic'); return g0 ? [+g0.dataset.set, +g0.dataset.i] : null; };
      svg.addEventListener('pointerdown', e => { down = itemAt(e); });
      svg.addEventListener('pointerup', e => {                                      // Ziehen von einem Bild zu einem Bild der anderen Menge
        const hit = document.elementFromPoint(e.clientX, e.clientY), g1 = hit && hit.closest && hit.closest('.a9-pic'), up = g1 ? [+g1.dataset.set, +g1.dataset.i] : null;
        if (down && up && down[0] !== up[0] && !api.locked) { api.sel = down; api.tap(up[0], up[1]); api.dragged = true; }
        down = null;
      });
      svg.addEventListener('click', e => { if (api.dragged) { api.dragged = false; return; } const it = itemAt(e); if (it) api.tap(it[0], it[1]); });
      svg.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const it = itemAt(e); if (it) { e.preventDefault(); api.tap(it[0], it[1]); } });
    }
    draw();
    return api;
  }
  const sign = (a, b) => (a < b ? '<' : a > b ? '>' : '=');

  /* ---------- Einstellung: Krokodilmaul ---------- */
  let forced = {};
  const setting = (k, def) => { if (k in forced) return forced[k]; try { const a = LA.profiles.settings.app; return a && a[k] != null ? a[k] : def; } catch (e) { return def; } };

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'a9-mat' }), zone = h('div', { class: 'a9-zone' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);
    cur = { wrap, zone, stage, ctx, parts: [], timers: [] };
    ctx.onLeave(() => { for (const p of cur.parts) p.destroy(); for (const t of cur.timers) clearTimeout(t); zone.remove(); });
    return cur;
  }
  const towers = (el, opts) => { const t = new TW(el, opts); cur.parts.push(t); return t; };
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (cur.t) cur.t.setInteractive(false); if (onLock) onLock(); } });
  /** Relationszeichen als Zeichnung mit kräftigem Strich (Abnahme: mindestens 28 px Strichstärke im Kärtchen). kroko: Zähne an der offenen Seite */
  function signSvg(s, kroko) {
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('class', 'a9-signsvg'); svg.setAttribute('aria-hidden', 'true');
    const teeth = kroko && s !== '=' ? [0.3, 0.52, 0.74].map(f => { const x = s === '<' ? 26 + 48 * f : 74 - 48 * f, up = 50 - 32 * f, dn = 50 + 32 * f, dx = s === '<' ? 6 : -6; return `<polygon class="a9-tooth" points="${x - 5},${up + 7} ${x + 5},${up + 7 - (dx > 0 ? 0 : 0)} ${x + dx * 0.3},${up + 17}"/><polygon class="a9-tooth" points="${x - 5},${dn - 7} ${x + 5},${dn - 7} ${x + dx * 0.3},${dn - 17}"/>`; }).join('') : '';
    svg.innerHTML = (s === '=' ? '<line x1="22" y1="33" x2="78" y2="33"/><line x1="22" y1="67" x2="78" y2="67"/>' : s === '<' ? '<polyline points="76,16 26,50 76,84"/>' : '<polyline points="24,16 74,50 24,84"/>') + teeth;
    return svg;
  }
  /** Kärtchen mit Zeichen (Knopf oder Anzeige) */
  function signCard(s, onclick) {
    const el = h(onclick ? 'button' : 'span', Object.assign({ class: 'a9-sign' + (onclick ? ' btn' : ''), 'data-sign': s }, onclick ? { type: 'button', 'aria-label': T('sign.' + s), onclick } : { role: 'img', 'aria-label': T('sign.' + s) }));
    el.append(signSvg(s, setting('krokodil', false)));
    return el;
  }
  /** Plättchen in einer Reihe oder als Paare (zwei Reihen); bei ungerader Zahl bleibt eins allein */
  function dots(n, paired, cls) {
    const box = h('div', { class: 'a9-dots' + (paired ? ' is-paired' : '') + (cls ? ' ' + cls : ''), role: 'img', 'aria-label': n + ' Plättchen' + (paired ? ', als Paare gelegt' : '') });
    if (!paired) { box.append(...range(1, n).map(i => h('span', { class: 'a9-dot' + (i % 5 === 0 && i < n ? ' a9-gap' : '') }))); return box; }
    for (let i = 0; i < Math.floor(n / 2); i++) box.append(h('span', { class: 'a9-pair' }, h('span', { class: 'a9-dot' }), h('span', { class: 'a9-dot' })));
    if (n % 2) box.append(h('span', { class: 'a9-pair a9-single' }, h('span', { class: 'a9-dot is-alone' })));
    return box;
  }

  /* =====================================================================================================
     1  Wer hat mehr? (P1/P2, AB I): zwei Türme vergleichen
     ===================================================================================================== */
  const mehr = {
    generate(level, lp, rng) {
      if (isPic(level)) {                                     // Bildmengen: mehr oder weniger – die Wörter sicher machen
        const ask = rng.pick(['mehr', 'weniger']), want = rng.pick(['A', 'B', 'gleich', 'A', 'B']), d = picPair(rng, want), v = d.vars;
        const sol = want === 'gleich' ? 'gleich' : ask === 'mehr' ? want : (want === 'A' ? 'B' : 'A');
        return { key: 'mp' + ask[0] + d.a + ':' + d.b + d.pa + d.pb + (d.struct ? 's' : 'v'), kind: ask, prompt: T('mp.p.' + ask), data: Object.assign(d, { ask, pic: true }), answerType: 'choice', solution: sol,
          choices: [{ value: 'A', label: T('mp.' + ask, { w: v.wa }) }, { value: 'B', label: T('mp.' + ask, { w: v.wb }) }, { value: 'gleich', label: T('mp.gleich') }],
          hints: [hint(1, 'mp.h1', v, {}), hint(2, 'mp.h2', v, { lines: true })], meta: { ab: 'I', competence: 'vergleichen' } };
      }
      const max = top(level), want = rng.pick(['A', 'B', 'gleich', 'A', 'B']), row = level === 2 || (lp !== 'F' && rng.chance(0.4));
      for (;;) {
        const a = rng.int(level === 1 ? 1 : 6, max), b = want === 'gleich' ? a : rng.int(level === 1 ? 1 : 6, max);
        if ((want === 'A' && a <= b) || (want === 'B' && b <= a) || Math.abs(a - b) > (lp === 'F' ? 5 : 3)) continue;
        // Fuchs: liegende Türme versetzt – das Ende allein verrät nichts
        const offset = row && lp === 'Fuchs' ? rng.shuffle([0, rng.int(1, 2)]) : null, v = { a, b };
        return { key: 'me' + a + ':' + b + (row ? 'r' : 'u') + (offset ? offset.join('') : ''), prompt: T('me.p'), data: { a, b, max, layout: row ? 'row' : 'up', offset, vars: v }, answerType: 'choice', solution: want,
          choices: ['A', 'B', 'gleich'].map(c => ({ value: c, label: T('me.' + c) })), hints: [hint(1, row ? 'me.h1.row' : 'me.h1', v, {}), hint(2, 'me.h2', v, { mark: true })], meta: { ab: 'I', competence: 'vergleichen' } };
      }
    },
    check: (task, ans) => res(ans === task.solution),
    solve: task => task.solution,
    label: task => (task.data.pic ? 'Bildmengen (' + task.kind + '): ' + task.data.a + ' ' + PL[task.data.pa] + ' und ' + task.data.b + ' ' + PL[task.data.pb] : 'Türme vergleichen: ' + task.data.a + ' und ' + task.data.b + (task.data.layout === 'row' ? ' (liegend' + (task.data.offset ? ', versetzt)' : ')') : '')),
    praise: task => (task.data.pic ? T(task.solution === 'gleich' ? 'mp.ok.gleich' : 'mp.ok', Object.assign({ x: task.solution === 'A' ? task.data.vars.wa : task.data.vars.wb, k: task.kind }, task.data.vars)) : T('me.ok.' + task.solution, task.data.vars)),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); if (d.pic) { cur.p = picField(cur.wrap, d); return; } cur.t = towers(cur.wrap, { heights: [d.a, d.b], names: [T('blue'), T('green')], max: d.max, layout: d.layout, offset: d.offset, small: d.max > 10 }); },
    applyHint(hi, task) { const d = task.data; if ((hi.action || {}).lines && cur.p) cur.p.autoLink(); if ((hi.action || {}).mark && d.a !== d.b) { const big = d.a > d.b ? 0 : 1, lo = Math.min(d.a, d.b), hiN = Math.max(d.a, d.b); cur.t.highlight(range(lo, hiN - 1).map(k => [big, k])); } },
    resultText: resultText('mehr')
  };

  /* =====================================================================================================
     2  Gleich viele machen (P1, AB I): Würfel aufstecken oder wegnehmen
     ===================================================================================================== */
  const gleich = {
    generate(level, lp, rng) {
      const max = top(level);
      for (;;) {
        const a = rng.int(1, max - 1), b = rng.int(1, max - 1); if (a === b || Math.abs(a - b) > (lp === 'F' ? 3 : 6)) continue;
        const v = { a, b, s: Math.max(a, b) };
        return { key: 'gl' + a + ':' + b, prompt: T('gl.p'), data: { a, b, max, vars: v }, answerType: 'component', solution: [v.s, v.s], hints: [hint(1, 'gl.h1', v, {}), hint(2, 'gl.h2', v, { show: true })], meta: { ab: 'I', competence: 'vergleichen' } };
      }
    },
    check(task, ans) { const [x, y] = ans.heights; return x === y && x >= 1 ? { ok: true, praise: T('gl.ok', { s: x }) } : res(false); },
    brief: ans => ans.heights.join(' und ') + ' Würfel',
    solve: task => ({ heights: task.solution }),
    label: task => 'Gleich viele machen: ' + task.data.a + ' und ' + task.data.b,
    praise: task => T('gl.ok', task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx); cur.t = towers(cur.wrap, { heights: [d.a, d.b], names: [T('blue'), T('green')], max: d.max, edit: true, small: d.max > 10 }); },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ heights: cur.t.getValue().heights })),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.t.setInteractive(false); cur.t.animateSolution([{ heights: task.solution }]); } },
    resultText: resultText('gleich')
  };

  /* =====================================================================================================
     3  Zeichen setzen (P4, AB I): <, > oder = antippen
     ===================================================================================================== */
  const zeichen = {
    generate(level, lp, rng) {
      const max = top(level), want = rng.pick(['<', '>', '=', '<', '>']);
      for (;;) {
        let l, r, lv, rv;
        if (lp === 'Fuchs' && !isPic(level)) { const x = rng.int(1, max - 1), y = rng.int(1, max - x), minus = rng.chance(0.4) && x > y; lv = minus ? x - y : x + y; l = x + (minus ? ' − ' : ' + ') + y; rv = want === '=' ? lv : rng.int(1, max); r = String(rv); if (rng.chance(0.5)) { [l, r] = [r, l]; [lv, rv] = [rv, lv]; } }
        else { const lo = lp === 'F' || isPic(level) ? 1 : 0; lv = rng.int(lo, max); rv = want === '=' ? lv : rng.int(lo, max); l = String(lv); r = String(rv); }
        if (sign(lv, rv) !== want) continue;
        const v = { l, r, word: T('sign.' + want) }, pic = isPic(level) ? Object.assign(picPair(rng, 'gleich'), { a: lv, b: rv }) : null;
        return { key: 'ze' + l + '?' + r + (pic ? 'p' : ''), prompt: T('ze.p'), data: { l, r, lv, rv, towers: lp === 'F' && !pic, max, vars: v, pic }, answerType: 'component', solution: want,
          hints: [hint(1, lp === 'Fuchs' ? 'ze.h1.gleich' : 'ze.h1', v, {}), hint(2, 'ze.h2', v, { show: true })], meta: { ab: 'I', competence: 'vergleichen' } };
      }
    },
    check(task, ans) { const s = task.solution; return ans === s ? res(true) : res(false, s !== '=' && ans !== '=' && ans != null ? 'ZEICHEN_RICHTUNG' : undefined); },
    brief: (ans, task) => task.data.l + ' ' + (ans || '?') + ' ' + task.data.r,
    solve: task => task.solution,
    label: task => task.data.l + ' ○ ' + task.data.r,
    praise: task => T('ze.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.slot = h('span', { class: 'a9-slot', 'aria-label': 'Platz für das Zeichen' });
      // Profil F: kleine Türme neben den Zahlen (bis 10 stehend, bis 20 liegend darunter)
      const tl = h('div', { class: 'a9-help' }), tr = h('div', { class: 'a9-help' }), up = d.towers && d.max <= 10;
      cur.wrap.append(h('div', { class: 'a9-compare' }, up ? tl : null, h('span', { class: 'a9-num', text: d.l }), cur.slot, h('span', { class: 'a9-num', text: d.r }), up ? tr : null));
      cur.signRow = h('div', { class: 'a9-signs', role: 'group', 'aria-label': T('ze.p') }); cur.wrap.append(cur.signRow);
      if (d.pic) { const box = h('div', { class: 'a9-help a9-pichelp' }); cur.wrap.insertBefore(box, cur.signRow); cur.p = picField(box, d.pic); }      // Stufe 3: oben so viele Bilder wie links, unten wie rechts
      if (up) { towers(tl, { heights: [d.lv], colors: [0], max: d.max, small: true }); towers(tr, { heights: [d.rv], colors: [1], max: d.max, small: true }); }
      else if (d.towers) { const box = h('div', { class: 'a9-help' }); cur.wrap.append(box); towers(box, { heights: [d.lv, d.rv], colors: [0, 1], max: d.max, small: true, layout: 'row' }); }
    },
    input(entry, task, submit) {
      const put = s => { cur.slot.replaceChildren(...(s ? [signCard(s)] : [])); };
      const cards = ['<', '>', '='].map(s => signCard(s, () => { if (cur.locked) return; put(s); submit(s); }));
      cur.signRow.append(...cards);      // die Kärtchen liegen im Arbeitsbereich: dort ist Platz für die volle Größe
      return { mark: k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); }, retry: () => {}, solution: t => put(t.solution), lock: () => { cur.locked = true; cards.forEach(c => { c.disabled = true; }); } };
    },
    applyHint(hi, task) { if ((hi.action || {}).show) cur.slot.replaceChildren(signCard(task.solution)); },
    resultText: resultText('zeichen')
  };

  /* =====================================================================================================
     4  Paare bilden – gerade oder ungerade (P1, AB I/II)
     ===================================================================================================== */
  const paare = {
    generate(level, lp, rng) {
      const n = rng.int(level === 1 ? (lp === 'F' ? 2 : 1) : 9, top(level)), even = n % 2 === 0, v = { n, k: Math.floor(n / 2) };
      return { key: 'pa' + n, prompt: T('pa.p', v), data: { n, even, material: !(lp === 'Fuchs' && level === 2), vars: v }, answerType: 'choice', solution: even ? 'gerade' : 'ungerade',
        choices: ['gerade', 'ungerade'].map(c => ({ value: c, label: T('pa.' + c, v) })), hints: [hint(1, 'pa.h1', v, { pair: true }), hint(2, n === 1 ? 'pa.h2.eins' : even ? 'pa.h2.gerade' : 'pa.h2.ungerade', v, { pair: true })], meta: { ab: level === 1 ? 'I' : 'II', competence: 'gerade' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, 'GERADE_UNGERADE')),
    solve: task => task.solution,
    label: task => task.data.n + ': gerade oder ungerade?',
    praise: task => T(task.data.even ? 'pa.ok.gerade' : 'pa.ok.ungerade', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.box = h('div', { class: 'a9-dotbox' }); cur.paired = false;
      cur.pair = () => { cur.paired = true; cur.box.replaceChildren(dots(d.n, true)); if (cur.btn) cur.btn.hidden = true; LA.app.paired = true; };
      cur.wrap.append(h('div', { class: 'a9-bignum', text: String(d.n) }), cur.box);
      LA.app.paired = false;
      if (d.material) { cur.box.append(dots(d.n, false)); cur.btn = h('button', { type: 'button', class: 'btn a9-pairbtn', text: T('pa.pair'), onclick: () => cur.pair() }); cur.wrap.append(cur.btn); }
    },
    applyHint(hi) { if ((hi.action || {}).pair) cur.pair(); },
    afterOk() { cur.pair(); },
    resultText: resultText('paare')
  };

  /* =====================================================================================================
     5  Wer steht wo? Ordnungszahlen (P2, AB I)
     ===================================================================================================== */
  const SYM = ['●', '▲', '■', '◆', '✚', '★', '♥', '☀', '☂', '♪'];
  const ordnung = {
    generate(level, lp, rng) {
      const n = lp === 'F' ? rng.int(4, 5) : level === 1 ? rng.int(5, 7) : rng.int(7, 10), k = rng.int(lp === 'F' ? 1 : 2, n), kind = lp === 'F' || rng.chance(0.6) ? 'tippe' : 'wievielte';
      const kids = rng.shuffle(range(0, 9)).slice(0, n), v = { ord: T('ord.' + k), color: T('color.' + kids[k - 1]), k };
      return { key: 'or' + kind[0] + kids.join('') + ':' + k, prompt: T('or.p.' + kind, v), data: { kids, k, kind, vars: v }, answerType: kind === 'tippe' ? 'component' : 'number', solution: kind === 'tippe' ? [k - 1] : k, maxLen: 2,
        hints: [hint(1, 'or.h1', v, {}), hint(2, 'or.h2.' + kind, v, { show: true })], meta: { ab: 'I', competence: 'ordnungszahl' } };
    },
    check(task, ans) {
      const d = task.data;
      if (d.kind === 'wievielte') return res(Number(ans) === d.k);
      if (ans.length === 1 && ans[0] === d.k - 1) return res(true);
      // alle Kinder bis zu dieser Stelle gewählt: die Ordnungszahl als Anzahl gedeutet
      return res(false, d.k > 1 && ans.length === d.k && ans.every((x, i) => x === i) ? 'ORDNUNG_KARDINAL' : undefined);
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? 'Stelle ' + ans.map(i => i + 1).join(', ') + ' gewählt' : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => (task.data.kind === 'tippe' ? 'Das ' + task.data.vars.ord + ' von ' : 'Stelle des Kindes an Platz ' + task.data.k + ' von ') + task.data.kids.length + ' Kindern',
    praise: task => T('or.ok.' + task.data.kind, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data, tap = d.kind === 'tippe';
      mount(stage, ctx);
      cur.sel = [];
      const kids = d.kids.map((c, i) => { const body = [h('span', { class: 'a9-head' }), h('span', { class: 'a9-body', text: SYM[c] })]; return tap ? h('button', { type: 'button', class: 'a9-kid a9-k' + c, 'aria-pressed': 'false', 'aria-label': T('or.child', { color: T('color.' + c) }), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i).sort((x, y) => x - y); cur.draw(); } }, body) : h('span', { class: 'a9-kid a9-k' + c, role: 'img', 'aria-label': T('or.child', { color: T('color.' + c) }) }, body); });
      cur.draw = () => kids.forEach((b, i) => { const on = cur.sel.includes(i) || (cur.markAt === i); if (tap) b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', on); });
      cur.wrap.append(h('div', { class: 'a9-queue' }, h('span', { class: 'a9-door', role: 'img', 'aria-label': T('or.door') }, h('span', { class: 'a9-doorknob' })), kids));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { if ((hi.action || {}).show) { const d = task.data; cur.locked = true; cur.sel = d.kind === 'tippe' ? [d.k - 1] : []; cur.markAt = d.k - 1; cur.draw(); } },
    resultText: resultText('ordnung')
  };

  /* =====================================================================================================
     6  Zahlen ordnen (P1, AB I): Karten der Reihe nach antippen
     ===================================================================================================== */
  const ordnen = {
    generate(level, lp, rng) {
      const n = lp === 'F' ? 3 : lp === 'S' ? 4 : 5, down = lp === 'Fuchs' && rng.chance(0.5), nums = rng.shuffle(range(level === 1 ? 0 : 5, top(level))).slice(0, n);
      const sol = nums.slice().sort((a, b) => (down ? b - a : a - b));
      if (nums.every((x, i) => x === sol[i])) nums.reverse();                 // nicht schon geordnet zeigen
      const v = { list: sol.join(', ') };
      return { key: 'on' + (down ? 'd' : 'u') + nums.join('.'), prompt: T(down ? 'on.p.ab' : 'on.p.auf'), data: { nums, down, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, down ? 'on.h1.ab' : 'on.h1.auf', v, {}), hint(2, 'on.h2', v, { show: true })], meta: { ab: 'I', competence: 'ordnen' } };
    },
    check(task, ans) { const s = task.solution; return ans.length === s.length && ans.every((x, i) => x === s[i]) ? res(true) : res(false, ans.length === s.length && ans.every((x, i) => x === s[s.length - 1 - i]) ? 'ZEICHEN_RICHTUNG' : undefined); },
    brief: ans => (ans.length ? ans.join(', ') : 'nichts geordnet'),
    solve: task => task.solution.slice(),
    label: task => 'Ordnen (' + (task.data.down ? 'absteigend' : 'aufsteigend') + '): ' + task.data.nums.join(', '),
    praise: task => T('on.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.seq = [];
      const pool = h('div', { class: 'a9-pool', role: 'group', 'aria-label': 'Zahlenkarten' }), row = h('div', { class: 'a9-row', role: 'group', 'aria-label': 'Deine Reihenfolge' }), back = h('button', { type: 'button', class: 'btn a9-back', text: T('back'), onclick: () => { if (cur.locked || !cur.seq.length) return; cur.seq.pop(); cur.draw(); } });
      cur.draw = () => {
        pool.replaceChildren(...d.nums.map(x => h('button', { type: 'button', class: 'btn a9-card', text: String(x), disabled: cur.locked || cur.seq.includes(x), onclick: () => { if (cur.locked) return; cur.seq.push(x); cur.draw(); } })));
        row.replaceChildren(...d.nums.map((_, i) => h('span', { class: 'a9-place' + (cur.seq[i] != null ? ' is-set' : ''), text: cur.seq[i] != null ? String(cur.seq[i]) : '' })));
        back.disabled = cur.locked || !cur.seq.length; LA.app.seq = cur.seq.slice();
      };
      cur.wrap.append(pool, row, back); cur.draw();
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.seq.slice(), () => cur.draw()),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.seq = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('ordnen')
  };

  /* =====================================================================================================
     7  Turm-Duell (zu zweit): würfeln, bauen, Zeichen setzen
     ===================================================================================================== */
  function duell(box, ctx) {
    box.classList.add('a9-duell');
    const rng = LA.rng.mulberry32(ctx.seed != null ? ctx.seed : (Date.now() & 0x7fffffff)), ROUNDS = 6;
    const say = h('p', { class: 'prompt', 'aria-live': 'polite' }), host = h('div', { class: 'a9-dhost' }), score = h('p', { class: 'a9-score' }), go = h('button', { type: 'button', class: 'btn btn-primary a9-go' });
    const signs = h('div', { class: 'a9-signs', role: 'group', 'aria-label': T('du.sign'), hidden: true });
    box.append(h('div', { class: 'a9-dtop' }, say, go), host, signs, score);
    let t = null, hgt, phase, round, good;
    const pub = () => { LA.app.duell = { phase, heights: hgt.slice(), round, good }; };
    const draw = () => {
      if (t) t.destroy();
      t = new TW(host, { heights: hgt, names: [T('du.kid', { k: 1 }), T('du.kid', { k: 2 })], max: 6 });
      signs.hidden = phase !== 'sign'; go.hidden = phase === 'sign';
      go.textContent = phase === 'roll1' ? T('du.roll', { k: 1 }) : phase === 'roll2' ? T('du.roll', { k: 2 }) : phase === 'shown' ? T('du.next') : T('du.new');
      score.textContent = T('du.score', { s: good, n: round }); pub();
    };
    const start = () => { hgt = [0, 0]; phase = 'roll1'; round = 0; good = 0; say.textContent = T('du.p'); draw(); };
    signs.append(...['<', '>', '='].map(s => signCard(s, () => {
      if (phase !== 'sign') return;
      const want = sign(hgt[0], hgt[1]), v = { a: hgt[0], b: hgt[1], word: T('sign.' + want) };
      round++; if (s === want) { good++; say.textContent = T('du.good', v); LA.feedback.tone(); } else say.textContent = T('du.bad', v);
      phase = round >= ROUNDS ? 'end' : 'shown'; if (phase === 'end') say.textContent += ' ' + T('du.end', { s: good, n: round });
      draw();
    })));
    go.onclick = () => {
      if (phase === 'roll1') { hgt = [rng.int(1, 6), 0]; phase = 'roll2'; }
      else if (phase === 'roll2') { hgt = [hgt[0], rng.int(1, 6)]; phase = 'sign'; say.textContent = T('du.sign'); }
      else if (phase === 'shown') { hgt = [0, 0]; phase = 'roll1'; say.textContent = T('du.p'); }
      else return start();
      draw();
    };
    if (ctx.onLeave) ctx.onLeave(() => t && t.destroy());
    start();
  }

  /* =====================================================================================================
     8  Zahlen-Fuchs (AB III)
     ===================================================================================================== */
  const FO = ['summe', 'warum', 'gerade', 'zwischen', 'passt'];
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), meta = { ab: 'III', competence: 'forschen' };
      const odd = () => 2 * rng.int(1, 4) + 1, even = () => 2 * rng.int(1, 5);
      if (kind === 'summe' || kind === 'warum') {
        const type = rng.pick(kind === 'warum' ? ['uu', 'gu'] : ['uu', 'gg', 'gu']), a = type === 'gg' || type === 'gu' ? even() : odd(), b = type === 'gg' ? even() : odd(), v = { a, b, s: a + b };
        if (kind === 'summe') { const sol = type === 'gu' ? 'ungerade' : 'gerade', order = rng.shuffle(['gerade', 'ungerade', 'mal']); return { key: 'summe' + type + a + '+' + b + order[0], kind, prompt: T('fo.summe.p.' + type), data: { type, a, b, vars: v }, answerType: 'choice', solution: sol, choices: order.map(o => ({ value: o, label: T('fo.summe.' + o) })), hints: [hint(1, 'fo.summe.h1', v, { pair: true }), hint(2, 'fo.summe.h2.' + type, v, { pair: true })], meta }; }
        const sol = type === 'uu' ? 'paar' : 'allein', order = rng.shuffle(['paar', 'allein', 'gross']);
        return { key: 'warum' + type + a + '+' + b + order[0], kind, prompt: T('fo.warum.p.' + type, v), data: { type, a, b, vars: v }, answerType: 'choice', solution: sol, choices: order.map(o => ({ value: o, label: T('fo.warum.' + o) })), hints: [hint(1, 'fo.warum.h1', v, { pair: true }), hint(2, 'fo.warum.h2.' + type, v, { pair: true })], meta };
      }
      if (kind === 'gerade') {
        const which = rng.pick(['gerade', 'ungerade']), n = rng.int(3, 5), all = rng.shuffle(range(1, 20)), good = all.filter(x => (x % 2 === 0) === (which === 'gerade')).slice(0, n), bad = all.filter(x => (x % 2 === 0) !== (which === 'gerade')).slice(0, 8 - n);
        const cards = rng.shuffle(good.concat(bad)), sol = cards.map((x, i) => ((x % 2 === 0) === (which === 'gerade') ? i : -1)).filter(i => i >= 0), v = { list: sol.map(i => cards[i]).sort((p, q) => p - q).join(', ') };
        return { key: 'gerade' + which[0] + cards.join('.'), kind, prompt: T('fo.gerade.p.' + which), data: { which, cards, vars: v }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.gerade.h1', v, {}), hint(2, 'fo.gerade.h2', v, { show: true })], meta };
      }
      const a = rng.int(1, 14), b = a + rng.int(2, 6), inside = range(a + 1, b - 1), v = { a, b, a1: a + 1, s: inside.length, list: inside.join(', ') };
      if (kind === 'zwischen') return { key: 'zwischen' + a + '-' + b, kind, prompt: T('fo.zwischen.p', v), data: { a, b, vars: v }, answerType: 'number', solution: inside.length, maxLen: 2, hints: [hint(1, 'fo.zwischen.h1', v, {}), hint(2, inside.length === 1 ? 'fo.zwischen.h2.1' : 'fo.zwischen.h2', v, {})], meta };
      const extra = rng.shuffle(range(Math.max(0, a - 4), Math.min(20, b + 4)).filter(x => x <= a || x >= b)).slice(0, 8 - Math.min(inside.length, 4)), cards = rng.shuffle(rng.shuffle(inside).slice(0, 4).concat(extra)).slice(0, 8);
      const sol = cards.map((x, i) => (x > a && x < b ? i : -1)).filter(i => i >= 0), v2 = Object.assign({}, v, { list: sol.map(i => cards[i]).sort((p, q) => p - q).join(', ') });
      return { key: 'passt' + a + '-' + b + ':' + cards.join('.'), kind: 'passt', prompt: T('fo.passt.p'), data: { a, b, cards, vars: v2 }, answerType: 'component', solution: sol, hints: [hint(1, 'fo.passt.h1', v2, {}), hint(2, 'fo.passt.h2', v2, { show: true })], meta };
    },
    check(task, ans) {
      const k = task.kind;
      if (k === 'summe' || k === 'warum') return res(ans === task.solution);
      if (k === 'zwischen') return res(Number(ans) === task.solution);
      return res(ans.length === task.solution.length && ans.every((x, i) => x === task.solution[i]));
    },
    brief: (ans, task) => (Array.isArray(ans) ? (ans.length ? ans.map(i => task.data.cards[i]).join(', ') : 'nichts gewählt') : String(ans)),
    solve: task => task.solution,
    label: task => { const d = task.data; return { summe: 'Summe aus ' + ({ uu: 'zwei ungeraden', gg: 'zwei geraden', gu: 'gerader und ungerader' }[d.type]) + ' Zahlen', warum: 'Begründe: ' + ({ uu: 'ungerade + ungerade', gu: 'gerade + ungerade' }[d.type]), gerade: 'Finde alle ' + (d.which === 'gerade' ? 'geraden' : 'ungeraden') + ' Zahlen', zwischen: 'Zahlen zwischen ' + d.a + ' und ' + d.b, passt: 'Finde alle Zahlen: ' + d.a + ' < □ < ' + d.b }[task.kind]; },
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, k = task.kind;
      mount(stage, ctx);
      if (k === 'summe' || k === 'warum') {
        cur.box = h('div', { class: 'a9-sumbox' });
        const draw = paired => cur.box.replaceChildren(h('div', { class: 'a9-sumpart' }, h('span', { class: 'a9-num', text: String(d.a) }), dots(d.a, paired, 'a9-blue')), h('span', { class: 'a9-plus', text: '+' }), h('div', { class: 'a9-sumpart' }, h('span', { class: 'a9-num', text: String(d.b) }), dots(d.b, paired, 'a9-green')));
        cur.pair = () => { draw(true); LA.app.paired = true; }; LA.app.paired = k === 'warum';
        draw(k === 'warum'); cur.wrap.append(cur.box);
      } else if (k === 'zwischen') cur.wrap.append(h('div', { class: 'a9-compare' }, h('span', { class: 'a9-num', text: String(d.a) }), h('span', { class: 'a9-dotsline', text: '…' }), h('span', { class: 'a9-num', text: String(d.b) })));
      else {
        cur.sel = [];
        const btns = d.cards.map((x, i) => h('button', { type: 'button', class: 'btn a9-card', 'aria-pressed': 'false', text: String(x), onclick: () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(q => q !== i) : cur.sel.concat(i).sort((p, q) => p - q); cur.draw(); } }));
        cur.draw = () => btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); });
        if (k === 'passt') cur.wrap.append(h('div', { class: 'a9-compare' }, h('span', { class: 'a9-num', text: String(d.a) }), signCard('<'), h('span', { class: 'a9-box', role: 'img', 'aria-label': 'Kästchen' }), signCard('<'), h('span', { class: 'a9-num', text: String(d.b) })));
        cur.wrap.append(h('div', { class: 'a9-pool a9-eight', role: 'group' }, btns));
      }
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice()),
    applyHint(hi, task) { const a = hi.action || {}; if (a.pair && cur.pair) cur.pair(); if (a.show && cur.draw) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    afterOk(task) { if (cur.pair) cur.pair(); },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     9  Eins-zu-eins zuordnen (W-A9, Stufe 3, P1): je ein Bild oben mit einem unten verbinden – was bleibt übrig?
     ===================================================================================================== */
  const zuordnen = {
    generate(level, lp, rng) {
      const want = rng.pick(['A', 'B', 'gleich', 'A', 'B']), d = picPair(rng, want), v = Object.assign({ k: Math.min(d.a, d.b), r: Math.abs(d.a - d.b), w: d.a > d.b ? d.vars.wa : d.vars.wb }, d.vars);
      return { key: 'zu' + d.a + ':' + d.b + d.pa + d.pb + (d.struct ? 's' : 'v'), kind: want === 'gleich' ? 'gleich' : 'rest', prompt: T('zu.p'), data: Object.assign(d, { vars: v, pic: true }), answerType: 'component', solution: v.k,
        hints: [hint(1, 'zu.h1', v, {}), hint(2, want === 'gleich' ? 'zu.h2.gleich' : 'zu.h2', v, { lines: true })], meta: { ab: 'I', competence: 'vergleichen' } };
    },
    /** Antwort: Liste der Paare [oben, unten]. Richtig, wenn jedes Bild höchstens einmal verbunden ist und keine Linie mehr möglich ist. */
    check(task, ans) {
      const d = task.data, pr = (ans && ans.pairs) || [];
      const okPairs = pr.every(p => p[0] >= 0 && p[0] < d.a && p[1] >= 0 && p[1] < d.b) && new Set(pr.map(p => p[0])).size === pr.length && new Set(pr.map(p => p[1])).size === pr.length;
      if (!okPairs) return res(false);
      if (pr.length < task.solution) return { ok: false, obs: ['noch nicht alle verbunden'] };
      return res(true);
    },
    brief: ans => ((ans && ans.pairs) || []).length + ' Linien',
    solve: task => ({ pairs: Array.from({ length: task.solution }, (_, k) => [k, k]) }),
    label: task => 'Zuordnen: ' + task.data.a + ' ' + PL[task.data.pa] + ' und ' + task.data.b + ' ' + PL[task.data.pb],
    praise: task => T(task.kind === 'gleich' ? 'zu.ok.gleich' : 'zu.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.p = picField(cur.wrap, task.data, { link: true }); },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ pairs: cur.p.pairs.map(p => p.slice()) }), () => { cur.p.locked = true; }),
    applyHint(hi) { if ((hi.action || {}).lines) { cur.p.locked = true; cur.p.autoLink(); } },
    afterOk() { cur.p.showAlone = true; cur.p.redraw(); },
    resultText: resultText('zuordnen')
  };

  LA.app = {
    setSetting(k, v) { if (v === undefined) delete forced[k]; else forced[k] = v; },
    modes: { mehr, gleich, zeichen, paare, ordnung, ordnen, duell: { free: duell }, forscher, zuordnen }, sign, signSvg, PICS
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
