import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi, beforeEach } from 'vitest';
import { AuthProvider } from '@/lib/auth-provider';
import AdminPostEditor from '@/routes/admin/post-editor';

// Tiptap needs layout APIs jsdom lacks; a textarea stands in (it has its own test).
vi.mock('@/components/admin/rich-text-editor', () => ({
  default: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <textarea aria-label="post content" defaultValue={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));

vi.mock('@/lib/api', () => ({
  api: {
    auth: { me: vi.fn(), login: vi.fn(), logout: vi.fn() },
    admin: {
      posts: {
        get: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      uploads: { create: vi.fn() },
    },
  },
}));

import { api } from '@/lib/api';

function setup(initial: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initial]}>
        <Routes>
          <Route path="/admin/posts/new" element={<AdminPostEditor mode="new" />} />
          <Route path="/admin/posts/:slug/edit" element={<AdminPostEditor mode="edit" />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  (api.auth.me as ReturnType<typeof vi.fn>).mockResolvedValue({ admin: true });
});

describe('<AdminPostEditor mode="new" />', () => {
  it('shows the post title, status and a back link in the top bar', async () => {
    const user = userEvent.setup();
    setup('/admin/posts/new');
    const heading = await screen.findByRole('heading', { level: 1, name: 'New post' });
    expect(screen.getByRole('link', { name: /posts/i })).toHaveAttribute('href', '/admin');
    expect(within(heading.parentElement!).getByText('Draft')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/title/i), 'Hello');
    expect(screen.getByRole('heading', { level: 1, name: 'Hello' })).toBeInTheDocument();
  });

  it('switches view with arrow keys', async () => {
    const user = userEvent.setup();
    setup('/admin/posts/new');
    const write = await screen.findByRole('radio', { name: 'Write' });
    write.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Preview' })).toBeChecked();
    expect(screen.getByTestId('post-preview')).toBeInTheDocument();
  });

  it('auto-derives slug from title', async () => {
    const user = userEvent.setup();
    setup('/admin/posts/new');
    await waitFor(() => screen.getByLabelText(/title/i));
    await user.type(screen.getByLabelText(/title/i), 'Hello World');
    expect((screen.getByLabelText(/slug/i) as HTMLInputElement).value).toBe('hello-world');
  });

  it('lets the user override the slug and stops auto-deriving once typed', async () => {
    const user = userEvent.setup();
    setup('/admin/posts/new');
    await waitFor(() => screen.getByLabelText(/title/i));
    await user.type(screen.getByLabelText(/title/i), 'Foo');
    await user.clear(screen.getByLabelText(/slug/i));
    await user.type(screen.getByLabelText(/slug/i), 'custom-slug');
    await user.type(screen.getByLabelText(/title/i), ' bar');
    expect((screen.getByLabelText(/slug/i) as HTMLInputElement).value).toBe('custom-slug');
  });

  it('save calls api.admin.posts.create with the form values', async () => {
    (api.admin.posts.create as ReturnType<typeof vi.fn>).mockResolvedValue({ slug: 'hello-world' });
    const user = userEvent.setup();
    setup('/admin/posts/new');
    await waitFor(() => screen.getByLabelText(/title/i));
    await user.type(screen.getByLabelText(/title/i), 'Hello World');
    await user.type(screen.getByLabelText(/excerpt/i), 'first');
    await user.type(screen.getByLabelText(/tags/i), 'intro, meta');
    await user.click(screen.getByRole('button', { name: /save/i }));
    await waitFor(() =>
      expect(api.admin.posts.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Hello World',
          slug: 'hello-world',
          excerpt: 'first',
          tags: ['intro', 'meta'],
          status: 'draft',
        })
      )
    );
  });

  it('sets status with the radio cards and saves it', async () => {
    (api.admin.posts.create as ReturnType<typeof vi.fn>).mockResolvedValue({ slug: 'x' });
    const user = userEvent.setup();
    setup('/admin/posts/new');
    const heading = await screen.findByRole('heading', { level: 1, name: 'New post' });
    await user.click(screen.getByRole('radio', { name: /published/i }));
    expect(within(heading.parentElement!).getByText('Published')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /save/i }));
    await waitFor(() =>
      expect(api.admin.posts.create).toHaveBeenCalledWith(expect.objectContaining({ status: 'published' }))
    );
  });

  it('describes the slug with its public URL', async () => {
    const user = userEvent.setup();
    setup('/admin/posts/new');
    await waitFor(() => screen.getByLabelText(/title/i));
    await user.type(screen.getByLabelText(/title/i), 'Hello World');
    expect(screen.getByLabelText('Slug')).toHaveAccessibleDescription('hieu.dev/blogs/hello-world');
  });

  it('previews parsed tags as chips', async () => {
    const user = userEvent.setup();
    setup('/admin/posts/new');
    await waitFor(() => screen.getByLabelText(/title/i));
    await user.type(screen.getByLabelText(/tags/i), 'a, b');
    const list = screen.getByRole('list', { name: 'Tags preview' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  });

  it('saves the editor content and previews it rendered', async () => {
    (api.admin.posts.create as ReturnType<typeof vi.fn>).mockResolvedValue({ slug: 'hello' });
    const user = userEvent.setup();
    setup('/admin/posts/new');
    await waitFor(() => screen.getByLabelText(/title/i));
    await user.type(screen.getByLabelText(/title/i), 'Hello');
    await user.type(screen.getByLabelText(/post content/i), '## Section{enter}{enter}some **bold** text');
    await user.type(screen.getByLabelText(/tags/i), 'a, b');

    await user.click(screen.getByRole('radio', { name: 'Preview' }));
    const preview = screen.getByTestId('post-preview');
    expect(within(preview).getByRole('heading', { level: 1, name: 'Hello' })).toBeInTheDocument();
    expect(within(preview).getByRole('heading', { level: 2, name: 'Section' })).toBeInTheDocument();
    expect(within(preview).getByText('bold').tagName).toBe('STRONG');
    expect(within(preview).getByText('A')).toBeInTheDocument();
    expect(screen.getByLabelText(/post content/i)).not.toBeVisible();

    await user.click(screen.getByRole('radio', { name: 'Write' }));
    expect(screen.queryByTestId('post-preview')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save/i }));
    await waitFor(() =>
      expect(api.admin.posts.create).toHaveBeenCalledWith(
        expect.objectContaining({ content: '## Section\n\nsome **bold** text' })
      )
    );
  });
});

describe('<AdminPostEditor mode="edit" />', () => {
  it('loads the post and populates the fields', async () => {
    (api.admin.posts.get as ReturnType<typeof vi.fn>).mockResolvedValue({
      slug: 'a',
      title: 'A title',
      excerpt: 'A excerpt',
      content: '# body',
      publishedAt: null,
      readingMinutes: 1,
      tags: ['x'],
      status: 'draft',
      createdAt: '2026-04-01T00:00:00.000Z',
      updatedAt: '2026-04-01T00:00:00.000Z',
      coverImageUrl: null,
    });
    setup('/admin/posts/a/edit');
    await waitFor(() =>
      expect((screen.getByLabelText(/title/i) as HTMLInputElement).value).toBe('A title')
    );
    expect((screen.getByLabelText(/slug/i) as HTMLInputElement).value).toBe('a');
  });
});
