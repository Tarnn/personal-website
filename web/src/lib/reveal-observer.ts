// Single shared IntersectionObserver for <Reveal> elements. Automatically
// disconnects once every tracked target has revealed or unmounted so idle
// pages hold zero observers.

let observer: IntersectionObserver | null = null;
const activeTargets = new Set<HTMLElement>();

function cleanupIfEmpty() {
  if (activeTargets.size === 0 && observer) {
    observer.disconnect();
    observer = null;
  }
}

function getObserver(): IntersectionObserver {
  if (observer) return observer;
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        el.dataset.visible = 'true';
        observer?.unobserve(el);
        activeTargets.delete(el);
      }
      cleanupIfEmpty();
    },
    { rootMargin: '0px 0px -4% 0px', threshold: 0.01 },
  );
  return observer;
}

export function observeReveal(el: HTMLElement): () => void {
  if (
    typeof window === 'undefined' ||
    !('IntersectionObserver' in window) ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    el.dataset.visible = 'true';
    return () => {};
  }

  activeTargets.add(el);
  getObserver().observe(el);

  return () => {
    if (activeTargets.delete(el)) {
      observer?.unobserve(el);
      cleanupIfEmpty();
    }
  };
}
