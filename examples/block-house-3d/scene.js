// Demo film: a stickman strolls down the block-house street, the camera
// tracks beside him and then cranes up. Open index.html (or ?film=street).
import { camera, makeStickman, stride, ease, clamp01, lerp, shake, aimSun, render, run, TOON } from './world.js';

const DURATION = 10;
const man = makeStickman();
man.group.rotation.y = Math.PI / 2; // walks toward +x

function renderAt(t) {
  // stickman walks along the far sidewalk, in front of the houses
  const walkX = lerp(-14, 8, t / DURATION);
  const phase = t * 2 * Math.PI * 1.6;
  man.group.position.set(walkX, 0.18 + Math.abs(Math.sin(phase)) * 0.06, -4.4);
  stride(man, phase);

  // low tracking shot beside him -> crane up to a high street view
  const k = ease(clamp01((t - 5.5) / 4.5));
  const hand = TOON ? 0 : 0.035;
  camera.position.set(
    walkX + lerp(-3.5, -9, k) + shake(t, 1) * hand,
    lerp(1.5, 11, k) + shake(t + 10, 1.2) * hand,
    lerp(1.8, 2.5, k)
  );
  camera.lookAt(walkX + lerp(1.5, 7, k), lerp(1.4, 0.5, k) + shake(t + 20, 0.8) * hand, lerp(-5.5, -3, k));
  aimSun(walkX + 4);
  render();
}

run(renderAt, DURATION);
