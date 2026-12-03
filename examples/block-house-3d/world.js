// Shared world for the block-house films: renderer, sky/lights, reference-textured
// block houses, street props, a stickman factory and a frame-by-frame driver.
// Films import this module and only add their own actors, camera and timing.
// Realistic pass: PBR materials (normal + roughness maps), physical sky,
// image-based lighting, ACES tone mapping, ambient occlusion, haze.
// Add ?style=toon to the URL for the old flat look with outlines.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const params = new URLSearchParams(location.search);
const RENDER_MODE = params.has('render');
export const TOON = params.get('style') === 'toon';
const W = Number(params.get('w') || 1280);
const H = Number(params.get('h') || 720);

// ---------------------------------------------------------------- renderer
export const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(RENDER_MODE ? W : innerWidth, RENDER_MODE ? H : innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = TOON ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;
document.body.appendChild(renderer.domElement);

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(38, renderer.domElement.width / renderer.domElement.height, 0.1, 2000);

// ------------------------------------------------------------ sky + light
// late-afternoon sun, low and warm, coming from behind the camera's left
const SUN_ELEV = 26, SUN_AZIM = 315;
export const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - SUN_ELEV), THREE.MathUtils.degToRad(SUN_AZIM));

export const sun = new THREE.DirectionalLight('#ffe2bd', TOON ? 2.4 : 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 30, bottom: -30, near: 1, far: 140 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
sun.shadow.radius = 3;
scene.add(sun, sun.target);

export let sky = null;
if (TOON) {
  scene.background = new THREE.Color('#a9cfe3');
  scene.fog = new THREE.Fog('#a9cfe3', 30, 90);
  scene.add(new THREE.HemisphereLight('#dff1ff', '#8a7a66', 1.6));
} else {
  sky = new Sky();
  sky.scale.setScalar(1500);
  const u = sky.material.uniforms;
  u.turbidity.value = 6;
  u.rayleigh.value = 1.6;
  u.mieCoefficient.value = 0.006;
  u.mieDirectionalG.value = 0.85;
  u.sunPosition.value.copy(sunDir);
  scene.add(sky);

  // image-based lighting from the same sky (bounce light + window reflections)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const skyScene = new THREE.Scene();
  const skyCopy = new Sky();
  skyCopy.scale.setScalar(1500);
  skyCopy.material.uniforms = THREE.UniformsUtils.clone(u);
  skyScene.add(skyCopy);
  scene.environment = pmrem.fromScene(skyScene, 0, 0.1, 2000).texture;
  scene.environmentIntensity = 0.4;
  scene.fog = new THREE.FogExp2('#d9dcd8', 0.0065); // atmospheric haze
}

// ---------------------------------------------------------------- textures
const manager = new THREE.LoadingManager();
const loader = new THREE.TextureLoader(manager);
const texCache = {};
export function tex(name, rx = 1, ry = 1, color = true) {
  const key = `${name}:${rx}:${ry}`;
  if (!texCache[key]) {
    const base = texCache[name] || (texCache[name] = loader.load(`./textures/${name}.png`));
    const t = base.clone();
    t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    t.userData = { name, rx, ry };
    texCache[key] = t;
  }
  return texCache[key];
}
// A material from one reference-cut texture; its _normal/_rough maps follow along.
export function mat(map, { tint = '#ffffff', normal = 1 } = {}) {
  if (TOON) return new THREE.MeshLambertMaterial({ map, color: tint });
  const m = new THREE.MeshStandardMaterial({ map, color: tint, roughness: 1, metalness: 0 });
  const { name, rx, ry } = map.userData || {};
  if (name) {
    m.normalMap = tex(`${name}_normal`, rx, ry, false);
    m.normalScale.set(normal, normal);
    m.roughnessMap = tex(`${name}_rough`, rx, ry, false);
  } else {
    m.roughness = 0.9;
  }
  return m;
}
export const solid = (color, roughness = 0.85, metalness = 0, extra = {}) =>
  TOON ? new THREE.MeshLambertMaterial({ color, ...extra }) : new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

const outlineMat = new THREE.LineBasicMaterial({ color: '#2a2320' });
export function outline(mesh) {
  if (TOON) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 30), outlineMat));
  return mesh;
}
export function shadowed(m) { m.castShadow = true; m.receiveShadow = true; return m; }

