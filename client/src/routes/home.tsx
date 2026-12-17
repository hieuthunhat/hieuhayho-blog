import Greeting from '@/components/home/greeting';
import WorkReveal from '@/components/home/work-reveal';
import WorkGrid from '@/components/home/work-grid';
import ToolsCard from '@/components/home/tools-card';
import ContactCTA from '@/components/home/contact-cta';
import Chapters, { type Chapter } from '@/components/home/chapters';

const CHAPTERS: Chapter[] = [
  {
    id: 'chapter-work',
    label: 'work',
    tone: 'paper',
    content: <WorkGrid />,
  },
  {
    id: 'chapter-stack',
    label: 'stack',
    number: '04',
    title: 'stack',
    lede: 'What I actually ship with — counted from the projects above.',
    tone: 'sky',
    content: <ToolsCard />,
  },
  {
    id: 'chapter-contact',
    label: 'contact',
    number: '05',
    title: 'say hello',
    lede: 'Questions, ideas, or just want to talk shop — I read every message.',
    tone: 'night',
    content: <ContactCTA />,
  },
];

export default function Home() {
  return (
    <>
      <Greeting />
      <WorkReveal />
      <Chapters chapters={CHAPTERS} />
    </>
  );
}
