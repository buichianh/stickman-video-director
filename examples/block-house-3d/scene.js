// Block-house street: every building is boxes + a prism roof,
// and every surface uses a texture cut from the reference (textures/*.png).
import * as THREE from 'three';

const params = new URLSearchParams(location.search);
const RENDER_MODE = params.has('render');
const W = Number(params.get('w') || 1280);
const H = Number(params.get('h') || 720);
const DURATION = 10; // seconds

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(RENDER_MODE ? W : innerWidth, RENDER_MODE ? H : innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9cfe3');
scene.fog = new THREE.Fog('#a9cfe3', 30, 90);

const camera = new THREE.PerspectiveCamera(40, renderer.domElement.width / renderer.domElement.height, 0.1, 200);

scene.add(new THREE.HemisphereLight('#dff1ff', '#8a7a66', 1.6));
const sun = new THREE.DirectionalLight('#fff2dc', 2.4);
sun.position.set(-18, 30, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 25, bottom: -25, near: 1, far: 100 });
sun.shadow.bias = -0.0005;
scene.add(sun);
scene.add(sun.target);

// ---------------------------------------------------------------- textures
const manager = new THREE.LoadingManager();
const loader = new THREE.TextureLoader(manager);
const texCache = {};
function tex(name, rx = 1, ry = 1) {
  const key = `${name}:${rx}:${ry}`;
  if (!texCache[key]) {
    const base = texCache[name] || (texCache[name] = loader.load(`./textures/${name}.png`));
    const t = base.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    base.colorSpace = THREE.SRGBColorSpace;
    texCache[key] = t;
  }
  return texCache[key];
}
const mat = (map) => new THREE.MeshLambertMaterial({ map });
const outlineMat = new THREE.LineBasicMaterial({ color: '#2a2320' });
function outline(mesh) {
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 30), outlineMat));
  return mesh;
}
function shadowed(m) { m.castShadow = true; m.receiveShadow = true; return m; }

// ------------------------------------------------------------------ houses
// Wall textures are ~2 m per repeat; the facade is stretched once over the front.
function gableHouse({ w, h, d, facade, wall, roofRise = 0.45 }) {
  const g = new THREE.Group();
  const side = mat(tex(wall, d / 2, h / 2));
  const front = mat(tex(wall, w / 2, h / 2));
  const face = mat(tex(facade));
  // BoxGeometry face order: +x, -x, +y, -y, +z (front), -z (back)
  const body = outline(shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, front, front, face, front])));
  body.position.y = h / 2;
  g.add(body);

  // gable triangles (front/back), wall texture
  const rise = w * roofRise;
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rise)]);
  const triGeo = new THREE.ShapeGeometry(tri);
  // map UVs so the wall texture keeps its scale
  const uv = triGeo.attributes.uv, pos = triGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 2, pos.getY(i) / 2);
  const gableMat = mat(tex(wall));
  gableMat.side = THREE.DoubleSide;
  for (const z of [d / 2, -d / 2]) {
    const m = outline(shadowed(new THREE.Mesh(triGeo, gableMat)));
    m.position.set(0, h, z);
    g.add(m);
  }

  // two roof slabs
  const slope = Math.hypot(w / 2, rise) + 0.35;
  const angle = Math.atan2(rise, w / 2);
  const roofTop = mat(tex('roof', d / 1.5, slope / 1.5));
  const roofEdge = new THREE.MeshLambertMaterial({ color: '#6b2e20' });
  for (const s of [-1, 1]) {
    const slab = outline(shadowed(new THREE.Mesh(
      new THREE.BoxGeometry(slope, 0.18, d + 0.5),
      [roofEdge, roofEdge, roofTop, roofEdge, roofEdge, roofEdge]
    )));
    slab.rotation.z = -s * angle;
    slab.position.set(s * (slope / 2 - 0.35) * Math.cos(angle), h + (slope / 2 - 0.35) * Math.sin(angle) + 0.09, 0);
    g.add(slab);
  }
  // chimney
  const ch = outline(shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.4, 0.6), mat(tex('wall_b', 0.3, 0.7)))));
  ch.position.set(w * 0.22, h + rise * 0.75, -d * 0.2);
  g.add(ch);
  return g;
}

function flatHouse({ w, h, d, facade, wall }) {
  const g = new THREE.Group();
  const side = mat(tex(wall, d / 2, h / 2));
  const front = mat(tex(wall, w / 2, h / 2));
  const top = new THREE.MeshLambertMaterial({ color: '#7d7268' });
  const body = outline(shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, top, mat(tex(facade)), front])));
  body.position.y = h / 2;
  g.add(body);
  // cornice / parapet
  const cap = outline(shadowed(new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.35, d + 0.3), new THREE.MeshLambertMaterial({ color: '#e8dcc4' }))));
  cap.position.y = h + 0.17;
  g.add(cap);
  return g;
}

