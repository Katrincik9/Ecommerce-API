import express from 'express';
import type { Express, Router } from 'express';
import type { AppConfig } from './config/config.js';
import { AppError } from './errors/AppError.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp(config: AppConfig, routes?: Router): Express {
  const app = express();
  app.set('env', config.nodeEnv);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  if (routes) {
    app.use(routes);
  }

  app.use((_request, _response, next) => {
    next(new AppError('NOT_FOUND', 'Route not found'));
  });
  app.use(errorHandler);
  return app;
}
