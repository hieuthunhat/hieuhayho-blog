import Hero from '@/components/home/hero';
import Stats from '@/components/home/stats';
import WorkGrid from '@/components/home/work-grid';
import ToolsCard from '@/components/home/tools-card';
import ContactCTA from '@/components/home/contact-cta';
import Chapters, { type Chapter } from '@/components/home/chapters';

const CHAPTERS: Chapter[] = [
  {
    id: 'intro',
    label: 'intro',
    tone: 'paper',
    content: (
      <>
        <Hero />
        <Stats />
      </>
    ),
  },
  {
    id: 'chapter-work',
    label: 'work',
    title: 'work',
    lede: 'Products shipped with small teams — from first sketch to production.',
    tone: 'mist',
    content: <WorkGrid />,
  },
  {
    id: 'chapter-stack',
    label: 'stack',
    title: 'stack',
    lede: 'A short list of tools, kept short on purpose.',
    tone: 'sky',
    content: <ToolsCard />,
  },
  {
    id: 'chapter-contact',
    label: 'contact',
    title: 'say hello',
    lede: 'Open for freelance and contract work.',
    tone: 'night',
    content: <ContactCTA />,
  },
];

export default function Home() {
  return <Chapters chapters={CHAPTERS} />;
}
