import connectPg from 'connect-pg-simple';
import session from 'express-session';
import { config } from './config';

declare module 'express-session' {
  interface SessionData {
    userId: string;
  }
}

export const SESSION_COOKIE = 'mirror.sid';

const PgStore = connectPg(session);
export const sessionStore = new PgStore({ conString: config.databaseUrl });

export const sessionMiddleware = session({
  name: SESSION_COOKIE,
  store: sessionStore,
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  },
});
