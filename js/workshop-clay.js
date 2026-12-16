/* Clay study of the Rockfort workshop floor. Layout only. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

export function mountWorkshop(stage) {
  if (!stage || stage.dataset.workshopReady === "1") return;
  stage.dataset.workshopReady = "1";
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "default", preserveDrawingBuffer: true });
  } catch (e) {
    return;
  }
  if (!renderer.getContext()) return;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0xf3f0ea, 1);
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  stage.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf3f0ea, 210, 420);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.3, 700);
  build(scene);
  scene.updateMatrixWorld(true);
  const workshopBox = new THREE.Box3();
  scene.traverse((obj) => {
    if (!obj.isMesh || obj.visible === false) return;
    const piece = new THREE.Box3().setFromObject(obj);
    const size = piece.getSize(new THREE.Vector3());
    if (size.x > 80 || size.z > 160) return;
    workshopBox.union(piece);
  });
  workshopBox.expandByScalar(1.2);

  scene.add(new THREE.HemisphereLight(0xfffaf4, 0xcfc6ba, 0.95));
  const sun = new THREE.DirectionalLight(0xfff6ee, 2.15);
  sun.position.set(42, 96, 58);
  sun.target.position.set(-2, 0, -8);
  scene.add(sun.target);
  sun.castShadow = true;
  const map = 2048;
  sun.shadow.mapSize.set(map, map);
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 90, bottom: -90, near: 8, far: 260 });
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.045;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xe7eef6, 0.42);
  fill.position.set(-70, 36, -24);
  scene.add(fill);

  const target = new THREE.Vector3(-2, 0, -8);
  let az = 0.6;
  let pol = 0.9;
  let radius = 130;
  let dragged = false;
  let framed = false;
  let narrow = false;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const desktopPos = new THREE.Vector3(72, 62, 102);
  const desktopTgt = new THREE.Vector3(-2, 0, -10);
  const phoneDir = new THREE.Vector3(1, 0.7, 0.24).normalize();
  const phoneCenter = workshopBox.getCenter(new THREE.Vector3());
  const phoneCorners = [
    new THREE.Vector3(workshopBox.min.x, workshopBox.min.y, workshopBox.min.z),
    new THREE.Vector3(workshopBox.min.x, workshopBox.min.y, workshopBox.max.z),
    new THREE.Vector3(workshopBox.min.x, workshopBox.max.y, workshopBox.min.z),
    new THREE.Vector3(workshopBox.min.x, workshopBox.max.y, workshopBox.max.z),
    new THREE.Vector3(workshopBox.max.x, workshopBox.min.y, workshopBox.min.z),
    new THREE.Vector3(workshopBox.max.x, workshopBox.min.y, workshopBox.max.z),
    new THREE.Vector3(workshopBox.max.x, workshopBox.max.y, workshopBox.min.z),
    new THREE.Vector3(workshopBox.max.x, workshopBox.max.y, workshopBox.max.z)
  ];
  function place(pos, tgt) {
    target.copy(tgt);
    const d = pos.clone().sub(tgt);
    radius = d.length();
    pol = Math.acos(clamp(d.y / radius, -1, 1));
    az = Math.atan2(d.x, d.z);
  }
  function phoneExtent(distance) {
    cam.fov = 34;
    cam.aspect = stage.clientWidth / Math.max(1, stage.clientHeight);
    cam.position.copy(phoneCenter).addScaledVector(phoneDir, distance);
    cam.lookAt(phoneCenter);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const proj = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const clip = new THREE.Vector4();
    let maxAbs = 0;
    for (const corner of phoneCorners) {
      clip.set(corner.x, corner.y, corner.z, 1).applyMatrix4(proj);
      if (clip.w <= 0) return 99;
      maxAbs = Math.max(maxAbs, Math.abs(clip.x / clip.w), Math.abs(clip.y / clip.w));
    }
    return maxAbs;
  }
  function fitPhone() {
    let lo = 40;
    let hi = 900;
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      if (phoneExtent(mid) > 0.9) lo = mid;
      else hi = mid;
    }
    place(phoneCenter.clone().addScaledVector(phoneDir, hi), phoneCenter);
  }
  function applyCam() {
    cam.position.set(
      target.x + radius * Math.sin(pol) * Math.sin(az),
      target.y + radius * Math.cos(pol),
      target.z + radius * Math.sin(pol) * Math.cos(az)
    );
    cam.lookAt(target);
  }
  let rendered = 0;
  function render() {
    try {
      renderer.shadowMap.needsUpdate = rendered < 2;
      renderer.render(scene, cam);
    } catch (e) {
      return;
    }
    if (rendered < 2) rendered += 1;
    if (!stage.classList.contains("is-live")) {
      stage.classList.add("is-live");
      const still = stage.querySelector(".workshop-still");
      if (still) still.setAttribute("aria-hidden", "true");
      const hint = stage.querySelector(".workshop-hint");
      if (hint) hint.textContent = "Drag to look around";
    }
  }
  function layout() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    const next = w < 760;
    if (!dragged && next) fitPhone();
    else if (!dragged && (!framed || narrow)) place(desktopPos, desktopTgt);
    framed = true;
    narrow = next;
    cam.aspect = w / h;
    cam.fov = next ? 34 : 30;
    cam.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, next ? 3 : 1.5));
    renderer.setSize(w, h, false);
    applyCam();
    render();
  }

  const pointers = new Map();
  let active = null;
  let pinch = 0;
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size >= 2) {
      const pts = [...pointers.values()];
      pinch = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      active = null;
      return;
    }
    active = { id: e.pointerId, x: e.clientX, y: e.clientY, az, pol };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size >= 2 && pinch) {
      const pts = [...pointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      radius = clamp(radius * (pinch / d), 18, 980);
      pinch = d;
      dragged = true;
      applyCam();
      render();
      return;
    }
    if (!active || e.pointerId !== active.id) return;
    const mx = e.clientX - active.x;
    const my = e.clientY - active.y;
    az = active.az - mx * 0.0052;
    pol = clamp(active.pol - my * 0.0032, 0.18, 1.42);
    dragged = true;
    applyCam();
    render();
  });
  function endPointer(e) {
    pointers.delete(e.pointerId);
    pinch = 0;
    if (active && active.id === e.pointerId) active = null;
  }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    radius = clamp(radius * (e.deltaY > 0 ? 1.08 : 0.92), 22, 230);
    dragged = true;
    applyCam();
    render();
  }, { passive: false });
  stage.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 0.09 : 0.045;
    if (e.key === "ArrowLeft") az -= step;
    else if (e.key === "ArrowRight") az += step;
    else if (e.key === "ArrowUp") pol = clamp(pol - step * 0.7, 0.18, 1.42);
    else if (e.key === "ArrowDown") pol = clamp(pol + step * 0.7, 0.18, 1.42);
    else if (e.key === "+" || e.key === "=") radius = clamp(radius * 0.92, 22, 230);
    else if (e.key === "-" || e.key === "_") radius = clamp(radius * 1.08, 22, 230);
    else return;
    e.preventDefault();
    dragged = true;
    applyCam();
    render();
  });

  if ("ResizeObserver" in window) new ResizeObserver(() => layout()).observe(stage);
  else addEventListener("resize", layout);
  layout();
}

function clayHex(c) {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const t = 0.32 + Math.pow(lum, 0.7) * 0.64;
  const rv = Math.round(Math.min(255, t * 255 + 8));
  const gv = Math.round(Math.min(255, t * 255 + 2));
  const bv = Math.round(Math.max(0, t * 255 - 8));
  return (rv << 16) | (gv << 8) | bv;
}
function M(c, o = {}) {
  const transparent = o.t != null && o.t < 1;
  return new THREE.MeshStandardMaterial({
    color: clayHex(typeof c === "number" ? c : 0xded8d0),
    roughness: transparent ? 0.9 : 0.96,
    metalness: 0,
    transparent,
    opacity: transparent ? o.t : 1,
    depthWrite: !transparent
  });
}
function veil(hex, opacity) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 0.96,
    metalness: 0,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

function build(scene) {
  const spinners = [];
  function fm(c, o = {}) { return M(c, o); }
  function sfm(c, o = {}) { return M(c, o); }
  const MAT = { steel: M(0x9aa6b5), dark: M(0x2b3440), slate: M(0x475569), light: M(0xe2e8f0), white: M(0xf8fafc), teal: M(0x0f766e), wood: M(0xc89a62), wood2: M(0xa16207), amber: M(0xf59e0b), yellow: M(0xfacc15), shaft: M(0xcbd5e1), granite: M(0x1f2937), glassA: M(0xf59e0b, { t: .32 }), glassT: M(0x14b8a6, { t: .25 }), glass: M(0xbfdbfe, { t: .35 }), mg: M(0x7fb394), mgd: M(0x4d8a68), bal: M(0x3f9d6f), plinth: M(0xf1f5f9), orange: M(0xf97316), blue: M(0x2563eb), brown: M(0x7c4a21), red: M(0xdc2626), green: M(0x16a34a) };
  MAT.yellow = new THREE.MeshStandardMaterial({ color: 0xa39c92, roughness: 0.97, metalness: 0 });
  function box(w, h, d, mat, x = 0, y = 0, z = 0, p = null, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z); m.castShadow = shadow; m.receiveShadow = true; (p || scene).add(m); return m;
  }
  function cyl(r1, r2, h, mat, x, y, z, p, seg = 20) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (p || scene).add(m); return m;
  }
  function cylZ(r, len, mat, x, y, z, p, seg = 20) {
    const w = new THREE.Group(); w.position.set(x, y, z); w.rotation.x = Math.PI / 2; (p || scene).add(w);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat); m.castShadow = true; m.receiveShadow = true; w.add(m); return m;
  }
  function cylX(r, len, mat, x, y, z, p, seg = 16) {
    const w = new THREE.Group(); w.position.set(x, y, z); w.rotation.z = Math.PI / 2; (p || scene).add(w);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat); m.castShadow = true; m.receiveShadow = true; w.add(m); return m;
  }
  const FACES = { px: [Math.PI / 2, 1, 0], nx: [-Math.PI / 2, -1, 0], pz: [0, 0, 1], nz: [Math.PI, 0, -1] };
  function signTex(lines, w, h) {
    const c = document.createElement("canvas"); c.width = 1024; c.height = Math.max(64, Math.round(1024 * h / w));
    const x = c.getContext("2d"); let y = 0;
    lines.forEach(l => {
      const bh = c.height * l.f; x.fillStyle = "#e4dfd6"; x.fillRect(0, y, c.width, bh);
      let fs = bh * (l.s || .56); x.font = "600 " + fs + "px sans-serif";
      const mw = c.width * .88; const tw = x.measureText(l.t).width;
      if (tw > mw) { fs *= mw / tw; x.font = "600 " + fs + "px sans-serif"; }
      x.fillStyle = "#5c564e"; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText(l.t, c.width / 2, y + bh / 2); y += bh;
    });
    x.strokeStyle = "#d4cfc4"; x.lineWidth = 16; x.strokeRect(8, 8, c.width - 16, c.height - 16);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function sign(lines, w, h, x, y, z, faces, o = {}) {
    const tex = signTex(lines, w, h); const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    faces.forEach(f => {
      const [ry, dx, dz] = FACES[f];
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      p.rotation.y = ry; const th = (o.thick || .2) / 2 + .04; p.position.set(dx * th, 0, dz * th); g.add(p);
    });
    const sw = (faces[0] === "px" || faces[0] === "nx") ? [o.thick || .2, h, w] : [w, h, o.thick || .2];
    const b = new THREE.Mesh(new THREE.BoxGeometry(sw[0], sw[1], sw[2]), M(0x8d867c));
    b.castShadow = true; g.add(b); return g;
  }
  const tealSign = (t) => [{ t, f: 1, s: .5 }];

/* ---------- building shell ---------- */
const HW = 16, ZF = 46, ZB = -50, LEN = ZF - ZB, ZC = (ZF + ZB) / 2;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), new THREE.MeshStandardMaterial({ color: 0xe7e2da, roughness: 1, metalness: 0 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -.42; ground.receiveShadow = true; scene.add(ground);
box(HW * 2 + 1, .4, LEN + 2, M(0xe4e8ed), 0, -.4, ZC, null, false);
const slabTop = box(HW * 2, .02, LEN, M(0xf6f3ee), 0, 0, ZC, null, false);
const YL = (x, z, w, d) => box(w, .03, d, MAT.yellow, x, .02, z, null, false);
YL(-3.2, ZC, .4, LEN - 2); YL(3.2, ZC, .4, LEN - 2);
for (const zz of [-47.5]) { YL(0, zz, 6.8, .4); }
YL(0, 27.2, 6.8, .35);   /* walkway mouth into the hall */
/* walls: left + back full height, right + front low so the view stays open */
const wallM = M(0xf3f6f9, { r: .9, m: 0 }), trimM = M(0x134e4a, { r: .7, m: 0 });
box(.6, 11, LEN + 1, wallM, -HW - .3, 0, ZC); box(.2, 2.4, LEN + 1, trimM, -HW + .05, 0, ZC);
box(14.2, 11, .6, wallM, -9.5, 0, ZB - .3); box(14.2, 11, .6, wallM, 9.5, 0, ZB - .3); box(4.8, 3.2, .6, wallM, 0, 7.8, ZB - .3); box(13.6, 2.4, .2, trimM, -9.2, 0, ZB + .05); box(13.6, 2.4, .2, trimM, 9.2, 0, ZB + .05);
box(.5, 1.3, LEN + 1, M(0xe5e9ee, { r: .9, m: 0 }), HW + .25, 0, ZC); box(.55, .3, LEN + 1, trimM, HW + .25, 1.3, ZC);
box(HW * 2 + 1, 1.0, .5, M(0xe5e9ee, { r: .9, m: 0 }), 0, 0, ZF + .25);
/* entrance drainage grate + threshold */
box(HW * 2, .06, 1.6, MAT.dark, 0, 0, ZF - .6, null, false); for (let i = -15; i <= 15; i += 1) box(.12, .08, 1.5, MAT.steel, i, 0, ZF - .6, null, false);
/* columns, crane rails, crane (fade away when zoomed in) */
const colM = fm(0x3b4656, { m: .35, r: .5 }), railM = fm(0x2b3440, { m: .4, r: .5 }), yelM = fm(0xfacc15, { r: .5 }), darkF = fm(0x2b3440, { m: .35, r: .5 }), tealF = fm(0x0f766e, { r: .6 });
for (const z of [44, 20, -4, -28, -48]) for (const sx of [-1, 1]) box(.9, 12, .9, colM, sx * (HW - .2), 0, z);
for (const sx of [-1, 1]) { box(.7, .9, LEN - 2, railM, sx * (HW - .5), 12, ZC); box(1.7, .22, LEN - 2, railM, sx * (HW - .5), 12.9, ZC); }
const crane = new THREE.Group(); scene.add(crane);
box(HW * 2 - 1.5, 1.2, 1.6, yelM, 0, 13, 0, crane); box(HW * 2 - 1.5, .2, 2.2, yelM, 0, 14.2, 0, crane);
for (const sx of [-1, 1]) box(1.6, 1.2, 2.6, darkF, sx * (HW - .5), 12.9, 0, crane);
const trolley = new THREE.Group(); crane.add(trolley); box(2.2, 1, 2.4, darkF, 0, 11.9, 0, trolley);
const cable = cyl(.07, .07, 4, darkF, 0, 8, 0, trolley, 6), hook = cyl(.5, .3, .7, yelM, 0, 6, 0, trolley, 8);
/* entrance teal I-beam + SAFETY FIRST sign */
for (const sx of [-1, 1]) box(.9, 11.5, .9, tealF, sx * (HW - .6), 0, ZF - 1.6);
box(HW * 2 - 1, 1.1, .8, tealF, 0, 10.6, ZF - 1.6); box(HW * 2 - 1, .22, 2, tealF, 0, 11.7, ZF - 1.6); box(HW * 2 - 1, .22, 2, tealF, 0, 10.4, ZF - 1.6);
const safety = [{ t: "SAFETY + FIRST", f: .58, bg: "#15803d", fg: "#ffffff", s: .66 }, { t: "UTAMAKAN KESELAMATAN", f: .42, bg: "#ffffff", fg: "#15803d", s: .5 }];
sign(safety, 11, 3.4, 0, 8.4, ZF - 2.2, ["pz", "nz"], { fade: "beam", back: 0x15803d, border: "#15803d" });
/* back wall: teal emergency exit, crane beam + safety sign */
for (const sx of [-1, 1]) box(.4, 7.8, .8, MAT.teal, sx * 2.6, 0, ZB - .3); box(5.6, .5, .8, MAT.teal, 0, 7.4, ZB - .3); box(3.8, .12, .12, MAT.steel, 1.9, 7.3, ZB - .75); box(2.4, 7.0, .15, M(0x14b8a6, { r: .5 }), 4.2, 0, ZB - .78); box(.15, .1, 1.4, MAT.steel, 3.2, 3.2, ZB - .95);
sign([{ t: "EMERGENCY EXIT", f: 1, bg: "#16a34a", fg: "#ffffff", s: .42 }], 5.2, 1.1, 0, 8.4, ZB + .45, ["pz"], { thick: .12, back: 0x16a34a, border: "#ffffff" });
box(HW * 2 - 1, 1.2, 1.2, yelM, 0, 11.3, ZB + 1.2);
sign(safety, 9, 2.8, 0, 9.6, ZB + .5, ["pz"], { thick: .12, back: 0x15803d, border: "#15803d" });
/* ---------- machines ---------- */
function lathe(cx, cz, L, Wd, hs, cs, o = {}) {
 const g = new THREE.Group(); g.position.set(cx, 0, cz); if (o.rot) g.rotation.y = o.rot; scene.add(g);
 const hc = 1.1 * hs, bh = .45 * hs, hl = L * .22, cyy = hc + bh + 1.05 * hs, czz = cs * (L / 2 - hl - .15 * hs);
 box(Wd * .78, hc, L * .2, MAT.mgd, 0, 0, cs * (L / 2 - L * .1), g); box(Wd * .78, hc, L * .16, MAT.mgd, 0, 0, -cs * (L / 2 - L * .08), g);
 box(Wd * .9, bh, L, MAT.steel, 0, hc, 0, g);
 box(Wd * .92, 1.8 * hs, hl, MAT.mg, 0, hc + bh, cs * (L / 2 - hl / 2), g); box(Wd * .5, .8 * hs, hl * .7, MAT.mgd, 0, hc + bh + 1.8 * hs, cs * (L / 2 - hl / 2), g);
 const ch = cylZ(o.cr || .95 * hs, (o.cl || .55) * hs, o.chm || MAT.dark, 0, cyy, czz, g, 28);
 for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3, j = new THREE.Mesh(new THREE.BoxGeometry(.35 * hs, .3 * hs, .35 * hs), MAT.steel); j.position.set(Math.cos(a) * (o.cr || .95 * hs) * .72, -cs * ((o.cl || .55) * hs / 2 + .1), Math.sin(a) * (o.cr || .95 * hs) * .72); ch.add(j); }
 spinners.push({ m: ch, s: 1.4, ax: "y" });
 box(Wd * .42, 1.5 * hs, 1.1 * hs, MAT.mg, 0, hc + bh, -cs * (L / 2 - L * .1), g);
 box(Wd * .8, .7 * hs, 1.5 * hs, MAT.mg, 0, hc + bh, cs * (L * .08), g); box(Wd * .5, .5 * hs, 1.1 * hs, MAT.dark, 0, hc + bh + .7 * hs, cs * (L * .08), g);
 { const f = o.f || 1, tg = new THREE.TorusGeometry(.42 * hs, .07 * hs, 8, 22), hwz = cs * (L * .08);
  for (const [zz, yy] of [[hwz, hc + bh * .2], [-cs * (L / 2 - L * .1), hc + bh + .5 * hs], [cs * (L / 2 - hl / 2), hc + bh + .5 * hs]]) { const h = new THREE.Mesh(tg, MAT.steel); h.rotation.y = Math.PI / 2; h.position.set(f * Wd * .47, yy, zz); h.castShadow = true; g.add(h); const hb = new THREE.Mesh(new THREE.CylinderGeometry(.06 * hs, .06 * hs, .35 * hs, 8), MAT.dark); hb.rotation.z = Math.PI / 2; hb.position.set(f * (Wd * .47 + .15 * hs), yy + .3 * hs, zz); g.add(hb); }
  box(.5 * hs, .55 * hs, .5 * hs, MAT.dark, f * .75 * hs, hc + bh + 1.2 * hs, hwz, g); box(.75 * hs, .1 * hs, .14 * hs, MAT.yellow, f * .4 * hs, hc + bh + 1.45 * hs, hwz, g); }
 const wl = L * .52, wk = cylZ(.3 * hs, wl, MAT.shaft, 0, cyy, czz - cs * (.35 * hs + wl / 2), g, 14); spinners.push({ m: wk, s: 1.6, ax: "y" });
 if (o.spray) { box(.5, .5, 1.2, MAT.teal, -Wd * .15, hc + bh + .7 * hs, cs * (L * .08), g); const pn = box(.12, 2.6, 5, MAT.glassT, Wd * .46, hc + bh, -cs * L * .08, g); pn.castShadow = false; }
 return g;
}
function mill(cx, cz) {
 const g = new THREE.Group(); g.position.set(cx, 0, cz); scene.add(g);
 box(4.2, .5, 4.4, MAT.mgd, 0, 0, 0, g); box(1.3, 6.2, 1.5, MAT.mg, -1.3, .5, 0, g); box(2.6, 1.2, 3, MAT.mgd, .2, 1.4, 0, g); box(3.4, .35, 2, MAT.steel, .2, 2.6, 0, g);
 box(3.6, .9, 1.8, MAT.mg, -.2, 6.7, 0, g); box(1.6, 2.2, 1.6, MAT.mg, .5, 4.6, 0, g); cyl(.5, .5, 1.6, MAT.mgd, .5, 7.7, 0, g, 16);
 const sp = cyl(.22, .22, 1.5, MAT.shaft, .5, 3.7, 0, g, 12); spinners.push({ m: sp, s: 3, ax: "y" }); box(.9, 1.3, .8, MAT.slate, 1.9, 3.2, 1.5, g);
 return g;
}
/* Machining Area 1: milling + 2 x 1 m lathes (left wall) */
mill(-12.6, -6);
/* Machines 2 + 3 stand perpendicular to the left wall, side by side */
lathe(-12.3, -14.5, 6.2, 4.6, 1, -1, { f: -1, rot: Math.PI / 2 }); lathe(-12.3, -23, 6.2, 4.6, 1, -1, { f: -1, rot: Math.PI / 2 });
/* Machining Area 2: 3 m / 1000 mm swing heavy lathe (far left) */
lathe(-12.6, -37, 14, 5.4, 1.5, -1, { cr: 2.3, cl: .9, chm: M(0x1b2330, { m: .5, r: .4 }), f: 1 });
/* Machining Area 4: 4 lathes 2 - 2.5 m + tool racks (right wall) */
/* Machining Area 4: Machines 5 + 6 in one row along the right wall; Machines 7 + 8 doubled front-and-back near the back exit */
lathe(11.8, -9, 9, 4.6, 1.15, 1, { f: -1 }); lathe(11.8, -21, 9, 4.6, 1.15, 1, { f: -1 });
lathe(11.8, -38, 9, 4.6, 1.15, 1, { f: -1 }); lathe(6.8, -38, 9, 4.6, 1.15, 1, { f: -1 });
{ const gs = box(4.6, 2.8, .12, M(0xb8c2cc, { m: .7, r: .3 }), 6.8, 0, -32.9); for (const x of [4.6, 9]) box(.14, 2.9, .14, MAT.dark, x, 0, -32.9); cyl(.5, .5, 3.6, M(0x16a34a, { r: .35, m: .4 }), 3.9, 1.8, -34, null, 14); cyl(.28, .28, .4, MAT.steel, 3.9, 3.8, -34, null, 10); }
for (let z = -4; z > -48; z -= 7.4) { const rk = new THREE.Group(); rk.position.set(15.4, 0, z - 3.2); scene.add(rk);
 for (const dz of [-3.4, 3.4]) box(.15, 3, .15, MAT.blue, 0, 0, dz, rk);
 [.55, 1.35, 2.15].forEach((y, i) => { box(1.2, .12, 6.9, MAT.orange, 0, y, 0, rk); for (let k = 0; k < 4; k++) box(.9, .5, 1.3, (k + i) % 2 ? MAT.blue : MAT.slate, 0, y + .12, -2.5 + k * 1.7 + ((i * 3) % 3) * .15, rk); }); }
/* dark steel I-beams on the walls carrying the area signs */
const ibeam = fm(0x2b3440, { m: .45, r: .45 });
box(1, .9, 30, ibeam, -HW + .6, 9.2, -15.5); box(1, .9, 19, ibeam, -HW + .6, 9.2, -38.5); box(1, .9, 46, ibeam, HW - .6, 9.2, -25);
sign(tealSign("MACHINING AREA 1"), 8.6, 1.5, -HW + 1.5, 8, -10, ["px", "nx"], { thick: .25, fade: true });
sign(tealSign("MACHINING AREA 2"), 8.6, 1.5, -HW + 1.5, 8, -37, ["px", "nx"], { thick: .25, fade: true });
sign(tealSign("MACHINING AREA 4"), 8.6, 1.5, HW - 1.5, 8, -22, ["px", "nx"], { thick: .25, fade: true });
/* ---------- front bay left: Receiving Bay + dynamic balancing ---------- */
sign(tealSign("RECEIVING BAY"), 9, 1.7, -HW + .1, 7.2, 36, ["px"], { thick: .15 });
/* dynamic balancer: lengthwise along the left wall, drive headstock toward the entrance */
const balG = new THREE.Group(); balG.position.set(-12.5, 0, 36); balG.rotation.y = Math.PI / 2; scene.add(balG);
box(13, 1.1, 5.4, MAT.plinth, 0, 0, 0, balG);
const bm = box(10, .8, 1.6, MAT.bal, 0, 1.1, 0, balG); box(1.8, 2.2, 2.2, MAT.bal, -5.3, 1.1, 0, balG); box(1.2, 1.8, .15, M(0x0ea5e9, { e: 0x0ea5e9, ei: .4 }), -5.3, 1.7, 1.2, balG);
for (const x of [-2.6, 2.6]) { box(1.4, 2.6, 1.8, M(0xfacc15, { r: .4 }), x, 1.9, 0, balG); cylX(.35, 1.2, MAT.steel, x, 4.7, 0, balG, 12); }
const rot = new THREE.Group(); rot.position.set(0, 5.0, 0); balG.add(rot); const rs = cylX(.28, 8.4, MAT.shaft, 0, 0, 0, rot, 14); const disc = cylX(1.25, .9, MAT.steel, .6, 0, 0, rot, 24);
for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(.9, .5, .15), MAT.slate); const a = i * Math.PI / 3; f.position.set(.6, Math.sin(a) * 1.3, Math.cos(a) * 1.3); rot.add(f); }
spinners.push({ m: rot, s: 2.4, ax: "x" });
box(2, 1.5, 1.4, MAT.white, -6.5, 0, 42); box(1.5, .1, 1.1, MAT.dark, -6.5, 1.5, 42); const lp = box(1.4, .9, .08, M(0x38bdf8, { e: 0x38bdf8, ei: .5 }), -6.5, 1.6, 41.5); lp.rotation.x = -.35;
box(.12, 4.2, 2.8, MAT.teal, -HW + .1, 1.8, 43); box(.1, 3.6, 2.4, M(0x94a3b8, { r: .8, m: .2 }), -HW + .25, 2.1, 43); for (let i = 0; i < 4; i++) box(.2, .12, 1.2, MAT.dark, -HW + .38, 2.6 + i * .7, 43, null, false);

