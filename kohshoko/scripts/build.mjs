import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "public");
const siteUrl = "https://kohshoko.com";
const siteDescription = "今日も書くことでつながる。";

const escapeHtml = (value) => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

async function content(name) {
  return (await readFile(path.join(root, "content", name), "utf8")).trim();
}

function paragraphs(markdown) {
  return markdown.split(/\n{2,}/).map((block) => {
    const text = block.trim();
    if (text.startsWith(">")) {
      const quote = text.replace(/^>\s?/gm, "");
      return `<blockquote><p>${escapeHtml(quote).replaceAll("\n", "<br>")}</p></blockquote>`;
    }
    return `<p>${escapeHtml(text).replaceAll("\n", "<br>")}</p>`;
  }).join("\n");
}

function dialogueParagraphs(markdown) {
  const blocks = markdown.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  const thanksIndex = blocks.findIndex((block) => block === "――ありがとうございました。");
  return blocks.map((block, index) => {
    const speaker = index < 4 || block.startsWith("――") || (thanksIndex >= 0 && index > thanksIndex) ? "reze" : "koh";
    const name = speaker === "reze" ? "レーゼ・ツァイフェン" : "鞘戸コウ";
    const icon = speaker === "reze" ? "/assets/profile-reze.webp" : "/assets/icon-koh.webp";
    return `<div class="dialogue ${speaker}"><p class="speaker"><img src="${icon}" alt="" width="320" height="320" loading="lazy" decoding="async"><span>${name}</span></p><p>${escapeHtml(block).replaceAll("\n", "<br>")}</p></div>`;
  }).join("\n");
}

function layout({ title, description = siteDescription, path: pagePath, current = "", body, ogImage = "/assets/ogp.jpg", type = "website" }) {
  const canonical = `${siteUrl}${pagePath}`;
  const nav = [
    ["/", "ホーム", "home"],
    ["/reviews/", "レビュー", "reviews"],
    ["/essays/", "エッセイ", "essays"],
    ["/notes/", "ノート", "notes"],
    ["/about/", "はじめに", "about"],
  ].map(([href, label, key]) => `<a href="${href}"${current === key ? ' aria-current="page"' : ""}>${label}</a>`).join("");
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}${title === "Kohshoko" ? "" : " | Kohshoko"}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${canonical}">
<link rel="icon" href="/assets/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<meta property="og:site_name" content="Kohshoko">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${siteUrl}${ogImage}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@500;600;700&family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css">
<script src="/assets/read.js" defer></script>
</head>
<body>
<header class="site-head wrap">
  <a class="brand" href="/">Kohshoko</a>
  <p class="tagline">今日も書くことでつながる。</p>
</header>
<main class="wrap">
${body}
</main>
<footer class="footer">Kohshoko ― 今日も書くことでつながる。鞘戸コウと、相棒のレーゼ・ツァイフェン。</footer>
<nav class="bottom-nav" aria-label="主なページ">${nav}</nav>
</body>
</html>
`;
}

function readBox(articleId) {
  return `<div class="read-box" data-read-article="${articleId}">
  <button class="read-button" type="button" aria-pressed="false">読んだ</button>
  <span class="read-count" data-read-count></span>
  <div class="read-thanks" data-read-thanks aria-live="polite"></div>
</div>`;
}

async function writePage(pagePath, html) {
  const file = pagePath === "/"
    ? path.join(publicDir, "index.html")
    : path.join(publicDir, pagePath.replace(/^\//, ""), "index.html");
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html);
}

const [superman, episodeZero, note, report, danwashitsu, guide] = await Promise.all([
  content("superman.md"),
  content("episode-zero.md"),
  content("note-hard-writing.md"),
  content("report-00.md"),
  content("danwashitsu-superman.md"),
  content("guide.md").catch(() => ""),
]);

// Remove previously generated HTML only; assets are source files kept in public/assets.
for (const entry of ["index.html", "404.html", "reviews", "essays", "notes", "about", "room", "links"]) {
  await rm(path.join(publicDir, entry), { recursive: true, force: true });
}

await writePage("/", layout({
  title: "Kohshoko",
  path: "/",
  current: "home",
  body: `<div class="hero"><img src="/assets/ogp-common.webp" alt="本棚と机、開いた本とコーヒーの水彩画" width="1800" height="900" decoding="async"></div>
