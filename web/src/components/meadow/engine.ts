import {
  COLORSPACE_GLSL,
  FIELD_GLSL,
  FOG_GLSL,
  GLSL_HEADER,
  NOISE_GLSL,
  TERRAIN_GLSL,
} from './glsl';
import {
  COLOR_INDEX,
  hexToLinearRgb,
  NUMBER_INDEX,
  TRAIL_SIZE,
  type UniformState,
} from './palette';
import { snoise2d, terrainHeight, type Ray, type Vec2 } from './terrain';

export type Quality = {
  mobile: boolean;
  blades: number;
  segments: number;
  flowers: number;
  leaves: number;
  fireflies: number;
  groundDetail: number;
  maxDpr: number;
};

const PLANT_SLOTS = 64;
const PETALS = [
  '#f27aa1',
  '#ff8c6b',
  '#7d95ff',
  '#ffd45a',
  '#fff4ee',
  '#c58cff',
];

const BLOBS: [number, number, number, number][] = [
  [0, 3.75, 0, 1.65],
  [-1.35, 3.35, 0.25, 1.2],
  [1.4, 3.45, -0.2, 1.25],
  [0.35, 4.55, 0.15, 1.3],
  [-0.75, 4.3, -0.5, 1.1],
  [0.95, 4.2, 0.6, 1.05],
  [-0.1, 3.05, 0.8, 1.0],
  [2.1, 3.0, 0.2, 0.75],
  [-2.05, 2.95, -0.1, 0.7],
];

// Seeded PRNG so the lone hill tree keeps the same silhouette on every visit.
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Zero-GC Camera & 4x4 Matrix Math

export class CameraRig {
  readonly view = new Float32Array(16);
  readonly proj = new Float32Array(16);
  readonly viewProj = new Float32Array(16);
  readonly pos = new Float32Array(3);
  readonly right = new Float32Array(3);
  readonly up = new Float32Array(3);
  readonly back = new Float32Array(3);
  aspect = 16 / 9;
  tanHalfFov = Math.tan((45 * Math.PI) / 360);

  setPerspective(fovDeg: number, aspect: number, near = 0.1, far = 1000) {
    this.aspect = Math.max(aspect, 0.01);
    const halfRad = (fovDeg * Math.PI) / 360;
    this.tanHalfFov = Math.tan(halfRad);
    const f = 1 / this.tanHalfFov;
    const nf = 1 / (near - far);
    const m = this.proj;
    m.fill(0);
    m[0] = f / this.aspect;
    m[5] = f;
    m[10] = (far + near) * nf;
    m[11] = -1;
    m[14] = 2 * far * near * nf;
  }

  lookAt(
    ex: number,
    ey: number,
    ez: number,
    tx: number,
    ty: number,
    tz: number,
  ) {
    this.pos[0] = ex;
    this.pos[1] = ey;
    this.pos[2] = ez;

    let zx = ex - tx;
    let zy = ey - ty;
    let zz = ez - tz;
    let inv = 1 / Math.hypot(zx, zy, zz);
    zx *= inv;
    zy *= inv;
    zz *= inv;

    // right = normalize(cross((0,1,0), z)) = normalize((zz, 0, -zx))
    let rx = zz;
    let ry = 0;
    let rz = -zx;
    inv = 1 / Math.hypot(rx, ry, rz);
    rx *= inv;
    ry *= inv;
    rz *= inv;

    // up = cross(z, right)
    const ux = zy * rz - zz * ry;
    const uy = zz * rx - zx * rz;
    const uz = zx * ry - zy * rx;

    this.right[0] = rx;
    this.right[1] = ry;
    this.right[2] = rz;
    this.up[0] = ux;
    this.up[1] = uy;
    this.up[2] = uz;
    this.back[0] = zx;
    this.back[1] = zy;
    this.back[2] = zz;

    const v = this.view;
    v[0] = rx;
    v[1] = ux;
    v[2] = zx;
    v[3] = 0;
    v[4] = ry;
    v[5] = uy;
    v[6] = zy;
    v[7] = 0;
    v[8] = rz;
    v[9] = uz;
    v[10] = zz;
    v[11] = 0;
    v[12] = -(rx * ex + ry * ey + rz * ez);
    v[13] = -(ux * ex + uy * ey + uz * ez);
    v[14] = -(zx * ex + zy * ey + zz * ez);
    v[15] = 1;

    // viewProj = proj * view
    const p = this.proj;
    const out = this.viewProj;
    for (let col = 0; col < 4; col++) {
      const c = col * 4;
      const v0 = v[c];
      const v1 = v[c + 1];
      const v2 = v[c + 2];
      const v3 = v[c + 3];
      out[c] = p[0] * v0 + p[4] * v1 + p[8] * v2 + p[12] * v3;
      out[c + 1] = p[1] * v0 + p[5] * v1 + p[9] * v2 + p[13] * v3;
      out[c + 2] = p[2] * v0 + p[6] * v1 + p[10] * v2 + p[14] * v3;
      out[c + 3] = p[3] * v0 + p[7] * v1 + p[11] * v2 + p[15] * v3;
    }
  }

  /** Populates `out` with a world-space ray from NDC `(ndcX, ndcY)`. */
  setRayFromNdc(ndcX: number, ndcY: number, out: Ray) {
    out.origin.x = this.pos[0];
    out.origin.y = this.pos[1];
    out.origin.z = this.pos[2];
    const sx = ndcX * this.aspect * this.tanHalfFov;
    const sy = ndcY * this.tanHalfFov;
    const dx = this.right[0] * sx + this.up[0] * sy - this.back[0];
    const dy = this.right[1] * sx + this.up[1] * sy - this.back[1];
    const dz = this.right[2] * sx + this.up[2] * sy - this.back[2];
    const inv = 1 / Math.hypot(dx, dy, dz);
    out.dir.x = dx * inv;
    out.dir.y = dy * inv;
    out.dir.z = dz * inv;
  }
}

// ---------------------------------------------------------------------------
// GLSL 300 es Shaders

const GROUND_VS = `${GLSL_HEADER}
uniform mat4 uViewProj;
layout(location = 0) in vec3 aPos;
layout(location = 1) in float aNoise;
out vec3 vWorld;
out float vNoise;
void main(){
  vWorld = aPos;
  vNoise = aNoise;
  gl_Position = uViewProj * vec4(aPos, 1.0);
}
`;

const GROUND_FS = `${GLSL_HEADER}
${FOG_GLSL}
${COLORSPACE_GLSL}
uniform vec2 uHill;
uniform vec3 uGround;
uniform vec3 uGroundDark;
uniform vec3 uGrassTip;
uniform vec3 uHorizon;
in vec3 vWorld;
in float vNoise;
out vec4 fragColor;
void main(){
  float d = distance(vWorld, uCameraPos);
  vec3 col = mix(uGroundDark, uGround, 0.5 + vNoise);
  col = mix(col, mix(uGround, uGrassTip, 0.35), smoothstep(14.0, 50.0, d));
  // Soft ambient-occlusion shadow grounding the lone tree onto the hill.
  vec2 dTree = vWorld.xz - uHill;
  col *= 1.0 - 0.36 * exp(-dot(dTree, dTree) / 9.0);
  // Distant ridges pick up a little atmospheric haze before full fog.
  col = mix(col, uHorizon, smoothstep(0.0, 9.0, vWorld.y - 3.5) * 0.25);
  fragColor = vec4(linearToSRGB(applyFog(col, vWorld)), 1.0);
}
`;