// deterministic random
let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

// ------------------------------------------------------------------ houses
// Wall textures are ~2 m per repeat; the facade is stretched once over the front.
// A small per-house tint keeps repeated textures from looking copy-pasted.
const HOUSE_TINTS = ['#ffffff', '#fff1ea', '#f2f5ff', '#fff8e6', '#f4ffef', '#f3eee6'];
const ROOF_TINTS = ['#ffffff', '#e8d6cf', '#d9cfc8', '#fff0e8', '#cfc6c0'];

function gableHouse({ w, h, d, facade, wall, roofRise = 0.45 }) {
  const g = new THREE.Group();
  const tint = pick(HOUSE_TINTS);
  const side = mat(tex(wall, d / 2, h / 2), { tint });
  const front = mat(tex(wall, w / 2, h / 2), { tint });
  const face = mat(tex(facade), { tint });
  // BoxGeometry face order: +x, -x, +y, -y, +z (front), -z (back)
  const body = outline(shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, front, front, face, front])));
  body.position.y = h / 2;
  g.add(body);

  // gable triangles (front/back), wall texture
  const rise = w * roofRise;
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rise)]);
  const triGeo = new THREE.ShapeGeometry(tri);
  const uv = triGeo.attributes.uv, pos = triGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 2, pos.getY(i) / 2); // keep wall scale
  const gableMat = mat(tex(wall), { tint });
  gableMat.side = THREE.DoubleSide;
  for (const z of [d / 2, -d / 2]) {
    const m = outline(shadowed(new THREE.Mesh(triGeo, gableMat)));
    m.position.set(0, h, z);
    g.add(m);
  }

  // two roof slabs with overhang
  const slope = Math.hypot(w / 2, rise) + 0.35;
  const angle = Math.atan2(rise, w / 2);
  const roofTop = mat(tex('roof', d / 1.5, slope / 1.5), { tint: pick(ROOF_TINTS), normal: 1.6 });
  const roofEdge = solid('#5e2a1d', 0.8);
  for (const s of [-1, 1]) {
    const slab = outline(shadowed(new THREE.Mesh(
      new THREE.BoxGeometry(slope, 0.18, d + 0.5),
      [roofEdge, roofEdge, roofTop, roofEdge, roofEdge, roofEdge]
    )));
    slab.rotation.z = -s * angle;
    slab.position.set(s * (slope / 2 - 0.35) * Math.cos(angle), h + (slope / 2 - 0.35) * Math.sin(angle) + 0.09, 0);
    g.add(slab);
  }
  // ridge cap
  const ridge = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, d + 0.55), roofEdge));
  ridge.position.y = h + rise + 0.2;
  g.add(ridge);
  // chimney
  const ch = outline(shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.4, 0.6), mat(tex('wall_b', 0.3, 0.7)))));
  ch.position.set(w * 0.22, h + rise * 0.75, -d * 0.2);
  g.add(ch);
  // gutter line under the eaves
  for (const s of [-1, 1]) {
    const gut = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, d + 0.5), solid('#3a3632', 0.5, 0.4)));
    gut.position.set(s * (w / 2 + 0.3), h - 0.12, 0);
    g.add(gut);
  }
  return g;
}

function flatHouse({ w, h, d, facade, wall }) {
  const g = new THREE.Group();
  const tint = pick(HOUSE_TINTS);
  const side = mat(tex(wall, d / 2, h / 2), { tint, normal: 1.4 });
  const front = mat(tex(wall, w / 2, h / 2), { tint, normal: 1.4 });
  const top = solid('#6f6861', 0.95);
  const body = outline(shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, top, mat(tex(facade), { tint }), front])));
  body.position.y = h / 2;
  g.add(body);
  // cornice / parapet
  const cap = outline(shadowed(new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.35, d + 0.3), solid('#e3d8c3', 0.8))));
  cap.position.y = h + 0.17;
  g.add(cap);
  // rooftop AC unit
  const ac = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.9), solid('#b9bcbd', 0.45, 0.6)));
  ac.position.set(-w * 0.2, h + 0.35, -d * 0.15);
  g.add(ac);
  return g;
}

