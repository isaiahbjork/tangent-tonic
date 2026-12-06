// Runs Shopify Theme Check (the same engine as `shopify theme check`) without a login.
import { themeCheckRun } from '@shopify/theme-check-node';
const root = new URL('../theme', import.meta.url).pathname;
const { offenses } = await themeCheckRun(root, undefined, () => {});
const sev = ['error', 'warning', 'info'];
for (const o of offenses) console.log(`${sev[o.severity] || o.severity}\t${o.check}\t${o.uri.split('/theme/')[1]}:${o.start?.line ?? ''}\t${o.message}`);
const counts = offenses.reduce((m, o) => ((m[sev[o.severity]] = (m[sev[o.severity]] || 0) + 1), m), {});
console.log('\nTOTAL', offenses.length, JSON.stringify(counts));
