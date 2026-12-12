import express, { NextFunction, Request, Response } from 'express';
import { authenticate, adminOnly } from '../middleware/auth';
import { getAppConfig } from '../services/authService';
import { writeAudit, getClientIp } from '../services/auditLog';
import type { AuthRequest } from '../types';
import {
  getSiteHome, getSiteRoute, getSiteStory, isPublicTrip, sitePhotoOwner, setSiteJournal, clearSiteCache,
  getSiteAdmin, setSiteHero, setSiteRouteOrder, setSiteRoutePublic, setSiteTexts, setSiteRouteInfo, publicTripId,
  setSiteRouteState, getSiteRoutePreview,
  getSitePage, setSitePage, removeSitePage, setSitePageOrder,
} from '../services/siteService';
import { buildTripGpx, gpxFilename } from '../services/tripGpxExport';
import { streamPhoto } from '../services/memories/photoResolverService';

/**
 * /api/site — la zona pública. Todo se lee sin login salvo el GPX (hace
 * falta cuenta: es el gancho para registrarse) y el interruptor de admin.
 */
const router = express.Router();

// Un límite por IP para lo que se sirve sin login.
const WINDOW = 60_000;
const MAX = 240;
const hits = new Map<string, { n: number; t: number }>();
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (now - v.t > WINDOW) hits.delete(k); }, WINDOW).unref?.();
function limit(req: Request, res: Response, next: NextFunction): void {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now - h.t > WINDOW) hits.set(key, { n: 1, t: now });
  else if (++h.n > MAX) { res.status(429).json({ error: 'Too many requests' }); return; }
  next();
}
router.use(limit);

router.get('/', (_req: Request, res: Response) => {
  res.set('Cache-Control', 'public, max-age=60');
  res.json(getSiteHome(!!getAppConfig(null).allow_registration));
});

router.get('/routes/:id', (req: Request, res: Response) => {
  const data = getSiteRoute(req.params.id);
  if (!data) return res.status(404).json({ error: 'Not found' });
  res.set('Cache-Control', 'public, max-age=60');
  res.json(data);
});

