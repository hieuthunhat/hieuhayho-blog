import type { Context } from 'koa';
import { ProjectsService } from '../services/projects.service.js';
import { toApiProject } from '../dto/projects.dto.js';
import { parseProjectInput } from '../validators/projects.validator.js';
import { getGithubRepo, REPO_NAME_RE } from '../lib/github.js';
import { httpError } from '../lib/http-error.js';

export const ProjectsController = {
  async listPublic(ctx: Context) {
    const projects = await ProjectsService.listPublic();
    // Let Vercel's CDN absorb traffic (and keep us under GitHub's rate limit).
    ctx.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    ctx.body = projects.map(toApiProject);
  },

  async listAdmin(ctx: Context) {
    const projects = await ProjectsService.listAll();
    ctx.body = projects.map(toApiProject);
  },

  async create(ctx: Context) {
    const input = parseProjectInput(ctx.request.body);
    const created = await ProjectsService.create(input);
    ctx.status = 201;
    ctx.body = toApiProject(created);
  },

  async update(ctx: Context) {
    const input = parseProjectInput(ctx.request.body);
    const updated = await ProjectsService.update(ctx.params.slug, input);
    ctx.body = toApiProject(updated);
  },

  async remove(ctx: Context) {
    await ProjectsService.remove(ctx.params.slug);
    ctx.body = { ok: true };
  },

  async importDefaults(ctx: Context) {
    ctx.body = await ProjectsService.importDefaults();
  },

  async githubRepo(ctx: Context) {
    const name = String(ctx.query.name ?? '');
    if (!REPO_NAME_RE.test(name)) {
      throw httpError(400, 'name must look like owner/name');
    }
    const repo = await getGithubRepo(name);
    if (!repo) throw httpError(404, 'Repository not found');
    ctx.body = repo;
  },
};
