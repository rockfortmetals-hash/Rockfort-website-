const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const loader = document.getElementById("rf-loader");
const story = document.getElementById("rf-story");
const stepTitle = document.getElementById("rf-step");
const stepDots = document.getElementById("rf-dots");
const hero = document.querySelector(".hero");
const draw = document.getElementById("rf-draw");

const SCENES = ["lathe", "motor", "gear", "balance", "weld", "fab", "site"];
const COPY = [
  [0, 1, "Step 1 — Lathe", "A rotor spins between centres."],
  [0.35, 1, "Step 1 — Lathe", "Thermal Arc Spray along the worn journal."],
  [0.68, 1, "Step 1 — Lathe", "Finishing pass. The cutting tool leaves a bright machined surface."],
  [0, 2, "Step 2 — Motor housing", "Thermal arc spray inside the Bearing housing bore."],
  [0.62, 2, "Step 2 — Motor housing", "Finishing. A boring bar machines the bore bright."],
  [0, 3, "Step 3 — Gearbox housing", "Thermal arc spray inside the gearbox bearing bore."],
  [0.62, 3, "Step 3 — Gearbox housing", "The bore is machined back to a shiny finish."],
  [0, 4, "Step 4 — Horizontal dynamic balancing", "Horizontal balancer: the display shows the imbalance."],
  [0.72, 4, "Step 4 — Horizontal dynamic balancing", "A correction weight is added and the display turns OK."],
  [0, 5, "Step 5 — Welding works", "An arc weld lays a bead along the joint."],
  [0, 6, "Step 6 — Fabrication", "A bracket, flange, base frame, guard and Oil pump bush, drawn in the shop."],
  [0, 7, "Step 7 — On-site pump & motor service", "Pump and motor work, at the plant."],
];

if (reduce || !draw || !hero) {
  document.documentElement.classList.add("reduced");
  if (loader) loader.classList.add("is-done");
} else {
  boot();
}

