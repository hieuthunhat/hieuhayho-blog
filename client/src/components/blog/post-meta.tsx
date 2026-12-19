import { cn } from '@/lib/utils';
import type { PostSummary } from '@/lib/types';
import { capFirst } from '@/lib/cap-first';

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

/** `12 Dec` and `2026`, for the date column of a notebook entry. */
export function dateParts(iso: string): { dayMonth: string; year: string } {
  const d = new Date(iso);
  const month = d.toLocaleDateString('en-US', { month: 'short' });
  return { dayMonth: `${d.getDate()} ${month}`, year: String(d.getFullYear()) };
}

export function PostMeta({
  post,
  className,
}: {
  post: Pick<PostSummary, 'publishedAt' | 'readingMinutes'>;
  className?: string;
}) {
  return (
    <p className={cn('text-sm tracking-wide text-ink/60', className)}>
      {post.publishedAt ? fmtDate(post.publishedAt) : 'Unpublished'} · {post.readingMinutes} min read
    </p>
  );
}

/** Tags as a quiet handwritten line, `design · craft`; nothing when there are none. */
export function TagLine({ tags, className }: { tags: string[]; className?: string }) {
  if (tags.length === 0) return null;
  return (
    <p className={cn('text-sm text-ink/60', className)}>
      {tags.map((t) => (
        <span key={t} className="not-first:before:mx-1.5 not-first:before:content-['·']">
          {capFirst(t)}
        </span>
      ))}
    </p>
  );
}
