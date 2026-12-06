// Product catalogue. tools/export-data.mjs turns this into a Storefront API-shaped
// public/products.json and a Shopify-importable products.csv, so the static storefront and
// the Liquid theme describe exactly the same store.
import { FLAVOURS, PACKS, SUB_DISCOUNT } from './flavours.js';

export const SELLING_PLANS = [
  { id: 'gid://shopify/SellingPlan/1001', name: 'Every 2 weeks', weeks: 2 },
  { id: 'gid://shopify/SellingPlan/1002', name: 'Every 4 weeks', weeks: 4, default: true },
  { id: 'gid://shopify/SellingPlan/1003', name: 'Every 6 weeks', weeks: 6 },
];

let vid = 4400;
const variantsFor = (handle) => PACKS.map((p) => ({
  id: `gid://shopify/ProductVariant/${++vid}`,
  sku: `TT-${handle.split('-').map((w) => w[0].toUpperCase()).join('')}-${p.size}`,
  title: p.label,
  pack: p.size,
  price: p.price,
  perCan: +(p.price / p.size).toFixed(2),
  available: true,
  // sample inventory; the theme reads variant.inventory_quantity
  stock: { 'cherry-cola-bitters': { 24: 7 }, 'lime-ginger': { 6: 9 } }[handle]?.[p.size] ?? 120,
}));

export const PRODUCTS = [
  ...FLAVOURS.map((f, i) => ({
    id: `gid://shopify/Product/${8100 + i}`,
    handle: f.handle,
    title: f.name,
    type: 'Sparkling tonic',
    flavour: f.handle,
    description: `${f.notes} 12 fl oz cans, 25 calories, 3 g sugar, 150 mg ashwagandha and 100 mg L-theanine in each.`,
    tags: ['tonic', 'adaptogen', 'vegan', 'non-gmo', f.taste[0].toLowerCase(), ...([['bestseller'], [], [], ['back-in-stock']][i])],
    variants: variantsFor(f.handle),
    subscribable: true,
    rating: [4.8, 4.7, 4.6, 4.7][i],
    reviews: [712, 488, 531, 409][i],
  })),
  {
    id: 'gid://shopify/Product/8110',
    handle: 'variety',
    title: 'Variety pack',
    type: 'Sparkling tonic',
    flavour: 'variety',
    description: 'Three cans of every flavour. The easiest way to find your favourite before you subscribe.',
    tags: ['tonic', 'variety', 'bestseller'],
    variants: variantsFor('variety-pack').slice(1),
    subscribable: true,
    rating: 4.7,
    reviews: 2140,
  },
  {
    id: 'gid://shopify/Product/8120',
    handle: 'build-a-box',
    title: 'Build-a-box (12 cans)',
    type: 'Bundle',
    flavour: 'mix',
    description: 'Pick any 12 cans across the four flavours. Same $3.00 a can as a 12-pack.',
    tags: ['bundle', 'custom'],
    variants: [{ id: 'gid://shopify/ProductVariant/4500', sku: 'TT-BOX-12', title: '12 cans', pack: 12, price: 36, perCan: 3, available: true }],
    subscribable: true,
    rating: 4.8,
    reviews: 166,
  },
  {
    id: 'gid://shopify/Product/8130',
    handle: 'can-glass',
    title: 'The can glass',
    type: 'Accessory',
    flavour: null,
    description: '16 oz glass shaped like a can, with the tangent mark etched near the base. Dishwasher safe.',
    tags: ['accessory', 'glassware'],
    variants: [{ id: 'gid://shopify/ProductVariant/4600', sku: 'TT-GLASS', title: 'Single glass', pack: 1, price: 14, perCan: 14, available: true, stock: 38 }],
    subscribable: false,
    rating: 4.9,
    reviews: 94,
  },
  {
    id: 'gid://shopify/Product/8135',
    handle: 'mystery-box',
    title: 'The mystery box',
    type: 'Reward',
    flavour: null,
    description: 'Comes free with orders of $80 or more and is not sold on its own. A sealed box with a test-batch can that isn’t out yet and one small thing we like this month. It changes monthly.',
    tags: ['reward', 'gift', 'hidden'],
    variants: [{ id: 'gid://shopify/ProductVariant/4650', sku: 'TT-MYSTERY', title: 'Sealed box', pack: 1, price: 0, compare: 24, perCan: 0, available: true, stock: 140 }],
    subscribable: false,
    rating: 4.9,
    reviews: 57,
  },
  {
    id: 'gid://shopify/Product/8140',
    handle: 'sampler',
    title: '4-can sampler',
    type: 'Sparkling tonic',
    flavour: 'variety',
    description: 'One can of each flavour, for $14. The low-commitment way to find your favourite. Shipping is free when you add it to any order over $45.',
    tags: ['tonic', 'sampler', 'starter'],
    variants: [{ id: 'gid://shopify/ProductVariant/4700', sku: 'TT-SAMPLER-4', title: '4 cans', pack: 4, price: 14, perCan: 3.5, available: true }],
    subscribable: false,
    rating: 4.7,
    reviews: 318,
  },
];

export const subPrice = (price) => +(price * (1 - SUB_DISCOUNT)).toFixed(2);
export const money = (n) => `$${n.toFixed(2)}`;
export const productByHandle = (h) => PRODUCTS.find((p) => p.handle === h);
// the cart line for a product's first (or given) variant
export const lineFor = (handle, pack) => {
  const p = productByHandle(handle), v = (pack && p.variants.find((x) => x.pack === pack)) || p.variants[0];
  return { key: `${handle}-${v.pack}`, title: p.title, detail: p.variants.length > 1 ? v.title : v.title, price: v.price, flavour: p.flavour, pack: v.pack, handle };
};
