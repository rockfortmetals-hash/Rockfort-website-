const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const loader = document.getElementById("rf-loader");
const story = document.getElementById("rf-story");
const stepTitle = document.getElementById("rf-step");
const kicker = document.getElementById("rf-kicker");
const stepDots = document.getElementById("rf-dots");
const cta = document.getElementById("rf-cta");
const hero = document.querySelector(".hero");
const sticky = document.getElementById("rf-sticky");
const stage = document.getElementById("rf-stage");
const platesHost = document.getElementById("rf-plates");
const scan = document.getElementById("rf-scan");
const shine = document.getElementById("rf-shine");
const ticksHost = document.getElementById("rf-ticks");
const polar = document.getElementById("rf-polar");
const vector = document.getElementById("rf-vector");
const plotDot = document.getElementById("rf-dot");
const ok = document.getElementById("rf-ok");

const PLATES = [
  { key: "worn", src: "/images/projects/shaft-journal-worn-before.webp" },
  { key: "finish", src: "/images/projects/shaft-journal-rebuilt-after.webp" },
  { key: "balance", src: "/images/projects/custom-impeller-fan-rotor.webp" },
  { key: "weld", src: "/images/projects/pump-housing-weld-buildup-before.webp" },
  { key: "fab", src: "/images/projects/stainless-strainer-basket.webp" },
];

const STAGES = [
  { mode: "title", plate: "", hud: "", dot: 0, kicker: "Rockfort", title: "Engineering, powered by technology.", story: "Not an ordinary workshop. A digital twin of the repair." },
  { mode: "scan", plate: "worn", hud: "", dot: 1, kicker: "Rotor on the lathe", title: "Wear detected", story: "The scan line marks the worn journal." },
  { mode: "spray", plate: "worn", hud: "", dot: 2, kicker: "Rotor on the lathe", title: "Thermal Arc Spray — building layer", story: "Twin-wire arc spray builds metal back onto the seat." },
  { mode: "finish", plate: "finish", hud: "", dot: 3, kicker: "Rotor on the lathe", title: "Machined to size", story: "Finishing brings the journal back to a bright fit." },
  { mode: "title", plate: "", hud: "", dot: 3, kicker: "The promise", title: "Restore. Not replace.", story: "The same part, back in service." },
  { mode: "hud", plate: "", hud: "motor", dot: 4, kicker: "Motor housing", title: "Bearing housing", story: "Spray inside the bore, then a boring bar." },
  { mode: "hud", plate: "", hud: "gear", dot: 5, kicker: "Gearbox housing", title: "Bearing bore", story: "The gearbox seat is sprayed, then machined true." },
  { mode: "title", plate: "", hud: "", dot: 5, kicker: "The standard", title: "Setting the standard.", story: "One shop. Spray, machine, balance, weld, fabricate." },
  { mode: "balance", plate: "balance", hud: "", dot: 6, kicker: "Horizontal balancer", title: "Imbalance on the plot", story: "A correction weight is added as the vector closes." },
  { mode: "photo", plate: "weld", hud: "", dot: 7, kicker: "Welding works", title: "Weld bead", story: "A bead is laid along the joint, then the face is machined." },
  { mode: "photo", plate: "fab", hud: "", dot: 8, kicker: "Fabrication", title: "Made in the shop", story: "A bracket, a guard, a flange, or an Oil pump bush, made from a sample." },
  { mode: "hud", plate: "", hud: "site", dot: 8, kicker: "On site", title: "On-site pump & motor service", story: "The toolkit goes to the plant." },
  { mode: "cta", plate: "", hud: "", dot: 8, kicker: "Front desk", title: "Ask our AI engineer for a quote", story: "Send a photo of the part. The desk answers." },
];

if (reduce || !hero || !stage || !platesHost) {
  document.documentElement.classList.add("reduced");
  if (loader) loader.classList.add("is-done");
} else {
  boot();
}

