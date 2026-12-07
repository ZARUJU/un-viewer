import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';

const root = 'dist';
const pages = new Set();
const pagesByLanguage = new Map();
let files = 0;
let bytes = 0;
let searchBytes = 0;
for (const item of await readdir(root, { recursive: true, withFileTypes: true })) {
  if (!item.isFile()) continue;
  const file = join(item.parentPath, item.name);
  const path = relative(root, file).split('\\').join('/');
  assert.ok(!/\.xml$/i.test(path), `XML source in build: ${path}`);
  const { size } = await stat(file);
  assert.ok(size <= 25 * 1024 ** 2, `Cloudflare asset too large: ${path}`);
  files++;
  bytes += size;
  if (path.startsWith('pagefind/')) searchBytes += size;
  if (path === 'index.html' || path.endsWith('/index.html')) pages.add(path);
  if (path.startsWith('akn/') && path.endsWith('/index.html')) {
    const html = await readFile(file, 'utf8');
    const lang = html.match(/<html lang="([^"]+)"/)?.[1];
    assert.ok(lang && html.includes('data-pagefind-body'), `Unindexable document: ${path}`);
    pagesByLanguage.set(lang, (pagesByLanguage.get(lang) || 0) + 1);
  }
}
for (const path of pages) {
  const counterpart = path.startsWith('ja/') ? path.slice(3) : 'ja/' + path;
  assert.ok(pages.has(counterpart), `Missing localized page: ${counterpart}`);
}
assert.ok(pagesByLanguage.size, 'No document pages generated');
const index = JSON.parse(await readFile(join(root, 'pagefind/pagefind-entry.json'), 'utf8'));
assert.deepEqual(Object.fromEntries(Object.entries(index.languages).map(([lang, v]) => [lang, v.page_count])), Object.fromEntries(pagesByLanguage));
const mib = n => (n / 1024 ** 2).toFixed(2);
console.log(`Verified ${files} assets (${mib(bytes)} MiB), including ${mib(searchBytes)} MiB of search files; zero XML files.`);
