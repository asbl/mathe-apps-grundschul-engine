/* Synthetische Testschriften für die Ziffernerkennung (A11, Abnahme: 20 Schriften je Ziffer, ≥ 90 % erkannt).
   Es gibt hier keine echten Kinderhandschriften; die Schriften entstehen aus eigenen Handschrift-Modellen (bewusst andere
   Formen als die Muster der App: eckige 2, 3 mit flachem Dach, 8 als „Schneemann“ aus zwei Kreisen, 0 im Uhrzeigersinn
   für Linkshänder …) und werden verzerrt: Neigung, Breite, Drehung, Zittern, Über- und Unterlänge, Strichreihenfolge.
   handschriften(d, n, seed) → [{ strokes, style }] */
'use strict';
function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rad = a => a * Math.PI / 180;
function arc(cx, cy, rx, ry, a0, a1, n) { const k = n || Math.max(8, Math.round(Math.abs(a1 - a0) / 8)), out = []; for (let i = 0; i <= k; i++) { const a = rad(a0 + (a1 - a0) * i / k); out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return out; }
const L = (...p) => p.map(x => x.slice());
const J = (...parts) => parts.reduce((all, p) => all.concat(p), []);
/** eigene Handschrift-Modelle je Ziffer (mehrere Formen) */
const MODELS = {
  0: [() => [arc(0.35, 0.5, 0.3, 0.5, -90, -450)], () => [arc(0.33, 0.5, 0.24, 0.5, -80, 280)] /* Linkshänder: im Uhrzeigersinn */, () => [arc(0.35, 0.52, 0.33, 0.47, -100, -470)] /* überschrieben */],
  1: [() => [L([0.1, 0.33], [0.45, 0], [0.45, 1])], () => [L([0.4, 0], [0.4, 1])], () => [L([0.18, 0.2], [0.42, 0], [0.4, 1])]],
  2: [() => [J(arc(0.35, 0.28, 0.28, 0.26, 200, 375), L([0.62, 0.35], [0.04, 1], [0.7, 1]))], () => [L([0.05, 0.2], [0.35, 0], [0.65, 0.2], [0.05, 1], [0.7, 1])], () => [J(arc(0.36, 0.3, 0.3, 0.3, 190, 380), L([0.65, 0.38], [0.1, 0.95]), arc(0.35, 0.93, 0.3, 0.1, 180, 360).map(([x, y]) => [x + 0.05, 1]))]],
  3: [() => [J(arc(0.32, 0.25, 0.27, 0.24, 205, 450), arc(0.32, 0.745, 0.32, 0.255, 270, 515))], () => [J(L([0.05, 0], [0.62, 0], [0.3, 0.42]), arc(0.3, 0.71, 0.34, 0.29, 270, 515))], () => [J(arc(0.3, 0.27, 0.25, 0.26, 190, 440), arc(0.3, 0.76, 0.3, 0.24, 280, 520))]],
  4: [() => [L([0.36, 0], [0.03, 0.68], [0.72, 0.68]), L([0.54, 0.34], [0.54, 1])], () => [L([0.5, 0], [0.02, 0.68], [0.72, 0.68]), L([0.5, 0], [0.5, 1])], () => [L([0.2, 0], [0.1, 0.6], [0.7, 0.6]), L([0.55, 0.05], [0.55, 1])]],
  5: [() => [J(L([0.14, 0], [0.1, 0.44]), arc(0.34, 0.69, 0.31, 0.29, 210, 500)), L([0.14, 0], [0.66, 0])], () => [L([0.14, 0], [0.66, 0]), J(L([0.14, 0], [0.12, 0.42], [0.5, 0.42], [0.65, 0.6], [0.62, 0.9], [0.4, 1], [0.05, 0.92]))], () => [J(L([0.62, 0], [0.15, 0], [0.12, 0.45]), arc(0.34, 0.7, 0.3, 0.28, 215, 495))]],
  6: [() => [J(arc(0.44, 0.56, 0.4, 0.56, 296, 180), arc(0.36, 0.73, 0.32, 0.27, 180, -180))], () => [J(L([0.55, 0], [0.08, 0.7]), arc(0.36, 0.75, 0.29, 0.25, 180, -180))], () => [J(arc(0.5, 0.6, 0.45, 0.6, 280, 175), arc(0.36, 0.7, 0.3, 0.3, 180, -170))]],
  7: [() => [L([0.02, 0], [0.68, 0], [0.24, 1])], () => [L([0.02, 0], [0.68, 0], [0.24, 1]), L([0.2, 0.52], [0.6, 0.52])], () => [J(L([0.05, 0.04], [0.65, 0]), arc(0.95, 1, 0.65, 1, 180, 270, 12).reverse().map(([x, y]) => [x - 0.3, y]))]],
  8: [() => [J(arc(0.35, 0.245, 0.25, 0.245, -30, -270), arc(0.35, 0.745, 0.31, 0.255, 270, 630), arc(0.35, 0.245, 0.25, 0.245, 90, -30))], () => [arc(0.35, 0.25, 0.22, 0.25, -90, -450), arc(0.35, 0.75, 0.28, 0.25, -90, -450)] /* Schneemann */, () => [J(arc(0.35, 0.26, 0.24, 0.26, -10, -270), arc(0.35, 0.76, 0.3, 0.24, 270, 630), arc(0.35, 0.26, 0.24, 0.26, 90, -10))]],
  9: [() => [J(arc(0.34, 0.29, 0.29, 0.28, -15, -345), L([0.63, 0.22], [0.6, 1]))], () => [J(arc(0.32, 0.27, 0.26, 0.27, 0, -360), L([0.58, 0.27], [0.58, 1]))], () => [J(arc(0.34, 0.3, 0.27, 0.28, -10, -350), L([0.61, 0.25], [0.5, 0.75]), arc(0.35, 0.75, 0.15, 0.25, 0, 90))]]
};
function resample(pts, n) { let total = 0; for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const out = []; for (let k = 0; k < n; k++) { let want = total * k / (n - 1), acc = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + d >= want || i === pts.length - 1) { const t = d ? Math.min(1, (want - acc) / d) : 0; out.push([pts[i - 1][0] + t * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1])]); break; } acc += d; } } return out; }
function handschriften(d, n, seed) {
  const r = mulberry(seed || 1000 + d), u = (a, b) => a + (b - a) * r(), out = [];
  for (let i = 0; i < n; i++) {
    const model = MODELS[d][i % MODELS[d].length];
    let ss = model().map(s => resample(s, 50 + Math.floor(r() * 30)));
    const shear = u(-0.22, 0.22), sx = u(0.75, 1.25), sy = u(0.85, 1.1), rot = rad(u(-8, 8)), ox = u(-0.1, 0.1), oy = u(-0.08, 0.08);
    ss = ss.map(s => {
      const amp = u(0.006, 0.03), f = u(2, 6), ph = u(0, 6.28);
      let pts = s.map(([x, y], k) => { const t = k / s.length; const wob = amp * Math.sin(f * 6.28 * t + ph); return [x + wob + (r() - 0.5) * 0.008, y + wob * 0.6 + (r() - 0.5) * 0.008]; });
      pts = pts.map(([x, y]) => { x = (x - 0.35) * sx + shear * (0.5 - y); y = (y - 0.5) * sy; return [x * Math.cos(rot) - y * Math.sin(rot) + 0.35 + ox, x * Math.sin(rot) + y * Math.cos(rot) + 0.5 + oy]; });
      const cut = Math.floor(pts.length * u(0, 0.06));                      // Unterlänge: Strich hört zu früh auf
      return r() < 0.5 ? pts.slice(0, pts.length - cut) : pts.slice(cut);
    });
    if (ss.length > 1 && r() < 0.5) ss.reverse();                           // andere Strichreihenfolge
    out.push({ strokes: ss, style: { model: i % MODELS[d].length } });
  }
  return out;
}
module.exports = { handschriften, MODELS };
