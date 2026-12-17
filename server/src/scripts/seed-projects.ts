import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import { ProjectsService } from '../services/projects.service.js';

/** Creates missing projects only: edits made in /admin/projects are never overwritten. */
export async function seedProjects() {
  const { created, skipped } = await ProjectsService.importDefaults();
  // eslint-disable-next-line no-console
  console.log(`seeded ${created.length} project(s): ${created.join(', ') || '-'}`);
  // eslint-disable-next-line no-console
  console.log(`skipped ${skipped.length} existing: ${skipped.join(', ') || '-'}`);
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
