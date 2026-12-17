import { buildApp } from '../server/src/app.js';

// Vercel Node functions expect a (req, res) handler; Koa exposes one via callback().
// vercel.json rewrites every /api/* request here; req.url keeps the original path,
// so the Koa routers match as usual.
const app = buildApp();
// Vercel terminates TLS and forwards plain HTTP with X-Forwarded-Proto/-For.
// Trust them so ctx.secure is true (COOKIE_SECURE cookies can be set) and
// ctx.request.ip is the real client IP.
app.proxy = true;

export default app.callback();