const BARK_VS = `${GLSL_HEADER}
uniform mat4 uViewProj;
uniform vec3 uTreePos;
uniform float uTreeScale;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
out vec3 vNormalW;
out vec3 vWorld;
void main(){
  vec3 w = uTreePos + (aPos + vec3(0.0, -0.15, 0.0)) * uTreeScale;
  vWorld = w;
  vNormalW = normalize(aNormal);
  gl_Position = uViewProj * vec4(w, 1.0);
}
`;

const BARK_FS = `${GLSL_HEADER}
${FOG_GLSL}
${COLORSPACE_GLSL}
uniform vec3 uTrunk;
uniform vec3 uSunDir;
in vec3 vNormalW;
in vec3 vWorld;
out vec4 fragColor;
void main(){
  float l = dot(normalize(vNormalW), uSunDir) * 0.35 + 0.65;
  fragColor = vec4(linearToSRGB(applyFog(uTrunk * l, vWorld)), 1.0);
}
`;

const LEAF_VS = `${GLSL_HEADER}
uniform mat4 uView;
uniform mat4 uProj;
uniform vec3 uTreePos;
uniform float uTreeScale;
uniform float uTime;
uniform float uWind;
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec3 aOffset;
layout(location = 2) in vec4 aLeaf;
layout(location = 3) in float aScale;
out vec2 vUv;
out vec3 vNormalW;
out float vRand;
out vec3 vWorld;
out float vHeight;
void main(){
  vec3 center = uTreePos + aOffset * uTreeScale;
  float sway = sin(uTime * 1.1 + aOffset.x * 0.9 + aOffset.y * 0.6) * 0.05
             + sin(uTime * 2.3 + aLeaf.w * 20.0) * 0.015;
  center.x += sway * uWind * (aOffset.y - 2.0);
  vec4 mv = uView * vec4(center, 1.0);
  float a = aLeaf.w * 6.2831;
  float ca = cos(a);
  float sa = sin(a);
  mat2 rot = mat2(ca, sa, -sa, ca);
  mv.xy += rot * aPos * aScale;
  gl_Position = uProj * mv;
  vUv = aPos * 2.0;
  vNormalW = normalize(aLeaf.xyz);
  vRand = aLeaf.w;
  vWorld = center;
  vHeight = aOffset.y;
}
`;

const LEAF_FS = `${GLSL_HEADER}
${FOG_GLSL}
${COLORSPACE_GLSL}
uniform vec3 uTreeDark;
uniform vec3 uTreeLight;
uniform vec3 uGlow;
uniform vec3 uSunDir;
uniform float uBacklight;
in vec2 vUv;
in vec3 vNormalW;
in float vRand;
in vec3 vWorld;
in float vHeight;
out vec4 fragColor;
void main(){
  float ang = atan(vUv.y, vUv.x);
  float r = length(vUv);
  float edge = 0.93 + sin(ang * 3.0 + vRand * 31.0) * 0.06;
  if (r > edge) discard;
  vec3 key = normalize(vec3(uSunDir.x * 0.5, 0.85, 0.4));
  float lambert = dot(vNormalW, key) * 0.5 + 0.5;
  float up = smoothstep(2.4, 5.6, vHeight);
  vec3 col = mix(uTreeDark, uTreeLight, clamp(lambert * 0.8 + up * 0.25 - 0.17 + vRand * 0.07, 0.0, 1.0));
  col *= 0.85 + 0.15 * (1.0 - r);
  vec3 V = normalize(vWorld - uCameraPos);
  float back = pow(max(dot(V, uSunDir), 0.0), 3.0);
  float rim = smoothstep(0.1, 0.9, 1.0 - max(dot(vNormalW, -V), 0.0));
  col += uGlow * back * rim * 0.6 * uBacklight;
  fragColor = vec4(linearToSRGB(applyFog(col, vWorld)), 1.0);
}
`;

const GRASS_VS = `${GLSL_HEADER}
${NOISE_GLSL}
${FIELD_GLSL}
uniform mat4 uViewProj;
layout(location = 0) in vec2 aPos;   // x half-width, y t (0..1)
layout(location = 1) in vec4 aBlade; // x, z, facing angle, rand
layout(location = 2) in vec3 aSize;  // height, width, pre-baked baseY
out float vT;
out float vRand;
out float vBend;
out vec3 vWorld;
void main(){
  float t = aPos.y;
  vec2 base = aBlade.xy;
  float r = aBlade.z;
  vec2 facing = vec2(cos(r), sin(r));
  vec2 side = vec2(-facing.y, facing.x);

  vec2 wind = windAt(base, uTime);
  float flutter = sin(uTime * 2.6 + aBlade.w * 40.0) * 0.07 * uWind;
  vec2 push = pushAt(base);
  vec2 bend = facing * (0.16 + aBlade.w * 0.24 + flutter) + wind + push * 1.45;

  vec3 world = vec3(base.x, aSize.z, base.y);
  world += bendOffset(bend, aSize.x, t);
  world.xz += side * aPos.x * aSize.y;

  vT = t;
  vRand = aBlade.w;
  vBend = length(push) + length(wind) * 0.4;
  vWorld = world;
  gl_Position = uViewProj * vec4(world, 1.0);
}
`;

const GRASS_FS = `${GLSL_HEADER}
${FOG_GLSL}
${COLORSPACE_GLSL}
uniform vec2 uHill;
uniform vec3 uGrassBase;
uniform vec3 uGrassTip;
uniform vec3 uGrassTipAlt;
uniform vec3 uSheen;
uniform vec3 uSun;
uniform vec3 uSunDir;
uniform float uBacklight;
in float vT;
in float vRand;
in float vBend;
in vec3 vWorld;
out vec4 fragColor;
void main(){
  vec3 tip = mix(uGrassTip, uGrassTipAlt, smoothstep(0.15, 0.95, vRand));
  vec3 col = mix(uGrassBase, tip, smoothstep(0.0, 0.95, vT));
  col *= 0.5 + 0.5 * smoothstep(0.0, 0.6, vT);
  vec2 dTree = vWorld.xz - uHill;
  col *= 1.0 - 0.26 * exp(-dot(dTree, dTree) / 9.5) * (1.0 - vT * 0.5);
  col = mix(col, uSheen, smoothstep(0.3, 1.1, vBend) * vT * 0.32);
  vec3 V = normalize(vWorld - uCameraPos);
  float back = pow(max(dot(V, uSunDir), 0.0), 5.0);
  col += uSun * back * vT * vT * uBacklight;
  fragColor = vec4(linearToSRGB(applyFog(col, vWorld)), 1.0);
}
`;

