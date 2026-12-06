// Reusable page components: flavour wall, build-a-box tray, review notes, field notes, ingredient rail.
import { FLAVOURS, byHandle, SHARED_INGREDIENTS } from '../data/flavours.js';
import { productByHandle, money, subPrice } from '../data/catalog.js';
import { groupSprites, ingURL, rowSprite } from '../data/sprites.js';
import { addToCart, announce } from './cart.js';
import { getFlavour, reduced } from './palette.js';

const stars = (n = 5) => `<span class="stars" aria-hidden="true">${'<svg class="icon"><use href="#i-star"/></svg>'.repeat(n)}</span>`;

/* ---------------- flavour wall ---------------- */
// Four columns, each in its own flavour's colours: the can, a photographed ingredient behind it, the name,
// three words, price and Quick add. On desktop the hovered column widens; on phones it's a snap row.
const canImg = (f, cls = '', sizes = '(max-width: 900px) 60vw, 26vw') => `<img class="${cls}" src="./posters/can-${f.handle}.webp" srcset="./posters/can-${f.handle}-480.webp 480w, ./posters/can-${f.handle}.webp 900w" sizes="${sizes}" width="900" height="1080" alt="" loading="lazy" decoding="async">`;
export function wall(root) {
  root.innerHTML = FLAVOURS.map((f, i) => {
    const p = productByHandle(f.handle), v = p.variants[1];
    const t = f.tokens;
    const [fruit, fruit2] = groupSprites(f, 'citrus');
    return `<article class="wall-col" data-reveal style="--c-base:${f.base};--c-on:${t.onSurface};--c-display:${t.display};--c-deep:${f.deep};--c-pop:${f.pop};--c-btn:${t.btn};--c-onbtn:${t.onBtn};--i:${i}">
      <div class="wall-art" aria-hidden="true">
        <img class="wall-fruit" src="${ingURL(fruit)}" alt="" loading="lazy" decoding="async">
        ${canImg(f, 'wall-can')}
        <img class="wall-fruit wall-fruit--2" src="${ingURL(fruit2)}" alt="" loading="lazy" decoding="async">
      </div>
      <div class="wall-text">
        <h3><a href="./product.html?f=${f.handle}">${f.name}</a></h3>
        <p class="wall-notes">${f.taste.join('\u00a0· ')}</p>
        <div class="wall-foot">
          <p class="wall-price">${money(v.price)} <small>12 cans · ${money(v.perCan)} a can</small></p>
          <button type="button" class="btn" data-quick="${f.handle}">Quick add<span class="sr-only"> ${f.name} 12-pack</span></button>
        </div>
      </div>
    </article>`;
  }).join('');
  root.addEventListener('click', (e) => {
    const q = e.target.closest('[data-quick]');
    if (!q) return;
    const f = byHandle(q.dataset.quick), v = productByHandle(f.handle).variants[1];
    addToCart({ key: `${f.handle}-12`, title: f.name, detail: '12-pack', price: v.price, flavour: f.handle, handle: f.handle, pack: 12 });
  });
}

