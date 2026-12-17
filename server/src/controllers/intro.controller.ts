import type { Context } from 'koa';
import { IntroService } from '../services/intro.service.js';
import { parseIntroInput } from '../validators/intro.validator.js';
import { toIso } from '../dto/posts.dto.js';
import type { IntroDoc } from '../types.js';

function toApiIntro({ updatedAt, ...rest }: IntroDoc) {
  return { ...rest, updatedAt: toIso(updatedAt)! };
}

export const IntroController = {
  async get(ctx: Context) {
    const intro = await IntroService.get();
    // Short CDN cache, short stale window: an admin edit shows on the home page
    // within ~2 minutes even on a quiet edge.
    ctx.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=60');
    ctx.body = toApiIntro(intro);
  },

  /** Same data without the CDN cache, so the admin form never loads a stale copy. */
  async getAdmin(ctx: Context) {
    ctx.body = toApiIntro(await IntroService.get());
  },

  async update(ctx: Context) {
    const input = parseIntroInput(ctx.request.body);
    ctx.body = toApiIntro(await IntroService.save(input));
  },
};
