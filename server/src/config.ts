import { randomBytes } from 'node:crypto';
import { z } from 'zod';

const env = z
  .object({
    NODE_ENV: z.string().default('development'),
    PORT: z.coerce.number().default(4000),
    DATABASE_URL: z.string().min(1),
    DEMO_MODE: z.enum(['true', 'false']).default('false'),
    MONO_BASE_URL: z.url().default('https://api.withmono.com'),
    MONO_PUBLIC_KEY: z.string().trim().default(''),
    MONO_SECRET_KEY: z.string().trim().default(''),
    SESSION_SECRET: z
      .string()
      .default('')
      .transform((secret) => secret || randomBytes(32).toString('hex'))
      .pipe(z.string().min(32, 'must be at least 32 characters')),
  })
  .parse(process.env);

const hasKeys = env.MONO_PUBLIC_KEY !== '' && env.MONO_SECRET_KEY !== '';
const hasTestKeys = env.MONO_PUBLIC_KEY.startsWith('test_pk_') && env.MONO_SECRET_KEY.startsWith('test_sk_');
if (hasKeys && !hasTestKeys) console.warn('Mono: disabled (only sandbox test keys are accepted)');

export const config = {
  mono: hasTestKeys
    ? { baseUrl: env.MONO_BASE_URL, publicKey: env.MONO_PUBLIC_KEY, secretKey: env.MONO_SECRET_KEY }
    : null,
  isProduction: env.NODE_ENV === 'production',
  demoMode: env.DEMO_MODE === 'true',
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  sessionSecret: env.SESSION_SECRET,
};
