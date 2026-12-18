import { useLayoutEffect, useRef } from 'react';
import { drawStage, STAGE_SIZE, type Stage } from '@/lib/notebook/stages';
import { useInView } from '@/lib/use-in-view';
import { cn } from '@/lib/utils';

/**
 * A decorative notebook drawing for one journey stage. Built once on mount; it draws
 * itself in (construction → outlines → hatching → sanguine → notes, globals.css
 * `.notebook-art`) the first time it scrolls into view.
 */
export default function NotebookArt({ stage, className }: { stage: Stage; className?: string }): JSX.Element {
  const ref = useRef<SVGSVGElement>(null);
  const drawn = useInView(ref);
  useLayoutEffect(() => {
    if (ref.current) drawStage(ref.current, stage);
  }, [stage]);
  const { w, h } = STAGE_SIZE[stage];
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