const WB = [];

const RW = HW - .05;
/* teal sliding entrance gate framing the front-right corner (along the right wall at the entrance) */
{ const gz = 43.3, gl = 4.6, gx = HW - .35;
 box(.12, 3.6, gl, M(0x0f766e, { r: .55, m: .2 }), gx, 0, gz);
 for (let k = 0; k < 9; k++) box(.06, 3.3, .06, M(0x115e59, { r: .5 }), gx - .09, .15, gz - gl / 2 + .3 + k * .58, null, false);
 for (const sz of [-1, 1]) box(.3, 4.1, .3, MAT.teal, gx, 0, gz + sz * (gl / 2 + .15));
 box(.3, .3, gl + .7, MAT.teal, gx, 4.0, gz); box(.2, .12, gl + .4, MAT.steel, gx - .12, 3.65, gz); }
/* compact hydraulic H-frame press: parallel to the right wall, facing the aisle */
{ const px = 15.05, pz = 41.6, Wm = 1.9, D = .95, H = 3.3;
 const tealP = M(0x0f766e, { r: .45, m: .25 }), yelR = M(0xfacc15, { r: .35, m: .2 });
 box(1.5, .25, Wm + .5, MAT.dark, px, 0, pz);
 for (const sz of [-1, 1]) { box(D, H, .3, MAT.dark, px, .25, pz + sz * Wm / 2); box(.12, H - .3, .34, M(0x1f2937, { m: .4 }), px - D / 2 - .04, .4, pz + sz * Wm / 2, null, false); }
 box(D + .1, .55, Wm + .6, tealP, px, H - .3, pz);
 box(D - .1, .3, Wm - .1, tealP, px, 1.45, pz); box(D - .2, .12, Wm - .3, MAT.steel, px, 1.33, pz);
 cyl(.3, .3, 1.05, yelR, px, H - .3 - .55, pz, null, 18); cyl(.13, .13, .8, MAT.shaft, px, 1.85, pz, null, 12);
 box(.5, .3, .55, MAT.dark, px, 1.75, pz); box(.55, .9, .7, M(0x334155), px + .05, .3, pz - Wm / 2 - .75);
 }
