import { z } from 'zod';
import { config } from '../../config';
import { HttpError } from '../../middleware/errors';

const linkedSchema = z.object({ data: z.object({ id: z.string().min(1) }) });
const accountSchema = z.object({
  data: z.object({
    account: z.object({
      name: z.string().nullish(),
      account_number: z.string().nullish(),
      currency: z.string().nullish(),
      balance: z.number().nullish(),
      type: z.string().nullish(),
      institution: z.object({ name: z.string().nullish() }).nullish(),
    }),
    meta: z.object({ data_status: z.string(), retrieved_data: z.array(z.string()).nullish() }),
  }),
});
const transactionsSchema = z.object({
  data: z
    .array(
      z.object({
        id: z.string().min(1),
        narration: z.string(),
        amount: z.number().int().nonnegative(),
        type: z.enum(['debit', 'credit']),
        date: z.coerce.date(),
        category: z.string().nullish(),
      }),
    )
    .nullish(),
});

const unavailable = () =>
  new HttpError(502, 'BANK_UNAVAILABLE', 'Bank data is temporarily unavailable. Please try again.');

async function request<T>(schema: z.ZodType<T>, method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  if (!config.mono) throw new HttpError(503, 'MONO_DISABLED', 'Bank linking is not configured');
  let res: Response;
  let json: unknown;
  try {
    res = await fetch(`${config.mono.baseUrl}/v2/accounts${path}`, {
      method,
      headers: { 'mono-sec-key': config.mono.secretKey, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    json = await res.json();
  } catch (err) {
    console.error(`Mono ${method} failed: ${err instanceof Error ? err.name : 'unknown error'}`);
    throw unavailable();
  }
  if (!res.ok) {
    console.error(`Mono ${method} answered ${res.status}`);
    if (res.status === 401 || res.status === 403) {
      throw new HttpError(502, 'MONO_MISCONFIGURED', 'The bank connection is misconfigured');
    }
    if (res.status < 500 && path === '/auth') {
      throw new HttpError(400, 'LINK_EXPIRED', 'That bank link has expired. Please link your bank again.');
    }
    throw unavailable();
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    console.error(`Mono ${method} sent an unexpected shape at ${parsed.error.issues[0].path.join('.')}`);
    throw unavailable();
  }
  return parsed.data;
}

const at = (id: string, rest = '') => `/${encodeURIComponent(id)}${rest}`;

export const mono = {
  exchange: async (code: string) => (await request(linkedSchema, 'POST', '/auth', { code })).data.id,
  account: async (id: string) => (await request(accountSchema, 'GET', at(id))).data,
  transactions: async (id: string) =>
    (await request(transactionsSchema, 'GET', at(id, '/transactions?paginate=false'))).data ?? [],
  unlink: async (id: string) => {
    await request(z.unknown(), 'POST', at(id, '/unlink'));
  },
};
