import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PostCard from '@/components/blog/post-card';
import type { PostSummary } from '@/lib/types';

const sample: PostSummary = {
  slug: 'hello',
  title: 'Hello world',
  excerpt: 'A first post.',
  publishedAt: '2026-04-01T12:00:00Z',
  readingMinutes: 3,
  tags: ['intro', 'meta'],
  status: 'published',
  createdAt: '2026-04-01T00:00:00Z',
  updatedAt: '2026-04-01T00:00:00Z',
  coverImageUrl: null,
};

function renderCard(post: PostSummary = sample) {
  return render(
    <MemoryRouter>
      <PostCard post={post} />
    </MemoryRouter>
  );
}

describe('<PostCard />', () => {
  it('renders title, excerpt, date, reading time, and tags', () => {
    renderCard();
    expect(screen.getByText('Hello world')).toBeInTheDocument();
    expect(screen.getByText('A first post.')).toBeInTheDocument();
    expect(screen.getByText(/3 min read/)).toBeInTheDocument();
    expect(screen.getByText('1 Apr')).toBeInTheDocument();
    expect(screen.getByText('2026')).toBeInTheDocument();
    expect(screen.getByText('intro')).toBeInTheDocument();
    expect(screen.getByText('meta')).toBeInTheDocument();
  });

  it('links to /blogs/<slug> from a Tangerine title', () => {
    renderCard();
    const link = screen.getByRole('link', { name: /Hello world/i });
    expect(link).toHaveAttribute('href', '/blogs/hello');
    expect(screen.getByRole('heading', { name: 'Hello world' })).toHaveClass('font-display');
  });

  it('is a notebook entry on paper, not a card', () => {
    const { container } = renderCard();
    expect(container.querySelector('[data-slot="card"]')).toBeNull();
    expect(container.querySelector('[data-slot="badge"]')).toBeNull();
  });

  it('pins a cover with a wax seal and a deckle edge', () => {
    const { container } = renderCard({ ...sample, coverImageUrl: 'https://img.test/c.jpg' });
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('src', 'https://img.test/c.jpg');
    expect(img?.className).toMatch(/clip-path:polygon/);
    const figure = img?.closest('figure');
    expect(figure?.querySelector('[data-testid="wax-seal"]')).not.toBeNull();
    // The seal replaces the tape: nothing else is stuck on the picture.
    expect(figure?.children).toHaveLength(2);
  });

  it('shows no picture frame without a cover', () => {
    const { container } = renderCard();
    expect(container.querySelector('figure')).toBeNull();
    expect(screen.queryByTestId('wax-seal')).toBeNull();
  });
});
