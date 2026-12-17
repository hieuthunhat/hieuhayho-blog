import { Card, CardContent } from '@/components/ui/card';
import { newTools, stack } from '@/content/stack';

export default function ToolsCard() {
  return (
    <Card className="mb-6 shadow-sm">
      <CardContent>
        <dl>
          {stack.map(({ area, tools }, index) => (
            <div
              key={area}
              className="grid grid-cols-1 items-baseline gap-2 border-t border-border py-4 first:border-t-0 first:pt-0 last:pb-0 min-[641px]:grid-cols-[150px_minmax(0,1fr)] min-[641px]:gap-5"
            >
              <dt className="font-mono text-xs tracking-[0.04em] text-muted-foreground">
                <span className="mr-2 text-primary">{String(index + 1).padStart(2, '0')}</span>
                {area}
              </dt>
              <dd className="flex min-w-0 flex-wrap gap-2">
                {tools.map((tool) => (
                  <span
                    key={tool}
                    data-tool
                    className="inline-flex items-center gap-1.5 rounded-md bg-secondary px-2.5 py-1 text-sm text-secondary-foreground"
                  >
                    <span>{tool}</span>
                    {newTools.has(tool) && (
                      <span className="rounded bg-primary px-1 font-mono text-[10px] leading-4 text-primary-foreground">
                        new
                      </span>
                    )}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
