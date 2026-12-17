import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StateMessage } from '@/components/admin/admin-states';
import type { Post } from '@/lib/types';

type Props = {
  posts: Post[];
  onDelete: (slug: string) => void;
};

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

export default function DashboardTable({ posts, onDelete }: Props) {
  if (posts.length === 0) {
    return (
      <Card>
        <StateMessage
          title="No posts yet"
          action={<Button asChild><Link to="/admin/posts/new">New post</Link></Button>}
        />
      </Card>
    );
  }
  return (
    <Card>
      <CardContent className="p-0">
        <ul className="divide-y">
          {posts.map((p) => (
            <li key={p.slug} className="flex items-center gap-4 px-6 py-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-blue-950">{p.title}</p>
                <p className="text-xs text-muted-foreground">
                  /{p.slug} · updated {fmt(p.updatedAt)}
                </p>
              </div>
              <Badge
                variant={p.status === 'published' ? 'default' : 'secondary'}
                className="w-20 justify-center"
              >
                {p.status}
              </Badge>
              <div className="flex gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link to={`/admin/posts/${p.slug}/edit`}>edit</Link>
                </Button>
                <Button variant="destructive" size="sm" onClick={() => onDelete(p.slug)}>
                  delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