/* steel welding workbench + wall-mounted equipment/tool rack + low rotary turntable */
{ const bz = 37.0, bx = 15.05, bl = 3.6, bd = 1.5;
 box(bd, .16, bl, MAT.steel, bx, 1.75, bz); for (const sz of [-1, 1]) for (const sx of [-1, 1]) box(.12, 1.75, .12, MAT.slate, bx + sx * (bd / 2 - .1), 0, bz + sz * (bl / 2 - .15));
 box(bd - .3, .08, bl - .3, M(0x64748b), bx, .6, bz);
 box(1.1, .9, .9, M(0xdc2626, { r: .4 }), bx + .05, 0, bz + 1.1); box(.9, .15, .7, MAT.dark, bx + .05, .9, bz + 1.1);
 box(.12, 2.4, bl + .2, M(0x334155, { m: .3 }), RW - .12, 2.15, bz);
 for (const y of [2.75, 3.6]) box(.5, .07, bl, MAT.steel, RW - .4, y, bz);
 [[-.9, 2.82, 0x2563eb], [-.2, 2.82, 0xf8fafc], [.5, 2.82, 0xdc2626], [1.1, 2.82, 0x16a34a]].forEach(([dz, y, c]) => cyl(.14, .14, .55, M(c), RW - .4, y + .28, bz + dz, null, 10));
 [[-1.0, 0xca8a04], [0, 0x94a3b8], [.9, 0x1e293b]].forEach(([dz, c]) => box(.4, .45, .75, M(c), RW - .4, 3.67, bz + dz));
 for (const dz of [-.6, .4]) { const hk = box(.05, .7, .05, MAT.dark, RW - .2, 2.05, bz + dz, null, false); }
 const tt = new THREE.Group(); tt.position.set(13.3, 0, 37.0); scene.add(tt);
 cyl(.85, .95, .5, MAT.dark, 0, .25, 0, tt, 24); cyl(.9, .9, .1, MAT.steel, 0, .55, 0, tt, 28); box(.5, .25, .5, M(0x94a3b8, { m: .6 }), 0, .6, 0, tt);
 }
