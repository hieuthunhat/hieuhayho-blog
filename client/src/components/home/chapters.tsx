import { useRef, type CSSProperties, type ReactNode } from 'react';
import type { Stage } from '@/lib/notebook/stages';
import { useInView } from '@/lib/use-in-view';
import NotebookArt from './notebook-art';
import SectionTitle from './section-title';

/**
 * Home page "chapters": each section fills the viewport and opens with a display title,
 * each chapter's notebook drawing adding to the last (spec 2026-12-19, "Notebook journey").
 * Every chapter sits on the same plain paper, the page's own (owner, 2026-12-19: no aging
 * from chapter to chapter). The home section index lives in section-index.tsx.
 */

const INK = '#3a2410';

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
  /** Notebook drawing behind the chapter (hidden on small screens). */
  art?: Stage;
  content: ReactNode;
};

export default function Chapters({ chapters }: { chapters: Chapter[] }) {
  return (
    // Content sits right of a left gutter, clear of the fixed section index (section-index.tsx).
    <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:pl-[12.5rem]">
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

  return (
    <section
      id={chapter.id}
      ref={ref}
      data-shown={shown || undefined}
      aria-labelledby={titled ? `${chapter.id}-title` : undefined}
      style={{ '--chapter-ink': INK, color: INK } as CSSProperties}
      className="chapter relative isolate flex scroll-mt-16 flex-col justify-center py-16 lg:min-h-[calc(100svh-4rem)] lg:py-24"
    >
      {/* Fades out toward the left, where the chapter's text sits; the drawing lives on the right. */}
      {chapter.art && (
        <NotebookArt stage={chapter.art} scrub className="absolute top-6 right-0 -z-10 w-full max-w-[1200px] [mask-image:linear-gradient(to_right,transparent_30%,#000_58%)] max-md:hidden" />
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
