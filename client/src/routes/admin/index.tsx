import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import DashboardTable from '@/components/admin/dashboard-table';
import { PageHeader } from '@/components/layout/page-header';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-provider';
import type { Post } from '@/lib/types';

export default function AdminDashboard() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const { logout } = useAuth();
  const nav = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      setPosts(await api.admin.posts.list());
    } catch (e) {
      toast.error((e as { message?: string }).message ?? 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onDelete = async (slug: string) => {
    if (!window.confirm(`Delete "${slug}"? This is permanent.`)) return;
    try {
      await api.admin.posts.delete(slug);
      toast.success('Post deleted');
      setPosts((prev) => prev.filter((p) => p.slug !== slug));
    } catch (e) {
      toast.error((e as { message?: string }).message ?? 'Delete failed');
    }
  };

  const onLogout = async () => {
    await logout();
    nav('/admin/login', { replace: true });
  };

  return (
    <div>
      <PageHeader
        title="posts"
        subtitle="drafts and published, newest update first"
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/admin/projects">projects</Link>
            </Button>
            <Button asChild>
              <Link to="/admin/posts/new">new post</Link>
            </Button>
            <Button variant="outline" onClick={onLogout}>
              logout
            </Button>
          </>
        }
      />
      {loading ? (
        <p className="text-sm text-muted-foreground">loading…</p>
      ) : (
        <DashboardTable posts={posts} onDelete={onDelete} />
      )}
    </div>
  );
}
