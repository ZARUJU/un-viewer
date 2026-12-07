# UN Document Viewer

国連総会・安全保障理事会の決議を、本文・目次・書誌の 3 ペインで読める静的サイトです。文書間の引用、段落への直接リンク、実在する言語版の切替、索引の絞り込みと全文検索に対応しています。[公開サイト](https://un-viewer.zaruju.org/) · [安保理決議 2728 (2024)](https://un-viewer.zaruju.org/akn/un/statement/deliberation/unsc/2024-03-25/2728-2024/eng@/)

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

`CORPUS_PROFILE=sample npm run build` は、総会 78/10・78/249 と安保理 2712・2720・2728 の計 5 文書・30 言語版を生成します。同じ範囲を開発サーバーで使う場合は、起動時にも `CORPUS_PROFILE=sample` を指定してください。通常のビルドで標準の収録範囲に戻せます。

## UI 部品

検索欄、言語・絞り込みの選択欄、テーマ切替やページ送りのボタンには shadcn/ui を使っています。部品のソースは `src/components/ui/`、CLI の設定は `components.json` にあります。部品は Astro の静的ビルド時に React で HTML 化します。

Tailwind CSS のユーティリティには `tw:` を付けます。色は `src/styles/ui.css` で既存のライト・ダーク両テーマに対応付けています。[shadcn/ui の Astro ガイド](https://ui.shadcn.com/docs/installation/astro)

## 収録範囲

| コレクション | 標準ビルド |
| --- | --- |
| 総会 | 第 78 会期の英語版すべて。78/10 と 78/249 は他の公用語版も収録 |
| 安保理 | 2024 年分と、2728 が引用する 2023 年の 2712・2720。各決議について上流に存在する国連公用語版を収録 |

固定したデータでは **376 文書・619 言語版** です。UI は英語、本文は上流の各言語の原文です。アラビア語版は右から左へ表示します。上流には他会期・年、ドイツ語、議長声明や未採択案なども含まれます。収録対象は `src/lib/documents/loader.ts` で選択しています。

## 変換と探索

- `data/GAresolutions` と `data/SCresolutions` は Git submodule です。親リポジトリの gitlink が取得元リビジョンを固定し、各ページの原文リンクもそのコミットを指します。バージョンは `git submodule status` で確認できます。
- `src/lib/akn/` は Saxes で名前空間、属性、混合内容の順序を保持したツリーを作ります。本文をエスケープして HTML に変換し、未知要素はビルドログに記録しながら内側のテキストを残します。画像バイナリは取り込まず、原文に代替テキストがある場合はそれを使います。
- `src/lib/documents/` は FRBR Expression ごとに URL を割り当てます。同一文書でも一部の言語版では Work の日付部分に欠損値があります。言語版の対応には原文の文書記号も使用し、FRBR 値と URL は上流のまま保持します。採択日は原文の adoption、adopted ステップ、採択日フィールドの順で参照します。
- `src/pages/akn/` は目次、原文の段落番号、脚注、附属書・表、書誌を静的に生成します。目次は原文の番号と見出し、または本文の冒頭を表示します。収録済みの引用では文書番号がサイト内の該当版を開き、隣の「UN original」から国連原本も開けます。未収録の引用は解決可能な国連公式リンクを表示します。解決できない場合も表示テキストを保持します。
- `/documents/` は機関・年・会期・種別・言語で絞り込みできます。`/search/` は Pagefind による言語別の全文検索です。索引には文書記号・題名・本文・脚注を含め、共通ナビゲーションや右ペインは除外します。
- Phase 1–4 の検証には実文書を使用しています。テストには脚注と会計表を含む総会 78/249、他決議を引用する安保理 2728、多言語間で FRBR 値が異なる安保理 2720 が含まれます。

AKN4UN の文書と論理コンポーネントの区別、Work・Expression・Manifestation の扱いは、モデリング仕様と Naming Convention に基づきます。[総会決議のモデル](https://unsceb-hlcm.github.io/part3_ga/index-1.html) · [AKN4UN Naming Convention](https://unsceb-hlcm.github.io/part1/index-145.html) · [OASIS Akoma Ntoso](https://www.oasis-open.org/standard/akn-v1-0/)

## ビルドと配信

Cloudflare Workers Builds は `main` への push を契機にビルドします。`npm run build` が submodule 初期化、Astro SSG、Pagefind 索引生成、成果物検査を順に実行します。既存 Worker `un-viewer` の Static Assets には `dist/` を指定しています。フッターの Build リンクはアプリケーションのコミットを指します。

XML 原本はビルド入力専用です。`scripts/verify-build.mjs` は生成物中の XML、単一アセットのサイズ超過、本文ページ数と言語別検索索引件数の不一致を検出します。サーバー側の XML 処理やデータベースは不要です。

| 2026-12-08 のローカル測定 | 通常ビルドの目安 |
| --- | ---: |
| 上流の XML 全体（両 submodule） | 15,760 ファイル、737.62 MiB |
| 生成 HTML | 630 ページ（文書 619 ページを含む） |
| 配信ファイル | 約 1,400 ファイル、約 45 MiB |
| 検索関連ファイル | 約 8.5 MiB |
| ビルド時間・ピーク RSS | 約 8 秒、約 480 MiB（macOS、Node 24、取得済みコーパス） |

Cloudflare の上限は Free が 20,000 ファイル、Paid が 100,000 ファイル、単一ファイルはともに 25 MiB です。対象を拡大するときは `npm run build` の最終行と各プランの上限を確認してください。[Workers Static Assets の制限](https://developers.cloudflare.com/workers/platform/limits/#static-assets)
