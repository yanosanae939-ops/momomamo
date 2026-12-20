// 地震モード：緊急地震速報（警報）を受けたら画面を切り替え、保存したそなえパックをすぐ出す
// 受信は「P2P地震情報」の WebSocket（無料）。アプリを開いている間だけ受け取る。
// このアプリは揺れを予測しない。気象庁が発表した警報の内容をそのまま表示する。
(function () {
  var WS_URL = "wss://api.p2pquake.net/v2/ws";
  var PREF = "岡山県";
  function L(ja, e, v) { return window.I18N ? I18N.L(ja, e, v) : ja; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var $ = function (id) { return document.getElementById(id); };
  var state = null; // { drill, info, phase }
  var lastId = null;

  // ---------- 画面 ----------
  function open(info, drill) {
    try { window.dispatchEvent(new CustomEvent("momomamo:quake", { detail: { drill: !!drill, hypo: info && info.hypo } })); } catch (e) {}
    state = { drill: !!drill, info: info || null, phase: 1 };
    var box = $("quake"); if (!box) return;
    box.hidden = false; document.body.classList.add("quake-on");
    draw();
    try { if (navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 500]); } catch (e) {}
    var b = $("quakeOk"); if (b) b.focus();
  }
  function close() {
    var box = $("quake"); if (!box) return;
    box.hidden = true; document.body.classList.remove("quake-on"); state = null;
  }
  function infoHTML(i) {
    if (!i) return "";
    var area = i.areas && i.areas.length ? i.areas.slice(0, 6).join("、") : "";
    return '<div class="q-info"><p><b>' + L("緊急地震速報（警報）", "Earthquake Early Warning") + "</b>" +
      (i.hypo ? "　" + L("震源：", "Epicenter: ") + esc(i.hypo) : "") + "</p>" +
      (area ? "<p>" + L("強い揺れに警戒：", "Strong shaking expected: ") + esc(area) + "</p>" : "") +
      '<p class="q-src">' + L("気象庁の発表（P2P地震情報 経由）", "Issued by JMA (via P2P Earthquake Information)") + "</p></div>";
  }
  function draw() {
    var box = $("quakeBody"); if (!box || !state) return;
    var tag = state.drill ? '<p class="q-drill">' + L("訓練", "Drill") + "</p>" : "";
    if (state.phase === 1) {
      box.innerHTML = tag +
        '<p class="q-title" id="quakeTitle">' + L("地震です", "Earthquake!") + "</p>" +
        '<span class="momo q-momo" id="momoQuake" data-face="alert"></span>' +
        '<p class="q-main">' + L("まず、頭を守って！", "Protect your head first!") + "</p>" +
        '<ul class="q-steps"><li>' + L("机の下にもぐる。なければクッションやかばんで頭を守る", "Get under a table. If there isn't one, cover your head with a cushion or bag") + "</li><li>" +
        L("子どもを抱えて、窓や棚から離れる", "Hold your child and move away from windows and shelves") + "</li><li>" +
        L("揺れがおさまるまで、外に飛び出さない", "Don't run outside until the shaking stops") + "</li></ul>" +
        infoHTML(state.info) +
        '<button type="button" class="q-btn" id="quakeOk">' + L("揺れがおさまった", "The shaking has stopped") + "</button>";
      if (window.Momo) Momo.paint($("momoQuake"), "alert");
      $("quakeOk").addEventListener("click", function () { state.phase = 2; draw(); });
    } else {
      box.innerHTML = tag +
        '<p class="q-title" id="quakeTitle">' + L("次にすること", "What to do next") + "</p>" +
        '<ul class="q-check"><li>' + L("火を使っていたら止める", "Turn off any flames") + "</li><li>" +
        L("ドアを開けて、出口を確保する", "Open a door to keep a way out") + "</li><li>" +
        L("割れたガラスに注意して、靴やスリッパをはく", "Put on shoes or slippers; watch for broken glass") + "</li><li>" +
        L("家族の無事を確かめる（災害用伝言ダイヤル 171）", "Check on your family (Disaster Message Dial 171)") + "</li><li>" +
        L("沿岸部では津波の情報を確かめ、すぐ高い所へ", "Near the coast, check tsunami info and move to high ground") + "</li></ul>" +
        '<div id="quakePack"><p class="note">' + L("保存した避難場所を出しています…", "Loading your saved evacuation sites…") + "</p></div>" +
        '<button type="button" class="q-btn sub" id="quakeClose">' + L("閉じる", "Close") + "</button>";
      $("quakeClose").addEventListener("click", close);
      var target = $("quakePack");
      var p0 = window.Pack && Pack.best();
      if (p0) target.innerHTML = packHTML(p0, false);
      else target.innerHTML = '<p class="note">' + L("そなえパックがまだ保存されていません。落ち着いたら、市の避難場所の一覧で確かめてください。", "No saved pack yet. When it's safe, check the city's list of evacuation sites.") + "</p>";
      // GPSで、いまの場所から計算し直す（電波がなくても使える）
      if (window.Pack) Pack.locateNow().then(function (r) { if (r && state && state.phase === 2) target.innerHTML = packHTML(r, r.slot === "current" && r.place !== (p0 && p0.place)); });
    }
  }
  function packHTML(r, live) {
    var p = r.place;
    var label = live ? L("いまの場所から近い順", "Nearest to where you are now") : (r.slot === "home" ? L("自宅から近い順（保存した情報）", "Nearest to home (saved)") : r.slot === "school" ? L("保育園・学校から近い順（保存した情報）", "Nearest to daycare / school (saved)") : L("保存した場所から近い順", "Nearest to the saved location"));
    return "<h3>" + L("地震のときの避難場所", "Evacuation sites for earthquakes") + '</h3><p class="note">' + esc(label) + "</p>" + Pack.listHTML(p.quake) + Pack.mapHTML(p) +
      "<h3>" + L("連絡先", "Contacts") + "</h3>" + Pack.contactsHTML(p);
  }

  // ---------- お知らせ（岡山県が対象外のとき・取り消し） ----------
  var toastTimer;
  function toast(text) {
    var t = $("quakeToast"); if (!t) return;
    t.textContent = text + L("（タップで閉じる）", " (tap to close)"); t.hidden = false;
    t.onclick = function () { t.hidden = true; };
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 20000);
  }

  // ---------- 受信 ----------
  function handle(msg) {
    if (!msg || msg.code !== 556) return;
    var id = msg.id || msg._id || (msg.earthquake && msg.earthquake.originTime);
    var areas = (msg.areas || []).filter(function (a) { return a && a.pref; });
    var hit = areas.some(function (a) { return a.pref === PREF; });
    var info = { hypo: msg.earthquake && msg.earthquake.hypocenter && msg.earthquake.hypocenter.name,
      areas: areas.filter(function (a) { return a.pref === PREF; }).map(function (a) { return a.name; }) };
    if (msg.cancelled) {
      if (state && !state.drill) close();
      toast(L("緊急地震速報（警報）は取り消されました。", "The Earthquake Early Warning was cancelled."));
      return;
    }
    if (msg.test) return; // 試験用の配信は使わない
    if (hit) { if (!state || lastId !== id) open(info, false); else { state.info = info; draw(); } }
    else toast(L("緊急地震速報（警報）：{hypo}。岡山県は対象地域に入っていません。", "Earthquake Early Warning: {hypo}. Okayama Prefecture is not in the warning area.", { hypo: info.hypo || "" }));
    lastId = id;
  }
  var ws, retry = 2000, alive = false;
  function status(t) { var s = $("eewStatus"); if (s) s.textContent = t; }
  function connect() {
    if (ws || document.hidden || !("WebSocket" in window)) return;
    try { ws = new WebSocket(WS_URL); } catch (e) { ws = null; return; }
    ws.onopen = function () { alive = true; retry = 2000; status(L("緊急地震速報：待ち受け中（このアプリを開いている間）", "Earthquake Early Warning: listening (while this app is open)")); };
    ws.onmessage = function (ev) { try { handle(JSON.parse(ev.data)); } catch (e) {} };
    ws.onclose = function () {
      ws = null; alive = false;
      status(L("緊急地震速報：つながっていません（電波を確認してください）", "Earthquake Early Warning: not connected (check your signal)"));
      if (!document.hidden) setTimeout(connect, retry); retry = Math.min(retry * 2, 60000);
    };
    ws.onerror = function () { try { ws.close(); } catch (e) {} };
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) connect(); });
  window.addEventListener("online", connect);

  function init() {
    var d = $("quakeDrill"); if (d) d.addEventListener("click", function () { open({ hypo: L("（訓練）", "(drill)"), areas: [L("岡山県南部", "Southern Okayama")] }, true); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && state && state.phase === 2) close(); });
    status(L("緊急地震速報：接続中…", "Earthquake Early Warning: connecting…"));
    connect();
    if (window.I18N) I18N.onChange(function () { if (state) draw(); status(alive ? L("緊急地震速報：待ち受け中（このアプリを開いている間）", "Earthquake Early Warning: listening (while this app is open)") : L("緊急地震速報：つながっていません（電波を確認してください）", "Earthquake Early Warning: not connected (check your signal)")); });
  }
  window.Quake = { open: open, close: close, handle: handle };
  if (document.readyState !== "loading") init(); else document.addEventListener("DOMContentLoaded", init);
})();
