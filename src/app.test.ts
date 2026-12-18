import { expect, it } from 'vitest';
import { criarApp } from './app.js';

it('GET /health responde ok', async () => {
  const app = criarApp({ logger: false });
  const r = await app.inject({ method: 'GET', url: '/health' });
  expect(r.statusCode).toBe(200);
  expect(r.json()).toEqual({ status: 'ok' });
});
