import { render, screen, within } from '@testing-library/react';
import Chapters, { type Chapter } from '@/components/home/chapters';

const chapters: Chapter[] = [
  { id: 'intro', label: 'intro', tone: 'paper', content: <p>hero here</p> },
  { id: 'chapter-work', label: 'work', title: 'work', lede: 'things shipped', tone: 'mist', content: <p>grid</p> },
  { id: 'chapter-contact', label: 'contact', title: 'say hello', tone: 'night', content: <p>cta</p> },
];

describe('<Chapters />', () => {
  it('uses the chapter number in the label', () => {
    render(<Chapters chapters={[
      { id: 'chapter-stack', number: '04', label: 'stack', title: 'stack', tone: 'sky', content: <p>tools</p> },
    ]} />);
    expect(screen.getByText('04 / stack')).toBeInTheDocument();
    expect(within(screen.getByRole('navigation', { name: 'sections' })).getByRole('link')).toHaveTextContent('04stack');
  });

  it('does not touch page tone before a chapter is active', () => {
    vi.stubGlobal('IntersectionObserver', class {
      observe() {}
      disconnect() {}
    });
    document.documentElement.dataset.pageTone = 'dark';
    try {
      const { unmount } = render(<Chapters chapters={chapters} />);
      expect(document.documentElement.dataset.pageTone).toBe('dark');
      unmount();
      expect(document.documentElement.dataset.pageTone).toBe('dark');
    } finally {
      vi.unstubAllGlobals();
      delete document.documentElement.dataset.pageTone;
    }
  });

  it('gives each titled chapter a readable heading (not split letters)', () => {
    render(<Chapters chapters={chapters} />);
    expect(screen.getByRole('heading', { level: 2, name: 'work' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'say hello' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'say hello' })).toHaveAttribute('id', 'chapter-contact');
  });

  it('lists every chapter in the section index with in-page links', () => {
    render(<Chapters chapters={chapters} />);
    const index = screen.getByRole('navigation', { name: 'sections' });
    const links = within(index).getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#intro', '#chapter-work', '#chapter-contact']);
    // No chapter is current until one scrolls into view (the home stages sit above them).
    for (const a of links) expect(a).not.toHaveAttribute('aria-current');
  });

  it('shows content immediately when IntersectionObserver is unavailable', () => {
    const { container } = render(<Chapters chapters={chapters} />);
    for (const s of container.querySelectorAll('section')) expect(s).toHaveAttribute('data-shown');
    expect(screen.getByText('grid')).toBeInTheDocument();
  });

  it('sets the dark page-tone flag for an active night chapter and clears it on unmount', () => {
    vi.stubGlobal('IntersectionObserver', class {
      constructor(private cb: IntersectionObserverCallback) {}
      observe(el: Element) {
        if (el.id === 'chapter-contact') {
          this.cb([{ isIntersecting: true, target: el } as IntersectionObserverEntry], this as never);
        }
      }
      disconnect() {}
    });
    try {
      const { unmount } = render(<Chapters chapters={chapters} />);
      expect(document.documentElement.dataset.pageTone).toBe('dark');
      unmount();
      expect(document.documentElement.dataset.pageTone).toBeUndefined();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
