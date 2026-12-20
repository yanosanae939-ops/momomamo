// 気象庁 防災情報JSON（warning/data/r8/map.json）から岡山市の警報・注意報を取り出す
// コード表は2026年の防災気象情報の見直し後のもの
(function (root) {
  var AREA_CODE = "3310000"; // 岡山市（2次細分区域）

  // [現象名, 特別警報, 危険警報, 警報, 注意報, レベル付き, 英語名, 注意報の英語名]
  var TABLE = [
    ["大雨", "33", "43", "03", "10", true, "Heavy Rain"],
    ["土砂災害", "39", "49", "09", "29", true, "Landslide"],
    ["氾濫", "34", "44", "04", "18", true, "Flood"],
    ["高潮", "38", "48", "08", "19", true, "Storm Surge"],
    ["大雪", "36", "46", "06", "12", false, "Heavy Snow"],
    ["暴風", "35", "45", "05", "15", false, "Storm", "Gale"],
    ["暴風雪", "32", "42", "02", "13", false, "Snowstorm", "Wind and Snow"],
    ["波浪", "37", "47", "07", "16", false, "High Waves"]
  ];
  var SINGLE = { "14": ["雷", "Thunderstorm"], "17": ["融雪", "Snowmelt"], "20": ["濃霧", "Dense Fog"], "21": ["乾燥", "Dry Air"], "22": ["なだれ", "Avalanche"], "23": ["低温", "Low Temperature"], "24": ["霜", "Frost"], "25": ["着氷", "Icing"], "26": ["着雪", "Snow Accretion"] };
  var NOTICE_NAME = { "暴風": "強風", "暴風雪": "風雪" };

  var CODES = {};
  TABLE.forEach(function (r) {
    var p = r[0], lv = r[5], e = r[6], en2 = r[7] || e;
    CODES[r[1]] = { name: p + "特別警報", en: e + " Emergency Warning", sev: 5, level: lv ? 5 : null, p: p, cls: "特別警報" };
    CODES[r[2]] = { name: p + "危険警報", en: e + " Danger Warning", sev: 4, level: lv ? 4 : null, p: p, cls: "危険警報" };
    CODES[r[3]] = { name: p + "警報", en: e + " Warning", sev: 3, level: lv ? 3 : null, p: p, cls: "警報" };
    CODES[r[4]] = { name: (NOTICE_NAME[p] || p) + "注意報", en: en2 + " Advisory", sev: 2, level: lv ? 2 : null, p: NOTICE_NAME[p] || p, cls: "注意報" };
  });
  Object.keys(SINGLE).forEach(function (c) { CODES[c] = { name: SINGLE[c][0] + "注意報", en: SINGLE[c][1] + " Advisory", sev: 2, level: null, p: SINGLE[c][0], cls: "注意報" }; });

  function issued(status) {
    if (!status) return false;
    return !/解除|なし/.test(status);
  }

  // data: map.json の配列。戻り値 { reportDatetime, office, items:[{code,name,sev,level,status}] } or null
  // areaCode：市町村の地域コード（例 3320200 = 倉敷市）。市町村がいくつかに分かれているときは、まとめて見る
  function parse(data, areaCode) {
    areaCode = areaCode || AREA_CODE;
    if (!Array.isArray(data)) return null;
    var head = areaCode.slice(0, 5);
    for (var i = 0; i < data.length; i++) {
      var rep = data[i] || {};
      var list = (rep.warning && rep.warning.class20Items) || [];
      var hit = list.filter(function (x) { return x && x.areaCode === areaCode; });
      if (!hit.length) hit = list.filter(function (x) { return x && String(x.areaCode).slice(0, 5) === head; });
      if (!hit.length) continue;
      var seen = {}, items = [];
      hit.forEach(function (x) {
        (x.kinds || []).forEach(function (k) {
          if (!k || !issued(k.status) || seen[k.code]) return;
          seen[k.code] = 1;
          var c = CODES[k.code] || { name: "その他の注意報（コード" + k.code + "）", sev: 2, level: null };
          items.push({ code: k.code, name: c.name, sev: c.sev, level: c.level, status: k.status });
        });
      });
      items.sort(function (a, b) { return b.sev - a.sev; });
      return { reportDatetime: rep.reportDatetime || null, office: rep.publishingOffice || "", items: items };
    }
    return null;
  }
  // 岡山県（岡山地方気象台）の分だけ取り出す。全市町村の情報を持っておけば、市町村を変えてもすぐ見られる
  function pick(data) {
    if (!Array.isArray(data)) return null;
    var out = data.filter(function (rep) {
      return ((rep && rep.warning && rep.warning.class20Items) || []).some(function (x) { return x && /^33/.test(String(x.areaCode)); });
    }).map(function (rep) {
      return { reportDatetime: rep.reportDatetime, publishingOffice: rep.publishingOffice,
        warning: { class20Items: rep.warning.class20Items.filter(function (x) { return x && /^33/.test(String(x.areaCode)); }) } };
    });
    return out.length ? out : null;
  }

  root.OkayamaWarnings = { parse: parse, pick: pick, CODES: CODES, AREA_CODE: AREA_CODE,
    URL: "https://www.jma.go.jp/bosai/warning/data/r8/map.json",
    URLS: ["data/warnings.json", "https://www.jma.go.jp/bosai/warning/data/r8/map.json"] };
  if (typeof module !== "undefined") module.exports = root.OkayamaWarnings;
})(typeof window !== "undefined" ? window : globalThis);
