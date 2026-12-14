import { createApp } from './app.js';
import { parseEnv } from './config/env.js';
import { createLogger } from './config/logger.js';
import { connectDb, disconnectDb } from './config/db.js';
const env = parseEnv(process.env);
const logger = createLogger(env.LOG_LEVEL);
let server;
let stopping = false;
async function shutdown(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  setTimeout(() => process.exit(1), 15000).unref();
  if (server) await new Promise((resolve) => server.close(resolve));
  try {
    await disconnectDb();
  } catch {
    process.exitCode = 1;
  }
}
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => shutdown(0));
process.on('unhandledRejection', () => {
  logger.fatal('Unhandled rejection');
  void shutdown(1);
});
try {
  await connectDb(env);
  if (!stopping) {
    server = createApp(env, logger).listen(env.PORT, () =>
      logger.info({ port: env.PORT }, 'API listening'),
    );
    server.on('error', () => {
      logger.error('Listener failed');
      void shutdown(1);
    });
  }
} catch {
  logger.error('API startup failed');
  await shutdown(1);
}
