// Renders the six illustrated "social" tiles from _ugc.html to WebP.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const base = process.argv[2] || 'http://127.0.0.1:4610';
const out = new URL('../storefront/public/img/', import.meta.url).pathname;
const tmp = mkdtempSync(join(tmpdir(), 'tangent-ugc-')) + '/';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 600, height: 750 } });
for (let n = 1; n <= 6; n++) {
  await page.goto(`${base}/_ugc.html?n=${n}`);
  await page.waitForFunction(() => document.title === 'ready');
  await page.locator('#t').screenshot({ path: `${tmp}ugc-${n}.png` });
  execFileSync('cwebp', ['-q', '74', '-m', '6', `${tmp}ugc-${n}.png`, '-o', `${out}ugc-${n}.webp`], { stdio: 'ignore' });
}
await browser.close();
console.log('ugc done');
