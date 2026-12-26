import request from 'supertest';
import { createTestApp, createUser, post, type TestApp } from './setup.js';

const LIMIT = 3;
const TRIP = {
  destination: 'Kyoto',
  name: 'Kyoto Trip',
  days: 2,
  budget: 'Moderate',
  travelStyle: 'Cultural',
  interests: ['History'],
};
const day = (n: number, ...places: string[]) => ({
  day: n,
  theme: `Theme ${n}`,
  area: 'Gion',
  tips: 'Go early',
  slots: [
    {
      slot: 'morning',
      title: 'Start',
      places: places.map((place) => ({ place })),
    },
  ],
});
const PLAN = {
  summary: 'ok',
  days: [day(1, 'Temple'), day(2, 'Castle')],
  generalTips: ['Carry cash'],
  estimatedCost: '$',
};
const NEW_DAY = day(1, 'Garden');

const gemini = (value: unknown) =>
  Response.json({
    candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }],
  });
const newDay = async () => gemini({ ...PLAN, summary: 'new', days: [NEW_DAY] });

describe('Regenerating a day (e2e)', () => {
  let t: TestApp;
  let owner: string;
  let users = 0;
  const http = () => request(t.app.getHttpServer());

  const createTrip = async (fields: object = {}): Promise<string> => {
    const { tripId } = (
      await post(t, '/trips', TRIP).set('Cookie', owner).expect(201)
    ).body;
    await t.db.collection('trips').updateOne(
      { tripId },
      {
        $set: {
          aiPlan: PLAN,
          aiPlanStatus: 'ready',
          visited: ['1:Temple', '2:Castle', '12:Tower'],
          ...fields,
        },
      },
    );
    return tripId;
  };
  const regenerate = (id: string, n: number | string, body = {}, as = owner) =>
    post(t, `/trips/${id}/ai-plan/days/${n}`, body).set('Cookie', as);
  const read = async (id: string) =>
    (await http().get(`/api/trips/${id}`).set('Cookie', owner)).body;
  const waitForStatus = (id: string, status: string) =>
    vi.waitFor(async () => expect((await read(id)).aiPlanStatus).toBe(status));

  beforeAll(async () => {
    t = await createTestApp({ AI_PLANS_PER_DAY: String(LIMIT) });
  });
  beforeEach(async () => {
    owner = await createUser(t, `regen${users++}@example.com`);
    vi.stubGlobal('fetch', newDay);
  });
  afterEach(() => vi.unstubAllGlobals());
  afterAll(() => t.close());

  it('replaces only that day and clears only its ticks', async () => {
    const fetchMock = vi.fn(newDay);
    vi.stubGlobal('fetch', fetchMock);
    const tripId = await createTrip();
    await regenerate(tripId, 2, {
      instructions: ' Quiet gardens please ',
    }).expect(202, { tripId, status: 'generating' });
    await waitForStatus(tripId, 'ready');

    const trip = await read(tripId);
    expect(trip.aiPlan).toEqual({
      ...PLAN,
      days: [PLAN.days[0], { ...NEW_DAY, day: 2 }],
    });
    expect(trip.visited).toEqual(['1:Temple', '12:Tower']);
    expect(trip.aiPlanDay).toBeUndefined();

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, any];
    const prompt = JSON.parse(init.body).contents[0].parts[0].text;
    expect(prompt).toContain('Quiet gardens please');
    expect(prompt).toContain('Temple');
    expect(prompt).toContain('Castle');
  });

  it('keeps the plan when the new day is unusable', async () => {
    for (const bad of [{ days: [] }, { days: [{ day: 1, slots: [] }] }, 'x']) {
      vi.stubGlobal('fetch', async () => gemini(bad));
      const tripId = await createTrip();
      await regenerate(tripId, 1).expect(202);
      await waitForStatus(tripId, 'failed');
      const trip = await read(tripId);
      expect(trip.aiPlan).toEqual(PLAN);
      expect(trip.visited).toHaveLength(3);
    }
  });

  it('counts toward the daily limit', async () => {
    const tripId = await createTrip();
    for (let i = 0; i < LIMIT; i++) {
      await regenerate(tripId, 1).expect(202);
      await waitForStatus(tripId, 'ready');
    }
    await regenerate(tripId, 1).expect(429);
    expect((await read(tripId)).aiPlanStatus).toBe('ready');
  });

  it('works on one day at a time and blocks edits meanwhile', async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const fetchMock = vi.fn(() => gate.then(newDay));
    vi.stubGlobal('fetch', fetchMock);

    const tripId = await createTrip();
    await regenerate(tripId, 1).expect(202);
    await regenerate(tripId, 1).expect(202);
    await regenerate(tripId, 2).expect(409);
    expect(await read(tripId)).toMatchObject({
      aiPlanStatus: 'generating',
      aiPlanDay: 1,
    });
    await http()
      .put(`/api/trips/${tripId}/itinerary`)
      .set('Cookie', owner)
      .send({ days: PLAN.days, visited: [] })
      .expect(409);
    release();
    await waitForStatus(tripId, 'ready');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects bad requests without using up a plan', async () => {
    const tripId = await createTrip();
    await regenerate(tripId, 3).expect(404);
    await regenerate(tripId, 'x').expect(400);
    await regenerate(tripId, 1, { instructions: 'x'.repeat(501) }).expect(400);
    await regenerate(tripId, 1, {}, '').expect(401);
    const stranger = await createUser(t, `stranger${users}@example.com`);
    await regenerate(tripId, 1, {}, stranger).expect(403);
    const draft = await post(t, '/trips', TRIP).set('Cookie', owner);
    await regenerate(draft.body.tripId, 1).expect(404);
    expect((await read(tripId)).aiPlanStatus).toBe('ready');
    expect(
      await t.db.collection('planusages').countDocuments({
        _id: { $regex: `^${(await read(tripId)).userId}` } as any,
      }),
    ).toBe(0);
  });
});
