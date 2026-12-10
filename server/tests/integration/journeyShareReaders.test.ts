/**
 * Journey public link for readers: password, expiry, views, comments, followers.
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
const mail = vi.hoisted(() => ({ sendEmail: vi.fn(async () => true), smtp: { on: true } }));
vi.mock('../../src/services/notifications', async (orig) => ({
  ...(await orig<typeof import('../../src/services/notifications')>()),
  sendEmail: mail.sendEmail,
  isSmtpConfigured: () => mail.smtp.on,
  getAppUrl: () => 'https://trek.example',
}));

import { createApp } from '../../src/app';
import { createTables } from '../../src/db/schema';
import { runMigrations } from '../../src/db/migrations';
import { resetTestDb } from '../helpers/test-db';
import { createUser, createJourney, createJourneyEntry, addJourneyContributor } from '../helpers/factories';
import { authCookie } from '../helpers/auth';
import { invalidatePermissionsCache } from '../../src/services/permissions';
import { resetUnlockAttempts } from '../../src/services/journeyShareAccess';
import { sendDigests } from '../../src/services/journeyFollowService';

const app: Application = createApp();

beforeAll(() => { createTables(testDb); runMigrations(testDb); });
beforeEach(() => {
  resetTestDb(testDb);
  invalidatePermissionsCache();
  resetUnlockAttempts();
  mail.sendEmail.mockClear();
  mail.smtp.on = true;
  testDb.prepare(
    "INSERT OR REPLACE INTO addons (id, name, description, type, icon, enabled, sort_order) VALUES ('journey', 'Journey', 'Travel journal', 'global', 'Compass', 1, 35)"
  ).run();
});
afterAll(() => { testDb.close(); });

async function share(ownerId: number, journeyId: number, body: Record<string, unknown> = {}) {
  const res = await request(app).post(`/api/journeys/${journeyId}/share-link`).set('Cookie', authCookie(ownerId))
    .send({ share_timeline: true, share_gallery: true, share_map: true, ...body });
  return res;
}

/** Cookies from a response, ready to send back. */
function cookiesOf(res: request.Response): string[] {
  const raw = res.headers['set-cookie'] as unknown as string[] | undefined;
  return (raw || []).map(c => c.split(';')[0]);
}

describe('Share link settings', () => {
  it('JSR-001 — only people who can open the journey may read its share link', async () => {
    const { user: owner } = createUser(testDb);
    const { user: stranger } = createUser(testDb);
    const j = createJourney(testDb, owner.id);
    await share(owner.id, j.id);
    expect((await request(app).get(`/api/journeys/${j.id}/share-link`).set('Cookie', authCookie(stranger.id))).status).toBe(404);
    const mine = await request(app).get(`/api/journeys/${j.id}/share-link`).set('Cookie', authCookie(owner.id));
    expect(mine.status).toBe(200);
    expect(mine.body.link).toMatchObject({ has_password: false, expires_at: null, view_count: 0, allow_comments: false, allow_follow: false });
    expect(JSON.stringify(mine.body)).not.toContain('password_hash');
  });

  it('JSR-002 — a short password or a past expiry is refused; omitted options are kept', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    expect((await share(user.id, j.id, { password: 'abc' })).body.error).toBe('password_too_short');
    expect((await share(user.id, j.id, { expires_at: '2001-01-01T00:00:00Z' })).body.error).toBe('invalid_expiry');
    await share(user.id, j.id, { password: 'secreto', allow_comments: true });
    await share(user.id, j.id, { share_map: false }); // a toggle only
    const link = (await request(app).get(`/api/journeys/${j.id}/share-link`).set('Cookie', authCookie(user.id))).body.link;
    expect(link).toMatchObject({ has_password: true, allow_comments: true, share_map: false });
    await share(user.id, j.id, { password: null });
    const after = (await request(app).get(`/api/journeys/${j.id}/share-link`).set('Cookie', authCookie(user.id))).body.link;
    expect(after.has_password).toBe(false);
  });
});

