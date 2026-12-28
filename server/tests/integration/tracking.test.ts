/**
 * Tracking en vivo (5.7.1) — Trek as an Overland server. Same harness
 * pattern as journeyBook.test.ts.
 */
import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { meanSeaLevel } from 'egm96-universal';
import type { Application } from 'express';

const { testDb, dbMock } = vi.hoisted(() => {
  const Database = require('better-sqlite3');
  const db = new Database(':memory:');
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA busy_timeout = 5000');
  const mock = {
    db,
    closeDb: () => {},
    reinitialize: () => {},
    getPlaceWithTags: () => null,
    canAccessTrip: (tripId: any, userId: number) =>
      db.prepare(`SELECT t.id, t.user_id FROM trips t LEFT JOIN trip_members m ON m.trip_id = t.id AND m.user_id = ? WHERE t.id = ? AND (t.user_id = ? OR m.user_id IS NOT NULL)`).get(userId, tripId, userId),
    isOwner: (tripId: any, userId: number) =>
      !!db.prepare('SELECT id FROM trips WHERE id = ? AND user_id = ?').get(tripId, userId),
  };
  return { testDb: db, dbMock: mock };
});

vi.mock('../../src/db/database', () => dbMock);
vi.mock('../../src/config', () => ({
  JWT_SECRET: 'test-jwt-secret-for-trek-testing-only',
  ENCRYPTION_KEY: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2',
  updateJwtSecret: () => {},
}));
vi.mock('../../src/websocket', () => ({
  broadcast: vi.fn(),
  broadcastToUser: vi.fn(),
  setupWebSocket: vi.fn(),
  getOnlineUserIds: vi.fn(() => []),
}));

import { createApp } from '../../src/app';
import { createTables } from '../../src/db/schema';
import { runMigrations } from '../../src/db/migrations';
import { resetTestDb } from '../helpers/test-db';
import { createUser, createTrip, createDay } from '../helpers/factories';
import { authCookie } from '../helpers/auth';
import { loginAttempts, mfaAttempts } from '../../src/routes/auth';
import { invalidatePermissionsCache } from '../../src/services/permissions';

const app: Application = createApp();

import { broadcastToUser } from '../../src/websocket';

beforeAll(() => { createTables(testDb); runMigrations(testDb); });
beforeEach(() => {
  resetTestDb(testDb);
  loginAttempts.clear();
  mfaAttempts.clear();
  invalidatePermissionsCache();
  vi.mocked(broadcastToUser).mockClear();
});
afterAll(() => { testDb.close(); });

const point = (lng: number, lat: number, timestamp: string, extra: Record<string, unknown> = {}) => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [lng, lat] },
  properties: { timestamp, altitude: 30, speed: 5, horizontal_accuracy: 5, vertical_accuracy: -1, motion: ['cycling'], battery_state: 'unplugged', battery_level: 0.8, device_id: 'android-pixel', ...extra },
});
const action = (name: string, timestamp: string) => ({ type: 'Feature', geometry: null, properties: { timestamp, action: name, device_id: 'android-pixel' } });

const iso = (minAgo: number) => new Date(Date.now() - minAgo * 60_000).toISOString().replace(/\.\d{3}Z$/, 'Z');

async function newDevice(userId: number, name = 'Pixel') {
  const res = await request(app).post('/api/tracking/devices').set('Cookie', authCookie(userId)).send({ name });
  expect(res.status).toBe(201);
  return res.body as { device: { id: number; token_hint: string }; token: string };
}
const send = (token: string, locations: unknown[]) =>
  request(app).post('/api/tracking/overland').set('Authorization', `Bearer ${token}`).send({ locations });