sign(tealSign("WELDING AREA"), 5.2, 1.1, RW - .18, 5.6, 37.0, ["nx"], { thick: .1 });
/* Hanuman Sami prayer altar on a teal shelf, inward of the bench */
{ const az = 32.9, sx0 = RW - .55;
 box(1.1, .14, 2.3, MAT.teal, sx0, 2.25, az); for (const dz of [-.9, .9]) box(.7, .5, .08, MAT.teal, sx0 + .15, 1.75, az + dz);
 const gold = M(0xd4a017, { r: .4, m: .45 }), goldL = M(0xf0c75e, { r: .35, m: .35 });
 box(.85, .12, 1.7, gold, sx0 - .05, 2.39, az);
 for (const dx of [-.36, .36]) for (const dz of [-.72, .72]) box(.1, 1.5, .1, gold, sx0 - .05 + dx, 2.51, az + dz);
 box(.06, 1.35, 1.5, M(0xfde68a, { e: 0xfbbf24, ei: .8, r: .6 }), sx0 + .34, 2.55, az);
 const fig = M(0xe8b923, { e: 0xd4a017, ei: .35, m: .4, r: .35 });
 cyl(.17, .22, .75, fig, sx0 - .08, 2.95, az, null, 14); const hd = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), fig); hd.position.set(sx0 - .08, 3.55, az); scene.add(hd);
 cyl(.02, .13, .35, goldL, sx0 - .08, 3.9, az, null, 10);
  box(.95, .14, 1.95, goldL, sx0 - .1, 4.01, az);
 const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, .95, 24, 1, false, 0, Math.PI), goldL); roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.scale.set(1, 1, .45); roof.position.set(sx0 - .1, 4.15, az); scene.add(roof);
 cyl(.05, .07, .35, goldL, sx0 - .1, 4.75, az, null, 10);
 for (const dz of [-.55, .55]) cyl(.06, .08, .18, M(0xfef3c7, { e: 0xfbbf24, ei: .9 }), sx0 - .35, 2.6, az + dz, null, 10);
 }
