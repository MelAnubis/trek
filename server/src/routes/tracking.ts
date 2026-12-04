/**
 * tracking.ts — Tracking en vivo (5.7.1): Trek as an Overland server.
 *
 * Rutas:
 *   POST   /api/tracking/overland                  → (token del dispositivo) recibe tandas de Overland
 *   GET    /api/tracking/devices                   → (auth) mis dispositivos, con última posición y estado
 *   POST   /api/tracking/devices                   → (auth) nuevo dispositivo; devuelve su token UNA vez
 *   PATCH  /api/tracking/devices/:id               → (auth) renombrar / días de conservación
 *   POST   /api/tracking/devices/:id/token         → (auth) token nuevo (el anterior deja de valer)
 *   DELETE /api/tracking/devices/:id               → (auth) borra el dispositivo y sus puntos
 *   GET    /api/tracking/devices/:id/track         → (auth) puntos entre from y to
 *   POST   /api/tracking/devices/:id/save-planner     → (auth) guarda un rango como ruta del planificador (/planner)
 *   GET    /api/tracking/devices/:id/matches       → (auth) líneas ya ajustadas a calles y caminos en from–to
 *   PUT    /api/tracking/devices/:id/matches       → (auth) guarda líneas ajustadas (las calcula el navegador)
 *   GET    /api/tracking/devices/:id/ingests       → (auth) últimos envíos recibidos y qué pasó con sus puntos
 *   GET    /api/tracking/devices/:id/days          → (auth) días con puntos (calendario)
 *   GET    /api/tracking/devices/:id/gpx           → (auth) descarga GPX de un rango
 *   POST   /api/tracking/devices/:id/save-route    → (auth) guarda un rango como ruta de un viaje
 *   POST   /api/tracking/devices/:id/share         → (auth) crea/alarga el enlace público
 *   DELETE /api/tracking/devices/:id/share         → (auth) lo retira
 *   GET    /api/tracking/public/:token             → (público) lo que ve quien tiene el enlace
 */
import express, { Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../types';
import * as tracking from '../services/trackingService';
import { saveTrack } from './gpxTracks';
import { broadcastToUser } from '../websocket';

const router = express.Router();

const MAX_NAME = 60;

function tokenFrom(req: Request): string {
  const header = req.headers.authorization;
  if (typeof header === 'string' && /^bearer /i.test(header)) return header.slice(7).trim();
  // OwnTracks (HTTP mode) only does Basic auth: any user name, the token as
  // the password — or as the user name, if that is where it was pasted (5.9.1).
  if (typeof header === 'string' && /^basic /i.test(header)) {
    const decoded = Buffer.from(header.slice(6).trim(), 'base64').toString('utf8');
    const i = decoded.indexOf(':');
    const user = i < 0 ? decoded : decoded.slice(0, i);
    const pass = i < 0 ? '' : decoded.slice(i + 1);
    return pass.startsWith('trk_') || !user.startsWith('trk_') ? pass : user;
  }
  // Overland iOS users sometimes put the token in the URL instead.
  const q = req.query.token;
  return typeof q === 'string' ? q : '';
}

// ── Overland receiver ──────────────────────────────────────────────────────
router.post('/tracking/overland', (req: Request, res: Response) => {
  const token = tokenFrom(req);
  const device = tracking.deviceByToken(token);
  // Anything but {"result":"ok"} keeps the batch on the phone, which is what an
  // unknown token should do: nothing is lost while the user fixes the setting.
  if (!device) return res.status(401).json({ result: 'unauthorized' });
  const client = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;
  if (!tracking.allowRequest(device.token_hash)) {
    tracking.logIngest(device.id, 429, null, client);
    // Colota and others wait this long before trying again rather than hammering.
    res.setHeader('Retry-After', '30');
    return res.status(429).json({ result: 'rate_limited' });
  }
  if (tracking.batchTooBig(req.body)) {
    tracking.logIngest(device.id, 413, null, client);
    return res.status(413).json({ result: 'too_many_points' });
  }

  if (!tracking.isKnownBody(req.body)) {
    tracking.logIngest(device.id, 400, null, client);
    return res.status(400).json({ result: 'unrecognized_format' });
  }

  // One endpoint, two formats (5.9.1): Overland batches (Overland, Colota in
  // batch sync) and single messages (OwnTracks in HTTP mode, Colota in instant
  // sync). Each gets the answer its app takes as delivered: Overland's
  // {"result":"ok"}, OwnTracks' JSON array (of messages back to the phone —
  // none here); Colota takes any 2xx.
  const single = tracking.isSinglePointBody(req.body);
  const result = single ? tracking.ingestSingle(device, req.body, client) : tracking.ingestOverland(device, req.body, client);
  tracking.logIngest(device.id, 200, result, client);
  if (result.stored > 0 || result.statuses > 0) {
    // The owner's open map follows the phone without polling.
    broadcastToUser(device.user_id, { type: 'tracking:update', device: tracking.getDevice(device.user_id, device.id) });
  }
  if (single) return res.json([]);
  res.json({ result: 'ok', ...result });
});

// ── Public share ───────────────────────────────────────────────────────────
router.get('/tracking/public/:token', (req: Request, res: Response) => {
  // Live by nature: no browser, proxy or service worker should keep an answer.
  res.setHeader('Cache-Control', 'no-store');
  const data = tracking.getPublicShare(req.params.token);
  if (!data) return res.status(404).json({ error: 'Invalid or expired link' });
  res.json(data);
});

// ── Devices (owner) ────────────────────────────────────────────────────────
function deviceId(req: Request): number | null {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function cleanName(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim().slice(0, MAX_NAME);
  return s || null;
}

function range(req: Request): { from: string; to: string; maxAccuracy?: number } | null {
  const from = tracking.parseInstant(req.query.from ?? (req.body && req.body.from));
  const to = tracking.parseInstant(req.query.to ?? (req.body && req.body.to));
  if (!from || !to || from > to) return null;
  const accRaw = Number(req.query.max_accuracy ?? (req.body && req.body.max_accuracy));
  return { from, to, maxAccuracy: Number.isFinite(accRaw) && accRaw > 0 ? accRaw : undefined };
}

router.get('/tracking/devices', authenticate, (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ devices: tracking.listDevices((req as AuthRequest).user.id) });
});

