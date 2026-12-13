let cachedResult: boolean | null = null;

// Can this device run the WebGL2 meadow well? Single cheap probe run before
// the async meadow chunk is downloaded. Visitors who fail keep the poster.
export function canRunMeadow(): boolean {
  if (typeof window === 'undefined') return false;
  // scripts/posters.mjs & E2E tests render with software WebGL on purpose.
  if (new URLSearchParams(window.location.search).get('meadow') === 'force') {
    return true;
  }
  if (cachedResult !== null) return cachedResult;

  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) {
    cachedResult = false;
    return false;
  }
  if (window.matchMedia('(prefers-reduced-data: reduce)').matches) {
    cachedResult = false;
    return false;
  }
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 2) {
    cachedResult = false;
    return false;
  }

  try {
    const canvas = document.createElement('canvas');
    // Refuses a context when the GPU path is software or blocklisted.
    const gl = canvas.getContext('webgl2', {
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl) {
      cachedResult = false;
      return false;
    }
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = info
      ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
      : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedResult = !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(
      renderer,
    );
    return cachedResult;
  } catch {
    cachedResult = false;
    return false;
  }
}

/** Run `fn` once the page has loaded and the main thread is idle. */
export function whenIdle(fn: () => void, timeout = 2000): () => void {
  let cancelled = false;
  let idleId: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => {
    if (cancelled) return;
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(() => !cancelled && fn(), {
        timeout,
      });
    } else {
      timer = setTimeout(() => !cancelled && fn(), 200);
    }
  };
  if (document.readyState === 'complete') run();
  else window.addEventListener('load', run, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener('load', run);
    if (idleId !== undefined) window.cancelIdleCallback(idleId);
    if (timer) clearTimeout(timer);
  };
}
