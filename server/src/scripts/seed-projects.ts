import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import { Timestamp } from 'firebase-admin/firestore';
import { projectsCol } from '../lib/firestore.js';
import { seedProjectsData } from './projects-data.js';
import type { ProjectDoc } from '../types.js';

/** Creates missing projects only: edits made in /admin/projects are never overwritten. */
export async function seedProjects() {
  for (const p of seedProjectsData) {
    const ref = projectsCol().doc(p.slug);
    if ((await ref.get()).exists) {
      // eslint-disable-next-line no-console
      console.log(`skipped project ${p.slug} (already exists)`);
      continue;
    }
    const now = Timestamp.now();
    const doc: ProjectDoc = { ...p, createdAt: now, updatedAt: now };
    await ref.set(doc);
    // eslint-disable-next-line no-console
    console.log(`seeded project ${p.slug}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedProjects()
    .then(() => process.exit(0))
    .catch((e) => {
      // eslint-disable-next-line no-console
      console.error(e);
      process.exit(1);
    });
}
