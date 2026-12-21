import type { ErrorRequestHandler } from 'express';
import { AppError } from '../errors/AppError.js';

export type ErrorLogger = Pick<Console, 'error'>;

function isParserError(error: unknown, type: string, status: number): boolean {
  return (
    error instanceof Error &&
    'type' in error &&
    error.type === type &&
    'status' in error &&
    error.status === status
  );
}

export function createErrorHandler(logger: ErrorLogger = console): ErrorRequestHandler {
  return (error: unknown, request, response, next) => {
    if (response.headersSent) {
      next(error);
      return;
    }

    if (isParserError(error, 'entity.parse.failed', 400)) {
      response.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Malformed JSON request body' },
      });
      return;
    }
    if (isParserError(error, 'entity.too.large', 413)) {
      response.status(413).json({
        error: { code: 'PAYLOAD_TOO_LARGE', message: 'JSON request body exceeds 16 KiB' },
      });
      return;
    }
    if (error instanceof AppError && error.status < 500) {
      response.status(error.status).json({
        error: { code: error.code, message: error.message },
      });
      return;
    }

    logger.error('Unexpected request failure', {
      method: request.method,
      code: error instanceof AppError ? error.code : 'INTERNAL_ERROR',
    });
    response.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    });
  };
}
