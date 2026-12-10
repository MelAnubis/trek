// ─────────────────────────────────────────────────────────────────────────────
// journeyFollowService.ts
//
// Readers of a shared journey can follow it by email and get one digest a
// day listing the entries written since the last one.
//
//   • Double opt-in: an address only receives digests after clicking the
//     link in a confirmation mail. At most CONFIRM_MAX_PER_DAY confirmation
//     mails go to one address per journey per day, so the form can't be
//     used to flood someone's inbox.
//   • The answer to "follow" is the same whether the address was new,
//     pending or already following: the form tells nobody who follows.
//   • Every digest carries an unsubscribe link; unsubscribing deletes the
//     address.
//   • A digest that fails to send is retried next time: last_digest_at only
//     moves on success.
// ─────────────────────────────────────────────────────────────────────────────

import crypto from 'crypto';
import { db } from '../db/database';
import { isOwner } from './journeyService';
import { getAppUrl, isSmtpConfigured, sendEmail } from './notifications';
import { isExpired } from './journeyShareAccess';

const CONFIRM_MAX_PER_DAY = 3;
const DIGEST_MAX_ENTRIES = 20;
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

type Lang = 'es' | 'en';

const TEXT: Record<Lang, {
  confirmSubject: (t: string) => string;
  confirmBody: (t: string, url: string) => string;
  digestSubject: (t: string, n: number) => string;
  digestIntro: (t: string, n: number) => string;
  more: (n: number) => string;
  read: string;
  unsubscribe: string;
}> = {
  es: {
    confirmSubject: t => `Confirma que quieres seguir «${t}»`,
    confirmBody: (t, url) => `Alguien (esperamos que tú) ha pedido recibir por correo las nuevas entradas de «${t}».\n\nPara confirmarlo, abre este enlace:\n${url}\n\nSi no has sido tú, ignora este correo y no recibirás nada más.`,
    digestSubject: (t, n) => (n === 1 ? `Una entrada nueva en «${t}»` : `${n} entradas nuevas en «${t}»`),
    digestIntro: (t, n) => (n === 1 ? `Hay una entrada nueva en «${t}»:` : `Hay ${n} entradas nuevas en «${t}»:`),
    more: n => `…y ${n} más.`,
    read: 'Leer el viaje',
    unsubscribe: 'Dejar de seguir este viaje',
  },
  en: {
    confirmSubject: t => `Confirm you want to follow “${t}”`,
    confirmBody: (t, url) => `Someone (hopefully you) asked to get the new entries of “${t}” by email.\n\nTo confirm, open this link:\n${url}\n\nIf it wasn't you, ignore this email and you won't hear from us again.`,
    digestSubject: (t, n) => (n === 1 ? `A new entry in “${t}”` : `${n} new entries in “${t}”`),
    digestIntro: (t, n) => (n === 1 ? `There is a new entry in “${t}”:` : `There are ${n} new entries in “${t}”:`),
    more: n => `…and ${n} more.`,
    read: 'Read the journey',
    unsubscribe: 'Stop following this journey',
  },
};

function langOf(raw: unknown): Lang {
  return typeof raw === 'string' && raw.toLowerCase().startsWith('es') ? 'es' : 'en';
}

function newToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) return null;
  return email;
}

function confirmUrl(confirmToken: string): string {
  return `${getAppUrl()}/api/public/journey/follow/confirm/${confirmToken}`;
}

function unsubscribeUrl(unsubscribeToken: string): string {
  return `${getAppUrl()}/api/public/journey/follow/unsubscribe/${unsubscribeToken}`;
}

export type FollowResult = { ok: true } | { ok: false; status: number; error: string };

export async function requestFollow(journeyId: number, rawEmail: unknown, rawLang: unknown, now = new Date()): Promise<FollowResult> {
  const email = normalizeEmail(rawEmail);
  if (!email) return { ok: false, status: 400, error: 'invalid_email' };
  if (!isSmtpConfigured()) return { ok: false, status: 503, error: 'mail_unavailable' };
  const lang = langOf(rawLang);

  let row = db.prepare('SELECT * FROM journey_followers WHERE journey_id = ? AND email = ?').get(journeyId, email) as FollowerRow | undefined;
  if (row?.status === 'active') return { ok: true };
  if (!row) {
    db.prepare('INSERT INTO journey_followers (journey_id, email, lang, confirm_token, unsubscribe_token) VALUES (?, ?, ?, ?, ?)')
      .run(journeyId, email, lang, newToken(), newToken());
    row = db.prepare('SELECT * FROM journey_followers WHERE journey_id = ? AND email = ?').get(journeyId, email) as FollowerRow;
  }

  const windowStart = row.confirm_window_start ? Date.parse(row.confirm_window_start) : NaN;
  const inWindow = Number.isFinite(windowStart) && now.getTime() - windowStart < 24 * 60 * 60 * 1000;
  const sent = inWindow ? row.confirm_sent_count : 0;
  // Over the cap: say nothing different, just don't send.
  if (sent >= CONFIRM_MAX_PER_DAY) return { ok: true };
  db.prepare('UPDATE journey_followers SET confirm_sent_count = ?, confirm_window_start = ?, lang = ? WHERE id = ?')
    .run(sent + 1, inWindow ? row.confirm_window_start : now.toISOString(), lang, row.id);

  const title = journeyTitle(journeyId);
  const t = TEXT[lang];
  const url = confirmUrl(row.confirm_token);
  await sendEmail(email, t.confirmSubject(title), t.confirmBody(title, url), undefined, `/api/public/journey/follow/confirm/${row.confirm_token}`, lang);
  return { ok: true };
}