[[14.9, 34.9, 0x16a34a], [15.0, 30.6, 0xdc2626], [14.9, 29.8, 0x2563eb]].forEach(([x, z, c]) => { cyl(.42, .42, 3.0, M(c, { r: .35, m: .4 }), x, 0, z, null, 14); cyl(.22, .22, .35, MAT.steel, x, 3.0, z, null, 10); });
/* ---------- middle zone: office room, staging, ready / dispatch ---------- */
const offF = M(0xf8fafc, { r: .9, m: 0 });
const glassO = veil(0xd9d4cc, 0.22);
box(.3, 1.4, 9.4, offF, -5.85, 0, 7.5); box(.34, 1.4, 9.4, trimM, -5.85, 0, 7.5); { const gp = box(.1, 3.4, 9.4, glassO, -5.85, 1.4, 7.5); gp.castShadow = false; } box(.34, 1.4, 9.4, offF, -5.85, 4.8, 7.5); for (const z of [3, 5.3, 7.5, 9.7, 12]) box(.16, 3.4, .16, MAT.slate, -5.85, 1.4, z);
box(10.4, 6.2, .3, offF, -10.85, 0, 2.85); box(10.4, 1.4, .34, trimM, -10.85, 0, 2.85);
box(3.4, 1.4, .3, offF, -14.4, 0, 12.1); box(5, 1.4, .3, offF, -8.5, 0, 12.1); { const g1 = box(3.4, 3.4, .1, glassO, -14.4, 1.4, 12.1), g2 = box(5, 3.4, .1, glassO, -8.5, 1.4, 12.1); g1.castShadow = g2.castShadow = false; } for (const x of [-16, -12.75, -11, -8.5, -6]) box(.16, 3.4, .16, MAT.slate, x, 1.4, 12.1); box(1.7, 1.4, .34, trimM, -14.4 + .85, 0, 12.1); box(5, 1.4, .34, trimM, -8.5, 0, 12.1); box(1.6, 1.4, .34, trimM, -11.4, 0, 12.1);
box(2, 4.4, .2, MAT.brown, -12.6, 0, 12.1); box(.14, .5, .14, MAT.steel, -11.8, 2.2, 12.3); box(11, 1.2, .3, offF, -10.7, 4.8, 12.1);
box(10.2, .04, 8.8, M(0xe8ecf1, { r: .9, m: 0 }), -10.85, 0, 7.5, null, false);
box(2.8, .12, 1.3, MAT.wood, -13.4, 1.7, 8); for (const sx of [-1, 1]) box(.12, 1.7, 1.1, MAT.slate, -13.4 + sx * 1.25, 0, 8); box(1.1, .7, .08, M(0x0f172a, { e: 0x1e40af, ei: .35 }), -13.4, 1.9, 7.6); box(.12, .3, .12, MAT.dark, -13.4, 1.82, 7.65); cyl(.45, .45, .15, MAT.dark, -13.4, 1.1, 9.1, null, 14); cyl(.08, .08, 1, MAT.steel, -13.4, .5, 9.1, null, 8);
box(1.1, .7, .08, M(0x0f172a, { e: 0x1e40af, ei: .35 }), -10, 1.95, 4.5); cyl(.45, .45, .15, MAT.dark, -10, 1.1, 6.1, null, 14); cyl(.08, .08, 1, MAT.steel, -10, .5, 6.1, null, 8);
box(3, .15, 1.4, MAT.wood2, -10, 1.7, 5); box(.15, 1.7, 1.2, MAT.slate, -11.3, 0, 5); box(.15, 1.7, 1.2, MAT.slate, -8.7, 0, 5); box(1, 1.8, 1, MAT.slate, -14, 0, 4.2); box(1.2, 2.4, .7, MAT.light, -7.2, 0, 3.6);
sign(tealSign("OFFICE"), 3.4, 1, -9.5, 5, 12.4, ["pz"], { thick: .08 });

