/** The only Google account allowed into /admin. */
export const ADMIN_EMAIL = 'hieunguyentrong520@gmail.com';

export function isAdminEmail(email: string): boolean {
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}
