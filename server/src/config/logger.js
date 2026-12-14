import pino from 'pino';
export const createLogger = (level, stream) =>
  pino(
    {
      level,
      redact: {
        paths: [
          'req.headers',
          'res.headers',
          'password',
          'currentPassword',
          'newPassword',
          'MONGODB_URI',
          'cookie',
          'authorization',
        ],
        remove: true,
      },
    },
    stream,
  );
