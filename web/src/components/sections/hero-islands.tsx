'use client';

import {
  type ComponentType,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react';

import usePrefersReducedMotion from '@/hooks/usePrefersReducedMotion';
import { canRunMeadow, whenIdle } from '@/lib/gpu';

type MeadowComponent = ComponentType<{
  surface: RefObject<HTMLElement | null>;
}>;

/** Dynamically imports and mounts the pure WebGL2 meadow after first paint + idle. */
export function HeroMeadow() {
  const [MeadowComp, setMeadowComp] = useState<MeadowComponent | null>(null);
  const surfaceRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;
    surfaceRef.current = document.getElementById('top');
    const cancel = whenIdle(() => {
      if (!active || !canRunMeadow()) return;
      import('../meadow/meadow')
        .then((mod) => {
          if (active) setMeadowComp(() => mod.default);
        })
        .catch(() => {});
    });
    return () => {
      active = false;
      cancel();
    };
  }, []);

  if (!MeadowComp) return null;
  return <MeadowComp surface={surfaceRef} />;
}

/** Cycles role subtitles, pausing off-screen and freezing under reduced motion. */
export function HeroTypewriter({ roles }: { roles: readonly string[] }) {
  const reducedMotion = usePrefersReducedMotion();
  const [onScreen, setOnScreen] = useState(true);
  const [index, setIndex] = useState(0);
  const [text, setText] = useState(roles[0] ?? '');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const hero = document.getElementById('top');
    if (!hero || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { rootMargin: '80px' },
    );
    io.observe(hero);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion || !onScreen || roles.length === 0) return;
    const current = roles[index % roles.length];
    let timeout: ReturnType<typeof setTimeout>;

    if (!deleting && text === current) {
      timeout = setTimeout(() => setDeleting(true), 1800);
    } else if (deleting && text === '') {
      setDeleting(false);
      setIndex((i) => (i + 1) % roles.length);
    } else {
      timeout = setTimeout(
        () => {
          setText((prev) =>
            deleting
              ? current.slice(0, Math.max(0, prev.length - 1))
              : current.slice(0, prev.length + 1),
          );
        },
        deleting ? 45 : 85,
      );
    }
    return () => clearTimeout(timeout);
  }, [text, deleting, index, roles, reducedMotion, onScreen]);

  const display = reducedMotion ? (roles[0] ?? '') : text;

  return (
    <>
      <span className="sr-only">{roles[0]}</span>
      <span aria-hidden="true">{display}</span>
      {!reducedMotion && onScreen && (
        <span
          aria-hidden="true"
          className="bg-brand ml-1 inline-block h-4 w-[2px] animate-pulse"
        />
      )}
    </>
  );
}

/** Tarn's local time (San Jose). Client-only to avoid hydration drift. */
export function LocalClock() {
  const [now, setNow] = useState<string | null>(null);

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'America/Los_Angeles',
      timeZoneName: 'short',
    });
    const tick = () => setNow(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);

  return now ? <span className="tnum"> · {now}</span> : null;
}
