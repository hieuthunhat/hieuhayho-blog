import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import RouteArea from '../route-area';

describe('RouteArea', () => {
  it('marks home full-bleed', () => {
    const { unmount } = render(<MemoryRouter initialEntries={['/']}><RouteArea /></MemoryRouter>);
    expect(document.documentElement.dataset.layout).toBe('full');
    unmount();
    expect(document.documentElement.dataset.layout).toBeUndefined();
    render(<MemoryRouter initialEntries={['/blogs']}><RouteArea /></MemoryRouter>);
    expect(document.documentElement.dataset.layout).toBeUndefined();
  });

  it('marks only home as the home page', () => {
    const { unmount } = render(<MemoryRouter initialEntries={['/']}><RouteArea /></MemoryRouter>);
    expect(document.documentElement.dataset.page).toBe('home');
    unmount();
    expect(document.documentElement.dataset.page).toBeUndefined();
    render(<MemoryRouter initialEntries={['/admin/posts/new']}><RouteArea /></MemoryRouter>);
    expect(document.documentElement.dataset.page).toBeUndefined();
  });

  it('flags admin routes on <html>', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/posts/new']}><RouteArea /></MemoryRouter>
    );
    expect(document.documentElement.dataset.area).toBe('admin');
    unmount();
    expect(document.documentElement.dataset.area).toBeUndefined();
    expect(document.documentElement.dataset.layout).toBeUndefined();
  });

  it('clears the flag on public routes', () => {
    document.documentElement.dataset.area = 'admin';
    document.documentElement.dataset.layout = 'full';
    render(<MemoryRouter initialEntries={['/blogs']}><RouteArea /></MemoryRouter>);
    expect(document.documentElement.dataset.area).toBeUndefined();
    expect(document.documentElement.dataset.layout).toBeUndefined();
  });

  it('marks editor routes full-screen', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/posts/new']}><RouteArea /></MemoryRouter>
    );
    expect(document.documentElement.dataset.layout).toBe('full');
    unmount();
    render(<MemoryRouter initialEntries={['/admin']}><RouteArea /></MemoryRouter>);
    expect(document.documentElement.dataset.area).toBe('admin');
    expect(document.documentElement.dataset.layout).toBeUndefined();
  });
});
