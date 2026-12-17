import { describe, expect, it } from 'vitest';
import { seedProjectsData } from '../scripts/projects-data.js';
import { parseProjectInput } from '../validators/projects.validator.js';

describe('seed projects data', () => {
  it('passes the same validation as the admin API', () => {
    for (const p of seedProjectsData) {
      expect(parseProjectInput(p)).toEqual(p);
    }
  });

  it('has unique slugs', () => {
    const slugs = seedProjectsData.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
