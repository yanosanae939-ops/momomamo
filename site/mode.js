// 平時モード／災害時モードの自動切り替え
// ・選んだ市町村に「警報」以上が出ている → 災害時モード（画面の順番が「いまやること」中心になる）
// ・「注意報」だけ → 注意モード（黄色のお知らせだけ）
// ・緊急地震速報（警報）を受けた → 3時間は災害時モード
// ・手動で切り替えることもできる（警報の内容が変わったら自動に戻る）
(function () {
  "use strict";
  var OKEY = "momomamo-mode-override", QKEY = "momomamo-mode-quake";
  var QUAKE_HOLD = 3 * 60 * 60 * 1000;
  var warn = null; // { items, fromCache }
  function L(ja, e, v) { return window.I18N ? I18N.L(ja, e, v) : ja; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function save(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function cityName() { return window.City ? City.label(City.get()) : "岡山市"; }
  function sig() { return (window.City ? City.get().name : "") + ":" + (warn ? warn.items.map(function (x) { return x.code; }).sort().join(",") : ""); }
  function wname(it) { var c = window.OkayamaWarnings && OkayamaWarnings.CODES[it.code]; return c && window.I18N ? I18N.warnName(c) : it.name; }

  // 自動で決まるモード
  function autoMode() {
    var q = load(QKEY);
    if (q && Date.now() - q.at < QUAKE_HOLD) return { mode: "disaster", why: "quake", hypo: q.hypo };
    if (!warn || !warn.items.length) return { mode: "normal" };
    var top = warn.items[0];
    if (top.sev >= 3) return { mode: "disaster", why: "warn", items: warn.items.filter(function (x) { return x.sev >= 3; }) };
    return { mode: "caution", why: "advisory", items: warn.items };
  }
  function current() {
    var a = autoMode(), o = load(OKEY);
    // 「災害のあと」モードは、自分で戻すまで続く（ただし新しく警報が出たら災害時モードを優先）
    if (o && o.mode === "recovery") return a.mode === "disaster" ? (a.auto = a, a) : { mode: "recovery", manual: true, auto: a };
    if (o && o.sig === sig()) return { mode: o.mode, manual: true, auto: a };
    if (o) save(OKEY, null); // 警報の状況が変わったら自動に戻す
    a.auto = a; return a;
  }

  function apply() {
    var m = current(), html = document.documentElement;
    html.setAttribute("data-mode", m.mode);
    var hm = document.querySelector(".hero-momo .momo"), face = m.mode === "disaster" ? "alert" : "cheer";
    if (hm && window.Momo && hm.getAttribute("data-face") !== face) Momo.paint(hm, face);
    var tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute("content", m.mode === "disaster" ? "#b3122e" : "#c9336a");
    // 左上の表示（ヘッダーと、スクロールしても残るメニューの左端）
    var label = { normal: L("平時モード", "Normal mode"), caution: L("注意モード", "Caution mode"), disaster: L("災害時モード", "Disaster mode"), recovery: L("復旧モード", "Recovery mode") }[m.mode];
    var short = { normal: L("平時", "Normal"), caution: L("注意", "Caution"), disaster: L("災害時", "Disaster"), recovery: L("復旧", "Recovery") }[m.mode];
    var pill = $("modePill"); if (pill) { pill.textContent = label; pill.setAttribute("aria-label", L("いまのモード：{m}（説明を見る）", "Current mode: {m} (see details)", { m: label })); }
    var nm = $("navMode"); if (nm) { nm.textContent = short; nm.setAttribute("aria-label", L("いまのモード：{m}（説明を見る）", "Current mode: {m} (see details)", { m: label })); }
    var box = $("modeBox"); if (!box) return;
    var city = cityName(), body = "";
    if (m.mode === "disaster") {
      var why = m.manual ? L("手動で切り替えました", "Switched manually")
        : m.why === "quake" ? L("緊急地震速報（警報）を受けました", "An Earthquake Early Warning was received")
        : L("{city}に{names}が出ています", "{names} in effect for {city}", { city: city, names: m.items.map(wname).join("・") });
      body = '<div class="mode-head"><span class="mode-badge">' + esc(L("災害時モード", "Disaster mode")) + "</span><b>" + esc(why) + "</b></div>" +
        '<ol class="mode-steps">' +
        "<li>" + esc(L("市町村の避難情報を確かめる", "Check your city or town's evacuation info")) + ' <a href="#now">' + esc(L("公式情報へ", "Official info")) + "</a></li>" +
        "<li>" + esc(L("保存した近くの避難場所を見る", "See your saved nearby evacuation sites")) + ' <a href="#pack">' + esc(L("そなえパックへ", "Prep pack")) + "</a></li>" +
        "<li>" + esc(L("子どもといっしょなら、レベル3で動き出す", "With kids, start moving at Level 3")) + ' <a href="#level">' + esc(L("警戒レベルへ", "Alert levels")) + "</a></li>" +
        "<li>" + esc(L("家族に連絡。つながらなければ171", "Contact your family. If calls don't connect, use 171")) + ' <a href="#safety">' + esc(L("安否確認へ", "Checking on family")) + "</a></li>" +
        "<li>" + esc(L("スマホの電池を節約（画面を暗く、動画を見ない）", "Save battery (dim the screen, skip videos)")) + "</li></ol>" +
        '<p class="mode-foot">' + esc(L("持ち物や教訓など「ふだんの備え」は下にまとめています。", "Everyday prep, such as supplies and lessons, is further down.")) +
        ' <button type="button" class="mode-btn" data-set="normal">' + esc(L("平時モードにする", "Switch to normal mode")) + "</button></p>" +
        '<p class="mode-foot">' + esc(L("災害がおさまったら：", "Once the disaster has passed: ")) +
        '<button type="button" class="mode-btn" data-set="recovery">' + esc(L("災害のあとモードにする", "Switch to after-disaster mode")) + "</button></p>";
    } else if (m.mode === "recovery") {
      body = '<div class="mode-head"><span class="mode-badge">' + esc(L("災害のあとモード", "After-disaster mode")) + "</span></div>" +
        "<p>" + esc(L("被災したあと、生活を立て直すためのモードです。やることを順番にまとめています。", "This mode is for rebuilding your life after a disaster. The steps are listed in order.")) +
        ' <a href="#after">' + esc(L("やることを見る", "See the steps")) + "</a></p>" +
        '<p class="mode-foot"><button type="button" class="mode-btn" data-set="auto">' + esc(L("平時モードにする", "Switch to normal mode")) + "</button></p>";
    } else if (m.mode === "caution") {
      body = '<div class="mode-head"><span class="mode-badge">' + esc(L("注意", "Caution")) + "</span><b>" +
        esc(L("{city}に{names}が出ています", "{names} in effect for {city}", { city: city, names: m.items.map(wname).join("・") })) + "</b></div>" +
        "<p>" + esc(L("避難先と道を確かめておこう。警報になると、自動で災害時モードに切り替わります。", "Check where you'd go and how to get there. If a warning is issued, the app switches to disaster mode automatically.")) +
        ' <button type="button" class="mode-btn" data-set="disaster">' + esc(L("災害時モードにする", "Switch to disaster mode")) + "</button></p>";
    } else {
      body = '<p class="mode-calm"><span class="mode-badge">' + esc(L("平時モード", "Normal mode")) + "</span>" +
        esc(L("警報が出ると、自動で災害時モードに切り替わります。", "When a warning is issued, the app switches to disaster mode automatically.")) +
        ' <button type="button" class="mode-btn" data-set="disaster">' + esc(L("災害時モードを見てみる", "Preview disaster mode")) + "</button></p>";
    }
    if (m.manual && m.mode !== "recovery") body += '<p class="mode-auto"><button type="button" class="mode-link" data-set="auto">' + esc(L("自動の切り替えに戻す", "Go back to automatic switching")) + "</button></p>";
    box.innerHTML = body;
    box.querySelectorAll("[data-set]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-set");
        if (v === "auto") { save(OKEY, null); save(QKEY, null); }
        else if (v === "recovery") { save(QKEY, null); save(OKEY, { mode: "recovery" }); }
        else if (v === "normal" && autoMode().why === "quake") { save(QKEY, null); save(OKEY, autoMode().mode === "normal" ? null : { mode: v, sig: sig() }); }
        else save(OKEY, v === autoMode().mode ? null : { mode: v, sig: sig() });
        apply();
        if (v === "disaster" || v === "recovery") { var t = $("modeBox"); if (t) t.scrollIntoView({ block: "start" }); }
      });
    });
  }

  window.addEventListener("momomamo:warn", function (e) { warn = e.detail || null; apply(); });
  window.addEventListener("momomamo:quake", function (e) {
    if (e.detail && e.detail.drill) return; // 訓練では切り替えない
    save(QKEY, { at: Date.now(), hypo: e.detail && e.detail.hypo }); apply();
  });
  // メニューの高さに合わせて、項目へ飛んだときに見出しが隠れないようにする
  function navH() { var n = document.querySelector("nav"); if (n) document.documentElement.style.setProperty("--navh", n.offsetHeight + "px"); }
  function init() {
    apply(); navH(); window.addEventListener("resize", navH);
    if (window.I18N) I18N.onChange(function () { setTimeout(navH, 0); });
    if (window.City) City.onChange(apply);
    if (window.I18N) I18N.onChange(apply);
    setInterval(apply, 5 * 60 * 1000); // 地震のあとの3時間が過ぎたら戻す
  }
  window.Mode = { current: current, apply: apply };
  if (document.readyState !== "loading") init(); else document.addEventListener("DOMContentLoaded", init);
})();
