import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof ZodError) {
    const issue = err.issues[0];
    const message = [issue.path.join('.'), issue.message].filter(Boolean).join(': ');
    res.status(400).json({ error: { code: 'VALIDATION', message } });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  // Express's own body parser errors, such as malformed JSON.
  if (err.expose && err.status < 500) {
    res.status(err.status).json({ error: { code: 'BAD_REQUEST', message: 'Invalid request body' } });
    return;
  }
  console.error(err);
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Something went wrong' } });
};
