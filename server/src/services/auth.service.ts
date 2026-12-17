import { isAdminEmail } from '../lib/admin.js';
import { devLoginEnabled } from '../lib/dev-login.js';
import { verifyGoogleIdToken, type GoogleIdentity } from '../lib/google-id-token.js';
import { httpError } from '../lib/http-error.js';
import { signAdminToken, verifyAdminToken } from '../lib/jwt.js';

export const AuthService = {
  async loginWithGoogle(credential: string): Promise<string> {
    let identity: GoogleIdentity;
    try {
      identity = await verifyGoogleIdToken(credential);
    } catch {
      throw httpError(401, 'Invalid Google credential');
    }
    if (!identity.emailVerified || !isAdminEmail(identity.email)) {
      throw httpError(403, 'This Google account is not allowed to access admin');
    }
    return signAdminToken();
  },

  /** Admin token without Google, for the emulator-backed local stack only. */
  loginForLocalDev(): string {
    if (!devLoginEnabled()) {
      throw httpError(404, 'Not found');
    }
    return signAdminToken();
  },

  verify(token: string | undefined): void {
    if (!token) {
      throw httpError(401, 'Not authenticated');
    }
    try {
      verifyAdminToken(token);
    } catch {
      throw httpError(401, 'Invalid or expired token');
    }
  },
};
