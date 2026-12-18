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
  it.each(['/admin', '/admin/login', '/admin/posts/abc/edit'])('is hidden on admin route %s', (path) => {
    const { container } = renderFooter(path);
    expect(container.querySelector('footer')).toBeNull();
  });

  it('shows on public routes', () => {
    const { container } = renderFooter('/blogs');
    expect(container.querySelector('footer')).toBeInTheDocument();
  });

  it('shows the logo mark instead of the "H" placeholder', () => {
    const { container } = renderFooter();
    const mark = container.querySelector('img[src="/brand/logo-mark.svg"]');
    expect(mark).toBeInTheDocument();
    expect(mark).toHaveAttribute('alt', '');
    expect(screen.queryByText('H')).not.toBeInTheDocument();
  });

  it('has no on-this-page column (the section index covers it)', () => {
    renderFooter();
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

  it('keeps the phone out of the elsewhere column, which only lists profiles', () => {
    renderFooter();
    const elsewhere = within(screen.getByRole('navigation', { name: 'elsewhere' }));
    expect(elsewhere.queryByRole('link', { name: /phone/i })).toBeNull();
    for (const link of elsewhere.getAllByRole('link')) {
      expect(link.getAttribute('href')).toMatch(/^(https:|mailto:)/);
    }
  });
});
