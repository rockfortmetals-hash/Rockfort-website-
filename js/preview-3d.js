import * as THREE from "/js/vendor/three.module.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrow = window.matchMedia("(max-width: 800px)").matches;
const saveData = navigator.connection && navigator.connection.saveData;
const loader = document.getElementById("rf-loader");
const story = document.getElementById("rf-story");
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
const SHOW_T = 0.58;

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
  const showcase = new THREE.Group();
  const parts = [];
  function addPart(title, line, build, extras) {
    const group = new THREE.Group();
    const wear = build(group);
    group.visible = false;
    group.add(wear);
    showcase.add(group);
    parts.push(Object.assign({ group: group, title: title, line: line, wear: wear, view: new THREE.Vector3(1.15, 0.42, 1.35), hx: 1.15, hy: 0.72 }, extras || {}));
  }
  function alongX(radius, length, material, open) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, narrow ? 14 : 20, 1, !!open), material);
    mesh.rotation.z = Math.PI / 2;
    return mesh;
  }
  addPart("Bearing housing", "Arc spray inside the bore, then bored back to size.", function (group) {
    const body = alongX(0.5, 0.58, cast);
    const flange = alongX(0.7, 0.08, cast);
    flange.position.x = -0.26;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.72), cast);
    foot.position.y = -0.46;
    group.add(body, flange, foot);
    return alongX(0.3, 0.64, showCoat);
  }, { bore: true, view: new THREE.Vector3(1.35, 0.28, 0.7), hx: 1.05, hy: 0.7 });
  addPart("Pump casing", "Seal and wear faces sprayed, then machined to clearance.", function (group) {
    const volute = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.16, narrow ? 8 : 12, narrow ? 18 : 28), cast);
    volute.rotation.y = Math.PI / 2;
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.42, 16), cast);
    nozzle.position.y = 0.5;
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 20), cast);
    flange.rotation.z = Math.PI / 2;
    flange.position.x = 0.46;
    group.add(volute, nozzle, flange);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 20), showCoat);
    ring.rotation.y = Math.PI / 2;
    return ring;
  }, { hx: 1.05, hy: 0.75 });
  addPart("Impeller", "Wear ring sprayed, then finished bright.", function (group) {
    const hub = alongX(0.16, 0.18, bladeMat);
    group.add(hub);
    for (let i = 0; i < 6; i += 1) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.12), bladeMat);
      blade.geometry.translate(0, 0.28, 0);
      blade.rotation.x = (i / 6) * Math.PI * 2;
      group.add(blade);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 8, 24), showCoat);
    ring.rotation.y = Math.PI / 2;
    return ring;
  }, { spin: true, hx: 1.05, hy: 0.7 });
  addPart("Gearbox housing", "Bearing seats sprayed and bored to size.", function (group) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.58, 0.78), cast);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 0.82), dark);
    lid.position.y = 0.32;
    const end = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 20), cast);
    end.rotation.y = Math.PI / 2;
    end.position.x = 0.58;
    group.add(box, lid, end);
    return alongX(0.2, 0.9, showCoat);
  }, { bore: true, hx: 1.25, hy: 0.7, view: new THREE.Vector3(1.7, 0.45, 0.85) });
  addPart("Oil pump bush", "Bronze bush machined to fit. New bushes made from a sample.", function (group) {
    const shell = alongX(0.32, 0.72, bronze, true);
    group.add(shell);
    return alongX(0.24, 0.74, showCoat);
  }, { bronze: true, bore: true, hx: 0.85, hy: 0.55 });
  addPart("Shaft sleeve", "Sleeve sprayed, then ground to the seal fit.", function (group) {
    const core = alongX(0.2, 1.15, metal);
    group.add(core);
    return alongX(0.28, 0.7, showCoat);
  }, { spin: true, hx: 1.15, hy: 0.5 });
  addPart("Impeller balancing", "The impeller set spins on the horizontal balancer.", function (group) {
    const hub = alongX(0.14, 0.16, bladeMat);
    group.add(hub);
    for (let i = 0; i < 6; i += 1) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.1), bladeMat);
      blade.geometry.translate(0, 0.24, 0);
      blade.rotation.x = (i / 6) * Math.PI * 2;
      group.add(blade);
    }
    [-0.28, 0.28].forEach(function (z) {
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 14), rollerMat);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(0, -0.42, z);
      roller.userData.roller = true;
      group.add(roller);
    });
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.7), machineGreen);
    stand.position.y = -0.56;
    group.add(stand);
    return hub;
  }, { balance: true, hx: 1.2, hy: 0.85, view: new THREE.Vector3(1.15, 0.95, 1.55) });
  showcase.visible = false;
  scene.add(showcase);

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
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.02), screenMat);
  screen.position.set(1.7, -0.16, 0.83);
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
    { t: 0, p: [1.4, 0.72, 2.6], l: [0.05, 0.02, 0], hx: 2.15, hy: 0.8 },
    { t: 0.16, p: [0.6, 0.85, 2.4], l: [-0.35, 0.12, 0], hx: 2.25, hy: 1.05 },
    { t: 0.3, p: [0.7, 0.62, 2.4], l: [-0.2, 0.04, 0], hx: 2.15, hy: 0.8 },
    { t: 0.44, p: [0.45, 0.7, 2.6], l: [0.0, 0.0, 0], hx: 2.25, hy: 0.9 },
    { t: 0.54, p: [1.2, 0.6, 2.3], l: [0.1, 0.02, 0], hx: 2.1, hy: 0.75 },
    { t: 1, p: [1.1, 0.5, 2.1], l: [0, 0, 0], hx: 1.15, hy: 0.7 },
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
    const shown = showcaseAt(t);
    if (shown) {
      lookTarget.set(0, 0.02, 0);
      camTarget.copy(shown.part.view);
      fitX = shown.part.hx;
      fitY = shown.part.hy;
    }
    fitOffset.subVectors(camTarget, lookTarget);
    if (fitOffset.lengthSq() < 1e-6) fitOffset.set(0.4, 0.45, 1);
    const dist = fitDistance(fitX, fitY);
    fitOffset.normalize();
    camTarget.copy(lookTarget).addScaledVector(fitOffset, dist);
    if (camera.aspect < 0.92) {
      lookTarget.y += dist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * 0.18;
    } else {
      camRight.crossVectors(worldUp, fitOffset);
      if (camRight.lengthSq() > 1e-6) {
        camRight.normalize();
        const shift = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.aspect * 0.2;
        lookTarget.addScaledVector(camRight, -shift);
      }
    }
  }

  function fitDistance(halfW, halfH) {
    const vertical = THREE.MathUtils.degToRad(camera.fov);
    const horizontal = 2 * Math.atan(Math.tan(vertical * 0.5) * Math.max(0.35, camera.aspect));
    const portrait = camera.aspect < 0.92;
    const distW = (halfW * (portrait ? 1.18 : 1.28)) / Math.max(0.08, Math.tan(horizontal * 0.5));
    const share = portrait ? 0.62 : 0.85;
    const distH = (halfH * (portrait ? 1.12 : 1.15)) / Math.max(0.08, Math.tan(vertical * 0.5) * share);
    return Math.max(distW, distH, 2.4);
  }

  function showcaseAt(t) {
    if (t < SHOW_T || !parts.length) return null;
    const span = (t - SHOW_T) / (1 - SHOW_T);
    const scaled = Math.min(0.999, Math.max(0, span)) * parts.length;
    const index = Math.min(parts.length - 1, Math.floor(scaled));
    return { part: parts[index], index: index, local: scaled - index };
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
    const spray = smooth(clamp01((t - 0.08) / 0.12));
    const machine = smooth(clamp01((t - 0.22) / 0.13));
    const balance = smooth(clamp01((t - 0.36) / 0.12));
    const shown = showcaseAt(t);
    const showLocal = shown ? shown.local : 0;
    const showSpray = shown && !shown.part.balance ? smooth(clamp01(showLocal / 0.4)) : 0;
    const showFinish = shown && !shown.part.balance ? smooth(clamp01((showLocal - 0.34) / 0.4)) : 0;
    const inShaft = t < SHOW_T;

    metal.color.setRGB(0.49, 0.5, 0.52);
    metal.roughness = 0.66 - machine * 0.18;
    metal.envMapIntensity = 0.7 + machine * 0.35;
    const coatGrow = inShaft ? 0.04 + spray * 0.96 : 0;
    coat.scale.set(0.96 + spray * 0.08, coatGrow, 0.96 + spray * 0.08);
    coat.visible = inShaft && spray > 0.02;
    coatMat.roughness = 0.94 - machine * 0.9;
    coatMat.metalness = 0.55 + machine * 0.45;
    coatMat.envMapIntensity = 0.35 + machine * 1.55;
    coatMat.color.setRGB(0.58 + machine * 0.3, 0.6 + machine * 0.3, 0.63 + machine * 0.28);
    ember.intensity = inShaft && t < 0.24 ? spray * 1.4 : 0;
    const shaftSpray = inShaft && t > 0.09 && t < 0.24;
    const partSpray = !!(shown && !shown.part.balance && showLocal < 0.46);
    gun.visible = shaftSpray || partSpray;
    const pass = 0.5 - 0.5 * Math.cos(Math.min(1, spray) * Math.PI);
    const focusX = -1.02 + pass * 0.62;
    if (shaftSpray) {
      gun.position.set(focusX + 0.78, 0.55, 0.78);
      gun.lookAt(focusX, 0.28, 0);
      aimPoint.set(focusX, 0.32, 0);
    } else if (partSpray) {
      aimPoint.copy(shown.part.view).multiplyScalar(0.15);
      if (shown.part.bore) aimPoint.set(0.15, 0.02, 0);
      gun.position.set(aimPoint.x + 0.15, aimPoint.y + 0.42, aimPoint.z + 0.72);
      gun.lookAt(aimPoint);
    }
    tool.visible = (inShaft && t > 0.23 && t < 0.37) || (!!shown && !shown.part.balance && showLocal > 0.32 && showLocal < 0.78);
    if (inShaft) tool.position.set(-1.2 + machine * 0.9, 0.4, 0);
    else if (tool.visible) tool.position.set(0.35 - showFinish * 0.7, 0.08, 0.32);
    rotor.visible = inShaft;
    bed.visible = inShaft;
    showcase.visible = !inShaft;
    balancer.visible = inShaft && t > 0.37 && t < 0.55;
    const firstRun = smooth(clamp01((t - 0.36) / 0.08));
    const checkRun = smooth(clamp01((t - 0.48) / 0.06));
    rotor.rotation.x = spray * 4 + machine * 8 + firstRun * 8 + checkRun * 6;
    ember.position.set(t > 0.23 ? tool.position.x - 0.15 : focusX, 0.36, 0.12);
    if (balancer.visible) {
      balancer.traverse(function (child) {
        if (child.userData.roller) child.rotation.x = rotor.rotation.x * 3.6;
      });
    }
    const fitL = smooth(clamp01((t - 0.42) / 0.06));
    const fitR = smooth(clamp01((t - 0.45) / 0.06));
    weightL.visible = inShaft && t > 0.41 && t < 0.56;
    weightR.visible = inShaft && t > 0.44 && t < 0.56;
    weightL.position.set(0.12, 0.42 + (1 - fitL) * 0.38, 0.32);
    weightR.position.set(0.85, 0.34 + (1 - fitR) * 0.36, 0.2);
    for (let p = 0; p < parts.length; p += 1) {
      const part = parts[p];
      const active = shown && shown.index === p;
      part.group.visible = !!active;
      if (!active) continue;
      if (part.balance) part.group.rotation.x = showLocal * 16;
      else if (part.spin) part.group.rotation.x = showLocal * 5;
      else part.group.rotation.x = 0;
      const radius = 0.92 + showSpray * 0.12 - (part.bore ? showFinish * 0.07 : 0);
      part.wear.scale.setScalar(radius);
      if (part.balance) {
        part.group.traverse(function (child) {
          if (child.userData.roller) child.rotation.x = part.group.rotation.x * 3;
        });
      }
    }
    if (shown && shown.part.bronze) {
      showCoat.color.setRGB(0.62 + showFinish * 0.12, 0.42 + showFinish * 0.08, 0.24);
      showCoat.roughness = 0.5 - showFinish * 0.32;
      showCoat.metalness = 0.84;
      showCoat.envMapIntensity = 0.65 + showFinish * 0.45;
    } else if (shown) {
      showCoat.color.setRGB(0.52 + showFinish * 0.3, 0.54 + showFinish * 0.3, 0.56 + showFinish * 0.3);
      showCoat.roughness = 0.94 - showFinish * 0.86;
      showCoat.metalness = 0.55 + showFinish * 0.45;
      showCoat.envMapIntensity = 0.4 + showFinish * 1.45;
    }

    const time = performance.now() * 0.001;
    const sprayOn = shaftSpray || partSpray;
    const chipsOn = inShaft && !sprayOn && t > 0.24 && t < 0.38;
    const sprayAmount = shaftSpray ? spray : showSpray;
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
      const showBalance = (inShaft && t > 0.38 && t < 0.55) || !!(shown && shown.part.balance);
      const finishing = inShaft && t > 0.23 && t < 0.37;
      const dwell = smooth(clamp01((t - 0.43) / 0.04)) * (1 - smooth(clamp01((t - 0.5) / 0.04)));
      const balancingPart = shown && shown.part.balance;
      const drop = balancingPart ? smooth(clamp01((showLocal - 0.2) / 0.55)) : 0;
      const rpm = balancingPart
        ? Math.round((980 + showLocal * 620) / 10) * 10
        : Math.round((820 + 680 * firstRun * (1 - dwell * 0.65) + 240 * checkRun) / 10) * 10;
      const gramsL = (balancingPart ? 16.4 * (1 - drop * 0.96) : 24.8 * (1 - fitL * 0.97)).toFixed(1);
      const gramsR = (balancingPart ? 9.2 * (1 - drop * 0.94) : 13.6 * (1 - fitR * 0.95)).toFixed(1);
      const mode = balancingPart ? "ib" + rpm + gramsL : shown ? "p" + shown.index : sprayOn ? "s" : finishing ? "f" : showBalance ? "b" + rpm + gramsL + gramsR : "";
      readout.hidden = !(sprayOn || finishing || showBalance || shown);
      if (mode !== readoutCache) {
        readoutCache = mode;
        readout.classList.toggle("is-label", !showBalance && !finishing);
        const unit = document.getElementById("rf-unit");
        if (unit) unit.textContent = finishing ? "µm" : "RPM";
        const kicker = document.getElementById("rf-kicker");
        const figure = document.getElementById("rf-figure");
        const lines = document.getElementById("rf-lines");
        if (kicker) {
          kicker.textContent = showBalance ? "Horizontal balancer" : finishing ? "Finishing" : shown ? shown.part.title : "Thermal Arc Spray";
        }
        if (showBalance && figure && lines) {
          figure.textContent = rpm.toLocaleString("en-US");
          lines.textContent = "L  " + gramsL + " g   @  214°\nR  " + gramsR + " g   @   47°";
        } else if (finishing && lines) {
          if (figure) figure.textContent = "+20";
          lines.textContent = "Seal clearance";
        }
      }
    }
    let line = STORIES[0][1];
    if (shown) line = shown.part.line;
    else for (let s = 0; s < STORIES.length; s += 1) if (t >= STORIES[s][0]) line = STORIES[s][1];
    if (story && story.textContent !== line) story.textContent = line;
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
