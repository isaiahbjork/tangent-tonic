// The tonic as a liquid: three small shaders that share one look, recoloured per flavour.
//   streamMaterial  the falling ribbon (and, with DROP, the splash drops): a see-through core that shows the
//                   page through it, saturated edges, highlights that travel down at fall speed, carbonation specks
//   surfaceMaterial the fill inside the catcher: rings from where the stream enters and from each catch,
//                   reflection, a meniscus at the wall, the near rim's shadow and a foam ring that fades
// No textures, no render targets, no transmission pass: hash noise in GLSL, one draw call each.
import { ShaderMaterial, Color, Vector2, Vector3, DoubleSide } from 'three';
import { FLAVOURS } from '../data/flavours.js';

const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
// a soft studio: two window strips and a bright ceiling, sampled by a reflected ray (view space)
vec3 studio(vec3 r){
  float sky = smoothstep(-0.1, 0.9, r.y);
  float win = smoothstep(0.82, 0.97, 1.0 - abs(r.x - 0.45)) * smoothstep(-0.2, 0.4, r.y);
  float win2 = smoothstep(0.9, 0.99, 1.0 - abs(r.x + 0.6)) * smoothstep(0.0, 0.5, r.y) * 0.6;
  return vec3(0.16) + vec3(0.55) * sky + vec3(1.0) * (win + win2);
}
`;

const KEY = new Vector3(4, 6, 6).normalize(); // the stage's key light (camera looks down -z, no rotation)

function colours(f) {
  // the theme builds its flavours from metafields, so fall back to the table by handle
  const l = f.liquid || FLAVOURS.find((x) => x.handle === f.handle)?.liquid || { thin: '#ffffff', deep: f.base, foam: '#ffffff' };
  return { thin: new Color(l.thin), deep: new Color(l.deep), foam: new Color(l.foam) };
}

export function streamMaterial(f, { drop = false } = {}) {
  const c = colours(f);
  return new ShaderMaterial({
    defines: drop ? { DROP: '' } : {},
    transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { uThin: { value: c.thin }, uDeep: { value: c.deep }, uTime: { value: 0 }, uKey: { value: KEY }, uOpacity: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec2 aUV;
      varying vec3 vN; varying vec3 vV; varying vec2 vUV;
      void main(){
        vec4 p = vec4(position, 1.0);
        vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        vec4 mv = modelViewMatrix * p;
        vN = normalize(normalMatrix * n); vV = normalize(-mv.xyz);
        #ifdef DROP
          vUV = vec2(0.0);
        #else
          vUV = aUV;
        #endif
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uThin; uniform vec3 uDeep; uniform float uTime; uniform vec3 uKey; uniform float uOpacity;
      varying vec3 vN; varying vec3 vV; varying vec2 vUV;
      ${NOISE}
      void main(){
        vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(vV);
        float ndv = abs(dot(N, V));
        // thin in the middle (you see the page through it), deep and saturated at the edges
        vec3 col = mix(uDeep, uThin, pow(ndv, 1.5));
        // a dark tonic (cherry cola) keeps a darker, denser core; the pale ones let the page through
        float lum = dot(uThin, vec3(0.3, 0.59, 0.11));
        float alpha = mix(0.95, mix(0.6, 0.26, smoothstep(0.1, 0.6, lum)), ndv);
        col *= mix(0.72, 1.0, smoothstep(0.05, 0.3, ndv)); // a darker rim line
        vec3 H = normalize(uKey + V);
        float nh = max(dot(N, H), 0.0);
        #ifdef DROP
          float flow = 1.0;
        #else
          // highlights travel down at fall speed; carbonation specks ride along
          float flow = 0.6 + 0.4 * vnoise(vec2(vUV.x * 18.0 - uTime * 7.0, vUV.y * 9.4));
          vec2 fc = vec2(vUV.x * 90.0 - uTime * 9.0, vUV.y * 16.0);
          float fizz = step(0.975, hash(floor(fc))) * (1.0 - smoothstep(0.18, 0.32, length(fract(fc) - 0.5)));
          col += fizz * 0.7 * smoothstep(0.2, 0.6, ndv); alpha = max(alpha, fizz * 0.8);
        #endif
        float spec = pow(nh, 90.0) * 1.6 + pow(nh, 12.0) * 0.15;
        vec3 R = reflect(-V, N);
        float fres = pow(1.0 - ndv, 3.0);
        // reflections only add light (a grey mix would wash the colour out): window streaks and the edge sheen
        vec3 refl = studio(R);
        col += pow(refl, vec3(3.0)) * (0.35 + 0.9 * fres) * flow;
        col += vec3(spec * flow);
        alpha = clamp(alpha + spec * flow * 0.6 + fres * 0.1, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha * uOpacity);
        #include <colorspace_fragment>
      }`,
  });
}

