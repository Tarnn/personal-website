// Time of day is the site's theme: it drives both the CSS tokens (via
// `data-tod` on <html>) and the WebGL meadow palette. Defaults to the
// visitor's local clock until they pick one, which is then persisted.

export const TIMES_OF_DAY = ['morning', 'golden', 'night'] as const;
export type TimeOfDay = (typeof TIMES_OF_DAY)[number];

export const TOD_STORAGE_KEY = 'tod';

export function isTimeOfDay(value: unknown): value is TimeOfDay {
  return (
    typeof value === 'string' &&
    (TIMES_OF_DAY as readonly string[]).includes(value)
  );
}

export function timeOfDayForHour(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 16) return 'morning';
  if (hour >= 16 && hour < 20) return 'golden';
  return 'night';
}

/**
 * Inline <head> script: resolves the time of day before first paint so the
 * page never flashes the wrong palette, and preloads the matching hero poster
 * (a CSS background the browser would otherwise find late). Must stay
 * dependency-free; the poster paths mirror `.hero-poster` in globals.css.
 */
export const TOD_INIT_SCRIPT = `(function(){try{var k='${TOD_STORAGE_KEY}',s=null;try{s=localStorage.getItem(k)}catch(e){}var t=(s==='morning'||s==='golden'||s==='night')?s:null;if(!t){var h=new Date().getHours();t=h>=5&&h<16?'morning':h>=16&&h<20?'golden':'night'}var d=document.documentElement;d.setAttribute('data-js','');d.setAttribute('data-tod',t);d.classList.toggle('dark',t!=='morning');d.style.colorScheme=t==='morning'?'light':'dark';var m=matchMedia('(max-width:767px),(pointer:coarse)').matches,l=document.createElement('link');l.rel='preload';l.as='image';l.type='image/webp';l.setAttribute('fetchpriority','high');l.href='/meadow/'+t+(m?'-mobile':'-desktop')+'.webp';document.head.appendChild(l)}catch(e){}})();`;

// ---------------------------------------------------------------------------
// Tiny external store (useSyncExternalStore-compatible). The DOM attribute is
// the source of truth so the inline script and React never disagree.

const listeners = new Set<() => void>();

export function subscribeTimeOfDay(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getTimeOfDaySnapshot(): TimeOfDay {
  const value = document.documentElement.getAttribute('data-tod');
  return isTimeOfDay(value) ? value : 'morning';
}

export function getTimeOfDayServerSnapshot(): TimeOfDay | null {
  return null;
}

function applyToDocument(tod: TimeOfDay) {
  const root = document.documentElement;
  root.setAttribute('data-tod', tod);
  root.classList.toggle('dark', tod !== 'morning');
  root.style.colorScheme = tod === 'morning' ? 'light' : 'dark';
}

type SetOptions = {
  /** Viewport point the circular reveal grows from. */
  origin?: { x: number; y: number };
};

let activeTransitionId = 0;
let activeTransition: ViewTransition | null = null;
let cleanupTimer = 0;
let lastTransitionAt = 0;

export function setTimeOfDay(tod: TimeOfDay, { origin }: SetOptions = {}) {
  if (tod === getTimeOfDaySnapshot()) return;

  try {
    localStorage.setItem(TOD_STORAGE_KEY, tod);
  } catch {
    // Private mode / blocked storage: the choice just won't persist.
  }

  const root = document.documentElement;
  const commit = () => {
    applyToDocument(tod);
    listeners.forEach((l) => l());
  };

  const clearTransitionState = () => {
    window.clearTimeout(cleanupTimer);
    cleanupTimer = 0;
    activeTransition = null;
    root.classList.remove('theme-transition');
  };

  const now = performance.now();
  const isRapidToggle =
    activeTransition !== null || now - lastTransitionAt < 250;
  lastTransitionAt = now;

  if (activeTransition) {
    try {
      activeTransition.skipTransition();
    } catch {
      // Transition already finished or skipped.
    }
    clearTransitionState();
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced || isRapidToggle) {
    activeTransitionId += 1;
    clearTransitionState();
    commit();
    return;
  }

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? window.innerHeight / 2;
  const r = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
  root.style.setProperty('--x', `${x}px`);
  root.style.setProperty('--y', `${y}px`);
  root.style.setProperty('--r', `${Math.ceil(r)}px`);
  root.classList.add('theme-transition');

  const id = ++activeTransitionId;
  try {
    const transition = document.startViewTransition(commit);
    activeTransition = transition;
    cleanupTimer = window.setTimeout(() => {
      if (activeTransitionId === id) clearTransitionState();
    }, 750);
    transition.ready.catch(() => {});
    transition.updateCallbackDone.catch(() => {});
    transition.finished
      .catch(() => {})
      .finally(() => {
        if (activeTransitionId === id) clearTransitionState();
      });
  } catch {
    commit();
    if (activeTransitionId === id) clearTransitionState();
  }
}
