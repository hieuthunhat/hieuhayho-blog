import { vi, beforeEach } from 'vitest';

vi.mock('@/lib/api', () => ({
  api: { projects: { list: vi.fn() } },
}));

import { render, screen, within } from '@testing-library/react';
import WorkGrid from '@/components/home/work-grid';
import { api } from '@/lib/api';
import { resetProjectsCache } from '@/lib/use-projects';
import { seedProjects } from '@/content/seed-projects';
import type { Project } from '@/lib/types';

const base: Project = {
  slug: 'x',
  kind: 'work',
  name: 'X',
  summary: '',
  highlights: [],
  role: null,
  company: null,
  startDate: '2026-01',
  endDate: null,
  tags: [],
  links: {},
  githubRepo: null,
  order: 0,
  visible: true,
  bg: '#fff',
  accent: '#000',
  shape: 'square',
  image: null,
  createdAt: '',
  updatedAt: '',
  github: null,
};

const workProject: Project = {
  ...base,
  slug: 'ppu',
  name: 'AOV.ai Post Purchase Upsell',
  summary: 'Post-purchase upsell app.',
  highlights: ['Serves ~5,000 stores'],
  role: 'NodeJS Developer',
  company: 'Avada Group',
  startDate: '2026-03',
  tags: ['Koa'],
};

const personalProject: Project = {
  ...base,
  slug: 'battle',
  kind: 'personal',
  name: 'Battle Replay',
  summary: '',
  startDate: '2026-12',
  githubRepo: 'me/battle',
  links: { live: 'https://demo.example/' },
  github: {
    fullName: 'me/battle',
    description: 'Pixel battles from GitHub.',
    language: 'TypeScript',
    stars: 12,
    homepage: null,
    url: 'https://github.com/me/battle',
    pushedAt: null,
  },
};

beforeEach(() => {
  resetProjectsCache();
  vi.mocked(api.projects.list).mockReset();
});