const FLOWER_VS = `${GLSL_HEADER}
${NOISE_GLSL}
${FIELD_GLSL}
uniform mat4 uView;
uniform mat4 uProj;
uniform float uClock;
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec4 aFlower; // x, z, stem height, rand
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec2 aBornY;  // born clock, pre-baked baseY
out vec2 vUv;
out vec3 vColor;
out float vRand;
out vec3 vWorld;
float easeOutBack(float x){
  float c1 = 1.70158;
  float c3 = c1 + 1.0;
  float t = x - 1.0;
  return 1.0 + c3 * t * t * t + c1 * t * t;
}
void main(){
  if (aBornY.x > 1e5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec2 base = aFlower.xy;
  float grow = aBornY.x < -100.0
    ? 1.0
    : easeOutBack(clamp((uClock - aBornY.x) / 0.9, 0.0, 1.0));
  vec2 bend = windAt(base, uTime) + pushAt(base) * 1.45 + vec2(0.08, 0.05);
  vec3 head = vec3(base.x, aBornY.y, base.y)
            + bendOffset(bend, aFlower.z * max(grow, 0.0), 1.0);
  vec4 mv = uView * vec4(head, 1.0);
  float boost = aBornY.x < -100.0 ? 1.0 : 2.0;
  float size = (0.05 + aFlower.w * 0.03) * boost * max(grow, 0.0);
  mv.xy += aPos * size * 2.0;
  gl_Position = uProj * mv;
  vUv = aPos * 2.0;
  vColor = aColor;
  vRand = aFlower.w;
  vWorld = head;
}
`;

const FLOWER_FS = `${GLSL_HEADER}
${FOG_GLSL}
${COLORSPACE_GLSL}
uniform float uFlowerLight;
uniform vec3 uHorizon;
in vec2 vUv;
in vec3 vColor;
in float vRand;
in vec3 vWorld;
out vec4 fragColor;
void main(){
  float r = length(vUv);
  float a = atan(vUv.y, vUv.x);
  float petals = 0.6 + 0.4 * cos(a * 5.0 + vRand * 6.2831);
  if (r > petals) discard;
  vec3 col = vColor * (0.78 + 0.22 * (1.0 - r));
  col = mix(col, vec3(1.0, 0.86, 0.35), 1.0 - smoothstep(0.14, 0.24, r));
  col *= uFlowerLight;
  col += uHorizon * (1.0 - uFlowerLight) * 0.12;
  fragColor = vec4(linearToSRGB(applyFog(col, vWorld)), 1.0);
}
`;

// Fullscreen triangle sky drawn LAST with LEQUAL depth test so Early-Z skips
// every opaque ground/grass/tree pixel before executing FBM clouds & stars.
const SKY_VS = `${GLSL_HEADER}
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform vec3 uCamBack;
uniform float uAspect;
uniform float uTanHalfFov;
layout(location = 0) in vec2 aPos;
out vec3 vDir;
void main(){
  vDir = uCamRight * (aPos.x * uAspect * uTanHalfFov)
       + uCamUp * (aPos.y * uTanHalfFov)
       - uCamBack;
  gl_Position = vec4(aPos, 1.0, 1.0);
}
`;

const SKY_FS = `${GLSL_HEADER}
${NOISE_GLSL}
${COLORSPACE_GLSL}
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uGlow;
uniform vec3 uSun;
uniform vec3 uCloud;
uniform vec3 uFog;
uniform vec3 uSunDir;
uniform float uSunSize;
uniform float uGlowStrength;
uniform float uCloudAmount;
uniform float uStars;
uniform float uClock;
in vec3 vDir;
out vec4 fragColor;

float hash13(vec3 p3){
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

float fbm(vec2 p){
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * snoise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return v;
}

void main(){
  vec3 d = normalize(vDir);
  float y = d.y;
  float hz = pow(1.0 - clamp(y, 0.0, 1.0), 3.2);
  vec3 col = mix(uZenith, uHorizon, hz);

  float sd = dot(d, uSunDir);
  float glow = pow(max(sd, 0.0), 6.0) * uGlowStrength;
  col += uGlow * glow * (0.35 + 0.65 * hz);

  // Night stars with realistic blue-white -> warm-amber color temperature variation.
  if (uStars > 0.001) {
    vec3 sp = d * 130.0;
    vec3 cell = floor(sp);
    float h = hash13(cell);
    vec3 off = vec3(hash13(cell + 7.1), hash13(cell + 3.7), hash13(cell + 1.3)) - 0.5;
    float dist = length(fract(sp) - 0.5 - off * 0.6);
    float star = step(0.986, h) * (1.0 - smoothstep(0.0, 0.16, dist));
    float twinkle = 0.55 + 0.45 * sin(uClock * (1.5 + h * 3.0) + h * 80.0);
    float temp = hash13(cell + 19.7);
    vec3 starTint = mix(
      vec3(0.76, 0.88, 1.0),
      mix(vec3(0.98, 0.98, 1.0), vec3(1.0, 0.87, 0.7), smoothstep(0.5, 0.95, temp)),
      smoothstep(0.15, 0.55, temp)
    );
    col += starTint * star * twinkle * uStars * smoothstep(0.06, 0.4, y);
  }

  // Drifting FBM cloud dome.
  vec2 cp = d.xz / (y + 0.14) * 1.3 + vec2(uClock * 0.012, uClock * 0.004);
  float c = fbm(cp * 0.55);
  float band = smoothstep(0.03, 0.2, y) * (1.0 - smoothstep(0.5, 0.85, y));
  float cloud = smoothstep(0.12, 0.66, c) * band * uCloudAmount;
  vec3 cloudCol = uCloud + uGlow * glow * 0.6;

  // Sun / moon disc + halo partly veiled by clouds.
  float disc = smoothstep(cos(uSunSize), cos(uSunSize * 0.82), sd);
  float halo = pow(max(sd, 0.0), 900.0) * 0.35
             + pow(max(sd, 0.0), 120.0) * 0.16 * uGlowStrength;
  col = mix(col, uSun, disc * (1.0 - cloud * 0.6));
  col += uSun * halo;
  col = mix(col, cloudCol, cloud * 0.85);

  col = mix(col, uFog, 1.0 - smoothstep(-0.06, 0.015, y));
  fragColor = vec4(linearToSRGB(col), 1.0);
}
`;

