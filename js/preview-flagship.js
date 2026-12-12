(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pairs = {
    shaft: ["/images/projects/shaft-journal-worn-before.webp", "/images/projects/shaft-journal-rebuilt-after.webp"],
    impeller: ["/images/projects/pump-impeller-corroded-before.webp", "/images/projects/pump-impeller-coated-after.webp"],
    housing: ["/images/projects/pump-housing-weld-buildup-before.webp", "/images/projects/pump-housing-machined-after.webp"]
  };

  var hero = document.getElementById("hero");
  var sheen = document.getElementById("sheen");
  if (hero && sheen && !reduce) {
    hero.addEventListener("pointermove", function (event) {
      var rect = hero.getBoundingClientRect();
      sheen.style.setProperty("--sx", ((event.clientX - rect.left) / rect.width * 100) + "%");
      sheen.style.setProperty("--sy", ((event.clientY - rect.top) / rect.height * 100) + "%");
    });
  }

  var canvas = document.getElementById("spray-canvas");
  var stage = canvas && canvas.parentElement;
  var pill = document.getElementById("restore-pill");
  var badge = document.getElementById("restored-badge");
  var resetBtn = document.getElementById("spray-reset");
  var flipTools = document.getElementById("flip-tools");
  var ctx = canvas.getContext("2d");
  var beforeImg = new Image();
  var afterImg = new Image();
  var coat = document.createElement("canvas");
  var coatCtx = coat.getContext("2d");
  var mode = "torch";
  var flip = "before";
  var wipe = 0.55;
  var dragging = false;
  var cols = 36;
  var rows = 22;
  var grid = new Uint8Array(cols * rows);
  var partKey = "shaft";
  var sparks = [];
  var lastSpray = null;
  var ready = false;

  function loadPair(key) {
    partKey = key;
    ready = false;
    var urls = pairs[key];
    var left = 0;
    function done() {
      left += 1;
      if (left < 2) return;
      ready = true;
      resetSpray();
    }
    beforeImg = new Image();
    afterImg = new Image();
    beforeImg.onload = done;
    afterImg.onload = done;
    beforeImg.src = urls[0];
    afterImg.src = urls[1];
  }

  function fit() {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.floor(rect.width * dpr));
    var h = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      coat.width = w;
      coat.height = h;
      if (ready) resetSpray();
      return;
    }
    draw();
  }

  function coverImage(image, target, width, height) {
    var scale = Math.max(width / image.width, height / image.height);
    var dw = image.width * scale;
    var dh = image.height * scale;
    target.drawImage(image, (width - dw) / 2, (height - dh) / 2, dw, dh);
  }

  function paintCoatFull() {
    if (!ready) return;
    coatCtx.globalCompositeOperation = "source-over";
    coatCtx.clearRect(0, 0, coat.width, coat.height);
    coverImage(beforeImg, coatCtx, coat.width, coat.height);
  }

  function draw() {
    if (!ready) return;
    var w = canvas.width;
    var h = canvas.height;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);
    if (mode === "flip") {
      coverImage(flip === "after" ? afterImg : beforeImg, ctx, w, h);
      return;
    }
    coverImage(afterImg, ctx, w, h);
    if (mode === "wipe") {
      var cut = Math.round(w * wipe);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, cut, h);
      ctx.clip();
      coverImage(beforeImg, ctx, w, h);
      ctx.restore();
      ctx.fillStyle = "#2dd4bf";
      ctx.fillRect(cut - 1, 0, 2, h);
      return;
    }
    ctx.drawImage(coat, 0, 0);
    if (!reduce && lastSpray && lastSpray.life > 0) {
      var glow = ctx.createRadialGradient(lastSpray.x, lastSpray.y, 2, lastSpray.x, lastSpray.y, 54);
      glow.addColorStop(0, "rgba(255,248,230," + lastSpray.life + ")");
      glow.addColorStop(0.4, "rgba(245,158,11," + (lastSpray.life * 0.75) + ")");
      glow.addColorStop(1, "rgba(45,212,191,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lastSpray.x, lastSpray.y, 54, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!reduce) {
      sparks.forEach(function (spark) {
        ctx.globalAlpha = spark.life;
        ctx.fillStyle = spark.hot ? "#f59e0b" : "#2dd4bf";
        ctx.fillRect(spark.x, spark.y, spark.hot ? 3 : 2, spark.hot ? 8 : 3);
      });
      ctx.globalAlpha = 1;
    }
  }

  function localPoint(event) {
    var rect = canvas.getBoundingClientRect();
    var dpr = canvas.width / rect.width;
    return {
      x: (event.clientX - rect.left) * dpr,
      y: (event.clientY - rect.top) * dpr,
      nx: (event.clientX - rect.left) / rect.width
    };
  }

  function stamp(point) {
    if (mode === "wipe") {
      wipe = Math.max(0, Math.min(1, point.nx));
      draw();
      return;
    }
    if (mode !== "torch") return;
    var radius = Math.max(42, canvas.width * 0.12);
    coatCtx.globalCompositeOperation = "destination-out";
    coatCtx.beginPath();
    coatCtx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    coatCtx.fill();
    var gx0 = Math.floor(((point.x - radius) / canvas.width) * cols);
    var gx1 = Math.floor(((point.x + radius) / canvas.width) * cols);
    var gy0 = Math.floor(((point.y - radius) / canvas.height) * rows);
    var gy1 = Math.floor(((point.y + radius) / canvas.height) * rows);
    for (var y = gy0; y <= gy1; y += 1) {
      for (var x = gx0; x <= gx1; x += 1) {
        if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
        var cx = ((x + 0.5) / cols) * canvas.width;
        var cy = ((y + 0.5) / rows) * canvas.height;
        var dx = cx - point.x;
        var dy = cy - point.y;
        if (dx * dx + dy * dy <= radius * radius) grid[y * cols + x] = 1;
      }
    }
    if (!reduce) {
      lastSpray = { x: point.x, y: point.y, life: 1 };
      for (var i = 0; i < 12; i += 1) {
        sparks.push({
          x: point.x + (Math.random() - 0.5) * 16,
          y: point.y,
          vx: (Math.random() - 0.5) * 4.2,
          vy: -2.2 - Math.random() * 5,
          life: 1,
          hot: Math.random() > 0.4
        });
      }
    }
    updateProgress();
    draw();
  }

  function restoredRatio() {
    var hit = 0;
    for (var i = 0; i < grid.length; i += 1) if (grid[i]) hit += 1;
    return hit / grid.length;
  }

  function updateProgress() {
    var pct = Math.min(100, Math.round(restoredRatio() * 100));
    pill.textContent = pct + "% restored";
    var done = pct >= 85;
    badge.hidden = !done;
    resetBtn.hidden = !done;
    stage.classList.toggle("celebrate", done && !reduce);
  }

  function resetSpray() {
    grid = new Uint8Array(cols * rows);
    sparks = [];
    lastSpray = null;
    wipe = 0.55;
    paintCoatFull();
    badge.hidden = true;
    resetBtn.hidden = true;
    stage.classList.remove("celebrate");
    pill.textContent = "0% restored";
    draw();
  }

  function setMode(next) {
    mode = next;
    document.querySelectorAll("[data-mode]").forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-mode") === next ? "true" : "false");
    });
    flipTools.hidden = next !== "flip";
    canvas.style.cursor = next === "torch" ? "crosshair" : "ew-resize";
    draw();
  }

  canvas.addEventListener("pointerdown", function (event) {
    dragging = true;
    canvas.setPointerCapture(event.pointerId);
    if (event.cancelable) event.preventDefault();
    stamp(localPoint(event));
  }, { passive: false });
  canvas.addEventListener("pointermove", function (event) {
    if (!dragging) return;
    stamp(localPoint(event));
  });
  canvas.addEventListener("pointerup", function () { dragging = false; });
  canvas.addEventListener("pointercancel", function () { dragging = false; });
  document.querySelectorAll("[data-part]").forEach(function (button) {
    button.addEventListener("click", function () {
      document.querySelectorAll("[data-part]").forEach(function (entry) {
        entry.setAttribute("aria-selected", entry === button ? "true" : "false");
      });
      loadPair(button.getAttribute("data-part"));
    });
  });
  document.querySelectorAll("[data-mode]").forEach(function (button) {
    button.addEventListener("click", function () { setMode(button.getAttribute("data-mode")); });
  });
  document.querySelectorAll("[data-flip]").forEach(function (button) {
    button.addEventListener("click", function () {
      flip = button.getAttribute("data-flip");
      document.querySelectorAll("[data-flip]").forEach(function (entry) {
        entry.setAttribute("aria-pressed", entry === button ? "true" : "false");
      });
      draw();
    });
  });
  resetBtn.addEventListener("click", resetSpray);
  window.addEventListener("resize", fit);
  loadPair("shaft");
  if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);

  var field = document.getElementById("rotor-field");
  var rotor = document.getElementById("rotor");
  var weight = document.getElementById("weight");
  var heavy = document.getElementById("heavy");
  var vibeEl = document.getElementById("vibe");
  var scope = document.getElementById("scope");
  var scopeCtx = scope.getContext("2d");
  var balanced = document.getElementById("balanced-badge");
  var auto = document.getElementById("auto-balance");
  var heavyAngle = 210;
  var weightAngle = 118;
  var holding = false;
  var phase = 0;

  function place(el, angle, ratio) {
    var size = field.clientWidth || 300;
    var rad = angle * Math.PI / 180;
    var radius = size * ratio;
    el.style.left = (size / 2 + Math.cos(rad) * radius) + "px";
    el.style.top = (size / 2 + Math.sin(rad) * radius) + "px";
  }

  function gap(a, b) {
    var diff = Math.abs(a - b) % 360;
    return diff > 180 ? 360 - diff : diff;
  }

  function vibeValue() {
    return gap(weightAngle, heavyAngle + 180) / 18;
  }

  function angleFrom(event) {
    var rect = field.getBoundingClientRect();
    var dx = event.clientX - (rect.left + rect.width / 2);
    var dy = event.clientY - (rect.top + rect.height / 2);
    return Math.atan2(dy, dx) * 180 / Math.PI;
  }

  function layoutBalance() {
    place(heavy, heavyAngle, 0.34);
    place(weight, weightAngle, 0.46);
    var value = vibeValue();
    var locked = value < 0.25;
    vibeEl.textContent = locked ? "0.0" : value.toFixed(1);
    vibeEl.classList.toggle("good", locked);
    balanced.hidden = !locked;
    field.classList.toggle("locked", locked);
    if (!reduce) rotor.classList.toggle("spin", !locked);
    else rotor.classList.remove("spin");
  }

  weight.addEventListener("pointerdown", function (event) {
    holding = true;
    weight.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  window.addEventListener("pointermove", function (event) {
    if (!holding) return;
    weightAngle = angleFrom(event);
    layoutBalance();
  });
  window.addEventListener("pointerup", function () { holding = false; });
  auto.addEventListener("click", function () { weightAngle = heavyAngle + 180; layoutBalance(); });

  function frame() {
    if (!reduce) {
      if (lastSpray) {
        lastSpray.life -= 0.06;
        if (lastSpray.life <= 0) lastSpray = null;
      }
      sparks = sparks.filter(function (spark) {
        spark.x += spark.vx;
        spark.y += spark.vy;
        spark.vy += 0.08;
        spark.life -= 0.035;
        return spark.life > 0;
      });
      if (sparks.length || dragging) draw();
      phase += 0.18;
      var amp = vibeValue();
      if (amp >= 0.25) {
        field.style.transform = "translate(" + (Math.sin(phase) * amp * 1.4) + "px," + (Math.cos(phase * 1.3) * amp) + "px)";
      } else field.style.transform = "none";
    }
    var width = scope.clientWidth;
    var height = scope.clientHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (scope.width !== Math.floor(width * dpr)) {
      scope.width = Math.floor(width * dpr);
      scope.height = Math.floor(height * dpr);
    }
    scopeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scopeCtx.clearRect(0, 0, width, height);
    scopeCtx.beginPath();
    var vibe = vibeValue();
    var ampPx = Math.min(height * 0.42, vibe * 6);
    scopeCtx.strokeStyle = vibe < 0.25 ? "#2dd4bf" : vibe > 3.2 ? "#ef4444" : "#f59e0b";
    scopeCtx.shadowColor = scopeCtx.strokeStyle;
    scopeCtx.shadowBlur = vibe < 0.25 ? 8 : 0;
    scopeCtx.lineWidth = 2;
    for (var x = 0; x <= width; x += 3) {
      var y = height / 2 + Math.sin((x + phase * 40) * 0.08) * ampPx;
      if (vibe >= 0.25) y += Math.sin(x * 0.63 + phase * 3) * vibe * 1.6;
      if (x === 0) scopeCtx.moveTo(x, y);
      else scopeCtx.lineTo(x, y);
    }
    scopeCtx.stroke();
    requestAnimationFrame(frame);
  }

  layoutBalance();
  if (window.ResizeObserver) new ResizeObserver(layoutBalance).observe(field);
  requestAnimationFrame(frame);

  var inlineBtn = document.getElementById("preview-inline");
  var quoteFrame = document.getElementById("quote-frame");
  var quoteSlot = document.getElementById("quote-slot");
  if (inlineBtn) {
    inlineBtn.addEventListener("click", function () {
      if (!window.matchMedia("(min-width: 900px)").matches) return;
      if (!quoteSlot.querySelector("iframe")) {
        var iframe = document.createElement("iframe");
        iframe.title = "Rockfort photo repair quote";
        iframe.src = "https://sonak.rockfortmetals.workers.dev/quote";
        iframe.loading = "lazy";
        iframe.setAttribute("allow", "camera; clipboard-write");
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        quoteSlot.appendChild(iframe);
      }
      var open = quoteFrame.hidden;
      quoteFrame.hidden = !open;
      inlineBtn.setAttribute("aria-pressed", open ? "true" : "false");
    });
  }
})();