describe('Overland receiver', () => {
  it('TRACKING-001 — stores a batch, answers {"result":"ok"} and updates the last position', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    expect(token.startsWith('trk_')).toBe(true);
    expect(token.endsWith(device.token_hint)).toBe(true);

    const res = await send(token, [point(-5.84, 43.36, iso(3)), point(-5.83, 43.37, iso(2), { speed: -1, motion: ['driving', 'stationary'] })]);
    expect(res.status).toBe(200);
    expect(res.body.result).toBe('ok');
    expect(res.body.stored).toBe(2);

    const list = await request(app).get('/api/tracking/devices').set('Cookie', authCookie(user.id));
    const d = list.body.devices[0];
    expect(d.last_position).toMatchObject({ lat: 43.37, lng: -5.83, speed: null, motion: 'driving,stationary' });
    expect(d.battery_level).toBe(0.8);
    expect(d.status).toBe('tracking');
    expect(d.overland_device_id).toBe('android-pixel');
    expect(JSON.stringify(list.body)).not.toContain('token_hash');
    expect(broadcastToUser).toHaveBeenCalledWith(user.id, expect.objectContaining({ type: 'tracking:update' }));
  });

  it('TRACKING-002 — a resent batch is harmless (unique on device + timestamp) and still gets "ok"', async () => {
    const { user } = createUser(testDb);
    const { token } = await newDevice(user.id);
    const batch = [point(-5.84, 43.36, iso(3))];
    await send(token, batch);
    const again = await send(token, batch);
    expect(again.body).toMatchObject({ result: 'ok', stored: 0, duplicates: 1 });
    expect((testDb.prepare('SELECT COUNT(*) n FROM tracking_points').get() as { n: number }).n).toBe(1);
  });

  it('TRACKING-003 — an empty batch (Overland\'s "Test connection") is ok', async () => {
    const { user } = createUser(testDb);
    const { token } = await newDevice(user.id);
    const res = await send(token, []);
    expect(res.status).toBe(200);
    expect(res.body.result).toBe('ok');
  });

  it('TRACKING-004 — unknown or missing token is refused without "ok", so the phone keeps the batch', async () => {
    const bad = await send('trk_nope', [point(1, 1, iso(1))]);
    expect(bad.status).toBe(401);
    expect(bad.body.result).not.toBe('ok');
    const none = await request(app).post('/api/tracking/overland').send({ locations: [] });
    expect(none.status).toBe(401);
  });

  it('TRACKING-005 — malformed points are dropped, the rest stored; visits are skipped', async () => {
    const { user } = createUser(testDb);
    const { token } = await newDevice(user.id);
    const res = await send(token, [
      point(-5.84, 43.36, iso(5)),
      point(200, 43.36, iso(4)),                       // longitude out of range
      point(-5.84, 43.36, 'not a date'),
      point(-5.84, 43.36, '1970-01-01T00:00:00Z'),     // a phone clock at zero
      { type: 'Feature', geometry: { type: 'Point', coordinates: [-5.8, 43.3] }, properties: { timestamp: iso(3), arrival_date: iso(10), departure_date: iso(3) } },
      'garbage',
    ]);
    expect(res.body).toMatchObject({ result: 'ok', stored: 1, invalid: 4 });
  });

  it('TRACKING-006 — status records: stopped, quiet zone, asleep, and a later point back to tracking', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    const status = async () => (await request(app).get('/api/tracking/devices').set('Cookie', authCookie(user.id))).body.devices[0].status;

    await send(token, [point(-5.84, 43.36, iso(10)), action('quiet_zone_entered', iso(9))]);
    expect(await status()).toBe('quiet');
    // A point inside the zone (a trip starting) does not end "quiet"; leaving does.
    await send(token, [point(-5.84, 43.36, iso(8))]);
    expect(await status()).toBe('quiet');
    await send(token, [action('quiet_zone_left', iso(7))]);
    expect(await status()).toBe('tracking');
    await send(token, [action('tracking_stopped', iso(6))]);
    expect(await status()).toBe('stopped');
    // An older status arriving late (offline queue) changes nothing.
    await send(token, [action('sleeping', iso(20))]);
    expect(await status()).toBe('stopped');
    await send(token, [point(-5.83, 43.37, iso(1))]);
    expect(await status()).toBe('tracking');
    expect(device.id).toBeGreaterThan(0);
  });

  it('TRACKING-007 — the token also works in the URL (?token=) and only for its own device', async () => {
    const { user } = createUser(testDb);
    const { user: other } = createUser(testDb);
    const { token } = await newDevice(user.id);
    await newDevice(other.id, 'Otro');
    const res = await request(app).post(`/api/tracking/overland?token=${token}`).send({ locations: [point(1, 1, iso(1))] });
    expect(res.body.result).toBe('ok');
    const mine = await request(app).get('/api/tracking/devices').set('Cookie', authCookie(user.id));
    const theirs = await request(app).get('/api/tracking/devices').set('Cookie', authCookie(other.id));
    expect(mine.body.devices[0].last_position).not.toBeNull();
    expect(theirs.body.devices[0].last_position).toBeNull();
  });

  it('TRACKING-008 — a new token replaces the old one at once', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    const regen = await request(app).post(`/api/tracking/devices/${device.id}/token`).set('Cookie', authCookie(user.id));
    expect(regen.status).toBe(200);
    expect((await send(token, [])).status).toBe(401);
    expect((await send(regen.body.token, [])).body.result).toBe('ok');
  });
});

