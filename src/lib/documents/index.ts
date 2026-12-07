import { loadEntries, type Entry } from './loader';

export function makeIndex(entries: Entry[]) {
  const works = new Map<string, Entry[]>();
  const symbols = new Map<string, Entry[]>();
  const expressions = new Map<string, Entry>();
  for (const entry of entries) {
    const editions = works.get(entry.work) ?? [];
    editions.push(entry);
    works.set(entry.work, editions);
    if (entry.symbol) {
      const key = symbolKey(entry.symbol);
      const translations = symbols.get(key) ?? [];
      translations.push(entry);
      symbols.set(key, translations);
    }
    expressions.set(entry.path, entry);
  }
  const editionsOf = (entry: Entry) => symbols.get(symbolKey(entry.symbol)) ?? works.get(entry.work)!;
  const records = [...new Set(entries.map(editionsOf))].map(group => preferred(group));
  return { entries, works, symbols, expressions, records, editionsOf };
}

export function symbolKey(symbol: string) {
  return symbol.replace(/\s+/gu, '').toUpperCase();
}

export function preferred(entries: Entry[], lang = 'eng') {
  return entries.find(e => e.lang === lang) ?? entries.find(e => e.lang === 'eng') ?? entries[0];
}

export type Catalogue = ReturnType<typeof makeIndex>;
let catalogue: Catalogue;
export function getCatalogue() {
  return catalogue ??= makeIndex(loadEntries(process.env.CORPUS_PROFILE === 'sample'));
}
