import { Card, CardContent } from '@/components/ui/card';
import { stack, toolCounts } from '@/content/stack';
import { useProjects } from '@/lib/use-projects';

export default function ToolsCard() {
  const projects = useProjects();
  const counts = toolCounts(projects ?? []);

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
                {tools.map((tool) => {
                  const count = counts.get(tool.toLowerCase()) ?? 0;
                  return (
                    <span
                      key={tool}
                      className="inline-flex items-baseline gap-1.5 rounded-md bg-secondary px-2.5 py-1 text-sm text-secondary-foreground"
                    >
                      {tool}
                      {count > 0 && <sup className="font-mono text-[10px] text-primary">×{count}</sup>}
                    </span>
                  );
                })}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
