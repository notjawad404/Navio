export interface AuthUser {
  id: string;
  email: string;
}

export const SESSION_COOKIE = 'navio_session';
export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
