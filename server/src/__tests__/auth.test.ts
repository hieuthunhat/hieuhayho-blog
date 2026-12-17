import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import request from 'supertest';
import { adminAgent, getTestApp } from './helpers/test-app.js';
import { COOKIE_NAME } from '../lib/jwt.js';
import { ADMIN_EMAIL } from '../lib/admin.js';

import * as googleIdToken from '../lib/google-id-token.js';

// spyOn (not vi.mock): the suite runs with isolate:false, so a module another
// test file already loaded would not pick up a hoisted vi.mock.
let verifyMock: MockInstance<typeof googleIdToken.verifyGoogleIdToken>;

beforeEach(() => {
  verifyMock = vi.spyOn(googleIdToken, 'verifyGoogleIdToken');
});

afterEach(() => {
  verifyMock.mockRestore();
});

describe('POST /api/auth/google', () => {
  it('returns 200 + sets cookie when the admin Google account signs in', async () => {
    verifyMock.mockResolvedValue({ email: ADMIN_EMAIL, emailVerified: true });
    const res = await request(getTestApp())
      .post('/api/auth/google')
      .send({ credential: 'good-id-token' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(verifyMock).toHaveBeenCalledWith('good-id-token');
    const setCookie = res.headers['set-cookie']?.[0] ?? '';
    expect(setCookie).toMatch(new RegExp(`^${COOKIE_NAME}=`));
    expect(setCookie.toLowerCase()).toContain('httponly');
    expect(setCookie.toLowerCase()).toContain('samesite=strict');
  });

  it('accepts the admin email regardless of letter case', async () => {
    verifyMock.mockResolvedValue({ email: ADMIN_EMAIL.toUpperCase(), emailVerified: true });
    const res = await request(getTestApp()).post('/api/auth/google').send({ credential: 'x' });
    expect(res.status).toBe(200);
  });

  it('returns 403 for a valid Google account that is not the admin', async () => {
    verifyMock.mockResolvedValue({ email: 'someone@gmail.com', emailVerified: true });
    const res = await request(getTestApp()).post('/api/auth/google').send({ credential: 'x' });
    expect(res.status).toBe(403);
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('returns 403 when the admin email is not verified', async () => {
    verifyMock.mockResolvedValue({ email: ADMIN_EMAIL, emailVerified: false });
    const res = await request(getTestApp()).post('/api/auth/google').send({ credential: 'x' });
    expect(res.status).toBe(403);
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('returns 401 when the ID token fails verification', async () => {
    verifyMock.mockRejectedValue(new Error('Wrong recipient'));
    const res = await request(getTestApp()).post('/api/auth/google').send({ credential: 'bad' });
    expect(res.status).toBe(401);
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('returns 400 when credential is missing', async () => {
    const res = await request(getTestApp()).post('/api/auth/google').send({});
    expect(res.status).toBe(400);
    expect(verifyMock).not.toHaveBeenCalled();
  });

  it('no longer accepts email/password login', async () => {
    const res = await request(getTestApp())
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: 'anything' });
    expect(res.status).toBe(404);
  });
});

describe('GET /api/auth/me', () => {
  it('returns 401 without cookie', async () => {
    const res = await request(getTestApp()).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns { admin: true } with valid cookie', async () => {
    const res = await adminAgent().get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ admin: true });
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the cookie', async () => {
    const res = await adminAgent().post('/api/auth/logout');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    const setCookie = res.headers['set-cookie']?.[0] ?? '';
    expect(setCookie.toLowerCase()).toContain('expires=');
  });
});
