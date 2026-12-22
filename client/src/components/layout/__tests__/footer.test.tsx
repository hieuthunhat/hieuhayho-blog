import { act, cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONTACT_EMAIL } from '@/content/socials';
import Footer from '../footer';

function renderFooter(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Footer />
    </MemoryRouter>
  );
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const sheet = (container: HTMLElement) => container.querySelector<HTMLElement>('footer#site-contact')!;
const strip = (container: HTMLElement) => within(container.querySelector<HTMLElement>('[data-sheet-strip]')!);

describe('Footer (the contact sheet)', () => {
  it.each(['/blogs', '/contact'])('is the same plain sheet as home on %s', (path) => {
    const { container } = renderFooter(path);
    const classes = sheet(container).className.split(/\s+/);
    expect(classes).not.toContain('bg-parchment');
    expect(classes.some((c) => c.startsWith('shadow-[inset'))).toBe(false);
    expect(classes).toContain('border-t');
  });

  it.each(['/admin', '/admin/login', '/admin/posts/abc/edit'])('is hidden on admin route %s', (path) => {
    const { container } = renderFooter(path);
    expect(container.querySelector('footer')).toBeNull();
  });

  it.each(['/', '/blogs', '/blogs/some-post', '/contact'])('shows on public route %s', (path) => {
    const { container } = renderFooter(path);
    expect(sheet(container)).toBeInTheDocument();
  });

  it('is the site-contact landmark, named by its Stay Connected heading', () => {
    const { container } = renderFooter();
    expect(sheet(container)).toHaveAttribute('aria-labelledby', 'site-contact-title');
    expect(screen.getByRole('heading', { level: 2, name: 'Stay Connected' })).toHaveAttribute('id', 'site-contact-title');
  });

  it('invites a message: lede, email, rows and a letter', () => {
    renderFooter();
    expect(screen.getByText('Questions, ideas, or just want to talk shop — I read every message.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: CONTACT_EMAIL })).toHaveAttribute('href', `mailto:${CONTACT_EMAIL}`);
    for (const name of ['Phone', 'GitHub', 'LinkedIn', 'X']) {
      expect(screen.getByRole('link', { name })).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: 'Write a letter →' })).toHaveAttribute('href', '/contact');
  });

  it('signs the strip with the name and tagline', () => {
    const { container } = renderFooter();
    const s = strip(container);
    expect(s.getByText('Nguyen Trong Hieu')).toBeInTheDocument();
    expect(s.getByText('Software engineer in Ha Noi — building web products end to end.')).toBeInTheDocument();
  });

  it('numbers the pages I to III, with no placeholder for projects until they exist', () => {
    const { container } = renderFooter();
    const nav = strip(container).getByRole('navigation', { name: 'pages' });
    const pages = within(nav);
    expect(pages.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    expect(pages.getByRole('link', { name: 'Writing' })).toHaveAttribute('href', '/blogs');
    expect(pages.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact');
    expect(nav.textContent).toMatch(/^I\.\s*Home\s*II\.\s*Writing\s*III\.\s*Contact$/);
    expect(pages.queryByText(/projects|soon/i)).toBeNull();
  });

  it('keeps the timeline', () => {
    const { container } = renderFooter();
    const timeline = within(strip(container).getByRole('list', { name: 'timeline' }));
    expect(timeline.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['2022HANU', '2025Avada', '2026Now']);
  });

  it('closes with the colophon, its Ha Noi clock and back to top', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-17T11:30:00Z'));
    const { container, unmount } = renderFooter();
    const s = strip(container);
    expect(s.getByText(/© 2026 Nguyen Trong Hieu · Made with care · Ha Noi/)).toBeInTheDocument();
    expect(s.getByText('18:30').tagName).toBe('TIME');
    expect(s.getByRole('button', { name: '↑ Back to top' })).toHaveAttribute('type', 'button');

    // Move across a minute boundary to observe the first 30-second refresh.
    vi.setSystemTime(new Date('2026-12-17T11:30:45Z'));
    act(() => { vi.advanceTimersByTime(29_999); });
    expect(s.getByText('18:30')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1); });
    expect(s.getByText('18:31')).toBeInTheDocument();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('has no separate elsewhere list (the rows replace it)', () => {
    renderFooter();
    expect(screen.queryByRole('navigation', { name: 'elsewhere' })).toBeNull();
    expect(screen.queryByRole('navigation', { name: 'on this page' })).toBeNull();
  });

  it('keeps the drawing in its own column, never in the body or the strip', () => {
    const { container } = renderFooter();
    const art = container.querySelector('[data-notebook-stage="sheet"]');
    expect(art).toHaveAttribute('aria-hidden', 'true');
    expect(art?.textContent).toContain('Pondo che move ogni cosa');
    expect(art?.closest('[data-sheet-art]')).not.toBeNull();
    expect(art?.closest('[data-sheet-body]')).toBeNull();
    expect(art?.closest('[data-sheet-strip]')).toBeNull();
    expect(container.querySelector('[data-sheet-art]')?.contains(container.querySelector('[data-sheet-body]'))).toBe(false);
    expect(container.querySelector('[data-sheet-art]')?.contains(container.querySelector('[data-sheet-strip]'))).toBe(false);
    expect(container.querySelectorAll('[data-notebook-stage]')).toHaveLength(1);
  });

  it('back to top jumps to the top without a hash in the address, and the keyboard starts again from the top', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { container } = render(
      <MemoryRouter initialEntries={['/blogs']}>
        <header><a href="/">hieu.dev</a></header>
        <Footer />
      </MemoryRouter>
    );
    const before = window.location.href;
    act(() => { strip(container).getByRole('button', { name: '↑ Back to top' }).click(); });
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' });
    expect(window.location.href).toBe(before);
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'hieu.dev' }));
    scrollTo.mockRestore();
  });
});
