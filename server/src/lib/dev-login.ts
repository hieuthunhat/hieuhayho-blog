/**
 * Local-dev admin sign-in (no Google). Allowed only when the API is talking to
 * the Firestore emulator — i.e. throwaway data — and never in a production or
 * Vercel runtime, so it cannot open the real admin.
 */
export function devLoginEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.FIRESTORE_EMULATOR_HOST) && env.NODE_ENV !== 'production' && !env.VERCEL;
}