for (const z of [6, 11.5, 17]) { box(2.2, .15, 5, MAT.light, 14.6, 1.6, z); for (const sz of [-1, 1]) for (const sx of [-1, 1]) box(.15, 1.6, .15, MAT.slate, 14.6 + sx * .95, 0, z + sz * 2.3); const p = cylX(.34, 3, MAT.shaft, 14.6, 2.2, z, null, 12); }



/* ---------- thermal spray room (covered annex behind the back wall) ---------- */
function anxm() { return veil(0xc8c2b8, 0.42); }
function corrM() { return veil(0xe4dfd6, 0.3); }
const AL = 24.4, AZ0 = ZB - .6, AZC = AZ0 - AL / 2, AX = HW + .3;
box(HW * 2 + 1, .4, AL + .6, M(0xe4e8ed, { r: .92, m: 0 }), 0, -.4, AZC, null, false);
box(HW * 2, .02, AL, M(0xf6f3ee), 0, 0, AZC, null, false);
box(.5, 8.6, AL, corrM(AL / .5), -AX, 0, AZC); box(.5, 8.6, AL, corrM(AL / .5, true), AX, 0, AZC); box(HW * 2 + 1.1, 8.6, .5, corrM(66), 0, 0, AZ0 - AL - .25);
const roofM = anxm(0x475569, { r: .7, m: .3 }), ribM = anxm(0x1f2937, { r: .6, m: .4 });
box(HW * 2 + 1.4, .25, AL + .6, roofM, 0, 8.6, AZC, null, false);
for (let z = AZ0 - 2; z > AZ0 - AL; z -= 4) { box(HW * 2 + 1.4, .35, .3, ribM, 0, 8.3, z, null, false); }
for (const [lx, lz] of [[-7, -58], [7, -58], [-7, -67], [7, -67]]) box(5, .1, .4, M(0xffffff, { e: 0xfff4d6, ei: 1 }), lx, 8.15, lz, null, false);
const YA = (x, z, w, d) => box(w, .03, d, MAT.yellow, x, .02, z, null, false);
YA(-14.8, AZC, .3, AL - 2); YA(14.8, AZC, .3, AL - 2); YA(0, AZ0 - AL + 1.4, 29.6, .3); YA(-9, AZ0 - 1.4, 11.6, .3); YA(9, AZ0 - 1.4, 11.6, .3); YA(-3.2, AZ0 - 4, .4, 6); YA(3.2, AZ0 - 4, .4, 6);
sign([{ t: "THERMAL SPRAY ROOM", f: 1, bg: "#be123c", fg: "#ffffff", s: .5 }], 8.6, 1.3, 0, 6.6, AZ0 - AL + .6, ["pz"], { thick: .12, back: 0xbe123c, border: "#ffffff" });
/* 1. thermal spray lathe with rotor + portable A-frame gantry crane on casters */
lathe(5, -63, 9, 4.6, 1.15, 1, { f: -1 });
{ const rt = cylZ(1.0, 3.2, M(0x94a3b8, { m: .85, r: .28 }), 5, 3.0, -63.6, null, 28); spinners.push({ m: rt, s: 1.6, ax: "y" }); cylZ(1.25, .25, MAT.steel, 5, 3.0, -62.0, null, 28); cylZ(1.25, .25, MAT.steel, 5, 3.0, -65.2, null, 28);
 const gz = -63.6, gl = (sx, sz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.28, 6.7, .28), MAT.steel); m.position.set(5 + sx * 4.0, 3.65, gz + sz * 1.1); m.rotation.z = sx * .185; m.castShadow = true; scene.add(m); };
 for (const sx of [-1, 1]) for (const sz of [-1, 1]) { gl(sx, sz); cylX(.3, .24, MAT.dark, 5 + sx * 4.6, .3, gz + sz * 1.1, null, 10); }
 for (const sx of [-1, 1]) box(.3, .3, 2.6, MAT.slate, 5 + sx * 4.6, .45, gz);
 box(8.2, .5, .5, MAT.steel, 5, 6.35, gz); box(8.4, .14, 1.4, MAT.slate, 5, 6.85, gz);
 box(.9, .9, .9, M(0xfacc15, { r: .5 }), 5.7, 5.35, gz); cyl(.05, .05, 1.8, MAT.dark, 5.7, 4.4, gz, null, 6); cyl(.2, .1, .4, M(0xfacc15, { r: .5 }), 5.7, 3.4, gz, null, 8); }
