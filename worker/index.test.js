// @vitest-environment node
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { beforeEach, expect, test } from 'vitest';
import worker from './index.js';

let env;
const call = (path, init) => worker.fetch(new Request(`https://example.com${path}`, init), env, {});
const views = async (mode) => (await call(`/api/portfolio-meta?mode=${mode}`)).json();

beforeEach(() => {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync('migrations/0001_views.sql', 'utf8'));
  env = { DB: { prepare: (sql) => ({ first: async () => db.prepare(sql).get() ?? null }) } };
});

test('increments the saved count and reads it without changing it', async () => {
  expect(await views('increment')).toEqual({ views: 390 });
  expect(await views('current')).toEqual({ views: 390 });
  expect(await views('increment')).toEqual({ views: 391 });
});

test('reports a database failure, unknown paths and other methods', async () => {
  env = { DB: { prepare: () => { throw new Error('down'); } } };
  expect((await call('/api/portfolio-meta')).status).toBe(502);
  expect((await call('/api/nope')).status).toBe(404);
  expect((await call('/api/portfolio-meta', { method: 'POST' })).status).toBe(405);
});