/* ---------------- build-a-box tray ---------------- */
// A kraft tray seen from above: 12 wells, each takes a can (a rendered lid). Mini cans with -/+ steppers
// fill it; tapping a lid takes that can back out. The button fills as the tray does.
const lidImg = (h) => `<img src="./posters/lid-${h}.webp" width="240" height="240" alt="" loading="lazy" decoding="async">`;
export function crate(root, { prefill = 8 } = {}) {
  const slots = Array(12).fill(null);
  if (prefill) for (let i = 0; i < prefill; i++) slots[i] = FLAVOURS[i % 4].handle;
  let sub = false;
  root.innerHTML = `
    <div class="tray" role="group" aria-label="Tray with 12 wells">
      <ol class="tray-wells" data-slots></ol>
      <p class="tray-stamp" aria-hidden="true">tangent · 12 × 12 fl oz</p>
    </div>
    <div class="box-picks" role="group" aria-label="Cans in the box">
      ${FLAVOURS.map((f) => `<div class="pick" style="--c:${f.base}">
        <span class="pick-can" aria-hidden="true"><img src="./posters/chip-${f.handle}.webp" width="76" height="138" alt="" loading="lazy" decoding="async"></span>
        <span class="pick-name">${f.short}</span>
        <span class="pick-step">
          <button type="button" data-remove="${f.handle}"><svg class="icon" aria-hidden="true"><use href="#i-minus"/></svg><span class="sr-only">One less ${f.name}</span></button>
          <output data-count="${f.handle}" aria-label="${f.name} in the box">0</output>
          <button type="button" data-add="${f.handle}"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg><span class="sr-only">Add a ${f.name}</span></button>
        </span>
      </div>`).join('')}
    </div>
    <div class="box-status"><div class="box-tools"><button type="button" class="link-btn" data-even>Fill with an even mix</button><button type="button" class="link-btn" data-clear>Empty the tray</button></div><p class="box-price" data-box-price aria-live="polite">$36.00</p></div>
    <label class="toggle"><input type="checkbox" data-sub role="switch"><span class="toggle-text"><strong>Subscribe and save 15%</strong><span>Every 4 weeks. Skip or cancel anytime, from your account or by replying to any email.</span></span></label>
    <button type="button" class="btn btn-primary btn-block box-add" data-box-add aria-disabled="true"><span class="box-fill" data-box-fill></span><span class="box-label" data-box-label>8 of 12 · 4 to go</span></button>`;
  const g = root.querySelector('[data-slots]');
  function draw(dropped = -1) {
    g.innerHTML = slots.map((h, i) => {
      const f = h && byHandle(h);
      return f
        ? `<li class="well is-full${i === dropped ? ' is-drop' : ''}"><button type="button" class="lid" data-slot="${i}" aria-label="Well ${i + 1}: ${f.name}. Take it out.">${lidImg(f.handle)}</button></li>`
        : `<li class="well"><span class="sr-only">Well ${i + 1}: empty</span></li>`;
    }).join('');
    const n = slots.filter(Boolean).length;
    FLAVOURS.forEach((f) => { root.querySelector(`[data-count="${f.handle}"]`).textContent = slots.filter((s) => s === f.handle).length; });
    root.querySelectorAll('[data-remove]').forEach((b) => { b.disabled = !slots.includes(b.dataset.remove); });
    root.querySelectorAll('[data-add]').forEach((b) => { b.setAttribute('aria-disabled', n === 12); });
    // honest running total: what the cans in the tray cost so far, and what a full tray costs
    const per = sub ? subPrice(36) / 12 : 3, full = sub ? subPrice(36) : 36;
    root.querySelector('[data-box-price]').innerHTML = n < 12
      ? `${money(per * n)} <small>so far · ${money(full)} full</small>`
      : sub ? `<s>$36.00</s>${money(full)}` : '$36.00';
    const add = root.querySelector('[data-box-add]');
    add.setAttribute('aria-disabled', n < 12);
    add.classList.toggle('is-ready', n === 12);
    root.querySelector('[data-box-fill]').style.transform = `scaleX(${n / 12})`;
    root.querySelector('[data-box-label]').textContent = n < 12 ? `Add ${12 - n} more to check out` : `Add box to cart — ${money(sub ? subPrice(36) : 36)}`;
  }
  const count = () => slots.filter(Boolean).length;
  root.addEventListener('click', (e) => {
    const a = e.target.closest('[data-add]');
    if (a) {
      const i = slots.indexOf(null);
      const f = byHandle(a.dataset.add);
      if (i < 0) { announce('The tray is full. Tap a lid to take a can out.'); return; }
      slots[i] = f.handle; draw(i);
      announce(`${f.name} added. ${count()} of 12.`);
      return;
    }
    const r = e.target.closest('[data-remove]');
    if (r) {
      const i = slots.lastIndexOf(r.dataset.remove);
      if (i < 0) return;
      slots[i] = null; draw();
      announce(`${byHandle(r.dataset.remove).name} removed. ${count()} of 12.`);
      return;
    }
    const s = e.target.closest('[data-slot]');
    if (s && slots[+s.dataset.slot]) {
      const f = byHandle(slots[+s.dataset.slot]);
      slots[+s.dataset.slot] = null; draw();
      announce(`${f.name} removed. ${count()} of 12.`);
      root.querySelector(`[data-add="${f.handle}"]`).focus();
    }
    if (e.target.closest('[data-even]')) { let k = count(); for (let i = 0; i < 12; i++) if (!slots[i]) slots[i] = FLAVOURS[k++ % 4].handle; draw(); announce('Tray filled with an even mix.'); }
    if (e.target.closest('[data-clear]')) { slots.fill(null); draw(); announce('Tray emptied.'); }
    if (e.target.closest('[data-box-add]')) {
      if (count() < 12) { announce(`Add ${12 - count()} more to fill the tray.`); return; }
      const mix = FLAVOURS.map((f) => [f.short, slots.filter((x) => x === f.handle).length]).filter(([, n]) => n).map(([n, c]) => `${c} ${n}`).join(', ');
      addToCart({ key: 'box-' + slots.join('|') + (sub ? '-sub' : ''), title: 'Build-a-box', detail: mix, price: sub ? subPrice(36) : 36, compare: sub ? 36 : null, flavour: 'mix', handle: 'build-a-box', pack: 12, plan: sub ? 'Every 4 weeks' : null });
    }
  });
  root.querySelector('[data-sub]').addEventListener('change', (e) => { sub = e.target.checked; draw(); });
  draw();
}

