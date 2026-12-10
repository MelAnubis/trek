// ─────────────────────────────────────────────────────────────────────────────
// imageUpload.ts
//
// Journey photos and covers are served without a session from
// /uploads/journey (public journeys need that), so what lands there must be
// a real image and nothing else: an HTML or SVG file that slipped in with a
// forged `Content-Type: image/png` would run on our own origin.
//
// Three checks, none of which trusts the browser:
//   1. the extension is one of the image extensions below (never the
//      general file-manager list, which also holds pdf, docs, txt…);
//   2. the first bytes of the stored file match that kind of image;
//   3. the static route refuses anything without an image extension.
// ─────────────────────────────────────────────────────────────────────────────

import fs from 'fs';
import path from 'path';
import type { Request, Response, NextFunction } from 'express';
import type { Options as MulterOptions } from 'multer';
import { getAllowedExtensions } from '../services/fileService';

export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif', 'avif'] as const;
type ImageKind = 'jpeg' | 'png' | 'gif' | 'webp' | 'heif' | 'avif';

const EXT_KIND: Record<string, ImageKind[]> = {
  jpg: ['jpeg'],
  jpeg: ['jpeg'],
  png: ['png'],
  gif: ['gif'],
  webp: ['webp'],
  // Phones save HEIF/AVIF with either extension often enough.
  heic: ['heif', 'avif'],
  heif: ['heif', 'avif'],
  avif: ['avif', 'heif'],
};

const HEIF_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1', 'mif2']);
const AVIF_BRANDS = new Set(['avif', 'avis']);

export function isImageExtension(ext: string): boolean {
  return (IMAGE_EXTENSIONS as readonly string[]).includes(ext.replace(/^\./, '').toLowerCase());
}

/** Recognises an image by its first bytes. Null when it is not one we accept. */
export function sniffImageKind(head: Buffer): ImageKind | null {
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'jpeg';
  if (head.length >= 8 && head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (head.length >= 6 && (head.toString('latin1', 0, 6) === 'GIF87a' || head.toString('latin1', 0, 6) === 'GIF89a')) return 'gif';
  if (head.length >= 12 && head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  if (head.length >= 12 && head.toString('latin1', 4, 8) === 'ftyp') {
    // Major brand, then the compatible brands that follow the minor version.
    const brands = [head.toString('latin1', 8, 12)];
    for (let i = 16; i + 4 <= Math.min(head.length, 64); i += 4) brands.push(head.toString('latin1', i, i + 4));
    if (brands.some(b => AVIF_BRANDS.has(b))) return 'avif';
    if (brands.some(b => HEIF_BRANDS.has(b))) return 'heif';
  }
  return null;
}

function readHead(filePath: string, bytes = 64): Buffer {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(bytes);
    const n = fs.readSync(fd, buf, 0, bytes, 0);
    return buf.subarray(0, n);
  } finally {
    fs.closeSync(fd);
  }
}

/** True when the stored file really is an image of the kind its extension claims. */
export function fileMatchesImageExtension(filePath: string, ext: string): boolean {
  const kinds = EXT_KIND[ext.replace(/^\./, '').toLowerCase()];
  if (!kinds) return false;
  try {
    const kind = sniffImageKind(readHead(filePath));
    return !!kind && kinds.includes(kind);
  } catch {
    return false;
  }
}

/**
 * multer fileFilter for photo uploads: an image MIME type (never SVG) and an
 * image extension. The admin's allowed file types can narrow that further,
 * never widen it — `*` there means "every image kind" here. A file without
 * an extension is let through and stored as .jpg; its bytes decide.
 */
export const imageFileFilter: MulterOptions['fileFilter'] = (_req, file, cb) => {
  const reject = (msg: string) => cb(Object.assign(new Error(msg), { statusCode: 400 }));
  if (!file.mimetype.startsWith('image/') || file.mimetype.includes('svg')) return reject('Only image files are allowed');
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  if (!ext) return cb(null, true);
  if (!isImageExtension(ext)) return reject(`File type .${ext} is not allowed`);
  const allowed = getAllowedExtensions().split(',').map(e => e.trim().toLowerCase());
  // heif/avif ride along with heic: the admin list predates them.
  const allowedHere = allowed.includes('*') || allowed.includes(ext) || (['heif', 'avif'].includes(ext) && allowed.includes('heic'));
  if (!allowedHere) return reject(`File type .${ext} is not allowed`);
  cb(null, true);
};

export function removeUploadedFiles(files: Array<{ path: string }> | undefined): void {
  for (const f of files || []) {
    try { fs.unlinkSync(f.path); } catch { /* already gone */ }
  }
}

function filesOf(req: Request): Express.Multer.File[] {
  if (req.file) return [req.file];
  if (Array.isArray(req.files)) return req.files;
  if (req.files && typeof req.files === 'object') return Object.values(req.files).flat();
  return [];
}

/**
 * Runs after multer: checks the bytes of every stored file and, if any of
 * them is not the image it claims to be, deletes all of the request's files
 * and answers 400.
 */
export function verifyImageUploads(req: Request, res: Response, next: NextFunction): void {
  const files = filesOf(req);
  const bad = files.find(f => !fileMatchesImageExtension(f.path, f.filename.split('.').pop() || ''));
  if (bad) {
    removeUploadedFiles(files);
    res.status(400).json({ error: 'Only image files are allowed' });
    return;
  }
  next();
}

/** For a static folder of images: refuse anything that is not an image file name. */
export function onlyImageFiles(req: Request, res: Response, next: NextFunction): void {
  const name = decodeURIComponent(req.path.split('/').pop() || '');
  const ext = name.includes('.') ? name.split('.').pop() || '' : '';
  if (!isImageExtension(ext)) {
    res.status(404).end();
    return;
  }
  // Belt and braces: never let a browser guess a different type.
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  next();
}
