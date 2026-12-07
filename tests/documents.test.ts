import assert from 'node:assert/strict';
import test from 'node:test';
import { AKN, elements, label, parseXml } from '../src/lib/akn/parser';
import { expressionPath, metadata } from '../src/lib/akn/metadata';
import { renderDocument } from '../src/lib/akn/renderer';
import { makeIndex, symbolKey } from '../src/lib/documents';
import { loadEntries, readDocument } from '../src/lib/documents/loader';
import { resolve } from '../src/lib/documents/resolver';

const catalogue = makeIndex(loadEntries(true));
function edition(symbol: string, lang = 'eng') {
  const entry = catalogue.symbols.get(symbolKey(symbol))?.find(e => e.lang === lang);
  assert.ok(entry, `${symbol} / ${lang}`);
  return entry;
}

test('AKN names, namespaces, attributes and mixed text retain source order', () => {
  const root = parseXml(`<akomaNtoso xmlns="${AKN}" xmlns:x="urn:x"><p eId="p1">One <x:i x:role="a">two</x:i> &amp; three</p></akomaNtoso>`, 'mixed');
  const p = elements(root)[0];
  const i = elements(p)[0];
  assert.equal(i.namespace, 'urn:x');
  assert.equal(i.qualifiedName, 'x:i');
  assert.equal(i.attrs['x:role'], 'a');
  assert.equal(p.attrs.eId, 'p1');
  assert.equal(label(p), 'One two & three');
  assert.throws(() => parseXml('<!DOCTYPE x><x/>', 'doctype'), /DOCTYPE/);
  assert.throws(() => expressionPath('/akn/../escape/'));
});

test('SC 2728 retains preamble, paragraph order, emphasis and resolvable references', () => {
  const entry = edition('S/RES/2728 (2024)');
  const root = readDocument(entry.file);
  const m = metadata(root);
  assert.equal(m.date, '2024-03-25');
  assert.ok(m.groups.Votes.includes('inFavour · 014'));
  assert.ok(m.manifestation.endsWith('eng@.xml'));
  const page = renderDocument(root, entry, catalogue);
  assert.match(page.html, /<em[^>]*>Demands<\/em> an immediate ceasefire/);
  assert.ok(page.toc.some(n => n.title === 'Preamble'));
  assert.deepEqual(page.toc.filter(n => n.depth === 1).map(n => n.id), ['para_7', 'para_8', 'para_10']);
  assert.ok(page.related.has(edition('S/RES/2712 (2023)').path));
  assert.ok(page.related.has(edition('S/RES/2720 (2023)').path));
  assert.equal(page.unknown.size, 0);
});

test('real GA annex, table and inline notes are navigable', () => {
  const entry = edition('A/RES/78/249');
  const page = renderDocument(readDocument(entry.file), entry, catalogue);
  assert.ok(page.toc.some(n => n.title === 'Annexes'));
  assert.match(page.html, /<table\b/);
  assert.match(page.html, /Gross<\/em>/);
  assert.ok(page.notes.length);
  for (const note of page.notes) {
    assert.ok(page.html.includes(`href="#${note.id}"`));
    assert.ok(note.html.includes('<p'));
  }
  assert.equal(page.unknown.size, 0);
});

test('contents identify paragraphs, nested points and annex headings with source text', () => {
  const entry = edition('A/RES/78/249');
  const { toc } = renderDocument(readDocument(entry.file), entry, catalogue);
  assert.ok(toc.some(n => n.number === '1.' && n.title === 'Takes note of the reports of the Secretary-General;'));
  assert.ok(toc.some(n => n.depth === 2 && n.number === '(a)' && n.title.startsWith('65,459,100 dollars')));
  assert.ok(toc.some(n => n.title.startsWith('Financing of the International Residual Mechanism')));
  const arabic = edition('S/RES/2728 (2024)', 'ara');
  const item = renderDocument(readDocument(arabic.file), arabic, catalogue).toc.find(n => n.depth === 1);
  assert.match(item!.title, /[\u0600-\u06ff]/);
});

test('body citations link to the viewer and the corresponding UN original once per citation', () => {
  for (const lang of ['eng', 'ara']) {
    const entry = edition('S/RES/2728 (2024)', lang);
    const { html, related } = renderDocument(readDocument(entry.file), entry, catalogue);
    assert.equal(html.match(/class="citation-original"/g)?.length, 2);
    for (const number of ['2712', '2720']) {
      const target = edition(`S/RES/${number} (2023)`, lang);
      assert.ok(html.includes(`href="${target.path}"`));
      assert.ok(html.includes(`href="https://docs.un.org/${lang === 'eng' ? 'en' : 'ar'}/S/RES/${number}(2023)"`));
      assert.ok(related.has(target.path));
    }
    assert.match(html, />2712\s+\(2023\)<\/a><a class="citation-original"/);
  }
  const ga = edition('A/RES/78/10');
  const { notes } = renderDocument(readDocument(ga.file), ga, catalogue);
  assert.ok(notes.some(n => n.html.includes('href="https://docs.un.org/en/A/RES/60/1">60/1</a>')));
});

test('all six actual editions resolve within their own language, even with inconsistent Work IRIs', () => {
  const entry = edition('S/RES/2728 (2024)', 'ara');
  assert.equal(catalogue.editionsOf(entry).length, 6);
  const spanish = edition('S/RES/2720 (2023)', 'spa');
  assert.match(spanish.work, /0001-01-01/);
  assert.equal(spanish.date, '2023-12-22');
  for (const e of catalogue.editionsOf(entry)) {
    assert.equal(resolve('https://undocs.org/en/S/RES/2720(2023)', e, catalogue, new Set()), edition('S/RES/2720(2023)', e.lang).path);
  }
  assert.match(renderDocument(readDocument(entry.file), entry, catalogue).html, /[\u0600-\u06ff]/);
});

test('unresolved text survives, attributes and markup are escaped, and internal IDs are linked', () => {
  const entry = edition('A/RES/78/10');
  const root = parseXml(`<akomaNtoso xmlns="${AKN}"><statement><mainBody><p eId="p1"><ref href="#p1">here</ref> <a href="javascript:void(0)">unsafe</a> <novel onclick="x">&lt;script&gt;</novel></p></mainBody></statement></akomaNtoso>`, 'fallback');
  const { html, unknown } = renderDocument(root, entry, catalogue);
  assert.match(html, /href="#p1"/);
  assert.match(html, /unsafe/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /javascript:|onclick|<script>/);
  assert.ok([...unknown].some(n => n.includes('novel')));
  assert.equal(resolve('https://undocs.org/en/A/RES/60/1', entry, catalogue, new Set()), 'https://docs.un.org/en/A/RES/60/1');
});
