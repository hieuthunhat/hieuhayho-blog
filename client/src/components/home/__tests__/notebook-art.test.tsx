import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import NotebookArt from '../notebook-art';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('<NotebookArt />', () => {
  it('is a decorative svg, drawn straight away without IntersectionObserver', () => {
    const { container } = render(<NotebookArt stage="stack" />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('data-notebook-stage', 'stack');
    expect(svg).toHaveAttribute('data-drawn');
    expect(svg.querySelector('.ln')).not.toBeNull();
  });

  it('draws in once it scrolls into view', () => {
    let fire: IntersectionObserverCallback = () => {};
    vi.stubGlobal('IntersectionObserver', class {
      constructor(cb: IntersectionObserverCallback) { fire = cb; }
      observe() {}
      disconnect() {}
    });
    const { container } = render(<NotebookArt stage="work" />);
    const svg = container.querySelector('svg')!;
    expect(svg).not.toHaveAttribute('data-drawn');
    act(() => fire([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(svg).toHaveAttribute('data-drawn');
  });

  it('lets its owner decide when to draw', () => {
    const { container, rerender } = render(<NotebookArt stage="exp" drawn={false} />);
    const svg = container.querySelector('svg')!;
    expect(svg).not.toHaveAttribute('data-drawn');
    rerender(<NotebookArt stage="exp" drawn />);
    expect(svg).toHaveAttribute('data-drawn');
  });

  it('can show only part of its drawing', () => {
    const { container } = render(<NotebookArt stage="work" crop={{ x: 740, y: 40, w: 460, h: 560 }} />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('viewBox')).toBe('740 40 460 560');
    expect(svg.style.aspectRatio).toBe('460 / 560');
  });
});
