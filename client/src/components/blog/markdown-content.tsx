import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';
import { rehypeColorTags } from '@/lib/text-colors';

/**
 * Typography shared by the public article body, the admin preview and the
 * rich-text editor surface, so what you write is what readers see.
 */
export const PROSE_CLASSES =
  'prose prose-blue max-w-none text-blue-950 prose-headings:font-medium prose-headings:text-blue-950 prose-a:text-blue-700 prose-strong:text-blue-950 prose-code:text-blue-950 prose-code:before:content-none prose-code:after:content-none prose-pre:bg-blue-950 prose-img:rounded-lg prose-th:text-blue-950 prose-blockquote:border-blue-200 prose-blockquote:text-blue-900/80';

export function MarkdownContent({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn(PROSE_CLASSES, className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeColorTags]}>{content}</ReactMarkdown>
    </div>
  );
}
