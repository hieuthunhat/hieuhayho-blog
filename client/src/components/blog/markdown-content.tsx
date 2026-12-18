import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';
import { rehypeColorTags } from '@/lib/text-colors';
import { PROSE_IMG_DECKLE } from '@/components/blog/deckle';

/**
 * Typography shared by the public article body, the admin preview and the
 * rich-text editor surface, so what you write is what readers see: Kalam body,
 * Tangerine headings, sanguine links, deckle-edged pictures, and code that stays
 * monospace on dark ink.
 */
export const PROSE_CLASSES = [
  'prose prose-lg max-w-none font-sans text-ink',
  '[--tw-prose-body:var(--color-ink)] [--tw-prose-headings:var(--color-ink)] [--tw-prose-bold:var(--color-ink)]',
  '[--tw-prose-links:var(--color-sanguine)] [--tw-prose-code:var(--color-ink)] [--tw-prose-captions:rgb(58_36_16/0.6)]',
  '[--tw-prose-quotes:rgb(58_36_16/0.8)] [--tw-prose-quote-borders:rgb(168_70_42/0.5)]',
  '[--tw-prose-counters:rgb(63_34_12/0.6)] [--tw-prose-bullets:rgb(63_34_12/0.45)] [--tw-prose-hr:rgb(63_34_12/0.25)]',
  '[--tw-prose-th-borders:rgb(63_34_12/0.35)] [--tw-prose-td-borders:rgb(63_34_12/0.18)]',
  '[--tw-prose-pre-bg:#2a1a0c] [--tw-prose-pre-code:var(--color-paper)]',
  'prose-p:leading-[1.6] prose-li:leading-[1.6]',
  'prose-headings:font-display prose-headings:font-bold prose-headings:leading-[0.95]',
  'prose-h1:text-[3.2em] prose-h2:text-[2.6em] prose-h3:text-[2.1em] prose-h4:text-[1.7em]',
  'prose-a:decoration-sanguine/50 prose-a:decoration-2 prose-a:underline-offset-4 hover:prose-a:decoration-sanguine',
  'prose-code:font-mono prose-pre:font-mono prose-code:before:content-none prose-code:after:content-none prose-pre:rounded',
  `prose-img:rounded-none ${PROSE_IMG_DECKLE}`,
].join(' ');

export function MarkdownContent({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn(PROSE_CLASSES, className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeColorTags]}>{content}</ReactMarkdown>
    </div>
  );
}