router.post('/tracking/devices', authenticate, (req: Request, res: Response) => {
  const name = cleanName(req.body?.name);
  if (!name) return res.status(400).json({ error: 'name required' });
  const userId = (req as AuthRequest).user.id;
  if (tracking.listDevices(userId).length >= 20) return res.status(400).json({ error: 'Too many devices' });
  res.status(201).json(tracking.createDevice(userId, name));
});

router.patch('/tracking/devices/:id', authenticate, (req: Request, res: Response) => {
  const id = deviceId(req);
  if (!id) return res.status(400).json({ error: 'Invalid id' });
  const patch: { name?: string; retention_days?: number | null; altitude_ref?: tracking.AltitudeRef | null } = {};
  if (req.body?.name !== undefined) {
    const name = cleanName(req.body.name);
    if (!name) return res.status(400).json({ error: 'Invalid name' });
    patch.name = name;
  }
  if (req.body?.retention_days !== undefined) {
    const r = req.body.retention_days;
    if (r !== null && !(Number.isInteger(r) && r >= 1 && r <= 3650)) return res.status(400).json({ error: 'Invalid retention_days' });
    patch.retention_days = r;
  }
  if (req.body?.altitude_ref !== undefined) {
    const a = req.body.altitude_ref;
    if (a !== null && !tracking.ALTITUDE_REFS.includes(a)) return res.status(400).json({ error: 'Invalid altitude_ref' });
    patch.altitude_ref = a;
  }
  const device = tracking.updateDevice((req as AuthRequest).user.id, id, patch);
  if (!device) return res.status(404).json({ error: 'Device not found' });
  res.json({ device });
});

router.post('/tracking/devices/:id/token', authenticate, (req: Request, res: Response) => {
  const id = deviceId(req);
  const out = id ? tracking.regenerateToken((req as AuthRequest).user.id, id) : null;
  if (!out) return res.status(404).json({ error: 'Device not found' });
  res.json(out);
});

router.delete('/tracking/devices/:id', authenticate, (req: Request, res: Response) => {
  const id = deviceId(req);
  if (!id || !tracking.deleteDevice((req as AuthRequest).user.id, id)) return res.status(404).json({ error: 'Device not found' });
  res.json({ success: true });
});

router.get('/tracking/devices/:id/track', authenticate, (req: Request, res: Response) => {
  const id = deviceId(req);
  const r = range(req);
  if (!id || !r) return res.status(400).json({ error: 'from/to required (ISO)' });
  const out = tracking.getTrack((req as AuthRequest).user.id, id, r.from, r.to, r.maxAccuracy);
  res.setHeader('Cache-Control', 'no-store');
  if (!out) return res.status(404).json({ error: 'Device not found' });
  res.json(out);
});

// The track as matched to streets and paths (5.7.29): matched in one browser, drawn at once in the others.
router.get('/tracking/devices/:id/matches', authenticate, (req: Request, res: Response) => {
  const id = deviceId(req);
  const r = range(req);
  if (!id || !r) return res.status(400).json({ error: 'from/to required (ISO)' });
  const matches = tracking.getMatches((req as AuthRequest).user.id, id, r.from, r.to);
  res.setHeader('Cache-Control', 'no-store');
  if (!matches) return res.status(404).json({ error: 'Device not found' });
  res.json({ matches });
});