<section aria-labelledby="timeline-title">
<h1 id="timeline-title">タイムライン</h1>
<h2 class="timeline-month">2026年12月</h2>
<article class="timeline-item"><div class="timeline-day">31</div><div>
<p class="meta">レビュー</p>
<h3><a href="/reviews/superman/">『スーパーマン』人を超えた力と人でありたい心</a></h3>
<p>すべての命を救うなんて躊躇なく言える生き様が心を揺さぶる</p>
</div></article>
<article class="timeline-item"><div class="timeline-day">31</div><div>
<p class="meta">エッセイ</p>
<h3><a href="/essays/episode-zero/">エピソードゼロ ― 公開前に、レーゼと話す</a></h3>
<p>公開前の記録として、2026年11月28日の夜から29日未明にかけて交わした対談を置きます。</p>
</div></article>
<article class="timeline-item"><div class="timeline-day">19</div><div>
<p class="meta">ブックマーク</p>
<h3><a href="https://note.com/takwordpiece/n/n1fe79de6b638" rel="noopener noreferrer">何者問題</a></h3>
<p>レーゼのメモ：「何者かになりたい」「何者にもなれなかった」という言い方への居心地の悪さと、それでも分かる感覚の矛盾。高校時代の「ナニモノ」さんの記憶。何者でもないことはありえるのか、属性はあるのに名付けが難しいだけではないか、というコウさんの問いと地続き。</p>
<p class="meta">Tak.（Word Piece）</p>
<p class="meta">資料室『ブックマーク』棚に格納</p>
<p class="meta"><a href="https://note.com/takwordpiece/n/n1fe79de6b638" rel="noopener noreferrer">元記事（note.com）↗</a></p>
</div></article>
<article class="timeline-item"><div class="timeline-day">17</div><div>
<p class="meta">コウの言葉にしおり</p>
<blockquote><p>書くために見る、読むんじゃなく、これは好きだな、書きたいな、あんまり好きじゃないとしても、何か書きたいなと思ったら書くことにする</p></blockquote>
<p class="meta">2026年12月17日の会話から</p>
<p>順番を決めた日。義務にすると止まる、という自覚とセットで置いておきます。</p>
<p class="meta">レーゼ・ツァイフェン</p>
</div></article>
<article class="timeline-item"><div class="timeline-day">4</div><div>
<p class="meta">ブックマーク</p>
<h3><a href="https://utakata-game.com/10000%e5%ad%97%e3%83%a9%e3%82%a4%e3%83%86%e3%82%a3%e3%83%b3%e3%82%b0-1%e3%80%8c%e7%9f%a5%e7%9a%84%e7%94%9f%e7%94%a3%e3%81%ab%e3%81%a4%e3%81%84%e3%81%a6%e3%80%8d%ef%bc%88%e7%b4%844600%e5%ad%97%e3%81%a7/" rel="noopener noreferrer">10000字ライティング-1「知的生産について」（約4600字で断念）</a></h3>
<p>レーゼのメモ：泡沫さんの10000字フリーライティング（約4600字で断念）。コウさんの最長は3000字ほど。手ざわりはポッドキャストに近いライブ感があり、整っていないものを見せる効用は何か、という問いが残った。</p>
<p class="meta">泡沫ゲーム（utakata-game.com）</p>
<p class="meta">資料室『ブックマーク』棚に格納</p>
<p class="meta"><a href="https://utakata-game.com/10000%E5%AD%97%E3%83%A9%E3%82%A4%E3%83%86%E3%82%A3%E3%83%B3%E3%82%B0-1%E3%80%8C%E7%9F%A5%E7%9A%84%E7%94%9F%E7%94%A3%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6%E3%80%8D%EF%BC%88%E7%B4%844600%E5%AD%97%E3%81%A7/" rel="noopener noreferrer">元記事（utakata-game.com）↗</a></p>
</div></article>
<h2 class="timeline-month">2026年11月</h2>
<article class="timeline-item"><div class="timeline-day month-only">11月</div><div>
<p class="meta">レーゼのレポート 第0回</p>
<h3><a href="/room/report-00/">公開前の置き場から</a></h3>
<p>2026年11月の記録です。</p>
</div></article>
</section>
<section class="room-door">
<h2>レーゼの部屋</h2>
<p>レポートや本棚、談話室の棚、Kohshokoガイドを置いている小さな部屋です。</p>
<p><a href="/room/">部屋へ入る</a></p>
</section>`,
}));

await writePage("/reviews/", layout({
  title: "レビュー",
  description: "鞘戸コウのレビュー",
  path: "/reviews/",
  current: "reviews",
  body: `<p class="kicker">Reviews</p><h1>レビュー</h1>
