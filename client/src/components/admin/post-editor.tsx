import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import slugify from 'slugify';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import ImageUploader from '@/components/admin/image-uploader';
import RichTextEditor from '@/components/admin/rich-text-editor';
import PostArticle, { readingMinutes } from '@/components/blog/post-article';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { Post, PostInput, PostStatus } from '@/lib/types';

const toSlug = (s: string) => slugify(s, { lower: true, strict: true, trim: true });
const parseTags = (raw: string) => raw.split(',').map((t) => t.trim()).filter(Boolean);
const wordCount = (md: string) => md.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

export type Props = { mode: 'new'; initial?: undefined } | { mode: 'edit'; initial: Post };

type View = 'write' | 'preview';

const STATUS_OPTIONS: { value: PostStatus; label: string; hint: string }[] = [
  { value: 'draft', label: 'Draft', hint: 'Only you can see it' },
  { value: 'published', label: 'Published', hint: 'Visible on /blogs' },
];

export default function PostEditor(props: Props) {
  const nav = useNavigate();
  const seed: Post | null = props.mode === 'edit' ? props.initial : null;

  const [title, setTitle] = useState(seed?.title ?? '');
  const [slug, setSlug] = useState(seed?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(props.mode === 'edit');
  const [excerpt, setExcerpt] = useState(seed?.excerpt ?? '');
  const [content, setContent] = useState(seed?.content ?? '');
  const [tagsRaw, setTagsRaw] = useState((seed?.tags ?? []).join(', '));
  const [status, setStatus] = useState<PostStatus>(seed?.status ?? 'draft');
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(seed?.coverImageUrl ?? null);
  const [view, setView] = useState<View>('write');
  const [submitting, setSubmitting] = useState(false);
  const titleRef = useRef<HTMLTextAreaElement>(null);

  // auto-derive slug from title until the slug field is touched
  useEffect(() => {
    if (!slugTouched) setSlug(toSlug(title));
  }, [title, slugTouched]);

  const buildInput = (): PostInput => ({
    title: title.trim(),
    slug: slug.trim(),
    excerpt: excerpt.trim(),
    content: content.trimEnd(),
    tags: parseTags(tagsRaw),
    status,
    coverImageUrl,
  });

  // What the server last accepted (or the initial values), to flag unsaved edits.
  const [savedKey, setSavedKey] = useState(() => JSON.stringify(buildInput()));
  const dirty = JSON.stringify(buildInput()) !== savedKey;

  // grow the title field with its text instead of scrolling inside it
  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [title, view]);

  const save = async () => {
    if (submitting) return;
    setSubmitting(true);
    const input = buildInput();
    try {
      if (props.mode === 'new') {
        const saved = await api.admin.posts.create(input);
        setSavedKey(JSON.stringify(input));
        toast.success('Post created');
        nav(`/admin/posts/${saved.slug}/edit`, { replace: true });
      } else {
        const saved = await api.admin.posts.update(seed!.slug, input);
        setSavedKey(JSON.stringify(input));
        toast.success('Saved');
        if (saved.slug !== seed!.slug) {
          nav(`/admin/posts/${saved.slug}/edit`, { replace: true });
        }
      }
    } catch (e) {
      toast.error((e as { message?: string }).message ?? 'Save failed');
    } finally {
      setSubmitting(false);
    }
  };

  // ⌘S / Ctrl+S saves
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const remove = async () => {
    if (props.mode !== 'edit') return;
    if (!window.confirm(`Delete "${seed!.slug}"? This is permanent.`)) return;
    try {
      await api.admin.posts.delete(seed!.slug);
      toast.success('Deleted');
      nav('/admin', { replace: true });
    } catch (e) {
      toast.error((e as { message?: string }).message ?? 'Delete failed');
    }
  };

  const tags = parseTags(tagsRaw);

  const previewPost = {
    title: title.trim(),
    content,
    tags,
    coverImageUrl,
    publishedAt: status === 'published' ? seed?.publishedAt ?? new Date().toISOString() : null,
    readingMinutes: readingMinutes(content),
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-white flex flex-col">
      <div className="sticky top-16 z-30 flex h-13 items-center gap-2 border-b border-slate-200 bg-white px-3 sm:gap-3 sm:px-5">
        <Link to="/admin" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-900">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Posts
        </Link>
        <span className="hidden text-slate-400 sm:inline" aria-hidden>/</span>
        <h1 className="min-w-0 truncate text-sm font-medium text-blue-950">
          {title.trim() || (props.mode === 'new' ? 'New post' : 'Untitled')}
        </h1>
        <span className={cn(
          'hidden shrink-0 rounded-full px-2 py-0.5 text-xs font-medium sm:inline-block',
          status === 'draft' ? 'bg-slate-100 text-slate-700' : 'bg-green-100 text-green-800'
        )}>
          {status === 'draft' ? 'Draft' : 'Published'}
        </span>
        <div className="flex-1" />
        <span
          aria-live="polite"
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground transition-opacity',
            !dirty && 'opacity-0'
          )}
        >
          <span className="size-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden />
          <span className="max-sm:sr-only">{dirty ? 'Unsaved changes' : ''}</span>
        </span>
        <Segmented
          label="View"
          value={view}
          onChange={setView}
          options={[
            { value: 'write', label: 'Write' },
            { value: 'preview', label: 'Preview' },
          ]}
        />
        <Button onClick={save} disabled={submitting} title="Save (⌘S)">
          {submitting ? 'Saving…' : 'Save'}
          <kbd className="hidden text-xs sm:inline">⌘S</kbd>
        </Button>
      </div>

      <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {/* Kept mounted while previewing so the editor keeps its undo history. */}
          <div hidden={view !== 'write'}>
            <div className="mx-auto max-w-3xl px-8 pt-8 pb-5">
              <label htmlFor="title" className="sr-only">
                Title
              </label>
              <textarea
                id="title"
                ref={titleRef}
                rows={1}
                value={title}
                onChange={(e) => setTitle(e.target.value.replace(/\n/g, ' '))}
                onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                placeholder="Post title"
                className="block w-full resize-none overflow-hidden bg-transparent text-4xl font-medium leading-tight tracking-tight text-blue-950 outline-none placeholder:text-muted-foreground/50"
              />
            </div>
            <RichTextEditor value={content} onChange={setContent} className="[&_.tiptap]:mx-auto [&_.tiptap]:max-w-3xl" />
            <div className="flex items-center justify-between gap-4 border-t px-8 py-2.5 text-xs text-muted-foreground">
              <span>
                {wordCount(content) === 0
                  ? 'Empty'
                  : `${wordCount(content)} words · ${readingMinutes(content)} min read`}
              </span>
              <span className="hidden sm:inline">Markdown shortcuts work · ⌘S to save</span>
            </div>
          </div>

          {view === 'preview' && (
            <div data-testid="post-preview" className="mx-auto max-w-3xl px-8 py-10">
              <PostArticle post={previewPost} />
            </div>
          )}
        </div>

        <aside aria-label="Post settings" className="flex flex-col gap-6 border-t border-slate-200 p-6 lg:border-t-0 lg:border-l">
          <h2 className="text-sm font-semibold text-blue-950">Post settings</h2>

          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium text-blue-950">Status</legend>
            <div className="grid grid-cols-2 gap-2">
              {STATUS_OPTIONS.map((o) => (
                <label
                  key={o.value}
                  className={cn(
                    'flex cursor-pointer flex-col gap-0.5 rounded-lg border bg-white px-3 py-2.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-600',
                    status === o.value ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200 hover:border-slate-300'
                  )}
                >
                  <input
                    type="radio"
                    name="status"
                    value={o.value}
                    checked={status === o.value}
                    onChange={() => setStatus(o.value)}
                    aria-labelledby={`status-${o.value}`}
                    aria-describedby={`status-${o.value}-hint`}
                    className="sr-only"
                  />
                  <span id={`status-${o.value}`} className="text-sm font-medium text-blue-950">{o.label}</span>
                  <span id={`status-${o.value}-hint`} className="text-xs text-muted-foreground">{o.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <Field label="Slug" htmlFor="slug" hint={`hieu.dev/blogs/${slug}`}>
            <Input
              id="slug"
              aria-describedby="slug-hint"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
            />
          </Field>

          <Field label="Excerpt" htmlFor="excerpt" hint="Shown on the /blogs list">
            <Textarea
              id="excerpt"
              aria-describedby="excerpt-hint"
              rows={3}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
            />
          </Field>

          <Field label="Tags" htmlFor="tags">
            <Input
              id="tags"
              placeholder="design, craft"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
            />
            {tags.length > 0 && (
              <ul aria-label="Tags preview" className="flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <li key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {t}
                  </li>
                ))}
              </ul>
            )}
          </Field>

          <Field label="Cover image">
            {coverImageUrl ? (
              <img src={coverImageUrl} alt="" className="aspect-[2/1] w-full rounded-lg object-cover" />
            ) : (
              <div className="flex aspect-[2/1] w-full flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-slate-300 text-center">
                <span className="text-sm text-slate-700">No cover yet</span>
                <span className="text-xs text-muted-foreground">2:1, at least 1200 px wide</span>
              </div>
            )}
            <div className="flex gap-2">
              <ImageUploader
                label={coverImageUrl ? 'Replace cover' : 'Upload cover'}
                onUploaded={(u) => setCoverImageUrl(u)}
              />
              {coverImageUrl && (
                <Button variant="outline" onClick={() => setCoverImageUrl(null)}>
                  Remove
                </Button>
              )}
            </div>
          </Field>

          {props.mode === 'edit' && (
            <div className="border-t border-slate-200 pt-6">
              <Button
                variant="outline"
                className="w-full border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
                onClick={remove}
              >
                Delete post
              </Button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function Field({ label, htmlFor, hint, children }: { label: string; htmlFor?: string; hint?: string; children: ReactNode }) {
  const Label = htmlFor ? 'label' : 'span';
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor} className="text-sm font-medium text-blue-950">
        {label}
      </Label>
      {children}
      {hint && <p id={`${htmlFor}-hint`} className="text-xs break-words text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <fieldset className="inline-flex h-8 shrink-0 items-center rounded-lg border bg-slate-100 p-0.5">
      <legend className="sr-only">{label}</legend>
      {options.map((o) => (
        <label
          key={o.value}
          className={cn(
            'relative flex h-full flex-1 cursor-pointer items-center justify-center rounded-md px-3 text-sm font-medium text-slate-600 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-600',
            value === o.value ? 'bg-blue-950 text-white' : 'hover:text-blue-950'
          )}
        >
          <input
            type="radio"
            name={label}
            value={o.value}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            className="sr-only"
          />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}
