import { render, screen } from '@testing-library/react';
import Chapters, { type Chapter } from '@/components/home/chapters';

const chapters: Chapter[] = [
  { id: 'intro', label: 'intro', content: <p>hero here</p> },
  { id: 'chapter-work', label: 'work', title: 'work', lede: 'things shipped', content: <p>grid</p> },
  { id: 'chapter-contact', label: 'contact', title: 'say hello', content: <p>cta</p> },
];

describe('<Chapters />', () => {
  it('uses the chapter number in the label', () => {
    render(<Chapters chapters={[
      { id: 'chapter-stack', number: '04', label: 'stack', title: 'stack', content: <p>tools</p> },
    ]} />);
    expect(screen.getByText('04 / stack')).toBeInTheDocument();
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

  it('puts notebook art behind a chapter and a custom title node in place of the display title', () => {
    render(<Chapters chapters={[
      { id: 'chapter-contact', label: 'contact', number: '06', title: 'Stay Connected', titleNode: <h2 id="chapter-contact-title">custom</h2>, art: 'stack', content: <p>cta</p> },
    ]} />);
    expect(screen.getByRole('region', { name: 'custom' })).toBeInTheDocument();
    expect(document.querySelector('[data-notebook-stage="stack"]')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('06 / contact')).toBeInTheDocument();
  });

  it('lays no paper or tint of its own: every chapter shows the page\'s one paper', () => {
    const { container } = render(<Chapters chapters={chapters} />);
    expect(container.querySelector('.fixed')).toBeNull();
    for (const s of container.querySelectorAll('section')) expect(s.style.backgroundColor).toBe('');
  });
});
