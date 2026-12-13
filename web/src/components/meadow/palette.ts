import type { TimeOfDay } from '@/lib/time-of-day';

type Tuple3 = [number, number, number];

export type ScenePalette = {
  // Sky
  zenith: string;
  horizon: string;
  glow: string;
  sun: string;
  sunSize: number;
  glowStrength: number;
  cloud: string;
  cloudAmount: number;
  stars: number;
  /** Direction to the sun / moon (desktop framing, tree on the right). */
  sunDir: Tuple3;
  /** Portrait framing: keeps the disc clear of the centered copy. */
  sunDirMobile: Tuple3;
  // Atmosphere
  fog: string;
  fogNear: number;
  fogFar: number;
  // Grass
  grassBase: string;
  grassTip: string;
  grassTipAlt: string;
  sheen: string;
  backlight: number;
  wind: number;
  // Ground + tree
  ground: string;
  groundDark: string;
  treeDark: string;
  treeLight: string;
  trunk: string;
  // Life
  flowerLight: number;
  fireflies: number;
  firefly: string;
  pollen: number;
  pollenColor: string;
};

export const PALETTES: Record<TimeOfDay, ScenePalette> = {
  morning: {
    zenith: '#5e98d6',
    horizon: '#d6e6f0',
    glow: '#fff1d2',
    sun: '#fffaf0',
    sunSize: 0.03,
    glowStrength: 0.5,
    cloud: '#ffffff',
    cloudAmount: 0.75,
    stars: 0,
    sunDir: [0.55, 0.48, -1],
    sunDirMobile: [0.3, 0.32, -1],
    fog: '#cfe0ea',
    fogNear: 16,
    fogFar: 150,
    grassBase: '#173d14',
    grassTip: '#8cc94a',
    grassTipAlt: '#b9d95c',
    sheen: '#eaf7c6',
    backlight: 0.25,
    wind: 1,
    ground: '#4f8a2a',
    groundDark: '#274f17',
    treeDark: '#1f3a17',
    treeLight: '#5f8a3a',
    trunk: '#3b2f22',
    flowerLight: 1,
    fireflies: 0,
    firefly: '#e9ff8a',
    pollen: 0.42,
    pollenColor: '#fff8dc',
  },
  golden: {
    zenith: '#5f3558',
    horizon: '#f0a872',
    glow: '#ff9d4f',
    sun: '#fff0cf',
    sunSize: 0.038,
    glowStrength: 0.9,
    cloud: '#f5b08f',
    cloudAmount: 0.42,
    stars: 0.06,
    sunDir: [0.25, 0.115, -1],
    sunDirMobile: [0.15, 0.11, -1],
    fog: '#df9c74',
    fogNear: 18,
    fogFar: 150,
    grassBase: '#1a2209',
    grassTip: '#b39a3c',
    grassTipAlt: '#7d9433',
    sheen: '#f5d08a',
    backlight: 0.45,
    wind: 0.85,
    ground: '#55561f',
    groundDark: '#2a2b10',
    treeDark: '#14120a',
    treeLight: '#4a4220',
    trunk: '#2a1f17',
    flowerLight: 0.92,
    fireflies: 0.35,
    firefly: '#ffd98a',
    pollen: 0.2,
    pollenColor: '#ffe0a6',
  },
  night: {
    zenith: '#0a1430',
    horizon: '#1f3263',
    glow: '#3f5896',
    sun: '#dfe6f7',
    sunSize: 0.026,
    glowStrength: 0.3,
    cloud: '#4b5b8c',
    cloudAmount: 0.3,
    stars: 1,
    sunDir: [0.45, 0.36, -1],
    sunDirMobile: [0.32, 0.2, -1],
    fog: '#17264c',
    fogNear: 10,
    fogFar: 120,
    grassBase: '#030c12',
    grassTip: '#1f5f5a',
    grassTipAlt: '#2b6b55',
    sheen: '#7fd1c0',
    backlight: 0.12,
    wind: 0.65,
    ground: '#0b2226',
    groundDark: '#040e11',
    treeDark: '#040d10',
    treeLight: '#15302f',
    trunk: '#0a1214',
    flowerLight: 0.3,
    fireflies: 1,
    firefly: '#d8ff74',
    pollen: 0,
    pollenColor: '#d8ff74',
  },
};

export const COLOR_KEYS = [
  'zenith',
  'horizon',
  'glow',
  'sun',
  'cloud',
  'fog',
  'grassBase',
  'grassTip',
  'grassTipAlt',
  'sheen',
  'ground',
  'groundDark',
  'treeDark',
  'treeLight',
  'trunk',
  'firefly',
  'pollenColor',
] as const;

export const NUMBER_KEYS = [
  'sunSize',
  'glowStrength',
  'cloudAmount',
  'stars',
  'fogNear',
  'fogFar',
  'backlight',
  'wind',
  'flowerLight',
  'fireflies',
  'pollen',
] as const;

export type ColorKey = (typeof COLOR_KEYS)[number];
export type NumberKey = (typeof NUMBER_KEYS)[number];

