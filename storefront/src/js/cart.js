// Preview cart (localStorage) mirroring the theme's AJAX cart drawer, with the revenue layer:
// tiered rewards (free shipping -> free glass -> 10% off), gift with purchase added and removed
// automatically, gap-filler add-ons, a post-add suggestion, a downsell when a 12+ pack is removed,
// and an honest first-order code countdown that survives reloads and expires cleanly.
import { money, lineFor, productByHandle } from '../data/catalog.js';
import { byHandle, FLAVOURS, TIERS, FIRST_ORDER } from '../data/flavours.js';
import { etaText } from './eta.js';
import { lockScroll, unlockScroll } from './scroll-lock.js';

const KEY = 'tt-cart';
let lines = [];
try { lines = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { lines = []; }
let postAdd = null; // one suggestion after an add, until dismissed
let downsell = false; // shown after a 12+ pack is removed

const $ = (s, r = document) => r.querySelector(s);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch (e) { /* ignore */ } };
const count = () => lines.reduce((n, l) => n + l.qty, 0);
const paid = () => lines.filter((l) => !l.gift).reduce((n, l) => n + l.price * l.qty, 0);
const has = (pred) => lines.some(pred);

export function announce(msg) {
  const live = $('[data-live]');
  if (!live) return;
  live.textContent = '';
  requestAnimationFrame(() => { live.textContent = msg; });
}

/* ---------- first-order code: issued once, held for 15 minutes, never restarts ---------- */
export function offer() {
  try { const o = JSON.parse(localStorage.getItem('tt-offer')); if (o?.code) return o; } catch (e) { /* ignore */ }
  return null;
}
export function claimOffer() {
  const o = offer();
  if (o) return o; // already issued: keep the original expiry
  const n = { code: FIRST_ORDER.code, exp: Date.now() + FIRST_ORDER.holdMin * 60000 };
  try { localStorage.setItem('tt-offer', JSON.stringify(n)); } catch (e) { /* ignore */ }
  render();
  return n;
}
const offerLive = () => { const o = offer(); return o && o.exp > Date.now() ? o : null; };

/* ---------- totals ---------- */
const OFF_TIER = TIERS.find((t) => t.off);
const GIFT_TIERS = TIERS.filter((t) => t.gift);
const TOP = TIERS[TIERS.length - 1].at;
function totals() {
  const sub = paid();
  const tierOff = sub >= OFF_TIER.at ? OFF_TIER.off : 0;
  const codeOff = offerLive() ? FIRST_ORDER.off : 0;
  const off = Math.max(tierOff, codeOff); // one order discount, the better one (they don't stack)
  return { sub, off, offLabel: off ? (tierOff >= codeOff ? `10% off orders over $${OFF_TIER.at}` : `First order (${FIRST_ORDER.code})`) : '', discount: +(sub * off).toFixed(2) };
}

// gifts with purchase (the glass, the mystery box): each added at its threshold, removed below it
function syncGift() {
  const sub = paid();
  let changed = null;
  for (const tier of GIFT_TIERS) {
    const g = productByHandle(tier.gift), v = g.variants[0];
    const gift = lines.find((l) => l.gift && l.handle === tier.gift);
    if (sub >= tier.at && !gift) {
      lines.push({ key: 'gift-' + tier.gift, title: g.title, detail: 'Free with orders over $' + tier.at, price: 0, compare: v.compare || v.price, qty: 1, gift: true, giftAt: tier.at, handle: g.handle });
      announce(`You unlocked ${tier.label.toLowerCase()}. It’s in your cart.`);
      changed = 'added';
      if (tier.gift === 'mystery-box') document.dispatchEvent(new CustomEvent('mysteryunlocked'));
    } else if (sub < tier.at && gift) {
      lines = lines.filter((l) => l !== gift);
      announce(`${g.title} came off: the cart is under $${tier.at}.`);
      changed = changed || 'removed';
    }
  }
  return changed;
}

// line: { key, title, detail, price, qty, flavour, plan, compare, pack, handle }
export function addToCart(line, { open = true, suggest = true } = {}) {
  const found = lines.find((l) => l.key === line.key && !l.gift);
  if (found) found.qty += line.qty || 1;
  else lines.push({ qty: 1, ...line });
  downsell = false;
  if (suggest) postAdd = suggestionAfter(line);
  const g = syncGift();
  save(); render();
  if (g !== 'added') announce(`Added ${line.title}${line.detail ? ', ' + line.detail : ''} to your cart. ${count()} items.`);
  bump();
  if (open) openCart();
}

