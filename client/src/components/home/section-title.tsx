import { useRef, type ReactNode } from 'react';
import { useInView } from '@/lib/use-in-view';
import { cn } from '@/lib/utils';

export type SectionTitleProps = {
  id: string;
  /** Small handwritten label above the title ("05 / stack"). */
  number?: string;
  title: string;
  lede?: ReactNode;
  size: 'group' | 'chapter';
  as?: 'h2' | 'h3';
};

/**
 * Display title for home sections: sentence-case Tangerine script that inks in left to
 * right on first view, then a hand-drawn sanguine underline (globals.css `.section-title`).
 * Tangerine runs small for its em size, hence the large clamps. Ink colour follows
 * `--chapter-ink`, set by the chapter tone.
 */
export default function SectionTitle({ id, number, title, lede, size, as: Heading = 'h2' }: SectionTitleProps): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const drawn = useInView(ref);
  return (
    <div ref={ref} data-section-title data-drawn={drawn || undefined} className="section-title">
      {number && <p className="mb-1 font-sans text-sm tabular-nums opacity-70">{number}</p>}
      <Heading id={id} className={cn('section-title-heading font-display', size === 'chapter' ? 'text-[clamp(4.2rem,11vw,8.4rem)]' : 'text-[clamp(3.1rem,7vw,4.9rem)]')}>
        <span className="section-title-text">{title}</span>
        <svg aria-hidden viewBox="0 0 150 14" preserveAspectRatio="none" className="section-title-line">
          <path pathLength={1} d="M2 8 C40 3 90 12 148 5" />
        </svg>
      </Heading>
      {lede && <p className="section-title-lede mt-6 max-w-xl text-base leading-relaxed">{lede}</p>}
    </div>
  );
}