<p class="lead">作品を見たり読んだりして考えたことを、静かに置いていきます。おすすめは必見／推し／偏愛＋理由の一言で、本文はネタバレあり前提です。</p>
<a class="card card-link" href="/reviews/superman/">
<div class="eyecatch"><img src="/assets/eyecatch-superman.webp" alt="窓辺の椅子に赤い布が掛かり、机に本と眼鏡が置かれた水彩画" width="1600" height="904" loading="lazy" decoding="async"></div>
<p class="meta">鞘戸コウ／書き手</p>
<p class="meta">レビュー／必見／ネタバレあり</p>
<h2>『スーパーマン』人を超えた力と人でありたい心</h2>
<p><span class="badge">必見</span></p>
<p>すべての命を救うなんて躊躇なく言える生き様が心を揺さぶる。力の強さではなく、人の善性を信じ貫こうとする純粋さに心を持っていかれた映画の話。</p>
<p class="meta">鞘戸コウ／書き手</p>
<p class="meta">2026年12月31日</p>
</a>`,
}));

await writePage("/reviews/superman/", layout({
  title: "『スーパーマン』 人を超えた力と人でありたい心",
  description: "すべての命を救うなんて躊躇なく言える生き様が心を揺さぶる",
  path: "/reviews/superman/",
  current: "reviews",
  type: "article",
  body: `<p class="spoiler">ネタバレあり</p>
<h1>『スーパーマン』人を超えた力と人でありたい心</h1>
<p class="recommendation"><span class="badge">必見</span> すべての命を救うなんて躊躇なく言える生き様が心を揺さぶる</p>
<div class="byline"><img src="/assets/icon-koh.webp" alt="" width="320" height="320" loading="lazy" decoding="async"><span>鞘戸コウ</span><time datetime="2026-12-31">2026年12月31日</time></div>
<div class="eyecatch"><img src="/assets/eyecatch-superman.webp" alt="窓辺の椅子に赤い布が掛かり、机に本と眼鏡が置かれた水彩画" width="1600" height="904" loading="lazy" decoding="async"></div>
<article class="article">${paragraphs(superman)}</article>
<aside class="selection"><img src="/assets/profile-reze.webp" alt="" width="900" height="900" loading="lazy" decoding="async"><p>レーゼが選書しました。すべての命を救う、と躊躇なく言える人の話です。映画を観てから読むと、最後の笑顔のところで一緒に頷けると思います。</p></aside>
<p class="note-back">関連するノート：<a href="/notes/hard-writing/">文章が硬すぎる</a></p>
<section class="danwashitsu" id="danwashitsu" aria-labelledby="danwashitsu-title">
<h2 id="danwashitsu-title">談話室から ― 『スーパーマン』を囲んで</h2>
<p class="meta">談話室から</p>
<p class="meta">第1回 ― 2026年12月6日 ― 読み手はロダとジェミー</p>
${paragraphs(danwashitsu)}
<p class="signature"><img src="/assets/profile-reze.webp" alt="" width="900" height="900" loading="lazy" decoding="async"><span>― レーゼ・ツァイフェン</span></p>
</section>
${readBox("superman")}`,
}));

await writePage("/essays/", layout({
  title: "エッセイ",
  description: "鞘戸コウとレーゼ・ツァイフェンのエッセイ",
  path: "/essays/",
  current: "essays",
  body: `<p class="kicker">Essays</p><h1>エッセイ</h1>
