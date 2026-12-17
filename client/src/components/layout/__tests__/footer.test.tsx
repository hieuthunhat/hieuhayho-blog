import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Footer from '../footer';

function renderFooter(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Footer />
    </MemoryRouter>
  );
}

describe('Footer', () => {
  it('shows on-this-page only on home', () => {
    const home = renderFooter();
    const navigation = screen.getByRole('navigation', { name: 'on this page' });
    expect(within(navigation).getAllByRole('link').map((link) => link.getAttribute('href')))
      .toEqual(['#xin-chao', '#about', '#work', '#chapter-stack', '#chapter-contact']);

    home.unmount();
    renderFooter('/blogs');
    expect(screen.queryByRole('navigation', { name: 'on this page' })).toBeNull();
  });

  it('projects is not a link yet', () => {
    renderFooter();
    expect(screen.getByText('projects').closest('a')).toBeNull();
    expect(screen.getByText('soon')).toBeInTheDocument();
  });

  it('pages link home, blog and contact', () => {
    renderFooter();
    const pages = within(screen.getByRole('navigation', { name: 'pages' }));
    expect(pages.getByRole('link', { name: 'home' })).toHaveAttribute('href', '/');
    expect(pages.getByRole('link', { name: 'blog' })).toHaveAttribute('href', '/blogs');
    expect(pages.getByRole('link', { name: 'contact' })).toHaveAttribute('href', '/contact');
  });
});