describe('Track, history and routes', () => {
  async function withPoints() {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    await send(token, [
      point(-5.84, 43.36, '2026-10-20T08:00:00Z'),
      point(-5.83, 43.37, '2026-10-20T08:05:00Z', { horizontal_accuracy: 900 }),
      point(-5.82, 43.38, '2026-10-20T08:10:00Z'),
      point(-5.70, 43.40, '2026-10-21T09:00:00Z', { motion: ['walking'] }),
    ]);
    return { user, device };
  }

  it('TRACKING-009 — track for a range, with an accuracy filter and stats', async () => {
    const { user, device } = await withPoints();
    const res = await request(app).get(`/api/tracking/devices/${device.id}/track`)
      .query({ from: '2026-10-20T00:00:00Z', to: '2026-10-20T23:59:59Z' }).set('Cookie', authCookie(user.id));
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.stats.motion).toBe('cycling');
    expect(res.body.stats.distance_m).toBeGreaterThan(2000);
    const filtered = await request(app).get(`/api/tracking/devices/${device.id}/track`)
      .query({ from: '2026-10-20T00:00:00Z', to: '2026-10-20T23:59:59Z', max_accuracy: 100 }).set('Cookie', authCookie(user.id));
    expect(filtered.body.total).toBe(2);
  });

  it('TRACKING-010 — days with points, in the viewer\'s time zone', async () => {
    const { user, device } = await withPoints();
    const res = await request(app).get(`/api/tracking/devices/${device.id}/days`).query({ offset: 60 }).set('Cookie', authCookie(user.id));
    expect(res.body.days.map((d: { day: string }) => d.day)).toEqual(['2026-10-21', '2026-10-20']);
    expect(res.body.days[1].points).toBe(3);
  });

  it('TRACKING-011 — GPX download of a range', async () => {
    const { user, device } = await withPoints();
    const res = await request(app).get(`/api/tracking/devices/${device.id}/gpx`)
      .query({ from: '2026-10-20T00:00:00Z', to: '2026-10-20T23:59:59Z' }).set('Cookie', authCookie(user.id));
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('gpx');
    expect((res.text.match(/<trkpt/g) ?? []).length).toBe(3);
    expect(res.text).toContain('<time>2026-10-20T08:00:00.000Z</time>');
  });

  it('TRACKING-012 — save a range as a trip route (gpx_tracks), on a day of that trip', async () => {
    const { user, device } = await withPoints();
    const trip = createTrip(testDb, user.id);
    const day = createDay(testDb, trip.id, { date: '2026-10-20' });
    const res = await request(app).post(`/api/tracking/devices/${device.id}/save-route`).set('Cookie', authCookie(user.id))
      .send({ from: '2026-10-20T00:00:00Z', to: '2026-10-20T23:59:59Z', trip_id: trip.id, day_id: day.id, name: 'Covadonga' });
    expect(res.status).toBe(201);
    const row = testDb.prepare('SELECT * FROM gpx_tracks WHERE id = ?').get(res.body.trackId) as Record<string, unknown>;
    expect(row).toMatchObject({ trip_id: trip.id, day_id: day.id, track_name: 'Covadonga', point_count: 3, transport_mode: 'cycling', duration_seconds: 600 });
    expect(Number(row.total_distance)).toBeGreaterThan(0);
  });

  it('TRACKING-018 — a route can be saved along the matched line, with time and altitude from the nearest fix', async () => {
    const { user, device } = await withPoints();
    const trip = createTrip(testDb, user.id);
    const line = [[43.36, -5.84], [43.365, -5.835], [43.37, -5.83], [43.375, -5.825], [43.38, -5.82]];
    const res = await request(app).post(`/api/tracking/devices/${device.id}/save-route`).set('Cookie', authCookie(user.id))
      .send({ from: '2026-10-20T00:00:00Z', to: '2026-10-20T23:59:59Z', trip_id: trip.id, line });
    expect(res.status).toBe(201);
    const row = testDb.prepare('SELECT point_count, points_json FROM gpx_tracks WHERE id = ?').get(res.body.trackId) as { point_count: number; points_json: string };
    expect(row.point_count).toBe(5);
    const pts = JSON.parse(row.points_json);
    expect(pts[0]).toMatchObject({ lat: 43.36, lng: -5.84, ele: 30, time: '2026-10-20T08:00:00.000Z' });
    expect(pts[4].time).toBe('2026-10-20T08:10:00.000Z');
    const bad = await request(app).post(`/api/tracking/devices/${device.id}/save-route`).set('Cookie', authCookie(user.id))
      .send({ from: '2026-10-20T00:00:00Z', to: '2026-10-20T23:59:59Z', trip_id: trip.id, line: [[999, 1], [1, 1]] });
    expect(bad.status).toBe(400);
  });

  it('TRACKING-013 — saving into someone else\'s trip, or a day of another trip, is refused', async () => {
    const { user, device } = await withPoints();
    const { user: other } = createUser(testDb);
    const foreign = createTrip(testDb, other.id);
    const mine = createTrip(testDb, user.id);
    const otherDay = createDay(testDb, foreign.id);
    const body = { from: '2026-10-20T00:00:00Z', to: '2026-10-20T23:59:59Z' };
    expect((await request(app).post(`/api/tracking/devices/${device.id}/save-route`).set('Cookie', authCookie(user.id)).send({ ...body, trip_id: foreign.id })).status).toBe(404);
    expect((await request(app).post(`/api/tracking/devices/${device.id}/save-route`).set('Cookie', authCookie(user.id)).send({ ...body, trip_id: mine.id, day_id: otherDay.id })).status).toBe(400);
  });

  it('TRACKING-014 — another user cannot read, share or delete my device', async () => {
    const { device } = await withPoints();
    const { user: other } = createUser(testDb);
    const c = authCookie(other.id);
    expect((await request(app).get(`/api/tracking/devices/${device.id}/track`).query({ from: '2026-01-01T00:00:00Z', to: '2027-01-01T00:00:00Z' }).set('Cookie', c)).status).toBe(404);
    expect((await request(app).post(`/api/tracking/devices/${device.id}/share`).set('Cookie', c).send({})).status).toBe(404);
    expect((await request(app).delete(`/api/tracking/devices/${device.id}`).set('Cookie', c)).status).toBe(404);
  });

  it('TRACKING-015 — retention drops points past the kept days', async () => {
    const { user, device } = await withPoints();
    const res = await request(app).patch(`/api/tracking/devices/${device.id}`).set('Cookie', authCookie(user.id)).send({ retention_days: 1 });
    expect(res.body.device.retention_days).toBe(1);
    expect((testDb.prepare('SELECT COUNT(*) n FROM tracking_points').get() as { n: number }).n).toBe(0);
  });
});

describe('Public share link', () => {
  it('TRACKING-016 — a link shows the live position and the track since it was made; stopping it ends it', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    await send(token, [point(-5.9, 43.3, iso(120))]);
    const share = await request(app).post(`/api/tracking/devices/${device.id}/share`).set('Cookie', authCookie(user.id)).send({ hours: 6, label: 'Juanma en ruta' });
    const link = share.body.device.share.token as string;
    // A few seconds after the link was made (the phone's clock may run slightly ahead).
    await send(token, [point(-5.84, 43.36, iso(-0.1)), action('quiet_zone_entered', iso(-0.2))]);

    const pub = await request(app).get(`/api/tracking/public/${link}`);
    expect(pub.status).toBe(200);
    expect(pub.body.label).toBe('Juanma en ruta');
    expect(pub.body.status).toBe('quiet');
    expect(pub.body.last_position).toMatchObject({ lat: 43.36, lng: -5.84 });
    // Only what came after the link was made.
    expect(pub.body.track).toHaveLength(1);
    expect(JSON.stringify(pub.body)).not.toMatch(/token|user_id/);

    await request(app).delete(`/api/tracking/devices/${device.id}/share`).set('Cookie', authCookie(user.id));
    expect((await request(app).get(`/api/tracking/public/${link}`)).status).toBe(404);
  });

  it('TRACKING-017 — an expired link is gone', async () => {
    const { user } = createUser(testDb);
    const { device } = await newDevice(user.id);
    const share = await request(app).post(`/api/tracking/devices/${device.id}/share`).set('Cookie', authCookie(user.id)).send({ hours: 1 });
    testDb.prepare("UPDATE tracking_devices SET share_expires_at = '2020-01-01T00:00:00.000Z'").run();
    expect((await request(app).get(`/api/tracking/public/${share.body.device.share.token}`)).status).toBe(404);
  });
});

