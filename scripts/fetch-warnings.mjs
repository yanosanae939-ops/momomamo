// 気象庁の警報・注意報データから岡山県（27市町村）の分だけを取り出し、site/data/warnings.json に保存する。
// GitHub Actions が15分ごとに実行する。取れなかったときは何も書かずに終わる
// （アプリは気象庁のデータを直接読みに行く）。
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const W = require("../site/warnings.js"); // アプリと同じ読み取り処理で確かめる

const URL = W.URL;
const OUT = new globalThis.URL("../site/data/warnings.json", import.meta.url);

async function getJson(url, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "momomamo-warnings-fetcher" } });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 3000 * (i + 1)));
    }
  }
  throw last;
}

try {
  const data = await getJson(URL);
  const out = W.pick(data);
  if (!out) throw new Error("岡山県のデータが見つかりません");
  out[0]._fetchedAt = new Date().toISOString();
  out[0]._source = URL;
  if (!W.parse(out)) throw new Error("読み取りに失敗しました");
  await mkdir(new globalThis.URL("../site/data/", import.meta.url), { recursive: true });
  await writeFile(OUT, JSON.stringify(out));
  console.log("OK", out[0].reportDatetime, "地域数", out.reduce((n, r) => n + r.warning.class20Items.length, 0));
} catch (e) {
  console.log("警報データを取得できませんでした（アプリは気象庁を直接読みます）:", e.message);
}
