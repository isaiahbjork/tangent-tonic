// Renders the reduced-motion / no-WebGL poster for the pour (public/posters/pour-<flavour>.webp):
// the real page-wide scene caught mid-pour, with the page hidden around it. Needs the dev server.
// usage: node pour-posters.mjs [baseURL]
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
const base = process.argv[2] || 'http://127.0.0.1:4610';
const out = new URL('../storefront/public/posters/', import.meta.url).pathname;
const tmp = mkdtempSync(tmpdir() + '/tt-pour-') + '/';
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
for (const f of ['blood-orange-yuzu', 'grapefruit-rosemary', 'lime-ginger', 'cherry-cola-bitters']) {
  await p.goto(`${base}/index.html?capture&f=${f}`, { waitUntil: 'networkidle' });
  await p.evaluate(() => scrollTo(0, 5)); await p.waitForTimeout(1500);
  const [top, span, hh] = await p.evaluate(() => { const e = document.querySelector('[data-story-pin]'); return [e.getBoundingClientRect().top + scrollY, e.offsetHeight - innerHeight, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h'))]; });
  for (let k = 0; k <= 0.66; k += 0.02) { await p.evaluate((y) => scrollTo(0, y), top - hh + span * k); await p.waitForTimeout(70); }
  await p.waitForTimeout(380);
  await p.addStyleTag({ content: 'html,body{background:transparent!important} body>*:not(.pour-layer){visibility:hidden!important}' });
  const png = `${tmp}pour-${f}.png`;
  await p.screenshot({ path: png, omitBackground: true });
  execFileSync('cwebp', ['-q', '78', '-alpha_q', '85', '-m', '6', png, '-o', `${out}pour-${f}.webp`], { stdio: 'ignore' });
  console.log('ok', f);
}
await b.close();
