import { useRef, type ReactNode } from 'react';
import { useInView } from '@/lib/use-in-view';
import { cn } from '@/lib/utils';

export type SectionTitleProps = {
  id: string;
  /** Small mono label above the title ("05 / stack"). */
  number?: string;
  title: string;
  lede?: ReactNode;
  size: 'group' | 'chapter';
  as?: 'h2' | 'h3';
};

/**
 * Display title for home sections: uppercase serif that inks in left to right
 * on first view, then a hand-drawn sanguine underline (globals.css `.section-title`).
 * Ink colour follows `--chapter-ink`, set by the chapter tone.
 */
export default function SectionTitle({ id, number, title, lede, size, as: Heading = 'h2' }: SectionTitleProps): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const drawn = useInView(ref);
  return (
    <div ref={ref} data-section-title data-drawn={drawn || undefined} className="section-title">
      {number && <p className="mb-3 font-mono text-xs tabular-nums opacity-70">{number}</p>}
      <Heading id={id} className={cn('section-title-heading', size === 'chapter' ? 'text-[clamp(3rem,8vw,6rem)]' : 'text-[clamp(2.25rem,5vw,3.5rem)]')}>
        <span className="section-title-text">{title}</span>
        <svg aria-hidden viewBox="0 0 150 14" preserveAspectRatio="none" className="section-title-line">
          <path pathLength={1} d="M2 8 C40 3 90 12 148 5" />
        </svg>
      </Heading>
      {lede && <p className="section-title-lede mt-6 max-w-xl text-base leading-relaxed">{lede}</p>}
    </div>
  );
}
