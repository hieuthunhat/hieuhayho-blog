import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { contactCol } from '../lib/firestore.js';
import type { ContactDoc, ContactReply, ContactStatus } from '../types.js';

export type ContactRecord = ContactDoc & { id: string };

export const ContactRepository = {
  async create(doc: ContactDoc): Promise<void> {
    await contactCol().add(doc);
  },

  async findAllDesc(): Promise<ContactRecord[]> {
    const snap = await contactCol().orderBy('createdAt', 'desc').get();
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as ContactDoc) }));
  },

  async findById(id: string): Promise<ContactRecord | null> {
    const snap = await contactCol().doc(id).get();
    return snap.exists ? { id: snap.id, ...(snap.data() as ContactDoc) } : null;
  },

  /** Messages without a status predate the inbox and count as unread. */
  async countUnread(): Promise<number> {
    const [all, handled] = await Promise.all([
      contactCol().count().get(),
      contactCol().where('status', 'in', ['read', 'replied']).count().get(),
    ]);
    return all.data().count - handled.data().count;
  },

  async setStatus(id: string, status: ContactStatus): Promise<void> {
    await contactCol().doc(id).update({ status });
  },

  async appendReply(id: string, reply: ContactReply): Promise<void> {
    await contactCol()
      .doc(id)
      .update({ status: 'replied', replies: FieldValue.arrayUnion(reply) });
  },

  async delete(id: string): Promise<void> {
    await contactCol().doc(id).delete();
  },

  now: () => Timestamp.now(),
};
