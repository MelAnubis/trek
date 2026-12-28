import crypto from 'crypto';
import { meanSeaLevel } from 'egm96-universal';
import { makePreview } from './plannerPreview';
import { db, canAccessTrip } from '../db/database';
import { escapeXml } from './tripGpxExport';

/**
 * Tracking en vivo (5.7.1) — Trek as an Overland server.
 *
 * Phones run Overland (https://github.com/happytechca/overland-android, or
 * Overland for iOS) and POST batches of GeoJSON points to
 * /api/tracking/overland with `Authorization: Bearer <device token>`. The
 * format is Overland's own (documented in its README): a `locations` array of
 * Point features with a UTC `timestamp`, and optionally status records — a
 * Feature with `properties.action` and no geometry — that tell a phone quiet
 * by design (in a quiet zone, asleep) from one whose tracking was turned off.
 *
 * Replaces the old "Ubicación en vivo", where the Trek page itself read the
 * GPS and posted every few seconds: Android kills that the moment the screen
 * goes off, and nothing was queued while offline. Overland does both of those
 * jobs properly on the phone; Trek only has to store, show and share.
 *
 * ── Rules the phone depends on ──────────────────────────────────────────────
 *
 * - The answer must be `{"result":"ok"}` or the phone keeps the batch and
 *   sends it again later. So a valid token always gets "ok", even when some
 *   points in the batch were malformed (dropped, not retried forever), and a
 *   resent batch is harmless: a point is unique on (device, timestamp).
 * - A token is a secret shown once: only its SHA-256 is stored.
 */

const TOKEN_PREFIX = 'trk_';
const MAX_FEATURES_PER_BATCH = 5000;
/** Points older than this are refused as junk (a phone clock at 1970, a bogus fix). */
const MAX_AGE_MS = 5 * 365 * 24 * 3600 * 1000;
/** A little slack for a phone clock running ahead. */
const MAX_FUTURE_MS = 24 * 3600 * 1000;
const MAX_POINTS_RETURNED = 5000;
const PUBLIC_WINDOW_HOURS = 24;
const MAX_SHARE_HOURS = 24 * 30;
/** Fixes less precise than this are not shown to someone with the link. */
const PUBLIC_MAX_ACCURACY_M = 100;

/** Requests per device per minute — a phone sends one a minute by default. */
const RATE_LIMIT_PER_MIN = 120;
const rateHits = new Map<string, { windowStart: number; count: number }>();

export type DeviceStatus = 'tracking' | 'stopped' | 'quiet' | 'sleeping';

/**
 * What a phone's altitudes are measured from (5.9.2). Android's GPS altitude
 * is height above the WGS84 ellipsoid, which in Spain sits ~50 m below sea
 * level, so an Android track reads ~50 m high; iOS reports height above sea
 * level already. `ellipsoid` altitudes are corrected to sea level with the
 * EGM96 geoid on the way in; `msl` ones are kept as sent.
 */
export type AltitudeRef = 'ellipsoid' | 'msl';
export const ALTITUDE_REFS: readonly AltitudeRef[] = ['ellipsoid', 'msl'];

/**
 * The reference a device's altitudes come in: the owner's choice, or else
 * worked out from the app sending. Android apps — Colota (Dalvik), OwnTracks
 * and Overland for Android (okhttp) — send ellipsoid heights; anything else
 * (Overland and OwnTracks for iOS: CFNetwork/Darwin) is taken as sea level.
 */
export function altitudeRefFor(pref: AltitudeRef | null | undefined, client: string | null | undefined): AltitudeRef {
  if (pref === 'ellipsoid' || pref === 'msl') return pref;
  return client && /android|dalvik|okhttp/i.test(client) ? 'ellipsoid' : 'msl';
}

/** A height above the WGS84 ellipsoid as a height above sea level (EGM96), to the decimetre. */
export function toSeaLevel(lat: number, lng: number, altitude: number): number {
  return Math.round((altitude - meanSeaLevel(lat, lng)) * 10) / 10;
}

const ACTION_STATUS: Record<string, DeviceStatus> = {
  tracking_started: 'tracking',
  tracking_stopped: 'stopped',
  quiet_zone_entered: 'quiet',
  quiet_zone_left: 'tracking',
  sleeping: 'sleeping',
  awake: 'tracking',
};

interface DeviceRow {
  id: number;
  user_id: number;
  name: string;
  token_hash: string;
  token_hint: string | null;
  overland_device_id: string | null;
  created_at: string;
  last_seen_at: string | null;
  last_lat: number | null;
  last_lng: number | null;
  last_accuracy: number | null;
  last_speed: number | null;
  last_altitude: number | null;
  last_motion: string | null;
  last_point_at: string | null;
  battery_level: number | null;
  battery_state: string | null;
  status: DeviceStatus | null;
  status_at: string | null;
  status_zone: string | null;
  status_event_at: string | null;
  altitude_ref: AltitudeRef | null;
  retention_days: number | null;
  share_token: string | null;
  share_label: string | null;
  share_started_at: string | null;
  share_expires_at: string | null;
}

