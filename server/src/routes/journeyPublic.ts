import express, { Request, Response } from 'express';
import { getPublicJourney, getPublicBook, validateShareTokenForAsset, validateShareTokenForPhoto } from '../services/journeyShareService';
import { getPublicBlog, getPublicPost } from '../services/blogService';
import { streamPhoto } from '../services/memories/photoResolverService';
import { streamImmichAsset } from '../services/memories/immichService';
import path from 'node:path';
import fs from 'node:fs';
import { isImageExtension } from '../utils/imageUpload';

const router = express.Router();

router.get('/:token', (req: Request, res: Response) => {
  const data = getPublicJourney(req.params.token);
  if (!data) return res.status(404).json({ error: 'Not found' });
  res.json(data);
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
