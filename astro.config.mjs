// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://un-viewer.zaruju.org',
  output: 'static',
  trailingSlash: 'always',
  vite: { server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/data/**', '**/*.xml'] } } },
});
