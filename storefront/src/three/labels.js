// Draws the wrap-around can label for a flavour onto a canvas.
// x = 0 and x = W are the seam (back of the can); x = W/2 faces the camera.
import { drawArt, toneMap } from '../art/botanicals.js';

const DISPLAY = '"Bricolage Grotesque", "Arial Narrow", sans-serif';
const TEXT = '"DM Sans", system-ui, sans-serif';

export async function fontsReady() {
  if (!document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load(`800 condensed 100px ${DISPLAY}`),
      document.fonts.load(`700 40px ${TEXT}`),
    ]);
  } catch (e) { /* fall back to system fonts */ }
}

function tangentMark(ctx, x, y, r, color, lw) {
  // the brand mark: a ring and one line that touches it at a single point (lower right, 30 deg)
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  const a = Math.PI / 6, d = r + lw;
  const px = x + Math.sin(a) * d, py = y + Math.cos(a) * d; // touch point
  const dx = Math.cos(a), dy = -Math.sin(a); // along the line, rising to the right
  ctx.beginPath(); ctx.moveTo(px - dx * r * 1.45, py - dy * r * 1.45); ctx.lineTo(px + dx * r * 1.35, py + dy * r * 1.35); ctx.stroke();
  ctx.restore();
}

function band(ctx, y, h, W, bg, fg, text, s) {
  ctx.fillStyle = bg; ctx.fillRect(0, y, W, h);
  ctx.fillStyle = fg; ctx.font = `700 ${h * 0.42}px ${TEXT}`; ctx.textBaseline = 'middle';
  const unit = ctx.measureText(text).width;
  for (let x = -s * 40; x < W; x += unit) ctx.fillText(text, x, y + h / 2 + 1);
}

