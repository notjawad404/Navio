import request from 'supertest';
import { createTestApp, createUser, post, type TestApp } from './setup.js';

const TRIP = {
  destination: 'Kyoto',
  name: 'Kyoto Trip',
  days: 3,
  budget: 'Moderate',
  travelStyle: 'Cultural',
  interests: ['History'],
  notes: 'Travelling with my son, allergic to nuts',
};
const PLAN = { summary: 'ok', days: [], generalTips: [], estimatedCost: '$' };

describe('Trip sharing (e2e)', () => {
  let t: TestApp;
  let owner: string;
  let stranger: string;
  const http = () => request(t.app.getHttpServer());

  const createTrip = async (aiPlan?: object): Promise<string> => {
    const res = await post(t, '/trips', TRIP).set('Cookie', owner).expect(201);
    const { tripId } = res.body;
    if (aiPlan) {
      await t.db
        .collection('trips')
        .updateOne({ tripId }, { $set: { aiPlan, aiPlanStatus: 'ready' } });
    }
    return tripId;
  };
  const share = (id: string, as = owner) =>
    post(t, `/trips/${id}/share`).set('Cookie', as);
  const stopSharing = (id: string, as = owner) =>
    http().delete(`/api/trips/${id}/share`).set('Cookie', as);
  const view = (token: string) => http().get(`/api/shared/${token}`);
  const shareNew = async () => {
    const tripId = await createTrip(PLAN);
    const res = await share(tripId).expect(200);
    return { tripId, token: res.body.shareToken as string };
  };

  beforeAll(async () => {
    t = await createTestApp();
    owner = await createUser(t, 'owner@example.com');
    stranger = await createUser(t, 'stranger@example.com');
  });
  afterAll(() => t.close());

  it('shows a shared trip without a session, leaving out private fields', async () => {
    const { token } = await shareNew();
    const res = await view(token).expect(200);
    expect(res.body).toEqual({
      name: TRIP.name,
      destination: TRIP.destination,
      days: TRIP.days,
      budget: TRIP.budget,
      travelStyle: TRIP.travelStyle,
      interests: TRIP.interests,
      aiPlan: PLAN,
    });
  });

  it('keeps the same link while the trip stays shared', async () => {
    const { tripId, token } = await shareNew();
    const again = await share(tripId).expect(200);
    expect(again.body).toEqual({ shareToken: token });

    const trip = await http().get(`/api/trips/${tripId}`).set('Cookie', owner);
    expect(trip.body.shareToken).toBe(token);
  });

  it('gives every request the same link when several arrive at once', async () => {
    const tripId = await createTrip(PLAN);
    const results = await Promise.all([1, 2, 3].map(() => share(tripId)));
    const tokens = results.map((res) => res.body.shareToken);
    expect(tokens[0]).toBeTruthy();
    expect(new Set(tokens).size).toBe(1);
  });

  it('stops working once sharing is turned off, and gets a new link after', async () => {
    const { tripId, token } = await shareNew();
    await stopSharing(tripId).expect(204);
    await view(token).expect(404);

    const next = (await share(tripId).expect(200)).body.shareToken;
    expect(next).not.toBe(token);
    await view(token).expect(404);
  });

  it('does not accept the trip id or an unknown token', async () => {
    const { tripId } = await shareNew();
    await view(tripId).expect(404);
    await view('nope').expect(404);
  });

  it('only shares trips that have an itinerary', async () => {
    await share(await createTrip()).expect(409);
  });

  it('lets only the owner share or stop sharing', async () => {
    const { tripId, token } = await shareNew();
    await share(tripId, stranger).expect(403);
    await stopSharing(tripId, stranger).expect(403);
    await post(t, `/trips/${tripId}/share`).expect(401);
    await view(token).expect(200);
  });

  it('copies a shared trip into the account of whoever asks', async () => {
    const { tripId, token } = await shareNew();
    const copy = await post(t, `/shared/${token}/copy`)
      .set('Cookie', stranger)
      .expect(201);

    expect(copy.body).toMatchObject({
      name: TRIP.name,
      aiPlan: PLAN,
      aiPlanStatus: 'ready',
    });
    expect(copy.body.tripId).not.toBe(tripId);
    expect(copy.body.notes).toBeUndefined();
    expect(copy.body.shareToken).toBeUndefined();

    await http()
      .get(`/api/trips/${copy.body.tripId}`)
      .set('Cookie', stranger)
      .expect(200);
  });

  it('needs a session and a working link to copy', async () => {
    const { token } = await shareNew();
    await post(t, `/shared/${token}/copy`).expect(401);
    await post(t, '/shared/nope/copy').set('Cookie', stranger).expect(404);
  });
});
