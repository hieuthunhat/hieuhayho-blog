import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { ApiError, PostSummary } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import PostCard from '@/components/blog/post-card';
import { PageHeader } from '@/components/layout/page-header';
import NotebookArt from '@/components/home/notebook-art';
import { useDocumentTitle } from '@/lib/use-document-title';

type State =
  | { status: 'loading' }
  | { status: 'ok'; posts: PostSummary[] }
  | { status: 'error'; message: string };

// Entries are ruled off from each other with a dashed sepia line, like a notebook.
const RULED = 'divide-y divide-dashed divide-sepia/30';

export default function Blogs() {
  const [state, setState] = useState<State>({ status: 'loading' });
  useDocumentTitle('Writing');

  const load = () => {
    setState({ status: 'loading' });
    api.posts
      .list()
      .then((posts) => setState({ status: 'ok', posts }))
      .catch((e: ApiError) =>
        setState({ status: 'error', message: e.message ?? 'Failed to load posts' })
      );
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <section className="mx-auto max-w-3xl">
      <div data-page-header className="md:grid md:grid-cols-[1fr_220px] md:items-end md:gap-6">
        <PageHeader label="Writing" title="The Notebook" subtitle="Notes on design, code and shipping" />
        <NotebookArt stage="quill" className="mb-6 w-full max-md:mx-auto max-md:-mt-2 max-md:w-36" />
      </div>

      {state.status === 'loading' && (
        <div data-testid="blogs-loading" className={RULED}>
          {[0, 1, 2].map((i) => (
            // The card's grid, cover included, so the list does not jump when the posts arrive.
            <div key={i} className="grid grid-cols-[3.5rem_1fr] gap-x-4 gap-y-4 py-6 sm:grid-cols-[4.5rem_1fr_9rem] sm:gap-x-6">
              <Skeleton className="h-8 w-12" />
              <div>
                <Skeleton className="mb-3 h-10 w-2/3" />
                <Skeleton className="mb-2 h-4 w-full" />
                <Skeleton className="h-3 w-1/3" />
              </div>
              <Skeleton className="col-start-2 aspect-[3/2] w-40 sm:col-start-3 sm:w-full sm:self-start" />
            </div>
          ))}
        </div>
      )}

      {state.status === 'error' && (
        <div className="flex flex-col items-start gap-3 py-6">
          <p className="text-ink/70">{state.message}</p>
          <button
            type="button"
            onClick={load}
            className="text-sanguine underline decoration-sanguine/50 decoration-2 underline-offset-4 transition-colors hover:decoration-sanguine"
          >
            retry
          </button>
        </div>
      )}

      {state.status === 'ok' && state.posts.length === 0 && (
        <p className="py-6 text-ink/70">No posts yet — check back soon.</p>
      )}

      {state.status === 'ok' && state.posts.length > 0 && (
        <ol className={RULED}>
          {state.posts.map((p) => (
            <li key={p.slug}>
              <PostCard post={p} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
