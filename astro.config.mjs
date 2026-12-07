// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import sirv from 'sirv';

export default defineConfig({
  site: 'https://un-viewer.zaruju.org',
  i18n: { defaultLocale: 'en', locales: ['en', 'ja'] },
  output: 'static',
  trailingSlash: 'always',
  integrations: [react()],
  vite: {
    server: {
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/data/**', '**/*.xml'] },
    },
    plugins: [tailwindcss(), {
      name: 'local-pagefind-index',
      configureServer(server) {
        server.middlewares.use('/pagefind', sirv('dist/pagefind', { dev: true }));
      },
    }],
  },
});
