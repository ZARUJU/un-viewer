import { languages, organs, type Language, type Organ } from './documents/languages';

export const locales = ['en', 'ja'] as const;
export type Locale = typeof locales[number];

export function localeRoutes() {
  return locales.map(locale => ({ params: { locale: locale === 'en' ? undefined : locale }, props: { locale } }));
}

/** Accepts an unprefixed site path. External URLs and fragment-only references pass through. */
export function localizedPath(path: string, locale: Locale) {
  return locale === 'ja' && path.startsWith('/') && !path.startsWith('//') ? '/ja' + path : path;
}

const japanese = {
  'UN Document Viewer': '国連文書ビューア',
  'Explore and read United Nations documents in their available languages.': '国連文書を検索し、収録されている各言語の原文を閲覧できます。',
  'Skip to content': '本文へ移動', 'Main navigation': 'メインナビゲーション',
  Documents: '文書一覧', Search: '検索', About: 'このサイトについて',
  'Toggle dark mode': 'ダークモード切替',
  'Independent viewer. Source: United Nations. UNxml supplies unofficial copies of official electronic documents.': '国連の資料を閲覧できる独立したサイトです。国連の公式電子文書を基に、UNxml が提供する非公式の複製を掲載しています。',
  'Sources & coverage': '出典と収録範囲', Build: 'ビルド',
  'Document library': '国連文書ライブラリ',
  'Search UN resolutions, decisions, statements, and treaty texts.': '国連の決議・決定・声明・条約の原文を検索できます。',
  'Search documents': '文書を検索', 'Document symbol or keyword': '文書記号またはキーワード',
  'Featured document': '注目の文書', 'Read resolution': '決議を読む', Collections: '機関別コレクション',
  'About the collection': 'このサイトについて',
  'UN Document Viewer is an independent research interface for documents published in machine-readable form by the United Nations.': '国連文書ビューアは、機械で読み取れる形式で公開された国連文書を検索・閲覧するための独立したサイトです。',
  Coverage: '収録範囲', Sources: '出典',
  'The United Nations is the source of the information. UNxml prepares unofficial AKN4UN copies from official electronic documents for informational use. Each record links to its pinned XML source and, when identifiable, the official United Nations document.': '情報の出典は国際連合です。UNxml は公式電子文書を基に、情報提供を目的とした AKN4UN 形式の非公式な複製を作成しています。各文書には収録時点の XML へのリンクがあり、国連公式文書の所在が確認できる場合はそのリンクも掲載しています。',
  'Document identifiers': '文書の識別子',
  'Each edition has a permanent address derived from its FRBR Expression. Paragraph links preserve the source’s element identifiers. The metadata panel lists the Work, Expression and Manifestation supplied by UNxml.': '各言語版には FRBR の表現形に基づく固定 URL があります。段落へのリンクには原文の要素識別子を使用しています。書誌情報には UNxml が提供する著作・表現形・体現形の識別子を掲載しています。',
  'All documents': 'すべての文書', Organ: '機関', Year: '年', Session: '会期', 'Document type': '文書種別',
  'Document language': '文書の言語', All: 'すべて', 'Clear filters': '絞り込みを解除', 'Search full text': '全文検索',
  Document: '文書', 'Organ / type': '機関・種別', Date: '日付', Editions: '言語版',
  'No documents match these filters.': '指定した条件に一致する文書はありません。',
  'Catalogue pages': '文書一覧のページ送り', Previous: '前へ', Next: '次へ',
  'Full-text search': '全文検索',
  'Search document titles, document symbols, and the original text in the selected language.': '選択した言語の文書を、題名・文書記号・本文から検索できます。',
  'Search terms': '検索語', 'Document symbol, phrase, or keyword': '文書記号、フレーズ、キーワード',
  'Full-text search requires JavaScript.': '全文検索には JavaScript が必要です。', 'Browse the document catalogue': '文書一覧を見る',
  'More results': 'さらに表示', 'Searching…': '検索中…', 'No documents match your search.': '検索語に一致する文書はありません。',
  'The results could not be loaded. Please try again.': '検索結果を読み込めませんでした。もう一度お試しください。',
  'The search index could not be loaded. Please reload the page.': '検索索引を読み込めませんでした。ページを再読み込みしてください。',
  Breadcrumb: 'パンくずリスト', 'Document contents': '文書の目次', Contents: '目次', 'Document editions': '文書の言語版',
  Metadata: '書誌情報', 'Document symbol': '文書記号', 'Issuing body': '発行機関', Resources: '関連資料',
  'Official document': '公式文書', 'XML source on GitHub': 'GitHub 上の原文 XML', 'FRBR identifiers': 'FRBR 識別子',
  Work: '著作', Expression: '表現形', Manifestation: '体現形', 'Related documents': '関連文書',
  Adopted: '採択日', 'Voted on': '採決日', 'Statement date': '声明日', Published: '出版日',
  Agenda: '議題', 'Sustainable Development Goals': '持続可能な開発目標', 'Catalogue title': '目録上の題名',
  Subjects: '主題', Adoption: '採択', Sponsors: '提案国', 'Additional sponsors': '追加の共同提案国',
  Proceedings: '議事', Votes: '票数', 'Voting outcome': '採決結果',
  Articles: '条文', Identification: '文書情報', Preface: '序文', Preamble: '前文', 'Operative paragraphs': '主文',
  Conclusions: '結語', Annexes: '附属書', Components: '構成文書', Collection: '収録文書',
  Statement: '声明', Decision: '決定', Footnotes: '脚注', 'UN original': '国連原本',
  resolution: '決議', decision: '決定', convention: '条約', 'Presidential statement': '議長声明',
  'Draft resolution (not adopted)': '未採択の決議案', Publication: '出版物', 'Decision collection': '決定集', 'Resolution collection': '決議集',
} as const;

export function translator(locale: Locale) {
  return (label: keyof typeof japanese) => locale === 'ja' ? japanese[label] : label;
}

// Labels derived from XML may also contain previously unseen source values.
export function metadataLabel(value: string, locale: Locale) {
  return Object.hasOwn(japanese, value) ? translator(locale)(value as keyof typeof japanese) : value;
}

const jaOrgans: Record<Organ, string> = {
  'general-assembly': '国連総会', 'security-council': '安全保障理事会', 'human-rights-council': '人権理事会',
  'economic-and-social-council': '経済社会理事会', 'environment-assembly': '国連環境総会', uncitral: '国連国際商取引法委員会',
};
const jaLanguages: Record<Language, string> = {
  eng: '英語', fra: 'フランス語', spa: 'スペイン語', rus: 'ロシア語', zho: '中国語', ara: 'アラビア語',
};
export const organNames = (locale: Locale) => locale === 'ja' ? jaOrgans : organs;
export const languageName = (key: Language, locale: Locale) => locale === 'ja' ? jaLanguages[key] : languages[key].name;

export function documentCount(count: number, locale: Locale) {
  return locale === 'ja' ? `${count} 件の文書` : `${count} document${count === 1 ? '' : 's'}`;
}