describe('Password and expiry', () => {
  it('JSR-010 — a protected link answers 401 until the right password unlocks it, photos and book included', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    const { token } = (await share(user.id, j.id, { password: 'secreto', share_book: true })).body;

    expect((await request(app).get(`/api/public/journey/${token}`)).status).toBe(401);
    expect((await request(app).get(`/api/public/journey/${token}/book`)).status).toBe(401);
    expect((await request(app).get(`/api/public/journey/${token}/photos/1/thumbnail`)).status).toBe(401);

    expect((await request(app).post(`/api/public/journey/${token}/unlock`).send({ password: 'nope' })).status).toBe(403);
    const ok = await request(app).post(`/api/public/journey/${token}/unlock`).send({ password: 'secreto' });
    expect(ok.status).toBe(200);
    const unlock = cookiesOf(ok);
    expect(unlock.length).toBe(1);
    expect(ok.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
    expect(ok.headers['set-cookie'][0]).toContain(`Path=/api/public/journey/${token}`);

    const page = await request(app).get(`/api/public/journey/${token}`).set('Cookie', unlock);
    expect(page.status).toBe(200);
    expect(page.headers['cache-control']).toContain('no-store');
  });

  it('JSR-011 — changing the password voids the cookies given for the old one', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    const { token } = (await share(user.id, j.id, { password: 'primera' })).body;
    const unlock = cookiesOf(await request(app).post(`/api/public/journey/${token}/unlock`).send({ password: 'primera' }));
    await share(user.id, j.id, { password: 'segunda' });
    expect((await request(app).get(`/api/public/journey/${token}`).set('Cookie', unlock)).status).toBe(401);
  });

  it('JSR-012 — a forged unlock cookie does not open the link', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    const { token } = (await share(user.id, j.id, { password: 'secreto' })).body;
    const real = cookiesOf(await request(app).post(`/api/public/journey/${token}/unlock`).send({ password: 'secreto' }))[0];
    const [name, value] = real.split('=');
    const exp = Number(value.split('.')[0]) + 1000;
    const forged = `${name}=${exp}.${value.split('.')[1]}`;
    expect((await request(app).get(`/api/public/journey/${token}`).set('Cookie', [forged])).status).toBe(401);
  });

  it('JSR-013 — guessing is limited', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    const { token } = (await share(user.id, j.id, { password: 'secreto' })).body;
    for (let i = 0; i < 10; i++) await request(app).post(`/api/public/journey/${token}/unlock`).send({ password: `x${i}` });
    expect((await request(app).post(`/api/public/journey/${token}/unlock`).send({ password: 'secreto' })).status).toBe(429);
  });

  it('JSR-014 — an expired link answers 410 everywhere', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    const { token } = (await share(user.id, j.id, { expires_at: new Date(Date.now() + 86400000).toISOString() })).body;
    expect((await request(app).get(`/api/public/journey/${token}`)).status).toBe(200);
    testDb.prepare('UPDATE journey_share_tokens SET expires_at = ? WHERE token = ?').run('2001-01-01T00:00:00.000Z', token);
    expect((await request(app).get(`/api/public/journey/${token}`)).status).toBe(410);
    expect((await request(app).get(`/api/public/journey/${token}/blog`)).status).toBe(410);
  });
});

describe('Views', () => {
  it('JSR-020 — a browser is counted once, a new browser again', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    const { token } = (await share(user.id, j.id)).body;
    const first = await request(app).get(`/api/public/journey/${token}`);
    await request(app).get(`/api/public/journey/${token}`).set('Cookie', cookiesOf(first));
    await request(app).get(`/api/public/journey/${token}`);
    const link = (await request(app).get(`/api/journeys/${j.id}/share-link`).set('Cookie', authCookie(user.id))).body.link;
    expect(link.view_count).toBe(2);
    expect(link.last_viewed_at).toBeTruthy();
  });
});