function setQty(key, q) {
  const l = lines.find((x) => x.key === key);
  if (!l) return;
  l.qty = Math.max(0, Math.min(20, q));
  if (!l.qty) {
    lines = lines.filter((x) => x !== l);
    // a big pack came out: offer the small way in, once
    if ((l.pack || 0) >= 12 && !has((x) => x.handle === 'sampler')) { downsell = true; postAdd = null; }
  }
  const g = syncGift();
  save(); render();
  if (g !== 'removed') announce(l.qty ? `${l.title} quantity ${l.qty}. Subtotal ${money(paid())}.` : `${l.title} removed. Subtotal ${money(paid())}.${downsell ? ' Or try the 4-can sampler for $14.' : ''}`);
}

/* ---------- what to suggest ---------- */
const inCart = (h) => has((l) => (l.handle || l.flavour) === h && !l.gift);
function secondFlavour() {
  const f = FLAVOURS.find((x) => !inCart(x.handle)) || FLAVOURS[1];
  return { ...lineFor(f.handle, 6), why: `6-pack · a second flavour` };
}
function suggestionAfter(line) {
  if (line.handle === 'can-glass' || line.gift) return null;
  if (!inCart('can-glass') && paid() + line.price < GIFT_TIERS[0].at - 1) return { ...lineFor('can-glass'), why: 'Pour it properly: 16 oz, etched mark' };
  return secondFlavour();
}
function gapFillers(left) {
  const pool = [{ ...lineFor('sampler'), why: 'One of each flavour' }, { ...lineFor('can-glass'), why: '16 oz, etched mark' }, secondFlavour()].filter((x) => !inCart(x.handle));
  const fits = pool.filter((x) => x.price >= left).sort((a, b) => a.price - b.price);
  return (fits.length ? fits : pool.sort((a, b) => b.price - a.price)).slice(0, 2);
}

function bump() {
  const c = $('[data-cart-count]');
  c?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3,1.6,.5,1)' });
}

const glassSVG = '<img class="photo-thumb" src="./img/glass-thumb.webp" alt="" width="120" height="142" loading="lazy">';
const boxThumb = '<img src="./img/mystery-thumb.webp" alt="" width="120" height="120" loading="lazy">';
function swatch(l) {
  if (l.handle === 'mystery-box') return `<span class="line-swatch line-swatch--box" aria-hidden="true">${boxThumb}</span>`;
  if (l.handle === 'can-glass' || l.gift) return `<span class="line-swatch line-swatch--glass" aria-hidden="true">${glassSVG}</span>`;
  // the rendered can itself (the same small posters as the flavour pickers); packs of several flavours show all four
  const chip = (h) => `<img src="./posters/chip-${h}.webp" alt="" width="76" height="138" loading="lazy" decoding="async">`;
  if (!l.flavour || !FLAVOURS.some((f) => f.handle === l.flavour)) {
    return `<span class="line-swatch line-swatch--mix" aria-hidden="true">${FLAVOURS.map((f) => chip(f.handle)).join('')}</span>`;
  }
  const f = byHandle(l.flavour);
  return `<span class="line-swatch line-swatch--can" aria-hidden="true" style="--c:${f.base}">${chip(f.handle)}</span>`;
}
const mini = (x, why) => `<li class="mini">${swatch(x)}<p><strong>${x.title}</strong><span>${why || x.detail}</span></p><button type="button" class="btn btn-sm" data-offer-add="${x.handle}:${x.pack}">Add ${money(x.price)}<span class="sr-only">: ${x.title}</span></button></li>`;

