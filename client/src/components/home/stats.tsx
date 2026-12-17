import { Card, CardContent } from '@/components/ui/card';
import type { IntroStat } from '@/lib/types';

export default function Stats({ stats }: { stats: IntroStat[] }) {
  if (stats.length === 0) return null;
  return (
    <ul aria-label="at a glance" className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
      {stats.map((s) => (
        <li key={s.label}>
          <Card className="h-full">
            <CardContent>
              <p className="mb-1 text-xs text-muted-foreground">{s.label}</p>
              <p className="text-2xl font-medium text-blue-950">{s.value}</p>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