describe('Comments', () => {
  it('JSR-030 — readers comment only when the link allows it; the owner is notified and can delete', async () => {
    const { user } = createUser(testDb);
    const { user: viewer } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    addJourneyContributor(testDb, j.id, viewer.id, 'viewer');
    const e = createJourneyEntry(testDb, j.id, user.id, { title: 'Día 1' });
    const { token } = (await share(user.id, j.id)).body;

    expect((await request(app).post(`/api/public/journey/${token}/comments`).send({ name: 'Ana', body: 'Hola' })).status).toBe(404);
    await share(user.id, j.id, { allow_comments: true });

    const c = await request(app).post(`/api/public/journey/${token}/comments`).send({ entry_id: e.id, name: '  Ana ', body: '¡Qué ruta!' });
    expect(c.status).toBe(201);
    expect(c.body.comment).toMatchObject({ entry_id: e.id, author_name: 'Ana', body: '¡Qué ruta!' });
    expect(JSON.stringify(c.body)).not.toContain('ip_hash');

    const pub = await request(app).get(`/api/public/journey/${token}`);
    expect(pub.body.features.comments).toBe(true);
    expect(pub.body.comments).toHaveLength(1);

    const notif = testDb.prepare("SELECT * FROM notifications WHERE recipient_id = ? AND title_key = 'notifications.journeyComment.title'").get(user.id);
    expect(notif).toBeTruthy();

    const id = c.body.comment.id;
    expect((await request(app).delete(`/api/journeys/${j.id}/comments/${id}`).set('Cookie', authCookie(viewer.id))).status).toBe(403);
    expect((await request(app).delete(`/api/journeys/${j.id}/comments/${id}`).set('Cookie', authCookie(user.id))).status).toBe(200);
    expect((await request(app).get(`/api/public/journey/${token}/comments`)).body.comments).toHaveLength(0);
  });

  it('JSR-031 — empty fields, foreign entries and floods are refused; the honeypot is ignored', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    const other = createJourney(testDb, user.id);
    const foreign = createJourneyEntry(testDb, other.id, user.id);
    const { token } = (await share(user.id, j.id, { allow_comments: true })).body;
    const post = (body: object) => request(app).post(`/api/public/journey/${token}/comments`).send(body);

    expect((await post({ name: '', body: 'x' })).status).toBe(400);
    expect((await post({ name: 'A', body: '   ' })).status).toBe(400);
    expect((await post({ name: 'A', body: 'x', entry_id: foreign.id })).status).toBe(404);
    expect((await post({ name: 'Bot', body: 'spam', website: 'http://spam' })).status).toBe(201);
    for (let i = 0; i < 5; i++) expect((await post({ name: 'A', body: `c${i}` })).status).toBe(201);
    expect((await post({ name: 'A', body: 'one too many' })).status).toBe(429);
    expect(testDb.prepare('SELECT COUNT(*) AS n FROM journey_comments').get()).toMatchObject({ n: 5 });
  });
});