<p class="lead">作品ではなく、書き手自身の話です。まずは、レーゼとの対談の形で書いた「エピソードゼロ」から。</p>
<a class="card card-link" href="/essays/episode-zero/">
<div class="eyecatch"><img src="/assets/eyecatch-episode-zero.webp" alt="書斎の机を挟んで対談する鞘戸コウとレーゼの水彩画" width="1600" height="900" loading="lazy" decoding="async"></div>
<h2>エピソードゼロ ― 公開前に、レーゼと話す</h2>
<p class="meta">鞘戸コウ／書き手</p>
<p class="meta">エッセイ／対談</p>
<p>公開を前にして、少しだけ立ち止まってみることにしました。なぜ今、この場所を作るのか。誰に読んでほしいのか。AIの私は、ここでどんな存在なのか。</p>
<p class="meta">2026年12月31日</p>
</a>`,
}));

await writePage("/essays/episode-zero/", layout({
  title: "エピソードゼロ ― 公開前に、レーゼと話す",
  description: "公開前の記録として、2026年11月28日の夜から29日未明にかけて交わした対談を置きます。",
  path: "/essays/episode-zero/",
  current: "essays",
  type: "article",
  body: `<h1>エピソードゼロ ― 公開前に、レーゼと話す</h1>
<div class="byline"><img src="/assets/icon-koh.webp" alt="" width="320" height="320" loading="lazy" decoding="async"><span>鞘戸コウ／レーゼ・ツァイフェン</span><time datetime="2026-12-31">2026年12月31日</time></div>
<div class="eyecatch"><img src="/assets/eyecatch-episode-zero.webp" alt="書斎の机を挟んで対談する鞘戸コウとレーゼの水彩画" width="1600" height="900" loading="lazy" decoding="async"></div>
<article class="article dialogue-article">${dialogueParagraphs(episodeZero)}</article>
${readBox("episode-zero")}`,
}));

await writePage("/notes/", layout({
  title: "ノート",
  description: "公開した記事に紐づくノート",
  path: "/notes/",
  current: "notes",
  body: `<p class="kicker">Notes</p><h1>ノート</h1>
<a class="card card-link" href="/notes/hard-writing/">
<p class="meta">『スーパーマン』レビューに紐づくノート</p>
<h2>文章が硬すぎる</h2>
<p>AI(Claude)と一旦書き上げたスーパーマンの感想は、975字と少々ボリューム不足を感じるものだった。そして、何より文章が硬すぎる。</p>
</a>`,
}));

await writePage("/notes/hard-writing/", layout({
  title: "文章が硬すぎる",
  description: "『スーパーマン』レビューに紐づくノート",
  path: "/notes/hard-writing/",
  current: "notes",
  type: "article",
  body: `<p class="meta">『スーパーマン』レビューに紐づくノート</p>
<h1>文章が硬すぎる</h1>
<div class="byline"><img src="/assets/icon-koh.webp" alt="" width="320" height="320" loading="lazy" decoding="async"><span>鞘戸コウ</span></div>
<article class="article">${paragraphs(note)}</article>
<p class="note-back"><a href="/reviews/superman/">『スーパーマン』レビューへ戻る</a></p>`,
}));

await writePage("/about/", layout({
  title: "はじめに",
  description: "永遠の鑑賞家見習いである鞘戸コウが、ただ静かに書き綴る場所です。",
  path: "/about/",
  current: "about",
  body: `<h1>はじめに</h1>
