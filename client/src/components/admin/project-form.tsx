import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import slugify from 'slugify';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import ImageUploader from '@/components/admin/image-uploader';
import { api } from '@/lib/api';
import type { Project, ProjectInput, ProjectKind, ProjectShape } from '@/lib/types';

const toSlug = (s: string) => slugify(s, { lower: true, strict: true, trim: true });
const splitList = (raw: string, sep: string | RegExp) =>
  raw.split(sep).map((t) => t.trim()).filter(Boolean);

export type Props = { mode: 'new'; initial?: undefined } | { mode: 'edit'; initial: Project };

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-blue-950">
        {label}
      </label>
      {children}
    </div>
  );
}

export default function ProjectForm(props: Props) {
  const nav = useNavigate();
  const seed = props.mode === 'edit' ? props.initial : null;

  const [kind, setKind] = useState<ProjectKind>(seed?.kind ?? 'work');
  const [name, setName] = useState(seed?.name ?? '');
  const [slug, setSlug] = useState(seed?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(props.mode === 'edit');
  const [summary, setSummary] = useState(seed?.summary ?? '');
  const [highlightsRaw, setHighlightsRaw] = useState((seed?.highlights ?? []).join('\n'));
  const [role, setRole] = useState(seed?.role ?? '');
  const [company, setCompany] = useState(seed?.company ?? '');
  const [githubRepo, setGithubRepo] = useState(seed?.githubRepo ?? '');
  const [startDate, setStartDate] = useState(seed?.startDate ?? '');
  const [endDate, setEndDate] = useState(seed?.endDate ?? '');
  const [ongoing, setOngoing] = useState(seed ? seed.endDate === null : true);
  const [tagsRaw, setTagsRaw] = useState((seed?.tags ?? []).join(', '));
  const [live, setLive] = useState(seed?.links.live ?? '');
  const [repoLink, setRepoLink] = useState(seed?.links.repo ?? '');
  const [order, setOrder] = useState(String(seed?.order ?? 0));
  const [visible, setVisible] = useState(seed?.visible ?? true);
  const [shape, setShape] = useState<ProjectShape>(seed?.shape ?? 'square');
  const [bg, setBg] = useState(seed?.bg ?? '#E6F1FB');
  const [accent, setAccent] = useState(seed?.accent ?? '#185FA5');
  const [image, setImage] = useState(seed?.image ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (!slugTouched) setSlug(toSlug(name));
  }, [name, slugTouched]);

  const fetchFromGithub = async () => {
    setFetching(true);
    try {
      const r = await api.admin.github.repo(githubRepo.trim());
      // Only fill what's still empty, so manual edits are never overwritten.
      if (!name) setName(r.fullName.split('/')[1]);
      if (!summary && r.description) setSummary(r.description);
      if (!live && r.homepage) setLive(r.homepage);
      if (!tagsRaw && r.language) setTagsRaw(r.language);
      toast.success(`Loaded ${r.fullName}`);
    } catch (e) {
      toast.error((e as { message?: string }).message ?? 'GitHub lookup failed');
    } finally {
      setFetching(false);
    }
  };

  const buildInput = (): ProjectInput => ({
    slug: slug.trim(),
    kind,
    name: name.trim(),
    summary: summary.trim(),
    highlights: splitList(highlightsRaw, '\n'),
    role: kind === 'work' ? role.trim() || null : null,
    company: kind === 'work' ? company.trim() || null : null,
    startDate,
    endDate: ongoing ? null : endDate || null,
    tags: splitList(tagsRaw, ','),
    links: {
      ...(live.trim() ? { live: live.trim() } : {}),
      ...(repoLink.trim() ? { repo: repoLink.trim() } : {}),
    },
    githubRepo: kind === 'personal' ? githubRepo.trim() || null : null,
    order: Number(order) || 0,
    visible,
    bg,
    accent,
    shape,
    image: image.trim() || null,
  });

  const save = async () => {
    setSubmitting(true);
    try {
      if (props.mode === 'new') {
        const saved = await api.admin.projects.create(buildInput());
        toast.success('Project created');
        nav(`/admin/projects/${saved.slug}/edit`, { replace: true });
      } else {
        const saved = await api.admin.projects.update(seed!.slug, buildInput());
        toast.success('Saved');
        if (saved.slug !== seed!.slug) {
          nav(`/admin/projects/${saved.slug}/edit`, { replace: true });
        }
      }
    } catch (e) {
      toast.error((e as { message?: string }).message ?? 'Save failed');
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async () => {
    if (props.mode !== 'edit') return;
    if (!window.confirm(`Delete "${seed!.slug}"?`)) return;
    try {
      await api.admin.projects.delete(seed!.slug);
      toast.success('Deleted');
      nav('/admin/projects', { replace: true });
    } catch (e) {
      toast.error((e as { message?: string }).message ?? 'Delete failed');
    }
  };

  const kindButton = (k: ProjectKind, label: string) => (
    <button
      type="button"
      aria-pressed={kind === k}
      onClick={() => setKind(k)}
      className={
        kind === k ? 'bg-blue-700 px-3 py-1.5 text-sm text-white' : 'px-3 py-1.5 text-sm'
      }
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-blue-950">kind</span>
        <div className="flex w-fit rounded-md border bg-white">
          {kindButton('work', 'work experience')}
          {kindButton('personal', 'personal project')}
        </div>
      </div>

      {kind === 'personal' && (
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Field id="githubRepo" label="github repo (owner/name)">
              <Input
                id="githubRepo"
                placeholder="hieuthunhat/my-repo"
                value={githubRepo}
                onChange={(e) => setGithubRepo(e.target.value)}
              />
            </Field>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={fetchFromGithub}
            disabled={!githubRepo.trim() || fetching}
          >
            {fetching ? 'loading…' : 'fetch from GitHub'}
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field id="name" label="name">
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field id="slug" label="slug">
          <Input
            id="slug"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
          />
        </Field>
      </div>

      {kind === 'work' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field id="role" label="role">
            <Input id="role" value={role} onChange={(e) => setRole(e.target.value)} />
          </Field>
          <Field id="company" label="company">
            <Input id="company" value={company} onChange={(e) => setCompany(e.target.value)} />
          </Field>
        </div>
      )}

      <Field id="summary" label="summary">
        <Textarea id="summary" rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} />
      </Field>
      <Field id="highlights" label="highlights (one per line)">
        <Textarea
          id="highlights"
          rows={4}
          value={highlightsRaw}
          onChange={(e) => setHighlightsRaw(e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-3">
        <Field id="startDate" label="start (YYYY-MM)">
          <Input
            id="startDate"
            placeholder="2026-03"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </Field>
        <Field id="endDate" label="end (YYYY-MM)">
          <Input
            id="endDate"
            placeholder="2026-12"
            value={endDate}
            disabled={ongoing}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </Field>
        <label className="flex items-center gap-2 pb-2 text-sm text-blue-950">
          <input type="checkbox" checked={ongoing} onChange={(e) => setOngoing(e.target.checked)} />
          ongoing (present)
        </label>
      </div>

      <Field id="tags" label="tags">
        <Input
          id="tags"
          placeholder="comma, separated"
          value={tagsRaw}
          onChange={(e) => setTagsRaw(e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field id="live" label="live link">
          <Input id="live" placeholder="https://" value={live} onChange={(e) => setLive(e.target.value)} />
        </Field>
        <Field id="repoLink" label="code link (defaults to the GitHub repo)">
          <Input
            id="repoLink"
            placeholder="https://"
            value={repoLink}
            onChange={(e) => setRepoLink(e.target.value)}
          />
        </Field>
      </div>

      <Field id="image" label="image (URL or /projects/… path; empty shows the shape)">
        <div className="flex items-center gap-2">
          <Input
            id="image"
            placeholder="https://"
            value={image}
            onChange={(e) => setImage(e.target.value)}
          />
          <ImageUploader label="upload" onUploaded={setImage} />
        </div>
        {image.trim() && (
          <img
            src={image.trim()}
            alt="image preview"
            className="mt-2 aspect-[2/1] w-full max-w-sm rounded-md border object-cover"
          />
        )}
      </Field>

      <div className="grid grid-cols-2 items-end gap-4 md:grid-cols-5">
        <Field id="order" label="order">
          <Input id="order" type="number" value={order} onChange={(e) => setOrder(e.target.value)} />
        </Field>
        <Field id="shape" label="shape">
          <select
            id="shape"
            value={shape}
            onChange={(e) => setShape(e.target.value as ProjectShape)}
            className="h-9 rounded-md border bg-white px-2 text-sm"
          >
            <option value="square">square</option>
            <option value="circle">circle</option>
            <option value="parallelogram">parallelogram</option>
          </select>
        </Field>
        <Field id="bg" label="background">
          <Input id="bg" type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
        </Field>
        <Field id="accent" label="accent">
          <Input id="accent" type="color" value={accent} onChange={(e) => setAccent(e.target.value)} />
        </Field>
        <label className="flex items-center gap-2 pb-2 text-sm text-blue-950">
          <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
          visible
        </label>
      </div>

      <div className="flex justify-between pt-2">
        <Button onClick={save} disabled={submitting} className="bg-blue-700 hover:bg-blue-800">
          {submitting ? 'saving…' : 'save'}
        </Button>
        {props.mode === 'edit' && (
          <Button variant="outline" onClick={remove}>
            delete
          </Button>
        )}
      </div>
    </div>
  );
}
