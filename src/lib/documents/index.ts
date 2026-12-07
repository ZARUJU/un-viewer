import { loadEntries, type Entry } from './loader';

export function makeIndex(entries: Entry[]) {
  const works = new Map<string, Entry[]>();
  const expressions = new Map<string, Entry>();
  for (const entry of entries) {
    const editions = works.get(entry.work) ?? [];
    editions.push(entry);
    works.set(entry.work, editions);
    expressions.set(entry.path, entry);
    expressions.set(entry.expression.replace(/\/?$/, '/'), entry);
  }

  // Retain translated symbol variants within a Work, then reconcile Works with
  // inconsistent date segments using the representative document symbol.
  const recordsByKey = new Map<string, Entry[]>();
  const symbols = new Map<string, Entry[]>();
  for (const editions of works.values()) {
    const record = preferred(editions);
    const key = symbolKey(record.symbol) || record.work;
    const group = recordsByKey.get(key) ?? [];
    group.push(...editions);
    recordsByKey.set(key, group);
    for (const edition of editions) {
      if (edition.symbol) symbols.set(symbolKey(edition.symbol), group);
    }
  }
  const editionsOf = (entry: Entry) => symbols.get(symbolKey(entry.symbol)) ?? works.get(entry.work)!;
  const records = [...recordsByKey.values()].map(editions => preferred(editions));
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
