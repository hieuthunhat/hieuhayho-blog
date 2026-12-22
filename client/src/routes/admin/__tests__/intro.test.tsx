import { vi, beforeEach } from 'vitest';

vi.mock('@/lib/api', () => ({
  api: { intro: { get: vi.fn() }, admin: { intro: { get: vi.fn(), update: vi.fn() } } },
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { toast } from 'sonner';
import AdminIntro from '@/routes/admin/intro';
import { api } from '@/lib/api';
import { defaultIntro } from '@/content/default-intro';
import type { Intro } from '@/lib/types';
import { resetIntroCache, useIntro } from '@/lib/use-intro';

const stored: Intro = {
  slides: [
    { label: 'about', body: 'One.', image: '/intro/hanoi.jpg' },
    { label: 'work', body: 'Two.\n\nThree.', image: null },
  ],
  stats: [{ label: 'projects', value: '6' }],
  updatedAt: '2026-12-17T00:00:00.000Z',
};

const renderPage = () =>
  render(
    <MemoryRouter>
      <AdminIntro />
    </MemoryRouter>
  );

beforeEach(() => {
  vi.resetAllMocks();
  resetIntroCache();
});

describe('/admin/intro', () => {
  it('loads the saved intro into the form, one label and body per slide', async () => {
    vi.mocked(api.admin.intro.get).mockResolvedValue(stored);
    renderPage();
    expect(await screen.findByLabelText('slide 1 label')).toHaveValue('about');
    expect(screen.queryByLabelText('heading')).toBeNull();
    expect(screen.queryByLabelText('badge')).toBeNull();
    expect(screen.getByLabelText('slide 1 body')).toHaveValue('One.');
    expect(screen.getByLabelText('slide 2 body')).toHaveValue('Two.\n\nThree.');
    expect(screen.getByLabelText('slide 1 image')).toHaveValue('/intro/hanoi.jpg');
    expect(screen.getByLabelText('slide 2 image')).toHaveValue('');
    expect(screen.getByLabelText('stat 1 value')).toHaveValue('6');
    expect(screen.getByLabelText('stat 1 label')).toHaveValue('projects');
  });

  it('starts from the default intro when none is saved', async () => {
    vi.mocked(api.admin.intro.get).mockResolvedValue(null);
    renderPage();
    expect(await screen.findByLabelText('slide 1 body')).toHaveValue(defaultIntro.slides[0].body);
  });

  it('saves the trimmed slides and stat rows', async () => {
    vi.mocked(api.admin.intro.get).mockResolvedValue(stored);
    vi.mocked(api.admin.intro.update).mockResolvedValue(stored);
    const user = userEvent.setup();
    renderPage();
    const body = await screen.findByLabelText('slide 1 body');
    await user.clear(body);
    await user.type(body, ' First. \n\nSecond. ');
    await user.click(screen.getByRole('button', { name: 'remove slide 2' }));
    await user.click(screen.getByRole('button', { name: 'add slide' }));
    await user.type(screen.getByLabelText('slide 2 label'), ' study ');
    await user.type(screen.getByLabelText('slide 2 body'), 'Uni.');
    await user.type(screen.getByLabelText('slide 2 image'), ' https://example.com/uni.jpg ');
    await user.clear(screen.getByLabelText('slide 1 image'));
    await user.click(screen.getByRole('button', { name: 'remove stat 1' }));
    await user.click(screen.getByRole('button', { name: 'add stat' }));
    await user.type(screen.getByLabelText('stat 1 value'), '4.9★');
    await user.type(screen.getByLabelText('stat 1 label'), 'rating');
    await user.click(screen.getByRole('button', { name: 'save' }));
    expect(api.admin.intro.update).toHaveBeenCalledWith({
      slides: [
        { label: 'about', body: 'First. \n\nSecond.', image: null },
        { label: 'study', body: 'Uni.', image: 'https://example.com/uni.jpg' },
      ],
      stats: [{ label: 'rating', value: '4.9★' }],
    });
    expect(toast.success).toHaveBeenCalledWith('Saved');
  });

  it('after a save, home reads the new intro instead of the one cached on this page load', async () => {
    vi.mocked(api.intro.get).mockResolvedValue(stored);
    const before = renderHook(useIntro);
    await waitFor(() => expect(before.result.current).toBe(stored));
    before.unmount();

    vi.mocked(api.admin.intro.get).mockResolvedValue(stored);
    vi.mocked(api.admin.intro.update).mockResolvedValue(stored);
    renderPage();
    await userEvent.setup().click(await screen.findByRole('button', { name: 'save' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Saved'));

    const edited = { ...stored, stats: [] };
    vi.mocked(api.intro.get).mockResolvedValue(edited);
    const after = renderHook(useIntro);
    await waitFor(() => expect(after.result.current).toBe(edited));
  });

  it('shows the API message when saving fails', async () => {
    vi.mocked(api.admin.intro.get).mockResolvedValue(stored);
    vi.mocked(api.admin.intro.update).mockRejectedValue({ message: 'slides needs at least one slide' });
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'save' }));
    expect(toast.error).toHaveBeenCalledWith('slides needs at least one slide');
  });

  it('does not offer the form when loading fails, so a saved intro cannot be overwritten with the default', async () => {
    vi.mocked(api.admin.intro.get).mockRejectedValue({ message: 'Internal error', status: 500 });
    renderPage();
    expect(await screen.findByText("Couldn't load the intro")).toBeInTheDocument();
    expect(screen.queryByLabelText('slide 1 body')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'save' })).not.toBeInTheDocument();

    vi.mocked(api.admin.intro.get).mockResolvedValue(stored);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByLabelText('slide 1 body')).toHaveValue('One.');
  });

  it('keeps at least one slide and caps slides at 5', async () => {
    vi.mocked(api.admin.intro.get).mockResolvedValue({ ...stored, slides: [stored.slides[0]] });
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByRole('button', { name: 'remove slide 1' })).toBeDisabled();
    for (let i = 0; i < 4; i++) await user.click(screen.getByRole('button', { name: 'add slide' }));
    expect(screen.getByLabelText('slide 5 label')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'add slide' })).toBeDisabled();
  });

  it('caps stats at 4', async () => {
    vi.mocked(api.admin.intro.get).mockResolvedValue({
      ...stored,
      stats: Array.from({ length: 4 }, (_, i) => ({ label: `l${i}`, value: `${i}` })),
    });
    renderPage();
    expect(await screen.findByRole('button', { name: 'add stat' })).toBeDisabled();
  });
});
