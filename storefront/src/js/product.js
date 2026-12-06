import { lockScroll, unlockScroll } from './scroll-lock.js';
import { $, $$ } from './main.js';
import { getFlavour, setFlavour, bindFlavourSwitch, reduced } from './palette.js';
import { FLAVOURS, byHandle, SHARED_INGREDIENTS, BUNDLE_OFF, LOW_STOCK } from '../data/flavours.js';
import { productByHandle, money, subPrice, lineFor } from '../data/catalog.js';
import { addToCart } from './cart.js';
import { etaText } from './eta.js';
import { fizz } from './fizz.js';
import { notes, reviewsFor, ingredientItems } from './components.js';
import { groupSprites, ingURL } from '../data/sprites.js';

const q = new URLSearchParams(location.search).get('f');
const isVariety = q === 'variety';
let product = isVariety ? productByHandle('variety') : productByHandle(getFlavour().handle);
let variant = product.variants.find((v) => v.pack === 12) || product.variants[0];
let qty = 1;
const form = $('[data-buy]');
const planVal = () => form.querySelector('input[name=plan]:checked').value;

// the size drawing is far down the page: its can picture is only requested once the drawing is near the screen
const scaleCan = $('[data-scale-can]');
let scaleNear = false;
const setScaleCan = () => { if (scaleNear) scaleCan.setAttribute('href', `./posters/can-${(isVariety ? FLAVOURS[0] : getFlavour()).handle}-480.webp`); };
if (scaleCan) new IntersectionObserver(([en], io) => { if (en.isIntersecting) { scaleNear = true; setScaleCan(); io.disconnect(); } }, { rootMargin: '800px' }).observe(scaleCan.closest('figure'));

function unitPrice() { return planVal() === 'sub' ? subPrice(variant.price) : variant.price; }

function renderPacks() {
  $('[data-packs]').innerHTML = product.variants.map((v) => `
    <label class="pack"><input type="radio" name="pack" value="${v.pack}" ${v === variant ? 'checked' : ''}>
      <span><strong>${v.title}</strong><span>${money(v.price)}</span><small>${money(v.perCan)} a can${v.pack === 24 ? ' · best value' : ''}</small></span></label>`).join('');
}

function renderPrices() {
  const once = variant.price, sub = subPrice(variant.price);
  $('[data-once-price]').textContent = money(once);
  $('[data-sub-price]').innerHTML = `<s>${money(once)}</s> ${money(sub)} <small>(${money(sub / variant.pack)} a can)</small>`;
  const total = money(unitPrice() * qty);
  $('[data-pdp-price]').innerHTML = planVal() === 'sub'
    ? `${money(subPrice(variant.price))} <s>${money(variant.price)}</s> <span>${variant.title} · ${money(subPrice(variant.price) / variant.pack)} a can on subscription</span>`
    : `${money(variant.price)} <span>${variant.title} · ${money(variant.perCan)} a can</span>`;
  $('[data-atc-price]').textContent = total;
  $('[data-sticky-price]').textContent = total;
  $('[data-qty-out]').textContent = qty;
  $('[data-sticky-meta]').textContent = `${variant.title} · ${planVal() === 'sub' ? 'subscribe & save' : 'one-time'}`;
  $('[data-eta-pdp]').innerHTML = etaText();
  $('[data-pdp-installments]').textContent = `or 4 interest-free payments of ${money((unitPrice() * qty) / 4)} with Shop Pay`;
  // real scarcity only: a line appears when this variant's stock is genuinely low
  const st = $('[data-stock]');
  st.hidden = !(variant.stock <= LOW_STOCK);
  if (!st.hidden) st.textContent = `Only ${variant.stock} left of the ${variant.title} in this batch.`;
  // tier upsell: from a 6-pack, show what 12 on subscription costs a can
  const nu = $('[data-nudge]'), twelve = product.variants.find((v) => v.pack === 12);
  nu.hidden = !(variant.pack < 12 && twelve);
  if (!nu.hidden) nu.innerHTML = `Make it a 12-pack on subscription: <strong>${money(subPrice(twelve.price) / 12)} a can</strong>, 15% off. <button type="button" class="link-btn" data-upgrade>Switch to 12</button>`;
}

