import request from 'supertest';
import { validateEnv } from '../src/config/env.js';
import { createTestApp, createUser, post, type TestApp } from './setup.js';

const LIMIT = 2;
const TRIP = {
  destination: 'Kyoto',
  name: 'Kyoto Trip',
  days: 3,
  budget: 'Moderate',
  travelStyle: 'Cultural',
  interests: [],
};
const PLAN = { summary: 'ok', days: [], generalTips: [], estimatedCost: '$' };

const planReady = async () =>
  Response.json({
    candidates: [{ content: { parts: [{ text: JSON.stringify(PLAN) }] } }],
  });
const geminiDown = async () =>
  Response.json({ error: { status: 'UNAVAILABLE' } }, { status: 503 });

describe('AI plan limit (e2e)', () => {
  let t: TestApp;
  let user: string;
  let users = 0;

  const createTrip = async (): Promise<string> =>
    (await post(t, '/trips', TRIP).set('Cookie', user).expect(201)).body.tripId;
  const generate = (id: string) =>
    post(t, `/trips/${id}/ai-plan`).set('Cookie', user);
  const getTrip = async (id: string) =>
    (
      await request(t.app.getHttpServer())
        .get(`/api/trips/${id}`)
        .set('Cookie', user)
    ).body;
  const waitForStatus = (id: string, status: string) =>
    vi.waitFor(async () =>
      expect((await getTrip(id)).aiPlanStatus).toBe(status),
    );
  const useUpLimit = async () => {
    const ids: string[] = [];
    for (let i = 0; i < LIMIT; i++) {
      const id = await createTrip();
      await generate(id).expect(202);
      await waitForStatus(id, 'ready');
      ids.push(id);
    }
    return ids;
  };

  beforeAll(async () => {
    t = await createTestApp({ AI_PLANS_PER_DAY: String(LIMIT) });
  });
  beforeEach(async () => {
    user = await createUser(t, `limit${users++}@example.com`);
    vi.stubGlobal('fetch', planReady);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  afterAll(() => t.close());

  it('refuses plans past the daily limit and leaves the trip as it was', async () => {
    await useUpLimit();
    const extra = await createTrip();

    const res = await generate(extra).expect(429);
    expect(res.body.message).toContain(`limit of ${LIMIT} AI plans`);
    expect((await getTrip(extra)).aiPlanStatus).toBeUndefined();
  });

  it('counts each user separately', async () => {
    await useUpLimit();
    user = await createUser(t, 'someone-else@example.com');
    await generate(await createTrip()).expect(202);
  });

  it('does not give plans back when a trip is deleted', async () => {
    const [first] = await useUpLimit();
    await request(t.app.getHttpServer())
      .delete(`/api/trips/${first}`)
      .set('Cookie', user)
      .expect(200);
    await generate(await createTrip()).expect(429);
  });

  it('holds when many plans are started at once', async () => {
    const ids = await Promise.all(Array.from({ length: 6 }, createTrip));
    const results = await Promise.all(ids.map((id) => generate(id)));
    const started = results.filter((res) => res.status === 202);
    expect(started).toHaveLength(LIMIT);
  });

  it('does not count a repeated request for a plan already generating', async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    vi.stubGlobal('fetch', () => gate.then(planReady));

    const id = await createTrip();
    for (let i = 0; i < LIMIT + 1; i++) await generate(id).expect(202);
    release();
    await waitForStatus(id, 'ready');

    await generate(await createTrip()).expect(202);
  });

  it('does not count attempts when no model answers', async () => {
    const id = await createTrip();
    vi.stubGlobal('fetch', geminiDown);
    for (let i = 0; i < LIMIT; i++) {
      await generate(id).expect(202);
      await waitForStatus(id, 'failed');
    }

    vi.stubGlobal('fetch', planReady);
    await useUpLimit();
  });

  it('starts over the next day', async () => {
    await useUpLimit();
    const extra = await createTrip();
    await generate(extra).expect(429);

    vi.useFakeTimers({
      toFake: ['Date'],
      now: Date.now() + 24 * 60 * 60 * 1000,
    });
    await generate(extra).expect(202);
  });

  it('rejects an invalid limit at startup', () => {
    for (const bad of ['ten', '-1', '2.5']) {
      expect(() =>
        validateEnv({ ...process.env, AI_PLANS_PER_DAY: bad }),
      ).toThrow('AI_PLANS_PER_DAY');
    }
  });
});
