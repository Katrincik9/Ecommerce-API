import type { ErrorRequestHandler } from 'express';
import { ApiError } from '../errors/ApiError.js';
import { StorageError } from '../errors/StorageError.js';

export const errorHandler: ErrorRequestHandler = (error: unknown, request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ApiError) {
    response.status(error.status).json({
      error: { code: error.code, message: error.message },
    });
    return;
  }

  console.error('Request failed', {
    method: request.method,
    code: error instanceof StorageError ? error.code : 'INTERNAL_ERROR',
  });

  response.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
  });
};
