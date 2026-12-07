# UN Document Viewer

国連の決議・決定・声明・未採択案・条約を、本文・目次・書誌の 3 ペインで読める静的サイトです。文書間の引用、段落への直接リンク、実在する言語版の切替、索引の絞り込みと全文検索に対応しています。[公開サイト](https://un-viewer.zaruju.org/) · [安保理決議 2728 (2024)](https://un-viewer.zaruju.org/akn/un/statement/deliberation/unsc/2024-03-25/2728-2024/eng@/)

情報の出典は国際連合です。UNxml は公式の電子文書を基にした非公式の複製を提供しています。本サービスは独立した閲覧サイトです。文書のメタデータパネルから国連公式文書と上流の XML を確認できます。[GAresolutions と利用条件](https://github.com/UNxml/GAresolutions) · [SCresolutions と利用条件](https://github.com/UNxml/SCresolutions)

## 開発と検証

既存の Node.js 要件は 22.23.4 以上です。Git と npm を使用します。

```sh
npm ci
npm run data:init
npm run check
npm test
npm run build
npm run dev -- --background
```

開発中は `npx astro dev status`、`npx astro dev logs`、`npx astro dev stop` でサーバーを管理します。開発サーバーの検索には直近のビルドで生成した索引を使用するため、本文や収録範囲を変更したら再ビルドしてください。生成物をそのまま確認するには `npm run preview` を実行します。

`CORPUS_PROFILE=sample npm run build` は、各コレクションの実例を含む計 13 文書・38 言語版を生成します。同じ範囲を開発サーバーで使う場合は、起動時にも `CORPUS_PROFILE=sample` を指定してください。通常のビルドで標準の収録範囲に戻せます。

## UI 部品

検索欄、言語・絞り込みの選択欄、テーマ切替やページ送りのボタンには shadcn/ui を使っています。部品のソースは `src/components/ui/`、CLI の設定は `components.json` にあります。部品は Astro の静的ビルド時に React で HTML 化します。

Tailwind CSS のユーティリティには `tw:` を付けます。色は `src/styles/ui.css` で既存のライト・ダーク両テーマに対応付けています。[shadcn/ui の Astro ガイド](https://ui.shadcn.com/docs/installation/astro)

## 収録範囲

| コレクション | 標準ビルド |
| --- | --- |
| 総会 | 第 75〜80 会期と第 10・11 緊急特別総会の決議、第 76〜78 会期の決定。決議 78/10・78/249 と第 78 会期の決定は公用語版も収録 |
| 安保理 | 2000〜2026 年の決議・議長声明、および未採択案。2023・2024 年の決議と未採択案は公用語版も収録 |
| 人権理事会 | 第 54〜61 会期の決議。第 54 会期は公用語版も収録 |
| 経済社会理事会 | 2021〜2026 年の決議。2024・2025 年は公用語版も収録 |
| 国連環境総会 | 固定リビジョンにある決議の全公用語版 |
| UNCITRAL | 国際物品売買契約に関する国際連合条約（CISG）の英語正文、解説を含む英語出版物 |

固定したデータでは、言語違いをまとめて **4,879 文書**、原文の言語版は合計 **6,382 件** です。追加分は英語版を優先し、英語版を収録できない決議ではアラビア語版を採用しています。同じ原本の再配布や、別文書と識別子が衝突する XML など、収録から除外したファイルは収録設定に理由を記載しています。

画面はヘッダーで日本語（`/ja/`）と英語（`/`）を切り替えられます。本文・題名は各言語版の原文で表示し、全文検索では画面の言語とは別に文書の言語を選べます。アラビア語版は右から左へ表示します。収録範囲と検証用サンプルは `src/lib/documents/sources.ts` に定義しています。機関別ページと About から収録文書と提供元を確認できます。

## 変換と探索

- `data/` の 7 つのコレクションは Git submodule です。親リポジトリの gitlink が取得元リビジョンを固定し、各ページの原文リンクもそのコミットを指します。バージョンは `git submodule status` で確認できます。
- `src/lib/akn/` は Saxes で名前空間、属性、混合内容の順序を保持したツリーを作ります。本文をエスケープして HTML に変換し、未知要素はビルドログに記録しながら内側のテキストを残します。画像バイナリは取り込まず、原文に代替テキストがある場合はそれを使います。
- `src/lib/documents/` は FRBR Expression ごとに URL を割り当てます。同一文書でも一部の言語版では Work の日付部分に欠損値があります。言語版の対応には原文の文書記号も使用し、書誌には上流の FRBR 値をそのまま表示します。空の日付区間がある場合は、公開 URL の連続スラッシュのみをまとめ、パスの衝突を検査します。未採択案は採決日、声明は声明日、条約解説付き出版物は出版日として区別します。
- `src/pages/[...locale]/akn/` は目次、原文の段落番号、脚注、附属書・表、書誌を静的に生成します。目次は原文の番号と見出し、または本文の冒頭を表示します。収録済みの引用では文書番号がサイト内の該当版を開き、隣の「UN original」から国連原本も開けます。未収録の引用は解決可能な国連公式リンクを表示します。解決できない場合も表示テキストを保持します。
- `/documents/` は機関・年・会期・種別・言語で絞り込みできます。`/search/` は Pagefind による言語別の全文検索です。索引には文書記号・題名・本文・脚注を含め、共通ナビゲーションや右ペインは除外します。
- Phase 1–4 の検証には実文書を使用しています。テストには脚注と会計表を含む総会 78/249、他決議を引用する安保理 2728、多言語間で FRBR 値が異なる安保理 2720 が含まれます。

AKN4UN の文書と論理コンポーネントの区別、Work・Expression・Manifestation の扱いは、モデリング仕様と Naming Convention に基づきます。[総会決議のモデル](https://unsceb-hlcm.github.io/part3_ga/index-1.html) · [AKN4UN Naming Convention](https://unsceb-hlcm.github.io/part1/index-145.html) · [OASIS Akoma Ntoso](https://www.oasis-open.org/standard/akn-v1-0/)

## ビルドと配信

Cloudflare Workers Builds は `main` への push を契機にビルドします。`npm run build` が submodule 初期化、Astro SSG、Pagefind 索引生成、成果物検査を順に実行します。既存 Worker `un-viewer` の Static Assets には `dist/` を指定しています。フッターの Build リンクはアプリケーションのコミットを指します。

XML 原本はビルド入力専用です。`scripts/verify-build.mjs` は生成物中の XML、単一アセットのサイズ超過、対応する言語のページの欠落、本文ページ数と言語別検索索引件数の不一致を検出します。サーバー側の XML 処理やデータベースは不要です。

| 2026-12-08 のローカル測定 | 通常ビルドの目安 |
| --- | ---: |
| 上流の XML 全体（7 submodule） | 19,245 ファイル、845.96 MiB |
| 生成 HTML | 12,794 ページ（各 UI 言語につき文書 6,382 ページを含む） |
| 配信ファイル | 19,925 ファイル、約 623 MiB |
| 検索関連ファイル | 約 59 MiB |
| ビルド時間・ピーク RSS | 約 80 秒、約 2.4 GiB（macOS、Node 24、取得済みコーパス） |

Cloudflare の上限は Free が 20,000 ファイル、Paid が 100,000 ファイル、単一ファイルはともに 25 MiB です。対象を拡大するときは `npm run build` の最終行と各プランの上限を確認してください。[Workers Static Assets の制限](https://developers.cloudflare.com/workers/platform/limits/#static-assets)
