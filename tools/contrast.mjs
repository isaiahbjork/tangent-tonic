// WCAG contrast check for every flavour token pair used for text.
import { FLAVOURS, NEUTRAL } from '../storefront/src/data/flavours.js';
const L = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
let fail = 0;
for (const f of FLAVOURS) {
  const t = f.tokens;
  const pairs = [['body on surface', t.onSurface, t.surface, 4.5], ['display on surface (large)', t.display, t.surface, 3], ['button text', t.onBtn, t.btn, 4.5], ['ink on tint', NEUTRAL.ink, t.tint, 4.5], ['cream on button (footer)', t.onBtn, t.btn, 4.5], ['focus ring on cream', t.ring, NEUTRAL.cream, 3], ['count badge', t.onSurface, t.surface, 4.5]];
  for (const [n, a, b, min] of pairs) { const r = ratio(a, b); if (r < min) fail++; console.log(`${f.short.padEnd(13)} ${n.padEnd(28)} ${r.toFixed(2)} ${r >= min ? 'ok' : 'FAIL'}`); }
}
console.log(fail ? `${fail} failing pairs` : 'all pairs pass AA');