function renderProduct() {
  const f = isVariety ? null : getFlavour();
  const title = isVariety ? 'Variety pack' : f.name;
  document.title = `${title} sparkling tonic | Tangent Tonic`;
  $('[data-title]').textContent = title;
  $('[data-crumb]').textContent = title;
  $('[data-sticky-title]').textContent = title;
  $('[data-rating]').textContent = `${product.rating} · ${product.reviews.toLocaleString()} reviews`;
  $('[data-rev-title]').textContent = `${product.rating} out of 5, from ${product.reviews.toLocaleString()} reviews`;
  $('[data-notes]').textContent = isVariety ? product.description : f.notes + ' ' + 'Bitter first, bright after, never syrupy.';
  if (f) $('[data-flavour-name]').textContent = f.name;
  const items = isVariety ? [{ name: 'Each flavour’s citrus + botanical' }, ...SHARED_INGREDIENTS] : ingredientItems(f);
  $('[data-ing-text]').textContent = 'Carbonated water, ' + items.map((x) => x.name.toLowerCase()).filter((n) => n !== 'sparkling water').join(', ') + ', citric acid. Vegan. Non-GMO ingredients. No caffeine.';
  const tb = $('[data-tag-badge]'), tags = product.tags || [];
  tb.hidden = !(tags.includes('bestseller') || tags.includes('back-in-stock'));
  tb.textContent = tags.includes('bestseller') ? 'Bestseller' : tags.includes('back-in-stock') ? 'Back in stock' : '';
  const poster = $('[data-poster]');
  if (f && !poster.src.includes(f.handle)) { poster.srcset = `./posters/can-${f.handle}-480.webp 480w, ./posters/can-${f.handle}-640.webp 640w, ./posters/can-${f.handle}.webp 900w`; poster.src = `./posters/can-${f.handle}-640.webp`; }
  if (f) poster.alt = `A can of Tangent Tonic ${f.name}`;
  if (scaleCan) setScaleCan();
}

function meters() {
  const m = isVariety ? [['Bitterness', 3], ['Sweetness', 1.5], ['Fizz', 4]] : { 'blood-orange-yuzu': [['Bitterness', 3], ['Sweetness', 2], ['Fizz', 4]], 'grapefruit-rosemary': [['Bitterness', 4], ['Sweetness', 1], ['Fizz', 4]], 'lime-ginger': [['Bitterness', 2.5], ['Sweetness', 1.5], ['Fizz', 5]], 'cherry-cola-bitters': [['Bitterness', 4], ['Sweetness', 2.5], ['Fizz', 3]] }[getFlavour().handle];
  $('[data-meters]').innerHTML = `<p class="meters-label">What buyers say it tastes like</p>` + m.map(([k, v]) => `<div class="meter"><span>${k}</span><span class="meter-bar" role="img" aria-label="${k}: ${v} out of 5"><i style="width:${v * 20}%"></i></span><span class="meter-end">${v < 2 ? 'Low' : v < 3.5 ? 'Medium' : 'High'}</span></div>`).join('');
}

