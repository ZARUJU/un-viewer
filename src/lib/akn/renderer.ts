import { AKN, child, elements, label, primaryDocument, type Element } from './parser';
import { officialUrl, resolve } from '../documents/resolver';
import type { Catalogue } from '../documents/index';
import type { Entry } from '../documents/loader';
import { localizedPath, translator, metadataLabel, type Locale } from '../i18n';

const escape = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const attr = (name: string, value?: string) => value ? ` ${name}="${escape(value)}"` : '';
const tags: Record<string, string> = {
  part: 'section', chapter: 'section', article: 'section', act: 'section', body: 'section',
  alinea: 'div', vote: 'span', outcome: 'span', quantity: 'span', organization: 'span',
  mod: 'div', quotedStructure: 'blockquote', embeddedStructure: 'div',
  block: 'div', date: 'span', docType: 'span', docketNumber: 'span',
  p: 'p', paragraph: 'section', subparagraph: 'section', title: 'section', section: 'section', container: 'div', content: 'div',
  point: 'div', num: 'span', formula: 'div', statement: 'section', doc: 'section', attachments: 'section', attachment: 'section',
  heading: 'h3', subheading: 'h4', crossHeading: 'h3', intro: 'div', wrapUp: 'div',
  list: 'div', sublist: 'div', blockList: 'div', item: 'div', listIntroduction: 'p',
  component: 'section', preface: 'section', preamble: 'section', mainBody: 'section', conclusions: 'section',
  table: 'table', tr: 'tr', td: 'td', th: 'th', tbody: 'tbody', thead: 'thead',
  i: 'em', b: 'strong', sup: 'sup', sub: 'sub', span: 'span', inline: 'span', decoration: 'span',
  docAuthority: 'span', docTitle: 'span', docNumber: 'span', docProponent: 'span', docStatus: 'span',
  docDate: 'span', location: 'span', session: 'span', event: 'span',
};
const sectionNames: Record<string, string> = {
  body: 'Articles', coverPage: 'Identification', preface: 'Preface', preamble: 'Preamble', mainBody: 'Operative paragraphs',
  conclusions: 'Conclusions', attachments: 'Annexes', components: 'Components', collectionBody: 'Collection',
};
export interface TocItem { id: string; title: string; depth: number; number?: string }

function outlineText(node: Element): string {
  if (node.name === 'authorialNote' || node.name === 'num') return '';
  return node.children.map(n => typeof n === 'string' ? n : outlineText(n)).join('');
}

function outlineLabel(node: Element, heading?: Element) {
  // A list's intro belongs to the parent paragraph. Its points have their own entries.
  const source = heading ?? child(node, 'content') ?? child(child(node, 'list'), 'intro')
    ?? child(node, 'intro') ?? child(node, 'p');
  if (!source) return '';
  const text = outlineText(source).replace(/\s+/gu, ' ').trim();
  const prefix = Array.from(text).slice(0, 82).join('');
  if (prefix === text) return text;
  const clipped = /^\s/u.test(text.slice(prefix.length)) ? prefix : prefix.replace(/\s+\S{1,18}$/u, '');
  return clipped.trimEnd() + '…';
}

// Some editions split one citation into adjacent links for the number, space and year.
function plainLink(node?: Element | string): node is Element {
  return typeof node === 'object' && node.namespace === AKN && node.name === 'a'
    && !!node.attrs.href && Object.keys(node.attrs).length === 1;
}

