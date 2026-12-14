import { parseEnv } from '../src/config/env.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { syncIndexes } from '../src/config/indexes.js';
const env = parseEnv(process.env);
try {
  await connectDb(env);
  await syncIndexes();
  console.log('Required indexes created or already present');
} catch {
  console.error('Index setup failed. Check connectivity, permissions and index conflicts.');
  process.exitCode = 1;
} finally {
  await disconnectDb();
}
