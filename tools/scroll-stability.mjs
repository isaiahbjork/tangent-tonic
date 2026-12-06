// Focus must never move the page: scroll to Y, Tab through the header, open and close the cart (keyboard and
// mouse), and the page must still be at Y. Desktop scrolls with the wheel (Lenis on), phones with touch scrolling.
// usage: node scroll-stability.mjs <baseURL>
//
// Two things this measures on purpose:
// - It tabs through the skip link and every focusable thing in the header, and no further. One more Tab lands on
//   the first link in <main>, which is at the top of the page, and the browser is right to scroll to it.
// - While the cart is open the scroll lock pins <body> (position: fixed; top: -Y), so window.scrollY reads 0
//   although nothing moved. The page position is therefore scrollY, or the lock's offset while it is pinned.
import { chromium } from 'playwright';
const base = (process.argv[2] || 'http://localhost:4610').replace(/\/$/, '');
const ext = /localhost|127\.0\.0\.1/.test(base) ? '.html' : '';
const b = await chromium.launch();
const pos = (p) => p.evaluate(() => Math.round(document.body.style.position === 'fixed' ? -parseFloat(document.body.style.top || '0') : scrollY));
let bad = 0;
for (const [w, h, mob] of [[1440, 900, false], [390, 844, true]]) {
  for (const pg of ['index', 'product?f=lime-ginger', 'shop', 'faq']) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mob, hasTouch: mob });
    const p = await ctx.newPage();
    await p.goto(`${base}/${pg.replace(/^(\w+)/, `$1${ext}`)}`, { waitUntil: 'networkidle' });
    await p.evaluate(() => { try { sessionStorage.setItem('tt-mystery', '1'); sessionStorage.setItem('tt-mbox-seen', '1'); } catch (e) {} });
    const Y = 1800;
    if (mob) await p.evaluate((y) => scrollTo(0, y), Y);
    else { await p.mouse.move(700, 450); for (let k = 0; k < 18; k++) { await p.mouse.wheel(0, 100); await p.waitForTimeout(30); } }
    await p.waitForTimeout(1200);
    const y0 = await pos(p);
    const log = [];
    // the skip link + everything focusable and visible in the header
    const stops = await p.evaluate(() => 1 + [...document.querySelectorAll('.site-header a[href], .site-header button')].filter((el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !el.disabled; }).length);
    for (let k = 0; k < stops; k++) { await p.keyboard.press('Tab'); await p.waitForTimeout(120); log.push(await pos(p)); }
    const inHeader = await p.evaluate(() => !!document.activeElement.closest('.site-header, .skip-link'));
    // open the cart from the keyboard, close with Escape
    await p.focus('[data-cart-open]'); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
    const locked = await p.evaluate(() => document.body.style.position === 'fixed');
    log.push(await pos(p));
    await p.keyboard.press('Escape'); await p.waitForTimeout(700);
    log.push(await pos(p));
    // and with the mouse
    await p.click('[data-cart-open]'); await p.waitForTimeout(700);
    log.push(await pos(p));
    await p.click('[data-cart-close]').catch(() => p.keyboard.press('Escape')); await p.waitForTimeout(700);
    log.push(await pos(p));
    const moved = log.filter((y) => Math.abs(y - y0) > 1);
    if (moved.length || !inHeader || !locked) bad++;
    console.log(`${w} ${pg.padEnd(24)} Y=${y0} tabs=${stops}${inHeader ? '' : ' (focus left the header)'}${locked ? '' : ' (page not locked under the cart)'} ${moved.length ? 'MOVED ' + JSON.stringify(log) : 'ok'}`);
    await ctx.close();
  }
}
await b.close();
console.log(bad ? `${bad} page(s) moved` : 'page position held on every page');