// Shared atmospheric particle pass: sunlit morning pollen drift + evening/night fireflies.
const PARTICLE_VS = `${GLSL_HEADER}
${TERRAIN_GLSL}
uniform mat4 uView;
uniform mat4 uProj;
uniform float uClock;
uniform float uFireflies;
uniform float uPollen;
uniform float uPixelRatio;
layout(location = 0) in vec4 aSeed; // x, height, z, phase
out float vFirefly;
out float vPollen;
void main(){
  float ph = aSeed.w * 6.2831;
  vec3 p = vec3(aSeed.x, 0.0, aSeed.z);
  float driftScale = mix(1.0, 1.35, clamp(uPollen, 0.0, 1.0));
  p.x += (sin(uClock * 0.31 + ph) * 0.9 + sin(uClock * 0.83 + ph * 2.0) * 0.25) * driftScale;
  p.z += cos(uClock * 0.27 + ph * 1.3) * 0.9;
  p.y = terrainHeight(p.xz) + aSeed.y + sin(uClock * 0.55 + ph * 0.7) * 0.35;
  vec4 mv = uView * vec4(p, 1.0);
  gl_Position = uProj * mv;
  float blink = smoothstep(0.15, 1.0, sin(uClock * 1.6 + ph * 3.0) * 0.5 + 0.5);
  float mote = 0.45 + 0.55 * (sin(uClock * 0.9 + ph * 2.3) * 0.5 + 0.5);
  vFirefly = blink * uFireflies;
  vPollen = mote * uPollen;
  float fireflySize = (95.0 * uPixelRatio) / max(-mv.z, 0.5) * (0.55 + blink * 0.6);
  float pollenSize = (30.0 * uPixelRatio) / max(-mv.z, 0.5) * (0.6 + mote * 0.4);
  float blendWeight = uFireflies / max(uFireflies + uPollen, 0.001);
  gl_PointSize = min(mix(pollenSize, fireflySize, blendWeight), 64.0);
}
`;

const PARTICLE_FS = `${GLSL_HEADER}
${COLORSPACE_GLSL}
uniform vec3 uFirefly;
uniform vec3 uPollenColor;
in float vFirefly;
in float vPollen;
out vec4 fragColor;
void main(){
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float core = pow(1.0 - smoothstep(0.0, 0.5, d), 2.4);
  vec3 fCol = uFirefly * core * vFirefly * 1.8;
  vec3 pCol = uPollenColor * core * vPollen * 0.72;
  float alpha = clamp(core * (vFirefly + vPollen * 0.65), 0.0, 1.0);
  fragColor = vec4(linearToSRGB(fCol + pCol), alpha);
}
`;

// ---------------------------------------------------------------------------
// Procedural Geometry Builders

function buildGroundGeometry(detail: number, hill: Vec2) {
  const segsX = detail * 2;
  const segsZ = detail;
  const cols = segsX + 1;
  const rows = segsZ + 1;
  const count = cols * rows;
  const positions = new Float32Array(count * 3);
  const noises = new Float32Array(count);

  let vi = 0;
  for (let iz = 0; iz <= segsZ; iz++) {
    const z = -157 + (iz / segsZ) * 170;
    for (let ix = 0; ix <= segsX; ix++) {
      const x = -140 + (ix / segsX) * 280;
      positions[vi * 3] = x;
      positions[vi * 3 + 1] = terrainHeight(x, z, hill);
      positions[vi * 3 + 2] = z;
      noises[vi] =
        snoise2d(x * 0.18, z * 0.18) * 0.5 + snoise2d(x * 0.6, z * 0.6) * 0.25;
      vi++;
    }
  }

  const indices = new Uint32Array(segsX * segsZ * 6);
  let ii = 0;
  for (let iz = 0; iz < segsZ; iz++) {
    for (let ix = 0; ix < segsX; ix++) {
      const a = iz * cols + ix;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices[ii++] = a;
      indices[ii++] = c;
      indices[ii++] = b;
      indices[ii++] = b;
      indices[ii++] = c;
      indices[ii++] = d;
    }
  }
  return { positions, noises, indices };
}

function buildCylinder(
  rTop: number,
  rBottom: number,
  height: number,
  radialSegs: number,
  heightSegs: number,
) {
  const cols = radialSegs + 1;
  const rows = heightSegs + 1;
  const positions = new Float32Array(cols * rows * 3);
  const normals = new Float32Array(cols * rows * 3);
  const slope = (rBottom - rTop) / height;

  let vi = 0;
  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs; // 0 = bottom, 1 = top
    const radius = rBottom + (rTop - rBottom) * v;
    const y = v * height;
    for (let ix = 0; ix <= radialSegs; ix++) {
      const theta = (ix / radialSegs) * Math.PI * 2;
      const st = Math.sin(theta);
      const ct = Math.cos(theta);
      positions[vi * 3] = radius * st;
      positions[vi * 3 + 1] = y;
      positions[vi * 3 + 2] = radius * ct;

      const inv = 1 / Math.hypot(st, slope, ct);
      normals[vi * 3] = st * inv;
      normals[vi * 3 + 1] = slope * inv;
      normals[vi * 3 + 2] = ct * inv;
      vi++;
    }
  }

  const indices = new Uint32Array(radialSegs * heightSegs * 6);
  let ii = 0;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * cols + ix;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices[ii++] = a;
      indices[ii++] = b;
      indices[ii++] = c;
      indices[ii++] = b;
      indices[ii++] = d;
      indices[ii++] = c;
    }
  }
  return { positions, normals, indices };
}

function buildBarkGeometry() {
  const parts: {
    positions: Float32Array;
    normals: Float32Array;
    indices: Uint32Array;
  }[] = [];

  const trunk = buildCylinder(0.13, 0.28, 3.6, 10, 10);
  for (let i = 0; i < trunk.positions.length; i += 3) {
    const y = trunk.positions[i + 1];
    trunk.positions[i] += Math.sin(y * 0.9) * 0.12;
  }
  // Recompute smooth vertex normals on curved trunk.
  trunk.normals.fill(0);
  const tp = trunk.positions;
  const ti = trunk.indices;
  for (let i = 0; i < ti.length; i += 3) {
    const a = ti[i] * 3;
    const b = ti[i + 1] * 3;
    const c = ti[i + 2] * 3;
    const abx = tp[b] - tp[a];
    const aby = tp[b + 1] - tp[a + 1];
    const abz = tp[b + 2] - tp[a + 2];
    const acx = tp[c] - tp[a];
    const acy = tp[c + 1] - tp[a + 1];
    const acz = tp[c + 2] - tp[a + 2];
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    trunk.normals[a] += nx;
    trunk.normals[a + 1] += ny;
    trunk.normals[a + 2] += nz;
    trunk.normals[b] += nx;
    trunk.normals[b + 1] += ny;
    trunk.normals[b + 2] += nz;
    trunk.normals[c] += nx;
    trunk.normals[c + 1] += ny;
    trunk.normals[c + 2] += nz;
  }
  for (let i = 0; i < trunk.normals.length; i += 3) {
    const l = Math.hypot(
      trunk.normals[i],
      trunk.normals[i + 1],
      trunk.normals[i + 2],
    );
    if (l > 0) {
      trunk.normals[i] /= l;
      trunk.normals[i + 1] /= l;
      trunk.normals[i + 2] /= l;
    }
  }
  parts.push(trunk);

  const branches: [number, number, number, number][] = [
    [0.85, 0.3, 1.7, 2.6],
    [-0.9, -0.4, 1.6, 2.8],
    [0.4, 2.2, 1.3, 3.1],
    [-0.35, 1.0, 1.2, 3.3],
  ];
  for (const [az, ay, len, y0] of branches) {
    const b = buildCylinder(0.04, 0.09, len, 6, 1);
    const cz = Math.cos(az);
    const sz = Math.sin(az);
    const cy = Math.cos(ay);
    const sy = Math.sin(ay);
    const tx = Math.sin(y0 * 0.9) * 0.12;
    for (let i = 0; i < b.positions.length; i += 3) {
      const x = b.positions[i];
      const y = b.positions[i + 1];
      const z = b.positions[i + 2];
      // rotateZ then rotateY then translate
      const x1 = x * cz - y * sz;
      const y1 = x * sz + y * cz;
      const x2 = x1 * cy + z * sy;
      const z2 = -x1 * sy + z * cy;
      b.positions[i] = x2 + tx;
      b.positions[i + 1] = y1 + y0;
      b.positions[i + 2] = z2;

      const nx = b.normals[i];
      const ny = b.normals[i + 1];
      const nz = b.normals[i + 2];
      const nx1 = nx * cz - ny * sz;
      const ny1 = nx * sz + ny * cz;
      b.normals[i] = nx1 * cy + nz * sy;
      b.normals[i + 1] = ny1;
      b.normals[i + 2] = -nx1 * sy + nz * cy;
    }
    parts.push(b);
  }

  let totalV = 0;
  let totalI = 0;
  for (const p of parts) {
    totalV += p.positions.length / 3;
    totalI += p.indices.length;
  }
  const positions = new Float32Array(totalV * 3);
  const normals = new Float32Array(totalV * 3);
  const indices = new Uint32Array(totalI);
  let vo = 0;
  let io = 0;
  for (const p of parts) {
    positions.set(p.positions, vo * 3);
    normals.set(p.normals, vo * 3);
    for (let i = 0; i < p.indices.length; i++)
      indices[io + i] = p.indices[i] + vo;
    vo += p.positions.length / 3;
    io += p.indices.length;
  }
  return { positions, normals, indices };
}

