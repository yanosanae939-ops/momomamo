// 家族メモの共有（かぎなしメモだけ。端から端まで暗号化）
// ・メモはこのスマホの中で暗号化してから送る。サーバー（Supabase）には読めない暗号文だけが置かれる
// ・読むためのかぎは、招待リンクの「#」より後ろにだけ入っている。# 以降はどのサーバーにも送られない
// ・かぎ付きメモは共有しない
(function () {
  "use strict";
  var SB_URL = "https://itdbnzltmhosyzkpdexl.supabase.co";
  var SB_KEY = "sb_publishable_5dhykgJMKofqjXJ2p7JN6g_vMTTaqwF"; // 公開してよい鍵（中身を読む力はない）
  var SKEY = "momomamo-family", MKEY = "okayama-bosai-memo";
  var SEP = "\n――― 同時に書きかえられた内容（確かめて整理してください）―――\n";
  var enc = new TextEncoder(), dec = new TextDecoder();
  var st = load(), key = null, pushT = null, busy = false, applying = false, pendingJoin = null, lastErr = "", lastSync = st && st.at;
  var ok = !!(window.crypto && crypto.subtle && window.isSecureContext !== false && window.fetch);

  function L(ja, e, v) { return window.I18N ? I18N.L(ja, e, v) : ja; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function load() { try { return JSON.parse(localStorage.getItem(SKEY) || "null"); } catch (e) { return null; } }
  function save() { try { if (st) localStorage.setItem(SKEY, JSON.stringify(st)); else localStorage.removeItem(SKEY); } catch (e) {} }
  function b64u(a) { var s = ""; a = new Uint8Array(a); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64u(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function hex(a) { return Array.prototype.map.call(a, function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join(""); }
  function rnd(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  function memoEl() { return $("memoText"); }
  function fmt(t) { return t && window.I18N ? I18N.fmt(t) : ""; }

  function rpc(name, body) {
    return fetch(SB_URL + "/rest/v1/rpc/" + name, {
      method: "POST", headers: { "Content-Type": "application/json", apikey: SB_KEY }, body: JSON.stringify(body)
    }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }
  function getKey() {
    if (key) return Promise.resolve(key);
    return crypto.subtle.importKey("raw", unb64u(st.k), "AES-GCM", false, ["encrypt", "decrypt"]).then(function (k) { key = k; return k; });
  }
  function encrypt(text) {
    var iv = rnd(12);
    return getKey().then(function (k) { return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, k, enc.encode(text)); })
      .then(function (ct) { return { iv: b64u(iv), ct: b64u(ct) }; });
  }
  function decrypt(iv, ct) {
    return getKey().then(function (k) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64u(iv) }, k, unb64u(ct)); })
      .then(function (b) { return dec.decode(b); });
  }

  // 手元のメモを置きかえる（app.js の保存のしくみも動かす）
  function setMemo(text) {
    var m = memoEl(); if (!m) return;
    applying = true;
    m.value = text;
    try { localStorage.setItem(MKEY, text); } catch (e) {}
    m.dispatchEvent(new Event("input", { bubbles: true }));
    applying = false;
  }

  // サーバーから取ってくる
  function pull(force) {
    if (!st || !ok || navigator.onLine === false) return Promise.resolve();
    return rpc("memo_get", { p_group: st.g }).then(function (rows) {
      var r = rows && rows[0];
      if (!r) { if (st.v > 0) { lastErr = L("共有しているメモが見つかりません。家族のだれかが共有を終えたかもしれません。", "The shared memo wasn't found. Someone in your family may have stopped sharing."); } draw(); return; }
      if (!force && r.version <= st.v) { lastSync = new Date().toISOString(); draw(); return; }
      return decrypt(r.iv, r.ciphertext).then(function (text) {
        var mine = memoEl() ? memoEl().value : "";
        var edited = mine !== (st.t || "");
        if (edited && mine.trim() && mine !== text) {
          // 両方で書きかえていたら、どちらも消さずに残す
          setMemo(text + SEP + mine);
          st.v = r.version; st.t = text; save();
          return push(true).then(function () { lastErr = L("家族が先にメモを更新していました。家族の内容の下に、このスマホで書いた内容を残しています。", "Your family updated the memo first. What you wrote on this phone is kept below theirs."); draw(); });
        }
        setMemo(text);
        st.v = r.version; st.t = text; st.at = lastSync = new Date().toISOString(); save(); lastErr = ""; draw();
      }).catch(function () { lastErr = L("家族のメモを読めませんでした。招待リンクがちがうかもしれません。", "Couldn't read the family memo. The invite link may be wrong."); draw(); });
    }).catch(function () { draw(); });
  }

  // サーバーへ送る
  function push(now) {
    if (!st || !ok) return Promise.resolve();
    if (navigator.onLine === false) { draw(); return Promise.resolve(); }
    var text = memoEl() ? memoEl().value : "";
    if (!now && text === st.t) return Promise.resolve();
    if (busy) { schedule(); return Promise.resolve(); }
    busy = true;
    return encrypt(text).then(function (c) {
      return rpc("memo_put", { p_group: st.g, p_iv: c.iv, p_ciphertext: c.ct, p_version: st.v });
    }).then(function (rows) {
      busy = false;
      var r = rows && rows[0];
      if (r && r.ok) { st.v = r.version; st.t = text; st.at = lastSync = new Date().toISOString(); save(); lastErr = ""; draw(); }
      else return pull(true); // 家族が先に更新していた
    }).catch(function () { busy = false; lastErr = L("送れませんでした。電波のある所で、もう一度ためします。", "Couldn't send. It will try again when you have a signal."); draw(); });
  }
  function schedule() { clearTimeout(pushT); pushT = setTimeout(function () { push(false); }, 2000); }

  // ---------- 始める・加わる・やめる ----------
  function start() {
    st = { g: hex(rnd(16)), k: b64u(rnd(32)), v: 0, t: null }; key = null; save();
    return push(true).then(function () { view = "invite"; draw(); });
  }
  function inviteLink() {
    return location.origin + location.pathname + "#join=" + st.g + "." + st.k;
  }
  function join(code) {
    var p = code.split("."); if (p.length !== 2 || !/^[0-9a-f]{32}$/.test(p[0])) return;
    st = { g: p[0], k: p[1], v: 0, t: "" }; key = null; save();
    pendingJoin = null;
    return pull(true).then(function () { view = "auto"; draw(); });
  }
  function leave(all) {
    var g = st && st.g;
    var done = function () { st = null; key = null; save(); view = "auto"; lastErr = ""; draw(); };
    if (all && g) return rpc("memo_delete", { p_group: g }).then(done).catch(function () { lastErr = L("サーバーのメモを消せませんでした。電波のある所でもう一度ためしてください。", "Couldn't delete the memo on the server. Try again where you have a signal."); draw(); });
    done();
  }

  // ---------- 画面 ----------
  var view = "auto";
  function draw() {
    var box = $("familySync"); if (!box) return;
    var h = '<h3 class="lk-title">👨‍👩‍👧 ' + esc(L("家族と共有", "Share with family")) + "</h3>";
    if (!ok) { box.innerHTML = h + '<p class="note">' + esc(L("この画面では共有を使えません。公開したアプリ（https）で開いてください。", "Sharing isn't available here. Open the published app (https).")) + "</p>"; return; }
    if (pendingJoin) {
      h += "<p>" + esc(L("家族の連絡メモの共有に招待されています。加わると、上の「かぎなしメモ」が家族と同じ内容になります。", "You've been invited to share the family memo. If you join, the open memo above will match your family's.")) + "</p>" +
        '<p class="note">' + esc(L("いまこのスマホに書いてある内容は消さずに、家族の内容の下に残します。", "What's already written on this phone is kept below your family's memo.")) + "</p>" +
        '<div class="lk-row"><button type="button" class="btn" id="fsJoin">' + esc(L("加わる", "Join")) + '</button><button type="button" class="lk-link" id="fsNo">' + esc(L("やめる", "Cancel")) + "</button></div>";
    } else if (!st) {
      h += '<p class="note">' + esc(L("上の「かぎなしメモ」を、家族のスマホと同じ内容にできます。だれかが書きかえると、ほかの家族のスマホにも届きます。", "Keep the open memo above the same on your family's phones. When someone edits it, it reaches everyone's phone.")) + "</p>" +
        '<ul class="fs-points"><li>' + esc(L("メモはこのスマホで暗号化してから送ります。サーバーには読めない形でしか置かれず、運営者にも読めません。", "The memo is encrypted on this phone before it's sent. The server only stores it in unreadable form; even the app's operator can't read it.")) + "</li><li>" +
        esc(L("読めるのは、招待リンクを受け取った家族だけです。", "Only family members who receive the invite link can read it.")) + "</li><li>" +
        esc(L("かぎ付きメモ（アレルギーや持病など）は共有しません。", "The locked memo (allergies, conditions, etc.) is never shared.")) + "</li></ul>" +
        '<p class="lk-warn">' + esc(L("招待リンクは家族だけに送ってください。リンクを知っている人はメモを読めるので、SNSには貼らないでください。", "Send the invite link only to your family. Anyone with the link can read the memo, so don't post it on social media.")) + "</p>" +
        '<button type="button" class="btn" id="fsStart">' + esc(L("家族と共有をはじめる", "Start sharing with family")) + "</button>";
    } else if (view === "invite") {
      h += "<p>" + esc(L("この招待リンクを、家族にだけ送ってください。家族がリンクを開いて「加わる」を押すと、同じメモを見られるようになります。", "Send this invite link only to your family. When they open it and tap Join, they'll see the same memo.")) + "</p>" +
        '<input class="fs-link" id="fsLink" readonly value="' + esc(inviteLink()) + '" aria-label="' + esc(L("招待リンク", "Invite link")) + '">' +
        '<div class="lk-row">' + (navigator.share ? '<button type="button" class="btn" id="fsShare">' + esc(L("LINEなどで送る", "Send via LINE, etc.")) + "</button>" : "") +
        '<button type="button" class="btn" id="fsCopy">' + esc(L("コピー", "Copy")) + '</button><button type="button" class="lk-link" id="fsBack">' + esc(L("閉じる", "Close")) + "</button></div>" +
        '<p class="lk-warn">' + esc(L("招待リンクは家族だけに送ってください。リンクを知っている人はメモを読めるので、SNSには貼らないでください。", "Send the invite link only to your family. Anyone with the link can read the memo, so don't post it on social media.")) + "</p>";
    } else if (view === "leave") {
      h += "<p>" + esc(L("共有をどうやめますか？", "How do you want to stop sharing?")) + "</p>" +
        '<button type="button" class="lk-link" id="fsLeaveMe">' + esc(L("このスマホだけ共有をやめる（家族はそのまま）", "Stop on this phone only (family keeps sharing)")) + "</button>" +
        '<button type="button" class="lk-link danger" id="fsLeaveAll">' + esc(L("家族全員の共有を終える（サーバーのメモを消す）", "End sharing for the whole family (delete the memo on the server)")) + "</button>" +
        '<button type="button" class="lk-link" id="fsBack">' + esc(L("もどる", "Back")) + "</button>";
    } else {
      h += '<p class="fs-on"><span class="saved">' + esc(L("家族と共有中", "Sharing with family")) + "</span> " +
        esc(lastSync ? L("最後にそろえた時刻：{t}", "Last synced: {t}", { t: fmt(lastSync) }) : L("まだそろえていません", "Not synced yet")) + "</p>" +
        '<p class="note">' + esc(L("書きかえると、少しして家族のスマホにも届きます。電波がないときは、電波が戻ってから送ります。", "Edits reach your family's phones shortly. Without a signal, they're sent when the signal returns.")) + "</p>" +
        '<p class="lk-warn">' + esc(L("招待リンクは家族だけに送ってください。リンクを知っている人はメモを読めるので、SNSには貼らないでください。", "Send the invite link only to your family. Anyone with the link can read the memo, so don't post it on social media.")) + "</p>" +
        '<div class="lk-row"><button type="button" class="btn" id="fsSync">' + esc(L("いま家族とそろえる", "Sync now")) + '</button><button type="button" class="lk-link" id="fsInvite">' + esc(L("招待リンクを表示", "Show invite link")) + '</button><button type="button" class="lk-link" id="fsLeave">' + esc(L("共有をやめる", "Stop sharing")) + "</button></div>";
    }
    if (lastErr) h += '<p class="lk-msg bad">' + esc(lastErr) + "</p>";
    box.innerHTML = h;
    bind();
  }
  function on(id, f) { var el = $(id); if (el) el.addEventListener("click", f); }
  function bind() {
    on("fsStart", function () { this.disabled = true; start(); });
    on("fsJoin", function () { this.disabled = true; join(pendingJoin); });
    on("fsNo", function () { pendingJoin = null; draw(); });
    on("fsShare", function () { navigator.share({ title: L("ももまも 家族メモの共有", "momomamo family memo"), text: L("ももまもの家族メモに招待します。このリンクを開いて「加わる」を押してください。", "Join our momomamo family memo: open this link and tap Join."), url: inviteLink() }).catch(function () {}); });
    on("fsCopy", function () {
      var i = $("fsLink"); var b = this;
      (navigator.clipboard ? navigator.clipboard.writeText(inviteLink()) : Promise.reject()).catch(function () { i.select(); document.execCommand("copy"); })
        .then(function () { b.textContent = L("コピーしました", "Copied"); });
    });
    on("fsBack", function () { view = "auto"; draw(); });
    on("fsInvite", function () { view = "invite"; draw(); });
    on("fsLeave", function () { view = "leave"; draw(); });
    on("fsLeaveMe", function () { leave(false); });
    on("fsLeaveAll", function () {
      var b = $("fsLeaveAll");
      if (b.getAttribute("data-sure") !== "1") { b.setAttribute("data-sure", "1"); b.textContent = L("本当に終える（家族のスマホからも共有が消えます）", "Really end it (sharing stops on your family's phones too)"); return; }
      leave(true);
    });
    on("fsSync", function () { lastErr = ""; push(true).then(function () { return pull(false); }); });
  }

  // 招待リンク（#join=グループ.かぎ）で開いたとき。かぎはアドレス欄からすぐ消す
  function checkHash() {
    var hm = /#join=([0-9a-f]{32}\.[A-Za-z0-9_-]{20,})/.exec(location.hash);
    if (!hm) return;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if (!st || st.g !== hm[1].split(".")[0]) pendingJoin = hm[1];
    setTimeout(function () { var s = $("memo"); if (s) s.scrollIntoView({ block: "start" }); }, 600);
  }
  function init() {
    var m = memoEl();
    if (m) m.addEventListener("input", function () { if (!applying && st) schedule(); });
    checkHash();
    window.addEventListener("hashchange", function () { checkHash(); draw(); });
    draw();
    // app.js がメモを読みこんでから、家族の内容とそろえる
    setTimeout(function () { if (st) push(false).then(function () { return pull(false); }); }, 1200);
    window.addEventListener("online", function () { if (st) push(false).then(function () { return pull(false); }); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden && st) pull(false); });
    setInterval(function () { if (st && !document.hidden) pull(false); }, 60 * 1000);
    if (window.I18N) I18N.onChange(draw);
  }
  window.FamilySync = { pull: pull, push: push };
  if (document.readyState !== "loading") init(); else document.addEventListener("DOMContentLoaded", init);
})();
