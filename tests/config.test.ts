import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/config.js';

function validEnvironment(): NodeJS.ProcessEnv {
  return {
    JWT_SECRET: randomBytes(32).toString('hex'),
    JWT_ISSUER: 'test-issuer',
    JWT_AUDIENCE: 'test-audience',
  };
}

describe('startup configuration', () => {
  it('resolves defaults relative to the supplied working directory', () => {
    const base = resolve('test-working-directory');
    const config = loadConfig(validEnvironment(), base);
    expect(config).toMatchObject({
      nodeEnv: 'development',
      port: 3000,
      dataDir: resolve(base, 'src', 'data'),
      jwtAccessTtlSeconds: 900,
    });
  });

  it('accepts numeric boundaries and normalizes issuer/audience whitespace', () => {
    const config = loadConfig({
      ...validEnvironment(),
      PORT: '65535',
      JWT_ACCESS_TTL_SECONDS: String(Number.MAX_SAFE_INTEGER),
      JWT_ISSUER: ' issuer ',
      JWT_AUDIENCE: ' audience ',
    });
    expect(config.port).toBe(65535);
    expect(config.jwtAccessTtlSeconds).toBe(Number.MAX_SAFE_INTEGER);
    expect(config.jwtIssuer).toBe('issuer');
    expect(config.jwtAudience).toBe('audience');
    expect(loadConfig({ ...validEnvironment(), PORT: '1' }).port).toBe(1);
    expect(
      loadConfig({ ...validEnvironment(), JWT_ACCESS_TTL_SECONDS: '1' }).jwtAccessTtlSeconds,
    ).toBe(1);
  });

  it.each(['', '0', '-1', '+1', '1.5', '1e3', '3000abc', ' 3000', '65536'])(
    'rejects malformed or out-of-range PORT %j',
    (value) => {
      expect(() => loadConfig({ ...validEnvironment(), PORT: value })).toThrow(/PORT/);
    },
  );

  it.each(['', '0', '-1', '1.5', '1e3', '60s', '9007199254740992'])(
    'rejects invalid JWT_ACCESS_TTL_SECONDS %j',
    (value) => {
      expect(() =>
        loadConfig({ ...validEnvironment(), JWT_ACCESS_TTL_SECONDS: value }),
      ).toThrow(/JWT_ACCESS_TTL_SECONDS/);
    },
  );

  it.each(['JWT_SECRET', 'JWT_ISSUER', 'JWT_AUDIENCE'])(
    'requires %s without disclosing configuration values',
    (variable) => {
      const env = validEnvironment();
      const secret = env.JWT_SECRET;
      delete env[variable];
      expect(() => loadConfig(env)).toThrow(Error);
      expect(() => loadConfig(env)).toThrow(variable);
      expect(() => loadConfig(env)).not.toThrow(secret);
    },
  );

  it.each(['JWT_ISSUER', 'JWT_AUDIENCE', 'DATA_DIR'])('rejects blank %s', (variable) => {
    expect(() => loadConfig({ ...validEnvironment(), [variable]: '   ' })).toThrow(variable);
  });

  it.each(['REPLACE_WITH_A_RANDOM_SECRET', 'not-a-secret', 'a'.repeat(63), 'z'.repeat(64)])(
    'rejects a malformed secret without echoing it',
    (secret) => {
      const read = () => loadConfig({ ...validEnvironment(), JWT_SECRET: secret });
      expect(read).toThrow(/JWT_SECRET/);
      expect(read).not.toThrow(secret);
    },
  );

  it('requires an explicit absolute production data path', () => {
    const env = { ...validEnvironment(), NODE_ENV: 'production' };
    expect(() => loadConfig(env)).toThrow(/DATA_DIR/);
    expect(() => loadConfig({ ...env, DATA_DIR: 'src/data' })).toThrow(/DATA_DIR/);
    const dataDir = resolve('persistent-test-data');
    expect(loadConfig({ ...env, DATA_DIR: dataDir }).dataDir).toBe(dataDir);
  });

  it('rejects an unsupported deployment environment', () => {
    expect(() => loadConfig({ ...validEnvironment(), NODE_ENV: 'prod' })).toThrow(/NODE_ENV/);
  });
});