function buildCanopyInstances(count: number) {
  const rand = mulberry32(7);
  const offsets = new Float32Array(count * 3);
  const leaf = new Float32Array(count * 4);
  const scale = new Float32Array(count);
  const totalWeight = BLOBS.reduce((s, b) => s + b[3] ** 2, 0);

  for (let i = 0; i < count; i++) {
    let pick = rand() * totalWeight;
    let blob = BLOBS[0];
    for (const b of BLOBS) {
      pick -= b[3] ** 2;
      if (pick <= 0) {
        blob = b;
        break;
      }
    }
    const u = rand() * 2 - 1;
    const th = rand() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const rr = blob[3] * Math.pow(rand(), 0.3);
    const px = blob[0] + s * Math.cos(th) * rr;
    const py = blob[1] + u * rr * 0.85;
    const pz = blob[2] + s * Math.sin(th) * rr;
    const nx = px;
    const ny = py - 3.8;
    const nz = pz;
    const inv = 1 / Math.max(Math.hypot(nx, ny, nz), 1e-5);
    offsets[i * 3] = px;
    offsets[i * 3 + 1] = py;
    offsets[i * 3 + 2] = pz;
    leaf[i * 4] = nx * inv;
    leaf[i * 4 + 1] = ny * inv;
    leaf[i * 4 + 2] = nz * inv;
    leaf[i * 4 + 3] = rand();
    scale[i] = 0.34 + rand() * 0.3;
  }
  return { offsets, leaf, scale };
}

function buildBladeMesh(segments: number) {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < segments; i++) {
    const t = i / segments;
    const w = 0.5 * Math.pow(1 - t, 0.85);
    positions.push(-w, t, w, t);
  }
  positions.push(0, 1);
  for (let i = 0; i < segments - 1; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const last = (segments - 1) * 2;
  indices.push(last, last + 1, segments * 2);
  return {
    positions: new Float32Array(positions),
    indices: new Uint16Array(indices),
  };
}

function buildGrassInstances(
  count: number,
  spread: number,
  cameraZ: number,
  hill: Vec2,
) {
  const blade = new Float32Array(count * 4);
  const size = new Float32Array(count * 3);
  const near = cameraZ - 0.4;
  for (let i = 0; i < count; i++) {
    const z = near - Math.pow(Math.random(), 1.6) * 48;
    const dist = cameraZ - z;
    const halfW = dist * spread + 2.2;
    const far = 1 + Math.max(0, dist - 5) * 0.045;
    const x = (Math.random() * 2 - 1) * halfW;
    blade[i * 4] = x;
    blade[i * 4 + 1] = z;
    blade[i * 4 + 2] = Math.random() * Math.PI * 2;
    blade[i * 4 + 3] = Math.random();
    size[i * 3] = (0.4 + Math.random() * 0.42) * (0.92 + far * 0.1);
    size[i * 3 + 1] = (0.055 + Math.random() * 0.035) * far;
    size[i * 3 + 2] = terrainHeight(x, z, hill);
  }
  return { blade, size };
}

function buildFlowerInstances(
  count: number,
  spread: number,
  cameraZ: number,
  hill: Vec2,
) {
  const total = count + PLANT_SLOTS;
  const flower = new Float32Array(total * 4);
  const color = new Float32Array(total * 3);
  const bornY = new Float32Array(total * 2);
  const petalColors = PETALS.map(hexToLinearRgb);

  for (let i = 0; i < total; i++) {
    const planted = i >= count;
    if (planted) {
      flower[i * 4 + 3] = Math.random();
      bornY[i * 2] = 1e6;
      bornY[i * 2 + 1] = 0;
    } else {
      const z = cameraZ - 4 - Math.pow(Math.random(), 1.2) * 26;
      const halfW = (cameraZ - z) * spread + 1;
      const x = (Math.random() * 2 - 1) * halfW;
      flower[i * 4] = x;
      flower[i * 4 + 1] = z;
      flower[i * 4 + 2] = 0.42 + Math.random() * 0.32;
      flower[i * 4 + 3] = Math.random();
      bornY[i * 2] = -1000;
      bornY[i * 2 + 1] = terrainHeight(x, z, hill);
    }
    const c = petalColors[Math.floor(Math.random() * petalColors.length)];
    color[i * 3] = c[0];
    color[i * 3 + 1] = c[1];
    color[i * 3 + 2] = c[2];
  }
  return { total, flower, color, bornY };
}

function buildParticleSeeds(count: number) {
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    seed[i * 4] = (Math.random() * 2 - 1) * 13;
    seed[i * 4 + 1] = 0.55 + Math.random() * 2.1;
    seed[i * 4 + 2] = 4.5 - Math.random() * 24;
    seed[i * 4 + 3] = Math.random();
  }
  return seed;
}

// ---------------------------------------------------------------------------
// WebGL2 Helpers

type ProgramHandle<K extends string> = {
  program: WebGLProgram;
  u: Record<K, WebGLUniformLocation | null>;
};

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('WebGL2 shader allocation failed');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? 'unknown shader error';
    gl.deleteShader(shader);
    throw new Error(log);
  }
  return shader;
}

