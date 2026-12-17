import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi, beforeEach } from 'vitest';
import AdminProjectEditor from '@/routes/admin/project-editor';
import type { Project } from '@/lib/types';

vi.mock('@/lib/api', () => ({
  api: {
    admin: {
      projects: { list: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
      github: { repo: vi.fn() },
    },
  },
}));

import { api } from '@/lib/api';

function setup(initial: string) {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route path="/admin/projects/new" element={<AdminProjectEditor mode="new" />} />
        <Route path="/admin/projects/:slug/edit" element={<AdminProjectEditor mode="edit" />} />
      </Routes>
    </MemoryRouter>
  );
}

const existing: Project = {
  slug: 'aov-ppu',
  kind: 'work',
  name: 'AOV.ai Post Purchase Upsell',
  summary: 'Upsell app.',
  highlights: ['Serves ~5,000 stores', 'MCP Server'],
  role: 'NodeJS Developer',
  company: 'Avada Group',
  startDate: '2026-03',
  endDate: null,
  tags: ['Koa', 'Firebase'],
  links: {},
  githubRepo: null,
  order: 1,
  visible: true,
  bg: '#e6f1fb',
  accent: '#185fa5',
  shape: 'square',
  image: '/projects/aov-ppu.jpg',
  createdAt: '2026-12-17T00:00:00Z',
  updatedAt: '2026-12-17T00:00:00Z',
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('<AdminProjectEditor mode="new" />', () => {
  it('creates a work project with parsed highlights, tags and ongoing end date', async () => {
    const user = userEvent.setup();
    vi.mocked(api.admin.projects.create).mockResolvedValue({ ...existing, slug: 'shop-sim' });
    setup('/admin/projects/new');

    await user.type(screen.getByLabelText('name'), 'Shop Sim');
    expect(screen.getByLabelText<HTMLInputElement>('slug').value).toBe('shop-sim');
    await user.type(screen.getByLabelText('role'), 'NodeJS Developer');
    await user.type(screen.getByLabelText('company'), 'Avada Group');
    await user.type(screen.getByLabelText('summary'), 'AI shopping simulator.');
    await user.type(screen.getByLabelText(/highlights/), 'Built for Shopify UI{enter}{enter}Polaris');
    await user.type(screen.getByLabelText(/start/), '2026-10');
    await user.type(screen.getByLabelText('tags'), 'React, Koa ,');
    await user.click(screen.getByRole('button', { name: 'save' }));

    await waitFor(() => expect(api.admin.projects.create).toHaveBeenCalledTimes(1));
    expect(vi.mocked(api.admin.projects.create).mock.calls[0][0]).toMatchObject({
      slug: 'shop-sim',
      kind: 'work',
      name: 'Shop Sim',
      role: 'NodeJS Developer',
      company: 'Avada Group',
      summary: 'AI shopping simulator.',
      highlights: ['Built for Shopify UI', 'Polaris'],
      startDate: '2026-10',
      endDate: null,
      tags: ['React', 'Koa'],
      githubRepo: null,
      links: {},
      visible: true,
      image: null,
    });
  });

  it('prefills a personal project from GitHub without overwriting typed fields', async () => {
    const user = userEvent.setup();
    vi.mocked(api.admin.github.repo).mockResolvedValue({
      fullName: 'me/battle',
      description: 'Pixel battles.',
      language: 'TypeScript',
      stars: 3,
      homepage: 'https://demo.example/',
      url: 'https://github.com/me/battle',
      pushedAt: null,
    });
    setup('/admin/projects/new');

    await user.click(screen.getByRole('button', { name: 'personal project' }));
    expect(screen.queryByLabelText('role')).toBeNull();
    await user.type(screen.getByLabelText('name'), 'My Battle');
    await user.type(screen.getByLabelText(/github repo/), 'me/battle');
    await user.click(screen.getByRole('button', { name: 'fetch from GitHub' }));

    await waitFor(() =>
      expect(screen.getByLabelText<HTMLTextAreaElement>('summary').value).toBe('Pixel battles.')
    );
    expect(api.admin.github.repo).toHaveBeenCalledWith('me/battle');
    expect(screen.getByLabelText<HTMLInputElement>('name').value).toBe('My Battle');
    expect(screen.getByLabelText<HTMLInputElement>('live link').value).toBe('https://demo.example/');
    expect(screen.getByLabelText<HTMLInputElement>('tags').value).toBe('TypeScript');
  });
});

describe('<AdminProjectEditor mode="edit" />', () => {
  it('loads the project and saves changes under the old slug', async () => {
    const user = userEvent.setup();
    vi.mocked(api.admin.projects.list).mockResolvedValue([existing]);
    vi.mocked(api.admin.projects.update).mockResolvedValue(existing);
    setup('/admin/projects/aov-ppu/edit');

    const name = await screen.findByLabelText<HTMLInputElement>('name');
    expect(name.value).toBe('AOV.ai Post Purchase Upsell');
    expect(screen.getByLabelText<HTMLTextAreaElement>(/highlights/).value).toBe(
      'Serves ~5,000 stores\nMCP Server'
    );
    expect(screen.getByLabelText<HTMLInputElement>(/end/)).toBeDisabled();
    expect(screen.getByLabelText<HTMLInputElement>(/image/).value).toBe('/projects/aov-ppu.jpg');

    await user.click(screen.getByLabelText(/ongoing/));
    await user.type(screen.getByLabelText(/end/), '2026-12');
    await user.clear(screen.getByLabelText(/image/));
    await user.type(screen.getByLabelText(/image/), ' https://cdn.example/ppu.png ');
    await user.click(screen.getByRole('button', { name: 'save' }));

    await waitFor(() => expect(api.admin.projects.update).toHaveBeenCalledTimes(1));
    const [slug, input] = vi.mocked(api.admin.projects.update).mock.calls[0];
    expect(slug).toBe('aov-ppu');
    expect(input).toMatchObject({
      endDate: '2026-12',
      order: 1,
      slug: 'aov-ppu',
      image: 'https://cdn.example/ppu.png',
    });
  });

  it('shows not found for an unknown slug', async () => {
    vi.mocked(api.admin.projects.list).mockResolvedValue([]);
    setup('/admin/projects/missing/edit');
    expect(await screen.findByText('Project not found.')).toBeInTheDocument();
  });
});
