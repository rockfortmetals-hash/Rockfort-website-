(function () {
  var canvas = document.getElementById("rf-scene");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!reduce) {
    document.documentElement.classList.add("motion");
    var nodes = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.18 });
      nodes.forEach(function (node) { observer.observe(node); });
    } else {
      nodes.forEach(function (node) { node.classList.add("in"); });
    }
  }

  if (!canvas || reduce) {
    document.documentElement.classList.add("reduced");
    return;
  }

  function boot() {
    var context = canvas.getContext("2d");
    if (!context) {
      document.documentElement.classList.add("reduced");
      return;
    }
    var width = 0;
    var height = 0;
    var dpr = 1;
    var angle = 0;
    var pointerX = 0;
    var pointerY = 0;
    var running = true;
    var sparks = [];
    var i;
    for (i = 0; i < 70; i += 1) {
      sparks.push({ t: Math.random(), speed: 0.004 + Math.random() * 0.01, drift: Math.random() * 6.28 });
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, rect.width < 700 ? 1.25 : 1.75);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function project(x, y, z) {
      var tilt = pointerY * 0.35;
      var yaw = angle + pointerX * 0.4;
      var cy = Math.cos(yaw);
      var sy = Math.sin(yaw);
      var x1 = x * cy + z * sy;
      var z1 = -x * sy + z * cy;
      var cx = Math.cos(tilt);
      var sx = Math.sin(tilt);
      var y1 = y * cx - z1 * sx;
      var z2 = y * sx + z1 * cx;
      var depth = 3.2 + z2;
      var scale = Math.min(width, height) * 0.42 / depth;
      return [width * 0.62 + x1 * scale, height * 0.48 + y1 * scale, scale];
    }

    function blade(index, count) {
      var a0 = angle * 1.6 + (index / count) * Math.PI * 2;
      var points = [];
      var steps = [0.15, 0.55, 1, 0.55];
      var angles = [-0.18, -0.05, 0.22, 0.34];
      for (var s = 0; s < steps.length; s += 1) {
        var radius = steps[s];
        var twist = a0 + angles[s];
        points.push(project(Math.cos(twist) * radius, Math.sin(twist) * radius * 0.22, Math.sin(twist) * radius));
      }
      return points;
    }

    function frame() {
      if (!running) return;
      angle += 0.008;
      context.clearRect(0, 0, width, height);
      var glow = context.createRadialGradient(width * 0.62, height * 0.48, 20, width * 0.62, height * 0.48, width * 0.45);
      glow.addColorStop(0, "rgba(255, 122, 60, 0.28)");
      glow.addColorStop(0.45, "rgba(45, 212, 191, 0.08)");
      glow.addColorStop(1, "rgba(5, 7, 10, 0)");
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      context.strokeStyle = "rgba(154, 166, 178, 0.16)";
      context.lineWidth = 1;
      for (var g = 0; g < 8; g += 1) {
        context.beginPath();
        var near = project(-2.4 + g * 0.7, 1.15, -1.6);
        var far = project(-2.4 + g * 0.7, 1.15, 1.6);
        context.moveTo(near[0], near[1]);
        context.lineTo(far[0], far[1]);
        context.stroke();
      }

      var blades = 6;
      for (var b = 0; b < blades; b += 1) {
        var poly = blade(b, blades);
        context.beginPath();
        context.moveTo(poly[0][0], poly[0][1]);
        for (var p = 1; p < poly.length; p += 1) context.lineTo(poly[p][0], poly[p][1]);
        context.closePath();
        context.fillStyle = b % 2 ? "rgba(197, 206, 214, 0.78)" : "rgba(90, 104, 118, 0.9)";
        context.strokeStyle = "rgba(255, 214, 186, 0.45)";
        context.lineWidth = 1.5;
        context.fill();
        context.stroke();
      }

      var hub = project(0, 0, 0);
      context.beginPath();
      context.arc(hub[0], hub[1], Math.max(8, hub[2] * 0.18), 0, Math.PI * 2);
      context.fillStyle = "#d7dee5";
      context.fill();

      for (var ring = -6; ring <= 6; ring += 1) {
        var shaft = project(-1.7, 0, ring * 0.18);
        context.beginPath();
        context.ellipse(shaft[0], shaft[1], Math.max(6, shaft[2] * 0.16), Math.max(3, shaft[2] * 0.07), 0, 0, Math.PI * 2);
        context.strokeStyle = ring === 0 ? "rgba(255, 122, 60, 0.9)" : "rgba(210, 220, 228, 0.55)";
        context.stroke();
      }

      sparks.forEach(function (spark) {
        spark.t += spark.speed;
        if (spark.t > 1) spark.t = 0;
        var along = -0.2 + spark.t * 1.8;
        var spray = project(along, Math.sin(spark.drift + spark.t * 8) * 0.15, 0.55 + spark.t * 0.4);
        context.beginPath();
        context.fillStyle = spark.t < 0.5 ? "rgba(255, 140, 70, 0.85)" : "rgba(45, 212, 191, 0.7)";
        context.arc(spray[0], spray[1], 1.2 + spark.t * 2.2, 0, Math.PI * 2);
        context.fill();
      });

      requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", resize);
    canvas.addEventListener("pointermove", function (event) {
      var rect = canvas.getBoundingClientRect();
      pointerX = (event.clientX - rect.left) / rect.width - 0.5;
      pointerY = (event.clientY - rect.top) / rect.height - 0.5;
    });
    document.addEventListener("visibilitychange", function () {
      var hidden = document.hidden;
      if (hidden) running = false;
      else if (!running) {
        running = true;
        requestAnimationFrame(frame);
      }
    });
    var seen = new IntersectionObserver(function (entries) {
      var visible = entries[0] && entries[0].isIntersecting;
      if (!visible) running = false;
      else if (!running) {
        running = true;
        requestAnimationFrame(frame);
      }
    });
    seen.observe(canvas);
    document.documentElement.classList.add("scene-on");
    requestAnimationFrame(frame);
  }

  var narrow = window.matchMedia("(max-width: 700px)").matches;
  if (narrow && "requestIdleCallback" in window) window.requestIdleCallback(boot, { timeout: 1500 });
  else window.addEventListener("load", boot, { once: true });
})();
