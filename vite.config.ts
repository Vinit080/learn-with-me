import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export function resolveBasePath(): string {
  const envBase = process.env.VITE_BASE_PATH?.trim();
  if (envBase) {
    const withLeading = envBase.startsWith('/') ? envBase : `/${envBase}`;
    return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
  }
  const repo = process.env.GITHUB_REPOSITORY?.trim() ?? '';
  const repoName = repo.split('/')[1];
  if (repoName && !repoName.endsWith('.github.io')) {
    return `/${repoName}/`;
  }
  return '/';
}

const base = resolveBasePath();

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'pwa-192.svg', 'pwa-512.svg'],
      manifest: {
        name: 'Ascend — Placement & Learning OS',
        short_name: 'Ascend',
        description:
          'Local-first personal placement preparation and learning OS for SDE I, backend and full-stack roles.',
        theme_color: '#0B1015',
        background_color: '#0B1015',
        display: 'standalone',
        start_url: base,
        scope: base,
        icons: [
          {
            src: 'pwa-192.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: 'pwa-512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,json}'],
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            urlPattern: /\/assets\/.*\.(wasm|data)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'ascend-wasm-runtime',
              expiration: {
                maxEntries: 8,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  worker: {
    format: 'es',
  },
  optimizeDeps: {
    exclude: ['@electric-sql/pglite'],
  },
});
