// Procedural 12 oz can: lathe-turned aluminium ends, a label body that can be
// split into horizontal slices, a lid with a pull tab, and a condensation normal map.
import {
  CylinderGeometry, LatheGeometry, Vector2, Mesh, Group, MeshStandardMaterial, CanvasTexture,
  SRGBColorSpace, RepeatWrapping, Shape, ExtrudeGeometry, TorusGeometry, CircleGeometry, DoubleSide,
  BufferAttribute, Color,
} from 'three';
import { drawLabel } from './labels.js';

export const CAN = { R: 1, yBottom: -1.62, yTop: 1.5 };

function dropletNormalMap(size = 256, seed = 11) {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const h = new Float32Array(size * size);
  const drops = 130;
  for (let i = 0; i < drops; i++) {
    const cx = rand() * size, cy = rand() * size;
    const r = 0.8 + rand() ** 4 * 3.5, ry = r * (1 + rand() * 0.6);
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const dx = (x - cx) / r, dy = (y - cy) / ry, d = dx * dx + dy * dy;
        if (d >= 1) continue;
        const xx = (x + size) % size, yy = (y + size) % size;
        h[yy * size + xx] = Math.max(h[yy * size + xx], Math.sqrt(1 - d));
      }
    }
  }
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const k = 3.2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const l = h[y * size + ((x - 1 + size) % size)], r = h[y * size + ((x + 1) % size)];
      const u = h[((y - 1 + size) % size) * size + x], d = h[((y + 1) % size) * size + x];
      let nx = (l - r) * k, ny = (d - u) * k, nz = 1;
      const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
      const i = (y * size + x) * 4;
      img.data[i] = (nx * 0.5 + 0.5) * 255; img.data[i + 1] = (ny * 0.5 + 0.5) * 255; img.data[i + 2] = nz * 255; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(2, 1);
  return t;
}


// the inside of an open can: a wall you can see down, aluminium at the lip falling to near-black about one
// unit down (vertex colours), with an emissive the pour tints with the liquid as it fills
function interior(H) {
  // from just under the lip (where the neck is 0.86 R wide) to just above the base
  const top = 0.3, bottom = -H + 0.1, h = top - bottom;
  const g = new CylinderGeometry(CAN.R * 0.86, CAN.R * 0.97, h, 48, 12, true);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  const lip = new Color(0x8f8b87), dark = new Color(0x141210), c = new Color();
  for (let i = 0; i < pos.count; i++) {
    const down = h / 2 - pos.getY(i);
    c.copy(lip).lerp(dark, Math.min(1, down / 0.75) ** 0.7);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new BufferAttribute(col, 3));
  const m = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, metalness: 0.25, roughness: 0.5, envMapIntensity: 1.4, side: DoubleSide }));
  m.position.y = (top + bottom) / 2;
  return m;
}

const labelCache = new Map();
export function labelTexture(flavour, width, renderer) {
  const key = flavour.handle + width;
  if (labelCache.has(key)) return labelCache.get(key);
  const c = document.createElement('canvas');
  c.width = width; c.height = width / 2;
  drawLabel(c, flavour);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 1);
  labelCache.set(key, t);
  return t;
}