function createProgram<K extends string>(
  gl: WebGL2RenderingContext,
  vsSrc: string,
  fsSrc: string,
  uniformNames: readonly K[],
): ProgramHandle<K> {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw new Error('WebGL2 program allocation failed');
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program) ?? 'unknown program link error';
    gl.deleteProgram(program);
    throw new Error(log);
  }
  const u = {} as Record<K, WebGLUniformLocation | null>;
  for (const name of uniformNames) {
    u[name] = gl.getUniformLocation(program, name);
  }
  return { program, u };
}

function bindColor(
  gl: WebGL2RenderingContext,
  loc: WebGLUniformLocation | null,
  colors: Float32Array,
  idx: number,
) {
  if (!loc) return;
  const o = idx * 3;
  gl.uniform3f(loc, colors[o], colors[o + 1], colors[o + 2]);
}

// ---------------------------------------------------------------------------
// Pure WebGL2 Meadow Renderer

export class MeadowRenderer {
  private readonly gl: WebGL2RenderingContext;
  private readonly buffers: WebGLBuffer[] = [];
  private readonly vaos: WebGLVertexArrayObject[] = [];
  private readonly programs: WebGLProgram[] = [];

  private groundVao!: WebGLVertexArrayObject;
  private groundIndexCount = 0;

  private barkVao!: WebGLVertexArrayObject;
  private barkIndexCount = 0;

  private leafVao!: WebGLVertexArrayObject;
  private leafCount = 0;

  private grassVao!: WebGLVertexArrayObject;
  private grassIndexCount = 0;
  private grassCount = 0;

  private flowerVao!: WebGLVertexArrayObject;
  private flowerBuf!: WebGLBuffer;
  private flowerBornBuf!: WebGLBuffer;
  private flowerWildCount = 0;
  private flowerTotalCount = 0;
  private flowerNextSlot = 0;
  private readonly plantScratch4 = new Float32Array(4);
  private readonly plantScratch2 = new Float32Array(2);

  private skyVao!: WebGLVertexArrayObject;

  private particleVao!: WebGLVertexArrayObject;
  private particleCount = 0;

  private hill: Vec2;
  private treePos: [number, number, number];
  private treeScale: number;

  private readonly groundProg;
  private readonly barkProg;
  private readonly leafProg;
  private readonly grassProg;
  private readonly flowerProg;
  private readonly skyProg;
  private readonly particleProg;

  constructor(
    gl: WebGL2RenderingContext,
    quality: Quality,
    spread: number,
    cameraZ: number,
    hill: Vec2,
  ) {
    this.gl = gl;
    this.hill = hill;
    this.treeScale = quality.mobile ? 1.15 : 1.25;
    this.treePos = [hill.x, terrainHeight(hill.x, hill.y, hill) - 0.05, hill.y];

    this.groundProg = createProgram(gl, GROUND_VS, GROUND_FS, [
      'uViewProj',
      'uCameraPos',
      'uHill',
      'uFog',
      'uFogNear',
      'uFogFar',
      'uGround',
      'uGroundDark',
      'uGrassTip',
      'uHorizon',
    ] as const);
    this.barkProg = createProgram(gl, BARK_VS, BARK_FS, [
      'uViewProj',
      'uTreePos',
      'uTreeScale',
      'uCameraPos',
      'uFog',
      'uFogNear',
      'uFogFar',
      'uTrunk',
      'uSunDir',
    ] as const);
    this.leafProg = createProgram(gl, LEAF_VS, LEAF_FS, [
      'uView',
      'uProj',
      'uTreePos',
      'uTreeScale',
      'uTime',
      'uWind',
      'uCameraPos',
      'uFog',
      'uFogNear',
      'uFogFar',
      'uTreeDark',
      'uTreeLight',
      'uGlow',
      'uSunDir',
      'uBacklight',
    ] as const);
    this.grassProg = createProgram(gl, GRASS_VS, GRASS_FS, [
      'uViewProj',
      'uTime',
      'uWind',
      'uTrailActiveCount',
      'uTrail',
      'uCameraPos',
      'uHill',
      'uFog',
      'uFogNear',
      'uFogFar',
      'uGrassBase',
      'uGrassTip',
      'uGrassTipAlt',
      'uSheen',
      'uSun',
      'uSunDir',
      'uBacklight',
    ] as const);
    this.flowerProg = createProgram(gl, FLOWER_VS, FLOWER_FS, [
      'uView',
      'uProj',
      'uTime',
      'uWind',
      'uClock',
      'uTrailActiveCount',
      'uTrail',
      'uCameraPos',
      'uFog',
      'uFogNear',
      'uFogFar',
      'uFlowerLight',
      'uHorizon',
    ] as const);
    this.skyProg = createProgram(gl, SKY_VS, SKY_FS, [
      'uCamRight',
      'uCamUp',
      'uCamBack',
      'uAspect',
      'uTanHalfFov',
      'uZenith',
      'uHorizon',
      'uGlow',
      'uSun',
      'uCloud',
      'uFog',
      'uSunDir',
      'uSunSize',
      'uGlowStrength',
      'uCloudAmount',
      'uStars',
      'uClock',
    ] as const);
    this.particleProg = createProgram(gl, PARTICLE_VS, PARTICLE_FS, [
      'uView',
      'uProj',
      'uHill',
      'uClock',
      'uFireflies',
      'uPollen',
      'uPixelRatio',
      'uFirefly',
      'uPollenColor',
    ] as const);

    this.programs.push(
      this.groundProg.program,
      this.barkProg.program,
      this.leafProg.program,
      this.grassProg.program,
      this.flowerProg.program,
      this.skyProg.program,
      this.particleProg.program,
    );

    this.initGeometry(quality, spread, cameraZ, hill);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.disable(gl.CULL_FACE);
    gl.clearDepth(1.0);
  }

  private createBuf(
    target: number,
    data: ArrayBufferView,
    usage: number = this.gl.STATIC_DRAW,
  ): WebGLBuffer {
    const buf = this.gl.createBuffer();
    if (!buf) throw new Error('WebGL2 buffer allocation failed');
    this.gl.bindBuffer(target, buf);
    this.gl.bufferData(target, data, usage);
    this.buffers.push(buf);
    return buf;
  }

  private createVao(): WebGLVertexArrayObject {
    const vao = this.gl.createVertexArray();
    if (!vao) throw new Error('WebGL2 VAO allocation failed');
    this.gl.bindVertexArray(vao);
    this.vaos.push(vao);
    return vao;
  }

