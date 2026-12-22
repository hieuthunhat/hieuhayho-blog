import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { defaultIntro } from '@/content/default-intro';
import AboutCard from '../about-card';

const props = { intro: defaultIntro, active: 0, onSelect: vi.fn(), railProgress: 0.5, revealProgress: 0 };
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('AboutCard', () => {
  it('marks only the active photo as carry source', () => {
    const { container, rerender } = render(<AboutCard {...props} active={2} />);
    expect(container.querySelectorAll('[data-carry-source]')).toHaveLength(1);
    expect(container.querySelector('[data-carry-source]')).toHaveAttribute('data-carry-src', defaultIntro.slides[2].image);
    rerender(<AboutCard {...props} active={0} />);
    expect(container.querySelectorAll('[data-carry-source]')).toHaveLength(1);
    expect(container.querySelector('[data-carry-source]')).toHaveAttribute('data-carry-src', defaultIntro.slides[0].image);
  });
  it('no carry source when the slide has no image', () => {
    const intro = { ...defaultIntro, slides: [{ ...defaultIntro.slides[0], image: null }] };
    const { container } = render(<AboutCard {...props} intro={intro} />);
    expect(container.querySelector('[data-carry-source]')).toBeNull();
    expect(container.querySelector('[data-carry-src]')).toBeNull();
  });
  it('tab click and arrow keys call onSelect', () => {
    const onSelect = vi.fn();
    render(<AboutCard {...props} onSelect={onSelect} />);
    fireEvent.click(screen.getAllByRole('tab')[1]);
    expect(onSelect).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(screen.getAllByRole('tab')[0], { key: 'ArrowRight' });
    expect(onSelect).toHaveBeenLastCalledWith(1);
  });
  it('on phones the text is never cut: the panel is as tall as the longest slide, and scrolls when the screen is short', () => {
    const { rerender } = render(<AboutCard {...props} active={0} />);
    const panel = screen.getByRole('tabpanel');
    expect(panel.className).not.toMatch(/max-md:h-\[|max-md:overflow-hidden/);
    expect(panel.className).toMatch(/max-md:overflow-y-auto/);
    // Every slide's text sits in the panel unseen, so its height is the longest one's and does not jump between slides.
    const sizers = panel.querySelectorAll('[data-body-sizer]');
    expect(sizers).toHaveLength(defaultIntro.slides.length);
    sizers.forEach(sizer => { expect(sizer).toHaveAttribute('aria-hidden', 'true'); expect(sizer.className).toMatch(/invisible/); });
    rerender(<AboutCard {...props} active={2} />);
    expect(screen.getByRole('tabpanel').querySelectorAll('[data-body-sizer]')).toHaveLength(defaultIntro.slides.length);
  });
  it('fades the foot of the panel only while there is more text below', () => {
    render(<AboutCard {...props} />);
    const panel = screen.getByRole('tabpanel');
    const box = (scrollTop: number) => {
      Object.defineProperty(panel, 'scrollHeight', { configurable: true, value: 210 });
      Object.defineProperty(panel, 'clientHeight', { configurable: true, value: 120 });
      panel.scrollTop = scrollTop;
      fireEvent.scroll(panel);
    };
    expect(panel).not.toHaveAttribute('data-more');
    box(0);
    expect(panel).toHaveAttribute('data-more');
    box(90);
    expect(panel).not.toHaveAttribute('data-more');
  });
  it('counter reads 02 / 03', () => {
    render(<AboutCard {...props} active={1} />);
    expect(screen.getByText('02 / 03')).toBeInTheDocument();
  });
  it('reduced motion renders the final state', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    render(<AboutCard {...props} />);
    defaultIntro.stats.forEach(stat => expect(screen.getByText(stat.value)).toBeInTheDocument());
    expect(screen.getByText('Fig. 01 — About me')).toBeInTheDocument();
    expect(raf).not.toHaveBeenCalled();
  });
  it('renders a bold first sentence and controlled rail', () => {
    const { container } = render(<AboutCard {...props} />);
    expect(screen.getByText('I’m Nguyen Trong Hieu, a software engineer in Ha Noi.').tagName).toBe('STRONG');
    expect(container.querySelector('[data-rail-fill]')).toHaveStyle({ width: '50%' });
    expect(screen.getByRole('button', { name: 'previous slide' })).toBeDisabled();
  });
  it('renders - lines as a bullet list after a bold lead', () => {
    const intro = { ...defaultIntro, slides: [{ label: 'study', body: 'Lead here.\n\n- one\n- two', image: null }] };
    render(<AboutCard {...props} intro={intro} />);
    expect(screen.getByText('Lead here.').tagName).toBe('STRONG');
    expect(screen.getAllByRole('listitem').map(item => item.textContent)).toEqual(expect.arrayContaining(['one', 'two']));
    expect(screen.getByText('one').closest('ul')).toHaveClass('list-disc');
  });
  it('is a sheet of paper sealed to the page with wax, its stats in script numerals', () => {
    const { container } = render(<AboutCard {...props} />);
    const card = container.querySelector('[data-about-card]')!;
    expect(card.querySelector('[data-testid="wax-seal"]')).toHaveAttribute('aria-hidden', 'true');
    for (const stat of defaultIntro.stats) {
      expect(screen.getAllByLabelText(stat.value)[0]).toHaveClass('font-display');
    }
  });
});

it('the slide arrows are 44px tap targets that take no more room in the header', () => {
  render(<AboutCard {...props} />);
  for (const name of ['previous slide', 'next slide']) {
    const arrow = screen.getByRole('button', { name });
    expect(arrow).toHaveClass('min-h-11', 'min-w-11', '-my-2');
  }
});

it('the tab underline slides by transform, not by left and width', () => {
  const { container } = render(<AboutCard {...props} />);
  const pill = container.querySelector<HTMLElement>('[role="tablist"] > span[aria-hidden]')!;
  expect(pill.style.left).toBe('');
  expect(pill.style.width).toBe('');
  expect(pill.style.transform).toMatch(/translateX\(.+\) scaleX\(.+\)/);
  expect(pill.className).toMatch(/transition-transform/);
});

