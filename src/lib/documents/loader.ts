import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseXml } from '../akn/parser';
import { metadata } from '../akn/metadata';
import type { Organ } from './languages';

const sources = [
  { repo: 'GAresolutions', organ: 'general-assembly', folders: ['78session'] },
  { repo: 'SCresolutions', organ: 'security-council', folders: ['2023', '2024'] },
] as const;
const directories = ['English', 'French', 'Spanish', 'Russian', 'Chinese', 'Arabic'];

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
  for (const { repo, organ, folders } of sources) {
    const base = join('data', repo);
    const revision = execFileSync('git', ['-C', base, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    for (const folder of folders) {
      for (const language of directories) {
        const dir = join(base, folder, language);
        for (const name of readdirSync(dir).sort()) {
          if (!name.endsWith('.xml')) continue;
          const example = /^(?:A_RES_78_(?:10|249)|S_RES_(?:2712|2720|2728))[-_]/.test(name);
          if (!example && (sample || folder === '2023' || (folder === '78session' && language !== 'English'))) continue;
          const file = join(dir, name);
          try {
            const { groups: _groups, ...summary } = metadata(readDocument(file));
            if (paths.has(summary.path)) throw new Error(`Duplicate expression: ${summary.path}`);
            paths.add(summary.path);
            const source = `https://github.com/UNxml/${repo}/blob/${revision}/${[folder, language, name].map(encodeURIComponent).join('/')}`;
            entries.push({ ...summary, file, source, organ });
          } catch (cause) { throw new Error(`Cannot index ${file}`, { cause }); }
        }
      }
    }
  }
  return entries.sort((a, b) => b.date.localeCompare(a.date) || a.path.localeCompare(b.path));
}
