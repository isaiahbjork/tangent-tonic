// Pour pieces: photographed ingredients (cut out of free Unsplash photos, see CREDITS.md), drawn as
// textured cards that tumble a little as they fly. Photographs sit next to the rendered can far better
// than modelled fruit: same light, real texture, no low-poly tells.
import { Mesh, PlaneGeometry, MeshBasicMaterial, TextureLoader, SRGBColorSpace, DoubleSide, Vector3 } from 'three';

import { spritesOf, groupSprites, SHARED_SPRITES, ingURL } from '../data/sprites.js';

// longest side, in can radii (the can is 2 wide and ~3.2 tall)
const SIZE = {
  'bo-half': 1.45, 'bo-wheel': 1.35, 'bo-wheel-b': 1.3, 'yuzu-wheel': 1.2, 'gf-half': 1.6, 'gf-half-b': 1.6, 'gf-wheel': 1.5, 'gf-wheel-b': 1.5,
  'lime-wheel': 1.15, cherries3: 1.6, cherries2: 1.3, gentian: 1.7, 'gentian-b': 1.6, 'gentian-c': 1.5, rosemary: 2.1, ginger: 1.5,
  anise: 0.95, 'anise-b': 1.3, ashwa: 1.6, 'ashwa-b': 1.5, 'ashwa-c': 1.6, leaf: 1.25, ice: 0.95, sugar: 0.6, 'sugar-b': 0.6, 'sugar-c': 0.55,
};

const loader = new TextureLoader();
const cache = new Map();
function texture(name) {
  if (!cache.has(name)) {
    cache.set(name, new Promise((res) => loader.load(ingURL(name), (t) => { t.colorSpace = SRGBColorSpace; t.anisotropy = 4; res(t); }, undefined, () => res(null))));
  }
  return cache.get(name);
}
export function spriteNames(f) {
  const own = spritesOf(f);
  return [...new Set([...own.citrus, ...own.herb, ...SHARED_SPRITES.ashwa, ...SHARED_SPRITES.leaf, ...SHARED_SPRITES.sugar])];
}
export const preloadSprites = (f) => Promise.all(spriteNames(f).map(texture));

// The pour order, one ingredient at a time, so the beats on the page read 01 to 06 in step with the scroll.
// Each entry: [ingredient row, sprite group]
export const ORDER = [[0, 'citrus'], [0, 'citrus'], [0, 'citrus'], [1, 'herb'], [1, 'herb'], [2, 'ashwa'], [2, 'ashwa'], [3, 'leaf'], [3, 'leaf'], [4, 'fizz'], [4, 'fizz'], [5, 'sugar'], [5, 'sugar']];
export const ORDER_MOBILE = [[0, 'citrus'], [0, 'citrus'], [1, 'herb'], [1, 'herb'], [2, 'ashwa'], [2, 'ashwa'], [3, 'leaf'], [4, 'fizz'], [4, 'fizz'], [5, 'sugar']];

const plane = new PlaneGeometry(1, 1);
export function buildPieces(f, order) {
  const used = {};
  return order.map(([ing, group], n) => {
    const list = group === 'fizz' ? ['ice'] : groupSprites(f, group);
    const k = used[group] = (used[group] ?? -1) + 1;
    const name = list[k % list.length];
    const mat = new MeshBasicMaterial({ transparent: true, alphaTest: 0.03, depthWrite: false, side: DoubleSide, toneMapped: false, color: 0xf6f3ee });
    const mesh = new Mesh(plane, mat);
    mesh.visible = false;
    mesh.renderOrder = 2;
    const piece = { mesh, spec: { ing, kind: group }, index: n, name, size: SIZE[name] || 1.2, aspect: 1, ready: false };
    if (group === 'fizz') return piece;
    texture(name).then((t) => {
      if (!t) return;
      mat.map = t; mat.needsUpdate = true;
      piece.aspect = t.image.width / t.image.height;
      piece.ready = true;
    });
    return piece;
  });
}
// a card of the right proportions, longest side = s
export function sizePiece(pc, s, out = new Vector3()) {
  const a = pc.aspect;
  return a >= 1 ? out.set(s, s / a, 1) : out.set(s * a, s, 1);
}