function tierBar(sub) {
  const next = TIERS.find((t) => sub < t.at);
  $('[data-ship-text]').innerHTML = next
    ? `Add <strong>${money(next.at - sub)}</strong> for ${next.label.toLowerCase()}`
    : '<strong>All rewards unlocked:</strong> free shipping, a glass, the mystery box and 10% off';
  $('[data-ship-fill]').style.transform = `scaleX(${Math.min(1, sub / TOP)})`;
  const bar = $('.ship-bar');
  bar.querySelectorAll('i').forEach((i) => i.remove());
  TIERS.slice(0, -1).forEach((t) => { const i = document.createElement('i'); i.style.left = `${(t.at / TOP) * 100}%`; bar.appendChild(i); });
  bar.setAttribute('aria-valuenow', Math.min(TOP, sub).toFixed(2));
  bar.setAttribute('aria-valuemax', TOP);
  bar.setAttribute('aria-valuetext', next ? `${money(sub)} of ${money(next.at)} for ${next.label.toLowerCase()}` : 'All rewards unlocked');
  $('[data-tiers]').innerHTML = TIERS.map((t) => `<li class="${sub >= t.at ? 'is-on' : ''}${t.gift === 'mystery-box' ? ' is-mystery' : ''}">${t.gift === 'mystery-box' ? `<span class="tier-thumb tier-thumb--box">${boxThumb}</span>` : t.gift ? `<span class="tier-thumb">${glassSVG}</span>` : '<span class="tier-dot"></span>'}<span>${t.short}<small>$${t.at}</small></span></li>`).join('');
}

function offerRow() {
  const el = $('[data-offer]'); if (!el) return;
  const o = offer();
  if (!o) { el.hidden = true; return; }
  el.hidden = false;
  const left = o.exp - Date.now();
  if (left > 0) {
    const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
    el.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg><span>Your 10% first-order code <strong>${o.code}</strong> is held for <strong class="tnum" aria-hidden="true">${m}:${String(s).padStart(2, '0')}</strong><span class="sr-only">${m} more minutes</span>. Applied below.</span>`;
  } else {
    el.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg><span>Your first-order code has ended. Still free shipping over $${TIERS[0].at}.</span>`;
  }
}
// tick once a second while the drawer is open; announce the expiry once, never every second
let wasLive = !!offerLive();
setInterval(() => {
  const live = !!offerLive();
  if (wasLive && !live) { announce(`Your first-order code has ended. Still free shipping over $${TIERS[0].at}.`); render(); }
  wasLive = live;
  if (!$('#cart')?.hidden) offerRow();
}, 1000);

export function render() {
  const n = count();
  const { sub, discount, offLabel } = totals();
  const c = $('[data-cart-count]');
  if (c) { c.textContent = n; c.setAttribute('aria-label', `${n} ${n === 1 ? 'item' : 'items'}`); }
  const body = $('[data-cart-body]');
  if (!body) return;
  const empty = $('[data-cart-empty]'), foot = $('[data-cart-foot]');
  empty.hidden = n > 0 || downsell; foot.hidden = n === 0; body.hidden = n === 0 && !downsell;
  $('[data-ship-meter]').hidden = n === 0;
  const left = Math.max(0, TIERS[0].at - sub);
  const pa = postAdd && !inCart(postAdd.handle) ? postAdd : null;
  body.innerHTML = `
    <ul class="cart-lines">${[...lines.filter((l) => l.gift), ...lines.filter((l) => !l.gift)].map((l) => `
    <li class="cart-line${l.gift ? ' is-gift' : ''}">
      ${swatch(l)}
      <div class="line-info">
        <p class="line-title">${l.title}${l.gift ? ' <span class="badge">Free gift</span>' : ''}</p>
        <p class="line-detail">${l.detail || ''}</p>
        ${l.plan ? `<p class="line-plan"><svg class="icon" aria-hidden="true"><use href="#i-repeat"/></svg>${l.plan} · skip or cancel anytime</p>` : ''}
        ${l.gift ? `<p class="line-plan">${l.handle === 'mystery-box' ? 'Sealed. ' : ''}Stays free while your cart is over $${l.giftAt || GIFT_TIERS[0].at}.</p>` : `<div class="stepper" role="group" aria-label="Quantity for ${l.title}">
          <button type="button" data-step="-1" data-key="${l.key}"><svg class="icon" aria-hidden="true"><use href="#i-minus"/></svg><span class="sr-only">Decrease</span></button>
          <output aria-live="off">${l.qty}</output>
          <button type="button" data-step="1" data-key="${l.key}"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg><span class="sr-only">Increase</span></button>
        </div>`}
      </div>
      <div class="line-price">
        <p>${l.gift ? 'Free' : money(l.price * l.qty)}</p>
        ${l.compare ? `<p class="line-compare"><s>${money(l.compare * l.qty)}</s></p>` : ''}
        ${l.gift ? '' : `<button type="button" class="link-btn" data-remove="${l.key}">Remove<span class="sr-only"> ${l.title}</span></button>`}
      </div>
    </li>`).join('')}</ul>
    ${pa ? `<section class="post-add" aria-label="Suggested add-on"><p class="post-add-k">Goes with it</p><ul class="minis">${mini(pa, pa.why)}</ul><button type="button" class="icon-btn icon-btn-sm" data-dismiss="post"><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg><span class="sr-only">No thanks</span></button></section>` : ''}
    ${downsell ? `<p class="downsell"><span>Not ready for 12? Try the <strong>4-can sampler</strong>, one of each, for $14.</span><button type="button" class="btn btn-sm" data-offer-add="sampler:4">Add sampler<span class="sr-only">, $14</span></button><button type="button" class="icon-btn icon-btn-sm" data-dismiss="down"><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg><span class="sr-only">Dismiss</span></button></p>` : ''}
    ${left > 0 && n ? `<section class="gap" aria-label="Close the gap to free shipping"><p>Add <strong>${money(left)}</strong> more for free shipping. These fit:</p><ul class="minis">${gapFillers(left).map((x) => mini(x, x.why)).join('')}</ul></section>` : ''}`;
  $('[data-cart-subtotal]').textContent = money(sub);
  const dRow = $('[data-discount-row]');
  dRow.hidden = !discount;
  if (discount) { $('[data-discount-label]').textContent = offLabel; $('[data-discount]').textContent = '−' + money(discount); }
  $('[data-cart-shipping]').textContent = left > 0 ? 'Shipping from $5.95' : 'Free shipping';
  $('[data-cart-total]').textContent = money(sub - discount);
  $('[data-installments]').textContent = `or 4 payments of ${money((sub - discount) / 4)}, interest-free`;
  tierBar(sub);
  offerRow();
  $('[data-eta]').innerHTML = etaText();
}

