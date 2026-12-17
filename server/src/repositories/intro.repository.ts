import { siteCol } from '../lib/firestore.js';
import type { IntroDoc } from '../types.js';

const introRef = () => siteCol().doc('intro');

export const IntroRepository = {
  async find(): Promise<IntroDoc | null> {
    const snap = await introRef().get();
    return snap.exists ? (snap.data() as IntroDoc) : null;
  },

  async save(doc: IntroDoc): Promise<void> {
    await introRef().set(doc);
  },
};
