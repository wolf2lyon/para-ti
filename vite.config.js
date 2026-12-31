import { defineConfig } from 'vite';
// docs/ es la carpeta que publica GitHub Pages.
export default defineConfig({
  base: './',
  build: { outDir: 'docs', emptyOutDir: true, chunkSizeWarningLimit: 900 },
});
