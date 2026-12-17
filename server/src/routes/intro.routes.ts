import Router from '@koa/router';
import { IntroController } from '../controllers/intro.controller.js';
import { requireAdmin } from '../middleware/require-admin.js';

const router = new Router();

router.get('/api/intro', IntroController.get);
router.get('/api/admin/intro', requireAdmin, IntroController.getAdmin);
router.put('/api/admin/intro', requireAdmin, IntroController.update);

export default router;
