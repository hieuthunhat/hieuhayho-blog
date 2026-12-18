import Greeting from '@/components/home/greeting';
import WorkReveal from '@/components/home/work-reveal';
import WorkGrid from '@/components/home/work-grid';
import ToolsCard from '@/components/home/tools-card';
import ContactCTA from '@/components/home/contact-cta';
import StayConnected from '@/components/home/stay-connected';
import Chapters, { type Chapter } from '@/components/home/chapters';
import SectionIndex, { type IndexItem } from '@/components/home/section-index';

const CHAPTERS: Chapter[] = [
  {
    id: 'chapter-work',
    label: 'work',
    number: '04',
    tone: 'vellum',
    art: 'work',
    content: <WorkGrid />,
  },
  {
    id: 'chapter-stack',
    label: 'stack',
    number: '05',
    title: 'stack',
    lede: 'What I actually ship with.',
    tone: 'ivory',
    art: 'stack',
    content: <ToolsCard />,
  },
  {
    id: 'chapter-contact',
    label: 'contact',
    number: '06',
    titleNode: <StayConnected id="chapter-contact-title" />,
    lede: 'Questions, ideas, or just want to talk shop — I read every message.',
    tone: 'parchment',
    art: 'contact',
    content: <ContactCTA />,
  },
];

// 01 is the greeting itself, which the index stays hidden for.
const INDEX: IndexItem[] = [
  { id: 'about', number: '02', label: 'about' },
  { id: 'work', number: '03', label: 'experience' },
  ...CHAPTERS.map(({ id, number, label }) => ({ id, number: number ?? '', label })),
];

export default function Home() {
  return (
    <>
      <SectionIndex items={INDEX} />
      <Greeting />
      <WorkReveal />
      <Chapters chapters={CHAPTERS} />
    </>
  );
}
