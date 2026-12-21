import express from 'express';
import type { Express, Router } from 'express';
import { AppError } from './errors/AppError.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp(routes?: Router): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  if (routes) {
    app.use(routes);
  }

  app.use((_request, _response, next) => {
    next(new AppError('NOT_FOUND', 'Route not found'));
  });
  app.use(errorHandler);
  return app;
}