const glassArt = '<img class="photo-thumb" src="./img/glass-thumb.webp" alt="" width="120" height="142" loading="lazy">';
const canArt = (h) => `<img src="./posters/can-${h}.webp" alt="" width="90" height="108" loading="lazy">`;
// frequently bought together: this 12-pack + a pairing 6-pack + the glass, 10% off when all three go in
function fbt() {
  const self = isVariety ? productByHandle('blood-orange-yuzu') : product;
  const pairH = isVariety ? 'grapefruit-rosemary' : { 'blood-orange-yuzu': 'grapefruit-rosemary', 'grapefruit-rosemary': 'lime-ginger', 'lime-ginger': 'cherry-cola-bitters', 'cherry-cola-bitters': 'blood-orange-yuzu' }[self.handle];
  const items = [
    { ...lineFor(isVariety ? 'variety' : self.handle, 12), art: isVariety ? FLAVOURS.map((f) => canArt(f.handle)).join('') : canArt(self.handle), note: 'This item' },
    { ...lineFor(pairH, 6), art: canArt(pairH), note: 'Pairs well' },
    { ...lineFor('can-glass'), art: glassArt, note: '16 oz, etched' },
  ];
  const old = $('[data-fbt]'), box = old.cloneNode(false); old.replaceWith(box); // fresh listeners per flavour
  const draw = () => {
    const on = $$('input', box).length ? $$('input', box).map((i) => i.checked) : items.map(() => true);
    const full = items.reduce((n, x, i) => n + (on[i] ? x.price : 0), 0);
    const all = on.every(Boolean);
    const price = all ? full * (1 - BUNDLE_OFF) : full;
    box.innerHTML = `<ol class="fbt-items">${items.map((x, i) => `<li><label class="fbt-item${on[i] ? ' is-on' : ''}"><input type="checkbox" ${on[i] ? 'checked' : ''} ${i === 0 ? 'disabled' : ''} data-i="${i}"><span class="fbt-art${x.handle === 'can-glass' ? ' is-glass' : ''}" aria-hidden="true">${x.art}</span><span class="fbt-text"><strong>${x.title}</strong><span>${x.detail} · ${x.note}</span><span class="fbt-price">${money(x.price)}</span></span></label></li>`).join('')}</ol>
      <div class="fbt-total"><p>${all ? `All three <strong>${money(price)}</strong> <s>${money(full)}</s><br><span>You save ${money(full - price)} (10%)</span>` : `Selected <strong>${money(price)}</strong><br><span>Add all three to save 10%</span>`}</p><button type="button" class="btn btn-primary" data-fbt-add>${all ? 'Add all three' : 'Add selected'}</button></div>`;
  };
  draw();
  box.addEventListener('change', (e) => { const i = +e.target.dataset.i; draw(); $(`[data-i="${i}"]`, box)?.focus(); });
  box.addEventListener('click', (e) => {
    if (!e.target.closest('[data-fbt-add]')) return;
    const on = $$('input', box).map((i) => i.checked), all = on.every(Boolean);
    items.forEach((x, i) => {
      if (!on[i]) return;
      const { art, note, ...line } = x;
      const price = all ? +(x.price * (1 - BUNDLE_OFF)).toFixed(2) : x.price;
      addToCart({ ...line, key: line.key + (all ? '-set' : ''), price, compare: all ? x.price : null, detail: x.detail + (all ? ' · set price' : '') }, { open: i === items.length - 1 || !on.slice(i + 1).some(Boolean), suggest: false });
    });
  });
}

// recently viewed (this device only)
function recent() {
  const me = isVariety ? 'variety' : product.handle;
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem('tt-viewed')) || []; } catch (e) { /* ignore */ }
  const show = seen.filter((h) => h !== me && productByHandle(h)).slice(0, 4);
  if (show.length) {
    $('[data-recent]').hidden = false;
    $('[data-recent-list]').innerHTML = show.map((h) => { const p = productByHandle(h), f = byHandle(h), v = p.variants.find((x) => x.pack === 12) || p.variants[0]; return `<li><a class="recent-card" href="./product.html?f=${h}"><span class="recent-art" style="--c:${f ? f.base : 'var(--tint)'}">${f ? canArt(h) : FLAVOURS.map((x) => canArt(x.handle)).join('')}</span><span><strong>${p.title}</strong><span>${money(v.price)} · ${v.title}</span></span></a></li>`; }).join('');
  }
  try { localStorage.setItem('tt-viewed', JSON.stringify([me, ...seen.filter((h) => h !== me)].slice(0, 8))); } catch (e) { /* ignore */ }
}

// how it drinks: the flavour's three words, the sip in order, how to serve it, and its ingredients photographed
const pic = (n, cls) => `<img class="taste-pic taste-pic--${cls}" src="${ingURL(n)}" alt="" loading="lazy" decoding="async">`;
function taste(f) {
  const set = (labels, lines) => { $('[data-sips]').innerHTML = lines.map((t, i) => `<li><span class="sip-k">${labels[i]}</span><p>${t}</p></li>`).join(''); };
  const art = $('[data-taste-art]');
  if (isVariety) {
    $('[data-taste-eyebrow]').textContent = 'Where to start';
    $('[data-taste-title]').innerHTML = 'Four flavours, <em>one rule.</em>';
    set(['Easiest', 'Most bitter', 'After dinner'], ['Lime Ginger. Zesty and warm, the one everybody likes first.', 'Grapefruit Rosemary. Pith, sprig and a long dry finish.', 'Cherry Cola Bitters. Dark, spiced, good over one big ice cube.']);
    $('[data-serve]').textContent = 'Three of each. Chill the lot and work out your own order.';
    art.innerHTML = pic('bo-half', 'a') + pic('lime-wheel', 'b') + pic('cherries3', 'c') + pic('gf-wheel', 'd');
    return;
  }
  const [a, b, c] = f.taste;
  $('[data-taste-title]').innerHTML = `${a}, ${b.toLowerCase()}, <em>${c.toLowerCase()}.</em>`;
  set(['First sip', 'Then', 'Finish'], f.sips);
  $('[data-serve]').textContent = f.serve;
  const [c1, c2] = groupSprites(f, 'citrus'), [h1] = groupSprites(f, 'herb');
  art.innerHTML = pic(c1, 'a') + pic(c2, 'b') + pic(h1, 'c');
  art.dataset.flavour = f.handle;
}
taste(getFlavour());
document.addEventListener('flavourchange', ({ detail: { flavour } }) => taste(flavour));

