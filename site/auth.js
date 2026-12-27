// 利用者ごとのログイン（Supabase Auth：メールアドレス＋パスワード）
// ・一度ログインしたスマホは、ログアウトするまでログインしたまま（電波がなくても開ける）
// ・災害時に開けなくならないよう、ログインの期限切れでは締め出さない
(function () {
  "use strict";
  var SB_URL = "https://itdbnzltmhosyzkpdexl.supabase.co";
  var SB_KEY = "sb_publishable_5dhykgJMKofqjXJ2p7JN6g_vMTTaqwF";
  var AKEY = "momomamo-auth";
  var APP_URL = location.origin + location.pathname;
  var view = "login", msg = "", bad = false, sess = load();

  function L(ja, e, v) { return window.I18N ? I18N.L(ja, e, v) : ja; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function load() { try { return JSON.parse(localStorage.getItem(AKEY) || "null"); } catch (e) { return null; } }
  function store(s) { sess = s; try { if (s) localStorage.setItem(AKEY, JSON.stringify(s)); else localStorage.removeItem(AKEY); } catch (e) {} }
  function fromToken(t) {
    return { access_token: t.access_token, refresh_token: t.refresh_token, expires_at: t.expires_at || (Math.floor(Date.now() / 1000) + (t.expires_in || 3600)),
      email: (t.user && t.user.email) || (sess && sess.email) || "" };
  }
  function api(path, body, method, token) {
    var h = { "Content-Type": "application/json", apikey: SB_KEY };
    if (token) h.Authorization = "Bearer " + token;
    return fetch(SB_URL + path, { method: method || "POST", headers: h, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.text().then(function (t) { var j = {}; try { j = t ? JSON.parse(t) : {}; } catch (e) {} if (!r.ok) { var err = new Error(j.msg || j.error_description || j.message || ("HTTP " + r.status)); err.code = j.error_code || j.code || r.status; throw err; } return j; }); });
  }
  function errText(e) {
    var c = String(e && (e.code || e.message) || "");
    if (/invalid_credentials|Invalid login/i.test(c + e.message)) return L("メールアドレスかパスワードがちがいます", "Wrong email or password");
    if (/email_not_confirmed|not confirmed/i.test(c + e.message)) return L("メールアドレスの確認がまだです。届いたメールのリンクを押してください", "Your email isn't confirmed yet. Tap the link in the email we sent");
    if (/user_already_exists|already registered/i.test(c + e.message)) return L("このメールアドレスはもう登録されています。ログインしてください", "This email is already registered. Please log in");
    if (/weak_password|Password should/i.test(c + e.message)) return L("パスワードは8文字以上にしてください", "Use at least 8 characters for the password");
    if (/rate|429/i.test(c + e.message)) return L("しばらく時間をおいてから、もう一度ためしてください", "Please wait a while and try again");
    if (navigator.onLine === false) return L("電波がありません。電波のある所でためしてください", "No signal. Try again where you have one");
    return L("うまくいきませんでした。もう一度ためしてください", "Something went wrong. Please try again");
  }

  // ---------- 画面のロック ----------
  // 見本（関係者向け）：URLに ?view=preview があるときはログインなしで見せる
  var PREVIEW = /[?&]view=preview\b/.test(location.search);
  function locked() { return !sess && !PREVIEW; }
  function applyLock() {
    var html = document.documentElement;
    if (locked()) { html.classList.add("auth-locked"); draw(); }
    else { html.classList.remove("auth-locked"); var g = $("authGate"); if (g) { g.hidden = true; g.innerHTML = ""; } }
    drawAccount();
  }

  function field(id, type, label, extra) {
    return '<label class="lk-field"><span>' + esc(label) + '</span><input id="' + id + '" type="' + type + '" ' + (extra || "") + "></label>";
  }
  function draw() {
    var g = $("authGate"); if (!g) return;
    g.hidden = false;
    var lang = (window.I18N && I18N.lang) || "ja";
    var h = '<div class="ag-card"><div class="cp-lang" role="group" aria-label="Language">' + [["ja", "日本語"], ["en", "English"], ["zh", "中文"], ["ko", "한국어"], ["vi", "Tiếng Việt"]].map(function (x) {
      return '<button type="button" data-lang="' + x[0] + '"' + (lang === x[0] ? ' aria-pressed="true"' : "") + ">" + x[1] + "</button>"; }).join("") + "</div>" +
      '<div class="ag-head"><span class="momo" data-face="smile" id="agMomo"></span><div><b class="ag-logo">ももまも</b><p>' + esc(L("岡山県の子育て防災ノート", "Okayama Prefecture disaster prep notebook for families")) + "</p></div></div>";
    if (view === "login") {
      h += "<h2>" + esc(L("ログイン", "Log in")) + "</h2>" +
        field("agEmail", "email", L("メールアドレス（ID）", "Email (ID)"), 'autocomplete="username" inputmode="email"') +
        field("agPass", "password", L("パスワード", "Password"), 'autocomplete="current-password"') +
        '<button type="button" class="btn ag-main" id="agLogin">' + esc(L("ログイン", "Log in")) + "</button>" +
        '<p class="ag-links"><button type="button" class="lk-link" id="agToSignup">' + esc(L("はじめての方は新規登録", "New here? Sign up")) + '</button><button type="button" class="lk-link" id="agToForgot">' + esc(L("パスワードを忘れたとき", "Forgot your password?")) + "</button></p>";
    } else if (view === "signup") {
      h += "<h2>" + esc(L("新規登録", "Sign up")) + "</h2>" +
        field("agEmail", "email", L("メールアドレス（これがIDになります）", "Email (this is your ID)"), 'autocomplete="username" inputmode="email"') +
        field("agPass", "password", L("パスワード（8文字以上）", "Password (8+ characters)"), 'autocomplete="new-password"') +
        field("agPass2", "password", L("パスワード（もう一度）", "Password (again)"), 'autocomplete="new-password"') +
        '<label class="ag-agree"><input type="checkbox" id="agAgree"> <span>' + L('<a href="privacy.html" target="_blank" rel="noopener">プライバシーポリシー・免責事項</a>に同意します', 'I agree to the <a href="privacy.html" target="_blank" rel="noopener">privacy policy and disclaimer</a>') + "</span></label>" +
        '<button type="button" class="btn ag-main" id="agSignup">' + esc(L("登録する", "Sign up")) + "</button>" +
        '<p class="ag-links"><button type="button" class="lk-link" id="agToLogin">' + esc(L("登録済みの方はログイン", "Already registered? Log in")) + "</button></p>";
    } else if (view === "forgot") {
      h += "<h2>" + esc(L("パスワードを忘れたとき", "Forgot your password?")) + "</h2>" +
        '<p class="note">' + esc(L("登録したメールアドレスに、パスワードを決め直すためのメールを送ります。", "We'll email you a link to set a new password.")) + "</p>" +
        field("agEmail", "email", L("メールアドレス", "Email"), 'autocomplete="username" inputmode="email"') +
        '<button type="button" class="btn ag-main" id="agForgot">' + esc(L("メールを送る", "Send email")) + "</button>" +
        '<p class="ag-links"><button type="button" class="lk-link" id="agToLogin">' + esc(L("ログインにもどる", "Back to log in")) + "</button></p>";
    } else if (view === "newpass") {
      h += "<h2>" + esc(L("新しいパスワード", "New password")) + "</h2>" +
        field("agPass", "password", L("新しいパスワード（8文字以上）", "New password (8+ characters)"), 'autocomplete="new-password"') +
        field("agPass2", "password", L("もう一度", "Enter it again"), 'autocomplete="new-password"') +
        '<button type="button" class="btn ag-main" id="agNewPass">' + esc(L("変える", "Change")) + "</button>";
    } else if (view === "sent") {
      h += "<h2>" + esc(L("メールを送りました", "Email sent")) + "</h2>" +
        "<p>" + esc(L("届いたメールのリンクを押すと、手続きが終わります。メールが見つからないときは、迷惑メールのフォルダも見てください。", "Tap the link in the email to finish. If you can't find it, check your spam folder.")) + "</p>" +
        '<p class="ag-links"><button type="button" class="lk-link" id="agToLogin">' + esc(L("ログインにもどる", "Back to log in")) + "</button></p>";
    }
    h += '<p class="lk-msg' + (bad ? " bad" : "") + '" id="agMsg" role="status">' + esc(msg) + "</p>" +
      '<p class="ag-foot">' + esc(L("一度ログインしたスマホは、ログアウトするまでログインしたままです。電波がなくても開けます。", "Once you log in on a phone, you stay logged in until you log out, even without a signal.")) + "</p></div>";
    g.innerHTML = h;
    if (window.Momo) { var m = $("agMomo"); if (m) Momo.paint(m, "smile"); }
    bind();
  }
  function say(t, isBad) { msg = t; bad = !!isBad; var m = $("agMsg"); if (m) { m.textContent = t; m.className = "lk-msg" + (bad ? " bad" : ""); } }
  function go(v) { view = v; msg = ""; bad = false; draw(); var f = document.querySelector("#authGate input"); if (f) f.focus(); }
  function val(id) { var e = $(id); return e ? e.value.trim() : ""; }
  function on(id, f) { var e = $(id); if (e) e.addEventListener("click", f); }
  function busy(id, t) { var b = $(id); if (b) { b.dataset.label = b.textContent; b.disabled = true; b.textContent = t; } }
  // うまくいかなかったとき：入力は消さずに、ボタンを元に戻してメッセージを出す
  function fail(id, err) { var b = $(id); if (b) { b.disabled = false; if (b.dataset.label) b.textContent = b.dataset.label; } say(errText(err), true); }
  function emailOK(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }

  function bind() {
    var g = $("authGate");
    g.querySelectorAll("[data-lang]").forEach(function (b) {
      b.addEventListener("click", function () { var s = $("langSel"); if (!s) return; s.value = b.getAttribute("data-lang"); s.dispatchEvent(new Event("change", { bubbles: true })); });
    });
    g.querySelectorAll("input").forEach(function (i) { i.addEventListener("keydown", function (e) { if (e.key === "Enter") { var b = g.querySelector(".ag-main"); if (b) b.click(); } }); });
    on("agToSignup", function () { go("signup"); });
    on("agToLogin", function () { go("login"); });
    on("agToForgot", function () { go("forgot"); });
    on("agLogin", function () {
      var e = val("agEmail"), p = $("agPass").value;
      if (!emailOK(e) || !p) return say(L("メールアドレスとパスワードを入れてください", "Enter your email and password"), true);
      busy("agLogin", L("確かめています…", "Checking…"));
      api("/auth/v1/token?grant_type=password", { email: e, password: p }).then(function (t) { store(fromToken(t)); applyLock(); })
        .catch(function (err) { fail("agLogin", err); });
    });
    on("agSignup", function () {
      var e = val("agEmail"), p = $("agPass").value, p2 = $("agPass2").value;
      if (!emailOK(e)) return say(L("メールアドレスを正しく入れてください", "Enter a valid email address"), true);
      if (p.length < 8) return say(L("パスワードは8文字以上にしてください", "Use at least 8 characters for the password"), true);
      if (p !== p2) return say(L("パスワードが一致しません", "The passwords don't match"), true);
      if (!$("agAgree").checked) return say(L("プライバシーポリシー・免責事項への同意が必要です", "Please agree to the privacy policy and disclaimer"), true);
      busy("agSignup", L("登録しています…", "Signing up…"));
      api("/auth/v1/signup?redirect_to=" + encodeURIComponent(APP_URL), { email: e, password: p }).then(function (t) {
        if (t.access_token) { store(fromToken(t)); applyLock(); } else go("sent");
      }).catch(function (err) { fail("agSignup", err); });
    });
    on("agForgot", function () {
      var e = val("agEmail");
      if (!emailOK(e)) return say(L("メールアドレスを正しく入れてください", "Enter a valid email address"), true);
      busy("agForgot", L("送っています…", "Sending…"));
      api("/auth/v1/recover?redirect_to=" + encodeURIComponent(APP_URL), { email: e }).then(function () { go("sent"); })
        .catch(function (err) { fail("agForgot", err); });
    });
    on("agNewPass", function () {
      var p = $("agPass").value, p2 = $("agPass2").value;
      if (p.length < 8) return say(L("パスワードは8文字以上にしてください", "Use at least 8 characters for the password"), true);
      if (p !== p2) return say(L("パスワードが一致しません", "The passwords don't match"), true);
      busy("agNewPass", L("変えています…", "Changing…"));
      api("/auth/v1/user", { password: p }, "PUT", recovery.access_token).then(function () { store(recovery); recovery = null; applyLock(); })
        .catch(function (err) { fail("agNewPass", err); });
    });
  }

  // ---------- アカウント（フッター） ----------
  function drawAccount() {
    var a = $("account"); if (!a) return;
    if (!sess) { a.innerHTML = ""; return; }
    a.innerHTML = esc(L("ログイン中：{email}", "Logged in: {email}", { email: sess.email || "" })) +
      ' <button type="button" class="lk-link" id="acOut">' + esc(L("ログアウト", "Log out")) + "</button>" +
      ' <button type="button" class="lk-link danger" id="acDel">' + esc(L("アカウントを削除", "Delete account")) + "</button>";
    on("acOut", function () {
      if (sess) api("/auth/v1/logout", null, "POST", sess.access_token).catch(function () {});
      store(null); view = "login"; applyLock(); window.scrollTo(0, 0);
    });
    on("acDel", function () {
      var b = $("acDel");
      if (b.getAttribute("data-sure") !== "1") { b.setAttribute("data-sure", "1"); b.textContent = L("本当に削除する（もとに戻せません）", "Really delete (can't be undone)"); return; }
      fresh().then(function (s) { return api("/rest/v1/rpc/delete_my_account", {}, "POST", s.access_token); })
        .then(function () { store(null); view = "login"; applyLock(); msg = L("アカウントを削除しました", "Your account was deleted"); bad = false; draw(); })
        .catch(function () { b.textContent = L("削除できませんでした。電波のある所でもう一度", "Couldn't delete. Try again with a signal"); });
    });
  }
  // 期限が近ければ取り直す（締め出しはしない）
  function fresh() {
    if (!sess) return Promise.reject(new Error("no session"));
    if (sess.expires_at - 60 > Date.now() / 1000) return Promise.resolve(sess);
    return api("/auth/v1/token?grant_type=refresh_token", { refresh_token: sess.refresh_token }).then(function (t) { store(fromToken(t)); return sess; });
  }

  // ---------- メールのリンクから戻ってきたとき ----------
  var recovery = null;
  function fromEmailLink() {
    if (!/access_token=|error_description=/.test(location.hash)) return;
    var q = {}; location.hash.slice(1).split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, " ")); });
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if (q.error_description) { msg = L("リンクの期限が切れているか、すでに使われています。もう一度ためしてください", "The link has expired or was already used. Please try again"); bad = true; return; }
    var s = { access_token: q.access_token, refresh_token: q.refresh_token, expires_at: +q.expires_at || (Math.floor(Date.now() / 1000) + (+q.expires_in || 3600)), email: "" };
    if (q.type === "recovery") { recovery = s; view = "newpass"; store(null); }
    else store(s);
    api("/auth/v1/user", null, "GET", s.access_token).then(function (u) { s.email = u.email || ""; if (sess === s) store(s); drawAccount(); }).catch(function () {});
  }

  function init() {
    fromEmailLink();
    applyLock();
    if (sess && navigator.onLine !== false) fresh().catch(function () {});
    if (window.I18N) I18N.onChange(function () { if (locked()) draw(); drawAccount(); });
  }
  window.Auth = { session: function () { return sess; }, fresh: fresh };
  if (document.readyState !== "loading") init(); else document.addEventListener("DOMContentLoaded", init);
})();
