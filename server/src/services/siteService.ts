/**
 * La zona pública (#ESTODOBAJADA): lo que se ve sin cuenta.
 *
 * - Rutas: viajes con trips.is_public = 1. Solo lo que sirve para conocer la
 *   ruta — título, texto, fechas, portada, días, etapas, lugares y el trazado
 *   con su perfil. Nada de reservas, presupuesto, miembros, notas ni
 *   documentos. El GPX se descarga solo con sesión (routes/site.ts).
 * - Relatos: los posts publicados del blog de las travesías que un admin ha
 *   marcado como «diario del sitio» (journeys.site_journal = 1). Se escriben
 *   con el editor del blog de siempre.
 */
import { db } from '../db/database';
import { getSitePostsFor, getSitePost, getSitePagePost } from './blogService';

/**
 * A public trip as the site shows it: `title`, `description` and
 * `cover_image` are the public version where an admin wrote one (site_*),
 * the trip's own otherwise. The trip_* and site_* fields are for the panel only.
 */
interface TripRow {
  id: number; title: string; description: string | null; start_date: string | null; end_date: string | null;
  cover_image: string | null; trip_type: string | null; published_at: number | null; site_order: number | null; owner: string;
  slug: string | null;
  trip_title: string; trip_description: string | null; trip_cover: string | null;
  site_title: string | null; site_description: string | null; site_cover: string | null;
  is_public: number; site_draft: number; site_publish_at: number | null;
}

/**
 * On the site right now: public, and its scheduled time (if any) has come.
 * `now` is interpolated as a number (Date.now()), never user input.
 */
const visibleSql = (now = Date.now()) => `t.is_public = 1 AND (t.site_publish_at IS NULL OR t.site_publish_at <= ${Math.floor(now)})`;

/** Where a trip stands on the site. */
export type SiteState = 'none' | 'draft' | 'scheduled' | 'published';
function stateOf(t: { is_public: number; site_draft: number; site_publish_at: number | null }, now = Date.now()): SiteState {
  if (t.is_public === 1) return t.site_publish_at != null && t.site_publish_at > now ? 'scheduled' : 'published';
  return t.site_draft === 1 ? 'draft' : 'none';
}
interface TrackRow {
  id: number; day_id: number | null; total_distance: number | null; total_elevation_gain: number | null;
  total_elevation_loss: number | null; max_elevation: number | null; points_json: string | null; sort_order: number;
}
type Pt = { lat: number; lng: number; ele?: number | null };

const PROFILE_POINTS = 160;
const LINE_POINTS = 260;

/**
 * `visible`: what the site shows now. `any`: also scheduled routes and drafts
 * (the admin panel and its preview).
 */
function tripRows(scope: 'visible' | 'any', where = '', ...args: unknown[]): TripRow[] {
  const base = scope === 'visible' ? visibleSql() : '(t.is_public = 1 OR t.site_draft = 1)';
  return db.prepare(`
    SELECT t.id, COALESCE(t.site_title, t.title) AS title, COALESCE(t.site_description, t.description) AS description,
      t.start_date, t.end_date, COALESCE(t.site_cover, t.cover_image) AS cover_image, t.trip_type, t.published_at, t.site_order,
      t.site_slug AS slug, t.title AS trip_title, t.description AS trip_description, t.cover_image AS trip_cover,
      t.site_title, t.site_description, t.site_cover, t.is_public, t.site_draft, t.site_publish_at, u.username AS owner
    FROM trips t JOIN users u ON u.id = t.user_id
    WHERE ${base} ${where}
    ORDER BY t.site_order IS NOT NULL, t.site_order ASC, COALESCE(t.published_at, 0) DESC, t.id DESC
  `).all(...args) as TripRow[];
}