export const houses = []; // { kind, x, frontZ, w, h, side, group }
export const STREET_HALF = 5.5; // houses' fronts sit at z = ±STREET_HALF
function buildRow(sideSign) {
  let x = -36;
  let i = sideSign > 0 ? 1 : 0;
  while (x < 40) {
    const kind = i % 3 === 2 ? 'shop' : 'house';
    const w = kind === 'shop' ? 6 : 4.4 + rnd() * 1.2;
    const h = kind === 'shop' ? 5.8 : 4.2 + rnd() * 1.2;
    const d = 6;
    const wall = kind === 'shop' ? 'wall_b' : 'wall_a';
    const house = kind === 'shop'
      ? flatHouse({ w, h, d, facade: 'facade_b', wall })
      : gableHouse({ w, h, d, facade: 'facade_a', wall, roofRise: 0.35 + rnd() * 0.2 });
    house.position.set(x + w / 2, 0, sideSign * (STREET_HALF + d / 2)); // front (+z) faces the street
    if (sideSign > 0) house.rotation.y = Math.PI;
    scene.add(house);
    houses.push({ kind, x: x + w / 2, frontZ: sideSign * STREET_HALF, w, h, side: sideSign, group: house });
    x += w + 0.4 + rnd() * 0.8;
    i++;
  }
}
buildRow(-1);
buildRow(1);

// ------------------------------------------------------------------ ground
function canvasTex(draw, size = 512, rx = 1, ry = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
}
let gseed = 3;
const grnd = () => ((gseed = (gseed * 16807) % 2147483647) / 2147483647);
const roadTex = canvasTex((g, s) => {
  g.fillStyle = '#6b6b6c'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) { // asphalt grain
    const l = 60 + grnd() * 70;
    g.fillStyle = `rgba(${l},${l},${l + 3},${0.25 + grnd() * 0.3})`;
    g.fillRect(grnd() * s, grnd() * s, 1 + grnd() * 2, 1 + grnd() * 2);
  }
  for (let i = 0; i < 6; i++) { // patches & tyre darkening
    g.fillStyle = `rgba(20,20,22,${0.08 + grnd() * 0.08})`;
    g.beginPath(); g.ellipse(grnd() * s, grnd() * s, 40 + grnd() * 80, 15 + grnd() * 30, 0, 0, 7); g.fill();
  }
  g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(0, s * 0.18, s, s * 0.12); g.fillRect(0, s * 0.7, s, s * 0.12);
  g.fillStyle = 'rgba(236,228,205,0.85)'; g.fillRect(0, s / 2 - 5, s * 0.55, 10);
}, 1024, 20, 1);
const road = new THREE.Mesh(new THREE.PlaneGeometry(160, 7), solid('#ffffff', 0.92, 0, { map: roadTex }));
road.rotation.x = -Math.PI / 2;
road.receiveShadow = true;
scene.add(road);

