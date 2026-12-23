import type { ErrorRequestHandler } from 'express';
import { ApiError } from '../errors/ApiError.js';
import { StorageError } from '../errors/StorageError.js';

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

  let apiError = error instanceof ApiError ? error : undefined;
  if (isParserError(error, 'entity.parse.failed', 400)) {
    apiError = new ApiError('VALIDATION_ERROR', 'Malformed JSON request body');
  } else if (isParserError(error, 'entity.too.large', 413)) {
    apiError = new ApiError('PAYLOAD_TOO_LARGE', 'JSON request body exceeds 16 KiB');
  }

  if (!apiError) {
    console.error('Unexpected request failure', {
      method: request.method,
      code: error instanceof StorageError ? error.code : 'INTERNAL_ERROR',
    });
    response.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    });
    return;
  }

  response.status(apiError.status).json({
    error: { code: apiError.code, message: apiError.message },
  });
};