export function renderDocument(root: Element, entry: Entry, catalogue: Catalogue, locale: Locale = 'en') {
  const t = translator(locale);
  const primary = primaryDocument(root);
  const sections = [...elements(primary), ...elements(root).filter(n => n !== primary)].filter(n => n.name !== 'meta');
  const ids = new Set<string>();
  const assigned = new Map<Element, string>();
  const unknown = new Set<string>();
  const notes: { id: string; reference: string; marker: string; html: string }[] = [];
  const toc: TocItem[] = [];
  const related = new Map<string, string>();

  function assign(n: Element, base: string) {
    let id = base;
    let copy = 1;
    while (ids.has(id)) id = `${base}-${++copy}`;
    assigned.set(n, id);
    ids.add(id);
    return id;
  }
  function register(n: Element) {
    if (n.name === 'meta') return;
    if (n.attrs.eId) assign(n, n.attrs.eId);
    elements(n).forEach(register);
  }
  sections.forEach(register);

  function children(n: Element, depth: number): string {
    let html = '';
    for (let i = 0; i < n.children.length; i++) {
      let node = n.children[i];
      if (plainLink(node)) {
        let next = n.children[i + 1];
        let parts: Element['children'] | undefined;
        while (plainLink(next) && next.attrs.href === node.attrs.href) {
          parts ??= [...node.children];
          parts.push(...next.children);
          i++;
          next = n.children[i + 1];
        }
        if (parts) node = { ...node, children: parts };
      }
      html += typeof node === 'string' ? escape(node) : render(node, depth);
    }
    return html;
  }

  function render(n: Element, depth: number): string {
    const name = n.namespace === AKN ? n.name : n.qualifiedName;
    const a = n.attrs;
    let id = assigned.get(n);
    if (name === 'meta') return '';
    if (name === 'authorialNote') {
      const marker = a.marker || String(notes.length + 1);
      id ??= assign(n, `note-${notes.length + 1}`);
      const reference = assign(n, `ref-${id}`);
      notes.push({ id, reference, marker, html: children(n, depth) });
      return `<sup${attr('id', reference)}><a${attr('href', '#' + encodeURIComponent(id))} role="doc-noteref">${escape(marker)}</a></sup>`;
    }
    if (name === 'eol' || name === 'br') return `<br${attr('id', id)}>`;
    if (name === 'img') return `<span${attr('id', id)}>${escape(a.alt || '')}</span>`;
    if (['a', 'ref', 'documentRef'].includes(name)) {
      const href = resolve(a.href || '', entry, catalogue, ids);
      const text = children(n, depth) || escape(a.showAs || '');
      if (!href) return `<span${attr('id', id)}>${text}</span>`;
      const target = catalogue.expressions.get(href.split('#')[0]);
      if (!href.startsWith('#') && href !== entry.path) related.set(href, target?.symbol || label(n) || a.showAs || href);
      const original = target && (target.original ?? officialUrl(target.symbol, target));
      const targetName = target?.symbol || target?.title;
      const title = targetName && (locale === 'ja' ? targetName + ' を国連文書ビューアで読む' : `Read ${targetName} in UN Document Viewer`);
      const link = `<a${attr('id', id)}${attr('href', localizedPath(href, locale))}${attr('title', title)}>${text}</a>`;
      if (!target || !original) return link;
      return link + `<a class="citation-original" lang="${locale}" dir="ltr"${attr('href', original)}${attr('aria-label', t('UN original') + ' · ' + targetName)} data-pagefind-ignore>${t('UN original')} ↗</a>`;
    }
    // All markup, attribute names and CSS tokens are selected here, never copied from XML.
    const known = Object.hasOwn(tags, name);
    let tag = known ? tags[name] : 'span';
    if (name === 'p' && elements(n).some(c => c.name === 'mod' || c.name === 'embeddedStructure')) tag = 'div';
    if (!known) unknown.add(`{${n.namespace}}${name}`);
    const classes = known ? ['akn-' + name] : [];
    const emphasis = (a.class || '').split(/\s+/);
    if (name === 'span' && emphasis.includes('italic')) tag = 'em';
    if (name === 'span' && emphasis.includes('bold')) classes.push('bold');
    let extras = '';
    if (name === 'td' || name === 'th') {
      for (const key of ['colspan', 'rowspan']) if (/^[1-9]\d{0,2}$/.test(a[key] || '')) extras += attr(key, a[key]);
    }
    if (name === 'blockList' || name === 'list' || name === 'sublist') extras += ' role="list"';
    if (name === 'item' || name === 'point') extras += ' role="listitem"';
    const treatyDivision = ['part', 'chapter', 'article'].includes(name);
    const numbered = treatyDivision || ['paragraph', 'subparagraph', 'point', 'section', 'title'].includes(name);
    const number = label(child(n, 'num'));
    if (numbered && id && (depth <= 2 || treatyDivision)) {
      const heading = child(n, 'heading') ?? child(n, 'subheading');
      if (number || heading) toc.push({ id, number, title: outlineLabel(n, heading), depth: Math.min(depth, 2) });
    }
    const permalink = numbered && id ? `<a class="permalink" lang="${locale}"${attr('href', '#' + encodeURIComponent(id))}${attr('aria-label', locale === 'ja' ? (number || id) + ' へのリンク' : 'Link to ' + (number || id))} data-pagefind-ignore>#</a>` : '';
    return `<${tag}${attr('id', id)}${attr('class', classes.join(' '))}${extras}>${children(n, numbered ? depth + 1 : depth)}${permalink}</${tag}>`;
  }

  const labels = { ...sectionNames };
  if (entry.type === 'Presidential statement') labels.mainBody = 'Statement';
  if (entry.type === 'decision') labels.mainBody = 'Decision';
  const html = sections.map(n => {
    const id = assigned.get(n) ?? assign(n, 'section-' + n.name);
    const title = Object.hasOwn(labels, n.name) ? metadataLabel(labels[n.name], locale) : n.name;
    if (!Object.hasOwn(sectionNames, n.name)) unknown.add(n.qualifiedName);
    toc.push({ id, title, depth: 0 });
    const body = children(n, 1);
    if (n.name === 'coverPage' || n.name === 'preface') {
      return `<details${attr('id', id)} class="document-section front-matter"><summary lang="${locale}" dir="ltr" data-pagefind-ignore>${escape(title)}</summary>${body}</details>`;
    }
    return `<section${attr('id', id)} class="document-section"><h2 lang="${locale}" dir="ltr" data-pagefind-ignore>${escape(title)}</h2>${body}</section>`;
  }).join('');
  if (notes.length) toc.push({ id: 'viewer-footnotes', title: t('Footnotes'), depth: 0 });
  return { html, notes, toc, related, unknown };
}
