import { randomBytes } from 'crypto';
import type { Request } from 'express';

const STATE_COOKIE = 'navio_oauth_state';
const STATE_PATH = '/api/auth/google';
const STATE_MAX_AGE_MS = 10 * 60 * 1000;

type StoreCallback = (err: Error | null, state?: string) => void;
type VerifyCallback = (err: Error | null, ok: boolean, info?: any) => void;

// Ties the Google callback to the browser that started the sign-in
export class OAuthStateStore {
  constructor(private readonly secure: boolean) {}

  store(req: Request, callback: StoreCallback) {
    const state = randomBytes(24).toString('hex');
    req.res?.cookie(STATE_COOKIE, state, {
      httpOnly: true,
      secure: this.secure,
      sameSite: 'lax',
      path: STATE_PATH,
      maxAge: STATE_MAX_AGE_MS,
    });
    callback(null, state);
  }

  verify(req: Request, state: string, callback: VerifyCallback) {
    const expected = req.cookies?.[STATE_COOKIE];
    req.res?.clearCookie(STATE_COOKIE, { path: STATE_PATH });

    if (!expected || expected !== state) {
      callback(null, false, { message: 'Invalid OAuth state' });
      return;
    }
    callback(null, true, state);
  }
}
