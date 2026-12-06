import { gsap } from 'gsap';
import { createStage } from './stage.js';
import { buildCan, labelTexture } from './can.js';
import { fontsReady } from './labels.js';
import { FLAVOURS } from '../data/flavours.js';

export async function mountHeroCan(canvas, flavour, { onReady, spin = true, z = 11, drag = false, flavours = FLAVOURS } = {}) {
  await fontsReady();
  const stage = createStage(canvas, { z });
  const { scene, renderer, camera } = stage;
  const can = buildCan();
  const texW = matchMedia('(max-width: 760px)').matches ? 1024 : 2048;
  can.setLabel(labelTexture(flavour, texW, renderer));
  const pivot = can.group;
  pivot.rotation.set(0.06, -0.2, -0.08); // the flavour name sits square to the camera
  scene.add(pivot);
  camera.position.y = 0.1;

  // warm the other labels when the browser is idle so switching never stalls
  const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 200));
  flavours.forEach((f, i) => idle(() => labelTexture(f, texW, renderer), { timeout: 2000 + i * 300 }));

  let t = 0, rolling = false;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  if (matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      pointer.tx = (e.clientX / innerWidth - 0.5) * 0.35;
      pointer.ty = (e.clientY / innerHeight - 0.5) * 0.2;
    }, { passive: true });
  }
  let dragging = false, lastX = 0, vel = 0, held = 0;
  if (drag) {
    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; vel = 0; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
    canvas.addEventListener('pointermove', (e) => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; vel = dx * 0.012; pivot.rotation.y += vel; });
    const up = () => { dragging = false; held = 2.5; canvas.style.cursor = 'grab'; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }
  stage.ticks.add((dt) => {
    t += dt;
    if (!dragging && Math.abs(vel) > 0.0005) { pivot.rotation.y += vel; vel *= 0.94; }
    if (held > 0) held -= dt;
    if (!rolling && spin && !dragging && held <= 0) pivot.rotation.y += dt * 0.32;
    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;
    pivot.position.y = Math.sin(t * 1.3) * 0.06;
    pivot.rotation.x = 0.06 + pointer.y;
    pivot.rotation.z = -0.08 - pointer.x * 0.4 + (rolling ? 0 : Math.sin(t * 0.9) * 0.02);
  });
  stage.renderOnce();
  stage.start();
  onReady?.();

  let current = flavour;
  function setFlavour(f, dir = 1) {
    if (f.handle === current.handle) return;
    current = f;
    const tex = labelTexture(f, texW, renderer);
    rolling = true;
    gsap.killTweensOf(pivot.rotation); gsap.killTweensOf(pivot.scale);
    // land with the label's front facing the camera, after one full roll
    const FRONT = -0.2, TAU = Math.PI * 2, y0 = pivot.rotation.y;
    const k = dir > 0 ? Math.ceil((y0 - FRONT) / TAU) : Math.floor((y0 - FRONT) / TAU);
    const target = FRONT + (k + dir) * TAU;
    let swapped = false;
    gsap.to(pivot.rotation, {
      y: target, duration: 1.15, ease: 'power3.inOut',
      onUpdate() { if (!swapped && this.progress() > 0.42) { swapped = true; can.setLabel(tex); } },
      onComplete() { rolling = false; },
    });
    gsap.fromTo(pivot.scale, { x: 1, y: 1, z: 1 }, { keyframes: [{ x: 1.06, y: 0.93, z: 1.06, duration: 0.18 }, { x: 0.97, y: 1.04, z: 0.97, duration: 0.3 }, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)' }] });
  }
  return { setFlavour, stage, can };
}
