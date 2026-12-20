// ももまも：電波がなくても開けるようにする仕組み（Service Worker）
// __VERSION__ は公開のときに自動で書きかわる（新しい版が届くようにするため）
var VERSION = "__VERSION__";
var CACHE = "momomamo-" + VERSION;
var TILES = "momomamo-tiles"; // 保存した地図。版が変わっても残す
var FILES = [
  "./",
  "index.html",
  "privacy.html",
  "style.css",
  "manifest.webmanifest",
  "i18n-en.js",
  "i18n-en-pack.js",
  "i18n-zh.js",
  "i18n-ko.js",
  "i18n-vi.js",
  "i18n.js",
  "momo.js",
  "munis.js",
  "auth.js",
  "warnings.js",
  "shelters-lib.js",
  "pack.js",
  "quake.js",
  "hazard.js",
  "city-ui.js",
  "kokoroe.js",
  "mode.js",
  "lock.js",
  "family-sync.js",
  "settings-sync.js",
  "app.js",
  "fonts/fonts.css",
  "fonts/files/biz-udpgothic-japanese-400-normal.woff2",
  "fonts/files/biz-udpgothic-japanese-700-normal.woff2",
  "fonts/files/biz-udpgothic-latin-400-normal.woff2",
  "fonts/files/biz-udpgothic-latin-700-normal.woff2",
  "fonts/files/zen-maru-gothic-japanese-700-normal.woff2",
  "fonts/files/zen-maru-gothic-japanese-900-normal.woff2",
  "fonts/files/zen-maru-gothic-latin-700-normal.woff2",
  "fonts/files/zen-maru-gothic-latin-900-normal.woff2",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== TILES; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// 取りに行って、だめなら保存した分を返す
function networkFirst(req) {
  return fetch(req).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req).then(function (hit) { return hit || caches.match("index.html"); });
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  // 地図（国土地理院）：保存した分を先に使う
  if (/cyberjapandata\.gsi\.go\.jp|disaportaldata\.gsi\.go\.jp/.test(url.hostname) && /\.png$/.test(url.pathname)) {
    e.respondWith(caches.open(TILES).then(function (c) {
      return c.match(req).then(function (hit) { return hit || fetch(req).catch(function () { return new Response("", { status: 504 }); }); });
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;
  // 画面そのものと警報・避難場所のデータは、新しいものを優先
  if (req.mode === "navigate" || /\/data\/.+\.json$/.test(url.pathname)) { e.respondWith(networkFirst(req)); return; }
  // そのほかのファイルは保存した分を使う
  e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req); }));
});
