// Renders the build-a-box tray lids (public/posters/lid-<flavour>.webp) from the live three.js can:
// seen from above, tipped a little towards you so a sliver of the label shows. Needs the dev server.
// usage: node lids.mjs [baseURL]
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
const base = process.argv[2] || 'http://127.0.0.1:4610';
const out = new URL('../storefront/public/posters/', import.meta.url).pathname;
const tmp = mkdtempSync(tmpdir() + '/tt-lids-');
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 800, height: 800 }, deviceScaleFactor: 1 });
p.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
for (const f of ['blood-orange-yuzu', 'grapefruit-rosemary', 'lime-ginger', 'cherry-cola-bitters']) {
  await p.goto(`${base}/_poster.html?capture&f=${f}&mode=lid`);
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
  await p.waitForTimeout(300);
  const png = `${tmp}/lid-${f}.png`;
  await p.locator('#c').screenshot({ path: png, omitBackground: true });
  // crop to the can, square, 240 px
  execFileSync('python3', ['-c', `
from PIL import Image
im=Image.open('${png}').convert('RGBA'); bb=im.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox()
x0,y0,x1,y1=bb; s=max(x1-x0,y1-y0); cx,cy=(x0+x1)/2,(y0+y1)/2
im=im.crop((int(cx-s/2),int(cy-s/2),int(cx+s/2),int(cy+s/2))).resize((240,240),Image.LANCZOS); im.save('${png}')`]);
  execFileSync('cwebp', ['-q', '86', '-alpha_q', '92', '-m', '6', png, '-o', `${out}lid-${f}.webp`], { stdio: 'ignore' });
  console.log('ok', f);
}
await b.close();
