// 岡山県の市町村ごとのハザードマップ（出典：岡山県「市町村ハザードマップ」一覧）
(function () {
  "use strict";
  // 市町村の一覧は munis.js（City）
  function M() { return City.list.map(function (r) { return [r.name, r.romaji, r.kinds, r.hazard, r.lat, r.lon]; }); }
  var KIND = {
    "洪水": ["洪水", "Flood", "洪水", "홍수", "Lũ lụt"], "内水": ["内水", "Urban flooding", "内涝", "내수 침수", "Ngập úng đô thị"],
    "土砂": ["土砂", "Landslide", "泥石流", "토사 재해", "Sạt lở đất"], "津波": ["津波", "Tsunami", "海啸", "쓰나미", "Sóng thần"],
    "地震": ["地震", "Earthquake", "地震", "지진", "Động đất"], "高潮": ["高潮", "Storm surge", "风暴潮", "해일", "Nước dâng do bão"]
  };
  var LI = { ja: 0, en: 1, zh: 2, ko: 3, vi: 4 };
  function L(ja, e, v) { return window.I18N ? I18N.L(ja, e, v) : ja; }
  function lang() { return (window.I18N && I18N.lang) || "ja"; }
  function name(m) { return City.label(City.byName(m[0])); }
  function kinds(m) { var i = LI[lang()] || 0; return m[2].split("・").map(function (k) { return KIND[k] ? KIND[k][i] : k; }).join(i === 0 || i === 2 ? "・" : ", "); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var pick = null; // 一時的にほかの市町村を見ているとき
  function get() { return pick || City.get().name; }
  function set(v) { pick = v === City.get().name ? null : v; }

  function draw() {
    var sel = document.getElementById("hzCity"), out = document.getElementById("hzOut");
    if (!sel || !out) return;
    var cur = get();
    sel.innerHTML = M().map(function (m) { return '<option value="' + m[0] + '"' + (m[0] === cur ? " selected" : "") + ">" + esc(name(m)) + "</option>"; }).join("");
    var m = M().filter(function (x) { return x[0] === cur; })[0] || M()[0];
    var kasane = "https://disaportal.gsi.go.jp/maps/?ll=" + m[4] + "," + m[5] + "&z=13&base=pale";
    out.innerHTML =
      '<a class="main" href="' + m[3] + '" target="_blank" rel="noopener noreferrer"><strong>' + esc(L("{city}のハザードマップ", "{city} hazard map", { city: name(m) })) + "</strong><small>" + esc(L("市町村の公式ページ（{k}）", "Official page ({k})", { k: kinds(m) })) + "</small></a>" +
      '<a href="' + kasane + '" target="_blank" rel="noopener noreferrer"><strong>' + esc(L("重ねるハザードマップ（国土交通省）", "Multi-layer hazard map (MLIT)")) + "</strong><small>" + esc(L("{city}周辺の洪水・土砂・津波の危険を地図で重ねて見る", "See flood, landslide and tsunami risk around {city} on one map", { city: name(m) })) + "</small></a>";
  }
  function init() {
    var sel = document.getElementById("hzCity");
    if (!sel) return;
    sel.addEventListener("change", function () { set(sel.value); draw(); });
    sel.value = get(); draw();
    if (window.I18N) I18N.onChange(draw);
    City.onChange(function () { pick = null; draw(); });
  }
  if (document.readyState !== "loading") init(); else document.addEventListener("DOMContentLoaded", init);
})();
