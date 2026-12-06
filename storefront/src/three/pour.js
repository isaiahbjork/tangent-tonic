// The pour, page-wide. One fixed WebGL layer (pointer-events: none) takes the hero can over on the
// first scroll: it is tossed off the hero, flips once and lands on a ledge in the next section, the tab
// lifts, the lid pops, and the can tips a stream of tonic and its ingredients, one at a time, in an arc
// across the page into a big open can that waits there and catches them. Positions come from DOM anchors
// (the hero can, the ledge and the catcher), so the scene follows the layout at any size. Scroll paces it;
// each piece flies in real time once its scroll mark is passed and flies back if you scroll up past it,
// so nothing ever hangs mid-air. The ingredients are photographs (pieces.js); the stream is one
// continuous ribbon of liquid. The render loop only runs while the layer is on screen.
import { Group, Vector3, InstancedMesh, SphereGeometry, Object3D, Color, MathUtils, BufferGeometry, BufferAttribute, Mesh, CircleGeometry } from 'three';
import { streamMaterial, surfaceMaterial, setLiquid } from './liquid.js';
import { createStage } from './stage.js';
import { buildCan, labelTexture, CAN } from './can.js';
import { buildPieces, ORDER, ORDER_MOBILE, sizePiece, preloadSprites } from './pieces.js';
import { fontsReady } from './labels.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;
const seg = (p, a, b) => clamp((p - a) / (b - a));

const FOV = 16, D = 40;
const TAN = Math.tan(MathUtils.degToRad(FOV / 2));
const FRONT = -0.2;
const CAN_H = 3.7; // base dome to lid, can units
const MOUTH_Y = CAN.yTop + 0.3;
const BIG_Z = 6; // the catcher sits a little nearer the camera, so pieces grow slightly as they fly to it
const FLIGHT = 0.95; // seconds per piece
const CATCH = 0.8; // flight fraction where a piece passes the big can's rim
const POUR = [0.3, 0.8]; // scroll window of the pin over which pieces leave
const STREAM_T = 0.55; // seconds for the liquid to fall from mouth to mouth
const LEAD_T = 0.07; // seconds of stream inside the small can before it reaches the lip

