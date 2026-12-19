import { ArrowUpRight } from 'lucide-react';
import { Fragment } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useProjects } from '@/lib/use-projects';
import { formatPeriod } from '@/lib/project-format';
import type { Project, ProjectKind } from '@/lib/types';
import SectionTitle from './section-title';
import NotebookArt from './notebook-art';
import WaxSeal from '@/components/blog/wax-seal';
import { capFirst } from '@/lib/cap-first';

/** No photo: the project's shape sketched in ink (its admin colours are not used on paper). */
function ShapeBlock({ project }: { project: Project }) {
  const outline = 'h-10 w-10 border-2 border-ink/70';
  if (project.shape === 'circle') return <div className={`${outline} rounded-full`} />;
  if (project.shape === 'parallelogram') return <div className={`${outline} -skew-x-12`} />;
  return <div className={outline} />;
}

function ExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-0.5 text-sm text-sanguine hover:underline"
    >
      {label}
      <ArrowUpRight className="h-3 w-3" aria-hidden />
    </a>
  );
}

function ProjectCard({ project: p }: { project: Project }) {
  const summary = p.summary || p.github?.description || '';
  const live = p.links.live ?? p.github?.homepage ?? undefined;
  // githubRepo alone is enough: the GitHub lookup can fail and the bundled
  // fallback list has no GitHub data at all.
  const repo =
    p.links.repo ??
    p.github?.url ??
    (p.githubRepo ? `https://github.com/${p.githubRepo}` : undefined);
  const subtitle =
    p.kind === 'work'
      ? [p.role, p.company].filter(Boolean).join(' · ')
      : p.github?.language ?? null;

  return (
    // A paper note on the page; the photo sits in an ink frame.
    <article className="rounded-[3px] bg-card text-sm text-card-foreground shadow-[0_1px_2px_rgb(58_36_16/0.12),0_12px_28px_-14px_rgb(58_36_16/0.4)] transition-shadow hover:shadow-[0_1px_2px_rgb(58_36_16/0.14),0_18px_36px_-14px_rgb(58_36_16/0.5)]">
      <div className="flex h-full flex-col p-5">
        {p.image ? (
          // The photo is sealed to the card with the same red wax as the About photo and the blog's covers.
          <figure className="relative m-0 mb-3">
            <img
              src={p.image}
              alt={p.name}
              loading="lazy"
              decoding="async"
              className="aspect-[2/1] w-full border border-ink/80 object-cover p-[3px] outline outline-1 outline-offset-2 outline-ink/30"
            />
            <WaxSeal className="pointer-events-none absolute -left-3 -top-3 size-10 -rotate-6 drop-shadow-[0_2px_2px_rgb(40_14_6/0.45)]" />
          </figure>
        ) : (
          <div className="mb-3 flex h-24 items-center justify-center border border-ink/40 bg-secondary/60">
            <ShapeBlock project={p} />
          </div>
        )}
        <div className="flex items-start justify-between gap-3">
          <div>
            {live ? (
              <a
                href={live}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-0.5 text-base font-bold text-ink hover:text-sanguine hover:underline"
              >
                {p.name}
                <ArrowUpRight className="h-3.5 w-3.5 text-sanguine" aria-hidden />
              </a>
            ) : (
              <p className="text-base font-bold text-ink">{p.name}</p>
            )}
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <div className="shrink-0 text-right text-xs text-muted-foreground">
            <p>{formatPeriod(p.startDate, p.endDate)}</p>
            {p.github && p.github.stars > 0 && <p>{p.github.stars} {p.github.stars === 1 ? 'star' : 'stars'}</p>}
          </div>
        </div>
        {summary && <p className="mt-2 text-sm text-ink/80">{summary}</p>}
        {p.highlights.length > 0 && (
          <ul className="mt-2 list-disc space-y-0.5 pl-4 text-sm text-ink/80 marker:text-sanguine">
            {p.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
          {/* Tags as a scribe would list them: words in ink, a red point between. */}
          {p.tags.map((t, i) => (
            <Fragment key={t}>
              {i > 0 && <span aria-hidden className="text-sanguine">·</span>}
              <span className="text-xs italic text-ink/75">{capFirst(t)}</span>
            </Fragment>
          ))}
          {repo && (
            <span className="ml-auto">
              <ExternalLink href={repo} label="Code" />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

const GROUPS: { kind: ProjectKind; title: string; lede: string }[] = [
  {
    kind: 'work',
    title: 'Highlight projects',
    lede: 'Shipped as a NodeJS Developer at Avada Group — apps Shopify merchants run their stores on.',
  },
  {
    kind: 'personal',
    title: 'Personal projects',
    lede: 'Built on my own time — to learn something, or because I wanted it to exist.',
  },
];

/** The part of the "work" stage with the drawing in it: gear a, its notes and the mirror writing. */
const GEAR_CROP = { x: 740, y: 40, w: 460, h: 560 };

function headingId(kind: ProjectKind) {
  return `work-${kind}-heading`;
}

export default function WorkGrid() {
  const projects = useProjects();

  return (
    <section className="mb-6">
      {projects === null ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      ) : (
        GROUPS.filter(({ kind }) => projects.some((p) => p.kind === kind)).map(({ kind, title, lede }, index) => {
          const items = projects.filter((p) => p.kind === kind);
          return (
            <section key={kind} aria-labelledby={headingId(kind)} className={index > 0 ? 'mt-24' : undefined}>
              {index > 0 && (
                <div data-group-divider aria-hidden className="-mt-12 mb-12 flex items-center gap-3 text-primary/40">
                  <span className="h-px flex-1 bg-current" />
                  <span className="size-1.5 rounded-full bg-current" />
                  <span className="h-px flex-1 bg-current" />
                </div>
              )}
              {/* The chapter's gear drawing sits beside the first heading, in flow: the cards never cover it. */}
              <div className={index === 0 ? 'mb-8 px-1 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,300px)] md:items-end md:gap-8' : 'mb-8 px-1'}>
                <SectionTitle id={headingId(kind)} title={title} lede={lede} size="group" />
                {index === 0 && <NotebookArt stage="work" crop={GEAR_CROP} className="block h-auto w-full max-md:hidden" />}
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {items.map((p) => (
                  <ProjectCard key={p.slug} project={p} />
                ))}
              </div>
            </section>
          );
        })
      )}
    </section>
  );
}
