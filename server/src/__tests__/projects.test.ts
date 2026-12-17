import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { FieldValue } from 'firebase-admin/firestore';
import { adminAgent, getTestApp } from './helpers/test-app.js';
import { seedProject } from './helpers/seed-firestore-test.js';
import { clearGithubCache } from '../lib/github.js';
import { projectsCol } from '../lib/firestore.js';
import { seedProjectsData } from '../scripts/projects-data.js';

const realFetch = globalThis.fetch;
let githubCalls: string[] = [];
let githubResponder: (url: string) => Response = () =>
  new Response('{}', { status: 404 });

function repoJson(fullName: string, extra: Record<string, unknown> = {}) {
  return new Response(
    JSON.stringify({
      full_name: fullName,
      description: `desc of ${fullName}`,
      language: 'TypeScript',
      stargazers_count: 7,
      homepage: 'https://demo.example',
      html_url: `https://github.com/${fullName}`,
      pushed_at: '2026-12-16T00:00:00Z',
      ...extra,
    }),
    { status: 200, headers: { 'content-type': 'application/json' } }
  );
}

beforeEach(() => {
  clearGithubCache();
  githubCalls = [];
  githubResponder = () => new Response('{}', { status: 404 });
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url.startsWith('https://api.github.com/')) {
      githubCalls.push(url);
      return githubResponder(url);
    }
    return realFetch(input, init);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

const baseInput = {
  slug: 'aov-ppu',
  kind: 'work' as const,
  name: 'AOV.ai Post Purchase Upsell',
  summary: 'Post-purchase upsell app.',
  highlights: ['~5,000 stores'],
  role: 'NodeJS Developer',
  company: 'Avada Group',
  startDate: '2026-03',
  endDate: null,
  tags: ['Koa', 'Firebase'],
  links: {},
  githubRepo: null,
  order: 1,
  visible: true,
  bg: '#E6F1FB',
  accent: '#185FA5',
  shape: 'square' as const,
  image: null,
};

describe('GET /api/projects', () => {
  it('returns visible projects, work before personal, then by order', async () => {
    await seedProject({ slug: 'p-two', kind: 'personal', order: 2 });
    await seedProject({ slug: 'w-two', kind: 'work', order: 2 });
    await seedProject({ slug: 'p-one', kind: 'personal', order: 1 });
    await seedProject({ slug: 'w-one', kind: 'work', order: 1 });
    await seedProject({ slug: 'hidden', kind: 'work', order: 0, visible: false });

    const res = await request(getTestApp()).get('/api/projects');
    expect(res.status).toBe(200);
    expect(res.body.map((p: { slug: string }) => p.slug)).toEqual([
      'w-one',
      'w-two',
      'p-one',
      'p-two',
    ]);
    expect(res.headers['cache-control']).toContain('s-maxage');
  });

  it('returns image null for a project stored before images existed', async () => {
    await seedProject({ slug: 'legacy' });
    await projectsCol().doc('legacy').update({ image: FieldValue.delete() });
    const res = await request(getTestApp()).get('/api/projects');
    expect(res.body[0]).toMatchObject({ slug: 'legacy', image: null });
  });

  it('breaks order ties by newer startDate first', async () => {
    await seedProject({ slug: 'old', kind: 'work', order: 1, startDate: '2026-03' });
    await seedProject({ slug: 'new', kind: 'work', order: 1, startDate: '2026-10' });
    const res = await request(getTestApp()).get('/api/projects');
    expect(res.body.map((p: { slug: string }) => p.slug)).toEqual(['new', 'old']);
  });

  it('enriches projects that have a githubRepo', async () => {
    githubResponder = (url) => repoJson(url.replace('https://api.github.com/repos/', ''));
    await seedProject({ slug: 'gh', kind: 'personal', githubRepo: 'me/cool-repo' });
    await seedProject({ slug: 'plain', kind: 'work', githubRepo: null });

    const res = await request(getTestApp()).get('/api/projects');
    const gh = res.body.find((p: { slug: string }) => p.slug === 'gh');
    const plain = res.body.find((p: { slug: string }) => p.slug === 'plain');
    expect(gh.github).toMatchObject({
      language: 'TypeScript',
      stars: 7,
      homepage: 'https://demo.example',
      url: 'https://github.com/me/cool-repo',
    });
    expect(plain.github).toBeNull();
    expect(githubCalls).toEqual(['https://api.github.com/repos/me/cool-repo']);
  });

  it('still returns 200 with github: null when GitHub fails', async () => {
    githubResponder = () => new Response('rate limited', { status: 403 });
    await seedProject({ slug: 'gh', kind: 'personal', githubRepo: 'me/cool-repo' });
    const res = await request(getTestApp()).get('/api/projects');
    expect(res.status).toBe(200);
    expect(res.body[0].github).toBeNull();
  });

  it('caches GitHub lookups between requests', async () => {
    githubResponder = (url) => repoJson(url.replace('https://api.github.com/repos/', ''));
    await seedProject({ slug: 'gh', kind: 'personal', githubRepo: 'me/cool-repo' });
    await request(getTestApp()).get('/api/projects');
    await request(getTestApp()).get('/api/projects');
    expect(githubCalls.length).toBe(1);
  });
});

describe('admin projects — auth', () => {
  it('rejects unauthenticated access', async () => {
    const app = getTestApp();
    expect((await request(app).get('/api/admin/projects')).status).toBe(401);
    expect((await request(app).post('/api/admin/projects').send(baseInput)).status).toBe(401);
    expect((await request(app).get('/api/admin/github/repo?name=a/b')).status).toBe(401);
  });
});

describe('GET /api/admin/projects', () => {
  it('includes hidden projects', async () => {
    await seedProject({ slug: 'shown' });
    await seedProject({ slug: 'hidden', visible: false });
    const a = adminAgent();
    const res = await a.get('/api/admin/projects');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
  });
});

describe('POST /api/admin/projects', () => {
  it('creates a project', async () => {
    const a = adminAgent();
    const res = await a.post('/api/admin/projects').send(baseInput);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      slug: 'aov-ppu',
      kind: 'work',
      endDate: null,
      highlights: ['~5,000 stores'],
    });
    expect(typeof res.body.createdAt).toBe('string');
  });

  it.each([
    ['a site path', '/projects/aov-ppu.jpg'],
    ['an https URL', 'https://res.cloudinary.com/demo/image/upload/x.jpg'],
  ])('stores an image given as %s', async (_label, image) => {
    const a = adminAgent();
    const res = await a.post('/api/admin/projects').send({ ...baseInput, image });
    expect(res.status).toBe(201);
    expect(res.body.image).toBe(image);
  });

  it('rejects a duplicate slug with 409', async () => {
    await seedProject({ slug: 'aov-ppu' });
    const a = adminAgent();
    const res = await a.post('/api/admin/projects').send(baseInput);
    expect(res.status).toBe(409);
  });

  it.each([
    ['missing name', { name: undefined }],
    ['bad kind', { kind: 'side' }],
    ['bad startDate', { startDate: 'March 2026' }],
    ['bad endDate', { endDate: '2026/12' }],
    ['bad slug', { slug: 'Has Spaces' }],
    ['bad githubRepo', { githubRepo: 'not a repo' }],
    ['bad shape', { shape: 'star' }],
    ['non-URL image', { image: 'javascript:alert(1)' }],
    ['protocol-relative image', { image: '//evil.example/x.png' }],
  ])('rejects %s with 400', async (_label, patch) => {
    const a = adminAgent();
    const res = await a.post('/api/admin/projects').send({ ...baseInput, ...patch });
    expect(res.status).toBe(400);
  });
});

