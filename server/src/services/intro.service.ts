import { Timestamp } from 'firebase-admin/firestore';
import { IntroRepository } from '../repositories/intro.repository.js';
import { httpError } from '../lib/http-error.js';
import type { IntroDoc, IntroInput } from '../types.js';

export const IntroService = {
  async get(): Promise<IntroDoc> {
    const doc = await IntroRepository.find();
    if (!doc) throw httpError(404, 'Intro not set');
    return doc;
  },

  async save(input: IntroInput): Promise<IntroDoc> {
    const doc: IntroDoc = { ...input, updatedAt: Timestamp.now() };
    await IntroRepository.save(doc);
    return doc;
  },
};
