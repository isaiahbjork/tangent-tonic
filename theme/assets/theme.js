// Tangent theme runtime (vanilla ES module, no build step).
// Flavour palette, 3D can (lazy: assets/tangent-3d.js), AJAX cart drawer (Section Rendering API),
// product form, flavour wall quick add, build-a-box tray, store filter, delivery estimate, footer wordmark.
// Revenue layer: rewards bar gift line, post-add, downsell, honest code hold, FBT, recommendations,
// real low-stock line, bigger-pack nudge, recently viewed, desktop exit offer.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const T = window.Tangent || {};
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = () => matchMedia('(pointer: fine)').matches;
const root = document.documentElement;

/* ---------------- money ---------------- */
function money(cents) {
  const fmt = T.moneyFormat || '${{amount}}';
  const v = (cents / 100).toFixed(2);
  return fmt.replace(/\{\{\s*amount\s*\}\}/, v.replace(/\B(?=(\d{3})+(?!\d))/g, ',')).replace(/\{\{\s*amount_no_decimals\s*\}\}/, Math.round(cents / 100));
}

/* ---------------- live region ---------------- */
function announce(msg) { const l = $('[data-live]'); if (!l) return; l.textContent = ''; requestAnimationFrame(() => { l.textContent = msg; }); }

/* ---------------- flavour palette ---------------- */
let FLAVOURS = [];
try { FLAVOURS = JSON.parse($('#tt-flavours').textContent); } catch (e) { /* no flavours configured */ }
const byHandle = (h) => FLAVOURS.find((f) => f.handle === h);
let current = byHandle(root.dataset.flavour) || FLAVOURS[0];
const varsFor = (f) => ({ surface: f.tokens.surface, 'on-surface': f.tokens.onSurface, display: f.tokens.display, tint: f.tokens.tint, btn: f.tokens.btn, 'on-btn': f.tokens.onBtn, ring: f.tokens.ring, 'art-deep': f.deep, 'art-pop': f.pop, 'art-base': f.base, 'art-fruit': f.tokens.fruit, 'art-fruit2': f.tokens.fruit2 });
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => '#' + c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');

function setFlavour(handle, { animate = true } = {}) {
  const f = byHandle(handle);
  if (!f) return;
  const prev = current;
  current = f;
  try { localStorage.setItem('tt-flavour', f.handle); } catch (e) { /* ignore */ }
  root.dataset.flavour = f.handle;
  const to = varsFor(f);
  if (!animate || reduced() || !prev) { Object.entries(to).forEach(([k, v]) => root.style.setProperty('--' + k, v)); }
  else {
    const from = varsFor(prev), t0 = performance.now(), D = 700;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / D), e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
      for (const k in to) { const a = hex(from[k] || to[k]), b = hex(to[k]); root.style.setProperty('--' + k, toHex(a.map((x, i) => x + (b[i] - x) * e))); }
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const dir = Math.sign(FLAVOURS.indexOf(f) - FLAVOURS.indexOf(prev)) || 1;
  document.dispatchEvent(new CustomEvent('flavourchange', { detail: { flavour: f, dir } }));
}

