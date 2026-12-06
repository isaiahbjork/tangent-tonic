import { defineConfig } from 'vite';
import { resolve } from 'node:path';
// Builds the three.js can + story into one minified ES module for theme/assets/tangent-3d.js.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: resolve(__dirname, '../theme/assets'),
    emptyOutDir: false,
    target: 'es2020',
    minify: 'esbuild',
    modulePreload: false,
    rollupOptions: {
      input: resolve(__dirname, 'src/theme-3d.js'),
      preserveEntrySignatures: 'exports-only',
      output: { format: 'es', entryFileNames: 'tangent-3d.js', inlineDynamicImports: true },
    },
  },
});
