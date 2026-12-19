import Greeting from '@/components/home/greeting';
import WorkReveal from '@/components/home/work-reveal';
import WorkGrid from '@/components/home/work-grid';
import ToolsCard from '@/components/home/tools-card';
import Chapters, { type Chapter } from '@/components/home/chapters';
import SectionIndex, { type IndexItem } from '@/components/home/section-index';
import { getSound } from '@/lib/sound';

const CHAPTERS: Chapter[] = [
  {
    id: 'chapter-work',
    label: 'Work',
    number: '04',
    // Its drawing is part of the grid's first heading (work-grid.tsx), where the cards cannot cover it.
    content: <WorkGrid />,
  },
  {
    id: 'chapter-stack',
    label: 'Stack',
    number: '05',
    title: 'Stack',
    lede: 'What I actually ship with.',
    art: 'stack',
    content: <ToolsCard />,
  },
];

// 01 is the greeting itself, which the index stays hidden for; 06 is the site footer's contact sheet.
const INDEX: IndexItem[] = [
  { id: 'about', number: '02', label: 'About' },
  { id: 'work', number: '03', label: 'Experience' },
  ...CHAPTERS.map(({ id, number, label }) => ({ id, number: number ?? '', label })),
  { id: 'site-contact', number: '06', label: 'Contact' },
];

// The sound module throttles shifts and stays silent until the visitor's first gesture.
const shift = () => getSound().play('shift');

export default function Home() {
  return (
    <>
      <SectionIndex items={INDEX} onActiveChange={shift} />
      <Greeting />
      <WorkReveal />
      <Chapters chapters={CHAPTERS} />
    </>
  );
}
