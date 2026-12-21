import { isAbsolute, resolve } from 'node:path';

export interface AppConfig {
  readonly nodeEnv: 'development' | 'test' | 'production';
  readonly port: number;
  readonly dataDir: string;
  readonly jwtSecret: string;
  readonly jwtIssuer: string;
  readonly jwtAudience: string;
  readonly jwtAccessTtlSeconds: number;
}

function requiredText(value: string | undefined, variable: string): string {
  const text = value?.trim();
  if (!text) {
    throw new Error(`${variable} must be nonblank.`);
  }
  return text;
}

function parsePositiveInteger(
  value: string,
  variable: string,
  maximum = Number.MAX_SAFE_INTEGER,
): number {
  const parsed = Number(value);
  if (!/^[0-9]+$/.test(value) || !Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw new Error(`${variable} must be an integer from 1 through ${maximum}.`);
  }
  return parsed;
}

export function loadConfig(
  env: NodeJS.ProcessEnv = process.env,
  baseDirectory: string = process.cwd(),
): AppConfig {
  const nodeEnv = env.NODE_ENV ?? 'development';
  if (nodeEnv !== 'development' && nodeEnv !== 'test' && nodeEnv !== 'production') {
    throw new Error('NODE_ENV must be development, test or production.');
  }

  const port = parsePositiveInteger(env.PORT ?? '3000', 'PORT', 65535);
  const jwtAccessTtlSeconds = parsePositiveInteger(
    env.JWT_ACCESS_TTL_SECONDS ?? '900',
    'JWT_ACCESS_TTL_SECONDS',
  );
  const jwtSecret = env.JWT_SECRET;
  if (jwtSecret === undefined || !/^[a-fA-F0-9]{64}$/.test(jwtSecret)) {
    throw new Error('JWT_SECRET must contain 32 random bytes encoded as 64 hexadecimal characters.');
  }
  const jwtIssuer = requiredText(env.JWT_ISSUER, 'JWT_ISSUER');
  const jwtAudience = requiredText(env.JWT_AUDIENCE, 'JWT_AUDIENCE');

  const dataDir = env.DATA_DIR ?? 'src/data';
  if (dataDir.trim() === '') {
    throw new Error('DATA_DIR must specify a writable data directory.');
  }
  if (nodeEnv === 'production' && !isAbsolute(dataDir)) {
    throw new Error('DATA_DIR must be an absolute path in production.');
  }

  return {
    nodeEnv,
    port,
    dataDir: resolve(baseDirectory, dataDir),
    jwtSecret,
    jwtIssuer,
    jwtAudience,
    jwtAccessTtlSeconds,
  };
}
