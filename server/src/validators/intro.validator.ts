import { httpError } from '../lib/http-error.js';
import type { IntroInput, IntroSlide, IntroStat } from '../types.js';

const MAX_STATS = 4;
const MAX_SLIDES = 5;
// Same rule as project images: an http(s) URL or a site path like /intro/hanoi.jpg.
const IMAGE_RE = /^(https?:\/\/|\/(?!\/))\S+$/;

function text(v: unknown, key: string, max: number): string {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string') throw httpError(400, `${key} must be a string`);
  const s = v.trim();
  if (s.length > max) throw httpError(400, `${key} must be at most ${max} characters`);
  return s;
}

function parseStats(v: unknown): IntroStat[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) throw httpError(400, 'stats must be a list');
  if (v.length > MAX_STATS) throw httpError(400, `stats can have at most ${MAX_STATS} items`);
  return v.map((s, i) => {
    const o = (s ?? {}) as Record<string, unknown>;
    const label = text(o.label, `stats[${i}].label`, 40);
    const value = text(o.value, `stats[${i}].value`, 20);
    if (!label || !value) throw httpError(400, `stats[${i}] needs both a label and a value`);
    return { label, value };
  });
}

function parseSlides(v: unknown): IntroSlide[] {
  if (!Array.isArray(v)) throw httpError(400, 'slides must be a list');
  if (v.length === 0) throw httpError(400, 'slides needs at least one slide');
  if (v.length > MAX_SLIDES) throw httpError(400, `slides can have at most ${MAX_SLIDES} items`);
  return v.map((s, i) => {
    const o = (s ?? {}) as Record<string, unknown>;
    const label = text(o.label, `slides[${i}].label`, 40);
    const body = text(o.body, `slides[${i}].body`, 1500);
    if (!label || !body) throw httpError(400, `slides[${i}] needs both a label and a body`);
    const image = text(o.image, `slides[${i}].image`, 500) || null;
    if (image !== null && !IMAGE_RE.test(image)) {
      throw httpError(400, `slides[${i}].image must be an http(s) URL or a path starting with /`);
    }
    return { label, body, image };
  });
}

export function parseIntroInput(body: unknown): IntroInput {
  const b = (body ?? {}) as Record<string, unknown>;

  const heading = text(b.heading, 'heading', 160);
  if (!heading) throw httpError(400, 'Missing field: heading');

  return {
    badge: text(b.badge, 'badge', 80),
    heading,
    slides: parseSlides(b.slides),
    stats: parseStats(b.stats),
  };
}
