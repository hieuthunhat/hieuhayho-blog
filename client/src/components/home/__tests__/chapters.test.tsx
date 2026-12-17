import { render, screen, within } from '@testing-library/react';
import Chapters, { type Chapter } from '@/components/home/chapters';

const chapters: Chapter[] = [
  { id: 'intro', label: 'intro', tone: 'paper', content: <p>hero here</p> },
  { id: 'chapter-work', label: 'work', title: 'work', lede: 'things shipped', tone: 'mist', content: <p>grid</p> },
  { id: 'chapter-contact', label: 'contact', title: 'say hello', tone: 'night', content: <p>cta</p> },
];

describe('<Chapters />', () => {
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
    expect(links[0]).toHaveAttribute('aria-current', 'true');
  });

  it('shows content immediately when IntersectionObserver is unavailable', () => {
    const { container } = render(<Chapters chapters={chapters} />);
    for (const s of container.querySelectorAll('section')) expect(s).toHaveAttribute('data-shown');
    expect(screen.getByText('grid')).toBeInTheDocument();
  });

  it('clears the dark page-tone flag on unmount', () => {
    document.documentElement.dataset.pageTone = 'dark';
    const { unmount } = render(<Chapters chapters={chapters} />);
    unmount();
    expect(document.documentElement.dataset.pageTone).toBeUndefined();
  });
});