function boot() {
  const plateNodes = {};
  for (let i = 0; i < PLATES.length; i += 1) {
    const spec = PLATES[i];
    const plate = document.createElement("div");
    plate.className = "plate";
    const zoom = document.createElement("div");
    zoom.className = "zoom";
    zoom.style.backgroundImage = "url(\"" + spec.src + "\")";
    plate.appendChild(zoom);
    platesHost.appendChild(plate);
    plateNodes[spec.key] = { plate: plate, zoom: zoom };
  }
  const wear = document.createElement("div");
  wear.className = "wear";
  const spray = document.createElement("div");
  spray.className = "spray-fx";
  stage.appendChild(wear);
  stage.appendChild(spray);
  const bars = [];
  for (let i = 0; i < 16; i += 1) {
    const bar = document.createElement("i");
    ticksHost.appendChild(bar);
    bars.push(bar);
  }
  const wave = new Float32Array(48);
  for (let i = 0; i < wave.length; i += 1) wave[i] = 0.25 + Math.abs(Math.sin(i * 0.55)) * 0.75;
  const hudGroups = {
    motor: document.getElementById("hud-motor"),
    gear: document.getElementById("hud-gear"),
    site: document.getElementById("hud-site"),
  };

  let heroTop = 0;
  let heroSpan = 1;
  let scrollY = window.scrollY || 0;
  let lockedWidth = window.innerWidth;
  let smoothT = 0;
  let last = performance.now();
  let running = true;
  let shown = -1;
  let stageH = 300;
  const plateKeys = Object.keys(plateNodes);
  const samples = [];
  window.__rfFrameMs = samples;

  function measure() {
    const view = window.innerHeight || 700;
    const narrow = window.matchMedia("(max-width: 800px)").matches;
    hero.style.height = Math.round(view * (narrow ? 8.2 : 8.8)) + "px";
    heroTop = hero.offsetTop;
    heroSpan = Math.max(1, hero.offsetHeight - view);
    stage.clientWidth;
    stageH = stage.clientHeight || stageH;
  }
  function clamp01(value) {
    return Math.min(1, Math.max(0, value));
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

  const images = platesHost.querySelectorAll(".zoom");
  let pending = images.length;
  function ready() {
    document.documentElement.classList.add("scene-on");
    if (loader) loader.classList.add("is-done");
  }
  if (!pending) ready();
  for (let i = 0; i < images.length; i += 1) {
    const probe = new Image();
    probe.onload = probe.onerror = function () {
      pending -= 1;
      if (pending <= 0) ready();
    };
    const match = /url\("([^"]+)"\)/.exec(images[i].style.backgroundImage || "");
    probe.src = match ? match[1] : "";
  }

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
    render(smoothT, now);
    requestAnimationFrame(frame);
  }

  function render(t, now) {
    const scaled = Math.min(0.999, t) * STAGES.length;
    const index = Math.min(STAGES.length - 1, Math.floor(scaled));
    const local = scaled - index;
    const stageSpec = STAGES[index];
    if (index !== shown) {
      shown = index;
      applyStage(stageSpec);
    }
    for (let i = 0; i < plateKeys.length; i += 1) {
      const node = plateNodes[plateKeys[i]];
      const active = plateKeys[i] === stageSpec.plate;
      node.plate.style.opacity = active ? "1" : "0";
      if (active) node.zoom.style.transform = "scale(" + (1.12 - local * 0.08).toFixed(4) + ")";
    }
    if (scan) {
      const y = (0.12 + local * 0.7) * stageH;
      scan.style.transform = "translate3d(0," + y.toFixed(1) + "px,0)";
    }
    if (shine) {
      shine.style.opacity = stageSpec.mode === "finish" ? "0.85" : "0";
      shine.style.transform = "translate3d(" + ((local * 120) - 50).toFixed(1) + "%,0,0)";
    }
    const phase = Math.floor(now / 70);
    for (let i = 0; i < bars.length; i += 1) {
      bars[i].style.transform = "scaleY(" + wave[(i + phase) % wave.length].toFixed(3) + ")";
    }
    if (stageSpec.mode === "balance" && vector && plotDot) {
      const remain = 1 - local;
      const x = 60 + Math.cos(-0.7) * 34 * remain;
      const y = 60 + Math.sin(-0.7) * 34 * remain;
      vector.setAttribute("x2", x.toFixed(1));
      vector.setAttribute("y2", y.toFixed(1));
      plotDot.setAttribute("cx", x.toFixed(1));
      plotDot.setAttribute("cy", y.toFixed(1));
      const done = local > 0.82;
      vector.style.stroke = done ? "#3dffb0" : "#ff9a55";
      plotDot.style.fill = done ? "#3dffb0" : "#ff9a55";
      if (ok) ok.style.opacity = done ? "1" : "0";
      if (done && stepTitle && stepTitle.textContent !== "Dynamic balance: OK") stepTitle.textContent = "Dynamic balance: OK";
      if (done && story && story.textContent !== "The plot is centred. The rotor can go back.") story.textContent = "The plot is centred. The rotor can go back.";
    }
    if (stageSpec.mode === "finish" && local > 0.55 && stepTitle && stepTitle.textContent !== "Surface finish restored") {
      stepTitle.textContent = "Surface finish restored";
    }
  }

  function applyStage(spec) {
    sticky.classList.toggle("is-title", spec.mode === "title" || spec.mode === "cta");
    sticky.classList.toggle("is-cta", spec.mode === "cta");
    sticky.classList.toggle("is-scan", spec.mode === "scan");
    sticky.classList.toggle("is-spray", spec.mode === "spray");
    sticky.classList.toggle("is-finish", spec.mode === "finish");
    sticky.classList.toggle("is-hud", spec.mode === "hud");
    sticky.classList.toggle("is-photo", spec.mode === "photo" || spec.mode === "balance" || spec.mode === "scan" || spec.mode === "spray" || spec.mode === "finish");
    const keys = Object.keys(plateNodes);
    for (let i = 0; i < keys.length; i += 1) {
      plateNodes[keys[i]].plate.classList.toggle("on", keys[i] === spec.plate);
    }
    const groups = ["motor", "gear", "site"];
    for (let i = 0; i < groups.length; i += 1) {
      if (hudGroups[groups[i]]) hudGroups[groups[i]].style.display = spec.hud === groups[i] ? "block" : "none";
    }
    if (kicker) kicker.textContent = spec.kicker;
    if (stepTitle) stepTitle.textContent = spec.title;
    if (story) story.textContent = spec.story;
    if (cta) cta.hidden = spec.mode !== "cta";
    if (polar) polar.style.visibility = spec.mode === "balance" ? "visible" : "hidden";
    if (ticksHost) ticksHost.style.visibility = spec.mode === "title" || spec.mode === "cta" ? "hidden" : "visible";
    if (stepDots) {
      const items = stepDots.children;
      for (let i = 0; i < items.length; i += 1) items[i].classList.toggle("on", i < spec.dot);
    }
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
