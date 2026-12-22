import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import NearImage from '../near-image';

afterEach(() => vi.unstubAllGlobals());

function stubObserver() {
  const seen: { fire: IntersectionObserverCallback; options?: IntersectionObserverInit } = { fire: () => {} };
  vi.stubGlobal('IntersectionObserver', class {
    constructor(cb: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      seen.fire = cb;
      seen.options = options;
    }
    observe() {}
    disconnect() {}
  });
  return seen;
}

describe('<NearImage />', () => {
  it('asks for its picture only once it is within a screen of the viewport', () => {
    const io = stubObserver();
    render(<NearImage src="/p.jpg" alt="a print" className="w-full" />);
    const img = screen.getByRole('img', { name: 'a print' });
    expect(img).not.toHaveAttribute('src');
    expect(img).toHaveClass('w-full');
    expect(io.options?.rootMargin).toBe('100% 0px');
    act(() => io.fire([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(img).toHaveAttribute('src', '/p.jpg');
    expect(img).toHaveAttribute('loading', 'lazy');
  });

  it('loads at once where there is no IntersectionObserver', () => {
    render(<NearImage src="/p.jpg" alt="a print" />);
    expect(screen.getByRole('img', { name: 'a print' })).toHaveAttribute('src', '/p.jpg');
  });
});