describe('Followers', () => {
  async function follow(token: string, email: string) {
    return request(app).post(`/api/public/journey/${token}/follow`).send({ email, lang: 'es' });
  }

  it('JSR-040 — following sends a confirmation, capped per day, and says the same for everyone', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id, { title: 'Pirineos' });
    const { token } = (await share(user.id, j.id, { allow_follow: true })).body;

    expect((await follow(token, 'not-an-email')).status).toBe(400);
    for (let i = 0; i < 5; i++) expect((await follow(token, 'Lector@Example.com')).status).toBe(200);
    expect(mail.sendEmail).toHaveBeenCalledTimes(3);
    const [to, subject, body] = mail.sendEmail.mock.calls[0] as unknown as [string, string, string];
    expect(to).toBe('lector@example.com');
    expect(subject).toContain('Pirineos');
    expect(body).toContain('https://trek.example/api/public/journey/follow/confirm/');
  });

  it('JSR-041 — following needs mail to be set up and the option on', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    const { token } = (await share(user.id, j.id)).body;
    expect((await follow(token, 'a@b.co')).status).toBe(404);
    await share(user.id, j.id, { allow_follow: true });
    mail.smtp.on = false;
    expect((await follow(token, 'a@b.co')).status).toBe(503);
    expect((await request(app).get(`/api/public/journey/${token}`)).body.features.follow).toBe(false);
  });

  it('JSR-042 — confirm, digest of new entries only, unsubscribe', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id, { title: 'Pirineos' });
    createJourneyEntry(testDb, j.id, user.id, { title: 'Antes de seguir' });
    const { token } = (await share(user.id, j.id, { allow_follow: true })).body;
    await follow(token, 'lector@example.com');
    const row = testDb.prepare('SELECT * FROM journey_followers').get() as { confirm_token: string; unsubscribe_token: string };

    // Not confirmed yet: no digest.
    expect(await sendDigests(new Date(Date.now() + 1000))).toBe(0);

    const conf = await request(app).get(`/api/public/journey/follow/confirm/${row.confirm_token}`);
    expect(conf.status).toBe(302);
    expect(conf.headers.location).toBe(`/public/journey/${token}?followed=1`);

    // Nothing new since confirming.
    mail.sendEmail.mockClear();
    expect(await sendDigests(new Date(Date.now() + 1000))).toBe(0);

    await new Promise(r => setTimeout(r, 5));
    createJourneyEntry(testDb, j.id, user.id, { title: 'Collado', location_name: 'Benasque' });
    const draft = createJourneyEntry(testDb, j.id, user.id, { title: 'Borrador' });
    testDb.prepare('UPDATE journey_entries SET is_draft = 1 WHERE id = ?').run(draft.id);

    expect(await sendDigests(new Date(Date.now() + 1000))).toBe(1);
    const [, subject, body] = mail.sendEmail.mock.calls[0] as unknown as [string, string, string];
    expect(subject).toBe('Una entrada nueva en «Pirineos»');
    expect(body).toContain('Collado (Benasque)');
    expect(body).not.toContain('Borrador');
    expect(body).not.toContain('Antes de seguir');
    expect(body).toContain(`/api/public/journey/follow/unsubscribe/${row.unsubscribe_token}`);

    // Sent: the next run has nothing.
    expect(await sendDigests(new Date(Date.now() + 2000))).toBe(0);

    const un = await request(app).get(`/api/public/journey/follow/unsubscribe/${row.unsubscribe_token}`);
    expect(un.headers.location).toBe(`/public/journey/${token}?unsubscribed=1`);
    expect(testDb.prepare('SELECT COUNT(*) AS n FROM journey_followers').get()).toMatchObject({ n: 0 });
  });

  it('JSR-043 — a failed digest is retried next time', async () => {
    const { user } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    const { token } = (await share(user.id, j.id, { allow_follow: true })).body;
    await follow(token, 'lector@example.com');
    const row = testDb.prepare('SELECT confirm_token FROM journey_followers').get() as { confirm_token: string };
    await request(app).get(`/api/public/journey/follow/confirm/${row.confirm_token}`);
    await new Promise(r => setTimeout(r, 5));
    createJourneyEntry(testDb, j.id, user.id, { title: 'Nueva' });
    mail.sendEmail.mockResolvedValueOnce(false);
    expect(await sendDigests(new Date(Date.now() + 1000))).toBe(0);
    expect(await sendDigests(new Date(Date.now() + 2000))).toBe(1);
  });

  it('JSR-044 — only the owner sees and removes followers', async () => {
    const { user } = createUser(testDb);
    const { user: editor } = createUser(testDb);
    const j = createJourney(testDb, user.id);
    addJourneyContributor(testDb, j.id, editor.id, 'editor');
    const { token } = (await share(user.id, j.id, { allow_follow: true })).body;
    await follow(token, 'lector@example.com');
    expect((await request(app).get(`/api/journeys/${j.id}/followers`).set('Cookie', authCookie(editor.id))).status).toBe(403);
    const list = await request(app).get(`/api/journeys/${j.id}/followers`).set('Cookie', authCookie(user.id));
    expect(list.body.followers).toHaveLength(1);
    expect((await request(app).delete(`/api/journeys/${j.id}/followers/${list.body.followers[0].id}`).set('Cookie', authCookie(user.id))).status).toBe(200);
  });
});