describe('Lost points (5.7.9)', () => {
  it('TRACKING-019 — Unix timestamps (seconds, milliseconds, as text) are stored, not dropped', async () => {
    const { user } = createUser(testDb);
    const { token } = await newDevice(user.id);
    const s = Math.floor(Date.now() / 1000) - 300;
    const res = await send(token, [point(-5.84, 43.36, s as unknown as string), point(-5.83, 43.36, String(s + 60)), point(-5.82, 43.36, ((s + 120) * 1000) as unknown as string)]);
    expect(res.body).toMatchObject({ stored: 3, invalid: 0 });
    const rows = testDb.prepare('SELECT ts FROM tracking_points ORDER BY ts').all() as { ts: string }[];
    expect(rows[0].ts).toBe(new Date(s * 1000).toISOString());
  });

  it('TRACKING-020 — a batch over the limit is refused whole (413) so the phone keeps it and splits it', async () => {
    const { user } = createUser(testDb);
    const { token } = await newDevice(user.id);
    const t0 = Date.now() - 3_600_000;
    const many = Array.from({ length: 5001 }, (_, i) => point(-5.8 + i * 1e-5, 43.3, new Date(t0 + i * 500).toISOString()));
    const res = await send(token, many);
    expect(res.status).toBe(413);
    expect(res.body.result).not.toBe('ok');
    expect((testDb.prepare('SELECT COUNT(*) n FROM tracking_points').get() as { n: number }).n).toBe(0);
  });

  it('TRACKING-021 — every upload is logged with what became of its points, newest first, only for the owner', async () => {
    const { user } = createUser(testDb);
    const { user: other } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    await request(app).post('/api/tracking/overland').set('Authorization', `Bearer ${token}`).set('User-Agent', 'Colota/1.9')
      .send({ locations: [point(-5.84, 43.36, iso(5)), point(-5.83, 43.36, iso(4)), { type: 'Feature', properties: {} }] });
    await send(token, [point(-5.84, 43.36, iso(5))]);
    const res = await request(app).get(`/api/tracking/devices/${device.id}/ingests`).set('Cookie', authCookie(user.id));
    expect(res.status).toBe(200);
    expect(res.body.ingests).toHaveLength(2);
    expect(res.body.ingests[0]).toMatchObject({ http_status: 200, received: 1, stored: 0, duplicates: 1 });
    expect(res.body.ingests[1]).toMatchObject({ received: 3, stored: 2, invalid: 1, client: 'Colota/1.9' });
    expect(res.body.ingests[1].oldest_ts < res.body.ingests[1].newest_ts).toBe(true);
    expect((await request(app).get(`/api/tracking/devices/${device.id}/ingests`).set('Cookie', authCookie(other.id))).status).toBe(404);
  });

  it('TRACKING-022 — the track says how many fixes the accuracy filter hid', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    await send(token, [point(-5.84, 43.36, iso(5)), point(-5.83, 43.36, iso(4), { horizontal_accuracy: 900 })]);
    const from = new Date(Date.now() - 3_600_000).toISOString();
    const to = new Date().toISOString();
    const res = await request(app).get(`/api/tracking/devices/${device.id}/track`).query({ from, to, max_accuracy: 100 }).set('Cookie', authCookie(user.id));
    expect(res.body).toMatchObject({ total: 1, hidden: 1 });
  });

  it('TRACKING-023 — the GPX of a local day is named after that day, without spikes or bad altitudes', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    // A ride on 2 Nov 2026 in Madrid: 12:00–12:06 local (11:00Z…), a fix a minute.
    const at = (m: number) => `2026-11-02T11:0${m}:00Z`;
    await send(token, [
      point(-3.9200, 40.7200, at(0), { altitude: 946 }),
      point(-3.9195, 40.7203, at(1), { altitude: 950 }),
      point(-3.9000, 40.7400, at(2), { altitude: 955 }),   // a spike: out ~2.5 km and straight back
      point(-3.9190, 40.7206, at(3), { altitude: 0 }),     // no vertical fix
      point(-3.9185, 40.7209, at(4), { altitude: 512 }),   // the profile's cliff
      point(-3.9180, 40.7212, at(5), { altitude: 962 }),
      point(-3.9175, 40.7215, at(6), { altitude: 965 }),
    ]);
    // The viewer's local day, midnight to midnight in Madrid (UTC+1).
    const res = await request(app).get(`/api/tracking/devices/${device.id}/gpx`)
      .query({ from: '2026-11-01T23:00:00.000Z', to: '2026-11-02T22:59:59.999Z' }).set('Cookie', authCookie(user.id));
    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toContain('2026-11-02');
    expect(res.text).toContain('<name>Pixel 2026-11-02</name>');
    expect(res.text).not.toContain('lat="40.74"');
    expect((res.text.match(/<trkpt/g) ?? []).length).toBe(6);
    const eles = [...res.text.matchAll(/<ele>([\d.]+)<\/ele>/g)].map(m => Number(m[1]));
    expect(eles).toEqual([946, 950, 962, 965]);
  });

  it('TRACKING-024 — a range is kept as a route of the route planner, the owner\'s own, in its Tracking folder', async () => {
    const { user } = createUser(testDb);
    const { user: other } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    const at = (m: number) => `2026-11-02T11:${String(m).padStart(2, '0')}:00Z`;
    await send(token, Array.from({ length: 10 }, (_, i) => point(-3.92 + i * 0.001, 40.72, at(i), { altitude: 900 + i * 10 })));
    const body = { from: '2026-11-02T11:00:00Z', to: '2026-11-02T11:09:00Z', name: 'Vuelta corta' };
    expect((await request(app).post(`/api/tracking/devices/${device.id}/save-planner`).send(body).set('Cookie', authCookie(other.id))).status).toBe(404);
    const res = await request(app).post(`/api/tracking/devices/${device.id}/save-planner`).send(body).set('Cookie', authCookie(user.id));
    expect(res.status).toBe(201);
    const row = testDb.prepare('SELECT * FROM planner_routes WHERE id = ?').get(res.body.routeId) as Record<string, unknown>;
    expect(row).toMatchObject({ user_id: user.id, name: 'Vuelta corta', folder: 'Tracking', point_count: 10, elevation_gain: 90 });
    expect(Number(row.total_distance_km)).toBeGreaterThan(0.7);
    expect(JSON.parse(row.points_json as string)[0]).toEqual([40.72, -3.92, 900]);
    const bad = await request(app).post(`/api/tracking/devices/${device.id}/save-planner`).send({ ...body, line: [[1, 2]] }).set('Cookie', authCookie(user.id));
    expect(bad.status).toBe(400);
  });

  it('TRACKING-024b — a ride up and back saved along the ways keeps its whole profile, past a stop where the phone wobbled', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    // 4 km north climbing 400 m and back by the same way, a fix every 40 m; the phone wobbles for a while near the start.
    const up = Array.from({ length: 101 }, (_, i) => ({ lat: 40.72 + i * 0.00036, altitude: 900 + i * 4 }));
    const wobble = Array.from({ length: 12 }, (_, i) => ({ lat: up[10].lat + (i % 2 ? -0.0001 : 0.0001), altitude: 940 }));
    const ride = [...up.slice(0, 11), ...wobble, ...up.slice(11), ...up.slice(0, -1).reverse()];
    const t0 = Date.parse('2026-11-02T11:00:00Z');
    const at = (i: number) => new Date(t0 + i * 10_000).toISOString();
    await send(token, ride.map((p, i) => point(-3.92, p.lat, at(i), { altitude: p.altitude })));
    // The line along the way: 5 m to the side, a point every 10 m, there and back.
    const there = Array.from({ length: 401 }, (_, i) => [40.72 + i * 0.00009, -3.91994] as [number, number]);
    const line = [...there, ...there.slice(0, -1).reverse()];
    const res = await request(app).post(`/api/tracking/devices/${device.id}/save-planner`)
      .send({ from: at(0), to: at(ride.length - 1), line }).set('Cookie', authCookie(user.id));
    expect(res.status).toBe(201);
    const row = testDb.prepare('SELECT * FROM planner_routes WHERE id = ?').get(res.body.routeId) as Record<string, unknown>;
    const pts = JSON.parse(row.points_json as string) as [number, number, number][];
    expect(pts).toHaveLength(line.length);
    for (const [lat, , ele] of pts) expect(Math.abs(ele - (900 + (lat - 40.72) / 0.00036 * 4))).toBeLessThan(8);
    expect(row.elevation_gain).toBeGreaterThan(380);
    expect(row.elevation_loss).toBeGreaterThan(380);
  });
});

