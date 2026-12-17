import { vi, beforeEach } from 'vitest';

vi.mock('@/lib/api', () => ({
  api: { intro: { get: vi.fn() } },
}));

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Intro from '@/components/home/intro';
import { api } from '@/lib/api';
import { defaultIntro } from '@/content/default-intro';
import type { Intro as IntroData } from '@/lib/types';

const stored: IntroData = {
  badge: 'stored badge',
  heading: 'Stored heading',
  slides: [
    { label: 'about', body: 'First paragraph.\n\nSecond paragraph.', image: '/intro/hanoi.jpg' },
    { label: 'study', body: 'Studied things.', image: null },
    { label: 'work', body: 'Builds things.', image: 'https://example.com/work.jpg' },
  ],
  stats: [{ label: 'production projects', value: '6' }],
  updatedAt: '2026-12-17T00:00:00.000Z',
};

const renderIntro = () =>
  render(
    <MemoryRouter>
      <Intro />
    </MemoryRouter>
  );

beforeEach(() => vi.resetAllMocks());

describe('<Intro />', () => {
  it('renders the stored intro: badge, heading, slide paragraphs and stats', async () => {
    vi.mocked(api.intro.get).mockResolvedValue(stored);
    renderIntro();
    expect(await screen.findByRole('heading', { level: 1, name: 'Stored heading' })).toBeInTheDocument();
    expect(screen.getByText('stored badge')).toBeInTheDocument();
    expect(screen.getByText('First paragraph.').tagName).toBe('P');
    expect(screen.getByText('Second paragraph.').tagName).toBe('P');
    expect(screen.getByText('production projects')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
  });

  it('shows one slide at a time, switched by its label, the arrows or the arrow keys', async () => {
    vi.mocked(api.intro.get).mockResolvedValue(stored);
    const user = userEvent.setup();
    renderIntro();
    const about = await screen.findByRole('button', { name: 'about' });
    const study = screen.getByRole('button', { name: 'study' });
    const work = screen.getByRole('button', { name: 'work' });
    expect(about).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('group', { name: '1 of 3: about' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'previous slide' })).toBeDisabled();

    await user.click(work);
    expect(work).toHaveAttribute('aria-current', 'true');
    expect(about).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('button', { name: 'next slide' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'previous slide' }));
    expect(study).toHaveAttribute('aria-current', 'true');

    screen.getByRole('region', { name: 'about me' }).focus();
    await user.keyboard('{ArrowLeft}');
    expect(about).toHaveAttribute('aria-current', 'true');
    await user.keyboard('{ArrowRight}');
    expect(study).toHaveAttribute('aria-current', 'true');
  });

  it('shows the active slide image beside the text, and none for a slide without one', async () => {
    vi.mocked(api.intro.get).mockResolvedValue(stored);
    const user = userEvent.setup();
    const { container } = renderIntro();
    await screen.findByRole('group', { name: '1 of 3: about' });
    const shown = () => container.querySelector('img[data-active="true"]')?.getAttribute('src') ?? null;
    expect(shown()).toBe('/intro/hanoi.jpg');
    await user.click(screen.getByRole('button', { name: 'study' }));
    expect(shown()).toBeNull();
    await user.click(screen.getByRole('button', { name: 'work' }));
    expect(shown()).toBe('https://example.com/work.jpg');
  });

  it('drops the image column when no slide has an image', async () => {
    vi.mocked(api.intro.get).mockResolvedValue({
      ...stored,
      slides: stored.slides.map((s) => ({ ...s, image: null })),
    });
    const { container } = renderIntro();
    await screen.findByRole('group', { name: '1 of 3: about' });
    expect(container.querySelector('img')).toBeNull();
  });

  it('hides the slide controls when there is only one slide', async () => {
    vi.mocked(api.intro.get).mockResolvedValue({ ...stored, slides: [stored.slides[0]] });
    renderIntro();
    await screen.findByText('First paragraph.');
    expect(screen.queryByRole('button', { name: 'next slide' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'about' })).not.toBeInTheDocument();
  });

  it.each([
    ['no intro is saved', () => vi.mocked(api.intro.get).mockResolvedValue(null)],
    ['the API fails', () => vi.mocked(api.intro.get).mockRejectedValue(new Error('down'))],
  ])('falls back to the default intro when %s', async (_name, arrange) => {
    arrange();
    renderIntro();
    expect(await screen.findByRole('heading', { level: 1, name: defaultIntro.heading })).toBeInTheDocument();
  });

  it('renders no stats list when there are no stats', async () => {
    vi.mocked(api.intro.get).mockResolvedValue({ ...stored, stats: [] });
    renderIntro();
    await screen.findByRole('heading', { level: 1, name: 'Stored heading' });
    expect(screen.queryByRole('list', { name: 'at a glance' })).not.toBeInTheDocument();
  });

  it('points readers to the work and the blog', async () => {
    vi.mocked(api.intro.get).mockResolvedValue(stored);
    renderIntro();
    await screen.findByRole('heading', { level: 1 });
    expect(screen.getByRole('link', { name: /view work/ })).toHaveAttribute('href', '#work');
    expect(screen.getByRole('link', { name: /read the blog/ })).toHaveAttribute('href', '/blogs');
  });
});
