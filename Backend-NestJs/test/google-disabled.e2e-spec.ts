import request from 'supertest';
import { createTestApp, FRONTEND_URL } from './setup.js';

describe('Without Google credentials (e2e)', () => {
  it('boots and sends the user back to the app', async () => {
    const t = await createTestApp({ GOOGLE_CLIENT_ID: '' });
    const res = await request(t.app.getHttpServer()).get('/api/auth/google');
    expect(res.headers.location).toBe(`${FRONTEND_URL}/?authError=1`);
    await t.close();
  });
});
