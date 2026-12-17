import { siteCol } from '../lib/firestore.js';
import type { IntroDoc } from '../types.js';

const introRef = () => siteCol().doc('intro');

export const IntroRepository = {
  async find(): Promise<IntroDoc | null> {
    const snap = await introRef().get();
    if (!snap.exists) return null;
    const { slides, stats, updatedAt } = snap.data() as IntroDoc;
    return { slides, stats, updatedAt };
  },

  async save(doc: IntroDoc): Promise<void> {
    await introRef().set(doc);
  },
};
