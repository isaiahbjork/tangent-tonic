// Assembles theme/assets from the storefront sources, then zips theme/ -> theme.zip.
// (tangent-3d.js is built by `npm run build` in storefront via vite.theme.config.js)
import { readFileSync, writeFileSync, copyFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const sf = new URL('../storefront/', import.meta.url).pathname;
const th = new URL('../theme/', import.meta.url).pathname;
let css = readFileSync(sf + 'src/styles/main.css', 'utf8').replace(/url\('\/fonts\//g, "url('");
css += `
/* ---- theme-only additions ---- */
.price-unit { display: block; font-size: 13px; font-weight: 500; opacity: .85; }
.stepper input { width: 44px; text-align: center; border: 0; background: transparent; font: inherit; font-weight: 700; -moz-appearance: textfield; }
.stepper input::-webkit-outer-spin-button, .stepper input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.qty-input { width: 72px; min-height: 44px; border: 2px solid var(--line); border-radius: var(--r-sm); padding: 0 8px; margin-top: 8px; }
.rte p + p { margin-top: 1em; }
.pagination { margin-top: 48px; display: flex; gap: 12px; justify-content: center; }
.sold-out { font-weight: 700; color: var(--ink-2); }
.faq-group .faq-group-title { margin: 48px 0 16px; }
.faq-group .faq-group-title:first-child { margin-top: 0; }
.chip:not(.chip-dot) { text-decoration: none; }
/* revenue layer: Shopify-rendered pieces (product images, payment SVGs, payment buttons) */
.pay-icons--svg { gap: 5px; }
.pay-icons--svg li { padding: 0; border: 0; background: none; line-height: 0; }
.pay-icons--svg li + li::before { content: none; }
.pay-icons--svg svg { width: 38px; height: 24px; }
.line-swatch--glass img, .tier-thumb img { width: 100%; height: 100%; object-fit: contain; }
.fbt-art img, .fbt-art img:not(:only-child) { width: 100%; height: 100%; margin: 0; object-fit: cover; filter: none; }
.cart-body--slim { flex: none; }
.gift .gift-sub { display: block; font-size: 13px; font-weight: 600; margin: var(--s2) 0 4px; }
.express .shopify-payment-button { flex: 1 1 220px; min-width: 0; }
.express .shopify-payment-button__button { border-radius: var(--r-pill); min-height: 48px; }
.starter { display: block; }
/* ingredients page: the six blocks run edge to edge on their hairlines */
.ing-blocks-section { overflow-x: clip; }
.ing-blocks-section .prose-grid { row-gap: 0; }
`;
writeFileSync(th + 'assets/theme.css', css);
for (const f of ['bricolage-wdth.woff2', 'dm-sans-wght.woff2', 'instrument-serif-italic.woff2']) copyFileSync(sf + 'public/fonts/' + f, th + 'assets/' + f);
// photographed ingredient cut-outs (the pour, the rail, the flavour wall): assets/ing-*.webp
for (const f of readdirSync(sf + 'public/ing')) copyFileSync(sf + 'public/ing/' + f, th + 'assets/ing-' + f);
for (const f of readdirSync(sf + 'public/posters')) copyFileSync(sf + 'public/posters/' + f, th + 'assets/poster-' + f);
// Flow photography the theme falls back to before the merchant uploads images (feed, glass, mystery box)
for (const f of readdirSync(sf + 'public/img')) if (/^(feed-|glass|mystery|moment-)/.test(f)) copyFileSync(sf + 'public/img/' + f, th + 'assets/' + f);
copyFileSync(sf + 'public/favicon.svg', th + 'assets/favicon.svg');
execFileSync('rm', ['-f', '../theme.zip'], { cwd: th });
execFileSync('zip', ['-qr', '../theme.zip', 'layout', 'config', 'locales', 'templates', 'sections', 'snippets', 'assets', '-x', '.*'], { cwd: th });
console.log('theme assets + theme.zip written');
