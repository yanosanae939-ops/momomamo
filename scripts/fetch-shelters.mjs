// 国土地理院「指定緊急避難場所データ」から岡山県（27市町村）の分を site/data/shelters.json に保存する。
// 避難場所はあまり変わらないので、1週間は .cache の保存分を使う（GitHub Actions のキャッシュ）。
import { mkdir, readFile, writeFile, stat } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const S = require("../site/shelters-lib.js");

const CACHE = new URL("../.cache/shelters.json", import.meta.url);
const OUT = new URL("../site/data/shelters.json", import.meta.url);
const WEEK = 7 * 24 * 60 * 60 * 1000;

async function cached() {
  try {
    const s = await stat(CACHE);
    if (Date.now() - s.mtimeMs > WEEK) return null;
    const d = JSON.parse(await readFile(CACHE, "utf8"));
    return d && d.items && d.items.length ? d : null;
  } catch { return null; }
}

async function getJson(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "momomamo-shelters-fetcher" } });
      if (res.status === 404) return { features: [] }; // その場所に避難場所がないタイル
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } catch (e) {
      if (i === 2) throw e;
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
  }
}

async function fetchAll() {
  const tiles = S.tilesForBox(S.OKAYAMA_BBOX, S.Z), byKind = {};
  for (const kind of S.USE) {
    byKind[kind] = [];
    for (const [x, y] of tiles) {
      const fc = await getJson(S.url(kind, x, y));
      byKind[kind].push(...(fc.features || []));
      await new Promise((r) => setTimeout(r, 150)); // 国土地理院に負担をかけない
    }
  }
  const items = S.merge(byKind).filter(S.inOkayama);
  return { fetchedAt: new Date().toISOString(), source: "国土地理院 指定緊急避難場所データ", items };
}

try {
  let d = await cached();
  if (!d) {
    d = await fetchAll();
    if (d.items.length < 300) throw new Error("件数が少なすぎます: " + d.items.length);
    await mkdir(new URL("../.cache/", import.meta.url), { recursive: true });
    await writeFile(CACHE, JSON.stringify(d));
  }
  await mkdir(new URL("../site/data/", import.meta.url), { recursive: true });
  await writeFile(OUT, JSON.stringify(d));
  console.log("OK 避難場所", d.items.length, "件", d.fetchedAt);
} catch (e) {
  console.log("避難場所データを取得できませんでした（アプリは国土地理院を直接読みます）:", e.message);
}
