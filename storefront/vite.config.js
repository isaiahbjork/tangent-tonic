import { defineConfig } from 'vite';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

// Tiny include plugin: <!-- @include header --> pulls partials/header.html into every page.
const partials = () => ({
  name: 'partials',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      const re = /<!--\s*@include\s+([\w-]+)\s*-->/g;
      for (let i = 0; i < 4 && re.test(html); i++) {
        html = html.replace(re, (_, n) => readFileSync(resolve(__dirname, 'partials', n + '.html'), 'utf8'));
      }
      return html;
    },
  },
});

const pages = Object.fromEntries(readdirSync(__dirname).filter((f) => f.endsWith('.html') && !f.startsWith('_')).map((f) => [f.replace('.html', ''), resolve(__dirname, f)]));

export default defineConfig({
  base: './',
  plugins: [partials()],
  build: {
    target: 'es2020',
    rollupOptions: { input: pages },
    modulePreload: { polyfill: false },
  },
  server: { port: 4610 },
});
