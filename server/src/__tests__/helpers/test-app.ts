import request from 'supertest';
import { buildApp } from '../../app.js';
import { COOKIE_NAME, signAdminToken } from '../../lib/jwt.js';

export function getTestApp() {
  const app = buildApp();
  // Mirror api/index.ts (Vercel): trust X-Forwarded-For so ctx.request.ip is the client IP.
  app.proxy = true;
  return app.callback();
}

/** A supertest agent that already carries a valid admin cookie. */
export function adminAgent() {
  return request.agent(getTestApp()).set('Cookie', `${COOKIE_NAME}=${signAdminToken()}`);
}
