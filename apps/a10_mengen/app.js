/* A10 Zahlen bis 10: Mengen und Bilder – App-Karte A10 in LERNAPPS_ERWEITERUNG.md.
   Übungsformen: zaehlen · blitz · gleich · vergleich · bilder · ergaenzen · invarianz · zoo (zu zweit) · detektiv (Fuchs)
   Darstellungen aus core/components/zahlbilder.js; Bilder von symbole.urff.app (Q3), ohne Bild eigene Kreise.
   Ganz ohne Lesen bedienbar (Q2): jede Aufgabe hat eine Vorlese-Fassung (spoken), Antworten durch Antippen oder Ziffern. */
(function (g) {
  'use strict';
  const LA = g.LA, ZB = LA.Zahlbild;
  const T = (k, v, i) => LA.t(k, v, i), TS = (k, v, i) => LA.ts(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), spoken: TS(key, vars), action: action || {} });
  const near = (a, s) => (Math.abs(a - s) === 1 ? 'Z±1' : undefined);
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const word = n => (LA.speech && LA.speech.zahlwort ? LA.speech.zahlwort(n) : String(n));
  const say = text => { try { if (LA.speech && LA.speech.speak) LA.speech.speak(text); } catch (e) { /* ohne Sprachausgabe */ } LA.app.said = text; };

  /* ---------- Stufen und Bildthemen ---------- */
  const LV = { 1: { min: 1, max: 3 }, 2: { min: 1, max: 5 }, 3: { min: 1, max: 6 }, 4: { min: 1, max: 10, order: true }, 5: { min: 1, max: 10, scatter: true }, 6: { min: 0, max: 10, zero: true } };
  /** Zahl einer Stufe; Stufe 6 bringt die Null oft genug, sonst bevorzugt die oberen Zahlen (die kleinen sind schnell sicher) */
  function num(level, rng, lo) {
    const L = LV[level], min = Math.max(L.min, lo == null ? L.min : lo);
    if (L.zero && min === 0 && rng.chance(0.22)) return 0;
    if (L.max === 10 && rng.chance(0.7)) return rng.int(Math.max(min, 5), 10);
    return rng.int(Math.max(min, L.zero ? 1 : min), L.max);
  }
  const THEMES = { obst: ['apfel', 'birne', 'banane', 'trauben'], spielzeug: ['ball', 'luftballon', 'puppe', 'kuschelbaer'], tiere: ['ente', 'hase', 'hund', 'fisch', 'schnecke', 'pferd'] };
  let forced = {};
  const setting = (k, def) => { if (k in forced) return forced[k]; try { const a = LA.profiles.settings.app; return a && a[k] != null ? a[k] : def; } catch (e) { return def; } };
  function pickSym(rng) { const t = setting('thema', 'gemischt'); return rng.pick(THEMES[t] || [].concat(THEMES.obst, THEMES.spielzeug, THEMES.tiere)); }
  /** Name eines Bildes: „ein Apfel“ / „7 Äpfel“ */
  const noun = (sym, n) => T('sym.' + sym + (n === 1 ? '.1' : ''));
  const symSrc = sym => { const e = (LA.data && LA.data.symbole || {})[sym]; return e ? e.src : null; };

  /* ---------- Darstellung ---------- */
  let cur = null, trace = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'a10-mat' }), zone = h('div', { class: 'a10-zone' });
    stage.append(wrap);
    if (LA.shell.promptEl) LA.shell.promptEl.parentNode.append(zone);
    const c = cur = { wrap, zone, stage, ctx, timers: [], parts: [] };
    trace = null;
    ctx.onLeave(() => { if (c.cancel) c.cancel(); for (const t of c.timers) clearTimeout(t); for (const p of c.parts) p.destroy(); zone.remove(); });
    return c;
  }
  const later = (fn, ms) => { cur.timers.push(setTimeout(fn, ms)); };
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; if (onLock) onLock(); } });
  const bigNum = n => h('div', { class: 'a10-target', role: 'img', 'aria-label': 'Zahl ' + n, text: String(n) });
  /** Knopf mit Symbol (Nichtleser) bzw. Wort; liest beim Antippen vor, wenn das Kind noch nicht liest */
  function symBtn(label, icon, cls, onclick) {
    const b = h('button', { type: 'button', class: 'btn ' + (cls || '') });
    LA.symLabel(b, label, icon);
    b.addEventListener('click', onclick);
    return b;
  }
  /** Zählen sichtbar und hörbar machen: Bilder der Reihe nach markieren, Zahlwort sprechen, am Ende die Anzahl betonen */
  function countAloud(els, n, done) {
    els.forEach(e => e.classList.remove('is-hl'));
    const order = els.slice(0, n);
    order.forEach((e, i) => later(() => { e.classList.add('is-hl'); say(word(i + 1)); }, 650 * i));
    later(() => { say(T('count.end', { n: word(n) })); if (done) done(); }, 650 * n + 200);
  }
  /** Positionen in Lesereihenfolge (erst oben, dann links) – so zählt die Hilfe */
  const readOrder = pos => pos.map((p, i) => [p, i]).sort((a, b) => (Math.abs(a[0].y - b[0].y) > 6 ? a[0].y - b[0].y : a[0].x - b[0].x)).map(x => x[1]);

  /* =====================================================================================================
     1  Zählen im Bild (P1, AB I): Bilder antippen – Zählspur, Mitsprechen, Doppeltzählen erkennen
     ===================================================================================================== */
  const zaehlen = {
    generate(level, lp, rng) {
      const n = num(level, rng), sym = pickSym(rng);
      const kind = LV[level].scatter || (lp === 'Fuchs' && level >= 2) ? 'scatter' : LV[level].order ? 'row' : rng.pick(lp === 'F' ? ['row', 'dice'] : ['row', 'dice', 'scatter']);
      const pos = ZB.layout(n, kind, rng, { h: 60, size: kind === 'scatter' ? 13 : 15 });
      const v = { n, x: noun(sym, 2), xn: noun(sym, n), list: range(1, n).map(word).join(', '), nw: word(n) };
      return { key: 'za' + n + kind[0] + sym + (kind === 'scatter' ? pos.map(p => Math.round(p.x / 10) + '' + Math.round(p.y / 10)).join('') : ''), prompt: T('za.p', v), spoken: TS('za.p', v),
        data: { n, sym, kind, pos, vars: v }, answerType: 'number', solution: n, maxLen: 2,
        hints: [hint(1, 'za.h1', v, { row: true }), hint(2, n === 0 ? 'za.h2.0' : 'za.h2', v, { count: true })], meta: { ab: 'I', competence: 'zaehlen' } };
    },
    /** Fehler aus der Zählspur: alle einmal angetippt und doch eine andere Zahl = Kardinalprinzip; doppelt angetippt und zu viel = doppelt gezählt */
    check(task, ans) {
      const n = task.solution, a = Number(ans);
      if (a === n) return res(true);
      const tr = trace;
      if (tr && tr.counted === n && tr.doubles === 0 && n > 0) return res(false, 'KARDINAL');
      if (tr && tr.doubles > 0 && a > n) return res(false, 'ZAEHL_DOPPELT');
      if (tr && tr.counted < n && a === tr.counted) return res(false, 'ZAEHL_AUSGELASSEN');
      return res(false, near(a, n));
    },
    solve: task => task.solution,
    label: task => task.data.n + ' ' + noun(task.data.sym, task.data.n) + ' zählen (' + ({ row: 'in Reihen', dice: 'wie Würfelaugen', scatter: 'verstreut' })[task.data.kind] + ')',
    praise: task => T(task.data.n === 0 ? 'za.ok.0' : 'za.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      const counted = [];
      trace = { counted: 0, doubles: 0 };
      const sc = ZB.scene(d.pos, { h: 60, src: symSrc(d.sym), cls: 'a10-count', itemLabel: i => noun(d.sym, 1) + ' ' + (i + 1),
        tap: (i, el) => {
          if (cur.locked) return;
          if (counted.includes(i)) { trace.doubles++; el.classList.add('is-twice'); later(() => el.classList.remove('is-twice'), 400); say(T('za.twice')); }
          else { counted.push(i); el.classList.add('is-counted'); say(word(counted.length)); }
          trace.counted = counted.length; LA.app.trace = Object.assign({}, trace);
        } });
      cur.sc = sc;
      const clear = symBtn(T('za.clear'), 'again', 'a10-clear', () => { if (cur.locked) return; counted.length = 0; trace.counted = 0; trace.doubles = 0; sc.items.forEach(e => e.classList.remove('is-counted', 'is-hl')); LA.app.trace = Object.assign({}, trace); });
      cur.wrap.classList.add('is-fill');                                   // Zählfeld füllt den Platz, das Seitenverhältnis bleibt
      cur.wrap.append(h('div', { class: 'a10-field' }, sc), clear);
      LA.app.trace = Object.assign({}, trace);
    },
    applyHint(hi, task) {
      const a = hi.action || {}, d = task.data;
      if (a.row && d.kind !== 'row') cur.sc.moveTo(ZB.layout(d.n, 'row', null, { h: 60, size: 13 }));
      if (a.count) { const pos = a.row || d.kind === 'row' ? ZB.layout(d.n, 'row', null, { h: 60, size: 13 }) : d.pos; countAloud(readOrder(pos).map(i => cur.sc.items[i]), d.n); }
    },
    resultText: resultText('zaehlen')
  };

  /* =====================================================================================================
     2  Wie viele? Auf einen Blick (P3, AB I): Würfel-, Finger- oder Eierbild kurz zeigen, dann zudecken
     ===================================================================================================== */
  const blitz = {
    generate(level, lp, rng) {
      const n = num(level, rng), kinds = ['dice', 'hands'].concat(LV[level].max > 6 ? ['eggs'] : []), kind = rng.pick(kinds);
      const [p1, p2] = kind === 'dice' ? (ZB.diceParts(n).length > 1 ? ZB.diceParts(n) : [n, 0]) : kind === 'hands' ? ZB.handParts(n) : [Math.min(5, n), Math.max(0, n - 5)];
      const v = { n, a: p1, b: p2, nw: word(n) };
      const h2 = n === 0 ? 'bl.h2.0' : 'bl.h2.' + kind + (p2 ? '.2' : '');
      return { key: 'bl' + kind[0] + n, prompt: T('bl.p'), spoken: TS('bl.p'), data: { n, kind, vars: v }, answerType: 'number', solution: n, maxLen: 2,
        hints: [hint(1, 'bl.h1', v, { flash: 2 }), hint(2, h2, v, { show: true })], meta: { ab: 'I', competence: 'simultan' } };
    },
    check: (task, ans) => res(Number(ans) === task.solution, near(Number(ans), task.solution)),
    solve: task => task.solution,
    label: task => 'Blitzblick: ' + ({ dice: 'Würfelbild', hands: 'Fingerbild', eggs: 'Eierkarton' })[task.data.kind] + ' ' + task.data.n,
    praise: task => T('bl.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      const pic = h('div', { class: 'a10-flashpic a10-' + d.kind }, ZB.make(d.kind, d.n)), cover = h('div', { class: 'a10-cover', 'aria-hidden': 'true' });
      cur.box = h('div', { class: 'a10-flash is-covered' }, pic, cover);
      cur.cover = on => cur.box.classList.toggle('is-covered', on);
      const start = symBtn(T('bl.start'), 'play', 'btn-primary a10-start', () => { start.disabled = true; flashFor(setting('blitzMs', 1000)); });
      cur.wrap.append(cur.box, start);
      cur.start = start;
    },
    applyHint(hi, task) {
      const a = hi.action || {};
      if (a.flash) flashFor(setting('blitzMs', 1000) * a.flash);
      if (a.show) { cur.cancel && cur.cancel(); cur.cover(false); }
    },
    /** Nach der richtigen Antwort: aufdecken und fragen „Wie hast du es gesehen?“ (gezählt → ZAEHLT) */
    afterOk(task, ctx, entry) {
      if (cur.cancel) cur.cancel();
      cur.cover(false);
      if (cur.start) cur.start.remove();
      const row = h('div', { class: 'a10-how', role: 'group', 'aria-label': T('bl.how') }, h('span', { class: 'a10-how-q', text: T('bl.how') }));
      for (const [id, icon] of [['glance', 'eye'], ['counted', 'hand']]) row.append(symBtn(T('bl.how.' + id), icon, 'a10-how-' + id, () => {
        entry.how = id;
        if (id === 'counted') entry.obs = (entry.obs || []).concat(['ZAEHLT']);
        row.replaceChildren(h('span', { text: T('bl.how.thanks') }));
        LA.shell.save();
      }));
      cur.zone.replaceChildren(row);
      if (LA.shell.noread) say(T('bl.how'));
    },
    resultText: resultText('blitz')
  };
  /** Bild für ms Millisekunden zeigen, dann zudecken; die gemessene Dauer steht in LA.app.lastFlash */
  function flashFor(ms) {
    if (cur.cancel) cur.cancel();
    let stop = false, timer = null;
    cur.cancel = () => { stop = true; clearTimeout(timer); };
    cur.cover(false);
    const t0 = performance.now();
    const tick = () => {
      if (stop) return;
      const left = ms - (performance.now() - t0);
      if (left <= 3) { cur.cover(true); LA.app.lastFlash = { ms, actual: performance.now() - t0 }; return; }
      if (left > 30) timer = setTimeout(tick, left - 22); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* =====================================================================================================
     3  Gleich viele (P1, AB I): für jedes Bild einen Teller legen – Linien zeigen die Paare
     ===================================================================================================== */
  const PLATES = 10;
  const plateX = i => 5 + i * 10;
  const gleich = {
    generate(level, lp, rng) {
      const n = num(level, rng, 1), sym = pickSym(rng), kind = LV[level].scatter || lp === 'Fuchs' ? 'scatter' : 'spread';
      // Bilder oben verteilt, nicht über den Tellerplätzen ausgerichtet: die Linien zeigen die Eins-zu-eins-Zuordnung
      const pos = kind === 'scatter' ? ZB.layout(n, 'scatter', rng, { h: 32, size: 10 }) : range(0, n - 1).map(i => ({ x: Math.round((100 / (n + 1)) * (i + 1) * 10) / 10, y: n > 6 ? 8 + (i % 2) * 14 : 12 + (i % 2) * 6, s: 11 }));
      const v = { n, x: noun(sym, 2), xn: noun(sym, n), nw: word(n) };
      return { key: 'gl' + n + sym + kind[0] + (kind === 'scatter' ? pos.map(p => Math.round(p.x / 10)).join('') : ''), prompt: T('gl.p', v), spoken: TS('gl.p', v),
        data: { n, sym, pos, kind, vars: v }, answerType: 'component', solution: n,
        hints: [hint(1, 'gl.h1', v, { lines: true }), hint(2, 'gl.h2', v, { show: true })], meta: { ab: 'I', competence: 'zaehlen' } };
    },
    check: (task, ans) => res(Number(ans) === task.solution, near(Number(ans), task.solution)),
    brief: ans => ans + ' Teller',
    solve: task => task.solution,
    label: task => 'Gleich viele: ' + task.data.n + ' ' + noun(task.data.sym, task.data.n),
    praise: task => T('gl.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      const sc = ZB.scene(d.pos, { h: 60, src: symSrc(d.sym), label: d.n + ' ' + noun(d.sym, d.n), cls: 'a10-pair' });
      const NSx = 'http://www.w3.org/2000/svg', lines = document.createElementNS(NSx, 'g'), plates = document.createElementNS(NSx, 'g');
      lines.setAttribute('class', 'a10-lines'); plates.setAttribute('class', 'a10-plates');
      sc.insertBefore(lines, sc.firstChild); sc.append(plates);
      cur.on = new Array(PLATES).fill(false);
      const itemOrder = d.pos.map((p, i) => [p.x, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      cur.draw = () => {
        plates.replaceChildren(); lines.replaceChildren();
        const set = cur.on.map((o, i) => (o ? i : -1)).filter(i => i >= 0);
        set.forEach((pi, k) => { if (k < itemOrder.length) { const p = d.pos[itemOrder[k]], l = document.createElementNS(NSx, 'line'); l.setAttribute('x1', p.x); l.setAttribute('y1', p.y + p.s / 2); l.setAttribute('x2', plateX(pi)); l.setAttribute('y2', 48); lines.append(l); } });
        sc.items.forEach((e, i) => e.classList.toggle('is-alone', !!cur.showAlone && itemOrder.indexOf(i) >= set.length));
        for (let i = 0; i < PLATES; i++) {
          const gEl = document.createElementNS(NSx, 'g');
          gEl.setAttribute('class', 'a10-plate' + (cur.on[i] ? ' is-on' : '') + (cur.showAlone && cur.on[i] && set.indexOf(i) >= itemOrder.length ? ' is-alone' : ''));
          gEl.setAttribute('role', 'button'); gEl.setAttribute('tabindex', '0'); gEl.setAttribute('aria-pressed', String(cur.on[i]));
          gEl.setAttribute('aria-label', 'Platz ' + (i + 1) + (cur.on[i] ? ': Teller' : ': leer'));
          gEl.innerHTML = `<rect x="${plateX(i) - 5}" y="42" width="10" height="14" fill="transparent"/><circle class="a10-plate-c" cx="${plateX(i)}" cy="50" r="4.2"/>`;
          const go = e => { e.preventDefault(); if (cur.locked) return; cur.on[i] = !cur.on[i]; cur.draw(); const k = cur.on.filter(Boolean).length; if (cur.on[i]) say(word(k)); };
          gEl.addEventListener('click', go); gEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(e); });
          plates.append(gEl);
        }
        LA.app.plates = cur.on.filter(Boolean).length;
      };
      cur.sc = sc;
      cur.wrap.append(h('div', { class: 'a10-field' }, sc));
      cur.draw();
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.on.filter(Boolean).length, () => cur.draw()),
    applyHint(hi, task) {
      const a = hi.action || {};
      if (a.lines) { cur.showAlone = true; cur.draw(); }
      if (a.show) { cur.on = range(0, PLATES - 1).map(i => i < task.solution); cur.locked = true; cur.draw(); }
    },
    resultText: resultText('gleich')
  };

  /* =====================================================================================================
     4  Mehr oder weniger? (P2, AB I): zwei Mengen, oft mit großen Bildern auf der Seite mit weniger (Falle)
     ===================================================================================================== */
  const vergleich = {
    generate(level, lp, rng) {
      const L = LV[level], ask = lp === 'F' ? 'mehr' : rng.pick(['mehr', 'mehr', 'weniger']), same = lp !== 'F' && rng.chance(0.15);
      for (;;) {
        const a = rng.int(Math.max(1, L.min), L.max), b = same ? a : rng.int(Math.max(1, L.min), L.max);
        if (!same && (a === b || Math.abs(a - b) > (lp === 'F' ? 4 : 3) || Math.abs(a - b) < (lp === 'F' ? 2 : 1))) continue;
        const trap = !same && (level >= 3 || lp === 'Fuchs') ? rng.chance(0.65) : rng.chance(0.3);
        const fewer = a < b ? 'A' : 'B', sym = pickSym(rng);
        const size = side => (trap && !same && side === fewer ? ((side === 'A' ? a : b) <= 4 ? 24 : (side === 'A' ? a : b) <= 6 ? 20 : 17) : ((side === 'A' ? a : b) <= 6 ? 15 : 12));
        const pos = ['A', 'B'].map(side => ZB.layout(side === 'A' ? a : b, 'scatter', rng, { h: 80, size: size(side) }));
        const sol = same ? 'gleich' : (ask === 'mehr') === (a > b) ? 'A' : 'B';
        const v = { a, b, x: noun(sym, 2), aw: word(a), bw: word(b) };
        return { key: 've' + ask[0] + a + ':' + b + (trap ? 't' : '') + sym, prompt: T('ve.p.' + ask, v), spoken: TS('ve.p.' + ask, v),
          data: { a, b, ask, trap: trap && !same, big: trap && !same ? fewer : null, sym, pos, vars: v }, answerType: 'component', solution: sol,
          hints: [hint(1, trap && !same ? 've.h1.trap' : 've.h1', v, {}), hint(2, same ? 've.h2.same' : 've.h2.' + ask + '.' + sol, v, { count: true })], meta: { ab: 'I', competence: 'vergleichen' } };
      }
    },
    check(task, ans) {
      const d = task.data;
      if (ans === task.solution) return res(true);
      return res(false, d.trap && ans === d.big ? 'GROESSE_STATT_ANZAHL' : undefined);
    },
    brief: ans => ({ A: 'linke Seite', B: 'rechte Seite', gleich: 'gleich viele' })[ans] || String(ans),
    solve: task => task.solution,
    label: task => 'Wo sind ' + task.data.ask + '? ' + task.data.a + ' und ' + task.data.b + (task.data.trap ? ' (große Bilder bei weniger)' : ''),
    praise: task => T(task.solution === 'gleich' ? 've.ok.same' : 've.ok.' + task.data.ask, Object.assign({ w: task.solution === 'A' ? task.data.a : task.data.b, o: task.solution === 'A' ? task.data.b : task.data.a }, task.data.vars)),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.panels = ['A', 'B'].map((side, j) => {
        const sc = ZB.scene(d.pos[j], { h: 80, src: symSrc(d.sym), label: (side === 'A' ? d.a : d.b) + ' ' + noun(d.sym, 2) });
        const cnt = h('span', { class: 'a10-cnt', hidden: true, text: String(side === 'A' ? d.a : d.b) });
        const b = h('button', { type: 'button', class: 'a10-side', 'data-side': side, 'aria-label': T(side === 'A' ? 've.left' : 've.right') }, sc, cnt);
        b.addEventListener('click', () => { if (cur.locked || !cur.submit) return; cur.mark(side); cur.submit(side); });
        return { side, b, sc, cnt };
      });
      cur.eq = h('button', { type: 'button', class: 'btn a10-eq', 'data-side': 'gleich', 'aria-label': T('ve.same') }, h('span', { class: 'a10-eq-sign', text: '=' }), h('span', { class: 'a10-eq-word', text: T('ve.same') }));
      cur.eq.addEventListener('click', () => { if (cur.locked || !cur.submit) return; cur.mark('gleich'); cur.submit('gleich'); });
      cur.mark = s => { cur.panels.forEach(p => p.b.classList.toggle('is-sel', p.side === s)); cur.eq.classList.toggle('is-sel', s === 'gleich'); };
      cur.wrap.append(h('div', { class: 'a10-sides' }, cur.panels[0].b, cur.panels[1].b), cur.eq);
    },
    input(entry, task, submit) {
      cur.submit = submit;
      return { mark: k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); }, retry: () => cur.mark(null), solution: t => cur.mark(t.solution), lock: () => { cur.locked = true; } };
    },
    applyHint(hi) { if ((hi.action || {}).count) cur.panels.forEach(p => { p.cnt.hidden = false; }); },
    resultText: resultText('vergleich')
  };

  /* =====================================================================================================
     5  Eine Zahl – viele Bilder (P2, AB II): alle Darstellungen der Zahl finden (Darstellungswechsel)
     ===================================================================================================== */
  const BILD_KINDS = ['dice', 'hands', 'eggs', 'strip', 'set'];
  const bilder = {
    generate(level, lp, rng) {
      const L = LV[level], n = num(level, rng), total = lp === 'F' ? 4 : 6, k = lp === 'F' ? 2 : rng.int(2, 3), sym = pickSym(rng);
      const good = rng.shuffle(BILD_KINDS.slice()).slice(0, k).map(kind => ({ kind, n }));
      const near2 = range(Math.max(L.min, n - 2), Math.min(L.max, n + 2)).filter(m => m !== n && (lp === 'Fuchs' || Math.abs(m - n) <= 2));
      const bad = [];
      while (bad.length < total - k) {
        const m = rng.pick(near2.length ? near2 : [n + 1]), kind = rng.pick(BILD_KINDS);
        if (!bad.some(c => c.kind === kind && c.n === m)) bad.push({ kind, n: m });
      }
      const cards = rng.shuffle(good.concat(bad)), sol = cards.map((c, i) => (c.n === n ? i : -1)).filter(i => i >= 0);
      const setPos = cards.map(c => (c.kind === 'set' ? ZB.layout(c.n, 'row', null, { h: 40, size: 18 }) : null));
      const v = { n, nw: word(n), list: sol.length };
      return { key: 'bi' + n + ':' + cards.map(c => c.kind[0] + c.n).join(''), prompt: T('bi.p', v), spoken: TS('bi.p', v), data: { n, cards, sym, setPos, vars: v }, answerType: 'component', solution: sol,
        hints: [hint(1, 'bi.h1', v, {}), hint(2, 'bi.h2', v, { show: true })], meta: { ab: 'II', competence: 'darstellen' } };
    },
    check(task, ans) {
      const s = task.solution, a = (ans || []).slice().sort((x, y) => x - y);
      if (a.length === s.length && a.every((x, i) => x === s[i])) return res(true);
      return res(false, a.some(i => !s.includes(i) && Math.abs(task.data.cards[i].n - task.data.n) === 1) ? 'Z±1' : undefined);
    },
    brief: (ans, task) => (ans.length ? ans.map(i => task.data.cards[i].n).join(', ') : 'nichts gewählt'),
    solve: task => task.solution.slice(),
    label: task => 'Bilder zur ' + task.data.n + ' finden (' + task.solution.length + ' von ' + task.data.cards.length + ')',
    praise: task => T('bi.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.sel = [];
      const btns = d.cards.map((c, i) => {
        const pic = c.kind === 'set' ? ZB.scene(d.setPos[i], { h: 40, src: symSrc(d.sym), label: c.n + ' ' + noun(d.sym, c.n) }) : ZB.make(c.kind, c.n);
        const b = h('button', { type: 'button', class: 'a10-card a10-' + c.kind, 'aria-pressed': 'false', 'data-n': String(c.n) }, pic);
        b.addEventListener('click', () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i); cur.draw(); });
        return b;
      });
      cur.draw = () => { btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); }); LA.app.sel = cur.sel.slice(); };
      cur.wrap.append(bigNum(d.n), h('div', { class: 'a10-cards' + (d.cards.length === 4 ? ' is-four' : ''), role: 'group', 'aria-label': T('bi.group') }, btns));
      cur.draw();
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice().sort((a, b) => a - b), () => cur.draw()),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } },
    resultText: resultText('bilder')
  };

  /* =====================================================================================================
     6  Dazu und weg (P1, AB I): „Male dazu, bis es 7 sind.“ / „Streiche weg, bis es 4 sind.“
     ===================================================================================================== */
  const ergaenzen = {
    generate(level, lp, rng) {
      const L = LV[level], sym = pickSym(rng), slots = L.max <= 5 ? 5 : 10;
      for (;;) {
        const kind = lp === 'F' && rng.chance(0.7) ? 'dazu' : rng.pick(['dazu', 'weg']);
        const t = L.zero && kind === 'weg' && rng.chance(0.2) ? 0 : rng.int(Math.max(1, L.min), L.max), low = L.zero ? 0 : 1;
        if ((kind === 'dazu' && t - 1 < low) || (kind === 'weg' && t >= L.max)) continue;
        const s = kind === 'dazu' ? rng.int(low, t - 1) : rng.int(t + 1, L.max);
        if (s > slots || Math.abs(t - s) > (lp === 'F' ? 3 : 5)) continue;
        const v = { t, s, d: Math.abs(t - s), x: noun(sym, 2), xt: noun(sym, t), xs: noun(sym, s), tw: word(t), sw: word(s) };
        return { key: 'er' + kind[0] + s + '>' + t + sym, prompt: T('er.p.' + kind, v), spoken: TS('er.p.' + kind, v), data: { kind, s, t, sym, slots, vars: v }, answerType: 'component', solution: t,
          hints: [hint(1, 'er.h1.' + kind, v, {}), hint(2, t === 0 ? 'er.h2.0' : 'er.h2.' + kind, v, { show: true })], meta: { ab: 'I', competence: 'darstellen' } };
      }
    },
    check: (task, ans) => res(Number(ans) === task.solution, near(Number(ans), task.solution)),
    brief: ans => 'jetzt ' + ans,
    solve: task => task.solution,
    label: task => (task.data.kind === 'dazu' ? 'Dazu: von ' : 'Weg: von ') + task.data.s + ' bis ' + task.data.t,
    praise: task => T('er.ok.' + task.data.kind, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      const rows = d.slots / 5, pos = range(0, d.slots - 1).map(i => ({ x: 14 + (i % 5) * 18, y: 11 + Math.floor(i / 5) * 22, s: 15 }));
      cur.state = range(0, d.slots - 1).map(i => (i < d.s ? 'old' : 'empty'));     // old · new (dazugemalt) · empty · crossed
      const sc = ZB.scene(pos, { h: rows * 22, src: symSrc(d.sym), cls: 'a10-frame', itemLabel: i => 'Platz ' + (i + 1),
        tap: i => {
          if (cur.locked) return;
          const st = cur.state[i];
          if (d.kind === 'dazu') cur.state[i] = st === 'empty' ? 'new' : st === 'new' ? 'empty' : st;
          else cur.state[i] = st === 'old' ? 'crossed' : st === 'crossed' ? 'old' : st;
          cur.draw(); if (cur.state[i] === 'new' || cur.state[i] === 'crossed') say(word(cur.count()));
        } });
      cur.count = () => cur.state.filter(s => s === 'old' || s === 'new').length;
      cur.draw = () => { sc.items.forEach((e, i) => { const st = cur.state[i]; e.classList.toggle('is-empty', st === 'empty'); e.classList.toggle('is-crossed', st === 'crossed'); e.classList.toggle('is-new', st === 'new'); e.setAttribute('aria-label', 'Platz ' + (i + 1) + ': ' + ({ old: noun(d.sym, 1), new: noun(d.sym, 1) + ' (dazu)', empty: 'leer', crossed: 'weggestrichen' })[st]); }); LA.app.count = cur.count(); };
      cur.wrap.append(bigNum(d.t), h('div', { class: 'a10-field a10-frame-' + d.slots }, sc));
      cur.draw();
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.count(), () => cur.draw()),
    applyHint(hi, task) {
      if (!(hi.action || {}).show) return;
      const d = task.data;
      cur.state = range(0, d.slots - 1).map(i => (d.kind === 'dazu' ? (i < d.s ? 'old' : i < d.t ? 'new' : 'empty') : (i < d.t ? 'old' : i < d.s ? 'crossed' : 'empty')));
      cur.locked = true; cur.draw();
    },
    resultText: resultText('ergaenzen')
  };

  /* =====================================================================================================
     7  Ändert sich die Anzahl? (P2, AB II): Bilder werden umgeordnet – mehr, weniger oder gleich viele? (Invarianz)
     ===================================================================================================== */
  const INV = ['mehr', 'gleich', 'weniger'];
  const rowPos = (n, gap, s) => range(0, n - 1).map(i => ({ x: Math.round((50 - ((n - 1) * gap) / 2 + i * gap) * 10) / 10, y: 25, s: s || 11 }));
  const invarianz = {
    generate(level, lp, rng) {
      const L = LV[level], n = rng.int(Math.max(3, L.min), L.max), sym = pickSym(rng);
      const change = rng.chance(lp === 'F' ? 0.7 : 0.55) ? 0 : rng.pick(n < L.max ? [1, -1] : [-1]);
      const to = rng.pick(['spread', 'bunch', 'heap']);
      const m = n + change, cnt = n + (change > 0 ? 1 : 0), wide = Math.min(18, 86 / (cnt - 1)), tight = Math.min(11.5, wide * 0.6);
      // vorher: lockere Reihe; nachher: weit auseinander, eng zusammen oder auf einem Haufen
      const sz = cnt <= 6 ? 15 : 11, fit = gap => Math.min(gap, (98 - sz) / (cnt - 1));      // die Reihe bleibt im Feld
      const from = rowPos(cnt, fit(to === 'spread' ? Math.max(tight, sz * 0.8) : Math.min(sz * 1.25, 86 / (cnt - 1))), sz);
      let target;
      if (to === 'spread') target = rowPos(cnt, fit(Math.max(wide, sz * 1.1)), sz);
      else if (to === 'bunch') target = rowPos(cnt, sz * 0.75, sz);
      else target = ZB.layout(cnt, 'scatter', rng, { h: 50, size: sz }).map(p => ({ x: Math.round((25 + p.x * 0.5) * 10) / 10, y: p.y, s: p.s }));
      const sol = change > 0 ? 'mehr' : change < 0 ? 'weniger' : 'gleich', v = { n, m, x: noun(sym, 2), xn: noun(sym, n), xm: noun(sym, m), nw: word(n), mw: word(m) };
      return { key: 'in' + n + to[0] + change + sym, prompt: T('in.p'), spoken: TS('in.p'), data: { n, m, change, to, sym, from, target, vars: v }, answerType: 'component', solution: sol,
        hints: [hint(1, 'in.h1', v, { replay: true }), hint(2, 'in.h2.' + sol, v, { replay: true, count: true })], meta: { ab: 'II', competence: 'vergleichen' } };
    },
    check: (task, ans) => (ans === task.solution ? res(true) : res(false, task.data.change === 0 ? 'INVARIANZ' : undefined)),
    brief: ans => ans,
    solve: task => task.solution,
    label: task => task.data.n + ' ' + noun(task.data.sym, task.data.n) + ({ spread: ' auseinander gezogen', bunch: ' zusammengeschoben', heap: ' auf einen Haufen' })[task.data.to] + (task.data.change ? (task.data.change > 0 ? ', eins dazu' : ', eins weg') : ''),
    praise: task => T('in.ok.' + task.solution, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      const sc = ZB.scene(d.from, { h: 50, src: symSrc(d.sym), label: T('in.scene') });
      cur.sc = sc;
      cur.play = () => {
        const it = sc.items, extra = d.change > 0 ? it[it.length - 1] : null, gone = d.change < 0 ? it[0] : null;
        it.forEach(e => e.classList.remove('is-gone', 'is-new', 'is-hl'));
        if (extra) extra.classList.add('is-gone');
        sc.moveTo(d.from);
        later(() => { sc.moveTo(d.target); if (gone) gone.classList.add('is-gone'); }, 900);
        later(() => { if (extra) { extra.classList.remove('is-gone'); extra.classList.add('is-new'); } LA.app.played = (LA.app.played || 0) + 1; }, 1500);
      };
      const replay = symBtn(T('in.replay'), 'again', 'a10-replay', () => cur.play());
      cur.btns = INV.map(k => {
        const b = h('button', { type: 'button', class: 'btn a10-inv', 'data-v': k, 'aria-label': T('in.' + k) }, h('span', { class: 'a10-inv-sign', text: { mehr: '+', gleich: '=', weniger: '−' }[k] }), h('span', { class: 'a10-inv-word', text: T('in.' + k) }));
        b.addEventListener('click', () => { if (cur.locked || !cur.submit) return; if (LA.shell.noread) say(T('in.' + k)); cur.btns.forEach(x => x.classList.toggle('is-sel', x === b)); cur.submit(k); });
        return b;
      });
      cur.wrap.append(h('div', { class: 'a10-field' }, sc), replay, h('div', { class: 'a10-invrow', role: 'group', 'aria-label': T('in.p') }, cur.btns));
      LA.app.played = 0;
      cur.play();
    },
    input(entry, task, submit) {
      cur.submit = submit;
      return { mark: k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); }, retry: () => cur.btns.forEach(x => x.classList.remove('is-sel')), solution: t => cur.btns.forEach(x => x.classList.toggle('is-sel', x.dataset.v === t.solution)), lock: () => { cur.locked = true; } };
    },
    applyHint(hi, task) {
      const a = hi.action || {};
      if (a.replay) cur.play();
      if (a.count) later(() => countAloud(readOrder(task.data.target).map(i => cur.sc.items[i]).filter(e => !e.classList.contains('is-gone')), task.data.m), 1700);
    },
    resultText: resultText('invarianz')
  };

  /* =====================================================================================================
     8  Zahlen-Zoo (zu zweit): Kind A zeigt mit Fingern, Kind B tippt die Zahl
     ===================================================================================================== */
  function zoo(box, ctx) {
    box.classList.add('a10-zoo');
    const ROUNDS = 6;
    const sayEl = h('p', { class: 'prompt', 'aria-live': 'polite' }), host = h('div', { class: 'a10-zoohost' }), padHost = h('div', { class: 'a10-zoopad' }), score = h('p', { class: 'a10-score' });
    const go = h('button', { type: 'button', class: 'btn btn-primary a10-zoogo' });
    box.append(h('div', { class: 'a10-ztop' }, sayEl, go), host, padHost, score);
    let hands = null, pad = null, phase, round, good, who;
    const pub = () => { LA.app.zoo = { phase, round, good, who, fingers: hands ? hands.count() : null }; };
    const tell = (key, v) => { sayEl.textContent = T(key, v); if (LA.shell.noread || LA.shell.autoSpeak && LA.shell.autoSpeak()) say(TS(key, v)); };
    const draw = () => {
      go.hidden = phase === 'guess';
      LA.symLabel(go, phase === 'show' ? T('zo.done') : phase === 'end' ? T('zo.new') : T('zo.next'), phase === 'show' ? 'check' : 'play');
      score.textContent = T('zo.score', { s: good, n: round });
      pub();
    };
    const newHands = () => { host.replaceChildren(); hands = new LA.Hands(host, { value: [0, 0], edit: true, onChange: pub }); };
    const showPhase = () => { phase = 'show'; newHands(); padHost.replaceChildren(); tell('zo.show', { a: who === 0 ? 'A' : 'B' }); draw(); };
    const guessPhase = () => {
      phase = 'guess'; host.classList.add('is-hidden'); tell('zo.guess', { b: who === 0 ? 'B' : 'A' });
      pad = new LA.Numpad(padHost, { maxLen: 2, onOk: v => {
        const n = hands.count(), ok = Number(v) === n;
        round++; if (ok) { good++; if (LA.feedback.tone) LA.feedback.tone(); }
        host.classList.remove('is-hidden'); hands.lock(true); padHost.replaceChildren();
        tell(ok ? 'zo.good' : 'zo.bad', { n, nw: word(n), v });
        phase = round >= ROUNDS ? 'end' : 'shown';
        if (phase === 'end') sayEl.textContent += ' ' + T('zo.end', { s: good, n: round });
        draw();
      } });
      draw();
    };
    const start = () => { round = 0; good = 0; who = 0; host.classList.remove('is-hidden'); showPhase(); };
    go.onclick = () => {
      if (phase === 'show') return guessPhase();
      if (phase === 'shown') { who = 1 - who; host.classList.remove('is-hidden'); return showPhase(); }
      if (phase === 'end') start();
    };
    if (ctx.onLeave) ctx.onLeave(() => { if (hands) hands.destroy(); });
    start();
  }

  /* =====================================================================================================
     9  Zahl-Detektive (Fuchs, AB II/III): Rätsel mit mehreren Lösungen · eine Zahl auf drei Arten mit zwei Händen
     ===================================================================================================== */
  const DE = ['raetsel', 'haende'];
  const ways = n => range(0, 5).filter(l => n - l >= 0 && n - l <= 5).map(l => [l, n - l]);
  const detektiv = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(DE), meta = { ab: kind === 'raetsel' ? 'II' : 'III', competence: 'forschen' };
      if (kind === 'haende') {
        const n = rng.int(4, 8), sol = rng.shuffle(ways(n)).slice(0, 3), v = { n, nw: word(n), list: sol.map(p => p[0] + ' und ' + p[1]).join(', ') };
        return { key: 'deh' + n, kind, prompt: T('de.h.p', v), spoken: TS('de.h.p', v), data: { n, vars: v }, answerType: 'component', solution: sol,
          hints: [hint(1, 'de.h.h1', v, {}), hint(2, 'de.h.h2', v, { show: true })], meta };
      }
      for (;;) {
        const a = rng.int(0, 6), b = rng.int(a + 3, 10), mid = rng.pick([null, 'ohne', 'mit']);
        const sol = range(a + 1, b - 1).filter(x => mid == null || (mid === 'mit') === ZB.hasMiddle(x));
        if (sol.length < 2 || sol.length > 5) continue;
        const v = { a, b, aw: word(a), bw: word(b), list: sol.join(', '), mid: mid ? T('de.r.mid.' + mid) : '' };
        return { key: 'der' + a + '-' + b + (mid || ''), kind, prompt: T('de.r.p', v).replace(/\s+/g, ' ').trim(), spoken: TS('de.r.p', v).replace(/\s+/g, ' ').trim(), data: { a, b, mid, vars: v }, answerType: 'component', solution: sol,
          hints: [hint(1, mid ? 'de.r.h1.mid' : 'de.r.h1', v, {}), hint(2, 'de.r.h2', v, { show: true })], meta };
      }
    },
    check(task, ans) {
      if (task.kind === 'haende') {
        const n = task.data.n, list = ans || [], keys = new Set(list.map(p => p.join('+')));
        return res(list.length >= 3 && keys.size === list.length && list.every(p => p[0] + p[1] === n && p[0] <= 5 && p[1] <= 5 && p[0] >= 0 && p[1] >= 0));
      }
      const a = (ans || []).slice().sort((x, y) => x - y), s = task.solution;
      return res(a.length === s.length && a.every((x, i) => x === s[i]));
    },
    brief: (ans, task) => (task.kind === 'haende' ? (ans.length ? ans.map(p => p.join(' und ')).join('; ') : 'nichts gemerkt') : (ans.length ? ans.join(', ') : 'nichts gewählt')),
    solve: task => (task.kind === 'haende' ? task.solution.map(p => p.slice()) : task.solution.slice()),
    label: task => (task.kind === 'haende' ? task.data.n + ' auf drei Arten mit zwei Händen' : 'Rätsel: mehr als ' + task.data.a + ', weniger als ' + task.data.b + (task.data.mid ? (task.data.mid === 'mit' ? ', mit Mitte' : ', ohne Mitte') : '')),
    praise: task => T(task.kind === 'haende' ? 'de.h.ok' : 'de.r.ok', task.data.vars),
    variant: (task, rng, lp) => detektiv.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      if (task.kind === 'haende') {
        cur.list = [];
        const listEl = h('div', { class: 'a10-ways', 'aria-live': 'polite' });
        const hands = new LA.Hands(cur.wrap, { value: [0, 0], edit: true, onChange: () => { LA.app.fingers = hands.getValue(); } });
        cur.parts.push(hands); cur.hands = hands;
        const keep = symBtn(T('de.h.keep'), 'check', 'a10-keep', () => {
          if (cur.locked) return;
          const p = hands.getValue();
          if (p[0] + p[1] !== d.n) { say(T('de.h.notn', { n: d.n, c: p[0] + p[1] })); LA.shell.toast(T('de.h.notn', { n: d.n, c: p[0] + p[1] })); return; }
          if (cur.list.some(q => q[0] === p[0] && q[1] === p[1])) { say(T('de.h.twice')); LA.shell.toast(T('de.h.twice')); return; }
          cur.list.push(p); cur.drawList(); hands.setValue([0, 0]); say(T('de.h.kept', { k: cur.list.length }));
        });
        cur.drawList = () => { listEl.replaceChildren(...cur.list.map((p, i) => h('button', { type: 'button', class: 'a10-way', 'aria-label': p[0] + ' und ' + p[1] + ' (antippen zum Entfernen)', onclick: () => { if (cur.locked) return; cur.list.splice(i, 1); cur.drawList(); } }, ZB.hands(p)))); LA.app.ways = cur.list.map(p => p.slice()); };
        cur.wrap.append(bigNum(d.n), keep, listEl);
        cur.drawList();
        return;
      }
      cur.sel = [];
      const btns = range(0, 10).map(x => {
        const b = h('button', { type: 'button', class: 'a10-num', 'aria-pressed': 'false', 'aria-label': String(x) }, h('span', { class: 'a10-num-d', text: String(x) }), h('span', { class: 'a10-num-pic' }, ZB.dice(x)));
        b.addEventListener('click', () => { if (cur.locked) return; cur.sel = cur.sel.includes(x) ? cur.sel.filter(y => y !== x) : cur.sel.concat(x); cur.draw(); });
        return b;
      });
      cur.draw = () => { btns.forEach((b, x) => { b.setAttribute('aria-pressed', String(cur.sel.includes(x))); b.classList.toggle('is-sel', cur.sel.includes(x)); }); LA.app.sel = cur.sel.slice(); };
      cur.wrap.append(h('div', { class: 'a10-nums', role: 'group', 'aria-label': T('de.r.group') }, btns));
      cur.draw();
    },
    input(entry, task, submit) {
      if (task.kind === 'haende') return doneInput(entry, submit, () => cur.list.map(p => p.slice()), () => { cur.hands.lock(true); });
      return doneInput(entry, submit, () => cur.sel.slice().sort((a, b) => a - b), () => cur.draw());
    },
    applyHint(hi, task) {
      if (!(hi.action || {}).show) return;
      cur.locked = true;
      if (task.kind === 'haende') { cur.list = task.solution.map(p => p.slice()); cur.drawList(); cur.hands.lock(true); } else { cur.sel = task.solution.slice(); cur.draw(); }
    },
    resultText: resultText('detektiv')
  };

  LA.app = {
    setSetting(k, v) { if (v === undefined) delete forced[k]; else forced[k] = v; },
    setTrace(t) { trace = t; },
    modes: { zaehlen, blitz, gleich, vergleich, bilder, ergaenzen, invarianz, zoo: { free: zoo }, detektiv },
    LV, THEMES, ways, num
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