function fizz(from) {
  if (reduced() || !from) return;
  const r = from.getBoundingClientRect();
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'fizz'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', 240); svg.setAttribute('height', 240);
  svg.style.left = `${r.left + r.width / 2 - 120}px`; svg.style.top = `${r.top + r.height / 2 - 120}px`;
  for (let i = 0; i < 14; i++) {
    const c = document.createElementNS(svg.namespaceURI, 'circle');
    c.setAttribute('cx', 120); c.setAttribute('cy', 120); c.setAttribute('r', 2 + Math.random() * 7);
    c.setAttribute('fill', i % 3 ? 'none' : 'var(--art-pop)'); c.setAttribute('stroke', 'var(--display)'); c.setAttribute('stroke-width', 2);
    svg.appendChild(c);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, d = 50 + Math.random() * 70;
    c.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) scale(1)`, opacity: 0 }], { duration: 700 + Math.random() * 400, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
  }
  document.body.appendChild(svg);
  setTimeout(() => svg.remove(), 1200);
}

$$('[data-flavour-switch]').forEach((group) => {
  const btns = $$('[data-flavour]', group);
  const sync = (h) => btns.forEach((b) => { const on = b.dataset.flavour === h; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  btns.forEach((b, i) => {
    b.addEventListener('click', () => {
      setFlavour(b.dataset.flavour); fizz(b);
      if (group.hasAttribute('data-navigate') && b.dataset.url) setTimeout(() => { location.href = b.dataset.url; }, reduced() ? 0 : 650);
    });
    b.addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!k) return; e.preventDefault();
      const n = btns[(i + k + btns.length) % btns.length]; n.focus(); n.click();
    });
  });
  document.addEventListener('flavourchange', (e) => sync(e.detail.flavour.handle));
});

/* ---------------- 3D can (hero + product) ---------------- */
const posterUrl = (kind, h) => `${T.postersBase}poster-${kind}-${h}.webp`;
function mount3D(canvas, stage, opts) {
  if (reduced() || !canvas || !current) return () => null;
  let api = null, loading = false;
  const load = () => {
    if (loading) return; loading = true;
    import(T.threeUrl).then((m) => m.mountHeroCan(canvas, current, { ...opts, flavours: FLAVOURS, onReady: () => requestAnimationFrame(() => stage.classList.add('is-3d')) })).then((a) => { api = a; });
  };
  // poster first; WebGL boots on the first sign of a person (mouse, touch, scroll, key)
  ['pointermove', 'pointerdown', 'touchstart', 'scroll', 'wheel', 'keydown'].forEach((ev) => addEventListener(ev, load, { once: true, passive: true }));
  document.addEventListener('flavourchange', ({ detail: { flavour, dir } }) => {
    if (api) api.setFlavour(flavour, dir);
    else { const p = $('[data-poster]', stage); if (p) p.src = posterUrl('can', flavour.handle); load(); }
  });
  return () => api;
}
const hero = $('[data-hero]');
const heroApi = hero ? mount3D($('[data-hero-canvas]', hero), hero, {}) : () => null;
const pdpStage = $('[data-pdp-stage]');
if (pdpStage) mount3D($('[data-pdp-canvas]', pdpStage), pdpStage, { drag: true, z: 11.5 });

/* ---------------- ingredients: the page-wide pour ---------------- */
// On the first scroll a fixed WebGL layer takes the hero can over: it is tossed into this section, lands on
// the ledge, cracks open and pours each ingredient across the page into the big can that waits there.
// Reduced motion / no WebGL: the still poster and the full list stay.
const pin = $('[data-story-pin]');
// rail photos for the two flavour-specific rows (citrus, botanical); the other four are fixed in the section
const ROW_PICS = { 'blood-orange-yuzu': ['bo-half', 'gentian'], 'grapefruit-rosemary': ['gf-half', 'rosemary'], 'lime-ginger': ['lime-wheel', 'ginger'], 'cherry-cola-bitters': ['cherries3', 'anise'] };
const ingUrl = (n) => `${T.ingBase}ing-${n}.webp`;
if (pin) {
  const sec = pin.closest('[data-story]'), list = $('[data-ing-list]', sec), layer = $('[data-pour]');
  const items = $$('.ing', list);
  const railPics = (f) => (ROW_PICS[f?.handle] || []).forEach((n, i) => { const img = items[i] && $('.ing-pic img', items[i]); if (img) img.src = ingUrl(n); });
  railPics(current);
  if (!reduced() && layer && current) {
    let api = null, ui = null, started = false;
    const heroCan = $('[data-hero-can]');
    const tilt = (parseFloat(getComputedStyle(root).getPropertyValue('--tilt')) || 0) * Math.PI / 180;
    const load = () => {
      if (started) return; started = true;
      import(T.threeUrl).then((m) => {
        ui = m.storyUI(sec);
        return m.mountPour(layer, current, {
          hero: heroCan, heroTilt: tilt, heroApi, lander: $('[data-lander]', sec), catcher: $('[data-catcher]', sec), pin,
          onCatch: ui.setBeat, onProgress: ui.progress, onLand: (on) => sec.classList.toggle('is-landed', on),
        });
      }).then((a) => { api = a; sec.classList.add('is-live'); ui.reset(); })
        .catch(() => { /* no WebGL: the poster and the full list stay */ });
    };
    addEventListener('scroll', load, { once: true, passive: true });
    document.addEventListener('flavourchange', (e) => { ui?.reset(); api?.setFlavour(e.detail.flavour); });
  }
  document.addEventListener('flavourchange', (e) => { railPics(e.detail.flavour); const p = $('[data-story-poster]', sec); if (p) p.src = posterUrl('pour', e.detail.flavour.handle); });
  // the home page's sticky bar steps aside while the pour is pinned
  new IntersectionObserver(([e]) => root.classList.toggle('in-pour', e.isIntersecting), { rootMargin: '0px 0px -40% 0px' }).observe(pin);
}

/* ---------------- page scroll lock (drawer) ---------------- */
// overflow:hidden alone doesn't hold on iOS Safari: pin <body> at its offset, keep the scrollbar's width,
// restore the exact position on release. The drawer's scroll areas use overscroll-behavior: contain.
let lockDepth = 0, lockY = 0;
function lockScroll() {
  if (lockDepth++) return;
  lockY = scrollY;
  const bar = innerWidth - root.clientWidth, b = document.body.style;
  root.classList.add('no-scroll');
  Object.assign(b, { position: 'fixed', top: `-${lockY}px`, left: '0', right: '0', width: '100%' });
  if (bar > 0) b.paddingRight = `${bar}px`;
}
function unlockScroll() {
  if (!lockDepth || --lockDepth) return;
  Object.assign(document.body.style, { position: '', top: '', left: '', right: '', width: '', paddingRight: '' });
  root.classList.remove('no-scroll');
  const prev = root.style.scrollBehavior; root.style.scrollBehavior = 'auto'; scrollTo(0, lockY); root.style.scrollBehavior = prev;
}

/* ---------------- cart drawer ---------------- */
const cartRoot = () => $('#cart');
let lastFocus = null;
function openCart() {
  const c = cartRoot(), s = $('.cart-scrim');
  if (!c) return;
  lastFocus = document.activeElement;
  c.hidden = false; s.hidden = false;
  requestAnimationFrame(() => { c.classList.add('is-open'); s.classList.add('is-open'); });
  $$('[data-cart-open]').forEach((b) => b.setAttribute('aria-expanded', 'true'));
  lockScroll(); c.focus({ preventScroll: true });
  eta(); offerTick(true);
}
function closeCart() {
  const c = cartRoot(), s = $('.cart-scrim');
  if (!c || c.hidden) return;
  c.classList.remove('is-open'); s.classList.remove('is-open');
  $$('[data-cart-open]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  unlockScroll();
  setTimeout(() => { c.hidden = true; s.hidden = true; }, 320);
  offerTick(false);
  lastFocus?.focus?.();
}
let postOpen = false; // show the post-add suggestion until the cart changes or it is dismissed
const flag = {
  get: (k) => { try { return sessionStorage.getItem(k) === '1'; } catch (e) { return false; } },
  set: (k, on) => { try { sessionStorage.setItem(k, on ? '1' : '0'); } catch (e) { /* ignore */ } },
};
async function renderCart(sections, { open = true, gift = true } = {}) {
  const html = sections?.['cart-drawer'];
  const wasOpen = cartRoot() && !cartRoot().hidden;
  if (html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const wrap = $('#shopify-section-cart-drawer');
    const fresh = doc.querySelector('#shopify-section-cart-drawer') || doc.body.firstElementChild;
    if (wrap && fresh) wrap.innerHTML = fresh.innerHTML;
  }
  const cart = await fetch(`${T.routes.cart_url}.js`).then((r) => r.json());
  $$('[data-cart-count]').forEach((c) => { c.textContent = cart.item_count; c.setAttribute('aria-label', `${cart.item_count} items`); });
  if (open || wasOpen) { cartRoot().hidden = false; $('.cart-scrim').hidden = false; cartRoot().classList.add('is-open'); $('.cart-scrim').classList.add('is-open'); if (!wasOpen) lockScroll(); cartRoot().focus({ preventScroll: true }); }
  const pa = $('#cart [data-post-add]'); if (pa) pa.hidden = !postOpen;
  const ds = $('#cart [data-downsell]'); if (ds) ds.hidden = !flag.get('tt-down');
  eta(); offerTick(!cartRoot().hidden);
  if (gift) return syncGift(cart, open || wasOpen);
  return cart;
}
// gifts with purchase (the glass, the mystery box): each added at its threshold and taken off below it.
// The price goes to 0 through automatic discounts set up in admin; the line carries _gift so the drawer labels it.
const GIFTS = [
  { key: 'glass', at: T.giftThreshold, variant: T.giftVariant, label: T.giftLabel },
  { key: 'mystery', at: T.mystery?.threshold, variant: T.mystery?.variant, label: T.mystery?.label },
].filter((g) => g.variant && g.at);
async function syncGift(cart, open) {
  if (!GIFTS.length) return cart;
  const giftLines = cart.items.filter((i) => i.properties && i.properties._gift);
  const sub = cart.items_subtotal_price - giftLines.reduce((n, i) => n + i.final_line_price, 0);
  const kindOf = (i) => (i.properties._gift === 'mystery' ? 'mystery' : 'glass');
  for (const g of GIFTS) {
    const line = giftLines.find((i) => kindOf(i) === g.key);
    let body = null, msg = '';
    if (sub >= g.at && !line) { body = [T.routes.cart_add_url, { items: [{ id: g.variant, quantity: 1, properties: { _gift: g.key } }] }]; msg = `${g.label} added to your cart, on us.`; }
    else if (sub < g.at && line) { body = [T.routes.cart_change_url, { id: line.key, quantity: 0 }]; msg = `${g.label} taken off: your cart is under ${money(g.at)}.`; }
    if (!body) continue;
    const res = await fetch(`${body[0]}.js`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...body[1], sections: 'cart-drawer' }) });
    if (!res.ok) continue;
    const data = await res.json();
    announce(msg);
    if (g.key === 'mystery' && sub >= g.at) document.dispatchEvent(new CustomEvent('mysteryunlocked'));
    // one change per pass; the re-render runs the check again for the next gift
    return renderCart(data.sections, { open, gift: true });
  }
  return cart;
}
async function addItems(items, label, { suggest = true } = {}) {
  const res = await fetch(`${T.routes.cart_add_url}.js`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ items, sections: 'cart-drawer' }),
  });
  const data = await res.json();
  if (!res.ok) { announce(data.description || 'Could not add to cart.'); return; }
  postOpen = suggest;
  await renderCart(data.sections);
  announce(`${label || 'Item'} added to your cart.`);
}
async function changeLine(line, quantity) {
  postOpen = false;
  // removing a big pack: offer the cheaper way in, one line, dismissible
  const row = $$('#cart .cart-line')[line - 1];
  if (quantity === 0 && row && +row.dataset.pack >= (T.downsellPack || 12)) flag.set('tt-down', true);
  const res = await fetch(`${T.routes.cart_change_url}.js`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ line, quantity, sections: 'cart-drawer' }),
  });
  const data = await res.json();
  await renderCart(data.sections, { open: true });
  announce(quantity ? `Quantity updated to ${quantity}.` : 'Item removed.');
}
document.addEventListener('click', (e) => {
  const open = e.target.closest('[data-cart-open]');
  if (open && cartRoot()) { e.preventDefault(); openCart(); return; }
  if (e.target.closest('[data-cart-close]')) { closeCart(); return; }
  const q = e.target.closest('#cart [data-line]');
  if (q) changeLine(+q.dataset.line, +q.dataset.qty);
  const dis = e.target.closest('#cart [data-dismiss]');
  if (dis) {
    if (dis.dataset.dismiss === 'down') { flag.set('tt-down', false); $('#cart [data-downsell]').hidden = true; }
    else { postOpen = false; $('#cart [data-post-add]').hidden = true; }
    announce('Suggestion dismissed.'); cartRoot().focus();
  }
  const fbtAdd = e.target.closest('[data-fbt-add]');
  if (fbtAdd) addItems($$('input:checked', fbtAdd.closest('[data-fbt]')).map((i) => ({ id: +i.dataset.id, quantity: 1 })), 'Your set');
});
document.addEventListener('keydown', (e) => {
  const c = cartRoot();
  if (!c || c.hidden) return;
  if (e.key === 'Escape') closeCart();
  if (e.key !== 'Tab') return;
  const f = $$('button, a[href], textarea, input, summary', c).filter((el) => el.offsetParent !== null);
  if (!f.length) return;
  if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === c)) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
});
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-cart-note]')) fetch('/cart/update.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note: e.target.value }) });
  if (e.target.matches('[data-cart-attr]')) fetch('/cart/update.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ attributes: { [e.target.dataset.cartAttr]: e.target.value } }) });
  const fbt = e.target.closest('[data-fbt]');
  if (fbt) {
    const boxes = $$('input', fbt), on = boxes.filter((i) => i.checked), all = on.length === boxes.length, pct = +fbt.dataset.percent || 0;
    const full = on.reduce((n, i) => n + +i.dataset.price, 0), price = all ? Math.round(full * (1 - pct / 100)) : full;
    boxes.forEach((i) => i.closest('.fbt-item').classList.toggle('is-on', i.checked));
    $('[data-fbt-total]', fbt).innerHTML = all ? `All together <strong>${money(price)}</strong> <s>${money(full)}</s><br><span>${pct}% off the set, applied at checkout</span>` : `Selected <strong>${money(price)}</strong><br><span>Add all to save ${pct}%</span>`;
    $('[data-fbt-add]', fbt).textContent = all ? 'Add all' : 'Add selected';
  }
});
// quick add forms
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-quick-add]');
  if (!f) return;
  e.preventDefault();
  if (f.matches('[data-downsell-form]')) flag.set('tt-down', false);
  if (f.matches('[data-exit-add]')) f.closest('dialog')?.close();
  addItems([{ id: +f.querySelector('[name=id]').value, quantity: 1 }], f.dataset.label || f.closest('.card, .cf-card')?.querySelector('h3')?.textContent.trim(), { suggest: !f.closest('#cart') });
});

/* ---------------- honest first-order code hold ---------------- */
// The code is real (Discounts in admin) and applied with /cart/update.js. The hold ends at a timestamp stored once
// in localStorage: reloading never restarts it, and at the end the code comes off the cart and the row says so.
const OFFER_KEY = 'tt-offer';
const readOffer = () => { try { return JSON.parse(localStorage.getItem(OFFER_KEY)); } catch (e) { return null; } };
const cartUpdate = (body) => fetch('/cart/update.js', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...body, sections: 'cart-drawer' }) }).then((r) => r.json());
async function claimOffer() {
  let o = readOffer();
  if (!o) { o = { code: T.offer.code, until: Date.now() + T.offer.minutes * 60000 }; try { localStorage.setItem(OFFER_KEY, JSON.stringify(o)); } catch (e) { /* ignore */ } }
  if (o.until > Date.now()) { const d = await cartUpdate({ discount: o.code }); await renderCart(d.sections, { open: false }); }
  return o;
}
let offerTimer = 0;
function offerTick(run) {
  clearInterval(offerTimer);
  const paint = () => {
    const el = $('#cart [data-offer]'), o = readOffer();
    if (!el || !o) { if (el) el.hidden = true; return; }
    const ms = o.until - Date.now();
    el.hidden = false;
    if (ms > 0) {
      const m = Math.floor(ms / 6e4), sec = Math.floor((ms % 6e4) / 1000);
      el.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg><span>Your ${T.offer.percent}% first-order code <strong>${o.code}</strong> is held for <strong class="tnum" aria-hidden="true">${m}:${String(sec).padStart(2, '0')}</strong><span class="sr-only">${m + 1} more minutes</span>. Applied below.</span>`;
    } else {
      el.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg><span>Your first-order code has ended. Still free shipping over ${T.freeShippingMoney}.</span>`;
      clearInterval(offerTimer);
      if (!o.ended) { // once: take the code off the cart and say so (never announced every second)
        o.ended = true; try { localStorage.setItem(OFFER_KEY, JSON.stringify(o)); } catch (e) { /* ignore */ }
        announce('Your first-order code has ended.');
        cartUpdate({ discount: '' }).then((d) => renderCart(d.sections, { open: false }));
      }
    }
  };
  paint();
  if (run) offerTimer = setInterval(paint, 1000);
}

/* ---------------- delivery estimate (honest cutoff, computed from the clock) ---------------- */
function eta() {
  const els = $$('[data-eta]');
  if (!els.length) return;
  // cutoff hour + warehouse time zone + non-ship days, all from theme settings; weekends never ship
  const cutoff = T.cutoffHour ?? 14, tz = T.timeZone || 'America/Los_Angeles';
  const holidays = new Set((T.holidays || []).map((d) => d.trim()).filter(Boolean));
  const parts = (d) => Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, hour: '2-digit', minute: '2-digit', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d).map((x) => [x.type, x.value]));
  const offDay = (d) => { const q = parts(d); return ['Sat', 'Sun'].includes(q.weekday) || holidays.has(`${q.year}-${q.month}-${q.day}`); };
  const fmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: tz });
  const now = new Date(), p = parts(now);
  let ms = ((cutoff - (+p.hour % 24)) * 60 - +p.minute) * 60000, ship = now;
  if (offDay(now) || ms <= 0) { ms = null; do { ship = new Date(ship.getTime() + 864e5); } while (offDay(ship)); }
  els.forEach((el) => {
    let arrive = ship, n = 0; const days = +el.dataset.transit || 3;
    while (n < days) { arrive = new Date(arrive.getTime() + 864e5); if (!offDay(arrive)) n++; }
    el.innerHTML = ms != null
      ? `Order in <strong>${Math.floor(ms / 36e5) ? Math.floor(ms / 36e5) + 'h ' : ''}${Math.floor((ms % 36e5) / 6e4)}m</strong> for dispatch today. Arrives <strong>${fmt.format(arrive)}</strong>.`
      : `Ships ${fmt.format(ship)}. Arrives <strong>${fmt.format(arrive)}</strong>.`;
  });
}
eta(); setInterval(eta, 60000);

/* ---------------- product form ---------------- */
const buy = $('[data-buy]');
if (buy) {
  const qty = $('[data-qty]', buy);
  const sel = () => buy.querySelector('input[name=id]:checked') || buy.querySelector('input[name=id]');
  const sub = () => buy.querySelector('input[name=purchase][value=sub]');
  const isSub = () => !!sub()?.checked;
  const price = () => {
    const base = +(sel()?.dataset.price || 0), d = +(sub()?.dataset.discount || 0);
    return isSub() ? Math.round(base * (1 - d / 100)) : base;
  };
  const paint = () => {
    const base = +(sel()?.dataset.price || 0), pack = +(sel()?.dataset.pack || 1) || 1;
    const once = $('[data-once-price]', buy); if (once) once.textContent = money(base);
    const sp = $('[data-sub-price]', buy);
    if (sp && sub()) { const d = +sub().dataset.discount, v = Math.round(base * (1 - d / 100)); sp.innerHTML = `<s>${money(base)}</s> ${money(v)} <small>(${money(Math.round(v / pack))} a can)</small>`; }
    const total = money(price() * (+qty.value || 1));
    const a = $('[data-atc-price]', buy); if (a) a.textContent = total;
    const pp = $('[data-pdp-price]'); if (pp) pp.innerHTML = isSub() ? `${money(price())} <s>${money(base)}</s> <span>${money(Math.round(price() / pack))} a can on subscription</span>` : `${money(base)} <span>${money(Math.round(base / pack))} a can</span>`;
    const freq = $('[data-freq]', buy); if (freq) freq.disabled = !isSub();
    // Shop Pay Installments follows the chosen variant
    $('shopify-payment-terms', buy)?.setAttribute('variant-id', sel()?.value);
    // real scarcity only: tracked inventory at or below the threshold setting
    const st = $('[data-stock-line]', buy), left = sel()?.dataset.stock;
    if (st) {
      const low = left != null && +left > 0 && +left <= (T.lowStock || 10);
      const text = low ? `Only ${left} left in this pack size.` : '';
      if (st.textContent !== text) st.textContent = text;
      st.hidden = !low;
    }
    // quiet upgrade line: the bigger pack (on subscription when the store sells plans), with the real per-can saving
    const nudge = $('[data-nudge]', buy), packs = $$('input[name=id]', buy).filter((i) => !i.disabled);
    if (nudge) {
      const big = packs.reduce((m, i) => (+i.dataset.pack > +(m?.dataset.pack || 0) ? i : m), null);
      const d = +(sub()?.dataset.discount || 0);
      if (big && big !== sel() && +big.dataset.pack > pack) {
        const nowCan = price() / pack, bigCan = (+big.dataset.price * (1 - d / 100)) / +big.dataset.pack;
        const save = Math.round((1 - bigCan / (base / pack)) * 100);
        nudge.innerHTML = `The ${big.dataset.pack}-pack${sub() ? ' on subscription' : ''} is <strong>${money(Math.round(bigCan))} a can</strong>${nowCan > bigCan ? `, ${save}% under this pack` : ''}. <button type="button" class="link-btn" data-upgrade>Switch</button>`;
        nudge.hidden = false;
      } else nudge.hidden = true;
    }
  };
  buy.addEventListener('click', (e) => {
    if (!e.target.closest('[data-upgrade]')) return;
    const packs = $$('input[name=id]', buy).filter((i) => !i.disabled);
    const big = packs.reduce((m, i) => (+i.dataset.pack > +(m?.dataset.pack || 0) ? i : m), null);
    if (big) big.checked = true;
    if (sub()) sub().checked = true;
    paint(); announce(`Switched to the ${big?.dataset.pack}-pack on subscription.`); big?.focus();
  });
  buy.addEventListener('change', paint);
  buy.addEventListener('click', (e) => { const s = e.target.closest('[data-step]'); if (s) { qty.value = Math.max(1, Math.min(10, (+qty.value || 1) + +s.dataset.step)); paint(); } });
  buy.addEventListener('submit', (e) => {
    e.preventDefault();
    const item = { id: +sel().value, quantity: +qty.value || 1 };
    if (isSub()) item.selling_plan = +$('[data-freq]', buy).value;
    addItems([item], $('#pdp-title')?.textContent);
  });
  paint();
  const sticky = $('[data-sticky-atc]'), sbtn = $('[data-sticky-btn]');
  sbtn?.addEventListener('click', () => buy.requestSubmit());
  if (sticky) new IntersectionObserver(([en]) => {
    const show = !en.isIntersecting && en.boundingClientRect.top < 0;
    sticky.classList.toggle('is-on', show); sticky.setAttribute('aria-hidden', !show); sbtn.tabIndex = show ? 0 : -1;
  }).observe($('[data-atc]', buy));
  // the sticky bar steps aside at the footer so it never sits on the legal text
  const foot = $('.site-footer');
  if (sticky && foot) new IntersectionObserver(([e]) => sticky.classList.toggle('is-foot', e.isIntersecting)).observe(foot);
}

/* ---------------- Complete it: complementary recommendations fallback ---------------- */
$$('[data-recs-url]').forEach((ul) => {
  const io2 = new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return; o.disconnect();
    fetch(ul.dataset.recsUrl).then((r) => r.text()).then((html) => {
      const got = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-complete-recs]');
      if (got && got.children.length) ul.innerHTML = got.innerHTML;
      else { ul.hidden = true; ul.previousElementSibling?.classList.contains('complete-title') && (ul.previousElementSibling.hidden = true); }
    }).catch(() => { ul.hidden = true; });
  }, { rootMargin: '400px 0px' });
  io2.observe(ul);
});

/* ---------------- recently viewed (this device only) ---------------- */
{
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem('tt-viewed')) || []; } catch (e) { /* ignore */ }
  const me = T.productHandle, box = $('[data-recent]');
  if (box) {
    const show = seen.filter((h) => h !== me).slice(0, +box.dataset.limit || 4);
    if (show.length) Promise.all(show.map((h) => fetch(`/products/${encodeURIComponent(h)}.js`).then((r) => (r.ok ? r.json() : null)).catch(() => null))).then((ps) => {
      ps = ps.filter(Boolean);
      if (!ps.length) return;
      $('[data-recent-list]', box).innerHTML = ps.map((p) => `<li><a class="recent-card" href="${p.url}"><span class="recent-art" style="--c:var(--tint)">${p.featured_image ? `<img src="${p.featured_image}${p.featured_image.includes('?') ? '&' : '?'}width=120" alt="" width="34" height="48" loading="lazy">` : ''}</span><span><strong>${p.title}</strong><span>${money(p.price)}</span></span></a></li>`).join('');
      box.hidden = false;
    });
  }
  if (me) try { localStorage.setItem('tt-viewed', JSON.stringify([me, ...seen.filter((h) => h !== me)].slice(0, 8))); } catch (e) { /* ignore */ }
}

/* ---------------- exit offer: desktop only, once per visit, product page or a cart with something in it ---------------- */
const exitD = $('[data-exit]');
if (exitD && T.exitOffer && matchMedia('(pointer: fine) and (min-width: 1024px)').matches && !flag.get('tt-exit')) {
  const armedAt = Date.now() + 6000;
  const onOut = async (e) => {
    if (e.relatedTarget || e.clientY > 8 || Date.now() < armedAt || flag.get('tt-exit')) return;
    const inCart = +($('[data-cart-count]')?.textContent || 0) > 0;
    if (!document.body.classList.contains('template-product') && !inCart) return;
    if (cartRoot() && !cartRoot().hidden) return;
    document.removeEventListener('mouseout', onOut);
    flag.set('tt-exit', true);
    exitD.showModal();
  };
  document.addEventListener('mouseout', onOut);
  $('[data-exit-close]', exitD).addEventListener('click', () => exitD.close());
  exitD.addEventListener('click', (e) => { if (e.target === exitD) exitD.close(); });
  const form = $('[data-exit-form]', exitD);
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('input[type=email]', form), msg = $('#exit-msg');
    if (!email.value || !email.checkValidity()) { msg.textContent = 'Please enter an email address, like name@example.com.'; email.setAttribute('aria-invalid', 'true'); email.focus(); return; }
    email.removeAttribute('aria-invalid');
    const res = await fetch(form.action, { method: 'POST', body: new FormData(form) }).catch(() => null);
    if (!res || /challenge/.test(res.url)) { form.submit(); return; } // Shopify's spam check needs the full page
    const o = await claimOffer();
    msg.innerHTML = `Done. Code <strong>${o.code}</strong> is held for ${T.offer.minutes} minutes and is already applied in your cart.`;
  });
}

/* ---------------- build-a-box tray ---------------- */
// A kraft tray seen from above: 12 wells, rendered lids (poster-lid-*.webp), mini cans with -/+ steppers,
// and a button that fills as the tray does. Tap a lid to take that can back out.
$$('[data-box]').forEach((box) => {
  let list = [];
  try { list = JSON.parse($('[data-box-flavours]', box).textContent); } catch (e) { return; }
  const slots = Array(12).fill(null);
  const pre = +box.dataset.prefill || 0;
  for (let i = 0; i < pre; i++) slots[i] = list[i % list.length]?.handle;
  let sub = false;
  const price = +box.dataset.price, subPrice = Math.round(price * 0.85);
  const fl = (h) => list.find((f) => f.handle === h);
  const count = () => slots.filter(Boolean).length;
  box.insertAdjacentHTML('beforeend', `
    <div class="tray" role="group" aria-label="Tray with 12 wells"><ol class="tray-wells" data-slots></ol><p class="tray-stamp" aria-hidden="true">${box.dataset.stamp || ''}</p></div>
    <div class="box-picks" role="group" aria-label="Cans in the box">${list.map((f) => `<div class="pick" style="--c:${f.base}">
      <span class="pick-can" aria-hidden="true"><img src="${posterUrl('chip', f.handle)}" width="76" height="138" alt="" loading="lazy" decoding="async"></span>
      <span class="pick-name">${f.short}</span>
      <span class="pick-step"><button type="button" data-remove="${f.handle}"><svg class="icon" aria-hidden="true"><use href="#i-minus"/></svg><span class="sr-only">One less ${f.name}</span></button><output data-count="${f.handle}" aria-label="${f.name} in the box">0</output><button type="button" data-add="${f.handle}"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg><span class="sr-only">Add a ${f.name}</span></button></span>
    </div>`).join('')}</div>
    <div class="box-status"><div class="box-tools"><button type="button" class="link-btn" data-even>Fill with an even mix</button><button type="button" class="link-btn" data-clear>Empty the tray</button></div><p class="box-price" data-box-price aria-live="polite"></p></div>
    ${box.dataset.plan ? '<label class="toggle"><input type="checkbox" data-sub role="switch"><span class="toggle-text"><strong>Subscribe and save 15%</strong><span>Every 4 weeks. Skip or cancel anytime.</span></span></label>' : ''}
    <button type="button" class="btn btn-primary btn-block box-add" data-box-add aria-disabled="true"><span class="box-fill" data-box-fill></span><span class="box-label" data-box-label></span></button>`);
  const g = $('[data-slots]', box);
  const draw = (dropped = -1) => {
    g.innerHTML = slots.map((h, i) => {
      const f = h && fl(h);
      return f
        ? `<li class="well is-full${i === dropped ? ' is-drop' : ''}"><button type="button" class="lid" data-slot="${i}" aria-label="Well ${i + 1}: ${f.name}. Take it out."><img src="${posterUrl('lid', f.handle)}" width="240" height="240" alt="" loading="lazy" decoding="async"></button></li>`
        : `<li class="well"><span class="sr-only">Well ${i + 1}: empty</span></li>`;
    }).join('');
    const n = count();
    list.forEach((f) => { $(`[data-count="${f.handle}"]`, box).textContent = slots.filter((s) => s === f.handle).length; });
    $$('[data-remove]', box).forEach((b) => { b.disabled = !slots.includes(b.dataset.remove); });
    // honest running total: what the cans in the tray cost so far, and what a full tray costs
    const full = sub ? subPrice : price, n0 = count();
    $('[data-box-price]', box).innerHTML = n0 < 12 ? `${money(Math.round(full * n0 / 12))} <small>so far · ${money(full)} full</small>` : (sub ? `<s>${money(price)}</s>${money(subPrice)}` : money(price));
    const add = $('[data-box-add]', box);
    add.setAttribute('aria-disabled', n < 12); add.classList.toggle('is-ready', n === 12);
    $('[data-box-fill]', box).style.transform = `scaleX(${n / 12})`;
    $('[data-box-label]', box).textContent = n < 12 ? `Add ${12 - n} more to check out` : `Add box to cart — ${money(sub ? subPrice : price)}`;
  };
  box.addEventListener('click', (e) => {
    const a = e.target.closest('[data-add]');
    if (a) { const i = slots.indexOf(null); if (i < 0) { announce('The tray is full. Tap a lid to take a can out.'); return; } slots[i] = a.dataset.add; draw(i); announce(`${fl(a.dataset.add).name} added. ${count()} of 12.`); return; }
    const r = e.target.closest('[data-remove]');
    if (r) { const i = slots.lastIndexOf(r.dataset.remove); if (i >= 0) { slots[i] = null; draw(); announce(`${fl(r.dataset.remove).name} removed. ${count()} of 12.`); } return; }
    const s = e.target.closest('[data-slot]');
    if (s && slots[+s.dataset.slot]) { const f = fl(slots[+s.dataset.slot]); slots[+s.dataset.slot] = null; draw(); announce(`${f.name} removed. ${count()} of 12.`); $(`[data-add="${f.handle}"]`, box).focus(); }
    if (e.target.closest('[data-even]')) { let k = count(); for (let i = 0; i < 12; i++) if (!slots[i]) slots[i] = list[k++ % list.length].handle; draw(); }
    if (e.target.closest('[data-clear]')) { slots.fill(null); draw(); }
    if (e.target.closest('[data-box-add]')) {
      if (count() < 12) { announce(`Add ${12 - count()} more to fill the tray.`); return; }
      const mix = list.map((f) => [f.short, slots.filter((x) => x === f.handle).length]).filter(([, n]) => n).map(([n, c]) => `${c} ${n}`).join(', ');
      const item = { id: +box.dataset.variant, quantity: 1, properties: { Mix: mix } };
      if (sub && box.dataset.plan) item.selling_plan = +box.dataset.plan;
      addItems([item], 'Build-a-box');
    }
  });
  $('[data-sub]', box)?.addEventListener('change', (e) => { sub = e.target.checked; draw(); });
  draw();
});

/* ---------------- mystery box offer card ---------------- */
const mbox = $('[data-mbox]');
if (mbox && T.mystery?.offer) {
  const KEY = 'tt-mystery', at = +mbox.dataset.threshold;
  const seen = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return true; } };
  const paid = async () => { try { const c = await fetch(`${T.routes.cart_url}.js`).then((r) => r.json()); return c.items.filter((i) => !(i.properties && i.properties._gift)).reduce((n, i) => n + i.final_line_price, 0); } catch (e) { return 0; } };
  const busy = () => (cartRoot() && !cartRoot().hidden) || $('dialog[open]') || root.classList.contains('menu-open');
  const close = () => { mbox.classList.remove('is-in'); setTimeout(() => { mbox.hidden = true; }, reduced() ? 50 : 600); };
  const show = async () => {
    const sub = await paid();
    if (sub >= at) return;
    try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* ignore */ }
    const left = $('[data-mbox-left]', mbox);
    left.innerHTML = sub > 0 ? left.dataset.away.replace('%s', money(at - sub)) : left.dataset.start;
    const ring = $('.mbox-ring-on', mbox), C = 2 * Math.PI * 21;
    if (ring) { ring.style.strokeDasharray = C.toFixed(1); ring.style.strokeDashoffset = (C * (1 - Math.min(1, sub / at))).toFixed(1); }

    mbox.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => mbox.classList.add('is-in')));
    announce(`${$('#mbox-title', mbox).textContent} ${$('.mbox-k', mbox).textContent}.`);
  };
  if (!seen()) {
    const t0 = Date.now(); let fired = false;
    const tryShow = () => {
      if (fired || Date.now() - t0 < 8000 || busy()) return;
      fired = true; clearInterval(timer); removeEventListener('scroll', onScroll); show();
    };
    const onScroll = () => { const h = root.scrollHeight - innerHeight; if (h > 0 && scrollY / h > 0.4) tryShow(); };
    const timer = setInterval(() => { if (Date.now() - t0 > 25000) tryShow(); }, 1000);
    addEventListener('scroll', onScroll, { passive: true });
  }
  // it arrives as a small pill; tap for the card, which folds back down by itself after a while
  const pill = $('.mbox-pill', mbox);
  let fold = 0;
  const setOpen = (open) => {
    mbox.classList.toggle('is-mini', !open); pill?.setAttribute('aria-expanded', open);
    clearTimeout(fold);
    if (open) fold = setTimeout(() => { if (!mbox.contains(document.activeElement)) setOpen(false); }, 12000);
  };
  mbox.addEventListener('click', (e) => {
    if (e.target.closest('[data-mbox-close]')) { clearTimeout(fold); close(); return; }
    if (e.target.closest('[data-mbox-fold]')) { setOpen(false); pill?.focus(); return; }
    if (e.target.closest('.mbox-pill')) setOpen(mbox.classList.contains('is-mini'));
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !mbox.hidden && !mbox.classList.contains('is-mini') && !busy()) { setOpen(false); pill?.focus(); } });
  document.addEventListener('mysteryunlocked', close);
  // one floating thing at a time: step aside over the footer
  const away = new Set();
  const awayIO = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? away.add(e.target) : away.delete(e.target))); mbox.classList.toggle('is-away', away.size > 0); });
  [$('.site-footer'), $('.reviews')].forEach((t) => t && awayIO.observe(t));
}

/* ---------------- store locator ---------------- */
// Pins go on the real western-states map (snippet store-map, conic equal-area); same maths as d3.geoConicEqualArea.
function projectMap(m, lng, lat) {
  const r = Math.PI / 180, s0 = Math.sin(m.p0 * r), s1 = Math.sin(m.p1 * r), n = (s0 + s1) / 2, c = 1 + s0 * (2 * n - s0), r0 = Math.sqrt(c) / n;
  const x = (lng - m.lng0) * r, rr = Math.sqrt(c - 2 * n * Math.sin(lat * r)) / n;
  return [m.tx + m.k * rr * Math.sin(x * n), m.ty - m.k * (r0 - rr * Math.cos(x * n))];
}
const storeForm = $('[data-store-search]');
if (storeForm) {
  const items = $$('[data-stores] .store');
  const mapEl = $('[data-store-map]');
  const M = mapEl ? JSON.parse(mapEl.dataset.proj) : null;
  const pins = mapEl ? $('.pins', mapEl) : null;
  const drawPins = () => {
    if (!pins) return;
    const NS = 'http://www.w3.org/2000/svg';
    pins.replaceChildren(...items.filter((li) => !li.hidden && li.dataset.lng).map((li) => {
      const [x, y] = projectMap(M, +li.dataset.lng, +li.dataset.lat);
      const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      g.innerHTML = '<circle r="9" class="pin-halo"/><circle r="4.5" class="pin-dot"/>';
      return g;
    }));
  };
  const run = () => {
    const q = $('#store-q').value.trim().toLowerCase();
    let n = 0;
    items.forEach((li) => { const on = !q || li.dataset.q.includes(q); li.hidden = !on; n += on; });
    $('[data-store-count]').textContent = `Showing ${n} stores`;
    $('[data-store-empty]').hidden = n > 0;
    drawPins();
  };
  storeForm.addEventListener('submit', (e) => { e.preventDefault(); run(); });
  $('#store-q').addEventListener('input', run);
  run();
}

/* ---------------- header, reveal, footer wordmark ---------------- */
const menuBtn = $('[data-menu]');
menuBtn?.addEventListener('click', () => { const o = menuBtn.getAttribute('aria-expanded') !== 'true'; menuBtn.setAttribute('aria-expanded', o); root.classList.toggle('menu-open', o); });
const header = $('[data-header]');
addEventListener('scroll', () => header?.classList.toggle('is-stuck', scrollY > 8), { passive: true });
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
$$('[data-reveal]').forEach((el) => io.observe(el));
const word = $('[data-squash]');
if (word && fine() && !reduced()) {
  const letters = $$('span', word);
  word.addEventListener('pointermove', (e) => letters.forEach((l) => {
    const r = l.getBoundingClientRect(), k = Math.max(0, 1 - Math.abs(e.clientX - (r.left + r.width / 2)) / 320);
    l.style.setProperty('--w', (100 - 25 * k).toFixed(1)); l.style.setProperty('--s', (1 + 0.22 * k).toFixed(3));
  }));
  word.addEventListener('pointerleave', () => letters.forEach((l) => { l.style.removeProperty('--w'); l.style.removeProperty('--s'); }));
}
