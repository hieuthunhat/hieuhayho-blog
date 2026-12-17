import Router from '@koa/router';
import { ProjectsController } from '../controllers/projects.controller.js';
import { requireAdmin } from '../middleware/require-admin.js';

const router = new Router();

router.get('/api/projects', ProjectsController.listPublic);

router.get('/api/admin/projects', requireAdmin, ProjectsController.listAdmin);
router.post('/api/admin/projects', requireAdmin, ProjectsController.create);
router.post(
  '/api/admin/projects/import-defaults',
  requireAdmin,
  ProjectsController.importDefaults
);
router.put('/api/admin/projects/:slug', requireAdmin, ProjectsController.update);
router.delete('/api/admin/projects/:slug', requireAdmin, ProjectsController.remove);
router.get('/api/admin/github/repo', requireAdmin, ProjectsController.githubRepo);

export default router;
