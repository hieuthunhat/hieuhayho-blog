import { useLayoutEffect, useRef } from 'react';
import { drawStage, STAGE_SIZE, type Stage } from '@/lib/notebook/stages';
import { useInView } from '@/lib/use-in-view';
import { cn } from '@/lib/utils';

/**
 * A decorative notebook drawing for one journey stage. Built once on mount; it draws
 * itself in (construction → outlines → hatching → sanguine → notes, globals.css
 * `.notebook-art`) the first time it scrolls into view, or when `drawn` says so if given.
 */
type Crop = { x: number; y: number; w: number; h: number };

/** `crop` shows only that part of the stage's drawing (in its own units). */
export default function NotebookArt({ stage, className, drawn: forced, crop }: { stage: Stage; className?: string; drawn?: boolean; crop?: Crop }): JSX.Element {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref);
  const drawn = forced ?? inView;
  useLayoutEffect(() => {
    if (!ref.current) return;
    drawStage(ref.current, stage);
    if (crop) ref.current.setAttribute('viewBox', `${crop.x} ${crop.y} ${crop.w} ${crop.h}`);
  }, [stage, crop?.x, crop?.y, crop?.w, crop?.h]);
  const { w, h } = crop ?? STAGE_SIZE[stage];
  return (
    <svg
      ref={ref}
      aria-hidden="true"
      focusable="false"
      data-notebook-stage={stage}
      data-drawn={drawn || undefined}
      preserveAspectRatio="xMidYMid meet"
      className={cn('notebook-art pointer-events-none select-none', className)}
      style={{ aspectRatio: `${w} / ${h}` }}
    />
  );
}
