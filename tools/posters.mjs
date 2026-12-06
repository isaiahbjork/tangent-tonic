// Renders the poster fallbacks from the live three.js scene: transparent PNG -> WebP.
// usage: node posters.mjs [baseURL]   (dev server must be running)
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const base = process.argv[2] || 'http://127.0.0.1:4610';
const out = new URL('../storefront/public/posters/', import.meta.url).pathname;
const tmp = (await import('node:fs')).mkdtempSync((await import('node:os')).tmpdir() + '/tt-posters-') + '/';
mkdirSync(out, { recursive: true });
const flavours = ['blood-orange-yuzu', 'grapefruit-rosemary', 'lime-ginger', 'cherry-cola-bitters'];
const only = process.env.ONLY;
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 1 });
page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); });
for (const f of flavours) {
  for (const mode of ['can', 'label']) {
    if (only && only !== mode) continue;
    await page.goto(`${base}/_poster.html?capture&f=${f}&mode=${mode}`);
    await page.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
    await page.waitForTimeout(300);
    const el = mode === 'label' ? page.locator('body > canvas:last-of-type') : page.locator('#c');
    const png = `${tmp}${mode}-${f}.png`;
    await el.screenshot({ path: png, omitBackground: true });
    if (mode !== 'label') execFileSync('cwebp', ['-q', mode === 'can' ? '82' : '78', '-alpha_q', '90', '-m', '6', png, '-o', `${out}${mode}-${f}.webp`], { stdio: 'ignore' });
    console.log('ok', mode, f);
  }
}
await browser.close();
