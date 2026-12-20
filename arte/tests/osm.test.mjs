// Consulta a OpenStreetMap troceada en zonas (rutas largas).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tileBbox, TILE_DEG, fetchOSM, buildTileQuery, buildCoastQuery } from '../app/js/osm.js';

const long = { minLat: 41.08, maxLat: 42.94, minLon: -8.97, maxLon: -8.47 };   // Porto → Santiago

test('una ruta larga se trocea en zonas pequeñas que cubren todo el recuadro', () => {
  const tiles = tileBbox(long);
  assert.ok(tiles.length > 1);
  for (const t of tiles) {
    assert.ok(t.maxLat - t.minLat <= TILE_DEG + 1e-9);
    assert.ok(t.maxLon - t.minLon <= TILE_DEG + 1e-9);
  }
  const area = tiles.reduce((s, t) => s + (t.maxLat - t.minLat) * (t.maxLon - t.minLon), 0);
  assert.ok(Math.abs(area - (long.maxLat - long.minLat) * (long.maxLon - long.minLon)) < 1e-9);
  assert.equal(Math.min(...tiles.map((t) => t.minLat)), long.minLat);
  assert.equal(Math.max(...tiles.map((t) => t.maxLon)), long.maxLon);
});

test('una ruta corta sigue siendo una sola zona', () => {
  assert.equal(tileBbox({ minLat: 41.0, maxLat: 41.1, minLon: -4.8, maxLon: -4.6 }).length, 1);
});

test('en una ruta en diagonal se descartan las zonas lejos del trazado', () => {
  const b = { minLat: 40, maxLat: 41, minLon: -5, maxLon: -4 };
  const pts = Array.from({ length: 101 }, (_, i) => ({ lat: 40 + i / 100, lon: -5 + i / 100 }));
  const all = tileBbox(b), kept = tileBbox(b, pts);
  assert.equal(all.length, 16);
  assert.ok(kept.length < all.length);
  for (const p of pts) assert.ok(kept.some((t) => p.lat >= t.minLat && p.lat <= t.maxLat && p.lon >= t.minLon && p.lon <= t.maxLon));
});

test('la costa va aparte y con margen; el detalle, solo en la zona', () => {
  const t = tileBbox(long)[0];
  assert.match(buildCoastQuery(long), /coastline/);
  assert.doesNotMatch(buildTileQuery(t), /coastline/);
  assert.match(buildTileQuery(t), /landuse"="residential/);
});

test('fetchOSM une las zonas sin repetir elementos y reintenta si el servidor está ocupado', async () => {
  const b = { minLat: 41.0, maxLat: 41.4, minLon: -8.8, maxLon: -8.6 };     // 2 zonas + costa
  const way = { type: 'way', id: 7, tags: { landuse: 'residential' }, geometry: [{ lat: 41.2, lon: -8.7 }, { lat: 41.21, lon: -8.7 }, { lat: 41.21, lon: -8.71 }] };
  const town = (id) => ({ type: 'node', id, lat: 41.1 + id / 100, lon: -8.7, tags: { place: 'village', name: 'Pueblo ' + id } });
  let calls = 0, busy = 1;
  const orig = globalThis.fetch;
  const origTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (fn) => origTimeout(fn, 0);
  globalThis.fetch = async (url, o) => {
    calls++;
    const q = decodeURIComponent(o.body.slice(5));
    if (!q.includes('coastline') && busy-- > 0) return new Response('', { status: 429 });
    const elements = q.includes('coastline') ? [] : [way, town(calls)];
    return new Response(JSON.stringify({ elements, osm3s: { timestamp_osm_base: '2026-12-01T00:00:00Z' } }), { status: 200 });
  };
  try {
    const d = await fetchOSM(b);
    assert.equal(d.zones, 2);
    assert.equal(d.urban.length, 1);          // la misma vía en dos zonas cuenta una vez
    assert.equal(d.places.length, 2);
    assert.ok(calls >= 4);
  } finally {
    globalThis.fetch = orig;
    globalThis.setTimeout = origTimeout;
  }
});
