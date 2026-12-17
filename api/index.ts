import { buildApp } from '../server/src/app.js';

// Vercel Node functions expect a (req, res) handler; Koa exposes one via callback().
// vercel.json rewrites every /api/* request here; req.url keeps the original path,
// so the Koa routers match as usual.
export default buildApp().callback();
