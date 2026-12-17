import { toIso } from './posts.dto.js';
import type { GithubRepoInfo } from '../lib/github.js';
import type { ProjectDoc, ProjectInput } from '../types.js';

export type ApiProject = ProjectInput & {
  createdAt: string;
  updatedAt: string;
  github?: GithubRepoInfo | null;
};

export function toApiProject(doc: ProjectDoc & { github?: GithubRepoInfo | null }): ApiProject {
  const { createdAt, updatedAt, ...rest } = doc;
  return {
    ...rest,
    // Projects saved before images existed have no field.
    image: rest.image ?? null,
    createdAt: toIso(createdAt)!,
    updatedAt: toIso(updatedAt)!,
  };
}
