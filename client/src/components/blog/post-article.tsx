import { cn } from '@/lib/utils';
import { PostMeta, TagLine } from '@/components/blog/post-meta';
import { MarkdownContent } from '@/components/blog/markdown-content';
import { DECKLE } from '@/components/blog/deckle';
import WaxSeal from '@/components/blog/wax-seal';
import NotebookArt from '@/components/home/notebook-art';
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
 * The rendered article body: meta line, Tangerine title with the sanguine pen
 * underline, tags, pinned cover and markdown. Shared by the public post page
 * and the admin preview so both look identical.
 */
export default function PostArticle({ post }: { post: ArticlePost }) {
  return (
    <div>
      <PostMeta post={post} />
      <h1 className="mt-1 font-display text-[3.25rem] font-bold leading-[0.92] text-ink after:mt-3 after:block after:h-[3px] after:w-24 after:rounded-full after:bg-sanguine/75 md:text-[4rem]">
        {post.title || <span className="text-ink/50">Untitled</span>}
      </h1>
      <TagLine tags={post.tags} className="mt-3" />
      {post.coverImageUrl && (
        <figure className="relative mx-1 mb-2 mt-8 drop-shadow-[0_3px_5px_rgb(58_36_16/0.25)]">
          <img
            src={post.coverImageUrl}
            alt=""
            // The top of the page: wanted at once, ahead of anything below the fold.
            fetchPriority="high"
            className={cn(DECKLE, 'aspect-[2/1] w-full object-cover')}
          />
          <WaxSeal className="absolute -left-4 -top-4 size-12" />
        </figure>
      )}
      <hr className="my-8 border-0 border-t border-dashed border-sepia/30" />
      <MarkdownContent content={post.content} />
      <NotebookArt stage="quillRest" className="mx-auto mt-12 block w-full max-w-[360px]" />
    </div>
  );
}