const paveTex = canvasTex((g, s) => {
  g.fillStyle = '#bdb6a9'; g.fillRect(0, 0, s, s);
  const n = 4, cell = s / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { // each slab slightly different
    const l = -10 + grnd() * 20;
    g.fillStyle = `rgb(${189 + l},${182 + l},${169 + l})`;
    g.fillRect(x * cell + 3, y * cell + 3, cell - 6, cell - 6);
  }
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(80,70,60,${grnd() * 0.15})`; g.fillRect(grnd() * s, grnd() * s, 2, 2); }
}, 256, 80, 2);
for (const s of [-1, 1]) {
  const walk = shadowed(new THREE.Mesh(new THREE.BoxGeometry(160, 0.18, 2.2), solid('#ffffff', 0.9, 0, { map: paveTex })));
  walk.position.set(0, 0.09, s * 4.6);
  scene.add(walk);
  const curb = shadowed(new THREE.Mesh(new THREE.BoxGeometry(160, 0.2, 0.22), solid('#a8a59f', 0.8)));
  curb.position.set(0, 0.1, s * 3.55);
  scene.add(curb);
}
const grass = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), solid('#73864f', 1));
grass.rotation.x = -Math.PI / 2;
grass.position.y = -0.02;
grass.receiveShadow = true;
scene.add(grass);

// ------------------------------------------------------------ street props
const lampDark = solid('#25292b', 0.4, 0.7);
export const lamps = []; // { x, z, glass, group }
const lampGlassBase = solid('#fff1c9', 0.3, 0, TOON ? { emissive: '#6b5a2a' } : { emissive: '#ffcf7a', emissiveIntensity: 0.4 });
for (let x = -32; x < 40; x += 10) {
  for (const s of [-1, 1]) {
    const lamp = new THREE.Group();
    const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 12), lampDark)); pole.position.y = 1.8;
    const base = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.4, 12), lampDark)); base.position.y = 0.2;
    const glass = lampGlassBase.clone();
    const head = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, 0.4), glass)); head.position.y = 3.72;
    const cap = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.25, 4), lampDark)); cap.position.y = 4.05; cap.rotation.y = Math.PI / 4;
    lamp.add(pole, base, head, cap);
    lamp.position.set(x + (s > 0 ? 5 : 0), 0.18, s * 3.85);
    scene.add(lamp);
    lamps.push({ x: lamp.position.x, z: lamp.position.z, glass, group: lamp });
  }
}

// trees: trunk + a cluster of low-poly leaf blobs
const bark = solid('#5a4433', 0.95);
const leafMats = ['#4f6f35', '#5d7d3c', '#46652f', '#66843f'].map((c) => solid(c, 0.85, 0, { flatShading: true }));
function tree(x, z, sc = 1) {
  const t = new THREE.Group();
  const trunk = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 2.4, 8), bark)); trunk.position.y = 1.2;
  t.add(trunk);
  for (let i = 0; i < 10; i++) {
    const b = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 + rnd() * 0.4, 2), pick(leafMats)));
    b.position.set((rnd() - 0.5) * 1.6, 2.6 + rnd() * 1.4, (rnd() - 0.5) * 1.6);
    b.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    t.add(b);
  }
  t.scale.setScalar(sc);
  t.position.set(x, 0.18, z);
  scene.add(t);
}
for (let x = -27; x < 40; x += 10) { tree(x, -3.95, 0.9 + rnd() * 0.25); tree(x + 5, 3.95, 0.9 + rnd() * 0.25); }

// parked cars (blocks): body, cabin, glass, wheels
const glassMat = solid('#1d2730', 0.08, 0.2);
const tyre = solid('#161616', 0.9);
const rim = solid('#9a9da0', 0.3, 0.9);
export const cars = []; // { group, paint, glass, cabin, glassMesh, color }
export function car(x, z, color, flip = false) {
  const c = new THREE.Group();
  const paint = solid(color, 0.3, 0.35);
  const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.75, 1.75), paint)); body.position.y = 0.62;
  const cabin = shadowed(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.62, 1.6), paint)); cabin.position.set(-0.2, 1.3, 0);
  const gm = glassMat.clone();
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.46, 1.63), gm); glass.position.set(-0.2, 1.32, 0);
  const lights = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 1.4), solid('#fff6dc', 0.2, 0, { emissive: '#ffeebb', emissiveIntensity: 0.2 }));
  lights.position.set(2.06, 0.75, 0);
  c.add(body, cabin, glass, lights);
  for (const [wx, wz] of [[1.35, 0.82], [-1.35, 0.82], [1.35, -0.82], [-1.35, -0.82]]) {
    const wheel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 18), tyre));
    wheel.rotation.x = Math.PI / 2; wheel.position.set(wx, 0.36, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.27, 12), rim);
    hub.rotation.x = Math.PI / 2; hub.position.copy(wheel.position);
    c.add(wheel, hub);
  }
  c.position.set(x, 0, z);
  if (flip) c.rotation.y = Math.PI;
  scene.add(c);
  const rec = { group: c, paint, glass: gm, cabin, glassMesh: glass, color };
  cars.push(rec);
  return rec;
}
car(-16, 2.55, '#8c1f1f');
car(-3, 2.55, '#2c4a6b', true);
car(9, 2.55, '#d8d4c8');
car(22, -2.55, '#3b5d3e');
car(30, 2.55, '#202326', true);

// ---------------------------------------------------------------- stickman
// A stickman made of capsules. Limbs are pivots at the hip/shoulder.
// ring: 'side' = outline seen in profile (walk-by shots), 'front' = outline around the face
export function makeStickman({ body = '#141414', skin = '#f4f4f2', ring = 'side' } = {}) {
  const ink = solid(body, 0.6);
  const limb = (len, r = 0.07) => {
    const pivot = new THREE.Group();
    const m = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 8), ink));
    m.position.y = -len / 2;
    pivot.add(m);
    return pivot;
  };
  const group = new THREE.Group();
  const torso = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.75, 4, 8), ink)); torso.position.y = 1.25;
  const neck = new THREE.Group(); neck.position.y = 1.72; // head pivot
  const head = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 20), solid(skin, 0.5)));
  head.position.y = 0.28;
  if (ring) { // outline ring seen in profile; the face (+z) stays forward
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 32), ink);
    if (ring === 'side') r.rotation.y = Math.PI / 2;
    head.add(r);
  }
  neck.add(head);
  const legs = [limb(0.8), limb(0.8)];
  const arms = [limb(0.65), limb(0.65)];
  legs.forEach((l, i) => { l.position.set(0, 0.88, 0); group.add(l); });
  arms.forEach((a, i) => { a.position.set(0, 1.6, 0); group.add(a); });
  group.add(torso, neck);
  scene.add(group);
  return { group, torso, neck, head, legs, arms, ink };
}

// walk / run cycle: phase in radians, amp 0.6 = walk, 1.1 = run
export function stride(man, phase, amp = 0.6) {
  const s = Math.sin(phase);
  man.legs[0].rotation.x = s * amp;
  man.legs[1].rotation.x = -s * amp;
  man.arms[0].rotation.x = -s * amp * 0.85;
  man.arms[1].rotation.x = s * amp * 0.85;
}

// ------------------------------------------------------------ post effects
let composer = null;
if (!TOON) {
  const { width, height } = renderer.domElement;
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(width, height, { samples: 4, type: THREE.HalfFloatType }));
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, width, height);
  ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.5, scale: 1.2 });
  ao.blendIntensity = 0.85;
  composer.addPass(ao);
  composer.addPass(new OutputPass());
}

// ---------------------------------------------------------------- helpers
export const ease = (t) => t * t * (3 - 2 * t);
export const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const lerp = (a, b, t) => a + (b - a) * t;
// smooth pseudo-handheld shake in [-1, 1]
export const shake = (t, f) => Math.sin(t * 1.3 * f) * 0.6 + Math.sin(t * 2.9 * f + 1.7) * 0.3 + Math.sin(t * 5.3 * f + 0.4) * 0.1;

// keep the shadow box centred on the action
export function aimSun(x) {
  sun.target.position.set(x, 0, 0);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 70);
}

export function render() {
  if (composer) composer.render(); else renderer.render(scene, camera);
}

const ready = new Promise((resolve) => {
  manager.onLoad = () => {
    for (const k in texCache) texCache[k].needsUpdate = true; // clones made before load
    resolve();
  };
});

// Register a film: renderAt(t) draws the frame at time t (seconds).
// render.mjs drives it frame by frame; in a normal browser tab it plays live.
export function run(renderAt, duration, { audio } = {}) {
  window.renderAt = renderAt;
  window.DURATION = duration;
  window.AUDIO = audio || null;
  window.ready = ready;
  if (RENDER_MODE) return;
  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight);
    composer?.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  });
  ready.then(() => {
    let start = performance.now();
    let player = null;
    if (audio) {
      player = new Audio(audio);
      addEventListener('click', () => { player.currentTime = 0; player.play(); start = performance.now(); });
    }
    const loop = () => {
      renderAt(((performance.now() - start) / 1000) % duration);
      requestAnimationFrame(loop);
    };
    loop();
  });
}
