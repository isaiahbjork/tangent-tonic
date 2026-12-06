import { $, $$ } from './main.js';
import { PRODUCTS, money, subPrice } from '../data/catalog.js';
import { MAP, STATES, project } from '../data/westmap.js';
import { FLAVOURS, byHandle, SHARED_INGREDIENTS } from '../data/flavours.js';
import { ingURL } from '../data/sprites.js';
import { addToCart, announce } from './cart.js';
import { crate } from './components.js';

const page = document.body.dataset.page;

/* ---------- shop ---------- */
if (page === 'shop') {
  // flavours first on their own colours, then the tray (double width), the packs, and the glass as a band
  const ORDER = ['blood-orange-yuzu', 'grapefruit-rosemary', 'lime-ginger', 'cherry-cola-bitters', 'build-a-box', 'variety', 'sampler', 'can-glass'];
  const lid = (h) => `<span class="mini-well"><img src="./posters/lid-${h}.webp" alt="" width="240" height="240" loading="lazy" decoding="async"></span>`;
  const cards = PRODUCTS.filter((p) => !p.tags.includes('hidden')).sort((a, b) => ORDER.indexOf(a.handle) - ORDER.indexOf(b.handle)).map((p) => {
    const f = byHandle(p.flavour);
    const isF = FLAVOURS.some((x) => x.handle === p.flavour);
    const v = p.variants.find((x) => x.pack === 12) || p.variants[0];
    const cat = isF ? 'flavour' : p.type === 'Accessory' ? 'accessory' : 'bundle';
    const href = p.handle === 'build-a-box' ? './build.html' : ['can-glass', 'sampler'].includes(p.handle) ? './product.html?f=variety#pairs-title' : `./product.html?f=${p.handle}`;
    const wide = p.handle === 'build-a-box' ? ' card--wide' : p.handle === 'can-glass' ? ' card--band' : '';
    const first = p.handle === ORDER[0];
    const media = isF
      ? `<div class="card-media card-media--photo" style="--c:${f.base}"><img src="./img/pack-${f.handle}.webp" srcset="./img/pack-${f.handle}-sm.webp 400w, ./img/pack-${f.handle}.webp 800w" sizes="(max-width: 480px) 90vw, (max-width: 1100px) 45vw, 300px" alt="" width="800" height="993" ${first ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></div>`
      : p.handle === 'can-glass'
        ? `<div class="card-media card-media--photo" style="--c:#F2E8D8"><img src="./img/glass.webp" alt="" width="600" height="745" loading="lazy" decoding="async"></div>`
        : p.handle === 'variety' ? `<div class="card-media card-media--photo" style="--c:#C9BFA6"><img src="./img/feed-picnic.webp" alt="" width="800" height="800" loading="lazy" decoding="async"></div>`
        : p.handle === 'build-a-box' ? `<div class="card-media card-media--tray"><div class="mini-tray">${[0, 1, 2, 3, 1, 2, 3, 0, 2, 3, 0, 1].map((i) => lid(FLAVOURS[i].handle)).join('')}</div></div>`
        : `<div class="card-media card-media--kraft"><div class="line-up line-up--card">${FLAVOURS.map((x, i) => `<img src="./posters/can-${x.handle}-480.webp" alt="" width="480" height="576" loading="lazy" style="--i:${i}">`).join('')}</div></div>`;
    // badges come from tags (and real stock), never invented, and only where they mean something
    const badge = p.tags.includes('bestseller') ? '<span class="card-badge">Bestseller</span>' : p.tags.includes('back-in-stock') ? '<span class="card-badge">Back in stock</span>' : p.tags.includes('starter') ? '<span class="card-badge">Start here</span>' : '';
    const blurb = { 'build-a-box': 'Twelve cans, any mix. Pick them one by one.', variety: 'Three of each flavour.', sampler: 'One of each, to find your favourite.', 'can-glass': 'A 16 oz glass with a pour line etched at 12 oz, so the whole can fits with ice. Free with orders over $65.' }[p.handle];
    return `<li class="card${wide}" data-cat="${cat}">${media.replace(/<\/div>$/, badge + '</div>')}
      <div class="card-body"><h3><a href="${href}">${p.title}</a></h3>${blurb ? `<p class="card-blurb">${blurb}</p>` : ''}
      <p class="card-meta"><span>${money(v.price)} · ${v.pack > 1 ? `${money(v.perCan)} a can` : 'each'}</span><span>★ ${p.rating} (${p.reviews.toLocaleString()})</span></p>
      ${isF || ['variety', 'can-glass', 'sampler'].includes(p.handle) ? `<button type="button" class="btn btn-ghost" data-add="${p.handle}">Quick add<span class="sr-only"> ${p.title}</span></button>` : `<a class="btn btn-ghost" href="${href}" style="position:relative;z-index:1">Start building</a>`}</div>
    </li>`;
  });
  const grid = $('[data-grid]');
  grid.innerHTML = cards.join('');
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (!b) return;
    const p = PRODUCTS.find((x) => x.handle === b.dataset.add);
    const v = p.variants.find((x) => x.pack === 12) || p.variants[0];
    addToCart({ key: `${p.handle}-${v.pack}`, title: p.title, detail: v.title, price: v.price, flavour: p.flavour === null ? null : p.flavour, handle: p.handle, pack: v.pack });
  });
  $('[data-filters]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-filter]');
    if (!b) return;
    $$('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    let n = 0;
    $$('.card', grid).forEach((c) => { const on = b.dataset.filter === 'all' || c.dataset.cat === b.dataset.filter; c.hidden = !on; n += on; });
    $('[data-empty]').hidden = n > 0;
    $('[data-result-count]').textContent = `${n} product${n === 1 ? '' : 's'} shown`;
  });
}

