import type { Context } from 'koa';
import { ContactService } from '../services/contact.service.js';
import type { ContactRecord } from '../repositories/contact.repository.js';
import {
  parseContactPayload,
  parseContactStatus,
  parseReplyBody,
} from '../validators/contact.validator.js';

function toAdminMessage(r: ContactRecord) {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    message: r.message,
    createdAt: r.createdAt.toDate().toISOString(),
    status: r.status ?? 'new',
    replies: (r.replies ?? []).map((reply) => ({
      body: reply.body,
      sentAt: reply.sentAt.toDate().toISOString(),
    })),
  };
}

export const ContactController = {
  async submit(ctx: Context) {
    const { payload, isBot } = parseContactPayload(ctx.request.body);
    if (!isBot) await ContactService.submit(payload, ctx.request.ip ?? null);
    ctx.body = { ok: true };
  },

  async listAdmin(ctx: Context) {
    const records = await ContactService.list();
    ctx.body = {
      messages: records.map(toAdminMessage),
      emailConfigured: ContactService.emailConfigured(),
    };
  },

  async unreadCount(ctx: Context) {
    ctx.body = { count: await ContactService.unreadCount() };
  },

  async setStatus(ctx: Context) {
    const status = parseContactStatus(ctx.request.body);
    ctx.body = toAdminMessage(await ContactService.setStatus(ctx.params.id, status));
  },

  async reply(ctx: Context) {
    const body = parseReplyBody(ctx.request.body);
    ctx.body = toAdminMessage(await ContactService.reply(ctx.params.id, body));
  },

  async remove(ctx: Context) {
    await ContactService.remove(ctx.params.id);
    ctx.body = { ok: true };
  },
};
