/* link.js – Direktlink und QR-Code zu einer Übungsform (Knopf in der Kopfzeile).
   Der Link führt zur Online-Fassung: läuft die App selbst im Netz, auf deren Adresse; sonst (Datei, SCORM) auf LA.data.build.web.
   Parameter wie in embed.js: modus, stufe, profil, lock. */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  const h = (...a) => LA.h(...a);
  const LP = [['F', 'Kleine Schritte (lila Eule)'], ['S', 'Standard (graue Eule)'], ['Fuchs', 'Forscher (Fuchs)']];
  const LP_SHORT = { F: 'Kleine Schritte', S: 'Standard', Fuchs: 'Forscher' };

  const link = {
    base() {
      const loc = g.location;
      if (!LA.data.build.scorm && loc && /^https?:$/.test(loc.protocol)) return loc.origin + loc.pathname;
      return (LA.data.build.web || '') + LA.data.manifest.file;
    },
    online() { return /^https?:\/\//.test(link.base()); },
    address(o) {
      const q = new URLSearchParams();
      if (o.modeId) q.set('modus', o.modeId);
      if (o.level != null) q.set('stufe', String(o.level));
      if (o.lp) q.set('profil', o.lp);
      if (o.lock) q.set('lock', '1');
      return link.base() + '?' + q.toString();
    },
    /** Lesbare Beschreibung, z. B. für die Beschriftung unter dem QR-Code */
    caption(o) {
      const m = LA.data.manifest, mode = m.modes.find(x => x.id === o.modeId) || {};
      const lv = LA.engine.levels(m, o.modeId).find(l => l.id === o.level);
      return [m.title, mode.title, lv ? 'Stufe „' + lv.title + '“' : null, o.lp ? LP_SHORT[o.lp] : 'Lernweg frei wählbar'].filter(Boolean);
    },

    open() {
      const m = LA.data.manifest, shell = LA.shell;
      const pre = shell.linkSel || {};
      const st = { modeId: (m.modes.find(x => x.id === pre.modeId) || m.modes[0]).id, level: pre.level, lp: shell.session ? shell.lp : 'S', lock: false };

      const sel = (label, cls) => { const s = h('select', { 'aria-label': label, class: cls }); return s; };
      const modeSel = sel('Übung'), levelSel = sel('Stufe'), lpSel = sel('Lernweg');
      modeSel.append(...m.modes.map(x => h('option', { value: x.id, text: x.title })));
      const lock = h('input', { type: 'checkbox' });
      const qrBox = h('div', { class: 'link-qr' }), cap = h('p', { class: 'link-cap' });
      const urlIn = h('input', { type: 'text', readonly: true, class: 'link-url', 'aria-label': 'Link' });
      urlIn.addEventListener('focus', () => urlIn.select());
      const levelRow = h('label', { class: 'link-row' }, h('span', { text: 'Stufe' }), levelSel);
      const warn = h('p', { class: 'link-note', hidden: link.online(), text: 'Ohne Webadresse funktioniert der Link nur auf diesem Gerät.' });

      function fill() {
        const mode = m.modes.find(x => x.id === st.modeId);
        const ls = LA.engine.levels(m, st.modeId);
        levelSel.replaceChildren(...ls.map(l => h('option', { value: String(l.id), text: l.title })));
        if (!ls.some(l => l.id === st.level)) st.level = ls.length ? ls[0].id : null;
        if (st.level != null) levelSel.value = String(st.level);
        levelRow.hidden = ls.length < 2;
        const prof = mode.profiles || ['F', 'S', 'Fuchs'];
        const opts = LP.filter(([id]) => prof.includes(id));
        if (prof.length === 3) opts.push(['', 'Nicht festlegen (Kind oder Gast wählt)']);
        lpSel.replaceChildren(...opts.map(([id, t]) => h('option', { value: id, text: t })));
        if (!opts.some(([id]) => id === st.lp)) st.lp = opts[0][0];
        lpSel.value = st.lp;
        modeSel.value = st.modeId;
        draw();
      }
      function draw() {
        const o = { modeId: st.modeId, level: levelRow.hidden ? null : st.level, lp: st.lp, lock: st.lock };
        const url = link.address(o);
        urlIn.value = url;
        qrBox.innerHTML = LA.qr.svg(url, { label: 'QR-Code: ' + link.caption(o).join(', ') });
        cap.textContent = link.caption(o).join(' · ');
        link.current = { url, o };
      }
      modeSel.addEventListener('change', () => { st.modeId = modeSel.value; st.level = null; fill(); });
      levelSel.addEventListener('change', () => { st.level = +levelSel.value; draw(); });
      lpSel.addEventListener('change', () => { st.lp = lpSel.value; draw(); });
      lock.addEventListener('change', () => { st.lock = lock.checked; draw(); });

      const body = h('div', { class: 'link-box' },
        h('div', { class: 'link-form' },
          h('label', { class: 'link-row' }, h('span', { text: 'Übung' }), modeSel),
          levelRow,
          h('label', { class: 'link-row' }, h('span', { text: 'Lernweg' }), lpSel),
          h('label', { class: 'link-check' }, lock, ' Nur diese Übung anbieten (kein Wechsel zu anderen Übungen)'),
          urlIn, warn),
        h('figure', { class: 'link-fig' }, qrBox, cap));
      fill();
      shell.dialog({ title: 'Link und QR-Code zu einer Übung', text: 'Wer den Link öffnet oder den Code scannt, startet direkt diese Übung.', body, cls: 'adult link-dlg',
        actions: [
          { label: 'Link kopieren', onclick: () => { link.copy(); return false; } },
          { label: 'QR-Code speichern', onclick: () => { link.savePng(); return false; } },
          { label: 'Schließen', primary: true, esc: true }] });
    },

    copy() {
      const url = link.current.url, done = () => LA.shell.toast('Link kopiert.');
      const fallback = () => {
        const i = document.querySelector('.link-url');
        if (i) { i.focus(); i.select(); try { document.execCommand('copy'); done(); } catch (e) { LA.shell.toast('Bitte den Link markieren und kopieren.'); } }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback); else fallback();
    },

    /** PNG mit QR-Code und Beschriftung, zum Ausdrucken oder Einfügen in Arbeitsblätter */
    savePng() {
      const { url, o } = link.current;
      const q = LA.qr.encode(url, 'M'), cell = 10, z = 4, w = Math.max((q.size + 2 * z) * cell, 560);
      const lines = link.caption(o);
      const c = document.createElement('canvas'), x0 = Math.round((w - (q.size + 2 * z) * cell) / 2);
      c.width = w; c.height = (q.size + 2 * z) * cell + 34 * lines.length + 24;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#000';
      for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.dark(x, y)) ctx.fillRect(x0 + (x + z) * cell, (y + z) * cell, cell, cell);
      ctx.textAlign = 'center'; ctx.fillStyle = '#2a3033';
      lines.forEach((t, i) => { ctx.font = (i === 0 ? '700 ' : '') + '24px "Lernapps Schrift", sans-serif'; ctx.fillText(t, w / 2, (q.size + 2 * z) * cell + 30 + 34 * i, w - 20); });
      const a = document.createElement('a');
      a.href = c.toDataURL('image/png');
      a.download = ['qr', LA.data.manifest.id, o.modeId, o.level != null ? 'stufe' + o.level : null, o.lp || null].filter(Boolean).join('_') + '.png';
      document.body.append(a); a.click(); a.remove();
    }
  };
  LA.link = link;
})(typeof globalThis !== 'undefined' ? globalThis : this);
