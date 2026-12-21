import express from 'express';
import type { Express, Router } from 'express';
import type { AppConfig } from './config/config.js';
import { AppError } from './errors/AppError.js';
import { createErrorHandler } from './middleware/errorHandler.js';
import type { ErrorLogger } from './middleware/errorHandler.js';

interface AppDependencies {
  routes?: Router;
  logger?: ErrorLogger;
}

export function createApp(config: AppConfig, dependencies: AppDependencies = {}): Express {
  const app = express();
  app.set('env', config.nodeEnv);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  if (dependencies.routes !== undefined) {
    app.use(dependencies.routes);
  }

  app.use((_request, _response, next) => {
    next(new AppError('NOT_FOUND', 'Route not found'));
  });
  app.use(createErrorHandler(dependencies.logger));
  return app;
}
