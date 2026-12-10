/**
 * Draft entries from gallery photos, and the entry PATCH field whitelist.
 */
import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import type { Application } from 'express';

const { testDb, dbMock } = vi.hoisted(() => {
  const Database = require('better-sqlite3');
  const db = new Database(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  return { testDb: db, dbMock: { db, closeDb: () => {}, reinitialize: () => {} } };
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
const geo = vi.hoisted(() => ({ reverseGeocode: vi.fn(async (lat: string) => ({ name: Number(lat) > 42.6 ? 'Benasque' : 'Jaca', address: null })) }));
vi.mock('../../src/services/mapsService', async (orig) => ({
  ...(await orig<typeof import('../../src/services/mapsService')>()),
  reverseGeocode: geo.reverseGeocode,
}));
vi.mock('../../src/services/memories/immichJourneyImport', async (orig) => ({
  ...(await orig<typeof import('../../src/services/memories/immichJourneyImport')>()),
  throttleNominatim: async () => {},
}));

import { createApp } from '../../src/app';
import { createTables } from '../../src/db/schema';
import { runMigrations } from '../../src/db/migrations';
import { resetTestDb } from '../helpers/test-db';
import { createUser, createJourney, createJourneyEntry, addJourneyContributor } from '../helpers/factories';
import { authCookie } from '../helpers/auth';
import { invalidatePermissionsCache } from '../../src/services/permissions';
import { groupPhotosForDrafts } from '../../src/services/journeyPhotoDraftService';

const app: Application = createApp();

beforeAll(() => { createTables(testDb); runMigrations(testDb); });
beforeEach(() => {
  resetTestDb(testDb);
  invalidatePermissionsCache();
  geo.reverseGeocode.mockClear();
  testDb.prepare(
    "INSERT OR REPLACE INTO addons (id, name, description, type, icon, enabled, sort_order) VALUES ('journey', 'Journey', 'Travel journal', 'global', 'Compass', 1, 35)"
  ).run();
});
afterAll(() => { testDb.close(); });

let seq = 0;
/** A gallery photo of the journey with its own date and position. */
function galleryPhoto(journeyId: number, userId: number, takenAt: string | null, lat?: number, lng?: number): number {
  seq++;
  const tp = testDb.prepare('INSERT INTO trek_photos (provider, asset_id, owner_id, taken_at, lat, lng) VALUES (?, ?, ?, ?, ?, ?)')
    .run('immich', `asset-${seq}`, userId, takenAt, lat ?? null, lng ?? null);
  const jp = testDb.prepare('INSERT INTO journey_photos (journey_id, photo_id, sort_order, created_at) VALUES (?, ?, ?, ?)')
    .run(journeyId, Number(tp.lastInsertRowid), seq, Date.now());
  return Number(jp.lastInsertRowid);
}

// Jaca ≈ 42.57,-0.55; Benasque ≈ 42.60,0.52 (far apart); a spot 300 m from Jaca.
const JACA: [number, number] = [42.5700, -0.5500];
const JACA_NEAR: [number, number] = [42.5725, -0.5490];
const BENASQUE: [number, number] = [42.6050, 0.5230];

describe('groupPhotosForDrafts', () => {
  it('DRAFT-001 — one group per day and place; undated photos are left out', () => {
    const groups = groupPhotosForDrafts([
      { gallery_id: 1, taken_at: '2026-07-01T09:00:00', lat: JACA[0], lng: JACA[1] },
      { gallery_id: 2, taken_at: '2026-07-01T09:40:00', lat: JACA_NEAR[0], lng: JACA_NEAR[1] },
      { gallery_id: 3, taken_at: '2026-07-01T17:00:00', lat: BENASQUE[0], lng: BENASQUE[1] },
      { gallery_id: 4, taken_at: '2026-07-01T16:30:00', lat: null, lng: null },
      { gallery_id: 5, taken_at: '2026-07-02T10:00:00', lat: null, lng: null },
      { gallery_id: 6, taken_at: null, lat: JACA[0], lng: JACA[1] },
    ]);
    expect(groups.map(g => ({ date: g.date, ids: g.galleryIds.sort() }))).toEqual([
      { date: '2026-07-01', ids: [1, 2] },
      { date: '2026-07-01', ids: [3, 4] }, // the GPS-less 16:30 photo joins the place closest in time
      { date: '2026-07-02', ids: [5] },
    ]);
    expect(groups[2].lat).toBeNull();
  });

  it('DRAFT-002 — the same place on two days makes two drafts', () => {
    const groups = groupPhotosForDrafts([
      { gallery_id: 1, taken_at: '2026-07-01T20:00:00', lat: JACA[0], lng: JACA[1] },
      { gallery_id: 2, taken_at: '2026-07-02T08:00:00', lat: JACA[0], lng: JACA[1] },
    ]);
    expect(groups).toHaveLength(2);
  });
});

describe('POST /api/journeys/:id/entries/drafts-from-photos', () => {
  it('DRAFT-010 — drafts entries with place names and photos; running it again drafts nothing new', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    galleryPhoto(j.id, user.id, '2026-07-01T09:00:00', ...JACA);
    galleryPhoto(j.id, user.id, '2026-07-01T09:30:00', ...JACA_NEAR);
    galleryPhoto(j.id, user.id, '2026-07-02T12:00:00', ...BENASQUE);
    galleryPhoto(j.id, user.id, null);

    const res = await request(app).post(`/api/journeys/${j.id}/entries/drafts-from-photos`).set('Cookie', authCookie(user.id)).send({ lang: 'es' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ created: 2, photos: 3, skipped_undated: 1, truncated: false });
    expect(geo.reverseGeocode).toHaveBeenCalledWith(expect.any(String), expect.any(String), 'es');

    const entries = testDb.prepare('SELECT * FROM journey_entries WHERE journey_id = ? ORDER BY entry_date').all(j.id) as any[];
    expect(entries.map(e => [e.entry_date, e.entry_time, e.location_name, e.is_draft])).toEqual([
      ['2026-07-01', '09:00', 'Jaca', 1],
      ['2026-07-02', '12:00', 'Benasque', 1],
    ]);
    expect(testDb.prepare('SELECT COUNT(*) AS n FROM journey_entry_photos WHERE entry_id = ?').get(entries[0].id)).toMatchObject({ n: 2 });

    const again = await request(app).post(`/api/journeys/${j.id}/entries/drafts-from-photos`).set('Cookie', authCookie(user.id)).send({});
    expect(again.status).toBe(200);
    expect(again.body.created).toBe(0);
  });

  it('DRAFT-011 — viewers and strangers cannot draft', async () => {
    const { user } = createUser(testDb);
    const { user: viewer } = createUser(testDb);
    const { user: stranger } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    addJourneyContributor(testDb, j.id, viewer.id, 'viewer');
    galleryPhoto(j.id, user.id, '2026-07-01T09:00:00', ...JACA);
    expect((await request(app).post(`/api/journeys/${j.id}/entries/drafts-from-photos`).set('Cookie', authCookie(viewer.id))).status).toBe(404);
    expect((await request(app).post(`/api/journeys/${j.id}/entries/drafts-from-photos`).set('Cookie', authCookie(stranger.id))).status).toBe(404);
    expect(testDb.prepare('SELECT COUNT(*) AS n FROM journey_entries').get()).toMatchObject({ n: 0 });
  });

  it('DRAFT-012 — drafts stay off the public link until kept', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    galleryPhoto(j.id, user.id, '2026-07-01T09:00:00', ...JACA);
    await request(app).post(`/api/journeys/${j.id}/entries/drafts-from-photos`).set('Cookie', authCookie(user.id)).send({});
    const { token } = (await request(app).post(`/api/journeys/${j.id}/share-link`).set('Cookie', authCookie(user.id)).send({})).body;

    expect((await request(app).get(`/api/public/journey/${token}`)).body.entries).toHaveLength(0);

    const draft = testDb.prepare('SELECT id FROM journey_entries WHERE journey_id = ?').get(j.id) as { id: number };
    const kept = await request(app).patch(`/api/journeys/entries/${draft.id}`).set('Cookie', authCookie(user.id)).send({ is_draft: false });
    expect(kept.body.is_draft).toBe(0);
    expect((await request(app).get(`/api/public/journey/${token}`)).body.entries).toHaveLength(1);
  });
});

describe('PATCH /api/journeys/entries/:id field whitelist', () => {
  it('DRAFT-020 — body keys that are not entry fields never reach the SQL', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    const other = createJourney(testDb, user.id);
    const e = createJourneyEntry(testDb, j.id, user.id, { title: 'Antes' });
    const res = await request(app).patch(`/api/journeys/entries/${e.id}`).set('Cookie', authCookie(user.id)).send({
      'title = (SELECT password_hash FROM users LIMIT 1), story': 'x',
      journey_id: other.id,
      author_id: 999,
      title: 'Después',
    });
    expect(res.status).toBe(200);
    const row = testDb.prepare('SELECT journey_id, author_id, title FROM journey_entries WHERE id = ?').get(e.id) as any;
    expect(row).toEqual({ journey_id: j.id, author_id: user.id, title: 'Después' });
  });
});