/* ---------- build ---------- */
if (page === 'build') crate($('[data-box]'), { prefill: 8 });

/* ---------- ingredients ---------- */
if (page === 'ingredients') {
  const shared = Object.fromEntries(SHARED_INGREDIENTS.map((x) => [x.key, x]));
  // in pouring order, numbered like the beats of the pour on the home page
  const blocks = [
    { art: 'slice', short: 'Citrus', eyebrow: 'Citrus · 4–5% juice', title: 'Real juice, pressed with the peel', body: 'Each flavour gets its own fruit: blood orange and yuzu, ruby grapefruit, Persian lime, or Montmorency cherry. We press with the peel on because that’s where the bitter oils are. It’s also why the colour of the can matches what’s inside.', extra: FLAVOURS.map((f) => `${f.short}: ${f.citrus.name.toLowerCase()}`).join(' · ') },
    { art: 'bitters', short: 'Bitters', eyebrow: 'Botanicals · bitters', title: 'Bitterness does the work sugar usually does', body: 'Gentian root, rosemary, fresh ginger, kola nut and star anise. A little bitterness makes a drink taste finished, which is why we can stop at 3 g of sugar.' },
    { art: 'ashwagandha', short: 'Ashwagandha', eyebrow: `Ashwagandha · ${shared.ashwagandha.amount}`, title: 'A root with a long history', body: `${shared.ashwagandha.line} We use a root-only extract, tested by a third-party lab for every batch, and print the amount on the can. Research on ashwagandha is ongoing and we don’t make medical claims about it.*` },
    { art: 'teaLeaf', short: 'L-theanine', eyebrow: `L-theanine · ${shared.theanine.amount}`, title: 'The calm part of a cup of tea', body: `${shared.theanine.line} It’s made by fermentation, not extracted from tea, so there’s no caffeine riding along.*` },
    { art: 'bubbles', short: 'Sparkling water', eyebrow: `Sparkling water · ${shared.water.amount}`, title: 'Carbonated hard', body: shared.water.line + ' Filtered Bull Run water from Portland, carbonated cold so the bubbles stay small.' },
    { art: 'sugar', short: 'Cane sugar', eyebrow: `Organic cane sugar · ${shared.sugar.amount}`, title: 'A little sugar, on purpose', body: shared.sugar.line + ' 3 g is about a teaspoon’s worth across the whole can.' },
  ];
  // photographs, not drawings: the same cut-out ingredients that fly in the pour
  const PICS = { slice: ['bo-half', 'lime-wheel'], bitters: ['gentian', 'anise'], ashwagandha: ['ashwa-c', 'ashwa'], teaLeaf: ['leaf'], bubbles: ['bubbles'], sugar: ['sugar', 'sugar-b', 'sugar-c'] };
  // the first row's cut-outs are the page's largest paint: load them straight away, the rest lazily
  const pics = (k, first) => `<div class="art ing-pics" aria-hidden="true">${PICS[k].map((n, i) => `<img src="${ingURL(n)}" alt="" style="--i:${i}" ${first ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`).join('')}</div>`;
  const nn = (i) => String(i + 1).padStart(2, '0');
  $('[data-ing-blocks]').innerHTML = blocks.map((b, i) => `<article class="ing-block" id="ing-${i + 1}" data-reveal>${pics(b.art, i === 0)}<div class="ing-copy"><p class="ing-n" aria-hidden="true">${nn(i)}</p><p class="amt">${b.eyebrow}</p><h2>${b.title}</h2><p>${b.body}</p>${b.extra ? `<p class="field-hint" style="margin-top:12px">${b.extra}</p>` : ''}</div></article>`).join('');
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('is-in')));
  $$('.ing-block').forEach((b) => io.observe(b));
}