router.put('/tracking/devices/:id/matches', authenticate, (req: Request, res: Response) => {
  const id = deviceId(req);
  const entries = tracking.cleanMatchEntries(req.body?.entries);
  if (!id || !entries) return res.status(400).json({ error: 'entries required' });
  const saved = tracking.saveMatches((req as AuthRequest).user.id, id, entries);
  if (saved == null) return res.status(404).json({ error: 'Device not found' });
  res.json({ saved });
});

// The device's latest uploads (5.7.9): what reached the server and what became of it.
router.get('/tracking/devices/:id/ingests', authenticate, (req: Request, res: Response) => {
  const id = deviceId(req);
  const rows = id ? tracking.listIngests((req as AuthRequest).user.id, id, Number(req.query.limit) || 50) : null;
  if (!rows) return res.status(404).json({ error: 'Device not found' });
  res.json({ ingests: rows });
});

router.get('/tracking/devices/:id/days', authenticate, (req: Request, res: Response) => {
  const id = deviceId(req);
  if (!id) return res.status(400).json({ error: 'Invalid id' });
  const offset = Number(req.query.offset ?? 0);
  const tz = typeof req.query.tz === 'string' ? req.query.tz : undefined;
  const days = tracking.getDays((req as AuthRequest).user.id, id, Number.isFinite(offset) ? offset : 0, tz);
  if (!days) return res.status(404).json({ error: 'Device not found' });
  res.json({ days });
});

router.get('/tracking/devices/:id/gpx', authenticate, (req: Request, res: Response) => {
  const id = deviceId(req);
  const r = range(req);
  if (!id || !r) return res.status(400).json({ error: 'from/to required (ISO)' });
  const out = tracking.exportGpx((req as AuthRequest).user.id, id, r.from, r.to, r.maxAccuracy);
  if (!out) return res.status(404).json({ error: 'Device not found' });
  const file = out.name.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') || 'track';
  res.setHeader('Content-Type', 'application/gpx+xml; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${file}.gpx"`);
  res.send(out.xml);
});

/** The line the map drew, when one was sent: undefined for none, false for one that is not a line. */
function lineOf(raw: unknown): [number, number][] | undefined | false {
  if (raw === undefined || raw === null) return undefined;
  const valid = Array.isArray(raw) && raw.length >= 2 && raw.length <= 50_000 && raw.every((p: unknown) =>
    Array.isArray(p) && p.length === 2 && typeof p[0] === 'number' && typeof p[1] === 'number'
    && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180);
  return valid ? (raw as [number, number][]) : false;
}

/** 5.7.21: a range kept as a route of the route planner (/planner), the person's own and tied to no trip. */
router.post('/tracking/devices/:id/save-planner', authenticate, (req: Request, res: Response) => {
  const id = deviceId(req);
  const r = range(req);
  if (!id || !r) return res.status(400).json({ error: 'from and to required' });
  const line = lineOf(req.body?.line);
  if (line === false) return res.status(400).json({ error: 'Invalid line' });
  const out = tracking.saveToPlanner((req as AuthRequest).user.id, id, {
    ...r, line, name: typeof req.body?.name === 'string' ? req.body.name : undefined,
  });
  if ('error' in out) return res.status(out.status).json({ error: out.error });
  res.status(201).json(out);
});

router.post('/tracking/devices/:id/save-route', authenticate, (req: Request, res: Response) => {
  const id = deviceId(req);
  const r = range(req);
  const tripId = Number(req.body?.trip_id);
  const dayId = req.body?.day_id == null || req.body.day_id === '' ? null : Number(req.body.day_id);
  if (!id || !r || !Number.isInteger(tripId) || (dayId !== null && !Number.isInteger(dayId))) {
    return res.status(400).json({ error: 'from, to and trip_id required' });
  }
  // Optional: the line the map drew along streets and paths (5.7.3).
  const line = lineOf(req.body?.line);
  if (line === false) return res.status(400).json({ error: 'Invalid line' });
  const out = tracking.saveAsRoute((req as AuthRequest).user.id, id, {
    ...r, tripId, dayId, line, name: typeof req.body?.name === 'string' ? req.body.name : undefined,
  }, saveTrack as never);
  if ('error' in out) return res.status(out.status).json({ error: out.error });
  res.status(201).json(out);
});

router.post('/tracking/devices/:id/share', authenticate, (req: Request, res: Response) => {
  const id = deviceId(req);
  const hours = Number(req.body?.hours ?? 24);
  const label = typeof req.body?.label === 'string' ? req.body.label : null;
  const device = id ? tracking.startShare((req as AuthRequest).user.id, id, Number.isFinite(hours) ? hours : 24, label) : null;
  if (!device) return res.status(404).json({ error: 'Device not found' });
  res.json({ device });
});

router.delete('/tracking/devices/:id/share', authenticate, (req: Request, res: Response) => {
  const id = deviceId(req);
  const device = id ? tracking.stopShare((req as AuthRequest).user.id, id) : null;
  if (!device) return res.status(404).json({ error: 'Device not found' });
  res.json({ device });
});

export default router;
