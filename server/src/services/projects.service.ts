import { Timestamp } from 'firebase-admin/firestore';
import { ProjectsRepository } from '../repositories/projects.repository.js';
import { getGithubRepo, type GithubRepoInfo } from '../lib/github.js';
import type { ProjectDoc, ProjectInput } from '../types.js';

export type ProjectWithGithub = ProjectDoc & { github: GithubRepoInfo | null };

/** Work experience first, then `order` ascending, then newest start first. */
export function compareProjects(a: ProjectDoc, b: ProjectDoc): number {
  if (a.kind !== b.kind) return a.kind === 'work' ? -1 : 1;
  if (a.order !== b.order) return a.order - b.order;
  return b.startDate.localeCompare(a.startDate);
}

export const ProjectsService = {
  async listAll(): Promise<ProjectDoc[]> {
    const docs = await ProjectsRepository.findAll();
    return docs.sort(compareProjects);
  },

  async listPublic(): Promise<ProjectWithGithub[]> {
    const docs = (await ProjectsRepository.findAll()).filter((d) => d.visible);
    docs.sort(compareProjects);
    return Promise.all(
      docs.map(async (d) => ({
        ...d,
        github: d.githubRepo ? await getGithubRepo(d.githubRepo) : null,
      }))
    );
  },

  async create(input: ProjectInput): Promise<ProjectDoc> {
    const now = Timestamp.now();
    const doc: ProjectDoc = { ...input, createdAt: now, updatedAt: now };
    await ProjectsRepository.createUnique(doc);
    return doc;
  },

  update(oldSlug: string, input: ProjectInput): Promise<ProjectDoc> {
    const now = Timestamp.now();
    return ProjectsRepository.updateInTransaction(oldSlug, (prev) => ({
      ...input,
      createdAt: prev.createdAt,
      updatedAt: now,
    }));
  },

  remove: (slug: string) => ProjectsRepository.deleteBySlug(slug),
};