describe('Reliable figures (5.7.27)', () => {
  it('TRACKING-025 — a day\'s distance leaves out a phone wobbling on the spot and a fix that jumps out and back', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    // 1.1 km north in 21 fixes, one of them 3 km off, then 30 fixes wobbling on one spot.
    const fixes = Array.from({ length: 21 }, (_, i) => point(-3.92, 40.72 + i * 0.0005, iso(120 - i)));
    fixes[10] = point(-3.88, 40.725, iso(110));
    for (let i = 0; i < 30; i++) fixes.push(point(-3.92 + (i % 2) * 0.0002, 40.73 + (i % 3 - 1) * 0.0001, iso(90 - i), { horizontal_accuracy: 20, speed: 0, motion: ['stationary'] }));
    await send(token, fixes);
    const r = await request(app).get(`/api/tracking/devices/${device.id}/track`).query({ from: iso(200), to: iso(-1) }).set('Cookie', authCookie(user.id));
    expect(r.status).toBe(200);
    expect(r.body.stats.distance_m).toBeGreaterThan(1050);
    expect(r.body.stats.distance_m).toBeLessThan(1250);
  });

  it('TRACKING-026 — someone with the link is not shown the imprecise fixes', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    const share = await request(app).post(`/api/tracking/devices/${device.id}/share`).set('Cookie', authCookie(user.id)).send({ hours: 6 });
    await send(token, [point(-5.84, 43.36, iso(-0.1)), point(-5.83, 43.37, iso(-0.2), { horizontal_accuracy: 400 })]);
    const pub = await request(app).get(`/api/tracking/public/${share.body.device.share.token}`);
    expect(pub.body.track).toHaveLength(1);
  });
});


describe('Matched lines kept on the server (5.7.29)', () => {
  const line: [number, number][] = [[40.72, -3.92], [40.7205, -3.9199], [40.721, -3.9198]];
  it('TRACKING-027 — the lines a browser matched are kept for the owner, a grown stretch replaces its older line', async () => {
    const { user } = createUser(testDb);
    const { user: other } = createUser(testDb);
    const { device } = await newDevice(user.id);
    const put = (entries: unknown) => request(app).put(`/api/tracking/devices/${device.id}/matches`).set('Cookie', authCookie(user.id)).send({ entries });
    const e1 = { key: 'm29|bicycle|2026-11-02T10:00:00.000Z|2026-11-02T10:30:00.000Z|180', group: 'm29|bicycle|2026-11-02T10:00:00.000Z', from: '2026-11-02T10:00:00.000Z', to: '2026-11-02T10:30:00.000Z', line };
    expect((await put([e1])).body).toEqual({ saved: 1 });
    // The same stretch, grown: its older line goes.
    const e2 = { ...e1, key: 'm29|bicycle|2026-11-02T10:00:00.000Z|2026-11-02T10:40:00.000Z|240', to: '2026-11-02T10:40:00.000Z' };
    await put([e2]);
    const get = await request(app).get(`/api/tracking/devices/${device.id}/matches`).query({ from: '2026-11-01T23:00:00.000Z', to: '2026-11-02T22:59:59.999Z' }).set('Cookie', authCookie(user.id));
    expect(Object.keys(get.body.matches)).toEqual([e2.key]);
    expect(get.body.matches[e2.key]).toEqual(line);
    // Another day asks for nothing of it, another person for none of it, and junk is refused.
    const before = await request(app).get(`/api/tracking/devices/${device.id}/matches`).query({ from: '2026-10-31T23:00:00.000Z', to: '2026-11-01T22:59:59.999Z' }).set('Cookie', authCookie(user.id));
    expect(before.body.matches).toEqual({});
    expect((await request(app).get(`/api/tracking/devices/${device.id}/matches`).query({ from: '2026-11-01T23:00:00.000Z', to: '2026-11-02T22:59:59.999Z' }).set('Cookie', authCookie(other.id))).status).toBe(404);
    expect((await request(app).put(`/api/tracking/devices/${device.id}/matches`).set('Cookie', authCookie(other.id)).send({ entries: [e1] })).status).toBe(404);
    // A line that cannot be kept is left out, not the good ones beside it (5.9.3).
    const e3 = { ...e1, key: 'm29|w|other', group: 'm29|w|other' };
    expect((await put([{ ...e1, key: 'm29|bad', group: 'm29|bad', line: [[400, 0], [0, 0]] }, e3])).body).toEqual({ saved: 1 });
    expect((await put('nope')).status).toBe(400);
  });
});