function boot() {
  const sceneNodes = SCENES.map(function (name) {
    return document.getElementById("scene-" + name);
  });
  const strokes = [];
  draw.querySelectorAll("[data-draw]").forEach(function (el) {
    let len = 0;
    try { len = el.getTotalLength(); } catch (error) { len = 0; }
    if (!len) return;
    el.style.strokeDasharray = String(len);
    el.style.strokeDashoffset = String(len);
    strokes.push({
      el: el,
      len: len,
      scene: el.closest("[data-scene]") ? el.closest("[data-scene]").getAttribute("data-scene") : "lathe",
      from: Number(el.getAttribute("data-from") || 0),
      to: Number(el.getAttribute("data-to") || 0.3),
    });
  });
  const spins = Array.prototype.slice.call(draw.querySelectorAll("[data-spin]"));
  spins.forEach(function (el) {
    let len = 40;
    try { len = el.getTotalLength() || 40; } catch (error) { len = 40; }
    el.style.strokeDasharray = "8 10";
    el.dataset.len = String(len);
  });
  const gun = document.getElementById("arc-gun");
  const coat = document.getElementById("journal-coat");
  const tool = document.getElementById("lathe-tool");
  const shine = document.getElementById("journal-shine");
  const plume = Array.prototype.slice.call(document.querySelectorAll("#spray-plume circle"));
  const motorGun = document.getElementById("motor-gun");
  const motorBar = document.getElementById("motor-bar");
  const gearGun = document.getElementById("gear-gun");
  const gearBar = document.getElementById("gear-bar");
  const vector = document.getElementById("imbalance-vector");
  const dot = document.getElementById("imbalance-dot");
  const ok = document.getElementById("balance-ok");
  const weight = document.getElementById("balance-weight");
  const torch = document.getElementById("weld-torch");
  const arc = document.getElementById("weld-arc");

  let heroTop = 0;
  let heroSpan = 1;
  let scrollY = window.scrollY || 0;
  let lockedWidth = window.innerWidth;
  let smoothT = 0;
  let last = performance.now();
  let running = true;
  let shown = -1;
  const samples = [];
  window.__rfFrameMs = samples;

  function measure() {
    const view = window.innerHeight || 700;
    const narrow = window.matchMedia("(max-width: 800px)").matches;
    hero.style.height = Math.round(view * (narrow ? 5.6 : 6)) + "px";
    heroTop = hero.offsetTop;
    heroSpan = Math.max(1, hero.offsetHeight - view);
    stageWidth();
  }
  function stageWidth() {
    const stage = document.querySelector(".stage");
    return stage ? stage.clientWidth : 0;
  }
  function clamp01(value) {
    return Math.min(1, Math.max(0, value));
  }
  function band(local, from, to) {
    return clamp01((local - from) / Math.max(0.0001, to - from));
  }

  measure();
  window.addEventListener("scroll", function () { scrollY = window.scrollY || 0; }, { passive: true });
  window.addEventListener("resize", onView);
  window.addEventListener("orientationchange", onView);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", onView);
  function onView() {
    if (Math.abs(window.innerWidth - lockedWidth) > 80) {
      lockedWidth = window.innerWidth;
      measure();
    }
  }

  document.documentElement.classList.add("scene-on");
  if (loader) loader.classList.add("is-done");

  function frame(now) {
    if (!running) return;
    const raw = (now - last) / 1000;
    const dt = Math.min(0.05, Math.max(0.001, raw));
    last = now;
    samples.push(Math.min(80, raw * 1000));
    if (samples.length > 90) samples.shift();
    const target = clamp01((scrollY - heroTop) / heroSpan);
    smoothT += (target - smoothT) * (1 - Math.exp(-16 * dt));
    window.__rfT = smoothT;
    render(smoothT);
    requestAnimationFrame(frame);
  }

  function render(t) {
    const scaled = Math.min(0.999, t) * SCENES.length;
    const index = Math.min(SCENES.length - 1, Math.floor(scaled));
    const local = scaled - index;
    if (index !== shown) {
      shown = index;
      for (let i = 0; i < sceneNodes.length; i += 1) {
        if (sceneNodes[i]) sceneNodes[i].classList.toggle("on", i === index);
      }
    }
    const name = SCENES[index];
    for (let i = 0; i < strokes.length; i += 1) {
      const item = strokes[i];
      if (item.scene !== name) continue;
      const p = band(local, item.from, item.to);
      item.el.style.strokeDashoffset = String(item.len * (1 - p));
    }
    for (let s = 0; s < spins.length; s += 1) {
      spins[s].style.strokeDashoffset = String(-local * 80);
    }
    applyScene(name, local);
    let stepNo = 1;
    let title = COPY[0][2];
    let line = COPY[0][3];
    for (let c = 0; c < COPY.length; c += 1) {
      if (COPY[c][1] === index + 1 && local >= COPY[c][0]) {
        stepNo = COPY[c][1];
        title = COPY[c][2];
        line = COPY[c][3];
      }
    }
    if (story && story.textContent !== line) story.textContent = line;
    if (stepTitle && stepTitle.textContent !== title) stepTitle.textContent = title;
    if (stepDots && stepDots.dataset.step !== String(stepNo)) {
      stepDots.dataset.step = String(stepNo);
      const items = stepDots.children;
      for (let i = 0; i < items.length; i += 1) items[i].classList.toggle("on", i < stepNo);
    }
  }

  function applyScene(name, local) {
    const spray = name === "lathe" ? band(local, 0.32, 0.62) : 0;
    const finish = name === "lathe" ? band(local, 0.68, 0.98) : 0;
    if (gun) {
      gun.style.opacity = spray > 0 && finish === 0 ? "1" : "0";
      gun.setAttribute("transform", "translate(" + (280 + spray * 200) + " 128)");
    }
    if (coat) {
      coat.style.opacity = spray > 0.02 || finish > 0 ? "1" : "0";
      coat.style.transform = "scaleX(" + Math.max(0.02, spray > 0 ? spray : 1) + ")";
      coat.style.fill = finish > 0.2 ? "#f4fbff" : "#ff7a3c";
    }
    plume.forEach(function (dot, i) {
      dot.style.opacity = spray > 0.05 && finish === 0 ? String(0.35 + (i % 3) * 0.2) : "0";
    });
    if (tool) {
      tool.style.opacity = finish > 0 ? "1" : "0";
      tool.setAttribute("transform", "translate(" + (290 + finish * 160) + " 176)");
    }
    if (shine) {
      shine.style.opacity = finish > 0.15 ? "0.9" : "0";
      shine.setAttribute("x", String(300 + finish * 64));
    }
    const houseSpray = (name === "motor" || name === "gear") ? band(local, 0.28, 0.58) : 0;
    const houseCut = (name === "motor" || name === "gear") ? band(local, 0.64, 0.98) : 0;
    placeGun(motorGun, 560 - houseSpray * 40, 210, houseSpray > 0 && houseCut === 0 && name === "motor");
    placeGun(gearGun, 560 - houseSpray * 30, 200, houseSpray > 0 && houseCut === 0 && name === "gear");
    placeBar(motorBar, 250 + houseCut * 90, 242, houseCut > 0 && name === "motor");
    placeBar(gearBar, 250 + houseCut * 80, 242, houseCut > 0 && name === "gear");
    const fixed = name === "balance" ? band(local, 0.7, 0.95) : 0;
    if (vector && dot) {
      const x = 775 + (1 - fixed) * 37;
      const y = 310 - (1 - fixed) * 24;
      vector.setAttribute("x2", String(x));
      vector.setAttribute("y2", String(y));
      dot.setAttribute("cx", String(x));
      dot.setAttribute("cy", String(y));
      vector.style.stroke = fixed > 0.85 ? "#3dff9a" : "#ff7a3c";
      dot.style.fill = fixed > 0.85 ? "#3dff9a" : "#ff7a3c";
    }
    if (ok) ok.style.opacity = fixed > 0.85 ? "1" : "0";
    if (weight) weight.style.opacity = name === "balance" && local > 0.55 ? "1" : "0";
    const weld = name === "weld" ? band(local, 0.32, 0.92) : 0;
    if (torch) {
      torch.setAttribute("transform", "translate(" + (340 + weld * 240) + " 250)");
      torch.style.opacity = name === "weld" ? "1" : "0";
    }
    if (arc) arc.style.opacity = name === "weld" && weld > 0 ? String(0.7 + Math.sin(local * 40) * 0.3) : "0";
  }

  function placeGun(node, x, y, show) {
    if (!node) return;
    node.setAttribute("transform", "translate(" + x + " " + y + ")");
    node.style.opacity = show ? "1" : "0";
  }
  function placeBar(node, x, y, show) {
    if (!node) return;
    node.setAttribute("transform", "translate(" + x + " " + y + ")");
    node.style.opacity = show ? "1" : "0";
  }

  document.addEventListener("visibilitychange", function () {
    setRunning(!document.hidden);
  });
  if ("IntersectionObserver" in window) {
    const watch = new IntersectionObserver(function (entries) {
      setRunning(entries[0] && entries[0].isIntersecting && !document.hidden);
    });
    watch.observe(hero);
  }
  function setRunning(next) {
    if (next && !running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    } else if (!next) running = false;
  }
  requestAnimationFrame(frame);
}

if (!reduce && "IntersectionObserver" in window) {
  document.documentElement.classList.add("motion");
  const reveal = new IntersectionObserver(function (entries) {
    for (let i = 0; i < entries.length; i += 1) {
      if (!entries[i].isIntersecting) continue;
      entries[i].target.classList.add("in");
      reveal.unobserve(entries[i].target);
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  const blocks = document.querySelectorAll(".reveal");
  for (let i = 0; i < blocks.length; i += 1) reveal.observe(blocks[i]);
}
