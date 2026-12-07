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

test('Japanese viewer labels preserve Arabic source text, paragraph anchors and citation targets', () => {
  const entry = edition('S/RES/2728 (2024)', 'ara');
  const root = readDocument(entry.file);
  const english = renderDocument(root, entry, catalogue, 'en');
  const japanese = renderDocument(root, entry, catalogue, 'ja');
  assert.deepEqual(japanese.toc.filter(n => n.depth), english.toc.filter(n => n.depth));
  assert.deepEqual(japanese.toc.map(n => n.id), english.toc.map(n => n.id));
  assert.ok(japanese.toc.some(n => n.title === '前文'));
  const target = edition('S/RES/2720 (2023)', 'ara');
  assert.ok(japanese.html.includes(`href="/ja${target.path}"`));
  assert.ok(japanese.html.includes('href="https://docs.un.org/ar/S/RES/2720(2023)"'));
  assert.match(japanese.html, />国連原本 ↗<\/a>/);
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

test('decisions, drafts, statements and resolutions retain their collection and date meanings', () => {
  const decision = edition('A/DEC/78/401');
  assert.equal(decision.type, 'decision');
  assert.match(decision.title, /Credentials Committee/);
  const draft = edition('S/2023/212');
  assert.equal(draft.dateLabel, 'Voted on');
  assert.equal(draft.date, '2023-03-27');
  assert.match(draft.type, /not adopted/);
  assert.ok(metadata(readDocument(draft.file)).groups['Voting outcome'].length);
  assert.equal(edition('S/PRST/2024/1').type, 'Presidential statement');
  for (const symbol of ['A/HRC/RES/54/10', 'E/RES/2024/1', 'UNEP/EA.2/Res.1']) {
    const e = edition(symbol);
    assert.equal(resolve(symbol, e, catalogue, new Set()), e.path);
    assert.ok(renderDocument(readDocument(e.file), e, catalogue).toc.length > 1);
  }
});

test('the CISG and its publication have separate FRBR records and article anchors', () => {
  const entries = catalogue.records.filter(e => e.organ === 'uncitral');
  assert.equal(entries.length, 2);
  const convention = entries.find(e => e.type === 'convention')!;
  const publication = entries.find(e => e.type === 'Publication')!;
  assert.ok(convention.original?.startsWith('https://treaties.un.org/'));
  assert.equal(publication.isbn, '978-92-1-133699-3');
  for (const e of entries) {
    const page = renderDocument(readDocument(e.file), e, catalogue);
    const articles = page.toc.filter(n => /^Article \d+/i.test(n.number || ''));
    assert.equal(articles.length, 101);
    assert.ok(page.html.includes(`id="${articles[100].id}"`));
    assert.equal(page.unknown.size, 0);
  }
});

test('Arabic decision suffixes and missing FRBR date segments preserve the original identifiers', () => {
  const template = edition('A/DEC/78/401');
  const variants = ['Arabic/GA decision 78_409 B_A.xml', 'English/GA decision 78_409 B_E.xml'].map(relative => {
    const file = 'data/GAdecisions/78 session/' + relative;
    return { ...template, ...metadata(readDocument(file)), file };
  });
  const decisions = makeIndex(variants);
  assert.equal(decisions.records.length, 1);
  assert.equal(decisions.editionsOf(variants[0]).length, 2);
  const e = metadata(readDocument('data/ECOSOCresolutions/2024/Arabic/E_RES_2024_5-2412876A.xml'));
  assert.ok(e.expression.includes('unecosoc//'));
  assert.ok(e.path.includes('unecosoc/2024-5/'));
  assert.throws(() => expressionPath('//akn/un/example/'));
});

test('the expanded catalogue keeps older records, lettered decisions and language-only editions distinct', () => {
  const full = makeIndex(loadEntries(false));
  for (const symbol of ['S/RES/1285 (2000)', 'S/RES/2582 (2021)', 'A/RES/ES-11/1', 'E/RES/2021/1']) {
    assert.equal(full.symbols.get(symbolKey(symbol))?.length, 1, symbol);
  }
  const base = full.symbols.get('A/DEC/77/512')!;
  const partB = full.symbols.get('A/DEC/77/512B')!;
  assert.equal(base.length, 1);
  assert.equal(partB.length, 1);
  assert.notEqual(base[0].work, partB[0].work);
  assert.deepEqual(full.symbols.get('A/RES/80/107')?.map(e => e.lang), ['ara']);
  assert.equal(full.symbols.get('S/RES/2728(2024)')?.length, 6);

  const entry = full.symbols.get(symbolKey('A/RES/79/252 A-B'))![0];
  const page = renderDocument(readDocument(entry.file), entry, full);
  assert.ok(page.toc.some(item => item.id === 'sec_I__title_A' && item.title.includes('salary scale')));
  assert.equal(page.unknown.size, 0);
});
