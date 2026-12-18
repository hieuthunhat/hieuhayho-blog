import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import SectionTitle from '../section-title';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('<SectionTitle />', () => {
  it('names the heading with the title and shows number and lede', () => {
    render(<SectionTitle id="t" number="05 / stack" title="highlight projects" lede="Shipped things." size="group" as="h3" />);
    const heading = screen.getByRole('heading', { level: 3, name: 'highlight projects' });
    expect(heading).toHaveAttribute('id', 't');
    expect(screen.getByText('05 / stack')).toBeInTheDocument();
    expect(screen.getByText('Shipped things.')).toBeInTheDocument();
  });

  it('writes the title in script, keeping its case', () => {
    render(<SectionTitle id="t" title="Highlight projects" size="chapter" />);
    const heading = screen.getByRole('heading', { level: 2, name: 'Highlight projects' });
    expect(heading).toHaveClass('font-display');
    expect(heading).not.toHaveClass('uppercase');
    expect(heading.className).toContain('text-[clamp(4.2rem,11vw,8.4rem)]');
  });

  it('is drawn straight away without IntersectionObserver', () => {
    const { container } = render(<SectionTitle id="t" title="stack" size="chapter" />);
    expect(screen.getByRole('heading', { level: 2, name: 'stack' })).toBeInTheDocument();
    expect(container.querySelector('[data-section-title]')).toHaveAttribute('data-drawn');
  });

  it('waits for the title to scroll into view', () => {
    let fire: IntersectionObserverCallback = () => {};
    vi.stubGlobal('IntersectionObserver', class {
      constructor(cb: IntersectionObserverCallback) { fire = cb; }
      observe() {}
      disconnect() {}
    });
    const { container } = render(<SectionTitle id="t" title="stack" size="chapter" />);
    const root = container.querySelector('[data-section-title]')!;
    expect(root).not.toHaveAttribute('data-drawn');
    act(() => fire([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(root).toHaveAttribute('data-drawn');
  });
});