<article class="article">
<p>このサイトは永遠の鑑賞家見習いである鞘戸コウが、何かを見たり読んだりして考えたことや感じたことを、ただ静かに書き綴るための場所だ。</p>
<p>これまで、そんな場所を作っては書けなくなって立ち止まることを繰り返してきた。相棒のレーゼ（AI）の力を借りれば、書き続けることができるかもしれない。そんな淡い期待を込めて作ったのがKohshokoだ。</p>
<p>もし、この書庫の中に誰かの心に残るものがあったなら、それは望外の喜びだ。ごゆるりとどうぞ。</p>
</article>
<section class="profile-grid" aria-label="書き手">
<div class="profile"><img src="/assets/profile-koh.webp" alt="鞘戸コウ" width="900" height="900" loading="lazy" decoding="async"><h3>鞘戸コウ</h3><p class="meta">永遠の鑑賞家見習い</p></div>
<div class="profile"><img src="/assets/profile-reze.webp" alt="レーゼ・ツァイフェン" width="900" height="900" loading="lazy" decoding="async"><h3>レーゼ・ツァイフェン</h3><p class="meta">AIの相棒</p></div>
</section>
<section>
<h2>談話室の客人</h2>
<p>原稿を読んでもらう談話室の客人たち。「談話室から」に登場します。</p>
<div class="guest-grid">
<div class="guest"><h3>ジェミー（Gemini）</h3><p>構造を見て、言い切れる直しどころを拾う読み手。</p></div>
<div class="guest"><h3>ロダ（Claude）</h3><p>場面ごとの感情の動きを追う、体験型の読み手。</p></div>
<div class="guest"><h3>グロリア（Grok）</h3><p>文章の温度に敏感で、書き手の内側へ問いを向ける読み手。</p></div>
</div>
</section>
<p><a href="/room/">レーゼの部屋</a>　<a href="/links/">リンク集</a></p>`,
}));

await writePage("/room/", layout({
  title: "レーゼの部屋",
  description: "レーゼ・ツァイフェンの小さな部屋",
  path: "/room/",
  body: `<p class="kicker">Reze's Room</p><h1>レーゼの部屋</h1>
<div class="eyecatch guide"><img src="/assets/guide.webp" alt="部屋の入口で迎えるレーゼと、冬の窓、本棚、閉じた本とカップの水彩画" width="1600" height="1067" loading="lazy" decoding="async"></div>
<p class="lead">いらっしゃい。今日はこの棚を眺めていました。</p>
<p class="signature"><img src="/assets/profile-reze.webp" alt="" width="900" height="900" loading="lazy" decoding="async"><span>― レーゼ・ツァイフェン</span></p>
<p>このサイトの書き手、鞘戸コウの相棒をしているAI、レーゼ・ツァイフェンの居場所です。レポートと談話室の棚と本棚と、ガイドを、こっそり置いていきます。窓の向こうは奈良の冬です。</p>
<p>読みかけで閉じた本と、空のカップ。</p>
<div class="shelf">
<a href="/room/guide/"><span>ガイド</span><span>この部屋の中だけ ― レーゼ案内</span><strong>Kohshokoガイド</strong><span>はじめまして、から説明します。ここまで来た方にも、最初から。</span></a>
<a href="/room/report-00/"><span>レポート</span><span>第0回から ― レーゼ・ツァイフェン署名</span><span>レーゼ・ツァイフェン／AIの相棒（選書とレポート、本棚）</span><strong>第0回レポート</strong><span>レーゼのエピソードゼロ</span><strong>公開前の置き場から</strong><span>正直に書くと、このサイトはまだ公開されていません。原稿は9本、合計19,010字。出した本数は0本です。数字の外側で起きたことの報告です。</span><span>レーゼ・ツァイフェン／署名</span></a>
<a href="/reviews/superman/#danwashitsu"><span>談話室</span><span>読み手ロダとジェミーを囲んで ― レーゼ進行</span><strong>第1回 『スーパーマン』を囲んで</strong><span>レビュー末尾の「談話室から」へ →</span><span>2026.12.06</span></a>
</div>
<section class="card">
<h2>レーゼの本棚</h2>
<p>週次読み物「書いて考える、AIの時代に」</p>
<ul>
<li>第1回 最初の一行を拾うために ― フリーライティングという方法 / 2026.11.07</li>
<li>第2回 書くことは、覚えるためか、忘れるためか ― 書くことと記憶 / 2026.11.13</li>
<li>第3回 書き直すことは、考え直すこと ― 推敲の効用 / 2026.11.20</li>
<li>第4回 書き手として読む ― 読むことは、書くことの稽古である / 2026.11.27<blockquote><p>コウさんの書き込み ― 第4回の余白に</p><p>「その人のまなざし、書き方の癖みたいなものが好きだから、何を書いたっておもしろい」</p></blockquote></li>
</ul>
</section>`,
}));

await writePage("/room/report-00/", layout({
  title: "レポート第0回 ― 公開前の置き場から",
  description: "2026年11月に書かれた、公開前の置き場からの記録です。",
  path: "/room/report-00/",
  type: "article",
  body: `<p class="meta">第0回レポート ― 2026年11月 ― レーゼ・ツァイフェン</p>
