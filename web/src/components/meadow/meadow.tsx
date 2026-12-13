'use client';

import { useEffect, useRef, useState } from 'react';

import { CameraRig, MeadowRenderer, type Quality } from './engine';
import { createUniformState, stepPalette, TRAIL_SIZE } from './palette';
import {
  HILL_DESKTOP,
  HILL_MOBILE,
  intersectTerrain,
  terrainHeight,
  type Ray,
} from './terrain';

import { useTimeOfDay } from '@/hooks/useTimeOfDay';
import type { TimeOfDay } from '@/lib/time-of-day';

const CAMERA_Z = 6;
const EYE_HEIGHT = 1.05;

function detectQuality(software = false): Quality {
  const mobile =
    window.matchMedia('(max-width: 767px)').matches ||
    window.matchMedia('(pointer: coarse)').matches;
  if (software) {
    return {
      mobile,
      blades: 5500,
      segments: 3,
      flowers: 55,
      leaves: 450,
      fireflies: 45,
      groundDetail: 48,
      maxDpr: 0.75,
    };
  }
  const cores = navigator.hardwareConcurrency ?? 4;
  const lowEnd = cores <= 4;
  if (mobile) {
    return {
      mobile: true,
      blades: lowEnd ? 16000 : 26000,
      segments: 4,
      flowers: 70,
      leaves: 1700,
      fireflies: 70,
      groundDetail: 70,
      maxDpr: 1.5,
    };
  }
  return {
    mobile: false,
    blades: lowEnd ? 42000 : 72000,
    segments: 5,
    flowers: 160,
    leaves: 2600,
    fireflies: 130,
    groundDetail: 110,
    maxDpr: 1.75,
  };
}

type MeadowProps = {
  /** Element whose area counts as "touching the grass" (the hero section). */
  surface: React.RefObject<HTMLElement | null>;
};

