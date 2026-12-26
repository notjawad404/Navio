import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import {
  createTestApp,
  createUser,
  PASSWORD,
  post,
  signIn,
  type TestApp,
} from './setup.js';

const NEW_PASSWORD = 'Changed#2026';

describe('Sessions (e2e)', () => {
  let t: TestApp;
  const me = (cookie: string) =>
    request(t.app.getHttpServer()).get('/api/auth/me').set('Cookie', cookie);

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('keeps only the current device signed in after a password change', async () => {
    const here = await createUser(t, 'change@example.com');
    const elsewhere = await signIn(t, 'change@example.com');

    const res = await post(t, '/auth/change-password', {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    })
      .set('Cookie', here)
      .expect(204);
    const renewed = res.get('Set-Cookie')![0].split(';')[0];

    await me(renewed).expect(200);
    await me(here).expect(401);
    await me(elsewhere).expect(401);
    await me(await signIn(t, 'change@example.com', NEW_PASSWORD)).expect(200);
  });

  it('keeps sessions when a password change is refused', async () => {
    const cookie = await createUser(t, 'refused@example.com');
    await post(t, '/auth/change-password', {
      currentPassword: 'Wrong#2026',
      newPassword: NEW_PASSWORD,
    })
      .set('Cookie', cookie)
      .expect(400);
    await me(cookie).expect(200);
  });

  it('signs out every device after a password reset', async () => {
    const email = 'reset@example.com';
    const cookie = await createUser(t, email);
    await post(t, '/auth/forgot-password', { email }).expect(204);
    await post(t, '/auth/reset-password', {
      email,
      code: t.codes.get(`reset:${email}`),
      password: NEW_PASSWORD,
    }).expect(204);
    await me(cookie).expect(401);
  });

  it('accepts sessions from before versions existed, until a change', async () => {
    const email = 'older@example.com';
    const cookie = await createUser(t, email);
    const { id } = (await me(cookie)).body;
    await t.db
      .collection('users')
      .updateOne({ email }, { $unset: { sessionVersion: 1 } });
    const token = t.app
      .get(JwtService, { strict: false })
      .sign({ sub: id, email });
    await me(`navio_session=${token}`).expect(200);

    await post(t, '/auth/change-password', {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    })
      .set('Cookie', `navio_session=${token}`)
      .expect(204);
    await me(`navio_session=${token}`).expect(401);
  });
});
