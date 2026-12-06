# Push the Tangent theme to a real Shopify store

**Live Shopify store: https://tangent-tonic-demo.myshopify.com (password: rtaoye) · test payments: card number 1, any
future expiry, any CVC.**

## Setup summary (done 2026-12-05)

The theme is published on the development store `tangent-tonic-demo` as theme 190781489219 ("Tangent Tonic"), and
the store is set up the way section 4 below describes, by `tools/shopify_setup.py` (Admin GraphQL through
`shopify store execute`; re-runnable, it skips what exists):

| Step | What exists in the store |
|---|---|
| `defs` | 16 product metafield definitions in namespace `tangent` (colours, label lines, botanicals, short name, tasting notes, short line, ingredients), storefront-readable |
| `products` | 9 products from `products.csv` via `productSet`: four flavours (6 / 12 / 24-pack), variety pack, build-a-box, sampler, the can glass, the hidden mystery box; 18 variants with SKUs, prices, tracked stock at "Shop location", metafields and the packshot image |
| `publish` | every product on the Online Store publication |
| `collection` | manual collection `flavours` (the flavour switch order) |
| `pages` | `build-a-box`, `ingredients`, `stores`, `faq`, each with its template suffix |
| `menus` | `main-menu`, `footer-shop`, `footer-learn`, `footer` |
| `discounts` | Free can glass over $65 and Free mystery box over $80 (automatic Buy X Get Y, one per order, on the smart collection `rewards-eligible` = tonic + bundles), 10% off orders over $95 (automatic), code HELLO10 (10%, once per customer) |
| `shipping` | "Free shipping" at $0 for orders of $45 and over, in the default profile's Domestic zone (`deliveryProfileUpdate`) |
| `theme` | `themePublish` |

Theme settings (`config/settings_data.json`, pushed with the theme) point at the products and collection by handle:
flavour collection `flavours`, gift `can-glass`, mystery box `mystery-box`, exit and downsell `sampler`.
In admin (Chrome): Settings → Payments → test payment gateway activated; store name "Tangent Tonic".

Checked on the live store with Playwright: password page, home, product, build-a-box, add to cart from the product
page, the drawer and its rewards bar, two 12-packs → the glass is added and is free at checkout (total $72), and
Shopify checkout with the test gateway (`store-checkout.png`). No order was placed.

