import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useInView } from '@/lib/use-in-view';
import SectionTitle from './section-title';

/**
 * Home page "chapters": each section fills the viewport, opens with a large
 * title that reveals on scroll, and tints the whole page background while it
 * is in view. The home section index lives in section-index.tsx.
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
    // Content sits right of a left gutter, clear of the fixed section index (section-index.tsx).
    <div className="mx-auto max-w-7xl px-8 lg:pl-[12.5rem]">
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
      style={dark ? ({ '--chapter-ink': '#ffffff' } as CSSProperties) : undefined}
      className="chapter flex scroll-mt-16 flex-col justify-center py-16 lg:min-h-[calc(100svh-4rem)] lg:py-24"
    >
      {chapter.title && (
        <header className="mb-10">
          <SectionTitle
            id={`${chapter.id}-title`}
            number={`${chapter.number ?? String(index + 1).padStart(2, '0')} / ${chapter.label}`}
            title={chapter.title}
            lede={chapter.lede}
            size="chapter"
          />
        </header>
      )}
      <div className="chapter-body">{chapter.content}</div>
    </section>
  );
}