// a tube of liquid along a ballistic path, rebuilt in place every frame (no allocation). aUV carries the
// distance along the stream and the angle round it, for the shader's travelling highlights and fizz.
function makeRibbon(SEG, RAD, mat) {
  const n = (SEG + 1) * (RAD + 1);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const idx = [];
  for (let i = 0; i < SEG; i++) {
    for (let j = 0; j < RAD; j++) {
      const a = i * (RAD + 1) + j, b = a + 1, c = a + RAD + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  for (let i = 0; i <= SEG; i++) for (let j = 0; j <= RAD; j++) { const k = (i * (RAD + 1) + j) * 2; uv[k] = i / SEG; uv[k + 1] = j / RAD; }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('normal', new BufferAttribute(nor, 3));
  geo.setAttribute('aUV', new BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.visible = false;
  const P = new Vector3(), T = new Vector3(), N = new Vector3(), B = new Vector3(), Z = new Vector3(0, 0, 1);
  const cap = (e) => Math.sqrt(Math.max(0, 1 - (1 - clamp(e)) ** 2)); // a rounded end, not a point
  // head < 1: the front is still falling (rounded leading drop); head = 1: it has arrived, full width to the end
  function update(path, tail, head, r0, time) {
    const dur = path.dur;
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG, t = u * dur;
      path.at(t, P, T);
      N.crossVectors(T, Z); if (N.lengthSq() < 1e-6) N.set(1, 0, 0); N.normalize();
      B.crossVectors(T, N).normalize();
      // thick over the lip, thinning to 65% as it speeds up, a wobble that grows with the fall
      let r = 0;
      if (u >= tail && u <= head) {
        r = r0 * (1 - 0.35 * u) * (1 + 0.18 * u * u * Math.sin(u * 40 - time * 26));
        // the source end is only rounded once the pour has stopped and the tail is falling clear; while it pours,
        // the start sits deep inside the small can (path lead-in), full width, hidden by its wall and lip
        r *= (tail > 0 ? cap((u - tail) / 0.04) : 1) * (head < 1 ? cap((head - u) / 0.04) : 1);
        const ul = path.lead || 0; // where the lip is along the stream
        if (u < ul + 0.12) r *= 1 + 0.25 * (1 - Math.max(0, u - ul) / 0.12); // a sheet coming over the rim
      }
      for (let j = 0; j <= RAD; j++) {
        const a = (j / RAD) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const k = (i * (RAD + 1) + j) * 3;
        const nx = N.x * ca + B.x * sa, ny = N.y * ca + B.y * sa, nz = N.z * ca + B.z * sa;
        pos[k] = P.x + nx * r; pos[k + 1] = P.y + ny * r; pos[k + 2] = P.z + nz * r;
        nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
  }
  return { mesh, update };
}

// the stream's centre line: a ballistic arc from the lip to the rim point M (time ta), then a fall from M
// down to the entry point E (time tb) in which the sideways motion eases out (Hermite, arriving with no
// sideways speed), so it drops INTO the can rather than across it
function makePath() {
  const S = new Vector3(), V = new Vector3(), M = new Vector3(), E = new Vector3(), L = new Vector3(), L0 = new Vector3();
  let g = 1, ta = STREAM_T, tb = 0.1, vmy = 0, mx = 0, mz = 0, tl = 0;
  const path = {
    dur: STREAM_T,
    // lead: a point inside the small can; the stream runs from there out over the lip (time tl) first
    set(s, v, gg, m, e, cap, lead) {
      S.copy(s); V.copy(v); g = gg; M.copy(m); E.copy(e);
      if (lead) { L.copy(lead); tl = LEAD_T; L0.subVectors(S, L); } else tl = 0;
      vmy = V.y - g * ta; // vertical velocity at M (negative: falling)
      const h = Math.max(0.001, M.y - E.y), v0 = Math.max(0, -vmy);
      tb = (-v0 + Math.sqrt(v0 * v0 + 2 * g * h)) / g;
      // the arrival tangent, capped so the curve can't swing out past the far wall
      mx = MathUtils.clamp(V.x * tb, -cap, cap); mz = MathUtils.clamp(V.z * tb, -cap, cap);
      path.dur = tl + ta + tb; path.lead = tl / path.dur;
    },
    at(t, P, T) {
      if (t < tl) {
        // Hermite from L (inside) to S (the lip), leaving L toward the lip, arriving with the pour's velocity
        const k = t / tl, k2 = k * k, k3 = k2 * k;
        const h00 = 2 * k3 - 3 * k2 + 1, h10 = k3 - 2 * k2 + k, h01 = -2 * k3 + 3 * k2, h11 = k3 - k2;
        const d00 = 6 * k2 - 6 * k, d10 = 3 * k2 - 4 * k + 1, d01 = -6 * k2 + 6 * k, d11 = 3 * k2 - 2 * k;
        P.set(h00 * L.x + h10 * L0.x + h01 * S.x + h11 * V.x * tl, h00 * L.y + h10 * L0.y + h01 * S.y + h11 * V.y * tl, h00 * L.z + h10 * L0.z + h01 * S.z + h11 * V.z * tl);
        T.set(d00 * L.x + d10 * L0.x + d01 * S.x + d11 * V.x * tl, d00 * L.y + d10 * L0.y + d01 * S.y + d11 * V.y * tl, d00 * L.z + d10 * L0.z + d01 * S.z + d11 * V.z * tl);
        if (T.lengthSq() < 1e-9) T.copy(L0);
        T.normalize();
        return;
      }
      t -= tl;
      if (t <= ta) {
        P.set(S.x + V.x * t, S.y + V.y * t - 0.5 * g * t * t, S.z + V.z * t);
        T.set(V.x, V.y - g * t, V.z);
      } else {
        const t2 = Math.min(t - ta, tb), k = t2 / tb, k2 = k * k, k3 = k2 * k;
        const h00 = 2 * k3 - 3 * k2 + 1, h10 = k3 - 2 * k2 + k, h01 = -2 * k3 + 3 * k2;
        const d00 = 6 * k2 - 6 * k, d10 = 3 * k2 - 4 * k + 1, d01 = -6 * k2 + 6 * k;
        P.set(h00 * M.x + h10 * mx + h01 * E.x, M.y + vmy * t2 - 0.5 * g * t2 * t2, h00 * M.z + h10 * mz + h01 * E.z);
        T.set((d00 * M.x + d10 * mx + d01 * E.x) / tb, vmy - g * t2, (d00 * M.z + d10 * mz + d01 * E.z) / tb);
      }
      T.normalize();
    },
  };
  return path;
}

export async function mountPour(canvas, flavour, { hero, heroTilt = 0, heroApi, lander, catcher, pin, onCatch, onLand, onProgress } = {}) {
  await fontsReady();
  const mobile = matchMedia('(max-width: 760px)').matches;
  const stage = createStage(canvas, { fov: FOV, z: D, dpr: mobile ? 1.5 : 2 });
  const { scene, renderer } = stage;
  const texW = mobile ? 1024 : 2048;
  preloadSprites(flavour);

  // small can (the hero's), closed, with a lid that pops
  const small = buildCan({ poppable: true });
  const smallPivot = new Group(); smallPivot.add(small.group); scene.add(smallPivot);
  small.setLabel(labelTexture(flavour, texW, renderer));
  // big catcher, open
  const big = buildCan({ open: true, condensation: !mobile });
  const bigPivot = new Group(); bigPivot.add(big.group); scene.add(bigPivot);
  big.group.rotation.set(0.34, FRONT + 0.12, 0.03);
  big.setLabel(labelTexture(flavour, texW, renderer));
  // the tonic rising inside the catcher as the pour goes on (it also hides pieces that sink below it)
  const surfMat = surfaceMaterial(flavour);
  const level = new Mesh(new CircleGeometry(1, 64), surfMat);
  level.rotation.x = -Math.PI / 2; level.visible = false; big.group.add(level);
  const glow = new Color();
  const tintInside = (f) => glow.set(f.liquid?.deep || f.base);
  tintInside(flavour);

  // the stream, plus the drops for the pop, the splash and the crown (one instanced draw, same shader)
  const streamMat = streamMaterial(flavour);
  const ribbon = makeRibbon(mobile ? 40 : 56, mobile ? 12 : 16, streamMat);
  scene.add(ribbon.mesh);
  const DROPS = mobile ? 40 : 80;
  const dropMat = streamMaterial(flavour, { drop: true });
  const drops = new InstancedMesh(new SphereGeometry(0.05, 10, 8), dropMat, DROPS);
  drops.frustumCulled = false; drops.count = 0; drops.renderOrder = 1; scene.add(drops);
  const ds = Array.from({ length: DROPS }, () => ({ p: new Vector3(), v: new Vector3(), life: 0, s: 1, floor: -1e9 }));
  const dummy = new Object3D();

  // pieces
  const order = mobile ? ORDER_MOBILE : ORDER;
  let pieces = [];
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  function setPieces(f, p = 0) {
    pieces.forEach((pc) => scene.remove(pc.mesh));
    seed = 11;
    pieces = buildPieces(f, order).map((pc, i, all) => {
      scene.add(pc.mesh);
      pc.mark = POUR[0] + (i / Math.max(1, all.length - 1)) * (POUR[1] - POUR[0]);
      pc.u = p >= pc.mark ? 1 : 0;
      pc.spin0 = rnd() * Math.PI * 2;
      pc.spin = (rnd() < 0.5 ? -1 : 1) * (2.2 + rnd() * 2.4);
      pc.phase = rnd() * 6;
      pc.tumble = 2 + rnd() * 2.5;
      pc.jit = new Vector3((rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.3);
      pc.lift = 0.25 + rnd() * 0.2;
      return pc;
    });
  }
  setPieces(flavour);

  // screen <-> world at a given depth
  const W = () => canvas.clientWidth || innerWidth, H = () => canvas.clientHeight || innerHeight;
  const ppu = (z = 0) => H() / (2 * (D - z) * TAN);
  const toWorld = (x, y, z, out) => { const k = ppu(z); return out.set((x - W() / 2) / k, -(y - H() / 2) / k, z); };
  const rectOf = (el) => el.getBoundingClientRect();

  const heroPos = new Vector3(), landPos = new Vector3(), pourPos = new Vector3(), bigPos = new Vector3();
  const mouth = new Vector3(), lip = new Vector3(), inner = new Vector3(), bigMouth = new Vector3(), entry = new Vector3(), entryL = new Vector3(), rim = new Vector3(), UP = new Vector3(0, 1, 0), tmp = new Vector3(), tmp2 = new Vector3(), ctrl = new Vector3(), sz = new Vector3();
  const heroRot = { x: 0.06, y: FRONT, z: -0.08 };
  let heroScale = 1, landScale = 1, bigScale = 1;
  let a = 0, p = 0, time = 0, landedAt = -1, popAt = -1, lastCatch = -10, active = -1;
  let levelY = CAN.yTop - 1.4, levelR = 0.9, surfaceSeen = false, flow = 0, nextCrown = 0, tiltZ = 0;
  const hitPos = new Vector3();
  const caught = new Set();
  let lastKey = '', wasSitting = false, lastP = -1;
  let head = 0, tail = 0;

  function headerH() { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64; }
  let hh = headerH();
  addEventListener('resize', () => { hh = headerH(); }, { passive: true });

  let clipB = -1;
  function measure() {
    const pr = rectOf(pin);
    // never paint past the end of the section: clip the layer at the pin's bottom edge
    const cb = Math.max(0, Math.round(H() - pr.bottom));
    if (cb !== clipB) { clipB = cb; canvas.style.clipPath = cb > 0 ? `inset(0 0 ${cb}px 0)` : ''; }
    const pinDocTop = pr.top + scrollY;
    a = clamp(scrollY / Math.max(1, pinDocTop - hh));
    p = clamp((hh - pr.top) / Math.max(1, pr.height - (H() - hh)));
    if (hero) {
      const r = rectOf(hero);
      // the hero camera is fov 28 at z 11: 5.485 units tall across the can's box. The box may be tilted
      // (it stands on the hero's tangent line): its centre survives the rotation, its height doesn't.
      const k = (hero.offsetHeight || r.height) / 5.485;
      heroScale = k / ppu(0);
      toWorld(r.left + r.width / 2 + Math.sin(heroTilt) * 0.1 * k, r.top + r.height / 2 + Math.cos(heroTilt) * 0.1 * k, 0, heroPos);
    }
    const l = rectOf(lander);
    landScale = (l.height * 0.92) / ppu(0) / CAN_H;
    toWorld(l.left + l.width / 2, l.top + l.height / 2, 0, landPos);
    const c = rectOf(catcher);
    bigScale = c.height / ppu(BIG_Z) / CAN_H;
    toWorld(c.left + c.width / 2, c.top + c.height / 2, BIG_Z, bigPos);
    // where the small can tips from: up and over towards the catcher
    toWorld(l.left + l.width / 2 - (mobile ? 0.06 : 0.07) * W(), l.top + l.height * 0.3, 0, pourPos);
  }

  // floor: drops that fall back below it (the fill surface) are gone, absorbed
  function emit(n, at, vel, spread, life = 1.1, s = 1, floor = -1e9) {
    for (let k = 0; k < DROPS && n > 0; k++) {
      const d = ds[k]; if (d.life > 0) continue;
      d.p.copy(at); d.v.copy(vel); d.v.x += (Math.random() - 0.5) * spread; d.v.y += (Math.random() - 0.5) * spread; d.v.z += (Math.random() - 0.5) * spread * 0.5;
      d.life = life * (0.7 + Math.random() * 0.5); d.s = s; d.floor = floor; n--;
    }
  }

  function poseSmall() {
    // A: toss off the hero, one flip, land on the ledge
    const e = ease(a);
    const pos = smallPivot.position;
    pos.lerpVectors(heroPos, landPos, e);
    const toss = Math.sin(Math.PI * clamp(a * 1.05)) * (mobile ? 1.6 : 2.2) * (heroScale + landScale) * 0.5;
    pos.y += toss;
    const sc = MathUtils.lerp(heroScale, landScale, e);
    const flip = -Math.PI * 2 * ease(seg(a, 0.08, 0.92));
    // B: crack, tip, pour, right itself
    const tip = ease(seg(p, 0.2, 0.31)) * (1 - ease(seg(p, 0.88, 0.97)));
    pos.lerp(pourPos, tip);
    const theta = MathUtils.degToRad(128) * tip;
    let sq = 0;
    if (a >= 1 && landedAt < 0) { landedAt = time; emit(6, tmp.copy(pos).setY(pos.y - CAN_H * sc * 0.5), tmp2.set(0, 2, 0), 2.5, 0.5, 0.6); }
    if (a < 0.98 && landedAt >= 0) landedAt = -1;
    const sits = landedAt >= 0 && tip < 0.04;
    if (sits !== wasSitting) { wasSitting = sits; onLand?.(sits); }
    if (landedAt >= 0) { const t = time - landedAt; sq = Math.exp(-6 * t) * Math.sin(t * 22) * 0.14; }
    smallPivot.scale.set(sc * (1 + sq * 0.6), sc * (1 - sq), sc * (1 + sq * 0.6));
    const r = small.group.rotation;
    const crackTilt = 0.42 * Math.sin(Math.PI * seg(p, 0.03, 0.24));
    r.x = MathUtils.lerp(heroRot.x, 0.22, e) + crackTilt;
    r.y = MathUtils.lerp(heroRot.y, FRONT, e);
    r.z = MathUtils.lerp(heroRot.z, -0.04, e);
    // the hero can leans on its tangent line; the lean eases out over the toss
    smallPivot.rotation.set(0, 0, flip + theta + heroTilt * (1 - e));
    smallPivot.rotation.y = -Math.atan2(pos.x, D) * (1 - e) * 0.8;
    // tab lifts, then the lid pops
    const tab = seg(p, 0.06, 0.12), pop = seg(p, 0.13, 0.23);
    small.tab.rotation.x = -1.05 * ease(tab) * (1 - pop);
    small.lid.position.set(easeOut(pop) * 3.4, easeOut(pop) * 4.2, easeOut(pop) * 1.6);
    small.lid.rotation.set(pop * 7, 0, pop * 4.2);
    small.lid.scale.setScalar(1 - pop * 0.35);
    small.lid.visible = pop < 0.98;
    small.inside.visible = pop > 0.02;
    smallPivot.updateMatrixWorld();
    if (pop > 0.05 && popAt < 0) {
      popAt = time;
      mouth.set(0, MOUTH_Y, 0); small.group.localToWorld(mouth);
      emit(mobile ? 14 : 22, mouth, tmp.set(0, 6 * sc, 0), 5 * sc, 0.9, sc * 1.4);
    }
    if (pop <= 0.01) popAt = -1;
    mouth.set(0, MOUTH_Y - 0.3, 0); small.group.localToWorld(mouth);
    // the stream leaves over the lower lip of the tipped can, not from the middle of its mouth
    lip.set(-0.62, MOUTH_Y - 0.06, 0.05); small.group.localToWorld(lip);
    // and it comes from inside: the source is down in the can, below the lid well and in from the wall
    inner.set(-0.3, CAN.yTop - 0.45, 0.05); small.group.localToWorld(inner);
    return { theta, sc };
  }

  function poseBig() {
    bigPivot.position.copy(bigPos);
    const fill = ease(seg(p, POUR[0] + 0.02, POUR[1] + 0.08));
    // the tonic starts deep in the can (the stream falls into depth first) and rests below the lip
    levelY = MathUtils.lerp(CAN.yTop - 1.4, CAN.yTop + 0.16, fill) + Math.sin(time * 9) * 0.01 * fill;
    // radius of the inner wall at that height (the interior is a slight cone), a hair over so no gap shows
    levelR = CAN.R * (0.86 + 0.11 * (CAN.yTop + 0.3 - levelY) / (CAN.yTop + 0.3 - CAN.yBottom - 0.1)) + 0.004;
    surfaceSeen = levelY > CAN.yTop - 0.6;
    level.visible = fill > 0.002;
    level.position.y = levelY;
    level.scale.setScalar(levelR);
    const t = time - lastCatch;
    tiltZ = Math.exp(-4 * t) * Math.sin(t * 12) * 0.05;
    level.rotation.set(-Math.PI / 2 + tiltZ * 0.6, tiltZ, 0);
    const bob = Math.exp(-5 * t) * Math.sin(t * 18) * 0.03;
    bigPivot.scale.set(bigScale * (1 + bob), bigScale * (1 - bob), bigScale * (1 + bob));
    big.inside.material.emissive.copy(glow).multiplyScalar(0.18 * fill);
    bigPivot.updateMatrixWorld();
    bigMouth.set(0, CAN.yTop + 0.2, 0); big.group.localToWorld(bigMouth);
    // where the stream goes in: a quarter radius off centre toward the pouring side, down at the surface
    entryL.set(0.25 * CAN.R * (mouth.x > bigMouth.x ? 1 : -1), levelY, 0.05);
    entry.copy(entryL); big.group.localToWorld(entry);
    rim.set(entryL.x * 2.2, CAN.yTop + 0.42, 0.05); big.group.localToWorld(rim);
    surfMat.uniforms.uEntry.value.set(entryL.x / levelR, -entryL.z / levelR);
    surfMat.uniforms.uTime.value = time;
    surfMat.uniforms.uHitT.value = t;
    surfMat.uniforms.uFoamAmt.value = Math.exp(-t / 2) * (lastCatch > 0 ? 1 : 0);
    const r = rectOf(catcher);
    bigPivot.visible = r.bottom > -40 && r.top < H() + 40;
  }

  const sp = new Vector3();
  function flyPieces(dt, sc) {
    let newest = -1;
    for (const pc of pieces) {
      const target = p >= pc.mark ? 1 : 0;
      const before = pc.u;
      if (pc.u < target) pc.u = Math.min(1, pc.u + dt / FLIGHT);
      else if (pc.u > target) pc.u = Math.max(0, pc.u - dt / (FLIGHT * 0.7));
      const u = pc.u;
      pc.mesh.visible = pc.ready && pc.spec.kind !== 'fizz' && u > 0.001 && u < 0.999;
      if (pc.spec.kind === 'fizz' && before === 0 && u > 0) {
        // sparkling water: a burst of bubbles along the stream instead of a picture
        for (let k = 0; k < 4; k++) emit(5, mouth, tmp.subVectors(bigMouth, mouth).multiplyScalar(1.1 + k * 0.15).setY((bigMouth.y - mouth.y) * 0.6 + 4 * sc), 2.6 * sc, 0.9, sc * (0.9 + Math.random() * 0.8));
      }
      if (before < CATCH && u >= CATCH) {
        lastCatch = time; newest = pc.spec.ing; caught.add(pc);
        // it lands in the tonic: rings from where it went in, and drops thrown up from that point
        surfMat.uniforms.uHit.value.set(pc.jit.x / levelR, -pc.jit.z / levelR);
        hitPos.set(pc.jit.x, levelY + 0.02, pc.jit.z); big.group.localToWorld(hitPos);
        if (surfaceSeen) emit(mobile ? 9 : 14, hitPos, tmp.set(0, 3.4 * bigScale, 0.4), 3.2 * bigScale, 0.55, bigScale * 0.75, hitPos.y - 0.02);
        else emit(4, bigMouth, tmp.set(0, 3.2, 1), 3, 0.6, bigScale * 0.8);
      } else if (before >= CATCH && u < CATCH) caught.delete(pc);
      if (!pc.mesh.visible) continue;
      // quadratic arc from the small can's mouth to the catcher's mouth, then a sink inside it
      const w = Math.min(1, u / CATCH);
      tmp.copy(bigMouth).add(sp.copy(pc.jit).multiplyScalar(bigScale));
      ctrl.lerpVectors(mouth, tmp, 0.45); ctrl.y = Math.max(mouth.y, tmp.y) + (0.5 + pc.lift) * 0.42 * mouth.distanceTo(tmp); // well above the stream
      const iw = 1 - w;
      pc.mesh.position.set(0, 0, 0).addScaledVector(mouth, iw * iw).addScaledVector(ctrl, 2 * iw * w).addScaledVector(tmp, w * w);
      const sink = u > CATCH ? (u - CATCH) / (1 - CATCH) : 0;
      if (sink) pc.mesh.position.y -= sink * CAN_H * 0.45 * bigScale;
      // spin in the picture plane, with a gentle tumble so the photographs catch the light differently
      pc.mesh.rotation.set(Math.sin(pc.phase * 1.7 + w * 2.2) * 0.3, Math.sin(pc.phase + w * pc.tumble) * 0.7, pc.spin0 + pc.spin * w);
      const grow = u < 0.07 ? u / 0.07 : 1;
      let s = MathUtils.lerp(sc * 1.25, sc * 1.6, w) * pc.size * grow * (1 - 0.4 * sink);
      if (mobile) s = Math.min(s, 0.45 * CAN_H * bigScale); // phone: small enough to drop into the mouth
      pc.mesh.scale.copy(sizePiece(pc, s, sz));
    }
    // the beat is the newest ingredient to leave the can (pieces go in ingredient order, so it climbs with
    // the scroll and falls back if you scroll up); the rail lights each one once it is in
    active = -1;
    for (const pc of pieces) if (p >= pc.mark) active = Math.max(active, pc.spec.ing);
    const key = active + ':' + caught.size;
    if (key !== lastKey) { lastKey = key; onCatch?.(active, new Set([...caught].map((x) => x.spec.ing))); }
  }

  const vel = new Vector3(), path = makePath();
  function stream(dt, theta, sc) {
    const flowing = theta > MathUtils.degToRad(100) && p > POUR[0] - 0.03 && p < POUR[1] + 0.06;
    if (flowing && tail > 0 && tail >= head) { head = 0; tail = 0; }
    if (flowing || head > 0) head = Math.min(1, head + dt / path.dur);
    if (!flowing && head > 0) tail = Math.min(1, tail + dt / path.dur);
    if (tail >= 1) { head = 0; tail = 0; }
    // the stream arcs over to a point just inside the catcher's rim, then keeps falling INTO the can, its
    // sideways drift dying out, down to the surface wherever it is; the front wall hides what is below the lip
    const g = 18 * sc;
    tmp.subVectors(rim, lip);
    vel.set(tmp.x / STREAM_T, tmp.y / STREAM_T + 0.5 * g * STREAM_T, tmp.z / STREAM_T);
    path.set(lip, vel, g, rim, entry, 1.4 * CAN.R * bigScale, inner);
    ribbon.mesh.visible = head > 0;
    if (head > 0) ribbon.update(path, tail, head, 0.2 * sc, time);
    streamMat.uniforms.uTime.value = time; dropMat.uniforms.uTime.value = time;
    const arrived = head >= 1 && tail < 0.05;
    flow += ((arrived && level.visible ? 1 : 0) - flow) * Math.min(1, dt * 6);
    surfMat.uniforms.uFlow.value = surfaceSeen ? flow : 0;
    // the pour breaks into a few drops as it starts and stops
    if (flowing && head < 1 && Math.random() < dt * 10) emit(1, lip, tmp2.copy(vel).multiplyScalar(0.9), 0.8 * sc, 0.6, sc * 0.9);
    if (!flowing && tail > 0 && tail < 0.6 && Math.random() < dt * 14) emit(1, lip, tmp2.copy(vel).multiplyScalar(0.85), 0.6 * sc, 0.6, sc * 0.8);
    if (arrived && time >= nextCrown) {
      nextCrown = time + 0.09 + Math.random() * 0.05;
      if (surfaceSeen) {
        // a crown where it meets the surface: 5 to 8 drops on a 55 to 75 degree cone
        const n = 5 + Math.floor(Math.random() * 4), v = Math.sqrt(2 * g * 0.32 * bigScale);
        for (let k = 0; k < n; k++) {
          const az = Math.random() * Math.PI * 2, el = MathUtils.degToRad(55 + Math.random() * 20);
          emit(1, entry, tmp2.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el) * 0.6).multiplyScalar(v * (0.7 + Math.random() * 0.45)), 0, 0.35 + Math.random() * 0.25, bigScale * (0.35 + Math.random() * 0.3), entry.y - 0.01);
        }
      } else if (Math.random() < 0.35) {
        // still deep: now and then a drop clears the rim
        emit(1, bigMouth, tmp2.set(0.4, 2.6 * bigScale, 0.6), 1.6 * bigScale, 0.45, bigScale * 0.45);
      }
    }
    let n = 0;
    for (const d of ds) {
      if (d.life <= 0) continue;
      d.life -= dt; d.v.y -= g * dt; d.p.addScaledVector(d.v, dt);
      if (d.v.y < 0 && d.p.y < d.floor) { d.life = 0; continue; }
      dummy.position.copy(d.p);
      // stretched along its velocity
      const sp = d.v.length(), k = Math.abs(d.s) * Math.min(1, d.life * 3);
      if (sp > 1e-3) dummy.quaternion.setFromUnitVectors(UP, tmp2.copy(d.v).divideScalar(sp)); else dummy.quaternion.identity();
      dummy.scale.set(k, k * (1 + Math.min(1.6, sp * 0.06 / Math.max(0.2, sc))), k);
      dummy.updateMatrix();
      drops.setMatrixAt(n++, dummy.matrix);
    }
    drops.count = n; drops.instanceMatrix.needsUpdate = true;
  }

  stage.ticks.add((dt) => {
    time += dt;
    const h = heroApi?.();
    if (h?.stage.running) { const r = h.can.group.rotation; heroRot.x = r.x; heroRot.y = r.y; heroRot.z = r.z; h.stage.stop(); }
    measure();
    const { theta, sc } = poseSmall();
    poseBig();
    flyPieces(dt, sc);
    stream(dt, theta, sc);
    if (Math.abs(p - lastP) > 0.002) { lastP = p; onProgress?.(p); }
  });

  // only run while the layer is in play: from the first scroll to the end of the pin
  let on = false;
  function sync() {
    const pr = rectOf(pin);
    const want = scrollY > 2 && pr.bottom > hh * 0.5;
    if (want === on) return;
    on = want;
    canvas.classList.toggle('is-on', on);
    const h = heroApi?.();
    if (on) {
      if (h) { const r = h.can.group.rotation; heroRot.x = r.x; heroRot.y = r.y; heroRot.z = r.z; h.stage.stop(); }
      hero?.closest('.hero')?.classList.add('is-handed');
      stage.start();
    } else {
      stage.stop();
      hero?.closest('.hero')?.classList.remove('is-handed');
      if (h && scrollY <= 2) { h.can.group.rotation.set(heroRot.x, heroRot.y, heroRot.z); h.stage.start(); }
    }
  }
  addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', sync, { passive: true });
  measure(); sync();
  // compile the liquid's shaders now (they are hidden until the pour), so the first pouring frame doesn't hitch
  ribbon.mesh.visible = level.visible = true; drops.count = 1;
  renderer.compile(scene, stage.camera);
  ribbon.mesh.visible = level.visible = false; drops.count = 0;
  stage.renderOnce();

  return {
    setFlavour(f) {
      setLiquid([streamMat, dropMat, surfMat], f);
      tintInside(f);
      small.setLabel(labelTexture(f, texW, renderer));
      big.setLabel(labelTexture(f, texW, renderer));
      preloadSprites(f);
      setPieces(f, p);
    },
    // for posters: jump to a scroll state and let the real-time parts finish
    jump(next) { a = 1; p = next; },
    stage,
    get active() { return on; },
  };
}