describe('PUT /api/admin/projects/:slug', () => {
  it('updates fields and keeps createdAt', async () => {
    const seeded = await seedProject({ slug: 'aov-ppu', name: 'Old' });
    const a = adminAgent();
    const res = await a
      .put('/api/admin/projects/aov-ppu')
      .send({ ...baseInput, name: 'New' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('New');
    expect(res.body.createdAt).toBe(seeded.createdAt.toDate().toISOString());
  });

  it('renames the slug', async () => {
    await seedProject({ slug: 'old-slug' });
    const a = adminAgent();
    const res = await a
      .put('/api/admin/projects/old-slug')
      .send({ ...baseInput, slug: 'new-slug' });
    expect(res.status).toBe(200);
    const list = await a.get('/api/admin/projects');
    expect(list.body.map((p: { slug: string }) => p.slug)).toEqual(['new-slug']);
  });

  it('returns 404 for an unknown slug', async () => {
    const a = adminAgent();
    const res = await a.put('/api/admin/projects/nope').send(baseInput);
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/admin/projects/:slug', () => {
  it('deletes a project', async () => {
    await seedProject({ slug: 'bye' });
    const a = adminAgent();
    expect((await a.delete('/api/admin/projects/bye')).status).toBe(200);
    expect((await a.get('/api/admin/projects')).body).toEqual([]);
  });
});

describe('POST /api/admin/projects/import-defaults', () => {
  const defaultSlugs = seedProjectsData.map((p) => p.slug).sort();

  it('requires admin', async () => {
    const res = await request(getTestApp()).post('/api/admin/projects/import-defaults');
    expect(res.status).toBe(401);
  });

  it('creates every default project into an empty collection', async () => {
    const a = adminAgent();
    const res = await a.post('/api/admin/projects/import-defaults');
    expect(res.status).toBe(200);
    expect([...res.body.created].sort()).toEqual(defaultSlugs);
    expect(res.body.skipped).toEqual([]);

    const list = (await a.get('/api/admin/projects')).body as { slug: string; image: string }[];
    expect(list.map((p) => p.slug).sort()).toEqual(defaultSlugs);
    expect(list.every((p) => p.image.startsWith('/projects/'))).toBe(true);
  });

  it('skips projects that already exist on a second run', async () => {
    const a = adminAgent();
    await a.post('/api/admin/projects/import-defaults');
    const res = await a.post('/api/admin/projects/import-defaults');
    expect(res.body.created).toEqual([]);
    expect([...res.body.skipped].sort()).toEqual(defaultSlugs);
  });

  it('never overwrites a project edited in admin', async () => {
    const slug = seedProjectsData[0].slug;
    await seedProject({ slug, name: 'Edited by me' });
    const a = adminAgent();
    const res = await a.post('/api/admin/projects/import-defaults');
    expect(res.body.skipped).toEqual([slug]);
    expect(res.body.created).toHaveLength(seedProjectsData.length - 1);

    const list = (await a.get('/api/admin/projects')).body as { slug: string; name: string }[];
    expect(list.find((p) => p.slug === slug)?.name).toBe('Edited by me');
  });
});

describe('GET /api/admin/github/repo', () => {
  it('returns repo info for prefilling the form', async () => {
    githubResponder = (url) => repoJson(url.replace('https://api.github.com/repos/', ''));
    const a = adminAgent();
    const res = await a.get('/api/admin/github/repo?name=me/cool-repo');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      fullName: 'me/cool-repo',
      description: 'desc of me/cool-repo',
    });
  });

  it('returns 404 when the repo does not exist', async () => {
    const a = adminAgent();
    const res = await a.get('/api/admin/github/repo?name=me/missing');
    expect(res.status).toBe(404);
  });

  it('returns 400 for a malformed name', async () => {
    const a = adminAgent();
    const res = await a.get('/api/admin/github/repo?name=nope');
    expect(res.status).toBe(400);
  });
});