/* ---------------- reviews ---------------- */
export const REVIEWS = [
  { n: 5, f: 'grapefruit-rosemary', text: 'Replaced my 3 pm cold brew with the Grapefruit Rosemary. Tastes like a negroni that went to bed early.', who: 'Priya N.', where: 'Seattle, WA · subscriber since March' },
  { n: 5, f: 'lime-ginger', text: 'Finally a functional drink that isn’t sweet. The Lime Ginger actually has heat. My partner steals them.', who: 'Marcus T.', where: 'Oakland, CA · verified buyer' },
  { n: 3, f: 'any', text: 'Love the flavour but two cans in my first box were dented. Packaging could be sturdier for the price.', who: 'Dana R.', where: 'Boise, ID · verified buyer', reply: { who: 'Ines, Tangent customer care', text: 'Sorry Dana. We sent two replacement cans the same day and switched our 12-packs to a thicker divider in October. If it happens again, just reply to your shipping email.' } },
  { n: 5, f: 'cherry-cola-bitters', text: 'Cherry Cola Bitters over ice with an orange peel is my non-drinking Friday. Feels like a proper drink.', who: 'Sam W.', where: 'Portland, OR · subscriber' },
  { n: 4, f: 'blood-orange-yuzu', text: 'Blood Orange Yuzu is fantastic. Took a week to get used to the bitterness, now regular seltzer tastes flat.', who: 'Hannah K.', where: 'Denver, CO · verified buyer' },
  { n: 5, f: 'any', text: 'Skipped two deliveries while travelling, took 10 seconds each time. No guilt-trip emails. That’s why I stay.', who: 'Jorge L.', where: 'San Diego, CA · subscriber since 2025' },
];
// more per flavour, for the product pages (the home page shows the six above)
export const FLAVOUR_REVIEWS = [
  { n: 5, f: 'blood-orange-yuzu', text: 'The yuzu on the finish is the whole point. I keep a can in the work fridge for the 4 pm wall.', who: 'Leah M.', where: 'Portland, OR · subscriber' },
  { n: 4, f: 'blood-orange-yuzu', text: 'Bitter like an aperitivo, not like medicine. Would love it in a bigger can.', who: 'Theo B.', where: 'Tacoma, WA · verified buyer' },
  { n: 5, f: 'grapefruit-rosemary', text: 'Rosemary is subtle until the last sip. Best one over ice with a grapefruit wedge.', who: 'Nadia F.', where: 'Sacramento, CA · verified buyer' },
  { n: 4, f: 'grapefruit-rosemary', text: 'Very dry, very adult. I wanted it a touch sweeter, then stopped wanting that after a week.', who: 'Ben O.', where: 'Eugene, OR · subscriber' },
  { n: 5, f: 'lime-ginger', text: 'Real ginger burn. It’s what I reach for after a run instead of a sports drink.', who: 'Kofi A.', where: 'Seattle, WA · subscriber' },
  { n: 4, f: 'lime-ginger', text: 'Great with a splash of soda for a longer drink. The lime is bright without tasting like candy.', who: 'Rosa D.', where: 'Los Angeles, CA · verified buyer' },
  { n: 5, f: 'cherry-cola-bitters', text: 'Tastes like the cola I remember, with an anise edge. The darkest and best of the four.', who: 'Iris P.', where: 'Boulder, CO · verified buyer' },
  { n: 4, f: 'cherry-cola-bitters', text: 'Lovely after dinner. Slightly more bitter than I expected, which turned out to be the good part.', who: 'Owen G.', where: 'Spokane, WA · subscriber' },
];
// product pages show their own reviews only (none repeat the home page), including one honest middle score
const PDP_EXTRA = [
  { n: 3, f: 'blood-orange-yuzu', text: 'Good, but more bitter than I expected from an orange drink. Better ice-cold and with food than on its own.', who: 'Carla V.', where: 'Reno, NV · verified buyer', reply: { who: 'Ines, Tangent customer care', text: 'Thanks Carla, that’s fair. If it’s too dry for you, Cherry Cola Bitters is the roundest of the four. Reply to your order email and we’ll swap the rest of your box.' } },
  { n: 5, f: 'grapefruit-rosemary', text: 'Over ice with a squeeze of fresh grapefruit it’s the closest thing to a spritz I’ve had without the next morning.', who: 'Jules M.', where: 'Seattle, WA · subscriber' },
  { n: 4, f: 'lime-ginger', text: 'The ginger is properly hot. One on the bike ride home. I’d buy a bigger can.', who: 'Tom H.', where: 'Bend, OR · verified buyer' },
  { n: 3, f: 'cherry-cola-bitters', text: 'Love the anise, but it goes flat faster than the others once it warms up. Drink it fridge-cold.', who: 'Mina S.', where: 'Fresno, CA · verified buyer', reply: { who: 'Ines, Tangent customer care', text: 'You’re right, the cherry holds less fizz than the citrus ones. We’ve raised its carbonation for the next batch.' } },
];
export const reviewsFor = (handle) => {
  if (handle === 'variety') return [FLAVOUR_REVIEWS[0], FLAVOUR_REVIEWS[4], PDP_EXTRA[3]];
  return [...FLAVOUR_REVIEWS, ...PDP_EXTRA].filter((r) => r.f === handle).slice(0, 3);
};
export function notes(root, list = REVIEWS) {
  root.innerHTML = list.map((r) => `<figure class="note" data-reveal>
    <p class="sr-only">Rated ${r.n} out of 5</p>${stars(r.n)}
    <blockquote><p>${r.text}</p></blockquote>
    <figcaption>${r.who}<span>${r.where}</span></figcaption>
    ${r.reply ? `<div class="reply"><strong>Reply from ${r.reply.who}</strong>${r.reply.text}</div>` : ''}
  </figure>`).join('');
}

