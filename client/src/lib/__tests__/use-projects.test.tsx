import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({ api: { projects: { list: vi.fn() } } }));

import { render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { api } from '@/lib/api';
import { seedProjects } from '@/content/seed-projects';
import { resetProjectsCache, useProjects } from '@/lib/use-projects';

function Projects({ name }: { name: string }) {
  const projects = useProjects();
  return <ul aria-label={name}>{projects?.map((project) => <li key={project.slug}>{project.name}</li>)}</ul>;
}

beforeEach(() => {
  resetProjectsCache();
  vi.mocked(api.projects.list).mockReset();
});

describe('useProjects', () => {
  it('shares one request and falls back to seed on error', async () => {
    vi.mocked(api.projects.list).mockRejectedValue(new Error('offline'));
    render(<><Projects name="first" /><Projects name="second" /></>);
    await waitFor(() => {
      for (const name of ['first', 'second']) {
        expect(within(screen.getByRole('list', { name })).getAllByRole('listitem')).toHaveLength(seedProjects.length);
      }
    });
    expect(api.projects.list).toHaveBeenCalledTimes(1);
  });

  it('falls back to seed on an empty list', async () => {
    vi.mocked(api.projects.list).mockResolvedValue([]);
    const { result } = renderHook(useProjects);
    await waitFor(() => expect(result.current).toBe(seedProjects));
  });

  it('starts loading, preserves API data across remounts, and resets the cache', async () => {
    const projects = [seedProjects[0]];
    vi.mocked(api.projects.list).mockResolvedValue(projects);
    const first = renderHook(useProjects);
    expect(first.result.current).toBeNull();
    await waitFor(() => expect(first.result.current).toBe(projects));
    first.unmount();
    const second = renderHook(useProjects);
    await waitFor(() => expect(second.result.current).toBe(projects));
    expect(api.projects.list).toHaveBeenCalledTimes(1);
    second.unmount();
    resetProjectsCache();
    const third = renderHook(useProjects);
    await waitFor(() => expect(third.result.current).toBe(projects));
    expect(api.projects.list).toHaveBeenCalledTimes(2);
  });
});
