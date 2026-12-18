import type { ReactNode } from 'react';

/**
 * Top-of-page title row: optional small label, a Tangerine h1 with the sanguine
 * pen underline, optional muted subtitle, optional actions on the right.
 * Admin keeps its old heading size; only the face and colours follow the notebook.
 */
export function PageHeader({
  title,
  label,
  subtitle,
  actions,
}: {
  title: ReactNode;
  label?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {label && <p className="mb-1 text-sm tracking-wider text-ink/55">{label}</p>}
        <h1 className="font-display text-6xl font-bold leading-[0.9] text-ink after:mt-2 after:block after:h-[3px] after:w-24 after:rounded-full after:bg-sanguine/75 md:text-7xl in-data-[area=admin]:text-[2.6rem]!">
          {title}
        </h1>
        {subtitle && <p className="mt-2 text-ink/65">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Heading above a grid of cards inside a page. */
export function SectionHeader({ title, aside }: { title: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="font-display text-4xl font-bold leading-none text-ink">{title}</h2>
      {aside && <span className="text-xs text-muted-foreground">{aside}</span>}
    </div>
  );
}
