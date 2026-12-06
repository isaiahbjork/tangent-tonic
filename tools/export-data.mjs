// catalog.js -> storefront/public/products.json (Storefront API shape) + ../products.csv (Shopify import)
import { writeFileSync } from 'node:fs';
import { PRODUCTS, SELLING_PLANS, subPrice } from '../storefront/src/data/catalog.js';
import { FLAVOURS, SHARED_INGREDIENTS } from '../storefront/src/data/flavours.js';
const fl = (h) => FLAVOURS.find((f) => f.handle === h);
const money = (n) => ({ amount: n.toFixed(2), currencyCode: 'USD' });

const json = { data: { products: { edges: PRODUCTS.map((p) => {
  const f = fl(p.flavour);
  return { node: {
    id: p.id, handle: p.handle, title: p.title, productType: p.type, vendor: 'Tangent Tonic', tags: p.tags,
    description: p.description, descriptionHtml: `<p>${p.description}</p>`,
    options: [{ name: 'Pack size', values: p.variants.map((v) => v.title) }],
    priceRange: { minVariantPrice: money(Math.min(...p.variants.map((v) => v.price))), maxVariantPrice: money(Math.max(...p.variants.map((v) => v.price))) },
    featuredImage: f ? { url: `img/pack-${f.handle}.webp`, altText: `A can of Tangent Tonic ${f.name}`, width: 800, height: 993 } : null,
    variants: { edges: p.variants.map((v) => ({ node: { id: v.id, sku: v.sku, title: v.title, availableForSale: v.available, quantityAvailable: v.stock ?? null, price: money(v.price), unitPrice: v.pack > 1 ? money(v.perCan) : null, unitPriceMeasurement: v.pack > 1 ? { measuredType: 'COUNT', quantityUnit: 'ITEM', referenceValue: 1 } : null, selectedOptions: [{ name: 'Pack size', value: v.title }] } })) },
    sellingPlanGroups: p.subscribable ? { edges: [{ node: { name: 'Subscribe & save', options: [{ name: 'Delivery every', values: SELLING_PLANS.map((s) => s.name) }], sellingPlans: { edges: SELLING_PLANS.map((s) => ({ node: { id: s.id, name: s.name, recurringDeliveries: true, priceAdjustments: [{ adjustmentValue: { adjustmentPercentage: 15 } }] } })) } } }] } : { edges: [] },
    metafields: f ? [
      ...['base', 'deep', 'pop'].map((k) => ({ namespace: 'tangent', key: k, type: 'color', value: f[k] })),
      { namespace: 'tangent', key: 'on_surface', type: 'color', value: f.tokens.onSurface },
      { namespace: 'tangent', key: 'display', type: 'color', value: f.tokens.display },
      { namespace: 'tangent', key: 'tint', type: 'color', value: f.tokens.tint },
      { namespace: 'tangent', key: 'button', type: 'color', value: f.tokens.btn },
      { namespace: 'tangent', key: 'on_button', type: 'color', value: f.tokens.onBtn },
      { namespace: 'tangent', key: 'fruit', type: 'color', value: f.tokens.fruit },
      { namespace: 'tangent', key: 'fruit_2', type: 'color', value: f.tokens.fruit2 },
      { namespace: 'tangent', key: 'label_lines', type: 'list.single_line_text_field', value: JSON.stringify(f.lines) },
      { namespace: 'tangent', key: 'botanicals', type: 'single_line_text_field', value: f.botanicals.join(',') },
      { namespace: 'tangent', key: 'short_name', type: 'single_line_text_field', value: f.short },
      { namespace: 'tangent', key: 'tasting_notes', type: 'multi_line_text_field', value: f.notes },
    ] : [],
    reviews: { rating: p.rating, count: p.reviews },
  } };
}) } } };
writeFileSync(new URL('../storefront/public/products.json', import.meta.url), JSON.stringify(json, null, 2));

