/**
 * Интро: жемчужная нить в форме сердца.
 * По нажатию нить рвётся сверху, бусины рассыпаются, отскакивают от «пола»
 * и раскатываются, а под ними открывается приглашение.
 */
(function () {
  "use strict";

  var intro = document.getElementById("intro");
  if (!intro) return;

  var canvas = intro.querySelector(".intro__canvas");
  var ctx = canvas.getContext("2d");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var W = 0, H = 0, dpr = 1;
  var pearls = [];
  var sprites = {};
  var state = "idle"; // idle → falling → done
  var openedAt = 0;
  var startTime = performance.now();
  var lastFrame = 0;
  var rafId = 0;
  var autoTimer = 0;

  var GRAVITY = 2300;      // px/s²
  var RESTITUTION = 0.42;  // упругость отскока от пола
  var FADE_START = 2.5;    // с после нажатия — бусины начинают таять
  var FADE_LEN = 0.9;

  /* ---------- Спрайт жемчужины ---------- */

  function makeSprite(r) {
    var key = Math.round(r * 4);
    if (sprites[key]) return sprites[key];

    var pad = Math.ceil(r * 0.9);
    var size = Math.ceil((r * 2 + pad * 2) * dpr);
    var c = document.createElement("canvas");
    c.width = c.height = size;
    var g = c.getContext("2d");
    g.scale(dpr, dpr);
    var cx = r + pad, cy = r + pad;

    // мягкая тень
    var sh = g.createRadialGradient(cx + r * 0.15, cy + r * 0.55, 0, cx + r * 0.15, cy + r * 0.55, r * 1.25);
    sh.addColorStop(0, "rgba(80,35,40,0.28)");
    sh.addColorStop(1, "rgba(80,35,40,0)");
    g.fillStyle = sh;
    g.beginPath();
    g.ellipse(cx + r * 0.15, cy + r * 0.55, r * 1.25, r * 0.85, 0, 0, Math.PI * 2);
    g.fill();

    // тело
    var body = g.createRadialGradient(cx - r * 0.32, cy - r * 0.38, r * 0.05, cx, cy, r * 1.08);
    body.addColorStop(0, "#ffffff");
    body.addColorStop(0.22, "#fcf9f5");
    body.addColorStop(0.55, "#eee6dc");
    body.addColorStop(0.82, "#d8cbbf");
    body.addColorStop(1, "#bcaa9d");
    g.fillStyle = body;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();

    // перламутр (розово-голубой отлив)
    g.save();
    g.globalCompositeOperation = "source-atop";
    var iri = g.createRadialGradient(cx + r * 0.4, cy + r * 0.45, 0, cx + r * 0.4, cy + r * 0.45, r * 0.9);
    iri.addColorStop(0, "rgba(255,205,215,0.35)");
    iri.addColorStop(1, "rgba(255,205,215,0)");
    g.fillStyle = iri;
    g.fillRect(0, 0, size, size);
    var iri2 = g.createRadialGradient(cx - r * 0.5, cy + r * 0.2, 0, cx - r * 0.5, cy + r * 0.2, r * 0.7);
    iri2.addColorStop(0, "rgba(205,220,255,0.22)");
    iri2.addColorStop(1, "rgba(205,220,255,0)");
    g.fillStyle = iri2;
    g.fillRect(0, 0, size, size);
    g.restore();

    // отражённый свет снизу
    g.strokeStyle = "rgba(255,255,255,0.35)";
    g.lineWidth = Math.max(0.6, r * 0.08);
    g.beginPath();
    g.arc(cx, cy, r * 0.86, Math.PI * 0.2, Math.PI * 0.8);
    g.stroke();

    // блик
    var hl = g.createRadialGradient(cx - r * 0.36, cy - r * 0.42, 0, cx - r * 0.36, cy - r * 0.42, r * 0.34);
    hl.addColorStop(0, "rgba(255,255,255,0.95)");
    hl.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = hl;
    g.beginPath();
    g.arc(cx - r * 0.36, cy - r * 0.42, r * 0.34, 0, Math.PI * 2);
    g.fill();

    var s = { canvas: c, half: (r + pad) };
    sprites[key] = s;
    return s;
  }

  /* ---------- Раскладка сердца ---------- */

  function heartPoint(t) {
    var s = Math.sin(t);
    return {
      x: 16 * s * s * s,
      y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
    };
  }

  function layout() {
    var cardW = Math.min(W, H * 0.6667);
    var heartW = Math.min(cardW * 0.7, 380);
    var scale = heartW / 32;
    var cx = W / 2;
    var cy = H * 0.45;
    var baseR = Math.max(5, heartW / 34);

    // равномерная раскладка по длине дуги
    var samples = [], total = 0, prev = null;
    for (var i = 0; i <= 2000; i++) {
      var t = (i / 2000) * Math.PI * 2;
      var p = heartPoint(t);
      p.x = cx + p.x * scale;
      p.y = cy + p.y * scale - 1.5 * scale;
      if (prev) total += Math.hypot(p.x - prev.x, p.y - prev.y);
      p.len = total;
      samples.push(p);
      prev = p;
    }

    var n = Math.floor(total / (baseR * 2.04));
    var step = total / n;
    pearls = [];
    var j = 0;
    for (var k = 0; k < n; k++) {
      var target = k * step + step / 2;
      while (j < samples.length - 1 && samples[j].len < target) j++;
      var sp = samples[j];
      // лёгкий разброс размера — как у настоящего жемчуга
      var r = baseR * (0.92 + 0.12 * pseudoRandom(k));
      pearls.push({
        hx: sp.x, hy: sp.y,  // «домашняя» позиция на нити
        x: sp.x, y: sp.y,
        vx: 0, vy: 0,
        r: r,
        released: false,
        releaseAt: 0,
        resting: false,
        sprite: makeSprite(r),
      });
    }

    // позиции подписей
    intro.style.setProperty("--heart-cy", (cy / H) * 100 + "%");
    intro.style.setProperty("--mono-size", Math.round(heartW * 0.2) + "px");
    intro.style.setProperty("--hint-top", ((cy + 17 * scale + baseR * 4) / H) * 100 + "%");
  }

  function pseudoRandom(i) {
    var x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (state === "idle") {
      sprites = {};
      layout();
    }
  }

  /* ---------- Обрыв нити ---------- */

  function open() {
    if (state !== "idle") return;
    clearTimeout(autoTimer);
    state = "falling";
    openedAt = performance.now();
    intro.classList.add("is-open");

    if (reduceMotion) {
      finish();
      return;
    }

    var n = pearls.length;
    var cx = W / 2, cy = H * 0.45;
    for (var i = 0; i < n; i++) {
      var p = pearls[i];
      // нить рвётся в верхней ложбинке сердца (индексы 0 и n-1) и
      // соскальзывает по обеим сторонам к нижнему кончику
      var order = Math.min(i, n - 1 - i);
      p.releaseAt = order * 0.011 + Math.random() * 0.02;

      var dx = p.hx - cx, dy = p.hy - cy;
      var d = Math.hypot(dx, dy) || 1;
      var burst = 140 + Math.random() * 260;
      p.vx = (dx / d) * burst + (Math.random() - 0.5) * 220;
      p.vy = (dy / d) * burst * 0.6 - (180 + Math.random() * 380);
    }

    document.dispatchEvent(new CustomEvent("intro:open"));
    setTimeout(function () {
      document.dispatchEvent(new CustomEvent("intro:revealed"));
    }, 650);
  }

  function finish() {
    state = "done";
    cancelAnimationFrame(rafId);
    document.dispatchEvent(new CustomEvent("intro:open"));
    document.dispatchEvent(new CustomEvent("intro:revealed"));
    intro.style.transition = "opacity .6s ease";
    intro.style.opacity = "0";
    setTimeout(function () { intro.remove(); }, 700);
  }

  /* ---------- Физика ---------- */

  function step(dt, tOpen) {
    var floor = H;
    var i, p;

    for (i = 0; i < pearls.length; i++) {
      p = pearls[i];
      if (!p.released) {
        if (tOpen >= p.releaseAt) p.released = true;
        else continue;
      }
      p.vy += GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // пол
      if (p.y > floor - p.r) {
        p.y = floor - p.r;
        if (p.vy > 0) {
          p.vy = -p.vy * RESTITUTION;
          if (Math.abs(p.vy) < 60) p.vy = 0;
        }
        p.vx *= 0.985; // трение качения
      }
      // стены
      if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx) * 0.6; }
      if (p.x > W - p.r) { p.x = W - p.r; p.vx = -Math.abs(p.vx) * 0.6; }
    }

    // столкновения бусин друг с другом
    for (i = 0; i < pearls.length; i++) {
      var a = pearls[i];
      if (!a.released) continue;
      for (var j = i + 1; j < pearls.length; j++) {
        var b = pearls[j];
        if (!b.released) continue;
        var dx = b.x - a.x, dy = b.y - a.y;
        var min = a.r + b.r;
        var d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        var d = Math.sqrt(d2);
        var nx = dx / d, ny = dy / d;
        var overlap = (min - d) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        var rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          var imp = -(1 + 0.5) * rel / 2;
          a.vx -= imp * nx; a.vy -= imp * ny;
          b.vx += imp * nx; b.vy += imp * ny;
        }
      }
    }
  }

  /* ---------- Отрисовка ---------- */

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    var tIdle = (now - startTime) / 1000;
    var tOpen = state === "falling" ? (now - openedAt) / 1000 : 0;

    var alpha = 1;
    if (state === "idle") alpha = Math.min(1, tIdle / 0.9);
    if (state === "falling" && tOpen > FADE_START) alpha = Math.max(0, 1 - (tOpen - FADE_START) / FADE_LEN);
    ctx.globalAlpha = alpha;

    // покачивание сердца в ожидании
    var bob = state === "idle" ? Math.sin(tIdle * 1.6) * 3 : 0;

    // нить между ещё не сорвавшимися бусинами
    ctx.strokeStyle = "rgba(150,115,100,0.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    var drawing = false;
    for (var i = 0; i < pearls.length; i++) {
      var p = pearls[i];
      if (p.released) { drawing = false; continue; }
      if (!drawing) { ctx.moveTo(p.hx, p.hy + bob); drawing = true; }
      else ctx.lineTo(p.hx, p.hy + bob);
    }
    if (state === "idle" && pearls.length) ctx.lineTo(pearls[0].hx, pearls[0].hy + bob);
    ctx.stroke();

    // бегущий по нити блеск
    var glint = state === "idle" ? (tIdle * 0.35) % 1 : -1;

    // проявление бусин по очереди при загрузке
    for (var k = 0; k < pearls.length; k++) {
      var q = pearls[k];
      var x = q.released ? q.x : q.hx;
      var y = q.released ? q.y : q.hy + bob;
      var s = q.sprite;
      var local = 1;
      if (state === "idle") {
        var appear = (tIdle - (k / pearls.length) * 0.8) / 0.35;
        local = Math.max(0, Math.min(1, appear));
        if (local <= 0) continue;
      }
      ctx.globalAlpha = alpha * local;
      var sz = s.half * 2;
      ctx.drawImage(s.canvas, x - s.half, y - s.half, sz, sz);

      if (glint >= 0) {
        var gd = Math.abs(k / pearls.length - glint);
        gd = Math.min(gd, 1 - gd);
        if (gd < 0.04) {
          ctx.globalAlpha = alpha * local * (1 - gd / 0.04) * 0.9;
          var gr = ctx.createRadialGradient(x - q.r * 0.3, y - q.r * 0.35, 0, x - q.r * 0.3, y - q.r * 0.35, q.r * 0.9);
          gr.addColorStop(0, "rgba(255,255,255,1)");
          gr.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = gr;
          ctx.beginPath();
          ctx.arc(x - q.r * 0.3, y - q.r * 0.35, q.r * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    var dt = Math.min(0.033, (now - (lastFrame || now)) / 1000);
    lastFrame = now;

    if (state === "falling") {
      var tOpen = (now - openedAt) / 1000;
      // несколько подшагов — стабильнее столкновения
      var sub = 3;
      for (var i = 0; i < sub; i++) step(dt / sub, tOpen);
      if (tOpen > FADE_START + FADE_LEN + 0.1) {
        state = "done";
        intro.remove();
        return;
      }
    }
    draw(now);
    rafId = requestAnimationFrame(loop);
  }

  /* ---------- Запуск ---------- */

  resize();
  window.addEventListener("resize", resize);

  intro.addEventListener("click", open);
  try { intro.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  intro.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
  });

  // показать подписи, когда шрифты готовы (чтобы монограмма не «прыгала»)
  var ready = function () { intro.classList.add("is-ready"); };
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(ready);
    setTimeout(ready, 1500);
  } else ready();

  // если гость не нажал — открываем сами через 7 секунд
  autoTimer = setTimeout(open, 7000);

  rafId = requestAnimationFrame(loop);
})();
