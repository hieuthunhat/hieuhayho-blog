import { useEffect, useLayoutEffect, useRef } from 'react';
import { drawStage, STAGE_SIZE, type Stage } from '@/lib/notebook/stages';
import { clamp, range, usePrefersReducedMotion } from '@/lib/scroll-stage';
import { useInView } from '@/lib/use-in-view';
import { cn } from '@/lib/utils';

type Crop = { x: number; y: number; w: number; h: number };

/**
 * Each phase of a scrubbed draw-in, as a share of its progress: construction, outlines,
 * hatching, sanguine, then fills and notes (the same order as the timed draw-in).
 */
export const SCRUB_PHASES = { c0: [0, 0.22], ln: [0.08, 0.6], h: [0.42, 0.82], s: [0.55, 0.9], fade: [0.68, 1] } as const;

/** Set the phase variables globals.css reads under `[data-scrub]`. */
export function setScrub(el: SVGElement, progress: number): void {
  for (const [phase, [a, b]] of Object.entries(SCRUB_PHASES)) {
    el.style.setProperty(`--p-${phase}`, range(progress, a, b).toFixed(3));
  }
}

/**
 * How far a drawing has come up the screen: 0 while its top is still below the bottom
 * edge, 1 once its middle reaches 60% of the way down.
 */
export function viewProgress(rect: { top: number; height: number }, viewport: number): number {
  return clamp((viewport - rect.top) / (viewport * 0.4 + rect.height / 2));
}

/**
 * A decorative notebook drawing for one journey stage. Built once on mount; it draws
 * itself in (construction → outlines → hatching → sanguine → notes, globals.css
 * `.notebook-art`) the first time it scrolls into view, or when `drawn` says so if given.
 *
 * Scrubbed instead (owner review rv2.0: drawings that draw with the scroll), it follows
 * `progress` (0–1, its owner's scroll stage) or, with `scrub`, its own way up the screen.
 * Reduced motion always shows it finished. `crop` shows only that part of the stage's drawing.
 */
export default function NotebookArt({ stage, className, drawn: forced, crop, progress, scrub = false }: {
  stage: Stage; className?: string; drawn?: boolean; crop?: Crop; progress?: number; scrub?: boolean;
}): JSX.Element {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref);
  const reduced = usePrefersReducedMotion();
  const driven = progress !== undefined;
  const scrubbing = !reduced && (driven || scrub);
  const drawn = forced ?? inView;
  useLayoutEffect(() => {
    if (!ref.current) return;
    drawStage(ref.current, stage);
    if (crop) ref.current.setAttribute('viewBox', `${crop.x} ${crop.y} ${crop.w} ${crop.h}`);
  }, [stage, crop?.x, crop?.y, crop?.w, crop?.h]);

  useLayoutEffect(() => {
    if (scrubbing && driven && ref.current) setScrub(ref.current, progress);
  }, [scrubbing, driven, progress]);

  useEffect(() => {
    const el = ref.current;
    if (!scrubbing || driven || !el) return;
    let frame: number | null = null;
    let last = -1;
    const update = () => {
      frame = null;
      const p = Math.round(viewProgress(el.getBoundingClientRect(), window.innerHeight) * 400) / 400;
      if (p !== last) setScrub(el, (last = p));
    };
    const schedule = () => { if (frame === null) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [scrubbing, driven]);

  const { w, h } = crop ?? STAGE_SIZE[stage];
  return (
    <svg
      ref={ref}
      aria-hidden="true"
      focusable="false"
      data-notebook-stage={stage}
      data-scrub={scrubbing || undefined}
      data-drawn={(!scrubbing && drawn) || undefined}
      preserveAspectRatio="xMidYMid meet"
      className={cn('notebook-art pointer-events-none select-none', className)}
      style={{ aspectRatio: `${w} / ${h}` }}
    />
  );
}