// deterministic random
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const STREET_HALF = 5.5; // houses' fronts sit at z = ±STREET_HALF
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
    // front (+z) faces the street
    house.position.set(x + w / 2, 0, sideSign * (STREET_HALF + d / 2));
    if (sideSign > 0) house.rotation.y = Math.PI;
    scene.add(house);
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
  return t;
}
const roadTex = canvasTex((g, s) => {
  g.fillStyle = '#5d5d61'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; g.fillRect(Math.random() * s, Math.random() * s, 3, 3); }
  g.fillStyle = '#efe7cf'; g.fillRect(0, s / 2 - 6, s * 0.55, 12);
}, 512, 20, 1);
const road = new THREE.Mesh(new THREE.PlaneGeometry(160, 7), mat(roadTex));
road.rotation.x = -Math.PI / 2;
road.receiveShadow = true;
scene.add(road);

const paveTex = canvasTex((g, s) => {
  g.fillStyle = '#c9c2b4'; g.fillRect(0, 0, s, s);
  g.strokeStyle = '#a39b8c'; g.lineWidth = 6;
  for (let i = 0; i <= s; i += s / 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.stroke(); }
}, 256, 80, 2);
for (const s of [-1, 1]) {
  const walk = shadowed(new THREE.Mesh(new THREE.BoxGeometry(160, 0.2, 2.2), mat(paveTex)));
  walk.position.set(0, 0.1, s * 4.6);
  scene.add(walk);
}
const grass = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: '#8fa86a' }));
grass.rotation.x = -Math.PI / 2;
grass.position.y = -0.02;
grass.receiveShadow = true;
scene.add(grass);

// street lamps (pure blocks, no texture)
for (let x = -32; x < 40; x += 10) {
  for (const s of [-1, 1]) {
    const lamp = new THREE.Group();
    const dark = new THREE.MeshLambertMaterial({ color: '#2f3336' });
    const pole = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.15, 3.6, 0.15), dark)); pole.position.y = 1.8;
    const head = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), new THREE.MeshLambertMaterial({ color: '#ffe7a3', emissive: '#6b5a2a' })));
    head.position.y = 3.7;
    lamp.add(pole, head);
    lamp.position.set(x + (s > 0 ? 5 : 0), 0, s * 3.8);
    scene.add(lamp);
  }
}

// ---------------------------------------------------------------- stickman
const ink = new THREE.MeshLambertMaterial({ color: '#141414' });
function limb(len, r = 0.07) {
  const pivot = new THREE.Group();
  const m = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 8), ink));
  m.position.y = -len / 2;
  pivot.add(m);
  return pivot;
}
const man = new THREE.Group();
const torso = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.75, 4, 8), ink)); torso.position.y = 1.25;
const head = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16), new THREE.MeshLambertMaterial({ color: '#fafafa' })));
head.position.y = 2.0;
head.add(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 32), ink)).rotation.y = Math.PI / 2;
const legs = [limb(0.8), limb(0.8)];
const arms = [limb(0.65), limb(0.65)];
legs.forEach((l) => { l.position.y = 0.88; man.add(l); });
arms.forEach((a) => { a.position.y = 1.6; man.add(a); });
man.add(torso, head);
man.rotation.y = Math.PI / 2; // walks toward +x
scene.add(man);

// -------------------------------------------------------------- animation
const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const v = new THREE.Vector3();

function renderAt(t) {
  // stickman walks along the far sidewalk, in front of the houses
  const walkX = lerp(-14, 8, t / DURATION);
  const phase = (t * 2 * Math.PI) * 1.6;
  man.position.set(walkX, 0.2 + Math.abs(Math.sin(phase)) * 0.06, -4.4);
  legs[0].rotation.x = Math.sin(phase) * 0.6;
  legs[1].rotation.x = -Math.sin(phase) * 0.6;
  arms[0].rotation.x = -Math.sin(phase) * 0.5;
  arms[1].rotation.x = Math.sin(phase) * 0.5;

  // shot: low tracking shot beside him -> crane up to a high street view
  const k = ease(Math.min(1, Math.max(0, (t - 5.5) / 4.5)));
  camera.position.set(walkX + lerp(-3.5, -9, k), lerp(1.5, 11, k), lerp(1.8, 2.5, k));
  camera.lookAt(walkX + lerp(1.5, 7, k), lerp(1.4, 0.5, k), lerp(-5.5, -3, k));

  sun.position.set(walkX - 18, 30, 14);
  sun.target.position.set(walkX, 0, 0);
  renderer.render(scene, camera);
}

window.renderAt = renderAt;
window.DURATION = DURATION;
window.ready = new Promise((resolve) => {
  manager.onLoad = () => {
    // clones made before load need their image refreshed
    for (const k in texCache) texCache[k].needsUpdate = true;
    resolve();
  };
});

if (!RENDER_MODE) {
  const start = performance.now();
  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  });
  window.ready.then(() => {
    const loop = () => {
      renderAt(((performance.now() - start) / 1000) % DURATION);
      requestAnimationFrame(loop);
    };
    loop();
  });
}