function tracksOf(tripId: number): TrackRow[] {
  return db.prepare(`
    SELECT id, day_id, total_distance, total_elevation_gain, total_elevation_loss, max_elevation, points_json, sort_order
    FROM gpx_tracks WHERE trip_id = ? AND COALESCE(is_active, 1) = 1
    ORDER BY sort_order ASC, id ASC
  `).all(tripId) as TrackRow[];
}

function parsePts(json: string | null): Pt[] {
  try {
    const a = JSON.parse(json || '[]');
    return Array.isArray(a) ? a.filter(p => p && Number.isFinite(p.lat) && Number.isFinite(p.lng)) : [];
  } catch { return []; }
}

function haversineM(la1: number, lo1: number, la2: number, lo2: number): number {
  const R = 6371000, rad = Math.PI / 180;
  const a = Math.sin(((la2 - la1) * rad) / 2) ** 2 + Math.cos(la1 * rad) * Math.cos(la2 * rad) * Math.sin(((lo2 - lo1) * rad) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

const r = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

/** Every n-th point, always keeping the last one. */
function sample<T>(a: T[], max: number): T[] {
  if (a.length <= max) return a;
  const step = (a.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => a[Math.round(i * step)]);
}

/** The whole route as one line: [km, ele] profile and [lat, lng] polyline per track. */
function geometry(tracks: TrackRow[]) {
  const lines: [number, number][][] = [];
  const prof: [number, number][] = [];
  let km = 0;
  for (const t of tracks) {
    const pts = parsePts(t.points_json);
    if (!pts.length) continue;
    lines.push(sample(pts, LINE_POINTS).map(p => [r(p.lat, 5), r(p.lng, 5)] as [number, number]));
    for (let i = 0; i < pts.length; i++) {
      if (i > 0) km += haversineM(pts[i - 1].lat, pts[i - 1].lng, pts[i].lat, pts[i].lng) / 1000;
      if (pts[i].ele != null && Number.isFinite(pts[i].ele)) prof.push([km, pts[i].ele as number]);
    }
  }
  return { lines, profile: sample(prof, PROFILE_POINTS).map(([k, e]) => [r(k, 2), Math.round(e)] as [number, number]) };
}

function stats(tracks: TrackRow[]) {
  const sum = (k: keyof TrackRow) => tracks.reduce((s, t) => s + (Number(t[k]) || 0), 0);
  const maxEle = tracks.reduce((m, t) => (t.max_elevation != null && t.max_elevation > m ? t.max_elevation : m), -Infinity);
  return {
    distance_km: r(sum('total_distance')),
    gain_m: Math.round(sum('total_elevation_gain')),
    loss_m: Math.round(sum('total_elevation_loss')),
    max_ele_m: Number.isFinite(maxEle) ? Math.round(maxEle) : null,
  };
}

function dayCount(tripId: number): number {
  return (db.prepare('SELECT COUNT(*) AS n FROM days WHERE trip_id = ?').get(tripId) as { n: number }).n;
}

function summaryOf(t: TripRow) {
  const tracks = tracksOf(t.id);
  const g = geometry(tracks);
  return {
    id: t.id, slug: t.slug, title: t.title, description: t.description, start_date: t.start_date, end_date: t.end_date,
    cover_image: t.cover_image, cycling: t.trip_type === 'cycling', author: t.owner,
    days: dayCount(t.id), ...stats(tracks), profile: g.profile,
    lines: g.lines.map(l => sample(l, Math.max(24, Math.floor(LINE_POINTS / g.lines.length)))),
  };
}
export type SiteRoute = ReturnType<typeof summaryOf>;

// Leer y muestrear los trazados cuesta: un minuto de caché, que se vacía
// cuando cambia algo que se ve aquí (un viaje se hace público, un diario…).
const TTL = 60_000;
const cache = new Map<string, { at: number; v: unknown }>();
function cached<T>(key: string, fn: () => T): T {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.v as T;
  const v = fn();
  cache.set(key, { at: Date.now(), v });
  return v;
}
export function clearSiteCache(): void { cache.clear(); }

export function getSiteHome(allowRegistration: boolean) {
  const routes = cached('routes', () => tripRows('visible').map(summaryOf));
  const stories = getSitePostsFor(siteJournals());
  return { routes, stories, registration: allowRegistration, hero: resolveHero(routes, stories), texts: getSiteTexts(), menu: siteMenu() };
}

/** A public route by its number or by its address (site_slug). */
export function getSiteRoute(idOrSlug: string | number) {
  const id = publicTripId(idOrSlug);
  if (id == null) return null;
  const route = cached(`route:${id}`, () => buildRoute('visible', id));
  return route ? { ...route, texts: getSiteTexts(), menu: siteMenu() } : null;
}

/**
 * Admin preview: the page as visitors will see it, also for a draft or a
 * scheduled route, with where it stands. Never cached.
 */
export function getSiteRoutePreview(idOrSlug: string | number) {
  const s = String(idOrSlug);
  const id = /^\d+$/.test(s) ? Number(s)
    : (db.prepare('SELECT id FROM trips WHERE site_slug = ?').get(s.toLowerCase()) as { id: number } | undefined)?.id;
  if (id == null) return null;
  const route = buildRoute('any', id);
  if (!route) return null;
  const t = db.prepare('SELECT is_public, site_draft, site_publish_at FROM trips WHERE id = ?').get(id) as { is_public: number; site_draft: number; site_publish_at: number | null };
  return { ...route, texts: getSiteTexts(), menu: siteMenu(), preview: { state: stateOf(t), publish_at: t.site_publish_at } };
}

/** The trip behind a public number or address; null unless it is on the site now. */
export function publicTripId(idOrSlug: string | number): number | null {
  const s = String(idOrSlug);
  if (/^\d+$/.test(s)) return Number(s);
  const row = db.prepare(`SELECT t.id FROM trips t WHERE t.site_slug = ? AND ${visibleSql()}`).get(s.toLowerCase()) as { id: number } | undefined;
  return row?.id ?? null;
}

function buildRoute(scope: 'visible' | 'any', id: number) {
  const t = tripRows(scope, 'AND t.id = ?', id)[0];
  if (!t) return null;
  const tracks = tracksOf(t.id);
  const days = db.prepare('SELECT id, day_number, date, title, notes FROM days WHERE trip_id = ? ORDER BY day_number').all(t.id) as { id: number; day_number: number; date: string | null; title: string | null; notes: string | null }[];
  const places = db.prepare(`
    SELECT da.day_id, p.name, p.lat, p.lng, c.name AS category, c.color, c.icon
    FROM day_assignments da JOIN places p ON p.id = da.place_id
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.trip_id = ? AND p.lat IS NOT NULL AND p.lng IS NOT NULL
    ORDER BY da.day_id, da.order_index
  `).all(t.id) as { day_id: number; name: string; lat: number; lng: number; category: string | null; color: string | null; icon: string | null }[];
  const stages = days.map(d => {
    const own = tracks.filter(tr => tr.day_id === d.id);
    const g = geometry(own);
    return {
      day_number: d.day_number, date: d.date, title: d.title,
      ...stats(own), lines: g.lines, profile: g.profile,
      places: places.filter(p => p.day_id === d.id).map(({ day_id: _d, ...p }) => p),
    };
  });
  const loose = tracks.filter(tr => tr.day_id == null || !days.some(d => d.id === tr.day_id));
  return {
    ...summaryOf(t),
    stages,
    extra_lines: geometry(loose).lines,
    gpx: tracks.length > 0 || places.length > 0,
  };
}

/** On the site right now (a scheduled route is not, until its time comes). */
export function isPublicTrip(id: number): boolean {
  return !!db.prepare(`SELECT 1 FROM trips t WHERE t.id = ? AND ${visibleSql()}`).get(id);
}

export function siteJournals(): number[] {
  return (db.prepare('SELECT id FROM journeys WHERE site_journal = 1').all() as { id: number }[]).map(j => j.id);
}

export function getSiteStory(slug: string) {
  const story = getSitePost(siteJournals(), slug);
  return story ? { ...story, texts: getSiteTexts(), menu: siteMenu() } : null;
}

/**
 * A photo can be served publicly only if it belongs to a site journal, or a
 * published page shows it (just those photos: the rest of that journey stays private).
 */
export function sitePhotoOwner(photoId: number): number | null {
  const row = db.prepare(`
    SELECT tkp.owner_id, j.user_id
    FROM journey_photos gp
    JOIN journeys j ON j.id = gp.journey_id AND j.site_journal = 1
    JOIN trek_photos tkp ON tkp.id = gp.photo_id
    WHERE gp.photo_id = ? LIMIT 1
  `).get(photoId) as { owner_id: number | null; user_id: number } | undefined;
  if (row) return row.owner_id || row.user_id;
  if (!pagePhotoIds().has(photoId)) return null;
  const page = db.prepare(`
    SELECT tkp.owner_id, j.user_id
    FROM journey_photos gp
    JOIN journeys j ON j.id = gp.journey_id
    JOIN trek_photos tkp ON tkp.id = gp.photo_id
    WHERE gp.photo_id = ? AND gp.journey_id IN (
      SELECT bp.journey_id FROM site_pages sp JOIN blog_posts bp ON bp.id = sp.post_id WHERE bp.status = 'published'
    ) LIMIT 1
  `).get(photoId) as { owner_id: number | null; user_id: number } | undefined;
  return page ? (page.owner_id || page.user_id) : null;
}

// ── Páginas libres ──────────────────────────────────────────────────────────
//
// Un post del blog que un admin convierte en página del sitio (site_pages).
// Sale en /paginas/<slug> mientras el post esté publicado.

const PAGE_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The pages in the site's menu, in order: only published ones. */
export function siteMenu(): { slug: string; title: string }[] {
  return cached('menu', () => db.prepare(`
    SELECT sp.slug, bp.title FROM site_pages sp JOIN blog_posts bp ON bp.id = sp.post_id
    WHERE sp.in_menu = 1 AND bp.status = 'published'
    ORDER BY sp.sort_order, sp.created_at
  `).all() as { slug: string; title: string }[]);
}

/** Every photo a published page shows. */
function pagePhotoIds(): Set<number> {
  return cached('pagePhotos', () => {
    const ids = new Set<number>();
    const posts = db.prepare(`SELECT sp.post_id FROM site_pages sp JOIN blog_posts bp ON bp.id = sp.post_id WHERE bp.status = 'published'`).all() as { post_id: string }[];
    for (const p of posts) for (const id of getSitePagePost(p.post_id)?.photoIds ?? []) ids.add(id);
    return ids;
  });
}

export function getSitePage(slug: string) {
  const row = db.prepare('SELECT post_id FROM site_pages WHERE slug = ?').get(slug.toLowerCase()) as { post_id: string } | undefined;
  if (!row) return null;
  const page = cached(`page:${row.post_id}`, () => getSitePagePost(row.post_id));
  return page ? { post: page.post, slug: slug.toLowerCase(), texts: getSiteTexts(), menu: siteMenu() } : null;
}

type PageError = { error: string; field?: string; status: number };

function checkPageSlug(raw: unknown, postId: string): { slug: string } | PageError {
  const slug = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (slug.length < 3 || slug.length > 80 || !PAGE_SLUG_RE.test(slug) || /^\d+$/.test(slug)) {
    return { error: 'The address must be 3 to 80 lowercase letters, numbers and hyphens', field: 'slug', status: 400 };
  }
  if (db.prepare('SELECT 1 FROM site_pages WHERE slug = ? AND post_id != ?').get(slug, postId)) {
    return { error: 'Another page already uses this address', field: 'slug', status: 409 };
  }
  return { slug };
}

/** Makes a post a page, or changes its address or whether it is in the menu. */
export function setSitePage(postId: string, input: { slug?: unknown; in_menu?: unknown }): { ok: true; slug: string; in_menu: boolean } | PageError {
  if (!db.prepare('SELECT 1 FROM blog_posts WHERE id = ?').get(postId)) return { error: 'Not found', status: 404 };
  const current = db.prepare('SELECT slug, in_menu FROM site_pages WHERE post_id = ?').get(postId) as { slug: string; in_menu: number } | undefined;
  let slug = current?.slug;
  if (input.slug !== undefined || !current) {
    const r = checkPageSlug(input.slug, postId);
    if ('error' in r) return r;
    slug = r.slug;
  }
  const inMenu = input.in_menu !== undefined ? input.in_menu === true : current ? current.in_menu === 1 : true;
  if (current) {
    db.prepare('UPDATE site_pages SET slug = ?, in_menu = ? WHERE post_id = ?').run(slug, inMenu ? 1 : 0, postId);
  } else {
    const last = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM site_pages').get() as { m: number }).m;
    db.prepare('INSERT INTO site_pages (post_id, slug, in_menu, sort_order, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(postId, slug, inMenu ? 1 : 0, last + 1, Date.now());
  }
  return { ok: true, slug: slug!, in_menu: inMenu };
}

/** The post goes back to being an ordinary post (a story, if its journey feeds «Relatos»). */
export function removeSitePage(postId: string): boolean {
  return db.prepare('DELETE FROM site_pages WHERE post_id = ?').run(postId).changes > 0;
}

export function setSitePageOrder(ids: unknown): boolean {
  if (!Array.isArray(ids) || !ids.every(i => typeof i === 'string' && i.length > 0 && i.length < 100)) return false;
  const set = db.prepare('UPDATE site_pages SET sort_order = ? WHERE post_id = ?');
  db.transaction(() => (ids as string[]).forEach((id, i) => set.run(i + 1, id)))();
  return true;
}

/** Only an admin marks a journey as the source of the public stories. */
export function setSiteJournal(journeyId: number, on: boolean): boolean {
  return db.prepare('UPDATE journeys SET site_journal = ? WHERE id = ?').run(on ? 1 : 0, journeyId).changes > 0;
}

// ── Panel «Sitio público» (admin) ───────────────────────────────────────────
//
// Portada fijada y textos editables en app_settings; el orden de las rutas en
// trips.site_order. Todo lo que no se toca se queda como antes: portada
// automática y los textos de las traducciones.

/** Texts of the public site an admin can rewrite (keys of `site.*` in the translations). */
export const SITE_TEXT_KEYS = ['emptyHero', 'routesSub', 'storiesSub', 'joinTitle', 'joinText', 'footerNote'] as const;
export const SITE_TEXT_LANGS = ['es', 'en'] as const;
const TEXT_MAX = 400;
export type SiteTexts = Partial<Record<string, Partial<Record<string, string>>>>;

function readSetting(key: string): string | null {
  return (db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key) as { value: string } | undefined)?.value ?? null;
}
function writeSetting(key: string, value: string | null): void {
  if (value == null) db.prepare('DELETE FROM app_settings WHERE key = ?').run(key);
  else db.prepare('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)').run(key, value);
}

/** Only known languages and keys, trimmed non-empty strings: whatever is stored, nothing else leaks out. */
function cleanTexts(input: unknown): SiteTexts {
  const out: SiteTexts = {};
  if (!input || typeof input !== 'object') return out;
  for (const lang of SITE_TEXT_LANGS) {
    const src = (input as Record<string, unknown>)[lang];
    if (!src || typeof src !== 'object') continue;
    for (const key of SITE_TEXT_KEYS) {
      const v = (src as Record<string, unknown>)[key];
      if (typeof v !== 'string') continue;
      const s = v.trim().slice(0, TEXT_MAX);
      if (s) (out[lang] ??= {})[key] = s;
    }
  }
  return out;
}

export function getSiteTexts(): SiteTexts {
  const raw = readSetting('site_texts');
  if (!raw) return {};
  try { return cleanTexts(JSON.parse(raw)); } catch { return {}; }
}

export function setSiteTexts(input: unknown): SiteTexts {
  const texts = cleanTexts(input);
  writeSetting('site_texts', Object.keys(texts).length ? JSON.stringify(texts) : null);
  return texts;
}

/** The pinned cover: "route:<tripId>" or "story:<postId>", or null for the automatic one. */
export function getSiteHeroSetting(): string | null {
  return readSetting('site_hero');
}

type HeroRef = { kind: 'route'; id: number } | { kind: 'story'; id: string };

function parseHero(v: string | null): HeroRef | null {
  if (!v) return null;
  const m = /^(route|story):(.+)$/.exec(v);
  if (!m) return null;
  if (m[1] === 'route') { const id = Number(m[2]); return Number.isInteger(id) && id > 0 ? { kind: 'route', id } : null; }
  return { kind: 'story', id: m[2] };
}

/** The pinned cover, only while it is still on the site; otherwise the page picks one itself. */
function resolveHero(routes: { id: number }[], stories: { id: string }[]): HeroRef | null {
  const h = parseHero(getSiteHeroSetting());
  if (!h) return null;
  if (h.kind === 'route') return routes.some(r => r.id === h.id) ? h : null;
  return stories.some(s => s.id === h.id) ? h : null;
}

export function setSiteHero(value: unknown): { ok: true; hero: string | null } | { error: string } {
  if (value == null || value === '') { writeSetting('site_hero', null); return { ok: true, hero: null }; }
  const h = typeof value === 'string' ? parseHero(value) : null;
  if (!h) return { error: 'Invalid hero' };
  if (h.kind === 'route' && !isPublicTrip(h.id)) return { error: 'Route is not public' };
  if (h.kind === 'story' && !getSitePostsFor(siteJournals()).some(s => s.id === h.id)) return { error: 'Story is not on the site' };
  const v = `${h.kind}:${h.id}`;
  writeSetting('site_hero', v);
  return { ok: true, hero: v };
}

/** Puts the public routes in this order; any left out keep no order and go on top, newest first. */
export function setSiteRouteOrder(ids: unknown): boolean {
  if (!Array.isArray(ids) || !ids.every(i => Number.isInteger(i) && i > 0)) return false;
  db.transaction(() => {
    db.prepare('UPDATE trips SET site_order = NULL WHERE site_order IS NOT NULL').run();
    const set = db.prepare('UPDATE trips SET site_order = ? WHERE id = ? AND is_public = 1');
    (ids as number[]).forEach((id, i) => set.run(i + 1, id));
  })();
  return true;
}

/** Same switch as in the trip form (routes/trips.ts), for an admin: published now, or off the site. */
export function setSiteRoutePublic(tripId: number, on: boolean): boolean {
  const r = setSiteRouteState(tripId, on ? 'published' : 'none');
  return !('error' in r);
}

/** How far ahead a route can be scheduled. */
const SCHEDULE_MAX_MS = 2 * 365 * 24 * 3600 * 1000;

/**
 * Moves a trip between the site's states:
 * - none: off the site (and not a draft);
 * - draft: prepared, seen only in the admin preview;
 * - scheduled: public from `at` (ms) on, by itself;
 * - published: on the site now. Keeps its first publication date, unless it
 *   was waiting for a scheduled time: then it is published now.
 * A route leaving the published list loses its place in the order.
 */
export function setSiteRouteState(tripId: number, state: unknown, at?: unknown): { ok: true; state: SiteState } | { error: string; status: number } {
  if (!db.prepare('SELECT 1 FROM trips WHERE id = ?').get(tripId)) return { error: 'Not found', status: 404 };
  const now = Date.now();
  switch (state) {
    case 'none':
    case 'draft':
      db.prepare('UPDATE trips SET is_public = 0, site_draft = ?, site_publish_at = NULL, site_order = NULL WHERE id = ?')
        .run(state === 'draft' ? 1 : 0, tripId);
      break;
    case 'published':
      db.prepare(`UPDATE trips SET is_public = 1, site_draft = 0,
          published_at = CASE WHEN site_publish_at IS NOT NULL AND site_publish_at > ? THEN ? ELSE COALESCE(published_at, ?) END,
          site_publish_at = NULL
        WHERE id = ?`).run(now, now, now, tripId);
      break;
    case 'scheduled': {
      const when = typeof at === 'number' ? at : typeof at === 'string' ? Date.parse(at) : NaN;
      if (!Number.isFinite(when) || when <= now) return { error: 'The publication time must be in the future', status: 400 };
      if (when > now + SCHEDULE_MAX_MS) return { error: 'The publication time is too far ahead', status: 400 };
      db.prepare('UPDATE trips SET is_public = 1, site_draft = 0, site_publish_at = ?, published_at = ?, site_order = NULL WHERE id = ?')
        .run(Math.floor(when), Math.floor(when), tripId);
      break;
    }
    default:
      return { error: 'Unknown state', status: 400 };
  }
  return { ok: true, state: state as SiteState };
}

// ── La versión pública de una ruta ──────────────────────────────────────────

const TITLE_MAX = 120;
const DESCRIPTION_MAX = 4000;
const COVER_MAX = 1000;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type InfoField = 'title' | 'description' | 'cover' | 'slug';
type InfoResult =
  | { saved: { site_title: string | null; site_description: string | null; site_cover: string | null; site_slug: string | null } }
  | { error: string; field?: InfoField; status: number };

/** A cover the site can show: an https address or one of our own uploads. */
function validCover(s: string): boolean {
  if (s.startsWith('/uploads/')) return !s.includes('..') && /^\/uploads\/[\w./%-]+$/.test(s);
  try { return new URL(s).protocol === 'https:'; } catch { return false; }
}

/**
 * Saves what the site shows for this trip instead of its own title, text and
 * cover, and its readable address. An empty field means "use the trip's own"
 * (for the address: only the number). Only the fields sent are changed.
 */
export function setSiteRouteInfo(tripId: number, input: Record<string, unknown>): InfoResult {
  const trip = db.prepare('SELECT id, site_title, site_description, site_cover, site_slug FROM trips WHERE id = ?').get(tripId) as
    { id: number; site_title: string | null; site_description: string | null; site_cover: string | null; site_slug: string | null } | undefined;
  if (!trip) return { error: 'Not found', status: 404 };
  const text = (k: InfoField, max: number): string | null | undefined => {
    if (!(k in input)) return undefined;
    const v = input[k];
    if (v == null) return null;
    if (typeof v !== 'string') return undefined;
    const s = v.trim();
    return s ? s.slice(0, max) : null;
  };

  const next = { ...trip };
  const title = text('title', TITLE_MAX);
  if (title !== undefined) next.site_title = title;
  const description = text('description', DESCRIPTION_MAX);
  if (description !== undefined) next.site_description = description;
  const cover = text('cover', COVER_MAX);
  if (cover !== undefined) {
    if (cover && !validCover(cover)) return { error: 'The cover must be an https:// address or an uploaded image', field: 'cover', status: 400 };
    next.site_cover = cover;
  }
  const slug = text('slug', 80);
  if (slug !== undefined) {
    const s = slug ? slug.toLowerCase() : null;
    if (s && (!SLUG_RE.test(s) || /^\d+$/.test(s) || s.length < 3)) {
      return { error: 'The address takes lowercase letters, numbers and hyphens (at least 3, not only numbers)', field: 'slug', status: 400 };
    }
    if (s && db.prepare('SELECT 1 FROM trips WHERE site_slug = ? AND id != ?').get(s, tripId)) {
      return { error: 'Another route already uses this address', field: 'slug', status: 409 };
    }
    next.site_slug = s;
  }

  db.prepare('UPDATE trips SET site_title = ?, site_description = ?, site_cover = ?, site_slug = ? WHERE id = ?')
    .run(next.site_title, next.site_description, next.site_cover, next.site_slug, tripId);
  const { id: _id, ...saved } = next;
  return { saved };
}

/** Everything the admin panel shows: what is public, what could be, the cover and the texts. */
export function getSiteAdmin() {
  const now = Date.now();
  const all = tripRows('any').map(t => ({
    id: t.id, title: t.title, owner: t.owner, cycling: t.trip_type === 'cycling',
    start_date: t.start_date, published_at: t.published_at,
    ordered: t.site_order != null,
    slug: t.slug,
    site_title: t.site_title, site_description: t.site_description, site_cover: t.site_cover,
    trip_title: t.trip_title, trip_description: t.trip_description, trip_cover: t.trip_cover,
    state: stateOf(t, now), publish_at: t.site_publish_at,
  }));
  // On the site now, in their order; then what is coming, soonest first; then drafts.
  const routes = all.filter(r => r.state === 'published');
  const scheduled = all.filter(r => r.state === 'scheduled').sort((a, b) => (a.publish_at ?? 0) - (b.publish_at ?? 0));
  const drafts = all.filter(r => r.state === 'draft');
  const candidates = db.prepare(`
    SELECT t.id, t.title, u.username AS owner FROM trips t JOIN users u ON u.id = t.user_id
    WHERE t.is_public = 0 AND t.site_draft = 0 AND COALESCE(t.is_archived, 0) = 0
    ORDER BY t.id DESC LIMIT 500
  `).all() as { id: number; title: string; owner: string }[];
  const journals = db.prepare(`
    SELECT j.id, j.title, u.username AS owner, j.site_journal,
      (SELECT COUNT(*) FROM blog_posts p WHERE p.journey_id = j.id AND p.status = 'published') AS published_posts
    FROM journeys j JOIN users u ON u.id = j.user_id
    ORDER BY j.site_journal DESC, j.id DESC
  `).all() as { id: number; title: string; owner: string; site_journal: number; published_posts: number }[];
  const stories = getSitePostsFor(siteJournals()).map(s => ({
    id: s.id, slug: s.slug, title: s.title, post_date: s.post_date, cover_photo_id: s.cover_photo_id, journey_id: s.journey_id,
  }));
  const pages = db.prepare(`
    SELECT sp.post_id, sp.slug, sp.in_menu, bp.title, bp.status, bp.journey_id, j.title AS journey_title
    FROM site_pages sp JOIN blog_posts bp ON bp.id = sp.post_id JOIN journeys j ON j.id = bp.journey_id
    ORDER BY sp.sort_order, sp.created_at
  `).all() as { post_id: string; slug: string; in_menu: number; title: string; status: string; journey_id: number; journey_title: string }[];
  const pageCandidates = db.prepare(`
    SELECT bp.id AS post_id, bp.title, bp.status, bp.journey_id, j.title AS journey_title
    FROM blog_posts bp JOIN journeys j ON j.id = bp.journey_id
    WHERE bp.id NOT IN (SELECT post_id FROM site_pages)
    ORDER BY bp.updated_at DESC LIMIT 300
  `).all() as { post_id: string; title: string; status: string; journey_id: number; journey_title: string }[];
  return {
    routes,
    scheduled,
    drafts,
    pages: pages.map(p => ({ ...p, in_menu: p.in_menu === 1 })),
    page_candidates: pageCandidates,
    candidates,
    journals: journals.map(j => ({ ...j, site_journal: j.site_journal === 1 })),
    stories,
    hero: getSiteHeroSetting(),
    hero_active: resolveHero(routes, stories) != null,
    texts: getSiteTexts(),
    text_keys: SITE_TEXT_KEYS,
    text_langs: SITE_TEXT_LANGS,
  };
}