// the fill surface, drawn on a unit disc in the catcher's local space (xz plane); radius set by scale
export function surfaceMaterial(f) {
  const c = colours(f);
  return new ShaderMaterial({
    transparent: false, depthWrite: true,
    uniforms: {
      uThin: { value: c.thin }, uDeep: { value: c.deep }, uFoam: { value: c.foam },
      uTime: { value: 0 }, uKey: { value: KEY },
      uEntry: { value: new Vector2(0.3, 0) }, uFlow: { value: 0 },
      uHit: { value: new Vector2(0, 0) }, uHitT: { value: 9 }, uFoamAmt: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vP; varying vec3 vV; varying vec3 vUp; varying vec3 vX; varying vec3 vY;
      void main(){
        vP = position.xy;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = normalize(-mv.xyz);
        vUp = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));
        vX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));
        vY = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uThin; uniform vec3 uDeep; uniform vec3 uFoam; uniform float uTime; uniform vec3 uKey;
      uniform vec2 uEntry; uniform float uFlow; uniform vec2 uHit; uniform float uHitT; uniform float uFoamAmt;
      varying vec2 vP; varying vec3 vV; varying vec3 vUp; varying vec3 vX; varying vec3 vY;
      ${NOISE}
      // rings from a point: A sin(k d - w t) e^(-2.2 d); returns height and its gradient
      vec3 ring(vec2 p, vec2 c, float a, float k, float w, float t){
        vec2 d2 = p - c; float d = max(length(d2), 1e-3);
        float e = exp(-2.2 * d), ph = k * d - w * t;
        float h = a * sin(ph) * e;
        float dh = a * e * (k * cos(ph) - 2.2 * sin(ph));
        return vec3(h, dh * d2 / d);
      }
      void main(){
        float r = length(vP);
        // the stream's entry rings (flow-scaled) and the last catch (settling over 1.5 s)
        vec3 w = ring(vP, uEntry, 0.012 * uFlow, 28.0, 14.0, uTime);
        float hitA = 0.03 * exp(-uHitT * 2.4);
        w += ring(vP, uHit, hitA, 20.0, 11.0, uHitT);
        vec3 N = normalize(vUp - vX * w.y * 6.0 - vY * w.z * 6.0);
        vec3 V = normalize(vV);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        // deeper colour in the middle, thinner toward the wall; a lighter meniscus at the edge
        vec3 col = mix(uThin, uDeep, 0.72 + 0.25 * (1.0 - r));
        col = mix(col, uThin * 1.08, smoothstep(0.9, 0.99, r) * 0.7);
        // the near rim's shadow over the front third (the disc's -y faces the camera)
        col *= 1.0 - 0.32 * smoothstep(0.15, 0.95, -vP.y);
        vec3 R = reflect(-V, N);
        float fres = 0.08 + 0.6 * pow(1.0 - ndv, 4.0);
        col += pow(studio(R), vec3(3.0)) * (0.25 + 0.8 * fres);
        vec3 H = normalize(uKey + V);
        col += vec3(pow(max(dot(N, H), 0.0), 120.0) * 1.4);
        // entry collar: two rings growing out from where the stream goes in
        float de = length(vP - uEntry);
        for (int i = 0; i < 2; i++){
          float ph = fract(uTime / 0.26 + float(i) * 0.5);
          float rr = 0.05 + 0.12 * ph;
          col = mix(col, uFoam, uFlow * (1.0 - ph) * 0.7 * (1.0 - smoothstep(0.0, 0.022, abs(de - rr))));
        }
        // a wide ring from each catch
        float rh = 0.08 + 0.55 * clamp(uHitT / 0.4, 0.0, 1.0);
        col = mix(col, uFoam, exp(-uHitT * 4.0) * 0.6 * (1.0 - smoothstep(0.0, 0.03, abs(length(vP - uHit) - rh))));
        // foam: a bubbly patch round the entry and a broken ring along the wall
        float bub = vnoise(vP * 34.0 + vec2(0.0, uTime * 0.6)) * vnoise(vP * 13.0 - uTime * 0.3);
        float foamPatch = (1.0 - smoothstep(0.05, 0.2, de)) * uFlow + smoothstep(0.86, 0.97, r) * (0.35 + 0.65 * uFoamAmt);
        col = mix(col, uFoam, clamp(foamPatch * smoothstep(0.12, 0.35, bub) * (0.4 + 0.6 * max(uFoamAmt, uFlow)), 0.0, 0.85));
        // rising bubbles that pop
        vec2 g = floor(vP * 16.0); float hb = hash(g + floor(uTime * 1.3));
        vec2 cb = (g + 0.5) / 16.0; float pb = fract(uTime * 1.3 + hb);
        float b = step(0.86, hb) * (1.0 - smoothstep(0.012, 0.022, length(vP - cb))) * (1.0 - pb);
        col += b * 0.5 * max(uFoamAmt, uFlow);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

export function setLiquid(mats, f) {
  const c = colours(f);
  for (const m of mats) {
    m.uniforms.uThin.value.copy(c.thin); m.uniforms.uDeep.value.copy(c.deep);
    if (m.uniforms.uFoam) m.uniforms.uFoam.value.copy(c.foam);
  }
}
