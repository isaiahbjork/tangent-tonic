# Credits

- **Product photography:** generated in Google Flow (Nano Banana 2.1), using our own can renders as references so the
  labels match: four packshots, six feed photos and the can glass (web versions in `storefront/public/img/`). The
  current lockup was set on every can by `tools/remark.py`, and the glass carries its etched mark and 12 oz line from
  `tools/etch-glass.py`.
- **Ingredient cut-outs** (`storefront/public/ing/*.webp`, used in the pour, the ingredient rail, the flavour wall,
  the product page's "How it drinks" band and the ingredients page): cut out locally (Apple Vision) from free
  Unsplash photos, used under the Unsplash License. Sources, as `https://images.unsplash.com/photo-<id>`:
  - blood orange halves and wheels: `1597986935464-52e8620b7aa8`, `1712113500978-1ba35495953b`, `1668781943861-db28eb73e599`
  - orange / yuzu wheel: `1623445454607-83587d112334`
  - grapefruit halves and wheels: `1528826194825-a71b700fe80b`, `1529016383933-86cfd9416b16`
  - lime wheel: `1623445399252-7ab5243a6fd6`, `1739355991517-3845f81f6b06`
  - cherries: `1675584362304-1db534ecb5ce`, `1595806435200-a18ed4f63f21`
  - star anise: `1642255516075-6a9194060864`, `1642255487710-93529c00660e`
  - ginger: `1630623093145-f606591c2546`; rosemary: `1607721098274-e54cbfab475d`; tea shoot: `1656160234511-1d7e438cefd9`
  - dried roots (ashwagandha, gentian): `1681390366427-251f73066f84`, `1681390367143-9862b755cb5c`
  - sugar cubes: `1685967836908-7d3b4921a670` (an ice cube cut-out from `1737099950717-929f96f5419f` is in the folder but no longer shown)
  - the sparkling-water bubbles (`bubbles.webp`) are drawn in code, not photographed

  The photographers' names were not recorded when the files were downloaded; look them up from the IDs before
  crediting anyone by name.
- **4 pm / 9 pm photographs** (`storefront/public/img/moment-pm4*.webp`, `moment-pm9*.webp`; theme assets of the same
  name): free Unsplash photos used under the Unsplash License, cropped and lightly graded:
  `https://images.unsplash.com/photo-1503945438517-f65904a52ce6` (4 pm) and
  `https://images.unsplash.com/photo-1665422265873-ee82b042f337` (9 pm). Photographers' names not recorded.
- **Can, posters and the pour:** procedural three.js geometry with label artwork drawn in code
  (storefront/src/three/labels.js, storefront/src/art/botanicals.js); the posters, the mini cans, the tray lids
  (`tools/lids.mjs`) and the mystery box's "Test batch Nº 07" can (`tools/mystery-art.mjs`) are renders of that scene.
- **Map:** US state boundaries from the US Census Bureau cartographic boundary files, via the us-atlas package
  (ISC), projected with d3-geo (ISC) at build time.
- Fonts: Bricolage Grotesque (SIL OFL 1.1), DM Sans (SIL OFL 1.1) and Instrument Serif italic (SIL OFL 1.1),
  self-hosted from the @fontsource npm packages.
- three.js (MIT), GSAP (Standard no-charge licence), Lenis (MIT), Vite (MIT).
- Environment lighting: three.js RoomEnvironment (procedural, no HDRI download).
