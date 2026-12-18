import { createHash } from 'node:crypto';
import { Timestamp } from 'firebase-admin/firestore';
import { escapeHtml, INK, markdownToEmailHtml, markdownToPlainText } from '../lib/email-html.js';
import { httpError } from '../lib/http-error.js';
import { isMailerConfigured, sendMail } from '../lib/mailer.js';
import { ContactRepository, type ContactRecord } from '../repositories/contact.repository.js';
import { RateLimitRepository } from '../repositories/rate-limit.repository.js';
import type { ContactPayload, ContactStatus } from '../types.js';

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 3;

/** Hash the IP so the rate-limit doc ids don't store raw addresses. */
const rateKey = (ip: string | null) =>
  `contact_${createHash('sha256').update(ip ?? 'unknown').digest('hex').slice(0, 32)}`;

const quoteHeader = (record: ContactRecord) =>
  `On ${record.createdAt.toDate().toUTCString()}, ${record.name} wrote:`;

/** The reply (Markdown from the admin editor) as an email, with their message quoted below. */
function replyMail(record: ContactRecord, body: string): { text: string; html: string } {
  const quoted = record.message
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n');
  const text = `${markdownToPlainText(body)}\n\n${quoteHeader(record)}\n${quoted}\n`;
  const html =
    `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:${INK}">` +
    markdownToEmailHtml(body) +
    `<p style="margin:24px 0 8px;color:#64748b;font-size:13px">${escapeHtml(quoteHeader(record))}</p>` +
    `<blockquote style="margin:0;padding:0 0 0 12px;border-left:3px solid #cbd5e1;color:#475569;white-space:pre-wrap">${escapeHtml(record.message)}</blockquote>` +
    `</div>`;
  return { text, html };
}

async function getOr404(id: string): Promise<ContactRecord> {
  const record = await ContactRepository.findById(id);
  if (!record) throw httpError(404, 'Message not found');
  return record;
}

export const ContactService = {
  async submit(payload: ContactPayload, ip: string | null): Promise<void> {
    const allowed = await RateLimitRepository.consume(rateKey(ip), RATE_WINDOW_MS, RATE_MAX);
    if (!allowed) {
      throw httpError(429, 'Too many messages in a short time. Try again in a few minutes.');
    }
    await ContactRepository.create({
      ...payload,
      createdAt: Timestamp.now(),
      ip,
      status: 'new',
      replies: [],
    });
  },

  list: (): Promise<ContactRecord[]> => ContactRepository.findAllDesc(),

  unreadCount: (): Promise<number> => ContactRepository.countUnread(),

  emailConfigured: (): boolean => isMailerConfigured(),

  async setStatus(id: string, status: ContactStatus): Promise<ContactRecord> {
    await getOr404(id);
    await ContactRepository.setStatus(id, status);
    return getOr404(id);
  },

  async reply(id: string, body: string): Promise<ContactRecord> {
    const record = await getOr404(id);
    if (!isMailerConfigured()) {
      throw httpError(
        503,
        'Email sending is not set up: add GMAIL_USER and GMAIL_APP_PASSWORD to the server env, or reply from your mail app'
      );
    }
    try {
      await sendMail({
        to: record.email,
        subject: 'Re: your message on hieu.dev',
        ...replyMail(record, body),
      });
    } catch (e) {
      throw httpError(502, `Couldn't send the email: ${(e as Error).message}`);
    }
    await ContactRepository.appendReply(id, { body, sentAt: Timestamp.now() });
    return getOr404(id);
  },

  async remove(id: string): Promise<void> {
    await getOr404(id);
    await ContactRepository.delete(id);
  },
};
