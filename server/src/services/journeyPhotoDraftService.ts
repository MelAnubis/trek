// ─────────────────────────────────────────────────────────────────────────────
// journeyPhotoDraftService.ts
//
// "Draft entries from photos": the gallery photos not yet in any entry are
// grouped into one draft entry per day and place, dated and placed by their
// own EXIF, so writing the journal after the trip starts from a skeleton of
// what happened instead of an empty page.
//
//   • Day first, then place: photos of one day are clustered by GPS (a jump
//     past DRAFT_RADIUS_M from the group's centre, or a pause longer than
//     DRAFT_GAP_MIN, starts a new place). Photos with a date but no GPS join
//     the place of that day closest in time, or a place-less entry for the
//     day when none of its photos has GPS.
//   • Photos without a date are left in the gallery and counted.
//   • Every draft is is_draft = 1: invisible on the public link, in digests
//     and comments until the author keeps it. Its photos are linked to it,
//     so running the action again only drafts photos added since.
// ─────────────────────────────────────────────────────────────────────────────

import { db } from '../db/database';
import { canEdit, createEntry, linkPhotoToEntry } from './journeyService';
import { clusterStops, throttleNominatim, type GeoPoint } from './memories/immichJourneyImport';
import { reverseGeocode } from './mapsService';

export const DRAFT_RADIUS_M = 2000;
export const DRAFT_GAP_MIN = 180;
/** A safety net: a gallery of years of photos shouldn't turn into hundreds of drafts at once. */
export const MAX_DRAFTS_PER_RUN = 60;

interface GalleryPhoto {
  gallery_id: number;
  taken_at: string | null;
  lat: number | null;
  lng: number | null;
}

interface DraftGroup {
  date: string;
  /** ISO time of the first photo, to order and time the entry. */
  start: string;
  lat: number | null;
  lng: number | null;
  galleryIds: number[];
}

export interface DraftResult {
  created: number;
  photos: number;
  /** Photos left out because they carry no date. */
  skipped_undated: number;
  /** True when MAX_DRAFTS_PER_RUN cut the run short: running it again drafts the rest. */
  truncated: boolean;
}

const running = new Set<number>();

function isoDate(takenAt: string): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(takenAt);
  return m ? m[1] : null;
}

function timeOf(takenAt: string): string | null {
  const m = /^\d{4}-\d{2}-\d{2}[T ](\d{2}:\d{2})/.exec(takenAt);
  return m ? m[1] : null;
}

function ms(takenAt: string): number {
  const t = Date.parse(takenAt.replace(' ', 'T'));
  return Number.isFinite(t) ? t : 0;
}

/** Pure grouping step, exported for tests: photos in, one group per day and place out. */
export function groupPhotosForDrafts(photos: GalleryPhoto[]): DraftGroup[] {
  const byDay = new Map<string, GalleryPhoto[]>();
  for (const p of photos) {
    const date = p.taken_at ? isoDate(p.taken_at) : null;
    if (!date) continue;
    (byDay.get(date) || byDay.set(date, []).get(date)!).push(p);
  }

  const groups: DraftGroup[] = [];
  for (const [date, dayPhotos] of [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const geo: GeoPoint[] = dayPhotos
      .filter(p => p.lat != null && p.lng != null)
      .map(p => ({ source: 'photo', assetId: String(p.gallery_id), lat: p.lat!, lng: p.lng!, takenAt: p.taken_at! }));
    const stops = clusterStops(geo, { maxRadiusMeters: DRAFT_RADIUS_M, maxGapMinutes: DRAFT_GAP_MIN });
    const dayGroups: DraftGroup[] = stops.map(s => ({
      date,
      start: s.startTime,
      lat: s.centroidLat,
      lng: s.centroidLng,
      galleryIds: s.points.map(pt => Number(pt.assetId)),
    }));

    const undated = dayPhotos.filter(p => p.lat == null || p.lng == null);
    if (undated.length && !dayGroups.length) {
      const sorted = [...undated].sort((a, b) => ms(a.taken_at!) - ms(b.taken_at!));
      dayGroups.push({ date, start: sorted[0].taken_at!, lat: null, lng: null, galleryIds: sorted.map(p => p.gallery_id) });
    } else {
      // Join the place of that day closest in time.
      for (const p of undated) {
        const t = ms(p.taken_at!);
        let best = dayGroups[0];
        let bestGap = Infinity;
        for (const g of dayGroups) {
          const gap = Math.abs(ms(g.start) - t);
          if (gap < bestGap) { best = g; bestGap = gap; }
        }
        best.galleryIds.push(p.gallery_id);
      }
    }
    groups.push(...dayGroups.sort((a, b) => ms(a.start) - ms(b.start)));
  }
  return groups;
}

export async function draftEntriesFromPhotos(journeyId: number, userId: number, lang = 'en'): Promise<DraftResult | null> {
  if (!canEdit(journeyId, userId)) return null;
  // Two clicks in a row must not draft the same photos twice.
  if (running.has(journeyId)) return { created: 0, photos: 0, skipped_undated: 0, truncated: false };
  running.add(journeyId);
  try {
    const photos = db.prepare(`
      SELECT jp.id AS gallery_id, tp.taken_at, tp.lat, tp.lng
      FROM journey_photos jp
      JOIN trek_photos tp ON tp.id = jp.photo_id
      WHERE jp.journey_id = ?
        AND NOT EXISTS (SELECT 1 FROM journey_entry_photos jep WHERE jep.journey_photo_id = jp.id)
    `).all(journeyId) as GalleryPhoto[];

    const skipped_undated = photos.filter(p => !p.taken_at || !isoDate(p.taken_at)).length;
    const all = groupPhotosForDrafts(photos);
    const groups = all.slice(0, MAX_DRAFTS_PER_RUN);

    let created = 0;
    let linked = 0;
    for (const g of groups) {
      let name: string | null = null;
      if (g.lat != null && g.lng != null) {
        try {
          await throttleNominatim();
          name = (await reverseGeocode(String(g.lat), String(g.lng), lang))?.name || null;
        } catch { /* a missing place name is fine: the author fills it in */ }
      }
      const entry = createEntry(journeyId, userId, {
        type: 'entry',
        title: name || undefined,
        entry_date: g.date,
        entry_time: timeOf(g.start) || undefined,
        location_name: name || undefined,
        location_lat: g.lat ?? undefined,
        location_lng: g.lng ?? undefined,
        is_draft: true,
      });
      if (!entry) break;
      created++;
      for (const id of g.galleryIds) {
        if (linkPhotoToEntry(entry.id, id, userId)) linked++;
      }
    }
    return { created, photos: linked, skipped_undated, truncated: all.length > groups.length };
  } finally {
    running.delete(journeyId);
  }
}
