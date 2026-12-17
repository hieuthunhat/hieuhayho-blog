import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/components/layout/page-header';
import { StateMessage } from '@/components/admin/admin-states';
import ImageUploader from '@/components/admin/image-uploader';
import { defaultIntro } from '@/content/default-intro';
import { api } from '@/lib/api';
import type { IntroInput, IntroSlide, IntroStat } from '@/lib/types';

const MAX_STATS = 4;
const MAX_SLIDES = 5;

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-blue-950">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default function AdminIntro() {
  const [loaded, setLoaded] = useState<IntroInput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancel = false;
    setError(null);
    api.admin.intro
      .get()
      // null = nothing saved yet: start from the default copy.
      .then((saved) => !cancel && setLoaded(saved ?? defaultIntro))
      // Any other failure: no form, or saving it would overwrite the real intro.
      .catch((e) => !cancel && setError((e as { message?: string }).message ?? 'Request failed'));
    return () => {
      cancel = true;
    };
  }, [attempt]);

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="intro"
        subtitle="the first section of the home page"
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/admin">posts</Link>
            </Button>
            <Button asChild variant="outline">
              <a href="/" target="_blank" rel="noreferrer">
                view home
              </a>
            </Button>
          </>
        }
      />
      {error !== null ? (
        <StateMessage
          title="Couldn't load the intro"
          body={error}
          action={<Button onClick={() => setAttempt((n) => n + 1)}>Try again</Button>}
        />
      ) : loaded ? (
        <IntroForm initial={loaded} />
      ) : (
        <Skeleton className="h-96" />
      )}
    </div>
  );
}

function IntroForm({ initial }: { initial: IntroInput }) {
  const [badge, setBadge] = useState(initial.badge);
  const [heading, setHeading] = useState(initial.heading);
  const [slides, setSlides] = useState<IntroSlide[]>(initial.slides);
  const [stats, setStats] = useState<IntroStat[]>(initial.stats);
  const [saving, setSaving] = useState(false);

  const setSlide = (i: number, patch: Partial<IntroSlide>) =>
    setSlides((prev) => prev.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const setStat = (i: number, patch: Partial<IntroStat>) =>
    setStats((prev) => prev.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  const save = async () => {
    setSaving(true);
    try {
      await api.admin.intro.update({
        badge: badge.trim(),
        heading: heading.trim(),
        slides: slides.map((s) => ({
          label: s.label.trim(),
          body: s.body.trim(),
          image: s.image?.trim() || null,
        })),
        stats: stats.map((s) => ({ label: s.label.trim(), value: s.value.trim() })),
      });
      toast.success('Saved');
    } catch (e) {
      toast.error((e as { message?: string }).message ?? 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Field id="intro-badge" label="badge" hint="small label above the heading; leave empty to hide it">
        <Input id="intro-badge" value={badge} onChange={(e) => setBadge(e.target.value)} />
      </Field>
      <Field id="intro-heading" label="heading">
        <Input id="intro-heading" value={heading} onChange={(e) => setHeading(e.target.value)} />
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1.5 text-sm font-medium text-blue-950">slides</legend>
        <p className="-mt-1 text-xs text-muted-foreground">
          shown one at a time under the heading; the label names each slide, the optional image
          sits beside the text. Separate paragraphs with a blank line.
        </p>
        {slides.map((s, i) => (
          <div key={i} className="flex flex-col gap-2 rounded-md border p-3">
            <div className="flex items-center gap-2">
              <Input
                aria-label={`slide ${i + 1} label`}
                placeholder="about me"
                className="w-48"
                value={s.label}
                onChange={(e) => setSlide(i, { label: e.target.value })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="ml-auto"
                aria-label={`remove slide ${i + 1}`}
                disabled={slides.length <= 1}
                onClick={() => setSlides((prev) => prev.filter((_, j) => j !== i))}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <Textarea
              aria-label={`slide ${i + 1} body`}
              rows={4}
              value={s.body}
              onChange={(e) => setSlide(i, { body: e.target.value })}
            />
            <div className="flex items-center gap-2">
              {s.image?.trim() && (
                <img src={s.image.trim()} alt="" className="h-10 w-14 shrink-0 rounded border object-cover" />
              )}
              <Input
                aria-label={`slide ${i + 1} image`}
                placeholder="image: https://… or /intro/… (optional)"
                value={s.image ?? ''}
                onChange={(e) => setSlide(i, { image: e.target.value })}
              />
              <ImageUploader label={`upload slide ${i + 1} image`} onUploaded={(url) => setSlide(i, { image: url })} />
            </div>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          className="w-fit"
          disabled={slides.length >= MAX_SLIDES}
          onClick={() => setSlides((prev) => [...prev, { label: '', body: '', image: null }])}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          add slide
        </Button>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium text-blue-950">stats</legend>
        {stats.length === 0 && (
          <p className="text-xs text-muted-foreground">No stats — the row is hidden on the home page.</p>
        )}
        {stats.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              aria-label={`stat ${i + 1} value`}
              placeholder="6"
              className="w-28"
              value={s.value}
              onChange={(e) => setStat(i, { value: e.target.value })}
            />
            <Input
              aria-label={`stat ${i + 1} label`}
              placeholder="production projects"
              value={s.label}
              onChange={(e) => setStat(i, { label: e.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`remove stat ${i + 1}`}
              onClick={() => setStats((prev) => prev.filter((_, j) => j !== i))}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          className="w-fit"
          disabled={stats.length >= MAX_STATS}
          onClick={() => setStats((prev) => [...prev, { label: '', value: '' }])}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          add stat
        </Button>
      </fieldset>

      <div>
        <Button type="submit" disabled={saving}>
          {saving ? 'saving…' : 'save'}
        </Button>
      </div>
    </form>
  );
}