let lastFocus = null;
export function openCart() {
  const cart = $('#cart'), scrim = $('.cart-scrim');
  if (!cart) return;
  lastFocus = document.activeElement;
  cart.hidden = false; scrim.hidden = false;
  requestAnimationFrame(() => { cart.classList.add('is-open'); scrim.classList.add('is-open'); });
  document.querySelectorAll('[data-cart-open]').forEach((b) => b.setAttribute('aria-expanded', 'true'));
  lockScroll();
  cart.focus({ preventScroll: true });
}
export function closeCart() {
  const cart = $('#cart'), scrim = $('.cart-scrim');
  if (!cart || cart.hidden) return;
  cart.classList.remove('is-open'); scrim.classList.remove('is-open');
  document.querySelectorAll('[data-cart-open]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  unlockScroll();
  postAdd = null; downsell = false;
  setTimeout(() => { cart.hidden = true; scrim.hidden = true; render(); }, 320);
  lastFocus?.focus?.();
}
export const cartCount = count;
export const cartPaid = paid;

export function initCart() {
  render();
  document.querySelectorAll('[data-cart-open]').forEach((b) => b.addEventListener('click', openCart));
  document.querySelectorAll('[data-cart-close]').forEach((b) => b.addEventListener('click', closeCart));
  const cart = $('#cart');
  if (!cart) return;
  cart.addEventListener('click', (e) => {
    const s = e.target.closest('[data-step]');
    if (s) { const l = lines.find((x) => x.key === s.dataset.key); setQty(s.dataset.key, l.qty + +s.dataset.step); $(`[data-key="${s.dataset.key}"][data-step="${s.dataset.step}"]`)?.focus(); }
    const r = e.target.closest('[data-remove]');
    if (r) { setQty(r.dataset.remove, 0); ($('[data-offer-add="sampler:4"]') || $('#cart [data-cart-close]'))?.focus(); }
    const a = e.target.closest('[data-offer-add]');
    if (a) {
      const [h, pack] = a.dataset.offerAdd.split(':');
      if (h === 'sampler') downsell = false;
      postAdd = null;
      addToCart(lineFor(h, +pack), { open: false, suggest: false });
      $('#cart [data-cart-close]')?.focus();
    }
    const d = e.target.closest('[data-dismiss]');
    if (d) { if (d.dataset.dismiss === 'post') postAdd = null; else downsell = false; render(); $('#cart [data-cart-close]')?.focus(); }
    if (e.target.closest('[data-checkout]')) {
      $('[data-checkout-msg]').textContent = 'Checkout runs on Shopify Checkout, guest first. Payments aren’t switched on in this build yet.';
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !cart.hidden && !document.querySelector('dialog[open]')) closeCart(); });
  cart.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...cart.querySelectorAll('button, a[href], textarea, input, summary')].filter((el) => el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === cart)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}
