import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Home page "chapters": each section fills the viewport, opens with a large
 * title that reveals on scroll, and tints the whole page background while it
 * is in view. A sticky index on the left tracks the current chapter.
 */

type Tone = 'paper' | 'mist' | 'sky' | 'night';

/**
 * Page background + dot-grid color per tone. Stays inside the blueprint blues;
 * light tones use the site-wide dot token from globals.css.
 */
const TONES: Record<Tone, { bg: string; dot: string; dark?: boolean }> = {
  paper: { bg: '#ffffff', dot: 'var(--color-blueprint-dot)' },
  mist: { bg: '#eff6ff', dot: 'var(--color-blueprint-dot)' },
  sky: { bg: '#dbeafe', dot: 'var(--color-blueprint-dot)' },
  night: { bg: '#172554', dot: 'rgb(147 197 253 / 0.45)', dark: true },
};

export type Chapter = {
  id: string;
  /** Short name for the index ("work"). */
  label: string;
  number?: string;
  /** Large chapter title; omit for an intro chapter that brings its own heading. */
  title?: string;
  lede?: ReactNode;
  tone: Tone;
  content: ReactNode;
};

export default function Chapters({ chapters }: { chapters: Chapter[] }) {
  const [active, setActive] = useState<string | undefined>(undefined);
  const tone = TONES[chapters.find((c) => c.id === active)?.tone ?? 'paper'];

  // Let page chrome outside this component (nav, footer) follow a dark tone.
  useEffect(() => {
    if (active === undefined) return;
    const root = document.documentElement;
    if (tone.dark) root.dataset.pageTone = 'dark';
    else delete root.dataset.pageTone;
    return () => {
      delete root.dataset.pageTone;
    };
  }, [active, tone.dark]);

  // The chapter crossing the middle of the viewport is the active one.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: '-50% 0px -50% 0px' }
    );
    for (const c of chapters) {
      const el = document.getElementById(c.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [chapters]);

  return (
    <div className="mx-auto max-w-7xl px-8 lg:grid lg:grid-cols-[8rem_minmax(0,1fr)] lg:gap-10">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 transition-colors duration-700 ease-out"
        style={{
          backgroundColor: tone.bg,
          color: tone.dot,
          backgroundImage: 'radial-gradient(circle, currentColor 1.2px, transparent 1.2px)',
          backgroundSize: '32px 32px',
        }}
      />

      <nav aria-label="sections" className="hidden lg:block">
        <ol className="sticky top-[40vh] flex flex-col gap-2.5 font-mono text-xs">
          {chapters.map((c, i) => {
            const on = c.id === active;
            return (
              <li key={c.id}>
                <a
                  href={`#${c.id}`}
                  aria-current={on ? 'true' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(c.id)?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={cn(
                    'group flex items-center gap-2 transition-colors duration-500',
                    tone.dark ? 'text-blue-200/60 hover:text-white' : 'text-blue-900/50 hover:text-blue-950',
                    on && (tone.dark ? 'text-white' : 'text-blue-950')
                  )}
                >
                  <span className="tabular-nums">{c.number ?? String(i + 1).padStart(2, '0')}</span>
                  <span
                    className={cn(
                      'h-px bg-current transition-all duration-500',
                      on ? 'w-6' : 'w-2 group-hover:w-4'
                    )}
                  />
                  <span>{c.label}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>

      <div>
        {chapters.map((c, i) => (
          <ChapterSection key={c.id} chapter={c} index={i} dark={!!TONES[c.tone].dark} />
        ))}
      </div>
    </div>
  );
}

function ChapterSection({ chapter, index, dark }: { chapter: Chapter; index: number; dark: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const shown = useInView(ref);

  return (
    <section
      id={chapter.id}
      ref={ref}
      data-shown={shown || undefined}
      aria-labelledby={chapter.title ? `${chapter.id}-title` : undefined}
      className="chapter flex scroll-mt-16 flex-col justify-center py-16 lg:min-h-[calc(100svh-4rem)] lg:py-24"
    >
      {chapter.title && (
        <header className="mb-10">
          <p
            className={cn(
              'chapter-fade mb-3 font-mono text-xs tabular-nums',
              dark ? 'text-blue-200/70' : 'text-blue-700/70'
            )}
          >
            {chapter.number ?? String(index + 1).padStart(2, '0')} / {chapter.label}
          </p>
          <h2
            id={`${chapter.id}-title`}
            aria-label={chapter.title}
            className={cn(
              'chapter-title text-[clamp(3.5rem,11vw,8.5rem)] font-medium leading-[0.95] tracking-tighter',
              dark ? 'text-white' : 'text-blue-950'
            )}
          >
            <span aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
              {[...chapter.title].map((ch, i) => (
                <span key={i} className="chapter-char" style={{ '--i': i } as CSSProperties}>
                  {ch === ' ' ? '\u00a0' : ch}
                </span>
              ))}
            </span>
          </h2>
          <div className="mt-5 flex items-center gap-3">
            <span className={cn('chapter-node size-1.5 rounded-full', dark ? 'bg-blue-300' : 'bg-primary')} />
            <span
              className={cn('chapter-rule h-px max-w-md flex-1', dark ? 'bg-blue-300/50' : 'bg-primary/40')}
            />
          </div>
          {chapter.lede && (
            <p
              className={cn(
                'chapter-fade mt-6 max-w-xl text-base leading-relaxed',
                dark ? 'text-blue-100/80' : 'text-muted-foreground'
              )}
            >
              {chapter.lede}
            </p>
          )}
        </header>
      )}
      <div className="chapter-body">{chapter.content}</div>
    </section>
  );
}

/** True once the element has scrolled ~20% into view; stays true. */
function useInView(ref: React.RefObject<HTMLElement | null>) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -20% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return shown;
}