export function drawLabel(canvas, f) {
  const W = canvas.width, H = canvas.height, s = W / 2048;
  const ctx = canvas.getContext('2d');
  if ('fontStretch' in ctx) ctx.fontStretch = 'condensed';
  const c = toneMap(f);
  const display = f.tokens.display === '#161210' ? f.deep : f.tokens.display;
  const ink = f.handle === 'cherry-cola-bitters' ? '#FFF8EC' : f.deep;

  ctx.fillStyle = f.base; ctx.fillRect(0, 0, W, H);

  // back-of-can botanical wallpaper, faint
  ctx.globalAlpha = 1;
  const [a1, a2] = f.botanicals;
  drawArt(ctx, a2, c, 1024 * s - 470 * s, 330 * s, 430 * s, -0.25);
  drawArt(ctx, a1, c, 1024 * s + 330 * s, 760 * s, 380 * s, 0.2);
  drawArt(ctx, a1, c, 250 * s, 330 * s, 300 * s, 0.6);
  drawArt(ctx, a2, c, 1700 * s, 790 * s, 250 * s, 0.4);

  // top + bottom bands
  band(ctx, 0, 78 * s, W, f.deep, f.pop, 'BITTER · BRIGHT · ACTUALLY GOOD · ', s);
  band(ctx, H - 78 * s, 78 * s, W, f.deep, f.pop, '12 FL OZ (355 mL) · SPARKLING TONIC · ', s);

  // front panel
  const cx = 1024 * s;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  tangentMark(ctx, cx - 136 * s, 166 * s, 17 * s, ink, 6 * s);
  ctx.fillStyle = ink; ctx.font = `800 condensed ${64 * s}px ${DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.fillText('tangent', cx - 96 * s, 194 * s);
  ctx.textAlign = 'center';

  const lines = f.lines;
  const size = (lines.length === 2 ? 210 : 172) * s;
  ctx.font = `800 condensed ${size}px ${DISPLAY}`;
  // a long word (ROSEMARY) would wrap round the side of the can: that line alone is set smaller, as wide as
  // ORANGE or BITTERS, so every name stays on the front panel
  const MAXW = (lines.length === 2 ? 620 : 545) * s;
  const fit = (l) => Math.min(1, MAXW / ctx.measureText(l).width);
  let y = 250 * s + size * 0.86;
  // knock-out panel behind the name so the botanicals never hurt legibility
  const maxw = Math.max(...lines.map((l) => ctx.measureText(l).width * fit(l)));
  ctx.fillStyle = f.base;
  ctx.globalAlpha = 1;
  roundRect(ctx, cx - maxw / 2 - 30 * s, 236 * s, maxw + 60 * s, size * 0.88 * lines.length + 200 * s, 26 * s); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = display;
  for (const l of lines) {
    const k = fit(l);
    if (k < 1) { ctx.font = `800 condensed ${size * k}px ${DISPLAY}`; ctx.fillText(l, cx, y - size * (1 - k) * 0.43); ctx.font = `800 condensed ${size}px ${DISPLAY}`; }
    else ctx.fillText(l, cx, y);
    y += size * 0.88;
  }

  // pill
  const pillY = y - size * 0.88 + 72 * s;
  ctx.font = `700 ${30 * s}px ${TEXT}`;
  const pill = 'SPARKLING TONIC';
  const pw = ctx.measureText(pill).width + 56 * s;
  ctx.fillStyle = f.deep; roundRect(ctx, cx - pw / 2, pillY, pw, 58 * s, 29 * s); ctx.fill();
  ctx.fillStyle = f.pop; ctx.textBaseline = 'middle'; ctx.fillText(pill, cx, pillY + 30 * s);
  ctx.fillStyle = ink; ctx.font = `600 ${27 * s}px ${TEXT}`;
  ctx.fillText('with ashwagandha + L-theanine', cx, pillY + 98 * s);

  // side panel: stats
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const sx = 1548 * s;
  const stats = [['25', 'CALORIES'], ['3g', 'SUGAR'], ['150mg', 'ASHWAGANDHA'], ['100mg', 'L-THEANINE']];
  let sy = 250 * s;
  for (const [n, l] of stats) {
    ctx.fillStyle = f.deep; roundRect(ctx, sx, sy, 250 * s, 128 * s, 18 * s); ctx.fill();
    ctx.fillStyle = f.pop; ctx.font = `800 condensed ${74 * s}px ${DISPLAY}`; ctx.fillText(n, sx + 22 * s, sy + 76 * s);
    ctx.font = `700 ${21 * s}px ${TEXT}`; ctx.fillText(l, sx + 24 * s, sy + 108 * s);
    sy += 148 * s;
  }

  // back panel: nutrition box + barcode across the seam
  const nx = 1828 * s, ny = 210 * s;
  ctx.fillStyle = '#FFF8EC'; roundRect(ctx, nx, ny, 210 * s, 400 * s, 10 * s); ctx.fill();
  ctx.fillStyle = '#161210'; ctx.font = `800 condensed ${40 * s}px ${DISPLAY}`; ctx.fillText('Nutrition Facts', nx + 14 * s, ny + 46 * s, 182 * s);
  ctx.fillRect(nx + 14 * s, ny + 60 * s, 182 * s, 10 * s);
  ctx.font = `600 ${19 * s}px ${TEXT}`;
  const rows = [['Calories', '25'], ['Total Fat', '0g'], ['Sodium', '10mg'], ['Total Carb.', '6g'], ['Total Sugars', '3g'], ['Incl. Added', '3g'], ['Protein', '0g']];
  let ry = ny + 100 * s;
  for (const [k, v] of rows) {
    ctx.textAlign = 'left'; ctx.fillText(k, nx + 14 * s, ry);
    ctx.textAlign = 'right'; ctx.fillText(v, nx + 196 * s, ry);
    ctx.fillRect(nx + 14 * s, ry + 10 * s, 182 * s, 1.5 * s);
    ry += 40 * s;
  }
  ctx.textAlign = 'left';
  ctx.font = `500 ${15 * s}px ${TEXT}`; ctx.fillStyle = ink;
  ctx.fillText('Brewed + canned in Portland, OR', 40 * s, 820 * s);
  // decorative barcode
  ctx.fillStyle = '#FFF8EC'; ctx.fillRect(40 * s, 640 * s, 200 * s, 150 * s);
  ctx.fillStyle = '#161210';
  let bx = 56 * s; const widths = [2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 4, 1, 2, 2, 1, 3, 1, 1, 2];
  for (let i = 0; i < widths.length; i++) { if (i % 2 === 0) ctx.fillRect(bx, 656 * s, widths[i] * 3 * s, 100 * s); bx += widths[i] * 3 * s + 2 * s; }
  ctx.font = `600 ${15 * s}px ${TEXT}`; ctx.fillText('0 86000 41207 3', 64 * s, 778 * s);

  return canvas;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
