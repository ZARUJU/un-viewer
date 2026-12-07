// @ts-check
import { defineConfig } from 'astro/config';
import sirv from 'sirv';

export default defineConfig({
  site: 'https://un-viewer.zaruju.org',
  output: 'static',
  trailingSlash: 'always',
  vite: {
    server: {
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/data/**', '**/*.xml'] },
    },
    plugins: [{
      name: 'local-pagefind-index',
      configureServer(server) {
        server.middlewares.use('/pagefind', sirv('dist/pagefind', { dev: true }));
      },
    }],
  },
});