// El GPX, solo con cuenta.
router.get('/routes/:id/gpx', authenticate, (req: Request, res: Response) => {
  const id = publicTripId(req.params.id);
  if (id == null || !isPublicTrip(id)) return res.status(404).json({ error: 'Not found' });
  const out = buildTripGpx(id, { publicVersion: true });
  if (!out) return res.status(404).json({ error: 'Not found' });
  res.setHeader('Content-Type', 'application/gpx+xml; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${gpxFilename(out.title)}"`);
  res.send(out.xml);
});

router.get('/stories/:slug', (req: Request, res: Response) => {
  const data = getSiteStory(req.params.slug);
  if (!data) return res.status(404).json({ error: 'Not found' });
  res.json(data);
});

router.get('/pages/:slug', (req: Request, res: Response) => {
  const data = getSitePage(req.params.slug);
  if (!data) return res.status(404).json({ error: 'Not found' });
  res.set('Cache-Control', 'public, max-age=60');
  res.json(data);
});

router.get('/photos/:photoId/:kind', async (req: Request, res: Response) => {
  const id = Number(req.params.photoId);
  const owner = Number.isFinite(id) ? sitePhotoOwner(id) : null;
  if (!owner) return res.status(404).json({ error: 'Not found' });
  await streamPhoto(res, owner, id, req.params.kind === 'thumbnail' ? 'thumbnail' : 'original');
});

// Admin: una travesía pasa a ser (o deja de ser) fuente de «Relatos».
router.put('/journals/:journeyId', authenticate, adminOnly, (req: Request, res: Response) => {
  const ok = setSiteJournal(Number(req.params.journeyId), req.body?.on === true);
  if (!ok) return res.status(404).json({ error: 'Not found' });
  clearSiteCache();
  audit(req, 'site.journal', String(req.params.journeyId), { on: req.body?.on === true });
  res.json({ ok: true, site_journal: req.body?.on === true });
});

// ── Panel «Sitio público» (Administración) ──────────────────────────────────

function audit(req: Request, action: string, resource: string | null, details?: Record<string, unknown>): void {
  writeAudit({ userId: (req as AuthRequest).user.id, action, resource, ip: getClientIp(req), details });
}

router.get('/admin', authenticate, adminOnly, (_req: Request, res: Response) => {
  res.set('Cache-Control', 'no-store');
  res.json(getSiteAdmin());
});

router.put('/admin/routes/order', authenticate, adminOnly, (req: Request, res: Response) => {
  if (!setSiteRouteOrder(req.body?.ids)) return res.status(400).json({ error: 'ids must be a list of trip ids' });
  clearSiteCache();
  audit(req, 'site.route_order', null, { ids: req.body.ids });
  res.json({ ok: true });
});

// La versión pública de una ruta: título, texto, portada y dirección propios.
router.put('/admin/routes/:id/public-version', authenticate, adminOnly, (req: Request, res: Response) => {
  const r = setSiteRouteInfo(Number(req.params.id), req.body ?? {});
  if ('error' in r) return res.status(r.status).json({ error: r.error, field: r.field });
  clearSiteCache();
  audit(req, 'site.route_version', String(req.params.id), { fields: Object.keys(r.saved) });
  res.json({ ok: true, ...r.saved });
});

// Borrador, programada, publicada o fuera de la web.
router.put('/admin/routes/:id/state', authenticate, adminOnly, (req: Request, res: Response) => {
  const r = setSiteRouteState(Number(req.params.id), req.body?.state, req.body?.at);
  if ('error' in r) return res.status(r.status).json({ error: r.error });
  clearSiteCache();
  audit(req, 'site.route_state', String(req.params.id), { state: r.state, at: req.body?.at ?? null });
  res.json(r);
});

// Vista previa: la página tal como la verá el público, también de un borrador o una programada.
router.get('/admin/routes/:id/preview', authenticate, adminOnly, (req: Request, res: Response) => {
  const data = getSiteRoutePreview(req.params.id);
  if (!data) return res.status(404).json({ error: 'Not found' });
  res.set('Cache-Control', 'no-store');
  res.json(data);
});

router.put('/admin/routes/:id', authenticate, adminOnly, (req: Request, res: Response) => {
  const on = req.body?.public === true;
  if (!setSiteRoutePublic(Number(req.params.id), on)) return res.status(404).json({ error: 'Not found' });
  clearSiteCache();
  audit(req, 'site.route_public', String(req.params.id), { on });
  res.json({ ok: true, public: on });
});

// Páginas libres: un post del blog con dirección propia en /paginas/<slug>.
router.put('/admin/pages/order', authenticate, adminOnly, (req: Request, res: Response) => {
  if (!setSitePageOrder(req.body?.ids)) return res.status(400).json({ error: 'ids must be a list of post ids' });
  clearSiteCache();
  audit(req, 'site.page_order', null, { ids: req.body.ids });
  res.json({ ok: true });
});

router.put('/admin/pages/:postId', authenticate, adminOnly, (req: Request, res: Response) => {
  const r = setSitePage(String(req.params.postId), req.body ?? {});
  if ('error' in r) return res.status(r.status).json({ error: r.error, field: r.field });
  clearSiteCache();
  audit(req, 'site.page', String(req.params.postId), { slug: r.slug, in_menu: r.in_menu });
  res.json(r);
});

router.delete('/admin/pages/:postId', authenticate, adminOnly, (req: Request, res: Response) => {
  if (!removeSitePage(String(req.params.postId))) return res.status(404).json({ error: 'Not found' });
  clearSiteCache();
  audit(req, 'site.page_remove', String(req.params.postId), undefined);
  res.json({ ok: true });
});

router.put('/admin/hero', authenticate, adminOnly, (req: Request, res: Response) => {
  const r = setSiteHero(req.body?.hero);
  if ('error' in r) return res.status(400).json({ error: r.error });
  audit(req, 'site.hero', r.hero, undefined);
  res.json(r);
});

router.put('/admin/texts', authenticate, adminOnly, (req: Request, res: Response) => {
  const texts = setSiteTexts(req.body?.texts);
  audit(req, 'site.texts', null, undefined);
  res.json({ ok: true, texts });
});

export default router;
