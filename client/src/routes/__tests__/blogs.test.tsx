import { vi, beforeEach } from 'vitest';

vi.mock('@/lib/api', () => ({
  api: {
    posts: { list: vi.fn(), get: vi.fn() },
    contact: { send: vi.fn() },
  },
}));

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Blogs from '@/routes/blogs';
import { api } from '@/lib/api';
import type { PostSummary } from '@/lib/types';
import { capFirst } from '@/lib/cap-first';

const samplePosts: PostSummary[] = [
  {
    slug: 'calm-interfaces',
    title: 'On building calm interfaces',
    excerpt: 'Why subtraction is the most underrated tool in interface design.',
    publishedAt: '2026-04-12',
    readingMinutes: 4,
    tags: ['design', 'craft'],
    status: 'published',
    createdAt: '2026-04-12T00:00:00Z',
    updatedAt: '2026-04-12T00:00:00Z',
    coverImageUrl: 'https://img.test/calm.jpg',
  },
  {
    slug: 'shipping-small',
    title: 'Shipping small, often',
    excerpt: 'A note on cadence over scope.',
    publishedAt: '2026-03-02',
    readingMinutes: 3,
    tags: ['process'],
    status: 'published',
    createdAt: '2026-03-02T00:00:00Z',
    updatedAt: '2026-03-02T00:00:00Z',
    coverImageUrl: null,
  },
];

function renderBlogs() {
  return render(
    <MemoryRouter>
      <Blogs />
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  (api.posts.list as ReturnType<typeof vi.fn>).mockResolvedValue(samplePosts);
});

const list = () => api.posts.list as ReturnType<typeof vi.fn>;

describe('<Blogs />', () => {
  it('is titled The Notebook', () => {
    renderBlogs();
    expect(screen.getByRole('heading', { level: 1, name: 'The Notebook' })).toHaveClass('font-display');
  });

  it('names the tab Writing', () => {
    renderBlogs();
    expect(document.title).toBe('Writing — hieu.dev');
  });

  it('shows a loading state initially', () => {
    renderBlogs();
    expect(screen.getByTestId('blogs-loading')).toBeInTheDocument();
  });

  it('each loading entry keeps a place for its cover, where the card pins it', () => {
    renderBlogs();
    const covers = screen.getByTestId('blogs-loading').querySelectorAll('[class*="aspect-[3/2]"]');
    expect(covers).toHaveLength(3);
    for (const cover of covers) expect(cover.className).toMatch(/sm:col-start-3/);
  });

  it('lists every post as a notebook entry', async () => {
    const { container } = renderBlogs();
    const items = await screen.findAllByRole('listitem');
    expect(items).toHaveLength(samplePosts.length);
    samplePosts.forEach((p, i) => {
      const item = within(items[i]);
      expect(item.getByRole('link', { name: p.title })).toHaveAttribute('href', `/blogs/${p.slug}`);
      expect(item.getByRole('heading', { name: p.title })).toHaveClass('font-display');
      expect(item.getByText(p.excerpt)).toBeInTheDocument();
      p.tags.forEach((t) => expect(item.getByText(capFirst(t))).toBeInTheDocument());
      expect(item.getByText('2026')).toBeInTheDocument();
    });
    expect(container.querySelector('[data-slot="card"]')).toBeNull();
  });

  it('pins a cover with a wax seal only where the post has one', async () => {
    renderBlogs();
    const items = await screen.findAllByRole('listitem');
    expect(within(items[0]).getByTestId('wax-seal')).toBeInTheDocument();
    expect(items[0].querySelector('img')).toHaveAttribute('src', 'https://img.test/calm.jpg');
    expect(within(items[1]).queryByTestId('wax-seal')).toBeNull();
  });

  it('shows the error with a retry that loads again', async () => {
    list().mockRejectedValueOnce({ message: 'Server down.' });
    const user = userEvent.setup();
    renderBlogs();
    expect(await screen.findByText('Server down.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(list()).toHaveBeenCalledTimes(2);
    expect(await screen.findByText(samplePosts[0].title)).toBeInTheDocument();
  });

  it('says so when there are no posts yet', async () => {
    list().mockResolvedValueOnce([]);
    renderBlogs();
    expect(await screen.findByText(/no posts yet/i)).toBeInTheDocument();
  });

  it('draws a quill in its inkwell beside the page header', () => {
    const { container } = renderBlogs();
    const art = container.querySelector('svg[data-notebook-stage="quill"]')!;
    expect(art).toHaveAttribute('aria-hidden', 'true');
    // On a phone it stays, small, under the title: the title first, as on every page.
    expect(art.getAttribute('class')).not.toMatch(/max-md:hidden/);
    expect(art.getAttribute('class')).toMatch(/max-md:w-36/);
    expect(art.closest('[data-page-header]')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).compareDocumentPosition(art) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
