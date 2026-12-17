import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PostMeta } from '@/components/blog/post-meta';
import type { PostSummary } from '@/lib/types';

export default function PostCard({ post }: { post: PostSummary }) {
  return (
    <Link to={`/blogs/${post.slug}`} className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <Card className="h-full transition-shadow group-hover:ring-blue-300">
        {post.coverImageUrl && (
          <img
            src={post.coverImageUrl}
            alt=""
            loading="lazy"
            className="aspect-[2/1] w-full object-cover"
          />
        )}
        <CardContent className="flex flex-1 flex-col">
          <h3 className="mb-1 text-base font-medium text-blue-950">{post.title}</h3>
          <p className="mb-4 line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
            <PostMeta post={post} />
            <div className="flex flex-wrap gap-1.5">
              {post.tags.map((t) => (
                <Badge key={t} variant="outline" className="text-xs font-normal">
                  {t}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
