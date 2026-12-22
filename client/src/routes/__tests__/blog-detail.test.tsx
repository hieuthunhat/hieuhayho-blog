import { vi, beforeEach } from 'vitest';

vi.mock('@/lib/api', () => ({
  api: {
    posts: { list: vi.fn(), get: vi.fn() },
    contact: { send: vi.fn() },
  },
}));

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import BlogDetail from '@/routes/blog-detail';
import { api } from '@/lib/api';
import type { Post } from '@/lib/types';

const samplePost: Post = {
  slug: 'calm-interfaces',
  title: 'On building calm interfaces',
  excerpt: 'Why subtraction is the most underrated tool in interface design.',
  publishedAt: '2026-04-12',
  readingMinutes: 4,
  tags: ['design', 'craft'],
  status: 'published',
  createdAt: '2026-04-12T00:00:00Z',
  updatedAt: '2026-04-12T00:00:00Z',
  coverImageUrl: null,
  content: `# On building calm interfaces

The best interfaces ask less of you.

## A short list

- Fewer colors
- Fewer animations

\`\`\`ts
const calm = true;
\`\`\``,
};

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/blogs/:slug" element={<BlogDetail />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('<BlogDetail />', () => {
  it('renders the post title and markdown body when slug exists', async () => {
    (api.posts.get as ReturnType<typeof vi.fn>).mockResolvedValue(samplePost);
    renderAt('/blogs/calm-interfaces');
    await waitFor(() =>
      expect(screen.getAllByText('On building calm interfaces').length).toBeGreaterThan(0)
    );
    expect(screen.getByText(/Fewer colors/)).toBeInTheDocument();
  });

  it('sets the title in Tangerine with a sanguine underline, the body in Kalam and code in monospace', async () => {
    (api.posts.get as ReturnType<typeof vi.fn>).mockResolvedValue(samplePost);
    const { container } = renderAt('/blogs/calm-interfaces');
    // The post's own title comes first; the markdown repeats it as its first heading.
    const [title] = await screen.findAllByRole('heading', { level: 1, name: samplePost.title });
    expect(title).toHaveClass('font-display');
    expect(title.className).toMatch(/after:bg-sanguine/);

    const body = container.querySelector('.prose');
    expect(body).toHaveClass('font-sans');
    expect(body?.className).toMatch(/prose-headings:font-display/);
    expect(body?.className).not.toMatch(/blue/);

    const pre = body?.querySelector('pre');
    expect(pre).toHaveTextContent('const calm = true;');
    expect(pre?.className ?? '').not.toMatch(/font-(sans|display)/);
    expect(body?.className).toMatch(/prose-pre:font-mono/);
    expect(container.querySelector('[data-slot="card"]')).toBeNull();
  });

  it('renders a not-found state when slug does not exist', async () => {
    (api.posts.get as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    renderAt('/blogs/nope');
    await waitFor(() => expect(screen.getByText(/Post not found/i)).toBeInTheDocument());
  });

  it('names the tab after the post', async () => {
    (api.posts.get as ReturnType<typeof vi.fn>).mockResolvedValue(samplePost);
    const { unmount } = renderAt('/blogs/calm-interfaces');
    await waitFor(() => expect(document.title).toBe('On building calm interfaces — hieu.dev'));
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
    unmount();
    expect(document.title).toBe('hieu.dev');
  });

  it('a missing post names the tab, has a page heading and keeps out of search results', async () => {
    (api.posts.get as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    const { unmount } = renderAt('/blogs/nope');
    await screen.findByRole('heading', { level: 1, name: /post not found/i });
    expect(document.title).toBe('Post not found — hieu.dev');
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    unmount();
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });

  it('while loading, holds the room of a post: a cover and a screenful, so the footer does not jump', () => {
    (api.posts.get as ReturnType<typeof vi.fn>).mockReturnValue(new Promise(() => {}));
    renderAt('/blogs/calm-interfaces');
    const loading = screen.getByTestId('post-loading');
    expect(loading.className).toMatch(/min-h-\[/);
    expect(loading.querySelector('[class*="aspect-[2/1]"]')).not.toBeNull();
  });

  it('a failed load offers a retry that loads the post again', async () => {
    const get = api.posts.get as ReturnType<typeof vi.fn>;
    get.mockRejectedValueOnce({ message: 'Network down' }).mockResolvedValueOnce(samplePost);
    renderAt('/blogs/calm-interfaces');
    expect(await screen.findByText('Network down')).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'retry' }));
    expect(await screen.findByText(/Fewer colors/)).toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('loads the cover at once: it is the top of the page, not below the fold', async () => {
    (api.posts.get as ReturnType<typeof vi.fn>).mockResolvedValue({ ...samplePost, coverImageUrl: '/c.jpg' });
    const { container } = renderAt('/blogs/calm-interfaces');
    await screen.findByText(/Fewer colors/);
    const img = container.querySelector('img[src="/c.jpg"]')!;
    expect(img).not.toHaveAttribute('loading', 'lazy');
    expect(img).toHaveAttribute('fetchpriority', 'high');
  });

  it('ends the post with the quill laid down', async () => {
    (api.posts.get as ReturnType<typeof vi.fn>).mockResolvedValue(samplePost);
    const { container } = renderAt('/blogs/calm-interfaces');
    await screen.findByText(/Fewer colors/);
    const art = container.querySelector('svg[data-notebook-stage="quillRest"]')!;
    expect(art).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText(/Fewer colors/).compareDocumentPosition(art) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('a missing post is headed like every other page', async () => {
    (api.posts.get as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    renderAt('/blogs/nope');
    const heading = await screen.findByRole('heading', { level: 1, name: /post not found/i });
    expect(heading.className).toMatch(/(^|\s)text-6xl(\s|$)/);
    expect(heading.className).toMatch(/md:text-7xl/);
  });
});
