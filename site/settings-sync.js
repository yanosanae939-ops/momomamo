// ログインした人ごとに、個人情報ではない設定をSupabaseに保存する
// 保存するもの：持ち物チェック、子どもの年齢の区分、選んだ市町村、表示する言語
// 保存しないもの：家族メモ・かぎ付きメモ・そなえパック（位置）など、個人情報になりうるもの
(function () {
  "use strict";
  var SB_URL = "https://itdbnzltmhosyzkpdexl.supabase.co";
  var SB_KEY = "sb_publishable_5dhykgJMKofqjXJ2p7JN6g_vMTTaqwF";
  var K = { check: "okayama-bosai-check", age: "okayama-bosai-age", city: "momomamo-city", lang: "momomamo-lang" };
  var MKEY = "momomamo-settings-sync", RKEY = "momomamo-settings-reloaded";
  var AGES = ["baby", "kid", "school"], LANGS = ["ja", "en", "zh", "ko", "vi"];
  var pushT = null, busy = false, started = false, lastErr = false;

  function L(ja, e, v) { return window.I18N ? I18N.L(ja, e, v) : ja; }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function meta() { try { return JSON.parse(get(MKEY) || "null"); } catch (e) { return null; } }
  function setMeta(m) { put(MKEY, JSON.stringify(m)); }

  // 決まった形の値だけを通す（自由に書いた文章などがまぎれこまないように）
  function clean(d) {
    d = d || {};
    var out = {}, chk = {};
    if (d.check && typeof d.check === "object") Object.keys(d.check).forEach(function (k) { if (/^[a-z]{1,2}\d{1,2}$/.test(k) && d.check[k] === true) chk[k] = true; });
    out.check = chk;
    if (AGES.indexOf(d.age) >= 0) out.age = d.age;
    if (typeof d.city === "string" && window.City && City.byName(d.city)) out.city = d.city;
    if (LANGS.indexOf(d.lang) >= 0) out.lang = d.lang;
    return out;
  }
  function collect() {
    var c = {}; try { c = JSON.parse(get(K.check) || "{}") || {}; } catch (e) {}
    return clean({ check: c, age: get(K.age), city: get(K.city), lang: get(K.lang) });
  }
  function same(a, b) { return JSON.stringify(clean(a)) === JSON.stringify(clean(b)); }
  function apply(d) {
    d = clean(d);
    put(K.check, JSON.stringify(d.check || {}));
    if (d.age) put(K.age, d.age);
    if (d.city) put(K.city, d.city);
    if (d.lang) put(K.lang, d.lang);
  }
  function uid(s) { try { return JSON.parse(atob(s.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub; } catch (e) { return null; } }

  function req(method, path, body, s, prefer) {
    var h = { apikey: SB_KEY, Authorization: "Bearer " + s.access_token, "Content-Type": "application/json" };
    if (prefer) h.Prefer = prefer;
    return fetch(SB_URL + "/rest/v1/" + path, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.status === 204 ? null : r.json(); });
  }
  function session() { return window.Auth && Auth.session() ? Auth.fresh() : Promise.reject(new Error("no session")); }

  function push() {
    if (busy || navigator.onLine === false) return;
    busy = true;
    var d = collect();
    session().then(function (s) {
      var id = uid(s); if (!id) throw new Error("no user");
      return req("POST", "user_settings?on_conflict=user_id", { user_id: id, data: d, updated_at: new Date().toISOString() }, s, "resolution=merge-duplicates,return=representation");
    }).then(function (rows) {
      var r = rows && rows[0]; setMeta({ at: r ? r.updated_at : null, snap: d }); busy = false; lastErr = false; note();
    }).catch(function () { busy = false; lastErr = true; note(); });
  }

  // 起動時：アカウントの設定と、このスマホの設定をそろえる
  function pull() {
    if (navigator.onLine === false) return Promise.resolve();
    return session().then(function (s) { return req("GET", "user_settings?select=data,updated_at", null, s); }).then(function (rows) {
      var r = rows && rows[0], m = meta(), local = collect();
      if (!r) { push(); return; }
      var remote = clean(r.data);
      if (m && m.at === r.updated_at) { if (!same(local, m.snap)) push(); return; }
      var merged;
      if (m && same(local, m.snap)) merged = remote; // このスマホでは変えていない → アカウントの方に合わせる
      else {
        // 両方で変えていたら：チェックは両方を合わせ、ほかはアカウントの方を優先
        merged = clean({ check: Object.assign({}, local.check, remote.check), age: remote.age || local.age, city: remote.city || local.city, lang: remote.lang || local.lang });
      }
      var changed = !same(local, merged);
      apply(merged);
      setMeta({ at: r.updated_at, snap: merged });
      if (!same(merged, remote)) push();
      if (changed) {
        // 画面に反映するため、一度だけ読みこみ直す
        var done = false; try { done = sessionStorage.getItem(RKEY) === "1"; sessionStorage.setItem(RKEY, "1"); } catch (e) {}
        if (!done) location.reload();
      }
    }).catch(function () { lastErr = true; note(); });
  }

  function note() {
    var n = document.getElementById("syncNote"); if (!n) return;
    if (!(window.Auth && Auth.session())) { n.textContent = ""; return; }
    n.textContent = lastErr
      ? L("持ち物チェックなどの設定を、アカウントに保存できませんでした。電波のある所で自動でもう一度ためします。", "Couldn't save settings such as the checklist to your account. It will retry automatically when you have a signal.")
      : L("持ち物チェック・子どもの年齢の区分・市町村・言語は、アカウントにも保存され、別のスマホでも同じになります。メモや位置などの個人情報は保存しません。", "Your checklist, child's age group, city and language are also saved to your account, so they match on other phones. Personal information such as memos and locations isn't saved.");
  }

  function tick() {
    if (!(window.Auth && Auth.session())) { started = false; note(); return; }
    if (!started) { started = true; note(); pull(); return; }
    var m = meta();
    if (!m || !same(collect(), m.snap)) { clearTimeout(pushT); pushT = setTimeout(push, 1500); }
  }
  function init() {
    setInterval(tick, 3000);
    setTimeout(tick, 800);
    window.addEventListener("online", function () { if (started) pull(); });
    if (window.I18N) I18N.onChange(note);
  }
  if (document.readyState !== "loading") init(); else document.addEventListener("DOMContentLoaded", init);
})();
