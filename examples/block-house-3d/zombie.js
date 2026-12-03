// "Thị trấn yên bình nhất" — 1-minute zombie short on the block-house street.
// Every narration line starts with a fast snap-zoom onto its subject.
// Line start times come from audio/timings.json (python3 align.py).
import * as THREE from 'three';
import {
  scene, camera, renderer, sun, sunDir, sky, lamps, cars, houses, solid, shadowed,
  makeStickman, stride, ease, clamp01, lerp, shake, aimSun, render, run, TOON,
} from './world.js';

const timing = await (await fetch('./audio/timings.json')).json();
const S = timing.starts;                 // S[i] = start of narration line i (0-based)
const D = timing.audioDuration + 2.6;    // film length: narration + tail
const BASE_EXPOSURE = renderer.toneMappingExposure;

// ============================================================ set dressing
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SIDEWALK_Y = 0.18;

// L1: a front door left ajar (house at x≈-16)
const door = new THREE.Group();
{
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 1.92), new THREE.MeshBasicMaterial({ color: '#050505' }));
  hole.position.set(-16.69, 1.46, -5.488);
  scene.add(hole);
  const slab = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.94, 1.92, 0.05), solid('#6a4224', 0.7)));
  slab.position.set(0.47, 0, 0.03);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), solid('#d4b25a', 0.3, 0.9));
  knob.position.set(0.82, -0.05, 0.07);
  slab.add(knob);
  door.add(slab);
  door.position.set(-17.16, 1.46, -5.48); // hinge on the left edge
  scene.add(door);
}

// two far-side lamps stand right in front of the bakery and the shop: move them
for (const [from, to] of [[-22, -19.6], [-2, 1.2]]) {
  const l = lamps.find((q) => q.z < 0 && Math.abs(q.x - from) < 0.1);
  l.group.position.x = l.x = to;
}
// clear the run to the car: no lamp at x=8, no tree at x=13 on the far side
lamps.find((q) => q.z < 0 && Math.abs(q.x - 8) < 0.1).group.visible = false;
scene.children.filter((o) => Math.abs(o.position.x - 13) < 0.3 && Math.abs(o.position.z + 3.95) < 0.05).forEach((o) => (o.visible = false));

// L2: the first street lamp to die (far side, x = -12)
const deadLamp = lamps.find((l) => l.z < 0 && Math.abs(l.x + 12) < 0.1);

// L6/L13/L14: the red car, moved to the far curb; see-through cabin with a key in the door
const red = cars.find((c) => c.color === '#8c1f1f');
const CAR = v3(16.5, 0, -2.55);
red.group.position.copy(CAR);
red.group.rotation.y = 0;               // nose toward +x, driver side (-z) on the sidewalk
red.cabin.visible = false;
Object.assign(red.glass, { transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false, envMapIntensity: 0.25 });
{
  const roof = shadowed(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 1.6), red.paint));
  roof.position.set(-0.2, 1.58, 0);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 24), solid('#111', 0.5));
  wheel.position.set(-0.35, 1.2, -0.4);
  wheel.rotation.y = Math.PI / 2;
  red.group.add(roof, wheel);
}
const KEY = v3(CAR.x - 0.2, 0.92, CAR.z - 0.9);
const key = new THREE.Group();
{
  const gold = solid('#d8b04a', 0.25, 1);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.012), gold); blade.position.x = 0.055;
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 16), gold); bow.position.x = -0.02;
  const fob = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.006, 6, 16), gold); ring.position.y = -0.04;
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.012), solid('#c0262b', 0.4)); tag.position.y = -0.12;
  fob.add(ring, tag); fob.position.x = -0.04;
  key.add(blade, bow, fob);
  key.userData.fob = fob;
  key.position.copy(KEY);
  scene.add(key);
}

