# Tangent Tonic

A custom Shopify Online Store 2.0 theme and storefront for a sparkling bitter tonic in four flavours. Pick a flavour and a procedural three.js can rolls over to its new label while the whole store recolours. Scroll, and the can drops onto a ledge, pops its lid and pours its ingredients and a real liquid into a can that waits below.

![Switching flavours rolls the can and recolours the page, then the can tips and pours its ingredients and the tonic into the catch can](docs/scroll.gif)

**Case study (71 s)** · click the frame to play

[![Tangent Tonic case study video, 71 seconds](docs/case-study-poster.jpg)](https://isaiahbjork.github.io/tangent-tonic/case-study.mp4)

**Live site:** https://isaiahbjork.github.io/tangent-tonic/

**Live Shopify store:** https://tangent-tonic-demo.myshopify.com (password: rtaoye) · test payments: card number 1, any future expiry, any CVC

## What's inside

- **The flip.** The flavour switch rolls the 3D can to its new label with a GSAP timeline, swapping the label mid-roll, while the colour tokens (`--surface`, `--display`, `--btn`, …) tween across the page. The choice lives in `?f=` and localStorage and is painted before first paint, so there is never a flash of the wrong flavour.
- **Spring and pop-open.** On the first scroll the hero can is tossed onto a ledge (squash and a puff), the tab lifts and the lid pops with a burst of fizz.
- **The fill.** The can tips and pours. Each flavour's photographed ingredients tumble along an arc, one at a time in list order, and the tonic falls in a stream into the catch can and rises to rest below the lip. A numbered beat names each ingredient as it leaves the can.
- **Build a crate.** A kraft tray of 12 wells with rendered lids. Use −/+ per flavour, tap a lid to take a can out, or fill with an even mix. The tray adds to the cart as one bundle with a `Mix` line property.
- **The states map.** The store finder draws real western-state outlines (US Census boundaries, conic equal-area), shades the stocked states and pins each store at its real coordinates. The theme renders the same map from store blocks.
- **Branding.** A disc and one line that touches it once: the can stands on the touch point, and the mark is a ring touched by a line. The labels are drawn in code from SVG botanicals, with a wraparound ribbon, a nutrition panel, a barcode and a condensation normal map.
- **Upsells that fit.** One rewards bar runs from free shipping ($45) to a free can glass ($65), a mystery box ($80) and 10% off ($95), and the gifts are added and removed through the AJAX cart. There is also a 6 → 12-pack subscription nudge, a "frequently bought together" row, and a sampler downsell when a 12-pack is removed.

## Screens

| Desktop | |
|---|---|
| ![Hero](docs/screens/desktop-1.jpg) | ![Flavour wall](docs/screens/desktop-2.jpg) |
| ![Build a crate](docs/screens/desktop-3.jpg) | ![Product page](docs/screens/desktop-4.jpg) |

| Mobile | | | |
|---|---|---|---|
| ![Hero](docs/screens/mobile-1.jpg) | ![Flavours](docs/screens/mobile-2.jpg) | ![Build a crate](docs/screens/mobile-3.jpg) | ![Store finder](docs/screens/mobile-4.jpg) |

## Repository layout

| Path | What |
|---|---|
| `theme/` | The Shopify theme: `layout/`, `sections/` (25, each with a schema), `snippets/`, JSON `templates/`, `config/`, `locales/`, `assets/` |
| `storefront/` | The Vite source shared by the theme and the GitHub Pages storefront: `src/three/` (can, labels, pour, liquid shaders), `src/js/`, `src/data/` (flavours and catalog) |
| `tools/` | Theme assembly, catalog export, posters rendered from the 3D scene, the map generator, Theme Check, the store setup script, the pre-launch sample clean-up (`clear_sample_content.py`), and QA scripts for contrast and scroll stability |
| `products.csv` | The Shopify product import, generated from the same catalog as the storefront |
| `docs/shopify-store.md` | How the live store is set up: metafields, products, collections, pages, menus, discounts, shipping |

## Stack

Shopify Liquid (OS 2.0 sections, blocks and JSON templates), three.js r187 with custom GLSL shaders, GSAP and Lenis, all built with Vite 6. The store is set up through the Admin GraphQL API via the Shopify CLI.

## How it's built

- **Poster first, 3D on intent.** Every can view ships as a WebP poster rendered from the same scene (`tools/posters.mjs`). three.js (about 147 KB gzip) loads only on the first pointer move, touch, scroll or key press. The pour waits for a scroll and an IntersectionObserver.
- **The liquid is a shader, and it stays cheap.** `storefront/src/three/liquid.js` holds three small shaders recoloured per flavour, with no textures, render targets or transmission pass. The stream has a see-through core, carbonation specks that travel at fall speed and a wobble that grows with the fall. The surface has rings, a meniscus and a foam ring. The scene initialises only in view, caps DPR at 1.5 on phones and 2 on desktop, pauses off screen and in hidden tabs, compiles its shaders up front and falls back to a rendered poster for reduced motion or no WebGL.
- **No allocation per frame.** The liquid ribbon is rebuilt in place every frame, and the environment is a procedural RoomEnvironment (no HDRI download).
- **Real theme settings.** Reward thresholds, the dispatch cut-off and time zone, the holiday list and the low-stock threshold are all theme settings. Ratings read the standard `reviews.rating` metafields, subscriptions read `product.selling_plan_groups`, and payment reassurance uses `payment_terms`, `payment_button` and `shop.enabled_payment_types`.
- **Validated.** `tools/theme-check.mjs` runs Shopify Theme Check. Pushes to the store pass Shopify's stricter server validation (block name lengths, typed settings in JSON templates).
- **Locked drawers, steady focus.** The cart drawer pins `<body>` at its offset (it holds on iOS), pauses Lenis and carries `data-lenis-prevent`. `tools/scroll-stability.mjs` verifies that tabbing through the header and opening or closing the cart never moves the page, at 1440 and 390 px.
- **Reduced motion.** No 3D by default (a "View in 3D" button opts in), no roll, no smooth scroll. The ingredients story un-pins into a static list.

## Performance

Lighthouse 12.8, mobile, on the live storefront (measured 2026-12-05):

| Page | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| Home (median of 3) | 99 | 100 | 100 | 100 | 1.7 s | 10 ms | 0.002 |
| Product (2 runs) | 98, 98 | 100 | 100 | 100 | 2.4 s | 20–40 ms | 0 |

The 3D can, the pour and its liquid shaders cost nothing at load: they arrive after the first interaction.

## Before you launch

This store is set up as a showcase, so it ships with sample reviews, ratings, badges and other sample proof, marked illustrative in the footer. One command clears them before a real store opens:

```bash
python3 tools/clear_sample_content.py                                          # dry run: lists everything it would remove
python3 tools/clear_sample_content.py --push --store your-shop.myshopify.com   # clean the templates, clear the sample store data, push
```

It hides the sample review sections (the 4.7 score, the review notes and "In 600+ stores"), blanks the hero's rating line, drops the "600+" count and the sample stockists from the store finder, switches off the product-page Bestseller badge, and with `--store` removes the `bestseller` tag the setup script puts on products. `theme/` is left as it is: the cleaned copy goes to `build/theme-clean/`, and sections are hidden rather than deleted, so the store's own reviews app or real testimonials can take their place in the theme editor.

## Run locally

```bash
cd storefront && npm ci
npm run dev                                      # the storefront with Vite
npm run build                                    # dist/ for GitHub Pages, plus theme/assets/tangent-3d.js
cd ../tools && npm ci && node build-theme.mjs    # assemble theme/assets and zip the theme
```

On a store: `shopify theme dev --path theme --store <store>`, or upload the zip. `docs/shopify-store.md` covers products, metafields, discounts and menus, and `tools/shopify_setup.py` sets them up through the Admin API. `tools/deploy.sh` publishes `storefront/dist` to the `gh-pages` branch.

## Credits

The product photos were generated in Google Flow from our own can renders. The ingredient cut-outs and the "4 pm / 9 pm" photos are from Unsplash (Unsplash License). The state outlines come from US Census data via us-atlas. Bricolage Grotesque, DM Sans and Instrument Serif are SIL OFL. See [CREDITS.md](CREDITS.md).

Designed and built by [Isaiah Bjorklund](https://isaiahbjork.com).
