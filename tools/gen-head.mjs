// Writes storefront/partials/head.html: meta, font preload, and a tiny blocking script that
// paints the saved (or ?f=) flavour's CSS variables before first paint, so there's no colour flash.
import { writeFileSync } from 'node:fs';
import { FLAVOURS } from '../storefront/src/data/flavours.js';
const m = {};
for (const f of FLAVOURS) { const t = f.tokens; m[f.handle] = [t.surface, t.onSurface, t.display, t.tint, t.btn, t.onBtn, t.ring, f.deep, f.pop, f.base, t.fruit, t.fruit2]; }
const keys = ['surface', 'on-surface', 'display', 'tint', 'btn', 'on-btn', 'ring', 'art-deep', 'art-pop', 'art-base', 'art-fruit', 'art-fruit2'];
const js = `(function(){var m=${JSON.stringify(m)},k=${JSON.stringify(keys)},h;try{h=localStorage.getItem("tt-flavour")}catch(e){}var q=new URLSearchParams(location.search).get("f");if(q&&m[q]){h=q;try{localStorage.setItem("tt-flavour",q)}catch(e){}}if(!m[h])h="blood-orange-yuzu";var r=document.documentElement;r.dataset.flavour=h;r.className+=" js";m[h].forEach(function(v,i){r.style.setProperty("--"+k[i],v)})})();`;
writeFileSync(new URL('../storefront/partials/head.html', import.meta.url), `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#FF6A3D">
<link rel="icon" href="./favicon.svg" type="image/svg+xml">
<link rel="preload" href="./fonts/bricolage-wdth.woff2" as="font" type="font/woff2" crossorigin>
<script>${js}</script>
`);
console.log('head.html written');
