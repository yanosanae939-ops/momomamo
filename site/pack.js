// わが家のそなえパック：位置情報から、近くの避難場所・地図・連絡先をスマホに保存する
// 位置と保存した情報は、このスマホの中（localStorage と端末のキャッシュ）だけに置く
(function () {
  var S = window.Shelters;
  var PKEY = "momomamo-pack", LKEY = "momomamo-shelters";
  var MAPZ = 15, MAP_TILES = 1; // 中心のタイルと周り1枚ずつ（3×3）を保存
  var STD = "https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png";
  var FLOOD = "https://disaportaldata.gsi.go.jp/raster/01_flood_l2_shinsuishin_data/{z}/{x}/{y}.png";
  var WARDS = {
    "北": { ja: "北区役所", en: "Kita Ward Office", addr: "岡山市北区大供一丁目1-1（市役所本庁舎）" },
    "中": { ja: "中区役所", en: "Naka Ward Office", addr: "岡山市中区浜三丁目7-15" },
    "東": { ja: "東区役所", en: "Higashi Ward Office", addr: "岡山市東区西大寺南一丁目2-4" },
    "南": { ja: "南区役所", en: "Minami Ward Office", addr: "岡山市南区浦安南町495-5" }
  };
  function L(ja, e, v) { return window.I18N ? I18N.L(ja, e, v) : ja; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  var pack = load(PKEY, { places: {}, sel: "current" });
  var SLOTS = { current: ["現在地", "Current location"], home: ["自宅", "Home"], school: ["保育園・学校", "Daycare / school"] };

  // ---------- 位置情報 ----------
  function getPos(timeout) {
    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation) return reject(new Error("unsupported"));
      navigator.geolocation.getCurrentPosition(function (p) { resolve({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }); },
        function (e) { reject(e); }, { enableHighAccuracy: false, timeout: timeout || 15000, maximumAge: 5 * 60 * 1000 });
    });
  }

  // ---------- 避難場所の一覧 ----------
  var list = (load(LKEY, null) || {}).items || null;
  function fetchJson(u) { return fetch(u, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }); }
  function shelterList(pos) {
    // 1) 公開サイトに用意した岡山市の一覧  2) だめなら国土地理院から、その場所の周りだけ直接読む  3) それもだめなら前に保存した一覧
    return fetchJson("data/shelters.json").then(function (d) {
      if (!d || !d.items || !d.items.length) throw new Error("empty");
      list = d.items; save(LKEY, { at: d.fetchedAt, items: list }); return list;
    }).catch(function () {
      if (!pos) throw new Error("no position");
      var x = S.tileX(pos.lon, S.Z), y = S.tileY(pos.lat, S.Z), jobs = [], byKind = {};
      ["04", "01"].forEach(function (k) {
        byKind[k] = [];
        for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {
          jobs.push(fetchJson(S.url(k, x + dx, y + dy)).then(function (fc) { byKind[k] = byKind[k].concat(fc.features || []); }).catch(function () {}));
        }
      });
      return Promise.all(jobs).then(function () {
        var items = S.merge(byKind);
        if (!items.length) throw new Error("no shelters");
        var merged = (list || []).concat(items);
        list = merged; save(LKEY, { at: new Date().toISOString(), items: merged }); return list;
      });
    }).catch(function (e) { if (list && list.length) return list; throw e; });
  }

  // ---------- 地図タイル ----------
  function px(lat, lon, z) {
    var n = Math.pow(2, z) * 256, r = lat * Math.PI / 180;
    return { x: (lon + 180) / 360 * n, y: (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n };
  }
  function tileUrls(lat, lon) {
    var c = px(lat, lon, MAPZ), tx = Math.floor(c.x / 256), ty = Math.floor(c.y / 256), out = [];
    for (var dx = -MAP_TILES; dx <= MAP_TILES; dx++) for (var dy = -MAP_TILES; dy <= MAP_TILES; dy++) {
      [STD, FLOOD].forEach(function (t) { out.push(t.replace("{z}", MAPZ).replace("{x}", tx + dx).replace("{y}", ty + dy)); });
    }
    return out;
  }
  function saveTiles(urls) {
    if (!("caches" in window)) return Promise.resolve();
    return caches.open("momomamo-tiles").then(function (c) {
      return Promise.all(urls.map(function (u) {
        return c.match(u).then(function (hit) {
          if (hit) return;
          return fetch(u, { mode: "no-cors" }).then(function (res) { return c.put(u, res); }).catch(function () {});
        });
      }));
    }).catch(function () {});
  }
  function mapHTML(p) {
    var c = px(p.lat, p.lon, MAPZ), tx = Math.floor(c.x / 256), ty = Math.floor(c.y / 256), h = "";
    for (var dx = -MAP_TILES; dx <= MAP_TILES; dx++) for (var dy = -MAP_TILES; dy <= MAP_TILES; dy++) {
      var left = (tx + dx) * 256 - c.x, top = (ty + dy) * 256 - c.y;
      var pos = 'style="left:calc(50% + ' + left.toFixed(0) + 'px);top:calc(50% + ' + top.toFixed(0) + 'px)"';
      h += '<img alt="" onerror="this.style.visibility=\'hidden\'" ' + pos + ' src="' + STD.replace("{z}", MAPZ).replace("{x}", tx + dx).replace("{y}", ty + dy) + '">';
      h += '<img alt="" class="ov" ' + pos + ' src="' + FLOOD.replace("{z}", MAPZ).replace("{x}", tx + dx).replace("{y}", ty + dy) + '" onerror="this.remove()">';
    }
    function pin(lat, lon, cls, label) {
      var q = px(lat, lon, MAPZ);
      return '<span class="pin ' + cls + '" style="left:calc(50% + ' + (q.x - c.x).toFixed(0) + 'px);top:calc(50% + ' + (q.y - c.y).toFixed(0) + 'px)">' + label + "</span>";
    }
    (p.quake || []).forEach(function (s, i) { h += pin(s.lat, s.lon, "q", i + 1); });
    h += pin(p.lat, p.lon, "me", "");
    return '<div class="pmap" role="img" aria-label="' + esc(L("保存した地図。数字は地震のときの避難場所、丸は保存した場所", "Saved map. Numbers are earthquake evacuation sites; the dot is the saved location")) + '">' + h + "</div>" +
      '<p class="pmap-legend"><span class="lg-me"></span>' + L("保存した場所", "Saved location") + '<span class="lg-q">1</span>' + L("地震のときの避難場所", "Earthquake site") +
      '<span class="lg-fl"></span>' + L("洪水で浸水する想定の範囲（色が濃いほど深い）", "Expected flood area (darker = deeper)") + "</p>" +
      '<p class="pmap-src">' + L("地図：国土地理院 地理院タイル／洪水浸水想定：重ねるハザードマップ", "Map: GSI tiles / Flood: GSI Hazard Map Portal") + "</p>";
  }

  // ---------- 保存 ----------
  function build(slot, pos, items) {
    var place = { lat: +pos.lat.toFixed(5), lon: +pos.lon.toFixed(5), at: new Date().toISOString(),
      quake: S.nearest(items, pos.lat, pos.lon, "04", 3), flood: S.nearest(items, pos.lat, pos.lon, "01", 3) };
    var w = null; for (var i = 0; i < place.quake.length && !w; i++) w = S.ward(place.quake[i].a);
    if (!w) for (i = 0; i < place.flood.length && !w; i++) w = S.ward(place.flood[i].a);
    place.ward = w;
    place.muni = whichMuni(place);
    pack.places[slot] = place;
    save(PKEY, pack);
    return saveTiles(tileUrls(place.lat, place.lon)).then(function () { return place; });
  }
  var busy = false;
  function update(slot, quiet) {
    if (busy) return Promise.resolve(null);
    busy = true; setBusy(true);
    say("calm", function () { return L("いまの場所を確かめているよ…", "Checking where you are…"); });
    return getPos().then(function (pos) {
      return shelterList(pos).then(function (items) { return build(slot, pos, items); });
    }).then(function (place) {
      pack.sel = slot; save(PKEY, pack); render();
      say("cheer", function () { return slot === "current" ? L("保存したよ！電波がなくても見られるよ", "Saved! You can see this without a signal.")
        : L("{place}として保存したよ", "Saved as {place}.", { place: L(SLOTS[slot][0], SLOTS[slot][1]) }); });
      return place;
    }).catch(function (e) {
      var denied = e && e.code === 1;
      if (!quiet) say("alert", function () { return denied ? L("位置情報の利用が許可されていないよ。設定で許可してね", "Location access is off. Turn it on in your settings.")
        : L("保存できなかったよ。電波のある場所でもう一度ためしてね", "Couldn't save. Try again where you have a signal."); });
      render(); return null;
    }).then(function (r) { busy = false; setBusy(false); return r; });
  }

  // ---------- 表示 ----------
  var $ = function (id) { return document.getElementById(id); };
  var lastSay = null;
  function say(face, text) {
    if (typeof text === "function") { lastSay = [face, text]; text = text(); }
    var m = $("momoPack"), t = $("packSay");
    if (m && window.Momo && m.getAttribute("data-face") !== face) Momo.paint(m, face);
    if (t) t.textContent = text;
  }
  function fmt(iso) { return window.I18N ? I18N.fmt(iso) : iso; }
  function distText(s) {
    var m = s.d >= 1000 ? (s.d / 1000).toFixed(1) + "km" : (Math.round(s.d / 10) * 10) + "m";
    return L("{dir}へ約{m}", "About {m} to the {dir}", { dir: window.I18N ? I18N.dir(s.b) : S.dir(s.b), m: m });
  }
  function listHTML(arr) {
    if (!arr || !arr.length) return '<p class="note">' + L("近くに見つかりませんでした。", "None found nearby.") + "</p>";
    return '<ol class="sh-list">' + arr.map(function (s) {
      return "<li><b>" + esc(s.n) + "</b><span class=\"dist\">" + esc(distText(s)) + "</span>" + (s.a ? "<small>" + esc(s.a) + "</small>" : "") + "</li>";
    }).join("") + "</ol>";
  }
  // その場所の市町村（避難場所の住所から。なければいちばん近い役所・役場）
  function whichMuni(place) {
    var all = (place.quake || []).concat(place.flood || []);
    for (var i = 0; i < all.length; i++) { var m = S.muni && S.muni(all[i].a); if (m) return m; }
    if (!window.City) return null;
    var best = null, bd = Infinity;
    City.list.forEach(function (r) { var d = S.distance(place.lat, place.lon, r.lat, r.lon); if (d < bd) { bd = d; best = r; } });
    return best ? best.name : null;
  }
  function contactsHTML(p) {
    var w = p && p.ward, o = w && WARDS[w];
    var r = window.City && (City.byName(p && p.muni) || City.get());
    var okayama = !r || r.name === "岡山市";
    return '<ul class="contacts">' +
      (okayama && o ? "<li><b>" + esc(L(o.ja, o.en)) + "</b><span>" + esc(o.addr) + "</span></li>" : "") +
      (okayama
        ? "<li><b>" + L("岡山市役所（代表）", "Okayama City Hall (main line)") + '</b><span class="tel">086-803-1000</span><small>' + L("休日・夜間の緊急の用件もこちら", "Also for urgent matters on holidays and at night") + "</small></li>" +
          "<li><b>" + L("岡山市 危機管理室", "Okayama City Crisis Management Office") + '</b><span class="tel">086-803-1082</span></li>'
        : r.crisis
          ? "<li><b>" + esc(L("{city} 危機管理", "{city} Crisis Management", { city: City.label(r) })) + '</b><span class="tel">' + esc(r.crisis) + "</span></li>"
          : "<li><b>" + esc(L("{office}（代表）", "{office} (main line)", { office: City.officeLabel(r) })) + '</b><span class="tel">' + esc(r.tel) + "</span></li>") +
      "<li><b>" + L("岡山県 危機管理課", "Okayama Prefecture Crisis Management Division") + '</b><span class="tel">086-226-7294</span></li>' +
      "<li><b>" + L("消防・救急／警察", "Fire & ambulance / Police") + '</b><span class="tel">119 ／ 110</span></li>' +
      "<li><b>" + L("災害用伝言ダイヤル", "Disaster Emergency Message Dial") + '</b><span class="tel">171</span></li></ul>';
  }
  function placeHTML(p, slot) {
    return '<p class="pack-meta">' + esc(L(SLOTS[slot][0], SLOTS[slot][1])) + "　" + esc(L("{t} に保存", "Saved {t}", { t: fmt(p.at) })) + "</p>" +
      "<h3>" + L("地震のときの避難場所", "Evacuation sites for earthquakes") + "</h3>" + listHTML(p.quake) +
      "<h3>" + L("洪水のときの避難場所", "Evacuation sites for floods") + "</h3>" + listHTML(p.flood) +
      "<h3>" + L("まわりの地図", "Map of the area") + "</h3>" + mapHTML(p) +
      "<h3>" + L("連絡先", "Contacts") + "</h3>" + contactsHTML(p);
  }
  function render() {
    var tabs = $("packTabs"), body = $("packBody");
    if (!tabs || !body) return;
    var keys = Object.keys(SLOTS).filter(function (k) { return pack.places[k]; });
    if (keys.indexOf(pack.sel) < 0) pack.sel = keys[0] || "current";
    tabs.innerHTML = keys.length > 1 ? keys.map(function (k) {
      return '<button type="button" role="tab" aria-selected="' + (k === pack.sel) + '" data-slot="' + k + '">' + esc(L(SLOTS[k][0], SLOTS[k][1])) + "</button>";
    }).join("") : "";
    tabs.querySelectorAll("button").forEach(function (b) { b.addEventListener("click", function () { pack.sel = b.dataset.slot; save(PKEY, pack); render(); }); });
    var p = pack.places[pack.sel];
    body.innerHTML = p ? placeHTML(p, pack.sel)
      : '<div class="pack-empty"><p><b>' + L("まだ保存していません", "Nothing saved yet") + "</b></p><p>" +
        L("「現在地で準備する」を押すと、近くの避難場所と地図、連絡先をこのスマホに保存します。家や保育園にいるときに登録しておくと安心です。", "Tap \"Prepare for where I am\" to save nearby evacuation sites, a map and contacts on this phone. Register your home and daycare while you're there.") + "</p></div>";
    var now = $("packNow"); if (now && !busy) now.textContent = L("現在地で準備する", "Prepare for where I am");
    var h = $("packHome"); if (h) h.textContent = L("今いる場所を「自宅」に登録", "Register this place as Home");
    var sc = $("packSchool"); if (sc) sc.textContent = L("今いる場所を「保育園・学校」に登録", "Register this place as Daycare / School");
  }
  function setBusy(b) {
    ["packNow", "packHome", "packSchool"].forEach(function (id) { var el = $(id); if (el) el.disabled = b; });
    var now = $("packNow"); if (now && b) now.textContent = L("保存中…", "Saving…");
  }

  // ---------- 地震モード用 ----------
  // いちばん役に立つ保存済みの場所（新しい現在地 → 自宅 → 保育園）
  function best() {
    var p = pack.places, c = p.current;
    if (c && Date.now() - new Date(c.at).getTime() < 6 * 3600 * 1000) return { slot: "current", place: c };
    if (p.home) return { slot: "home", place: p.home };
    if (c) return { slot: "current", place: c };
    if (p.school) return { slot: "school", place: p.school };
    return null;
  }
  // 地震の直後：GPSは電波がなくても使えるので、いまの場所で計算し直す（保存した一覧を使う）
  function locateNow() {
    return getPos(8000).then(function (pos) {
      if (!list || !list.length) throw new Error("no list");
      var place = { lat: pos.lat, lon: pos.lon, at: new Date().toISOString(), quake: S.nearest(list, pos.lat, pos.lon, "04", 3), flood: S.nearest(list, pos.lat, pos.lon, "01", 3) };
      for (var i = 0; i < place.quake.length && !place.ward; i++) place.ward = S.ward(place.quake[i].a);
      return { slot: "current", place: place };
    }).catch(function () { return best(); });
  }

  // ---------- はじまり ----------
  function init() {
    if (!$("packBody")) return;
    $("packNow").addEventListener("click", function () { update("current"); });
    $("packHome").addEventListener("click", function () { update("home"); });
    $("packSchool").addEventListener("click", function () { update("school"); });
    render();
    var p = best();
    say(p ? "smile" : "calm", function () { return p ? L("保存した情報は、電波がなくても見られるよ", "Your saved info works without a signal.") : L("近くの避難場所を保存しておこう", "Let's save the evacuation sites near you."); });
    // 位置情報がすでに許可されていれば、開くたびに自動で更新
    function auto() {
      if (!navigator.permissions || !navigator.permissions.query) return;
      navigator.permissions.query({ name: "geolocation" }).then(function (st) {
        if (st.state !== "granted") return;
        var c = pack.places.current;
        if (!c || Date.now() - new Date(c.at).getTime() > 25 * 60 * 1000) update("current", true);
      }).catch(function () {});
    }
    auto();
    setInterval(function () { if (!document.hidden) auto(); }, 30 * 60 * 1000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) auto(); });
    if (window.I18N) I18N.onChange(function () { render(); if (lastSay) say(lastSay[0], lastSay[1]); });
  }
  window.Pack = { best: best, locateNow: locateNow, placeHTML: placeHTML, mapHTML: mapHTML, listHTML: listHTML, contactsHTML: contactsHTML, update: update };
  if (document.readyState !== "loading") init(); else document.addEventListener("DOMContentLoaded", init);
})();
