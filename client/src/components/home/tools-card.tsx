import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const tools = ['Figma', 'Framer', 'React', 'Tailwind', 'Notion', 'Linear', 'Webflow'];

export default function ToolsCard() {
  return (
    <Card className="mb-6">
      <CardContent>
        <p className="text-base font-medium text-blue-950">tools & stack</p>
        <p className="mb-4 text-sm text-muted-foreground">things I reach for daily</p>
        <div className="flex flex-wrap gap-2">
          {tools.map((t) => (
            <Badge key={t} variant="secondary">
              {t}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
