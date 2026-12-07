import { execFileSync } from 'node:child_process';
import type { Locale } from './i18n';

export const revision = (process.env.WORKERS_CI_COMMIT_SHA || execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' })).trim();

export function formattedDate(value: string, locale: Locale = 'en') {
  if (!value || value === '0001-01-01') return '';
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : locale, { dateStyle: 'long', timeZone: 'UTC' }).format(date);
}
