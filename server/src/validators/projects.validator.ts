import { httpError } from '../lib/http-error.js';
import { REPO_NAME_RE } from '../lib/github.js';
import type { ProjectInput, ProjectKind, ProjectLinks, ProjectShape } from '../types.js';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const KINDS: ProjectKind[] = ['work', 'personal'];
const SHAPES: ProjectShape[] = ['square', 'circle', 'parallelogram'];

function requireString(b: Record<string, unknown>, key: string): string {
  const v = b[key];
  if (typeof v !== 'string' || !v.trim()) {
    throw httpError(400, `Missing field: ${key}`);
  }
  return v.trim();
}

function optionalString(b: Record<string, unknown>, key: string): string | null {
  const v = b[key];
  if (v === undefined || v === null || v === '') return null;
  if (typeof v !== 'string') throw httpError(400, `${key} must be a string`);
  return v.trim() || null;
}

function stringArray(b: Record<string, unknown>, key: string): string[] {
  const v = b[key];
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.some((x) => typeof x !== 'string')) {
    throw httpError(400, `${key} must be an array of strings`);
  }
  return v.map((x: string) => x.trim()).filter(Boolean);
}

function parseLinks(v: unknown): ProjectLinks {
  if (v === undefined || v === null) return {};
  if (typeof v !== 'object' || Array.isArray(v)) {
    throw httpError(400, 'links must be an object');
  }
  const out: ProjectLinks = {};
  for (const key of ['live', 'repo'] as const) {
    const url = (v as Record<string, unknown>)[key];
    if (url === undefined || url === null || url === '') continue;
    if (typeof url !== 'string' || !/^https?:\/\//.test(url)) {
      throw httpError(400, `links.${key} must be an http(s) URL`);
    }
    out[key] = url;
  }
  return out;
}

// Absolute http(s) URL, or a same-site path ('/x', not protocol-relative '//x').
const IMAGE_RE = /^(https?:\/\/|\/(?!\/))\S+$/;

export function parseProjectInput(body: unknown): ProjectInput {
  const b = (body ?? {}) as Record<string, unknown>;

  const slug = requireString(b, 'slug');
  if (!SLUG_RE.test(slug)) throw httpError(400, 'slug must be lowercase-kebab-case');

  const kind = b.kind as ProjectKind;
  if (!KINDS.includes(kind)) throw httpError(400, 'kind must be "work" or "personal"');

  const startDate = requireString(b, 'startDate');
  if (!MONTH_RE.test(startDate)) throw httpError(400, 'startDate must be YYYY-MM');

  const endDate = optionalString(b, 'endDate');
  if (endDate !== null && !MONTH_RE.test(endDate)) {
    throw httpError(400, 'endDate must be YYYY-MM or null');
  }

  const githubRepo = optionalString(b, 'githubRepo');
  if (githubRepo !== null && !REPO_NAME_RE.test(githubRepo)) {
    throw httpError(400, 'githubRepo must look like owner/name');
  }

  const shape = (b.shape ?? 'square') as ProjectShape;
  if (!SHAPES.includes(shape)) throw httpError(400, 'shape is invalid');

  const image = optionalString(b, 'image');
  if (image !== null && !IMAGE_RE.test(image)) {
    throw httpError(400, 'image must be an http(s) URL or a path starting with /');
  }

  const order = b.order === undefined || b.order === null ? 0 : Number(b.order);
  if (!Number.isFinite(order)) throw httpError(400, 'order must be a number');

  return {
    slug,
    kind,
    name: requireString(b, 'name'),
    summary: optionalString(b, 'summary') ?? '',
    highlights: stringArray(b, 'highlights'),
    role: optionalString(b, 'role'),
    company: optionalString(b, 'company'),
    startDate,
    endDate,
    tags: stringArray(b, 'tags'),
    links: parseLinks(b.links),
    githubRepo,
    order,
    visible: b.visible === undefined ? true : Boolean(b.visible),
    bg: optionalString(b, 'bg') ?? '#E6F1FB',
    accent: optionalString(b, 'accent') ?? '#185FA5',
    shape,
    image,
  };
}
