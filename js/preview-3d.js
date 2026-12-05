import * as THREE from "/js/vendor/three.module.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrow = window.matchMedia("(max-width: 800px)").matches;
const saveData = navigator.connection && navigator.connection.saveData;
const loader = document.getElementById("rf-loader");
const story = document.getElementById("rf-story");
const stepTitle = document.getElementById("rf-step");
const stepDots = document.getElementById("rf-dots");
const readout = document.getElementById("rf-readout");
const hero = document.querySelector(".hero");
const canvas = document.getElementById("rf-scene");

const STORIES = [
  [0, "A worn bearing seat on a motor shaft, scored from service."],
  [0.08, "Thermal arc spray lays on a rough metal coating."],
  [0.22, "Finishing. Machined back to size, smooth and bright."],
  [0.36, "Horizontal balancing. A correction weight brings it true."],
  [0.5, "A shiny repaired shaft, ready to run."],
];
const STEP_COPY = [
  [0, 1, "Step 1 — Lathe", "A rotor spins between centres."],
  [0.08, 1, "Step 1 — Lathe", "Thermal Arc Spray along the worn journal."],
  [0.22, 1, "Step 1 — Lathe", "Finishing pass. The cutting tool leaves a bright machined surface."],
  [0.36, 2, "Step 2 — Housings", "Thermal arc spray inside the Bearing housing bore."],
  [0.44, 2, "Step 2 — Housings", "The bore is machined back to a shiny finish."],
  [0.50, 2, "Step 2 — Housings", "Then the gearbox housing: sprayed, then bored to size."],
  [0.60, 3, "Step 3 — Horizontal dynamic balancing", "The display shows the imbalance."],
  [0.68, 3, "Step 3 — Horizontal dynamic balancing", "A correction weight is added. The display turns OK."],
  [0.76, 4, "Step 4 — Welding works", "An arc weld lays a bead along the joint."],
  [0.86, 5, "Step 5 — Fabrication", "A bracket, base plate, flange, guard and Oil pump bush, made in the shop."],
  [0.93, 6, "Step 6 — On-site pump & motor service", "Pump and motor work, at the plant."],
];

if (reduce || !canvas || !hero) {
  document.documentElement.classList.add("reduced");
  if (loader) loader.classList.add("is-done");
} else {
  boot();
}

function boot() {
  try {
    startScene();
  } catch (error) {
    document.documentElement.classList.add("reduced");
    if (loader) loader.classList.add("is-done");
  }
}

