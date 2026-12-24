import request from 'supertest';
import {
  createTestApp,
  createUser,
  FRONTEND_URL,
  post,
  type TestApp,
} from './setup.js';

const TRIP = {
  destination: 'Kyoto',
  name: 'Kyoto Trip',
  days: 3,
  budget: 'Moderate',
  travelStyle: 'Cultural',
  interests: ['History'],
  notes: '',
  status: 'planning',
};
const PLAN = { summary: 'ok', days: [], generalTips: [], estimatedCost: '$' };

const gemini = (text: string) =>
  Response.json({ candidates: [{ content: { parts: [{ text }] } }] });

describe('Trips (e2e)', () => {
  let t: TestApp;
  let owner: string;
  let stranger: string;
  const http = () => request(t.app.getHttpServer());

  const createTrip = async () =>
    (await post(t, '/trips', TRIP).set('Cookie', owner).expect(201)).body;
  const getTrip = async (id: string) =>
    (await http().get(`/api/trips/${id}`).set('Cookie', owner)).body;
  const generate = (id: string) =>
    post(t, `/trips/${id}/ai-plan`).set('Cookie', owner);

  beforeAll(async () => {
    t = await createTestApp();
    owner = await createUser(t, 'owner@example.com');
    stranger = await createUser(t, 'stranger@example.com');
  });
  afterEach(() => vi.unstubAllGlobals());
  afterAll(() => t.close());

  it('requires a session', async () => {
    await http().get('/api/trips').expect(401);
    await post(t, '/trips', TRIP).expect(401);
  });

  it('creates, lists, partially updates and deletes', async () => {
    const trip = await createTrip();
    expect(trip).toMatchObject(TRIP);
    expect(trip.tripId).toBeTruthy();
    expect(trip._id).toBeUndefined();
    expect(trip.createdAt).toBe(new Date(trip.createdAt).toISOString());

    const list = await http().get('/api/trips').set('Cookie', owner);
    expect(list.body.map((x: any) => x.tripId)).toContain(trip.tripId);

    const updated = await http()
      .put(`/api/trips/${trip.tripId}`)
      .set('Cookie', owner)
      .send({ name: 'Renamed', userId: 'someone-else' })
      .expect(200);
    expect(updated.body).toMatchObject({
      ...TRIP,
      name: 'Renamed',
      userId: trip.userId,
    });

    await http()
      .delete(`/api/trips/${trip.tripId}`)
      .set('Cookie', owner)
      .expect(200, { message: 'Trip deleted' });
    await http()
      .get(`/api/trips/${trip.tripId}`)
      .set('Cookie', owner)
      .expect(404);
  });

  it('rejects invalid trips', async () => {
    for (const bad of [{ days: 15 }, { budget: 'Free' }, { destination: '' }]) {
      await post(t, '/trips', { ...TRIP, ...bad })
        .set('Cookie', owner)
        .expect(400);
    }
  });

  it("keeps other users out of someone's trip", async () => {
    const { tripId } = await createTrip();
    const path = `/api/trips/${tripId}`;
    const as = (r: request.Test) => r.set('Cookie', stranger).expect(403);

    await as(http().get(path));
    await as(http().put(path).send({ name: 'Mine' }));
    await as(http().delete(path));
    await as(http().get(`${path}/share`));
    await as(http().post(`${path}/ai-plan`));
    await as(http().post(`${path}/places`).send({ name: 'Temple' }));

    const list = await http().get('/api/trips').set('Cookie', stranger);
    expect(list.body).toEqual([]);
  });

  it('adds places, reviews and share links', async () => {
    const { tripId } = await createTrip();
    const place = await post(t, `/trips/${tripId}/places`, { name: 'Temple' })
      .set('Cookie', owner)
      .expect(201);
    expect(place.body).toMatchObject({
      tripId,
      category: 'general',
      notes: '',
    });

    await post(t, `/trips/${tripId}/reviews`, { rating: 5 })
      .set('Cookie', stranger)
      .expect(201);
    await post(t, `/trips/${tripId}/reviews`, { rating: 6 })
      .set('Cookie', stranger)
      .expect(400);

    await http()
      .get(`/api/trips/${tripId}/share`)
      .set('Cookie', owner)
      .expect(200, { tripId, shareUrl: `${FRONTEND_URL}/share/${tripId}` });
  });

  it("deletes a trip's places and reviews with it", async () => {
    const [gone, kept] = [await createTrip(), await createTrip()];
    for (const { tripId } of [gone, kept]) {
      await post(t, `/trips/${tripId}/places`, { name: 'Temple' })
        .set('Cookie', owner)
        .expect(201);
      await post(t, `/trips/${tripId}/reviews`, { rating: 5 })
        .set('Cookie', stranger)
        .expect(201);
    }

    await http()
      .delete(`/api/trips/${gone.tripId}`)
      .set('Cookie', owner)
      .expect(200);

    for (const name of ['places', 'reviews']) {
      const left = await t.db.collection(name).distinct('tripId');
      expect(left).not.toContain(gone.tripId);
      expect(left).toContain(kept.tripId);
    }
  });

  it('generates once, falling back to the next model', async () => {
    const { tripId } = await createTrip();
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(async () => {
        await gate;
        return Response.json({ error: { status: 'BUSY' } }, { status: 503 });
      })
      .mockImplementation(async () => gemini(JSON.stringify(PLAN)));
    vi.stubGlobal('fetch', fetchMock);

    await generate(tripId).expect(202, { tripId, status: 'generating' });
    await generate(tripId).expect(202, { tripId, status: 'generating' });
    expect((await getTrip(tripId)).aiPlanStatus).toBe('generating');
    release();

    await vi.waitFor(async () =>
      expect((await getTrip(tripId)).aiPlanStatus).toBe('ready'),
    );
    expect((await getTrip(tripId)).aiPlan).toEqual(PLAN);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).not.toContain('e2e-key');
    expect(init.headers['x-goog-api-key']).toBe('e2e-key');
  });

  it('marks the trip failed when the plan is unusable', async () => {
    const { tripId } = await createTrip();
    vi.stubGlobal('fetch', async () => gemini('not json'));
    await generate(tripId).expect(202);
    await vi.waitFor(async () =>
      expect(await getTrip(tripId)).toMatchObject({
        aiPlanStatus: 'failed',
        aiPlanError: 'AI returned an incomplete itinerary. Please try again.',
      }),
    );
  });

  it('does not recreate a trip deleted during generation', async () => {
    const { tripId } = await createTrip();
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    vi.stubGlobal('fetch', async () => {
      await gate;
      return gemini(JSON.stringify(PLAN));
    });

    await generate(tripId).expect(202);
    await http().delete(`/api/trips/${tripId}`).set('Cookie', owner);
    release();
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(await t.db.collection('trips').countDocuments({ tripId })).toBe(0);
  });
});
