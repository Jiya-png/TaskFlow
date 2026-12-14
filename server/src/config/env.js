import { z } from 'zod';
const origin = z.string().refine((value) => {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && url.origin === value;
  } catch {
    return false;
  }
});
const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']),
    PORT: z.string().regex(/^\d+$/).pipe(z.coerce.number().int().min(1).max(65535)),
    MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\/[^\s/]+(?:\/\S*)?$/),
    ALLOWED_ORIGINS: z
      .string()
      .transform((s) => s.split(',').map((v) => v.trim()))
      .pipe(z.array(origin).min(1)),
    TRUST_PROXY_HOPS: z.string().regex(/^\d+$/).pipe(z.coerce.number().int().nonnegative()),
    LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent']),
  })
  .refine(
    (e) => e.NODE_ENV !== 'production' || e.ALLOWED_ORIGINS.every((o) => o.startsWith('https://')),
    { path: ['ALLOWED_ORIGINS'] },
  );
export function parseEnv(input) {
  const result = schema.safeParse(input);
  if (!result.success)
    throw new Error(
      'Invalid environment variables: ' + result.error.issues.map((i) => i.path[0]).join(', '),
    );
  return result.data;
}
