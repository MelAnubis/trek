// ─────────────────────────────────────────────────────────────────────────────
// ownerOnly.ts
//
// Backups hold the whole database (password hashes, API keys, tokens) and
// every upload, so they — and the staging areas a restore unpacks into —
// must be readable by the server's own user only: files 0600, folders 0700.
//
// Some filesystems (SMB/CIFS shares, some NAS mounts, FAT, Windows bind
// mounts) refuse chmod. Refusing to back up or restore there would be worse
// than the looser modes, so a refused chmod is logged once and ignored.
// ─────────────────────────────────────────────────────────────────────────────

import fs from 'fs';
import path from 'path';

export const OWNER_ONLY_FILE_MODE = 0o600;
export const OWNER_ONLY_DIR_MODE = 0o700;

const IGNORABLE_CHMOD_CODES = new Set(['EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'EINVAL', 'ENOSYS', 'EROFS']);
let warnedRefusedChmod = false;

/** chmod that tolerates filesystems which refuse it. Returns false when it could not be applied. */
export function chmodIfSupported(target: string, mode: number): boolean {
  try {
    fs.chmodSync(target, mode);
    return true;
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') return false;
    if (code && IGNORABLE_CHMOD_CODES.has(code)) {
      if (!warnedRefusedChmod) {
        warnedRefusedChmod = true;
        console.warn(`[storage] The filesystem refused chmod on ${target} (${code}); backups there keep the filesystem's own permissions.`);
      }
      return false;
    }
    throw err;
  }
}

/** Creates the folder if needed and makes it owner-only. */
export function ensureOwnerOnlyDir(dir: string): void {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true, mode: OWNER_ONLY_DIR_MODE });
  chmodIfSupported(dir, OWNER_ONLY_DIR_MODE);
}

/**
 * Makes a backups folder and every archive in it owner-only. Run at boot so
 * archives that earlier releases wrote world-readable are tightened too.
 */
export function hardenBackupsDir(dir: string): void {
  try {
    ensureOwnerOnlyDir(dir);
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      try {
        if (fs.statSync(full).isFile()) chmodIfSupported(full, OWNER_ONLY_FILE_MODE);
      } catch { /* vanished meanwhile */ }
    }
  } catch (err: unknown) {
    console.warn(`[storage] Could not tighten permissions in ${dir}: ${err instanceof Error ? err.message : err}`);
  }
}
