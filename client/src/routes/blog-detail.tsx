import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api } from '@/lib/api';
import type { ApiError, Post } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import PostArticle from '@/components/blog/post-article';

type State =
  | { status: 'loading' }
  | { status: 'ok'; post: Post }
  | { status: 'not-found' }
  | { status: 'error'; message: string };

export default function BlogDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [state, setState] = useState<State>({ status: 'loading' });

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
  }, [slug]);

  return (
    <article className="mx-auto max-w-3xl">
      <Link
        to="/blogs"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-900"
      >
        <ArrowLeft className="h-4 w-4" />
        back to writing
      </Link>

      <Card>
        <CardContent className="p-8">
          {state.status === 'loading' && (
            <div>
              <Skeleton className="mb-4 h-8 w-3/4" />
              <Skeleton className="mb-2 h-4 w-1/3" />
              <Separator className="my-6" />
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="mb-2 h-4 w-full" />
              ))}
            </div>
          )}

          {state.status === 'not-found' && (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-muted-foreground">Post not found.</p>
              <Button asChild variant="outline">
                <Link to="/blogs">back to writing</Link>
              </Button>
            </div>
          )}

          {state.status === 'error' && (
            <p className="text-sm text-muted-foreground">{state.message}</p>
          )}

          {state.status === 'ok' && <PostArticle post={state.post} />}
        </CardContent>
      </Card>
    </article>
  );
}
