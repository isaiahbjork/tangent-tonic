// Flavour system: every colour on the site comes from here.
// Token roles (all pairs checked for WCAG AA in tools/contrast.mjs):
//   surface  big colour field (hero, cards)        onSurface  body text on surface
//   display  headline colour on surface             tint       pale section wash on cream
//   btn      primary button fill                    onBtn      primary button text
export const NEUTRAL = { cream: '#FFF8EC', ink: '#161210' };

export const FLAVOURS = [
  {
    handle: 'blood-orange-yuzu',
    liquid: { thin: '#FFB58A', deep: '#F0531F', foam: '#FFE9D6' }, // the tonic in the pour (src/three/liquid.js)
    name: 'Blood Orange Yuzu',
    short: 'Blood Orange',
    lines: ['BLOOD', 'ORANGE', 'YUZU'],
    base: '#FF6A3D', deep: '#7A1E12', pop: '#FFD23F',
    tokens: { surface: '#FF6A3D', onSurface: '#161210', display: '#161210', tint: '#FFE9C2', btn: '#7A1E12', onBtn: '#FFF8EC', ring: '#7A1E12', fruit: '#E2431F', fruit2: '#FFC531' },
    notes: 'Sharp blood orange up front, a floral yuzu finish, and a dry, bitter edge from gentian.',
    taste: ['Juicy', 'Floral', 'Dry finish'],
    // how it drinks, in order (product page)
    sips: ['Blood orange, sharp and juicy, like biting the wedge.', 'Yuzu comes up floral, more peel than juice.', 'Gentian dries it out. Nothing sweet hangs around.'],
    serve: 'Cold from the can, or over ice with a strip of orange peel.',
    botanicals: ['slice', 'yuzu'],
    citrus: { name: 'Blood orange + yuzu juice', amount: '4% juice', line: 'Cold-pressed in Valencia and Kōchi. Gives the colour and the snap.' },
    herb: { name: 'Gentian root', amount: 'bitters', line: 'The classic aperitivo bitter. Two drops of it make the sweetness unnecessary.' },
  },
  {
    handle: 'grapefruit-rosemary',
    liquid: { thin: '#FFD3D9', deep: '#F2708A', foam: '#FFF1F3' }, // the tonic in the pour (src/three/liquid.js)
    name: 'Grapefruit Rosemary',
    short: 'Grapefruit',
    lines: ['GRAPE', 'FRUIT', 'ROSEMARY'],
    base: '#FF8FA3', deep: '#2F4A2A', pop: '#FFE3E8',
    tokens: { surface: '#FF8FA3', onSurface: '#161210', display: '#2F4A2A', tint: '#FFE3E8', btn: '#2F4A2A', onBtn: '#FFE3E8', ring: '#2F4A2A', fruit: '#F25C78', fruit2: '#5E7F4E' },
    notes: 'Pink grapefruit pith, a resinous rosemary lift, and a long, clean bitterness.',
    taste: ['Tart', 'Herbal', 'Clean'],
    // how it drinks, in order (product page)
    sips: ['Pink grapefruit, pith and all. Tart before it’s anything else.', 'Rosemary lifts it, like a sprig rubbed between your fingers.', 'Long, clean and properly bitter.'],
    serve: 'A tall glass, a lot of ice, a rosemary sprig if you have one.',
    botanicals: ['slice', 'rosemary'],
    citrus: { name: 'Pink grapefruit juice', amount: '5% juice', line: 'Ruby grapefruit from the Rio Grande Valley. Tart first, then bitter.' },
    herb: { name: 'Rosemary extract', amount: 'botanical', line: 'Steam-distilled in small batches, so it reads as fresh sprig, not cough drop.' },
  },
  {
    handle: 'lime-ginger',
    liquid: { thin: '#F0F7C4', deep: '#A8C93A', foam: '#FBFFE8' }, // the tonic in the pour (src/three/liquid.js)
    name: 'Lime Ginger',
    short: 'Lime Ginger',
    lines: ['LIME', 'GINGER'],
    base: '#B7E34B', deep: '#1E3A1A', pop: '#F4FFD9',
    tokens: { surface: '#B7E34B', onSurface: '#161210', display: '#1E3A1A', tint: '#F1FCD2', btn: '#1E3A1A', onBtn: '#F4FFD9', ring: '#1E3A1A', fruit: '#7CBF2A', fruit2: '#D9A55B' },
    notes: 'Persian lime zest, real ginger heat that builds, and a squeeze of bitterness to close.',
    taste: ['Zesty', 'Warm', 'Bracing'],
    // how it drinks, in order (product page)
    sips: ['Lime zest, loud and bright.', 'Ginger heat that builds for a second or two.', 'A squeeze of bitterness closes it.'],
    serve: 'Ice cold with a lime wheel. Very good next to anything spicy.',
    botanicals: ['slice', 'ginger'],
    citrus: { name: 'Persian lime juice', amount: '4% juice', line: 'Pressed with the zest on, which is where most of the smell lives.' },
    herb: { name: 'Fresh ginger juice', amount: 'botanical', line: 'Peruvian ginger, pressed raw. Enough heat to notice, not enough to cough.' },
  },
  {
    handle: 'cherry-cola-bitters',
    liquid: { thin: '#C4533F', deep: '#3A0A12', foam: '#E9C9A6' }, // the tonic in the pour (src/three/liquid.js)
    name: 'Cherry Cola Bitters',
    short: 'Cherry Cola',
    lines: ['CHERRY', 'COLA', 'BITTERS'],
    base: '#8E1B2E', deep: '#1A0B0E', pop: '#F2C6A0',
    tokens: { surface: '#8E1B2E', onSurface: '#FFF8EC', display: '#F2C6A0', tint: '#F8E1CC', btn: '#1A0B0E', onBtn: '#F2C6A0', ring: '#1A0B0E', fruit: '#A3122A', fruit2: '#5A3420' },
    notes: 'Dark Montmorency cherry, a cola spice of star anise and kola nut, and a long bitter finish.',
    taste: ['Dark fruit', 'Spiced', 'Bitter'],
    // how it drinks, in order (product page)
    sips: ['Dark Montmorency cherry, sour before it’s sweet.', 'Cola spice: star anise and kola nut.', 'A long bitter finish, like the end of an amaro.'],
    serve: 'One big ice cube and an orange peel. The 9 pm one.',
    botanicals: ['cherries', 'anise'],
    citrus: { name: 'Tart cherry juice', amount: '5% juice', line: 'Montmorency cherries from northern Michigan. Dark, sour, a little almond.' },
    herb: { name: 'Kola nut + star anise', amount: 'cola spice', line: 'Our own cola blend, with no caramel colour and no phosphoric acid.' },
  },
];

