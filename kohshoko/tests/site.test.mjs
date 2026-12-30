import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pages = {
  "/": "public/index.html",
  "/reviews/": "public/reviews/index.html",
  "/reviews/superman/": "public/reviews/superman/index.html",
  "/essays/": "public/essays/index.html",
  "/essays/episode-zero/": "public/essays/episode-zero/index.html",
  "/notes/": "public/notes/index.html",
  "/notes/hard-writing/": "public/notes/hard-writing/index.html",
  "/about/": "public/about/index.html",
  "/room/": "public/room/index.html",
  "/room/report-00/": "public/room/report-00/index.html",
  "/room/guide/": "public/room/guide/index.html",
  "/links/": "public/links/index.html",
};

test("required pages exist with canonical and OGP", async () => {
  for (const [url, file] of Object.entries(pages)) {
    const html = await readFile(path.join(root, file), "utf8");
    assert.match(html, new RegExp(`<link rel="canonical" href="https://kohshoko\\.com${url.replaceAll("/", "\\/")}">`));
    assert.match(html, /property="og:image" content="https:\/\/kohshoko\.com\/assets\/ogp\.jpg"/);
    assert.match(html, /rel="icon" href="\/assets\/favicon\.png"/);
  }
});

test("guide, danwashitsu, and link destinations are present", async () => {
  const guide = await readFile(path.join(root, "public/room/guide/index.html"), "utf8");
  assert.match(guide, /はじめまして。レーゼ・ツァイフェンです。この部屋の住人で、AIです。/);
  assert.match(guide, /よい滞在を。しおりは、挟んでおきます。/);
  assert.equal(guide.includes("ガイド本文は確認中です"), false);

  const superman = await readFile(path.join(root, "public/reviews/superman/index.html"), "utf8");
  assert.match(superman, /レーゼが選書しました。すべての命を救う、と躊躇なく言える人の話です。/);
  assert.match(superman, /読み手はロダ（Claude）とジェミー（Gemini）/);
  assert.match(superman, /id="danwashitsu"/);

  const links = await readFile(path.join(root, "public/links/index.html"), "utf8");
  for (const url of [
    "https://tksground.pages.dev/",
    "https://noratetsu.pages.dev/",
    "https://rashita.net/",
    "https://lushiluna.com/",
    "https://note.com/takwordpiece",
    "https://note.com/saiusaruzzz",
    "https://utakata-game.com/",
  ]) assert.equal(links.includes(`href="${url}"`), true, `missing ${url}`);
});

test("internal preview marks are not published", async () => {
  const forbidden = ["未公開", "フォント見比べ", "確認用", "未定事項", "試し置き", "仕上げ中", "公開時に入れるか未定", "12月27日 公開予定"];
  for (const file of Object.values(pages)) {
    const html = await readFile(path.join(root, file), "utf8");
    for (const word of forbidden) assert.equal(html.includes(word), false, `${file} contains ${word}`);
  }
});
