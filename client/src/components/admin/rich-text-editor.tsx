import { useRef, useState, type ReactNode } from 'react';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions';
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Loader2,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  SquareCode,
  Strikethrough,
  Table2,
  Undo2,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { PROSE_CLASSES } from '@/components/blog/markdown-content';

type Props = {
  /** Markdown source. Read once on mount; the editor owns the document afterwards. */
  value: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
  className?: string;
};

export default function RichTextEditor({ value, onChange, placeholder, className }: Props) {
  const editor = useEditor({
    extensions: [
      // Underline has no markdown syntax, so it would be lost on save.
      StarterKit.configure({
        underline: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: 'https' },
      }),
      Image,
      TableKit.configure({ table: { resizable: false } }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder: placeholder ?? 'Start writing…' }),
      Markdown,
    ],
    content: value,
    contentType: 'markdown',
    editorProps: {
      attributes: {
        class: cn(PROSE_CLASSES, 'min-h-[440px] px-8 py-7 focus:outline-none'),
        'aria-label': 'post content',
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getMarkdown()),
  });

  return (
    <div className={cn('rich-text-editor', className)}>
      <Toolbar editor={editor} />
      {editor && <SelectionMenu editor={editor} />}
      <EditorContent editor={editor} />
    </div>
  );
}

const MOD = typeof navigator !== 'undefined' && /Mac|iP(hone|ad)/.test(navigator.platform) ? '⌘' : 'Ctrl+';

/** Prompt for a URL and set, change or remove the link on the selection. */
function editLink(editor: Editor) {
  const prev = editor.getAttributes('link').href as string | undefined;
  const url = window.prompt('Link URL (leave empty to remove)', prev ?? 'https://');
  if (url === null) return;
  const chain = editor.chain().focus().extendMarkRange('link');
  if (url.trim() === '') chain.unsetLink().run();
  else chain.setLink({ href: url.trim() }).run();
}

function Toolbar({ editor }: { editor: Editor | null }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            paragraph: e.isActive('paragraph'),
            bold: e.isActive('bold'),
            italic: e.isActive('italic'),
            strike: e.isActive('strike'),
            code: e.isActive('code'),
            h2: e.isActive('heading', { level: 2 }),
            h3: e.isActive('heading', { level: 3 }),
            bulletList: e.isActive('bulletList'),
            orderedList: e.isActive('orderedList'),
            taskList: e.isActive('taskList'),
            blockquote: e.isActive('blockquote'),
            codeBlock: e.isActive('codeBlock'),
            link: e.isActive('link'),
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
          }
        : null,
  });

  if (!editor || !state) return <div className="h-12 border-b bg-muted/40" />;
  const chain = () => editor.chain().focus();

  const onPickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await api.admin.uploads.create(file);
      chain().setImage({ src: url, alt: file.name.replace(/\.[^.]+$/, '') }).run();
    } catch (err) {
      toast.error((err as { message?: string }).message ?? 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      role="toolbar"
      aria-label="formatting"
      className="sticky top-16 z-10 flex flex-wrap items-center gap-1 border-y bg-blue-50/80 px-3 py-1.5 backdrop-blur supports-[backdrop-filter]:bg-blue-50/70"
    >
      <Group>
        <Tool label="Undo" shortcut={`${MOD}Z`} onClick={() => chain().undo().run()} disabled={!state.canUndo}>
          <Undo2 />
        </Tool>
        <Tool label="Redo" shortcut={`${MOD}⇧Z`} onClick={() => chain().redo().run()} disabled={!state.canRedo}>
          <Redo2 />
        </Tool>
      </Group>
      <Group>
        <Tool label="Paragraph" active={state.paragraph} onClick={() => chain().setParagraph().run()}>
          <Pilcrow />
        </Tool>
        <Tool label="Heading 2" shortcut="##" active={state.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()}>
          <Heading2 />
        </Tool>
        <Tool label="Heading 3" shortcut="###" active={state.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()}>
          <Heading3 />
        </Tool>
      </Group>
      <Group>
        <InlineTools editor={editor} state={state} />
      </Group>
      <Group>
        <Tool label="Bullet list" shortcut="-" active={state.bulletList} onClick={() => chain().toggleBulletList().run()}>
          <List />
        </Tool>
        <Tool label="Numbered list" shortcut="1." active={state.orderedList} onClick={() => chain().toggleOrderedList().run()}>
          <ListOrdered />
        </Tool>
        <Tool label="Task list" shortcut="[ ]" active={state.taskList} onClick={() => chain().toggleTaskList().run()}>
          <ListChecks />
        </Tool>
      </Group>
      <Group last>
        <Tool label="Quote" shortcut=">" active={state.blockquote} onClick={() => chain().toggleBlockquote().run()}>
          <Quote />
        </Tool>
        <Tool label="Code block" shortcut="```" active={state.codeBlock} onClick={() => chain().toggleCodeBlock().run()}>
          <SquareCode />
        </Tool>
        <Tool
          label="Table"
          onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
        >
          <Table2 />
        </Tool>
        <Tool label="Divider" shortcut="---" onClick={() => chain().setHorizontalRule().run()}>
          <Minus />
        </Tool>
        <Tool label="Insert image" onClick={() => fileRef.current?.click()} disabled={uploading}>
          {uploading ? <Loader2 className="animate-spin" /> : <ImagePlus />}
        </Tool>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          tabIndex={-1}
          aria-hidden
          onChange={onPickImage}
        />
      </Group>
    </div>
  );
}

