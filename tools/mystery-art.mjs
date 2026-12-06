// The mystery box offer art: the unreleased "Test batch Nº 07" can rendered from the three.js scene,
// set on a dark ground with a warm rim of light (public/img/mystery-box.webp, mystery-thumb.webp).
// usage: node mystery-art.mjs [baseURL]   (dev server must be running)
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
const base = process.argv[2] || 'http://127.0.0.1:4610';
const img = new URL('../storefront/public/img/', import.meta.url).pathname;
const tmp = mkdtempSync(tmpdir() + '/tt-mystery-');
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1200, height: 1200 } });
await p.goto(`${base}/_poster.html?capture&f=mystery&mode=can&ry=-0.35`);
await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
await p.waitForTimeout(300);
await p.locator('#c').screenshot({ path: `${tmp}/can.png`, omitBackground: true });
await b.close();
execFileSync('python3', ['-c', `
from PIL import Image, ImageDraw, ImageFilter
can = Image.open('${tmp}/can.png').convert('RGBA')
bb = can.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); can = can.crop(bb)
W, H = 720, 538
bg = Image.new('RGB', (W, H), '#161210')
glow = Image.new('L', (W, H), 0); ImageDraw.Draw(glow).ellipse((W*0.5-260, H*0.62-200, W*0.5+260, H*0.62+200), fill=150)
glow = glow.filter(ImageFilter.GaussianBlur(90))
bg = Image.composite(Image.new('RGB', (W, H), '#7A3A22'), bg, glow)
s = (H * 0.86) / can.height; can = can.resize((int(can.width * s), int(can.height * s)), Image.LANCZOS)
sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).ellipse((W/2-can.width*0.42, H*0.93-14, W/2+can.width*0.42, H*0.93+14), fill=170)
bg = Image.composite(Image.new('RGB', (W, H), '#000000'), bg, sh.filter(ImageFilter.GaussianBlur(10)))
bg.paste(can, (int(W/2 - can.width/2), int(H*0.94 - can.height)), can)
bg.save('${img}mystery-box.webp', 'WEBP', quality=84)
t = bg.crop((int(W/2 - 200), int(H*0.94 - can.height - 10), int(W/2 + 200), int(H*0.94 - can.height + 390))).resize((160, 160), Image.LANCZOS)
t.save('${img}mystery-thumb.webp', 'WEBP', quality=84)
`]);
console.log('ok');
