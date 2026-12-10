import express, { Request, Response, NextFunction } from 'express';
import { getPublicJourney, getPublicBook, validateShareTokenForAsset, validateShareTokenForPhoto } from '../services/journeyShareService';
import { getPublicBlog, getPublicPost } from '../services/blogService';
import { streamPhoto } from '../services/memories/photoResolverService';
import { streamImmichAsset } from '../services/memories/immichService';
import path from 'node:path';
import fs from 'node:fs';
import { isImageExtension } from '../utils/imageUpload';
import {
  getShareRow, isExpired, isUnlocked, setUnlockCookie, recordView, checkSharePassword, allowUnlockAttempt,
  type ShareRow,
} from '../services/journeyShareAccess';
import { addPublicComment, listPublicComments } from '../services/journeyCommentService';
import { requestFollow, confirmFollow, unsubscribe } from '../services/journeyFollowService';

const router = express.Router();

// ── Follow links from the emails (no share token in the path) ────────────
// Defined before the token gate below so it never sees them.

router.get('/follow/confirm/:confirmToken', (req: Request, res: Response) => {
  const r = confirmFollow(req.params.confirmToken);
  if (!r) return res.redirect(302, '/');
  res.redirect(302, r.shareToken ? `/public/journey/${r.shareToken}?followed=1` : '/');
});

router.get('/follow/unsubscribe/:unsubscribeToken', (req: Request, res: Response) => {
  const r = unsubscribe(req.params.unsubscribeToken);
  if (!r) return res.redirect(302, '/');
  res.redirect(302, r.shareToken ? `/public/journey/${r.shareToken}?unsubscribed=1` : '/');
});

// ── The gate: every /:token/... below goes through here ──────────────────
//   unknown token → 404, expired → 410, password not yet given → 401
//   (except /unlock itself).

router.use('/:token', (req: Request, res: Response, next: NextFunction) => {
  const row = getShareRow(req.params.token);
  if (!row) return res.status(404).json({ error: 'Not found' });
  if (isExpired(row)) return res.status(410).json({ error: 'expired' });
  if (req.path !== '/unlock' && !isUnlocked(req, row)) {
    res.set('Cache-Control', 'no-store');
    return res.status(401).json({ error: 'password_required' });
  }
  res.locals.share = row;
  // Anything behind a password must not sit in a shared cache.
  if (row.password_hash) res.set('Cache-Control', 'private, no-store');
  next();
});

const shareOf = (res: Response) => res.locals.share as ShareRow;

router.post('/:token/unlock', (req: Request, res: Response) => {
  const row = shareOf(res);
  if (!row.password_hash) return res.json({ success: true });
  if (!allowUnlockAttempt(req.ip || 'unknown', row.token)) {
    return res.status(429).json({ error: 'too_many_attempts' });
  }
  if (!checkSharePassword(row, String(req.body?.password ?? ''))) {
    return res.status(403).json({ error: 'wrong_password' });
  }
  setUnlockCookie(req, res, row);
  res.json({ success: true });
});

router.get('/:token', (req: Request, res: Response) => {
  const data = getPublicJourney(req.params.token);
  if (!data) return res.status(404).json({ error: 'Not found' });
  recordView(req, res, shareOf(res));
  res.json(data);
});

// ── Readers' comments ────────────────────────────────────────────────────

router.get('/:token/comments', (_req: Request, res: Response) => {
  const row = shareOf(res);
  if (!row.allow_comments) return res.status(404).json({ error: 'Not found' });
  res.json({ comments: listPublicComments(row.journey_id) });
});

router.post('/:token/comments', (req: Request, res: Response) => {
  const row = shareOf(res);
  if (!row.allow_comments) return res.status(404).json({ error: 'Not found' });
  // Honeypot: a field people never see. Pretend it worked.
  if (req.body?.website) return res.status(201).json({ comment: null });
  const r = addPublicComment(row.journey_id, req.body || {}, req.ip || 'unknown');
  if (r.ok === false) return res.status(r.status).json({ error: r.error });
  res.status(201).json({ comment: r.comment });
});

// ── Following by email ───────────────────────────────────────────────────

router.post('/:token/follow', async (req: Request, res: Response) => {
  const row = shareOf(res);
  if (!row.allow_follow) return res.status(404).json({ error: 'Not found' });
  if (req.body?.website) return res.json({ success: true });
  const r = await requestFollow(row.journey_id, req.body?.email, req.body?.lang);
  if (r.ok === false) return res.status(r.status).json({ error: r.error });
  res.json({ success: true });
});

// The Studio book, read-only — 404s the same way whether the token is
// unknown, book sharing is off, or there's simply no book yet, so a
// visitor learns nothing about which case it was.
router.get('/:token/book', (req: Request, res: Response) => {
  const book = getPublicBook(req.params.token);
  if (!book) return res.status(404).json({ error: 'Not found' });
  res.json({ book });
});

// The journey's blog: only published posts, and only when the share link
// shares the blog — otherwise 404, like the book.
router.get('/:token/blog', (req: Request, res: Response) => {
  const data = getPublicBlog(req.params.token);
  if (!data) return res.status(404).json({ error: 'Not found' });
  res.json(data);
});

router.get('/:token/blog/:slug', (req: Request, res: Response) => {
  const data = getPublicPost(req.params.token, req.params.slug);
  if (!data) return res.status(404).json({ error: 'Not found' });
  res.json(data);
});

// Unified public photo proxy — uses trek_photo_id
router.get('/:token/photos/:photoId/:kind', async (req: Request, res: Response) => {
  const { token, photoId, kind } = req.params;
  const valid = validateShareTokenForPhoto(token, Number(photoId));
  if (!valid) return res.status(404).json({ error: 'Not found' });

  await streamPhoto(res, valid.ownerId, Number(photoId), kind === 'thumbnail' ? 'thumbnail' : 'original');
});

// Legacy public photo proxy — validates share token instead of auth
router.get('/:token/photo/:provider/:assetId/:ownerId/:kind', async (req: Request, res: Response) => {
  const { token, provider, assetId, ownerId, kind } = req.params;

  const valid = validateShareTokenForAsset(token, assetId);
  if (!valid) return res.status(404).json({ error: 'Not found' });

  if (provider === 'local') {
    const filePath = path.join(__dirname, '../../uploads/journey', assetId);
    const resolved = path.resolve(filePath);
    const uploadsDir = path.resolve(__dirname, '../../uploads');
    if (!resolved.startsWith(uploadsDir) || !isImageExtension(path.extname(resolved)) || !fs.existsSync(resolved)) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.set('Cache-Control', 'public, max-age=86400');
    res.set('X-Content-Type-Options', 'nosniff');
    return res.sendFile(resolved);
  }

  const effectiveOwnerId = valid.ownerId || Number(ownerId);
  if (provider === 'immich') {
    await streamImmichAsset(res, effectiveOwnerId, assetId, kind === 'thumbnail' ? 'thumbnail' : 'original', effectiveOwnerId);
  } else {
    try {
      const { streamSynologyAsset } = await import('../services/memories/synologyService');
      await streamSynologyAsset(res, effectiveOwnerId, effectiveOwnerId, assetId, kind === 'thumbnail' ? 'thumbnail' : 'original');
    } catch {
      res.status(404).json({ error: 'Provider not supported' });
    }
  }
});

export default router;
