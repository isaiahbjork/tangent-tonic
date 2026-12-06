// Minimal three.js stage: DPR cap, PMREM room environment, render-on-demand loop that
// sleeps when the canvas is offscreen or the tab is hidden.
import { WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, NeutralToneMapping, DirectionalLight, SRGBColorSpace } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function createStage(canvas, { fov = 28, z = 11, dpr = 2 } = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: /[?&]capture/.test(location.search) });
  renderer.setPixelRatio(Math.min(devicePixelRatio, dpr));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const key = new DirectionalLight(0xffffff, 1.4);
  key.position.set(4, 6, 6);
  scene.add(key);
  const rim = new DirectionalLight(0xffffff, 0.8);
  rim.position.set(-6, 2, -4);
  scene.add(rim);

  const camera = new PerspectiveCamera(fov, 1, 0.1, 100);
  camera.position.set(0, 0, z);

  // frame clock (THREE.Clock is deprecated)
  let lastT = performance.now();
  const clock = { getDelta() { const n = performance.now(), d = (n - lastT) / 1000; lastT = n; return d; } };
  let raf = 0, visible = true, running = false;
  const ticks = new Set();

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderOnce();
  }
  function frame() {
    raf = 0;
    if (!running || !visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    ticks.forEach((t) => t(dt));
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  function renderOnce() { renderer.render(scene, camera); }
  function start() { running = true; clock.getDelta(); if (!raf) raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); raf = 0; }

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && running && !raf) { clock.getDelta(); raf = requestAnimationFrame(frame); }
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && running && !raf) { clock.getDelta(); raf = requestAnimationFrame(frame); }
  });
  resize();

  return { renderer, scene, camera, ticks, start, stop, renderOnce, resize, get running() { return running; } };
}
