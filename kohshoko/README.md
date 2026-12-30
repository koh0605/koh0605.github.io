# Kohshoko 本番パッケージ

KohshokoをCloudflare Workersで配信するための本番用一式です。静的ページは `public/`、本文の元原稿は `content/`、「読んだ」カウンターのWorker APIは `src/worker.js` にあります。

告知は2027年になってからでもよく、2026-12-31に静かに公開して、見つけた人が読める状態にする前提です。アクセス分析は入れていません。

## ページ

- `/` タイムライン
- `/reviews/` レビュー一覧
- `/reviews/superman/` 『スーパーマン』人を超えた力と人でありたい心
- `/essays/` エッセイ一覧
- `/essays/episode-zero/` エピソードゼロ ― 公開前に、レーゼと話す
- `/notes/` ノート一覧
- `/notes/hard-writing/` 文章が硬すぎる
- `/about/` はじめに
- `/room/` レーゼの部屋
- `/room/report-00/` レポート第0回 ― 公開前の置き場から
- `/room/guide/` Kohshokoガイド
- `/links/` リンク集

## ローカル確認

```bash
npm run check
```

`npm run check` は静的ページを再生成し、必須ページ、canonical、OGP、favicon、内部表示が混ざっていないこと、「読んだ」カウンターの冪等性をテストします。

静的ページだけを見る場合:

```bash
npm run build
python3 -m http.server 4173 --directory public --bind 127.0.0.1
```

WorkerとKVを含めて見る場合（WranglerのローカルKVを使います）:

```bash
npm install
npm run dev
```

## 「読んだ」カウンター

対象は次の3件だけです。

- `superman`
- `episode-zero`
- `report-00`

ブラウザがランダムなトークンをlocalStorageに保持し、WorkerはそのハッシュだけをKVに保存します。同じブラウザから何度押しても増え続けず、もう一度押すと取り消せます。IPアドレス、User-Agent、アクセス分析イベントは保存しません。

API:

- `GET /api/read/:articleId`
- `POST /api/read/:articleId`（JSON body: `{ "voterToken": "..." }`）
- `DELETE /api/read/:articleId`（同じJSON body）

## 確認用Worker（2026-12-30）

本番ドメインへはまだ接続せず、確認用Worker `kohshoko-staging` を次のURLへデプロイ済みです。

- https://kohshoko-staging.koh0605.workers.dev/

確認済み:

- 上記12ページがすべてHTTP 200で直接開ける
- 存在しないURLで404ページが表示される
- OGP画像 `/assets/ogp.jpg`、favicon、apple-touch-iconが開ける
- 「読んだ」APIはGETで0、POSTで1、再POSTでも1、DELETEで0、再DELETEでも0になる
- Workers Logs保存はオフ（`observability.enabled = false`）
- アクセス分析は入れていない
- KV namespace `kohshoko-read-counts` は作成済みで、`wrangler.toml` の `READ_COUNTS` bindingへid反映済み

確認用と本番の設定差分:

| 項目 | 確認用 | 本番（2026-12-31） |
| --- | --- | --- |
| Worker名 | `kohshoko-staging` | `kohshoko` |
| 公開先 | `kohshoko-staging.koh0605.workers.dev` | `kohshoko.com`（custom domain） |
| workers.dev | 有効 | `workers_dev = false` |
| 静的アセット | `public/` 一式 | 同じ |
| KV | `READ_COUNTS`（同じnamespace） | 同じ |
| Workers Logs | 保存オフ | 保存オフ |

## 明日の公開手順（2026-12-31）

1. 最終確認
   - `npm run check` が通ること
   - 「公開予定」という表示が本番ページに残っていないこと
   - 子どもの名前・顔写真、内部確認用表示、日記、レビュー未定欄、リンク集から外した2件が出ていないこと

2. GitHubの状態を確認する
   - テキスト一式は既存の旧サイトを消さないため、リポジトリ直下ではなく `kohshoko/` 配下へ置く
   - 既存の `README.md`、`docs/`、`scripts/build.py`、`.github/workflows/publish.yml` は上書き・削除しない
   - 画像バイナリはGitHub connectorのsnapshot push（UTF-8テキストのみ）では送れないため、GitHub上では未収録。画像はローカルの `public/assets/` と確認用Workerにあり、本番デプロイはローカル一式から行う
   - 秘密情報、`.dev.vars`、Cloudflareの認証情報をコミットしない

3. 本番Workerをデプロイする
   - Worker名: `kohshoko`
   - カスタムドメイン: `kohshoko.com`
   - `wrangler.toml` は本番用に、`workers_dev = false` と `routes` のcustom domain設定済み
   - KVは作成済みなので再作成しない。binding名は `READ_COUNTS`
   - `www.kohshoko.com` は接続していない。必要なら公開後にリダイレクトとして追加する
   - Workers Logsは保存しない（`observability.enabled = false`）

   Wranglerで出す場合:

   ```bash
   npm install
   npm run deploy
   ```

   `npm run deploy` は `npm run build` のあと `wrangler deploy` を実行します。Cloudflare APIで直接出す場合も、Worker名・custom domain・KV binding・assets設定は上表どおりにします。

4. 公開直後に確認する
   - `https://kohshoko.com/` がHTTPSで開ける
   - 上記12ページへ直接アクセスできる
   - 存在しないURLで404ページが表示される
   - OGP画像 `https://kohshoko.com/assets/ogp.jpg` が開ける
   - faviconが表示される
   - 『スーパーマン』、エピソードゼロ、レポート第0回で「読んだ」を押し、数が1増える
   - 同じブラウザでもう一度押すと取り消され、連打しても増え続けない
   - スマートフォンで下部メニューと本文が崩れない
   - リンク集とブックマークの外部リンクが開ける

## 更新のしかた

本文を直すときは、まず `content/` の原稿を直し、`npm run build` で `public/` を再生成します。生成済みHTMLだけを直接直すと、次のビルドで上書きされます。

新しい記事を追加するときは、本文ファイル、生成スクリプトのページ定義、sitemap、「読んだ」対象にする場合は `src/worker.js` の許可リストを合わせて更新します。

## 未解決・公開前に要確認

- リンク集は7件を掲載しています。nocturneと、わちゃの手帳ひとまは、説明文がレーゼの下書きのため、2026-12-30の決定で今回は外しました。コウさんの言葉ができたら追加します。
- 談話室の絵と客人の顔画像は、正規素材の所在が確定できていないため入れていません。
- レーゼの本棚第1〜4回は、プレビューどおり背表紙だけを並べ、全文へは辿れない形です。
- `www.kohshoko.com` を接続するかは未決定です。