interface FollowerRow {
  id: number;
  journey_id: number;
  email: string;
  lang: string;
  status: 'pending' | 'active';
  confirm_token: string;
  unsubscribe_token: string;
  confirm_sent_count: number;
  confirm_window_start: string | null;
  confirmed_at: string | null;
  last_digest_at: string | null;
  created_at: string;
}

function journeyTitle(journeyId: number): string {
  return (db.prepare('SELECT title FROM journeys WHERE id = ?').get(journeyId) as { title: string } | undefined)?.title || 'TREK';
}

function shareTokenOf(journeyId: number): string | null {
  return (db.prepare('SELECT token FROM journey_share_tokens WHERE journey_id = ?').get(journeyId) as { token: string } | undefined)?.token || null;
}

function isToken(raw: unknown): raw is string {
  return typeof raw === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(raw);
}

/** Activates a pending follower. Returns the link's token to send them back to, or null. */
export function confirmFollow(confirmToken: unknown, now = new Date()): { shareToken: string | null } | null {
  if (!isToken(confirmToken)) return null;
  const row = db.prepare('SELECT * FROM journey_followers WHERE confirm_token = ?').get(confirmToken) as FollowerRow | undefined;
  if (!row) return null;
  if (row.status !== 'active') {
    // Start the digest from now: they asked for what comes next, not the backlog.
    db.prepare("UPDATE journey_followers SET status = 'active', confirmed_at = ?, last_digest_at = ? WHERE id = ?")
      .run(now.toISOString(), now.toISOString(), row.id);
  }
  return { shareToken: shareTokenOf(row.journey_id) };
}

export function unsubscribe(unsubscribeToken: unknown): { shareToken: string | null } | null {
  if (!isToken(unsubscribeToken)) return null;
  const row = db.prepare('SELECT id, journey_id FROM journey_followers WHERE unsubscribe_token = ?').get(unsubscribeToken) as { id: number; journey_id: number } | undefined;
  if (!row) return null;
  db.prepare('DELETE FROM journey_followers WHERE id = ?').run(row.id);
  return { shareToken: shareTokenOf(row.journey_id) };
}

export interface FollowerInfo { id: number; email: string; status: string; confirmed_at: string | null; created_at: string }

/** Owner only: who follows. Null when not allowed. */
export function listFollowers(journeyId: number, userId: number): FollowerInfo[] | null {
  if (!isOwner(journeyId, userId)) return null;
  return db.prepare('SELECT id, email, status, confirmed_at, created_at FROM journey_followers WHERE journey_id = ? ORDER BY status, created_at')
    .all(journeyId) as FollowerInfo[];
}

export function removeFollower(journeyId: number, followerId: number, userId: number): boolean | null {
  if (!isOwner(journeyId, userId)) return null;
  return db.prepare('DELETE FROM journey_followers WHERE id = ? AND journey_id = ?').run(followerId, journeyId).changes > 0;
}

export function countFollowers(journeyId: number): { active: number; pending: number } {
  const rows = db.prepare('SELECT status, COUNT(*) AS n FROM journey_followers WHERE journey_id = ? GROUP BY status').all(journeyId) as { status: string; n: number }[];
  return {
    active: rows.find(r => r.status === 'active')?.n || 0,
    pending: rows.find(r => r.status === 'pending')?.n || 0,
  };
}

function formatDay(date: string, lang: Lang): string {
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/**
 * Sends each active follower the entries written since their last digest.
 * Skips links that are gone, expired or no longer allow following. Returns
 * how many digests went out.
 */
export async function sendDigests(now = new Date()): Promise<number> {
  if (!isSmtpConfigured()) return 0;
  const followers = db.prepare(`
    SELECT f.*, s.token AS share_token, s.expires_at, j.title AS journey_title
    FROM journey_followers f
    JOIN journey_share_tokens s ON s.journey_id = f.journey_id AND s.allow_follow = 1
    JOIN journeys j ON j.id = f.journey_id
    WHERE f.status = 'active'
  `).all() as (FollowerRow & { share_token: string; expires_at: string | null; journey_title: string })[];

  let sent = 0;
  for (const f of followers) {
    if (isExpired(f, now.getTime())) continue;
    // journey_entries.created_at is epoch milliseconds (journeyService's ts()).
    const since = Date.parse(f.last_digest_at || f.confirmed_at || f.created_at) || 0;
    const entries = db.prepare(`
      SELECT title, entry_date, location_name FROM journey_entries
      WHERE journey_id = ? AND type != 'skeleton' AND COALESCE(is_draft, 0) = 0 AND created_at > ?
      ORDER BY entry_date, sort_order
    `).all(f.journey_id, since) as { title: string | null; entry_date: string; location_name: string | null }[];
    if (!entries.length) continue;

    const lang = langOf(f.lang);
    const t = TEXT[lang];
    const shown = entries.slice(0, DIGEST_MAX_ENTRIES);
    const lines = shown.map(e => {
      const label = e.title || e.location_name || '—';
      const place = e.title && e.location_name ? ` (${e.location_name})` : '';
      return `• ${formatDay(e.entry_date, lang)} — ${label}${place}`;
    });
    if (entries.length > shown.length) lines.push(t.more(entries.length - shown.length));
    const readPath = `/public/journey/${f.share_token}`;
    const body = [
      t.digestIntro(f.journey_title, entries.length),
      '',
      ...lines,
      '',
      `${t.read}: ${getAppUrl()}${readPath}`,
      '',
      `${t.unsubscribe}: ${unsubscribeUrl(f.unsubscribe_token)}`,
    ].join('\n');

    const ok = await sendEmail(f.email, t.digestSubject(f.journey_title, entries.length), body, undefined, readPath, lang);
    if (ok) {
      db.prepare('UPDATE journey_followers SET last_digest_at = ? WHERE id = ?').run(now.toISOString(), f.id);
      sent++;
    }
  }
  return sent;
}
