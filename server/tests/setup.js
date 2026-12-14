import { beforeAll, afterAll } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { syncIndexes } from '../src/config/indexes.js';
export function useReplicaSet() {
  let replica;
  beforeAll(async () => {
    replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    await connectDb({ MONGODB_URI: replica.getUri('taskflow_test'), NODE_ENV: 'production' });
    await syncIndexes();
  }, 180000);
  afterAll(async () => {
    await disconnectDb();
    await replica?.stop();
  }, 30000);
}
