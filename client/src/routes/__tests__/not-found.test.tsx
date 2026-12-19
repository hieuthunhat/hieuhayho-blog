import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NotFound from '@/routes/not-found';

describe('<NotFound />', () => {
  it('is one handwritten line and a link home, on paper', () => {
    const { container } = render(
      <MemoryRouter>
        <NotFound />
      </MemoryRouter>
    );
    expect(screen.getByText(/this page doesn't exist/i)).toHaveClass('font-display');
    expect(screen.getByRole('link', { name: /back home/i })).toHaveAttribute('href', '/');
    expect(container.querySelector('[data-slot="card"]')).toBeNull();
    expect(container.querySelector('[data-slot="button"]')).toBeNull();
  });

  it('opens on a labyrinth that ends in a dead end', () => {
    const { container } = render(
      <MemoryRouter>
        <NotFound />
      </MemoryRouter>
    );
    const art = container.querySelector('svg[data-notebook-stage="labyrinth"]');
    expect(art).toHaveAttribute('aria-hidden', 'true');
    // Above the line, not beside or under it.
    expect(art!.compareDocumentPosition(screen.getByText(/this page doesn't exist/i)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
