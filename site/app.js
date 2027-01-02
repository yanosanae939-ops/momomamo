// ももまも（岡山県の子育て防災ノート）
(function () {
  var Cap = window.Capacitor;
  var Prefs = Cap && Cap.Plugins && Cap.Plugins.Preferences;
  var AppPlugin = Cap && Cap.Plugins && Cap.Plugins.App;
  function L(ja, e, v) { return window.I18N ? I18N.L(ja, e, v) : ja; }

  // 保存：アプリではPreferences（端末に確実に残る）、ブラウザではlocalStorage
  var store = {
    get: function (k) {
      if (Prefs) return Prefs.get({ key: k }).then(function (r) { return r.value; }).catch(function () { return null; });
      try { return Promise.resolve(localStorage.getItem(k)); } catch (e) { return Promise.resolve(null); }
    },
    set: function (k, v) {
      if (Prefs) return Prefs.set({ key: k, value: v }).catch(function () {});
      try { localStorage.setItem(k, v); } catch (e) {}
      return Promise.resolve();
    }
  };

  // ---------- 持ち物チェック ----------
  var common = [
    ["c1", "水（1人1日3L×3日分以上）と食料の備蓄", "Water (at least 3 L per person per day, for 3 days) and food"],
    ["c2", "モバイルバッテリーを満充電", "A fully charged power bank"],
    ["c3", "乾電池式・手回し式ラジオ、懐中電灯", "A battery or hand-crank radio, and a flashlight"],
    ["c4", "常備薬、保険証・母子手帳のコピー", "Regular medicines, copies of health insurance cards and the Maternal and Child Health Handbook"],
    ["c5", "スマホに防災アプリ、緊急速報メールの受信設定", "Disaster apps on your phone, and emergency alerts turned on"],
    ["c6", "携帯トイレ・簡易トイレ（家族の人数×数日分）", "Portable or emergency toilets (enough for the whole family for several days)"],
    ["c7", "カセットコンロとボンベ", "A portable gas stove and gas cartridges"],
    ["c8", "ラップ、ポリ袋、給水袋", "Plastic wrap, plastic bags, and water bags"],
    ["c9", "防寒着・カイロ・アルミシート", "Warm clothes, hand warmers, and emergency blankets"],
    ["c10", "スリッパ・底の厚い靴を枕元に", "Slippers or thick-soled shoes by your bed"],
    ["c11", "現金（小銭も）", "Cash (including coins)"],
    ["c12", "防犯ブザー", "A personal safety alarm"],
    ["c13", "寝室・子ども部屋の家具を固定した", "Furniture secured in bedrooms and the children's room"]
  ];
  var byAge = {
    baby: [["b1", "粉ミルク・液体ミルク、哺乳瓶（使い捨ても便利）", "Powdered or liquid formula, and baby bottles (disposable ones are handy)"], ["b2", "おむつ（多め）、おしりふき", "Diapers (plenty) and baby wipes"], ["b3", "抱っこひも（両手があく）", "A baby carrier (keeps both hands free)"], ["b4", "離乳食・ベビーフード、スプーン", "Baby food and a spoon"], ["b5", "ガーゼ、着替え、おくるみ・ブランケット", "Gauze cloths, a change of clothes, and a swaddle or blanket"], ["b6", "授乳ケープ", "A nursing cover"]],
    kid: [["k1", "おむつ・トレーニングパンツ（必要なら）", "Diapers or training pants (if needed)"], ["k2", "食べ慣れたおやつ、子ども用の非常食", "Familiar snacks and emergency food for kids"], ["k3", "着替え、上着、歩きやすい靴", "A change of clothes, a jacket, and comfortable shoes"], ["k4", "お気に入りのおもちゃ・絵本（気持ちが落ち着く）", "A favorite toy or picture book (helps them stay calm)"], ["k5", "子どもの写真（はぐれたときの確認用）", "A photo of your child (in case you get separated)"], ["k6", "アレルギーがあれば対応食と、内容を書いたメモ", "If your child has allergies, safe food and a note listing them"]],
    school: [["s1", "子ども用の防災リュック（自分で持てる量）", "A child-size emergency backpack (light enough to carry)"], ["s2", "家族の連絡先カード（ランドセルにも）", "A family contact card (also in their school bag)"], ["s3", "笛（防犯ブザー）", "A whistle (or safety alarm)"], ["s4", "着替え、上着、雨具", "A change of clothes, a jacket, and rain gear"], ["s5", "学校の引き渡し場所・ルールの確認", "Check the school's pick-up place and rules"], ["s6", "171の使い方を子どもと練習", "Practice using 171 with your child"]]
  };
  var KEY = "okayama-bosai-check", AKEY = "okayama-bosai-age", MKEY = "okayama-bosai-memo", WKEY = "okayama-bosai-warn";
  var state = {}, age = "baby";
  var list = document.getElementById("checklist");

  function render() {
    document.querySelectorAll(".ages button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.age === age); });
    list.innerHTML = "";
    [[L("子どもの分", "For your child"), byAge[age]], [L("家族みんなの分", "For the whole family"), common]].forEach(function (g) {
      var h = document.createElement("div"); h.className = "grp"; h.setAttribute("data-dyn", ""); h.textContent = g[0]; list.appendChild(h);
      g[1].forEach(function (it) {
        var l = document.createElement("label");
        l.setAttribute("data-dyn", "");
        l.innerHTML = '<input type="checkbox" id="chk-' + it[0] + '"><span></span>';
        l.querySelector("span").textContent = L(it[1], it[2]);
        var cb = l.querySelector("input"); cb.checked = !!state[it[0]];
        cb.addEventListener("change", function () { state[it[0]] = cb.checked; store.set(KEY, JSON.stringify(state)); update(); });
        list.appendChild(l);
      });
    });
    update();
  }
  function update() {
    var ids = byAge[age].concat(common).map(function (x) { return x[0]; });
    var n = ids.filter(function (i) { return state[i]; }).length;
    document.getElementById("pbar").style.width = (n / ids.length * 100) + "%";
    document.getElementById("ptext").textContent = n + " / " + ids.length;
    var left = ids.length - n;
    say("momoCheck", "checkSay", n === 0 ? "smile" : left === 0 ? "cheer" : "calm",
      n === 0 ? L("そろえたものにチェックしてね", "Check off what you have ready!")
      : left === 0 ? L("ぜんぶそろったね！ 年に1回見なおそう", "All set! Check again once a year.")
      : L("いいね！ あと{n}こ", "Nice! {n} more to go.", { n: left }));
  }
  // キャラクターの表情とせりふ
  function say(mid, tid, face, text) {
    var m = document.getElementById(mid), t = document.getElementById(tid);
    if (m && window.Momo && m.getAttribute("data-face") !== face) Momo.paint(m, face);
    if (t) t.textContent = text;
  }
  function warnTalk(items, fromCache) {
    var top = items.reduce(function (a, it) { return Math.max(a, it.sev); }, 0);
    var face = top >= 3 ? "alert" : top === 2 ? "calm" : "smile";
    var text = top >= 4 ? L("とても危ない状態だよ。市の避難情報を見て、すぐ動こう！", "It's very dangerous now. Check the city's evacuation info and move right away!")
      : top === 3 ? L("警報が出ているよ。子どもといっしょなら早めに動こう", "A warning is out. With kids, move early!")
      : top === 2 ? L("注意報が出ているよ。避難先と道を確かめておこう", "An advisory is out. Check where you'll go and how to get there.")
      : L("いまは警報・注意報は出ていないよ", "No warnings or advisories right now.");
    if (fromCache) text += L("（前に見た情報だよ）", " (This is the last info I saw.)");
    say("momoWarn", "warnSay", face, text);
  }
  document.querySelectorAll(".ages button").forEach(function (b) {
    b.addEventListener("click", function () { age = b.dataset.age; store.set(AKEY, age); render(); });
  });

  // ---------- 家族メモ ----------
  var memo = document.getElementById("memoText"), ms = document.getElementById("memoStatus"), tm, memoSaved = false;
  function memoNote() {
    if (!ms) return;
    var app = !!Prefs;
    var shared = false; try { shared = !!localStorage.getItem("momomamo-family"); } catch (e) {}
    var where = shared ? L("このスマホと、共有している家族のスマホに保存されます（暗号化して共有）。", "Saved on this phone and your family's phones (shared with encryption).")
      : app ? L("このスマホに保存されます。", "Saved on this phone.") : L("この端末のブラウザにだけ保存されます。", "Saved only in this browser on this device.");
    if (memoSaved) ms.innerHTML = '<span class="saved">' + L("保存しました", "Saved") + "</span> " + where;
    else ms.textContent = where;
  }
  memo.addEventListener("input", function () {
    clearTimeout(tm);
    tm = setTimeout(function () { store.set(MKEY, memo.value).then(function () { memoSaved = true; memoNote(); }); }, 500);
  });

  // ---------- 通信状態 ----------
  var net = document.getElementById("net");
  function showNet() {
    if (!net) return;
    var on = navigator.onLine !== false;
    net.className = "net " + (on ? "on" : "off");
    net.textContent = on ? L("オンライン", "Online") : L("圏外・オフライン", "Offline");
  }
  window.addEventListener("online", function () { showNet(); fetchWarnings(); });
  window.addEventListener("offline", showNet);

  // ---------- 警報・注意報 ----------
  var chips = document.getElementById("warnChips"), wtime = document.getElementById("warnTime"),
      wmsg = document.getElementById("warnMsg"), wbtn = document.getElementById("warnReload");
  var busy = false, last = null; // last: {saved, fromCache, msg}

  function fmt(iso) { return window.I18N ? I18N.fmt(iso) : iso; }
  function itemName(it) {
    var c = window.OkayamaWarnings && OkayamaWarnings.CODES[it.code];
    if (!c) return L("その他の注意報（コード{c}）", "Advisory (code {c})", { c: it.code });
    return window.I18N ? I18N.warnName(c) : c.name;
  }
  function setMsg(kind) {
    if (!wmsg) return;
    var s = last && last.saved;
    var m = {
      init: L("アプリを開いたときと、開いている間は30分ごとに自動で更新します。", "Updates automatically when you open the app, and every 30 minutes while it's open."),
      ok: L("最新の情報です。開いている間は30分ごとに自動で更新します。", "This is the latest info. It updates every 30 minutes while the app is open."),
      cache: s ? L("電波がないため、最後に取得した {t} 時点の情報を表示しています。", "No connection. Showing the info last received at {t}.", { t: fmt(s.fetchedAt) }) : "",
      err: L("気象庁のデータを読み込めませんでした。少し待って「今すぐ更新」を押してください。", "Couldn't load data from the Japan Meteorological Agency. Wait a moment and tap \"Update now\".") + (s ? L("表示は最後に取得した情報です。", " Showing the last info received.") : "")
    };
    wmsg.className = "warn-msg" + (kind === "err" ? " err" : "");
    wmsg.textContent = m[kind] || m.init;
  }
  function showWarnings(saved, fromCache) {
    if (!chips) return;
    chips.innerHTML = "";
    if (!saved) {
      chips.innerHTML = '<span class="chip none" data-dyn></span>';
      chips.firstChild.textContent = L("取得できませんでした", "Couldn't get data");
      say("momoWarn", "warnSay", "calm", L("いまは情報を取ってこられなかったよ", "I couldn't get the info right now."));
      wtime.textContent = L("まだ取得していません", "Not received yet");
      return;
    }
    var r = saved.raw ? OkayamaWarnings.parse(saved.raw, cityCode()) : saved.result;
    if (!r) { showWarnings(null); return; }
    warnTalk(r.items, fromCache);
    try { window.dispatchEvent(new CustomEvent("momomamo:warn", { detail: { items: r.items, fromCache: !!fromCache } })); } catch (e) {}
    if (!r.items.length) {
      chips.innerHTML = '<span class="chip none" data-dyn></span>';
      chips.firstChild.textContent = L("発表中の警報・注意報はありません", "No warnings or advisories in effect");
    } else {
      r.items.forEach(function (it) {
        var c = document.createElement("span");
        c.className = "chip s" + it.sev; c.setAttribute("data-dyn", "");
        c.innerHTML = (it.level ? "<small>" + L("レベル{n}", "Level {n}", { n: it.level }) + "</small>" : "") + "<span></span>";
        c.lastChild.textContent = itemName(it);
        chips.appendChild(c);
      });
    }
    wtime.textContent = (r.reportDatetime ? L("気象庁発表 {t}", "JMA issued {t}", { t: fmt(r.reportDatetime) }) : "") + L("／取得 {t}", " / received {t}", { t: fmt(saved.fetchedAt) });
  }
  function redrawWarnings() {
    if (!chips) return;
    if (last && last.saved) showWarnings(last.saved, last.fromCache);
    else if (last) showWarnings(null);
    setMsg(last ? last.msg : "init");
    if (wbtn) wbtn.textContent = busy ? L("更新中…", "Updating…") : L("今すぐ更新", "Update now");
  }
  function fetchWarnings() {
    if (busy || !chips || !window.OkayamaWarnings) return;
    busy = true; wbtn.disabled = true; wbtn.textContent = L("更新中…", "Updating…");
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
    // 1) 公開サイトに5分ごとに用意される data/warnings.json（同じサイト内なので確実に読める）
    // 2) それが無い・20分以上古いときは、気象庁のデータを直接読む（GitHubの定期実行は数時間あくことがあるため）
    function get(url) {
      return fetch(url + (url.indexOf("?") < 0 ? "?" : "&") + "t=" + Date.now(), ctrl ? { signal: ctrl.signal, cache: "no-store" } : {})
        .then(function (res) { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
        .then(function (data) {
          var raw = OkayamaWarnings.pick(data);
          if (!raw || !OkayamaWarnings.parse(raw, cityCode())) throw new Error("no data for Okayama");
          var at = (Array.isArray(data) && data[0] && data[0]._fetchedAt) || new Date().toISOString();
          return { raw: raw, fetchedAt: at };
        });
    }
    var urls = OkayamaWarnings.URLS;
    var STALE = 20 * 60 * 1000;
    get(urls[0])
      .then(function (s) {
        if (Date.now() - new Date(s.fetchedAt).getTime() < STALE) return s;
        return get(urls[1]).catch(function () { return s; });
      }, function () { return get(urls[1]); })
      .then(function (saved) {
        store.set(WKEY, JSON.stringify(saved));
        last = { saved: saved, fromCache: false, msg: "ok" };
      })
      .catch(function () {
        return store.get(WKEY).then(function (v) {
          var saved = null; try { saved = v ? JSON.parse(v) : null; } catch (e) {}
          last = { saved: saved, fromCache: !!saved, msg: navigator.onLine === false ? (saved ? "cache" : "init") : "err" };
        });
      })
      .then(function () { clearTimeout(timer); busy = false; wbtn.disabled = false; redrawWarnings(); });
  }
  if (wbtn) wbtn.addEventListener("click", fetchWarnings);
  function cityCode() { return window.City ? City.get().code : "3310000"; }
  if (window.City) City.onChange(function () { redrawWarnings(); });

  // ---------- 言語の切り替え ----------
  if (window.I18N) I18N.onChange(function () { render(); showNet(); memoNote(); redrawWarnings(); });

  // ---------- 起動 ----------
  Promise.all([store.get(KEY), store.get(AKEY), store.get(MKEY), store.get(WKEY)]).then(function (v) {
    try { state = JSON.parse(v[0]) || {}; } catch (e) { state = {}; }
    if (v[1] && byAge[v[1]]) age = v[1];
    memo.value = v[2] || "";
    var saved = null; try { saved = v[3] ? JSON.parse(v[3]) : null; } catch (e) {}
    render(); showNet(); memoNote();
    if (saved) { last = { saved: saved, fromCache: true, msg: navigator.onLine === false ? "cache" : "init" }; redrawWarnings(); }
    fetchWarnings();
  });
  setInterval(function () { if (!document.hidden) fetchWarnings(); }, 5 * 60 * 1000);
  // アプリに戻ってきたときにも更新
  if (AppPlugin && AppPlugin.addListener) {
    AppPlugin.addListener("appStateChange", function (s) { if (s.isActive) { showNet(); fetchWarnings(); } });
  } else {
    document.addEventListener("visibilitychange", function () { if (!document.hidden) fetchWarnings(); });
  }
})();
