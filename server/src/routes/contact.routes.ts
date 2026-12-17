import Router from '@koa/router';
import { ContactController } from '../controllers/contact.controller.js';
import { requireAdmin } from '../middleware/require-admin.js';

const router = new Router();
const admin = '/api/admin/contact-submissions';

router.post('/api/contact', ContactController.submit);
router.get(admin, requireAdmin, ContactController.listAdmin);
router.get(`${admin}/unread-count`, requireAdmin, ContactController.unreadCount);
router.patch(`${admin}/:id`, requireAdmin, ContactController.setStatus);
router.post(`${admin}/:id/reply`, requireAdmin, ContactController.reply);
router.delete(`${admin}/:id`, requireAdmin, ContactController.remove);

export default router;
