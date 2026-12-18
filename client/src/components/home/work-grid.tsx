import { ArrowUpRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useProjects } from '@/lib/use-projects';
import { formatPeriod } from '@/lib/project-format';
import type { Project, ProjectKind } from '@/lib/types';
import SectionTitle from './section-title';

function ShapeBlock({ project }: { project: Project }) {
  const baseStyle: React.CSSProperties = {
    background: project.accent,
  };
  if (project.shape === 'circle') {
    return <div className="h-10 w-10" style={{ ...baseStyle, borderRadius: '50%' }} />;
  }
  if (project.shape === 'parallelogram') {
    return (
      <div
        className="h-10 w-10 rounded-md"
        style={{ ...baseStyle, transform: 'skewX(-12deg)' }}
      />
    );
  }
  return <div className="h-10 w-10 rounded-md" style={baseStyle} />;
}

function ExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-0.5 text-xs text-blue-700 hover:underline"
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
    <Card className="transition-colors hover:border-blue-300">
      <CardContent className="flex h-full flex-col p-5">
        {p.image ? (
          <img
            src={p.image}
            alt={p.name}
            loading="lazy"
            decoding="async"
            className="mb-3 aspect-[2/1] w-full rounded-md border object-cover"
          />
        ) : (
          <div
            className="mb-3 flex h-24 items-center justify-center rounded-md"
            style={{ background: p.bg }}
          >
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
                className="group inline-flex items-center gap-0.5 text-sm font-medium text-blue-950 hover:text-blue-700 hover:underline"
              >
                {p.name}
                <ArrowUpRight className="h-3.5 w-3.5 text-blue-700" aria-hidden />
              </a>
            ) : (
              <p className="text-sm font-medium text-blue-950">{p.name}</p>
            )}
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <div className="shrink-0 text-right text-xs text-muted-foreground">
            <p>{formatPeriod(p.startDate, p.endDate)}</p>
            {p.github && p.github.stars > 0 && <p>★ {p.github.stars}</p>}
          </div>
        </div>
        {summary && <p className="mt-2 text-xs text-slate-600">{summary}</p>}
        {p.highlights.length > 0 && (
          <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-slate-600">
            {p.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
          {p.tags.map((t) => (
            <Badge key={t} variant="outline" className="text-xs font-normal">
              {t}
            </Badge>
          ))}
          {repo && (
            <span className="ml-auto">
              <ExternalLink href={repo} label="code" />
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

const GROUPS: { kind: ProjectKind; title: string; lede: string }[] = [
  {
    kind: 'work',
    title: 'highlight projects',
    lede: 'Shipped as a NodeJS Developer at Avada Group — apps Shopify merchants run their stores on.',
  },
  {
    kind: 'personal',
    title: 'personal projects',
    lede: 'Built on my own time — to learn something, or because I wanted it to exist.',
  },
];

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
              <div className="mb-8 px-1">
                <SectionTitle id={headingId(kind)} title={title} lede={lede} size="group" />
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
