import { db, projectsCol } from '../lib/firestore.js';
import { httpError } from '../lib/http-error.js';
import type { ProjectDoc } from '../types.js';

export const ProjectsRepository = {
  async findAll(): Promise<ProjectDoc[]> {
    const snap = await projectsCol().get();
    return snap.docs.map((d) => d.data() as ProjectDoc);
  },

  async createUnique(doc: ProjectDoc): Promise<void> {
    const ref = projectsCol().doc(doc.slug);
    await db.runTransaction(async (tx) => {
      const existing = await tx.get(ref);
      if (existing.exists) {
        throw httpError(409, 'Slug already used');
      }
      tx.set(ref, doc);
    });
  },

  async updateInTransaction(
    oldSlug: string,
    apply: (prev: ProjectDoc) => ProjectDoc
  ): Promise<ProjectDoc> {
    return db.runTransaction(async (tx) => {
      const oldRef = projectsCol().doc(oldSlug);
      const oldSnap = await tx.get(oldRef);
      if (!oldSnap.exists) {
        throw httpError(404, 'Project not found');
      }
      const next = apply(oldSnap.data() as ProjectDoc);

      if (next.slug !== oldSlug) {
        const newRef = projectsCol().doc(next.slug);
        const newSnap = await tx.get(newRef);
        if (newSnap.exists) {
          throw httpError(409, 'Slug already used');
        }
        tx.set(newRef, next);
        tx.delete(oldRef);
      } else {
        tx.set(oldRef, next);
      }
      return next;
    });
  },

  async deleteBySlug(slug: string): Promise<void> {
    await projectsCol().doc(slug).delete();
  },
};
