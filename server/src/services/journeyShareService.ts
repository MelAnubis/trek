import { db } from '../db/database';
import crypto from 'crypto';
import { isOwner } from './journeyService';
import { getBookForPublicShare } from './journeyBookService';
import type { BookRecord } from './journeyBook/bookStoreSchema';
import { hashSharePassword, parseExpiry, SHARE_PASSWORD_MIN, SHARE_PASSWORD_MAX } from './journeyShareAccess';
import { countComments, listPublicComments } from './journeyCommentService';
import { countFollowers } from './journeyFollowService';
import { isSmtpConfigured } from './notifications';

interface JourneySharePermissions {
  share_timeline?: boolean;
  share_gallery?: boolean;
  share_map?: boolean;
  share_book?: boolean;
  share_blog?: boolean;
  // The options below are left as they are when not sent.
  /** A string sets the password, null removes it. */
  password?: string | null;
  /** ISO date in the future, or null for a link that never expires. */
  expires_at?: string | null;
  allow_comments?: boolean;
  allow_follow?: boolean;
}

export class ShareLinkInputError extends Error {
  constructor(public code: 'password_too_short' | 'password_too_long' | 'invalid_expiry') {
    super(code);
  }
}

interface JourneyShareTokenInfo {
  token: string;
  created_at: string;
  share_timeline: boolean;
  share_gallery: boolean;
  share_map: boolean;
  share_book: boolean;
  share_blog?: boolean;
  has_password: boolean;
  expires_at: string | null;
  view_count: number;
  last_viewed_at: string | null;
  allow_comments: boolean;
  allow_follow: boolean;
  comment_count: number;
  followers: { active: number; pending: number };
  /** Following needs outgoing mail. */
  mail_available: boolean;
}

/** Throws ShareLinkInputError for a bad password or expiry. */
function extraColumns(permissions: JourneySharePermissions): { sets: string[]; values: unknown[] } {
  const sets: string[] = [];
  const values: unknown[] = [];
  if (permissions.password !== undefined) {
    if (permissions.password === null || permissions.password === '') {
      sets.push('password_hash = ?'); values.push(null);
    } else {
      const pw = String(permissions.password);
      if (pw.length < SHARE_PASSWORD_MIN) throw new ShareLinkInputError('password_too_short');
      if (pw.length > SHARE_PASSWORD_MAX) throw new ShareLinkInputError('password_too_long');
      sets.push('password_hash = ?'); values.push(hashSharePassword(pw));
    }
  }
  if (permissions.expires_at !== undefined) {
    const parsed = parseExpiry(permissions.expires_at);
    if (!parsed.ok) throw new ShareLinkInputError('invalid_expiry');
    sets.push('expires_at = ?'); values.push(parsed.value);
  }
  if (permissions.allow_comments !== undefined) { sets.push('allow_comments = ?'); values.push(permissions.allow_comments ? 1 : 0); }
  if (permissions.allow_follow !== undefined) { sets.push('allow_follow = ?'); values.push(permissions.allow_follow ? 1 : 0); }
  return { sets, values };
}

