// Terrain is analytic so the exact same function runs in GLSL (for dynamic
// particle heights) and here on CPU (pre-baked ground/grass/flower heights,
// tree placement, and pointer raycasts). Keep in lockstep with TERRAIN_GLSL
// in ./glsl.ts.

export type Vec2 = { readonly x: number; readonly y: number };
export type Vec3 = { x: number; y: number; z: number };
export type Ray = { origin: Vec3; dir: Vec3 };

export const HILL_HEIGHT = 3.2;
export const HILL_R2 = 2 * 7.5 * 7.5;

/** Where the lone tree's hill sits for each framing. */
export const HILL_DESKTOP: Vec2 = { x: 9, y: -26 };
export const HILL_MOBILE: Vec2 = { x: 3.2, y: -29 };

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export function terrainHeight(x: number, z: number, hill: Vec2): number {
  let h =
    Math.sin(x * 0.11 + 0.6) * 0.32 +
    Math.cos(z * 0.085 + x * 0.04) * 0.28 +
    Math.sin(x * 0.045 - z * 0.06) * 0.45;

  const dx = x - hill.x;
  const dz = z - hill.y;
  h += HILL_HEIGHT * Math.exp(-(dx * dx + dz * dz) / HILL_R2);

  const dx2 = x - (hill.x - 30);
  const dz2 = z - (hill.y - 18);
  h += 1.6 * Math.exp(-(dx2 * dx2 + dz2 * dz2) / 162);

  // Calm, nearly flat foreground; full relief from ~14 units out.
  const relief = 1 - smoothstep(-14, -2, z);
  h *= 0.3 + 0.7 * relief;

  // Distant ridgeline for depth.
  const far = 1 - smoothstep(-95, -48, z);
  h += far * (4 + Math.sin(x * 0.045 + 1.3) * 3 + Math.sin(x * 0.11) * 1.2);
  return h;
}

/**
 * First intersection of a ray with the terrain (march + bisection).
 * Writes into `out` (zero allocation) and returns true on hit.
 */
export function intersectTerrain(
  ray: Ray,
  hill: Vec2,
  maxDistance: number,
  out: Vec3,
): boolean {
  const { origin, dir } = ray;
  let prev = 0;
  let t = 0.2;
  while (t < maxDistance) {
    const px = origin.x + dir.x * t;
    const py = origin.y + dir.y * t;
    const pz = origin.z + dir.z * t;
    if (py <= terrainHeight(px, pz, hill)) {
      let lo = prev;
      let hi = t;
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) * 0.5;
        const mx = origin.x + dir.x * mid;
        const my = origin.y + dir.y * mid;
        const mz = origin.z + dir.z * mid;
        if (my <= terrainHeight(mx, mz, hill)) hi = mid;
        else lo = mid;
      }
      out.x = origin.x + dir.x * hi;
      out.y = origin.y + dir.y * hi;
      out.z = origin.z + dir.z * hi;
      return true;
    }
    prev = t;
    t += 0.15 + t * 0.04;
  }
  return false;
}

// CPU mirror of Ashima Arts 2D simplex noise (matching NOISE_GLSL) for
// pre-baking static ground surface variation once at geometry build time.
const mod289 = (x: number) => x - Math.floor(x * (1 / 289)) * 289;
const permute = (x: number) => mod289((x * 34 + 1) * x);
const fract = (x: number) => x - Math.floor(x);

export function snoise2d(vx: number, vy: number): number {
  const Cx = 0.211324865405187;
  const Cy = 0.366025403784439;
  const Cz = -0.577350269189626;
  const Cw = 0.024390243902439;

  const dotVCy = (vx + vy) * Cy;
  const ix0 = Math.floor(vx + dotVCy);
  const iy0 = Math.floor(vy + dotVCy);
  const dotICx = (ix0 + iy0) * Cx;
  const x0x = vx - ix0 + dotICx;
  const x0y = vy - iy0 + dotICx;

  const i1x = x0x > x0y ? 1 : 0;
  const i1y = x0x > x0y ? 0 : 1;

  const x12x = x0x + Cx - i1x;
  const x12y = x0y + Cx - i1y;
  const x12z = x0x + Cz;
  const x12w = x0y + Cz;

  const ix = mod289(ix0);
  const iy = mod289(iy0);

  const p0 = permute(permute(iy) + ix);
  const p1 = permute(permute(iy + i1y) + ix + i1x);
  const p2 = permute(permute(iy + 1) + ix + 1);

  let m0 = Math.max(0.5 - (x0x * x0x + x0y * x0y), 0);
  let m1 = Math.max(0.5 - (x12x * x12x + x12y * x12y), 0);
  let m2 = Math.max(0.5 - (x12z * x12z + x12w * x12w), 0);
  m0 = m0 * m0;
  m0 = m0 * m0;
  m1 = m1 * m1;
  m1 = m1 * m1;
  m2 = m2 * m2;
  m2 = m2 * m2;

  const xx0 = 2 * fract(p0 * Cw) - 1;
  const xx1 = 2 * fract(p1 * Cw) - 1;
  const xx2 = 2 * fract(p2 * Cw) - 1;

  const h0 = Math.abs(xx0) - 0.5;
  const h1 = Math.abs(xx1) - 0.5;
  const h2 = Math.abs(xx2) - 0.5;

  const a0 = xx0 - Math.floor(xx0 + 0.5);
  const a1 = xx1 - Math.floor(xx1 + 0.5);
  const a2 = xx2 - Math.floor(xx2 + 0.5);

  m0 *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h0 * h0);
  m1 *= 1.79284291400159 - 0.85373472095314 * (a1 * a1 + h1 * h1);
  m2 *= 1.79284291400159 - 0.85373472095314 * (a2 * a2 + h2 * h2);

  const g0 = a0 * x0x + h0 * x0y;
  const g1 = a1 * x12x + h1 * x12y;
  const g2 = a2 * x12z + h2 * x12w;

  return 130 * (m0 * g0 + m1 * g1 + m2 * g2);
}
