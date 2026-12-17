import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';
import ProjectForm from '@/components/admin/project-form';
import { api } from '@/lib/api';
import type { Project } from '@/lib/types';

type Props = { mode: 'new' | 'edit' };

export default function AdminProjectEditor({ mode }: Props) {
  const { slug } = useParams<{ slug: string }>();
  const [loaded, setLoaded] = useState<Project | null>(null);
  const [loading, setLoading] = useState(mode === 'edit');

  useEffect(() => {
    if (mode !== 'edit' || !slug) return;
    let cancel = false;
    (async () => {
      try {
        // A handful of projects: reuse the list instead of a per-slug endpoint.
        const all = await api.admin.projects.list();
        if (cancel) return;
        setLoaded(all.find((p) => p.slug === slug) ?? null);
      } catch (e) {
        if (!cancel) toast.error((e as { message?: string }).message ?? 'Failed to load');
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [mode, slug]);

  const title = (
    <h1 className="mb-6 text-2xl font-medium text-blue-950">
      {mode === 'new' ? 'new project' : 'edit project'}
    </h1>
  );

  if (mode === 'new')
    return (
      <div>
        {title}
        <ProjectForm mode="new" />
      </div>
    );
  if (loading) return <p className="text-sm text-muted-foreground">loading…</p>;
  if (!loaded) return <p className="text-sm text-muted-foreground">Project not found.</p>;
  // key: remount the form when the slug changes after a rename
  return (
    <div>
      {title}
      <ProjectForm key={loaded.slug} mode="edit" initial={loaded} />
    </div>
  );
}
