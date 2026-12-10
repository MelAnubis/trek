// ─────────────────────────────────────────────────────────────────────────────
// journeyCommentService.ts
//
// Comments readers leave on a shared journey, without an account. They are
// shown on the public page while the link allows comments; the journey's
// owner and editors can delete any of them. A reader's address is kept only
// as a salted hash, to slow down floods.
// ─────────────────────────────────────────────────────────────────────────────

import crypto from 'crypto';
import { db } from '../db/database';
import { JWT_SECRET } from '../config';
import { canAccessJourney, canEdit } from './journeyService';
import { createNotificationForRecipient } from './inAppNotifications';

export const COMMENT_NAME_MAX = 60;
export const COMMENT_BODY_MAX = 2000;
const FLOOD_WINDOW_MIN = 10;
const FLOOD_MAX = 5;

export interface PublicComment {
  id: number;
  entry_id: number | null;
  author_name: string;
  body: string;
  created_at: string;
}

function ipHash(ip: string): string {
  return crypto.createHmac('sha256', JWT_SECRET).update(`comment-ip|${ip}`).digest('hex').slice(0, 32);
}

/** Collapses runs of blank lines and strips control characters a form should never send. */
function clean(text: string, max: number): string {
  return text
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

export function listPublicComments(journeyId: number): PublicComment[] {
  return db.prepare(`
    SELECT id, entry_id, author_name, body, created_at FROM journey_comments
    WHERE journey_id = ? ORDER BY created_at, id
  `).all(journeyId) as PublicComment[];
}

export type AddCommentResult =
  | { ok: true; comment: PublicComment }
  | { ok: false; status: number; error: string };

export function addPublicComment(
  journeyId: number,
  input: { entry_id?: unknown; name?: unknown; body?: unknown },
  ip: string,
): AddCommentResult {
  const name = clean(typeof input.name === 'string' ? input.name : '', COMMENT_NAME_MAX).replace(/\s+/g, ' ');
  const body = clean(typeof input.body === 'string' ? input.body : '', COMMENT_BODY_MAX);
  if (!name) return { ok: false, status: 400, error: 'name_required' };
  if (!body) return { ok: false, status: 400, error: 'body_required' };

  let entryId: number | null = null;
  if (input.entry_id !== undefined && input.entry_id !== null && input.entry_id !== '') {
    entryId = Number(input.entry_id);
    const entry = Number.isInteger(entryId)
      ? db.prepare("SELECT id FROM journey_entries WHERE id = ? AND journey_id = ? AND type != 'skeleton' AND COALESCE(is_draft, 0) = 0").get(entryId, journeyId)
      : null;
    if (!entry) return { ok: false, status: 404, error: 'entry_not_found' };
  }

  const hash = ipHash(ip);
  const recent = db.prepare(`
    SELECT COUNT(*) AS n FROM journey_comments
    WHERE ip_hash = ? AND created_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', ?)
  `).get(hash, `-${FLOOD_WINDOW_MIN} minutes`) as { n: number };
  if (recent.n >= FLOOD_MAX) return { ok: false, status: 429, error: 'too_many_comments' };

  const res = db.prepare('INSERT INTO journey_comments (journey_id, entry_id, author_name, body, ip_hash) VALUES (?, ?, ?, ?, ?)')
    .run(journeyId, entryId, name, body, hash);
  const comment = db.prepare('SELECT id, entry_id, author_name, body, created_at FROM journey_comments WHERE id = ?')
    .get(Number(res.lastInsertRowid)) as PublicComment;

  notifyOwner(journeyId, name);
  return { ok: true, comment };
}

function notifyOwner(journeyId: number, author: string): void {
  try {
    const j = db.prepare('SELECT user_id, title FROM journeys WHERE id = ?').get(journeyId) as { user_id: number; title: string } | undefined;
    if (!j) return;
    createNotificationForRecipient({
      type: 'navigate',
      scope: 'user',
      target: j.user_id,
      sender_id: null,
      title_key: 'notifications.journeyComment.title',
      title_params: { journey: j.title },
      text_key: 'notifications.journeyComment.text',
      text_params: { author, journey: j.title },
      navigate_text_key: 'notifications.journeyComment.open',
      navigate_target: `/journey/${journeyId}`,
    }, j.user_id, null);
  } catch (err) {
    console.warn('[journey] comment notification failed:', err instanceof Error ? err.message : err);
  }
}

/** Every comment of a journey, for anyone who can open the journey in the app. Null when they can't. */
export function listComments(journeyId: number, userId: number): PublicComment[] | null {
  if (!canAccessJourney(journeyId, userId)) return null;
  return listPublicComments(journeyId);
}

/** Owner and editors moderate. Null: not allowed; false: no such comment. */
export function deleteComment(journeyId: number, commentId: number, userId: number): boolean | null {
  if (!canEdit(journeyId, userId)) return null;
  return db.prepare('DELETE FROM journey_comments WHERE id = ? AND journey_id = ?').run(commentId, journeyId).changes > 0;
}

export function countComments(journeyId: number): number {
  return (db.prepare('SELECT COUNT(*) AS n FROM journey_comments WHERE journey_id = ?').get(journeyId) as { n: number }).n;
}