describe('Own routing engine (5.7.29)', () => {
  const realFetch = globalThis.fetch;
  afterAll(() => { globalThis.fetch = realFetch; delete process.env.VALHALLA_URL; });

  it('TRACKING-028 — routing requests go to the Valhalla at VALHALLA_URL, only for people signed in, and the settings say it is there', async () => {
    const { user } = createUser(testDb);
    delete process.env.VALHALLA_URL;
    expect((await request(app).post('/api/valhalla/trace_route').set('Cookie', authCookie(user.id)).send({})).status).toBe(503);
    expect((await request(app).get('/api/settings').set('Cookie', authCookie(user.id))).body.settings.valhalla_proxy).toBe(false);

    process.env.VALHALLA_URL = 'http://valhalla:8002/';
    const calls: string[] = [];
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push(`${url} ${init.body}`);
      return new Response(JSON.stringify({ trip: { legs: [] } }), { status: 200 });
    }) as typeof fetch;
    const ok = await request(app).post('/api/valhalla/trace_route').set('Cookie', authCookie(user.id)).send({ costing: 'bicycle' });
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual({ trip: { legs: [] } });
    expect(calls).toEqual(['http://valhalla:8002/trace_route {"costing":"bicycle"}']);
    expect((await request(app).post('/api/valhalla/status').set('Cookie', authCookie(user.id)).send({})).status).toBe(404);
    expect((await request(app).post('/api/valhalla/route').send({})).status).toBe(401);
    expect((await request(app).get('/api/settings').set('Cookie', authCookie(user.id))).body.settings.valhalla_proxy).toBe(true);

    // Off the own map (a trip abroad): asked of the public one.
    calls.length = 0;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push(`${url} ${init.body}`);
      return String(url).startsWith('http://valhalla')
        ? new Response(JSON.stringify({ error_code: 171, error: 'No suitable edges near location' }), { status: 400 })
        : new Response(JSON.stringify({ trip: { legs: [{ shape: 'abc' }] } }), { status: 200 });
    }) as typeof fetch;
    const abroad = await request(app).post('/api/valhalla/route').set('Cookie', authCookie(user.id)).send({ costing: 'auto' });
    expect(abroad.status).toBe(200);
    expect(calls.map(c => c.split(' ')[0])).toEqual(['http://valhalla:8002/route', 'https://valhalla1.openstreetmap.de/route']);

    // Heights off the own elevation data too.
    calls.length = 0;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push(`${url} ${init.body}`);
      return new Response(JSON.stringify({ height: String(url).startsWith('http://valhalla') ? [812, -32768] : [812, 640] }), { status: 200 });
    }) as typeof fetch;
    const heights = await request(app).post('/api/valhalla/height').set('Cookie', authCookie(user.id)).send({ shape: [] });
    expect(heights.body.height).toEqual([812, 640]);
    expect(calls).toHaveLength(2);

    // Still building its tiles: the public one answers meanwhile; neither there, the map draws the fixes.
    globalThis.fetch = (async (url: string) => {
      if (String(url).startsWith('http://valhalla')) throw new Error('ECONNREFUSED');
      return new Response(JSON.stringify({ trip: { legs: [] } }), { status: 200 });
    }) as typeof fetch;
    expect((await request(app).post('/api/valhalla/route').set('Cookie', authCookie(user.id)).send({})).status).toBe(200);
    globalThis.fetch = (async () => { throw new Error('ECONNREFUSED'); }) as typeof fetch;
    expect((await request(app).post('/api/valhalla/route').set('Cookie', authCookie(user.id)).send({})).status).toBe(502);
  });
});

