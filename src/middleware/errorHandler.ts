import type { ErrorRequestHandler } from 'express';
import { AppError } from '../errors/AppError.js';

function isParserError(error: unknown, type: string, status: number): boolean {
  return (
    error instanceof Error &&
    'type' in error &&
    error.type === type &&
    'status' in error &&
    error.status === status
  );
}

export const errorHandler: ErrorRequestHandler = (error: unknown, request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  let appError = error instanceof AppError ? error : undefined;
  if (isParserError(error, 'entity.parse.failed', 400)) {
    appError = new AppError('VALIDATION_ERROR', 'Malformed JSON request body');
  } else if (isParserError(error, 'entity.too.large', 413)) {
    appError = new AppError('PAYLOAD_TOO_LARGE', 'JSON request body exceeds 16 KiB');
  }

  if (!appError || appError.status >= 500) {
    console.error('Unexpected request failure', {
      method: request.method,
      code: appError?.code ?? 'INTERNAL_ERROR',
    });
    appError = new AppError('INTERNAL_ERROR', 'Internal server error');
  }

  response.status(appError.status).json({
    error: { code: appError.code, message: appError.message },
  });
};
