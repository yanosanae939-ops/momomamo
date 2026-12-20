// 言語の切り替え：日本語 / English / 中文 / 한국어 / Tiếng Việt
// 画面の文章は要素ごとに置き換える。辞書のキーは日本語の文章（HTML）。
//   英語：i18n-en.js, i18n-en-pack.js（window.I18N_EN）
//   ほか：i18n-zh.js, i18n-ko.js, i18n-vi.js（window.I18N_DICT.zh など）
// 動く文章（せりふ・日付など）は I18N.L("日本語", "English", {値}) で訳す。
(function (root) {
  var DICT = root.I18N_DICT = root.I18N_DICT || {};
  DICT.en = root.I18N_EN || DICT.en || {};
  var LANGS = ["ja", "en", "zh", "ko", "vi"];
  var HTML_LANG = { ja: "ja", en: "en", zh: "zh-Hans", ko: "ko", vi: "vi" };
  var SEL = "h1,nav a,h2,h3,p,li,label,button,.links a strong,.links a small,.lgroup,.sub,.grp,.tel,.src,.chip,.callout,.dial span,.warn-head b,.lesson b";
  var orig = new WeakMap(), origAttr = new WeakMap();
  var KEY = "momomamo-lang";
  var I = { lang: "ja", langs: LANGS, listeners: [] };

  function norm(h) { return h.replace(/\s+/g, " ").trim(); }
  function look(key) {
    if (I.lang === "ja") return null;
    var d = DICT[I.lang] || {};
    if (d[key] != null) return d[key];
    return DICT.en[key] != null ? DICT.en[key] : null; // 訳がなければ英語
  }
  function fill(s, v) { return v ? s.replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }) : s; }
  // 動く文章：日本語と英語は書いたものをそのまま、ほかの言語は日本語をキーに辞書を引く
  I.L = function (ja, en, vars) {
    var s = I.lang === "ja" ? ja : I.lang === "en" ? en : ((DICT[I.lang] || {})[ja] != null ? DICT[I.lang][ja] : en);
    return fill(s, vars);
  };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  I.fmt = function (iso) {
    var d = new Date(iso); if (isNaN(d)) return "";
    var mo = d.getMonth() + 1, da = d.getDate(), t = pad(d.getHours()) + ":" + pad(d.getMinutes());
    var M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    switch (I.lang) {
      case "en": return M[d.getMonth()] + " " + da + ", " + t;
      case "zh": return mo + "月" + da + "日 " + t;
      case "ko": return mo + "월 " + da + "일 " + t;
      case "vi": return t + " " + da + "/" + mo;
      default: return mo + "月" + da + "日 " + t;
    }
  };
  var DIRS = {
    ja: ["北", "北東", "東", "南東", "南", "南西", "西", "北西"],
    en: ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"],
    zh: ["北", "东北", "东", "东南", "南", "西南", "西", "西北"],
    ko: ["북쪽", "북동쪽", "동쪽", "남동쪽", "남쪽", "남서쪽", "서쪽", "북서쪽"],
    vi: ["phía bắc", "phía đông bắc", "phía đông", "phía đông nam", "phía nam", "phía tây nam", "phía tây", "phía tây bắc"]
  };
  I.dir = function (deg) { return (DIRS[I.lang] || DIRS.en)[Math.round(deg / 45) % 8]; };
  // 警報・注意報の名前（現象名＋種類）
  I.warnName = function (c) {
    if (!c) return "";
    if (I.lang === "ja") return c.name;
    if (I.lang === "en" || !DICT[I.lang] || !DICT[I.lang].__warn) return c.en;
    var w = DICT[I.lang].__warn, ph = w.phen[c.p], cl = w.cls[c.cls];
    return ph && cl ? fill(w.fmt, { p: ph, c: cl }) : c.en;
  };
  I.t = function (s) { var v = look(s); return v != null ? v : s; };

  function targets(scope) {
    var all = Array.prototype.slice.call((scope || document).querySelectorAll(SEL));
    return all.filter(function (el) {
      if (el.closest("[data-i18n-skip]")) return false;
      var p = el.parentElement;
      while (p) { if (p.matches && p.matches(SEL)) return false; p = p.parentElement; }
      return true;
    });
  }
  I.apply = function (scope) {
    targets(scope).forEach(function (el) {
      if (el.hasAttribute("data-dyn")) return;
      if (!orig.has(el)) orig.set(el, el.innerHTML);
      var ja = orig.get(el);
      var tr = look(norm(ja));
      el.innerHTML = tr != null ? tr : ja;
    });
    document.querySelectorAll("[placeholder],[aria-label]").forEach(function (el) {
      if (el.closest("[data-i18n-skip]")) return;
      ["placeholder", "aria-label"].forEach(function (a) {
        if (!el.hasAttribute(a)) return;
        var m = origAttr.get(el) || {}; if (!(a in m)) m[a] = el.getAttribute(a); origAttr.set(el, m);
        var tr = look(m[a]); el.setAttribute(a, tr != null ? tr : m[a]);
      });
    });
    document.documentElement.lang = HTML_LANG[I.lang] || I.lang;
    var s = document.getElementById("langSel"); if (s) s.value = I.lang;
  };
  I.set = function (lang, save) {
    I.lang = LANGS.indexOf(lang) >= 0 ? lang : "ja";
    if (save) { try { localStorage.setItem(KEY, I.lang); } catch (e) {} }
    I.apply();
    I.listeners.forEach(function (f) { try { f(I.lang); } catch (e) {} });
  };
  I.onChange = function (f) { I.listeners.push(f); };
  I.missing = function (lang) { // 確認用：訳のない文章
    var d = DICT[lang || I.lang] || {};
    return targets().filter(function (el) { return !el.hasAttribute("data-dyn"); })
      .map(function (el) { return norm(orig.get(el) || el.innerHTML); })
      .filter(function (k) { return /[぀-ヿ一-鿿]/.test(k) && d[k] == null; });
  };
  function guess() {
    var l = (navigator.language || "ja").toLowerCase();
    if (l.indexOf("ja") === 0) return "ja";
    if (l.indexOf("zh") === 0) return "zh";
    if (l.indexOf("ko") === 0) return "ko";
    if (l.indexOf("vi") === 0) return "vi";
    return "en";
  }
  function init() {
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) {}
    var s = document.getElementById("langSel");
    if (s) s.addEventListener("change", function () { I.set(s.value, true); });
    I.set(saved || guess(), false);
  }
  root.I18N = I;
  if (document.readyState !== "loading") init(); else document.addEventListener("DOMContentLoaded", init);
})(window);