export function createOrUpdateJourneyShareLink(
  journeyId: number,
  createdBy: number,
  permissions: JourneySharePermissions
): { token: string; created: boolean } | null {
  // Public sharing is an owner-only action — editors/viewers must not be
  // able to publish the journey or change which screens are shared.
  if (!isOwner(journeyId, createdBy)) return null;

  const {
    share_timeline = true,
    share_gallery = true,
    share_map = true,
    // Opt-in, unlike the three above — see the migration's own comment.
    share_book = false,
    // Also opt-in: only published posts are ever shown.
    share_blog = false,
  } = permissions;

  // Validated before anything is written.
  const extra = extraColumns(permissions);

  const existing = db.prepare('SELECT token FROM journey_share_tokens WHERE journey_id = ?').get(journeyId) as { token: string } | undefined;
  let token: string;
  let created = false;
  if (existing) {
    db.prepare('UPDATE journey_share_tokens SET share_timeline = ?, share_gallery = ?, share_map = ?, share_book = ?, share_blog = ? WHERE journey_id = ?')
      .run(share_timeline ? 1 : 0, share_gallery ? 1 : 0, share_map ? 1 : 0, share_book ? 1 : 0, share_blog ? 1 : 0, journeyId);
    token = existing.token;
  } else {
    token = crypto.randomBytes(24).toString('base64url');
    db.prepare('INSERT INTO journey_share_tokens (journey_id, token, created_by, share_timeline, share_gallery, share_map, share_book, share_blog) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(journeyId, token, createdBy, share_timeline ? 1 : 0, share_gallery ? 1 : 0, share_map ? 1 : 0, share_book ? 1 : 0, share_blog ? 1 : 0);
    created = true;
  }
  if (extra.sets.length) {
    db.prepare(`UPDATE journey_share_tokens SET ${extra.sets.join(', ')} WHERE journey_id = ?`).run(...extra.values, journeyId);
  }
  return { token, created };
}

export function getJourneyShareLink(journeyId: number): JourneyShareTokenInfo | null {
  const row = db.prepare('SELECT * FROM journey_share_tokens WHERE journey_id = ?').get(journeyId) as any;
  if (!row) return null;
  return {
    token: row.token,
    created_at: row.created_at,
    share_timeline: !!row.share_timeline,
    share_gallery: !!row.share_gallery,
    share_map: !!row.share_map,
    share_book: !!row.share_book,
    share_blog: !!row.share_blog,
    has_password: !!row.password_hash,
    expires_at: row.expires_at || null,
    view_count: row.view_count || 0,
    last_viewed_at: row.last_viewed_at || null,
    allow_comments: !!row.allow_comments,
    allow_follow: !!row.allow_follow,
    comment_count: countComments(journeyId),
    followers: countFollowers(journeyId),
    mail_available: isSmtpConfigured(),
  };
}

export function deleteJourneyShareLink(journeyId: number, userId: number): boolean {
  if (!isOwner(journeyId, userId)) return false;
  db.prepare('DELETE FROM journey_share_tokens WHERE journey_id = ?').run(journeyId);
  return true;
}

export function validateShareTokenForPhoto(token: string, photoId: number): { journeyId: number; ownerId: number } | null {
  const row = db.prepare('SELECT journey_id FROM journey_share_tokens WHERE token = ?').get(token) as any;
  if (!row) return null;
  const photo = db.prepare(`
    SELECT gp.photo_id, tkp.owner_id, gp.journey_id
    FROM journey_photos gp
    JOIN trek_photos tkp ON tkp.id = gp.photo_id
    WHERE gp.photo_id = ? AND gp.journey_id = ?
  `).get(photoId, row.journey_id) as any;
  if (!photo) return null;
  const journey = db.prepare('SELECT user_id FROM journeys WHERE id = ?').get(row.journey_id) as any;
  return journey ? { journeyId: row.journey_id, ownerId: photo.owner_id || journey.user_id } : null;
}

export function validateShareTokenForAsset(token: string, assetId: string): { ownerId: number } | null {
  const row = db.prepare('SELECT journey_id FROM journey_share_tokens WHERE token = ?').get(token) as any;
  if (!row) return null;
  const photo = db.prepare(`
    SELECT tkp.owner_id FROM journey_photos gp
    JOIN trek_photos tkp ON tkp.id = gp.photo_id
    WHERE tkp.asset_id = ? AND gp.journey_id = ?
  `).get(assetId, row.journey_id) as any;
  if (!photo) {
    const journey = db.prepare('SELECT user_id FROM journeys WHERE id = ?').get(row.journey_id) as any;
    return journey ? { ownerId: journey.user_id } : null;
  }
  return { ownerId: photo.owner_id };
}

export function getPublicJourney(token: string) {
  const row = db.prepare('SELECT * FROM journey_share_tokens WHERE token = ?').get(token) as any;
  if (!row) return null;

  const journey = db.prepare('SELECT * FROM journeys WHERE id = ?').get(row.journey_id) as any;
  if (!journey) return null;

  // Entries with photos
  const entries = db.prepare(`
    SELECT je.* FROM journey_entries je
    WHERE je.journey_id = ? AND je.type != 'skeleton' AND COALESCE(je.is_draft, 0) = 0
    ORDER BY je.entry_date, je.sort_order
  `).all(row.journey_id) as any[];

  const photos = db.prepare(`
    SELECT gp.id, jep.entry_id, gp.photo_id, gp.caption, jep.sort_order, gp.shared, gp.created_at,
           tkp.provider, tkp.asset_id, tkp.owner_id, tkp.file_path, tkp.thumbnail_path, tkp.width, tkp.height
    FROM journey_entry_photos jep
    JOIN journey_photos gp ON gp.id = jep.journey_photo_id
    JOIN trek_photos tkp ON tkp.id = gp.photo_id
    WHERE gp.journey_id = ?
    ORDER BY jep.sort_order
  `).all(row.journey_id) as any[];

  const photosByEntry: Record<number, any[]> = {};
  for (const p of photos) {
    (photosByEntry[p.entry_id] ||= []).push(p);
  }

  const gallery = db.prepare(`
    SELECT gp.id, gp.journey_id, gp.photo_id, gp.caption, gp.shared, gp.sort_order, gp.created_at,
           tkp.provider, tkp.asset_id, tkp.owner_id, tkp.file_path, tkp.thumbnail_path, tkp.width, tkp.height
    FROM journey_photos gp
    JOIN trek_photos tkp ON tkp.id = gp.photo_id
    WHERE gp.journey_id = ?
    ORDER BY gp.sort_order
  `).all(row.journey_id) as any[];

  const enrichedEntries = entries
    .map(e => ({
      ...e,
      tags: e.tags ? JSON.parse(e.tags) : [],
      pros_cons: e.pros_cons ? JSON.parse(e.pros_cons) : null,
      photos: photosByEntry[e.id] || [],
    }));

  // Stats
  const stats = {
    entries: entries.length,
    photos: gallery.length,
    places: new Set(entries.filter(e => e.location_name).map(e => e.location_name)).size,
  };

  return {
    journey: {
      title: journey.title,
      subtitle: journey.subtitle,
      cover_image: journey.cover_image,
      status: journey.status,
    },
    entries: enrichedEntries,
    gallery,
    stats,
    permissions: {
      share_timeline: !!row.share_timeline,
      share_gallery: !!row.share_gallery,
      share_map: !!row.share_map,
      share_book: !!row.share_book,
      share_blog: !!row.share_blog,
    },
    features: {
      comments: !!row.allow_comments,
      follow: !!row.allow_follow && isSmtpConfigured(),
    },
    comments: row.allow_comments ? listPublicComments(row.journey_id) : [],
  };
}

/** Null when the token is unknown or its owner hasn't turned book sharing on, or there's simply no book yet. */
export function getPublicBook(token: string): BookRecord | null {
  const row = db.prepare('SELECT journey_id, share_book FROM journey_share_tokens WHERE token = ?').get(token) as any;
  if (!row || !row.share_book) return null;
  return getBookForPublicShare(row.journey_id);
}
