/* A11 Ziffern-Schreibkurs – App-Karte A11 in LERNAPPS_ERWEITERUNG.md.
   Übungsformen: zeigen (frei) · spuren · schreiben · menge · diktat · fangen (zu zweit) · raetsel (Fuchs)
   Schreibfeld, Nachspur-Prüfung und Ziffernerkennung: core/components/schrift.js (ohne Netz, ohne KI-Dienst).
   Gespiegelte Ziffern sind entwicklungstypisch: Sie werden erkannt, festgehalten (SPIEGEL) und freundlich kommentiert, nicht als falsch gewertet. */
(function (g) {
  'use strict';
  const LA = g.LA, S = LA.Schrift, ZB = LA.Zahlbild;
  const T = (k, v, i) => LA.t(k, v, i), TS = (k, v, i) => LA.ts(k, v, i);
  const h = (...a) => LA.h(...a);
  const res = (ok, errorCode, extra) => Object.assign(ok ? { ok: true } : (errorCode ? { ok: false, errorCode } : { ok: false }), extra);
  const hint = (stage, key, vars, action) => ({ stage, text: T(key, vars), spoken: TS(key, vars), action: action || {} });
  const resultText = modeId => sum => (sum.stars === 3 ? T('res.' + modeId + '.3') : null);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const word = n => (n === 0 ? 'Null' : LA.speech && LA.speech.zahlwort ? LA.speech.zahlwort(n) : String(n));     // „die Null“ als Nomen
  const say = text => { LA.app.said = text; try { if (LA.speech && LA.speech.speak) LA.speech.speak(text); } catch (e) { /* ohne Sprachausgabe */ } };

  /* ---------- Einstellungen ---------- */
  let forced = {};
  const setting = (k, def) => { if (k in forced) return forced[k]; try { const a = LA.profiles.settings.app; return a && a[k] != null ? a[k] : def; } catch (e) { return def; } };
  const forms = () => ({ one: setting('eins', 'aufstrich'), seven: setting('sieben', 'ohne'), four: setting('vier', 'offen') });
  const TOL = { 1: 0.17, 2: 0.13, 3: 0.1 };
  const tol = () => TOL[setting('strenge', 2)] || 0.13;
  const left = () => setting('hand', 'rechts') === 'links';

  /* ---------- Stufen ---------- */
  const LV = { 1: range(1, 5), 2: range(6, 9), 3: [0, 10], 4: range(0, 10) };
  /** Ziffern einer Zahl (10 → [1, 0]) */
  const digits = n => String(n).split('').map(Number);
  /** Sprechvers zur Ziffer in der gewählten Form */
  function verse(d) { const f = forms(), k = d === 1 && f.one === 'strich' ? 'vers.1.strich' : d === 4 && f.four === 'geschlossen' ? 'vers.4.geschlossen' : d === 7 && f.seven === 'mit' ? 'vers.7.mit' : 'vers.' + d; return T(k); }

  /* ---------- Darstellung ---------- */
  let cur = null;
  function mount(stage, ctx) {
    const wrap = h('div', { class: 'a11-mat' });
    stage.append(wrap);
    const c = cur = { wrap, stage, ctx, timers: [], fields: [] };
    ctx.onLeave(() => { for (const t of c.timers) clearTimeout(t); for (const f of c.fields) f.destroy(); });
    return c;
  }
  const later = (fn, ms) => { cur.timers.push(setTimeout(fn, ms)); };
  function symBtn(label, icon, cls, onclick) { const b = h('button', { type: 'button', class: 'btn ' + (cls || '') }); LA.symLabel(b, label, icon); b.addEventListener('click', onclick); return b; }
  /** Schreibfelder für eine Zahl (bei 10 zwei Felder nebeneinander) mit Werkzeugen „Zurück“ und „Wegwischen“ */
  function writeArea(n, guide) {
    const row = h('div', { class: 'a11-fields' + (left() ? ' is-left' : '') });
    const fs = (n == null ? [null] : digits(n)).map(d => new LA.Schreibfeld(row, { digit: d, forms: forms(), guide, pen: !!setting('stift', false), left: left(), onChange: () => publish() }));
    cur.fields.push(...fs);
    const tools = h('div', { class: 'a11-tools' },
      symBtn(T('tool.undo'), 'back', 'a11-undo', () => { if (cur.locked) return; const f = lastUsed(fs); if (f) f.undo(); }),
      symBtn(T('tool.clear'), 'delete', 'a11-clear', () => { if (cur.locked) return; fs.forEach(f => f.clear()); }));
    const rest = h('div', { class: 'a11-rest' + (left() ? ' is-left' : ''), 'aria-hidden': 'true', title: T('rest') });
    cur.wrap.append(row, h('div', { class: 'a11-under' }, tools, rest));
    const publish = () => { LA.app.strokes = fs.map(f => f.getStrokes()); };
    publish();
    return fs;
  }
  const lastUsed = fs => fs.slice().reverse().find(f => f.strokes.length);
  const answerOf = fs => ({ fields: fs.map(f => f.getStrokes()) });
  const doneInput = (entry, submit, getAnswer, onLock) => LA.inputs.done(entry, submit, getAnswer, { markEl: cur.wrap, onLock: () => { cur.locked = true; cur.fields.forEach(f => f.lock(true)); if (onLock) onLock(); } });
  const bigNum = n => h('div', { class: 'a11-target', role: 'img', 'aria-label': 'Zahl ' + n, text: String(n) });

  /* ---------- Prüfen (rein, auch in Node) ---------- */
  /** Geschriebene Zahl erkennen: je Feld eine Ziffer; gespiegelt wird gemerkt */
  function read(ans) {
    const fs = (ans && ans.fields) || [];
    const rs = fs.map(st => S.recognize(st));
    return { digits: rs.map(r => r.digit), mirrored: rs.some(r => r.mirrored), value: rs.every(r => r.digit != null) ? Number(rs.map(r => r.digit).join('')) : null, rs };
  }
  /** Geschriebene Zahl prüfen: richtig, richtig aber gespiegelt (SPIEGEL, freundlich), sonst FORM */
  function checkWritten(task, ans, wrongCode) {
    const r = read(ans), n = task.data.n;
    if (r.value === n && !r.mirrored) return res(true);
    if (r.value === n && r.mirrored) return { ok: true, obs: ['SPIEGEL'], praise: T('mirror.ok', { n }), praiseSpoken: TS('mirror.ok', { n }) };
    return res(false, r.value != null && wrongCode ? wrongCode : 'FORM');
  }
  /** Muster-Antwort: die Vorlage selbst (für Tests und die Hilfe) */
  const model = n => ({ fields: digits(n).map(d => S.strokes(d, forms())) });

  /* =====================================================================================================
     1  Zeig mir die Ziffer (frei): Animation schreibt vor, Sprechvers; danach selbst nachfahren
     ===================================================================================================== */
  function zeigen(box, ctx) {
    box.classList.add('a11-zeigen');
    const pick = h('div', { class: 'a11-pick', role: 'group', 'aria-label': T('ze.pick') });
    const host = h('div', { class: 'a11-zhost' }), verseEl = h('p', { class: 'a11-verse', 'aria-live': 'polite' });
    box.append(pick, host, verseEl);
    let fields = [];
    const show = n => {
      fields.forEach(f => f.destroy()); host.replaceChildren();
      const row = h('div', { class: 'a11-fields' + (left() ? ' is-left' : '') });
      host.append(row);
      fields = digits(n).map(d => new LA.Schreibfeld(row, { digit: d, forms: forms(), guide: 'arrows', pen: !!setting('stift', false), left: left() }));
      const v = setting('verse', true) ? digits(n).map(verse).join(' ') : '';
      verseEl.textContent = v;
      say(word(n) + (v ? '. ' + v : ''));
      let i = 0;
      const next = () => { if (i < fields.length) fields[i++].animate(2600, next); else LA.app.shown = n; };
      next();
      pick.querySelectorAll('.a11-pickbtn').forEach(b => b.classList.toggle('is-sel', +b.dataset.n === n));
    };
    pick.append(...range(0, 10).map(n => h('button', { type: 'button', class: 'btn a11-pickbtn', 'data-n': String(n), text: String(n), 'aria-label': 'Ziffer ' + n, onclick: () => show(n) })));
    if (ctx.onLeave) ctx.onLeave(() => fields.forEach(f => f.destroy()));
    show(1);
  }

  /* =====================================================================================================
     2  Nachspuren (P1, AB I): Ziffer mit Startpunkt, Pfeilen und nummerierten Strichen nachfahren
     ===================================================================================================== */
  const spuren = {
    generate(level, lp, rng) {
      const n = rng.pick(LV[level]), guide = lp === 'Fuchs' ? 'start' : 'arrows', v = { n, nw: word(n) };
      return { key: 'sp' + n + guide[0], prompt: T('sp.p', v), spoken: TS('sp.p', v), data: { n, guide, vars: v }, answerType: 'component', solution: n,
        hints: [hint(1, 'sp.h1', v, { guide: 'arrows' }), hint(2, 'sp.h2', v, { animate: true })], meta: { ab: 'I', competence: 'schreiben' } };
    },
    /** Bahnvergleich mit der Musterbahn je Feld; das erste gefundene Problem zählt */
    check(task, ans) {
      const fs = (ans && ans.fields) || [], ds = digits(task.data.n);
      for (let i = 0; i < ds.length; i++) {
        const r = S.trace(fs[i] || [], ds[i], { forms: forms(), tol: tol(), both: left() || ds[i] === 0 && !!task.data.both });
        if (!r.ok) return res(false, r.error);
      }
      return res(true);
    },
    brief: (ans, task) => { const r = read(ans); return r.value != null ? 'gelesen: ' + r.value : 'nicht lesbar'; },
    solve: task => model(task.data.n),
    label: task => 'Nachspuren: ' + task.data.n + (task.data.guide === 'start' ? ' (nur Startpunkt)' : ''),
    praise: task => T('sp.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); writeArea(task.data.n, task.data.guide === 'start' ? 'shape' : task.data.guide); cur.n = task.data.n; },
    input: (entry, task, submit) => doneInput(entry, submit, () => answerOf(cur.fields)),
    applyHint: (hi, task) => applyWriteHint(hi, task),
    afterOk: (task, ctx, entry) => howMany(task.data.n, entry),
    resultText: resultText('spuren')
  };
  /** Hilfen beim Schreiben: H1 Pfeile und Startpunkt, H2 langsam vorschreiben, danach nachspuren */
  function applyWriteHint(hi, task) {
    const a = hi.action || {};
    if (a.guide) cur.fields.forEach(f => f.setGuide(a.guide));
    if (a.animate) {
      cur.fields.forEach(f => { f.clear(); f.setGuide('arrows'); });
      let i = 0;
      const next = () => { if (i < cur.fields.length) cur.fields[i++].animate(3200, next); };
      next();
      if (setting('verse', true)) say(digits(task.data.n).map(verse).join(' '));
    }
  }
  /** Nach der Ziffer: „Wie viele?“ – die passende Menge antippen (zählt nicht zur Wertung, ZIFFER_MENGE wird festgehalten) */
  function howMany(n, entry) {
    if (n < 1 || n > 10 || !cur) return;
    const rng = LA.rng.mulberry32(n * 7919 + (entry && entry.t ? entry.t.length : 0));
    const opts = rng.shuffle([n].concat(rng.shuffle(range(1, 10).filter(x => x !== n && Math.abs(x - n) <= 3)).slice(0, 2)));
    const box = h('div', { class: 'a11-how', role: 'group', 'aria-label': T('how.p') }, h('span', { class: 'a11-how-q', text: T('how.p') }));
    for (const m of opts) {
      const b = h('button', { type: 'button', class: 'a11-howbtn', 'data-n': String(m), 'aria-label': ZB.dice(m).getAttribute('aria-label') }, ZB.dice(m));
      b.addEventListener('click', () => {
        if (m === n) { box.replaceChildren(h('span', { class: 'a11-how-q', text: T('how.ok', { n }) })); say(T('how.ok', { n })); LA.app.how = 'ok'; }
        else { b.classList.add('is-no'); say(T('how.no')); LA.app.how = 'no'; if (entry) { entry.obs = (entry.obs || []).concat(['ZIFFER_MENGE']); LA.shell.save(); } }
      });
      box.append(b);
    }
    cur.wrap.append(box);
    if (LA.shell.noread) say(T('how.p'));
  }

  /* =====================================================================================================
     3  Schreiben in der Lineatur (P4, AB I): ohne Hilfen (Profil F mit Startpunkt); die App erkennt die Ziffer
     ===================================================================================================== */
  const schreiben = {
    generate(level, lp, rng) {
      const n = rng.pick(LV[level]), v = { n, nw: word(n) };
      return { key: 'sc' + n, prompt: T('sc.p', v), spoken: TS('sc.p', v), data: { n, guide: lp === 'F' ? 'start' : 'lines', vars: v }, answerType: 'component', solution: n,
        hints: [hint(1, 'sc.h1', v, { guide: 'arrows' }), hint(2, 'sc.h2', v, { animate: true })], meta: { ab: 'I', competence: 'schreiben' } };
    },
    check: (task, ans) => checkWritten(task, ans),
    brief: (ans) => { const r = read(ans); return r.value != null ? 'gelesen: ' + r.value + (r.mirrored ? ' (gespiegelt)' : '') : 'nicht lesbar'; },
    solve: task => model(task.data.n),
    label: task => 'Schreiben: ' + task.data.n,
    praise: task => T('sc.ok', task.data.vars),
    render(stage, task, ctx) { mount(stage, ctx); cur.wrap.append(bigNum(task.data.n)); writeArea(task.data.n, task.data.guide); },
    input: (entry, task, submit) => doneInput(entry, submit, () => answerOf(cur.fields)),
    applyHint: (hi, task) => applyWriteHint(hi, task),
    afterOk: (task, ctx, entry) => howMany(task.data.n, entry),
    resultText: resultText('schreiben')
  };

  /* =====================================================================================================
     4  Ziffer und Menge (P2, AB I): Menge sehen → Ziffer schreiben, oder Ziffer sehen → Menge wählen
     ===================================================================================================== */
  const MK = ['dice', 'hands', 'eggs'];
  const menge = {
    generate(level, lp, rng) {
      const pool = LV[level].filter(x => x >= 1), n = rng.pick(pool.length ? pool : [1]), kind = rng.pick(['schreib', 'wahl']), rep = rng.pick(n > 6 ? ['hands', 'eggs', 'dice'] : MK);
      const others = rng.shuffle(range(1, 10).filter(x => x !== n && Math.abs(x - n) <= (lp === 'F' ? 3 : 2))).slice(0, lp === 'F' ? 1 : 2);
      const opts = rng.shuffle([n].concat(others)), v = { n, nw: word(n) };
      return { key: 'me' + kind[0] + n + rep[0] + (kind === 'wahl' ? opts.join('') : ''), prompt: T('me.p.' + kind, v), spoken: TS('me.p.' + kind, v), data: { n, kind, rep, opts, vars: v }, answerType: 'component', solution: n,
        hints: [hint(1, 'me.h1.' + rep, v, {}), hint(2, 'me.h2.' + kind, v, { show: true })], meta: { ab: 'I', competence: 'menge' } };
    },
    check(task, ans) {
      if (task.data.kind === 'wahl') return ans && ans.pick === task.data.n ? res(true) : res(false, 'ZIFFER_MENGE');
      return checkWritten(task, ans, 'ZIFFER_MENGE');
    },
    brief: (ans, task) => (task.data.kind === 'wahl' ? 'gewählt: ' + (ans.pick == null ? 'nichts' : ans.pick) : (() => { const r = read(ans); return r.value != null ? 'gelesen: ' + r.value : 'nicht lesbar'; })()),
    solve: task => (task.data.kind === 'wahl' ? { pick: task.data.n } : model(task.data.n)),
    label: task => (task.data.kind === 'wahl' ? 'Ziffer ' + task.data.n + ' → Menge wählen' : ({ dice: 'Würfelbild', hands: 'Fingerbild', eggs: 'Eierkarton' })[task.data.rep] + ' ' + task.data.n + ' → Ziffer schreiben'),
    praise: task => T('me.ok', task.data.vars),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      if (d.kind === 'schreib') { cur.wrap.append(h('div', { class: 'a11-pic a11-' + d.rep }, ZB.make(d.rep, d.n))); writeArea(d.n, 'lines'); return; }
      cur.pick = null;
      cur.wrap.append(bigNum(d.n));
      cur.btns = d.opts.map(m => { const b = h('button', { type: 'button', class: 'a11-opt a11-' + d.rep, 'data-n': String(m), 'aria-pressed': 'false' }, ZB.make(d.rep, m)); b.addEventListener('click', () => { if (cur.locked) return; cur.pick = m; cur.btns.forEach(x => { x.classList.toggle('is-sel', x === b); x.setAttribute('aria-pressed', String(x === b)); }); }); return b; });
      cur.wrap.append(h('div', { class: 'a11-opts', role: 'group', 'aria-label': T('me.opts') }, cur.btns));
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => (task.data.kind === 'wahl' ? { pick: cur.pick } : answerOf(cur.fields))),
    applyHint(hi, task) {
      if (!(hi.action || {}).show) return;
      if (task.data.kind === 'wahl') { cur.pick = task.data.n; cur.btns.forEach(x => x.classList.toggle('is-sel', +x.dataset.n === task.data.n)); cur.locked = true; }
      else applyWriteHint({ action: { animate: true } }, task);
    },
    resultText: resultText('menge')
  };

  /* =====================================================================================================
     5  Ziffern-Diktat (P4, AB I): die App spricht eine Zahl, das Kind schreibt sie (die Zahl steht nirgends)
     ===================================================================================================== */
  const diktat = {
    generate(level, lp, rng) {
      const n = rng.pick(LV[level]), v = { n, nw: word(n) };
      return { key: 'di' + n, prompt: T('di.p'), spoken: TS('di.say', v), data: { n, vars: v }, answerType: 'component', solution: n,
        hints: [hint(1, 'di.h1', v, { again: true }), hint(2, 'di.h2', v, { animate: true })], meta: { ab: 'I', competence: 'schreiben' } };
    },
    check: (task, ans) => checkWritten(task, ans),
    brief: ans => { const r = read(ans); return r.value != null ? 'gelesen: ' + r.value : 'nicht lesbar'; },
    solve: task => model(task.data.n),
    label: task => 'Diktat: ' + task.data.n,
    praise: task => T('di.ok', task.data.vars),
    render(stage, task, ctx) {
      mount(stage, ctx);
      const sp = symBtn(T('di.listen'), 'speaker', 'btn-primary a11-listen', () => say(TS('di.say', task.data.vars)));
      cur.wrap.append(sp);
      writeArea(task.data.n, 'lines');
      if (!(LA.shell.autoSpeak && LA.shell.autoSpeak())) later(() => say(TS('di.say', task.data.vars)), 300);   // Diktat: immer vorlesen
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => answerOf(cur.fields)),
    applyHint(hi, task) { const a = hi.action || {}; if (a.again) say(TS('di.say', task.data.vars)); if (a.animate) applyWriteHint(hi, task); },
    resultText: resultText('diktat')
  };

  /* =====================================================================================================
     6  Ziffern-Fangen (zu zweit): Kind A schreibt, Kind B tippt die Ziffer, die es liest; die App liest mit
     ===================================================================================================== */
  function fangen(box, ctx) {
    box.classList.add('a11-fangen');
    const ROUNDS = 6;
    const sayEl = h('p', { class: 'prompt', 'aria-live': 'polite' }), score = h('p', { class: 'a11-score' });
    const writeHost = h('div', { class: 'a11-fwrite' }), keys = h('div', { class: 'a11-fkeys', role: 'group', 'aria-label': T('fa.keys') });
    const go = h('button', { type: 'button', class: 'btn btn-primary a11-fgo' }), clear = symBtn(T('tool.clear'), 'delete', 'a11-fclear', () => { if (phase === 'write') field.clear(); });
    box.append(h('div', { class: 'a11-ftop' }, sayEl, go), h('div', { class: 'a11-fhalves' }, h('div', { class: 'a11-fhalf' }, writeHost, clear), h('div', { class: 'a11-fhalf' }, keys)), score);
    let field = null, phase, round, good, who, rec;
    const pub = () => { LA.app.fangen = { phase, round, good, who, read: rec ? rec.digit : null }; };
    const tell = (k, v) => { sayEl.textContent = T(k, v); if (LA.shell.noread) say(TS(k, v)); };
    const draw = () => {
      go.hidden = phase === 'guess';
      LA.symLabel(go, phase === 'write' ? T('fa.done') : phase === 'end' ? T('fa.new') : T('fa.next'), phase === 'write' ? 'check' : 'play');
      keys.querySelectorAll('button').forEach(b => { b.disabled = phase !== 'guess'; });
      score.textContent = T('fa.score', { s: good, n: round });
      pub();
    };
    keys.append(...range(0, 9).map(d => h('button', { type: 'button', class: 'btn a11-fkey', text: String(d), 'data-d': String(d), onclick: () => guess(d) })));
    const newField = () => { if (field) field.destroy(); writeHost.replaceChildren(); field = new LA.Schreibfeld(writeHost, { digit: null, guide: 'lines', pen: !!setting('stift', false), left: left() }); };
    const writePhase = () => { phase = 'write'; rec = null; newField(); tell('fa.write', { a: who ? 'B' : 'A' }); draw(); };
    function guess(d) {
      if (phase !== 'guess') return;
      round++;
      if (d === rec.digit) { good++; tell('fa.good', { d }); if (LA.feedback.tone) LA.feedback.tone(); }
      else tell('fa.diff', { d, r: rec.digit });
      phase = round >= ROUNDS ? 'end' : 'shown';
      if (phase === 'end') sayEl.textContent += ' ' + T('fa.end', { s: good, n: round });
      draw();
    }
    const start = () => { round = 0; good = 0; who = 0; writePhase(); };
    go.onclick = () => {
      if (phase === 'write') {
        rec = S.recognize(field.getStrokes());
        if (rec.digit == null) { tell('fa.unclear'); field.clear(); pub(); return; }
        field.lock(true); phase = 'guess'; tell('fa.guess', { b: who ? 'A' : 'B' }); draw(); return;
      }
      if (phase === 'shown') { who = 1 - who; return writePhase(); }
      if (phase === 'end') start();
    };
    if (ctx.onLeave) ctx.onLeave(() => field && field.destroy());
    start();
  }

  /* =====================================================================================================
     7  Ziffern-Rätsel (Fuchs, AB II): Ein-Strich-Ziffern · Spiegel-Ziffern · ein Strich mehr
     ===================================================================================================== */
  const RA = ['einstrich', 'spiegel', 'strichmehr'];
  /** Ein Strich mehr: aus Ziffer a wird mit dem Zusatzstrich die Ziffer b (in den Formen der App) */
  const MEHR = [
    { a: 3, b: 8, extra: () => S.mirror(S.strokes(3)[0].map(p => [p[0] - 0.35, p[1]])).map(p => [p[0] + 0.35, p[1]]) },
    { a: 6, b: 8, extra: () => S.arc(0.35, 0.245, 0.25, 0.245, 150, 390) },
    { a: 9, b: 8, extra: () => S.arc(0.35, 0.745, 0.31, 0.255, -30, 210) },
    { a: 1, b: 4, base: () => [[[0.54, 0.0], [0.54, 1]]], extra: () => [[0.36, 0], [0.03, 0.68], [0.72, 0.68]] }
  ];
  const symmetric = f => [0, 8].concat(f.one === 'strich' ? [1] : []).sort((a, b) => a - b);
  const raetsel = {
    generate(level, lp, rng, forceKind) {
      const kind = forceKind || rng.pick(RA), meta = { ab: 'II', competence: 'forschen' }, f = forms();
      if (kind === 'strichmehr') {
        const m = rng.pick(MEHR), v = { a: m.a, b: m.b };
        return { key: 'ra-m' + m.a, kind, prompt: T('ra.mehr.p', v), spoken: TS('ra.mehr.p', v), data: { a: m.a, b: m.b, idx: MEHR.indexOf(m), vars: v }, answerType: 'component', solution: [m.b],
          hints: [hint(1, 'ra.mehr.h1', v, {}), hint(2, 'ra.mehr.h2', v, { show: true })], meta };
      }
      const sol = kind === 'einstrich' ? range(0, 9).filter(d => S.strokeCount(d, f) === 1) : symmetric(f);
      const v = { list: sol.join(', '), k: sol.length, two: range(0, 9).filter(d => S.strokeCount(d, f) > 1).join(' und ') };
      return { key: 'ra-' + kind + JSON.stringify(f), kind, prompt: T('ra.' + kind + '.p'), spoken: TS('ra.' + kind + '.p'), data: { forms: f, vars: v }, answerType: 'component', solution: sol,
        hints: [hint(1, 'ra.' + kind + '.h1', v, { tool: true }), hint(2, 'ra.' + kind + '.h2', v, { show: true })], meta };
    },
    check(task, ans) { const a = (ans || []).slice().sort((x, y) => x - y), s = task.solution; return res(a.length === s.length && a.every((x, i) => x === s[i])); },
    brief: ans => (ans.length ? ans.join(', ') : 'nichts gewählt'),
    solve: task => task.solution.slice(),
    label: task => ({ einstrich: 'Welche Ziffern mit einem Strich?', spiegel: 'Welche Ziffern sehen im Spiegel gleich aus?', strichmehr: 'Ein Strich mehr: aus ' + task.data.a + ' wird …' })[task.kind],
    praise: task => T('ra.' + (task.kind === 'strichmehr' ? 'mehr' : task.kind) + '.ok', task.data.vars),
    variant: (task, rng, lp) => raetsel.generate(task.level, lp, rng, task.kind),
    render(stage, task, ctx) {
      const d = task.data;
      mount(stage, ctx);
      cur.sel = [];
      const single = task.kind === 'strichmehr';
      if (single) {
        const m = MEHR[d.idx], NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '-0.2 -0.15 1.1 1.3'); svg.setAttribute('class', 'a11-mehr'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Ziffer ' + d.a + ' mit einem Strich mehr');
        const P = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(3) + ' ' + p[1].toFixed(3)).join('');
        svg.innerHTML = (m.base ? m.base() : S.strokes(d.a, forms())).map(s => `<path class="a11-mehr-base" d="${P(s)}"/>`).join('') + `<path class="a11-mehr-extra" d="${P(m.extra())}"/>`;
        cur.wrap.append(svg);
      }
      const btns = range(0, 9).map(x => {
        const b = h('button', { type: 'button', class: 'btn a11-dig', 'aria-pressed': 'false', 'data-d': String(x) }, h('span', { class: 'a11-dig-d', text: String(x) }));
        if (task.kind === 'spiegel' && cur.mirrorView) b.classList.add('is-mirror');
        b.addEventListener('click', () => { if (cur.locked) return; cur.sel = single ? [x] : cur.sel.includes(x) ? cur.sel.filter(y => y !== x) : cur.sel.concat(x); cur.draw(); });
        return b;
      });
      cur.draw = () => { btns.forEach((b, x) => { b.setAttribute('aria-pressed', String(cur.sel.includes(x))); b.classList.toggle('is-sel', cur.sel.includes(x)); }); LA.app.sel = cur.sel.slice(); };
      const grid = h('div', { class: 'a11-digs', role: 'group', 'aria-label': T('ra.group') }, btns);
      cur.wrap.append(grid);
      if (task.kind === 'spiegel') cur.wrap.append(symBtn(T('ra.spiegel.tool'), 'eye', 'a11-mirrorbtn', () => grid.classList.toggle('is-mirror')));
      if (task.kind === 'einstrich') cur.wrap.append(h('p', { class: 'a11-note', text: T('ra.forms', { one: T('form.one.' + d.forms.one), four: T('form.four.' + d.forms.four), seven: T('form.seven.' + d.forms.seven) }) }));
      cur.draw();
    },
    input: (entry, task, submit) => doneInput(entry, submit, () => cur.sel.slice().sort((a, b) => a - b), () => cur.draw()),
    applyHint(hi, task) { const a = hi.action || {}; if (a.show) { cur.sel = task.solution.slice(); cur.locked = true; cur.draw(); } if (a.tool && task.kind === 'spiegel') { const gr = cur.wrap.querySelector('.a11-digs'); if (gr) gr.classList.add('is-mirror'); } },
    resultText: resultText('raetsel')
  };

  LA.app = {
    setSetting(k, v) { if (v === undefined) delete forced[k]; else forced[k] = v; },
    modes: { zeigen: { free: zeigen }, spuren, schreiben, menge, diktat, fangen: { free: fangen }, raetsel },
    read, model, digits, LV, MEHR, symmetric, forms
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