/* 2. wire-arc feeder cart (twin wire spools) + copper payoff reel */
{ const g = new THREE.Group(); g.position.set(-4.2, 0, -58); scene.add(g); const cu = M(0xb87333, { m: .8, r: .35 });
 box(2.6, .18, 1.7, MAT.dark, 0, .6, 0, g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cylX(.3, .25, MAT.dark, sx * 1.1, .3, sz * .7, g, 10); box(.12, 2.8, .12, MAT.steel, sx * 1.1, .7, sz * .7, g); }
 box(2.4, .12, 1.5, MAT.steel, 0, 3.4, 0, g); box(.8, .9, .6, M(0x0f766e, { r: .5 }), -.7, .78, 0, g);
 for (const sx of [-1, 1]) { cylZ(.62, .45, cu, sx * .65, 2.2, 0, g, 20); cylZ(.78, .06, MAT.steel, sx * .65, 2.2, .26, g, 20); cylZ(.78, .06, MAT.steel, sx * .65, 2.2, -.26, g, 20); }
 const rg = new THREE.Group(); rg.position.set(-1.6, 0, -68); scene.add(rg); box(2.4, .15, 1.2, MAT.dark, 0, 0, 0, rg); for (const sx of [-1, 1]) box(.15, 2.6, .15, MAT.steel, sx * .85, .1, 0, rg);
 cylX(.95, .8, cu, 0, 2.3, 0, rg, 24); for (const sx of [-1, 1]) cylX(1.12, .08, MAT.steel, sx * .45, 2.3, 0, rg, 24); }
/* 3. exhaust fan baffle wall (3 fans) + wheeled rotary spray turntable */
box(.5, 5.8, 12, M(0x374151, { r: .5, m: .5 }), -11, 0, -63);
for (const z of [-66.2, -63, -59.8]) { cylX(1.3, .3, MAT.steel, -10.65, 3.3, z, null, 24); cylX(1.1, .34, M(0x111827), -10.6, 3.3, z, null, 24);
 const bg = new THREE.Group(); bg.position.set(-10.42, 3.3, z); scene.add(bg); for (const a of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.05, 2, .4), MAT.shaft); b.rotation.x = a + .5; bg.add(b); } spinners.push({ m: bg, s: 4, ax: "x" }); }
{ const tg = new THREE.Group(); tg.position.set(-8.2, 0, -58.5); scene.add(tg); box(2, .3, 2, MAT.dark, 0, .55, 0, tg); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylX(.26, .22, MAT.dark, sx * .8, .26, sz * .8, tg, 10);
 const tt = cyl(1.15, 1.15, .22, MAT.steel, 0, 1.1, 0, tg, 28); cyl(.5, .5, 1.3, M(0x94a3b8, { m: .8, r: .3 }), 0, 1.85, 0, tg, 18); spinners.push({ m: tt, s: 1.4, ax: "y" }); }
/* 4. red drum blower fan on a wheeled stand */
{ const bg = new THREE.Group(); bg.position.set(-8, 0, -70.5); scene.add(bg); const red = M(0xdc2626, { r: .4, m: .3 });
 box(2.8, .25, 1.7, MAT.dark, 0, .6, 0, bg); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylX(.3, .24, MAT.dark, sx * 1.15, .3, sz * .7, bg, 10);
 cylX(.95, 2.3, red, 0, 1.95, 0, bg, 28); cylX(.98, .12, MAT.dark, -1.2, 1.95, 0, bg, 28); box(1.1, 1.3, 1.3, red, 1.5, 1.3, 0, bg); box(.15, 1.4, .15, MAT.steel, -1.1, .85, .85, bg); box(.15, 1.4, .15, MAT.steel, -1.1, .85, -.85, bg); }
/* 5. orange heavy storage rack against the workshop-side wall, with boxes and buckets */
{ const rk = new THREE.Group(); rk.position.set(10.3, 0, AZ0 - .9); rk.rotation.y = Math.PI / 2; scene.add(rk);
 for (const dz of [-3.4, 0, 3.4]) for (const dx of [-.55, .55]) box(.15, 3.4, .15, MAT.blue, dx, 0, dz, rk);
 [.6, 1.6, 2.6].forEach((y, i) => { box(1.2, .12, 6.9, MAT.orange, 0, y, 0, rk); for (let k = 0; k < 4; k++) { if ((k + i) % 2) box(.9, .6, 1.2, (k + i) % 3 ? MAT.wood : MAT.slate, 0, y + .12, -2.6 + k * 1.75, rk); else cyl(.36, .36, .6, (k + i) % 3 ? M(0xf97316, { r: .5 }) : MAT.steel, 0, y + .42, -2.6 + k * 1.75, rk, 14); } }); }
