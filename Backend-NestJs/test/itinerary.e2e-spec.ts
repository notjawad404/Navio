import request from 'supertest';
import { createTestApp, createUser, post, type TestApp } from './setup.js';

const TRIP = {
  destination: 'Kyoto',
  name: 'Kyoto Trip',
  days: 2,
  budget: 'Moderate',
  travelStyle: 'Cultural',
  interests: [],
};
const stop = (place: string, startTime = '09:00', endTime = '10:00') => ({
  place,
  activity: 'Look around',
  startTime,
  endTime,
  lat: 35,
  lng: 135.7,
});
const day = (n: number, ...places: object[]) => ({
  day: n,
  theme: `Day ${n}`,
  area: 'Gion',
  tips: 'Go early',
  slots: places.length ? [{ slot: 'morning', title: 'Start', places }] : [],
});
const PLAN = {
  summary: 'ok',
  days: [day(1, stop('Temple'), stop('Market')), day(2, stop('Castle'))],
  generalTips: ['Carry cash'],
  estimatedCost: '$',
};

describe('Itinerary editing (e2e)', () => {
  let t: TestApp;
  let owner: string;
  let stranger: string;
  const http = () => request(t.app.getHttpServer());

  const createTrip = async (fields: object = {}): Promise<string> => {
    const res = await post(t, '/trips', TRIP).set('Cookie', owner).expect(201);
    const { tripId } = res.body;
    await t.db
      .collection('trips')
      .updateOne(
        { tripId },
        { $set: { aiPlan: PLAN, aiPlanStatus: 'ready', ...fields } },
      );
    return tripId;
  };
  const save = (id: string, body: object, as = owner) =>
    http().put(`/api/trips/${id}/itinerary`).set('Cookie', as).send(body);
  const tick = (id: string, body: object, as = owner) =>
    http().put(`/api/trips/${id}/visited`).set('Cookie', as).send(body);
  const read = async (id: string) =>
    (await http().get(`/api/trips/${id}`).set('Cookie', owner).expect(200))
      .body;

  beforeAll(async () => {
    t = await createTestApp();
    owner = await createUser(t, 'editor@example.com');
    stranger = await createUser(t, 'other@example.com');
  });
  afterAll(() => t.close());

  it('saves edited days and ticks, keeping the rest of the plan', async () => {
    const tripId = await createTrip();
    const days = [
      day(1, stop('Market')),
      day(2, stop('Castle'), stop('Temple')),
    ];
    const res = await save(tripId, { days, visited: ['2:Temple'] }).expect(200);
    expect(res.body.aiPlan).toEqual({ ...PLAN, days });
    expect(res.body.visited).toEqual(['2:Temple']);
    expect((await read(tripId)).aiPlan).toEqual({ ...PLAN, days });
  });

  it('allows a day without stops and drops unknown fields', async () => {
    const tripId = await createTrip();
    const extra = { ...stop('Market'), id: 7, evil: { $gt: 1 } };
    const res = await save(tripId, {
      days: [day(1), day(2, extra)],
      visited: [],
      userId: 'someone-else',
    }).expect(200);
    expect(res.body.aiPlan.days).toEqual([day(1), day(2, stop('Market'))]);
    expect(res.body.userId).toBe((await read(tripId)).userId);
  });

  it('accepts a long plan', async () => {
    const tripId = await createTrip();
    const long = { ...stop('Temple'), description: '寺'.repeat(1000) };
    const days = [
      day(1, ...Array(20).fill(long)),
      day(2, ...Array(20).fill(long)),
    ];
    await save(tripId, { days, visited: [] }).expect(200);
  });

  it('rejects invalid days', async () => {
    const tripId = await createTrip();
    const bad = [
      [day(1, stop('Temple'))],
      [day(1), day(1)],
      [day(1), day(3)],
      [day(1), day(2, stop(''))],
      [day(1), day(2, stop('Temple', '9am'))],
      [day(1), day(2, { ...stop('Temple'), lat: 200 })],
      [day(1), day(2, { ...stop('Temple'), place: { $gt: '' } })],
      'nope',
    ];
    for (const days of bad) {
      await save(tripId, { days, visited: [] }).expect(400);
    }
    expect((await read(tripId)).aiPlan).toEqual(PLAN);
  });

  it('refuses to edit a missing or generating plan', async () => {
    const body = { days: PLAN.days, visited: [] };
    const generating = await createTrip({ aiPlanStatus: 'generating' });
    await save(generating, body).expect(409);
    const { tripId } = (
      await post(t, '/trips', TRIP).set('Cookie', owner).expect(201)
    ).body;
    await save(tripId, body).expect(409);
  });

  it('ticks and unticks stops, keeping ticks sent at the same time', async () => {
    const tripId = await createTrip();
    await Promise.all(
      ['1:Temple', '1:Market', '2:Castle', '1:Temple'].map((key) =>
        tick(tripId, { stops: [key], visited: true }).expect(200),
      ),
    );
    const { visited } = await read(tripId);
    expect(visited).toHaveLength(3);
    expect(visited).toEqual(
      expect.arrayContaining(['1:Market', '1:Temple', '2:Castle']),
    );
    const res = await tick(tripId, {
      stops: ['1:Temple', '2:Castle'],
      visited: false,
    }).expect(200);
    expect(res.body).toEqual({ visited: ['1:Market'] });
    await tick(tripId, { stops: [{ $gt: '' }], visited: true }).expect(400);
  });

  it('is only for the owner', async () => {
    const tripId = await createTrip();
    const body = { days: PLAN.days, visited: [] };
    await save(tripId, body, stranger).expect(403);
    await save(tripId, body, '').expect(401);
    await tick(tripId, { stops: ['x'], visited: true }, stranger).expect(403);
    await tick(tripId, { stops: ['x'], visited: true }, '').expect(401);
  });

  it('keeps ticks out of shared pages and copies', async () => {
    const tripId = await createTrip();
    await tick(tripId, { stops: ['1:Temple'], visited: true }).expect(200);
    const { shareToken } = (
      await post(t, `/trips/${tripId}/share`).set('Cookie', owner).expect(200)
    ).body;
    const shared = await http().get(`/api/shared/${shareToken}`).expect(200);
    expect(shared.body.aiPlan).toEqual(PLAN);
    expect(shared.body).not.toHaveProperty('visited');
    const copy = await post(t, `/shared/${shareToken}/copy`)
      .set('Cookie', stranger)
      .expect(201);
    expect(copy.body.visited).toEqual([]);
  });
});
