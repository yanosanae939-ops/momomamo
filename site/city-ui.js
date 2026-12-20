// 市町村の選択画面と、選んだ市町村で変わる表示
(function () {
  "use strict";
  function L(ja, e, v) { return window.I18N ? I18N.L(ja, e, v) : ja; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var AREAS = [["県南東部", "Southeast"], ["県南西部", "Southwest"], ["県北東部", "Northeast"], ["県北西部", "Northwest"]];
  var AREA_T = { "県南東部": ["县东南部", "현 남동부", "Đông Nam tỉnh"], "県南西部": ["县西南部", "현 남서부", "Tây Nam tỉnh"],
    "県北東部": ["县东北部", "현 북동부", "Đông Bắc tỉnh"], "県北西部": ["县西北部", "현 북서부", "Tây Bắc tỉnh"] };
  function areaName(a) { var l = (window.I18N && I18N.lang) || "ja"; if (l === "ja") return a[0]; if (l === "en") return a[1];
    return AREA_T[a[0]][{ zh: 0, ko: 1, vi: 2 }[l]]; }
  function link(href, title, sub, main) {
    return '<a' + (main ? ' class="main"' : "") + ' href="' + href + '" target="_blank" rel="noopener noreferrer"><strong>' + esc(title) + "</strong><small>" + esc(sub) + "</small></a>";
  }

  // ---------- 選ぶ画面 ----------
  function openPicker(first) {
    var box = $("cityPick"); if (!box) return;
    var cur = City.chosen() ? City.get().name : "";
    box.innerHTML =
      '<div class="cp-card" role="dialog" aria-modal="true" aria-labelledby="cpTitle">' +
      '<div class="cp-lang" role="group" aria-label="Language">' + [["ja", "日本語"], ["en", "English"], ["zh", "中文"], ["ko", "한국어"], ["vi", "Tiếng Việt"]].map(function (x) {
        return '<button type="button" data-lang="' + x[0] + '"' + (((window.I18N && I18N.lang) || "ja") === x[0] ? ' aria-pressed="true"' : "") + ">" + x[1] + "</button>"; }).join("") + "</div>" +
      '<div class="cp-head"><span class="momo" data-face="cheer" id="cpMomo"></span><div>' +
      '<h2 id="cpTitle">' + esc(L("住んでいる市町村をえらんでね", "Choose where you live")) + "</h2>" +
      "<p>" + esc(L("警報、ハザードマップ、連絡先がその市町村のものになります。あとから変えられます。", "Warnings, hazard maps and contacts will be for that city or town. You can change it later.")) + "</p></div></div>" +
      AREAS.map(function (a) {
        var items = City.list.filter(function (r) { return r.area === a[0]; });
        return '<div class="cp-group"><h3>' + esc(areaName(a)) + '</h3><div class="cp-grid">' + items.map(function (r) {
          var l = (window.I18N && I18N.lang) || "ja", txt = l === "ja" || l === "zh" ? esc(r.name) : esc(r.romaji) + "<small>" + esc(r.name) + "</small>";
          return '<button type="button" data-city="' + esc(r.name) + '"' + (r.name === cur ? ' aria-pressed="true"' : "") + ' lang="' + (l === "ja" || l === "zh" ? "ja" : l) + '">' + txt + "</button>";
        }).join("") + "</div></div>";
      }).join("") +
      (first ? "" : '<button type="button" class="cp-close" id="cpClose">' + esc(L("閉じる", "Close")) + "</button>") +
      "</div>";
    box.hidden = false; document.body.classList.add("cp-open");
    if (window.Momo) { var m = $("cpMomo"); if (m) Momo.paint(m, "cheer"); }
    box.querySelectorAll("[data-city]").forEach(function (b) {
      b.addEventListener("click", function () { City.set(b.getAttribute("data-city")); closePicker(); });
    });
    box.querySelectorAll("[data-lang]").forEach(function (b) {
      b.addEventListener("click", function () { var sel = $("langSel"); if (!sel) return; sel.value = b.getAttribute("data-lang"); sel.dispatchEvent(new Event("change", { bubbles: true })); });
    });
    var c = $("cpClose"); if (c) c.addEventListener("click", closePicker);
    var f = box.querySelector('[aria-pressed="true"]') || box.querySelector("[data-city]"); if (f) f.focus();
  }
  function closePicker() { var box = $("cityPick"); if (box) { box.hidden = true; box.innerHTML = ""; } document.body.classList.remove("cp-open");
    var b = $("cityBtn"); if (b) b.focus(); }

  // ---------- 選んだ市町村で変わる所 ----------
  function draw() {
    var r = City.get(), name = City.label(r), okayama = r.name === "岡山市";
    var b = $("cityBtn"); if (b) { b.textContent = name + " ▾"; b.setAttribute("aria-label", L("市町村を変える（いまは{city}）", "Change city or town (now {city})", { city: name })); }
    var t = $("cityTel");
    if (t) t.innerHTML = okayama ? esc(L("岡山市 危機管理室", "Okayama City Crisis Management Office")) + " <b>086-803-1082</b>"
      : (r.crisis ? esc(L("{city} 危機管理", "{city} Crisis Management", { city: name })) + " <b>" + esc(r.crisis) + "</b>"
        : esc(L("{office}（代表）", "{office} (main line)", { office: City.officeLabel(r) })) + " <b>" + esc(r.tel) + "</b>");
    var w = $("warnTitle"); if (w) w.textContent = L("{city}の警報・注意報", "Warnings and advisories for {city}", { city: name });
    var now = $("nowCity");
    if (now) now.innerHTML = okayama
      ? link("https://www.city.okayama.jp/emergencyinfo/emergency_list1.html", L("岡山市｜現在の緊急情報", "Okayama City | Current emergency information"), L("市が出している避難情報など", "Evacuation information issued by the city"), true) +
        link("https://www.city.okayama.jp/bosai/hazardmap/index.html", L("岡山市｜WEB版ハザードマップ", "Okayama City | Online hazard map"), L("避難所の開設状況、ルート、車中泊・ペット避難の可否", "Which shelters are open, routes, and whether car sleeping and pets are allowed"), true)
      : link(r.hazard, L("{city}｜ハザードマップ・防災情報", "{city} | Hazard maps and disaster info", { city: name }), L("市町村の公式ページ。避難情報は市町村のホームページや防災メールでも出ます", "The official page. Evacuation info is also posted on the city or town website and disaster email"), true);
    var h = $("hinanCity");
    if (h) h.innerHTML = okayama
      ? '<div class="links pair">' +
        link("https://www.city.okayama.jp/kurashi/0000022360.html", L("洪水のとき", "For floods"), L("洪水避難場所の一覧", "List of flood evacuation sites")) +
        link("https://www.city.okayama.jp/kurashi/0000022362.html", L("地震のとき", "For earthquakes"), L("地震避難場所の一覧", "List of earthquake evacuation sites")) + "</div>"
      : '<div class="links">' + link(r.hazard, L("{city}の避難場所・ハザードマップ", "Evacuation sites and hazard maps for {city}", { city: name }), L("避難場所は市町村のハザードマップ・防災マップにのっています", "Evacuation sites are shown on the city or town's hazard and disaster maps"), true) + "</div>";
    var only = document.querySelectorAll("[data-only-okayama]");
    for (var i = 0; i < only.length; i++) only[i].hidden = !okayama;
  }

  function init() {
    var b = $("cityBtn"); if (b) b.addEventListener("click", function () { openPicker(false); });
    document.addEventListener("keydown", function (e) { var box = $("cityPick"); if (e.key === "Escape" && box && !box.hidden && City.chosen()) closePicker(); });
    draw();
    City.onChange(draw);
    if (window.I18N) I18N.onChange(function () { draw(); var box = $("cityPick"); if (box && !box.hidden) openPicker(!City.chosen()); });
    if (!City.chosen()) openPicker(true);
  }
  window.CityUI = { open: openPicker };
  if (document.readyState !== "loading") init(); else document.addEventListener("DOMContentLoaded", init);
})();
