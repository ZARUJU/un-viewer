import { languages } from './languages';
import { preferred, symbolKey, type Catalogue } from './index';
import type { Entry } from './loader';

// Only construct an official document URL from a recognizable UN document symbol.
function validSymbol(s: string) {
  return /^(?:A|S|E|ST|HRC|DP|UNEP)\/[A-Z0-9][A-Z0-9./()_-]*$/i.test(s) && !s.includes('..') && !s.includes('//');
}

export function officialUrl(symbol: string, entry: Entry) {
  const s = symbolKey(symbol);
  if (validSymbol(s)) return `https://docs.un.org/${languages[entry.lang].code}/${s}`;
}

export function resolve(href: string, entry: Entry, catalogue: Catalogue, ids: Set<string>) {
  const value = href.trim();
  const anchor = value.replace(/^#/, '');
  if (ids.has(anchor)) return '#' + encodeURIComponent(anchor);
  const [path, fragment] = value.split('#');
  const normalized = path.replace(/\/?$/, '/');
  const work = catalogue.works.get(normalized);
  const target = catalogue.expressions.get(normalized) ?? (work && preferred(work, entry.lang));
  if (target) return target.path + (fragment ? '#' + encodeURIComponent(fragment) : '');

  let symbol = symbolKey(value);
  if (!validSymbol(symbol)) {
    let url: URL;
    try { url = new URL(value); } catch { return; }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port) return;
    if (['undocs.org', 'www.undocs.org', 'docs.un.org'].includes(url.hostname)) {
      try { symbol = symbolKey(decodeURIComponent(url.pathname).replace(/^\/(?:[a-z]{2}\/)?/i, '')); }
      catch { return; }
    } else if (url.hostname === 'un.org' || url.hostname.endsWith('.un.org')) {
      url.protocol = 'https:';
      return url.href;
    } else return;
  }
  if (!validSymbol(symbol)) return;
  const editions = catalogue.symbols.get(symbol);
  return editions ? preferred(editions, entry.lang).path : officialUrl(symbol, entry);
}