describe('Colota and OwnTracks (5.9.1)', () => {
  const post = (auth: [string, string], body: unknown, ua = 'Dalvik/2.1.0') =>
    request(app).post('/api/tracking/overland').set(auth[0], auth[1]).set('User-Agent', ua).send(body as object);
  const bearer = (token: string): [string, string] => ['Authorization', `Bearer ${token}`];
  const basic = (user: string, pass: string): [string, string] => ['Authorization', `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`];
  const transition = (event: string, geofence: string, timestamp: string) =>
    ({ type: 'Feature', geometry: { type: 'Point', coordinates: [-5.84, 43.36] }, properties: { event, geofence, timestamp, horizontal_accuracy: 8 } });
  const deviceOfUser = async (userId: number) => (await request(app).get('/api/tracking/devices').set('Cookie', authCookie(userId))).body.devices[0];

  it('TRACKING-029 — Colota geofence events in a batch put the phone in a named zone and take it out; the envelope names the phone', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    const p = (min: number) => ({ ...point(-5.84, 43.36, iso(min)), properties: { ...point(-5.84, 43.36, iso(min)).properties, device_id: undefined } });

    // Points first, then the "enter" in a request of its own, dated before the newest of those points.
    await post(bearer(token), { locations: [p(6), p(4)], device_id: 'Pixel de Juanma' });
    let res = await post(bearer(token), { locations: [], transitions: [transition('enter', 'Casa', iso(5))], device_id: 'Pixel de Juanma' });
    expect(res.body).toMatchObject({ result: 'ok', received: 1, statuses: 1, invalid: 0 });
    let d = await deviceOfUser(user.id);
    expect(d).toMatchObject({ status: 'quiet', status_zone: 'Casa', overland_device_id: 'Pixel de Juanma' });

    // Points inside the zone keep it; leaving another zone changes nothing.
    await post(bearer(token), { locations: [p(3)] });
    await post(bearer(token), { locations: [], transitions: [transition('leave', 'Trabajo', iso(2.5))] });
    expect(await deviceOfUser(user.id)).toMatchObject({ status: 'quiet', status_zone: 'Casa' });

    await post(bearer(token), { locations: [], transitions: [transition('leave', 'Casa', iso(2))] });
    d = await deviceOfUser(user.id);
    expect(d.status).toBe('tracking');
    expect(d.status_zone).toBeNull();

    // A malformed event is counted, not stored; the log counts events.
    res = await post(bearer(token), { locations: [], transitions: [{ type: 'Feature', properties: { event: 'wander' } }] });
    expect(res.body).toMatchObject({ result: 'ok', invalid: 1, statuses: 0 });
    const log = await request(app).get(`/api/tracking/devices/${device.id}/ingests`).set('Cookie', authCookie(user.id));
    expect(log.body.ingests.find((r: { statuses: number }) => r.statuses === 1)).toBeTruthy();
  });

  it('TRACKING-030 — single points: Colota instant sync (m/s, strings) and OwnTracks HTTP (km/h, Basic auth), answered with []', async () => {
    const { user } = createUser(testDb);
    const { token } = await newDevice(user.id);
    const tst = Math.floor(Date.now() / 1000) - 120;

    // Colota, as Trek's "live" setup link configures it.
    let res = await post(bearer(token), { _type: 'location', tid: 'AA', device_id: 'Pixel', speed_unit: 'm/s', lat: 43.36, lon: -5.84, acc: 6, alt: 30, vel: 5, batt: 64, bs: 2, tst, bear: 90 });
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
    let d = await deviceOfUser(user.id);
    expect(d.last_position).toMatchObject({ lat: 43.36, lng: -5.84, speed: 5, accuracy: 6 });
    // Sent from Android (Dalvik): the ellipsoid height is brought to sea level.
    expect(d.last_position.altitude).toBeCloseTo(30 - meanSeaLevel(43.36, -5.84), 1);
    expect(d).toMatchObject({ battery_level: 0.64, battery_state: 'charging', overland_device_id: 'Pixel', status: 'tracking' });

    // OwnTracks: token as the Basic password, speed in km/h; a waypoint message is not a fix.
    res = await post(basic('juanma', token), { _type: 'location', tid: 'JM', lat: '43.37', lon: '-5.83', vel: 36, batt: 50, bs: 1, tst: tst + 60 }, 'OwnTracks/2.5');
    expect(res.body).toEqual([]);
    d = await deviceOfUser(user.id);
    expect(d.last_position).toMatchObject({ lat: 43.37, lng: -5.83, speed: 10 });
    expect(d).toMatchObject({ battery_state: 'unplugged', overland_device_id: 'JM' });
    await post(basic('juanma', token), { _type: 'waypoint', desc: 'x', lat: 1, lon: 1, tst });
    expect((testDb.prepare('SELECT COUNT(*) n FROM tracking_points').get() as { n: number }).n).toBe(2);

    // A single geofence event; a wrong Basic password is refused.
    await post(bearer(token), { _type: 'transition', event: 'enter', desc: 'Casa', lat: 43.37, lon: -5.83, tst: tst + 61, t: 'c', wtst: tst - 1000 });
    expect(await deviceOfUser(user.id)).toMatchObject({ status: 'quiet', status_zone: 'Casa' });
    expect((await post(basic('juanma', 'trk_nope'), { _type: 'location', lat: 1, lon: 1, tst })).status).toBe(401);

    // Over the cap for one single-point upload: refused whole, so the phone keeps it.
    expect((await post(bearer(token), Array.from({ length: 101 }, () => ({ _type: 'location', lat: 1, lon: 1, tst })))).status).toBe(413);
  });

  it('TRACKING-031 — altitudes from Android are corrected to sea level, from iOS kept; the owner can say which', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    const N = meanSeaLevel(40.72, -3.918);
    expect(N).toBeGreaterThan(50);
    expect(N).toBeLessThan(56);
    const fix = (min: number, ele: number) => ({ ...point(-3.918, 40.72, iso(min)), properties: { ...point(-3.918, 40.72, iso(min)).properties, altitude: ele } });
    const alt = () => (testDb.prepare('SELECT altitude FROM tracking_points ORDER BY ts DESC LIMIT 1').get() as { altitude: number }).altitude;

    await post(bearer(token), { locations: [fix(10, 1057)] }, 'Dalvik/2.1.0 (Linux; U; Android 14; Pixel 8)');
    expect(alt()).toBeCloseTo(1057 - N, 1);
    await post(bearer(token), { locations: [fix(9, 1004)] }, 'Overland/2.4 CFNetwork/1494 Darwin/23.4.0');
    expect(alt()).toBe(1004);
    await post(bearer(token), { locations: [fix(8, 1004)] }, 'okhttp/4.12.0');
    expect(alt()).toBeCloseTo(1004 - N, 1);

    // The owner's setting wins over the guess, and only known values pass.
    const set = (v: unknown) => request(app).patch(`/api/tracking/devices/${device.id}`).set('Cookie', authCookie(user.id)).send({ altitude_ref: v });
    expect((await set('feet')).status).toBe(400);
    expect((await set('msl')).body.device.altitude_ref).toBe('msl');
    await post(bearer(token), { locations: [fix(7, 1004)] }, 'Dalvik/2.1.0 (Linux; U; Android 14)');
    expect(alt()).toBe(1004);
    await set('ellipsoid');
    await post(bearer(token), { locations: [fix(6, 1004)] }, 'Overland/2.4 CFNetwork Darwin');
    expect(alt()).toBeCloseTo(1004 - N, 1);
    expect((await set(null)).body.device.altitude_ref).toBeNull();
  });
});

