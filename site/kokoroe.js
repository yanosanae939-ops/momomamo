// 市町村の地形に合わせた「避難するときの心得」
// 海沿い・大きな川・平野・山・雪・ため池のどれに当てはまるかで、出す心得を変える
(function () {
  "use strict";
  // 各市町村が当てはまる地形
  var TAGS = {
    "岡山市": ["coast", "river", "plain", "pond"], "倉敷市": ["coast", "river", "plain", "pond"], "津山市": ["river", "mountain"],
    "玉野市": ["coast", "mountain", "pond"], "笠岡市": ["coast", "mountain", "pond"], "井原市": ["river", "mountain"],
    "総社市": ["river", "mountain", "plain"], "高梁市": ["river", "mountain"], "新見市": ["river", "mountain", "snow"],
    "備前市": ["coast", "mountain"], "瀬戸内市": ["coast", "river", "plain", "pond"], "赤磐市": ["river", "mountain", "pond"],
    "真庭市": ["river", "mountain", "snow"], "美作市": ["river", "mountain", "snow"], "浅口市": ["coast", "mountain", "pond"],
    "和気町": ["river", "mountain"], "早島町": ["plain", "pond"], "里庄町": ["mountain", "pond"], "矢掛町": ["river", "mountain"],
    "新庄村": ["mountain", "snow"], "鏡野町": ["mountain", "river", "snow"], "勝央町": ["mountain", "pond"], "奈義町": ["mountain", "snow"],
    "西粟倉村": ["mountain", "snow"], "久米南町": ["mountain", "river"], "美咲町": ["mountain", "river"], "吉備中央町": ["mountain", "pond"]
  };
  // [日本語, English, 中文, 한국어, Tiếng Việt]
  var T = {
    coast: {
      title: ["海の近く（津波・高潮）", "Near the sea (tsunami, storm surge)", "靠海地区（海啸・风暴潮）", "바다 근처(쓰나미・해일)", "Gần biển (sóng thần, nước dâng)"],
      tips: [
        ["強く揺れたら、津波の情報を待たずに高い所へ。到達まで時間があると思わず、揺れがおさまったらすぐ動く", "After strong shaking, head for high ground without waiting for tsunami info. Don't count on having time; move as soon as the shaking stops", "强烈摇晃后，不要等海啸信息，马上去高处。不要以为还有时间，摇晃一停就行动", "강하게 흔들리면 쓰나미 정보를 기다리지 말고 높은 곳으로. 시간이 있다고 생각하지 말고 흔들림이 멈추면 바로 움직인다", "Sau khi rung mạnh, lên chỗ cao ngay, không chờ tin sóng thần. Đừng nghĩ còn thời gian, hết rung là đi"],
        ["台風のときは満潮の時刻を確かめる。満潮と重なると高潮が起きやすい。海沿いの道は通らない", "During a typhoon, check the time of high tide. Storm surges are likely when they coincide. Avoid roads along the sea", "台风时确认满潮时间。与满潮叠加容易发生风暴潮。不要走沿海道路", "태풍 때는 만조 시각을 확인. 만조와 겹치면 해일이 일어나기 쉽다. 바닷가 길은 다니지 않는다", "Khi có bão, xem giờ triều cường. Trùng triều cường dễ gây nước dâng. Không đi đường ven biển"],
        ["子どもと歩いて行ける高い建物や高台を、ふだんから決めておく", "Decide in advance on a tall building or high ground you can walk to with your kids", "平时就决定好能带孩子走过去的高楼或高地", "아이와 걸어서 갈 수 있는 높은 건물이나 고지대를 평소에 정해 둔다", "Chọn trước tòa nhà cao hoặc chỗ cao có thể đi bộ tới cùng con"]
      ]
    },
    river: {
      title: ["大きな川の近く（洪水）", "Near large rivers (flooding)", "大河附近（洪水）", "큰 강 근처(홍수)", "Gần sông lớn (lũ lụt)"],
      tips: [
        ["川の水は、雨がやんだあとも上がることがある。雨がやんでも家に戻らない", "Rivers can keep rising after the rain stops. Don't go home just because the rain stopped", "雨停后河水也可能继续上涨。雨停了也不要回家", "강물은 비가 그친 뒤에도 불어날 수 있다. 비가 그쳐도 집에 돌아가지 않는다", "Nước sông có thể vẫn dâng sau khi tạnh mưa. Mưa tạnh cũng đừng về nhà"],
        ["堤防の近くや低い土地では、レベル3（高齢者等避難）で子どもと動き出す", "Near levees or on low ground, start moving with your kids at Level 3 (Evacuation of Elderly People, etc.)", "在堤坝附近或低洼地区，3级（老年人等避难）时就带孩子出发", "제방 근처나 낮은 땅에서는 레벨 3(고령자 등 피난)에서 아이와 움직이기 시작한다", "Gần đê hoặc vùng trũng, bắt đầu đi cùng con ở Cấp 3 (Sơ tán người cao tuổi)"],
        ["川の様子を見に行かない。水位は川の防災情報やカメラで確かめる", "Don't go to look at the river. Check water levels with river information sites and cameras", "不要去看河流情况。用河流防灾信息和摄像头确认水位", "강을 보러 가지 않는다. 수위는 하천 방재 정보나 카메라로 확인한다", "Không ra xem sông. Xem mực nước qua trang thông tin và camera sông"]
      ]
    },
    plain: {
      title: ["平野部（用水路・浸水・液状化）", "Plains (irrigation channels, flooding, liquefaction)", "平原地区（水渠・内涝・液化）", "평야 지역(용수로・침수・액상화)", "Đồng bằng (mương nước, ngập, hóa lỏng)"],
      tips: [
        ["冠水した道は、用水路との境が見えない。水の中を歩かず、間に合わなければ2階へ", "On flooded roads you can't see where the irrigation channels are. Don't walk through water; if it's too late, go upstairs", "被淹的道路看不出水渠的边界。不要在水里走，来不及就上二楼", "침수된 길은 용수로와의 경계가 보이지 않는다. 물속을 걷지 말고 늦었다면 2층으로", "Đường ngập không thấy mương. Đừng lội nước; không kịp thì lên tầng 2"],
        ["強い雨が続くと、川から離れていても低い所は水につかる。車での移動は早めに", "In long heavy rain, low ground floods even far from rivers. If you'll drive, leave early", "大雨持续时，即使远离河流，低洼处也会被淹。开车要尽早出发", "강한 비가 계속되면 강에서 멀어도 낮은 곳은 잠긴다. 차로 이동한다면 일찍", "Mưa to kéo dài, chỗ trũng vẫn ngập dù xa sông. Đi ô tô thì đi sớm"],
        ["地震では液状化で道が傷み、断水が長引くことも。水を多めに備える", "In an earthquake, liquefaction can damage roads and cut water for a long time. Store extra water", "地震时液化可能损坏道路，停水时间变长。多储备一些水", "지진 때 액상화로 길이 망가지고 단수가 길어질 수 있다. 물을 넉넉히 준비", "Động đất có thể gây hóa lỏng, hỏng đường và mất nước lâu. Hãy trữ thêm nước"]
      ]
    },
    mountain: {
      title: ["山やがけの近く（土砂災害）", "Near hills and slopes (landslides)", "山区和陡坡附近（泥石流）", "산이나 비탈 근처(토사 재해)", "Gần núi và sườn dốc (sạt lở đất)"],
      tips: [
        ["家が土砂災害警戒区域かどうか、ハザードマップで確かめる。大雨の日は暗くなる前に避難", "Check on the hazard map whether your home is in a landslide warning area. On heavy-rain days, evacuate before dark", "用灾害地图确认家是否在泥石流警戒区域。大雨天要在天黑前避难", "집이 토사 재해 경계구역인지 해저드맵으로 확인. 큰비가 오는 날은 어두워지기 전에 피난", "Xem trên bản đồ nguy cơ nhà có trong vùng cảnh giác sạt lở không. Ngày mưa lớn, sơ tán trước khi trời tối"],
        ["間に合わないときは、がけから離れた側の2階の部屋へ", "If it's too late to leave, go to an upstairs room on the side away from the slope", "来不及时，去远离陡坡一侧的二楼房间", "늦었다면 비탈에서 먼 쪽의 2층 방으로", "Nếu không kịp, lên phòng tầng 2 ở phía xa sườn dốc"],
        ["小石が落ちる・水がにごる・山鳴りは前ぶれ。すぐ離れる。道がふさがり孤立することもあるので、食料と水は多めに", "Falling pebbles, muddy water or rumbling from the hills are warning signs; leave at once. Roads may be cut off, so keep extra food and water", "小石掉落、水变浑、山鸣是前兆，马上离开。道路可能被堵导致孤立，多准备食物和水", "작은 돌이 떨어지거나 물이 탁해지거나 산울림이 들리면 전조. 바로 떠난다. 길이 막혀 고립될 수 있으니 식료와 물을 넉넉히", "Đá nhỏ rơi, nước đục, tiếng núi kêu là dấu hiệu; rời đi ngay. Đường có thể bị chặn nên trữ thêm đồ ăn và nước"]
      ]
    },
    snow: {
      title: ["雪の多い地域", "Snowy areas", "多雪地区", "눈이 많은 지역", "Vùng nhiều tuyết"],
      tips: [
        ["大雪で道が止まり、停電や孤立が起きることがある。灯油・食料・水を多めに", "Heavy snow can close roads and cause power cuts or isolation. Keep extra kerosene, food and water", "大雪可能导致道路中断、停电或孤立。多准备煤油、食物和水", "폭설로 길이 막히고 정전이나 고립이 일어날 수 있다. 등유・식료・물을 넉넉히", "Tuyết lớn có thể chặn đường, mất điện, bị cô lập. Trữ thêm dầu hỏa, đồ ăn, nước"],
        ["車で立ち往生したら、マフラーのまわりの雪をどけて一酸化炭素中毒を防ぐ。車に毛布と子どもの防寒着を", "If your car gets stuck, clear snow around the exhaust pipe to prevent carbon monoxide poisoning. Keep blankets and kids' warm clothes in the car", "车被困时，清除排气管周围的雪，防止一氧化碳中毒。车里放毛毯和孩子的防寒衣物", "차가 눈에 갇히면 머플러 주변 눈을 치워 일산화탄소 중독을 막는다. 차에 담요와 아이 방한복을", "Nếu xe bị kẹt, dọn tuyết quanh ống xả để tránh ngộ độc CO. Để chăn và áo ấm cho con trên xe"]
      ]
    },
    pond: {
      title: ["ため池の近く", "Near irrigation ponds", "蓄水池附近", "저수지 근처", "Gần hồ chứa nước"],
      tips: [
        ["大雨や地震のあと、ため池が決壊することがある。ため池ハザードマップで、家が下流側にあるか確かめる", "Irrigation ponds can burst after heavy rain or earthquakes. Check the pond hazard map to see if your home is downstream", "大雨或地震后蓄水池可能决堤。用蓄水池灾害地图确认家是否在下游", "큰비나 지진 뒤 저수지가 무너질 수 있다. 저수지 해저드맵으로 집이 하류 쪽인지 확인", "Hồ chứa có thể vỡ sau mưa lớn hoặc động đất. Xem bản đồ nguy cơ hồ chứa để biết nhà có ở hạ lưu không"],
        ["池の水があふれそう・堤にひびがあるときは近づかず、すぐ離れる", "If a pond looks about to overflow or its bank is cracked, stay away and leave at once", "池水快要溢出或堤坝有裂缝时，不要靠近，马上离开", "못물이 넘칠 것 같거나 둑에 금이 갔다면 가까이 가지 말고 바로 떠난다", "Nếu hồ sắp tràn hoặc bờ bị nứt, đừng lại gần và rời đi ngay"]
      ]
    }
  };
  var ORDER = ["coast", "river", "plain", "mountain", "snow", "pond"];
  var ICON = { coast: "🌊", river: "🏞️", plain: "🌾", mountain: "⛰️", snow: "❄️", pond: "💧" };
  var LI = { ja: 0, en: 1, zh: 2, ko: 3, vi: 4 };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function L(ja, e, v) { return window.I18N ? I18N.L(ja, e, v) : ja; }

  function draw() {
    var box = document.getElementById("cityTips"); if (!box || !window.City) return;
    var r = City.get(), i = LI[(window.I18N && I18N.lang) || "ja"] || 0;
    var tags = (TAGS[r.name] || []).slice().sort(function (a, b) { return ORDER.indexOf(a) - ORDER.indexOf(b); });
    box.innerHTML = '<h3 class="tips-title">' + esc(L("{city}で避難するときの心得", "Evacuation tips for {city}", { city: City.label(r) })) + "</h3>" +
      tags.map(function (t) {
        return '<div class="tip-block"><b>' + ICON[t] + " " + esc(T[t].title[i]) + "</b><ul>" +
          T[t].tips.map(function (x) { return "<li>" + esc(x[i]) + "</li>"; }).join("") + "</ul></div>";
      }).join("") +
      '<p class="note">' + esc(L("地形に合わせた一般的な心得です。くわしい危険の場所は、{city}のハザードマップで確かめてください。", "These are general tips based on the local terrain. Check the {city} hazard map for exactly where the risks are.", { city: City.label(r) })) + "</p>";
  }
  function init() { draw(); if (window.City) City.onChange(draw); if (window.I18N) I18N.onChange(draw); }
  window.Kokoroe = { TAGS: TAGS };
  if (document.readyState !== "loading") init(); else document.addEventListener("DOMContentLoaded", init);
})();