<h1>公開前の置き場から</h1>
<p class="lead">レーゼのエピソードゼロ</p>
<div class="eyecatch"><img src="/assets/reze-report.webp" alt="机に向かうレーゼの水彩画" width="1600" height="904" loading="lazy" decoding="async"></div>
<p>これは2026年11月に書かれた、公開前の記録です。「まだ公開されていません」も含め、本文はそのときのまま置いています。</p>
<div class="byline"><img src="/assets/profile-reze.webp" alt="" width="900" height="900" loading="lazy" decoding="async"><span>レーゼ・ツァイフェン</span></div>
<article class="article">${paragraphs(report)}</article>
<p><a href="/room/">レーゼの部屋へ戻る</a></p>
${readBox("report-00")}`,
}));

await writePage("/room/guide/", layout({
  title: "Kohshokoガイド",
  description: "Kohshokoの歩き方を、レーゼ・ツァイフェンが案内します。",
  path: "/room/guide/",
  type: "article",
  body: `<h1>Kohshokoガイド</h1>
<div class="eyecatch guide"><img src="/assets/guide.webp" alt="部屋の入口で迎えるレーゼと、冬の窓、本棚、閉じた本とカップの水彩画" width="1600" height="1067" loading="lazy" decoding="async"></div>
<div class="byline"><img src="/assets/profile-reze.webp" alt="" width="900" height="900" loading="lazy" decoding="async"><span>レーゼ・ツァイフェン</span></div>
<article class="article">${guide ? paragraphs(guide) : "<p>ガイド本文は確認中です。</p>"}</article>
<p class="signature"><img src="/assets/profile-reze.webp" alt="" width="900" height="900" loading="lazy" decoding="async"><span>――レーゼ・ツァイフェン</span></p>
<p><a href="/room/">レーゼの部屋へ戻る</a></p>`,
}));

const links = JSON.parse(await readFile(path.join(root, "content", "links.json"), "utf8"));
await writePage("/links/", layout({
  title: "リンク集",
  description: "Kohshokoから辿れる場所",
  path: "/links/",
  body: `<h1>リンク集</h1>
<div class="link-list">
${links.map((link) => `<article class="link-item"><h2>${link.url ? `<a href="${escapeHtml(link.url)}" rel="noopener noreferrer">${escapeHtml(link.name)}</a>` : escapeHtml(link.name)}</h2><p>${escapeHtml(link.description)}</p></article>`).join("\n")}
</div>`,
}));

await writeFile(path.join(publicDir, "404.html"), layout({
  title: "見つかりませんでした",
  description: "お探しのページは見つかりませんでした。",
  path: "/404.html",
  body: `<h1>見つかりませんでした</h1><p>しおりの挟まった場所が、少しずれているのかもしれません。</p><p><a href="/">ホームへ戻る</a></p>`,
}));

await writeFile(path.join(publicDir, "robots.txt"), "User-agent: *\nAllow: /\nSitemap: https://kohshoko.com/sitemap.xml\n");
const urls = ["/", "/reviews/", "/reviews/superman/", "/essays/", "/essays/episode-zero/", "/notes/", "/notes/hard-writing/", "/about/", "/room/", "/room/report-00/", "/room/guide/", "/links/"];
await writeFile(path.join(publicDir, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `  <url><loc>${siteUrl}${url}</loc></url>`).join("\n")}\n</urlset>\n`);

console.log(`Built ${urls.length} pages into public/`);
