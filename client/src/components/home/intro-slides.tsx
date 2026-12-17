import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { IntroSlide } from '@/lib/types';

const paragraphs = (body: string) =>
  body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

type Props = { slides: IntroSlide[]; active: number; onSelect: (i: number) => void };

/**
 * Hero slide text as a horizontal slider: CSS scroll-snap for swipe and trackpad,
 * label buttons and ←/→ for everything else. No autoplay. The active index lives in
 * the hero, which also shows the slide image and the side arrows.
 */
export default function IntroSlides({ slides, active, onSelect }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const settleRef = useRef<number>();

  useEffect(() => () => window.clearTimeout(settleRef.current), []);

  // Follow `active` when it changes from a label, an arrow or a key.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    if (Math.round(track.scrollLeft / track.clientWidth) === active) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo?.({ left: active * track.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
  }, [active]);

  // Swipes move the track directly; report the slide once scrolling settles, so a
  // smooth scroll started above doesn't flicker through the slides it passes.
  const onScroll = () => {
    window.clearTimeout(settleRef.current);
    settleRef.current = window.setTimeout(() => {
      const track = trackRef.current;
      if (track && track.clientWidth > 0) onSelect(Math.round(track.scrollLeft / track.clientWidth));
    }, 120);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    onSelect(active + (e.key === 'ArrowRight' ? 1 : -1));
  };

  return (
    <section
      aria-label="about me"
      aria-roledescription="carousel"
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="mb-6 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
    >
      {slides.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-1">
          {slides.map((s, i) => (
            <button
              key={i}
              type="button"
              aria-current={i === active ? 'true' : undefined}
              onClick={() => onSelect(i)}
              className={cn(
                'rounded-full px-2.5 py-1 text-xs transition-colors',
                i === active ? 'bg-secondary font-medium text-blue-950' : 'text-muted-foreground hover:text-blue-950'
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((s, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}: ${s.label}`}
            className="w-full shrink-0 snap-start space-y-3 text-base leading-relaxed text-muted-foreground"
          >
            {paragraphs(s.body).map((p, j) => (
              <p key={j}>{p}</p>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/** All slide images stacked; the active one fades in. Decorative: the text carries the content. */
export function SlideImages({ slides, active, className }: { slides: IntroSlide[]; active: number; className?: string }) {
  return (
    <div aria-hidden className={cn('relative overflow-hidden rounded-lg border bg-secondary/40', className)}>
      {slides.map(
        (s, i) =>
          s.image && (
            <img
              key={i}
              src={s.image}
              alt=""
              data-active={i === active ? 'true' : undefined}
              decoding="async"
              className={cn(
                'absolute inset-0 h-full w-full object-cover transition-opacity duration-500 motion-reduce:transition-none',
                i === active ? 'opacity-100' : 'opacity-0'
              )}
            />
          )
      )}
    </div>
  );
}

export function SideArrow({
  side,
  disabled,
  onClick,
}: {
  side: 'left' | 'right';
  disabled: boolean;
  onClick: () => void;
}) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={side === 'left' ? 'previous slide' : 'next slide'}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        // Centred on the card's side border with negative margins, not translate: Button's
        // active translate would replace it and drop the button from under the pointer.
        'absolute top-1/2 -mt-5.5 h-11 w-11 rounded-full border border-primary/25 bg-primary/15 text-primary shadow-sm backdrop-blur-sm transition-[background-color,scale,opacity] hover:bg-primary/25 hover:text-primary active:scale-95 active:not-aria-[haspopup]:translate-y-0 disabled:opacity-0',
        side === 'left' ? 'left-0 -ml-5.5' : 'right-0 -mr-5.5'
      )}
    >
      <Icon className="h-5 w-5" />
    </Button>
  );
}
