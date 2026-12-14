import { test, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createLogger } from '../src/config/logger.js';
import { parseEnv } from '../src/config/env.js';
const origin = 'http://localhost:5173';
const raw = {
  NODE_ENV: 'test',
  PORT: '5000',
  MONGODB_URI: 'mongodb://localhost/taskflow',
  ALLOWED_ORIGINS: origin,
  TRUST_PROXY_HOPS: '0',
  LOG_LEVEL: 'silent',
};
const env = parseEnv(raw);
const api = request(createApp(env));
test.each(Object.keys(raw))('reject missing %s', (key) => {
  expect(() => parseEnv({ ...raw, [key]: undefined })).toThrow(key);
});
test('reject malformed settings without exposing values', () => {
  expect(() =>
    parseEnv({
      ...raw,
      PORT: '65536',
      MONGODB_URI: 'private',
      TRUST_PROXY_HOPS: '-1',
      ALLOWED_ORIGINS: '*',
    }),
  ).toThrow(
    /^Invalid environment variables: PORT, MONGODB_URI, ALLOWED_ORIGINS, TRUST_PROXY_HOPS$/,
  );
});
test('live without a database, unavailable for traffic', async () => {
  const live = await api
    .get('/api/v1/health')
    .expect(200)
    .expect('X-Content-Type-Options', 'nosniff');
  expect(live.body).toEqual({ success: true, data: { status: 'ok' } });
  const ready = await api.get('/api/v1/health/ready').expect(503);
  expect(ready.body.error.code).toBe('DB_UNAVAILABLE');
  expect(live.headers['x-request-id']).toBeTruthy();
  expect(ready.headers['x-request-id']).not.toEqual(live.headers['x-request-id']);
});
const headers = {
  Origin: origin,
  'X-Requested-With': 'taskflow',
  'Content-Type': 'application/json',
};
test.each(Object.keys(headers))('requires %s on writes', async (key) => {
  const h = { ...headers };
  delete h[key];
  await api.delete('/unknown').set(h).expect(403);
});
test('safe JSON errors and request limits', async () => {
  await api.post('/unknown').set(headers).send('{').expect(400);
  await api
    .patch('/unknown')
    .set(headers)
    .send({ data: 'x'.repeat(10240) })
    .expect(413);
  const res = await api.delete('/unknown').set(headers).expect(404);
  expect(res.body.error.code).toBe('NOT_FOUND');
});
test('trusted hop count controls logged IP, request secrets excluded', async () => {
  for (const hops of [0, 1]) {
    let logs = '';
    const app = createApp(
      { ...env, TRUST_PROXY_HOPS: hops },
      createLogger('info', {
        write: (s) => {
          logs += s;
        },
      }),
    );
    await request(app)
      .post('/unknown?key=private')
      .set(headers)
      .set('X-Forwarded-For', '192.0.2.3')
      .set('Cookie', 'key=private')
      .set('Authorization', 'private')
      .send({ password: 'private' })
      .expect(404);
    expect(logs).not.toContain('private');
    expect(logs.includes('192.0.2.3')).toBe(hops === 1);
  }
});