export const byHandle = (h) => FLAVOURS.find((f) => f.handle === h) || FLAVOURS[0];

// Shared ingredients in every can (per 12 fl oz)
export const SHARED_INGREDIENTS = [
  { key: 'ashwagandha', name: 'Ashwagandha root extract', amount: '150 mg', line: 'A root used in Ayurvedic tradition for centuries. We use a standardised extract so every can carries the same amount.' },
  { key: 'theanine', name: 'L-theanine', amount: '100 mg', line: 'An amino acid found naturally in green tea leaves. Roughly what is in four cups of tea, with none of the caffeine.' },
  { key: 'water', name: 'Sparkling water', amount: '3.2 vol CO₂', line: 'Carbonated hard so the bitterness lands crisp. No sodium added.' },
  { key: 'sugar', name: 'Organic cane sugar', amount: '3 g', line: 'Just enough to round the edges. No stevia, no sucralose, no erythritol.' },
];

export const PACKS = [
  { size: 6, price: 19, label: '6-pack' },
  { size: 12, price: 36, label: '12-pack' },
  { size: 24, price: 68, label: '24-pack' },
];
export const SUB_DISCOUNT = 0.15;
export const FREE_SHIP = 45;
// cart rewards: one bar, three milestones (theme settings in the Shopify version)
export const TIERS = [
  { at: 45, label: 'Free shipping', short: 'Free shipping' },
  { at: 65, label: 'A free can glass', short: 'Free glass', gift: 'can-glass' },
  { at: 80, label: 'The mystery box', short: 'Mystery box', gift: 'mystery-box' },
  { at: 95, label: '10% off your order', short: '10% off', off: 0.1 },
];
// first-order code offered for an email; held for 15 minutes from the moment it is issued
export const FIRST_ORDER = { code: 'HELLO10', off: 0.1, holdMin: 15 };
export const BUNDLE_OFF = 0.1; // frequently bought together, all three
export const LOW_STOCK = 10; // only show stock lines at or below this
// days the warehouse doesn't ship (YYYY-MM-DD, Pacific)
export const HOLIDAYS = ['2026-12-25', '2027-01-01', '2027-05-31', '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24'];
