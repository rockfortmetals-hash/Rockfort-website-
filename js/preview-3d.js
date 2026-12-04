(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var narrow = window.matchMedia("(max-width: 700px)").matches;

  if (!reduce) {
    document.documentElement.classList.add("motion");
    var nodes = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      var revealer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          revealer.unobserve(entry.target);
        });
      }, { threshold: 0.2 });
      nodes.forEach(function (node) { revealer.observe(node); });
    } else {
      nodes.forEach(function (node) { node.classList.add("in"); });
    }
  } else {
    document.documentElement.classList.add("reduced");
    return;
  }

  var stages = Array.prototype.slice.call(document.querySelectorAll(".stage"));
  var particleCount = narrow ? 28 : 64;

  function particles() {
    var list = [];
    for (var i = 0; i < particleCount; i += 1) {
      list.push({ t: Math.random(), speed: 0.008 + Math.random() * 0.02, angle: Math.random() * 6.28 });
    }
    return list;
  }

  function mount(stage) {
    var canvas = stage.querySelector(".stage-canvas");
    if (!canvas || canvas.dataset.ready) return;
    var context = canvas.getContext("2d");
    if (!context) return;
    canvas.dataset.ready = "1";
    var scene = stage.getAttribute("data-scene");
    var sparks = particles();
    var width = 1;
    var height = 1;
    var dpr = 1;
    var spin = 0;
    var running = false;
    var pointerX = 0;
    var pointerY = 0;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, narrow ? 1.25 : 1.6);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function progress() {
      var rect = stage.getBoundingClientRect();
      var span = rect.height - window.innerHeight;
      if (span <= 1) return 0.4;
      return Math.min(1, Math.max(0, -rect.top / span));
    }

    function project(x, y, z, yaw, tilt) {
      var cy = Math.cos(yaw);
      var sy = Math.sin(yaw);
      var x1 = x * cy + z * sy;
      var z1 = -x * sy + z * cy;
      var cx = Math.cos(tilt);
      var sx = Math.sin(tilt);
      var y1 = y * cx - z1 * sx;
      var z2 = y * sx + z1 * cx;
      var scale = Math.min(width, height) * 0.46 / (3.4 + z2);
      return [width * 0.66 + x1 * scale, height * 0.46 + y1 * scale, scale];
    }

    function disk(point, radius, color) {
      context.beginPath();
      context.fillStyle = color;
      context.arc(point[0], point[1], Math.max(2, radius), 0, Math.PI * 2);
      context.fill();
    }

    function poly(points, fill, stroke) {
      context.beginPath();
      context.moveTo(points[0][0], points[0][1]);
      for (var i = 1; i < points.length; i += 1) context.lineTo(points[i][0], points[i][1]);
      context.closePath();
      context.fillStyle = fill;
      context.strokeStyle = stroke;
      context.lineWidth = 1.4;
      context.fill();
      context.stroke();
    }

    function drawIntro(yaw, tilt) {
      var glow = context.createRadialGradient(width * 0.66, height * 0.46, 10, width * 0.66, height * 0.46, width * 0.4);
      glow.addColorStop(0, "rgba(255, 122, 60, 0.35)");
      glow.addColorStop(1, "rgba(5, 7, 10, 0)");
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);
      for (var b = 0; b < 6; b += 1) {
        var a = yaw * 2 + b * Math.PI / 3;
        poly([
          project(Math.cos(a) * 0.2, 0.05, Math.sin(a) * 0.2, yaw, tilt),
          project(Math.cos(a + 0.2) * 1.15, 0.2, Math.sin(a + 0.2) * 1.15, yaw, tilt),
          project(Math.cos(a + 0.55) * 1.15, -0.05, Math.sin(a + 0.55) * 1.15, yaw, tilt),
          project(Math.cos(a + 0.35) * 0.25, -0.08, Math.sin(a + 0.35) * 0.25, yaw, tilt),
        ], b % 2 ? "rgba(214, 222, 230, 0.9)" : "rgba(92, 106, 120, 0.95)", "rgba(255, 196, 150, 0.4)");
      }
      disk(project(0, 0, 0, yaw, tilt), 16, "#e7eef3");
    }

    function drawSpray(amount, yaw, tilt) {
      for (var i = -8; i <= 8; i += 1) {
        var x = i * 0.2;
        var coated = x > -1.2 && x < -1.2 + amount * 2.4;
        var ring = project(x, 0, 0, 0.4, tilt * 0.3);
        context.beginPath();
        context.strokeStyle = coated ? "rgba(255, 150, 70, 0.95)" : "rgba(180, 190, 200, 0.45)";
        context.lineWidth = coated ? 7 : 3;
        context.ellipse(ring[0], ring[1], 18 + (coated ? 6 : 0), 8, 0, 0, Math.PI * 2);
        context.stroke();
      }
      sparks.forEach(function (spark) {
        spark.t += spark.speed;
        if (spark.t > 1) spark.t = 0;
        var hit = -1.1 + amount * 2.2;
        var spray = project(hit + (1 - spark.t) * 0.9, Math.sin(spark.angle + spark.t * 9) * 0.25, 0.2 + spark.t, 0.4, tilt * 0.3);
        disk(spray, 1.4 + (1 - spark.t) * 2.4, spark.t < 0.45 ? "rgba(255, 120, 50, 0.9)" : "rgba(45, 212, 191, 0.75)");
      });
    }

    function drawBalance(speed, yaw, tilt) {
      var bed = project(0, 0.9, 0, 0.2, 0.4);
      context.fillStyle = "rgba(40, 48, 58, 0.95)";
      context.fillRect(bed[0] - 160, bed[1], 320, 18);
      context.fillRect(bed[0] - 120, bed[1] - 70, 14, 70);
      context.fillRect(bed[0] + 106, bed[1] - 70, 14, 70);
      for (var b = 0; b < 7; b += 1) {
        var a = speed + b * (Math.PI * 2 / 7);
        poly([
          project(0, 0, 0, yaw, tilt),
          project(Math.cos(a) * 1.25, Math.sin(a) * 0.18, Math.sin(a) * 1.25, yaw, tilt),
          project(Math.cos(a + 0.45) * 1.05, Math.sin(a + 0.45) * 0.12, Math.sin(a + 0.45) * 1.05, yaw, tilt),
        ], "rgba(186, 198, 208, 0.88)", "rgba(45, 212, 191, 0.45)");
      }
      disk(project(0, 0, 0, yaw, tilt), 18, "#f2f6f8");
    }

    function drawLathe(pass, tilt) {
      for (var i = -7; i <= 7; i += 1) {
        var ring = project(i * 0.22, 0, 0, spin * 3, tilt * 0.2);
        context.beginPath();
        context.strokeStyle = "rgba(210, 218, 226, 0.7)";
        context.lineWidth = 4;
        context.ellipse(ring[0], ring[1], 22, 9, spin, 0, Math.PI * 2);
        context.stroke();
      }
      var toolX = -1.3 + pass * 2.5;
      var tool = project(toolX, 0.35, 0.15, 0, tilt * 0.2);
      context.fillStyle = "#ffb088";
      context.fillRect(tool[0], tool[1], 36, 10);
      sparks.forEach(function (spark) {
        spark.t += spark.speed * 1.4;
        if (spark.t > 1) spark.t = 0;
        var chip = project(toolX - spark.t * 0.15, 0.35 + spark.t * 0.8, Math.sin(spark.angle) * spark.t * 0.4, 0, tilt * 0.2);
        disk(chip, 1.6, "rgba(255, " + Math.round(180 - spark.t * 120) + ", 60, " + (1 - spark.t) + ")");
      });
    }

    function drawFabricate(amount, yaw, tilt) {
      var pieces = [
        { from: [-1.4, 0.6, 0], to: [-0.35, 0, 0], w: 0.7 },
        { from: [1.4, -0.7, 0.2], to: [0.35, 0, 0], w: 0.7 },
        { from: [0, 1.3, -0.4], to: [0, 0.05, 0], w: 0.45 },
        { from: [-0.2, -1.3, 0.5], to: [0, -0.05, 0], w: 0.9 },
      ];
      pieces.forEach(function (piece, index) {
        var x = piece.from[0] + (piece.to[0] - piece.from[0]) * amount;
        var y = piece.from[1] + (piece.to[1] - piece.from[1]) * amount;
        var z = piece.from[2] + (piece.to[2] - piece.from[2]) * amount;
        var spinYaw = yaw + amount * 0.8;
        var a = project(x - piece.w, y, z, spinYaw, tilt);
        var b = project(x + piece.w, y + 0.18, z + 0.2, spinYaw, tilt);
        var c = project(x + piece.w * 0.2, y - 0.22, z - 0.15, spinYaw, tilt);
        poly([a, b, c], index % 2 ? "rgba(220, 228, 234, 0.9)" : "rgba(255, 138, 72, 0.85)", "rgba(255,255,255,0.25)");
      });
      if (amount > 0.92) disk(project(0, 0, 0, yaw, tilt), 10, "#fff");
    }

    function frame() {
      if (!running) return;
      spin += 0.012;
      var amount = progress();
      var yaw = spin * 0.35 + pointerX * 0.5;
      var tilt = 0.25 + pointerY * 0.3;
      context.clearRect(0, 0, width, height);
      var wash = context.createLinearGradient(0, 0, 0, height);
      wash.addColorStop(0, "#070b10");
      wash.addColorStop(1, "#05070a");
      context.fillStyle = wash;
      context.fillRect(0, 0, width, height);
      if (scene === "intro") drawIntro(yaw, tilt);
      else if (scene === "spray") drawSpray(amount, yaw, tilt);
      else if (scene === "balance") drawBalance(spin * (3 + amount * 6), yaw * 0.2, 0.5);
      else if (scene === "lathe") drawLathe(amount, tilt);
      else drawFabricate(amount, yaw, tilt);
      requestAnimationFrame(frame);
    }

    function setRunning(next) {
      if (next && !running) {
        running = true;
        requestAnimationFrame(frame);
      } else if (!next) running = false;
    }

    resize();
    window.addEventListener("resize", resize);
    stage.addEventListener("pointermove", function (event) {
      var rect = canvas.getBoundingClientRect();
      pointerX = (event.clientX - rect.left) / rect.width - 0.5;
      pointerY = (event.clientY - rect.top) / rect.height - 0.5;
    });
    var watch = new IntersectionObserver(function (entries) {
      setRunning(entries[0] && entries[0].isIntersecting);
    }, { rootMargin: "120px" });
    watch.observe(stage);
    canvas.classList.add("is-live");
    document.documentElement.classList.add("scene-on");
  }

  function arm(stage) {
    if (narrow && "requestIdleCallback" in window) {
      window.requestIdleCallback(function () { mount(stage); }, { timeout: 1200 });
    } else mount(stage);
  }

  if ("IntersectionObserver" in window) {
    var loader = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        arm(entry.target);
        loader.unobserve(entry.target);
      });
    }, { rootMargin: "240px" });
    stages.forEach(function (stage) { loader.observe(stage); });
  } else {
    stages.forEach(arm);
  }
})();
