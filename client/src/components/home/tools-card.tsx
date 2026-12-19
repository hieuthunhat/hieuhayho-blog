import { newTools, stack } from '@/content/stack';

export default function ToolsCard() {
  return (
    // A sheet of paper over the chapter's drawing, so the tools never sit on its lines.
    <div className="mb-6 rounded-[3px] bg-card text-sm text-card-foreground shadow-[0_1px_2px_rgb(58_36_16/0.12),0_12px_28px_-14px_rgb(58_36_16/0.4)]">
      <div className="p-6">
        <dl>
          {stack.map(({ area, tools }, index) => (
            <div
              key={area}
              className="grid grid-cols-1 items-baseline gap-2 border-t border-border py-4 first:border-t-0 first:pt-0 last:pb-0 min-[641px]:grid-cols-[150px_minmax(0,1fr)] min-[641px]:gap-5"
            >
              <dt className="text-base text-muted-foreground">
                <span className="mr-2 text-sanguine">{String(index + 1).padStart(2, '0')}</span>
                {area}
              </dt>
              <dd className="flex min-w-0 flex-wrap gap-x-5 gap-y-1">
                {tools.map(({ name, href }) => (
                  <a
                    key={name}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    data-tool
                    className="group inline-flex items-baseline gap-1 text-base text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:text-sanguine hover:decoration-sanguine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sanguine"
                  >
                    <span>{name}</span>
                    {newTools.has(name) && (
                      <span className="-translate-y-1.5 text-[11px] italic text-sanguine">
                        New
                      </span>
                    )}
                    <span aria-hidden className="text-xs opacity-50 transition-opacity group-hover:opacity-100">
                      ↗
                    </span>
                  </a>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
