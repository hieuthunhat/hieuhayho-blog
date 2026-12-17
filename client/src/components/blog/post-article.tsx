import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { PostMeta } from '@/components/blog/post-meta';
import { MarkdownContent } from '@/components/blog/markdown-content';
import type { Post } from '@/lib/types';

const WORDS_PER_MINUTE = 220;

/** Same formula as the server (`server/src/lib/reading-time.ts`), for live previews. */
export function readingMinutes(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

export type ArticlePost = Pick<
  Post,
  'title' | 'content' | 'tags' | 'coverImageUrl' | 'publishedAt' | 'readingMinutes'
>;

/**
 * The rendered article body: cover, title, meta, tags and markdown. Shared by
 * the public post page and the admin preview so both look identical.
 */
export default function PostArticle({ post }: { post: ArticlePost }) {
  return (
    <div>
      {post.coverImageUrl && (
        <img
          src={post.coverImageUrl}
          alt=""
          loading="lazy"
          className="mb-6 aspect-[2/1] w-full rounded-lg object-cover"
        />
      )}
      <h1 className="text-3xl font-medium leading-tight text-blue-950">
        {post.title || <span className="text-muted-foreground">Untitled</span>}
      </h1>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <PostMeta post={post} />
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {post.tags.map((t) => (
              <Badge key={t} variant="outline" className="text-xs font-normal">
                {t}
              </Badge>
            ))}
          </div>
        )}
      </div>
      <Separator className="my-6" />
      <MarkdownContent content={post.content} />
    </div>
  );
}
