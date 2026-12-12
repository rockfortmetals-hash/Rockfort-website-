(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function initStudio() {
    var stage = document.getElementById("stage");
    var canvas = document.getElementById("shaft");
    var photo = document.getElementById("stage-photo");
    if (!stage || !canvas) return;
    var gl = canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: false });
    if (!gl) return;

    var vsSrc = [
      "attribute vec3 aPos;",
      "attribute vec3 aNrm;",
      "attribute float aKind;",
      "attribute float aPolish;",
      "uniform mat4 uMvp;",
      "uniform mat4 uModel;",
      "varying vec3 vN;",
      "varying vec3 vP;",
      "varying float vKind;",
      "varying float vPolish;",
      "void main() {",
      "  vec4 world = uModel * vec4(aPos, 1.0);",
      "  vP = world.xyz;",
      "  vN = mat3(uModel) * aNrm;",
      "  vKind = aKind;",
      "  vPolish = aPolish;",
      "  gl_Position = uMvp * vec4(aPos, 1.0);",
      "}"
    ].join("\n");
    var fsSrc = [
      "precision mediump float;",
      "varying vec3 vN;",
      "varying vec3 vP;",
      "varying float vKind;",
      "varying float vPolish;",
      "void main() {",
      "  vec3 N = normalize(vN);",
      "  vec3 V = normalize(vec3(0.35, 0.85, 4.6) - vP);",
      "  vec3 L1 = normalize(vec3(3.2, 4.4, 2.8));",
      "  vec3 L2 = normalize(vec3(-3.4, 1.4, 2.2));",
      "  vec3 L3 = normalize(vec3(-0.4, 2.2, -3.0));",
      "  float d1 = max(dot(N, L1), 0.0);",
      "  float d2 = max(dot(N, L2), 0.0);",
      "  float d3 = max(dot(N, L3), 0.0);",
      "  vec3 steel = mix(vec3(0.70, 0.73, 0.76), vec3(0.46, 0.50, 0.54), clamp(vKind, 0.0, 1.0));",
      "  vec3 col = steel * (0.08 + d1 * 0.92 + d2 * 0.2 + d3 * 0.08);",
      "  vec3 H = normalize(L1 + V);",
      "  float spec = pow(max(dot(N, H), 0.0), mix(48.0, 140.0, vPolish));",
      "  float streak = pow(max(N.y, 0.0), 18.0);",
      "  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.4);",
      "  col += vec3(1.0, 0.99, 0.96) * spec * (0.55 + vPolish * 0.7);",
      "  col += vec3(0.9, 0.94, 0.98) * streak * 0.7;",
      "  col += vec3(0.25, 0.72, 0.66) * fres * 0.18;",
      "  gl_FragColor = vec4(col, 1.0);",
      "}"
    ].join("\n");

    function shader(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }
    var vs = shader(gl.VERTEX_SHADER, vsSrc);
    var fs = shader(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return;
    var program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    var mesh = { pos: [], nrm: [], kind: [], pol: [] };
    function push(p, n, kind, polish) {
      mesh.pos.push(p[0], p[1], p[2]);
      mesh.nrm.push(n[0], n[1], n[2]);
      mesh.kind.push(kind);
      mesh.pol.push(polish);
    }
    function addLathe(profile, slices, kind, polish, keyway) {
      var rings = [];
      for (var i = 0; i < profile.length; i++) {
        var prev = profile[Math.max(0, i - 1)];
        var next = profile[Math.min(profile.length - 1, i + 1)];
        var dx = next.x - prev.x || 1;
        var dr = next.r - prev.r;
        var len = Math.hypot(dx, dr) || 1;
        var nAxis = -dr / len;
        var nRad = dx / len;
        var ring = [];
        for (var j = 0; j <= slices; j++) {
          var a = (j / slices) * Math.PI * 2;
          var r = profile[i].r;
          var pol = polish;
          if (keyway && profile[i].x > keyway.x0 && profile[i].x < keyway.x1) {
            var da = Math.atan2(Math.sin(a - keyway.angle), Math.cos(a - keyway.angle));
            if (Math.abs(da) < keyway.half) {
              r -= keyway.depth * (1 - Math.abs(da) / keyway.half);
              pol = 0.08;
            }
          }
          var c = Math.cos(a);
          var s = Math.sin(a);
          ring.push({
            p: [profile[i].x, c * r, s * r],
            n: [nAxis, c * nRad, s * nRad],
            pol: pol
          });
        }
        rings.push(ring);
      }
      for (var r = 0; r < rings.length - 1; r++) {
        for (var s = 0; s < slices; s++) {
          var a = rings[r][s];
          var b = rings[r][s + 1];
          var c = rings[r + 1][s];
          var d = rings[r + 1][s + 1];
          push(a.p, a.n, kind, a.pol);
          push(c.p, c.n, kind, c.pol);
          push(b.p, b.n, kind, b.pol);
          push(b.p, b.n, kind, b.pol);
          push(c.p, c.n, kind, c.pol);
          push(d.p, d.n, kind, d.pol);
        }
      }
    }
    function addFin(x, angle) {
      var inner = 0.28;
      var outer = 0.7;
      var halfT = 0.01;
      var halfA = 0.055;
      var sweep = 0.42;
      var c0 = Math.cos(angle);
      var s0 = Math.sin(angle);
      var c1 = Math.cos(angle + sweep);
      var s1 = Math.sin(angle + sweep);
      function P(rad, side, ax, outerEnd) {
        var c = outerEnd ? c1 : c0;
        var s = outerEnd ? s1 : s0;
        var tc = outerEnd ? -s1 : -s0;
        var ts = outerEnd ? c1 : c0;
        return [x + ax, c * rad + tc * side, s * rad + ts * side];
      }
      var v = [
        P(inner, -halfT, -halfA, false), P(outer, -halfT, -halfA, true), P(outer, halfT, -halfA, true), P(inner, halfT, -halfA, false),
        P(inner, -halfT, halfA, false), P(outer, -halfT, halfA, true), P(outer, halfT, halfA, true), P(inner, halfT, halfA, false)
      ];
      function tri(i, j, k, n) {
        push(v[i], n, 1, 0.85);
        push(v[j], n, 1, 0.85);
        push(v[k], n, 1, 0.85);
      }
      var axial = [1, 0, 0];
      var back = [-1, 0, 0];
      var radial = [0, c1, s1];
      var inward = [0, -c0, -s0];
      var sideA = [0, -s0, c0];
      var sideB = [0, s0, -c0];
      tri(4, 5, 6, axial); tri(4, 6, 7, axial);
      tri(0, 2, 1, back); tri(0, 3, 2, back);
      tri(1, 2, 6, radial); tri(1, 6, 5, radial);
      tri(0, 4, 7, inward); tri(0, 7, 3, inward);
      tri(3, 7, 6, sideA); tri(3, 6, 2, sideA);
      tri(0, 1, 5, sideB); tri(0, 5, 4, sideB);
    }

    addLathe([
      { x: -1.28, r: 0.2 },
      { x: -1.16, r: 0.2 },
      { x: -1.14, r: 0.46 },
      { x: -1.08, r: 0.46 },
      { x: -1.06, r: 0.28 },
      { x: 0.18, r: 0.28 },
      { x: 0.2, r: 0.48 },
      { x: 0.26, r: 0.48 },
      { x: 0.28, r: 0.22 },
      { x: 0.92, r: 0.22 },
      { x: 0.96, r: 0.12 },
      { x: 1.22, r: 0.12 },
      { x: 1.26, r: 0.05 }
    ], 96, 0, 1, { x0: -0.7, x1: -0.15, angle: 0.9, half: 0.11, depth: 0.03 });
    addLathe([
      { x: 0.98, r: 0.12 },
      { x: 1.02, r: 0.4 },
      { x: 1.07, r: 0.4 },
      { x: 1.11, r: 0.12 }
    ], 64, 0, 0.8, null);
    for (var fin = 0; fin < 7; fin++) addFin(1.045, fin * Math.PI * 2 / 7);

    function buffer(data, size) {
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      return { buf: buf, size: size };
    }
    var buffers = {
      pos: buffer(mesh.pos, 3),
      nrm: buffer(mesh.nrm, 3),
      kind: buffer(mesh.kind, 1),
      pol: buffer(mesh.pol, 1)
    };
    var count = mesh.pos.length / 3;
    gl.useProgram(program);
    function bind(name, item) {
      var loc = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, item.buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, item.size, gl.FLOAT, false, 0, 0);
    }
    bind("aPos", buffers.pos);
    bind("aNrm", buffers.nrm);
    bind("aKind", buffers.kind);
    bind("aPolish", buffers.pol);
    var uMvp = gl.getUniformLocation(program, "uMvp");
    var uModel = gl.getUniformLocation(program, "uModel");
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);

    function mul(a, b) {
      var o = new Float32Array(16);
      for (var c = 0; c < 4; c++) {
        for (var r = 0; r < 4; r++) {
          o[c * 4 + r] =
            a[r] * b[c * 4] +
            a[4 + r] * b[c * 4 + 1] +
            a[8 + r] * b[c * 4 + 2] +
            a[12 + r] * b[c * 4 + 3];
        }
      }
      return o;
    }
    function perspective(fovy, aspect, near, far) {
      var f = 1 / Math.tan(fovy / 2);
      var nf = 1 / (near - far);
      return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0
      ]);
    }
    function lookAt(eye, center, up) {
      var zx = eye[0] - center[0];
      var zy = eye[1] - center[1];
      var zz = eye[2] - center[2];
      var zl = Math.hypot(zx, zy, zz) || 1;
      zx /= zl; zy /= zl; zz /= zl;
      var xx = up[1] * zz - up[2] * zy;
      var xy = up[2] * zx - up[0] * zz;
      var xz = up[0] * zy - up[1] * zx;
      var xl = Math.hypot(xx, xy, xz) || 1;
      xx /= xl; xy /= xl; xz /= xl;
      var yx = zy * xz - zz * xy;
      var yy = zz * xx - zx * xz;
      var yz = zx * xy - zy * xx;
      return new Float32Array([
        xx, xy, xz, 0,
        yx, yy, yz, 0,
        zx, zy, zz, 0,
        -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
        -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
        -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
        1
      ]);
    }
    function rotX(a) {
      var c = Math.cos(a);
      var s = Math.sin(a);
      return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
    }
    function rotY(a) {
      var c = Math.cos(a);
      var s = Math.sin(a);
      return new Float32Array([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1]);
    }
    function scaled(s) {
      return new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]);
    }

    var yaw = 0.15;
    var tilt = 0.18;
    var targetYaw = 0;
    var targetTilt = 0;
    var running = true;
    var queued = false;
    stage.addEventListener("pointermove", function (event) {
      var rect = stage.getBoundingClientRect();
      targetYaw = ((event.clientX - rect.left) / rect.width - 0.5) * 0.7;
      targetTilt = ((event.clientY - rect.top) / rect.height - 0.5) * -0.35;
    });
    stage.addEventListener("pointerleave", function () {
      targetYaw = 0;
      targetTilt = 0;
    });

    function fit() {
      var rect = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(1, Math.floor(rect.width * dpr));
      var h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function kick() {
      if (queued || !running) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        frame();
      });
    }
    function frame() {
      if (!running) return;
      fit();
      if (!reduce) yaw += 0.004;
      var scroll = 0;
      var hero = document.getElementById("hero");
      if (hero) {
        var top = hero.getBoundingClientRect().top;
        scroll = Math.max(0, Math.min(1, -top / window.innerHeight));
      }
      var spin = mul(rotX(tilt + targetTilt + scroll * 0.08), rotY(yaw + targetYaw + scroll * 0.25));
      var model = mul(spin, scaled(1.05));
      var aspect = canvas.width / Math.max(1, canvas.height);
      var proj = perspective(0.46, aspect, 0.1, 30);
      var view = lookAt([0.2, 0.55, 5.1], [0.05, 0, 0], [0, 1, 0]);
      var mvp = mul(proj, mul(view, model));
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(uModel, false, model);
      gl.uniformMatrix4fv(uMvp, false, mvp);
      gl.drawArrays(gl.TRIANGLES, 0, count);
      if (!stage.classList.contains("is-live")) {
        stage.classList.add("is-live");
        if (photo) photo.alt = "";
      }
      kick();
    }
    if (window.IntersectionObserver) {
      var observer = new IntersectionObserver(function (entries) {
        running = entries[0].isIntersecting;
        kick();
      });
      observer.observe(stage);
    }
    kick();
  }

  function initCompare() {
    var card = document.getElementById("compare");
    var before = document.getElementById("cmp-before");
    var after = document.getElementById("cmp-after");
    var handle = document.getElementById("cmp-handle");
    var caption = document.getElementById("cmp-caption");
    if (!card || !before || !after || !handle) return;
    var pairs = {
      shaft: {
        frame: "shaft",
        before: "/images/projects/shaft-journal-worn-before.webp",
        after: "/images/projects/shaft-journal-rebuilt-after.webp",
        beforeAlt: "Scored shaft bearing journal before rebuild.",
        afterAlt: "Rebuilt shaft bearing journal after metal spray and machining.",
        caption: "Scored shaft bearing journal, rebuilt and machined in the Klang workshop."
      },
      impeller: {
        frame: "part",
        before: "/images/projects/pump-impeller-corroded-before.webp",
        after: "/images/projects/pump-impeller-coated-after.webp",
        beforeAlt: "Corroded pump impeller before restoration.",
        afterAlt: "Pump impeller after metal spray restoration.",
        caption: "Corroded pump impeller, then restored with metal spray."
      },
      housing: {
        frame: "part",
        before: "/images/projects/pump-housing-weld-buildup-before.webp",
        after: "/images/projects/pump-housing-machined-after.webp",
        beforeAlt: "Pump housing interior with weld build-up before machining.",
        afterAlt: "Pump housing bore after machining.",
        caption: "Pump housing with weld build-up, then machined to a clean bore."
      }
    };
    var wipe = 0.54;
    var drag = false;
    function paint() {
      var shown = Math.max(0, Math.min(1, wipe));
      before.style.clipPath = "inset(0 " + ((1 - shown) * 100) + "% 0 0)";
      handle.style.left = (shown * 100) + "%";
      card.setAttribute("aria-valuenow", String(Math.round(shown * 100)));
    }
    function setWipe(value) {
      wipe = value;
      paint();
    }
    function fromEvent(event) {
      var rect = card.getBoundingClientRect();
      setWipe((event.clientX - rect.left) / rect.width);
    }
    card.addEventListener("pointerdown", function (event) {
      drag = true;
      card.setPointerCapture(event.pointerId);
      fromEvent(event);
    });
    card.addEventListener("pointermove", function (event) {
      if (!drag) return;
      fromEvent(event);
    });
    card.addEventListener("pointerup", function () { drag = false; });
    card.addEventListener("pointercancel", function () { drag = false; });
    card.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") setWipe(wipe - 0.06);
      if (event.key === "ArrowRight") setWipe(wipe + 0.06);
    });
    document.querySelectorAll("[data-view]").forEach(function (button) {
      button.addEventListener("click", function () {
        var view = button.getAttribute("data-view");
        if (view === "before") setWipe(1);
        else if (view === "after") setWipe(0);
        else setWipe(0.54);
        document.querySelectorAll("[data-view]").forEach(function (entry) {
          entry.setAttribute("aria-pressed", entry === button ? "true" : "false");
        });
      });
    });
    document.querySelectorAll("[role='tab']").forEach(function (tab) {
      tab.addEventListener("click", function () {
        var key = tab.id.replace("tab-", "");
        var pair = pairs[key];
        if (!pair) return;
        before.src = pair.before;
        after.src = pair.after;
        before.alt = pair.beforeAlt;
        after.alt = pair.afterAlt;
        caption.textContent = pair.caption;
        card.setAttribute("data-frame", pair.frame);
        document.querySelectorAll("[role='tab']").forEach(function (entry) {
          entry.setAttribute("aria-selected", entry === tab ? "true" : "false");
        });
        setWipe(0.54);
      });
    });
    paint();
  }

  function initSpotlight() {
    document.querySelectorAll(".bento-card").forEach(function (card) {
      card.addEventListener("pointermove", function (event) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", (event.clientX - rect.left) + "px");
        card.style.setProperty("--my", (event.clientY - rect.top) + "px");
      });
    });
  }

  initStudio();
  initCompare();
  initSpotlight();
})();
