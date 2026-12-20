// 国土地理院「指定緊急避難場所データ」（地理院タイル GeoJSON, ズーム10）を扱う共通処理
// アプリ（ブラウザ）と、公開時のデータ取得プログラム（Node）の両方で使う
(function (root) {
  var Z = 10;
  // 災害の種類（地理院タイルの番号）
  var KINDS = {
    "01": ["洪水", "Flood"], "02": ["崖崩れ・土石流・地滑り", "Landslide"], "03": ["高潮", "Storm surge"],
    "04": ["地震", "Earthquake"], "05": ["津波", "Tsunami"], "06": ["大規模な火事", "Large fire"],
    "07": ["内水氾濫", "Inland flooding"], "08": ["火山現象", "Volcano"]
  };
  var USE = ["04", "01", "02", "05", "03", "07"]; // アプリで使う種類
  var OKAYAMA_BBOX = { s: 34.29, n: 35.36, w: 133.26, e: 134.42 }; // 岡山県をふくむ範囲

  function tileX(lon, z) { return Math.floor((lon + 180) / 360 * Math.pow(2, z)); }
  function tileY(lat, z) { var r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * Math.pow(2, z)); }
  function tilesForBox(b, z) {
    var out = [];
    for (var x = tileX(b.w, z); x <= tileX(b.e, z); x++)
      for (var y = tileY(b.n, z); y <= tileY(b.s, z); y++) out.push([x, y]);
    return out;
  }
  function url(kind, x, y) { return "https://cyberjapandata.gsi.go.jp/xyz/skhb" + kind + "/" + Z + "/" + x + "/" + y + ".geojson"; }

  function pick(p, keys) {
    for (var i = 0; i < keys.length; i++) { var v = p[keys[i]]; if (v != null && String(v).trim()) return String(v).trim(); }
    return "";
  }
  // 1件の地物を { n:名前, a:住所, lat, lon } にそろえる（属性名の違いに備えて複数の候補を見る）
  function norm(f) {
    if (!f || !f.geometry || f.geometry.type !== "Point") return null;
    var p = f.properties || {}, c = f.geometry.coordinates;
    var n = pick(p, ["name", "名称", "施設・場所名", "施設名"]);
    if (!n) { for (var k in p) { if (k.charAt(0) !== "_" && typeof p[k] === "string" && p[k].trim()) { n = p[k].trim(); break; } } }
    return { n: n, a: pick(p, ["address", "住所", "所在地"]), lat: +c[1], lon: +c[0] };
  }
  // 種類ごとの地物を1つの一覧にまとめる（同じ場所は1件にして、対応する災害を k に入れる）
  function merge(byKind) {
    var map = {};
    Object.keys(byKind).forEach(function (kind) {
      (byKind[kind] || []).forEach(function (f) {
        var s = norm(f); if (!s || !isFinite(s.lat) || !isFinite(s.lon)) return;
        var key = s.n + "|" + s.lat.toFixed(5) + "|" + s.lon.toFixed(5);
        if (!map[key]) { s.k = []; map[key] = s; }
        if (map[key].k.indexOf(kind) < 0) map[key].k.push(kind);
      });
    });
    return Object.keys(map).map(function (k) { var s = map[k]; s.k.sort(); return s; });
  }
  var MUNI = /^(岡山県)?(岡山市|倉敷市|津山市|玉野市|笠岡市|井原市|総社市|高梁市|新見市|備前市|瀬戸内市|赤磐市|真庭市|美作市|浅口市|(和気郡)?和気町|(都窪郡)?早島町|(浅口郡)?里庄町|(小田郡)?矢掛町|(真庭郡)?新庄村|(苫田郡)?鏡野町|(勝田郡)?(勝央町|奈義町)|(英田郡)?西粟倉村|(久米郡)?(久米南町|美咲町)|(加賀郡)?吉備中央町)/;
  // 岡山県内か（範囲の中で、住所があれば県内の市町村名で始まるもの）
  function inOkayama(s) {
    var b = OKAYAMA_BBOX;
    if (!(s.lat >= b.s && s.lat <= b.n && s.lon >= b.w && s.lon <= b.e)) return false;
    return !s.a || s.a.indexOf("岡山県") === 0 || MUNI.test(s.a);
  }
  function distance(lat1, lon1, lat2, lon2) {
    var R = 6371000, t = Math.PI / 180, dLat = (lat2 - lat1) * t, dLon = (lon2 - lon1) * t;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * t) * Math.cos(lat2 * t) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(a));
  }
  function bearing(lat1, lon1, lat2, lon2) {
    var t = Math.PI / 180, y = Math.sin((lon2 - lon1) * t) * Math.cos(lat2 * t);
    var x = Math.cos(lat1 * t) * Math.sin(lat2 * t) - Math.sin(lat1 * t) * Math.cos(lat2 * t) * Math.cos((lon2 - lon1) * t);
    return (Math.atan2(y, x) / t + 360) % 360;
  }
  var DIR_JA = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"], DIR_EN = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
  function dir(deg, en) { var i = Math.round(deg / 45) % 8; return en ? DIR_EN[i] : DIR_JA[i]; }
  function nearest(list, lat, lon, kind, n) {
    return (list || []).filter(function (s) { return !kind || s.k.indexOf(kind) >= 0; })
      .map(function (s) { return { s: s, d: distance(lat, lon, s.lat, s.lon) }; })
      .sort(function (a, b) { return a.d - b.d; }).slice(0, n || 3)
      .map(function (x) { return { n: x.s.n, a: x.s.a, lat: x.s.lat, lon: x.s.lon, k: x.s.k, d: Math.round(x.d), b: Math.round(bearing(lat, lon, x.s.lat, x.s.lon)) }; });
  }
  // 住所から市町村名を取り出す（郡名は外す）
  function muni(addr) { var m = MUNI.exec(addr || ""); if (!m) return null; return m[0].replace(/^岡山県/, "").replace(/^.+郡/, ""); }
  function ward(addr) { var m = /岡山市(北|中|東|南)区/.exec(addr || ""); return m ? m[1] : null; }

  root.Shelters = { Z: Z, KINDS: KINDS, USE: USE, OKAYAMA_BBOX: OKAYAMA_BBOX, tileX: tileX, tileY: tileY, tilesForBox: tilesForBox, url: url,
    norm: norm, merge: merge, inOkayama: inOkayama, distance: distance, bearing: bearing, dir: dir, nearest: nearest, ward: ward, muni: muni };
  if (typeof module !== "undefined") module.exports = root.Shelters;
})(typeof window !== "undefined" ? window : globalThis);
