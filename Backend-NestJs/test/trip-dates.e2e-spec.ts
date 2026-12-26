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
const DAY = {
  day: 1,
  theme: 'T',
  slots: [{ slot: 'morning', title: 'S', places: [{ place: 'Temple' }] }],
};
const PLAN = { summary: 'ok', days: [DAY, { ...DAY, day: 2 }] };

describe('Trip dates (e2e)', () => {
  let t: TestApp;
  let owner: string;
  const http = () => request(t.app.getHttpServer());
  const create = (fields = {}) =>
    post(t, '/trips', { ...TRIP, ...fields }).set('Cookie', owner);
  const update = (id: string, body: object) =>
    http().put(`/api/trips/${id}`).set('Cookie', owner).send(body);
  const read = async (id: string) =>
    (await http().get(`/api/trips/${id}`).set('Cookie', owner)).body;

  const promptFor = async (tripId: string, path: string) => {
    const fetchMock = vi.fn(async (_url: string, _init: any) =>
      Response.json({
        candidates: [{ content: { parts: [{ text: JSON.stringify(PLAN) }] } }],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    await post(t, `/trips/${tripId}/${path}`).set('Cookie', owner).expect(202);
    await vi.waitFor(async () =>
      expect((await read(tripId)).aiPlanStatus).toBe('ready'),
    );
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    return body.contents[0].parts[0].text as string;
  };

  beforeAll(async () => {
    t = await createTestApp();
    owner = await createUser(t, 'dates@example.com');
  });
  afterEach(() => vi.unstubAllGlobals());
  afterAll(() => t.close());

  it('saves, changes and clears an optional start date', async () => {
    const { tripId } = (await create().expect(201)).body;
    expect((await read(tripId)).startDate).toBeUndefined();
    await update(tripId, { startDate: '2027-04-03' }).expect(200);
    await update(tripId, { name: 'Renamed' }).expect(200);
    expect((await read(tripId)).startDate).toBe('2027-04-03');
    await update(tripId, { startDate: null }).expect(200);
    expect((await read(tripId)).startDate ?? null).toBeNull();
  });

  it('rejects dates that are not real calendar days', async () => {
    for (const startDate of [
      '2027-02-30',
      '03/04/2027',
      '2027-4-3',
      '2027-04-03T10:00:00Z',
      { $gt: '' },
    ]) {
      await create({ startDate }).expect(400);
    }
  });

  it('plans around the dates only when there are any', async () => {
    const dated = (await create({ startDate: '2027-04-30' })).body.tripId;
    const prompt = await promptFor(dated, 'ai-plan');
    expect(prompt).toMatch(/Friday,? 30 April 2027 to Saturday,? 1 May 2027/);

    const undated = (await create()).body.tripId;
    expect(await promptFor(undated, 'ai-plan')).not.toContain('Dates');
  });

  it("uses that day's own date when regenerating a day", async () => {
    const { tripId } = (await create({ startDate: '2027-04-30' })).body;
    await promptFor(tripId, 'ai-plan');
    const prompt = await promptFor(tripId, 'ai-plan/days/2');
    expect(prompt).toContain('1 May 2027');
    expect(prompt).not.toContain('30 April 2027');
  });

  it('keeps the dates off shared pages', async () => {
    const { tripId } = (await create({ startDate: '2027-04-30' })).body;
    await promptFor(tripId, 'ai-plan');
    const share = await post(t, `/trips/${tripId}/share`).set('Cookie', owner);
    const shared = await http()
      .get(`/api/shared/${share.body.shareToken}`)
      .expect(200);
    expect(JSON.stringify(shared.body)).not.toContain('2027');
  });
});
