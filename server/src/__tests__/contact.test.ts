import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { adminAgent, getTestApp } from './helpers/test-app.js';
import { contactCol } from '../lib/firestore.js';
import * as mailer from '../lib/mailer.js';

const valid = {
  name: 'Hieu',
  email: 'hi@hieu.dev',
  message: 'this message is at least ten characters long',
};

function post(body: object, ip = '203.0.113.7') {
  return request(getTestApp()).post('/api/contact').set('X-Forwarded-For', ip).send(body);
}

async function addMessage(fields: Record<string, unknown> = {}) {
  const ref = await contactCol().add({
    name: 'Ann',
    email: 'ann@example.com',
    message: 'hello there, I would like to work with you',
    createdAt: new Date('2026-12-01T10:00:00Z'),
    ip: null,
    ...fields,
  });
  return ref.id;
}

describe('POST /api/contact', () => {
  it('stores the message as new and returns ok', async () => {
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    const snap = await contactCol().get();
    expect(snap.size).toBe(1);
    const d = snap.docs[0].data();
    expect(d.name).toBe('Hieu');
    expect(d.email).toBe('hi@hieu.dev');
    expect(d.status).toBe('new');
    expect(d.replies).toEqual([]);
  });

  it('rejects empty email with 400', async () => {
    const res = await post({ ...valid, email: '' });
    expect(res.status).toBe(400);
  });

  it('rejects a malformed email with 400', async () => {
    const res = await post({ ...valid, email: 'not-an-email' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/email/i);
  });

  it('rejects messages shorter than 10 chars with 400', async () => {
    const res = await post({ ...valid, message: 'short' });
    expect(res.status).toBe(400);
  });

  it('answers ok but stores nothing when the honeypot field is filled', async () => {
    const res = await post({ ...valid, website: 'http://spam.example' });
    expect(res.status).toBe(200);
    expect((await contactCol().get()).size).toBe(0);
  });

  it('allows 3 messages per IP in 10 minutes, then answers 429', async () => {
    for (let i = 0; i < 3; i++) expect((await post(valid)).status).toBe(200);
    const res = await post(valid);
    expect(res.status).toBe(429);
    expect(res.body.message).toMatch(/try again/i);
    expect((await contactCol().get()).size).toBe(3);
    // Another client is not affected.
    expect((await post(valid, '198.51.100.9')).status).toBe(200);
  });
});

describe('admin contact inbox', () => {
  it('rejects every admin route without the admin cookie', async () => {
    const app = getTestApp();
    const id = await addMessage();
    const results = await Promise.all([
      request(app).get('/api/admin/contact-submissions'),
      request(app).get('/api/admin/contact-submissions/unread-count'),
      request(app).patch(`/api/admin/contact-submissions/${id}`).send({ status: 'read' }),
      request(app).post(`/api/admin/contact-submissions/${id}/reply`).send({ body: 'hi' }),
      request(app).delete(`/api/admin/contact-submissions/${id}`),
    ]);
    expect(results.map((r) => r.status)).toEqual([401, 401, 401, 401, 401]);
  });

  it('lists messages newest first; legacy docs without status read as new', async () => {
    await addMessage({ name: 'old' });
    await addMessage({ name: 'newer', createdAt: new Date('2026-12-02T10:00:00Z'), status: 'read', replies: [] });
    const res = await adminAgent().get('/api/admin/contact-submissions');
    expect(res.status).toBe(200);
    expect(res.body.emailConfigured).toBe(false);
    expect(res.body.messages.map((m: { name: string }) => m.name)).toEqual(['newer', 'old']);
    expect(res.body.messages[1]).toMatchObject({ status: 'new', replies: [], createdAt: '2026-12-01T10:00:00.000Z' });
    expect(res.body.messages[1]).not.toHaveProperty('ip');
  });

  it('counts unread messages, including legacy docs without status', async () => {
    await addMessage();
    await addMessage({ status: 'new', replies: [] });
    await addMessage({ status: 'read', replies: [] });
    await addMessage({ status: 'replied', replies: [] });
    const res = await adminAgent().get('/api/admin/contact-submissions/unread-count');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
  });

  it('marks a message read and back to new', async () => {
    const id = await addMessage();
    const a = adminAgent();
    const res = await a.patch(`/api/admin/contact-submissions/${id}`).send({ status: 'read' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('read');
    expect((await contactCol().doc(id).get()).data()?.status).toBe('read');
    expect((await a.patch(`/api/admin/contact-submissions/${id}`).send({ status: 'new' })).body.status).toBe('new');
  });

  it('rejects an unknown status with 400 and a missing id with 404', async () => {
    const id = await addMessage();
    const a = adminAgent();
    expect((await a.patch(`/api/admin/contact-submissions/${id}`).send({ status: 'archived' })).status).toBe(400);
    expect((await a.patch('/api/admin/contact-submissions/nope').send({ status: 'read' })).status).toBe(404);
  });

  it('deletes a message', async () => {
    const id = await addMessage();
    const res = await adminAgent().delete(`/api/admin/contact-submissions/${id}`);
    expect(res.status).toBe(200);
    expect((await contactCol().doc(id).get()).exists).toBe(false);
  });
});

describe('POST /api/admin/contact-submissions/:id/reply', () => {
  let sendSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    process.env.GMAIL_USER = 'owner@gmail.com';
    process.env.GMAIL_APP_PASSWORD = 'app-password';
    sendSpy = vi.spyOn(mailer, 'sendMail').mockResolvedValue(undefined);
  });

  afterEach(() => {
    delete process.env.GMAIL_USER;
    delete process.env.GMAIL_APP_PASSWORD;
    sendSpy.mockRestore();
  });

  it('emails the sender, records the reply and marks the message replied', async () => {
    const id = await addMessage();
    const res = await adminAgent()
      .post(`/api/admin/contact-submissions/${id}/reply`)
      .send({ body: 'Thanks Ann, let us talk on Friday.' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('replied');
    expect(res.body.replies).toHaveLength(1);
    expect(res.body.replies[0].body).toBe('Thanks Ann, let us talk on Friday.');

    expect(sendSpy).toHaveBeenCalledTimes(1);
    const mail = sendSpy.mock.calls[0][0] as mailer.OutgoingMail;
    expect(mail.to).toBe('ann@example.com');
    expect(mail.text).toContain('Thanks Ann, let us talk on Friday.');
    expect(mail.text).toContain('> hello there, I would like to work with you');

    const stored = (await contactCol().doc(id).get()).data();
    expect(stored?.status).toBe('replied');
    expect(stored?.replies).toHaveLength(1);
  });

  it('sends the editor markdown as styled HTML with a plain-text part', async () => {
    const id = await addMessage({ message: 'a <b>bold</b> ask' });
    const body = [
      '## Plan',
      '',
      'Some **bold** and a <span data-color="red">warm</span> word with <mark data-color="yellow">light</mark>.',
      '',
      '- one',
      '- two',
      '',
      '<script>alert(1)</script>',
    ].join('\n');
    const res = await adminAgent().post(`/api/admin/contact-submissions/${id}/reply`).send({ body });
    expect(res.status).toBe(200);
    expect(res.body.replies[0].body).toBe(body);

    const mail = sendSpy.mock.calls[0][0] as mailer.OutgoingMail;
    expect(mail.html).toMatch(/<h2 style="[^"]+">Plan<\/h2>/);
    expect(mail.html).toContain('<strong>bold</strong>');
    expect(mail.html).toContain('<span style="color:#dc2626">warm</span>');
    expect(mail.html).toMatch(/<mark style="background:#fef08a[^"]*">light<\/mark>/);
    expect(mail.html).toMatch(/<li style="[^"]+">one<\/li>/);
    // raw HTML other than the palette tags is shown as text, never rendered
    expect(mail.html).not.toContain('<script>');
    expect(mail.html).toContain('&lt;script&gt;');
    // their message is quoted escaped
    expect(mail.html).toContain('a &lt;b&gt;bold&lt;/b&gt; ask');
    expect(mail.text).toContain('a warm word with light.');
    expect(mail.text).toContain('> a <b>bold</b> ask');
  });

  it('answers 503 and sends nothing when Gmail is not configured', async () => {
    delete process.env.GMAIL_APP_PASSWORD;
    const id = await addMessage();
    const res = await adminAgent().post(`/api/admin/contact-submissions/${id}/reply`).send({ body: 'hello' });
    expect(res.status).toBe(503);
    expect(res.body.message).toMatch(/GMAIL_APP_PASSWORD/);
    expect(sendSpy).not.toHaveBeenCalled();
    expect((await contactCol().doc(id).get()).data()?.replies).toBeUndefined();
  });

  it('rejects an empty reply with 400 and a missing message with 404', async () => {
    const id = await addMessage();
    const a = adminAgent();
    expect((await a.post(`/api/admin/contact-submissions/${id}/reply`).send({ body: '  ' })).status).toBe(400);
    expect((await a.post('/api/admin/contact-submissions/nope/reply').send({ body: 'hi' })).status).toBe(404);
    expect(sendSpy).not.toHaveBeenCalled();
  });

  it('does not record the reply when sending fails', async () => {
    sendSpy.mockRejectedValue(new Error('smtp down'));
    const id = await addMessage();
    const res = await adminAgent().post(`/api/admin/contact-submissions/${id}/reply`).send({ body: 'hello' });
    expect(res.status).toBe(502);
    expect((await contactCol().doc(id).get()).data()?.status).toBeUndefined();
  });
});
