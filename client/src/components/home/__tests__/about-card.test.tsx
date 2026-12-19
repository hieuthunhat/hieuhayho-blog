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
