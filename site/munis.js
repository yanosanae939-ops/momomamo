// 岡山県の27市町村（ももまもで選べる地域）
// [名前, ローマ字, 気象庁の地域コード, 役所・役場の代表電話, ハザードマップの種類, 公式ハザードマップ, 緯度, 経度, 地域]
// ハザードマップ：岡山県「市町村ハザードマップ」一覧。代表電話：各市町村の役所・役場の代表番号。
(function () {
  "use strict";
  var M = [["岡山市", "Okayama", "3310000", "086-803-1000", "洪水・内水・土砂・津波・地震・高潮", "https://www.city.okayama.jp/bosai/hazardmap/index.html", 34.655, 133.919, "県南東部"],
    ["倉敷市", "Kurashiki", "3320200", "086-426-3030", "洪水・土砂・津波・地震・高潮", "https://www.city.kurashiki.okayama.jp/anzen/disaster/1002627/1002683/1011275.html", 34.585, 133.772, "県南西部"],
    ["津山市", "Tsuyama", "3320300", "0868-32-2041", "洪水・土砂", "https://www.city.tsuyama.lg.jp/article?articleId=65b39766319ffe392a806ac8", 35.069, 134.004, "県北東部"],
    ["玉野市", "Tamano", "3320400", "0863-32-5588", "洪水・土砂・津波・高潮", "https://www.city.tamano.lg.jp/site/bousai/list22-66.html", 34.492, 133.946, "県南東部"],
    ["笠岡市", "Kasaoka", "3320500", "0865-69-2121", "洪水・土砂・津波・内水・地震", "http://www.city.kasaoka.okayama.jp/soshiki/10/33421.html", 34.507, 133.507, "県南西部"],
    ["井原市", "Ibara", "3320700", "0866-62-9500", "洪水・土砂", "https://www.city.ibara.okayama.jp/soshiki/4/1986.html", 34.598, 133.464, "県南西部"],
    ["総社市", "Soja", "3320800", "0866-92-8200", "洪水・土砂", "https://www.city.soja.okayama.jp/soshiki/7/1774.html", 34.673, 133.747, "県南西部"],
    ["高梁市", "Takahashi", "3320900", "0866-21-0200", "洪水・土砂", "https://www.city.takahashi.lg.jp/soshiki/102/bousaimappu.html", 34.792, 133.617, "県北西部"],
    ["新見市", "Niimi", "3321000", "0867-72-6111", "洪水・土砂", "https://www.city.niimi.okayama.jp/kurashi/kurashi_detail/index/101.html", 34.977, 133.471, "県北西部"],
    ["備前市", "Bizen", "3321100", "0869-64-3301", "洪水・土砂・津波・地震", "https://www.city.bizen.okayama.jp/site/bosai/4319.html", 34.745, 134.188, "県南東部"],
    ["瀬戸内市", "Setouchi", "3321200", "0869-22-1111", "洪水・土砂・地震・津波", "https://www.city.setouchi.lg.jp/soshiki/3/", 34.665, 134.093, "県南東部"],
    ["赤磐市", "Akaiwa", "3321300", "086-955-4782", "洪水・土砂・地震", "http://www.city.akaiwa.lg.jp/kurashi/bosai/hazard/index.html", 34.755, 134.019, "県南東部"],
    ["真庭市", "Maniwa", "3321400", "0867-42-1111", "洪水・土砂", "https://www.city.maniwa.lg.jp/soshiki/2/41431.html", 35.076, 133.753, "県北西部"],
    ["美作市", "Mimasaka", "3321500", "0868-72-1111", "洪水・土砂", "http://www.city.mimasaka.lg.jp/soshiki/soumu/kikikanri/1462153723350.html", 35.009, 134.149, "県北東部"],
    ["浅口市", "Asakuchi", "3321600", "0865-44-7000", "洪水・土砂・津波", "https://www.city.asakuchi.lg.jp/page/1022.html", 34.528, 133.585, "県南西部"],
    ["和気町", "Wake", "3334600", "0869-93-1121", "洪水・土砂", "https://www.town.wake.lg.jp/soshiki/somu/gyomunaiyo/3_1/2/1/67.html", 34.802, 134.157, "県南東部"],
    ["早島町", "Hayashima", "3342300", "086-482-0611", "洪水・土砂", "https://www.town.hayashima.lg.jp/soshiki/somu/gyomu/anzen_anshin/bosai/1918.html", 34.601, 133.828, "県南西部"],
    ["里庄町", "Satosho", "3344500", "0865-64-3111", "洪水・土砂", "http://www.town.satosho.okayama.jp/soshiki/2/5117.html", 34.514, 133.551, "県南西部"],
    ["矢掛町", "Yakage", "3346100", "0866-82-1010", "洪水・土砂", "http://www.town.yakage.okayama.jp/life/bosai/bousai.html", 34.628, 133.587, "県南西部"],
    ["新庄村", "Shinjo", "3358600", "0867-56-2626", "土砂", "http://www.vill.shinjo.okayama.jp/index.php?id=27", 35.18, 133.567, "県北西部"],
    ["鏡野町", "Kagamino", "3360600", "0868-54-2111", "洪水・土砂", "https://www.town.kagamino.lg.jp/soshiki/31/6465.html", 35.091, 133.932, "県北東部"],
    ["勝央町", "Shoo", "3362200", "0868-38-3111", "洪水・土砂", "https://www.town.shoo.lg.jp/soshiki/1/1117.html", 35.062, 134.116, "県北東部"],
    ["奈義町", "Nagi", "3362300", "0868-36-4111", "土砂", "http://www.town.nagi.okayama.jp/gyousei/kurashi/bousai_shoubou/bousai/hazard_map.html", 35.123, 134.177, "県北東部"],
    ["西粟倉村", "Nishiawakura", "3364300", "0868-79-2111", "土砂", "http://www.vill.nishiawakura.okayama.jp/wp/%e9%98%b2%e7%81%bd/", 35.172, 134.336, "県北東部"],
    ["久米南町", "Kumenan", "3366300", "086-728-2111", "土砂", "https://www.town.kumenan.lg.jp/living/bousai_bouhan/bousai/hazardmap.html", 34.932, 133.959, "県北東部"],
    ["美咲町", "Misaki", "3366600", "0868-66-1111", "土砂・洪水", "https://www.town.okayama-misaki.lg.jp/kakuka/kurashianzen/gyomu/7/2/1/353.html", 35.004, 133.955, "県北東部"],
    ["吉備中央町", "Kibichuo", "3368100", "0866-54-1313", "土砂・洪水", "https://www.town.kibichuo.lg.jp/soshiki/2/188.html", 34.863, 133.693, "県南東部"]];
  // 危機管理（防災担当）の番号がわかっている市町村は、代表電話のかわりにこちらを出す
  var CRISIS = { "津山市": "0868-32-2042", "赤磐市": "086-955-2650" };
  var KEY = "momomamo-city", listeners = [];
  function rec(a) { return { name: a[0], romaji: a[1], code: a[2], tel: a[3], kinds: a[4], hazard: a[5], lat: a[6], lon: a[7], area: a[8],
    office: a[0] + (/村$|町$/.test(a[0]) ? "役場" : "役所"), city: /市$/.test(a[0]), crisis: CRISIS[a[0]] || null }; }
  var list = M.map(rec);
  function byName(n) { for (var i = 0; i < list.length; i++) if (list[i].name === n) return list[i]; return null; }
  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  var cur = byName(saved());
  var City = {
    list: list, byName: byName,
    chosen: function () { return !!cur; },
    get: function () { return cur || list[0]; },
    set: function (n) { var r = byName(n); if (!r) return; cur = r; try { localStorage.setItem(KEY, n); } catch (e) {}
      document.documentElement.setAttribute("data-city", r.name); listeners.forEach(function (f) { try { f(r); } catch (e) {} }); },
    onChange: function (f) { listeners.push(f); },
    // 表示用の名前（日本語・中国語は漢字、それ以外はローマ字）
    label: function (r, lang) { r = r || City.get(); lang = lang || (window.I18N && I18N.lang) || "ja";
      if (lang === "ja" || lang === "zh") return r.name; return lang === "en" ? r.romaji : r.romaji + " (" + r.name + ")"; },
    officeLabel: function (r, lang) { r = r || City.get(); lang = lang || (window.I18N && I18N.lang) || "ja";
      var town = !r.city;
      if (lang === "ja") return r.office;
      var t = { en: [r.romaji + " City Hall", r.romaji + " Town/Village Office"], zh: [r.name + "政府", r.name + "政府"],
        ko: [r.romaji + " 시청", r.romaji + " 정·촌사무소"], vi: ["Tòa thị chính " + r.romaji, "Văn phòng " + r.romaji] }[lang] || [r.office, r.office];
      return t[town ? 1 : 0]; }
  };
  if (cur) document.documentElement.setAttribute("data-city", cur.name);
  window.City = City;
  if (typeof module !== "undefined") module.exports = City;
})();