// L8: three upper windows of the shop at x≈-3.4 — light up, then burst
const WIN_Y = 4.54, WIN_Z = -5.488;
const winX = [-5.2, -3.4, -1.6];
const winMats = winX.map(() => new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0 }));
winX.forEach((x, i) => {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.16), winMats[i]);
  p.position.set(x, WIN_Y, WIN_Z);
  scene.add(p);
});
const shardMat = new THREE.MeshStandardMaterial({ color: '#cfe6ff', roughness: 0.05, metalness: 0.3, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
const shards = [];
{
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 42; i++) {
    const g = new THREE.BufferGeometry().setFromPoints([v3(0, 0, 0), v3(0.06 + r() * 0.1, 0.02, 0), v3(0.02, 0.07 + r() * 0.12, 0)]);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, shardMat);
    m.visible = false;
    scene.add(m);
    const w = winX[i % 3];
    shards.push({ m, p0: v3(w + (r() - 0.5) * 0.7, WIN_Y + (r() - 0.5) * 1.0, WIN_Z + 0.05),
      v: v3((r() - 0.5) * 2.4, 0.6 + r() * 2.2, 1.6 + r() * 3), spin: v3(r() * 9, r() * 9, r() * 9) });
  }
}

// ============================================================== characters
// Bin: classic stickman + headphones + two eyes
const bin = makeStickman({ ring: 'front' });
{
  const head = bin.head;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 8, 24, Math.PI), solid('#222', 0.4));
  const cupMat = solid('#d7353b', 0.35);
  head.add(band);
  for (const sx of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 20), cupMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(sx * 0.26, 0, 0);
    head.add(cup);
  }
  bin.eyes = [-1, 1].map((sx) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), solid('#111', 0.4));
    e.position.set(sx * 0.08, 0.04, 0.225);
    head.add(e);
    return e;
  });
}

// zombies: grey-green, crooked neck, red eyes, arms reaching forward
function makeZombie(scale = 1) {
  const z = makeStickman({ body: '#2f3a2c', skin: '#9fae8c', ring: 'front' });
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff3b1f' }));
    e.position.set(sx * 0.085, 0.03, 0.215);
    z.head.add(e);
  }
  z.group.scale.setScalar(scale);
  z.neck.rotation.z = 0.45;
  return z;
}
const zOwner = makeZombie();          // the bakery owner
const zDoorA = makeZombie(0.95);      // from the shop under the broken windows
const zDoorB = makeZombie(1.03);
const zHouse = makeZombie(0.98);      // from the house with the open door
const zDriver = makeZombie(0.62);     // already in the red car (sitting, so smaller)
const walkers = [zOwner, zDoorA, zDoorB, zHouse];

// ------------------------------------------------------------- blocking
// path: [[t, x, z], ...] -> position at t, heading from the direction of travel
function path(points) {
  const len = [0];
  for (let i = 1; i < points.length; i++) len.push(len[i - 1] + Math.hypot(points[i][1] - points[i - 1][1], points[i][2] - points[i - 1][2]));
  return (t) => {
    let i = 0;
    while (i < points.length - 2 && t > points[i + 1][0]) i++;
    const [t0, x0, z0] = points[i], [t1, x1, z1] = points[i + 1];
    const k = clamp01((t - t0) / (t1 - t0 || 1));
    const moving = t > t0 && t < t1 && (x1 !== x0 || z1 !== z0);
    let hx = x1 - x0, hz = z1 - z0, j = i;
    while (!hx && !hz && j > 0) { j--; hx = points[j + 1][1] - points[j][1]; hz = points[j + 1][2] - points[j][2]; }
    return { x: lerp(x0, x1, k), z: lerp(z0, z1, k), dist: len[i] + (len[i + 1] - len[i]) * k,
      heading: Math.atan2(hx || 1, hz), moving };
  };
}

const STOP = S[9] + 0.35;              // Bin stops (line 10)
const RUN = S[11] + 0.25;              // Bin runs (line 12)
const BIN_STOP_X = 5.0;
const AT_CAR = v3(CAR.x - 0.2, 0, -3.62);
const binPath = path([[0, -21, -4.4], [STOP, BIN_STOP_X, -4.4], [RUN, BIN_STOP_X, -4.4],
  [RUN + 4.6, AT_CAR.x - 1.3, -4.6], [RUN + 5.4, AT_CAR.x, AT_CAR.z], [D, AT_CAR.x, AT_CAR.z]]);

