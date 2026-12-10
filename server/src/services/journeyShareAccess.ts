// ─────────────────────────────────────────────────────────────────────────────
// journeyShareAccess.ts
//
// Who may open a journey's public link, and how often it is opened.
//
//   • Expiry: past `expires_at` every public endpoint of the link answers 410.
//   • Password: the visitor sends it once to /unlock and gets an httpOnly
//     cookie scoped to that one link (path /api/public/journey/<token>), so
//     the <img> requests for photos carry it too. The cookie is an HMAC over
//     the token, the current password hash and its own expiry: changing or
//     removing the password, or deleting the link, voids every cookie.
//   • Views: one per browser every few hours, counted on the main GET.
// ─────────────────────────────────────────────────────────────────────────────

import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { db } from '../db/database';
import { JWT_SECRET } from '../config';

export interface ShareRow {
  id: number;
  journey_id: number;
  token: string;
  created_by: number;
  password_hash: string | null;
  expires_at: string | null;
  view_count: number;
  last_viewed_at: string | null;
  allow_comments: number;
  allow_follow: number;
  share_timeline: number;
  share_gallery: number;
  share_map: number;
  share_book: number;
  share_blog: number;
}

export const SHARE_PASSWORD_MIN = 4;
export const SHARE_PASSWORD_MAX = 200;
const UNLOCK_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const VIEW_DEDUPE_MS = 6 * 60 * 60 * 1000;

export function getShareRow(token: string): ShareRow | null {
  if (typeof token !== 'string' || token.length < 8 || token.length > 128) return null;
  return (db.prepare('SELECT * FROM journey_share_tokens WHERE token = ?').get(token) as ShareRow | undefined) || null;
}

export function isExpired(row: Pick<ShareRow, 'expires_at'>, now = Date.now()): boolean {
  if (!row.expires_at) return false;
  const t = Date.parse(row.expires_at);
  return Number.isFinite(t) && t <= now;
}

/** Parses an expiry from the API: null clears it, a past or unreadable date is refused. */
export function parseExpiry(raw: unknown, now = Date.now()): { ok: true; value: string | null } | { ok: false } {
  if (raw === null || raw === '') return { ok: true, value: null };
  if (typeof raw !== 'string') return { ok: false };
  const t = Date.parse(raw);
  if (!Number.isFinite(t) || t <= now) return { ok: false };
  return { ok: true, value: new Date(t).toISOString() };
}

export function hashSharePassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function checkSharePassword(row: Pick<ShareRow, 'password_hash'>, password: string): boolean {
  if (!row.password_hash || typeof password !== 'string' || password.length > SHARE_PASSWORD_MAX) return false;
  return bcrypt.compareSync(password, row.password_hash);
}

function shortHash(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex').slice(0, 16);
}

export function unlockCookieName(token: string): string {
  return `trek_jpub_${shortHash(token)}`;
}

function viewCookieName(token: string): string {
  return `trek_jview_${shortHash(token)}`;
}

function cookiePath(token: string): string {
  return `/api/public/journey/${token}`;
}

function sign(row: Pick<ShareRow, 'token' | 'password_hash'>, exp: number): string {
  return crypto.createHmac('sha256', JWT_SECRET).update(`journey-share|${row.token}|${row.password_hash || ''}|${exp}`).digest('base64url');
}

export function isUnlocked(req: Request, row: ShareRow, now = Date.now()): boolean {
  if (!row.password_hash) return true;
  const raw = (req as Request & { cookies?: Record<string, string> }).cookies?.[unlockCookieName(row.token)];
  if (typeof raw !== 'string') return false;
  const dot = raw.indexOf('.');
  if (dot < 1) return false;
  const exp = Number(raw.slice(0, dot));
  if (!Number.isFinite(exp) || exp <= now) return false;
  const given = Buffer.from(raw.slice(dot + 1));
  const expected = Buffer.from(sign(row, exp));
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

export function setUnlockCookie(req: Request, res: Response, row: ShareRow, now = Date.now()): void {
  let exp = now + UNLOCK_TTL_MS;
  if (row.expires_at) exp = Math.min(exp, Date.parse(row.expires_at));
  res.cookie(unlockCookieName(row.token), `${exp}.${sign(row, exp)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure,
    path: cookiePath(row.token),
    maxAge: Math.max(0, exp - now),
  });
}

/** Counts a view unless this browser was counted for this link in the last few hours. */
export function recordView(req: Request, res: Response, row: ShareRow): void {
  const name = viewCookieName(row.token);
  if ((req as Request & { cookies?: Record<string, string> }).cookies?.[name]) return;
  db.prepare("UPDATE journey_share_tokens SET view_count = view_count + 1, last_viewed_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ?").run(row.id);
  res.cookie(name, '1', { httpOnly: true, sameSite: 'lax', secure: req.secure, path: cookiePath(row.token), maxAge: VIEW_DEDUPE_MS });
}

// ── Unlock attempts: a small in-memory limiter per address and link ─────────

const UNLOCK_WINDOW_MS = 15 * 60 * 1000;
const UNLOCK_MAX_ATTEMPTS = 10;
const unlockAttempts = new Map<string, { count: number; first: number }>();

export function allowUnlockAttempt(ip: string, token: string, now = Date.now()): boolean {
  const key = `${ip}|${token}`;
  const rec = unlockAttempts.get(key);
  if (!rec || now - rec.first >= UNLOCK_WINDOW_MS) {
    unlockAttempts.set(key, { count: 1, first: now });
    if (unlockAttempts.size > 5000) {
      for (const [k, v] of unlockAttempts) if (now - v.first >= UNLOCK_WINDOW_MS) unlockAttempts.delete(k);
    }
    return true;
  }
  rec.count++;
  return rec.count <= UNLOCK_MAX_ATTEMPTS;
}

export function resetUnlockAttempts(): void {
  unlockAttempts.clear();
}
