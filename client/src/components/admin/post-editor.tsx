import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import slugify from 'slugify';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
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

  const previewPost = {
    title: title.trim(),
    content,
    tags: parseTags(tagsRaw),
    coverImageUrl,
    publishedAt: status === 'published' ? seed?.publishedAt ?? new Date().toISOString() : null,
    readingMinutes: readingMinutes(content),
  };

  return (
    <div>
      <Link
        to="/admin"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-900"
      >
        <ArrowLeft className="h-4 w-4" />
        posts
      </Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-medium text-blue-950">
          {props.mode === 'new' ? 'new post' : 'edit post'}
        </h1>
        <div className="flex items-center gap-2">
          <span
            aria-live="polite"
            className={cn(
              'mr-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-opacity',
              !dirty && 'opacity-0'
            )}
          >
            <span className="size-1.5 rounded-full bg-amber-500" aria-hidden />
            {dirty ? 'unsaved changes' : ''}
          </span>
          <Segmented
            label="view"
            value={view}
            onChange={setView}
            options={[
              { value: 'write', label: 'write' },
              { value: 'preview', label: 'preview' },
            ]}
          />
          <Button onClick={save} disabled={submitting} title="Save (⌘S)">
            {submitting ? 'saving…' : 'save'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Kept mounted while previewing so the editor keeps its undo history. */}
        <Card
          className="overflow-visible transition-shadow focus-within:shadow-lg focus-within:shadow-blue-900/5 focus-within:ring-blue-200"
          hidden={view !== 'write'}
        >
          <div className="px-8 pt-8 pb-5">
            <label htmlFor="title" className="sr-only">
              title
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
          <RichTextEditor value={content} onChange={setContent} />
          <div className="flex items-center justify-between gap-4 border-t px-8 py-2.5 text-xs text-muted-foreground">
            <span>
              {wordCount(content) === 0
                ? 'empty'
                : `${wordCount(content)} words · ${readingMinutes(content)} min read`}
            </span>
            <span className="hidden sm:inline">markdown shortcuts work · ⌘S to save</span>
          </div>
        </Card>

        {view === 'preview' && (
          <Card data-testid="post-preview">
            <CardContent className="p-8">
              <PostArticle post={previewPost} />
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="flex flex-col gap-5">
            <Field label="status">
              <Segmented
                label="status"
                value={status}
                onChange={setStatus}
                className="w-full"
                options={[
                  { value: 'draft', label: 'draft' },
                  { value: 'published', label: 'published' },
                ]}
              />
            </Field>

            <Field label="slug" htmlFor="slug">
              <Input
                id="slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
              />
            </Field>

            <Field label="excerpt" htmlFor="excerpt">
              <Textarea
                id="excerpt"
                rows={3}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
              />
            </Field>

            <Field label="tags" htmlFor="tags">
              <Input
                id="tags"
                placeholder="comma, separated"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
              />
            </Field>

            <Field label="cover image">
              {coverImageUrl ? (
                <img src={coverImageUrl} alt="" className="aspect-[2/1] w-full rounded-lg object-cover" />
              ) : (
                <div className="flex aspect-[2/1] w-full items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
                  no cover
                </div>
              )}
              <div className="flex gap-2">
                <ImageUploader
                  label={coverImageUrl ? 'replace cover' : 'upload cover'}
                  onUploaded={(u) => setCoverImageUrl(u)}
                />
                {coverImageUrl && (
                  <Button variant="outline" onClick={() => setCoverImageUrl(null)}>
                    remove
                  </Button>
                )}
              </div>
            </Field>

            {props.mode === 'edit' && (
              <div className="border-t pt-5">
                <Button variant="destructive" className="w-full" onClick={remove}>
                  delete post
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  const Label = htmlFor ? 'label' : 'span';
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor} className="text-sm font-medium text-blue-950">
        {label}
      </Label>
      {children}
    </div>
  );
}

function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('inline-flex h-8 items-center rounded-lg border bg-muted p-0.5', className)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-full flex-1 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-blue-950',
            value === o.value && 'bg-card text-blue-950 shadow-sm ring-1 ring-foreground/10'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
