import { AKN, child, elements, label, walk, type Element } from './parser';
import { languages, type Language } from '../documents/languages';

export function expressionPath(uri: string) {
  // Reject ambiguous route segments before passing identifiers to Astro or the filesystem.
  if (!/^\/akn\/(?:[\w@.!()-]+\/)*[\w@.!()-]+\/?$/.test(uri) || uri.split('/').some(s => s === '.' || s === '..')) {
    throw new Error(`Invalid FRBR expression URI: ${uri}`);
  }
  return uri.replace(/\/?$/, '/');
}

export function metadata(root: Element) {
  const document = child(root, 'statement') ?? child(root, 'documentCollection');
  const meta = child(document, 'meta');
  const id = child(meta, 'identification');
  const work = child(id, 'FRBRWork');
  const expression = child(id, 'FRBRExpression');
  const uri = (node?: Element) => child(node, 'FRBRuri')?.attrs.value ?? '';
  const lang = child(expression, 'FRBRlanguage')?.attrs.language ?? '';
  if (!document || !meta || !uri(work) || !Object.hasOwn(languages, lang)) {
    throw new Error('Missing document identification or unsupported expression language');
  }
  const front = [child(document, 'coverPage'), child(document, 'preface')].flatMap(n => n ? [...walk(n)] : []);
  const field = (name: string, refersTo?: string) => front.find(n => n.namespace === AKN && n.name === name && (!refersTo || n.attrs.refersTo === refersTo));
  const symbol = label(field('docNumber', '#symbol'));
  const title = label(field('docTitle', '#resolutionTitle') ?? field('docTitle', '#resolutionNumber') ?? field('docTitle')) || symbol;
  const keywords = elements(meta).filter(n => n.name === 'classification').flatMap(elements).filter(n => n.name === 'keyword');
  const groups = new Map<string, Set<string>>();
  function add(group: string, value?: string) {
    if (!value?.trim()) return;
    if (!groups.has(group)) groups.set(group, new Set());
    groups.get(group)!.add(value);
  }
  for (const { attrs: a } of keywords) {
    const value = a.showAs || a.value;
    if (a.refersTo === 'agenda') add('Agenda', [a.value, value].filter(Boolean).join(' · '));
    else if (a.dictionary === 'SDGO') add('Sustainable Development Goals', a.value);
    else if (a.refersTo === 'title') add('Catalogue title', value);
    else add('Subjects', value);
  }
  for (const { attrs: a } of elements(child(meta, 'workflow'))) {
    if (a.outcome === 'adopted') add('Adoption', a.by);
    if (a.outcome === 'draftResolution') add('Sponsors', a.by);
    if (a.outcome === 'draftResolutionAdditionalSponsors') add('Additional sponsors', a.by);
    add('Proceedings', a.as);
  }
  for (const n of walk(meta)) {
    if (n.name === 'count') add('Votes', [n.attrs.refersTo, n.attrs.value].filter(Boolean).join(' · '));
  }
  const adoption = [
    elements(work).find(n => n.name === 'FRBRdate' && n.attrs.name === 'adoption')?.attrs.date,
    elements(child(meta, 'workflow')).find(n => n.name === 'step' && n.attrs.outcome === 'adopted')?.attrs.date,
    field('docDate', '#adoptionDate')?.attrs.date,
  ].find(date => date && date !== '0001-01-01');
  const issuer = child(expression, 'FRBRauthor')?.attrs.href?.replace(/^#/, '');
  const authority = elements(child(meta, 'references')).find(n => n.attrs.eId === issuer);
  return {
    work: uri(work), expression: uri(expression), manifestation: uri(child(id, 'FRBRManifestation')),
    path: expressionPath(uri(expression)), lang: lang as Language, title, symbol,
    authority: label(field('docAuthority', '#issuingBody')) || authority?.attrs.showAs || '',
    date: adoption ?? '',
    session: field('session')?.attrs.value || label(field('session')),
    type: document.name === 'documentCollection' ? 'Resolution collection' : document.attrs.name,
    groups: Object.fromEntries([...groups].map(([key, values]) => [key, [...values]])),
  };
}
