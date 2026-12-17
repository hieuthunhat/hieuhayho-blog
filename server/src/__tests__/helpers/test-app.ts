import request from 'supertest';
import { buildApp } from '../../app.js';
import { COOKIE_NAME, signAdminToken } from '../../lib/jwt.js';

export function getTestApp() {
  return buildApp().callback();
}

/** A supertest agent that already carries a valid admin cookie. */
export function adminAgent() {
  return request.agent(getTestApp()).set('Cookie', `${COOKIE_NAME}=${signAdminToken()}`);
}
