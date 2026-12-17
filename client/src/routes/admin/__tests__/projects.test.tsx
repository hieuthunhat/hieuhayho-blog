import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi, beforeEach } from 'vitest';
import AdminProjects from '@/routes/admin/projects';
import { seedProjects } from '@/content/seed-projects';

vi.mock('@/lib/api', () => ({
  api: {
    admin: {
      projects: { list: vi.fn(), delete: vi.fn(), importDefaults: vi.fn() },
    },
  },
}));

import { api } from '@/lib/api';

beforeEach(() => {
  vi.mocked(api.admin.projects.list).mockReset();
  vi.mocked(api.admin.projects.importDefaults).mockReset();
});

describe('<AdminProjects />', () => {
  it('imports the portfolio projects from the empty state and shows them', async () => {
    const user = userEvent.setup();
    vi.mocked(api.admin.projects.list)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce(seedProjects);
    vi.mocked(api.admin.projects.importDefaults).mockResolvedValue({
      created: seedProjects.map((p) => p.slug),
      skipped: [],
    });
    render(
      <MemoryRouter>
        <AdminProjects />
      </MemoryRouter>
    );

    const button = await screen.findByRole('button', {
      name: `import my ${seedProjects.length} portfolio projects`,
    });
    await user.click(button);

    await waitFor(() => expect(api.admin.projects.importDefaults).toHaveBeenCalledTimes(1));
    for (const p of seedProjects) {
      expect(await screen.findByText(p.name)).toBeInTheDocument();
    }
    expect(api.admin.projects.list).toHaveBeenCalledTimes(2);
  });

  it('does not offer the import once projects exist', async () => {
    vi.mocked(api.admin.projects.list).mockResolvedValue(seedProjects);
    render(
      <MemoryRouter>
        <AdminProjects />
      </MemoryRouter>
    );
    expect(await screen.findByText(seedProjects[0].name)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /import my/ })).toBeNull();
  });
});