Not set up: subscriptions (need the free Shopify Subscriptions app; the CLI's access can't create selling plans), the
"Frequently bought together" 10% bundle saving (needs a Bundles app or a discount function), Shop Pay Installments
and express buttons (need Shopify Payments, which dev stores can't activate).

Checkout branding is set in the admin checkout editor (2026-12-06): the tangent wordmark as the logo (170 px), cream
#FFF8EC main area and header, tint #FFE9C2 order summary, deep red #7A1E12 buttons, links and header accent,
Bricolage Grotesque headings and DM Sans body.

Gift tiers are Buy X Get Y on purpose: an "amount off products" discount measures its minimum against the discounted
product alone, so a $14 glass would never reach $65.

## 1. Install the CLI (free, no login needed)

```bash
npm install -g @shopify/cli@latest
shopify version
```

## 2. Check the theme (already clean)

```bash
cd theme
shopify theme check          # same engine as tools/theme-check.mjs: 0 errors, 0 warnings
```

## 3. Log in and preview (needs the store)

```bash
shopify theme dev --store your-store.myshopify.com        # hot-reload preview, nothing published
shopify theme push --unpublished --store your-store.myshopify.com   # uploads as a new, unpublished theme
```

Or upload `theme.zip` in **Online Store → Themes → Add theme → Upload zip file**.

## 4. Store setup the theme expects

1. **Metafield definitions** (Settings → Custom data → Products), namespace `tangent`:

   | key | type | example |
   |---|---|---|
   | base, deep, pop | Color | #FF6A3D, #7A1E12, #FFD23F |
   | on_surface, display, tint, button, on_button, ring, fruit, fruit_2 | Color | see products.csv |
   | label_lines | List of single line text | ["BLOOD","ORANGE","YUZU"] |
   | botanicals | Single line text | slice,yuzu |
   | short_name | Single line text | Blood Orange |
   | tasting_notes | Multi-line text | … |
   | ingredients | Multi-line text | optional, shows in the product accordion |
   | short_line | Single line text | "One can of each flavour" (the one-liner on cart add-on rows) |

   Optional `nutrition.calories`, `nutrition.sugar_g`, `nutrition.carbs_g`, `nutrition.sodium_mg` (Integer).
   Ratings use Shopify's standard `reviews.rating` / `reviews.rating_count` (written by Judge.me, Okendo, etc.).

2. **Import products:** Products → Import → `products.csv` (9 products incl. the 4-can sampler, the can glass and
   the hidden mystery box, 18 variants, metafield columns and inventory included). Image URLs point at the
   photographed packshots on the live site.

3. **Collection:** create a manual collection with handle `flavours` holding the four flavour products
   (Theme settings → Flavours → Flavour collection). Its order is the order of the flavour switch.

4. **Subscriptions:** install a selling-plan app (Shopify Subscriptions is free). Create one plan group
   "Subscribe & save", 15% off, delivery every 2 / 4 / 6 weeks, on the four flavours, the variety pack and
   build-a-box. The product page and crate read `product.selling_plan_groups` automatically.

5. **Menus:** `main-menu` (Shop, Build a box, Ingredients, Find a store, FAQ), `footer-shop`, `footer-learn`, `footer`.

6. **Pages:** create pages with handles `faq`, `stores`, `build-a-box`, `ingredients` and assign the
   templates `page.faq`, `page.stores`, `page.build-a-box`, `page.ingredients`.

7. **Revenue layer (upsells, downsells, rewards).** Everything is in the theme editor; these admin pieces make
   the prices honest at checkout:

   | Feature | Theme setting | Create in admin (Discounts) |
   |---|---|---|
   | Rewards bar: free shipping | Theme settings → Shipping → Free shipping threshold ($45) | Shipping rate or free-shipping discount over $45 |
   | Rewards bar: free gift | Cart rewards → Free gift threshold ($65), Free gift product (`can-glass`) | Automatic "Buy X get Y" or amount-off-product discount: 100% off the can glass when the order is $65+, one per order. The theme adds and removes the gift line (`_gift` property) itself |
   | Rewards bar: mystery box | Cart rewards → Mystery box threshold ($80), Mystery box product (`mystery-box`, hidden, not for sale), offer card on/off, image, heading, text, button | Automatic discount: 100% off `mystery-box` at $80+, one per order. The theme adds and removes it (`_gift: mystery`) |
   | Rewards bar: 10% off | Cart rewards → Order discount threshold ($95) and label | Automatic order discount, 10% off at $95+ |
   | First-order code + honest hold | Cart rewards → Discount code `HELLO10`, 10%, hold 15 min | Code `HELLO10`, 10% off, "limit to one use per customer", eligible for first orders. The theme applies it with `/cart/update.js` and takes it off when the hold ends |
   | Bundle (Frequently bought together) | Product template → Bundle and add-ons → Bundle saving (10%) and two products | Automatic discount, 10% off when the three items are in the cart (or Shopify Bundles app) |
   | Exit offer | Cart rewards → Exit intent on, Cheaper way in (`sampler`) | Uses the customer form: emails land in Customers with tags `newsletter, exit-offer` |
   | Downsell on removal | Cart rewards → Downsell product (`sampler`), big pack = 12 cans; Cart drawer → Downsell line | – |
   | Post-add, gap fillers | Cart drawer → Suggest one add-on, Small add-ons that close the gap | – |
   | Complete it | Product template → Add-ons (product list). Leave empty to use complementary recommendations | Search & Discovery app → Recommendations → complementary products |
   | Low stock | Cart rewards → Show "only N left" at or below (10) | Track inventory on the variants (products.csv sets it) |
   | Badges | Product → Title block → tags `bestseller`, `back-in-stock` | Add the tags to products |
   | Installments | Cart rewards → Show "or 4 payments" | Settings → Payments → Shop Pay Installments on |
   | Shipping cutoff | Shipping → cutoff hour, time zone, days you don't ship | – |

8. **Checkout:** Settings → Checkout → Customer accounts "Optional" (guest checkout first, account after),
   phone number "Optional" (Baymard: 68% of shoppers don't want to give one).

## 5. What runs where

- `assets/theme.js` – vanilla module: flavour palette, AJAX cart drawer through the Section Rendering API
  (`/cart/add.js` and `/cart/change.js` with `sections=cart-drawer`), product form with selling plans,
  coverflow, crate builder (adds the bundle variant with a `Mix` line-item property), store filter,
  delivery-date countdown (time zone, weekends and holidays from settings), gift-with-purchase sync, post-add
  and downsell reveals, the first-order code hold (localStorage timestamp, never resets), Frequently bought
  together, complementary recommendations fallback, real low-stock line, bigger-pack nudge, recently viewed
  and the desktop exit-intent dialog.
- `assets/tangent-3d.js` – the three.js can and the page-wide pour (`mountPour`: the hero can drops into the
  "What's in the can" section and pours into the big can), loaded only after the first user interaction and
  never for `prefers-reduced-motion`. Built from `storefront/src/three` with
  `npm run build` (vite.theme.config.js).
- `assets/poster-*.webp` – the poster fallbacks (rendered from the same 3D scene).
