import { httpError } from '../lib/http-error.js';
import type { ContactPayload, ContactStatus } from '../types.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_MESSAGE = 5000;

export type ParsedContact = {
  payload: ContactPayload;
  /** The hidden `website` field is filled: a bot. Answer ok, store nothing. */
  isBot: boolean;
};

export function parseContactPayload(body: unknown): ParsedContact {
  const b = (body ?? {}) as Partial<ContactPayload> & { website?: unknown };
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const email = typeof b.email === 'string' ? b.email.trim() : '';
  const message = typeof b.message === 'string' ? b.message.trim() : '';

  if (!name || !email || message.length < 10) {
    throw httpError(400, 'Name, email, and a message of 10+ chars are required');
  }
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    throw httpError(400, 'Enter a valid email address so I can reply');
  }
  if (name.length > 100 || message.length > MAX_MESSAGE) {
    throw httpError(400, `Keep the name under 100 and the message under ${MAX_MESSAGE} characters`);
  }
  const isBot = typeof b.website === 'string' && b.website.trim() !== '';
  return { payload: { name, email, message }, isBot };
}

export function parseContactStatus(body: unknown): Exclude<ContactStatus, 'replied'> {
  const status = (body as { status?: unknown } | null)?.status;
  if (status !== 'new' && status !== 'read') {
    throw httpError(400, "Status must be 'new' or 'read'");
  }
  return status;
}

export function parseReplyBody(body: unknown): string {
  const text = (body as { body?: unknown } | null)?.body;
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (!trimmed) throw httpError(400, 'Write a reply before sending');
  if (trimmed.length > MAX_MESSAGE) {
    throw httpError(400, `Keep the reply under ${MAX_MESSAGE} characters`);
  }
  return trimmed;
}
