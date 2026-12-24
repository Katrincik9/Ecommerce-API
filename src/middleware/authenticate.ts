import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../errors/ApiError.js';
import type { TokenService } from '../services/TokenService.js';

export interface AuthLocals {
  auth?: { userId: string };
}

export function createAuthenticate(tokenService: TokenService) {
  return (
    request: Request,
    response: Response<unknown, AuthLocals>,
    next: NextFunction,
  ): void => {
    const match = request.headers.authorization?.match(/^Bearer +(\S+)$/i);
    const token = match?.[1];

    const identity = token ? tokenService.verify(token) : undefined;

    if (!identity) {
      response.set('WWW-Authenticate', 'Bearer');
      throw new ApiError('UNAUTHORIZED', 'Authentication required');
    }

    response.locals.auth = identity;
    next();
  };
}
