import { test, expect } from 'vitest';
import request from 'supertest';
import { useReplicaSet } from './setup.js';
import { createApp } from '../src/app.js';
import { syncIndexes } from '../src/config/indexes.js';
import { User } from '../src/modules/users/user.model.js';
import { Session } from '../src/modules/auth/session.model.js';
import { Project } from '../src/modules/projects/project.model.js';
import { Task } from '../src/modules/tasks/task.model.js';
useReplicaSet();
const user = { name: 'Alex', email: 'Alex@example.org', passwordHash: 'test-only' };
test('ready with real replica set and repeatable indexes', async () => {
  await syncIndexes();
  await request(createApp({ LOG_LEVEL: 'silent', TRUST_PROXY_HOPS: 0, ALLOWED_ORIGINS: [] }))
    .get('/api/v1/health/ready')
    .expect(200);
  expect(await Task.collection.indexes()).toHaveLength(6);
  expect(await Session.collection.indexes()).toContainEqual(
    expect.objectContaining({ expireAfterSeconds: 0, key: { expiresAt: 1 } }),
  );
});
test('normalized unique users and hidden hash', async () => {
  const record = await User.create(user);
  expect((await User.findById(record.id)).passwordHash).toBeUndefined();
  await expect(User.create({ ...user, email: 'alex@example.org' })).rejects.toMatchObject({
    code: 11000,
  });
  await expect(new User({ ...user, timezone: 'Invalid/Zone' }).validate()).rejects.toThrow();
});
test('session TTL defaults, unique hashes and absolute cap', async () => {
  const data = { user: new User()._id, tokenHash: 'a'.repeat(64), userAgent: 'x'.repeat(300) };
  const s = await Session.create(data);
  expect(s.expiresAt - s.createdAt).toBe(604800000);
  expect(s.absoluteExpiresAt - s.createdAt).toBe(2592000000);
  expect(s.userAgent).toHaveLength(200);
  await expect(Session.create(data)).rejects.toMatchObject({ code: 11000 });
  s.expiresAt = new Date(+s.absoluteExpiresAt + 1);
  await expect(s.validate()).rejects.toThrow();
});
test('case insensitive project uniqueness per owner', async () => {
  const owner = new User()._id;
  await Project.create({ owner, name: ' Work ' });
  await expect(Project.create({ owner, name: 'work' })).rejects.toMatchObject({ code: 11000 });
  await Project.create({ owner: new User()._id, name: 'work' });
});
test('calendar dates and transaction rollback', async () => {
  const data = {
    owner: new User()._id,
    title: 'Example',
    dueDate: '2028-02-29',
    hasDueDate: true,
    priorityRank: 2,
  };
  await expect(new Task({ ...data, dueDate: '2027-02-29' }).validate()).rejects.toThrow();
  await expect(
    Task.db.transaction(async (session) => {
      await new Task(data).save({ session });
      throw new Error('rollback');
    }),
  ).rejects.toThrow('rollback');
  expect(await Task.countDocuments()).toBe(0);
});