/* ---------- stores ---------- */
if (page === 'stores') {
  // the band carries the West's outline, stroke only, the stocked states a little heavier
  const coast = $('[data-band-coast]');
  if (coast) {
    coast.setAttribute('viewBox', `0 0 ${MAP.w} ${MAP.h}`);
    coast.innerHTML = STATES.map((st) => `<path d="${st.d}"${st.stocked ? ' class="on"' : ''}/>`).join('');
  }
  const S = [
    ['Alder Street Market', 'Portland, OR', '97205', -122.68, 45.52, 'Open until 10 pm', ['All 4 flavours', 'Cold case']],
    ['Fernhill Co-op', 'Portland, OR', '97211', -122.64, 45.57, 'Open until 9 pm', ['All 4 flavours']],
    ['Halcyon Grocery', 'Seattle, WA', '98122', -122.31, 47.61, 'Open until 11 pm', ['Cold case']],
    ['Pier 9 Provisions', 'Seattle, WA', '98121', -122.35, 47.62, 'Open until 8 pm', ['All 4 flavours']],
    ['Northlight Café', 'Tacoma, WA', '98403', -122.45, 47.25, 'Open until 6 pm', ['By the can']],
    ['Riverbend Natural Foods', 'Spokane, WA', '99201', -117.42, 47.66, 'Open until 9 pm', ['Variety packs']],
    ['Willamette Pantry', 'Eugene, OR', '97401', -123.09, 44.05, 'Open until 9 pm', ['All 4 flavours']],
    ['High Desert Mercantile', 'Bend, OR', '97701', -121.31, 44.06, 'Open until 8 pm', ['Cold case']],
    ['Tamarack Market', 'Boise, ID', '83702', -116.2, 43.62, 'Open until 9 pm', ['Variety packs']],
    ['Lakeshore Grocer', 'Oakland, CA', '94610', -122.25, 37.81, 'Open until 10 pm', ['All 4 flavours', 'Cold case']],
    ['Mission Corner Store', 'San Francisco, CA', '94110', -122.42, 37.75, 'Open 24 hours', ['By the can']],
    ['Capitol Co-op', 'Sacramento, CA', '95816', -121.47, 38.57, 'Open until 9 pm', ['All 4 flavours']],
    ['Seabright Market', 'Santa Cruz, CA', '95062', -122.01, 36.97, 'Open until 9 pm', ['Cold case']],
    ['Echo Park Provisions', 'Los Angeles, CA', '90026', -118.26, 34.08, 'Open until 11 pm', ['All 4 flavours', 'Cold case']],
    ['Venice Daily', 'Los Angeles, CA', '90291', -118.47, 33.99, 'Open until 10 pm', ['By the can']],
    ['North Park Grocery', 'San Diego, CA', '92104', -117.13, 32.75, 'Open until 10 pm', ['Variety packs']],
    ['Larimer Fine Foods', 'Denver, CO', '80205', -104.98, 39.75, 'Open until 9 pm', ['All 4 flavours']],
    ['Pearl Street Pantry', 'Boulder, CO', '80302', -105.28, 40.02, 'Open until 8 pm', ['Cold case']],
  ];
  const pin = (s) => project(s[3], s[4]);
  const statesSVG = STATES.map((st) => `<path d="${st.d}" class="st${st.stocked ? ' is-stocked' : ''}"/>`).join('')
    + STATES.map((st) => `<text x="${st.c[0]}" y="${st.c[1]}" class="st-label${st.stocked ? ' is-stocked' : ''}">${st.id}</text>`).join('');
  const draw = (list) => {
    $('[data-map]').innerHTML = `<svg viewBox="0 0 ${MAP.w} ${MAP.h}" role="img" aria-label="Map of the western United States: stocked in Washington, Oregon, California, Idaho and Colorado, with ${list.length} store pins">
      <rect width="${MAP.w}" height="${MAP.h}" class="sea"/>
      <g class="states">${statesSVG}</g>
      <text x="40" y="${MAP.h - 150}" class="sea-label">Pacific<tspan x="40" dy="18">Ocean</tspan></text>
      <g class="pins">${list.map((s) => { const [x, y] = pin(s); return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="9" class="pin-halo"/><circle r="4.5" class="pin-dot"/></g>`; }).join('')}</g>
      <g class="map-key" transform="translate(${MAP.w - 190} ${MAP.h - 64})"><rect width="12" height="12" rx="2" class="st is-stocked"/><text x="20" y="11">Stocked</text><circle cx="110" cy="6" r="4.5" class="pin-dot"/><text x="122" y="11">Store</text></g>
    </svg>`;
    $('[data-stores]').innerHTML = list.map((s) => `<li class="store"><h3>${s[0]}</h3><p class="store-dist">${s[5]}</p><p>${s[1]} ${s[2]}</p><p></p><div class="tags">${s[6].map((t) => `<span>${t}</span>`).join('')}</div></li>`).join('');
    $('[data-store-count]').textContent = list.length ? `Showing ${list.length} of 600+ stores` : '';
    $('[data-store-empty]').hidden = list.length > 0;
  };
  draw(S);
  const run = () => { const q = $('#store-q').value.trim().toLowerCase(); draw(S.filter((s) => !q || `${s[0]} ${s[1]} ${s[2]}`.toLowerCase().includes(q))); };
  $('[data-store-search]').addEventListener('submit', (e) => { e.preventDefault(); run(); });
  $('#store-q').addEventListener('input', run);
}

/* ---------- faq: wholesale form ---------- */
if (page === 'faq') {
  const form = $('[data-wholesale]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let first = null;
    $$('[required]', form).forEach((el) => {
      const bad = !el.checkValidity();
      el.setAttribute('aria-invalid', bad);
      if (bad && !first) first = el;
    });
    const msg = $('[data-form-msg]');
    if (first) { msg.textContent = 'A few required fields need a look. They’re outlined in red.'; first.focus(); return; }
    msg.textContent = 'Thanks, that’s everything we need. This form isn’t connected to an inbox yet, so nothing was sent.';
    form.reset();
  });
}

/* ---------- 404 ---------- */
if (page === 'notfound') $('[data-art404]').innerHTML = `<img class="art art404" src="./posters/can-${document.documentElement.dataset.flavour || 'blood-orange-yuzu'}-480.webp" alt="" width="480" height="576">`;
