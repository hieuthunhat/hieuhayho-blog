import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Stage } from '@/lib/notebook/stages';
import { useInView } from '@/lib/use-in-view';
import NotebookArt from './notebook-art';
import SectionTitle from './section-title';

/**
 * Home page "chapters": each section fills the viewport, opens with a display title,
 * and tints the whole page while it is in view. Down the page the paper deepens from
 * fresh paper to parchment, and each chapter's notebook drawing adds to the last
 * (spec 2026-12-19, "Notebook journey"). The home section index lives in section-index.tsx.
 */

type Tone = 'paper' | 'vellum' | 'ivory' | 'parchment';

/** Page paper, ink, and whether the edges darken, per tone: four shades of the same paper. */
const TONES: Record<Tone, { bg: string; ink: string; vignette?: boolean }> = {
  paper: { bg: '#f4ead2', ink: '#3a2410' },
  vellum: { bg: '#f1e6cc', ink: '#3a2410' },
  ivory: { bg: '#eedfbf', ink: '#3f220c' },
  parchment: { bg: '#e8d4a8', ink: '#3f220c', vignette: true },
};

// The body's paper fibre (globals.css), repeated on the tinted backdrop that covers it.
const FIBRE = 'repeating-linear-gradient(97deg, rgb(63 34 12 / 0.018) 0 1px, transparent 1px 7px)';

export type Chapter = {
  id: string;
  /** Short name for the index ("work"). */
  label: string;
  number?: string;
  /** Display title; omit for a chapter that brings its own heading. */
  title?: string;
  /** Replaces the display title; give its heading the id `${id}-title`. */
  titleNode?: ReactNode;
  lede?: ReactNode;
  tone: Tone;
  /** Notebook drawing behind the chapter (hidden on small screens). */
  art?: Stage;
  content: ReactNode;
};

export default function Chapters({ chapters }: { chapters: Chapter[] }) {
  const [active, setActive] = useState<string | undefined>(undefined);
  const tone = TONES[chapters.find((c) => c.id === active)?.tone ?? 'paper'];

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
        style={{ backgroundColor: tone.bg, backgroundImage: FIBRE }}
      >
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{
            opacity: tone.vignette ? 1 : 0,
            backgroundImage: 'radial-gradient(ellipse at 50% 48%, transparent 55%, rgb(90 53 16 / 0.28))',
          }}
        />
      </div>

      <div>
        {chapters.map((c, i) => (
          <ChapterSection key={c.id} chapter={c} index={i} />
        ))}
      </div>
    </div>
  );
}

function ChapterSection({ chapter, index }: { chapter: Chapter; index: number }) {
  const ref = useRef<HTMLElement>(null);
  const shown = useInView(ref);
  const number = `${chapter.number ?? String(index + 1).padStart(2, '0')} / ${chapter.label}`;
  const titled = Boolean(chapter.title || chapter.titleNode);
  const ink = TONES[chapter.tone].ink;

  return (
    <section
      id={chapter.id}
      ref={ref}
      data-shown={shown || undefined}
      aria-labelledby={titled ? `${chapter.id}-title` : undefined}
      style={{ '--chapter-ink': ink, color: ink } as CSSProperties}
      className="chapter relative isolate flex scroll-mt-16 flex-col justify-center py-16 lg:min-h-[calc(100svh-4rem)] lg:py-24"
    >
      {/* Fades out toward the left, where the chapter's text sits; the drawing lives on the right. */}
      {chapter.art && (
        <NotebookArt stage={chapter.art} className="absolute top-6 right-0 -z-10 w-full max-w-[1200px] [mask-image:linear-gradient(to_right,transparent_30%,#000_58%)] max-md:hidden" />
      )}
      {chapter.titleNode ? (
        <header className="mb-10">
          <p className="mb-3 text-sm tabular-nums opacity-70">{number}</p>
          {chapter.titleNode}
          {chapter.lede && <p className="mt-4 max-w-xl text-base leading-relaxed opacity-75">{chapter.lede}</p>}
        </header>
      ) : (
        chapter.title && (
          <header className="mb-10">
            <SectionTitle id={`${chapter.id}-title`} number={number} title={chapter.title} lede={chapter.lede} size="chapter" />
          </header>
        )
      )}
      <div className="chapter-body">{chapter.content}</div>
    </section>
  );
}
