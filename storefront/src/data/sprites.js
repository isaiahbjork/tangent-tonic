// Photographed ingredients (cut out of free Unsplash photos, see CREDITS.md): which picture stands for
// what, per flavour. Used by the pour (three/pieces.js) and by the page (ingredient rail, flavour wall).
export const FLAVOUR_SPRITES = {
  'blood-orange-yuzu': { citrus: ['bo-half', 'bo-wheel', 'yuzu-wheel', 'bo-wheel-b'], herb: ['gentian', 'gentian-c', 'gentian-b'] },
  'grapefruit-rosemary': { citrus: ['gf-half', 'gf-wheel', 'gf-half-b', 'gf-wheel-b'], herb: ['rosemary', 'rosemary'] },
  'lime-ginger': { citrus: ['lime-wheel', 'lime-wheel', 'lime-wheel', 'lime-wheel'], herb: ['ginger', 'ginger'] },
  'cherry-cola-bitters': { citrus: ['cherries3', 'cherries2', 'cherries3', 'cherries2'], herb: ['anise', 'anise-b'] },
};
export const SHARED_SPRITES = { ashwa: ['ashwa', 'ashwa-c', 'ashwa-b'], leaf: ['leaf', 'leaf'], ice: ['ice', 'ice'], bubbles: ['bubbles'], sugar: ['sugar', 'sugar-b', 'sugar-c'] };
// the group that stands for each ingredient row (citrus, herb, ashwagandha, L-theanine, water, sugar)
export const ROW_GROUPS = ['citrus', 'herb', 'ashwa', 'leaf', 'bubbles', 'sugar'];
export const spritesOf = (f) => FLAVOUR_SPRITES[f.handle] || FLAVOUR_SPRITES['blood-orange-yuzu'];
export const groupSprites = (f, g) => spritesOf(f)[g] || SHARED_SPRITES[g];
export const ingURL = (n) => {
  const base = typeof window !== 'undefined' && window.Tangent?.ingBase;
  return base ? `${base}ing-${n}.webp` : `./ing/${n}.webp`;
};
export const rowSprite = (f, i) => groupSprites(f, ROW_GROUPS[i])[0];
