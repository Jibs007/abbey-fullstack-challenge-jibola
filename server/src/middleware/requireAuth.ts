import type { RequestHandler } from 'express';
import { HttpError } from './errors';

export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.session.userId) throw new HttpError(401, 'UNAUTHENTICATED', 'Please log in');
  next();
};
