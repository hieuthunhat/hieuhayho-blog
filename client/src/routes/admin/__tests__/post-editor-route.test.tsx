import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, vi } from 'vitest';
import { AuthProvider } from '@/lib/auth-provider';
import { api } from '@/lib/api';
import AdminPostEditor from '@/routes/admin/post-editor';
import type { Post } from '@/lib/types';

vi.mock('@/lib/api', () => ({
  api: {
    auth: { me: vi.fn() },
    admin: { posts: { get: vi.fn() } },
  },
}));

vi.mock('@/components/admin/post-editor', () => ({
  default: ({ initial }: { initial?: Post }) => (
    <input aria-label="Title" value={initial?.title ?? ''} readOnly />
  ),
}));

const post: Post = {
  slug: 'a', title: 'A title', excerpt: '', content: 'Body', tags: [],
  status: 'draft', publishedAt: null, readingMinutes: 1, coverImageUrl: null,
  createdAt: '2026-04-01T00:00:00.000Z', updatedAt: '2026-04-01T00:00:00.000Z',
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.auth.me).mockResolvedValue({ admin: true });
});

function setup() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/admin/posts/a/edit']}>
        <Routes>
          <Route path="/admin/posts/:slug/edit" element={<AdminPostEditor mode="edit" />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

it('shows the editor skeleton while the post loads', () => {
  vi.mocked(api.admin.posts.get).mockReturnValue(new Promise(() => {}));
  setup();
  expect(screen.getByRole('status')).toHaveTextContent('Loading post…');
});

it('shows a not-found state with a way back', async () => {
  vi.mocked(api.admin.posts.get).mockResolvedValue(null);
  setup();
  expect(await screen.findByRole('heading', { name: "This post doesn't exist or was deleted" })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Back to posts' })).toHaveAttribute('href', '/admin');
});

it('shows an error with retry and recovers', async () => {
  vi.mocked(api.admin.posts.get).mockRejectedValueOnce({ message: 'Network down' }).mockResolvedValueOnce(post);
  const user = userEvent.setup();
  setup();
  expect(await screen.findByRole('heading', { name: "Couldn't load this post" })).toBeInTheDocument();
  expect(screen.getByText('Network down')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByLabelText('Title')).toHaveValue('A title');
  expect(api.admin.posts.get).toHaveBeenCalledTimes(2);
  expect(api.admin.posts.get).toHaveBeenLastCalledWith('a');
});