type InlineState = { bold: boolean; italic: boolean; strike: boolean; code: boolean; link: boolean };

/** Bold / italic / strike / code / link — shared by the toolbar and the selection menu. */
function InlineTools({ editor, state }: { editor: Editor; state: InlineState }) {
  const chain = () => editor.chain().focus();
  return (
    <>
      <Tool label="Bold" shortcut={`${MOD}B`} active={state.bold} onClick={() => chain().toggleBold().run()}>
        <Bold />
      </Tool>
      <Tool label="Italic" shortcut={`${MOD}I`} active={state.italic} onClick={() => chain().toggleItalic().run()}>
        <Italic />
      </Tool>
      <Tool label="Strikethrough" shortcut={`${MOD}⇧S`} active={state.strike} onClick={() => chain().toggleStrike().run()}>
        <Strikethrough />
      </Tool>
      <Tool label="Inline code" shortcut={`${MOD}E`} active={state.code} onClick={() => chain().toggleCode().run()}>
        <Code />
      </Tool>
      <Tool label="Link" active={state.link} onClick={() => editLink(editor)}>
        <Link2 />
      </Tool>
    </>
  );
}

/** Floating inline-format menu over a text selection (not inside code blocks). */
function SelectionMenu({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      strike: e.isActive('strike'),
      code: e.isActive('code'),
      link: e.isActive('link'),
    }),
  });
  return (
    <BubbleMenu
      editor={editor}
      shouldShow={({ editor: e, state: s }) =>
        !s.selection.empty && e.isEditable && !e.isActive('codeBlock') && !e.isActive('image')
      }
      options={{ placement: 'top', offset: 8 }}
      className="z-20 flex items-center gap-0.5 rounded-lg bg-card p-1 shadow-lg ring-1 ring-foreground/10"
    >
      <InlineTools editor={editor} state={state} />
    </BubbleMenu>
  );
}

function Group({ children, last }: { children: ReactNode; last?: boolean }) {
  return (
    <div className={cn('flex items-center gap-0.5', !last && 'mr-1 border-r border-blue-200/70 pr-1.5')}>
      {children}
    </div>
  );
}

function Tool({
  label,
  shortcut,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  /** Keyboard or markdown shortcut, shown in the tooltip. */
  shortcut?: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={shortcut ? `${label} (${shortcut})` : label}
      aria-label={label}
      aria-pressed={active ?? undefined}
      disabled={disabled}
      // keep the editor selection when clicking a tool
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'inline-flex size-8 items-center justify-center rounded-md text-blue-900/60 transition-colors hover:bg-white hover:text-blue-950 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35 [&_svg]:size-4',
        active && 'bg-white text-primary shadow-sm ring-1 ring-blue-200 hover:text-primary'
      )}
    >
      {children}
    </button>
  );
}
