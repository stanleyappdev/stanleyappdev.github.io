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
    all("[data-price]").forEach(function (e) { e.textContent = on ? "38,99 $" : "59,99 $"; });
    all("[data-left]").forEach(function (e) { e.textContent = d ? "Ще " + plural(d, "день", "дні", "днів") : "Ще " + plural(h, "година", "години", "годин"); });
    if (!on) clearInterval(timer);
  };
  var timer = setInterval(sale, 60000);
  sale();

  // App clips load and play only while they are on screen; a tap pauses. With reduced motion they wait for a tap.
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clips = all("video[data-src]");
  var play = function (v) {
    if (!v.src) v.src = v.dataset.src;
    var p = v.play();
    if (p) p.catch(function () {});
  };
  clips.forEach(function (v) {
    v.muted = true;
    v.addEventListener("click", function () { if (v.paused) { v.dataset.held = ""; play(v); } else { v.dataset.held = "1"; v.pause(); } });
  });
  if (!calm && "IntersectionObserver" in window) {
    var watch = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (!e.isIntersecting) e.target.pause(); else if (!e.target.dataset.held) play(e.target); });
    }, { threshold: .35 });
    clips.forEach(function (v) { watch.observe(v); });
  }

  // Tag cloud: a tap shows how many cards a tag has and three of their names; the keys light up one kind of tags.
  var tags = $("#tags"), found = $("#found");
  tags.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    all("#tags .on").forEach(function (x) { x.classList.remove("on"); });
    b.classList.add("on");
    found.textContent = "";
    var n = document.createElement("b");
    n.textContent = b.textContent + ": " + b.dataset.n;
    found.append(n);
    found.classList.add("has");
    b.dataset.c.split("|").forEach(function (c) { var s = document.createElement("span"); s.textContent = c; found.append(s); });
  });
  // On a phone the cloud is short: sets of words take turns while it is on screen. A tap holds the set for a while.
  var sets = all("#tags .set"), turn = 0, hold = 0, inView = false;
  if (!calm && "IntersectionObserver" in window) {
    tags.classList.add("live");
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }, { threshold: .3 }).observe(tags);
    tags.addEventListener("click", function () { hold = Date.now() + 9000; });
    setInterval(function () {
      if (!inView || document.hidden || tags.dataset.only || Date.now() < hold || innerWidth > 620) return;
      sets[turn].classList.remove("show");
      turn = (turn + 1) % sets.length;
      sets[turn].classList.add("show");
    }, 4200);
  }
  all("[data-k]").forEach(function (k) {
    k.addEventListener("click", function () {
      var on = k.getAttribute("aria-pressed") !== "true";
      all("[data-k]").forEach(function (x) { x.setAttribute("aria-pressed", String(on && x === k)); });
      tags.dataset.only = on ? k.dataset.k : "";
    });
  });

  var rail = $("#rail");
  all("[data-go]").forEach(function (b) {
    b.addEventListener("click", function () { rail.scrollBy({ left: b.dataset.go * (rail.children[1].offsetLeft - rail.children[0].offsetLeft), behavior: calm ? "auto" : "smooth" }); });
  });

  // On a phone these two rows turn by themselves while they are on screen, with bars like in stories.
  // The bar's CSS animation is the clock; the first touch hands the row over to the reader for good.
  if (!calm && "IntersectionObserver" in window) [$(".know ol"), rail].forEach(function (row) {
    var items = Array.from(row.children), now = 0, bars = document.createElement("p"), wait;
    bars.className = "bars";
    bars.setAttribute("aria-hidden", "true");
    items.forEach(function () { bars.append(document.createElement("i")); });
    row.before(bars);
    var mark = function (n) {
      now = n;
      Array.from(bars.children).forEach(function (b, i) { b.className = i < n ? "done" : i === n ? "cur" : ""; });
    };
    var left = function (n) { return items[n].offsetLeft - items[0].offsetLeft; };
    mark(0);
    bars.addEventListener("animationend", function () {
      if (bars.classList.contains("held")) return;
      var n = (now + 1) % items.length;
      mark(n);
      row.scrollTo({ left: left(n), behavior: "smooth" });
    });
    ["pointerdown", "wheel", "keydown"].forEach(function (e) { row.addEventListener(e, function () { bars.classList.add("held"); }, { passive: true }); });
    row.addEventListener("scroll", function () {
      if (!bars.classList.contains("held")) return;
      clearTimeout(wait);
      wait = setTimeout(function () {
        var near = 0;
        items.forEach(function (x, i) { if (Math.abs(left(i) - row.scrollLeft) < Math.abs(left(near) - row.scrollLeft)) near = i; });
        if (row.scrollLeft + row.clientWidth >= row.scrollWidth - 2) near = items.length - 1;
        mark(near);
      }, 90);
    }, { passive: true });
    new IntersectionObserver(function (es) { bars.classList.toggle("run", es[0].isIntersecting); }, { threshold: .5 }).observe(row);
  });

  $("#more").addEventListener("click", function () {
    $("#grid").classList.add("open");
    this.parentNode.hidden = true;
  });

  // Free cards from the library: id, title, a piece of the text, one of its questions.
  var deck = [
    [16, "Доглядач маяка", "Доглядач щоночі чистить лампу й стежить, щоб світло не згасло. Кораблів, яким він допомагає, він майже ніколи не бачить.", "Хто може бути вашими «кораблями», яких ви не бачите?", "ships"],
    [14, "Рюкзак із камінням", "Людина роками несе рюкзак із камінням і вже не пам’ятає, коли поклала туди кожен камінь.", "Котрий камінь ви поклали самі, а котрий вам дали нести інші?", "shoes"],
    [5, "Пасажири в автобусі", "Ви ведете автобус свого життя. Страхи, сумніви й самокритичні думки вимагають: «Повертай ліворуч». Але взяти кермо вони не можуть.", "Куди ви хочете вести свій автобус?", "traders"],
    [30016, "Заздрість як ліхтарик", "У темній коморі ліхтарик раптом висвітив коробку з фарбами. Світло лише допомогло побачити те, повз що господар давно проходив.", "На що спрямований ваш ліхтарик?", "candle"],
    [30068, "Кордони як паркан із хвірткою", "Паркан показує, де починається ваш сад. Хвіртка дозволяє впускати гостей і зачиняти її, коли потрібен відпочинок.", "Де мій паркан нечіткий?", "garden"],
    [30050, "Покликання як річка", "Річка зустрічає каміння, розгалужується, приймає притоки. Якщо шукати її лише там, де вона була десять років тому, можна не помітити теперішнього русла.", "Куди хочу спрямувати сили зараз?", "oxbow"]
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

  // The button at the bottom of a phone hides while the hero button or the price is on screen.
  if ("IntersectionObserver" in window) {
    var seen = new Map();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { seen.set(e.target, e.isIntersecting); });
      $("#sticky").classList.toggle("on", !Array.from(seen.values()).some(Boolean));
    });
    [$(".act"), $("#cloud"), $("#price"), $(".final")].forEach(function (e) { io.observe(e); });
  }
})();