/* ---------------- social grid ---------------- */
export const UGC = [
  { img: 'feed-pour', alt: 'Grapefruit Rosemary poured over ice in a tall glass with a rosemary sprig, the can beside it on a marble bar', where: 'A home bar, Seattle', when: 'Thursday, 7 pm' },
  { img: 'feed-desk', alt: 'A hand holding a cold can of Blood Orange Yuzu over a desk in low afternoon sun, a laptop blurred behind', where: 'The desk', when: '4 pm' },
  { img: 'feed-ferry', alt: 'A can of Lime Ginger on a ferry railing, grey-green water and wooded hills behind', where: 'Bainbridge ferry', when: 'Saturday' },
  { img: 'feed-bar', alt: 'A can of Cherry Cola Bitters and a short glass over ice on a dark walnut table by candlelight', where: 'Walnut table', when: 'Friday, 9 pm' },
  { img: 'feed-picnic', alt: 'All four flavours in a canvas tote on a linen picnic blanket, sliced citrus around it', where: 'Laurelhurst Park', when: 'Sunday' },
];
export function ugc(root) {
  root.innerHTML = UGC.map((u, i) => `<figure class="fn fn-${i + 1}" data-reveal><img src="./img/${u.img}.webp" srcset="./img/${u.img}-400.webp 400w, ./img/${u.img}.webp 800w" sizes="${i ? '(max-width: 900px) 50vw, 24vw' : '(max-width: 900px) 100vw, 40vw'}" width="800" height="800" alt="${u.alt}" loading="lazy" decoding="async"><figcaption><span>${u.where}</span><span>${u.when}</span></figcaption></figure>`).join('');
}

/* ---------------- ingredient list ---------------- */
export function ingredientItems(f) {
  const shared = Object.fromEntries(SHARED_INGREDIENTS.map((x) => [x.key, x]));
  return [f.citrus, f.herb, shared.ashwagandha, shared.theanine, shared.water, shared.sugar];
}
export function ingredientList(ol, f, { expanded = false } = {}) {
  ol.innerHTML = ingredientItems(f).map((x, i) => `<li class="ing${expanded ? ' is-done is-active' : ''}" data-ing="${i}" data-name="${x.name}${i === 2 || i === 3 ? '*' : ''}" data-amount="${x.amount}" data-line="${x.line.replace(/"/g, '&quot;')}">
    <span class="ing-pic" aria-hidden="true"><img src="${ingURL(rowSprite(f, i))}" alt="" width="96" height="96" loading="lazy" decoding="async"></span>
    <span class="ing-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
    <p class="ing-name"><span>${x.name}${i === 2 || i === 3 ? '*' : ''}</span><span class="ing-amt">${x.amount}</span></p>
    <p class="ing-line">${x.line}</p></li>`).join('');
}
