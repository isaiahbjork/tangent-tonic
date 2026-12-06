// Tangent Tonic botanical line art. One source of truth for:
//  - the can label textures (drawn to <canvas> via Path2D)
//  - the page illustrations (inline SVG)
// Every drawing lives in a 200 x 200 box. Items: { d, fill?, stroke?, w?, o? }
// fill/stroke are tone names resolved per flavour: deep, pop, base, fruit, fruit2, cream, ink.

const P = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const polar = (cx, cy, r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
const circle = (cx, cy, r) => `M${P(cx - r, cy)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const ellipse = (cx, cy, rx, ry) => `M${P(cx - rx, cy)}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;

// Closed Catmull-Rom spline through points -> cubic bezier path
function smoothClosed(pts, k = 1) {
  const n = pts.length;
  let d = `M${P(...pts[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + ((p2[0] - p0[0]) / 6) * k, p1[1] + ((p2[1] - p0[1]) / 6) * k];
    const c2 = [p2[0] - ((p3[0] - p1[0]) / 6) * k, p2[1] - ((p3[1] - p1[1]) / 6) * k];
    d += `C${P(...c1)} ${P(...c2)} ${P(...p2)}`;
  }
  return d + 'Z';
}

// Seeded random so every render of a label is identical
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function leaf(x, y, len, ang, wid) {
  const [tx, ty] = polar(x, y, len, ang);
  const [m1x, m1y] = polar(x, y, len * 0.5, ang);
  const [a1x, a1y] = polar(m1x, m1y, wid, ang - Math.PI / 2);
  const [a2x, a2y] = polar(m1x, m1y, wid, ang + Math.PI / 2);
  return `M${P(x, y)}Q${P(a1x, a1y)} ${P(tx, ty)}Q${P(a2x, a2y)} ${P(x, y)}Z`;
}

export function citrusSlice() {
  const items = [
    { d: circle(100, 100, 92), fill: 'fruit', stroke: 'deep', w: 4 },
    { d: circle(100, 100, 82), fill: 'cream', stroke: 'deep', w: 2.5 },
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 + 0.07, a1 = ((i + 1) / n) * Math.PI * 2 - 0.07, am = (a0 + a1) / 2;
    const [ix, iy] = polar(100, 100, 13, am);
    const [p0x, p0y] = polar(100, 100, 75, a0);
    const [p1x, p1y] = polar(100, 100, 75, a1);
    items.push({ d: `M${P(ix, iy)}L${P(p0x, p0y)}A75 75 0 0 1 ${P(p1x, p1y)}Z`, fill: 'fruit', stroke: 'deep', w: 2.5 });
    // juice vesicles
    for (const f of [0.4, 0.62]) {
      const [vx, vy] = polar(100, 100, 75 * f + 8, am);
      const [ex, ey] = polar(100, 100, 75 * f + 22, am + 0.05);
      items.push({ d: `M${P(vx, vy)}L${P(ex, ey)}`, stroke: 'cream', w: 2.5, o: 0.75 });
    }
  }
  items.push({ d: circle(100, 100, 7), fill: 'cream', stroke: 'deep', w: 2 });
  return items;
}

export function yuzu() {
  const r = rng(7), pts = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const rad = 70 + Math.sin(a * 7) * 2.5 + (r() - 0.5) * 3;
    pts.push(polar(100, 112, rad, a));
  }
  const items = [{ d: smoothClosed(pts), fill: 'fruit2', stroke: 'deep', w: 4 }];
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 56;
    const [x, y] = polar(100, 112, d, a);
    items.push({ d: circle(x, y, 1.6 + r() * 1.4), fill: 'deep', o: 0.55 });
  }
  items.push({ d: ellipse(78, 88, 16, 9), fill: 'cream', o: 0.55 });
  items.push({ d: `M${P(100, 44)}Q${P(104, 30)} ${P(112, 22)}`, stroke: 'deep', w: 4 });
  items.push({ d: leaf(108, 26, 74, -0.35, 22), fill: 'deep', stroke: 'deep', w: 2 });
  items.push({ d: `M${P(110, 26)}L${P(176, 4)}`, stroke: 'fruit2', w: 2, o: 0.9 });
  return items;
}

export function rosemary() {
  const items = [];
  const q = (t) => {
    const x = (1 - t) ** 2 * 26 + 2 * (1 - t) * t * 70 + t * t * 172;
    const y = (1 - t) ** 2 * 186 + 2 * (1 - t) * t * 112 + t * t * 18;
    const tx = 2 * (1 - t) * (70 - 26) + 2 * t * (172 - 70);
    const ty = 2 * (1 - t) * (112 - 186) + 2 * t * (18 - 112);
    return [x, y, Math.atan2(ty, tx)];
  };
  for (let t = 0.06; t < 0.97; t += 0.042) {
    const [x, y, a] = q(t);
    const len = 30 * (1 - 0.45 * t);
    items.push({ d: leaf(x, y, len, a - 0.95, 3.6), fill: 'fruit2', stroke: 'deep', w: 1.6 });
    items.push({ d: leaf(x, y, len, a + 0.95, 3.6), fill: 'fruit2', stroke: 'deep', w: 1.6 });
  }
  items.push({ d: `M${P(26, 186)}Q${P(70, 112)} ${P(172, 18)}`, stroke: 'deep', w: 4 });
  const [tx, ty, ta] = q(0.99);
  items.push({ d: leaf(tx, ty, 16, ta, 3.4), fill: 'fruit2', stroke: 'deep', w: 1.6 });
  return items;
}

export function ginger() {
  const pts = [
    [18, 120], [30, 96], [52, 92], [60, 70], [76, 52], [92, 58], [96, 80], [112, 84], [124, 60], [144, 50],
    [158, 62], [154, 86], [176, 96], [186, 118], [172, 138], [146, 140], [120, 150], [92, 146], [66, 150], [40, 146],
  ];
  const items = [{ d: smoothClosed(pts), fill: 'fruit2', stroke: 'deep', w: 4 }];
  const rings = [[48, 104, 136], [86, 100, 142], [122, 98, 140], [156, 104, 134], [70, 64, 92], [140, 58, 86]];
  for (const [x, y0, y1] of rings) items.push({ d: `M${P(x - 4, y0)}Q${P(x + 6, (y0 + y1) / 2)} ${P(x - 2, y1)}`, stroke: 'deep', w: 2, o: 0.6 });
  items.push({ d: `M${P(74, 54)}Q${P(70, 36)} ${P(78, 22)}`, stroke: 'deep', w: 3 });
  items.push({ d: leaf(78, 24, 40, -1.2, 9), fill: 'deep' });
  items.push({ d: ellipse(64, 116, 12, 5), fill: 'cream', o: 0.45 });
  return items;
}

export function cherries() {
  return [
    { d: `M${P(64, 118)}Q${P(78, 60)} ${P(122, 28)}`, stroke: 'deep', w: 4 },
    { d: `M${P(138, 126)}Q${P(132, 70)} ${P(122, 28)}`, stroke: 'deep', w: 4 },
    { d: leaf(122, 28, 62, -0.25, 18), fill: 'fruit2', stroke: 'deep', w: 2.5 },
    { d: `M${P(124, 27)}L${P(180, 13)}`, stroke: 'deep', w: 1.8, o: 0.7 },
    { d: circle(62, 148, 38), fill: 'fruit', stroke: 'deep', w: 4 },
    { d: circle(140, 156, 36), fill: 'fruit', stroke: 'deep', w: 4 },
    { d: ellipse(48, 134, 10, 6), fill: 'cream', o: 0.6 },
    { d: ellipse(126, 142, 9, 5.5), fill: 'cream', o: 0.6 },
  ];
}

export function anise() {
  const items = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const [tx, ty] = polar(100, 100, 84, a);
    const [l1x, l1y] = polar(100, 100, 50, a - 0.32);
    const [l2x, l2y] = polar(100, 100, 50, a + 0.32);
    items.push({ d: `M${P(100, 100)}Q${P(l1x, l1y)} ${P(tx, ty)}Q${P(l2x, l2y)} ${P(100, 100)}Z`, fill: 'fruit2', stroke: 'deep', w: 3 });
    const [sx, sy] = polar(100, 100, 50, a);
    items.push({ d: ellipse(sx, sy, 5, 5), fill: 'pop', stroke: 'deep', w: 1.5 });
  }
  items.push({ d: circle(100, 100, 11), fill: 'deep' });
  return items;
}

export function teaLeaf() {
  const pts = [];
  // serrated leaf outline
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, y = 186 - t * 168, w = Math.sin(Math.PI * t) * 52 * (1 - 0.2 * t);
    pts.push([100 + w + (i % 2 ? 4 : 0), y]);
  }
  for (let i = 20; i >= 0; i--) {
    const t = i / 20, y = 186 - t * 168, w = Math.sin(Math.PI * t) * 52 * (1 - 0.2 * t);
    pts.push([100 - w - (i % 2 ? 4 : 0), y]);
  }
  const items = [{ d: 'M' + pts.map((p) => P(...p)).join('L') + 'Z', fill: 'fruit2', stroke: 'deep', w: 3 }];
  items.push({ d: `M${P(100, 196)}L${P(100, 22)}`, stroke: 'deep', w: 3 });
  for (let i = 1; i < 7; i++) {
    const y = 176 - i * 22;
    items.push({ d: `M${P(100, y)}Q${P(122, y - 8)} ${P(138, y - 26)}`, stroke: 'deep', w: 1.8 });
    items.push({ d: `M${P(100, y)}Q${P(78, y - 8)} ${P(62, y - 26)}`, stroke: 'deep', w: 1.8 });
  }
  return items;
}

export function ashwagandha() {
  const items = [];
  items.push({ d: `M${P(92, 20)}C${P(110, 70)} ${P(80, 110)} ${P(104, 190)}`, stroke: 'deep', w: 7 });
  items.push({ d: `M${P(92, 20)}C${P(110, 70)} ${P(80, 110)} ${P(104, 190)}`, stroke: 'fruit2', w: 3 });
  const roots = [[98, 70, 60, 104], [94, 96, 150, 130], [92, 124, 46, 168], [100, 150, 150, 186], [100, 46, 150, 58]];
  for (const [x0, y0, x1, y1] of roots) items.push({ d: `M${P(x0, y0)}Q${P((x0 + x1) / 2, y0 + 4)} ${P(x1, y1)}`, stroke: 'deep', w: 2.5 });
  // papery husk with berry, the plant's other recognisable part
  items.push({ d: leaf(150, 22, 44, 1.75, 20), fill: 'pop', stroke: 'deep', w: 2.5 });
  items.push({ d: circle(148, 48, 9), fill: 'fruit', stroke: 'deep', w: 2 });
  return items;
}

export function bubbles() {
  const r = rng(3), items = [];
  for (let i = 0; i < 14; i++) items.push({ d: circle(20 + r() * 160, 20 + r() * 160, 4 + r() * 16), stroke: 'deep', w: 3 });
  return items;
}

export function sugar() {
  return [
    { d: `M${P(100, 40)}L${P(156, 70)}L${P(100, 100)}L${P(44, 70)}Z`, fill: 'cream', stroke: 'deep', w: 3.5 },
    { d: `M${P(44, 70)}L${P(100, 100)}L${P(100, 164)}L${P(44, 134)}Z`, fill: 'pop', stroke: 'deep', w: 3.5 },
    { d: `M${P(156, 70)}L${P(100, 100)}L${P(100, 164)}L${P(156, 134)}Z`, fill: 'fruit2', stroke: 'deep', w: 3.5 },
  ];
}

export const ART = { slice: citrusSlice, yuzu, rosemary, ginger, cherries, anise, teaLeaf, ashwagandha, bubbles, sugar };

export function toneMap(f, neutral = { cream: '#FFF8EC', ink: '#161210' }) {
  return { deep: f.deep, pop: f.pop, base: f.base, fruit: f.tokens.fruit, fruit2: f.tokens.fruit2, cream: neutral.cream, ink: neutral.ink };
}

// Inline SVG using CSS vars so the page can recolour it live
export function toSVG(name, { label = '', cls = '' } = {}) {
  const items = ART[name]();
  const v = (t) => `var(--art-${t})`;
  const body = items
    .map((it) => `<path d="${it.d}" fill="${it.fill ? v(it.fill) : 'none'}"${it.stroke ? ` stroke="${v(it.stroke)}" stroke-width="${it.w || 2}" stroke-linecap="round" stroke-linejoin="round"` : ''}${it.o ? ` opacity="${it.o}"` : ''}/>`)
    .join('');
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="art ${cls}" viewBox="0 0 200 200" ${a11y}>${body}</svg>`;
}

export function drawArt(ctx, name, colors, x, y, size, rot = 0) {
  const items = ART[name]();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(size / 200, size / 200);
  ctx.translate(-100, -100);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const it of items) {
    const p = new Path2D(it.d);
    ctx.globalAlpha = it.o ?? 1;
    if (it.fill) { ctx.fillStyle = colors[it.fill]; ctx.fill(p); }
    if (it.stroke) { ctx.strokeStyle = colors[it.stroke]; ctx.lineWidth = it.w || 2; ctx.stroke(p); }
  }
  ctx.restore();
}
