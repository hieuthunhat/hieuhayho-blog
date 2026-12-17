import type { Context } from 'koa';
import { AuthService } from '../services/auth.service.js';
import { clearAuthCookie, setAuthCookie } from '../lib/cookies.js';
import { httpError } from '../lib/http-error.js';
import { COOKIE_NAME } from '../lib/jwt.js';

export const AuthController = {
  async google(ctx: Context) {
    const body = ctx.request.body as { credential?: unknown };
    const credential = typeof body?.credential === 'string' ? body.credential.trim() : '';
    if (!credential) {
      throw httpError(400, 'Google credential is required');
    }
    const token = await AuthService.loginWithGoogle(credential);
    setAuthCookie(ctx, token);
    ctx.body = { ok: true };
  },

  dev(ctx: Context) {
    setAuthCookie(ctx, AuthService.loginForLocalDev());
    ctx.body = { ok: true };
  },

  me(ctx: Context) {
    AuthService.verify(ctx.cookies.get(COOKIE_NAME));
    ctx.body = { admin: true };
  },

  logout(ctx: Context) {
    clearAuthCookie(ctx);
    ctx.body = { ok: true };
  },
};
