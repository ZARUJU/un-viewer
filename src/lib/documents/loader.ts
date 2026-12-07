import { execFileSync } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseXml } from '../akn/parser';
import { metadata } from '../akn/metadata';
import type { Organ } from './languages';
import { sources } from './sources';

export function readDocument(file: string) {
  return parseXml(readFileSync(file, 'utf8'), file);
}

export interface Entry extends Omit<ReturnType<typeof metadata>, 'groups'> {
  file: string;
  source: string;
  organ: Organ;
}

export function loadEntries(sample: boolean): Entry[] {
  const entries: Entry[] = [];
  const paths = new Set<string>();
  for (const source of sources) {
    const base = join('data', source.repo);
    const revision = execFileSync('git', ['-C', base, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    const patterns = sample ? source.sample : source.files;
    const files = new Set<string>();
    for (const pattern of patterns) {
      const matches = globSync(pattern, { cwd: base, exclude: source.exclude });
      if (!matches.length) throw new Error(`No files for ${source.repo}/${pattern}`);
      for (const match of matches) files.add(match);
    }
    for (const relative of [...files].sort()) {
      const file = join(base, relative);
      try {
        const { groups: _groups, ...summary } = metadata(readDocument(file));
        if (paths.has(summary.path)) throw new Error(`Duplicate expression: ${summary.path}`);
        paths.add(summary.path);
        const path = relative.split(/[\\/]/).map(encodeURIComponent).join('/');
        entries.push({ ...summary, file, organ: source.organ, source: `https://github.com/UNxml/${source.repo}/blob/${revision}/${path}` });
      } catch (cause) { throw new Error(`Cannot index ${file}`, { cause }); }
    }
  }
  return entries.sort((a, b) => b.date.localeCompare(a.date) || a.path.localeCompare(b.path));
}
