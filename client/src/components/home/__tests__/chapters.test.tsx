import { act, render, screen } from '@testing-library/react';
import Chapters, { type Chapter } from '@/components/home/chapters';

const chapters: Chapter[] = [
  { id: 'intro', label: 'intro', tone: 'paper', content: <p>hero here</p> },
  { id: 'chapter-work', label: 'work', title: 'work', lede: 'things shipped', tone: 'vellum', content: <p>grid</p> },
  { id: 'chapter-contact', label: 'contact', title: 'say hello', tone: 'parchment', content: <p>cta</p> },
];

describe('<Chapters />', () => {
  it('uses the chapter number in the label', () => {
    render(<Chapters chapters={[
      { id: 'chapter-stack', number: '04', label: 'stack', title: 'stack', tone: 'ivory', content: <p>tools</p> },
    ]} />);
    expect(screen.getByText('04 / stack')).toBeInTheDocument();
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
    expect(screen.getByRole('heading', { level: 2, name: 'work' }).closest('[data-section-title]')).not.toBeNull();
  });

  it('leaves the section index to the home page', () => {
    render(<Chapters chapters={chapters} />);
    expect(screen.queryByRole('navigation', { name: 'sections' })).toBeNull();
  });

  it('shows content immediately when IntersectionObserver is unavailable', () => {
    const { container } = render(<Chapters chapters={chapters} />);
    for (const s of container.querySelectorAll('section')) expect(s).toHaveAttribute('data-shown');
    expect(screen.getByText('grid')).toBeInTheDocument();
  });

  it('no chapter sets the dark page tone, the contact chapter included', () => {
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
      render(<Chapters chapters={chapters} />);
      expect(document.documentElement.dataset.pageTone).toBeUndefined();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('puts notebook art behind a chapter and a custom title node in place of the display title', () => {
    render(<Chapters chapters={[
      { id: 'chapter-contact', label: 'contact', number: '06', title: 'Stay Connected', titleNode: <h2 id="chapter-contact-title">custom</h2>, art: 'stack', tone: 'parchment', content: <p>cta</p> },
    ]} />);
    expect(screen.getByRole('region', { name: 'custom' })).toBeInTheDocument();
    expect(document.querySelector('[data-notebook-stage="stack"]')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('06 / contact')).toBeInTheDocument();
  });

  it('tints the one paper with four ages of it, no dot grid', () => {
    let fire: IntersectionObserverCallback = () => {};
    vi.stubGlobal('IntersectionObserver', class {
      constructor(cb: IntersectionObserverCallback) { fire = cb; }
      observe() {}
      disconnect() {}
    });
    try {
      const all: Chapter[] = (['paper', 'vellum', 'ivory', 'parchment'] as const).map((tone) => (
        { id: `c-${tone}`, label: tone, tone, content: <p>{tone}</p> }
      ));
      const { container } = render(<Chapters chapters={all} />);
      const backdrop = container.querySelector<HTMLElement>('div[aria-hidden]')!;
      const seen: string[] = [];
      for (const c of all) {
        act(() => fire([{ isIntersecting: true, target: document.getElementById(c.id)! } as unknown as IntersectionObserverEntry], {} as IntersectionObserver));
        seen.push(backdrop.style.backgroundColor);
        expect(backdrop.style.backgroundImage).not.toMatch(/circle/);
        expect(backdrop.style.backgroundImage).toContain('--paper-image');
        expect(backdrop.style.backgroundBlendMode).toBe('multiply');
      }
      expect(seen).toEqual(['rgb(255, 255, 255)', 'rgb(251, 245, 234)', 'rgb(246, 236, 218)', 'rgb(238, 220, 188)']);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
