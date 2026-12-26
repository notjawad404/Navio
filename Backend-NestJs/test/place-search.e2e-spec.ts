import request from 'supertest';
import { createTestApp, createUser, type TestApp } from './setup.js';

const feature = (lng: number, lat: number, properties: object) => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [lng, lat] },
  properties,
});

describe('Place search (e2e)', () => {
  let t: TestApp;
  let user: string;
  const search = (query: object, cookie = user) =>
    request(t.app.getHttpServer())
      .get('/api/place-search')
      .query(query)
      .set('Cookie', cookie);

  beforeAll(async () => {
    t = await createTestApp({ PHOTON_URL: 'https://photon.test/' });
    user = await createUser(t, 'search@example.com');
  });
  afterEach(() => vi.unstubAllGlobals());
  afterAll(() => t.close());

  it('returns names, addresses and coordinates, nearest first', async () => {
    const fetchMock = vi.fn(async (_url: URL | string) =>
      Response.json({
        features: [
          feature(135.72, 35.03, {
            name: 'Kinkaku-ji',
            street: 'Kinkakujicho',
            housenumber: '1',
            city: 'Kyoto',
            country: 'Japan',
          }),
          feature(1, 2, { street: 'No name' }),
        ],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await search({ q: ' Kinkaku & co ', lat: 35, lng: 135.7 });
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      {
        name: 'Kinkaku-ji',
        address: 'Kinkakujicho 1, Kyoto, Japan',
        lat: 35.03,
        lng: 135.72,
      },
    ]);
    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.origin + url.pathname).toBe('https://photon.test/api/');
    expect(url.searchParams.get('q')).toBe('Kinkaku & co');
    expect(url.searchParams.get('lat')).toBe('35');
    expect(url.searchParams.get('lon')).toBe('135.7');
  });

  it('needs a session and a sensible query', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await search({ q: 'Temple' }, '').expect(401);
    await search({}).expect(400);
    await search({ q: 'a' }).expect(400);
    await search({ q: 'x'.repeat(201) }).expect(400);
    await search({ q: 'Temple', lat: 'north', lng: 1 }).expect(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports when the search service is down', async () => {
    for (const down of [
      async () => new Response('busy', { status: 429 }),
      async () => new Response('<html>', { status: 200 }),
      async () => Promise.reject(new TypeError('fetch failed')),
    ]) {
      vi.stubGlobal('fetch', down);
      const res = await search({ q: 'Temple' }).expect(503);
      expect(res.body.message).toContain('Place search');
    }
  });
});
