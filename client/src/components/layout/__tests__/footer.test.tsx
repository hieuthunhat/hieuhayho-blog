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

  it('shows the owner name and back to top', () => {
    renderFooter();
    expect(screen.getByText('Nguyen Trong Hieu')).toBeInTheDocument();
    expect(screen.getByText(/software engineer in Ha Noi — building web products end to end\./)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to top/ })).toHaveAttribute('href', '#');
    expect(screen.getByText(/© 2026 Nguyen Trong Hieu · made with care · Ha Noi/)).toBeInTheDocument();
    const timeline = within(screen.getByRole('list', { name: 'timeline' }));
    expect(timeline.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['2022HANU', '2025Avada', '2026now']);
  });

  it('draws the notebook sheet behind the info', () => {
    const { container } = renderFooter();
    const sheet = container.querySelector('[data-notebook-stage="footer"]');
    expect(sheet).toHaveAttribute('aria-hidden', 'true');
    expect(sheet?.textContent).toContain('pondo che move ogni cosa');
    expect(container.querySelector('img[src="/brand/logo-mark.svg"]')).toBeNull();
  });

  it('numbers the margin notes i to viii across pages and elsewhere', () => {
    renderFooter();
    const pages = screen.getByRole('navigation', { name: 'pages' });
    const elsewhere = screen.getByRole('navigation', { name: 'elsewhere' });
    expect(pages).toHaveTextContent(/^pagesi\.homeii\.blogiii\.contactiv\.projects/);
    expect(elsewhere).toHaveTextContent(/^elsewherev\./);
    expect(within(elsewhere).getByRole('link', { name: /Email/ })).toHaveAttribute('href', expect.stringMatching(/^mailto:/));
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
