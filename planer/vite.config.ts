/**
 * Build des Semesterplaners (Vue 3 + TypeScript).
 *   npm run dev    Entwicklungsserver (http://localhost:5180), holt die Stundenpläne live über den Proxy /planer-api
 *   npm run build  PWA nach dist/app (GitHub Pages: /planer/app/), die Stundenpläne aus web/public/daten/ (npm run daten)
 */
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';

const root = fileURLToPath(new URL('./web', import.meta.url));

export default defineConfig({
  root,
  base: './',
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icon.svg', 'icon-192.png'],
      manifest: {
        name: 'Semesterplaner',
        short_name: 'Planer',
        description: 'Module der Technik FHNW suchen, den Stundenplan fürs Semester zusammenstellen, Konflikte sehen und exportieren.',
        lang: 'de-CH',
        id: './',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f7f9f8',
        theme_color: '#2d6a4f',
        categories: ['education', 'productivity'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        // Die Stundenpläne (daten/*.json) bleiben draussen: Sie ändern sich, die App speichert sie selbst (src/data/cache.ts)
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  build: {
    outDir: fileURLToPath(new URL('./dist/app', import.meta.url)),
    emptyOutDir: true,
    target: 'es2022',
  },
  server: {
    port: 5180,
    fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] },
    // Die Modulplaner-API erlaubt keine Abrufe von fremden Seiten; beim Entwickeln leitet der Dev-Server weiter
    proxy: {
      '/planer-api': {
        target: 'https://modulplaner.technik.fhnw.ch',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/planer-api/, '/api'),
      },
    },
  },
});
