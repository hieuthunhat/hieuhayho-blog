import { useEffect, useState } from 'react';
import { seedProjects } from '@/content/seed-projects';
import { api } from '@/lib/api';
import type { Project } from '@/lib/types';

let pending: Promise<Project[]> | null = null;

/** Tests only: begin a fresh page-load cache. */
export function resetProjectsCache(): void {
  pending = null;
}

export function useProjects(): Project[] | null {
  const [projects, setProjects] = useState<Project[] | null>(null);

  useEffect(() => {
    let cancel = false;
    pending ??= api.projects
      .list()
      // Empty means the DB hasn't been seeded yet: show the bundled list.
      .then((list) => list.length ? list : seedProjects)
      .catch(() => seedProjects);
    pending.then((list) => !cancel && setProjects(list));
    return () => {
      cancel = true;
    };
  }, []);

  return projects;
}
