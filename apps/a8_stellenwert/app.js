/* A8 Stellenwertmaterial und Stellentafel – App-Karte A8 in LERNAPPS.md.
   Übungsformen: frei (Legen und Schreiben) · buendeln · material · geheim · arten · verschieben · mal10 · laden · forscher */
(function (g) {
  'use strict';
  const LA = g.LA, PV = LA.PlaceValue;
  const T = (k, v, i) => LA.t(k, v, i);
  const h = (...a) => LA.h(...a);
  const zw = n => LA.speech.zahlwort(n);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const near = (a, s) => (Math.abs(a - s) === 1 ? 'Z±1' : Math.abs(a - s) === 10 ? 'Z±10' : undefined);
  const placesOf = level => (level <= 2 ? 'ZE' : 'HZE');
  const digits = n => ({ h: Math.floor(n / 100), z: Math.floor(n / 10) % 10, e: n % 10 });
  const txt = (s, places) => PV.text(s, places);
  const COLORS = {
    'gruen-rot-blau': { h: '#3f9a5a', z: '#d0312d', e: '#3f72af' }, 'blau-rot-gruen': { h: '#3f72af', z: '#d0312d', e: '#3f9a5a' },
    'gelb-rot-blau': { h: '#d9a400', z: '#d0312d', e: '#3f72af' }, grau: { h: '#7b838a', z: '#7b838a', e: '#7b838a' }
  };
  const L = { h: 'H', z: 'Z', e: 'E' };

  /** Fehlertyp, wenn zu einer Zahl n (mit Stellen h, z, e) die Zahl a genannt oder gelegt wird */
  function placeError(n, a, src) {
    const d = src || digits(n), parts = [d.h, d.z, d.e];
    const noZero = Number(parts.filter(x => x !== 0).join('') || '0');
    if (noZero !== n && a === noZero) return 'NULL_FEHLT';                                   // 402 → 42
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(p => parts[p[0]] * 100 + parts[p[1]] * 10 + parts[p[2]]);
    if (a !== n && perms.includes(a)) return 'STELLE_VERTAUSCHT';
    return near(a, n);
  }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx, o) {
    const wrap = h('div', { class: 'a8-mat' }), zone = h('div', { class: 'a8-zone', 'aria-live': 'polite' });
    stage.append(wrap);
    LA.shell.promptEl.parentNode.append(zone);              // Zusatzzeile bei der Aufgabe
    const f = new PV(wrap, Object.assign({ colors: COLORS[ctx.settings.farben] || COLORS['gruen-rot-blau'] }, o));
    if (o.state) f.setState(o.state);
    f.resetStats();
    ctx.onLeave(() => { f.destroy(); zone.remove(); });
    cur = { f, wrap, zone, stage };
    return f;
  }
  const doneInput = (entry, submit, getAnswer) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => cur.f.setInteractive(false) });
  const withState = n => ({ n: Number(n), state: cur && cur.f && cur.f.host.isConnected ? cur.f.getState() : null });

  /* =====================================================================================================
     2  Bündel-Werkstatt (P1, AB I): ungebündelte Menge → bündeln → Zahl; Stufe 4: Entbündeln zum Wegnehmen
     ===================================================================================================== */
  const buendeln = {
    generate(level, lp, rng) {
      const places = placesOf(level);
      if (level === 4 && rng.chance(0.6)) {                 // Wegnehmen mit Wechseln (Vorbereitung der schriftlichen Subtraktion)
        let n, b; do { n = rng.int(21, 990); b = rng.int(2, 9); } while (n % 10 >= b || Math.floor(n / 10) % 10 === 0);
        const start = PV.canonical(n, 'HZE'), s = n - b, vars = { b, e: start.e, n: s, text: txt(PV.canonical(s, 'HZE'), 'HZE') };
        return { key: 'bw' + n + '-' + b, kind: 'weg', prompt: T('bu.p.weg', vars), data: { start, places: 'HZE', n: s, from: n, b, vars }, answerType: 'number', solution: s, maxLen: 4,
          hints: [hint(1, 'bu.h1.weg', vars, { hl: 'z' }), hint(2, 'bu.h2.weg', vars, { weg: true })], meta: { ab: 'I', competence: 'buendeln' } };
      }
      let s;
      for (let i = 0; i < 500; i++) {
        s = level === 1 ? (rng.chance(0.85) ? { h: 0, z: 0, e: rng.int(10, 20) } : { h: 0, z: 1, e: 10 }) : level === 2 ? { h: 0, z: rng.int(0, 7), e: rng.int(10, 29) }
          : { h: rng.int(level === 4 ? 1 : 0, 5), z: rng.chance(0.6) ? rng.int(10, 19) : rng.int(0, 9), e: rng.chance(0.6) ? rng.int(10, 25) : rng.int(0, 9) };      // höchstens eine Reihe Platten und zwei Reihen Stangen: passt ohne Scrollen
        const n = PV.total(s), t = PV.tidy(s, places);
        if (!PV.bundled(s) && n <= (level === 1 ? 20 : level === 2 ? 100 : 999) && (level !== 4 || t.z === 0 || t.e === 0) && (places !== 'ZE' || t.z <= 9 || n === 100)) break;
      }
      const n = PV.total(s), tidy = PV.tidy(s, places), vars = { n, text: txt(tidy, places), raw: txt(s, places) };
      return { key: 'bu' + [s.h, s.z, s.e].join('-'), kind: 'bund', prompt: T('bu.p'), data: { start: s, places, n, tidy, vars }, answerType: 'number', solution: n, maxLen: 4,
        hints: [hint(1, places === 'ZE' ? 'bu.h1' : 'bu.h1.z', vars, { hl: s.e >= 10 ? 'e' : 'z' }), hint(2, 'bu.h2', vars, { tidy: true })], meta: { ab: 'I', competence: 'buendeln' } };
    },
    collect: a => (a && typeof a === 'object' ? a : withState(a)),
    check(task, ans) {
      const d = task.data, a = typeof ans === 'object' ? ans.n : Number(ans), st = typeof ans === 'object' ? ans.state : null;
      if (a === d.n) {
        const loose = task.kind === 'bund' && st && !PV.bundled(st) && !(d.places === 'ZE' && st.e <= 9);
        return { ok: true, obs: loose ? ['NICHT_GEBUENDELT'] : [], praise: T(loose ? 'bu.ok.loose' : task.kind === 'weg' ? 'bu.ok.weg' : 'bu.ok', d.vars) };
      }
      const s = d.start, concat = Number((d.places === 'ZE' ? '' : String(s.h)) + String(s.z) + String(s.e));
      if (task.kind === 'bund' && (a === concat || a === Number(String(s.h || '') + String(s.z || '') + String(s.e)))) return res(false, 'NICHT_GEBUENDELT');      // 3 Z 17 E → 317
      return res(false, placeError(d.n, a));
    },
    brief: ans => (typeof ans === 'object' ? ans.n : ans),
    solve: task => ({ n: task.solution, state: task.kind === 'weg' ? PV.canonical(task.solution, 'HZE') : task.data.tidy }),
    label: task => (task.kind === 'weg' ? task.data.from + ' − ' + task.data.b + ' (wechseln)' : 'Bündeln: ' + task.data.vars.raw),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, { places: d.places, state: d.start, controls: task.kind === 'weg', exchange: true }); },
    applyHint(hi, task) {
      const f = cur.f, a = hi.action || {}, d = task.data;
      if (a.hl) f.highlight(a.hl);
      if (a.tidy) { f.highlight(''); f.setState(d.start); const steps = []; let s = Object.assign({}, d.start); for (;;) { const k = PV.bundle(s, 'e') ? 'e' : d.places !== 'ZE' && PV.bundle(s, 'z') ? 'z' : null; if (!k) break; s = PV.bundle(s, k); steps.push({ bundle: k }); } f.animateSolution(steps).then(() => f.host.isConnected && f.setInteractive(false)); }
      if (a.weg) { f.highlight(''); f.setState(d.start); f.animateSolution([{ unbundle: 'z' }, { set: PV.unbundle(d.start, 'z') ? Object.assign({}, PV.unbundle(d.start, 'z'), { e: PV.unbundle(d.start, 'z').e - d.b }) : PV.canonical(d.n, 'HZE') }]).then(() => f.host.isConnected && f.setInteractive(false)); }
    },
    example: (level, lp, rng) => buendeln.generate(level, lp, rng),
    resultText: resultText('buendeln')
  };

  /* =====================================================================================================
     3  Zahl in Material (P1/P2, AB I): Zahl oder Zahlwort mit möglichst wenig Teilen legen
     ===================================================================================================== */
  const material = {
    generate(level, lp, rng) {
      const places = placesOf(level);
      let n;
      do { n = level === 1 ? rng.int(11, 20) : level === 2 ? rng.int(21, 99) : rng.int(101, 999); }
      while ((level === 3 && (n % 10 === 0 || Math.floor(n / 10) % 10 === 0)) || (level === 4 && n % 10 !== 0 && Math.floor(n / 10) % 10 !== 0));
      const variant = lp !== 'F' && rng.chance(0.4) ? 'wort' : 'zahl', c = PV.canonical(n, places), vars = { n, wort: zw(n), text: txt(c, places) };
      return { key: 'ma' + n + variant[0], kind: variant, prompt: T('ma.p.' + variant, vars), say: T('ma.p.' + variant, vars), data: { n, places, c, vars, wort: zw(n) }, answerType: 'component', solution: n,
        hints: [hint(1, places === 'ZE' ? 'ma.h1' : 'ma.h1.h', vars, { hl: true }), hint(2, 'ma.h2', vars, { show: true })], meta: { ab: 'I', competence: 'darstellen' } };
    },
    check(task, st) {
      const d = task.data, total = PV.total(st);
      if (total !== d.n) return res(false, placeError(d.n, total));
      const obs = [];
      const cubes = d.n >= 10 && st.z === 0 && st.h === 0;            // alles mit einzelnen Würfeln gelegt
      if (cubes) obs.push('ZAEHLT_WUERFEL'); else if (!PV.bundled(st) || PV.pieces(st) !== PV.pieces(d.c)) obs.push('NICHT_GEBUENDELT');
      return { ok: true, obs, praise: T(cubes ? 'ma.ok.cubes' : obs.length ? 'ma.ok.loose' : 'ma.ok', d.vars) };
    },
    brief: st => txt(st, st.h ? 'HZE' : 'ZE'),
    solve: task => Object.assign({}, task.data.c),
    label: task => (task.kind === 'wort' ? 'Zahlwort legen: ' : 'Legen: ') + task.data.n,
    render(stage, task, ctx) {
      mount(stage, ctx, { places: task.data.places });
      if (task.kind === 'wort') { cur.zone.append(ctx.speech.button(task.data.wort)); if (ctx.lp !== 'F') ctx.speech.speak(task.say); }
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.f.getState()),
    applyHint(hi, task) {
      const f = cur.f, a = hi.action || {}, d = task.data;
      if (a.hl) f.highlight(d.places === 'ZE' ? 'z' : 'h');
      if (a.show) { f.setInteractive(false); f.highlight(''); f.clear(); f.setState(d.c, { animate: true }); }
    },
    example: (level, lp, rng) => material.generate(level, 'F', rng),
    resultText: resultText('material')
  };

  /* =====================================================================================================
     4  Geheimschrift (P4, AB I/II): „4H 2E“ oder „2E 4H“ → 402 (Nullstellen!)
     ===================================================================================================== */
  const geheim = {
    generate(level, lp, rng) {
      const places = placesOf(level);
      let d;
      for (;;) {
        d = { h: places === 'ZE' ? 0 : rng.int(1, 9), z: rng.int(0, 9), e: rng.int(0, 9) };
        const zeros = (d.z === 0) + (d.e === 0);
        if (level === 4 ? zeros === 1 : level === 2 ? d.z > 0 && (d.e > 0 || rng.chance(0.25)) : zeros === 0) break;
      }
      const n = PV.total(d), keys = ['h', 'z', 'e'].filter(k => d[k] > 0), order = rng.shuffle(keys);
      if (order.join('') === keys.join('') && keys.length > 1 && rng.chance(0.6)) order.reverse();
      const code = order.map(k => d[k] + L[k]).join(' '), sorted = keys.map(k => d[k] + ' ' + L[k]).join(' '), vars = { code, sorted, n };
      return { key: 'ge' + code.replace(/ /g, ''), prompt: T('ge.p', vars), data: { n, d, places, code, vars, zero: keys.length < (places === 'ZE' ? 2 : 3) }, answerType: 'number', solution: n, maxLen: 4,
        hints: [hint(1, 'ge.h1', vars, { sorted: true }), hint(2, 'ge.h2', vars, { show: true })], meta: { ab: order.join('') === keys.join('') ? 'I' : 'II', competence: 'schreibweise' } };
    },
    check(task, a) {
      a = Number(a); const d = task.data;
      if (a === d.n) return res(true);
      const inOrder = Number(d.code.replace(/[^0-9]/g, ''));              // Ziffern in der gelesenen Reihenfolge
      return res(false, placeError(d.n, a, d.d) || (a === inOrder ? 'STELLE_VERTAUSCHT' : undefined));
    },
    solve: task => task.solution,
    label: task => 'Geheimschrift ' + task.data.code,
    praise: task => T(task.data.zero ? 'ge.ok.null' : 'ge.ok', task.data.vars),
    render(stage, task, ctx) {
      stage.append(h('div', { class: 'a8-code', text: task.data.code }));
      const f = mount(stage, ctx, { places: task.data.places, view: 'table', controls: false, exchange: false, interactive: false });
      cur.wrap.hidden = true;                                // Phase 4: Stellentafel erst als Hilfe
      void f;
    },
    applyHint(hi, task) {
      const f = cur.f, d = task.data;
      cur.wrap.hidden = false;
      if (hi.stage === 2) f.setState(d.d, { animate: true });
    },
    example: (level, lp, rng) => geheim.generate(level, lp, rng),
    resultText: resultText('geheim')
  };

  /* =====================================================================================================
     5  Verschiedene Darstellungen (P2, AB II): „Lege 135 auf drei Arten“
     ===================================================================================================== */
  const repKey = s => [s.h, s.z, s.e].join('-');
  const arten = {
    generate(level, lp, rng) {
      const places = placesOf(level);
      let n; do { n = level === 2 ? rng.int(21, 99) : rng.int(110, 999); } while (Math.floor(n / 10) % 10 < 2);
      const c = PV.canonical(n, places), r2 = PV.unbundle(c, 'z'), r3 = PV.unbundle(r2, 'z') || (places === 'HZE' ? PV.unbundle(c, 'h') : null);
      const reps = [c, r2, r3], vars = { n, list: reps.map(r => txt(r, places)).join(' · ') };
      return { key: 'ar' + n, prompt: T('ar.p', vars), data: { n, places, reps, vars }, answerType: 'component', solution: n,
        hints: [hint(1, 'ar.h1', vars, { hl: 'z' }), hint(2, 'ar.h2', vars, { fill: true })], meta: { ab: 'II', competence: 'darstellen' } };
    },
    check(task, ans) {
      const d = task.data, good = ans.reps.filter(r => PV.total(r) === d.n), uniq = new Set(good.map(repKey));
      if (uniq.size < 3) return res(false);
      return { ok: true, praise: T('ar.ok', { n: d.n, list: [...uniq].slice(0, 3).map(k => { const [hh, z, e] = k.split('-').map(Number); return txt({ h: hh, z, e }, d.places); }).join(' · ') }) };
    },
    brief: ans => ans.reps.map(repKey).join(' | '),
    solve: task => ({ reps: task.data.reps }),
    label: task => 'Drei Arten: ' + task.data.n,
    render(stage, task, ctx) {
      const d = task.data, f = mount(stage, ctx, { places: d.places, state: d.reps[0] });
      const list = h('span', { class: 'a8-found' }, h('span', { text: T('ar.found') }));
      cur.reps = [];
      cur.keep = () => {
        const s = f.getState();
        if (PV.total(s) !== d.n) return LA.shell.toast(T('ar.not', { t: PV.total(s), n: d.n }));
        if (cur.reps.some(r => repKey(r) === repKey(s))) return LA.shell.toast(T('ar.dup'));
        cur.reps.push(s); list.append(h('span', { class: 'tag', text: txt(s, d.places) }));
      };
      cur.zone.append(h('button', { type: 'button', class: 'btn', text: T('ar.keep'), onclick: cur.keep }), list);
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => ({ reps: cur.reps.slice() })),
    applyHint(hi, task) {
      const f = cur.f, a = hi.action || {};
      if (a.hl) f.highlight(a.hl);
      if (a.fill) { f.highlight(''); f.setInteractive(false); for (const r of task.data.reps) { f.setState(r); cur.keep(); } }
    },
    example: (level, lp, rng) => arten.generate(level, lp, rng),
    resultText: resultText('arten')
  };

  /* =====================================================================================================
     6  Plättchen verschieben (P1, AB II): „Verschiebe 1 Plättchen von E nach Z. Wie verändert sich die Zahl?“
     ===================================================================================================== */
  const verschieben = {
    generate(level, lp, rng) {
      const places = placesOf(level), keys = places === 'ZE' ? ['z', 'e'] : ['h', 'z', 'e'];
      const start = { h: places === 'ZE' ? 0 : rng.int(1, 8), z: rng.int(1, 8), e: rng.int(1, 8) };
      let from, to; do { from = rng.pick(keys); to = rng.pick(keys); } while (from === to);
      const end = Object.assign({}, start); end[from]--; end[to]++;
      const n0 = PV.total(start), n = PV.total(end), up = n > n0, vars = { from: L[from], to: L[to], n, diff: Math.abs(n - n0), text0: txt(start, places), text1: txt(end, places) };
      return { key: 'vs' + n0 + from + to, kind: up ? 'up' : 'down', prompt: T('vs.p', vars), data: { start, end, from, to, places, n0, n, vars }, answerType: 'number', solution: n, maxLen: 4,
        hints: [hint(1, 'vs.h1', vars, { hl: from }), hint(2, 'vs.h2.' + (up ? 'up' : 'down'), vars, { show: true })], meta: { ab: 'II', competence: 'veraendern' } };
    },
    check(task, a) {
      a = Number(a); const d = task.data;
      if (a === d.n) return res(true);
      return res(false, a === 2 * d.n0 - d.n ? 'STELLE_VERTAUSCHT' : near(a, d.n));           // in die falsche Richtung verschoben
    },
    solve: task => task.solution,
    label: task => task.data.n0 + ': ' + L[task.data.from] + ' → ' + L[task.data.to],
    praise: task => T('vs.ok.' + task.kind, task.data.vars),
    render(stage, task, ctx) { const d = task.data; mount(stage, ctx, { places: d.places, view: 'table', state: d.start, controls: false, exchange: false, move: true }); },
    applyHint(hi, task) { const f = cur.f, a = hi.action || {}; if (a.hl) f.highlight(a.hl); if (a.show) { f.highlight(''); f.setInteractive(false); f.setState(task.data.end); } },
    afterOk(task) { const f = cur.f; f.setInteractive(false); if (f.getValue().total !== task.data.n) f.setState(task.data.end); },
    example: (level, lp, rng) => verschieben.generate(level, lp, rng),
    resultText: resultText('verschieben')
  };

  /* =====================================================================================================
     7  Mal 10 / durch 10 (P1, AB I): jedes Teil wird zum nächsten Stellenwert
     ===================================================================================================== */
  const mal10 = {
    generate(level, lp, rng) {
      const mal = rng.chance(0.55), a = mal ? rng.int(2, 99) : 10 * rng.int(2, 99), n = mal ? a * 10 : a / 10, k = mal ? 'mal' : 'durch';
      const s0 = PV.canonical(a, 'HZE'), s1 = PV.canonical(n, 'HZE'), vars = { a, n, text0: txt(s0, 'HZE'), text1: txt(s1, 'HZE') };
      return { key: 'm' + k[0] + a, kind: k, prompt: T('m10.p.' + k, vars), data: { a, n, s0, s1, vars }, answerType: 'number', solution: n, maxLen: 4,
        hints: [hint(1, 'm10.h1.' + k, vars, {}), hint(2, 'm10.h2', vars, { show: true })], meta: { ab: 'I', competence: 'veraendern' } };
    },
    check(task, a) {
      a = Number(a); const d = task.data;
      if (a === d.n) return res(true);
      if (a === d.a || (task.kind === 'mal' && a === d.a * 100) || (task.kind === 'durch' && a === d.a * 10)) return res(false, 'NULL_FEHLT');
      return res(false, placeError(d.n, a));
    },
    solve: task => task.solution,
    label: task => task.data.a + (task.kind === 'mal' ? ' · 10' : ' : 10'),
    praise: task => T('m10.ok.' + task.kind, task.data.vars),
    shift(task) { const f = cur.f, d = task.data; if (f.getValue().total === d.n) return; f.setInteractive(false); f.setState(d.s1); for (const k of ['h', 'z', 'e']) f.flash(k); },
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx, { places: 'HZE', state: d.s0, controls: false, exchange: false });
      const b = h('button', { type: 'button', class: 'btn btn-primary', text: T('m10.btn.' + task.kind), onclick: () => { b.disabled = true; mal10.shift(task); } });
      cur.zone.append(b);
    },
    applyHint(hi, task) { if ((hi.action || {}).show) mal10.shift(task); },
    afterOk(task) { mal10.shift(task); },
    example: (level, lp, rng) => mal10.generate(level, lp, rng),
    resultText: resultText('mal10')
  };

  /* =====================================================================================================
     9  Plättchen-Forscher (Fuchs, AB III)
     ===================================================================================================== */
  const FO = ['gross', 'klein', 'anzahl', 'warum', 'finde'];
  const NAMES = ['Sina', 'Ben', 'Ali', 'Mia', 'Samet', 'Lina', 'Ida'];
  const qs = n => { const d = digits(n); return d.h + d.z + d.e; };
  /** alle Zahlen, die sich mit genau k Plättchen in H | Z | E legen lassen */
  const withDots = k => { const out = []; for (let hh = k; hh >= 0; hh--) for (let z = k - hh; z >= 0; z--) out.push(hh * 100 + z * 10 + (k - hh - z)); return out; };
  const forscher = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(FO), base = { kind, meta: { ab: 'III', competence: 'forschen' } };
      if (kind === 'gross' || kind === 'klein') {
        const k = rng.int(2, 9), n = kind === 'gross' ? k * 100 : k, vars = { k, n };
        return Object.assign(base, { key: kind + k, prompt: T('fo.' + kind + '.p', vars), data: { k, n, vars, target: kind === 'gross' ? { h: k, z: 0, e: 0 } : { h: 0, z: 0, e: k } }, answerType: 'number', solution: n, maxLen: 4,
          hints: [hint(1, 'fo.' + kind + '.h1', vars, { hl: kind === 'gross' ? 'h' : 'e' }), hint(2, 'fo.' + kind + '.h2', vars, { show: true })] });
      }
      if (kind === 'anzahl') {
        const k = rng.int(2, 4), all = withDots(k), vars = { k, n: all.length, list: all.join(', ') };
        return Object.assign(base, { key: 'anzahl' + k + '-' + rng.int(1, 9), prompt: T('fo.anzahl.p', vars), data: { k, all, vars, collect: true }, answerType: 'number', solution: all.length, maxLen: 3,
          hints: [hint(1, 'fo.anzahl.h1', vars, {}), hint(2, 'fo.anzahl.h2', vars, { list: true })] });
      }
      if (kind === 'warum') {
        const pair = rng.pick([['e', 'z'], ['z', 'h'], ['e', 'h']]), vf = PV.VAL[pair[0]], vt = PV.VAL[pair[1]], order = rng.shuffle(['a', 'b', 'c']);
        const vars = { name: rng.pick(NAMES), from: L[pair[0]], to: L[pair[1]], vf, vt, diff: vt - vf };
        return Object.assign(base, { key: 'warum' + pair.join('') + vars.name + order.join(''), prompt: T('fo.warum.p', vars), data: { vars, start: { h: 1, z: 2, e: 3 }, move: pair }, answerType: 'choice', solution: 'a',
          choices: order.map(v => ({ value: v, label: T('fo.warum.' + v, vars) })), hints: [hint(1, 'fo.warum.h1', vars, { hl: pair[0] }), hint(2, 'fo.warum.h2', vars, { move: true })] });
      }
      const k = rng.int(3, 7), good = rng.shuffle(withDots(k).filter(x => x >= 10)).slice(0, 3), bad = new Set();
      while (bad.size < 4) { const x = rng.int(11, 999); if (qs(x) !== k) bad.add(x); }
      const nums = good.concat([...bad]).sort((x, y) => x - y), sol = nums.filter(x => qs(x) === k), vars = { k, list: sol.join(', ') };
      return Object.assign(base, { key: 'finde' + nums.join('-'), prompt: T('fo.finde.p', vars), data: { k, nums, vars }, answerType: 'multi', solution: sol,
        hints: [hint(1, 'fo.finde.h1', vars, {}), hint(2, 'fo.finde.h2', vars, {})] });
    },
    check(task, ans) {
      const k = task.kind, d = task.data;
      if (k === 'finde') return res(ans.length === task.solution.length && ans.every((v, i) => v === task.solution[i]));
      if (k === 'warum') return res(ans === 'a');
      const a = typeof ans === 'object' ? ans.n : Number(ans);
      if (a === task.solution) return res(true);
      if (k === 'gross' || k === 'klein') return res(false, a === (k === 'gross' ? d.k : d.k * 100) || a === d.k * 10 ? 'STELLE_VERTAUSCHT' : near(a, d.n));
      return res(false, near(a, task.solution));
    },
    collect: (a, task) => (task.answerType === 'number' ? Number(a) : a),
    brief: ans => (Array.isArray(ans) ? ans.join(',') : ans),
    solve: task => task.solution,
    label: task => ({ gross: 'Größte Zahl mit ', klein: 'Kleinste Zahl mit ', anzahl: 'Wie viele Zahlen mit ', warum: 'Begründe Verschieben ', finde: 'Zahlen mit ' }[task.kind]) + (task.kind === 'warum' ? task.data.vars.from + ' → ' + task.data.vars.to : task.data.k + ' Plättchen'),
    praise: task => T('fo.' + task.kind + '.ok', task.data.vars),
    variant: (task, rng, lp) => forscher.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data, f = mount(stage, ctx, { places: 'HZE', view: 'table', exchange: false, move: true, state: d.start || null });
      if (d.collect) {                                       // gefundene Zahlen mit genau k Plättchen werden gesammelt
        const found = new Set(), list = h('span', { class: 'a8-found' }, h('span', { text: T('fo.anzahl.found') }));
        cur.zone.append(list);
        cur.addFound = n => { if (found.has(n)) return; found.add(n); const tags = [...list.querySelectorAll('.tag')], el = h('span', { class: 'tag', text: String(n) }), after = tags.find(x => +x.textContent < n); if (after) list.insertBefore(el, after); else list.append(el); };
        f.on('change', v => { if (v.pieces === d.k) cur.addFound(v.total); });
      }
    },
    input(entry, task, submit) { const api = LA.inputs.multi(entry, task.data.nums, submit), sol = api.solution; api.solution = t => sol(t.solution); return api; },
    applyHint(hi, task) {
      const f = cur.f, a = hi.action || {}, d = task.data;
      if (a.hl) f.highlight(a.hl);
      if (a.show) { f.highlight(''); f.setInteractive(false); f.clear(); f.setState(d.target, { animate: true }); }
      if (a.list && cur.addFound) for (const n of d.all) cur.addFound(n);
      if (a.move) { f.highlight(''); f.setState(d.start); f.move(d.move[0], d.move[1]); }
    },
    resultText: resultText('forscher')
  };

  /* =====================================================================================================
     1  Legen und Schreiben (auch Werkzeugmodus): Material legen → Zahl, Zahlwort, Stellentafel
     ===================================================================================================== */
  function tool(box, ctx) {
    box.classList.add('a8-free');
    const places = ctx.level && ctx.level <= 2 ? 'ZE' : 'HZE';
    let showWord = false, showNumber = true;
    const holder = h('div', { class: 'a8-mat' }), side = h('div', { class: 'a8-side' });
    const line = h('div', { class: 'a8-live', 'aria-live': 'polite' }), word = h('div', { class: 'a8-word' }), note = h('p', { class: 'a8-note' }), bar = h('div', { class: 'a8-tools', role: 'toolbar' });
    const f = new PV(holder, { places, colors: COLORS[ctx.settings.farben] || COLORS['gruen-rot-blau'] });
    const draw = () => {
      const v = f.getValue();
      line.textContent = showNumber ? txt(v, places) + ' = ' + v.total : '';
      word.replaceChildren();
      if (showWord) word.append(h('span', { text: zw(v.total) }), ctx.speech.button(() => zw(f.getValue().total)));
      note.textContent = v.bundled ? '' : T('free.tidy');
      fit();
    };
    /* Liegt sehr viel Material (mehr als eine Reihe Platten, mehr als zwei Reihen Stangen), wird alles gemeinsam kleiner gezeichnet */
    const fit = () => {
      const v = f.getState(), column = getComputedStyle(box).flexDirection === 'column';
      const units = Math.max(1, Math.ceil(v.h / 5)) * 100 + Math.max(1, Math.ceil(v.z / 10)) * 102 + (places === 'ZE' ? -100 : 0);
      const avail = box.clientHeight - (column ? side.offsetHeight + 40 : 24) - (places === 'ZE' ? 150 : 270);
      f.host.style.setProperty('--pv-u', Math.max(0.45, Math.min(places === 'ZE' ? 1.5 : 1.2, avail / units)).toFixed(3) + 'px');
    };
    g.addEventListener('resize', fit);
    ctx.onLeave(() => g.removeEventListener('resize', fit));
    const toggle = (label, get, set) => { const b = h('button', { type: 'button', class: 'btn', 'aria-pressed': String(get()), text: label, onclick: () => { set(!get()); b.setAttribute('aria-pressed', String(get())); b.classList.toggle('is-sel', get()); draw(); } }); b.classList.toggle('is-sel', get()); return b; };
    f.on('change', draw);
    bar.append(h('button', { type: 'button', class: 'btn', text: T('tb.clear'), onclick: () => f.clear() }), h('button', { type: 'button', class: 'btn', text: T('tb.tidy'), onclick: () => f.tidy() }),
      toggle(T('tb.number'), () => showNumber, v => { showNumber = v; }), toggle(T('tb.word'), () => showWord, v => { showWord = v; if (v) ctx.speech.speak(zw(f.getValue().total)); }));
    side.append(h('p', { class: 'prompt', text: T('free.p') }), line, word, note, bar);
    box.append(holder, side);
    ctx.onLeave(() => f.destroy());
    draw();
  }

  /* =====================================================================================================
     8  Tausch-Laden (Partnerspiel): würfeln, Einer (bzw. Zehner) nehmen, bei 10 tauschen – wer zuerst das Ziel hat
     ===================================================================================================== */
  function laden(box, ctx) {
    const big = ctx.level === 3, key = big ? 'z' : 'e', up = big ? 'h' : 'z', goal = big ? 1000 : 100, places = big ? 'HZE' : 'ZE';
    box.classList.add('a8-shop');
    const say = h('p', { class: 'prompt ld-say', 'aria-live': 'polite' }), dice = h('div', { class: 'ld-dice', role: 'img' }), ctrl = h('div', { class: 'ld-ctrl' });
    const panels = [1, 2].map(p => { const el = h('div', { class: 'ld-panel' }), head = h('div', { class: 'ld-head' }), holder = h('div', { class: 'a8-mat' }); el.append(head, holder); return { el, head, f: new PV(holder, { places, view: 'material', controls: false, exchange: true, colors: COLORS[ctx.settings.farben] || COLORS['gruen-rot-blau'] }) }; });
    box.append(h('div', { class: 'ld-top' }, say, dice, ctrl), h('div', { class: 'ld-panels' }, panels.map(p => p.el)));
    ctx.onLeave(() => panels.forEach(p => p.f.destroy()));
    LA.shell.currentText = () => say.textContent;
    let turn = 0, phase = 'roll';
    const face = n => { const pos = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n]; return '<svg viewBox="0 0 60 60" class="ld-die"><rect x="2" y="2" width="56" height="56" rx="10" fill="#fff" stroke="#2f3437" stroke-width="3"/>' + pos.map(i => `<circle cx="${15 + (i % 3) * 15}" cy="${15 + Math.floor(i / 3) * 15}" r="5" fill="#2f3437"/>`).join('') + '</svg>'; };
    const refresh = () => {
      panels.forEach((p, i) => {
        const v = p.f.getValue();
        p.head.textContent = T('ld.player', { p: i + 1 }) + ': ' + v.total;
        p.el.classList.toggle('is-turn', i === turn && phase !== 'won');
        p.f.setInteractive(i === turn && phase === 'bundle');
      });
      LA.app.shop = { turn, phase, totals: panels.map(p => p.f.getValue().total), goal };
    };
    const next = () => { turn = 1 - turn; phase = 'roll'; say.textContent = T('ld.turn', { p: turn + 1 }); ctrl.replaceChildren(rollBtn()); dice.replaceChildren(); refresh(); };
    const settle = () => {
      const f = panels[turn].f, v = f.getValue();
      const canBundle = () => !!(PV.bundle(f.getState(), 'e') || (places === 'HZE' && PV.bundle(f.getState(), 'z')));
      if (v.total >= goal && !canBundle()) { phase = 'won'; say.textContent = T('ld.won', { p: turn + 1, goal }); LA.feedback.tone(); ctrl.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary', text: T('ld.again'), onclick: () => { panels.forEach(p => p.f.clear()); turn = 1; next(); } })); return refresh(); }
      if (canBundle()) { phase = 'bundle'; say.textContent = T('ld.must', { p: turn + 1 }); ctrl.replaceChildren(); }
      else { phase = 'done'; ctrl.replaceChildren(h('button', { type: 'button', class: 'btn btn-primary', text: T('ld.next'), onclick: next })); }
      refresh();
    };
    const rollBtn = () => h('button', { type: 'button', class: 'btn btn-primary btn-go', text: T('ld.roll'), onclick: () => {
      const a = LA.rng.fair.int(1, 6), b = LA.rng.fair.int(1, 6), d = a + b, f = panels[turn].f;
      dice.innerHTML = face(a) + face(b); dice.setAttribute('aria-label', String(d));
      const s = f.getState(); s[key] = Math.min(PV.MAXN[key], s[key] + d); f.setState(s);
      say.textContent = T('ld.take', { p: turn + 1, d: big ? d * 10 : d });
      LA.app.shopRoll = d;
      settle();
    } });
    panels.forEach(p => p.f.on('gesture', gs => { if (gs.kind === 'bundle') settle(); }));
    void up;
    box.append(h('p', { class: 'ld-goal', text: T('ld.goal', { goal }) }));
    turn = 1; next();
  }

  LA.app = {
    placeError, withDots, digits, COLORS,                    // für Tests
    tool,
    modes: { frei: { free: tool }, buendeln, material, geheim, arten, verschieben, mal10, laden: { free: laden }, forscher }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
