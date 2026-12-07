import { SaxesParser } from 'saxes';

export const AKN = 'http://docs.oasis-open.org/legaldocml/ns/akn/3.0';

export interface Element {
  name: string;
  qualifiedName: string;
  namespace: string;
  attrs: Record<string, string>;
  children: (Element | string)[];
}

export function parseXml(xml: string, source: string): Element {
  const parser = new SaxesParser({ xmlns: true, fileName: source });
  const stack: Element[] = [];
  let root: Element | undefined;
  parser.on('doctype', () => { throw new Error(`DOCTYPE is unsupported in ${source}`); });
  parser.on('opentag', tag => {
    const element: Element = {
      name: tag.local, qualifiedName: tag.name, namespace: tag.uri,
      attrs: Object.fromEntries(Object.values(tag.attributes).map(a => [a.name, a.value])),
      children: [],
    };
    if (stack.length) stack.at(-1)!.children.push(element);
    else root = element;
    stack.push(element);
  });
  parser.on('closetag', () => { stack.pop(); });
  const append = (value: string) => { stack.at(-1)?.children.push(value); };
  parser.on('text', append);
  parser.on('cdata', append);
  parser.write(xml).close();
  if (!root || root.name !== 'akomaNtoso' || root.namespace !== AKN) {
    throw new Error(`Expected an AKN 3.0 document in ${source}`);
  }
  return root;
}

export function elements(node?: Element): Element[] {
  return node?.children.filter((n): n is Element => typeof n !== 'string') ?? [];
}

export function child(node: Element | undefined, name: string) {
  return elements(node).find(n => n.namespace === AKN && n.name === name);
}

export function* walk(node: Element): Generator<Element> {
  yield node;
  for (const n of elements(node)) yield* walk(n);
}

export function content(node?: Element): string {
  return node?.children.map(n => typeof n === 'string' ? n : content(n)).join('') ?? '';
}

export function label(node?: Element) {
  return content(node).replace(/\s+/gu, ' ').trim();
}

export function primaryDocument(root: Element) {
  return child(root, 'statement') ?? child(root, 'documentCollection') ?? child(root, 'act');
}
