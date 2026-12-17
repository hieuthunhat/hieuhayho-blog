import { useEffect, useState, type RefObject } from 'react';

export const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const ease = (t: number): number => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
export const range = (p: number, a: number, b: number): number => clamp((p - a) / (b - a));

/**
 * Scroll progress (0–1) through a tall stage. The first reading is exact; after that the value
 * eases toward the scroll position each frame (the prototype's `sp += (raw - sp) * 0.14`), so
 * wheel steps glide instead of jumping.
 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, smoothing = 0.14): number {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame: number | null = null;
    let current: number | null = null;
    let last = 0;
    const measure = (now: number) => {
      frame = null;
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      // A stage no taller than the viewport has no scroll span: it is done once its top passes.
      const goal = span > 0 ? clamp(-rect.top / span) : rect.top <= 0 ? 1 : 0;
      if (current === null) {
        current = goal;
      } else {
        // Frame-rate independent: the same glide at 60 Hz and 120 Hz.
        const k = 1 - (1 - smoothing) ** ((last ? Math.min(64, now - last) : 16.7) / 16.7);
        current += (goal - current) * k;
        if (Math.abs(goal - current) < 0.0005) current = goal;
      }
      setProgress(current);
      if (current === goal) {
        last = 0;
      } else {
        last = now;
        frame = requestAnimationFrame(measure);
      }
    };
    const schedule = () => {
      if (frame === null) frame = requestAnimationFrame(measure);
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    schedule();
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [ref]);

  return progress;
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return reduced;
}
