import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { randomUUID } from 'node:crypto';
import { createLogger } from './config/logger.js';
import { originGuard } from './middleware/originGuard.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { health } from './modules/health/health.routes.js';

export function createApp(env, logger = createLogger(env.LOG_LEVEL)) {
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY_HOPS);
  app.set('query parser', 'simple');
  app.use((req, res, next) => {
    req.id = randomUUID();
    res.set('X-Request-Id', req.id);
    next();
  });
  app.use(
    pinoHttp({
      logger,
      wrapSerializers: false,
      serializers: {
        req: (r) => ({ id: r.id, method: r.method, ip: r.ip }),
        res: (r) => ({ statusCode: r.statusCode }),
        err: () => ({ message: 'Request failed' }),
      },
    }),
  );
  app.use(helmet());
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());
  app.use(originGuard(env.ALLOWED_ORIGINS));
  app.use('/api/v1/health', health);
  app.use(notFound, errorHandler);
  return app;
}