export const COLOR_INDEX = Object.fromEntries(
  COLOR_KEYS.map((k, i) => [k, i]),
) as Record<ColorKey, number>;

export const NUMBER_INDEX = Object.fromEntries(
  NUMBER_KEYS.map((k, i) => [k, i]),
) as Record<NumberKey, number>;

export const TRAIL_SIZE = 12;

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** Parse a `#rrggbb` hex string into linear RGB `[r, g, b]` matching Three.js. */
export function hexToLinearRgb(hex: string): Tuple3 {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  return [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)];
}

export type UniformState = {
  time: number;
  clock: number;
  pixelRatio: number;
  trailActiveCount: number;
  hill: Float32Array;
  sunDir: Float32Array;
  trail: Float32Array;
  colors: Float32Array;
  numbers: Float32Array;
  settled: boolean;
  targetKey: string;
};

export function createUniformState(): UniformState {
  const sunDir = new Float32Array([0.3, 0.3, -1]);
  const invLen = 1 / Math.hypot(sunDir[0], sunDir[1], sunDir[2]);
  sunDir[0] *= invLen;
  sunDir[1] *= invLen;
  sunDir[2] *= invLen;

  return {
    time: 0,
    clock: 0,
    pixelRatio: 1,
    trailActiveCount: 0,
    hill: new Float32Array([9, -26]),
    sunDir,
    trail: new Float32Array(TRAIL_SIZE * 4),
    colors: new Float32Array(COLOR_KEYS.length * 3),
    numbers: new Float32Array(NUMBER_KEYS.length),
    settled: false,
    targetKey: '',
  };
}

type ResolvedPalette = {
  colors: Float32Array;
  numbers: Float32Array;
  sunDir: Float32Array;
};

const resolved = new Map<string, ResolvedPalette>();

function resolve(tod: TimeOfDay, mobile: boolean): ResolvedPalette {
  const key = `${tod}:${mobile ? 1 : 0}`;
  const hit = resolved.get(key);
  if (hit) return hit;

  const p = PALETTES[tod];
  const colors = new Float32Array(COLOR_KEYS.length * 3);
  for (let i = 0; i < COLOR_KEYS.length; i++) {
    const [r, g, b] = hexToLinearRgb(p[COLOR_KEYS[i]]);
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }

  const numbers = new Float32Array(NUMBER_KEYS.length);
  for (let i = 0; i < NUMBER_KEYS.length; i++) {
    numbers[i] = p[NUMBER_KEYS[i]];
  }

  const [sx, sy, sz] = mobile ? p.sunDirMobile : p.sunDir;
  const inv = 1 / Math.hypot(sx, sy, sz);
  const sunDir = new Float32Array([sx * inv, sy * inv, sz * inv]);

  const value = { colors, numbers, sunDir };
  resolved.set(key, value);
  return value;
}

/**
 * Eases shared palette buffers toward `(tod, mobile)`. Zero allocations and
 * O(1) early exit once settled for the active target.
 */
export function stepPalette(
  u: UniformState,
  tod: TimeOfDay,
  mobile: boolean,
  k: number,
): boolean {
  const key = `${tod}:${mobile ? 1 : 0}`;
  if (u.settled && u.targetKey === key) return true;

  const target = resolve(tod, mobile);
  u.targetKey = key;

  if (k >= 1) {
    u.colors.set(target.colors);
    u.numbers.set(target.numbers);
    u.sunDir.set(target.sunDir);
    u.settled = true;
    return true;
  }

  let settled = true;
  const c = u.colors;
  const tc = target.colors;
  for (let i = 0; i < c.length; i += 3) {
    c[i] += (tc[i] - c[i]) * k;
    c[i + 1] += (tc[i + 1] - c[i + 1]) * k;
    c[i + 2] += (tc[i + 2] - c[i + 2]) * k;
    if (
      Math.abs(c[i] - tc[i]) +
        Math.abs(c[i + 1] - tc[i + 1]) +
        Math.abs(c[i + 2] - tc[i + 2]) >
      0.002
    ) {
      settled = false;
    }
  }

  const n = u.numbers;
  const tn = target.numbers;
  for (let i = 0; i < n.length; i++) {
    n[i] += (tn[i] - n[i]) * k;
    if (Math.abs(n[i] - tn[i]) > 0.002 * Math.max(1, Math.abs(tn[i]))) {
      settled = false;
    }
  }

  const d = u.sunDir;
  const td = target.sunDir;
  d[0] += (td[0] - d[0]) * k;
  d[1] += (td[1] - d[1]) * k;
  d[2] += (td[2] - d[2]) * k;
  const inv = 1 / Math.hypot(d[0], d[1], d[2]);
  d[0] *= inv;
  d[1] *= inv;
  d[2] *= inv;
  const dist = Math.hypot(d[0] - td[0], d[1] - td[1], d[2] - td[2]);
  if (dist > 0.002) settled = false;

  if (settled) {
    c.set(tc);
    n.set(tn);
    d.set(td);
  }
  u.settled = settled;
  return settled;
}
