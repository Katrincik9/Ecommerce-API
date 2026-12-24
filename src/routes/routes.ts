import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { AuthController } from '../controllers/AuthController.js';

export function createRoutes(
  authController: AuthController,
  authenticate: RequestHandler,
): Router {
  const router = Router();

  router.post('/auth/login', authController.login);

  router.get('/products', (_request, _response, next) => next());

  router.get('/cart', authenticate, (_request, _response, next) => next());
  router.post('/cart/items', authenticate, (_request, _response, next) => next());
  router.patch('/cart/items/:productId', authenticate, (_request, _response, next) => next());
  router.delete('/cart', authenticate, (_request, _response, next) => next());

  router.get('/admin/catalogue-settings', authenticate, (_request, _response, next) => next());
  router.patch('/admin/catalogue-settings', authenticate, (_request, _response, next) => next());

  return router;
}
