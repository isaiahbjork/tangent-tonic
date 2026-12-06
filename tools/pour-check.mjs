// Screenshots of the pour at a few scroll points (desktop + phone). usage: node pour-check.mjs <url> <outdir> [p1,p2,...]
import { chromium } from 'playwright';
const [url, out, ps = '0.05,0.35,0.5,0.62,0.75,0.95'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const [w, h, mob] of [[1440, 900, false], [390, 844, true]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mob ? 2 : 1, isMobile: mob, hasTouch: mob });
  if (process.env.FLAVOUR) await ctx.addInitScript((f) => { try { localStorage.setItem('tt-flavour', f); } catch (e) {} }, process.env.FLAVOUR);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  p.on('console', (m) => m.type() === 'error' && console.log('console', m.text()));
  await p.goto(url + (url.includes('?') ? '&' : '?') + 'capture', { waitUntil: 'networkidle' });
  await p.evaluate(() => { try { sessionStorage.setItem('tt-mbox-seen', '1'); } catch (e) {} });
  await p.mouse.move(300, 300); await p.evaluate(() => scrollTo(0, 3)); await p.waitForTimeout(1500);
  const [top, span, hh] = await p.evaluate(() => { const e = document.querySelector('[data-story-pin]'); return [e.getBoundingClientRect().top + scrollY, e.offsetHeight - (innerHeight - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h'))), parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h'))]; });
  let cur = 3;
  for (const t of ps.split(',').map(Number)) {
    const target = top - hh + span * t;
    while (Math.abs(cur - target) > 1) { cur += Math.sign(target - cur) * Math.min(60, Math.abs(target - cur)); await p.evaluate((y) => scrollTo(0, y), cur); await p.waitForTimeout(16); }
    await p.waitForTimeout(+(process.env.WAIT || 1300));
    await p.screenshot({ path: `${out}/pour-${process.env.FLAVOUR ? process.env.FLAVOUR + '-' : ''}${w}-${t}.png` });
  }
  await ctx.close();
}
await b.close();
