import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { getTestApp } from './helpers/test-app.js';
import { COOKIE_NAME } from '../lib/jwt.js';
import { devLoginEnabled } from '../lib/dev-login.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('devLoginEnabled', () => {
  it('is on only against the emulator outside production and Vercel', () => {
    expect(devLoginEnabled({ FIRESTORE_EMULATOR_HOST: 'localhost:8080', NODE_ENV: 'development' })).toBe(true);
    expect(devLoginEnabled({ NODE_ENV: 'development' })).toBe(false);
    expect(devLoginEnabled({ FIRESTORE_EMULATOR_HOST: 'localhost:8080', NODE_ENV: 'production' })).toBe(false);
    expect(devLoginEnabled({ FIRESTORE_EMULATOR_HOST: 'localhost:8080', VERCEL: '1' })).toBe(false);
  });
});

describe('POST /api/auth/dev', () => {
  it('signs in as admin on the emulator stack', async () => {
    const agent = request.agent(getTestApp());
    const res = await agent.post('/api/auth/dev');
    expect(res.status).toBe(200);
    const setCookie = res.headers['set-cookie']?.[0] ?? '';
    expect(setCookie).toMatch(new RegExp(`^${COOKIE_NAME}=`));
    expect(setCookie.toLowerCase()).toContain('httponly');
    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body).toEqual({ admin: true });
  });

  it('is 404 and sets no cookie when the API uses real Firestore', async () => {
    vi.stubEnv('FIRESTORE_EMULATOR_HOST', '');
    const res = await request(getTestApp()).post('/api/auth/dev');
    expect(res.status).toBe(404);
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('is 404 on Vercel even with an emulator host set', async () => {
    vi.stubEnv('VERCEL', '1');
    const res = await request(getTestApp()).post('/api/auth/dev');
    expect(res.status).toBe(404);
  });

  it('is 404 in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const res = await request(getTestApp()).post('/api/auth/dev');
    expect(res.status).toBe(404);
  });
});