export function buildCan({ slices = [[0, 1]], condensation = true, open = false, poppable = false } = {}) {
  const { R, yBottom, yTop } = CAN;
  const H = yTop - yBottom;
  const group = new Group();

  const metal = new MeshStandardMaterial({ color: 0xd9dde2, metalness: 1, roughness: 0.28 });
  const metalDark = new MeshStandardMaterial({ color: 0xb8bcc2, metalness: 1, roughness: 0.35 });
  const labelMat = new MeshStandardMaterial({ metalness: 0.18, roughness: 0.4, envMapIntensity: 0.65 });
  if (condensation) {
    labelMat.normalMap = dropletNormalMap();
    labelMat.normalScale = new Vector2(0.35, 0.35);
  }

  // label body, optionally sliced
  const body = slices.map(([v0, v1]) => {
    const h = H * (v1 - v0);
    const g = new CylinderGeometry(R, R, h, 96, 1, true, Math.PI, Math.PI * 2);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, v0 + uv.getY(i) * (v1 - v0));
    const m = new Mesh(g, labelMat);
    m.position.y = yBottom + H * (v0 + v1) / 2;
    m.userData.v = [v0, v1];
    group.add(m);
    return m;
  });

  // aluminium neck + lid
  const top = new Group();
  const neck = new LatheGeometry([
    new Vector2(R, 0), new Vector2(R * 0.995, 0.06), new Vector2(R * 0.95, 0.14), new Vector2(R * 0.87, 0.26), new Vector2(R * 0.85, 0.32),
  ], 96);
  top.add(new Mesh(neck, metal));
  const lip = new Mesh(new TorusGeometry(R * 0.85, 0.035, 12, 96), metal);
  lip.rotation.x = Math.PI / 2; lip.position.y = 0.34; top.add(lip);
  const lidWell = new LatheGeometry([
    new Vector2(R * 0.85, 0.34), new Vector2(R * 0.8, 0.27), new Vector2(R * 0.78, 0.26), new Vector2(0, 0.27),
  ], 96);
  if (open) {
    top.children.forEach((m) => { m.material = m.material.clone(); m.material.side = DoubleSide; });
    // no lid: a dark interior you can see into while it pours
    const inside = interior(H);
    top.add(inside); top.userData.inside = inside;
    top.position.y = yTop;
    group.add(top);
  } else {
  const lid = new Group();
  top.add(lid);
  lid.add(new Mesh(lidWell, metalDark));
  // pull tab
  const tab = new Shape();
  const tw = 0.22, tl = 0.62;
  tab.moveTo(-tw, -0.1); tab.lineTo(tw, -0.1); tab.quadraticCurveTo(tw + 0.06, tl * 0.5, tw, tl); tab.quadraticCurveTo(0, tl + 0.12, -tw, tl);
  tab.quadraticCurveTo(-tw - 0.06, tl * 0.5, -tw, -0.1);
  const hole = new Shape(); hole.absarc(0, tl * 0.62, 0.11, 0, Math.PI * 2, true); tab.holes.push(hole);
  const tabMesh = new Mesh(new ExtrudeGeometry(tab, { depth: 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }), metal);
  tabMesh.rotation.x = -Math.PI / 2; tabMesh.position.set(0, 0, -0.08);
  // hinge at the rivet so the ring end can be lifted
  const tabHinge = new Group(); tabHinge.position.y = 0.29; tabHinge.add(tabMesh); lid.add(tabHinge);
  const rivet = new Mesh(new CircleGeometry(0.06, 24), metal); rivet.rotation.x = -Math.PI / 2; rivet.position.y = 0.285; lid.add(rivet);
  const score = new Mesh(new TorusGeometry(0.2, 0.012, 6, 40, Math.PI * 1.6), metalDark);
  score.rotation.x = Math.PI / 2; score.rotation.z = Math.PI * 0.2; score.position.set(0, 0.278, 0.38); lid.add(score);
  top.userData.lid = lid; top.userData.tab = tabHinge;
  if (poppable) {
    // hidden until the lid pops: the dark inside of the can
    const inside = interior(H); inside.visible = false;
    top.add(inside); top.userData.inside = inside;
    top.children.forEach((m) => { if (m.material && m !== inside) { m.material = m.material.clone(); m.material.side = DoubleSide; } });
  }
  top.position.y = yTop;
  group.add(top);
  }

  // base: chime + dome
  const base = new Mesh(new LatheGeometry([
    new Vector2(0, -0.08), new Vector2(R * 0.55, -0.12), new Vector2(R * 0.74, -0.2), new Vector2(R * 0.78, -0.24),
    new Vector2(R * 0.86, -0.2), new Vector2(R * 0.97, -0.08), new Vector2(R, 0),
  ], 96), metal);
  base.material.side = DoubleSide;
  base.position.y = yBottom;
  group.add(base);

  return {
    group, body, top, base, labelMat, lid: top.userData.lid, tab: top.userData.tab, inside: top.userData.inside,
    setLabel(tex) { labelMat.map = tex; labelMat.needsUpdate = true; },
    dispose() { group.traverse((o) => { o.geometry?.dispose?.(); }); },
  };
}
