import { OAuth2Client } from 'google-auth-library';

export type GoogleIdentity = { email: string; emailVerified: boolean };

let client: OAuth2Client | null = null;

function getClientId(): string {
  // On Vercel one var serves both the client build and the API function.
  const id = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID;
  if (!id) {
    throw new Error('GOOGLE_CLIENT_ID (or VITE_GOOGLE_CLIENT_ID) must be set');
  }
  return id;
}

/** Verifies a Google Identity Services ID token (signature, expiry, audience, issuer). */
export async function verifyGoogleIdToken(idToken: string): Promise<GoogleIdentity> {
  const audience = getClientId();
  client ??= new OAuth2Client();
  const ticket = await client.verifyIdToken({ idToken, audience });
  const payload = ticket.getPayload();
  if (!payload?.email) {
    throw new Error('ID token has no email claim');
  }
  return { email: payload.email, emailVerified: payload.email_verified === true };
}
