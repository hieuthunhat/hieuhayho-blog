import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PostEditor from '@/components/admin/post-editor';
import { EditorSkeleton, StateMessage } from '@/components/admin/admin-states';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import type { Post } from '@/lib/types';

type Props = { mode: 'new' | 'edit' };
type LoadState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error'; message: string }
  | { status: 'ok'; post: Post };

export default function AdminPostEditor({ mode }: Props) {
  const { slug } = useParams<{ slug: string }>();
  // A different slug owns a fresh load and editor, including its unsaved fields.
  if (mode === 'new') return <PostEditor mode="new" />;
  return <EditPost key={slug} slug={slug} />;
}

function EditPost({ slug }: { slug?: string }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!slug) {
      setState({ status: 'missing' });
      return;
    }
    let cancelled = false;
    setState({ status: 'loading' });
    (async () => {
      try {
        const post = await api.admin.posts.get(slug);
        if (!cancelled) setState(post ? { status: 'ok', post } : { status: 'missing' });
      } catch (error) {
        if (!cancelled) {
          setState({ status: 'error', message: (error as { message?: string } | null)?.message ?? 'Please try again.' });
        }
      }
    })();
    return () => { cancelled = true; };
  }, [slug, attempt]);

  if (state.status === 'loading') return <EditorSkeleton />;
  if (state.status === 'missing') {
    return <StateMessage title="This post doesn't exist or was deleted" action={<Button asChild><Link to="/admin">Back to posts</Link></Button>} />;
  }
  if (state.status === 'error') {
    return <StateMessage title="Couldn't load this post" body={state.message} action={<Button onClick={() => setAttempt((value) => value + 1)}>Try again</Button>} />;
  }
  return <PostEditor mode="edit" initial={state.post} />;
}
