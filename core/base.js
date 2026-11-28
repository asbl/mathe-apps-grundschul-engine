/* base.js – Namensraum LA, DOM-Helfer, Texte. Wird als erstes Modul eingebunden.
   Alle Kern-Module hängen sich an das globale Objekt LA (läuft im Browser und in Node-Tests). */
(function (g) {
  'use strict';
  const LA = g.LA = g.LA || {};
  LA.FORMAT_VERSION = 1;
  LA.data = g.LA_DATA || LA.data || { manifest: {}, texts: {}, assets: { mascots: {}, icons: {} }, build: {} };

  /** Text aus texts.json (Kern + App). Platzhalter {name}; Listen liefern das Element idx (Standard 0). */
  LA.t = function (key, vars, idx) {
    let s = (LA.data.texts || {})[key];
    if (s == null) return key;
    if (Array.isArray(s)) s = s[(idx || 0) % s.length];
    return String(s).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? vars[k] : m));
  };

  /** DOM-Element erzeugen: h('button', {class:'btn', onclick:fn, text:'OK'}, kind1, kind2) */
  LA.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const k in (attrs || {})) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'data') Object.assign(el.dataset, v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
  };

  LA.icon = name => (LA.data.assets.icons || {})[name] || '';

  /** Knopf mit Symbol (und optionalem Text). label ist immer die zugängliche Beschriftung. */
  LA.iconBtn = function (icon, label, onclick, cls, text) {
    const b = LA.h('button', { type: 'button', class: 'ibtn ' + (cls || ''), 'aria-label': label, title: label, onclick });
    b.innerHTML = LA.icon(icon);
    if (text) b.append(LA.h('span', { text }));
    return b;
  };

  LA.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  LA.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  LA.reducedMotion = () => !!(g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches);
  LA.wait = ms => new Promise(r => setTimeout(r, LA.reducedMotion() ? Math.min(ms, 60) : ms));
})(typeof globalThis !== 'undefined' ? globalThis : this);
