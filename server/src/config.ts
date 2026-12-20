import { z } from 'zod';

const env = z
  .object({
    NODE_ENV: z.string().default('development'),
    PORT: z.coerce.number().default(4000),
    DATABASE_URL: z.string().min(1),
    DEMO_MODE: z.enum(['true', 'false']).default('false'),
    SESSION_SECRET: z.string().min(32, 'must be at least 32 characters'),
  })
  .parse(process.env);

export const config = {
  isProduction: env.NODE_ENV === 'production',
  demoMode: env.DEMO_MODE === 'true',
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  sessionSecret: env.SESSION_SECRET,
};
