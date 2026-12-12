/**
 * Zona pública #ESTODOBAJADA (4.4) — SITE-001 …
 */
import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import type { Application } from 'express';

// ─────────────────────────────────────────────────────────────────────────────
// Step 1: Bare in-memory DB — schema applied in beforeAll after mocks register
// ─────────────────────────────────────────────────────────────────────────────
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
    getPlaceWithTags: (placeId: number) => {
      const place: any = db.prepare(`
        SELECT p.*, c.name as category_name, c.color as category_color, c.icon as category_icon
        FROM places p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?
      `).get(placeId);
      if (!place) return null;
      const tags = db.prepare(`SELECT t.* FROM tags t JOIN place_tags pt ON t.id = pt.tag_id WHERE pt.place_id = ?`).all(placeId);
      return { ...place, category: place.category_id ? { id: place.category_id, name: place.category_name, color: place.category_color, icon: place.category_icon } : null, tags };
    },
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
vi.mock('../../src/services/memories/immichService', () => ({
  uploadToImmich: vi.fn(async () => null),
  getImmichCredentials: vi.fn(() => null),
}));
const { askAIText } = vi.hoisted(() => ({ askAIText: vi.fn() }));
vi.mock('../../src/services/aiTextService', () => ({ askAIText }));
const { suggestAndApplyCover } = vi.hoisted(() => ({ suggestAndApplyCover: vi.fn() }));
vi.mock('../../src/services/journeyCoverSuggestService', () => ({ suggestAndApplyCover }));
const { suggestJourneyTitle } = vi.hoisted(() => ({ suggestJourneyTitle: vi.fn() }));
vi.mock('../../src/services/journeyTitleSuggestService', () => ({ suggestJourneyTitle }));

import { createApp } from '../../src/app';
import { createTables } from '../../src/db/schema';
import { runMigrations } from '../../src/db/migrations';
import { resetTestDb } from '../helpers/test-db';
import {
  createUser,
  createAdmin,
  createTrip,
  createJourney,
  createJourneyEntry,
  addJourneyContributor,
  createDay,
} from '../helpers/factories';
import { authCookie } from '../helpers/auth';
import { loginAttempts, mfaAttempts } from '../../src/routes/auth';
import { invalidatePermissionsCache } from '../../src/services/permissions';
import { clearSiteCache, sitePhotoOwner } from '../../src/services/siteService';

const app: Application = createApp();

beforeAll(() => { createTables(testDb); runMigrations(testDb); });
beforeEach(() => {
  resetTestDb(testDb);
  loginAttempts.clear();
  mfaAttempts.clear();
  invalidatePermissionsCache();
  clearSiteCache();
  testDb.prepare(
    "INSERT OR REPLACE INTO addons (id, name, description, type, icon, enabled, sort_order) VALUES ('journey', 'Journey', 'Travel journal', 'global', 'Compass', 1, 35)"
  ).run();
});
afterAll(() => { testDb.close(); });

function track(tripId: number, userId: number, dayId: number | null, pts: [number, number, number][]) {
  testDb.prepare(`INSERT INTO gpx_tracks (trip_id, user_id, track_name, total_distance, total_elevation_gain, total_elevation_loss, max_elevation, point_count, points_json, day_id, sort_order)
    VALUES (?, ?, 'Etapa', 12.5, 640, 120, 1180, ?, ?, ?, 0)`)
    .run(tripId, userId, pts.length, JSON.stringify(pts.map(([lat, lng, ele]) => ({ lat, lng, ele }))), dayId);
}
const line: [number, number, number][] = Array.from({ length: 50 }, (_, i) => [41.06 + i * 0.002, -4.72 + i * 0.001, 800 + i * 8]);

function galleryPhoto(journeyId: number, ownerId: number) {
  const tp = testDb.prepare('INSERT INTO trek_photos (provider, owner_id, file_path) VALUES (?, ?, ?)').run('local', ownerId, `journey/p${Math.random()}.jpg`);
  const gp = testDb.prepare('INSERT INTO journey_photos (journey_id, photo_id, created_at) VALUES (?, ?, ?)').run(journeyId, tp.lastInsertRowid, Date.now());
  return { galleryId: Number(gp.lastInsertRowid), photoId: Number(tp.lastInsertRowid) };
}

