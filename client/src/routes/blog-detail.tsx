import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api } from '@/lib/api';
import type { ApiError, Post } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import PostArticle from '@/components/blog/post-article';
import { useDocumentTitle } from '@/lib/use-document-title';

// Sanguine links with a pen underline, like the nav.
const BACK =
  'text-sanguine underline decoration-sanguine/40 decoration-2 underline-offset-4 transition-colors hover:decoration-sanguine';

type State =
  | { status: 'loading' }
  | { status: 'ok'; post: Post }
  | { status: 'not-found' }
  | { status: 'error'; message: string };

export default function BlogDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const missing = state.status === 'not-found';
  useDocumentTitle(state.status === 'ok' ? state.post.title : missing ? 'Post not found' : 'Writing', { noindex: missing });

  useEffect(() => {
    if (!slug) {
      setState({ status: 'not-found' });
      return;
    }
    setState({ status: 'loading' });
    api.posts
      .get(slug)
      .then((post) =>
        post ? setState({ status: 'ok', post }) : setState({ status: 'not-found' })
      )
      .catch((e: ApiError) =>
        setState({ status: 'error', message: e.message ?? 'Failed to load post' })
      );
  }, [slug, attempt]);

  return (
    <article className="mx-auto max-w-3xl">
      <Link to="/blogs" className={`mb-8 inline-flex items-center gap-1.5 text-[17px] ${BACK}`}>
        <ArrowLeft className="h-4 w-4" />
        back to writing
      </Link>

      {/* The shape of a post: meta, title, tags, cover, body. At least a screenful, so the footer
          stays below the fold until the post arrives instead of jumping down when it does. */}
      {state.status === 'loading' && (
        <div data-testid="post-loading" className="min-h-[85svh]">
          <Skeleton className="mb-3 h-4 w-1/3" />
          <Skeleton className="h-12 w-3/4 md:h-14" />
          <Skeleton className="mt-6 h-4 w-1/4" />
          <Skeleton className="mx-1 mb-2 mt-8 aspect-[2/1]" />
          <hr className="my-8 border-0 border-t border-dashed border-sepia/30" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="mb-3 h-4 w-full" />
          ))}
        </div>
      )}

      {state.status === 'not-found' && (
        <div className="flex flex-col items-start gap-3">
          <h1 className="font-display text-6xl font-bold leading-[0.9] text-ink md:text-7xl">Post not found.</h1>
          <Link to="/blogs" className={BACK}>
            back to writing
          </Link>
        </div>
      )}

      {state.status === 'error' && (
        <div className="flex flex-col items-start gap-3 py-6">
          <p className="text-ink/70">{state.message}</p>
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className="text-sanguine underline decoration-sanguine/50 decoration-2 underline-offset-4 transition-colors hover:decoration-sanguine"
          >
            retry
          </button>
        </div>
      )}

      {state.status === 'ok' && <PostArticle post={state.post} />}
    </article>
  );
}