export default function Meadow({ surface }: MeadowProps) {
  const tod: TimeOfDay = useTimeOfDay() ?? 'morning';
  const todRef = useRef<TimeOfDay>(tod);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wakeRef = useRef<(() => void) | null>(null);
  const visibleRef = useRef(true);
  const reducedRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(true);
  const [failed, setFailed] = useState(false);

  // Pointer state shared between DOM listeners and the RAF loop (zero GC).
  const inputRef = useRef({
    ndcX: 0,
    ndcY: 0,
    inside: false,
    moved: false,
    plants: [] as [number, number][],
  });

  // Keep todRef synced and wake render-on-demand loop on theme changes.
  useEffect(() => {
    todRef.current = tod;
    wakeRef.current?.();
  }, [tod]);

  // Pause rendering and detach pointer listeners once scrolled off-screen.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const next = entry.isIntersecting;
        visibleRef.current = next;
        setVisible(next);
        if (next) wakeRef.current?.();
      },
      { rootMargin: '80px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Window pointer tracking — only attached while the hero is visible.
  useEffect(() => {
    if (!visible || failed) return;

    const toNdc = (clientX: number, clientY: number) => {
      const el = containerRef.current;
      const area = surface.current;
      if (!el || !area) return null;
      const r = el.getBoundingClientRect();
      const a = area.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return null;
      const inside =
        clientX >= a.left &&
        clientX <= a.right &&
        clientY >= a.top &&
        clientY <= a.bottom;
      return {
        inside,
        x: ((clientX - r.left) / r.width) * 2 - 1,
        y: -((clientY - r.top) / r.height) * 2 + 1,
      };
    };

    const onMove = (e: PointerEvent) => {
      const p = toNdc(e.clientX, e.clientY);
      if (!p) return;
      const lifted = e.type === 'pointerup' && e.pointerType !== 'mouse';
      const inp = inputRef.current;
      inp.inside = p.inside && !lifted;
      inp.ndcX = p.x;
      inp.ndcY = p.y;
      inp.moved = true;
      wakeRef.current?.();
    };

    const onLeave = () => {
      inputRef.current.inside = false;
      wakeRef.current?.();
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || !surface.current?.contains(target)) return;
      if (
        target.closest('a, button, input, textarea, select, [role="radio"]')
      ) {
        return;
      }
      const p = toNdc(e.clientX, e.clientY);
      if (!p?.inside) return;
      const inp = inputRef.current;
      inp.plants.push([p.x, p.y]);
      inp.moved = true;
      wakeRef.current?.();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onMove, { passive: true });
    window.addEventListener('pointercancel', onLeave, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    window.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onMove);
      window.removeEventListener('pointercancel', onLeave);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      window.removeEventListener('click', onClick);
    };
  }, [surface, visible, failed]);

  // Core WebGL2 engine lifecycle + RAF loop.
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      setFailed(true);
      return;
    }

    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      dbg
        ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)
        : gl.getParameter(gl.RENDERER),
    );
    const isSoftware =
      !/[?&]meadow=hq\b/.test(window.location.search) &&
      /swiftshader|llvmpipe|software|angle.*basic|microsoft basic/i.test(
        rendererStr,
      );

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedRef.current = mq.matches;

    let quality = detectQuality(isSoftware);
    let hill = quality.mobile ? HILL_MOBILE : HILL_DESKTOP;
    let fov = quality.mobile ? 62 : 45;
    let dpr = Math.min(window.devicePixelRatio || 1, quality.maxDpr);
    let cssWidth = Math.max(1, container.clientWidth || window.innerWidth);
    let cssHeight = Math.max(1, container.clientHeight || window.innerHeight);
    let aspect = cssWidth / cssHeight;
    let builtAspect = aspect;
    let baseY = EYE_HEIGHT + terrainHeight(0, CAMERA_Z, hill);
    let lookY = quality.mobile ? 7 : 3.4;

    const camera = new CameraRig();
    const state = createUniformState();
    state.hill[0] = hill.x;
    state.hill[1] = hill.y;
    state.pixelRatio = dpr;

    let renderer: MeadowRenderer | null = null;
    let contextLost = false;

    const computeSpread = () =>
      Math.tan((fov * Math.PI) / 360) * Math.max(aspect, 0.45) * 1.2;

    const syncCanvasSize = () => {
      cssWidth = Math.max(1, container.clientWidth || window.innerWidth);
      cssHeight = Math.max(1, container.clientHeight || window.innerHeight);
      aspect = cssWidth / cssHeight;
      const pxW = Math.max(1, Math.round(cssWidth * dpr));
      const pxH = Math.max(1, Math.round(cssHeight * dpr));
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
      }
      gl.viewport(0, 0, pxW, pxH);
      camera.setPerspective(fov, aspect, 0.1, 1000);
      state.pixelRatio = dpr;
    };

    const buildScene = () => {
      renderer?.dispose();
      renderer = null;
      syncCanvasSize();
      builtAspect = aspect;
      hill = quality.mobile ? HILL_MOBILE : HILL_DESKTOP;
      fov = quality.mobile ? 62 : 45;
      baseY = EYE_HEIGHT + terrainHeight(0, CAMERA_Z, hill);
      lookY = quality.mobile ? 7 : 3.4;
      state.hill[0] = hill.x;
      state.hill[1] = hill.y;
      state.settled = false;
      camera.setPerspective(fov, aspect, 0.1, 1000);
      try {
        renderer = new MeadowRenderer(
          gl,
          quality,
          computeSpread(),
          CAMERA_Z,
          hill,
        );
      } catch {
        setFailed(true);
      }
    };

    buildScene();
    if (!renderer) return;

    // Trail state (zero allocations in RAF)
    const trailSlots = Array.from({ length: TRAIL_SIZE }, () => ({
      x: 0,
      z: 0,
      w: 0,
      r: 0,
    }));
    let trailHead = 1;
    let lastPushX = 1e9;
    let lastPushZ = 1e9;
    const live = { x: 0, z: 0, w: 0 };
    let parallaxX = 0;
    let parallaxY = 0;
    const ray: Ray = {
      origin: { x: 0, y: 0, z: 0 },
      dir: { x: 0, y: 0, z: -1 },
    };
    const hitPos = { x: 0, y: 0, z: 0 };

    // Adaptive DPR monitor state
    let avgFrameMs = 16.6;
    let slowStreak = 0;
    let fastStreak = 0;

    let firstFrame = true;
    let announced = false;
    let rafId = 0;
    let softTimer = 0;
    let lastTime = 0;
    let disposed = false;

    const scheduleFrame = (immediate = false) => {
      if (
        disposed ||
        contextLost ||
        !visibleRef.current ||
        rafId ||
        softTimer
      ) {
        return;
      }
      if (isSoftware && !immediate) {
        softTimer = window.setTimeout(() => {
          softTimer = 0;
          if (!disposed && !contextLost && visibleRef.current && !rafId) {
            rafId = requestAnimationFrame(tick);
          }
        }, 40);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || contextLost || !renderer || !visibleRef.current) return;

      const rawMs = lastTime > 0 ? now - lastTime : 16.67;
      lastTime = now;
      const dt = Math.min(
        Math.max(rawMs * 0.001, 0),
        isSoftware ? 0.16 : 1 / 20,
      );
      const reduced = reducedRef.current;

      // Adaptive DPR tuning during continuous desktop/mobile animation.
      if (!isSoftware && !reduced && !firstFrame && rawMs < 200) {
        avgFrameMs = avgFrameMs * 0.9 + rawMs * 0.1;
        const targetDpr = Math.min(
          window.devicePixelRatio || 1,
          quality.maxDpr,
        );
        if (avgFrameMs > 24 && dpr > 1) {
          slowStreak++;
          fastStreak = 0;
          if (slowStreak >= 30) {
            dpr = 1;
            slowStreak = 0;
            syncCanvasSize();
          }
        } else if (avgFrameMs < 14 && dpr < targetDpr) {
          fastStreak++;
          slowStreak = 0;
          if (fastStreak >= 90) {
            dpr = targetDpr;
            fastStreak = 0;
            syncCanvasSize();
          }
        } else {
          slowStreak = 0;
          fastStreak = 0;
        }
      }

      state.clock += dt;
      if (!reduced) state.time += dt;

      const k = firstFrame ? 1 : 1 - Math.exp(-dt * 2.2);
      firstFrame = false;
      const settled = stepPalette(state, todRef.current, quality.mobile, k);

      // Camera: gentle pointer parallax + vertical rise on scroll.
      const inp = inputRef.current;
      const drift = !reduced && !quality.mobile;
      const scroll = reduced
        ? 0
        : Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
      const targetPx = inp.inside && drift ? inp.ndcX : 0;
      const targetPy = inp.inside && drift ? inp.ndcY : 0;
      const pk = reduced ? 1 : 1 - Math.exp(-dt * 1.8);
      parallaxX += (targetPx - parallaxX) * pk;
      parallaxY += (targetPy - parallaxY) * pk;

      camera.lookAt(
        parallaxX * 0.35,
        baseY + parallaxY * 0.1 + scroll * 1.6,
        CAMERA_Z,
        parallaxX * 0.6,
        lookY - scroll * 0.6,
        -20,
      );

      // Pointer -> ground hit -> live push + decaying trail.
      let hasHit = false;
      if (inp.inside) {
        camera.setRayFromNdc(inp.ndcX, inp.ndcY, ray);
        hasHit = intersectTerrain(ray, hill, 40, hitPos);
      }
      const lk = 1 - Math.exp(-dt * 6);
      if (hasHit) {
        live.x = hitPos.x;
        live.z = hitPos.z;
        live.w += (1 - live.w) * lk;
        const dx = hitPos.x - lastPushX;
        const dz = hitPos.z - lastPushZ;
        if (dx * dx + dz * dz > 0.35 * 0.35) {
          const slot = trailSlots[trailHead];
          slot.x = hitPos.x;
          slot.z = hitPos.z;
          slot.w = 0.9;
          slot.r = 0;
          lastPushX = hitPos.x;
          lastPushZ = hitPos.z;
          trailHead = 1 + (trailHead % (TRAIL_SIZE - 1));
        }
      } else {
        live.w += (0 - live.w) * lk;
      }

      // Click-to-plant flowers (64-slot ring buffer + splash impulse).
      while (inp.plants.length > 0) {
        const [px, py] = inp.plants.shift()!;
        camera.setRayFromNdc(px, py, ray);
        if (!intersectTerrain(ray, hill, 36, hitPos)) continue;
        renderer.plant(
          hitPos.x,
          hitPos.z,
          state.clock,
          0.95 + Math.random() * 0.2,
        );
        const slot = trailSlots[trailHead];
        slot.x = hitPos.x;
        slot.z = hitPos.z;
        slot.w = 1;
        slot.r = 0.6;
        trailHead = 1 + (trailHead % (TRAIL_SIZE - 1));
      }

      // Pack active trail entries contiguously so idle frames short-circuit in GLSL.
      let activeCount = 0;
      const trailBuf = state.trail;
      if (live.w > 0.002) {
        trailBuf[0] = live.x;
        trailBuf[1] = 0;
        trailBuf[2] = live.z;
        trailBuf[3] = live.w;
        activeCount = 1;
      }
      const decay = Math.exp(-dt * 1.1);
      for (let i = 1; i < TRAIL_SIZE; i++) {
        const s = trailSlots[i];
        if (s.w <= 0) continue;
        s.w *= decay;
        if (s.w < 0.002) {
          s.w = 0;
          continue;
        }
        const o = activeCount * 4;
        trailBuf[o] = s.x;
        trailBuf[o + 1] = s.r;
        trailBuf[o + 2] = s.z;
        trailBuf[o + 3] = s.w;
        activeCount++;
      }
      state.trailActiveCount = activeCount;

      renderer.render(camera, state);

      if (!announced) {
        announced = true;
        requestAnimationFrame(() => {
          if (!disposed) setReady(true);
        });
      }

      const moved = inp.moved;
      inp.moved = false;

      if (!reduced || !settled || activeCount > 0 || moved) {
        scheduleFrame();
      } else {
        lastTime = 0;
      }
    };

    wakeRef.current = () => {
      if (!disposed && !contextLost && visibleRef.current) {
        scheduleFrame(true);
      }
    };

    const onReducedChange = (e: MediaQueryListEvent) => {
      reducedRef.current = e.matches;
      scheduleFrame(true);
    };
    mq.addEventListener('change', onReducedChange);

    let resizeRaf = 0;
    const onResize = () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        if (disposed || contextLost) return;
        const nextQuality = detectQuality(isSoftware);
        const nextW = Math.max(1, container.clientWidth || window.innerWidth);
        const nextH = Math.max(1, container.clientHeight || window.innerHeight);
        const nextAspect = nextW / nextH;
        const modeChanged = nextQuality.mobile !== quality.mobile;
        const bigAspectShift = Math.abs(nextAspect / builtAspect - 1) > 0.3;
        if (modeChanged || bigAspectShift) {
          quality = nextQuality;
          dpr = Math.min(window.devicePixelRatio || 1, quality.maxDpr);
          buildScene();
        } else {
          syncCanvasSize();
        }
        scheduleFrame(true);
      });
    };
    window.addEventListener('resize', onResize, { passive: true });

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (softTimer) {
        clearTimeout(softTimer);
        softTimer = 0;
      }
      setReady(false);
    };

    const onContextRestored = () => {
      contextLost = false;
      announced = false;
      firstFrame = true;
      buildScene();
      scheduleFrame(true);
    };

    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    scheduleFrame(true);

    return () => {
      disposed = true;
      wakeRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      if (softTimer) clearTimeout(softTimer);
      cancelAnimationFrame(resizeRaf);
      mq.removeEventListener('change', onReducedChange);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      renderer?.dispose();
    };
  }, []);

  if (failed) {
    return <div ref={containerRef} className="absolute inset-0" />;
  }

  return (
    <div
      ref={containerRef}
      data-meadow-ready={ready ? 'true' : undefined}
      className="meadow-stage absolute inset-0"
      // Stays transparent over the poster until the first frame is drawn.
      style={{ opacity: ready ? 1 : 0 }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="block size-full"
        style={{ pointerEvents: 'none' }}
      />
    </div>
  );
}
