import jwt from 'jsonwebtoken';
import type { AppConfig } from '../config/config.js';

export class TokenService {
  constructor(
    private readonly config: Pick<AppConfig, 'jwtSecret' | 'jwtAccessTtlSeconds'>,
  ) { }

  sign(userId: string): string {
    if (userId.trim() === '') {
      throw new Error('Token subject must be a nonempty user ID.');
    }

    return jwt.sign({}, this.config.jwtSecret, {
      algorithm: 'HS256',
      subject: userId,
      expiresIn: this.config.jwtAccessTtlSeconds,
    });
  }

  verify(token: string): { userId: string } | undefined {
    try {
      const payload = jwt.verify(token, this.config.jwtSecret, { algorithms: ['HS256'] });

      if (
        typeof payload === 'string' ||
        typeof payload.sub !== 'string' || !payload.sub.trim() ||
        typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)
      ) {
        return undefined;
      }

      return { userId: payload.sub };
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        return undefined;
      }
      throw error;
    }
  }
}