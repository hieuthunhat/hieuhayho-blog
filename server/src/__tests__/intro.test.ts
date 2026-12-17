import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { Timestamp } from 'firebase-admin/firestore';
import { adminAgent, getTestApp } from './helpers/test-app.js';
import { siteCol } from '../lib/firestore.js';

const input = {
  slides: [
    { label: 'about', body: 'First slide.', image: '/intro/hanoi.jpg' },
    { label: 'work', body: 'Second slide.\n\nWith a second paragraph.', image: null },
  ],
  stats: [
    { label: 'production projects', value: '6' },
    { label: 'app store rating', value: '4.9★' },
  ],
};

describe('intro API', () => {
  it('GET /api/intro returns 404 while no intro is saved', async () => {
    const res = await request(getTestApp()).get('/api/intro');
    expect(res.status).toBe(404);
  });

  it('PUT /api/admin/intro requires the admin cookie', async () => {
    const res = await request(getTestApp()).put('/api/admin/intro').send(input);
    expect(res.status).toBe(401);
  });

  it('saves the intro and serves it publicly', async () => {
    const put = await adminAgent().put('/api/admin/intro').send(input);
    expect(put.status).toBe(200);
    expect(put.body).toMatchObject(input);
    expect(typeof put.body.updatedAt).toBe('string');

    const stored = (await siteCol().doc('intro').get()).data();
    expect(stored).toMatchObject(input);

    const get = await request(getTestApp()).get('/api/intro');
    expect(get.status).toBe(200);
    // Admin edits must reach the home page quickly, even on a quiet CDN edge.
    expect(get.headers['cache-control']).toBe('public, s-maxage=60, stale-while-revalidate=60');
    expect(get.body).toMatchObject(input);
  });

  it('GET /api/admin/intro needs the cookie, 404s when unset and is not CDN-cached', async () => {
    expect((await request(getTestApp()).get('/api/admin/intro')).status).toBe(401);
    expect((await adminAgent().get('/api/admin/intro')).status).toBe(404);
    await adminAgent().put('/api/admin/intro').send(input);
    const res = await adminAgent().get('/api/admin/intro');
    expect(res.body).toMatchObject(input);
    expect(res.headers['cache-control']).toBeUndefined();
  });

  it('trims text and allows no stats', async () => {
    const res = await adminAgent()
      .put('/api/admin/intro')
      .send({ slides: [{ label: ' about ', body: ' One \n\nTwo ' }], stats: [] });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      slides: [{ label: 'about', body: 'One \n\nTwo', image: null }],
      stats: [],
    });
  });

  it('ignores legacy heading and badge', async () => {
    const res = await adminAgent()
      .put('/api/admin/intro')
      .send({ ...input, heading: 'x', badge: 'y' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject(input);
    expect(res.body).not.toHaveProperty('heading');
    expect(res.body).not.toHaveProperty('badge');
    const stored = (await siteCol().doc('intro').get()).data();
    expect(stored).not.toHaveProperty('heading');
    expect(stored).not.toHaveProperty('badge');
  });

  it('drops stored legacy fields on read', async () => {
    const updatedAt = Timestamp.now();
    await siteCol().doc('intro').set({ ...input, heading: 'x', badge: 'y', updatedAt });
    const res = await request(getTestApp()).get('/api/intro');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ...input, updatedAt: updatedAt.toDate().toISOString() });
    expect(res.body).not.toHaveProperty('heading');
    expect(res.body).not.toHaveProperty('badge');
  });

  it.each([
    ['no slides', { ...input, slides: [] }, /slides/],
    ['slides that are not a list', { ...input, slides: 'hi' }, /slides/],
    ['more than 5 slides', { ...input, slides: Array(6).fill({ label: 'a', body: 'b' }) }, /slides/],
    ['a slide without a body', { ...input, slides: [{ label: 'a', body: ' ' }] }, /slides\[0\]/],
    ['a slide image that is not a URL or path', { ...input, slides: [{ label: 'a', body: 'b', image: 'hanoi.jpg' }] }, /slides\[0\]\.image/],
    ['a slide without a label', { ...input, slides: [{ label: '', body: 'b' }] }, /slides\[0\]/],
    ['more than 4 stats', { ...input, stats: Array(5).fill({ label: 'a', value: '1' }) }, /stats/],
    ['a stat without a value', { ...input, stats: [{ label: 'a', value: '' }] }, /stats/],
  ])('rejects %s with 400', async (_name, body, message) => {
    const res = await adminAgent().put('/api/admin/intro').send(body);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(message);
  });
});
