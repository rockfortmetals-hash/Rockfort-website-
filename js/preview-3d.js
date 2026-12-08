const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const loader = document.getElementById("rf-loader");
const story = document.getElementById("rf-story");
const stepTitle = document.getElementById("rf-step");
const kicker = document.getElementById("rf-kicker");
const stepDots = document.getElementById("rf-dots");
const mega = document.getElementById("rf-mega");
const hero = document.querySelector(".hero");
const sticky = document.getElementById("rf-sticky");
const stage = document.getElementById("rf-stage");
const platesHost = document.getElementById("rf-plates");
const scan = document.getElementById("rf-scan");
const polar = document.getElementById("rf-polar");
const vector = document.getElementById("rf-vector");
const plotDot = document.getElementById("rf-dot");
const ok = document.getElementById("rf-ok");
const cursor = document.getElementById("rf-cursor");

const LINES = [
  "Engineering, powered by technology.",
  "Thermal Arc Spray",
  "Finishing",
  "Bearing housing",
  "Setting the standard.",
  "Horizontal balancer",
  "Welding works",
  "Oil pump bush",
  "On-site pump",
];

const STEPS = [
  {
    kind: "photo",
    src: "/images/preview/rotor-shafts.webp",
    hud: "",
    frames: [],
    dot: 1,
    kicker: "01  Lathe",
    title: "Thermal Arc Spray",
    story: "A rotor journal takes metal while it turns.",
    mega: "SPRAY",
  },
  {
    kind: "photo",
    src: "/images/preview/lathe-finish.webp",
    hud: "",
    frames: [],
    dot: 2,
    kicker: "02  Lathe",
    title: "Finishing",
    story: "The cutting pass leaves a bright machined surface.",
    mega: "FINISH",
  },
  {
    kind: "photo",
    src: "/images/preview/housing-lathe.webp",
    srcB: "/images/preview/gearbox-bore.webp",
    hud: "",
    frames: [],
    dot: 3,
    kicker: "03  Housings",
    title: "Bearing housing",
    story: "Motor and gearbox bores are sprayed, then bored true.",
    mega: "BORE",
  },
  {
    kind: "photo",
    src: "/images/preview/rotors-impellers.webp",
    hud: "",
    frames: [],
    dot: 4,
    kicker: "04  Horizontal balancer",
    title: "Setting the standard.",
    story: "A correction weight is added until the plot reads true.",
    mega: "BALANCE",
  },
  {
    kind: "hud",
    hud: "weld",
    frames: [],
    dot: 5,
    kicker: "05  Welding works",
    title: "Welding works",
    story: "A bead is laid along the joint.",
    mega: "WELD",
  },
  {
    kind: "hud",
    hud: "fab",
    frames: [],
    dot: 6,
    kicker: "06  Fabrication",
    title: "Made in the shop",
    story: "Brackets, flanges, guards and an Oil pump bush, made from a sample.",
    mega: "BUILD",
  },
  {
    kind: "hud",
    hud: "site",
    frames: [],
    dot: 7,
    kicker: "07  On site",
    title: "On-site pump & motor service",
    story: "The toolkit goes to the plant.",
    mega: "ON SITE",
  },
];

if (reduce || !hero || !stage || !platesHost) {
  document.documentElement.classList.add("reduced");
  if (loader) loader.classList.add("is-done");
} else {
  boot();
}