/* 6. row of 200 L swarf drums along the corrugated side wall */
{ const cols = [0xdc2626, 0xfacc15, 0x2563eb, 0x94a3b8], dk = M(0x1f2937, { r: .9, m: .3 });
 for (let i = 0; i < 9; i++) { const z = AZ0 - 4.4 - i * 2.05, c = M(cols[i % 4], { r: .45, m: .35 }); cyl(.72, .72, 1.9, c, 14.6, .95, z, null, 20); cyl(.76, .76, .12, MAT.steel, 14.6, .12, z, null, 20); cyl(.76, .76, .12, MAT.steel, 14.6, 1.1, z, null, 20); cyl(.64, .64, .12, dk, 14.6, 1.92, z, null, 18);
  for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.DodecahedronGeometry(.28 + (k % 2) * .08), dk); l.position.set(14.6 + (k - 1) * .28, 2.1 + (k % 2) * .06, z + ((i + k) % 3 - 1) * .2); l.castShadow = true; scene.add(l); } } }


const SHELL = new THREE.Group(); scene.add(SHELL);
const EAVE = 14.8, RIDGE = 17.4, XW = HW + .6, ANG = Math.atan((RIDGE - EAVE) / XW), SL = Math.hypot(XW, RIDGE - EAVE) + .3;
const roofS = veil(0xf7f4ee, 0.05);
const wallS = veil(0xf3f0ea, 0.06);
const steelS = M(0x8d867c);
steelS.side = THREE.DoubleSide;
const sb = (w, h, d, m, x, y, z, rz = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.rotation.z = rz; SHELL.add(q); return q; };
for (const sx of [-1, 1]) sb(SL, .14, LEN + 1.2, roofS, sx * XW / 2, (EAVE + RIDGE) / 2, ZC, -sx * ANG * -1 * 1);
SHELL.children.forEach((q, i) => { q.rotation.z = (i === 0 ? 1 : -1) * ANG; });
sb(.3, .3, LEN + 1.2, steelS, 0, RIDGE + .05, ZC);
for (const z of [44, 20, -4, -28, -44]) {
 sb(XW * 2, .28, .28, steelS, 0, EAVE - .1, z);
 for (const sx of [-1, 1]) { sb(SL, .3, .2, steelS, sx * XW / 2, (EAVE + RIDGE) / 2 - .22, z, sx * -1 * -ANG * -1); }
 sb(.2, RIDGE - EAVE, .2, steelS, 0, (EAVE + RIDGE) / 2 - .1, z);
 for (const sx of [-1, 1]) { const dx = XW * .5, dy = (RIDGE - EAVE) * .55 + .1; sb(Math.hypot(dx, dy), .16, .16, steelS, sx * dx / 2, EAVE + dy / 2 - .15, z, -sx * Math.atan2(dy, dx)); }
}
sb(.25, EAVE - 1.6, LEN + 1.2, wallS, HW + .3, 1.6 + (EAVE - 1.6) / 2, ZC);
sb(.6, EAVE - 11, LEN + 1.2, wallS, -HW - .3, 11 + (EAVE - 11) / 2, ZC);
for (const y of [4.2, 6.8, 9.4, 12, 14.4]) { sb(.12, .2, LEN + 1, steelS, HW + .12, y, ZC); if (y > 11) sb(.12, .2, LEN + 1, steelS, -HW + .02, y, ZC); }
const gab = new THREE.Shape(); gab.moveTo(-XW, 11); gab.lineTo(XW, 11); gab.lineTo(XW, EAVE); gab.lineTo(0, RIDGE); gab.lineTo(-XW, EAVE); gab.closePath();
{ const q = new THREE.Mesh(new THREE.ShapeGeometry(gab), wallS); q.position.set(0, 0, ZB - .35); SHELL.add(q); }
const gab2 = new THREE.Shape(); gab2.moveTo(-XW, 9); gab2.lineTo(XW, 9); gab2.lineTo(XW, EAVE); gab2.lineTo(0, RIDGE); gab2.lineTo(-XW, EAVE); gab2.closePath();
{ const q = new THREE.Mesh(new THREE.ShapeGeometry(gab2), wallS); q.position.set(0, 0, ZF + .35); SHELL.add(q); }
sb(XW - 7, 9.4, .25, wallS, -(XW + 7) / 2, 1.0 + 4.7, ZF + .35); sb(XW - 7, 9.4, .25, wallS, (XW + 7) / 2, 1.0 + 4.7, ZF + .35);
SHELL.traverse(q => { if (!q.isMesh) return; q.castShadow = q.material === steelS; q.receiveShadow = false; });
SHELL.visible = true;
crane.visible = false;


  function stencil(lines, x, z, w, h, rot) {
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = Math.max(64, Math.round(1024 * h / w));
    const g = cv.getContext("2d"); const lh = cv.height / lines.length;
    g.fillStyle = "rgba(90,84,76,0.72)"; g.textAlign = "center"; g.textBaseline = "middle";
    lines.forEach((t, i) => {
      let fs = lh * .62; g.font = "600 " + fs + "px sans-serif";
      const tw = g.measureText(t).width * 1.04; const mw = cv.width * .92;
      if (tw > mw) { fs *= mw / tw; g.font = "600 " + fs + "px sans-serif"; }
      g.fillText(t, cv.width / 2, lh * i + lh / 2);
    });
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    m.rotation.x = -Math.PI / 2;
    const gp = new THREE.Group(); gp.position.set(x, .09, z); gp.rotation.y = rot; gp.add(m); scene.add(gp);
  }
  stencil(["RECEIVING BAY", "/ BALANCING"], -5.2, 29.6, 10, 2.8, 0);
  stencil(["WELDING AREA"], 9.3, 30.4, 9, 1.4, 0);
  stencil(["READY / DISPATCH"], -10.5, 15.6, 9.5, 1.3, 0);
  stencil(["QC / AFTER-REPAIR", "STAGING"], 9.6, 13.5, 8.4, 2.6, 0);
  stencil(["MACHINING AREA 1"], -7.4, -16, 13, 1.6, Math.PI / 2);
  stencil(["MACHINING AREA 2"], -7.6, -41, 13, 1.6, Math.PI / 2);
  stencil(["MACHINING AREA 4"], 6.6, -17, 13, 1.6, -Math.PI / 2);
  stencil(["THERMAL SPRAY ROOM"], -7.5, -53.6, 12, 1.5, 0);
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x9a938a, transparent: true, opacity: 0.55 });
  [{ x: -8, z: 36, w: 15, d: 16 }, { x: 8.5, z: 36, w: 15, d: 16 }, { x: -10, z: 19, w: 12, d: 9 }, { x: 7, z: 13.5, w: 18, d: 20 }, { x: -12, z: -15, w: 8, d: 26 }, { x: -12, z: -38.5, w: 8, d: 19 }, { x: 10.4, z: -25, w: 11.2, d: 46 }, { x: 0, z: -62.8, w: 28, d: 22 }].forEach(zone => {
    const eg = new THREE.EdgesGeometry(new THREE.BoxGeometry(zone.w, .04, zone.d));
    const edge = new THREE.LineSegments(eg, edgeMat);
    edge.position.set(zone.x, .08, zone.z); scene.add(edge);
  });
  void spinners; void fm; void sfm; void slabTop;
}