const OWNER_X = -23.1;
const ownerPath = path([[0, OWNER_X, -5.2], [S[4] + 0.8, OWNER_X, -5.2], [S[4] + 2.2, OWNER_X + 0.6, -4.7],
  [STOP - 0.6, BIN_STOP_X - 1.35, -4.6], [RUN + 0.6, BIN_STOP_X - 1.2, -4.6], [D, AT_CAR.x - 3.2, -4.1]]);
const doorAPath = path([[0, -1.6, -5.45], [S[8] + 0.2, -1.6, -5.45], [S[8] + 1.4, -1.4, -4.85], [D, 11.5, -4.75]]);
const doorBPath = path([[0, -1.9, -5.45], [S[8] + 1.2, -1.9, -5.45], [S[8] + 2.4, -1.7, -4.3], [D, 10.6, -4.2]]);
const housePath = path([[0, -16.69, -5.45], [S[8] + 0.5, -16.69, -5.45], [S[8] + 1.6, -16.4, -4.8], [D, -3, -4.6]]);
const paths = [ownerPath, doorAPath, doorBPath, housePath];

// ============================================================ helpers
const outBack = (x) => { const c = 1.6; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const tmp = new THREE.Vector3();
const headPos = (who) => who.head.getWorldPosition(new THREE.Vector3());
function place(who, p, t, stepLen, amp, bob = 0.05) {
  who.group.position.set(p.x, SIDEWALK_Y, p.z);
  who.group.rotation.y = p.heading;
  const phase = (p.dist / stepLen) * Math.PI * 2;
  stride(who, phase, p.moving ? amp : 0);
  if (p.moving) who.group.position.y += Math.abs(Math.sin(phase)) * bob;
}

function inFrame(arr, t, from) { // which shot is active
  let i = -1;
  for (let k = 0; k < arr.length; k++) if (t >= arr[k] - from) i = k;
  return i;
}

// ================================================================== shots
// Each shot returns the framing it holds: { pos, look, fov }. A new line
// snaps from the previous framing to this one in ~0.3 s.
const B = () => bin.group.position;
// look a character in the face: `dist` in front along heading, `side` to its left
function faceCam(who, heading, dist, side, fov) {
  const h = headPos(who);
  const f = v3(Math.sin(heading), 0, Math.cos(heading));
  const l = v3(f.z, 0, -f.x);
  return { pos: h.clone().addScaledVector(f, dist).addScaledVector(l, side).add(v3(0, 0.05, 0)), look: h, fov };
}
const shots = [
  /* 0 open door  */ (t) => ({ pos: v3(-15.4, 1.5, -2.6), look: v3(-16.75, 1.42, -5.5), fov: 34 }),
  /* 1 lamp       */ (t) => ({ pos: v3(-13.5, 2.9, -1.0), look: v3(-12, 3.85, -3.85), fov: 26 }),
  /* 2 Bin        */ (t) => ({ pos: v3(B().x + 2.1, 1.6, -1.9), look: v3(B().x + 0.25, 1.45, -4.4), fov: 30 }),
  /* 3 cafe glass */ (t) => ({ pos: v3(-21.6, 1.3, -2.2), look: v3(OWNER_X, 1.3, -5.3), fov: 36 }),
  /* 4 owner face */ (t) => faceCam(zOwner, zOwner.group.rotation.y, 1.5, 0.35, 24),
  /* 5 car key    */ (t) => ({ pos: v3(KEY.x + 0.85, 1.15, KEY.z - 0.95), look: KEY.clone(), fov: 17 }),
  /* 6 headphones */ (t) => { const h = headPos(bin); return { pos: v3(h.x - 0.6, h.y + 0.1, h.z + 0.8), look: v3(h.x, h.y, h.z + 0.2), fov: 24 }; },
  /* 7 windows    */ (t) => ({ pos: v3(-2.4, 0.9, -1.1), look: v3(-3.4, 4.1, -5.5), fov: 46 }),
  /* 8 feet       */ (t) => { const z = zDoorA.group.position; return { pos: v3(z.x + 1.7, 0.3, -3.4), look: v3(z.x + 0.1, 0.35, z.z), fov: 27 }; },
  /* 9 shadow     */ (t) => ({ pos: v3(B().x + 2.8, 2.6, -2.4), look: v3(B().x + 1.3, 0.25, -4.8), fov: 44 }),
  /* 10 turn      */ (t) => faceCam(bin, Math.PI / 2 + Math.PI * 0.8, 1.2, 0.1, 24),
  /* 11 run       */ (t) => ({ pos: v3(B().x + 1.6, 0.42, B().z + 1.25), look: v3(B().x + 0.2, 0.55, B().z), fov: 34 }),
  /* 12 the car   */ (t) => ({ pos: v3(B().x - 1.7, 0.42, B().z - 0.2), look: v3(CAR.x, 0.95, CAR.z - 0.2), fov: 30 }),
  /* 13 driver    */ (t) => ({ pos: v3(CAR.x - 1.35, 1.42, -4.65), look: v3(CAR.x - 0.65, 1.25, CAR.z - 0.35), fov: 28 }),
  /* 14 crane     */ (t) => ({ pos: v3(B().x - 9.5, 12.5, 4), look: v3(B().x - 1.5, 0.6, -3.4), fov: 42 }),
];
const opening = () => ({ pos: v3(-31, 8.5, 6.5), look: v3(-18, 1.2, -4.5), fov: 44 });
const SNAP_LEAD = 0.08; // snap lands a hair before the first syllable

function framing(i, t) {
  const f = i < 0 ? opening() : shots[i](t);
  const local = i < 0 ? t : t - (S[i] - SNAP_LEAD);
  f.fov *= 1 - 0.07 * clamp01(local / 4); // slow creep-in while the line plays
  return f;
}

function cameraAt(t) {
  const i = inFrame(S, t, SNAP_LEAD);
  const cur = framing(i, t);
  let { pos, look, fov } = cur;
  if (i >= 0) {
    const local = t - (S[i] - SNAP_LEAD);
    const last = i === shots.length - 1;
    const dur = last ? 3.6 : i >= 8 ? 0.24 : 0.36;   // snaps get sharper as it gets scary
    if (local < dur) {
      const prev = framing(i - 1, t);
      const k = last ? ease(local / dur) : outBack(local / dur);
      pos = prev.pos.clone().lerp(pos, k);
      look = prev.look.clone().lerp(look, k);
      fov = lerp(prev.fov, fov, k);
    }
  }
  const hand = TOON ? 0 : t > S[8] ? 0.05 : 0.022;
  camera.position.copy(pos).add(tmp.set(shake(t, 1.1), shake(t + 9, 1.3), shake(t + 4, 0.9)).multiplyScalar(hand));
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.lookAt(look);
}

// ============================================================== timeline
const sunCol = new THREE.Color();
function renderAt(t) {
  const u = t / D;

  // light: sun sinks and reddens, lamps glow harder, then the town goes dark
  sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - lerp(28, 12, u)), THREE.MathUtils.degToRad(lerp(310, 282, u)));
  if (sky) sky.material.uniforms.sunPosition.value.copy(sunDir);
  sun.color.copy(sunCol.set('#ffe2bd').lerp(new THREE.Color('#ff8a4c'), u));
  sun.intensity = (TOON ? 2.4 : 3.2) * lerp(1, 0.55, u);
  const fadeIn = clamp01(t / 0.8), fadeOut = clamp01((D - t) / 1.6);
  renderer.toneMappingExposure = BASE_EXPOSURE * lerp(1, 0.72, u) * fadeIn * fadeOut;

  lamps.forEach((l, i) => {
    const base = lerp(0.4, 1.3, u);
    let off = S[8] + 2 + ((i * 7) % 11) * 0.6; // the rest die one by one after the windows burst
    if (l === deadLamp) off = S[1] + 1.9;
    let on = t < off ? 1 : 0;
    if (l === deadLamp && t > S[1] + 0.9 && t < off) on = Math.sin(t * 47) > 0.1 ? 1 : 0.08; // flicker
    l.glass.emissiveIntensity = base * on;
  });

  // door creaks
  door.rotation.y = -(0.42 + 0.12 * Math.sin(t * 0.9));

  // windows: on, on, on ... burst
  const burst = S[7] + 2.75; // "...rồi vỡ tung"
  winMats.forEach((m, i) => {
    const lit = t > S[7] + 0.5 + i * 0.6;
    m.opacity = lit ? 1 : 0;
    m.color.set(t > burst ? '#0b0b0d' : '#ffd27a');
  });
  for (const s of shards) {
    const dt = t - burst;
    s.m.visible = dt > 0;
    if (dt <= 0) continue;
    const tLand = (s.v.y + Math.sqrt(s.v.y ** 2 + 2 * 9.8 * (s.p0.y - SIDEWALK_Y - 0.01))) / 9.8;
    const k = Math.min(dt, tLand);
    s.m.position.set(s.p0.x + s.v.x * k, s.p0.y + s.v.y * k - 4.9 * k * k, s.p0.z + s.v.z * k);
    s.m.rotation.set(s.spin.x * k, s.spin.y * k, s.spin.z * k);
  }

  // key sways
  key.userData.fob.rotation.z = Math.sin(t * 2.3) * 0.35;

  // Bin
  const bp = binPath(t);
  const running = t > RUN;
  place(bin, bp, t, running ? 2.4 : 1.4, running ? 1.15 : 0.6, running ? 0.12 : 0.05);
  const turn = clamp01((t - S[10] - 0.05) / 0.45) * (1 - clamp01((t - RUN) / 0.2));
  bin.neck.rotation.y = ease(turn) * Math.PI * 0.8;
  const scared = t > S[10] + 0.45 ? 1.7 : 1;
  bin.eyes.forEach((e) => e.scale.setScalar(scared));
  if (t > RUN && bp.x >= AT_CAR.x - 0.01) bin.arms[1].rotation.x = -1.2; // reaches for the door

  // the owner rises behind the bakery glass, then follows Bin
  const op = ownerPath(t);
  const rise = ease(clamp01((t - S[3] - 0.7) / 1.6));
  place(zOwner, op, t, 1.1, 0.35, 0.03);
  zOwner.group.position.y -= (1 - rise) * 2.1; // climbs up out of the ground
  if (t < S[4] + 0.8) zOwner.group.rotation.y = 0; // faces the street while rising

  // the others shuffle out after the windows burst
  [zDoorA, zDoorB, zHouse].forEach((z, i) => {
    place(z, paths[i + 1](t), t, 1.0, 0.32, 0.03);
    z.group.visible = t > [S[8] + 0.1, S[8] + 1.1, S[8] + 0.4][i];
  });
  walkers.forEach((z, i) => {
    const reach = z === zOwner ? rise : 1;
    z.arms[0].rotation.x = lerp(0, -1.35, reach) + Math.sin(t * 2 + i) * 0.08;
    z.arms[1].rotation.x = lerp(0, -1.25, reach) + Math.sin(t * 2.4 + i) * 0.08;
    z.group.rotation.z = Math.sin(t * 1.7 + i) * 0.06; // lurch
  });

  // the driver
  zDriver.group.position.set(CAR.x - 0.75, 0.2, CAR.z - 0.4);
  zDriver.group.rotation.y = Math.PI / 2;
  zDriver.legs.forEach((l) => (l.rotation.x = -1.45));
  zDriver.arms.forEach((a) => (a.rotation.x = -1.2));
  zDriver.neck.rotation.y = ease(clamp01((t - S[13] - 2.0) / 0.5)) * (Math.PI / 2);

  cameraAt(t);
  aimSun(camera.position.x + 4);
  render();
}

run(renderAt, D, { audio: './audio/narration.mp3' });
