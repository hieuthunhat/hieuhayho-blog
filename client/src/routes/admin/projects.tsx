import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { seedProjects } from '@/content/seed-projects';
import { api } from '@/lib/api';
import { formatPeriod } from '@/lib/project-format';
import type { Project } from '@/lib/types';

export default function AdminProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);

  const load = async () => {
    try {
      setProjects(await api.admin.projects.list());
    } catch (e) {
      toast.error((e as { message?: string }).message ?? 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const onImport = async () => {
    setImporting(true);
    try {
      const { created, skipped } = await api.admin.projects.importDefaults();
      toast.success(
        `Imported ${created.length} project${created.length === 1 ? '' : 's'}` +
          (skipped.length ? ` (${skipped.length} already existed)` : '')
      );
      await load();
    } catch (e) {
      toast.error((e as { message?: string }).message ?? 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const onDelete = async (slug: string) => {
    if (!window.confirm(`Delete "${slug}"? This is permanent.`)) return;
    try {
      await api.admin.projects.delete(slug);
      toast.success('Project deleted');
      setProjects((prev) => prev.filter((p) => p.slug !== slug));
    } catch (e) {
      toast.error((e as { message?: string }).message ?? 'Delete failed');
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium text-blue-950">projects</h1>
          <p className="text-sm text-muted-foreground">
            same order as the home page: work experience first, then by order
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to="/admin">posts</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/admin/messages">messages</Link>
          </Button>
          <Button asChild className="bg-blue-700 hover:bg-blue-800">
            <Link to="/admin/projects/new">new project</Link>
          </Button>
        </div>
      </div>
      {loading ? (
        <p className="text-sm text-muted-foreground">loading…</p>
      ) : projects.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 p-8 text-center text-sm text-muted-foreground">
            <p>
              No projects yet. The home page is showing the built-in list; import it to edit
              those projects here, or create your own.
            </p>
            <Button onClick={onImport} disabled={importing} className="bg-blue-700 hover:bg-blue-800">
              {importing ? 'importing…' : `import my ${seedProjects.length} portfolio projects`}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y">
              {projects.map((p) => (
                <li key={p.slug} className="flex items-center justify-between gap-4 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-blue-950">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      #{p.order} · {formatPeriod(p.startDate, p.endDate)}
                      {p.githubRepo ? ` · ${p.githubRepo}` : ''}
                    </p>
                  </div>
                  {!p.visible && <Badge variant="secondary">hidden</Badge>}
                  <Badge variant={p.kind === 'work' ? 'default' : 'outline'}>
                    {p.kind === 'work' ? 'work' : 'personal'}
                  </Badge>
                  <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/admin/projects/${p.slug}/edit`}>edit</Link>
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => onDelete(p.slug)}>
                      delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
