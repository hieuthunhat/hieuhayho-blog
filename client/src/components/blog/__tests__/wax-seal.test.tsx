import { render } from '@testing-library/react';
import WaxSeal from '@/components/blog/wax-seal';

describe('<WaxSeal />', () => {
  it('is a decorative sanguine disc stamped with an H', () => {
    const { container } = render(<WaxSeal className="size-10" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveClass('size-10');
    expect(svg?.querySelector('text')).toHaveTextContent(/^H$/);
    expect(svg?.innerHTML).toMatch(/#a8462a/i);
  });

  it('has an uneven edge, not a perfect circle', () => {
    const { container } = render(<WaxSeal />);
    expect(container.querySelector('circle')).toBeNull();
    const d = container.querySelector('path')?.getAttribute('d') ?? '';
    // A wobbling outline is many curve segments, not one arc.
    expect(d.match(/[QCS]/g)?.length ?? 0).toBeGreaterThan(8);
  });
});