describe('<WorkGrid />', () => {
  it('shows highlight projects before personal projects with their descriptions', async () => {
    vi.mocked(api.projects.list).mockResolvedValue([workProject, personalProject]);
    render(<WorkGrid />);

    const work = await screen.findByRole('region', { name: 'Highlight projects' });
    const personal = screen.getByRole('region', { name: 'Personal projects' });
    expect(work.compareDocumentPosition(personal) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(work).getByText('Shipped as a NodeJS Developer at Avada Group — apps Shopify merchants run their stores on.')).toBeInTheDocument();
    expect(within(personal).getByText('Built on my own time — to learn something, or because I wanted it to exist.')).toBeInTheDocument();

    expect(within(work).getByText('AOV.ai Post Purchase Upsell')).toBeInTheDocument();
    expect(within(work).getByText('NodeJS Developer · Avada Group')).toBeInTheDocument();
    expect(within(work).getByText('Mar 2026 — present')).toBeInTheDocument();
    expect(within(work).getByText('Serves ~5,000 stores')).toBeInTheDocument();
    expect(within(personal).getByText('Battle Replay')).toBeInTheDocument();
  });

  it('separates the two groups with a divider and display headings', async () => {
    vi.mocked(api.projects.list).mockResolvedValue([workProject, personalProject]);
    const { container } = render(<WorkGrid />);
    await screen.findByRole('heading', { name: 'Highlight projects' });
    expect(screen.getByRole('heading', { name: 'Personal projects' })).toBeInTheDocument();
    expect(container.querySelectorAll('[data-group-divider]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-section-title]')).toHaveLength(2);
  });

  it('uses GitHub data for personal projects', async () => {
    vi.mocked(api.projects.list).mockResolvedValue([personalProject]);
    render(<WorkGrid />);

    const personal = await screen.findByRole('region', { name: 'Personal projects' });
    // summary is empty, so the GitHub description is shown
    expect(within(personal).getByText('Pixel battles from GitHub.')).toBeInTheDocument();
    expect(within(personal).getByText('TypeScript')).toBeInTheDocument();
    expect(within(personal).getByText('12 stars')).toBeInTheDocument();
    expect(within(personal).getByRole('link', { name: /code/i })).toHaveAttribute(
      'href',
      'https://github.com/me/battle'
    );
    expect(within(personal).getByRole('link', { name: 'Battle Replay' })).toHaveAttribute(
      'href',
      'https://demo.example/'
    );
    expect(screen.queryByRole('region', { name: 'Highlight projects' })).toBeNull();
  });

  it('falls back to the bundled projects when the API fails', async () => {
    vi.mocked(api.projects.list).mockRejectedValue({ message: 'down', status: 500 });
    render(<WorkGrid />);

    for (const p of seedProjects) {
      expect(await screen.findByText(p.name)).toBeInTheDocument();
    }
  });

  it('falls back to the bundled projects when the API returns none', async () => {
    vi.mocked(api.projects.list).mockResolvedValue([]);
    render(<WorkGrid />);
    expect(await screen.findByText(seedProjects[0].name)).toBeInTheDocument();
  });

  it('leaves the work anchor to WorkReveal', () => {
    vi.mocked(api.projects.list).mockReturnValue(new Promise(() => {}));
    const { container } = render(<WorkGrid />);
    expect(container.querySelector('#work')).toBeNull();
  });

  it('the project photos wait until the section nears the screen: the intro above is not slowed by them', async () => {
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
    vi.mocked(api.projects.list).mockResolvedValue([{ ...workProject, image: '/projects/ppu.jpg' }]);
    render(<WorkGrid />);
    expect(await screen.findByRole('img', { name: 'AOV.ai Post Purchase Upsell' })).not.toHaveAttribute('src');
    vi.unstubAllGlobals();
  });

  it('shows the project image when set, with the project name as alt text', async () => {
    vi.mocked(api.projects.list).mockResolvedValue([
      { ...workProject, image: '/projects/ppu.jpg' },
      personalProject,
    ]);
    render(<WorkGrid />);

    const img = await screen.findByRole('img', { name: 'AOV.ai Post Purchase Upsell' });
    expect(img).toHaveAttribute('src', '/projects/ppu.jpg');
    expect(screen.getAllByRole('img')).toHaveLength(1);
  });

  it('links personal projects to their GitHub repo even without GitHub data', async () => {
    vi.mocked(api.projects.list).mockResolvedValue([]);
    render(<WorkGrid />);

    const withRepo = seedProjects.filter((p) => p.githubRepo);
    const codeLinks = await screen.findAllByRole('link', { name: /Code/ });
    expect(codeLinks.map((a) => a.getAttribute('href')).sort()).toEqual(
      withRepo.map((p) => `https://github.com/${p.githubRepo}`).sort()
    );
  });

  it('puts the live link on the project name, with no separate link beside it', async () => {
    vi.mocked(api.projects.list).mockResolvedValue([
      { ...workProject, links: { live: 'https://apps.shopify.com/aov-post-purchase-upsell' } },
      personalProject,
    ]);
    render(<WorkGrid />);

    const name = await screen.findByRole('link', { name: 'AOV.ai Post Purchase Upsell' });
    expect(name).toHaveAttribute('href', 'https://apps.shopify.com/aov-post-purchase-upsell');
    expect(name).toHaveAttribute('target', '_blank');
    expect(screen.queryByRole('link', { name: /app store|live/ })).toBeNull();
  });

  it('shows a project without a live link as plain text', async () => {
    vi.mocked(api.projects.list).mockResolvedValue([{ ...workProject, links: {} }]);
    render(<WorkGrid />);

    expect(await screen.findByText('AOV.ai Post Purchase Upsell')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'AOV.ai Post Purchase Upsell' })).toBeNull();
  });

  it('links the three work projects to their App Store listings in the bundled list', async () => {
    vi.mocked(api.projects.list).mockResolvedValue([]);
    render(<WorkGrid />);

    const work = await screen.findByRole('region', { name: 'Highlight projects' });
    const links = within(work).getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href')).sort()).toEqual([
      'https://apps.shopify.com/aov-ai-checkout-upsell',
      'https://apps.shopify.com/aov-post-purchase-upsell',
      'https://apps.shopify.com/avada-shop-sim',
    ]);
    // The Avada role ended in December 2026, so none of its projects reads "present".
    expect(within(work).getAllByText(/ — Dec 2026$/)).toHaveLength(3);
    expect(within(work).queryByText(/present/)).toBeNull();
  });

  it('pins each project photo to its card with a wax seal', async () => {
    vi.mocked(api.projects.list).mockResolvedValue([{ ...workProject, image: '/projects/x.jpg' }, { ...personalProject, image: '/projects/y.jpg' }]);
    const { container } = render(<WorkGrid />);
    await screen.findByAltText('AOV.ai Post Purchase Upsell');
    const photos = [...container.querySelectorAll('article img')];
    expect(photos).toHaveLength(2);
    photos.forEach((photo) => expect(photo.parentElement!.querySelector('[data-testid="wax-seal"]')).not.toBeNull());
  });

  it('draws a study beside each heading, in flow, where the cards cannot cover it', async () => {
    vi.mocked(api.projects.list).mockResolvedValue([workProject, personalProject]);
    const { container } = render(<WorkGrid />);
    await screen.findByText('AOV.ai Post Purchase Upsell');
    for (const [kind, stage] of [['work', 'cart'], ['personal', 'fortress']] as const) {
      const group = container.querySelector(`section[aria-labelledby="work-${kind}-heading"]`)!;
      const art = group.querySelectorAll(`svg[data-notebook-stage="${stage}"]`);
      expect(art).toHaveLength(1);
      expect(art[0].getAttribute('class')).not.toMatch(/(^|\s)(absolute|-z-10)(\s|$)/);
      // It belongs to the group's heading row, before any card.
      expect(art[0].compareDocumentPosition(group.querySelector('article')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });
});