describe('Review of the live tracking (5.9.3)', () => {
  it('TRACKING-032 — a batch sent as text/plain (or with no Content-Type) is read, not answered "ok" with nothing stored', async () => {
    const { user } = createUser(testDb);
    const { token } = await newDevice(user.id);
    const body = JSON.stringify({ locations: [point(-5.84, 43.36, iso(3)), point(-5.83, 43.36, iso(2))] });
    const plain = await request(app).post('/api/tracking/overland').set('Authorization', `Bearer ${token}`).set('Content-Type', 'text/plain').send(body);
    expect(plain.status).toBe(200);
    expect(plain.body).toMatchObject({ result: 'ok', stored: 2 });
    // Not JSON at all: refused, so the phone keeps it.
    const junk = await request(app).post('/api/tracking/overland').set('Authorization', `Bearer ${token}`).set('Content-Type', 'text/plain').send('lat=1&lon=2');
    expect(junk.status).toBe(400);
    expect(junk.body.result).not.toBe('ok');
  });

  it('TRACKING-033 — a body in a format Trek does not know is refused (400), never "ok"; an empty test still is ok', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    const post = (b: unknown) => request(app).post('/api/tracking/overland').set('Authorization', `Bearer ${token}`).send(b as object);
    const fc = await post({ type: 'FeatureCollection', features: [point(-5.84, 43.36, iso(3))] });
    expect(fc.status).toBe(400);
    expect(fc.body.result).toBe('unrecognized_format');
    expect((await post([1, 2])).status).toBe(400);
    expect((await post({})).body).toMatchObject({ result: 'ok' });
    expect((await post({ locations: [] })).body).toMatchObject({ result: 'ok' });
    // OwnTracks with nothing to send gets its own answer, an empty list.
    expect((await post([])).body).toEqual([]);
    const log = testDb.prepare('SELECT http_status FROM tracking_ingests WHERE device_id = ? ORDER BY id').all(device.id) as { http_status: number }[];
    expect(log.map(r => r.http_status)).toEqual([400, 400, 200, 200, 200]);
  });

  it('TRACKING-034 — a time with no zone is UTC, wherever the server runs', async () => {
    const { user } = createUser(testDb);
    const { token } = await newDevice(user.id);
    const t = new Date(Date.now() - 600_000).toISOString().slice(0, 19); // 2026-12-04T10:00:00, no Z
    const res = await send(token, [point(-5.84, 43.36, t), point(-5.83, 43.36, t.replace('T', ' ').slice(0, 16) + ':30')]);
    expect(res.body).toMatchObject({ stored: 2, invalid: 0 });
    const rows = (testDb.prepare('SELECT ts FROM tracking_points').all() as { ts: string }[]).map(r => r.ts);
    expect(rows).toContain(`${t}.000Z`);
    expect(rows).toContain(`${t.slice(0, 16)}:30.000Z`);
  });

  it('TRACKING-035 — retention is applied every night to every device, also one that stopped sending', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    await send(token, [point(-5.84, 43.36, iso(60 * 24 * 3)), point(-5.83, 43.36, iso(10))]);
    // Set straight in the database: the PATCH would prune by itself.
    testDb.prepare('UPDATE tracking_devices SET retention_days = 2 WHERE id = ?').run(device.id);
    const { pruneAll } = await import('../../src/services/trackingService');
    expect(pruneAll()).toBe(1);
    expect((testDb.prepare('SELECT COUNT(*) n FROM tracking_points').get() as { n: number }).n).toBe(1);
  });

  it('TRACKING-036 — the calendar puts each fix on its day in the viewer\'s time zone, summer time or not', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    // 2026-07-14 22:30 UTC is 00:30 on 15 July in Madrid (UTC+2 in summer); 2026-11-20 23:30 UTC is 00:30 on 21 November (UTC+1).
    testDb.prepare('INSERT INTO tracking_points (device_id, ts, lat, lng) VALUES (?, ?, 43.36, -5.84), (?, ?, 43.36, -5.84), (?, ?, 43.36, -5.84)')
      .run(device.id, '2026-07-14T22:30:00.000Z', device.id, '2026-07-14T21:30:00.000Z', device.id, '2026-11-20T23:30:00.000Z');
    void token;
    const days = await request(app).get(`/api/tracking/devices/${device.id}/days`).query({ offset: 60, tz: 'Europe/Madrid' }).set('Cookie', authCookie(user.id));
    expect(days.body.days.map((d: { day: string; points: number }) => [d.day, d.points])).toEqual([['2026-11-21', 1], ['2026-07-15', 1], ['2026-07-14', 1]]);
    // An unknown zone falls back to the offset.
    const bad = await request(app).get(`/api/tracking/devices/${device.id}/days`).query({ offset: 60, tz: 'Mars/Olympus' }).set('Cookie', authCookie(user.id));
    expect(bad.status).toBe(200);
    expect(bad.body.days[0].day).toBe('2026-11-21');
  });

  it('TRACKING-037 — a long matched line (a day\'s drive, tens of thousands of points) is kept', async () => {
    const { user } = createUser(testDb);
    const { device } = await newDevice(user.id);
    const long: [number, number][] = Array.from({ length: 30_000 }, (_, i) => [40 + i * 1e-5, -3.9]);
    const e = { key: 'm29|auto|a|b|30000', group: 'm29|auto|a', from: '2026-11-02T08:00:00.000Z', to: '2026-11-02T14:00:00.000Z', line: long };
    const res = await request(app).put(`/api/tracking/devices/${device.id}/matches`).set('Cookie', authCookie(user.id)).send({ entries: [e] });
    expect(res.body).toEqual({ saved: 1 });
  });

  it('TRACKING-038 — a link\'s answer follows each new upload at once', async () => {
    const { user } = createUser(testDb);
    const { device, token } = await newDevice(user.id);
    const share = await request(app).post(`/api/tracking/devices/${device.id}/share`).set('Cookie', authCookie(user.id)).send({ hours: 2 });
    const link = share.body.device.share.token as string;
    await send(token, [point(-5.84, 43.36, iso(-0.1))]);
    expect((await request(app).get(`/api/tracking/public/${link}`)).body.track).toHaveLength(1);
    await send(token, [point(-5.83, 43.37, iso(-0.2))]);
    const pub = await request(app).get(`/api/tracking/public/${link}`);
    expect(pub.body.track).toHaveLength(2);
    expect(pub.body.last_position).toMatchObject({ lat: 43.37, lng: -5.83 });
    await request(app).delete(`/api/tracking/devices/${device.id}/share`).set('Cookie', authCookie(user.id));
    expect((await request(app).get(`/api/tracking/public/${link}`)).status).toBe(404);
  });
});
