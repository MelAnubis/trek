import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { chmodIfSupported, ensureOwnerOnlyDir, hardenBackupsDir } from '../../../src/utils/ownerOnly';

const isPosix = process.platform !== 'win32';

describe('ownerOnly', () => {
  let root: string;
  beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), 'owner-only-')); });
  afterEach(() => { vi.restoreAllMocks(); fs.rmSync(root, { recursive: true, force: true }); });

  it.runIf(isPosix)('creates a folder that only its owner can enter', () => {
    const dir = path.join(root, 'backups');
    ensureOwnerOnlyDir(dir);
    expect(fs.statSync(dir).mode & 0o777).toBe(0o700);
  });

  it.runIf(isPosix)('tightens archives an earlier release left world-readable', () => {
    const dir = path.join(root, 'backups');
    fs.mkdirSync(dir, { mode: 0o755 });
    const zip = path.join(dir, 'backup-old.zip');
    fs.writeFileSync(zip, 'x', { mode: 0o644 });
    fs.chmodSync(zip, 0o644);
    hardenBackupsDir(dir);
    expect(fs.statSync(dir).mode & 0o777).toBe(0o700);
    expect(fs.statSync(zip).mode & 0o777).toBe(0o600);
  });

  it('carries on when the filesystem refuses chmod', () => {
    const file = path.join(root, 'f');
    fs.writeFileSync(file, 'x');
    vi.spyOn(fs, 'chmodSync').mockImplementation(() => {
      throw Object.assign(new Error('not permitted'), { code: 'EPERM' });
    });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(chmodIfSupported(file, 0o600)).toBe(false);
    expect(() => ensureOwnerOnlyDir(path.join(root, 'nas'))).not.toThrow();
  });

  it('still reports errors that are not about chmod support', () => {
    vi.spyOn(fs, 'chmodSync').mockImplementation(() => {
      throw Object.assign(new Error('io'), { code: 'EIO' });
    });
    expect(() => chmodIfSupported(path.join(root, 'x'), 0o600)).toThrow('io');
  });
});