function boot() {
  const plates = STEPS.map(function (step, index) {
    const plate = document.createElement("div");
    plate.className = "plate";
    plate.dataset.kind = step.kind;
    const zoom = document.createElement("div");
    zoom.className = "zoom";
    if (step.src) zoom.style.backgroundImage = "url(\"" + step.src + "\")";
    plate.appendChild(zoom);
    if (step.srcB) {
      const zoomB = document.createElement("div");
      zoomB.className = "zoom zoom-b";
      zoomB.style.backgroundImage = "url(\"" + step.srcB + "\")";
      plate.appendChild(zoomB);
    }
    const canvas = document.createElement("canvas");
    canvas.className = "seq";
    canvas.width = 960;
    canvas.height = 540;
    plate.appendChild(canvas);
    platesHost.appendChild(plate);
    step.frameImages = [];
    return { plate: plate, zoom: zoom, zoomB: plate.querySelector(".zoom-b"), canvas: canvas, index: index };
  });

  const hud = {
    weld: document.getElementById("hud-weld"),
    fab: document.getElementById("hud-fab"),
    site: document.getElementById("hud-site"),
  };

  let heroTop = 0;
  let heroSpan = 1;
  let stageH = 320;
  let scrollY = window.scrollY || 0;
  let lockedWidth = window.innerWidth;
  let smoothT = 0;
  let last = performance.now();
  let running = true;
  let shown = -1;

  function clamp01(value) {
    return Math.min(1, Math.max(0, value));
  }
  function measure() {
    const view = window.innerHeight || 700;
    const narrow = window.matchMedia("(max-width: 800px)").matches;
    hero.style.height = Math.round(view * (narrow ? 6.4 : 7.2)) + "px";
    heroTop = hero.offsetTop;
    heroSpan = Math.max(1, hero.offsetHeight - view);
    stage.clientWidth;
    stageH = stage.clientHeight || stageH;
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

  const sources = [];
  STEPS.forEach(function (step) {
    if (step.src) sources.push(step.src);
    if (step.srcB) sources.push(step.srcB);
    (step.frames || []).forEach(function (frame) { sources.push(frame); });
  });
  let pending = sources.length;
  function ready() {
    document.documentElement.classList.add("scene-on");
    if (loader) loader.classList.add("is-done");
  }
  if (!pending) ready();
  sources.forEach(function (src) {
    const image = new Image();
    image.onload = image.onerror = function () {
      pending -= 1;
      if (pending <= 0) ready();
    };
    image.src = src;
  });

  function opacityFor(index, scaled) {
    const dist = Math.abs(scaled - (index + 0.5));
    return clamp01(1 - (dist - 0.28) / 0.34);
  }

  function render(t) {
    const scaled = Math.min(STEPS.length - 0.001, t * STEPS.length);
    const index = Math.min(STEPS.length - 1, Math.floor(scaled));
    const local = scaled - index;
    for (let i = 0; i < plates.length; i += 1) {
      const node = plates[i];
      const amount = opacityFor(i, scaled);
      node.plate.style.opacity = amount.toFixed(3);
      node.plate.style.visibility = amount > 0.02 ? "visible" : "hidden";
      const near = scaled - i;
      const scale = 1.1 - clamp01(near) * 0.08;
      node.zoom.style.transform = "scale(" + scale.toFixed(4) + ") translate3d(0," + ((0.5 - clamp01(near)) * 2.2).toFixed(2) + "%,0)";
      if (node.zoomB) node.zoomB.style.opacity = clamp01((near - 0.42) / 0.35).toFixed(3);
      drawSequence(STEPS[i], node, clamp01(near));
    }
    if (scan) {
      scan.style.transform = "translate3d(0," + ((0.12 + local * 0.7) * stageH).toFixed(1) + "px,0)";
      scan.style.opacity = STEPS[index].kind === "photo" ? "1" : "0.65";
    }
    if (mega) {
      mega.style.transform = "translate3d(" + ((-6 + t * 10) ).toFixed(2) + "%,0,0)";
      if (shown !== index) mega.textContent = index === 0 ? LINES[0] : STEPS[index].mega;
    }
    if (index !== shown) {
      shown = index;
      const spec = STEPS[index];
      sticky.classList.toggle("is-balance", spec.dot === 4);
      sticky.classList.toggle("is-hud", spec.kind === "hud");
      if (kicker) kicker.textContent = spec.kicker;
      if (stepTitle) stepTitle.textContent = spec.title;
      if (story) story.textContent = spec.story;
      if (stepDots) {
        const items = stepDots.children;
        for (let i = 0; i < items.length; i += 1) items[i].classList.toggle("on", i < spec.dot);
      }
      const names = ["weld", "fab", "site"];
      for (let i = 0; i < names.length; i += 1) {
        if (hud[names[i]]) hud[names[i]].style.display = spec.hud === names[i] ? "block" : "none";
      }
      if (polar) polar.style.visibility = spec.dot === 4 ? "visible" : "hidden";
    }
    if (STEPS[index].dot === 4 && vector && plotDot) {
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
      if (done && stepTitle && stepTitle.textContent !== "Dynamic balance: OK") {
        stepTitle.textContent = "Dynamic balance: OK";
      }
    }
    if (sticky) sticky.style.setProperty("--step", local.toFixed(3));
  }

  function drawSequence(step, node, local) {
    if (!step.frames || !step.frames.length) return;
    const frame = Math.min(step.frames.length - 1, Math.floor(local * step.frames.length));
    if (node.plate.dataset.frame === String(frame)) return;
    const image = step.frameImages[frame];
    if (!image || !image.complete) return;
    node.plate.dataset.frame = String(frame);
    const ctx = node.canvas.getContext("2d");
    ctx.drawImage(image, 0, 0, node.canvas.width, node.canvas.height);
  }

  function frame(now) {
    if (!running) return;
    const raw = (now - last) / 1000;
    const dt = Math.min(0.05, Math.max(0.001, raw));
    last = now;
    const target = clamp01((scrollY - heroTop) / heroSpan);
    smoothT += (target - smoothT) * (1 - Math.exp(-16 * dt));
    render(smoothT);
    requestAnimationFrame(frame);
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

  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches && cursor) {
    document.documentElement.classList.add("fine");
    cursor.hidden = false;
    window.addEventListener("pointermove", function (event) {
      cursor.style.transform = "translate3d(" + event.clientX + "px," + event.clientY + "px,0)";
    }, { passive: true });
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