// photographs under the 3D can: the packshot and the can out in the world
const LIFE = { 'blood-orange-yuzu': ['feed-desk', 'At the desk, 4 pm'], 'grapefruit-rosemary': ['feed-pour', 'Over ice, with rosemary'], 'lime-ginger': ['feed-ferry', 'On the Bainbridge ferry'], 'cherry-cola-bitters': ['feed-bar', 'Friday, 9 pm'] };
function photos(f) {
  const el = $('[data-pdp-photos]'); if (!el) return;
  const pics = isVariety
    ? [['feed-picnic', 'All four, packed for the park', 'All four flavours in a canvas tote on a picnic blanket'], ['feed-rooftop', 'Two flavours, one rooftop', 'Two hands knocking a Lime Ginger and a Blood Orange Yuzu can together on a rooftop']]
    : [[`pack-${f.handle}`, f.name, `A can of ${f.name} on a coloured paper backdrop with its fruit`], [LIFE[f.handle][0], LIFE[f.handle][1], `A can of ${f.name} out in the world: ${LIFE[f.handle][1].toLowerCase()}`]];
  el.innerHTML = pics.map(([img, cap, alt]) => `<figure><button type="button" class="photo-zoom" data-zoom="./img/${img}.webp" data-zoom-alt="${alt}"><span class="sr-only">Open larger: ${cap}</span></button><img src="./img/${img}${img.startsWith('pack-') ? '-sm' : '-400'}.webp" srcset="./img/${img}${img.startsWith('pack-') ? '-sm' : '-400'}.webp 400w, ./img/${img}.webp 800w" sizes="(max-width: 900px) 76vw, 400px" width="400" height="${img.startsWith('pack-') ? 497 : 400}" alt="${alt}" loading="lazy" decoding="async"><figcaption>${cap}</figcaption></figure>`).join('');
  // on phones this row is a snap strip: start it on the first photograph (the browser would otherwise stay
  // snapped to the size drawing, the only panel that was there before the photographs went in)
  el.parentElement.scrollLeft = 0;
}
photos(getFlavour());
document.addEventListener('flavourchange', ({ detail: { flavour } }) => photos(flavour));

// the photographs open large in a dialog (the page holds still behind it, same lock as the cart)
const zoomDlg = document.createElement('dialog');
zoomDlg.className = 'zoom';
zoomDlg.setAttribute('aria-label', 'Photo');
zoomDlg.innerHTML = '<button type="button" class="zoom-close" aria-label="Close"><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button>';
document.body.append(zoomDlg);
// the image is made on first open, so there is never an <img> without a src in the page
let zoomImg = null;
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-zoom]');
  if (!b) return;
  if (!zoomImg) { zoomImg = document.createElement('img'); zoomImg.width = 800; zoomDlg.prepend(zoomImg); }
  zoomImg.src = b.dataset.zoom; zoomImg.alt = b.dataset.zoomAlt || '';
  zoomImg.height = b.dataset.zoom.includes('pack-') ? 993 : 800;
  lockScroll(); zoomDlg.showModal();
});
zoomDlg.addEventListener('click', (e) => { if (e.target === zoomDlg || e.target.closest('.zoom-close')) zoomDlg.close(); });
zoomDlg.addEventListener('close', () => unlockScroll());

