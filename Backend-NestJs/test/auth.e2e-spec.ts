import request from 'supertest';
import {
  createTestApp,
  createUser,
  FRONTEND_URL,
  PASSWORD,
  PNG,
  post,
  signIn,
  type TestApp,
} from './setup.js';

describe('Auth and profile (e2e)', () => {
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('reports health', () =>
    http()
      .get('/api/health')
      .expect(200, { status: 'ok', service: 'navio-api' }));

  it('signs up with a photo, verifies, signs in and signs out', async () => {
    const email = 'flow@example.com';
    await http()
      .post('/api/auth/register')
      .field({ name: ' Flow ', email: 'Flow@Example.com', password: PASSWORD })
      .attach('file', PNG, { filename: 'me.png', contentType: 'image/png' })
      .expect(201, { email });

    const early = await post(t, '/auth/login', { email, password: PASSWORD });
    expect(early.status).toBe(403);
    expect(early.body.code).toBe('EMAIL_NOT_VERIFIED');

    const code = t.codes.get(`verify:${email}`);
    const verify = { email, code, password: PASSWORD };
    await post(t, '/auth/verify-email', { email, code }).expect(400);
    await post(t, '/auth/verify-email', verify).expect(204);
    await post(t, '/auth/verify-email', verify).expect(400);

    const login = await post(t, '/auth/login', { email, password: PASSWORD });
    const [setCookie] = login.get('Set-Cookie')!;
    expect(setCookie).toMatch(/HttpOnly/);
    expect(setCookie).toMatch(/SameSite=Lax/);
    expect(login.body).toMatchObject({
      name: 'Flow',
      email,
      hasPassword: true,
    });
    expect(login.body.passwordHash).toBeUndefined();

    const cookie = setCookie.split(';')[0];
    const me = await http().get('/api/auth/me').set('Cookie', cookie);
    expect(me.body).toEqual(login.body);

    const avatar = await http().get(me.body.picture).expect(200);
    expect(avatar.headers['content-type']).toBe('image/png');
    expect(avatar.body).toEqual(PNG);

    const logout = await post(t, '/auth/logout').expect(204);
    expect(logout.get('Set-Cookie')![0]).toMatch(/navio_session=;/);
  });

  it('rejects weak passwords and object injection', async () => {
    const base = { name: 'A', email: 'weak@example.com' };
    for (const password of ['password123', 'Short#1', { $gt: '' }]) {
      await post(t, '/auth/register', { ...base, password }).expect(400);
    }
    await post(t, '/auth/login', {
      email: { $gt: '' },
      password: PASSWORD,
    }).expect(400);
  });

  it('refuses to register a verified email again', async () => {
    await createUser(t, 'taken@example.com');
    await post(t, '/auth/register', {
      name: 'B',
      email: 'taken@example.com',
      password: PASSWORD,
    }).expect(409);
  });

  it('keeps the password of whoever enters the code, not the last sign-up', async () => {
    const email = 'owner@example.com';
    const stranger = 'Stranger#2026';
    await post(t, '/auth/register', {
      name: 'Owner',
      email,
      password: PASSWORD,
    }).expect(201);
    await post(t, '/auth/register', {
      name: 'Stranger',
      email,
      password: stranger,
    }).expect(201);

    await post(t, '/auth/verify-email', {
      email,
      code: t.codes.get(`verify:${email}`),
      password: PASSWORD,
    }).expect(204);

    await post(t, '/auth/login', { email, password: stranger }).expect(401);
    await signIn(t, email);
  });

  it('answers unknown email and wrong password the same way', async () => {
    await createUser(t, 'same@example.com');
    const wrong = await post(t, '/auth/login', {
      email: 'same@example.com',
      password: 'Wrong#2026',
    });
    const unknown = await post(t, '/auth/login', {
      email: 'nobody@example.com',
      password: 'Wrong#2026',
    });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it('limits sign-in attempts per email across addresses', async () => {
    const body = { email: 'limit@example.com', password: 'Wrong#2026' };
    for (let i = 0; i < 5; i++) await post(t, '/auth/login', body).expect(401);
    await post(t, '/auth/login', body).expect(429);
  });

  it('limits sign-in attempts per address across emails', async () => {
    const attempt = (i: number) =>
      post(
        t,
        '/auth/login',
        { email: `ip${i}@example.com`, password: 'Wrong#2026' },
        '10.9.9.9',
      );
    for (let i = 0; i < 5; i++) await attempt(i).expect(401);
    await attempt(5).expect(429);
  });

  it('kills a code after five wrong guesses', async () => {
    const email = 'guess@example.com';
    await post(t, '/auth/register', { name: 'G', email, password: PASSWORD });
    const code = t.codes.get(`verify:${email}`)!;
    const wrong = code === '000000' ? '111111' : '000000';

    const { CodesService } = await import('../src/auth/codes.service.js');
    const codes = t.app.get(CodesService);
    for (let i = 0; i < 5; i++) {
      expect(await codes.consume(email, 'verify', wrong)).toBe(false);
    }
    expect(await codes.consume(email, 'verify', code)).toBe(false);
  });

  it('expires codes through a TTL index', async () => {
    const indexes = await t.db.collection('authcodes').indexes();
    expect(indexes).toContainEqual(
      expect.objectContaining({ key: { expiresAt: 1 }, expireAfterSeconds: 0 }),
    );
  });

  it('resets a forgotten password without revealing unknown emails', async () => {
    const email = 'forgot@example.com';
    await createUser(t, email);
    await post(t, '/auth/forgot-password', { email: 'no@example.com' }).expect(
      204,
    );
    expect(t.codes.has('reset:no@example.com')).toBe(false);

    await post(t, '/auth/forgot-password', { email }).expect(204);
    await post(t, '/auth/reset-password', {
      email,
      code: t.codes.get(`reset:${email}`),
      password: 'Changed#2026',
    }).expect(204);
    await signIn(t, email, 'Changed#2026');
    await post(t, '/auth/login', { email, password: PASSWORD }).expect(401);
  });

  it('updates name, password and avatar', async () => {
    const email = 'profile@example.com';
    const cookie = await createUser(t, email);

    const renamed = await http()
      .patch('/api/users/me')
      .set('Cookie', cookie)
      .send({ name: 'New Name', email: 'other@example.com' })
      .expect(200);
    expect(renamed.body).toMatchObject({ name: 'New Name', email });

    const change = (currentPassword: string) =>
      post(t, '/auth/change-password', {
        currentPassword,
        newPassword: 'Changed#2026',
      }).set('Cookie', cookie);
    await change('Wrong#2026').expect(400);
    await change(PASSWORD).expect(204);
    const renewed = await signIn(t, email, 'Changed#2026');

    const upload = (data: Buffer, contentType: string) =>
      http()
        .post('/api/users/me/avatar')
        .set('Cookie', renewed)
        .attach('file', data, { filename: 'x', contentType });
    await upload(PNG, 'image/png').expect(201);
    await upload(Buffer.from('<svg/>'), 'image/svg+xml').expect(400);
    await upload(Buffer.alloc(2 * 1024 * 1024 + 1), 'image/png').expect(413);
  });

  it('returns 404 for a malformed avatar id', () =>
    http().get('/api/users/not-an-id/avatar').expect(404));

  describe('Google', () => {
    afterEach(() => vi.restoreAllMocks());

    const start = () => http().get('/api/auth/google').expect(302);

    it('redirects to Google with a state', async () => {
      const res = await start();
      const url = new URL(res.headers.location);
      expect(url.host).toBe('accounts.google.com');
      expect(url.searchParams.get('state')).toMatch(/^[0-9a-f]{48}$/);
      expect(url.searchParams.get('redirect_uri')).toBe(
        `${FRONTEND_URL}/api/auth/google/callback`,
      );
    });

    it('rejects a callback this browser did not start', async () => {
      const res = await http().get(
        '/api/auth/google/callback?code=abc&state=forged',
      );
      expect(res.headers.location).toBe(`${FRONTEND_URL}/?authError=1`);
      expect(res.get('Set-Cookie')?.join() ?? '').not.toMatch(/navio_session/);
    });

    it('signs in, and drops the password of an unverified sign-up', async () => {
      const email = 'google@example.com';
      await post(t, '/auth/register', { name: 'X', email, password: PASSWORD });

      const { GoogleStrategy } = await import('../src/auth/google.strategy.js');
      const oauth = (t.app.get(GoogleStrategy) as any)._oauth2;
      vi.spyOn(oauth, 'getOAuthAccessToken').mockImplementation(((
        _code: string,
        _params: object,
        done: (...args: unknown[]) => void,
      ) => done(null, 'access', 'refresh', {})) as any);
      vi.spyOn(oauth, 'get').mockImplementation(((
        _url: string,
        _token: string,
        done: (...args: unknown[]) => void,
      ) =>
        done(
          null,
          JSON.stringify({
            sub: 'g-1',
            name: 'G',
            email,
            email_verified: true,
          }),
        )) as any);

      const begun = await start();
      const state = new URL(begun.headers.location).searchParams.get('state');
      const res = await http()
        .get(`/api/auth/google/callback?code=abc&state=${state}`)
        .set('Cookie', begun.get('Set-Cookie')![0].split(';')[0]);
      expect(res.headers.location).toBe(FRONTEND_URL);

      const session = res
        .get('Set-Cookie')!
        .find((c) => c.startsWith('navio_session='))!;
      const me = await http()
        .get('/api/auth/me')
        .set('Cookie', session.split(';')[0]);
      expect(me.body).toMatchObject({ email, hasPassword: false });
    });
  });
});
