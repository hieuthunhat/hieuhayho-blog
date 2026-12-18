import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions';
import {
  Baseline,
  Ban,
  Bold,
  Highlighter,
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
import { HIGHLIGHTS, TEXT_COLORS, findSwatch, type Swatch } from '@/lib/text-colors';
import { Highlight, TextColor } from '@/components/admin/color-marks';

type Props = {
  /** Markdown source. Read once on mount; the editor owns the document afterwards. */
  value: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
  className?: string;
  /** Accessible name of the writing surface. */
  ariaLabel?: string;
  /** Extra classes for the writing surface (e.g. a smaller min-height). */
  contentClassName?: string;
  /** Extra classes for the toolbar (e.g. a different sticky offset). */
  toolbarClassName?: string;
};

export default function RichTextEditor({
  value,
  onChange,
  placeholder,
  className,
  ariaLabel = 'post content',
  contentClassName,
  toolbarClassName,
}: Props) {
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
      TextColor,
      Highlight,
      Placeholder.configure({ placeholder: placeholder ?? 'Start writing…' }),
      Markdown,
    ],
    content: value,
    contentType: 'markdown',
    editorProps: {
      attributes: {
        class: cn(PROSE_CLASSES, 'min-h-[440px] px-8 py-7 focus:outline-none', contentClassName),
        'aria-label': ariaLabel,
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getMarkdown()),
  });

  return (
    <div className={cn('rich-text-editor', className)}>
      <Toolbar editor={editor} className={toolbarClassName} />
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

function Toolbar({ editor, className }: { editor: Editor | null; className?: string }) {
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
            textColor: (e.getAttributes('textColor').color as string | undefined) ?? null,
            highlight: (e.getAttributes('highlight').color as string | undefined) ?? null,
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
      className={cn(
        'sticky top-[calc(4rem+3.25rem)] z-[25] flex flex-wrap items-center gap-1 border-b border-slate-200 bg-white px-3 py-1.5',
        className
      )}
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

type InlineState = {
  bold: boolean;
  italic: boolean;
  strike: boolean;
  code: boolean;
  link: boolean;
  textColor: string | null;
  highlight: string | null;
};

/** Bold / italic / strike / code / link / color — shared by the toolbar and the selection menu. */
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
      <PaletteTool editor={editor} mark="textColor" active={state.textColor} />
      <PaletteTool editor={editor} mark="highlight" active={state.highlight} />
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
      textColor: (e.getAttributes('textColor').color as string | undefined) ?? null,
      highlight: (e.getAttributes('highlight').color as string | undefined) ?? null,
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

const PALETTE_TOOLS = {
  textColor: { label: 'Text color', title: 'Text', list: TEXT_COLORS, shortcut: undefined },
  highlight: { label: 'Highlight', title: 'Highlight', list: HIGHLIGHTS, shortcut: `${MOD}⇧H` },
} as const;

/** Text color or highlight picker over the fixed palette. */
function PaletteTool({ editor, mark, active }: { editor: Editor; mark: 'textColor' | 'highlight'; active: string | null }) {
  const { label, title, list, shortcut } = PALETTE_TOOLS[mark];
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const current = findSwatch(list, active);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        editor.commands.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, editor]);

  const apply = (color: string | null) => {
    const chain = editor.chain().focus();
    (color ? chain.setMark(mark, { color }) : chain.unsetMark(mark)).run();
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        title={shortcut ? `${label} (${shortcut})` : label}
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex size-8 flex-col items-center justify-center gap-0.5 rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-blue-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 [&_svg]:size-4',
          (open || active) && 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200'
        )}
      >
        {mark === 'textColor' ? <Baseline /> : <Highlighter />}
        <span aria-hidden className={cn('h-0.5 w-3.5 rounded-full', current?.swatch ?? 'bg-slate-300')} />
      </button>
      {open && (
        <div
          role="group"
          aria-label={label}
          className="absolute left-0 top-full z-30 mt-1.5 w-max rounded-lg bg-white p-2.5 shadow-lg ring-1 ring-slate-200"
        >
          <SwatchRow title={title} kind={mark === 'textColor' ? 'text' : 'highlight'} list={list} active={active} onPick={apply} />
        </div>
      )}
    </div>
  );
}

function SwatchRow({
  title,
  kind,
  list,
  active,
  onPick,
}: {
  title: 'Text' | 'Highlight';
  kind: 'text' | 'highlight';
  list: Swatch[];
  active: string | null;
  onPick: (color: string | null) => void;
}) {
  const cell =
    'inline-flex size-7 items-center justify-center rounded-md ring-1 ring-inset ring-slate-200 transition-shadow hover:ring-2 hover:ring-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-slate-500">{title}</p>
      <div className="flex gap-1">
        <button
          type="button"
          title={kind === 'text' ? 'Default color' : 'No highlight'}
          aria-label={`${title}: ${kind === 'text' ? 'Default' : 'None'}`}
          aria-pressed={!active}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onPick(null)}
          className={cn(cell, 'text-slate-400 [&_svg]:size-3.5', !active && 'ring-2 ring-blue-600')}
        >
          <Ban />
        </button>
        {list.map((s) => (
          <button
            key={s.name}
            type="button"
            title={s.label}
            aria-label={`${title}: ${s.label}`}
            aria-pressed={active === s.name}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(s.name)}
            className={cn(cell, active === s.name && 'ring-2 ring-blue-600')}
          >
            {kind === 'text' ? (
              <span aria-hidden className={cn('text-sm font-semibold', s.className)}>A</span>
            ) : (
              <span aria-hidden className={cn('size-4 rounded-sm', s.swatch)} />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function Group({ children, last }: { children: ReactNode; last?: boolean }) {
  return (
    <div className={cn('flex items-center gap-0.5', !last && 'mr-1 border-r border-slate-200 pr-1.5')}>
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
        'inline-flex size-8 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-blue-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:pointer-events-none disabled:opacity-35 [&_svg]:size-4',
        active && 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200'
      )}
    >
      {children}
    </button>
  );
}
