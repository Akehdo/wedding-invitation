(function () {
  "use strict";

  var cfg = window.WEDDING_CONFIG || {};

  /* ---------- Открытие страницы после интро ---------- */

  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  var observer = null;

  function startReveals() {
    document.body.classList.remove("locked");

    // элементы первого экрана — каскадом
    var first = reveals.filter(function (el) {
      return el.getBoundingClientRect().top < window.innerHeight * 0.92;
    });
    first.forEach(function (el, i) {
      el.style.setProperty("--d", (i * 0.14).toFixed(2) + "s");
      el.classList.add("is-in");
    });

    if (!("IntersectionObserver" in window)) {
      reveals.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

    reveals.forEach(function (el) {
      if (!el.classList.contains("is-in")) observer.observe(el);
    });
  }

  var started = false;
  function onRevealed() {
    if (started) return;
    started = true;
    startReveals();
  }
  document.addEventListener("intro:revealed", onRevealed);
  if (!document.getElementById("intro")) onRevealed();

  /* ---------- Обратный отсчёт ---------- */

  var target = new Date(cfg.eventStart || "2027-01-07T16:00:00+05:00").getTime();
  var cdEls = {
    d: document.querySelector('[data-cd="d"]'),
    h: document.querySelector('[data-cd="h"]'),
    m: document.querySelector('[data-cd="m"]'),
    s: document.querySelector('[data-cd="s"]'),
  };
  var cdLabels = {
    d: document.querySelector('[data-cd-label="d"]'),
    h: document.querySelector('[data-cd-label="h"]'),
    m: document.querySelector('[data-cd-label="m"]'),
    s: document.querySelector('[data-cd-label="s"]'),
  };
  var forms = {
    d: ["день", "дня", "дней"],
    h: ["час", "часа", "часов"],
    m: ["минута", "минуты", "минут"],
    s: ["секунда", "секунды", "секунд"],
  };

  function plural(n, f) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return f[0];
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return f[1];
    return f[2];
  }

  function tick() {
    var diff = Math.max(0, target - Date.now());
    var v = {
      d: Math.floor(diff / 86400000),
      h: Math.floor(diff / 3600000) % 24,
      m: Math.floor(diff / 60000) % 60,
      s: Math.floor(diff / 1000) % 60,
    };
    Object.keys(v).forEach(function (k) {
      if (!cdEls[k]) return;
      var txt = k === "d" ? String(v[k]) : String(v[k]).padStart(2, "0");
      if (cdEls[k].textContent !== txt) cdEls[k].textContent = txt;
      cdLabels[k].textContent = plural(v[k], forms[k]);
    });
    if (diff === 0) {
      var label = document.querySelector(".countdown__label");
      if (label) label.textContent = "Этот день настал!";
    }
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- Карта и календарь ---------- */

  var mapLink = document.getElementById("mapLink");
  if (mapLink) {
    mapLink.href = cfg.mapUrl ||
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent((cfg.placeName || "") + ", " + (cfg.address || ""));
  }

  function gcalDate(iso) {
    return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  }
  var calLink = document.getElementById("calLink");
  if (calLink && cfg.eventStart) {
    calLink.href = "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      "&text=" + encodeURIComponent(cfg.eventTitle || "Свадьба") +
      "&dates=" + gcalDate(cfg.eventStart) + "/" + gcalDate(cfg.eventEnd || cfg.eventStart) +
      "&location=" + encodeURIComponent((cfg.placeName || "") + ", " + (cfg.address || "")) +
      "&details=" + encodeURIComponent("Сбор гостей: 16:00. Начало банкета: 17:00.");
  }

  /* ---------- Анкета ---------- */

  var form = document.getElementById("rsvpForm");
  var errorEl = document.getElementById("rsvpError");
  var thanks = document.getElementById("rsvpThanks");
  var thanksTitle = document.getElementById("thanksTitle");
  var thanksText = document.getElementById("thanksText");
  var againBtn = document.getElementById("rsvpAgain");
  var lead = document.querySelector(".rsvp__lead");
  var STORAGE_KEY = "wedding-rsvp";

  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.hidden = false;
    form.classList.remove("shake");
    void form.offsetWidth;
    form.classList.add("shake");
  }

  function showThanks(data) {
    var firstName = data.name.split(/\s+/)[0];
    if (data.attendance === "yes") {
      thanksTitle.textContent = "Спасибо, " + firstName + "!";
      thanksText.textContent = "Мы очень рады, что Вы будете с нами. До встречи 7 января!";
    } else {
      thanksTitle.textContent = "Спасибо, " + firstName + "!";
      thanksText.textContent = "Жаль, что Вы не сможете прийти. Спасибо, что сообщили — мы будем вспоминать о Вас в этот день.";
    }
    form.hidden = true;
    lead.hidden = true;
    thanks.hidden = false;
  }

  function send(data) {
    if (!cfg.rsvpEndpoint) {
      console.info("[RSVP] rsvpEndpoint не задан в js/config.js — ответ сохранён только локально:", data);
      return Promise.resolve();
    }
    var body = new URLSearchParams();
    body.append("name", data.name);
    body.append("attendance", data.attendance);
    body.append("userAgent", navigator.userAgent.slice(0, 200));
    // Google Apps Script не отдаёт CORS-заголовки, поэтому no-cors:
    // ответ «непрозрачный», но запрос доходит и строка добавляется в таблицу.
    return fetch(cfg.rsvpEndpoint, { method: "POST", mode: "no-cors", body: body });
  }

  if (form) {
    // если гость уже отвечал с этого устройства — показываем благодарность
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && saved.name && saved.attendance) {
        form.elements.name.value = saved.name;
        var r = form.querySelector('input[name="attendance"][value="' + saved.attendance + '"]');
        if (r) r.checked = true;
        showThanks(saved);
      }
    } catch (e) { /* ignore */ }

    form.addEventListener("input", function () { errorEl.hidden = true; });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var choice = form.querySelector('input[name="attendance"]:checked');
      var name = form.elements.name.value.replace(/\s+/g, " ").trim();

      if (!choice) return showError("Пожалуйста, выберите один из вариантов ответа.");
      if (name.length < 3 || name.split(" ").length < 2) {
        form.elements.name.focus();
        return showError("Пожалуйста, укажите имя и фамилию.");
      }

      var data = { name: name, attendance: choice.value, at: new Date().toISOString() };
      var btn = form.querySelector("button[type=submit]");
      var label = btn.querySelector(".btn__label");
      btn.disabled = true;
      label.textContent = "Отправляем…";

      send(data)
        .then(function () {
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (err) { /* ignore */ }
          showThanks(data);
        })
        .catch(function () {
          showError("Не получилось отправить ответ. Проверьте интернет и попробуйте ещё раз.");
        })
        .then(function () {
          btn.disabled = false;
          label.textContent = "Отправить ответ";
        });
    });

    againBtn.addEventListener("click", function () {
      thanks.hidden = true;
      form.hidden = false;
      lead.hidden = false;
      form.elements.name.focus();
    });
  }
})();
