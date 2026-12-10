import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';

vi.mock('../../../src/services/fileService', () => ({
  getAllowedExtensions: vi.fn(() => 'jpg,jpeg,png,gif,webp,heic,pdf,txt'),
}));

import { getAllowedExtensions } from '../../../src/services/fileService';
import {
  sniffImageKind,
  fileMatchesImageExtension,
  imageFileFilter,
  verifyImageUploads,
  onlyImageFiles,
} from '../../../src/utils/imageUpload';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const HEIC = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypheic'), Buffer.from([0, 0, 0, 0]), Buffer.from('mif1heic')]);
const HTML = Buffer.from('<html><script>alert(1)</script></html>');

function runFilter(originalname: string, mimetype: string): Promise<Error | null> {
  return new Promise(resolve => {
    imageFileFilter!({} as any, { originalname, mimetype } as any, ((err: Error | null) => resolve(err)) as any);
  });
}

function fakeRes() {
  const res: any = { statusCode: 200, headers: {} as Record<string, string> };
  res.status = vi.fn((c: number) => { res.statusCode = c; return res; });
  res.json = vi.fn(() => res);
  res.end = vi.fn(() => res);
  res.setHeader = vi.fn((k: string, v: string) => { res.headers[k] = v; });
  return res;
}

describe('imageUpload', () => {
  let root: string;
  beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), 'img-up-')); });
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  it('recognises images by their first bytes', () => {
    expect(sniffImageKind(JPEG)).toBe('jpeg');
    expect(sniffImageKind(PNG)).toBe('png');
    expect(sniffImageKind(Buffer.from('GIF89a......'))).toBe('gif');
    expect(sniffImageKind(Buffer.from('RIFF\0\0\0\0WEBPVP8 '))).toBe('webp');
    expect(sniffImageKind(HEIC)).toBe('heif');
    expect(sniffImageKind(HTML)).toBeNull();
  });

  it('accepts a file only when its bytes match its extension', () => {
    const real = path.join(root, 'a.jpg');
    fs.writeFileSync(real, JPEG);
    const fake = path.join(root, 'b.jpg');
    fs.writeFileSync(fake, HTML);
    const mismatched = path.join(root, 'c.png');
    fs.writeFileSync(mismatched, JPEG);
    expect(fileMatchesImageExtension(real, 'jpg')).toBe(true);
    expect(fileMatchesImageExtension(fake, 'jpg')).toBe(false);
    expect(fileMatchesImageExtension(mismatched, 'png')).toBe(false);
  });

  it('refuses non-image extensions even if the admin allows them for files', async () => {
    expect(await runFilter('trip.pdf', 'image/png')).toBeInstanceOf(Error);
    expect(await runFilter('x.html', 'image/jpeg')).toBeInstanceOf(Error);
    expect(await runFilter('x.svg', 'image/svg+xml')).toBeInstanceOf(Error);
    expect(await runFilter('photo.JPG', 'image/jpeg')).toBeNull();
  });

  it('treats "*" as every image kind, never as every file', async () => {
    vi.mocked(getAllowedExtensions).mockReturnValue('*');
    expect(await runFilter('x.html', 'image/png')).toBeInstanceOf(Error);
    expect(await runFilter('photo.avif', 'image/avif')).toBeNull();
  });

  it('deletes every file of the request when one is not an image', () => {
    const good = path.join(root, 'g.jpg');
    fs.writeFileSync(good, JPEG);
    const bad = path.join(root, 'b.png');
    fs.writeFileSync(bad, HTML);
    const req: any = { files: [{ path: good, filename: 'g.jpg' }, { path: bad, filename: 'b.png' }] };
    const res = fakeRes();
    const next = vi.fn();
    verifyImageUploads(req, res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(400);
    expect(fs.existsSync(good)).toBe(false);
    expect(fs.existsSync(bad)).toBe(false);
  });

  it('lets real images through', () => {
    const good = path.join(root, 'g.png');
    fs.writeFileSync(good, PNG);
    const next = vi.fn();
    verifyImageUploads({ file: { path: good, filename: 'g.png' } } as any, fakeRes(), next);
    expect(next).toHaveBeenCalled();
  });

  it('serves only image file names from the public folder', () => {
    const next = vi.fn();
    const res = fakeRes();
    onlyImageFiles({ path: '/abc.html' } as any, res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(404);

    const ok = fakeRes();
    onlyImageFiles({ path: '/thumbs/abc.jpg' } as any, ok, next);
    expect(next).toHaveBeenCalled();
    expect(ok.headers['X-Content-Type-Options']).toBe('nosniff');
  });
});
