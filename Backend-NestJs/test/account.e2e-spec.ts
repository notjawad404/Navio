import request from 'supertest';
import {
  createTestApp,
  createUser,
  PASSWORD,
  PNG,
  post,
  type TestApp,
} from './setup.js';

const TRIP = {
  destination: 'Kyoto',
  name: 'Kyoto Trip',
  days: 2,
  budget: 'Moderate',
  travelStyle: 'Cultural',
  interests: [],
  notes: 'Window seat',
};

describe('Account data (e2e)', () => {
  let t: TestApp;
  let users = 0;
  const http = () => request(t.app.getHttpServer());
  const newUser = async () => {
    const email = `account${users++}@example.com`;
    return { email, cookie: await createUser(t, email) };
  };
  const createTrip = async (cookie: string): Promise<string> =>
    (await post(t, '/trips', TRIP).set('Cookie', cookie).expect(201)).body
      .tripId;
  const addPlace = (id: string, cookie: string) =>
    post(t, `/trips/${id}/places`, { name: 'Temple' })
      .set('Cookie', cookie)
      .expect(201);
  const addReview = (id: string, cookie: string) =>
    post(t, `/trips/${id}/reviews`, { rating: 5 })
      .set('Cookie', cookie)
      .expect(201);
  const remove = (cookie: string, body: object) =>
    http()
      .delete('/api/account')
      .set('Cookie', cookie)
      .set('X-Forwarded-For', t.ip())
      .send(body);
  const count = (name: string, filter: object) =>
    t.db.collection(name).countDocuments(filter);

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('exports everything stored about the user, and nothing secret', async () => {
    const me = await newUser();
    const other = await newUser();
    const tripId = await createTrip(me.cookie);
    await addPlace(tripId, me.cookie);
    const theirs = await createTrip(other.cookie);
    await addReview(theirs, me.cookie);
    await http()
      .post('/api/users/me/avatar')
      .set('Cookie', me.cookie)
      .attach('file', PNG, { filename: 'me.png', contentType: 'image/png' })
      .expect(201);

    const res = await http()
      .get('/api/account/export')
      .set('Cookie', me.cookie)
      .expect(200);
    expect(res.headers['content-disposition']).toContain('navio-data.json');
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body.profile).toMatchObject({
      name: 'Test User',
      email: me.email,
      photo: `data:image/png;base64,${PNG.toString('base64')}`,
    });
    expect(res.body.trips).toHaveLength(1);
    expect(res.body.trips[0]).toMatchObject({ tripId, notes: 'Window seat' });
    expect(res.body.places).toHaveLength(1);
    expect(res.body.reviews).toHaveLength(1);
    expect(res.text).not.toMatch(/password|scrypt|googleId|sessionVersion/i);
    await http().get('/api/account/export').expect(401);
  });

  it('deletes the account and its data, leaving other users alone', async () => {
    const me = await newUser();
    const other = await newUser();
    const mine = await createTrip(me.cookie);
    const theirs = await createTrip(other.cookie);
    await addPlace(mine, me.cookie);
    await addReview(mine, other.cookie);
    await addReview(theirs, me.cookie);
    await addReview(theirs, other.cookie);
    const { id } = (
      await http().get('/api/auth/me').set('Cookie', me.cookie).expect(200)
    ).body;

    const res = await remove(me.cookie, { password: PASSWORD }).expect(204);
    expect(res.get('Set-Cookie')![0]).toMatch(/navio_session=;/);

    expect(await count('users', { email: me.email })).toBe(0);
    expect(await count('trips', { userId: id })).toBe(0);
    expect(await count('places', { tripId: mine })).toBe(0);
    expect(await count('reviews', { tripId: mine })).toBe(0);
    expect(await count('reviews', { userId: id })).toBe(0);
    expect(await count('trips', { tripId: theirs })).toBe(1);
    expect(await count('reviews', { tripId: theirs })).toBe(1);

    await http().get('/api/trips').set('Cookie', me.cookie).expect(401);
    await createUser(t, me.email);
  });

  it('asks for the password before deleting', async () => {
    const { email, cookie } = await newUser();
    await remove(cookie, {}).expect(400);
    await remove(cookie, { password: 'Wrong#2026' }).expect(400);
    await remove(cookie, { email }).expect(400);
    await remove('', { password: PASSWORD }).expect(401);
    expect(await count('users', { email })).toBe(1);
  });

  it('asks Google-only accounts for their email instead', async () => {
    const { email, cookie } = await newUser();
    await t.db
      .collection('users')
      .updateOne({ email }, { $unset: { passwordHash: 1 } });
    await remove(cookie, { email: 'someone@example.com' }).expect(400);
    await remove(cookie, { email: email.toUpperCase() }).expect(204);
    expect(await count('users', { email })).toBe(0);
  });
});
