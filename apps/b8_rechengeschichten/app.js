/* B8 Rechenbilder und Rechengeschichten – App-Karte B8 in LERNAPPS_ERWEITERUNG.md.
   Übungsformen: passiert · zeichen · rueckwaerts · stellen · erzaehlen · zusammen · mehr · kino (zu zweit) · erfinder (Fuchs)
   Szenen (Parkplatz, Bus, Teich, Baum, Teller) mit Vorher – Handlung – Nachher. Der Zustand ist eine reine Funktion der Zeit t ∈ [0, 1]:
   vorwärts t → 1, rückwärts t → 0; so ist der Rückwärtslauf exakt invers (Abnahme). Animation höchstens 3 Sekunden. */
(function (g) {
  'use strict';
  const LA = g.LA;
  const T = (k, v, i) => LA.t(k, v, i), TS = (k, v, i) => LA.ts(k, v, i);
  const h = (...a) => LA.h(...a);
  const NS = 'http://www.w3.org/2000/svg';
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), spoken: TS(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const say = text => { LA.app.said = text; try { if (LA.speech && LA.speech.speak) LA.speech.speak(text); } catch (e) { /* ohne Sprachausgabe */ } };
  const MINUS = '−';
  /** Text mit Einzahl-Variante: key.1, wenn n = 1 und vorhanden */
  const Tn = (key, n, v) => { const k1 = key + '.1'; return n === 1 && LA.data && LA.data.texts && LA.data.texts[k1] != null ? T(k1, v) : T(key, v); };
  const TSn = (key, n, v) => { const k1 = key + '.1'; return n === 1 && LA.data && LA.data.texts && LA.data.texts[k1] != null ? TS(k1, v) : TS(key, v); };

  /* =====================================================================================================
     Szenen
     ===================================================================================================== */
  const W = 200, H = 110;
  const grid = (n, x0, y0, dx, dy, cols) => range(0, n - 1).map(i => ({ x: x0 + (i % cols) * dx, y: y0 + Math.floor(i / cols) * dy }));
  /** Plätze, Ein- und Ausgänge je Szene. max: größte Anzahl in der Szene */
  const SCENES = {
    parkplatz: { sym: 'auto', max: 20, size: 20, slots: m => (m > 10 ? grid(20, 22, 28, 15.5, 22, 10) : grid(10, 40, 34, 26, 34, 5)), enter: p => ({ x: W + 20, y: p.y }), leave: p => ({ x: W + 20, y: p.y }) },
    bus: { sym: 'kind', max: 20, size: 13, slots: m => (m > 10 ? grid(20, 34, 42, 13, 21, 10) : grid(10, 44, 48, 18, 0, 10).map((p, i) => ({ x: 34 + i * 13, y: 52 }))), enter: () => ({ x: -12, y: 98 }), leave: () => ({ x: -12, y: 98 }) },
    teich: { sym: 'ente', max: 10, size: 18, slots: () => [[60, 46], [84, 40], [108, 44], [132, 40], [152, 50], [70, 66], [94, 70], [118, 66], [142, 72], [106, 86]].map(([x, y]) => ({ x, y })), enter: p => ({ x: -16, y: p.y }), leave: p => ({ x: W + 16, y: p.y }) },
    baum: { sym: 'vogel', max: 10, size: 16, slots: () => [[72, 30], [96, 20], [122, 26], [146, 34], [60, 50], [86, 46], [112, 48], [138, 52], [96, 66], [124, 68]].map(([x, y]) => ({ x, y })), enter: p => ({ x: W + 10, y: -12 }), leave: p => ({ x: W + 10, y: -12 }) },
    teller: { sym: 'muffin', max: 10, size: 18, slots: () => [[66, 54], [86, 48], [106, 46], [126, 48], [146, 54], [74, 70], [94, 66], [114, 64], [134, 68], [104, 82]].map(([x, y]) => ({ x, y })), enter: p => ({ x: p.x, y: -14 }), leave: p => ({ x: p.x, y: p.y, eat: true }) }
  };
  const typesFor = max => Object.keys(SCENES).filter(k => SCENES[k].max >= max);
  /** Zeitplan einer Szene: Anfangs- und Endzustand jedes Bildes. spec: { type, a, op, b } */
  function plan(spec) {
    const S = SCENES[spec.type], c = spec.op === '+' ? spec.a + spec.b : spec.a - spec.b, m = Math.max(spec.a, c);
    const slots = S.slots(m), items = [];
    const moving = spec.b, step = Math.min(0.35, 1.2 / Math.max(1, moving)), dur = 1.0, total = (moving - 1) * step + dur;
    for (let i = 0; i < spec.a; i++) {
      const leaving = spec.op === MINUS && i >= spec.a - spec.b, k = i - (spec.a - spec.b);
      items.push({ slot: slots[i], from: slots[i], to: leaving ? S.leave(slots[i]) : slots[i], show0: 1, show1: leaving ? 0 : 1, start: leaving ? (k * step) / total : 0, end: leaving ? (k * step + dur) / total : 0, moving: leaving, eat: leaving && !!S.leave(slots[i]).eat });
    }
    if (spec.op === '+') for (let k = 0; k < spec.b; k++) { const s = slots[spec.a + k]; items.push({ slot: s, from: S.enter(s), to: s, show0: 0, show1: 1, start: (k * step) / total, end: (k * step + dur) / total, moving: true, entering: true }); }
    return { S, items, total: total * 1000, c };
  }
  const ease = p => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
  /** Zustand eines Bildes zur Zeit t (rein; in Node prüfbar) */
  function itemAt(it, t) {
    const p = it.moving ? Math.min(1, Math.max(0, (t - it.start) / Math.max(1e-9, it.end - it.start))) : 0, q = ease(p);
    if (it.eat) return { x: it.from.x, y: it.from.y, o: 1 - q, s: 1 - 0.6 * q };
    const x = it.from.x + (it.to.x - it.from.x) * q, y = it.from.y + (it.to.y - it.from.y) * q;
    const o = it.entering ? Math.min(1, p / 0.3) : it.show1 === 0 ? Math.min(1, (1 - p) / 0.3) : 1;
    return { x, y, o, s: 1 };
  }
  /** sichtbare Anzahl zur Zeit t (Bilder mit Deckkraft über ½) */
  const visibleAt = (pl, t) => pl.items.filter(it => itemAt(it, t).o > 0.5).length;

  /** Hintergrund je Szene (eigene schlichte Zeichnung, dazu Bilder von symbole.urff.app) */
  function background(type, m) {
    const src = id => { const e = (LA.data.symbole || {})[id]; return e ? e.src : null; };
    if (type === 'parkplatz') {
      const sl = SCENES.parkplatz.slots(m);
      return `<rect x="0" y="0" width="${W}" height="${H}" class="b8-asphalt"/>` + sl.map(p => `<rect class="b8-space" x="${p.x - (m > 10 ? 7 : 11)}" y="${p.y - (m > 10 ? 9 : 13)}" width="${m > 10 ? 14 : 22}" height="${m > 10 ? 18 : 26}" rx="1.5"/>`).join('');
    }
    if (type === 'bus') {
      const sl = SCENES.bus.slots(m);
      return `<rect x="0" y="0" width="${W}" height="${H}" class="b8-sky"/><rect x="0" y="96" width="${W}" height="14" class="b8-street"/><rect x="22" y="${m > 10 ? 26 : 34}" width="${m > 10 ? 150 : 150}" height="${m > 10 ? 60 : 44}" rx="8" class="b8-bus"/>` + sl.map(p => `<rect class="b8-window" x="${p.x - 6}" y="${p.y - 8}" width="12" height="16" rx="2"/>`).join('') + `<circle cx="50" cy="${m > 10 ? 88 : 80}" r="7" class="b8-wheel"/><circle cx="148" cy="${m > 10 ? 88 : 80}" r="7" class="b8-wheel"/><rect x="2" y="70" width="3" height="26" class="b8-pole"/><rect x="-4" y="64" width="15" height="9" rx="2" class="b8-sign"/>`;
    }
    if (type === 'teich') return `<rect x="0" y="0" width="${W}" height="${H}" class="b8-grass"/><ellipse cx="104" cy="60" rx="78" ry="40" class="b8-water"/>`;
    if (type === 'baum') { const s = src('baum'); return `<rect x="0" y="0" width="${W}" height="${H}" class="b8-sky"/><rect x="0" y="96" width="${W}" height="14" class="b8-grass"/><rect x="98" y="58" width="16" height="42" class="b8-trunk"/><ellipse cx="104" cy="44" rx="66" ry="36" class="b8-crown"/>` + (s ? '' : ''); }
    const t = src('teller');
    return `<rect x="0" y="0" width="${W}" height="${H}" class="b8-table"/>` + (t ? `<image href="${t}" x="44" y="14" width="120" height="96" preserveAspectRatio="xMidYMid meet" opacity=".9"/>` : `<ellipse cx="104" cy="64" rx="60" ry="34" class="b8-plate"/>`);
  }
  /** Szene als SVG mit Film-Steuerung. spec: { type, a, op, b }. Rückgabe: { el, set(t), play(dir, done), pause(), t, plan } */
  function scene(container, spec, opts) {
    const o = Object.assign({ controls: true, label: null }, opts), pl = plan(spec), m = Math.max(spec.a, pl.c);
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'b8-scene b8-' + spec.type);
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', o.label || T('scene.label.' + spec.type));
    svg.innerHTML = background(spec.type, m);
    const e = (LA.data.symbole || {})[pl.S.sym], sz = pl.S.size * (m > 10 ? 0.8 : 1);
    const els = pl.items.map(() => {
      const gEl = document.createElementNS(NS, 'g');
      gEl.setAttribute('class', 'b8-item');
      gEl.innerHTML = e ? `<image href="${e.src}" x="${-sz / 2}" y="${-sz / 2}" width="${sz}" height="${sz}"/>` : `<circle r="${sz * 0.4}" class="b8-dot"/>`;
      svg.append(gEl);
      return gEl;
    });
    const sc = { el: svg, plan: pl, t: 0, timer: null, dir: 0 };
    sc.set = t => {
      sc.t = Math.min(1, Math.max(0, t));
      pl.items.forEach((it, i) => { const st = itemAt(it, sc.t); els[i].setAttribute('transform', `translate(${st.x.toFixed(2)} ${st.y.toFixed(2)}) scale(${st.s.toFixed(3)})`); els[i].setAttribute('opacity', st.o.toFixed(3)); });
      LA.app.sceneT = sc.t; LA.app.visible = visibleAt(pl, sc.t);
    };
    sc.pause = () => { if (sc.raf) cancelAnimationFrame(sc.raf); sc.raf = null; sc.dir = 0; if (o.onState) o.onState(sc); };
    sc.play = (dir, done) => {
      sc.pause();
      if ((dir > 0 && sc.t >= 1) || (dir < 0 && sc.t <= 0)) sc.set(dir > 0 ? 0 : 1);       // am Ende: von vorn
      sc.dir = dir;
      const reduce = g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let last = performance.now();
      const tick = now => {
        const dt = (now - last) / pl.total; last = now;
        sc.set(reduce ? (dir > 0 ? 1 : 0) : sc.t + dir * dt);
        if ((dir > 0 && sc.t >= 1) || (dir < 0 && sc.t <= 0)) { sc.raf = null; sc.dir = 0; LA.app.played = (LA.app.played || 0) + (dir > 0 ? 1 : 0); LA.app.rewound = (LA.app.rewound || 0) + (dir < 0 ? 1 : 0); if (o.onState) o.onState(sc); if (done) done(); return; }
        sc.raf = requestAnimationFrame(tick);
      };
      sc.raf = requestAnimationFrame(tick);
      if (o.onState) o.onState(sc);
    };
    const box = h('div', { class: 'b8-scenebox' }, svg);
    if (o.controls) {
      const btn = (icon, label, fn, cls) => { const b = h('button', { type: 'button', class: 'btn b8-film ' + cls, 'aria-label': label, html: LA.icon(icon) }); b.addEventListener('click', fn); return b; };
      box.append(h('div', { class: 'b8-filmbar', role: 'group', 'aria-label': T('film') },
        btn('rewind', T('film.back'), () => sc.play(-1), 'b8-back'), btn('pause', T('film.pause'), () => sc.pause(), 'b8-pause'), btn('play', T('film.play'), () => sc.play(1), 'b8-play')));
    }
    container.append(box);
    sc.set(o.t != null ? o.t : 0);
    sc.destroy = () => { sc.pause(); box.remove(); };
    return sc;
  }
  /** Vorher und Nachher als Standbilder nebeneinander (Hilfe 1) */
  function stills(container, spec) {
    const row = h('div', { class: 'b8-stills' });
    container.append(row);
    for (const [t, k] of [[0, 'still.before'], [1, 'still.after']]) {
      const f = h('figure', { class: 'b8-still' });
      row.append(f);
      scene(f, spec, { controls: false, t });
      f.append(h('figcaption', { text: T(k) }));
    }
    return row;
  }

  /* =====================================================================================================
     Aufgabe bauen: [a] [+/−] [b] = [c] mit Ziffernblock
     ===================================================================================================== */
  class EqBuilder {
    constructor(rowHost, padHost, opts) {
      this.o = Object.assign({ ops: ['+', MINUS], onChange: null, onOk: null }, opts);
      this.v = { a: '', op: '', b: '', c: '' }; this.active = 'a'; this.locked = false;
      const slot = k => { const s = h('button', { type: 'button', class: 'b8-slot', 'data-k': k, 'aria-label': T('eq.slot.' + k) }); s.addEventListener('click', () => { if (!this.locked) { this.active = k; this.draw(); } }); return s; };
      this.slots = { a: slot('a'), op: slot('op'), b: slot('b'), c: slot('c') };
      this.slots.op.classList.add('b8-opslot');
      this.opBtns = this.o.ops.map(op => { const b = h('button', { type: 'button', class: 'btn b8-op', 'data-op': op, 'aria-label': op === '+' ? T('op.plus') : T('op.minus'), text: op }); b.addEventListener('click', () => this.setOp(op)); return b; });
      this.row = h('div', { class: 'b8-eq', role: 'group', 'aria-label': T('eq.label') }, this.slots.a, this.slots.op, this.slots.b, h('span', { class: 'b8-is', text: '=' }), this.slots.c);
      rowHost.append(this.row, h('div', { class: 'b8-ops', role: 'group', 'aria-label': T('eq.ops') }, this.opBtns));
      this.pad = new LA.Numpad(padHost, { maxLen: 2, onChange: txt => { if (this.active !== 'op') { this.v[this.active] = txt; this.draw(); } }, onOk: () => this.ok() });
      EqBuilder.last = this;
      this.draw();
    }
    setOp(op) { if (this.locked) return; this.v.op = op; if (this.active === 'op') this.next(); this.draw(); if (LA.shell && LA.shell.noread) say(op === '+' ? T('op.plus') : T('op.minus')); }
    next() { const order = ['a', 'op', 'b', 'c'], i = order.indexOf(this.active); const n = order.slice(i + 1).concat(order.slice(0, i)).find(k => this.v[k] === ''); this.active = n || this.active; this.pad.text = this.active === 'op' ? '' : this.v[this.active]; this.pad.render(); }
    ok() { if (this.locked) return; if (this.filled()) { if (this.o.onOk) this.o.onOk(this.value()); return; } this.next(); this.draw(); }
    filled() { return ['a', 'op', 'b', 'c'].every(k => this.v[k] !== ''); }
    value() { return { a: this.v.a === '' ? null : Number(this.v.a), op: this.v.op || null, b: this.v.b === '' ? null : Number(this.v.b), c: this.v.c === '' ? null : Number(this.v.c) }; }
    set(v) { this.v = { a: v.a == null ? '' : String(v.a), op: v.op || '', b: v.b == null ? '' : String(v.b), c: v.c == null ? '' : String(v.c) }; this.draw(); }
    clear() { this.v = { a: '', op: '', b: '', c: '' }; this.active = 'a'; this.pad.text = ''; this.pad.render(); this.draw(); }
    draw() {
      for (const k of ['a', 'op', 'b', 'c']) { const s = this.slots[k]; s.textContent = this.v[k] || (k === 'op' ? '○' : ''); s.classList.toggle('is-active', !this.locked && this.active === k); s.classList.toggle('is-empty', this.v[k] === ''); }
      this.opBtns.forEach(b => b.classList.toggle('is-sel', b.dataset.op === this.v.op));
      if (this.active !== 'op' && this.pad.text !== this.v[this.active]) { this.pad.text = this.v[this.active]; this.pad.render(); }
      LA.app.eq = this.value();
      if (this.o.onChange) this.o.onChange(this.value());
    }
    lock(on) { this.locked = on !== false; this.opBtns.forEach(b => { b.disabled = this.locked; }); this.pad.el.hidden = this.locked; this.draw(); }      // gesperrt: Ziffernblock weg, „Weiter“ hat Platz
    mark(kind) { this.row.classList.remove('fb-ok', 'fb-again'); if (kind) this.row.classList.add('fb-' + kind); }
    destroy() { this.row.remove(); this.pad.destroy(); }
  }
  /** Gleichung als Text, z. B. „6 − 2 = 4“ */
  const eqText = v => [v.a, v.op, v.b, '=', v.c].map(x => (x == null ? '?' : x)).join(' ');
  /** Gleichung prüfen. want: { a, op, b, c, commute } – Plus darf getauscht sein, wenn commute */
  function checkEq(ans, want) {
    const v = ans || {};
    if (v.a == null || v.b == null || v.c == null || !v.op) return res(false);
    const same = (x, y) => x.a === y.a && x.op === y.op && x.b === y.b && x.c === y.c;
    if (same(v, want) || (want.commute && want.op === '+' && same(v, { a: want.b, op: '+', b: want.a, c: want.c }))) return res(true);
    if (v.op !== want.op) return res(false, 'OP_FALSCH');
    if (want.op === MINUS && v.a === want.b && v.b === want.a) return res(false, 'REIHENFOLGE');
    return res(false);
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'b8-mat' });
    stage.append(wrap);
    const c = cur = { wrap, stage, ctx, timers: [], parts: [] };
    ctx.onLeave(() => { for (const t of c.timers) clearTimeout(t); for (const p of c.parts) if (p.destroy) p.destroy(); });
    return c;
  }
  const later = (fn, ms) => { cur.timers.push(setTimeout(fn, ms)); };
  /** Eingabe über den Gleichungsbaukasten: Ziffernblock im Eingabebereich, „Fertig“ = OK, wenn alles ausgefüllt ist */
  function eqInput(entry, submit) {
    const eq = new EqBuilder(cur.eqHost, entry, { onOk: v => submit(v) });
    cur.eq = eq; cur.parts.push(eq);
    return { mark: k => { eq.mark(k); cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); }, retry: () => {}, solution: t => eq.set(t.solution), lock: () => { eq.lock(true); cur.locked = true; } };
  }
  /** Zahlen einer Plus- oder Minusszene je Stufe */
  function numbers(level, op, lp, rng) {
    const max = level === 6 ? 20 : level === 1 || level === 2 ? 6 : 10, small = lp === 'F' ? 3 : max === 20 ? 9 : 5;
    for (;;) {
      if (op === '+') { const c = rng.int(2, max), b = rng.int(1, Math.min(small, c - 1)), a = c - b; if (max === 20 && c <= 10 && rng.chance(0.8)) continue; return { a, b, c, max }; }   // erst das Ergebnis: gleichmäßig verteilt
      const c = rng.int(1, max - 1), b = rng.int(1, Math.min(small, max - c)), a = c + b; if (max === 20 && a <= 10 && rng.chance(0.8)) continue; return { a, b, c, max };
    }
  }
  const nounVars = (type, a, b, c) => { const k = 'noun.' + type; return { x: T(k), xa: a === 1 ? T(k + '.1') : T(k), xb: b === 1 ? T(k + '.1') : T(k), xc: c === 1 ? T(k + '.1') : T(k) }; };
  /** Geschichte zur Szene als Satzfolge: Anfang, Handlung, Frage */
  function story(type, a, op, b, decoy) {
    const v = Object.assign({ a, b }, nounVars(type, a, b, 0));
    const parts = [decoy === 'plusweniger' ? Tn('sc.' + type + '.decoy', a, v) : Tn('sc.' + type + '.start', a, v), Tn('sc.' + type + (op === '+' ? '.add' : '.remove'), b, v), T(decoy === 'minusnoch' ? 'sc.' + type + '.qnoch' : 'sc.' + type + '.q', v)];
    const spoken = [decoy === 'plusweniger' ? TSn('sc.' + type + '.decoy', a, v) : TSn('sc.' + type + '.start', a, v), TSn('sc.' + type + (op === '+' ? '.add' : '.remove'), b, v), TS(decoy === 'minusnoch' ? 'sc.' + type + '.qnoch' : 'sc.' + type + '.q', v)];
    return { text: parts.join(' '), spoken: spoken.join(' ') };
  }

  /* =====================================================================================================
     1  Was passiert? (P2, AB I): Szene ansehen → Aufgabe legen
     ===================================================================================================== */
  const passiert = {
    generate(level, lp, rng) {
      const op = level === 1 ? '+' : level === 2 ? MINUS : rng.pick(['+', MINUS]), n = numbers(level, op, lp, rng), type = rng.pick(typesFor(n.max)), st = story(type, n.a, op, n.b);
      const v = Object.assign({ a: n.a, b: n.b, c: n.c, op }, nounVars(type, n.a, n.b, n.c), { eq: eqText({ a: n.a, op, b: n.b, c: n.c }) });
      return { key: 'pa' + type[0] + n.a + op + n.b, prompt: T('pa.p'), spoken: TS('pa.p') + ' ' + st.spoken, data: { type, a: n.a, op, b: n.b, c: n.c, story: st.text, vars: v }, answerType: 'component',
        solution: { a: n.a, op, b: n.b, c: n.c }, hints: [hint(1, 'h1.stills', v, { stills: true }), hint(2, op === '+' ? 'h2.plus' : 'h2.minus', v, { show: true })], meta: { ab: 'I', competence: op === '+' ? 'plus' : 'minus' } };
    },
    check: (task, ans) => checkEq(ans, Object.assign({ commute: true }, task.solution)),
    brief: ans => eqText(ans || {}),
    solve: task => Object.assign({}, task.solution),
    label: task => 'Szene ' + task.data.type + ': ' + eqText(task.solution),
    praise: task => T('pa.ok', task.data.vars),
    render(stage, task, ctx) { renderFilm(stage, task, ctx, { story: true }); },
    input: (entry, task, submit) => eqInput(entry, submit),
    applyHint: (hi, task) => filmHint(hi, task),
    resultText: resultText('passiert')
  };
  /** Szene mit Film-Knöpfen, darunter der Gleichungsbaukasten; spielt einmal automatisch ab */
  function renderFilm(stage, task, ctx, o) {
    const d = task.data;
    mount(stage, ctx);
    cur.sc = scene(cur.wrap, { type: d.type, a: d.a, op: d.op, b: d.b }, { t: o && o.startT });
    cur.parts.push(cur.sc);
    cur.eqHost = h('div', { class: 'b8-eqhost' });
    if (!(o && o.noEq)) cur.wrap.append(cur.eqHost);
    if (!(o && o.noAuto)) later(() => cur.sc.play(o && o.dir ? o.dir : 1), 700);
  }
  /** Hilfe 1: Vorher und Nachher als Standbilder an der Stelle des Films (Knopf „Film“ zeigt ihn wieder) */
  function showStills(d) {
    const box = cur.sc.el.parentNode;
    cur.stills = stills(h('div'), { type: d.type, a: d.a, op: d.op, b: d.b });
    const back = h('button', { type: 'button', class: 'btn b8-film b8-tofilm', 'aria-label': T('film.play'), html: LA.icon('play') });
    back.addEventListener('click', () => { hideStills(); cur.sc.set(0); cur.sc.play(1); });
    cur.stillsBox = h('div', { class: 'b8-stillsbox' }, cur.stills, back);
    box.hidden = true; box.parentNode.insertBefore(cur.stillsBox, box);
  }
  function hideStills() { if (cur.stillsBox) { cur.stillsBox.remove(); cur.stillsBox = null; cur.sc.el.parentNode.hidden = false; } }
  function filmHint(hi, task) {
    const a = hi.action || {}, d = task.data;
    if (a.stills && !cur.stills) showStills(d);
    if (a.show) { hideStills(); if (cur.eq) { cur.eq.set(task.solution); cur.eq.lock(true); } cur.sc.set(0); cur.sc.play(1); }
  }

  /* =====================================================================================================
     2  Plus oder minus? (P2, AB I/II): Szene und Geschichte, manchmal mit irreführendem Wort → Rechenzeichen
     ===================================================================================================== */
  const zeichen = {
    generate(level, lp, rng) {
      const op = rng.pick(['+', MINUS]), n = numbers(level, op, lp, rng), type = rng.pick(typesFor(n.max));
      const decoy = rng.chance(lp === 'F' ? 0.25 : 0.45) ? (op === '+' ? 'plusweniger' : 'minusnoch') : null, st = story(type, n.a, op, n.b, decoy);
      const v = Object.assign({ a: n.a, b: n.b, c: n.c, op, word: op === '+' ? T('op.plus') : T('op.minus') }, nounVars(type, n.a, n.b, n.c));
      return { key: 'ze' + type[0] + n.a + op + n.b + (decoy ? 'd' : ''), prompt: st.text + ' ' + T('ze.q'), spoken: st.spoken + ' ' + TS('ze.q'), data: { type, a: n.a, op, b: n.b, c: n.c, decoy, decoyOp: decoy ? (op === '+' ? MINUS : '+') : null, story: st.text, vars: v },
        answerType: 'component', solution: op, hints: [hint(1, decoy ? 'ze.h1.decoy' : 'ze.h1', v, { stills: true }), hint(2, op === '+' ? 'ze.h2.plus' : 'ze.h2.minus', v, { show: true })], meta: { ab: decoy ? 'II' : 'I', competence: 'operation' } };
    },
    check(task, ans) { if (ans === task.solution) return res(true); return res(false, task.data.decoy && ans === task.data.decoyOp ? 'SCHLUESSELWORT' : 'OP_FALSCH'); },
    brief: ans => String(ans),
    solve: task => task.solution,
    label: task => 'Plus oder minus? ' + task.data.type + ' ' + eqText({ a: task.data.a, op: task.data.op, b: task.data.b, c: task.data.c }) + (task.data.decoy ? ' (Signalwort führt in die Irre)' : ''),
    praise: task => T(task.solution === '+' ? 'ze.ok.plus' : 'ze.ok.minus', task.data.vars),
    render(stage, task, ctx) {
      renderFilm(stage, task, ctx, { story: true, noEq: true });
      const row = h('div', { class: 'b8-oprow', role: 'group', 'aria-label': T('eq.ops') });
      cur.opBtns = ['+', MINUS].map(op => { const b = h('button', { type: 'button', class: 'btn b8-bigop', 'data-op': op, 'aria-label': op === '+' ? T('op.plus') : T('op.minus') }, h('span', { class: 'b8-bigop-s', text: op }), h('span', { class: 'b8-bigop-w', text: op === '+' ? T('op.plus') : T('op.minus') })); b.addEventListener('click', () => { if (cur.locked || !cur.submit) return; if (LA.shell.noread) say(op === '+' ? T('op.plus') : T('op.minus')); cur.opBtns.forEach(x => x.classList.toggle('is-sel', x === b)); cur.submit(op); }); return b; });
      row.append(...cur.opBtns);
      cur.wrap.append(row);
    },
    input(entry, task, submit) { cur.submit = submit; return { mark: k => { cur.wrap.classList.remove('fb-ok', 'fb-again'); if (k) cur.wrap.classList.add('fb-' + k); }, retry: () => cur.opBtns.forEach(x => x.classList.remove('is-sel')), solution: t => cur.opBtns.forEach(x => x.classList.toggle('is-sel', x.dataset.op === t.solution)), lock: () => { cur.locked = true; } }; },
    applyHint(hi, task) { const a = hi.action || {}; if (a.stills && !cur.stills) showStills(task.data); if (a.show) { hideStills(); cur.sc.set(0); cur.sc.play(1); } },
    resultText: resultText('zeichen')
  };

  /* =====================================================================================================
     3  Film rückwärts (P2, AB II): Plusszene rückwärts abspielen → Umkehraufgabe
     ===================================================================================================== */
  const rueckwaerts = {
    generate(level, lp, rng) {
      const n = numbers(level === 4 ? 3 : 6, '+', lp, rng), type = rng.pick(typesFor(n.max));
      const v = Object.assign({ a: n.a, b: n.b, c: n.c, fw: eqText({ a: n.a, op: '+', b: n.b, c: n.c }), bw: eqText({ a: n.c, op: MINUS, b: n.b, c: n.a }) }, nounVars(type, n.a, n.b, n.c));
      return { key: 'rw' + type[0] + n.a + '+' + n.b, prompt: T('rw.p', v), spoken: TS('rw.p', v), data: { type, a: n.a, op: '+', b: n.b, c: n.c, vars: v }, answerType: 'component',
        solution: { a: n.c, op: MINUS, b: n.b, c: n.a }, hints: [hint(1, 'rw.h1', v, { back: true }), hint(2, 'rw.h2', v, { show: true })], meta: { ab: 'II', competence: 'umkehr' } };
    },
    check(task, ans) {
      const r = checkEq(ans, task.solution);
      if (r.ok) return r;
      const v = ans || {}, d = task.data;
      if (v.op === '+' || (v.a === d.a && v.c === d.c)) return res(false, 'UMKEHR_FALSCH');
      return r.errorCode === 'REIHENFOLGE' ? r : res(false, 'UMKEHR_FALSCH');
    },
    brief: ans => eqText(ans || {}),
    solve: task => Object.assign({}, task.solution),
    label: task => 'Film rückwärts: ' + task.data.vars.fw + ' → ' + task.data.vars.bw,
    praise: task => T('rw.ok', task.data.vars),
    render(stage, task, ctx) {
      renderFilm(stage, task, ctx, { noAuto: true });
      cur.wrap.insertBefore(h('p', { class: 'b8-fw', text: task.data.vars.fw, 'aria-label': T('rw.fw') + ' ' + task.data.vars.fw }), cur.eqHost);
      later(() => cur.sc.play(1), 600);
    },
    input: (entry, task, submit) => eqInput(entry, submit),
    applyHint(hi, task) { const a = hi.action || {}; if (a.back) { cur.sc.set(1); cur.sc.play(-1); } if (a.show) { cur.eq.set(task.solution); cur.eq.lock(true); cur.sc.set(1); cur.sc.play(-1); } },
    resultText: resultText('rueckwaerts')
  };

  /* =====================================================================================================
     4  Aufgabe → Szene (P1, AB II): zu „6 − 2“ Autos parken und wegfahren lassen
     ===================================================================================================== */
  const stellen = {
    generate(level, lp, rng) {
      const op = level === 1 ? '+' : level === 2 ? MINUS : rng.pick(['+', MINUS]), n = numbers(level, op, lp, rng);
      const v = Object.assign({ a: n.a, b: n.b, c: n.c, op, eq: n.a + ' ' + op + ' ' + n.b, say: n.a + (op === '+' ? ' plus ' : ' minus ') + n.b }, nounVars('parkplatz', n.a, n.b, n.c));
      return { key: 'st' + n.a + op + n.b, prompt: T('st.p', v), spoken: TS('st.p', v), data: { a: n.a, op, b: n.b, c: n.c, vars: v }, answerType: 'component',
        solution: { before: n.a, add: op === '+' ? n.b : 0, leave: op === MINUS ? n.b : 0 }, hints: [hint(1, 'st.h1', v, {}), hint(2, op === '+' ? 'st.h2.plus' : 'st.h2.minus', v, { show: true })], meta: { ab: 'II', competence: 'plus' } };
    },
    check(task, ans) {
      const d = task.data, v = ans || {};
      const okAdd = d.op === '+' ? v.add === d.b && v.leave === 0 : v.leave === d.b && v.add === 0;
      if (v.before === d.a && okAdd) return res(true);
      if ((d.op === '+' && v.leave > 0 && !v.add) || (d.op === MINUS && v.add > 0 && !v.leave)) return res(false, 'OP_FALSCH');
      if (v.before === d.b && (v.add === d.a || v.leave === d.a)) return res(false, 'REIHENFOLGE');
      return res(false);
    },
    brief: ans => 'geparkt ' + ans.before + (ans.add ? ', dazu ' + ans.add : '') + (ans.leave ? ', weg ' + ans.leave : ''),
    solve: task => Object.assign({}, task.solution),
    label: task => 'Szene stellen: ' + task.data.vars.eq,
    praise: task => T('st.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.wrap.append(h('div', { class: 'b8-eqcard', role: 'img', 'aria-label': d.vars.say, text: d.vars.eq }));
      cur.builder = buildLot(cur.wrap, { max: 10, op: d.op });
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => cur.builder.value(), { markEl: cur.wrap, onLock: () => { cur.locked = true; cur.builder.lock(); } }),
    applyHint(hi, task) { if ((hi.action || {}).show) { const s = task.solution; cur.builder.set(s.before, s.add || s.leave); cur.builder.lock(); } },
    afterOk(task) { const d = task.data; if (!cur.builder) return; const host = h('div', { class: 'b8-replay' }); cur.wrap.append(host); cur.builder.el.hidden = true; const sc = scene(host, { type: 'parkplatz', a: d.a, op: d.op, b: d.b }, { controls: true }); cur.parts.push(sc); sc.play(1); },
    resultText: resultText('stellen')
  };
  /** Parkplatz zum Selbststellen: Modus „Vorher“ (Autos parken) und „Handlung“ (dazu / wegfahren) */
  function buildLot(host, o) {
    const slots = SCENES.parkplatz.slots(o.max), state = slots.map(() => 'empty');      // empty · car · new · leave
    let mode = 'before', locked = false;
    const e = (LA.data.symbole || {}).auto;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'b8-scene b8-lot');
    svg.innerHTML = background('parkplatz', o.max);
    const gs = slots.map((p, i) => {
      const gEl = document.createElementNS(NS, 'g');
      gEl.setAttribute('class', 'b8-lotslot'); gEl.setAttribute('role', 'button'); gEl.setAttribute('tabindex', '0');
      gEl.setAttribute('transform', `translate(${p.x} ${p.y})`);
      gEl.innerHTML = `<rect x="-12" y="-15" width="24" height="30" fill="transparent"/>` + (e ? `<image href="${e.src}" x="-10" y="-10" width="20" height="20"/>` : '<circle r="6" class="b8-dot"/>') + '<path class="b8-mark-new" d="M9 -13 l5 0 m-2.5 -2.5 l0 5"/><path class="b8-mark-leave" d="M-9 -9 L9 9 M9 -9 L-9 9"/>';
      const go = ev => { ev.preventDefault(); if (locked) return; tap(i); };
      gEl.addEventListener('click', go); gEl.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') go(ev); });
      svg.append(gEl);
      return gEl;
    });
    function tap(i) {
      const s = state[i];
      if (mode === 'before') state[i] = s === 'empty' ? 'car' : s === 'car' ? 'empty' : s;
      else state[i] = s === 'empty' ? 'new' : s === 'new' ? 'empty' : s === 'car' ? 'leave' : s === 'leave' ? 'car' : s;
      draw();
      const v = api.value();
      say(String(mode === 'before' ? v.before : v.add || v.leave));
    }
    const modeBtns = [['before', 'lot.before', 'hand'], ['action', 'lot.action', 'play']].map(([m, k, icon]) => { const b = h('button', { type: 'button', class: 'btn b8-lotmode', 'data-mode': m }); LA.symLabel(b, T(k), icon); b.addEventListener('click', () => { if (locked) return; mode = m; draw(); if (LA.shell && LA.shell.noread) say(T(k)); }); return b; });
    const el = h('div', { class: 'b8-lotbox' }, svg, h('div', { class: 'b8-lotmodes', role: 'group', 'aria-label': T('lot.modes') }, modeBtns));
    host.append(el);
    function draw() {
      gs.forEach((gEl, i) => { gEl.setAttribute('data-state', state[i]); gEl.setAttribute('aria-label', T('lot.slot', { n: i + 1 }) + ': ' + T('lot.' + state[i])); });
      modeBtns.forEach(b => { b.classList.toggle('is-sel', b.dataset.mode === mode); b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); });
      LA.app.lot = api.value(); LA.app.lotMode = mode;
    }
    const api = {
      el,
      value: () => ({ before: state.filter(s => s === 'car' || s === 'leave').length, add: state.filter(s => s === 'new').length, leave: state.filter(s => s === 'leave').length }),
      set(before, change) { state.fill('empty'); for (let i = 0; i < before; i++) state[i] = 'car'; if (o.op === '+') for (let k = 0; k < change; k++) state[before + k] = 'new'; else for (let k = 0; k < change; k++) state[before - 1 - k] = 'leave'; draw(); },
      setMode(m) { mode = m; draw(); }, tap,
      lock() { locked = true; modeBtns.forEach(b => { b.disabled = true; }); },
      destroy() { el.remove(); }
    };
    draw();
    return api;
  }

  /* =====================================================================================================
     5  Geschichte erzählen (P2, AB II): Satzbausteine zur Aufgabe wählen (vorgelesen; Aufnahme optional, Q8)
     ===================================================================================================== */
  const erzaehlen = {
    generate(level, lp, rng) {
      const op = level === 1 ? '+' : level === 2 ? MINUS : rng.pick(['+', MINUS]), n = numbers(level, op, lp, rng), type = rng.pick(typesFor(n.max).filter(t => t !== 'teller' || op === MINUS));
      const wrongOp = op === '+' ? MINUS : '+', mk = (id, key, k, vv) => ({ id, text: Tn(key, k, vv), spoken: TSn(key, k, vv) });
      const va = Object.assign({ a: n.a, b: n.b }, nounVars(type, n.a, n.b, 0)), vb = Object.assign({ a: n.b, b: n.a }, nounVars(type, n.b, n.a, 0));
      const blocks = [mk('start', 'sc.' + type + '.start', n.a, va), mk('act', 'sc.' + type + (op === '+' ? '.add' : '.remove'), n.b, va), mk('q', 'sc.' + type + '.q', 0, va),
        mk('act_op', 'sc.' + type + (wrongOp === '+' ? '.add' : '.remove'), n.b, va)].concat(lp === 'F' ? [] : [mk('start_b', 'sc.' + type + '.start', n.b, vb)]);
      if (lp !== 'F' && n.a === n.b) blocks.pop();
      const v = { eq: n.a + ' ' + op + ' ' + n.b, say: n.a + (op === '+' ? ' plus ' : ' minus ') + n.b, a: n.a, b: n.b, story: [blocks[0].text, blocks[1].text, blocks[2].text].join(' ') };
      return { key: 'er' + type[0] + n.a + op + n.b, prompt: T('er.p', v), spoken: TS('er.p', v), data: { type, a: n.a, op, b: n.b, c: n.c, blocks: rng.shuffle(blocks), vars: v }, answerType: 'component',
        solution: ['start', 'act', 'q'], hints: [hint(1, 'er.h1', v, {}), hint(2, 'er.h2', v, { show: true })], meta: { ab: 'II', competence: 'operation' } };
    },
    check(task, ans) {
      const a = ans || [];
      if (a.includes('act_op')) return res(false, 'OP_FALSCH');
      if (a.includes('start_b')) return res(false, 'REIHENFOLGE');
      return res(a.length === 3 && a.indexOf('start') >= 0 && a.indexOf('act') > a.indexOf('start') && a.indexOf('q') > a.indexOf('act'));
    },
    brief: (ans, task) => (ans || []).map(id => (task.data.blocks.find(b => b.id === id) || {}).text).join(' '),
    solve: task => task.solution.slice(),
    label: task => 'Geschichte zu ' + task.data.vars.eq,
    praise: task => T('er.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.wrap.append(h('div', { class: 'b8-eqcard', role: 'img', 'aria-label': d.vars.say, text: d.vars.eq }));
      cur.rs = new LA.Reasons(cur.wrap, { blocks: d.blocks, max: 3, record: { mode: 'erzaehlen', task: task.key, q: d.vars.eq }, onChange: ids => { LA.app.sel = ids; } });
      cur.parts.push(cur.rs);
      LA.app.sel = [];
    },
    input: (entry, task, submit) => LA.inputs.done(entry, submit, () => cur.rs.getValue(), { markEl: cur.wrap, onLock: () => { cur.rs.lock(true); } }),
    applyHint(hi, task) { if ((hi.action || {}).show) { cur.rs.setValue(task.solution); cur.rs.lock(true); } },
    resultText: resultText('erzaehlen')
  };

  /* =====================================================================================================
     6  Zusammen oder dazu? (P2, AB II): rote und blaue Bälle (zusammenfügen) oder Dazukommen-Szene – beides ist Plus
     ===================================================================================================== */
  const zusammen = {
    generate(level, lp, rng) {
      const n = numbers(level === 1 ? 1 : level === 3 ? 3 : 6, '+', lp, rng), kind = rng.pick(['bild', 'szene']), type = rng.pick(typesFor(n.max));
      const v = Object.assign({ a: n.a, b: n.b, c: n.c, eq: eqText({ a: n.a, op: '+', b: n.b, c: n.c }) }, nounVars(type, n.a, n.b, n.c));
      return { key: 'zu' + kind[0] + n.a + '+' + n.b + (kind === 'szene' ? type[0] : ''), prompt: T('zu.p.' + kind, v), spoken: TS('zu.p.' + kind, v), data: { kind, type, a: n.a, op: '+', b: n.b, c: n.c, vars: v }, answerType: 'component',
        solution: { a: n.a, op: '+', b: n.b, c: n.c }, hints: [hint(1, 'zu.h1.' + kind, v, { stills: kind === 'szene' }), hint(2, 'zu.h2.' + kind, v, { show: true })], meta: { ab: 'II', competence: 'plus' } };
    },
    check: (task, ans) => checkEq(ans, Object.assign({ commute: true }, task.solution)),
    brief: ans => eqText(ans || {}),
    solve: task => Object.assign({}, task.solution),
    label: task => (task.data.kind === 'bild' ? 'Zusammen (Bild): ' : 'Dazu (Szene): ') + task.data.vars.eq,
    praise: task => T('zu.ok.' + task.data.kind, task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      if (d.kind === 'szene') return renderFilm(stage, task, ctx, {});
      mount(stage, ctx);
      const svg = document.createElementNS(NS, 'svg'), per = d.c > 10 ? 10 : 5, sz = d.c > 10 ? 12 : 16;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'b8-scene b8-balls'); svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', T('zu.balls', d.vars));
      let out = `<rect x="0" y="0" width="${W}" height="${H}" class="b8-table"/>`;
      const group = (n, x0, cls) => range(0, n - 1).map(i => `<circle class="b8-ball ${cls}" cx="${x0 + (i % per) * (sz * 1.1)}" cy="${30 + Math.floor(i / per) * sz * 1.2}" r="${sz * 0.45}"/>`).join('');
      out += group(d.a, 18, 'is-red') + group(d.b, 18 + Math.min(d.a, per) * sz * 1.1 + 14, 'is-blue');
      svg.innerHTML = out;
      cur.wrap.append(h('div', { class: 'b8-scenebox' }, svg));
      cur.eqHost = h('div', { class: 'b8-eqhost' }); cur.wrap.append(cur.eqHost);
    },
    input: (entry, task, submit) => eqInput(entry, submit),
    applyHint(hi, task) { if (task.data.kind === 'szene') return filmHint(hi, task); if ((hi.action || {}).show) { cur.eq.set(task.solution); cur.eq.lock(true); } },
    resultText: resultText('zusammen')
  };

  /* =====================================================================================================
     7  Wie viele mehr? (P1, AB II): Vergleichen – Minusaufgabe oder Ergänzungsaufgabe; Addieren ist der typische Fehler
     ===================================================================================================== */
  const NAMES = [['Tim', 'Lea'], ['Ben', 'Mia'], ['Ali', 'Emma'], ['Noah', 'Lina']];
  const mehr = {
    generate(level, lp, rng) {
      const max = level === 6 ? 20 : 10, kind = rng.pick(['tuerme', 'murmeln']);
      for (;;) {
        const big = rng.int(3, max), small = rng.int(1, big - 1), d = big - small;
        if (d > (lp === 'F' ? 3 : 6) || (max === 20 && big <= 10 && rng.chance(0.8))) continue;
        const left = rng.chance(0.5) ? 'big' : 'small', names = rng.pick(NAMES), who = left === 'big' ? names[0] : names[1], other = left === 'big' ? names[1] : names[0];
        const v = { big, small, d, who, other, eq1: big + ' − ' + small + ' = ' + d, eq2: small + ' + ' + d + ' = ' + big };
        return { key: 'me' + kind[0] + big + ':' + small + left[0], prompt: T('me.p.' + kind, v), spoken: TS('me.p.' + kind, v), data: { kind, big, small, d, left, names, vars: v }, answerType: 'component',
          solution: { a: big, op: MINUS, b: small, c: d }, hints: [hint(1, 'me.h1.' + kind, v, { mark: true }), hint(2, 'me.h2', v, { show: true })], meta: { ab: 'II', competence: 'minus' } };
      }
    },
    check(task, ans) {
      const d = task.data, v = ans || {};
      if (v.a === d.big && v.op === MINUS && v.b === d.small && v.c === d.d) return res(true);
      if (v.op === '+' && ((v.a === d.small && v.b === d.d) || (v.a === d.d && v.b === d.small)) && v.c === d.big) return res(true);          // Ergänzen: 3 + _ = 8
      if (v.op === '+' && ((v.a === d.big && v.b === d.small) || (v.a === d.small && v.b === d.big))) return res(false, 'VERGLEICH_ADDIERT');
      if (v.op === MINUS && v.a === d.small && v.b === d.big) return res(false, 'REIHENFOLGE');
      return res(false);
    },
    brief: ans => eqText(ans || {}),
    solve: task => Object.assign({}, task.solution),
    label: task => 'Wie viele mehr? ' + task.data.big + ' und ' + task.data.small + ' (' + (task.data.kind === 'tuerme' ? 'Türme' : 'Murmeln') + ')',
    praise: task => T('me.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      const svg = document.createElementNS(NS, 'svg'), L = d.left === 'big' ? d.big : d.small, R = d.left === 'big' ? d.small : d.big, max = Math.max(L, R);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'b8-scene b8-compare'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', T('me.label', { l: L, r: R }));
      const kid = (LA.data.symbole || {}).kind;
      let out = `<rect x="0" y="0" width="${W}" height="${H}" class="b8-table"/>`;
      if (d.kind === 'tuerme') {
        const s = Math.min(9, 94 / max);
        const tower = (n, x, cls) => range(0, n - 1).map(i => `<rect class="b8-cube ${cls}" data-i="${i}" x="${x}" y="${102 - (i + 1) * s}" width="${s * 1.4}" height="${s - 0.6}" rx="1"/>`).join('');
        out += tower(L, 70, 'is-red') + tower(R, 110, 'is-blue');
      } else {
        const s = Math.min(9, 150 / max);
        const row = (n, y, cls) => range(0, n - 1).map(i => `<circle class="b8-marble ${cls}" data-i="${i}" cx="${40 + i * s}" cy="${y}" r="${s * 0.42}"/>`).join('');
        out += (kid ? `<image href="${kid.src}" x="4" y="18" width="24" height="24"/><image href="${kid.src}" x="4" y="66" width="24" height="24"/>` : '') +
          `<text x="16" y="52" class="b8-name">${LA.esc(d.names[0])}</text><text x="16" y="100" class="b8-name">${LA.esc(d.names[1])}</text>` + row(L, 30, 'is-red') + row(R, 78, 'is-blue');
      }
      svg.innerHTML = out;
      cur.svg = svg;
      cur.wrap.append(h('div', { class: 'b8-scenebox' }, svg));
      cur.eqHost = h('div', { class: 'b8-eqhost' }); cur.wrap.append(cur.eqHost);
    },
    input: (entry, task, submit) => eqInput(entry, submit),
    applyHint(hi, task) {
      const a = hi.action || {};
      if (a.mark) cur.svg.querySelectorAll('.b8-cube, .b8-marble').forEach(el => { const i = +el.dataset.i; el.classList.toggle('is-extra', i >= task.data.small); });
      if (a.show) { cur.eq.set(task.solution); cur.eq.lock(true); }
    },
    resultText: resultText('mehr')
  };

  /* =====================================================================================================
     8  Rechenkino (zu zweit): Kind A baut verdeckt eine Szene, Kind B sieht den Film und legt die Aufgabe
     ===================================================================================================== */
  function kino(box, ctx) {
    box.classList.add('b8-kino');
    const ROUNDS = 6;
    const sayEl = h('p', { class: 'prompt', 'aria-live': 'polite' }), host = h('div', { class: 'b8-khost' }), eqRow = h('div', { class: 'b8-keq' }), pad = h('div', { class: 'b8-kpad' }), score = h('p', { class: 'b8-score' });
    const go = h('button', { type: 'button', class: 'btn btn-primary b8-kgo' });
    box.append(h('div', { class: 'b8-ktop' }, sayEl, go), h('div', { class: 'b8-krow' }, host, h('div', { class: 'b8-kbottom' }, eqRow, pad)), score);
    let lot = null, sc = null, eq = null, phase, round, good, who, built;
    const pub = () => { LA.app.kino = { phase, round, good, who, built }; };
    const tell = (k, v) => { sayEl.textContent = T(k, v); if (LA.shell.noread) say(TS(k, v)); };
    const draw = () => { go.hidden = phase === 'guess'; LA.symLabel(go, phase === 'build' ? T('ki.done') : phase === 'end' ? T('ki.new') : T('ki.next'), phase === 'build' ? 'check' : 'play'); score.textContent = T('ki.score', { s: good, n: round }); pub(); };
    const clearAll = () => { if (lot) lot.destroy(); if (sc) sc.destroy(); if (eq) eq.destroy(); lot = sc = eq = null; host.replaceChildren(); eqRow.replaceChildren(); pad.replaceChildren(); };
    const buildPhase = () => { clearAll(); phase = 'build'; built = null; lot = buildLot(host, { max: 10, op: null }); tell('ki.build', { a: who ? 'B' : 'A' }); draw(); };
    const guessPhase = v => {
      clearAll(); phase = 'guess';
      built = { a: v.before, op: v.add ? '+' : MINUS, b: v.add || v.leave };
      sc = scene(host, { type: 'parkplatz', a: built.a, op: built.op, b: built.b });
      eq = new EqBuilder(eqRow, pad, { onOk: ans => {
        const c = built.op === '+' ? built.a + built.b : built.a - built.b, r = checkEq(ans, { a: built.a, op: built.op, b: built.b, c, commute: true });
        round++; if (r.ok) { good++; tell('ki.good', { eq: eqText({ a: built.a, op: built.op, b: built.b, c }) }); if (LA.feedback.tone) LA.feedback.tone(); } else tell('ki.bad', { eq: eqText({ a: built.a, op: built.op, b: built.b, c }) });
        eq.lock(true); phase = round >= ROUNDS ? 'end' : 'shown';
        if (phase === 'end') sayEl.textContent += ' ' + T('ki.end', { s: good, n: round });
        draw();
      } });
      tell('ki.guess', { b: who ? 'A' : 'B' }); draw();
      setTimeout(() => sc && sc.play(1), 500);
    };
    const start = () => { round = 0; good = 0; who = 0; buildPhase(); };
    go.onclick = () => {
      if (phase === 'build') {
        const v = lot.value();
        if (!v.before || (!v.add && !v.leave) || (v.add && v.leave)) { tell('ki.incomplete'); return; }
        return guessPhase(v);
      }
      if (phase === 'shown') { who = 1 - who; return buildPhase(); }
      if (phase === 'end') start();
    };
    if (ctx.onLeave) ctx.onLeave(clearAll);
    start();
  }

  /* =====================================================================================================
     9  Geschichten-Erfinder (Fuchs, AB III): Minus ohne Wegnehmen · Aufgabenfamilie mit vier Aufgaben
     ===================================================================================================== */
  const STORIES = { ok: ['vergleich', 'bus', 'backen'], no: ['parkplatz', 'baum', 'teich'] };
  const erfinder = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || (level === 4 ? 'familie' : rng.pick(['ohneweg', 'familie'])), meta = { ab: 'III', competence: 'forschen' };
      if (kind === 'familie') {
        const a = rng.int(1, 8), b = rng.int(1, 9 - a), c = a + b, v = { a, b, c, list: [`${a} + ${b} = ${c}`, `${b} + ${a} = ${c}`, `${c} − ${a} = ${b}`, `${c} − ${b} = ${a}`].filter((x, i, arr) => arr.indexOf(x) === i).join(', ') };
        const sol = familyOf(a, b);
        return { key: 'fa' + Math.min(a, b) + '+' + Math.max(a, b), kind, prompt: T('fi.fam.p', v), spoken: TS('fi.fam.p', v), data: { a, b, c, vars: v }, answerType: 'component', solution: sol,
          hints: [hint(1, 'fi.fam.h1', v, {}), hint(2, 'fi.fam.h2', v, { show: true })], meta };
      }
      const a = rng.int(5, 10), b = rng.int(2, a - 2), v = { a, b, d: a - b };
      const okS = rng.shuffle(STORIES.ok.slice()).slice(0, 2), noS = rng.shuffle(STORIES.no.slice()).slice(0, 2), cards = rng.shuffle(okS.map(id => ({ id, ok: true })).concat(noS.map(id => ({ id, ok: false }))));
      return { key: 'ow' + a + '-' + b + cards.map(c => c.id[0]).join(''), kind, prompt: T('fi.ow.p', v), spoken: TS('fi.ow.p', v), data: { a, b, cards, vars: v }, answerType: 'component',
        solution: cards.map((c, i) => (c.ok ? i : -1)).filter(i => i >= 0), hints: [hint(1, 'fi.ow.h1', v, {}), hint(2, 'fi.ow.h2', v, { show: true })], meta };
    },
    check(task, ans) {
      if (task.kind === 'familie') { const want = new Set(task.solution.map(eqText)), got = (ans || []).map(eqText); return res(got.length === want.size && new Set(got).size === got.length && got.every(x => want.has(x))); }
      const a = (ans || []).slice().sort((x, y) => x - y), s = task.solution; return res(a.length === s.length && a.every((x, i) => x === s[i]));
    },
    brief: (ans, task) => (task.kind === 'familie' ? (ans || []).map(eqText).join('; ') || 'keine Aufgabe' : (ans || []).join(', ') || 'nichts gewählt'),
    solve: task => (task.kind === 'familie' ? task.solution.map(x => Object.assign({}, x)) : task.solution.slice()),
    label: task => (task.kind === 'familie' ? 'Aufgabenfamilie zu ' + task.data.a + ' + ' + task.data.b : 'Minusgeschichten ohne Wegnehmen: ' + task.data.a + ' − ' + task.data.b),
    praise: task => T(task.kind === 'familie' ? 'fi.fam.ok' : 'fi.ow.ok', task.data.vars),
    variant: (task, rng, lp) => erfinder.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      if (task.kind === 'familie') {
        cur.list = [];
        cur.eqHost = h('div', { class: 'b8-eqhost' }); cur.wrap.append(cur.eqHost);
        const listEl = h('div', { class: 'b8-famlist', 'aria-live': 'polite' });
        cur.drawList = () => { listEl.replaceChildren(...cur.list.map((x, i) => h('button', { type: 'button', class: 'btn b8-famitem', text: eqText(x), 'aria-label': eqText(x) + ' (antippen zum Entfernen)', onclick: () => { if (cur.locked) return; cur.list.splice(i, 1); cur.drawList(); } }))); LA.app.fam = cur.list.map(eqText); };
        cur.keep = h('button', { type: 'button', class: 'btn b8-keep', text: T('fi.keep'), onclick: () => { if (cur.locked || !cur.eq) return; const v = cur.eq.value(); if (v.a == null || v.b == null || v.c == null || !v.op) return LA.shell.toast(T('fi.incomplete')); if (cur.list.some(x => eqText(x) === eqText(v))) return LA.shell.toast(T('fi.twice')); cur.list.push(v); cur.eq.clear(); cur.drawList(); } });
        cur.wrap.append(cur.keep, listEl);
        cur.drawList();
        return;
      }
      cur.sel = [];
      const btns = d.cards.map((c, i) => { const b = h('button', { type: 'button', class: 'b8-story-card', 'aria-pressed': 'false', 'data-id': c.id, text: T('fi.story.' + c.id, d.vars) }); b.addEventListener('click', () => { if (cur.locked) return; cur.sel = cur.sel.includes(i) ? cur.sel.filter(x => x !== i) : cur.sel.concat(i); cur.draw(); if (LA.shell.noread) say(b.textContent); }); return b; });
      cur.draw = () => { btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(cur.sel.includes(i))); b.classList.toggle('is-sel', cur.sel.includes(i)); }); LA.app.sel = cur.sel.slice(); };
      cur.wrap.append(h('div', { class: 'b8-eqcard', text: d.a + ' − ' + d.b }), h('div', { class: 'b8-cards', role: 'group', 'aria-label': T('fi.cards') }, btns));
      cur.draw();
    },
    input(entry, task, submit) {
      if (task.kind === 'familie') {
        const eq = new EqBuilder(cur.eqHost, entry, { onOk: () => cur.keep.click() });
        cur.eq = eq; cur.parts.push(eq);
        return LA.inputs.done(entry, submit, () => cur.list.map(x => Object.assign({}, x)), { markEl: cur.wrap, onLock: () => { cur.locked = true; eq.lock(true); } });
      }
      return LA.inputs.done(entry, submit, () => cur.sel.slice().sort((a, b) => a - b), { markEl: cur.wrap, onLock: () => { cur.locked = true; } });
    },
    applyHint(hi, task) { if (!(hi.action || {}).show) return; cur.locked = true; if (task.kind === 'familie') { cur.list = task.solution.map(x => Object.assign({}, x)); cur.drawList(); } else { cur.sel = task.solution.slice(); cur.draw(); } },
    resultText: resultText('erfinder')
  };
  function familyOf(a, b) {
    const c = a + b, all = [{ a, op: '+', b, c }, { a: b, op: '+', b: a, c }, { a: c, op: MINUS, b: a, c: b }, { a: c, op: MINUS, b, c: a }];
    return all.filter((x, i) => all.findIndex(y => eqText(y) === eqText(x)) === i);
  }

  LA.app = {
    modes: { passiert, zeichen, rueckwaerts, stellen, erzaehlen, zusammen, mehr, kino: { free: kino }, erfinder },
    SCENES, plan, itemAt, visibleAt, checkEq, eqText, familyOf, numbers, typesFor, MINUS
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