function startScene() {
  const particleCount = saveData ? 16 : narrow ? 28 : 64;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, saveData ? 1 : 1.5);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !narrow && !saveData,
    alpha: false,
    powerPreference: saveData ? "low-power" : "high-performance",
    stencil: false,
    depth: true,
  });
  renderer.shadowMap.enabled = false;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(canvas.clientWidth || 1, canvas.clientHeight || 1, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.setClearColor(0x07090d, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07090d);
  scene.fog = new THREE.Fog(0x07090d, 24, 70);

  const camera = new THREE.PerspectiveCamera(narrow ? 40 : 30, 1, 0.08, 40);
  const look = new THREE.Vector3();
  const camTarget = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envImage = document.createElement("canvas");
  envImage.width = 512;
  envImage.height = 256;
  const paint = envImage.getContext("2d");
  const sky = paint.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, "#9aabba");
  sky.addColorStop(0.42, "#2c323a");
  sky.addColorStop(0.5, "#3d4450");
  sky.addColorStop(0.58, "#1a1e24");
  sky.addColorStop(1, "#0c0e12");
  paint.fillStyle = sky;
  paint.fillRect(0, 0, 512, 256);
  paint.fillStyle = "rgba(255,255,255,0.92)";
  paint.fillRect(36, 16, 100, 40);
  paint.fillStyle = "rgba(214,224,232,0.55)";
  paint.fillRect(348, 26, 86, 32);
  const envTex = new THREE.CanvasTexture(envImage);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  scene.environment = pmrem.fromEquirectangular(envTex).texture;
  pmrem.dispose();

  scene.add(new THREE.AmbientLight(0xffffff, 0.22));
  scene.add(new THREE.HemisphereLight(0xd7e4ee, 0x1a120e, 0.45));
  const key = new THREE.DirectionalLight(0xf4f7fb, 1.75);
  key.position.set(4, 6, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fd4cf, 0.55);
  rim.position.set(-4, 2, -3);
  scene.add(rim);
  const ember = new THREE.PointLight(0xff6a2a, 0, 6);
  ember.position.set(0.2, 0.7, 0.4);
  scene.add(ember);

  const metal = new THREE.MeshStandardMaterial({
    color: 0x7c8186,
    metalness: 0.92,
    roughness: 0.62,
    envMapIntensity: 0.85,
  });
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x8b9198,
    metalness: 0.58,
    roughness: 0.94,
    emissive: 0x000000,
    emissiveIntensity: 0,
    envMapIntensity: 0.4,
  });
  const showCoat = new THREE.MeshStandardMaterial({
    color: 0x8b9198,
    metalness: 0.55,
    roughness: 0.94,
    envMapIntensity: 0.4,
  });
  const cast = new THREE.MeshStandardMaterial({ color: 0x6a7178, metalness: 0.7, roughness: 0.46, envMapIntensity: 0.6 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0xa67c52, metalness: 0.86, roughness: 0.42, envMapIntensity: 0.7 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2c3138, metalness: 0.85, roughness: 0.4, envMapIntensity: 0.6 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xc5ced6, metalness: 1, roughness: 0.32, envMapIntensity: 1.2 });

  const rotor = new THREE.Group();
  const sections = [
    [0.15, 0.42, -1.72],
    [0.24, 0.36, -1.34],
    [0.34, 0.92, -0.72],
    [0.2, 0.38, -0.08],
    [0.3, 0.7, 0.46],
    [0.17, 0.34, 0.98],
  ];
  sections.forEach(function (spec) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(spec[0], spec[0], spec[1], narrow ? 16 : 28, 1), metal);
    mesh.rotation.z = Math.PI / 2;
    mesh.position.x = spec[2];
    mesh.castShadow = false;
    rotor.add(mesh);
  });
  const keyway = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.045, 0.09), dark);
  keyway.position.set(-0.72, 0.325, 0);
  rotor.add(keyway);

  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.355, 0.78, narrow ? 16 : 24, 1), coatMat);
  coat.rotation.z = Math.PI / 2;
  coat.position.x = -0.72;
  coat.scale.y = 0.02;
  rotor.add(coat);

  const impeller = new THREE.Group();
  impeller.position.x = 1.22;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.16, 24), bladeMat);
  hub.rotation.z = Math.PI / 2;
  impeller.add(hub);
  const shape = new THREE.Shape();
  shape.moveTo(0.08, 0.02);
  shape.bezierCurveTo(0.22, 0.08, 0.4, 0.16, 0.52, 0.05);
  shape.bezierCurveTo(0.46, 0.0, 0.28, -0.04, 0.08, -0.02);
  shape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.028,
    bevelEnabled: !narrow,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  bladeGeo.translate(0, 0.12, -0.014);
  for (let i = 0; i < 7; i += 1) {
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.rotation.x = (i / 7) * Math.PI * 2;
    impeller.add(blade);
  }
  rotor.add(impeller);
  scene.add(rotor);

  const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.02, narrow ? 6 : 8, narrow ? 24 : 40), bladeMat);
  shroud.rotation.y = Math.PI / 2;
  impeller.add(shroud);

  const machineGreen = new THREE.MeshStandardMaterial({ color: 0x1b6b43, metalness: 0.35, roughness: 0.55 });
  const machineYellow = new THREE.MeshStandardMaterial({ color: 0xe0b033, metalness: 0.4, roughness: 0.48 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x5c6570, metalness: 0.15, roughness: 0.72 });
  const rollerMat = new THREE.MeshStandardMaterial({ color: 0xd5dbe3, metalness: 1, roughness: 0.25, envMapIntensity: 1.1 });
  function alongX(radius, length, material, open) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, narrow ? 14 : 20, 1, !!open), material);
    mesh.rotation.z = Math.PI / 2;
    return mesh;
  }
  const motorHouse = new THREE.Group();
  motorHouse.add(alongX(0.52, 0.5, cast));
  const motorFlange = alongX(0.72, 0.08, cast);
  motorFlange.position.x = -0.24;
  const motorFoot = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.7), cast);
  motorFoot.position.y = -0.48;
  const motorBore = alongX(0.28, 0.56, showCoat);
  motorHouse.add(motorFlange, motorFoot, motorBore);
  motorHouse.visible = false;
  scene.add(motorHouse);
  const gearHouse = new THREE.Group();
  const gearBox = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 0.75), cast);
  const gearLid = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.07, 0.78), dark);
  gearLid.position.y = 0.3;
  const gearRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 18), cast);
  gearRing.rotation.y = Math.PI / 2;
  gearRing.position.x = 0.55;
  const gearBore = alongX(0.18, 0.85, showCoat);
  gearHouse.add(gearBox, gearLid, gearRing, gearBore);
  gearHouse.visible = false;
  scene.add(gearHouse);
  const lathe = new THREE.Group();
  const wayA = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.08, 0.1), cast);
  wayA.position.set(0, -0.52, 0.32);
  const wayB = wayA.clone();
  wayB.position.z = -0.32;
  const headstock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.5), cast);
  headstock.position.set(-1.95, -0.2, 0);
  const tailstock = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.4, 0.4), cast);
  tailstock.position.set(1.55, -0.26, 0);
  const centreL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 10), metal);
  centreL.rotation.z = -Math.PI / 2;
  centreL.position.set(-1.7, 0, 0);
  const centreR = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 10), metal);
  centreR.rotation.z = Math.PI / 2;
  centreR.position.set(1.32, 0, 0);
  lathe.add(wayA, wayB, headstock, tailstock, centreL, centreR);
  lathe.visible = false;
  scene.add(lathe);
  const weldJob = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.5), metal);
  plate.position.y = -0.12;
  const upright = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.5), metal);
  upright.position.set(-0.15, 0.1, 0);
  const beadMat = new THREE.MeshStandardMaterial({ color: 0xd5d8dc, metalness: 0.65, roughness: 0.4, emissive: 0xff7a3c, emissiveIntensity: 0 });
  const bead = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.035, 0.05), beadMat);
  bead.position.set(0.05, 0.0, 0.24);
  const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.28, 8), dark);
  torch.rotation.z = 0.6;
  weldJob.add(plate, upright, bead, torch);
  weldJob.visible = false;
  scene.add(weldJob);
  const fabJob = new THREE.Group();
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.8), cast);
  basePlate.position.y = -0.28;
  const bracket = new THREE.Group();
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.5), metal);
  leg.position.set(-0.35, -0.02, 0);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.5), metal);
  topBar.position.set(-0.05, 0.18, 0);
  bracket.add(leg, topBar);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16), metal);
  flange.rotation.x = Math.PI / 2;
  flange.position.set(0.35, -0.1, 0);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.04), dark);
  guard.position.set(0.15, 0.05, 0.28);
  fabJob.add(basePlate, bracket, flange, guard);
  fabJob.visible = false;
  scene.add(fabJob);
  const siteJob = new THREE.Group();
  const slab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 1.4), dark);
  slab.position.y = -0.4;
  const pumpBody = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.12, 8, 16), cast);
  pumpBody.rotation.y = Math.PI / 2;
  pumpBody.position.set(-0.45, -0.05, 0);
  const motorBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.55, 16), metal);
  motorBody.rotation.z = Math.PI / 2;
  motorBody.position.set(0.35, -0.02, 0);
  const kit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.18), machineYellow);
  kit.position.set(0.05, -0.26, 0.45);
  const van = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.32, 0.34), machineGreen);
  van.position.set(1.05, -0.12, -0.35);
  siteJob.add(slab, pumpBody, motorBody, kit, van);
  siteJob.visible = false;
  scene.add(siteJob);
  const parts = [];

  const bed = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 1.1), dark);
  bed.position.y = -0.58;
  scene.add(bed);
  const balancer = new THREE.Group();

  function addPedestal(x, journalR) {
    const rollerR = 0.062;
    const spread = journalR * 0.72 + 0.02;
    const cradleY = -Math.sqrt(Math.max(0.01, (journalR + rollerR - 0.008) ** 2 - spread * spread));
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.52), machineGreen);
    foot.position.set(x, -0.52, 0);
    const columnTop = cradleY - rollerR - 0.02;
    const columnH = Math.max(0.14, columnTop + 0.48);
    const column = new THREE.Mesh(new THREE.BoxGeometry(0.14, columnH, 0.18), machineGreen);
    column.position.set(x, -0.48 + columnH / 2, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.12), machineYellow);
    cap.position.set(x, columnTop, 0);
    const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.07), dark);
    sensor.position.set(x + 0.1, columnTop, 0.16);
    balancer.add(foot, column, cap, sensor);
    [-1, 1].forEach(function (side) {
      const axle = new THREE.Group();
      axle.position.set(x, cradleY, side * spread);
      axle.userData.roller = true;
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(rollerR, rollerR, 0.28, 16), rollerMat);
      roller.rotation.z = Math.PI / 2;
      axle.add(roller);
      balancer.add(axle);
    });
  }
  addPedestal(-1.34, 0.24);
  addPedestal(0.98, 0.17);

  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.22), machineGreen);
  motor.position.set(0.46, -0.4, 0.72);
  const pulleyAxle = new THREE.Group();
  pulleyAxle.position.set(0.46, -0.24, 0.72);
  pulleyAxle.userData.roller = true;
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 18), machineYellow);
  pulley.rotation.z = Math.PI / 2;
  pulleyAxle.add(pulley);
  function beltStrap(from, to) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const length = dir.length();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, length, 0.018), beltMat);
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return mesh;
  }
  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.34), beltMat);
  crown.position.set(0.46, 0.318, 0);
  const legNear = beltStrap(new THREE.Vector3(0.46, 0.3, 0.16), new THREE.Vector3(0.46, -0.16, 0.66));
  const legFar = beltStrap(new THREE.Vector3(0.46, 0.3, -0.16), new THREE.Vector3(0.46, -0.16, 0.66));
  const consoleCab = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.2), machineGreen);
  consoleCab.position.set(1.7, -0.28, 0.72);
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x12352f,
    emissive: 0x1ee0c8,
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.1,
  });
  function polarPlot(ok) {
    const board = document.createElement("canvas");
    board.width = 128;
    board.height = 128;
    const pen = board.getContext("2d");
    pen.fillStyle = "#10211c";
    pen.fillRect(0, 0, 128, 128);
    pen.strokeStyle = ok ? "#3dff9a" : "#e7c56b";
    pen.lineWidth = 2;
    pen.beginPath();
    pen.arc(64, 64, 46, 0, Math.PI * 2);
    pen.stroke();
    pen.beginPath();
    pen.arc(64, 64, 22, 0, Math.PI * 2);
    pen.stroke();
    pen.beginPath();
    pen.moveTo(64, 18);
    pen.lineTo(64, 110);
    pen.moveTo(18, 64);
    pen.lineTo(110, 64);
    pen.stroke();
    pen.fillStyle = ok ? "#3dff9a" : "#ff5a3c";
    pen.beginPath();
    pen.arc(ok ? 64 : 86, ok ? 64 : 42, 6, 0, Math.PI * 2);
    pen.fill();
    if (!ok) {
      pen.beginPath();
      pen.moveTo(64, 64);
      pen.lineTo(86, 42);
      pen.stroke();
    }
    pen.font = "bold 16px sans-serif";
    pen.fillText(ok ? "OK" : "", 52, 108);
    const tex = new THREE.CanvasTexture(board);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const polarBad = polarPlot(false);
  const polarOk = polarPlot(true);
  screenMat.map = polarBad;
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.02), screenMat);
  screen.position.set(1.7, -0.16, 0.83);
  let screenIsOk = false;
  function setScreen(ok) {
    if (ok === screenIsOk) return;
    screenIsOk = ok;
    screenMat.map = ok ? polarOk : polarBad;
    screenMat.emissive.setHex(ok ? 0x145c36 : 0x5a2418);
    screenMat.needsUpdate = true;
  }
  balancer.add(motor, pulleyAxle, crown, legNear, legFar, consoleCab, screen);
  balancer.visible = false;
  scene.add(balancer);

  const weightMat = new THREE.MeshStandardMaterial({ color: 0xe7ebef, metalness: 1, roughness: 0.22, envMapIntensity: 1.3 });
  const weightL = new THREE.Group();
  const clipL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.09), weightMat);
  const boltL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 8), weightMat);
  boltL.rotation.x = Math.PI / 2;
  boltL.position.y = 0.02;
  weightL.add(clipL, boltL);
  const weightR = new THREE.Group();
  const clipR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 16), weightMat);
  clipR.rotation.z = Math.PI / 2;
  const boltR = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.045, 8), weightMat);
  boltR.rotation.z = Math.PI / 2;
  weightR.add(clipR, boltR);
  weightL.scale.setScalar(1.7);
  weightR.scale.setScalar(1.5);
  weightL.visible = false;
  weightR.visible = false;
  rotor.add(weightL, weightR);

  const tool = new THREE.Group();
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), dark);
  post.position.set(0.02, -0.16, 0);
  const shank = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.07), dark);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.028, 0.04), new THREE.MeshStandardMaterial({
    color: 0xf2d7a2,
    metalness: 0.55,
    roughness: 0.22,
  }));
  tip.position.set(-0.18, -0.02, 0);
  tool.add(post, shank, tip);
  tool.position.set(-1.35, 0.4, 0);
  tool.visible = false;
  scene.add(tool);

  const copper = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 1, roughness: 0.28, envMapIntensity: 1.1 });
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fb,
    metalness: 1,
    roughness: 0.18,
    emissive: 0x9eb0c4,
    emissiveIntensity: 0.55,
    envMapIntensity: 1.2,
  });
  const gun = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.2), dark);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.04), dark);
  handle.position.set(0, -0.1, 0.03);
  const airCap = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.011, 8, 18), dark);
  airCap.position.z = -0.13;
  gun.add(housing, handle, airCap);
  function wireBetween(from, to, radius, material) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const length = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 6), material);
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return mesh;
  }
  [-1, 1].forEach(function (side) {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.08, 8), copper);
    tip.rotation.order = "YXZ";
    tip.rotation.y = side * 0.42;
    tip.rotation.x = Math.PI / 2;
    tip.position.set(side * 0.016, 0, -0.15);
    const feed = wireBetween(new THREE.Vector3(side * 0.04, 0.07, 0.22), new THREE.Vector3(side * 0.016, 0.012, 0.02), 0.008, wireMat);
    const front = wireBetween(new THREE.Vector3(side * 0.04, side * 0.012, -0.19), new THREE.Vector3(0, 0, -0.36), 0.011, wireMat);
    const cable = wireBetween(new THREE.Vector3(side * 0.03, -0.02, 0.12), new THREE.Vector3(side * 0.05, -0.08, 0.28), 0.006, dark);
    gun.add(tip, feed, front, cable);
  });
  const airHose = wireBetween(new THREE.Vector3(0, -0.03, 0.12), new THREE.Vector3(0, -0.12, 0.32), 0.012, dark);
  const arcMat = new THREE.MeshBasicMaterial({ color: 0xfff6e8 });
  const arcCore = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 10), arcMat);
  arcCore.position.set(0, 0, -0.36);
  arcCore.layers.enable(1);
  const arcHalo = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshBasicMaterial({
    color: 0xd7ecff,
    transparent: true,
    opacity: 0.45,
  }));
  arcHalo.position.copy(arcCore.position);
  arcHalo.layers.enable(1);
  const arcLight = new THREE.PointLight(0xfff4e0, 0, 1.8);
  arcLight.position.copy(arcCore.position);
  gun.add(airHose, arcCore, arcHalo, arcLight);
  gun.position.set(0.45, 0.86, 0.95);
  gun.visible = false;
  scene.add(gun);
  const arcWorld = new THREE.Vector3();
  const sprayDir = new THREE.Vector3();
  const spraySide = new THREE.Vector3();
  const sprayUp = new THREE.Vector3(0, 1, 0);
  const aimPoint = new THREE.Vector3(-0.72, 0.3, 0.02);

  const sparkGeo = new THREE.SphereGeometry(narrow ? 0.014 : 0.011, 5, 4);
  const sparkMat = new THREE.MeshStandardMaterial({
    color: 0xfff1d4,
    emissive: 0xffc56a,
    emissiveIntensity: 2.8,
    roughness: 0.3,
    metalness: 0.2,
  });
  const sparks = new THREE.InstancedMesh(sparkGeo, sparkMat, particleCount);
  sparks.layers.enable(1);
  const dummy = new THREE.Object3D();
  const seeds = [];
  for (let i = 0; i < particleCount; i += 1) {
    seeds.push({ t: Math.random(), speed: 0.35 + Math.random() * 0.8, spread: Math.random() * Math.PI * 2 });
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    sparks.setMatrixAt(i, dummy.matrix);
  }
  sparks.instanceMatrix.needsUpdate = true;
  sparks.frustumCulled = false;
  scene.add(sparks);

  const glowRT = narrow || saveData ? null : new THREE.WebGLRenderTarget(2, 2);
  let glowOn = !!glowRT;
  const glowCamera = camera.clone();
  glowCamera.layers.set(1);
  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const texel = new THREE.Vector2(0.002, 0.002);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: glowRT ? glowRT.texture : null }, texel: { value: texel } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: "uniform sampler2D tDiffuse; uniform vec2 texel; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv) * 0.36; c += texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)) * 0.16; c += texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)) * 0.16; c += texture2D(tDiffuse, vUv + vec2(0.0, texel.y)) * 0.16; c += texture2D(tDiffuse, vUv - vec2(0.0, texel.y)) * 0.16; gl_FragColor = vec4(c.rgb, 1.0); }",
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  }));
  quadScene.add(quad);

  const cams = [
    { t: 0, p: [0.2, 0.4, 1], l: [-0.1, 0.02, 0], hx: 2.1, hy: 0.7 },
    { t: 0.34, p: [0.2, 0.4, 1], l: [-0.1, 0.02, 0], hx: 2.1, hy: 0.7 },
    { t: 0.36, p: [1.2, 0.35, 0.9], l: [0, 0, 0], hx: 1.05, hy: 0.7 },
    { t: 0.58, p: [1.2, 0.35, 0.9], l: [0, 0, 0], hx: 1.15, hy: 0.7 },
    { t: 0.6, p: [0.2, 0.55, 1], l: [0, 0, 0], hx: 2.2, hy: 0.85 },
    { t: 0.74, p: [0.2, 0.55, 1], l: [0, 0, 0], hx: 2.2, hy: 0.85 },
    { t: 0.76, p: [0.8, 0.45, 1.1], l: [0, 0, 0], hx: 0.9, hy: 0.5 },
    { t: 0.84, p: [0.8, 0.45, 1.1], l: [0, 0, 0], hx: 0.9, hy: 0.5 },
    { t: 0.86, p: [0.9, 0.5, 1.2], l: [0, 0, 0], hx: 1.0, hy: 0.55 },
    { t: 0.92, p: [0.9, 0.5, 1.2], l: [0, 0, 0], hx: 1.0, hy: 0.55 },
    { t: 0.93, p: [1.3, 0.55, 1.4], l: [0.2, -0.05, 0], hx: 1.4, hy: 0.7 },
    { t: 1, p: [1.3, 0.55, 1.4], l: [0.2, -0.05, 0], hx: 1.4, hy: 0.7 },
  ];
  const fitOffset = new THREE.Vector3();
  const camRight = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);
  let fitX = 2.15;
  let fitY = 0.8;

  function resize() {
    const w = Math.max(1, Math.round(canvas.clientWidth || canvas.getBoundingClientRect().width || 1));
    const h = Math.max(1, Math.round(canvas.clientHeight || canvas.getBoundingClientRect().height || 1));
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.92 ? 34 : 28;
    camera.updateProjectionMatrix();
    if (glowRT) {
      const gw = Math.max(2, Math.floor(w * ratio * 0.45));
      const gh = Math.max(2, Math.floor(h * ratio * 0.45));
      glowRT.setSize(gw, gh);
      texel.set(1.4 / gw, 1.4 / gh);
    }
  }

  let heroTop = 0;
  let heroSpan = 1;
  let scrollY = window.scrollY || 0;
  function measureRunway() {
    heroTop = hero.offsetTop;
    heroSpan = Math.max(1, hero.offsetHeight - (lockedHeight || window.innerHeight));
  }
  function heroProgress() {
    return Math.min(1, Math.max(0, (scrollY - heroTop) / heroSpan));
  }

  function mixCam(t) {
    let a = cams[0];
    let b = cams[cams.length - 1];
    for (let i = 0; i < cams.length - 1; i += 1) {
      if (t >= cams[i].t && t <= cams[i + 1].t) {
        a = cams[i];
        b = cams[i + 1];
        break;
      }
    }
    const span = Math.max(0.0001, b.t - a.t);
    const k = smooth((t - a.t) / span);
    camTarget.set(
      a.p[0] + (b.p[0] - a.p[0]) * k,
      a.p[1] + (b.p[1] - a.p[1]) * k,
      a.p[2] + (b.p[2] - a.p[2]) * k,
    );
    lookTarget.set(
      a.l[0] + (b.l[0] - a.l[0]) * k,
      a.l[1] + (b.l[1] - a.l[1]) * k,
      a.l[2] + (b.l[2] - a.l[2]) * k,
    );
    fitX = a.hx + (b.hx - a.hx) * k;
    fitY = a.hy + (b.hy - a.hy) * k;
    fitOffset.subVectors(camTarget, lookTarget);
    if (fitOffset.lengthSq() < 1e-6) fitOffset.set(0.4, 0.45, 1);
    const dist = fitDistance(fitX, fitY);
    fitOffset.normalize();
    camTarget.copy(lookTarget).addScaledVector(fitOffset, dist);
  }

  function fitDistance(halfW, halfH) {
    const vertical = THREE.MathUtils.degToRad(camera.fov);
    const horizontal = 2 * Math.atan(Math.tan(vertical * 0.5) * Math.max(0.35, camera.aspect));
    const portrait = camera.aspect < 0.92;
    const distW = (halfW * (portrait ? 1.18 : 1.28)) / Math.max(0.08, Math.tan(horizontal * 0.5));
    const share = 0.92;
    const distH = (halfH * (portrait ? 1.12 : 1.15)) / Math.max(0.08, Math.tan(vertical * 0.5) * share);
    return Math.max(distW, distH, 2.4);
  }

  function smooth(value) {
    const x = Math.min(1, Math.max(0, value));
    return x * x * (3 - 2 * x);
  }

  function clamp01(value) {
    return Math.min(1, Math.max(0, value));
  }

  let smoothT = 0;
  let last = performance.now();
  let running = true;
  let storyIndex = -1;
  let readoutCache = "";
  let sparksClear = false;
  let ratio = pixelRatio;
  let slow = 0;
  let frames = 0;
  const ratioFloor = narrow || saveData ? 0.8 : 1;
  let lockedWidth = window.innerWidth;
  let lockedHeight = window.innerHeight;
  const samples = [];
  window.__rfFrameMs = samples;

  function lockRunway() {
    lockedHeight = window.innerHeight || lockedHeight || 700;
    hero.style.height = Math.round(lockedHeight * (narrow ? 4.2 : 4.6)) + "px";
    measureRunway();
  }

  function apply(t) {
    window.__rfT = t;
    const latheOn = t < 0.34;
    const shaftSpray = t >= 0.08 && t < 0.20;
    const shaftTool = t >= 0.22 && t < 0.34;
    const motorOn = t >= 0.36 && t < 0.48;
    const gearOn = t >= 0.50 && t < 0.58;
    const houseOn = motorOn || gearOn;
    const houseSpray = (motorOn && t < 0.42) || (gearOn && t < 0.54);
    const houseTool = (motorOn && t >= 0.42) || (gearOn && t >= 0.54);
    const shaftBalance = t >= 0.60 && t < 0.74;
    const weldOn = t >= 0.76 && t < 0.84;
    const fabOn = t >= 0.86 && t < 0.92;
    const siteOn = t >= 0.93;
    const spray = shaftSpray ? smooth(clamp01((t - 0.08) / 0.1)) : (houseSpray ? smooth(clamp01((motorOn ? t - 0.36 : t - 0.50) / 0.05)) : (latheOn && t >= 0.2 ? 1 : (houseOn && !houseSpray ? 1 : 0)));
    const machine = shaftTool ? smooth(clamp01((t - 0.22) / 0.1)) : (houseTool ? 1 : (t >= 0.32 && t < 0.74 ? 1 : 0));

    metal.color.setRGB(0.49, 0.5, 0.52);
    metal.roughness = 0.66 - machine * 0.18;
    metal.envMapIntensity = 0.7 + machine * 0.35;
    const coatGrow = latheOn ? 0.04 + Math.min(1, spray) * 0.96 : 0;
    coat.scale.set(0.96 + Math.min(1, spray) * 0.08, coatGrow, 0.96 + Math.min(1, spray) * 0.08);
    coat.visible = latheOn && spray > 0.02;
    coatMat.roughness = 0.94 - machine * 0.9;
    coatMat.metalness = 0.55 + machine * 0.45;
    coatMat.envMapIntensity = 0.35 + machine * 1.55;
    coatMat.color.setRGB(0.58 + machine * 0.3, 0.6 + machine * 0.3, 0.63 + machine * 0.28);
    ember.intensity = shaftSpray || houseSpray || weldOn ? 1.6 : 0;
    gun.visible = shaftSpray || houseSpray;
    const pass = smooth(clamp01((t - 0.08) / 0.1));
    const focusX = -1.05 + pass * 0.7;
    if (shaftSpray) {
      gun.position.set(focusX + 0.55, 0.48, 0.7);
      gun.lookAt(focusX, 0.22, 0);
      aimPoint.set(focusX, 0.28, 0);
    } else if (houseSpray) {
      aimPoint.set(0.05, 0.02, 0.15);
      gun.position.set(0.15, 0.35, 0.72);
      gun.lookAt(0, 0, 0);
    }
    tool.visible = shaftTool || houseTool;
    if (shaftTool) tool.position.set(-1.15 + machine * 0.75, 0.4, 0);
    else if (houseTool) tool.position.set(0.42, 0.05, 0.28);
    rotor.visible = latheOn || shaftBalance;
    impeller.visible = shaftBalance;
    lathe.visible = latheOn;
    bed.visible = shaftBalance;
    balancer.visible = shaftBalance;
    motorHouse.visible = motorOn;
    gearHouse.visible = gearOn;
    weldJob.visible = weldOn;
    fabJob.visible = fabOn;
    siteJob.visible = siteOn;
    rotor.rotation.x = latheOn ? t * 10 : shaftBalance ? t * 18 : 0;
    if (weldOn) ember.position.copy(torch.position);
    else ember.position.set(shaftTool ? tool.position.x - 0.15 : focusX, houseOn ? 0.1 : 0.36, houseOn ? 0.2 : 0.12);
    if (balancer.visible) {
      balancer.traverse(function (child) {
        if (child.userData.roller) child.rotation.x = rotor.rotation.x * 3.6;
      });
    }
    const fitL = smooth(clamp01((t - 0.66) / 0.06));
    weightL.visible = shaftBalance && fitL > 0.55;
    weightR.visible = false;
    weightL.position.set(-0.72, 0.36, 0);
    const boreWear = motorOn ? motorBore : gearBore;
    motorBore.visible = motorOn;
    gearBore.visible = gearOn;
    if (houseOn) {
      const built = houseSpray ? 0.9 + spray * 0.12 : 1.02 - (houseTool ? 0.06 : 0);
      boreWear.scale.set(built, 1, built);
      showCoat.roughness = houseTool ? 0.08 : 0.92;
      showCoat.metalness = houseTool ? 1 : 0.5;
      showCoat.envMapIntensity = houseTool ? 1.4 : 0.35;
      showCoat.color.setRGB(houseTool ? 0.82 : 0.55, houseTool ? 0.84 : 0.56, houseTool ? 0.86 : 0.58);
    }
    const weldU = weldOn ? smooth(clamp01((t - 0.76) / 0.07)) : 0;
    bead.scale.x = Math.max(0.02, weldU);
    bead.position.x = -0.25 + weldU * 0.4;
    torch.position.set(-0.25 + weldU * 0.8, 0.22, 0.32);
    beadMat.emissiveIntensity = weldOn ? 1.4 : 0;
    const fabU = fabOn ? clamp01((t - 0.86) / 0.06) : 0;
    bracket.scale.setScalar(fabU > 0.15 ? 1 : 0.001);
    flange.scale.setScalar(fabU > 0.45 ? 1 : 0.001);
    guard.scale.setScalar(fabU > 0.7 ? 1 : 0.001);
    if (shaftBalance) setScreen(fitL > 0.7);

    const time = performance.now() * 0.001;
    const sprayOn = shaftSpray || houseSpray;
    const chipsOn = shaftTool || houseTool;
    const sprayAmount = spray;
    if (sprayOn) {
      arcCore.getWorldPosition(arcWorld);
      sprayDir.subVectors(aimPoint, arcWorld);
      const reachToPart = sprayDir.length();
      sprayDir.multiplyScalar(1 / Math.max(0.001, reachToPart));
      spraySide.crossVectors(sprayDir, sprayUp).normalize();
      const flick = 1 + Math.sin(time * 90) * 0.14 + Math.sin(time * 160) * 0.07;
      arcCore.scale.setScalar(flick);
      arcHalo.scale.setScalar(1.15 + flick * 0.2);
      arcLight.intensity = 5.5 * flick * Math.max(0.35, sprayAmount);
      for (let i = 0; i < particleCount; i += 1) {
        const seed = seeds[i];
        const life = (time * seed.speed + seed.t) % 1;
        const show = sprayAmount * (1 - life * 0.25);
        const cone = life * (0.05 + seed.t * 0.22);
        dummy.position.copy(arcWorld);
        dummy.position.addScaledVector(sprayDir, life * reachToPart);
        dummy.position.addScaledVector(spraySide, Math.cos(seed.spread) * cone);
        dummy.position.y += Math.sin(seed.spread) * cone * 0.65;
        dummy.scale.setScalar(show * (0.28 + (1 - life) * 0.85));
        dummy.updateMatrix();
        sparks.setMatrixAt(i, dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
      sparksClear = false;
    } else if (chipsOn) {
      arcLight.intensity = 0;
      arcCore.scale.setScalar(0.4);
      for (let i = 0; i < particleCount; i += 1) {
        const seed = seeds[i];
        const life = (time * seed.speed + seed.t) % 1;
        dummy.position.set(
          tool.position.x - 0.2 - life * 0.15,
          0.36 - life * life * 0.7,
          Math.sin(seed.spread) * life * 0.28,
        );
        dummy.scale.setScalar((1 - life) * (0.4 + (1 - life) * 0.55));
        dummy.updateMatrix();
        sparks.setMatrixAt(i, dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
      sparksClear = false;
    } else if (!sparksClear) {
      arcLight.intensity = 0;
      arcCore.scale.setScalar(0.4);
      for (let i = 0; i < particleCount; i += 1) {
        dummy.position.set(0, -4, 0);
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        sparks.setMatrixAt(i, dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
      sparksClear = true;
    } else {
      arcLight.intensity = 0;
    }

    if (readout) {
      const showBalance = shaftBalance;
      const drop = fitL;
      const rpm = Math.round((800 + fitL * 700) / 10) * 10;
      const gramsL = (18 * (1 - drop * 0.96)).toFixed(1);
      const gramsR = (9.5 * (1 - drop * 0.94)).toFixed(1);
      const mode = showBalance ? "b" + rpm + gramsL : "";
      readout.hidden = !showBalance;
      if (mode !== readoutCache) {
        readoutCache = mode;
        readout.classList.remove("is-label");
        const kicker = document.getElementById("rf-kicker");
        const figure = document.getElementById("rf-figure");
        const lines = document.getElementById("rf-lines");
        if (kicker) kicker.textContent = "Horizontal balancer";
        if (showBalance && figure && lines) {
          figure.textContent = rpm.toLocaleString("en-US");
          lines.textContent = "L  " + gramsL + " g   @  214°\nR  " + gramsR + " g   @   47°";
        }
      }
    }
    let stepNo = 1;
    let title = STEP_COPY[0][2];
    let line = STEP_COPY[0][3];
    for (let s = 0; s < STEP_COPY.length; s += 1) {
      if (t >= STEP_COPY[s][0]) {
        stepNo = STEP_COPY[s][1];
        title = STEP_COPY[s][2];
        line = STEP_COPY[s][3];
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

  function frame(now) {
    if (!running) return;
    const raw = (now - last) / 1000;
    const dt = Math.min(0.12, Math.max(0.001, raw));
    last = now;
    samples.push(Math.min(200, raw * 1000));
    if (samples.length > 120) samples.shift();
    const target = heroProgress();
    smoothT += (target - smoothT) * (1 - Math.exp(-16 * dt));
    mixCam(smoothT);
    camera.position.copy(camTarget);
    look.copy(lookTarget);
    camera.lookAt(look);
    apply(smoothT);
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
    if (glowOn) renderGlow();
    frames += 1;
    if (frames > 45 && raw < 0.25) {
      if (raw > 0.022) slow += 1;
      else slow = Math.max(0, slow - 1);
      if (slow > 18) {
        if (ratio > ratioFloor) {
          ratio = Math.max(ratioFloor, Math.round((ratio - 0.15) * 100) / 100);
          renderer.setPixelRatio(ratio);
          resize();
        } else if (glowOn) glowOn = false;
        slow = 0;
      }
    }
    requestAnimationFrame(frame);
  }

  function renderGlow() {
    if (!glowRT) return;
    glowCamera.position.copy(camera.position);
    glowCamera.quaternion.copy(camera.quaternion);
    glowCamera.fov = camera.fov;
    glowCamera.aspect = camera.aspect;
    glowCamera.updateProjectionMatrix();
    const previous = scene.background;
    scene.background = null;
    renderer.setRenderTarget(glowRT);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    camera.layers.set(1);
    renderer.render(scene, glowCamera);
    camera.layers.set(0);
    camera.layers.enable(1);
    scene.background = previous;
    renderer.setRenderTarget(null);
    renderer.autoClear = false;
    renderer.render(quadScene, quadCam);
    renderer.autoClear = true;
    renderer.setClearColor(0x07090d, 1);
  }

  function setRunning(next) {
    if (next && !running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    } else if (!next) running = false;
  }

  lockRunway();
  resize();
  window.addEventListener("scroll", function () { scrollY = window.scrollY || 0; }, { passive: true });
  function onViewChange() {
    resize();
    if (Math.abs(window.innerWidth - lockedWidth) > 80) {
      lockedWidth = window.innerWidth;
      lockRunway();
    }
  }
  window.addEventListener("resize", onViewChange);
  window.addEventListener("orientationchange", onViewChange);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", onViewChange);
  document.addEventListener("visibilitychange", function () {
    setRunning(!document.hidden && hero.getBoundingClientRect().bottom > 0);
  });
  if ("IntersectionObserver" in window) {
    const watch = new IntersectionObserver(function (entries) {
      setRunning(entries[0] && entries[0].isIntersecting && !document.hidden);
    });
    watch.observe(hero);
  }

  camera.layers.enable(1);
  renderer.compile(scene, camera);
  apply(0);
  mixCam(0);
  camera.position.copy(camTarget);
  look.copy(lookTarget);
  camera.lookAt(look);
  renderer.render(scene, camera);
  renderGlow();
  renderer.setRenderTarget(null);
  renderer.render(scene, camera);
  document.documentElement.classList.add("scene-on");
  if (loader) loader.classList.add("is-done");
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
