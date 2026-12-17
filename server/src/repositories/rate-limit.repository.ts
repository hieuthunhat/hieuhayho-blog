import { db, rateLimitsCol } from '../lib/firestore.js';
import type { RateLimitDoc } from '../types.js';

export const RateLimitRepository = {
  /**
   * Count one hit against `key` in a fixed window of `windowMs`.
   * Returns false (and records nothing) once `max` hits are already in the window.
   * A Firestore transaction, so concurrent serverless instances share the counter.
   */
  consume(key: string, windowMs: number, max: number, now = Date.now()): Promise<boolean> {
    const ref = rateLimitsCol().doc(key);
    return db.runTransaction(async (tx) => {
      const current = (await tx.get(ref)).data() as RateLimitDoc | undefined;
      if (!current || now - current.windowStart >= windowMs) {
        tx.set(ref, { windowStart: now, count: 1 } satisfies RateLimitDoc);
        return true;
      }
      if (current.count >= max) return false;
      tx.update(ref, { count: current.count + 1 });
      return true;
    });
  },
};
