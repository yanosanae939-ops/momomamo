// ももまも のキャラクター「ももちゃん」（黄色い防災ヘルメットをちょこんとかぶった桃）
// <span class="momo" data-face="smile|calm|alert|cheer"></span> に絵を入れる
(function (root) {
  var n = 0;
  var INK = "#4a2533";
  function eyesOpen() {
    return '<ellipse cx="46" cy="73" rx="5.6" ry="7.2" fill="' + INK + '"/><ellipse cx="74" cy="73" rx="5.6" ry="7.2" fill="' + INK + '"/>' +
      '<circle cx="48.2" cy="70" r="2.4" fill="#fff"/><circle cx="76.2" cy="70" r="2.4" fill="#fff"/>' +
      '<circle cx="44.6" cy="76.4" r="1.1" fill="#fff"/><circle cx="72.6" cy="76.4" r="1.1" fill="#fff"/>';
  }
  function eyesHappy() {
    return '<path d="M40.5 74.5q5.5-7.5 11 0M68.5 74.5q5.5-7.5 11 0" fill="none" stroke="' + INK + '" stroke-width="3.6" stroke-linecap="round"/>';
  }
  var FACES = {
    smile: function () { return eyesOpen() + '<path d="M55.5 83.5q2.2 3 4.5 0q2.3 3 4.5 0" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'; },
    calm: function () { return eyesOpen() + '<path d="M56 84q4 3.2 8 0" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>'; },
    alert: function () {
      return eyesOpen() + '<ellipse cx="60" cy="86" rx="3.4" ry="4" fill="' + INK + '"/>' +
        '<path d="M39 63.5l9-2.5M81 63.5l-9-2.5" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M88 58q4 6 0 9q-4-3 0-9z" fill="#8fd3ff"/>';
    },
    cheer: function () { return eyesHappy() + '<path d="M54 82h12q0 7-6 7t-6-7z" fill="' + INK + '"/><path d="M57 86.5q3 2.2 6 0" fill="#ff8fab"/>'; }
  };
  function arms(face) {
    var c = 'fill="#ffb3c8" stroke="#f08aa8" stroke-width="1.6"';
    if (face === "cheer") return '<ellipse cx="21" cy="62" rx="6.5" ry="9" transform="rotate(-35 21 62)" ' + c + '/><ellipse cx="99" cy="62" rx="6.5" ry="9" transform="rotate(35 99 62)" ' + c + '/>';
    if (face === "alert") return '<ellipse cx="22" cy="84" rx="6.5" ry="9" transform="rotate(35 22 84)" ' + c + '/><ellipse cx="99" cy="64" rx="6.5" ry="9" transform="rotate(30 99 64)" ' + c + '/>';
    return '<ellipse cx="22" cy="86" rx="6.5" ry="9" transform="rotate(35 22 86)" ' + c + '/><ellipse cx="98" cy="86" rx="6.5" ry="9" transform="rotate(-35 98 86)" ' + c + '/>';
  }
  function svg(face) {
    var f = FACES[face] ? face : "smile", id = "mm" + (++n);
    return '<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">' +
      '<defs>' +
      '<radialGradient id="' + id + 'b" cx="42%" cy="38%" r="70%"><stop offset="0" stop-color="#fff4f7"/><stop offset=".55" stop-color="#ffd0dd"/><stop offset="1" stop-color="#ffa2bf"/></radialGradient>' +
      '<linearGradient id="' + id + 'h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#ffc928"/></linearGradient>' +
      '</defs>' +
      '<ellipse cx="60" cy="114" rx="26" ry="3.6" fill="#000" opacity=".1"/>' +
      '<ellipse cx="48" cy="108" rx="8.5" ry="5.5" fill="#ffb3c8" stroke="#f08aa8" stroke-width="1.6"/><ellipse cx="72" cy="108" rx="8.5" ry="5.5" fill="#ffb3c8" stroke="#f08aa8" stroke-width="1.6"/>' +
      arms(f) +
      '<path d="M60 30C69 37 99 40 99 73C99 97 82 110 60 110C38 110 21 97 21 73C21 40 51 37 60 30Z" fill="url(#' + id + 'b)" stroke="#f08aa8" stroke-width="2"/>' +
      '<path d="M60 33q-5 9-3 19" fill="none" stroke="#f08aa8" stroke-width="2" stroke-linecap="round" opacity=".7"/>' +
      '<ellipse cx="36" cy="85" rx="7.5" ry="4.6" fill="#ff7aa2" opacity=".45"/><ellipse cx="84" cy="85" rx="7.5" ry="4.6" fill="#ff7aa2" opacity=".45"/>' +
      FACES[f]() +
      // ちょこんとかぶったヘルメット
      '<g transform="rotate(-14 60 36)">' +
      '<path d="M41 41Q41 18 60 18Q79 18 79 41Z" fill="url(#' + id + 'h)" stroke="#e8a800" stroke-width="1.6"/>' +
      '<rect x="36" y="39" width="48" height="6.5" rx="3.25" fill="#f5b800" stroke="#e8a800" stroke-width="1.2"/>' +
      '<path d="M58 24h4v4h4v4h-4v4h-4v-4h-4v-4h4z" fill="#36b26a"/>' +
      '<ellipse cx="50" cy="27" rx="3" ry="5" transform="rotate(30 50 27)" fill="#fff" opacity=".55"/>' +
      '</g>' +
      // 桃の葉っぱ
      '<path d="M76 30q10-12 22-6q-8 12-22 6z" fill="#5cc27a" stroke="#3fa35f" stroke-width="1.4"/><path d="M78 29q8-3 15-4" stroke="#3fa35f" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
      '</svg>';
  }
  function paint(el, face) {
    if (!el) return;
    face = face || el.getAttribute("data-face") || "smile";
    el.setAttribute("data-face", face);
    el.innerHTML = svg(face);
  }
  function paintAll() { document.querySelectorAll(".momo").forEach(function (el) { paint(el); }); }
  root.Momo = { svg: svg, paint: paint, paintAll: paintAll };
  if (document.readyState !== "loading") paintAll(); else document.addEventListener("DOMContentLoaded", paintAll);
})(window);
