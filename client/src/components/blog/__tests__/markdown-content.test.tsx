import { render } from '@testing-library/react';
import { MarkdownContent } from '@/components/blog/markdown-content';

function html(md: string) {
  return render(<MarkdownContent content={md} />).container;
}

describe('<MarkdownContent /> color tags', () => {
  it('renders palette text colors and highlights', () => {
    const el = html('a <span data-color="red">warm</span> and <mark data-color="yellow">lit</mark> word');
    const span = el.querySelector('span[data-color="red"]');
    expect(span).toHaveTextContent('warm');
    expect(span?.className).toMatch(/text-red-600/);
    const mark = el.querySelector('mark[data-color="yellow"]');
    expect(mark).toHaveTextContent('lit');
    expect(mark?.className).toMatch(/bg-yellow-200/);
    expect(el).toHaveTextContent('a warm and lit word');
  });

  it('keeps markdown formatting inside and around a color', () => {
    const el = html('<mark data-color="blue"><span data-color="green">**both**</span></mark> after');
    const strong = el.querySelector('mark[data-color="blue"] span[data-color="green"] strong');
    expect(strong).toHaveTextContent('both');
  });

  it('renders the bare <strong>/<em> tags the editor writes when marks cross', () => {
    const el = html('x <strong>b</strong> <em>i</em>');
    expect(el.querySelector('strong')).toHaveTextContent('b');
    expect(el.querySelector('em')).toHaveTextContent('i');
  });

  it('drops any other HTML but keeps its text', () => {
    const el = html(
      'p <span data-color="hotpink">x</span> <span onclick="alert(1)">y</span> <img src=x onerror="alert(1)"> <script>alert(1)</script>z'
    );
    expect(el.querySelector('[onclick]')).toBeNull();
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('script')).toBeNull();
    expect(el.querySelector('[data-color]')).toBeNull();
    expect(el).toHaveTextContent('x');
    expect(el).toHaveTextContent('y');
  });
});
