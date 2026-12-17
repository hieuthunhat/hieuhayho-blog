import { Timestamp } from 'firebase-admin/firestore';
import { postsCol, projectsCol } from '../../lib/firestore.js';
import type { PostDoc, PostStatus, ProjectDoc } from '../../types.js';

type Override = Partial<PostDoc> & { slug: string };

export async function seedPost(o: Override): Promise<PostDoc> {
  const now = Timestamp.now();
  const status: PostStatus = o.status ?? 'published';
  const doc: PostDoc = {
    slug: o.slug,
    title: o.title ?? 'Title ' + o.slug,
    excerpt: o.excerpt ?? 'Excerpt ' + o.slug,
    content: o.content ?? `# ${o.slug}\n\nbody`,
    tags: o.tags ?? ['tag-a'],
    status,
    publishedAt: o.publishedAt ?? (status === 'published' ? now : null),
    createdAt: o.createdAt ?? now,
    updatedAt: o.updatedAt ?? now,
    readingMinutes: o.readingMinutes ?? 1,
    coverImageUrl: o.coverImageUrl ?? null,
  };
  await postsCol().doc(o.slug).set(doc);
  return doc;
}
type ProjectOverride = Partial<ProjectDoc> & { slug: string };

export async function seedProject(o: ProjectOverride): Promise<ProjectDoc> {
  const now = Timestamp.now();
  const doc: ProjectDoc = {
    kind: 'work',
    name: 'Project ' + o.slug,
    summary: 'Summary ' + o.slug,
    highlights: [],
    role: null,
    company: null,
    startDate: '2026-01',
    endDate: null,
    tags: [],
    links: {},
    githubRepo: null,
    order: 0,
    visible: true,
    bg: '#E6F1FB',
    accent: '#185FA5',
    shape: 'square',
    image: null,
    createdAt: now,
    updatedAt: now,
    ...o,
  };
  await projectsCol().doc(o.slug).set(doc);
  return doc;
}
