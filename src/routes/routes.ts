import { Router } from 'express';

export function createRoutes(): Router {
  const router = Router();

  router.post('/auth/login', (_request, _response, next) => next());
  router.get('/products', (_request, _response, next) => next());

  router.get('/cart', (_request, _response, next) => next());
  router.put('/cart', (_request, _response, next) => next());
  router.delete('/cart', (_request, _response, next) => next());

  router.get('/admin/catalogue-settings', (_request, _response, next) => next());
  router.patch('/admin/catalogue-settings', (_request, _response, next) => next());

  return router;
}
