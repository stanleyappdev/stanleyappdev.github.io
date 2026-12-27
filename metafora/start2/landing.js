(function () {
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  // Store links. The ad's utm tags go along: the App Store gets a campaign link (pt + ct, up to 40 characters;
  // App Store Connect › App Analytics › Campaigns), Google Play gets the install referrer (Play Console › UTM).
  var q = new URLSearchParams(location.search);
  var tag = function (v) { return (v || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); };
  var src = tag(q.get("utm_source") || q.get("src")) || "site";
  var campaign = tag(q.get("utm_campaign") || q.get("c"));
  var ct = ["lp", src, campaign].filter(Boolean).join("-").slice(0, 40).replace(/-+$/, "");
  var ref = new URLSearchParams({ utm_source: q.get("utm_source") || src, utm_medium: q.get("utm_medium") || "landing" });
  ["utm_campaign", "utm_term", "utm_content"].forEach(function (k) { if (q.get(k)) ref.set(k, q.get(k).slice(0, 100)); });
  var links = {
    apple: "https://apps.apple.com/app/apple-store/id6819642218?pt=129568531&ct=" + ct + "&mt=8",
    play: "https://play.google.com/store/apps/details?id=com.metafora.app&referrer=" + encodeURIComponent(ref.toString())
  };
  all("[data-store]").forEach(function (a) { a.href = links[a.dataset.store]; });

  // On a phone every button opens its own store; on a computer it scrolls to the badges and the QR code.
  var ua = navigator.userAgent || "";
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && "ontouchend" in document);
  var store = ios ? "apple" : /Android/.test(ua) ? "play" : "";
  if (store) all("[data-get]").forEach(function (a) { a.href = links[store]; });
  else {
    var s = document.createElement("script");
    s.src = "../get/qr.js";
    s.onload = function () {
      var qr = qrcode(0, "M");
      qr.addData("https://stanleyappdev.github.io/metafora/get/?src=lp-" + src.slice(0, 20) + (campaign ? "&c=" + campaign.slice(0, 24) : ""));
      qr.make();
      $("#scan .qr").innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
      $("#scan").hidden = false;
    };
    document.head.appendChild(s);
  }

  // Lifetime sale: the real one from both stores, ends 8 January 2027 00:00 Kyiv. Afterwards the page shows the usual price by itself.
  var end = Date.parse("2027-01-07T22:00:00Z");
  var plural = function (n, one, few, many) {
    var d = n % 10, h = n % 100;
    return n + " " + (d === 1 && h !== 11 ? one : d > 1 && d < 5 && (h < 12 || h > 14) ? few : many);
  };
  var sale = function () {
    var ms = end - Date.now(), on = ms > 0, h = Math.ceil(ms / 36e5), d = Math.floor(ms / 864e5);
    $("#strip").hidden = $("[data-old]").hidden = $("[data-sale]").hidden = !on;
    $("[data-nosale]").hidden = on;
    $("[data-price]").textContent = on ? "38,99 $" : "59,99 $";
    all("[data-left]").forEach(function (e) { e.textContent = d ? "Ще " + plural(d, "день", "дні", "днів") : "Ще " + plural(h, "година", "години", "годин"); });
    if (!on) clearInterval(timer);
  };
  var timer = setInterval(sale, 60000);
  sale();

  // The ticker needs a second copy to loop without a seam.
  $("#ticker").innerHTML += $("#ticker").innerHTML;

  var rail = $("#rail");
  all("[data-scroll]").forEach(function (b) {
    b.addEventListener("click", function () { rail.scrollBy({ left: b.dataset.scroll * 628, behavior: "smooth" }); });
  });

  var tabs = all("[role=tab]");
  var pick = function (t) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute("aria-selected", on);
      x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
    });
  };
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { pick(t); });
    t.addEventListener("keydown", function (e) {
      var step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (step) { var n = tabs[(i + step + tabs.length) % tabs.length]; pick(n); n.focus(); }
    });
  });

  // Free cards from the library: id, title, a piece of the text, one of its questions.
  var deck = [
    [16, "Доглядач маяка", "Доглядач щоночі чистить лампу й стежить, щоб світло не згасло. Кораблів, яким він допомагає, він майже ніколи не бачить.", "Хто може бути вашими «кораблями», яких ви не бачите?", "mayak"],
    [14, "Рюкзак із камінням", "Людина роками несе рюкзак із камінням і вже не пам’ятає, коли поклала туди кожен камінь.", "Котрий камінь ви поклали самі, а котрий вам дали нести інші?", "backpack"],
    [5, "Пасажири в автобусі", "Ви ведете автобус свого життя. Страхи, сумніви й самокритичні думки вимагають: «Повертай ліворуч». Але взяти кермо вони не можуть.", "Куди ви хочете вести свій автобус?", "bus"],
    [30016, "Заздрість як ліхтарик", "У темній коморі ліхтарик раптом висвітив коробку з фарбами. Світло лише допомогло побачити те, повз що господар давно проходив.", "На що спрямований ваш ліхтарик?", "lamp"],
    [30068, "Кордони як паркан із хвірткою", "Паркан показує, де починається ваш сад. Хвіртка дозволяє впускати гостей і зачиняти її, коли потрібен відпочинок.", "Де мій паркан нечіткий?", "fence"],
    [36065, "Потяг запізнюється", "Потяг уже другу годину стоїть посеред поля. Один пасажир подумки сперечається з машиністом. Пасажирка навпроти дістає книжку.", "Що у вашому житті зараз схоже на потяг, який неможливо пришвидшити?", "train"],
    [36071, "Слон на тонкій мотузці", "Слон виріс і міг би висмикнути кілок разом із землею. Його тримає вже не мотузка, а пам’ять про те, що смикатися марно.", "Яка «мотузка» тримає вас із тих часів, коли ви справді були меншими й слабшими?", "elephant"],
    [30050, "Покликання як річка", "Річка зустрічає каміння, розгалужується, приймає притоки. Якщо шукати її лише там, де вона була десять років тому, можна не помітити теперішнього русла.", "Куди хочу спрямувати сили зараз?", "river"],
    [104, "Канат із монстром", "Ви тягнете канат, на іншому кінці монстр. Чим сильніше тягнете ви, тим сильніше тягне він. Але канат можна відпустити.", "Що відбувається, коли ви хоч на мить відпускаєте канат?", "tug"]
  ];
  var left = [], fan = $("#fan"), drawn = $("#drawn");
  var next = function () {
    if (!left.length) left = deck.slice().sort(function () { return Math.random() - .5; });
    return left.pop();
  };
  all("#fan button").forEach(function (b) {
    b.addEventListener("click", function () {
      if (fan.querySelector(".gone")) return;
      var c = next();
      b.classList.add("gone");
      setTimeout(function () {
        b.classList.remove("gone");
        drawn.className = "drawn " + b.className;
        drawn.querySelector("img").src = c[4] + ".webp";
        drawn.querySelector("h3").textContent = c[1];
        drawn.querySelector(".story").textContent = c[2];
        drawn.querySelector(".ask").textContent = c[3];
        drawn.querySelector("a").href = "https://stanleyappdev.github.io/metafora/c/uk/" + c[0];
        fan.hidden = true;
        drawn.hidden = false;
        $("#again").focus({ preventScroll: true });
      }, 240);
    });
  });
  $("#again").addEventListener("click", function () {
    drawn.hidden = true;
    fan.hidden = false;
    fan.querySelector("button").focus({ preventScroll: true });
  });

  // The button at the bottom of a phone shows between the hero and the download section.
  if ("IntersectionObserver" in window) {
    var seen = new Map();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { seen.set(e.target, e.isIntersecting); });
      $("#sticky").classList.toggle("on", !Array.from(seen.values()).some(Boolean));
    });
    [$(".act"), $("#download")].forEach(function (e) { io.observe(e); });
  }
})();