describe('Zona pública', () => {
  it('SITE-001 — only trips marked public show up, without login, with stats, line and profile but no private data', async () => {
    const { user } = createUser(testDb);
    const pub = createTrip(testDb, user.id, { title: 'Circular de Arévalo' });
    const priv = createTrip(testDb, user.id, { title: 'Secreto' });
    const d1 = createDay(testDb, pub.id, { day_number: 1 });
    track(pub.id, user.id, d1.id, line);
    track(priv.id, user.id, null, line);
    const on = await request(app).put(`/api/trips/${pub.id}`).set('Cookie', authCookie(user.id)).send({ is_public: true });
    expect(on.status).toBe(200);

    const home = await request(app).get('/api/site');
    expect(home.status).toBe(200);
    expect(home.body.routes).toHaveLength(1);
    const r = home.body.routes[0];
    expect(r).toMatchObject({ id: pub.id, title: 'Circular de Arévalo', distance_km: 12.5, gain_m: 640, days: 1 });
    expect(r.profile.length).toBeGreaterThan(10);
    expect(r.profile[r.profile.length - 1][1]).toBe(800 + 49 * 8);
    expect(r.lines[0].length).toBeGreaterThan(10);
    expect(JSON.stringify(home.body)).not.toMatch(/Secreto|email|password/);

    const detail = await request(app).get(`/api/site/routes/${pub.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.stages[0]).toMatchObject({ day_number: 1, distance_km: 12.5 });
    expect((await request(app).get(`/api/site/routes/${priv.id}`)).status).toBe(404);
  });

  it('SITE-002 — the GPX needs an account; anyone logged in can download a public trip, nobody a private one', async () => {
    const { user } = createUser(testDb);
    const { user: other } = createUser(testDb);
    const pub = createTrip(testDb, user.id, { title: 'Ruta' });
    const priv = createTrip(testDb, user.id, { title: 'Privada' });
    track(pub.id, user.id, null, line);
    testDb.prepare('UPDATE trips SET is_public = 1 WHERE id = ?').run(pub.id);
    expect((await request(app).get(`/api/site/routes/${pub.id}/gpx`)).status).toBe(401);
    const g = await request(app).get(`/api/site/routes/${pub.id}/gpx`).set('Cookie', authCookie(other.id));
    expect(g.status).toBe(200);
    expect(g.headers['content-type']).toMatch(/gpx/);
    expect(g.text).toContain('<trkpt');
    expect((await request(app).get(`/api/site/routes/${priv.id}/gpx`).set('Cookie', authCookie(other.id))).status).toBe(404);
  });

  it('SITE-003 — only the owner can make a trip public; a member cannot', async () => {
    const { user: owner } = createUser(testDb);
    const { user: member } = createUser(testDb);
    const t = createTrip(testDb, owner.id, { title: 'Compartido' });
    testDb.prepare('INSERT INTO trip_members (trip_id, user_id) VALUES (?, ?)').run(t.id, member.id);
    expect((await request(app).put(`/api/trips/${t.id}`).set('Cookie', authCookie(member.id)).send({ is_public: true })).status).toBe(403);
    expect((await request(app).put(`/api/trips/${t.id}`).set('Cookie', authCookie(owner.id)).send({ is_public: true })).status).toBe(200);
    expect(testDb.prepare('SELECT is_public FROM trips WHERE id = ?').get(t.id)).toMatchObject({ is_public: 1 });
    expect((await request(app).put(`/api/trips/${t.id}`).set('Cookie', authCookie(owner.id)).send({ is_public: false })).status).toBe(200);
    expect(testDb.prepare('SELECT is_public FROM trips WHERE id = ?').get(t.id)).toMatchObject({ is_public: 0 });
  });

  it('SITE-004 — stories: published posts of journeys an admin marked as site journal; drafts and other journeys stay out', async () => {
    const { user: admin } = createAdmin(testDb);
    const { user } = createUser(testDb);
    const site = createJourney(testDb, admin.id);
    const mine = createJourney(testDb, user.id);
    const put = (jid: number, uid: number, id: string, b: object) =>
      request(app).put(`/api/journeys/${jid}/blog/posts/${id}`).set('Cookie', authCookie(uid)).send(b);
    const ph = galleryPhoto(site.id, admin.id);
    expect((await put(site.id, admin.id, 'c0ffee00-0000-4000-8000-000000000001', { title: 'Nos dijeron que era todo bajada', status: 'published', post_date: '2026-05-01', blocks: [{ id: 'p', type: 'photo', photo: ph, layout: 'full' }] })).status).toBe(201);
    await put(site.id, admin.id, 'c0ffee00-0000-4000-8000-000000000002', { title: 'Borrador', status: 'draft', blocks: [] });
    await put(mine.id, user.id, 'c0ffee00-0000-4000-8000-000000000003', { title: 'De otro', status: 'published', blocks: [] });

    expect((await request(app).get('/api/site')).body.stories).toEqual([]);
    expect((await request(app).put(`/api/site/journals/${site.id}`).set('Cookie', authCookie(user.id)).send({ on: true })).status).toBe(403);
    expect((await request(app).put(`/api/site/journals/${site.id}`).set('Cookie', authCookie(admin.id)).send({ on: true })).status).toBe(200);

    const home = await request(app).get('/api/site');
    expect(home.body.stories.map((s: any) => s.title)).toEqual(['Nos dijeron que era todo bajada']);
    expect(home.body.stories[0].author).toEqual({ username: admin.username });
    const story = await request(app).get('/api/site/stories/nos-dijeron-que-era-todo-bajada');
    expect(story.status).toBe(200);
    expect(story.body.post.blocks[0].photo.photoId).toBe(ph.photoId);
    expect((await request(app).get('/api/site/stories/borrador')).status).toBe(404);
    expect((await request(app).get('/api/site/stories/de-otro')).status).toBe(404);
  });

  it('SITE-005 — photos are served only when they belong to a site journal', async () => {
    const { user: admin } = createAdmin(testDb);
    const { user } = createUser(testDb);
    const site = createJourney(testDb, admin.id);
    const other = createJourney(testDb, user.id);
    testDb.prepare('UPDATE journeys SET site_journal = 1 WHERE id = ?').run(site.id);
    const priv = galleryPhoto(other.id, user.id);
    expect((await request(app).get(`/api/site/photos/${priv.photoId}/thumbnail`)).status).toBe(404);
    expect((await request(app).get('/api/site/photos/abc/thumbnail')).status).toBe(404);
    const ok = galleryPhoto(site.id, admin.id);
    expect(sitePhotoOwner(ok.photoId)).toBe(admin.id);
    expect(sitePhotoOwner(priv.photoId)).toBeNull();
  });

  it('SITE-006 — the home says whether visitors can sign up', async () => {
    testDb.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('allow_registration', 'false')").run();
    expect((await request(app).get('/api/site')).body.registration).toBe(false);
    testDb.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('allow_registration', 'true')").run();
    expect((await request(app).get('/api/site')).body.registration).toBe(true);
  });
});

describe('Panel «Sitio público» (admin)', () => {
  it('SITE-ADM-001 — only an admin sees and changes the panel', async () => {
    const { user } = createUser(testDb);
    expect((await request(app).get('/api/site/admin')).status).toBe(401);
    expect((await request(app).get('/api/site/admin').set('Cookie', authCookie(user.id))).status).toBe(403);
    expect((await request(app).put('/api/site/admin/texts').set('Cookie', authCookie(user.id)).send({ texts: { es: { joinTitle: 'x' } } })).status).toBe(403);
    expect((await request(app).put('/api/site/admin/hero').set('Cookie', authCookie(user.id)).send({ hero: null })).status).toBe(403);
    expect((await request(app).put('/api/site/admin/routes/order').set('Cookie', authCookie(user.id)).send({ ids: [] })).status).toBe(403);
  });

  it('SITE-ADM-002 — publish, unpublish and order routes; unordered ones go on top', async () => {
    const { user: admin } = createAdmin(testDb);
    const { user } = createUser(testDb);
    const a = createTrip(testDb, user.id, { title: 'A' });
    const b = createTrip(testDb, user.id, { title: 'B' });
    const c = createTrip(testDb, user.id, { title: 'C' });
    const put = (path: string, body: object) => request(app).put(`/api/site/admin${path}`).set('Cookie', authCookie(admin.id)).send(body);

    for (const t of [a, b]) expect((await put(`/routes/${t.id}`, { public: true })).status).toBe(200);
    const panel = await request(app).get('/api/site/admin').set('Cookie', authCookie(admin.id));
    expect(panel.body.routes.map((r: any) => r.title).sort()).toEqual(['A', 'B']);
    expect(panel.body.candidates.map((r: any) => r.title)).toContain('C');

    expect((await put('/routes/order', { ids: [a.id, b.id] })).status).toBe(200);
    expect((await request(app).get('/api/site')).body.routes.map((r: any) => r.title)).toEqual(['A', 'B']);
    expect((await put('/routes/order', { ids: [b.id, a.id] })).status).toBe(200);
    expect((await request(app).get('/api/site')).body.routes.map((r: any) => r.title)).toEqual(['B', 'A']);

    await put(`/routes/${c.id}`, { public: true });
    expect((await request(app).get('/api/site')).body.routes.map((r: any) => r.title)).toEqual(['C', 'B', 'A']);

    await put(`/routes/${b.id}`, { public: false });
    expect((await request(app).get('/api/site')).body.routes.map((r: any) => r.title)).toEqual(['C', 'A']);
    expect(testDb.prepare('SELECT site_order FROM trips WHERE id = ?').get(b.id)).toMatchObject({ site_order: null });

    expect((await put('/routes/order', { ids: ['x'] })).status).toBe(400);
    expect((await put('/routes/999999', { public: true })).status).toBe(404);
  });

  it('SITE-ADM-003 — the pinned cover only takes what is on the site, and falls back when it leaves', async () => {
    const { user: admin } = createAdmin(testDb);
    const pub = createTrip(testDb, admin.id, { title: 'Pública' });
    const priv = createTrip(testDb, admin.id, { title: 'Privada' });
    testDb.prepare('UPDATE trips SET is_public = 1 WHERE id = ?').run(pub.id);
    const put = (hero: unknown) => request(app).put('/api/site/admin/hero').set('Cookie', authCookie(admin.id)).send({ hero });

    expect((await request(app).get('/api/site')).body.hero).toBeNull();
    expect((await put(`route:${priv.id}`)).status).toBe(400);
    expect((await put('story:nope')).status).toBe(400);
    expect((await put('cualquier cosa')).status).toBe(400);
    expect((await put(`route:${pub.id}`)).status).toBe(200);
    expect((await request(app).get('/api/site')).body.hero).toEqual({ kind: 'route', id: pub.id });

    // Si la ruta deja de ser pública, la portada vuelve a ser automática.
    testDb.prepare('UPDATE trips SET is_public = 0 WHERE id = ?').run(pub.id);
    clearSiteCache();
    expect((await request(app).get('/api/site')).body.hero).toBeNull();

    expect((await put(null)).status).toBe(200);
    expect(testDb.prepare("SELECT 1 FROM app_settings WHERE key = 'site_hero'").get()).toBeUndefined();
  });

  it('SITE-ADM-004 — texts: only known keys and languages, trimmed, empty ones dropped; served on every public page', async () => {
    const { user: admin } = createAdmin(testDb);
    const pub = createTrip(testDb, admin.id, { title: 'Ruta' });
    testDb.prepare('UPDATE trips SET is_public = 1 WHERE id = ?').run(pub.id);
    const r = await request(app).put('/api/site/admin/texts').set('Cookie', authCookie(admin.id)).send({
      texts: {
        es: { joinTitle: '  Apúntate  ', joinText: '', inventado: 'no', footerNote: 'x'.repeat(1000) },
        en: { routesSub: 'Every route' },
        fr: { joinTitle: 'non' },
      },
    });
    expect(r.status).toBe(200);
    expect(r.body.texts).toEqual({ es: { joinTitle: 'Apúntate', footerNote: 'x'.repeat(400) }, en: { routesSub: 'Every route' } });
    expect((await request(app).get('/api/site')).body.texts.es.joinTitle).toBe('Apúntate');
    expect((await request(app).get(`/api/site/routes/${pub.id}`)).body.texts.en.routesSub).toBe('Every route');

    await request(app).put('/api/site/admin/texts').set('Cookie', authCookie(admin.id)).send({ texts: {} });
    expect((await request(app).get('/api/site')).body.texts).toEqual({});
  });

  it('SITE-ADM-006 — a route\'s public version replaces its title, text and cover on the site and in the GPX, without leaking the trip\'s own', async () => {
    const { user: admin } = createAdmin(testDb);
    const t = createTrip(testDb, admin.id, { title: 'Viaje interno', description: 'Reservas: llamar a Paco' });
    track(t.id, admin.id, null, line);
    testDb.prepare('UPDATE trips SET is_public = 1 WHERE id = ?').run(t.id);
    const put = (body: object) => request(app).put(`/api/site/admin/routes/${t.id}/public-version`).set('Cookie', authCookie(admin.id)).send(body);

    const r = await put({ title: '  Circular de Arévalo ', description: 'Tres días por La Moraña.', cover: 'https://example.org/a.jpg', slug: 'circular-de-arevalo' });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ site_title: 'Circular de Arévalo', site_slug: 'circular-de-arevalo' });

    const home = await request(app).get('/api/site');
    expect(home.body.routes[0]).toMatchObject({ id: t.id, slug: 'circular-de-arevalo', title: 'Circular de Arévalo', description: 'Tres días por La Moraña.', cover_image: 'https://example.org/a.jpg' });
    expect(JSON.stringify(home.body)).not.toMatch(/Viaje interno|Paco|site_title|trip_description/);

    const bySlug = await request(app).get('/api/site/routes/circular-de-arevalo');
    expect(bySlug.status).toBe(200);
    expect(bySlug.body).toMatchObject({ id: t.id, title: 'Circular de Arévalo' });
    expect((await request(app).get(`/api/site/routes/${t.id}`)).body.title).toBe('Circular de Arévalo');

    const gpx = await request(app).get('/api/site/routes/circular-de-arevalo/gpx').set('Cookie', authCookie(admin.id));
    expect(gpx.status).toBe(200);
    expect(gpx.text).toContain('<name>Circular de Arévalo</name>');
    expect(gpx.text).not.toContain('Paco');
    expect(gpx.headers['content-disposition']).toContain('Circular_de_Arevalo.gpx');

    // Vacío = lo del viaje; solo cambia lo que se manda.
    await put({ description: '' });
    expect((await request(app).get('/api/site')).body.routes[0]).toMatchObject({ title: 'Circular de Arévalo', description: 'Reservas: llamar a Paco' });

    // Una ruta que deja de ser pública no se sirve tampoco por su dirección.
    testDb.prepare('UPDATE trips SET is_public = 0 WHERE id = ?').run(t.id);
    clearSiteCache();
    expect((await request(app).get('/api/site/routes/circular-de-arevalo')).status).toBe(404);
  });

  it('SITE-ADM-007 — the address must be valid and unique; the cover an https address or an upload', async () => {
    const { user: admin } = createAdmin(testDb);
    const a = createTrip(testDb, admin.id, { title: 'A' });
    const b = createTrip(testDb, admin.id, { title: 'B' });
    const put = (id: number, body: object) => request(app).put(`/api/site/admin/routes/${id}/public-version`).set('Cookie', authCookie(admin.id)).send(body);

    expect((await put(a.id, { slug: 'ruta-a' })).status).toBe(200);
    expect((await put(b.id, { slug: 'Ruta-A' })).status).toBe(409);
    for (const slug of ['12345', 'con espacios', 'ñandú', '-mal', 'ab']) {
      const r = await put(b.id, { slug });
      expect(r.status, slug).toBe(400);
      expect(r.body.field).toBe('slug');
    }
    for (const cover of ['http://inseguro.org/x.jpg', 'javascript:alert(1)', '/uploads/../etc/passwd', '/otra/cosa.jpg']) {
      expect((await put(b.id, { cover })).status, cover).toBe(400);
    }
    expect((await put(b.id, { cover: '/uploads/covers/b.jpg' })).status).toBe(200);
    expect((await put(999999, { title: 'x' })).status).toBe(404);

    const { user } = createUser(testDb);
    expect((await request(app).put(`/api/site/admin/routes/${a.id}/public-version`).set('Cookie', authCookie(user.id)).send({ title: 'x' })).status).toBe(403);

    const panel = await request(app).get('/api/site/admin').set('Cookie', authCookie(admin.id));
    expect(panel.status).toBe(200);
  });

  it('SITE-ADM-008 — a draft and a scheduled route stay off the site (also by address and GPX) but show in the admin preview; the scheduled one comes out by itself', async () => {
    const { user: admin } = createAdmin(testDb);
    const t = createTrip(testDb, admin.id, { title: 'En preparación' });
    track(t.id, admin.id, null, line);
    const state = (body: object) => request(app).put(`/api/site/admin/routes/${t.id}/state`).set('Cookie', authCookie(admin.id)).send(body);
    const panel = async () => (await request(app).get('/api/site/admin').set('Cookie', authCookie(admin.id))).body;
    const preview = () => request(app).get(`/api/site/admin/routes/${t.id}/preview`).set('Cookie', authCookie(admin.id));
    const offSite = async () => {
      clearSiteCache();
      expect((await request(app).get('/api/site')).body.routes).toEqual([]);
      expect((await request(app).get(`/api/site/routes/${t.id}`)).status).toBe(404);
      expect((await request(app).get('/api/site/routes/en-preparacion')).status).toBe(404);
      expect((await request(app).get(`/api/site/routes/${t.id}/gpx`).set('Cookie', authCookie(admin.id))).status).toBe(404);
    };
    await request(app).put(`/api/site/admin/routes/${t.id}/public-version`).set('Cookie', authCookie(admin.id)).send({ slug: 'en-preparacion' });

    // Borrador
    expect((await state({ state: 'draft' })).status).toBe(200);
    await offSite();
    let p = await panel();
    expect(p.drafts.map((r: any) => r.id)).toEqual([t.id]);
    expect(p.routes).toEqual([]);
    expect(p.candidates.map((r: any) => r.id)).not.toContain(t.id);
    expect((await preview()).body).toMatchObject({ id: t.id, title: 'En preparación', preview: { state: 'draft' } });
    expect((await request(app).get(`/api/site/admin/routes/en-preparacion/preview`).set('Cookie', authCookie(admin.id))).status).toBe(200);
    // Una portada fijada no puede apuntar a un borrador.
    expect((await request(app).put('/api/site/admin/hero').set('Cookie', authCookie(admin.id)).send({ hero: `route:${t.id}` })).status).toBe(400);

    // Programada
    for (const at of [Date.now() - 1000, 'mañana', Date.now() + 3 * 365 * 24 * 3600 * 1000]) {
      expect((await state({ state: 'scheduled', at })).status, String(at)).toBe(400);
    }
    expect((await state({ state: 'otra' })).status).toBe(400);
    const at = Date.now() + 24 * 3600 * 1000;
    expect((await state({ state: 'scheduled', at: new Date(at).toISOString() })).status).toBe(200);
    await offSite();
    p = await panel();
    expect(p.scheduled).toMatchObject([{ id: t.id, state: 'scheduled', publish_at: at }]);
    expect(p.drafts).toEqual([]);
    expect((await preview()).body.preview).toEqual({ state: 'scheduled', publish_at: at });

    // Llega la hora: sale sola, con esa fecha de publicación.
    testDb.prepare('UPDATE trips SET site_publish_at = ?, published_at = ? WHERE id = ?').run(Date.now() - 1000, Date.now() - 1000, t.id);
    clearSiteCache();
    expect((await request(app).get('/api/site')).body.routes.map((r: any) => r.id)).toEqual([t.id]);
    expect((await request(app).get('/api/site/routes/en-preparacion')).status).toBe(200);
    expect((await panel()).routes.map((r: any) => r.state)).toEqual(['published']);

    // Programada otra vez y «Publicar ahora»: sale ya, con la fecha de hoy.
    await state({ state: 'scheduled', at });
    expect((await state({ state: 'published' })).status).toBe(200);
    const row = testDb.prepare('SELECT is_public, site_draft, site_publish_at, published_at FROM trips WHERE id = ?').get(t.id) as any;
    expect(row).toMatchObject({ is_public: 1, site_draft: 0, site_publish_at: null });
    expect(row.published_at).toBeLessThanOrEqual(Date.now());

    // Quitar de la web
    expect((await state({ state: 'none' })).status).toBe(200);
    await offSite();
    expect((await panel()).candidates.map((r: any) => r.id)).toContain(t.id);

    expect((await request(app).put('/api/site/admin/routes/999999/state').set('Cookie', authCookie(admin.id)).send({ state: 'draft' })).status).toBe(404);
    const { user } = createUser(testDb);
    expect((await request(app).put(`/api/site/admin/routes/${t.id}/state`).set('Cookie', authCookie(user.id)).send({ state: 'published' })).status).toBe(403);
    expect((await request(app).get(`/api/site/admin/routes/${t.id}/preview`).set('Cookie', authCookie(user.id))).status).toBe(403);
    expect((await request(app).get(`/api/site/admin/routes/${t.id}/preview`)).status).toBe(401);
  });

  it('SITE-ADM-009 — the trip form switch publishes now and clears a draft', async () => {
    const { user: admin } = createAdmin(testDb);
    const t = createTrip(testDb, admin.id, { title: 'Desde el formulario' });
    await request(app).put(`/api/site/admin/routes/${t.id}/state`).set('Cookie', authCookie(admin.id)).send({ state: 'draft' });
    expect((await request(app).put(`/api/trips/${t.id}`).set('Cookie', authCookie(admin.id)).send({ is_public: true })).status).toBe(200);
    expect(testDb.prepare('SELECT is_public, site_draft FROM trips WHERE id = ?').get(t.id)).toEqual({ is_public: 1, site_draft: 0 });
    expect((await request(app).get('/api/site')).body.routes.map((r: any) => r.id)).toEqual([t.id]);
  });

  it('SITE-PAGE-001 — a post becomes a page at its address, in the menu in order, only while published; only its own photos go public; it stops being a story', async () => {
    const { user: admin } = createAdmin(testDb);
    const j = createJourney(testDb, admin.id);
    testDb.prepare('UPDATE journeys SET site_journal = 1 WHERE id = ?').run(j.id);
    const shown = galleryPhoto(j.id, admin.id);
    const other = galleryPhoto(j.id, admin.id);
    testDb.prepare('UPDATE journeys SET site_journal = 0 WHERE id = ?').run(j.id);
    const post = (id: string, b: object) => request(app).put(`/api/journeys/${j.id}/blog/posts/${id}`).set('Cookie', authCookie(admin.id)).send(b);
    const A = 'c0ffee00-0000-4000-8000-0000000000a1';
    const B = 'c0ffee00-0000-4000-8000-0000000000b2';
    expect((await post(A, { title: 'Quiénes somos', status: 'published', blocks: [{ id: 'p', type: 'photo', photo: shown, layout: 'full' }, { id: 't', type: 'paragraph', text: 'Somos ciclistas.' }] })).status).toBe(201);
    expect((await post(B, { title: 'Contacto', status: 'draft', blocks: [] })).status).toBe(201);
    const put = (id: string, body: object) => request(app).put(`/api/site/admin/pages/${id}`).set('Cookie', authCookie(admin.id)).send(body);

    // Candidatos en el panel
    let panel = (await request(app).get('/api/site/admin').set('Cookie', authCookie(admin.id))).body;
    expect(panel.page_candidates.map((p: any) => p.post_id)).toEqual(expect.arrayContaining([A, B]));

    expect((await put(A, { slug: 'Quienes-Somos' })).body).toEqual({ ok: true, slug: 'quienes-somos', in_menu: true });
    expect((await put(B, { slug: 'contacto' })).status).toBe(200);
    for (const slug of ['quienes-somos', '123', 'ab', 'con espacios', '']) {
      expect((await put(B, { slug })).status, String(slug)).toBe(slug === 'quienes-somos' ? 409 : 400);
    }
    expect((await put('no-existe', { slug: 'nada-de-nada' })).status).toBe(404);

    // Publicada → en la web y en el menú; el borrador no.
    clearSiteCache();
    const page = await request(app).get('/api/site/pages/quienes-somos');
    expect(page.status).toBe(200);
    expect(page.body.post).toMatchObject({ title: 'Quiénes somos' });
    expect(page.body.post.blocks[1].text).toBe('Somos ciclistas.');
    expect(page.body.menu).toEqual([{ slug: 'quienes-somos', title: 'Quiénes somos' }]);
    expect((await request(app).get('/api/site/pages/contacto')).status).toBe(404);
    expect((await request(app).get('/api/site')).body.menu).toEqual([{ slug: 'quienes-somos', title: 'Quiénes somos' }]);

    // Solo sus fotos se sirven; el resto de la travesía no.
    expect(sitePhotoOwner(shown.photoId)).toBe(admin.id);
    expect(sitePhotoOwner(other.photoId)).toBeNull();

    // Publicar la segunda, ordenar, sacar del menú.
    await post(B, { title: 'Contacto', status: 'published', blocks: [], base_version: 1 });
    clearSiteCache();
    expect((await request(app).get('/api/site')).body.menu.map((m: any) => m.slug)).toEqual(['quienes-somos', 'contacto']);
    expect((await request(app).put('/api/site/admin/pages/order').set('Cookie', authCookie(admin.id)).send({ ids: [B, A] })).status).toBe(200);
    expect((await request(app).get('/api/site')).body.menu.map((m: any) => m.slug)).toEqual(['contacto', 'quienes-somos']);
    expect((await put(A, { in_menu: false })).body).toMatchObject({ slug: 'quienes-somos', in_menu: false });
    expect((await request(app).get('/api/site')).body.menu.map((m: any) => m.slug)).toEqual(['contacto']);
    expect((await request(app).get('/api/site/pages/quienes-somos')).status).toBe(200);

    // Una página no es relato aunque su travesía alimente «Relatos».
    testDb.prepare('UPDATE journeys SET site_journal = 1 WHERE id = ?').run(j.id);
    clearSiteCache();
    expect((await request(app).get('/api/site')).body.stories).toEqual([]);
    expect((await request(app).get('/api/site/stories/quienes-somos')).status).toBe(404);

    // Quitar la página: vuelve a ser relato.
    expect((await request(app).delete(`/api/site/admin/pages/${A}`).set('Cookie', authCookie(admin.id))).status).toBe(200);
    clearSiteCache();
    expect((await request(app).get('/api/site/pages/quienes-somos')).status).toBe(404);
    expect((await request(app).get('/api/site')).body.stories.map((s: any) => s.id)).toEqual([A]);
    expect((await request(app).delete(`/api/site/admin/pages/${A}`).set('Cookie', authCookie(admin.id))).status).toBe(404);

    panel = (await request(app).get('/api/site/admin').set('Cookie', authCookie(admin.id))).body;
    expect(panel.pages).toMatchObject([{ post_id: B, slug: 'contacto', in_menu: true, title: 'Contacto', status: 'published', journey_id: j.id }]);

    const { user } = createUser(testDb);
    expect((await request(app).put(`/api/site/admin/pages/${B}`).set('Cookie', authCookie(user.id)).send({ slug: 'mia-mia' })).status).toBe(403);
    expect((await request(app).delete(`/api/site/admin/pages/${B}`)).status).toBe(401);
    expect((await request(app).put('/api/site/admin/pages/order').set('Cookie', authCookie(admin.id)).send({ ids: [1] })).status).toBe(400);
  });

  it('SITE-ADM-005 — changes are written to the audit log', async () => {
    const { user: admin } = createAdmin(testDb);
    await request(app).put('/api/site/admin/texts').set('Cookie', authCookie(admin.id)).send({ texts: { es: { joinTitle: 'Hola' } } });
    expect(testDb.prepare("SELECT action FROM audit_log WHERE action = 'site.texts'").get()).toBeTruthy();
  });
});
