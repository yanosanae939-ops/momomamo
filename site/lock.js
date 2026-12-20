// かぎ付きの家族メモ
// ・暗証番号（4〜6けた）で開く。忘れたときは、自分で決めた「秘密の質問」の答えでも開ける
// ・中身は暗号化してこのスマホにだけ保存（AES-GCM。かぎは暗証番号／答えから PBKDF2 で作る）
// ・暗証番号と答えの両方を忘れると、だれにも開けない
(function () {
  "use strict";
  var KEY = "momomamo-locked-memo", ITER = 310000, IDLE = 3 * 60 * 1000;
  var dataKey = null, idleT = null, saveT = null, fails = 0, waitUntil = 0, view = "auto";
  var enc = new TextEncoder(), dec = new TextDecoder();
  function L(ja, e, v) { return window.I18N ? I18N.L(ja, e, v) : ja; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function b64(buf) { var s = "", a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function rnd(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function store(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (e) { return false; } }
  var ok = !!(window.crypto && crypto.subtle && window.isSecureContext !== false);

  // 答えの書き方をそろえる（全角半角・カタカナ／ひらがな・大文字小文字・空白）
  function norm(s) {
    s = String(s || "").normalize("NFKC").toLowerCase().replace(/[\s　]+/g, "");
    return s.replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
  }
  function kek(secret, salt) {
    return crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveKey"]).then(function (k) {
      return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: ITER, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    });
  }
  function seal(key, bytes) { var iv = rnd(12); return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, bytes).then(function (ct) { return { iv: b64(iv), ct: b64(ct) }; }); }
  function open(key, box) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(box.iv) }, key, unb64(box.ct)); }
  function wrap(secret, raw) { var salt = rnd(16); return kek(secret, salt).then(function (k) { return seal(k, raw); }).then(function (w) { return { salt: b64(salt), w: w }; }); }
  function unwrap(secret, slot) {
    return kek(secret, unb64(slot.salt)).then(function (k) { return open(k, slot.w); }).then(function (raw) {
      return crypto.subtle.importKey("raw", raw, "AES-GCM", true, ["encrypt", "decrypt"]);
    });
  }
  function rawOf(key) { return crypto.subtle.exportKey("raw", key); }

  function create(pin, q, ans, text) {
    return crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]).then(function (k) {
      dataKey = k;
      return rawOf(k).then(function (raw) { return Promise.all([wrap(pin, raw), wrap(norm(ans), raw), seal(k, enc.encode(text || ""))]); })
        .then(function (r) { return store({ v: 1, pin: r[0], ans: r[1], q: q, data: r[2], at: new Date().toISOString() }); });
    });
  }
  function saveText(text) {
    var s = load(); if (!s || !dataKey) return Promise.resolve(false);
    return seal(dataKey, enc.encode(text)).then(function (d) { s.data = d; s.at = new Date().toISOString(); return store(s); });
  }
  function readText() { var s = load(); return open(dataKey, s.data).then(function (b) { return dec.decode(b); }); }
  function rewrapPin(pin) { var s = load(); return rawOf(dataKey).then(function (raw) { return wrap(pin, raw); }).then(function (w) { s.pin = w; return store(s); }); }
  function rewrapAns(q, ans) { var s = load(); return rawOf(dataKey).then(function (raw) { return wrap(norm(ans), raw); }).then(function (w) { s.ans = w; s.q = q; return store(s); }); }

  function lock() { dataKey = null; clearTimeout(idleT); view = "auto"; draw(); }
  function poke() { clearTimeout(idleT); idleT = setTimeout(lock, IDLE); }

  // ---------- 画面 ----------
  function pinInput(id, label) {
    return '<label class="lk-field"><span>' + esc(label) + '</span><input id="' + id + '" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="6"></label>';
  }
  function msg(t, bad) { var m = $("lkMsg"); if (m) { m.textContent = t || ""; m.className = "lk-msg" + (bad ? " bad" : ""); } }
  function draw() {
    var box = $("lockMemo"); if (!box) return;
    var s = load(), h = '<h3 class="lk-title">🔒 ' + esc(L("かぎ付きメモ", "Locked memo")) + "</h3>";
    if (!ok) { box.innerHTML = h + '<p class="note">' + esc(L("この画面ではかぎ付きメモを使えません。公開したアプリ（https）で開いてください。", "The locked memo isn't available here. Open the published app (https).")) + "</p>"; return; }
    if (!s && view !== "setup") {
      h += '<p class="note">' + esc(L("子どものアレルギーや持病、かかりつけ医、家族の電話番号など、人に見られたくないことはここへ。暗証番号でかぎをかけて、暗号化して保存します。", "For things you don't want others to see, like your child's allergies, medical conditions, doctor, or family phone numbers. It's locked with a PIN and saved encrypted.")) + "</p>" +
        '<button type="button" class="btn" id="lkStart">' + esc(L("かぎ付きメモを作る", "Create a locked memo")) + "</button>";
    } else if (view === "setup") {
      h += '<p class="note">' + esc(L("暗証番号と、忘れたとき用の秘密の質問を決めます。", "Choose a PIN and a secret question in case you forget it.")) + "</p>" +
        pinInput("lkPin1", L("暗証番号（4〜6けたの数字。6けたがおすすめ）", "PIN (4–6 digits; 6 is recommended)")) +
        pinInput("lkPin2", L("もう一度", "Enter it again")) +
        '<label class="lk-field"><span>' + esc(L("秘密の質問（自分で決める）", "Secret question (write your own)")) + '</span><input id="lkQ" type="text" maxlength="60" placeholder="' + esc(L("例）子どもが初めてしゃべった言葉は？", "e.g. What was my child's first word?")) + '"></label>' +
        '<label class="lk-field"><span>' + esc(L("答え", "Answer")) + '</span><input id="lkA" type="text" maxlength="60" autocomplete="off"></label>' +
        '<p class="lk-warn">' + esc(L("家族や友だち、SNSで分かる答え（ペットの名前・旧姓・出身校など）は避けてください。暗証番号と答えの両方を忘れると、中身はだれにも取り出せません。", "Avoid answers family, friends or social media could reveal (pet names, maiden names, schools). If you forget both the PIN and the answer, no one can recover the memo.")) + "</p>" +
        '<div class="lk-row"><button type="button" class="btn" id="lkMake">' + esc(L("かぎをかけて作る", "Lock and create")) + '</button><button type="button" class="lk-link" id="lkCancel">' + esc(L("やめる", "Cancel")) + "</button></div>";
    } else if (!dataKey && view === "forgot") {
      h += '<p class="lk-q"><b>' + esc(L("秘密の質問", "Secret question")) + "</b>" + esc(s.q) + "</p>" +
        '<label class="lk-field"><span>' + esc(L("答え", "Answer")) + '</span><input id="lkA" type="text" maxlength="60" autocomplete="off"></label>' +
        '<div class="lk-row"><button type="button" class="btn" id="lkAnsGo">' + esc(L("答えで開く", "Open with answer")) + '</button><button type="button" class="lk-link" id="lkBack">' + esc(L("暗証番号で開く", "Use PIN instead")) + "</button></div>";
    } else if (!dataKey) {
      h += pinInput("lkPin", L("暗証番号", "PIN")) +
        '<div class="lk-row"><button type="button" class="btn" id="lkOpen">' + esc(L("開く", "Open")) + '</button><button type="button" class="lk-link" id="lkForgot">' + esc(L("暗証番号を忘れたとき", "Forgot your PIN?")) + "</button></div>";
    } else if (view === "newpin") {
      h += '<p class="note">' + esc(L("新しい暗証番号を決めてください。", "Choose a new PIN.")) + "</p>" + pinInput("lkPin1", L("新しい暗証番号", "New PIN")) + pinInput("lkPin2", L("もう一度", "Enter it again")) +
        '<div class="lk-row"><button type="button" class="btn" id="lkNewPinGo">' + esc(L("変える", "Change")) + '</button><button type="button" class="lk-link" id="lkBackMemo">' + esc(L("やめる", "Cancel")) + "</button></div>";
    } else if (view === "newq") {
      h += '<label class="lk-field"><span>' + esc(L("新しい秘密の質問", "New secret question")) + '</span><input id="lkQ" type="text" maxlength="60" value="' + esc(s.q) + '"></label>' +
        '<label class="lk-field"><span>' + esc(L("答え", "Answer")) + '</span><input id="lkA" type="text" maxlength="60" autocomplete="off"></label>' +
        '<div class="lk-row"><button type="button" class="btn" id="lkNewQGo">' + esc(L("変える", "Change")) + '</button><button type="button" class="lk-link" id="lkBackMemo">' + esc(L("やめる", "Cancel")) + "</button></div>";
    } else {
      h += '<textarea id="lkText" aria-label="' + esc(L("かぎ付きメモ", "Locked memo")) + '" placeholder="' + esc(L("例）\nアレルギー：卵・乳\n持病・飲んでいる薬：\nかかりつけの小児科：○○クリニック 086-xxx-xxxx\n家族の電話番号：", "e.g.\nAllergies: egg, milk\nConditions / medicines:\nPediatrician: ○○ Clinic 086-xxx-xxxx\nFamily phone numbers:")) + '"></textarea>' +
        '<p class="note" id="lkSaved">' + esc(L("暗号化してこのスマホに保存します。3分さわらないと自動でかぎがかかります。", "Saved encrypted on this phone. It locks itself after 3 minutes of no use.")) + "</p>" +
        '<div class="lk-row"><button type="button" class="btn" id="lkLock">🔒 ' + esc(L("かぎをかける", "Lock now")) + "</button></div>" +
        '<details class="lk-more"><summary>' + esc(L("設定", "Settings")) + "</summary>" +
        '<button type="button" class="lk-link" id="lkChPin">' + esc(L("暗証番号を変える", "Change PIN")) + "</button>" +
        '<button type="button" class="lk-link" id="lkChQ">' + esc(L("秘密の質問を変える", "Change secret question")) + "</button>" +
        '<button type="button" class="lk-link danger" id="lkDel">' + esc(L("かぎ付きメモを消す", "Delete the locked memo")) + "</button></details>";
    }
    h += '<p class="lk-msg" id="lkMsg" role="status"></p>';
    box.innerHTML = h;
    bind();
  }
  function on(id, f) { var el = $(id); if (el) el.addEventListener("click", f); }
  function val(id) { var el = $(id); return el ? el.value.trim() : ""; }
  function pinOK(p) { return /^[0-9]{4,6}$/.test(p); }
  function busy(id, t) { var b = $(id); if (b) { b.disabled = true; b.textContent = t; } }
  function bind() {
    on("lkStart", function () { view = "setup"; draw(); var f = $("lkPin1"); if (f) f.focus(); });
    on("lkCancel", function () { view = "auto"; draw(); });
    on("lkMake", function () {
      var p1 = val("lkPin1"), p2 = val("lkPin2"), q = val("lkQ"), a = val("lkA");
      if (!pinOK(p1)) return msg(L("暗証番号は4〜6けたの数字にしてください", "The PIN must be 4–6 digits"), true);
      if (p1 !== p2) return msg(L("暗証番号が一致しません", "The PINs don't match"), true);
      if (!q || norm(a).length < 2) return msg(L("秘密の質問と答え（2文字以上）を入れてください", "Enter a secret question and an answer (2+ characters)"), true);
      busy("lkMake", L("作っています…", "Creating…"));
      create(p1, q, a, "").then(function () { view = "auto"; draw(); poke(); var t = $("lkText"); if (t) t.focus(); })
        .catch(function () { view = "setup"; draw(); msg(L("作れませんでした", "Couldn't create it"), true); });
    });
    on("lkOpen", tryOpen);
    var pin = $("lkPin"); if (pin) pin.addEventListener("keydown", function (e) { if (e.key === "Enter") tryOpen(); });
    on("lkForgot", function () { view = "forgot"; draw(); var f = $("lkA"); if (f) f.focus(); });
    on("lkBack", function () { view = "auto"; draw(); });
    on("lkAnsGo", function () {
      if (Date.now() < waitUntil) return msg(L("少し待ってからもう一度ためしてください", "Please wait a moment and try again"), true);
      var a = val("lkA"); busy("lkAnsGo", L("確かめています…", "Checking…"));
      unwrap(norm(a), load().ans).then(function (k) { dataKey = k; fails = 0; view = "newpin"; draw(); poke(); msg(L("開きました。新しい暗証番号を決めてください", "Opened. Please choose a new PIN")); })
        .catch(function () { failed(); view = "forgot"; draw(); msg(L("答えがちがいます", "That answer is wrong"), true); });
    });
    var t = $("lkText");
    if (t) {
      readText().then(function (v) { t.value = v; }).catch(function () { msg(L("読み込めませんでした", "Couldn't read it"), true); });
      t.addEventListener("input", function () {
        poke(); clearTimeout(saveT);
        saveT = setTimeout(function () { saveText(t.value).then(function (okk) { var s = $("lkSaved"); if (s && okk) s.innerHTML = '<span class="saved">' + esc(L("保存しました", "Saved")) + "</span> " + esc(L("暗号化してこのスマホに保存します。3分さわらないと自動でかぎがかかります。", "Saved encrypted on this phone. It locks itself after 3 minutes of no use.")); }); }, 500);
      });
    }
    on("lkLock", function () { var tt = $("lkText"); (tt ? saveText(tt.value) : Promise.resolve()).then(lock); });
    on("lkChPin", function () { view = "newpin"; draw(); });
    on("lkChQ", function () { view = "newq"; draw(); });
    on("lkBackMemo", function () { view = "auto"; draw(); });
    on("lkNewPinGo", function () {
      var p1 = val("lkPin1"), p2 = val("lkPin2");
      if (!pinOK(p1)) return msg(L("暗証番号は4〜6けたの数字にしてください", "The PIN must be 4–6 digits"), true);
      if (p1 !== p2) return msg(L("暗証番号が一致しません", "The PINs don't match"), true);
      busy("lkNewPinGo", L("変えています…", "Changing…"));
      rewrapPin(p1).then(function () { view = "auto"; draw(); poke(); msg(L("暗証番号を変えました", "PIN changed")); });
    });
    on("lkNewQGo", function () {
      var q = val("lkQ"), a = val("lkA");
      if (!q || norm(a).length < 2) return msg(L("秘密の質問と答え（2文字以上）を入れてください", "Enter a secret question and an answer (2+ characters)"), true);
      busy("lkNewQGo", L("変えています…", "Changing…"));
      rewrapAns(q, a).then(function () { view = "auto"; draw(); poke(); msg(L("秘密の質問を変えました", "Secret question changed")); });
    });
    on("lkDel", function () {
      var b = $("lkDel");
      if (b.getAttribute("data-sure") !== "1") { b.setAttribute("data-sure", "1"); b.textContent = L("本当に消す（もとに戻せません）", "Really delete (can't be undone)"); return; }
      try { localStorage.removeItem(KEY); } catch (e) {}
      lock(); msg(L("かぎ付きメモを消しました", "Locked memo deleted"));
    });
  }
  function failed() { fails++; if (fails >= 3) waitUntil = Date.now() + Math.min(60, 5 * Math.pow(2, fails - 3)) * 1000; }
  function tryOpen() {
    if (Date.now() < waitUntil) return msg(L("少し待ってからもう一度ためしてください", "Please wait a moment and try again"), true);
    var p = val("lkPin"); if (!pinOK(p)) return msg(L("暗証番号は4〜6けたの数字です", "The PIN is 4–6 digits"), true);
    busy("lkOpen", L("確かめています…", "Checking…"));
    unwrap(p, load().pin).then(function (k) { dataKey = k; fails = 0; draw(); poke(); })
      .catch(function () { failed(); draw(); msg(L("暗証番号がちがいます", "Wrong PIN"), true); var f = $("lkPin"); if (f) f.focus(); });
  }

  function init() {
    draw();
    // 画面を閉じたり別のアプリに切りかえたら、すぐかぎをかける
    document.addEventListener("visibilitychange", function () { if (document.hidden && dataKey) { var t = $("lkText"); (t ? saveText(t.value) : Promise.resolve()).then(lock); } });
    if (window.I18N) I18N.onChange(function () { var t = $("lkText"); var v = t && t.value; draw(); if (v != null && dataKey) { var n = $("lkText"); if (n) setTimeout(function () { n.value = v; }, 0); } });
  }
  window.LockMemo = { norm: norm, lock: lock };
  if (document.readyState !== "loading") init(); else document.addEventListener("DOMContentLoaded", init);
})();
