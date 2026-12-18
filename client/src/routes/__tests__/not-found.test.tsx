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
});
