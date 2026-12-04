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
  [0, "A worn rotor journal, scored from service."],
  [0.16, "Thermal Arc Spray builds the journal back up."],
  [0.4, "The lathe cuts it smooth and bright."],
  [0.64, "On the horizontal balancer, a correction weight brings it true."],
  [0.86, "Repair and fabricate. Save cost. Reduce downtime."],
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
  const particleCount = saveData ? 24 : narrow ? 42 : 120;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, saveData ? 1 : narrow ? 1.15 : 1.5);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !narrow && !saveData,
    alpha: false,
    powerPreference: "default",
    stencil: false,
  });
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(canvas.clientWidth || 1, canvas.clientHeight || 1, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(0x07090d, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07090d);
  scene.fog = new THREE.Fog(0x07090d, 8, 18);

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
  sky.addColorStop(0, "#6d7c8c");
  sky.addColorStop(0.42, "#242017");
  sky.addColorStop(0.5, "#e08a45");
  sky.addColorStop(0.58, "#14181e");
  sky.addColorStop(1, "#07090d");
  paint.fillStyle = sky;
  paint.fillRect(0, 0, 512, 256);
  paint.fillStyle = "rgba(255,246,236,0.95)";
  paint.fillRect(30, 18, 110, 46);
  paint.fillStyle = "rgba(150,255,236,0.7)";
  paint.fillRect(360, 28, 90, 40);
  const envTex = new THREE.CanvasTexture(envImage);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  scene.environment = pmrem.fromEquirectangular(envTex).texture;
  pmrem.dispose();

  scene.add(new THREE.AmbientLight(0xffffff, 0.22));
  scene.add(new THREE.HemisphereLight(0xd7e4ee, 0x1a120e, 0.45));
  const key = new THREE.DirectionalLight(0xfff3e4, 2.4);
  key.position.set(4, 6, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7ef3e4, 1.3);
  rim.position.set(-4, 2, -3);
  scene.add(rim);
  const ember = new THREE.PointLight(0xff6a2a, 0, 6);
  ember.position.set(0.2, 0.7, 0.4);
  scene.add(ember);

  const metal = new THREE.MeshStandardMaterial({
    color: 0x8b827a,
    metalness: 1,
    roughness: 0.7,
    envMapIntensity: 1.15,
  });
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0xb56a3a,
    metalness: 0.85,
    roughness: 0.48,
    emissive: 0xff5a1f,
    emissiveIntensity: 0.8,
    envMapIntensity: 0.8,
  });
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
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(spec[0], spec[0], spec[1], narrow ? 32 : 56, 1), metal);
    mesh.rotation.z = Math.PI / 2;
    mesh.position.x = spec[2];
    mesh.castShadow = false;
    rotor.add(mesh);
  });
  const keyway = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.045, 0.09), dark);
  keyway.position.set(-0.72, 0.325, 0);
  rotor.add(keyway);

  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.355, 0.78, narrow ? 32 : 48, 1), coatMat);
  coat.rotation.z = Math.PI / 2;
  coat.position.x = -0.72;
  coat.scale.y = 0.02;
  coat.layers.enable(1);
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

  const bed = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 1.1), dark);
  bed.position.y = -0.58;
  scene.add(bed);
  const machineGreen = new THREE.MeshStandardMaterial({ color: 0x1b6b43, metalness: 0.35, roughness: 0.55 });
  const machineYellow = new THREE.MeshStandardMaterial({ color: 0xe0b033, metalness: 0.4, roughness: 0.48 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x5c6570, metalness: 0.15, roughness: 0.72 });
  const rollerMat = new THREE.MeshStandardMaterial({ color: 0xd5dbe3, metalness: 1, roughness: 0.25, envMapIntensity: 1.1 });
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
    { t: 0, p: [1.55, 0.78, 3.55], l: [0.15, 0.02, 0] },
    { t: 0.24, p: [1.05, 0.95, 2.45], l: [-0.2, 0.38, 0.28] },
    { t: 0.5, p: [0.15, 0.58, 2.2], l: [-0.35, 0.06, 0] },
    { t: 0.74, p: [0.25, 0.78, 3.4], l: [0.05, 0.02, 0.1] },
    { t: 1, p: [1.7, 0.68, 3.25], l: [0.2, 0.04, 0] },
  ];
  const reach = narrow ? 1.28 : 1;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (glowRT) {
      const gw = Math.max(2, Math.floor(w * pixelRatio * 0.45));
      const gh = Math.max(2, Math.floor(h * pixelRatio * 0.45));
      glowRT.setSize(gw, gh);
      texel.set(1.4 / gw, 1.4 / gh);
    }
  }

  function heroProgress() {
    const rect = hero.getBoundingClientRect();
    const span = rect.height - window.innerHeight;
    if (span <= 1) return 0;
    return Math.min(1, Math.max(0, -rect.top / span));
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
    if (reach !== 1) {
      camTarget.sub(lookTarget).multiplyScalar(reach).add(lookTarget);
      lookTarget.y += 0.28;
    }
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
  let ratio = pixelRatio;
  let slow = 0;
  let frames = 0;
  const ratioFloor = narrow || saveData ? 0.8 : 1;
  let lockedWidth = window.innerWidth;
  const samples = [];
  window.__rfFrameMs = samples;

  function lockRunway() {
    const view = window.innerHeight || 700;
    hero.style.height = Math.round(view * (narrow ? 3.5 : 4.4)) + "px";
  }

  function apply(t) {
    const spray = smooth(clamp01((t - 0.12) / 0.22));
    const machine = smooth(clamp01((t - 0.4) / 0.22));
    const balance = smooth(clamp01((t - 0.62) / 0.26));
    const polish = smooth(clamp01((t - 0.9) / 0.1));
    const worn = 1 - Math.max(spray * 0.65, machine);

    metal.roughness = 0.72 * worn + 0.42 * spray * (1 - machine) + 0.16 * machine * (1 - polish) + 0.055 * polish;
    metal.color.setRGB(
      0.48 * worn + 0.62 * spray * (1 - polish) + 0.78 * polish,
      0.45 * worn + 0.38 * spray * (1 - polish) + 0.82 * polish,
      0.42 * worn + 0.28 * spray * (1 - polish) + 0.86 * polish,
    );
    const coatGrow = 0.04 + spray * 0.96;
    coat.scale.set(0.94 + spray * 0.1, coatGrow, 0.94 + spray * 0.1);
    coat.visible = spray > 0.02 && polish < 0.85;
    coatMat.emissiveIntensity = (1 - machine) * 1.15 * spray;
    coatMat.roughness = 0.55 - machine * 0.35;
    ember.intensity = machine > 0.2 ? machine * 3.5 : spray * 0.8;
    tool.visible = machine > 0.05 && balance < 0.2;
    tool.position.x = -1.25 + machine * 0.95;
    const spraying = spray > 0.08 && machine < 0.45;
    gun.visible = spraying;
    const pass = 0.5 - 0.5 * Math.cos(Math.min(1, spray) * Math.PI);
    const focusX = -1.02 + pass * 0.62;
    if (spraying) {
      gun.position.set(focusX + 0.78, 0.58, 0.82);
      gun.lookAt(focusX, 0.28, 0);
      aimPoint.set(focusX, 0.32, 0);
    }
    balancer.visible = balance > 0.08 && polish < 0.72;
    const firstRun = smooth(clamp01(balance / 0.38));
    const checkRun = smooth(clamp01((balance - 0.64) / 0.28));
    rotor.rotation.x = spray * 6.2 + machine * 8 + firstRun * 12 + checkRun * 14;
    ember.position.set(machine > 0.2 ? tool.position.x - 0.2 : focusX, 0.4, 0.15);
    if (balancer.visible) {
      balancer.traverse(function (child) {
        if (child.userData.roller) child.rotation.x = rotor.rotation.x * 3.6;
      });
    }
    const fitL = smooth(clamp01((balance - 0.4) / 0.2));
    const fitR = smooth(clamp01((balance - 0.5) / 0.2));
    weightL.visible = balance > 0.28 && polish < 0.75;
    weightR.visible = balance > 0.38 && polish < 0.75;
    weightL.position.set(0.12, 0.48 + (1 - fitL) * 0.42, 0.34);
    weightR.position.set(1.05, 0.36 + (1 - fitR) * 0.4, 0.22);

    const time = performance.now() * 0.001;
    const sprayOn = spraying;
    const chipsOn = !sprayOn && machine > 0.15 && balance < 0.25;
    if (sprayOn) {
      arcCore.getWorldPosition(arcWorld);
      sprayDir.subVectors(aimPoint, arcWorld);
      const reachToPart = sprayDir.length();
      sprayDir.multiplyScalar(1 / Math.max(0.001, reachToPart));
      spraySide.crossVectors(sprayDir, sprayUp).normalize();
      const flick = 1 + Math.sin(time * 90) * 0.14 + Math.sin(time * 160) * 0.07;
      arcCore.scale.setScalar(flick);
      arcHalo.scale.setScalar(1.15 + flick * 0.2);
      arcLight.intensity = 7.5 * flick * spray;
      for (let i = 0; i < particleCount; i += 1) {
        const seed = seeds[i];
        const life = (time * seed.speed + seed.t) % 1;
        const show = spray * (1 - machine * 0.9) * (1 - life * 0.25);
        const cone = life * (0.05 + seed.t * 0.22);
        dummy.position.copy(arcWorld);
        dummy.position.addScaledVector(sprayDir, life * reachToPart);
        dummy.position.addScaledVector(spraySide, Math.cos(seed.spread) * cone);
        dummy.position.y += Math.sin(seed.spread) * cone * 0.65;
        dummy.scale.setScalar(show * (0.28 + (1 - life) * 0.85));
        dummy.updateMatrix();
        sparks.setMatrixAt(i, dummy.matrix);
      }
    } else {
      arcLight.intensity = 0;
      arcCore.scale.setScalar(0.4);
      for (let i = 0; i < particleCount; i += 1) {
        const seed = seeds[i];
        const life = (time * seed.speed + seed.t) % 1;
        const show = chipsOn ? machine * (1 - balance) * (1 - life) : 0;
        dummy.position.set(
          tool.position.x - 0.2 - life * 0.15,
          0.36 - life * life * 0.7,
          Math.sin(seed.spread) * life * 0.28,
        );
        dummy.scale.setScalar(show * (0.4 + (1 - life) * 0.55));
        dummy.updateMatrix();
        sparks.setMatrixAt(i, dummy.matrix);
      }
    }
    sparks.instanceMatrix.needsUpdate = true;

    if (readout) {
      const showBalance = balance > 0.12 && polish < 0.62;
      const dwell = smooth(clamp01((balance - 0.36) / 0.1)) * (1 - smooth(clamp01((balance - 0.6) / 0.12)));
      const rpm = Math.round((780 + 740 * firstRun * (1 - dwell * 0.7) + 280 * checkRun) / 10) * 10;
      const gramsL = (24.8 * (1 - fitL * 0.97)).toFixed(1);
      const gramsR = (13.6 * (1 - fitR * 0.95)).toFixed(1);
      const cache = (sprayOn ? "s" : "") + (showBalance ? "b" + rpm + gramsL + gramsR : "");
      readout.hidden = !(sprayOn || showBalance);
      if (cache !== readoutCache) {
        readoutCache = cache;
        readout.classList.toggle("is-label", sprayOn && !showBalance);
        const kicker = document.getElementById("rf-kicker");
        const figure = document.getElementById("rf-figure");
        const lines = document.getElementById("rf-lines");
        if (kicker) kicker.textContent = showBalance ? "Horizontal balancer" : "Thermal Arc Spray";
        if (showBalance && figure && lines) {
          figure.textContent = rpm.toLocaleString("en-US");
          lines.textContent = "L  " + gramsL + " g   @  214°\nR  " + gramsR + " g   @   47°";
        }
      }
    }
    let nextStory = 0;
    for (let s = 0; s < STORIES.length; s += 1) if (t >= STORIES[s][0]) nextStory = s;
    if (story && nextStory !== storyIndex) {
      storyIndex = nextStory;
      story.textContent = STORIES[nextStory][1];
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
    smoothT += (target - smoothT) * (1 - Math.exp(-7.5 * dt));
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
  window.addEventListener("resize", function () {
    resize();
    if (Math.abs(window.innerWidth - lockedWidth) > 80) {
      lockedWidth = window.innerWidth;
      lockRunway();
    }
  });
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