// Shopify product CSV (2024+ format, metafield columns use "Label (product.metafields.ns.key)")
const mf = [['base', 'Base colour'], ['deep', 'Deep colour'], ['pop', 'Pop colour'], ['on_surface', 'Text on base'], ['display', 'Display colour'], ['tint', 'Tint'], ['button', 'Button colour'], ['on_button', 'Button text'], ['fruit', 'Fruit colour'], ['fruit_2', 'Fruit colour 2'], ['label_lines', 'Can label lines'], ['botanicals', 'Botanicals'], ['short_name', 'Short name'], ['tasting_notes', 'Tasting notes'], ['short_line', 'Short line (cart add-ons)']];
const SHORT_LINE = { 'can-glass': '16 oz, etched tangent mark', sampler: 'One can of each flavour', variety: 'Three of each flavour', 'mystery-box': 'Free with orders of $80+' };
const SITE = 'https://isaiahbjork.github.io/tangent-tonic/';
// photographed product images (Flow shoot, photos-incoming/), served from the site
const IMAGE = (p, f) => f ? [`${SITE}img/pack-${f.handle}.webp`, `A can of Tangent Tonic ${f.name} on a coloured paper backdrop with its fruit`]
  : p.handle === 'can-glass' ? [`${SITE}img/glass.webp`, 'The 16 oz can glass filled with sparkling tonic and ice']
  : p.handle === 'mystery-box' ? [`${SITE}img/mystery-box.webp`, 'An unreleased can labelled Test batch Nº 07']
  : p.handle === 'variety' || p.handle === 'sampler' ? [`${SITE}img/feed-picnic.webp`, 'All four flavours in a canvas tote on a picnic blanket'] : ['', ''];
const cols = ['Handle', 'Title', 'Body (HTML)', 'Vendor', 'Product Category', 'Type', 'Tags', 'Published', 'Option1 Name', 'Option1 Value', 'Variant SKU', 'Variant Grams', 'Variant Inventory Tracker', 'Variant Inventory Qty', 'Variant Inventory Policy', 'Variant Fulfillment Service', 'Variant Price', 'Variant Compare At Price', 'Variant Requires Shipping', 'Variant Taxable', 'Image Src', 'Image Position', 'Image Alt Text', 'SEO Title', 'SEO Description', 'Status',
  ...mf.map(([k, l]) => `${l} (product.metafields.tangent.${k})`)];
const esc = (v) => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
const rows = [cols];
for (const p of PRODUCTS) {
  const f = fl(p.flavour);
  p.variants.forEach((v, i) => {
    const first = i === 0;
    const meta = mf.map(([k]) => {
      if (!first) return '';
      if (k === 'short_line') return SHORT_LINE[p.handle] || '';
      if (!f) return '';
      return { base: f.base, deep: f.deep, pop: f.pop, on_surface: f.tokens.onSurface, display: f.tokens.display, tint: f.tokens.tint, button: f.tokens.btn, on_button: f.tokens.onBtn, fruit: f.tokens.fruit, fruit_2: f.tokens.fruit2, label_lines: JSON.stringify(f.lines), botanicals: f.botanicals.join(','), short_name: f.short, tasting_notes: f.notes }[k];
    });
    rows.push([p.handle, first ? p.title : '', first ? `<p>${p.description}</p>` : '', first ? 'Tangent Tonic' : '', first ? (p.type === 'Reward' ? 'Arts & Entertainment > Party & Celebration > Gift Giving' : p.type === 'Accessory' ? 'Home & Garden > Kitchen & Dining > Tableware > Drinkware' : 'Food, Beverages & Tobacco > Beverages > Soda') : '', first ? p.type : '', first ? p.tags.join(', ') : '', first ? (p.tags.includes('hidden') ? 'FALSE' : 'TRUE') : '',
      first ? (p.variants.length > 1 || v.title !== 'Default Title' ? 'Pack size' : 'Title') : '', v.title, v.sku, Math.round(v.pack * 390), 'shopify', v.stock ?? 500, 'deny', 'manual', v.price.toFixed(2), v.compare ? v.compare.toFixed(2) : '', 'TRUE', 'TRUE',
      first ? IMAGE(p, f)[0] : '', first && IMAGE(p, f)[0] ? 1 : '', first ? IMAGE(p, f)[1] : '',
      first ? `${p.title} | Tangent Tonic` : '', first ? p.description : '', first ? 'active' : '', ...meta]);
  });
}
writeFileSync(new URL('../products.csv', import.meta.url), rows.map((r) => r.map(esc).join(',')).join('\n') + '\n');
console.log('products.json + products.csv written:', PRODUCTS.length, 'products,', rows.length - 1, 'variant rows');