// flavour switch: recolour page, roll the can, keep pack/plan choices
if (isVariety) {
  $('[data-flavour-field]').hidden = true;
  const stack = $('[data-variety]');
  // the four cans stand in a row on a level line, in front of the disc (the same line-up as the shop page)
  stack.hidden = false;
  stack.className = 'line-up line-up--stage';
  stack.innerHTML = '<div class="line-up-disc"></div><div class="line-up-line"></div>' + FLAVOURS.map((f, i) => `<img src="./posters/can-${f.handle}-640.webp" alt="" width="640" height="768" style="--i:${i}">`).join('');
  $$('.hero-disc, .hero-line, .hero-can', $('[data-pdp-stage]')).forEach((el) => { el.hidden = true; });
  $('[data-poster]').hidden = true;
  $('[data-hint]').hidden = true;
  $('[data-pdp-canvas]').hidden = true;
} else {
  bindFlavourSwitch($('[data-flavour-switch]'), (h, btn) => {
    setFlavour(h, { source: btn });
    fizz(btn, 10);
    history.replaceState(null, '', `?f=${h}`);
  });
  document.addEventListener('flavourchange', ({ detail: { flavour, dir } }) => {
    const pack = variant.pack;
    product = productByHandle(flavour.handle);
    variant = product.variants.find((v) => v.pack === pack);
    renderProduct(); renderPacks(); renderPrices(); meters(); fbt();
    can?.setFlavour(flavour, dir);
  });
  // 3D on idle (desktop) or first touch; poster stays for reduced motion
  let can = null, loading = false;
  const load = () => {
    if (loading || reduced()) return; loading = true;
    import('../three/hero.js').then(({ mountHeroCan }) => mountHeroCan($('[data-pdp-canvas]'), getFlavour(), { drag: true, z: 11.5, onReady: () => requestAnimationFrame(() => $('[data-pdp-stage]').classList.add('is-3d')) })).then((api) => { can = api; });
  };
  if (reduced()) $('[data-hint]').hidden = true;
  else ['pointermove', 'pointerdown', 'touchstart', 'scroll', 'wheel', 'keydown'].forEach((ev) => addEventListener(ev, load, { once: true, passive: true }));
}

form.addEventListener('change', (e) => {
  if (e.target.name === 'pack') variant = product.variants.find((v) => v.pack === +e.target.value);
  renderPrices();
});
form.addEventListener('click', (e) => {
  const b = e.target.closest('[data-qty]');
  if (b) { qty = Math.max(1, Math.min(10, qty + +b.dataset.qty)); renderPrices(); }
});
function add() {
  const sub = planVal() === 'sub';
  const freq = $('[data-freq]').selectedOptions[0].textContent;
  addToCart({
    key: `${product.handle}-${variant.pack}${sub ? '-sub' + $('[data-freq]').value : ''}`,
    title: product.title, detail: variant.title, price: unitPrice(), compare: sub ? variant.price : null, qty,
    flavour: isVariety ? 'variety' : product.handle, plan: sub ? freq : null, handle: product.handle, pack: variant.pack,
  });
}
form.addEventListener('submit', (e) => { e.preventDefault(); add(); });
$('[data-sticky-btn]').addEventListener('click', add);

// sticky add-to-cart once the main button scrolls away
const sticky = $('[data-sticky-atc]');
// the sticky bar steps aside at the footer so it never sits on the legal text
let atFoot = false;
new IntersectionObserver(([e]) => { atFoot = e.isIntersecting; sticky.classList.toggle('is-foot', atFoot); }).observe($('.site-footer'));
new IntersectionObserver(([en]) => {
  const show = !en.isIntersecting && en.boundingClientRect.top < 0;
  sticky.classList.toggle('is-on', show);
  sticky.setAttribute('aria-hidden', !show);
  $('[data-sticky-btn]').tabIndex = show ? 0 : -1;
}).observe($('[data-atc]'));

renderProduct(); renderPacks(); renderPrices(); meters(); fbt(); recent();
form.addEventListener('click', (e) => {
  if (!e.target.closest('[data-upgrade]')) return;
  variant = product.variants.find((v) => v.pack === 12);
  form.querySelector('input[name=plan][value=sub]').checked = true;
  renderPacks(); renderPrices();
  form.querySelector('input[name=pack]:checked')?.focus();
});
$('[data-sampler]').addEventListener('click', () => addToCart(lineFor('sampler'), { suggest: false }));
$('[data-express]').addEventListener('click', () => { $('[data-express-msg]').textContent = 'On the Shopify store this is the dynamic checkout button (Shop Pay, Apple Pay, Google Pay). Payments aren’t switched on in this build yet.'; });
notes($('[data-notes-list]'), reviewsFor(isVariety ? 'variety' : getFlavour().handle));
$$('[data-notes-list] [data-reveal]').forEach((n) => n.classList.add('is-in'));
document.addEventListener('flavourchange', ({ detail: { flavour } }) => { const el = $('[data-notes-list]'); notes(el, reviewsFor(flavour.handle)); el.querySelectorAll('[data-reveal]').forEach((n) => n.classList.add('is-in')); });
$$('[data-notes-list] [data-reveal]').forEach((n) => n.classList.add('is-in'));
setInterval(() => { $('[data-eta-pdp]').innerHTML = etaText(); }, 60000);
