import nodemailer, { type Transporter } from 'nodemailer';

// Gmail SMTP with an App Password: sends from the owner's own Gmail, so replies
// land in (and are threaded by) that inbox. No custom domain needed.
let transporter: Transporter | null = null;

export function isMailerConfigured(): boolean {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

export type OutgoingMail = { to: string; subject: string; text: string; html?: string };

export async function sendMail(mail: OutgoingMail): Promise<void> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error('Gmail is not configured');
  transporter ??= nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
  const fromName = process.env.MAIL_FROM_NAME ?? 'hieu.dev';
  await transporter.sendMail({ from: `"${fromName}" <${user}>`, ...mail });
}