  private initGeometry(
    quality: Quality,
    spread: number,
    cameraZ: number,
    hill: Vec2,
  ) {
    const gl = this.gl;
    const quadPos = new Float32Array([
      -0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5,
    ]);
    const quadIdx = new Uint16Array([0, 1, 2, 0, 2, 3]);
    const quadPosBuf = this.createBuf(gl.ARRAY_BUFFER, quadPos);
    const quadIdxBuf = this.createBuf(gl.ELEMENT_ARRAY_BUFFER, quadIdx);

    // 1. Ground (pre-baked terrainHeight + simplex noise)
    const ground = buildGroundGeometry(quality.groundDetail, hill);
    this.groundIndexCount = ground.indices.length;
    this.groundVao = this.createVao();
    this.createBuf(gl.ARRAY_BUFFER, ground.positions);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    this.createBuf(gl.ARRAY_BUFFER, ground.noises);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);
    this.createBuf(gl.ELEMENT_ARRAY_BUFFER, ground.indices);

    // 2. Tree Bark
    const bark = buildBarkGeometry();
    this.barkIndexCount = bark.indices.length;
    this.barkVao = this.createVao();
    this.createBuf(gl.ARRAY_BUFFER, bark.positions);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    this.createBuf(gl.ARRAY_BUFFER, bark.normals);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    this.createBuf(gl.ELEMENT_ARRAY_BUFFER, bark.indices);

