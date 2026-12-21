import { randomBytes } from 'node:crypto';
import { Server } from 'node:net';
import { Router } from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/config.js';
import { AppError } from '../src/errors/AppError.js';
import type { AppErrorCode } from '../src/errors/AppError.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const config = loadConfig({
  NODE_ENV: 'test',
  JWT_SECRET: randomBytes(32).toString('hex'),
  JWT_ISSUER: 'test-issuer',
  JWT_AUDIENCE: 'test-audience',
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('application foundation', () => {
  it('does not open a socket when imported or created', async () => {
    const listen = vi.spyOn(Server.prototype, 'listen');
    vi.resetModules();
    const { createApp: importedFactory } = await import('../src/app.js');
    importedFactory(config);
    expect(listen).not.toHaveBeenCalled();
  });

  it('returns a consistent error for unmatched paths', async () => {
    const response = await request(createApp(config)).get('/missing');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });

  it('parses JSON before invoking injected routes', async () => {
    const routes = Router();
    routes.post('/test-json', (req, res) => {
      res.json(req.body);
    });
    const response = await request(createApp(config, routes))
      .post('/test-json')
      .send({ value: 1 });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ value: 1 });
  });

  it('returns the standard 400 body for malformed JSON without echoing input', async () => {
    const routes = Router();
    const handler = vi.fn((_req, res) => res.sendStatus(204));
    routes.post('/test-json', handler);
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = await request(createApp(config, routes))
      .post('/test-json')
      .set('Content-Type', 'application/json')
      .send('{"password":"private-input",');
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'Malformed JSON request body' },
    });
    expect(handler).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });

  it('enforces the documented 16 KiB JSON limit', async () => {
    const app = createApp(config);
    const withinLimit = await request(app)
      .post('/missing')
      .send({ value: 'a'.repeat(16 * 1024 - 12) });
    expect(withinLimit.status).toBe(404);
    const oversized = await request(app)
      .post('/missing')
      .send({ value: 'a'.repeat(16 * 1024 - 11) });
    expect(oversized.status).toBe(413);
    expect(oversized.body).toEqual({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'JSON request body exceeds 16 KiB' },
    });
  });

  it.each<[AppErrorCode, number]>([
    ['VALIDATION_ERROR', 400],
    ['UNAUTHORIZED', 401],
    ['FORBIDDEN', 403],
    ['NOT_FOUND', 404],
  ])('maps %s to %i through an async route rejection', async (code, status) => {
    const routes = Router();
    routes.get('/test-error', async () => {
      await Promise.resolve();
      throw new AppError(code, 'Safe public message');
    });
    const response = await request(createApp(config, routes)).get('/test-error');
    expect(response.status).toBe(status);
    expect(response.body).toEqual({ error: { code, message: 'Safe public message' } });
  });

  it.each([
    new Error('private password and filesystem path'),
    new AppError('PERSISTENCE_ERROR', 'private password and filesystem path'),
  ])('hides unexpected and persistence error details from clients and logs', async (error) => {
    const routes = Router();
    routes.get('/test-error', async () => {
      throw error;
    });
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = await request(createApp(config, routes))
      .get('/test-error?password=private')
      .set('Authorization', 'Bearer private-token');
    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    });
    expect(logError).toHaveBeenCalledExactlyOnceWith('Unexpected request failure', {
      method: 'GET',
      code: error instanceof AppError ? error.code : 'INTERNAL_ERROR',
    });
  });

  it('delegates errors when headers have already been sent', async () => {
    const routes = Router();
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const next = vi.fn();
    const failure = new Error('late failure');
    routes.get('/test-stream', (req, res) => {
      res.write('partial response');
      errorHandler(failure, req, res, next);
      res.end();
    });
    const response = await request(createApp(config, routes)).get('/test-stream');
    expect(response.text).toBe('partial response');
    expect(next).toHaveBeenCalledExactlyOnceWith(failure);
    expect(logError).not.toHaveBeenCalled();
  });
});