export interface TrackPoint {
  ts: string;
  lat: number;
  lng: number;
  altitude: number | null;
  speed: number | null;
  accuracy: number | null;
  motion: string | null;
  battery_level?: number | null;
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function newToken(): string {
  return TOKEN_PREFIX + crypto.randomBytes(24).toString('base64url');
}

function sqlNow(): string {
  return new Date().toISOString();
}

/** What the owner sees of a device — never the token hash, the share token only to its owner. */
function publicDevice(row: DeviceRow) {
  const shareActive = !!row.share_token && (!row.share_expires_at || row.share_expires_at > sqlNow());
  return {
    id: row.id,
    name: row.name,
    token_hint: row.token_hint,
    overland_device_id: row.overland_device_id,
    created_at: row.created_at,
    last_seen_at: row.last_seen_at,
    last_position: row.last_lat != null && row.last_lng != null ? {
      lat: row.last_lat, lng: row.last_lng, accuracy: row.last_accuracy, speed: row.last_speed,
      altitude: row.last_altitude, motion: row.last_motion, recorded_at: row.last_point_at,
    } : null,
    battery_level: row.battery_level,
    battery_state: row.battery_state,
    status: row.status,
    status_at: row.status_at,
    /** The geofence the phone is in, when an event named it (5.9.1). Only the owner sees it. */
    status_zone: row.status === 'quiet' ? row.status_zone : null,
    /** The owner's setting; null works it out from the app sending (5.9.2). */
    altitude_ref: row.altitude_ref,
    retention_days: row.retention_days,
    share: shareActive ? { token: row.share_token, label: row.share_label, started_at: row.share_started_at, expires_at: row.share_expires_at } : null,
  };
}
export type TrackingDevice = ReturnType<typeof publicDevice>;

function deviceOf(userId: number, deviceId: number): DeviceRow | undefined {
  return db.prepare('SELECT * FROM tracking_devices WHERE id = ? AND user_id = ?').get(deviceId, userId) as DeviceRow | undefined;
}

// ── Devices ────────────────────────────────────────────────────────────────

export function listDevices(userId: number): TrackingDevice[] {
  const rows = db.prepare('SELECT * FROM tracking_devices WHERE user_id = ? ORDER BY created_at ASC, id ASC').all(userId) as DeviceRow[];
  return rows.map(publicDevice);
}

export function getDevice(userId: number, deviceId: number): TrackingDevice | null {
  const row = deviceOf(userId, deviceId);
  return row ? publicDevice(row) : null;
}

/** A new device and its token — the only time the token is ever returned. */
export function createDevice(userId: number, name: string): { device: TrackingDevice; token: string } {
  const token = newToken();
  const result = db.prepare(
    'INSERT INTO tracking_devices (user_id, name, token_hash, token_hint) VALUES (?, ?, ?, ?)'
  ).run(userId, name, hashToken(token), token.slice(-4));
  return { device: getDevice(userId, Number(result.lastInsertRowid))!, token };
}

export function updateDevice(userId: number, deviceId: number, patch: { name?: string; retention_days?: number | null; altitude_ref?: AltitudeRef | null }): TrackingDevice | null {
  const row = deviceOf(userId, deviceId);
  if (!row) return null;
  const name = patch.name !== undefined ? patch.name : row.name;
  const retention = patch.retention_days !== undefined ? patch.retention_days : row.retention_days;
  const altitudeRef = patch.altitude_ref !== undefined ? patch.altitude_ref : row.altitude_ref;
  db.prepare('UPDATE tracking_devices SET name = ?, retention_days = ?, altitude_ref = ? WHERE id = ?').run(name, retention, altitudeRef, deviceId);
  if (patch.retention_days !== undefined) prune(deviceId, retention);
  return getDevice(userId, deviceId);
}

/** A fresh token; the old one stops working at once. */
export function regenerateToken(userId: number, deviceId: number): { device: TrackingDevice; token: string } | null {
  if (!deviceOf(userId, deviceId)) return null;
  const token = newToken();
  db.prepare('UPDATE tracking_devices SET token_hash = ?, token_hint = ? WHERE id = ?').run(hashToken(token), token.slice(-4), deviceId);
  return { device: getDevice(userId, deviceId)!, token };
}

export function deleteDevice(userId: number, deviceId: number): boolean {
  return db.prepare('DELETE FROM tracking_devices WHERE id = ? AND user_id = ?').run(deviceId, userId).changes > 0;
}

/**
 * Every device's retention applied (5.9.3): run daily by the scheduler, so a
 * phone that stopped sending does not keep its old points past the days its
 * owner chose (ingest only prunes the device that sends).
 */
export function pruneAll(): number {
  const rows = db.prepare('SELECT id, retention_days FROM tracking_devices WHERE retention_days IS NOT NULL AND retention_days > 0').all() as { id: number; retention_days: number }[];
  let n = 0;
  for (const r of rows) n += prune(r.id, r.retention_days);
  return n;
}

/** Points past the device's retention go. Null keeps everything. Returns the points removed. */
function prune(deviceId: number, retentionDays: number | null): number {
  if (!retentionDays || retentionDays <= 0) return 0;
  const cutoff = new Date(Date.now() - retentionDays * 24 * 3600 * 1000).toISOString();
  const n = db.prepare('DELETE FROM tracking_points WHERE device_id = ? AND ts < ?').run(deviceId, cutoff).changes;
  db.prepare('DELETE FROM tracking_matches WHERE device_id = ? AND to_ts < ?').run(deviceId, cutoff);
  return n;
}

// ── Overland ingest ────────────────────────────────────────────────────────

/** Whether a device token may send now; counts the request when it may. */
export function allowRequest(tokenHash: string, now = Date.now()): boolean {
  const hit = rateHits.get(tokenHash);
  if (!hit || now - hit.windowStart >= 60_000) {
    rateHits.set(tokenHash, { windowStart: now, count: 1 });
    if (rateHits.size > 10_000) rateHits.clear();
    return true;
  }
  hit.count++;
  return hit.count <= RATE_LIMIT_PER_MIN;
}

export function deviceByToken(token: string): DeviceRow | undefined {
  if (!token || !token.startsWith(TOKEN_PREFIX) || token.length > 200) return undefined;
  return db.prepare('SELECT * FROM tracking_devices WHERE token_hash = ?').get(hashToken(token)) as DeviceRow | undefined;
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
/** Overland's "unknown" is -1 for speeds and accuracies. */
const known = (v: unknown): number | null => { const n = num(v); return n == null || n < 0 ? null : n; };

function isoTimestamp(v: unknown, now: number): string | null {
  // Overland sends ISO 8601; some loggers send Unix time instead, in seconds or milliseconds (5.7.9).
  const epoch = typeof v === 'number' ? v : typeof v === 'string' && /^\d{9,13}(\.\d+)?$/.test(v) ? Number(v) : null;
  if (epoch != null && Number.isFinite(epoch)) {
    const ms = epoch < 1e12 ? epoch * 1000 : epoch;
    if (ms < now - MAX_AGE_MS || ms > now + MAX_FUTURE_MS) return null;
    return new Date(Math.round(ms)).toISOString();
  }
  if (typeof v !== 'string' || v.length > 40) return null;
  const t = Date.parse(asUtc(v));
  if (!Number.isFinite(t) || t < now - MAX_AGE_MS || t > now + MAX_FUTURE_MS) return null;
  return new Date(t).toISOString();
}

/**
 * A date and time with no zone is taken as UTC, as GPS time is: left alone,
 * Date.parse reads it in the server's own zone, and the same fix would land
 * an hour or two off depending on where Trek runs.
 */
function asUtc(v: string): string {
  return /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(v.trim()) ? `${v.trim().replace(' ', 'T')}Z` : v;
}

export interface IngestResult {
  received: number;
  stored: number;
  duplicates: number;
  invalid: number;
  statuses: number;
  /** The span of the fixes the batch carried. */
  oldest?: string | null;
  newest?: string | null;
}

/**
 * Whether a batch carries more fixes than one request may: refused whole
 * (413) rather than cut, so the phone keeps them and sends them in smaller
 * parts — Colota halves a refused batch, Overland sends 200 at most anyway.
 */
export function batchTooBig(body: unknown): boolean {
  if (Array.isArray(body)) return body.length > MAX_SINGLE_MESSAGES;
  const b = body && typeof body === 'object' ? (body as { locations?: unknown; transitions?: unknown }) : null;
  const n = (Array.isArray(b?.locations) ? b!.locations.length : 0) + (Array.isArray(b?.transitions) ? b!.transitions.length : 0);
  return n > MAX_FEATURES_PER_BATCH;
}

/** How many uploads per device the log keeps. */
const INGEST_LOG_KEEP = 200;

/**
 * One upload in the device's log (5.7.9): when, what came back, how many
 * fixes it carried and what became of them, and which app sent it. What
 * makes a lost point traceable: never in a batch is the phone; in a batch but
 * not stored is here.
 */
export function logIngest(deviceId: number, httpStatus: number, result: Partial<IngestResult> | null, client: string | null): void {
  try {
    db.prepare(`INSERT INTO tracking_ingests (device_id, at, http_status, received, stored, duplicates, invalid, statuses, oldest_ts, newest_ts, client)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      deviceId, new Date().toISOString(), httpStatus, result?.received ?? 0, result?.stored ?? 0, result?.duplicates ?? 0,
      result?.invalid ?? 0, result?.statuses ?? 0, result?.oldest ?? null, result?.newest ?? null, client ? client.slice(0, 120) : null,
    );
    db.prepare(`DELETE FROM tracking_ingests WHERE device_id = ? AND id <= (
                  SELECT id FROM tracking_ingests WHERE device_id = ? ORDER BY id DESC LIMIT 1 OFFSET ?)`).run(deviceId, deviceId, INGEST_LOG_KEEP);
  } catch { /* the log is a diagnosis aid; it never fails an upload */ }
}

export interface IngestLogRow {
  at: string; http_status: number; received: number; stored: number; duplicates: number; invalid: number; statuses: number;
  oldest_ts: string | null; newest_ts: string | null; client: string | null;
}

/** A device's latest uploads, newest first. */
export function listIngests(userId: number, deviceId: number, limit = 50): IngestLogRow[] | null {
  if (!deviceOf(userId, deviceId)) return null;
  return db.prepare(`SELECT at, http_status, received, stored, duplicates, invalid, statuses, oldest_ts, newest_ts, client
                       FROM tracking_ingests WHERE device_id = ? ORDER BY id DESC LIMIT ?`).all(deviceId, Math.min(200, Math.max(1, limit))) as IngestLogRow[];
}

type ParsedPoint = TrackPoint & { battery_state: string | null; overland_id: string | null };
/** A status record (Overland) or a geofence event (Colota, OwnTracks), already mapped to a status. */
interface StatusEvent { status: DeviceStatus; at: string; zone: string | null; leaving?: boolean }
interface Parsed { points: ParsedPoint[]; events: StatusEvent[]; result: IngestResult }

const str = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
/** A number, or a numeric string (Colota sends its custom fields as strings). */
const numish = (v: unknown): number | null => (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : num(v));
const validLatLng = (lat: number | null, lng: number | null): boolean => lat != null && lng != null && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;

/** A geofence event — `enter`/`leave` — as a status: inside a zone is "quiet", out of it is tracking. */
function zoneEvent(event: unknown, at: string | null, zone: string | null): StatusEvent | null {
  if (!at || (event !== 'enter' && event !== 'leave')) return null;
  return event === 'enter' ? { status: 'quiet', at, zone } : { status: 'tracking', at, zone, leaving: true };
}

/**
 * An Overland batch. Malformed features are counted and dropped; visits
 * (Overland iOS `arrival_date` records) are not points and are skipped.
 * Status records (`properties.action`) and Colota's geofence events (a
 * `transitions` array beside `locations`, often with `locations` empty) are
 * status events. A `device_id` on the envelope (Colota) names the phone when
 * the points do not.
 */
function parseOverland(body: unknown, now: number): Parsed {
  const b = (body && typeof body === 'object' ? body : {}) as { locations?: unknown; transitions?: unknown; device_id?: unknown };
  // The route refuses a bigger batch whole (batchTooBig) before it gets here.
  const features = Array.isArray(b.locations) ? b.locations.slice(0, MAX_FEATURES_PER_BATCH) : [];
  const transitions = Array.isArray(b.transitions) ? b.transitions.slice(0, MAX_FEATURES_PER_BATCH) : [];
  const envelopeId = str(b.device_id, 80);
  const result: IngestResult = { received: features.length + transitions.length, stored: 0, duplicates: 0, invalid: 0, statuses: 0 };
  const points: ParsedPoint[] = [];
  const events: StatusEvent[] = [];

  for (const f of features) {
    const props = (f && typeof f === 'object' ? (f as { properties?: Record<string, unknown> }).properties : null) ?? null;
    if (!props || typeof props !== 'object') { result.invalid++; continue; }

    if (typeof props.action === 'string') {
      const status = ACTION_STATUS[props.action];
      const at = isoTimestamp(props.timestamp, now);
      if (status && at) { result.statuses++; events.push({ status, at, zone: null }); } else result.invalid++;
      continue;
    }
    // A visit (Overland iOS) is a summary of a stay, not a fix.
    if ('arrival_date' in props) continue;

    const geom = (f as { geometry?: { type?: unknown; coordinates?: unknown } }).geometry;
    const coords = geom && geom.type === 'Point' && Array.isArray(geom.coordinates) ? geom.coordinates : null;
    const lng = num(coords?.[0]);
    const lat = num(coords?.[1]);
    const ts = isoTimestamp(props.timestamp, now);
    if (!validLatLng(lat, lng) || !ts) { result.invalid++; continue; }

    const motion = Array.isArray(props.motion)
      ? props.motion.filter((m): m is string => typeof m === 'string' && /^[a-z_]{1,20}$/.test(m)).slice(0, 4).join(',') || null
      : null;
    const battery = num(props.battery_level);
    points.push({
      ts, lat: lat!, lng: lng!,
      altitude: num(props.altitude),
      speed: known(props.speed),
      accuracy: known(props.horizontal_accuracy),
      motion,
      battery_level: battery != null && battery >= 0 && battery <= 1 ? battery : null,
      battery_state: typeof props.battery_state === 'string' ? props.battery_state.slice(0, 20) : null,
      overland_id: str(props.device_id, 80) ?? envelopeId,
    });
  }

  for (const t of transitions) {
    const props = (t && typeof t === 'object' ? (t as { properties?: Record<string, unknown> }).properties : null) ?? null;
    const ev = props ? zoneEvent(props.event, isoTimestamp(props.timestamp, now), str(props.geofence, 80)) : null;
    if (ev) { result.statuses++; events.push(ev); } else result.invalid++;
  }
  return { points, events, result };
}

/** OwnTracks' `bs`: 0 unknown, 1 unplugged, 2 charging, 3 full — Colota uses the same codes. */
const OWNTRACKS_BATTERY: Record<number, string> = { 0: 'unknown', 1: 'unplugged', 2: 'charging', 3: 'full' };

/** How many messages one single-point upload may carry (OwnTracks and Colota send one). */
const MAX_SINGLE_MESSAGES = 100;

/**
 * Single points (5.9.1): one JSON message per request, as OwnTracks sends in
 * HTTP mode and Colota in instant sync — `{"_type":"location","lat":…,"lon":…,"tst":…}`
 * with `acc`, `alt`, `vel`, `batt` (0–100) and `bs`; or a geofence event,
 * `{"_type":"transition","event":"enter","desc":"Casa","tst":…}`. Any other
 * OwnTracks message (waypoints, cards, lwt…) is not a fix and is skipped. An
 * array of messages is taken too.
 *
 * Speed: OwnTracks sends km/h; Colota sends m/s under the same key. Trek's
 * Colota setup link adds `speed_unit: "m/s"` to say which.
 */
function parseSingle(body: unknown, now: number): Parsed {
  const messages = (Array.isArray(body) ? body : [body]).slice(0, MAX_SINGLE_MESSAGES);
  const result: IngestResult = { received: 0, stored: 0, duplicates: 0, invalid: 0, statuses: 0 };
  const points: ParsedPoint[] = [];
  const events: StatusEvent[] = [];

  for (const m of messages) {
    if (!m || typeof m !== 'object') { result.received++; result.invalid++; continue; }
    const o = m as Record<string, unknown>;
    const type = typeof o._type === 'string' ? o._type : null;
    const at = isoTimestamp(o.tst ?? o.timestamp, now);

    if (type === 'transition') {
      result.received++;
      const ev = zoneEvent(o.event, at, str(o.desc, 80));
      if (ev) { result.statuses++; events.push(ev); } else result.invalid++;
      continue;
    }
    if (type && type !== 'location') continue;

    result.received++;
    const lat = numish(o.lat);
    const lng = numish(o.lon ?? o.lng);
    if (!validLatLng(lat, lng) || !at) { result.invalid++; continue; }
    const vel = known(numish(o.vel));
    const mps = o.speed_unit === 'm/s' || o.speed_unit === 'mps';
    const batt = numish(o.batt);
    const bs = numish(o.bs);
    points.push({
      ts: at, lat: lat!, lng: lng!,
      altitude: numish(o.alt),
      speed: vel == null ? null : Math.round((mps ? vel : vel / 3.6) * 100) / 100,
      accuracy: known(numish(o.acc)),
      motion: null,
      battery_level: batt != null && batt >= 0 && batt <= 100 ? batt / 100 : null,
      battery_state: bs != null ? OWNTRACKS_BATTERY[bs] ?? null : null,
      overland_id: str(o.device_id, 80) ?? str(o.tid, 80),
    });
  }
  return { points, events, result };
}

/** Whether a body is in the single-point format rather than an Overland batch. An empty list is OwnTracks' (nothing to send). */
export function isSinglePointBody(body: unknown): boolean {
  if (Array.isArray(body)) return body.every(m => !!m && typeof m === 'object' && !('locations' in m));
  if (!body || typeof body !== 'object') return false;
  const o = body as Record<string, unknown>;
  if (Array.isArray(o.locations) || Array.isArray(o.transitions)) return false;
  return typeof o._type === 'string' || ('lat' in o && ('lon' in o || 'lng' in o));
}

/**
 * Whether a body is something Trek can read: an Overland batch (`locations`
 * and/or `transitions`), a single-point message or list of them, or nothing
 * at all (an empty body or `{}`: a connection test). Anything else — another
 * app's format, a list that is not of messages — is refused with a 400 rather
 * than answered "ok", which would make the phone delete fixes never stored.
 */
export function isKnownBody(body: unknown): boolean {
  if (body == null) return true;
  if (Array.isArray(body)) return isSinglePointBody(body);
  if (typeof body !== 'object') return false;
  const o = body as Record<string, unknown>;
  if (Object.keys(o).length === 0) return true;
  return Array.isArray(o.locations) || Array.isArray(o.transitions) || isSinglePointBody(o);
}

/**
 * Store what one upload carried. Status events move the device's status when
 * newer than the last event; a point newer than a "stopped" or "asleep" says
 * the phone is tracking again. A point inside a quiet zone does not end it —
 * the zone's own "left" record or "leave" event does — and a "leave" from a
 * zone other than the one the phone is in changes nothing.
 */
function commit(device: DeviceRow, parsed: Parsed, client: string | null): IngestResult {
  const { points, events, result } = parsed;
  if (altitudeRefFor(device.altitude_ref, client) === 'ellipsoid') {
    for (const p of points) if (p.altitude != null) p.altitude = toSeaLevel(p.lat, p.lng, p.altitude);
  }
  const insert = db.prepare(`
    INSERT OR IGNORE INTO tracking_points (device_id, ts, lat, lng, altitude, speed, accuracy, motion, battery_level)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.transaction(() => {
    for (const p of points) {
      const r = insert.run(device.id, p.ts, p.lat, p.lng, p.altitude, p.speed, p.accuracy, p.motion, p.battery_level ?? null);
      if (r.changes > 0) result.stored++; else result.duplicates++;
    }

    const newest = points.reduce<ParsedPoint | null>((best, p) => (!best || p.ts > best.ts ? p : best), null);
    const updates: string[] = ['last_seen_at = ?'];
    const args: unknown[] = [sqlNow()];
    if (newest && (!device.last_point_at || newest.ts >= device.last_point_at)) {
      updates.push('last_lat = ?', 'last_lng = ?', 'last_accuracy = ?', 'last_speed = ?', 'last_altitude = ?', 'last_motion = ?', 'last_point_at = ?')
      args.push(newest.lat, newest.lng, newest.accuracy, newest.speed, newest.altitude, newest.motion, newest.ts);
      if (newest.battery_level != null) { updates.push('battery_level = ?'); args.push(newest.battery_level); }
      if (newest.battery_state) { updates.push('battery_state = ?'); args.push(newest.battery_state); }
    }
    const newestId = [...points].sort((a, b) => (a.ts < b.ts ? 1 : -1)).find(p => p.overland_id)?.overland_id;
    if (newestId && newestId !== device.overland_device_id) { updates.push('overland_device_id = ?'); args.push(newestId); }

    let status = device.status;
    let statusAt = device.status_at ?? '';
    let eventAt = device.status_event_at ?? '';
    let zone = device.status_zone;
    for (const ev of [...events].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))) {
      if (ev.at < eventAt) continue;
      eventAt = ev.at;
      if (ev.leaving && status === 'quiet' && zone && ev.zone && ev.zone !== zone) continue;
      status = ev.status;
      statusAt = ev.at;
      zone = ev.status === 'quiet' ? ev.zone : null;
    }
    const latestPoint = [device.last_point_at ?? '', newest?.ts ?? ''].reduce((a, b) => (b > a ? b : a), '');
    if (latestPoint && latestPoint > statusAt && status !== 'quiet') { status = 'tracking'; statusAt = latestPoint; zone = null; }
    if (status !== device.status || statusAt !== (device.status_at ?? '') || zone !== device.status_zone || eventAt !== (device.status_event_at ?? '')) {
      updates.push('status = ?', 'status_at = ?', 'status_zone = ?', 'status_event_at = ?');
      args.push(status, statusAt || null, zone, eventAt || null);
    }
    args.push(device.id);
    db.prepare(`UPDATE tracking_devices SET ${updates.join(', ')} WHERE id = ?`).run(...args);
  })();

  prune(device.id, device.retention_days);
  for (const p of points) {
    if (!result.oldest || p.ts < result.oldest) result.oldest = p.ts;
    if (!result.newest || p.ts > result.newest) result.newest = p.ts;
  }
  return result;
}

/** Store one Overland batch for a device. `client` is the sending app's User-Agent. */
export function ingestOverland(device: DeviceRow, body: unknown, client: string | null = null): IngestResult {
  return commit(device, parseOverland(body, Date.now()), client);
}

/** Store one single-point upload (OwnTracks, Colota instant sync) for a device. */
export function ingestSingle(device: DeviceRow, body: unknown, client: string | null = null): IngestResult {
  return commit(device, parseSingle(body, Date.now()), client);
}

// ── Reading the track ──────────────────────────────────────────────────────

/** Every n-th point so a long range stays drawable; the first and last always kept. */
export function downsample<T>(points: T[], max: number): T[] {
  if (points.length <= max) return points;
  const step = points.length / max;
  const out: T[] = [];
  for (let i = 0; i < max - 1; i++) out.push(points[Math.floor(i * step)]);
  out.push(points[points.length - 1]);
  return out;
}

function pointsBetween(deviceId: number, from: string, to: string, maxAccuracy?: number): TrackPoint[] {
  const rows = db.prepare(`
    SELECT ts, lat, lng, altitude, speed, accuracy, motion, battery_level FROM tracking_points
     WHERE device_id = ? AND ts >= ? AND ts <= ? ${maxAccuracy ? 'AND (accuracy IS NULL OR accuracy <= ?)' : ''}
     ORDER BY ts ASC
  `).all(...(maxAccuracy ? [deviceId, from, to, maxAccuracy] : [deviceId, from, to])) as TrackPoint[];
  return rows;
}

export function parseInstant(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > 40) return null;
  const t = Date.parse(v);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}

/** A device's points in [from, to], thinned to what a map can draw. */
export function getTrack(userId: number, deviceId: number, from: string, to: string, maxAccuracy?: number) {
  if (!deviceOf(userId, deviceId)) return null;
  const all = pointsBetween(deviceId, from, to, maxAccuracy);
  // The fixes left out as imprecise, so the map can say a hole is a filter and not a loss (5.7.9).
  const hidden = maxAccuracy
    ? (db.prepare('SELECT COUNT(*) AS n FROM tracking_points WHERE device_id = ? AND ts >= ? AND ts <= ? AND accuracy > ?').get(deviceId, from, to, maxAccuracy) as { n: number }).n
    : 0;
  return { total: all.length, hidden, points: downsample(all, MAX_POINTS_RETURNED), stats: trackStats(all) };
}

/** Whether a string is a time zone this server knows (an IANA name such as Europe/Madrid). */
export function validTimeZone(tz: unknown): tz is string {
  if (typeof tz !== 'string' || !tz || tz.length > 64) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
}

/**
 * How many points each local day holds, for the history calendar.
 * With the viewer's time zone (5.9.3), each hour of points goes to the day it
 * was in that zone, summer time or not; with only an offset (older clients),
 * every day is shifted by today's offset, which puts the fixes of the hour
 * after midnight on the wrong day across a summer-time change.
 */
export function getDays(userId: number, deviceId: number, offsetMinutes: number, timeZone?: string) {
  if (!deviceOf(userId, deviceId)) return null;
  if (timeZone && validTimeZone(timeZone)) return daysInZone(deviceId, timeZone);
  const off = Math.max(-14 * 60, Math.min(14 * 60, Math.round(offsetMinutes)));
  return db.prepare(`
    SELECT date(ts, ? || ' minutes') AS day, COUNT(*) AS points, MIN(ts) AS first, MAX(ts) AS last
      FROM tracking_points WHERE device_id = ? GROUP BY day ORDER BY day DESC LIMIT 400
  `).all(`${off >= 0 ? '+' : ''}${off}`, deviceId) as { day: string; points: number; first: string; last: string }[];
}

/** The days in a time zone: points counted by UTC hour in SQL (a few thousand rows at most), each hour put on its local day here. */
function daysInZone(deviceId: number, timeZone: string) {
  const hours = db.prepare(`
    SELECT substr(ts, 1, 13) AS hour, COUNT(*) AS points, MIN(ts) AS first, MAX(ts) AS last
      FROM tracking_points WHERE device_id = ? GROUP BY hour ORDER BY hour DESC
  `).all(deviceId) as { hour: string; points: number; first: string; last: string }[];
  // en-CA writes dates as yyyy-mm-dd. Zones with half-hour offsets split an hour across midnight; its fixes go by its first one.
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
  const days = new Map<string, { day: string; points: number; first: string; last: string }>();
  for (const h of hours) {
    const day = fmt.format(new Date(h.first));
    const d = days.get(day);
    if (!d) { if (days.size >= 400) break; days.set(day, { day, points: h.points, first: h.first, last: h.last }); continue; }
    d.points += h.points;
    if (h.first < d.first) d.first = h.first;
    if (h.last > d.last) d.last = h.last;
  }
  return [...days.values()];
}

function haversineM(la1: number, lo1: number, la2: number, lo2: number): number {
  const R = 6371000;
  const dLa = (la2 - la1) * Math.PI / 180;
  const dLo = (lo2 - lo1) * Math.PI / 180;
  const a = Math.sin(dLa / 2) ** 2 + Math.cos(la1 * Math.PI / 180) * Math.cos(la2 * Math.PI / 180) * Math.sin(dLo / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * How far the fixes went (5.7.27): not the fixes joined one to the next,
 * which counts every wobble of a phone standing still and every fix that
 * jumps out and back. A fix that jumps out and straight back is left out,
 * and while the phone says it is standing still a move is only counted once
 * it takes it further than the fixes' spread. The map counts a trip the same
 * way (client trackingModel.ts pathLength).
 */
type PathFix = Pick<TrackPoint, 'lat' | 'lng' | 'accuracy'> & Partial<Pick<TrackPoint, 'speed' | 'motion'>>;
/** A fix of a phone that says it is standing still (and is not moving fast). */
const still = (p: PathFix) => !!p.motion && p.motion.split(',').every(m => m === 'stationary') && (p.speed == null || p.speed < 0.7);
export function pathLengthM(points: PathFix[]): number {
  const acc = (p: PathFix) => (p.accuracy != null && p.accuracy > 0 ? p.accuracy : 10);
  const d = (a: Pick<TrackPoint, 'lat' | 'lng'>, b: Pick<TrackPoint, 'lat' | 'lng'>) => haversineM(a.lat, a.lng, b.lat, b.lng);
  let total = 0;
  let anchor = points[0];
  let prev = points[0];
  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    const next = points[i + 1];
    if (next) {
      const away = Math.min(d(prev, p), d(p, next));
      if (away > Math.max(40, 2 * acc(p)) && away > 3 * d(prev, next)) continue;
    }
    prev = p;
    const m = d(anchor, p);
    // Standing still, a move within the fixes' spread is the phone wobbling, not going anywhere.
    if (!still(p) || m > Math.min(50, Math.max(10, 1.5 * Math.max(acc(anchor), acc(p))))) { total += m; anchor = p; }
  }
  return total;
}

/** Distance, time span and the motion seen most, from the full (not thinned) points. */
export function trackStats(points: TrackPoint[]) {
  const distance = pathLengthM(points);
  const motions = new Map<string, number>();
  for (let i = 0; i < points.length; i++) {
    for (const m of (points[i].motion ?? '').split(',')) if (m && m !== 'stationary') motions.set(m, (motions.get(m) ?? 0) + 1);
  }
  const dominant = [...motions].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return {
    distance_m: Math.round(distance),
    start: points[0]?.ts ?? null,
    end: points[points.length - 1]?.ts ?? null,
    duration_s: points.length > 1 ? Math.round((Date.parse(points[points.length - 1].ts) - Date.parse(points[0].ts)) / 1000) : 0,
    motion: dominant,
  };
}

/**
 * The day a range is, as its name says it (5.7.15): the date at the middle
 * of the range. The range is the viewer's local midnight to midnight, which
 * in UTC starts the evening before, so its start date named every Spanish day
 * after the one before it.
 */
export function rangeDay(from: string, to: string): string {
  const a = Date.parse(from);
  const b = Date.parse(to);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return from.slice(0, 10);
  return new Date((a + b) / 2).toISOString().slice(0, 10);
}

/** Climbing or dropping faster than this, m/s, is a bad altitude, not a hill: a car up a mountain road climbs about 1.4. */
const MAX_CLIMB_MS = 1.5;
/** The slack every altitude gets on top of that, for the fixes' own noise. */
const ALT_SLACK_M = 40;

/**
 * The altitudes a track can be trusted with (5.7.15). A phone reports 0 or a
 * height hundreds of metres off when it has no vertical fix, sometimes for a
 * minute at a time, and a profile drawn from those falls off a cliff and
 * climbs back. Each altitude is held against the last one kept: further from
 * it than the time between them allows is dropped (the GPX leaves it out and
 * every viewer joins the profile across). The first one kept is the first
 * near the day's median, so a bad start does not throw out the good ones.
 */
export function steadyAltitudes(points: Pick<TrackPoint, 'ts' | 'altitude'>[]): (number | null)[] {
  const out: (number | null)[] = points.map(p => (p.altitude != null && Number.isFinite(p.altitude) && p.altitude !== 0 ? p.altitude : null));
  const known = out.filter((v): v is number => v != null).sort((x, y) => x - y);
  if (!known.length) return out;
  const median = known[Math.floor(known.length / 2)];
  const anchor = out.findIndex(v => v != null && Math.abs(v - median) <= 150);
  if (anchor < 0) return out.map(() => null);
  const walk = (from: number, step: 1 | -1) => {
    let ref = out[from] as number;
    let refT = Date.parse(points[from].ts);
    for (let i = from + step; i >= 0 && i < out.length; i += step) {
      const v = out[i];
      if (v == null) continue;
      const dt = Math.abs(Date.parse(points[i].ts) - refT) / 1000;
      if (Math.abs(v - ref) > ALT_SLACK_M + MAX_CLIMB_MS * (Number.isFinite(dt) ? dt : 0)) { out[i] = null; continue; }
      ref = v;
      refT = Date.parse(points[i].ts);
    }
  };
  walk(anchor, 1);
  walk(anchor, -1);
  return out;
}

/**
 * The fixes without the obvious bad ones: a fix that jumps out and straight
 * back (further than its accuracy, and than the two either side are apart),
 * as the map's own cleaning drops it (client mapMatch.ts cleanTrack).
 */
export function withoutSpikes<T extends Pick<TrackPoint, 'lat' | 'lng' | 'accuracy'>>(points: T[]): T[] {
  if (points.length < 3) return points.slice();
  const out: T[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const a = out[out.length - 1];
    const b = points[i];
    const c = points[i + 1];
    const away = Math.min(haversineM(a.lat, a.lng, b.lat, b.lng), haversineM(b.lat, b.lng, c.lat, c.lng));
    const acc = b.accuracy != null && b.accuracy > 0 ? b.accuracy : 15;
    if (away > Math.max(40, 2 * acc) && away > 3 * haversineM(a.lat, a.lng, c.lat, c.lng)) continue;
    out.push(b);
  }
  out.push(points[points.length - 1]);
  return out;
}

/** The points as a GPX 1.1 track, for download or for saving as a trip route. */
export function toGpx(name: string, points: TrackPoint[]): string {
  const alts = steadyAltitudes(points);
  const pts = points.map((p, i) => {
    const ele = alts[i] != null ? `<ele>${alts[i]}</ele>` : '';
    return `      <trkpt lat="${p.lat}" lon="${p.lng}">${ele}<time>${p.ts}</time></trkpt>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="TREK — Tracking en vivo (Overland)" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>${escapeXml(name)}</name></metadata>
  <trk>
    <name>${escapeXml(name)}</name>
    <trkseg>
${pts}
    </trkseg>
  </trk>
</gpx>
`;
}

export function exportGpx(userId: number, deviceId: number, from: string, to: string, maxAccuracy?: number) {
  const row = deviceOf(userId, deviceId);
  if (!row) return null;
  const points = withoutSpikes(pointsBetween(deviceId, from, to, maxAccuracy));
  const name = `${row.name} ${rangeDay(from, to)}`;
  return { name, xml: toGpx(name, points), count: points.length };
}

const MOTION_TO_MODE: Record<string, string> = { cycling: 'cycling', walking: 'walking', running: 'running', driving: 'driving', automotive: 'driving' };

/** The most places each side of a line is compared at: the alignment costs this squared. */
const ALIGN_MAX = 2000;
/** The closest those places are, in metres: below this the fixes' own noise decides. */
const ALIGN_STEP_M = 10;

/** Metres run at each point of a path, from its first. */
function runningM(path: { lat: number; lng: number }[]): number[] {
  const out = [0];
  for (let i = 1; i < path.length; i++) out.push(out[i - 1] + haversineM(path[i - 1].lat, path[i - 1].lng, path[i].lat, path[i].lng));
  return out;
}

/**
 * Where along a line each of the fixes was taken, in metres from its start.
 * Line and fixes are the same journey in the same order, so they are aligned
 * as a whole (dynamic time warping): the pairing with the least distance in
 * all, in which neither ever goes back. Going there and back by the same way,
 * loops, hairpins and stops all come out right, which looking for the nearest
 * fix one step at a time cannot do: it stops for good at the first fix whose
 * next one is further away. Fixes far from the line are left out.
 */
function fixesAlong(line: { lat: number; lng: number }[], lineM: number[], points: TrackPoint[]): { at: number; fix: number }[] {
  const lineLen = lineM[lineM.length - 1];
  const pointsM = runningM(points);
  const step = Math.max(ALIGN_STEP_M, Math.max(lineLen, pointsM[pointsM.length - 1]) / ALIGN_MAX);

  // The line at even distances, whatever its own points: a straight road has few of them.
  const n = Math.max(1, Math.ceil(lineLen / step));
  const places: { lat: number; lng: number; at: number }[] = [];
  for (let k = 0, i = 0; k <= n; k++) {
    const at = lineLen * k / n;
    while (i < line.length - 2 && lineM[i + 1] < at) i++;
    const span = lineM[i + 1] - lineM[i];
    const f = span > 0 ? Math.min(1, (at - lineM[i]) / span) : 0;
    places.push({ lat: line[i].lat + (line[i + 1].lat - line[i].lat) * f, lng: line[i].lng + (line[i + 1].lng - line[i].lng) * f, at });
  }
  // The fixes about as far apart, so a long stop weighs no more than passing by.
  const fixes = [0];
  for (let i = 1; i < points.length; i++) {
    const last = points[fixes[fixes.length - 1]];
    if (i === points.length - 1 || haversineM(last.lat, last.lng, points[i].lat, points[i].lng) >= step) fixes.push(i);
  }

  // Flat metres are enough to compare, and far cheaper than a haversine for each of the pairs.
  const ky = 111_195;
  const kx = ky * Math.cos(line[0].lat * Math.PI / 180);
  const X = places.map(p => p.lng * kx), Y = places.map(p => p.lat * ky);
  const dist = (f: number, k: number) => Math.hypot(points[fixes[f]].lng * kx - X[k], points[fixes[f]].lat * ky - Y[k]);

  const w = places.length;
  /** How each pair was reached: 0 both moved on, 1 only the fix, 2 only the line. */
  const from = new Uint8Array(fixes.length * w);
  let prev = new Float64Array(w), cur = new Float64Array(w);
  for (let f = 0; f < fixes.length; f++) {
    for (let k = 0; k < w; k++) {
      let best = f === 0 && k === 0 ? 0 : Infinity;
      let how = 0;
      if (f > 0 && k > 0) best = prev[k - 1];
      if (f > 0 && prev[k] < best) { best = prev[k]; how = 1; }
      if (k > 0 && cur[k - 1] < best) { best = cur[k - 1]; how = 2; }
      cur[k] = best + dist(f, k);
      from[f * w + k] = how;
    }
    [prev, cur] = [cur, prev];
  }

  // Back from the end: each fix goes to the closest of the places it was paired with.
  const near = fixes.map(() => ({ k: 0, d: Infinity }));
  for (let f = fixes.length - 1, k = w - 1; ;) {
    const d = dist(f, k);
    if (d < near[f].d) near[f] = { k, d };
    if (f === 0 && k === 0) break;
    const how = from[f * w + k];
    if (how !== 2) f--;
    if (how !== 1) k--;
  }
  const all = near.map(({ k, d }, f) => ({ at: places[k].at, fix: fixes[f], d }));
  const close = all.filter(a => a.d <= Math.max(100, 3 * step));
  return close.length ? close : all;
}

/** The value at `x` of the straight lines joining `known` (in order of x), flat beyond its ends; `x` asked in rising order. */
function joinedAt(known: { x: number; v: number }[]): (x: number) => number | null {
  let i = 0;
  return x => {
    if (!known.length) return null;
    while (i < known.length - 1 && known[i + 1].x <= x) i++;
    const a = known[i], b = known[i + 1];
    if (!b || x <= a.x) return a.v;
    return a.v + (b.v - a.v) * (x - a.x) / (b.x - a.x);
  };
}

/**
 * A drawn line (the track as matched to streets and paths, 5.7.3) given the
 * time and altitude of the recorded fixes: each fix is placed along the line
 * (fixesAlong) and the points between two of them take what lies between.
 */
export function lineWithFixes(line: [number, number][], points: TrackPoint[]): { lat: number; lng: number; ele: number | null; time: string | null }[] {
  const path = line.map(([lat, lng]) => ({ lat, lng }));
  const kept = withoutSpikes(points);
  if (path.length < 2 || !kept.length) return path.map(p => ({ ...p, ele: null, time: null }));
  const alts = steadyAltitudes(kept);
  const lineM = runningM(path);
  const eles: { x: number; v: number; n: number }[] = [];
  const times: { x: number; v: number }[] = [];
  for (const { at, fix } of fixesAlong(path, lineM, kept)) {
    const alt = alts[fix];
    const last = eles[eles.length - 1];
    // Several fixes at one place: their mean.
    if (alt != null && last?.x === at) { last.n++; last.v += (alt - last.v) / last.n; }
    else if (alt != null) eles.push({ x: at, v: alt, n: 1 });
    const t = Date.parse(kept[fix].ts);
    if (Number.isFinite(t)) times.push({ x: at, v: t });
  }
  const eleAt = joinedAt(eles);
  const timeAt = joinedAt(times);
  return path.map((p, i) => {
    const ele = eleAt(lineM[i]);
    const time = timeAt(lineM[i]);
    return { ...p, ele: ele == null ? null : Math.round(ele * 10) / 10, time: time == null ? null : new Date(time).toISOString() };
  });
}

/**
 * Save a stretch of the track as a route of a trip (a gpx_tracks row), so it
 * shows on the trip, the journey and the Studio like any uploaded GPX.
 * `saveTrack` is the GPX tab's own writer, so stats are computed the same way.
 */
export function saveAsRoute(
  userId: number, deviceId: number,
  opts: { from: string; to: string; tripId: number; dayId?: number | null; name?: string; maxAccuracy?: number; line?: [number, number][] },
  saveTrack: (tripId: number, userId: number, name: string, orig: string | null,
    points: { lat: number; lng: number; ele: number | null; time?: string | null }[],
    waypoints: { lat: number; lng: number; name: string }[], sortOrder: number, dayId?: number | null, mode?: any) => number,
): { trackId: number; points: number } | { error: string; status: number } {
  const row = deviceOf(userId, deviceId);
  if (!row) return { error: 'Device not found', status: 404 };
  if (!canAccessTrip(opts.tripId, userId)) return { error: 'Trip not found', status: 404 };
  if (opts.dayId != null) {
    const day = db.prepare('SELECT id FROM days WHERE id = ? AND trip_id = ?').get(opts.dayId, opts.tripId);
    if (!day) return { error: 'Day not in this trip', status: 400 };
  }
  const points = pointsBetween(deviceId, opts.from, opts.to, opts.maxAccuracy);
  if (points.length < 2) return { error: 'Not enough points in that range', status: 400 };
  const stats = trackStats(points);
  const name = (opts.name?.trim() || `${row.name} · ${rangeDay(opts.from, opts.to)}`).slice(0, 120);
  const sortRow = db.prepare('SELECT COUNT(*) as n FROM gpx_tracks WHERE trip_id = ?').get(opts.tripId) as { n: number };
  // The route along the ways when the map drew one, else the recorded fixes.
  const shape = routeShape(points, opts.line);
  const trackId = saveTrack(
    opts.tripId, userId, name, 'overland.gpx',
    shape,
    [], sortRow.n, opts.dayId ?? null, stats.motion ? MOTION_TO_MODE[stats.motion] ?? null : null,
  );
  if (stats.duration_s) db.prepare('UPDATE gpx_tracks SET duration_seconds = ? WHERE id = ?').run(stats.duration_s, trackId);
  return { trackId, points: points.length };
}

/**
 * The points a saved route is made of (5.7.21): the line the map drew along
 * the ways when there was one, else the recorded fixes without spikes, every
 * altitude held to what a road can climb (steadyAltitudes).
 */
function routeShape(points: TrackPoint[], line?: [number, number][]): { lat: number; lng: number; ele: number | null; time: string | null }[] {
  if (line && line.length > 1) return lineWithFixes(line, points);
  const kept = withoutSpikes(points);
  const alts = steadyAltitudes(kept);
  return kept.map((p, i) => ({ lat: p.lat, lng: p.lng, ele: alts[i], time: p.ts }));
}

/** Metres climbed and descended, counting only rises and falls past a few metres so the fixes' noise adds nothing. */
export function climbOf(eles: (number | null)[], step = 4): { gain: number; loss: number } {
  let gain = 0, loss = 0;
  let ref: number | null = null;
  for (const e of eles) {
    if (e == null) continue;
    if (ref == null) { ref = e; continue; }
    if (e - ref >= step) { gain += e - ref; ref = e; } else if (ref - e >= step) { loss += ref - e; ref = e; }
  }
  return { gain: Math.round(gain), loss: Math.round(loss) };
}

/**
 * A range of a device's points kept as a route of the route planner (/planner,
 * 5.7.21): a person's own, not tied to any trip, in a "Tracking" folder, where
 * it can be split into stages, exported or planned again.
 */
export function saveToPlanner(
  userId: number, deviceId: number,
  opts: { from: string; to: string; name?: string; maxAccuracy?: number; line?: [number, number][] },
): { routeId: number; points: number } | { error: string; status: number } {
  const row = deviceOf(userId, deviceId);
  if (!row) return { error: 'Device not found', status: 404 };
  const points = pointsBetween(deviceId, opts.from, opts.to, opts.maxAccuracy);
  if (points.length < 2) return { error: 'Not enough points in that range', status: 400 };
  const shape = routeShape(points, opts.line);
  const compact = shape.map(p => [p.lat, p.lng, p.ele] as [number, number, number | null]);
  let km = 0;
  for (let i = 1; i < shape.length; i++) km += haversineM(shape[i - 1].lat, shape[i - 1].lng, shape[i].lat, shape[i].lng) / 1000;
  const { gain, loss } = climbOf(shape.map(p => p.ele));
  const name = (opts.name?.trim() || `${row.name} · ${rangeDay(opts.from, opts.to)}`).slice(0, 160);
  const info = db.prepare(`
    INSERT INTO planner_routes
      (user_id, name, orig_name, total_distance_km, elevation_gain, elevation_loss,
       point_count, stage_count, points_json, cuts_json, waypoints_json, settings_json, preview_json, folder, favorite)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)
  `).run(
    userId, name, 'tracking.gpx', Math.round(km * 100) / 100, gain, loss,
    compact.length, 1, JSON.stringify(compact), '[]', '[]', JSON.stringify({ stageKm: 60, poiRadiusM: 1000 }),
    JSON.stringify(makePreview(compact)), 'Tracking',
  );
  return { routeId: Number(info.lastInsertRowid), points: points.length };
}

// ── Matched lines (5.7.29) ──────────────────────────────────────────────────

/**
 * The track as the map matched it to streets and paths, kept on the server:
 * matched once in one browser, it is drawn at once in every other (the phone,
 * the PC) and the same everywhere. The browser does the matching (it knows
 * how); the server keeps what it gets, by the browser's own key for the
 * stretch, window or hole, with the span of fixes it covers. A stretch that
 * grew while live is the same group with a newer key: only the newest is kept.
 */
export interface MatchEntry { key: string; group: string; from: string; to: string; line: [number, number][] }

const MATCH_KEY_MAX = 200;
/** Points in one kept line: a long day's drive matched along the roads runs to tens of thousands. */
export const MATCH_LINE_MAX = 100_000;
const MATCH_ENTRIES_MAX = 400;
const MATCHES_RETURNED_MAX = 3000;

function validLine(raw: unknown): raw is [number, number][] {
  return Array.isArray(raw) && raw.length >= 2 && raw.length <= MATCH_LINE_MAX && raw.every((p: unknown) =>
    Array.isArray(p) && p.length === 2 && typeof p[0] === 'number' && typeof p[1] === 'number'
    && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180);
}

/**
 * The entries of a request that can be kept; null when the request is not a
 * list of them at all. One entry that cannot be kept is left out, not the
 * whole request: the others are good lines that would otherwise be matched
 * again in every browser.
 */
export function cleanMatchEntries(raw: unknown): MatchEntry[] | null {
  if (!Array.isArray(raw) || raw.length > MATCH_ENTRIES_MAX) return null;
  const out: MatchEntry[] = [];
  for (const e of raw) {
    if (!e || typeof e !== 'object') continue;
    const { key, group, from, to, line } = e as Record<string, unknown>;
    const f = parseInstant(from);
    const t = parseInstant(to);
    if (typeof key !== 'string' || !key || key.length > MATCH_KEY_MAX) continue;
    if (typeof group !== 'string' || !group || group.length > MATCH_KEY_MAX) continue;
    if (!f || !t || f > t || !validLine(line)) continue;
    // Six decimals is a few centimetres: all a drawn line needs.
    out.push({ key, group, from: f, to: t, line: line.map(([a, b]) => [Math.round(a * 1e6) / 1e6, Math.round(b * 1e6) / 1e6]) });
  }
  return out;
}

export function saveMatches(userId: number, deviceId: number, entries: MatchEntry[]): number | null {
  if (!deviceOf(userId, deviceId)) return null;
  const drop = db.prepare('DELETE FROM tracking_matches WHERE device_id = ? AND grp = ? AND key <> ?');
  const put = db.prepare(`INSERT OR REPLACE INTO tracking_matches (device_id, key, grp, from_ts, to_ts, line_json, created_at)
                          VALUES (?, ?, ?, ?, ?, ?, ?)`);
  const now = sqlNow();
  db.transaction(() => {
    for (const e of entries) {
      drop.run(deviceId, e.group, e.key);
      put.run(deviceId, e.key, e.group, e.from, e.to, JSON.stringify(e.line), now);
    }
  })();
  return entries.length;
}

/** The kept lines of a device whose fixes fall in [from, to], by key. */
export function getMatches(userId: number, deviceId: number, from: string, to: string): Record<string, [number, number][]> | null {
  if (!deviceOf(userId, deviceId)) return null;
  const rows = db.prepare(`SELECT key, line_json FROM tracking_matches
                            WHERE device_id = ? AND from_ts >= ? AND to_ts <= ? ORDER BY from_ts LIMIT ?`)
    .all(deviceId, from, to, MATCHES_RETURNED_MAX) as { key: string; line_json: string }[];
  const out: Record<string, [number, number][]> = {};
  for (const r of rows) { try { out[r.key] = JSON.parse(r.line_json); } catch { /* a broken row is skipped */ } }
  return out;
}

// ── Sharing ────────────────────────────────────────────────────────────────

export function startShare(userId: number, deviceId: number, hours: number, label?: string | null): TrackingDevice | null {
  const row = deviceOf(userId, deviceId);
  if (!row) return null;
  const h = Math.max(1, Math.min(MAX_SHARE_HOURS, Math.round(hours || 24)));
  const expires = new Date(Date.now() + h * 3600 * 1000).toISOString();
  const active = row.share_token && (!row.share_expires_at || row.share_expires_at > sqlNow());
  const token = active ? row.share_token : crypto.randomBytes(24).toString('base64url');
  const started = active ? row.share_started_at : sqlNow();
  db.prepare('UPDATE tracking_devices SET share_token = ?, share_label = ?, share_started_at = ?, share_expires_at = ? WHERE id = ?')
    .run(token, label?.trim().slice(0, 80) || null, started, expires, deviceId);
  return getDevice(userId, deviceId);
}

export function stopShare(userId: number, deviceId: number): TrackingDevice | null {
  if (!deviceOf(userId, deviceId)) return null;
  db.prepare('UPDATE tracking_devices SET share_token = NULL, share_label = NULL, share_started_at = NULL, share_expires_at = NULL WHERE id = ?').run(deviceId);
  return getDevice(userId, deviceId);
}

/**
 * What the person with the link sees: where the phone is, how fresh that
 * is, and the track since the link was made (at most the last day). Null for
 * an unknown or expired link.
 */
/**
 * What a link shows, kept while nothing it shows has changed (5.9.3): every
 * viewer asks every 10 s, and a day of fixes read and measured each time adds
 * up. Keyed by everything the answer depends on — a new upload changes
 * last_seen_at — and by the minute, as the 24-hour window moves.
 */
const publicCache = new Map<string, { key: string; data: PublicShare }>();
type PublicShare = ReturnType<typeof buildPublicShare>;

export function getPublicShare(token: string) {
  if (!token || token.length > 100) return null;
  const row = db.prepare('SELECT * FROM tracking_devices WHERE share_token = ?').get(token) as DeviceRow | undefined;
  if (!row || (row.share_expires_at && row.share_expires_at <= sqlNow())) { publicCache.delete(token); return null; }
  const key = [row.id, row.last_seen_at, row.status, row.status_at, row.share_label, row.share_started_at, row.share_expires_at, row.name, Math.floor(Date.now() / 60_000)].join('|');
  const hit = publicCache.get(token);
  if (hit && hit.key === key) return hit.data;
  const data = buildPublicShare(row);
  if (publicCache.size >= 200) publicCache.clear();
  publicCache.set(token, { key, data });
  return data;
}

function buildPublicShare(row: DeviceRow) {
  const windowStart = new Date(Date.now() - PUBLIC_WINDOW_HOURS * 3600 * 1000).toISOString();
  const from = row.share_started_at && row.share_started_at > windowStart ? row.share_started_at : windowStart;
  // The imprecise fixes left out, as the owner's map does by default (5.7.27).
  const points = pointsBetween(row.id, from, '9999', PUBLIC_MAX_ACCURACY_M);
  const owner = db.prepare('SELECT username FROM users WHERE id = ?').get(row.user_id) as { username: string } | undefined;
  return {
    label: row.share_label || owner?.username || row.name,
    expires_at: row.share_expires_at,
    status: row.status,
    status_at: row.status_at,
    battery_level: row.battery_level,
    last_position: row.last_lat != null ? {
      lat: row.last_lat, lng: row.last_lng, accuracy: row.last_accuracy, speed: row.last_speed,
      altitude: row.last_altitude, motion: row.last_motion, recorded_at: row.last_point_at,
    } : null,
    track: downsample(points, 3000).map(p => ({ lat: p.lat, lng: p.lng, ts: p.ts, motion: p.motion })),
    stats: trackStats(points),
  };
}
