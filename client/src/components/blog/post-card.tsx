import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { TagLine, dateParts } from '@/components/blog/post-meta';
import { DECKLE } from '@/components/blog/deckle';
import WaxSeal from '@/components/blog/wax-seal';
import type { PostSummary } from '@/lib/types';

// Pictures are pinned a little crooked, each its own way but the same on every visit.
const TILTS = ['rotate-[1.5deg]', '-rotate-2', 'rotate-1', '-rotate-[1.5deg]'];
const tilt = (slug: string) => TILTS[[...slug].reduce((n, c) => n + c.charCodeAt(0), 0) % TILTS.length];

/** One entry of the notebook: date column, Tangerine title, one-line summary, tags, pinned cover. */
export default function PostCard({ post }: { post: PostSummary }) {
  const date = post.publishedAt ? dateParts(post.publishedAt) : null;
  return (
    <article className="group relative grid grid-cols-[3.5rem_1fr] gap-x-4 gap-y-4 py-6 sm:grid-cols-[4.5rem_1fr_9rem] sm:gap-x-6">
      <p className="pt-1 text-sm leading-tight text-ink/65">
        {date ? (
          <>
            <span className="block">{date.dayMonth}</span>
            <span className="block">{date.year}</span>
          </>
        ) : (
          <span className="block">Draft</span>
        )}
        <span className="mt-1.5 block text-xs text-ink/50">{post.readingMinutes} min read</span>
      </p>

      <div className="min-w-0">
        <h2 className="font-display text-[2.6rem] font-bold leading-[0.95] text-ink transition-colors group-hover:text-sanguine sm:text-[2.75rem]">
          {/* The link covers the whole entry; the picture lets clicks through to it. */}
          <Link
            to={`/blogs/${post.slug}`}
            className="outline-none after:absolute after:inset-0 focus-visible:underline focus-visible:decoration-sanguine focus-visible:decoration-2"
          >
            {post.title}
          </Link>
        </h2>
        <p className="mt-1.5 line-clamp-2 text-[17px] leading-snug text-ink/90">{post.excerpt}</p>
        <TagLine tags={post.tags} className="mt-1" />
      </div>

      {post.coverImageUrl && (
        <figure
          className={cn(
            'pointer-events-none relative col-start-2 m-0 w-40 drop-shadow-[0_2px_3px_rgb(58_36_16/0.28)] sm:col-start-3 sm:w-full sm:self-start',
            tilt(post.slug)
          )}
        >
          <img src={post.coverImageUrl} alt="" loading="lazy" className={cn(DECKLE, 'aspect-[3/2] w-full object-cover')} />
          <WaxSeal className="absolute -left-3 -top-3 size-9" />
        </figure>
      )}
    </article>
  );
}
