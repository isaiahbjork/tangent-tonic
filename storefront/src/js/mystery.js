// "Unlock the mystery box at $80": a quiet card, once per session, never on first paint.
// It waits for real interest (40% of the page read, or 25 s on the page, never sooner than 8 s), stays out
// of the way of the cart and the exit dialog, doesn't steal focus, and says plainly how far away the box is.
// Not shown if the cart already qualifies. Esc or "Not now" closes it for the rest of the visit.
import { cartPaid } from './cart.js';
import { TIERS } from '../data/flavours.js';
import { money } from '../data/catalog.js';
import { reduced } from './palette.js';

const KEY = 'tt-mystery';
const TIER = TIERS.find((t) => t.gift === 'mystery-box');
const seen = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return true; } };
const mark = () => { try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* ignore */ } };

export function initMystery() {
  const force = /[?&]mystery\b/.test(location.search);
  if (!TIER || (!force && (seen() || /[?&]capture/.test(location.search)))) return;
  if (force) { show(); return; }
  const t0 = Date.now();
  let fired = false;
  const busy = () => !document.getElementById('cart')?.hidden || document.querySelector('dialog[open]') || document.documentElement.classList.contains('menu-open');
  const tryShow = () => {
    if (fired || Date.now() - t0 < 8000 || cartPaid() >= TIER.at) return;
    if (busy()) return;
    fired = true; cleanup(); show();
  };
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    if (h > 0 && scrollY / h > 0.4) tryShow();
  };
  const timer = setInterval(() => { if (Date.now() - t0 > 25000) tryShow(); }, 1000);
  const cleanup = () => { clearInterval(timer); removeEventListener('scroll', onScroll); };
  addEventListener('scroll', onScroll, { passive: true });
}

// It arrives as a small pill (progress ring + one line); tap it for the full card. It folds back down by
// itself, and stays out of the way of the product page's sticky Add to cart.
function show() {
  mark();
  const sub = cartPaid(), left = Math.max(0, TIER.at - sub);
  const at = money(TIER.at).replace('.00', '');
  const frac = Math.min(1, sub / TIER.at);
  const C = 2 * Math.PI * 21;
  const el = document.createElement('aside');
  el.className = 'mbox is-mini';
  el.setAttribute('aria-labelledby', 'mbox-title');
  el.innerHTML = `
    <button type="button" class="mbox-pill" aria-expanded="false" aria-controls="mbox-card">
      <span class="mbox-ring" aria-hidden="true"><img src="./img/mystery-thumb.webp" alt="" width="96" height="96"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21"/><circle class="mbox-ring-on" cx="24" cy="24" r="21" style="stroke-dasharray:${C.toFixed(1)};stroke-dashoffset:${(C * (1 - frac)).toFixed(1)}"/></svg></span>
      <span class="mbox-pill-text"><b>Spend ${at},</b> get a mystery box${sub > 0 ? ` <span>${money(left).replace('.00', '')} to go</span>` : ''}</span>
    </button>
    <div class="mbox-card" id="mbox-card" role="group" aria-label="Mystery box offer">
      <figure class="mbox-media"><img src="./img/mystery-box.webp" alt="An unreleased can labelled Test batch Nº 07" width="720" height="538"></figure>
      <div class="mbox-body">
        <p class="mbox-k">Unlocks at ${at}</p>
        <h2 id="mbox-title">A box we don’t sell.</h2>
        <p>Spend ${at} and a sealed box ships with your order: a test-batch can that isn’t out yet, and one small thing we’re into this month.</p>
        <p class="mbox-left">${sub > 0 ? `You’re <strong>${money(left)}</strong> away.` : 'Two 12-packs and a glass gets you there.'}</p>
        <div class="mbox-ctas">
          <a class="btn btn-primary" href="./shop.html">Shop to ${at}</a>
          <button type="button" class="link-btn" data-mbox-close>No thanks</button>
        </div>
      </div>
      <button type="button" class="icon-btn icon-btn-sm mbox-x" data-mbox-fold><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg><span class="sr-only">Fold away</span></button>
    </div>`;
  document.body.appendChild(el);
  const live = document.querySelector('[data-live]');
  if (live) live.textContent = `Offer: a free mystery box with orders of ${money(TIER.at)}. ${sub > 0 ? `You are ${money(left)} away.` : ''}`;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));
  // one floating thing at a time: step aside over the footer (and, on phones, while the sticky buy bar shows)
  const foot = document.querySelector('.site-footer');
  // ...and over the footer and the reviews, where it would sit on text
  const away = new Set();
  const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? away.add(e.target) : away.delete(e.target))); el.classList.toggle('is-away', away.size > 0); });
  [foot, document.querySelector('.reviews')].forEach((t) => t && io.observe(t));
  const pill = el.querySelector('.mbox-pill');
  let fold = 0;
  const setOpen = (open) => {
    el.classList.toggle('is-mini', !open);
    pill.setAttribute('aria-expanded', open);
    clearTimeout(fold);
    if (open) fold = setTimeout(() => { if (el.isConnected && !el.contains(document.activeElement)) setOpen(false); }, 12000);
  };
  const close = () => {
    el.classList.remove('is-in');
    setTimeout(() => el.remove(), reduced() ? 50 : 500);
    removeEventListener('keydown', onKey);
  };
  const onKey = (e) => { if (e.key === 'Escape' && !el.classList.contains('is-mini') && !document.querySelector('dialog[open]') && document.getElementById('cart')?.hidden !== false) { setOpen(false); pill.focus(); } };
  addEventListener('keydown', onKey);
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-mbox-close]')) { close(); return; }
    if (e.target.closest('[data-mbox-fold]')) { setOpen(false); pill.focus(); return; }
    if (e.target.closest('.mbox-pill')) setOpen(el.classList.contains('is-mini'));
  });
  document.addEventListener('mysteryunlocked', close, { once: true });
}