    // 3. Tree Canopy (instanced billboard quads)
    const canopy = buildCanopyInstances(quality.leaves);
    this.leafCount = quality.leaves;
    this.leafVao = this.createVao();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadPosBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, quadIdxBuf);
    this.createBuf(gl.ARRAY_BUFFER, canopy.offsets);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);
    this.createBuf(gl.ARRAY_BUFFER, canopy.leaf);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);
    this.createBuf(gl.ARRAY_BUFFER, canopy.scale);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(3, 1);

    // 4. Grass (instanced tapered blades, pre-baked baseY)
    const bladeMesh = buildBladeMesh(quality.segments);
    const grass = buildGrassInstances(quality.blades, spread, cameraZ, hill);
    this.grassIndexCount = bladeMesh.indices.length;
    this.grassCount = quality.blades;
    this.grassVao = this.createVao();
    this.createBuf(gl.ARRAY_BUFFER, bladeMesh.positions);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.createBuf(gl.ELEMENT_ARRAY_BUFFER, bladeMesh.indices);
    this.createBuf(gl.ARRAY_BUFFER, grass.blade);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);
    this.createBuf(gl.ARRAY_BUFFER, grass.size);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);

    // 5. Flowers (wild + 64 click-to-plant slots)
    const flowers = buildFlowerInstances(
      quality.flowers,
      spread,
      cameraZ,
      hill,
    );
    this.flowerWildCount = quality.flowers;
    this.flowerTotalCount = flowers.total;
    this.flowerVao = this.createVao();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadPosBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, quadIdxBuf);
    this.flowerBuf = this.createBuf(
      gl.ARRAY_BUFFER,
      flowers.flower,
      gl.DYNAMIC_DRAW,
    );
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);
    this.createBuf(gl.ARRAY_BUFFER, flowers.color);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);
    this.flowerBornBuf = this.createBuf(
      gl.ARRAY_BUFFER,
      flowers.bornY,
      gl.DYNAMIC_DRAW,
    );
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(3, 1);

    // 6. Early-Z Fullscreen Sky Triangle
    this.skyVao = this.createVao();
    this.createBuf(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // 7. Fireflies & Morning Sunlit Pollen
    this.particleCount = quality.fireflies;
    this.particleVao = this.createVao();
    this.createBuf(gl.ARRAY_BUFFER, buildParticleSeeds(quality.fireflies));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

    gl.bindVertexArray(null);
  }

  /** Plants a new flower into the next ring slot via 24-byte sub-upload. */
  plant(x: number, z: number, clock: number, stem: number) {
    const gl = this.gl;
    const slot = this.flowerWildCount + (this.flowerNextSlot++ % PLANT_SLOTS);
    this.plantScratch4[0] = x;
    this.plantScratch4[1] = z;
    this.plantScratch4[2] = stem;
    this.plantScratch4[3] = Math.random();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.flowerBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, slot * 16, this.plantScratch4);

    this.plantScratch2[0] = clock;
    this.plantScratch2[1] = terrainHeight(x, z, this.hill);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.flowerBornBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, slot * 8, this.plantScratch2);
  }

  render(camera: CameraRig, state: UniformState) {
    const gl = this.gl;
    const c = state.colors;
    const n = state.numbers;
    const fogNear = n[NUMBER_INDEX.fogNear];
    const fogFar = n[NUMBER_INDEX.fogFar];
    const wind = n[NUMBER_INDEX.wind];
    const backlight = n[NUMBER_INDEX.backlight];

    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    // 1. Ground (opaque)
    {
      const { program, u } = this.groundProg;
      gl.useProgram(program);
      gl.uniformMatrix4fv(u.uViewProj, false, camera.viewProj);
      gl.uniform3fv(u.uCameraPos, camera.pos);
      gl.uniform2fv(u.uHill, state.hill);
      bindColor(gl, u.uFog, c, COLOR_INDEX.fog);
      gl.uniform1f(u.uFogNear, fogNear);
      gl.uniform1f(u.uFogFar, fogFar);
      bindColor(gl, u.uGround, c, COLOR_INDEX.ground);
      bindColor(gl, u.uGroundDark, c, COLOR_INDEX.groundDark);
      bindColor(gl, u.uGrassTip, c, COLOR_INDEX.grassTip);
      bindColor(gl, u.uHorizon, c, COLOR_INDEX.horizon);
      gl.bindVertexArray(this.groundVao);
      gl.drawElements(gl.TRIANGLES, this.groundIndexCount, gl.UNSIGNED_INT, 0);
    }

    // 2. Tree Bark (opaque)
    {
      const { program, u } = this.barkProg;
      gl.useProgram(program);
      gl.uniformMatrix4fv(u.uViewProj, false, camera.viewProj);
      gl.uniform3f(
        u.uTreePos,
        this.treePos[0],
        this.treePos[1],
        this.treePos[2],
      );
      gl.uniform1f(u.uTreeScale, this.treeScale);
      gl.uniform3fv(u.uCameraPos, camera.pos);
      bindColor(gl, u.uFog, c, COLOR_INDEX.fog);
      gl.uniform1f(u.uFogNear, fogNear);
      gl.uniform1f(u.uFogFar, fogFar);
      bindColor(gl, u.uTrunk, c, COLOR_INDEX.trunk);
      gl.uniform3fv(u.uSunDir, state.sunDir);
      gl.bindVertexArray(this.barkVao);
      gl.drawElements(gl.TRIANGLES, this.barkIndexCount, gl.UNSIGNED_INT, 0);
    }

    // 3. Tree Canopy (alpha-tested instanced quads)
    {
      const { program, u } = this.leafProg;
      gl.useProgram(program);
      gl.uniformMatrix4fv(u.uView, false, camera.view);
      gl.uniformMatrix4fv(u.uProj, false, camera.proj);
      gl.uniform3f(
        u.uTreePos,
        this.treePos[0],
        this.treePos[1],
        this.treePos[2],
      );
      gl.uniform1f(u.uTreeScale, this.treeScale);
      gl.uniform1f(u.uTime, state.time);
      gl.uniform1f(u.uWind, wind);
      gl.uniform3fv(u.uCameraPos, camera.pos);
      bindColor(gl, u.uFog, c, COLOR_INDEX.fog);
      gl.uniform1f(u.uFogNear, fogNear);
      gl.uniform1f(u.uFogFar, fogFar);
      bindColor(gl, u.uTreeDark, c, COLOR_INDEX.treeDark);
      bindColor(gl, u.uTreeLight, c, COLOR_INDEX.treeLight);
      bindColor(gl, u.uGlow, c, COLOR_INDEX.glow);
      gl.uniform3fv(u.uSunDir, state.sunDir);
      gl.uniform1f(u.uBacklight, backlight);
      gl.bindVertexArray(this.leafVao);
      gl.drawElementsInstanced(
        gl.TRIANGLES,
        6,
        gl.UNSIGNED_SHORT,
        0,
        this.leafCount,
      );
    }

    // 4. Grass (opaque instanced blades)
    {
      const { program, u } = this.grassProg;
      gl.useProgram(program);
      gl.uniformMatrix4fv(u.uViewProj, false, camera.viewProj);
      gl.uniform1f(u.uTime, state.time);
      gl.uniform1f(u.uWind, wind);
      gl.uniform1i(u.uTrailActiveCount, state.trailActiveCount);
      if (state.trailActiveCount > 0) {
        gl.uniform4fv(u.uTrail, state.trail);
      }
      gl.uniform3fv(u.uCameraPos, camera.pos);
      gl.uniform2fv(u.uHill, state.hill);
      bindColor(gl, u.uFog, c, COLOR_INDEX.fog);
      gl.uniform1f(u.uFogNear, fogNear);
      gl.uniform1f(u.uFogFar, fogFar);
      bindColor(gl, u.uGrassBase, c, COLOR_INDEX.grassBase);
      bindColor(gl, u.uGrassTip, c, COLOR_INDEX.grassTip);
      bindColor(gl, u.uGrassTipAlt, c, COLOR_INDEX.grassTipAlt);
      bindColor(gl, u.uSheen, c, COLOR_INDEX.sheen);
      bindColor(gl, u.uSun, c, COLOR_INDEX.sun);
      gl.uniform3fv(u.uSunDir, state.sunDir);
      gl.uniform1f(u.uBacklight, backlight);
      gl.bindVertexArray(this.grassVao);
      gl.drawElementsInstanced(
        gl.TRIANGLES,
        this.grassIndexCount,
        gl.UNSIGNED_SHORT,
        0,
        this.grassCount,
      );
    }

    // 5. Flowers (alpha-tested instanced blooms)
    {
      const { program, u } = this.flowerProg;
      gl.useProgram(program);
      gl.uniformMatrix4fv(u.uView, false, camera.view);
      gl.uniformMatrix4fv(u.uProj, false, camera.proj);
      gl.uniform1f(u.uTime, state.time);
      gl.uniform1f(u.uWind, wind);
      gl.uniform1f(u.uClock, state.clock);
      gl.uniform1i(u.uTrailActiveCount, state.trailActiveCount);
      if (state.trailActiveCount > 0) {
        gl.uniform4fv(u.uTrail, state.trail);
      }
      gl.uniform3fv(u.uCameraPos, camera.pos);
      bindColor(gl, u.uFog, c, COLOR_INDEX.fog);
      gl.uniform1f(u.uFogNear, fogNear);
      gl.uniform1f(u.uFogFar, fogFar);
      gl.uniform1f(u.uFlowerLight, n[NUMBER_INDEX.flowerLight]);
      bindColor(gl, u.uHorizon, c, COLOR_INDEX.horizon);
      gl.bindVertexArray(this.flowerVao);
      gl.drawElementsInstanced(
        gl.TRIANGLES,
        6,
        gl.UNSIGNED_SHORT,
        0,
        this.flowerTotalCount,
      );
    }

    // 6. Early-Z Sky (drawn LAST among opaque passes at far plane z = 1.0)
    {
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(false);
      const { program, u } = this.skyProg;
      gl.useProgram(program);
      gl.uniform3fv(u.uCamRight, camera.right);
      gl.uniform3fv(u.uCamUp, camera.up);
      gl.uniform3fv(u.uCamBack, camera.back);
      gl.uniform1f(u.uAspect, camera.aspect);
      gl.uniform1f(u.uTanHalfFov, camera.tanHalfFov);
      bindColor(gl, u.uZenith, c, COLOR_INDEX.zenith);
      bindColor(gl, u.uHorizon, c, COLOR_INDEX.horizon);
      bindColor(gl, u.uGlow, c, COLOR_INDEX.glow);
      bindColor(gl, u.uSun, c, COLOR_INDEX.sun);
      bindColor(gl, u.uCloud, c, COLOR_INDEX.cloud);
      bindColor(gl, u.uFog, c, COLOR_INDEX.fog);
      gl.uniform3fv(u.uSunDir, state.sunDir);
      gl.uniform1f(u.uSunSize, n[NUMBER_INDEX.sunSize]);
      gl.uniform1f(u.uGlowStrength, n[NUMBER_INDEX.glowStrength]);
      gl.uniform1f(u.uCloudAmount, n[NUMBER_INDEX.cloudAmount]);
      gl.uniform1f(u.uStars, n[NUMBER_INDEX.stars]);
      gl.uniform1f(u.uClock, state.clock);
      gl.bindVertexArray(this.skyVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.depthFunc(gl.LESS);
    }

    // 7. Fireflies & Morning Sunlit Pollen (additive blended particles)
    const fireflies = n[NUMBER_INDEX.fireflies];
    const pollen = n[NUMBER_INDEX.pollen];
    if (fireflies > 0.01 || pollen > 0.01) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);
      const { program, u } = this.particleProg;
      gl.useProgram(program);
      gl.uniformMatrix4fv(u.uView, false, camera.view);
      gl.uniformMatrix4fv(u.uProj, false, camera.proj);
      gl.uniform2fv(u.uHill, state.hill);
      gl.uniform1f(u.uClock, state.clock);
      gl.uniform1f(u.uFireflies, fireflies);
      gl.uniform1f(u.uPollen, pollen);
      gl.uniform1f(u.uPixelRatio, state.pixelRatio);
      bindColor(gl, u.uFirefly, c, COLOR_INDEX.firefly);
      bindColor(gl, u.uPollenColor, c, COLOR_INDEX.pollenColor);
      gl.bindVertexArray(this.particleVao);
      gl.drawArrays(gl.POINTS, 0, this.particleCount);
      gl.disable(gl.BLEND);
    }

    gl.depthMask(true);
    gl.bindVertexArray(null);
  }

  dispose() {
    const gl = this.gl;
    for (const v of this.vaos) gl.deleteVertexArray(v);
    for (const b of this.buffers) gl.deleteBuffer(b);
    for (const p of this.programs) gl.deleteProgram(p);
    this.vaos.length = 0;
    this.buffers.length = 0;
    this.programs.length = 0;
  }
}

export { TRAIL_SIZE };
