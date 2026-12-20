// Densidad de poblaciones: selección recomendada con límite y omisión de lo que no cabe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseGPX } from '../app/js/gpx.js';
import { renderMap } from '../app/js/render.js';
import { validate } from '../app/js/integrity.js';
import { classify } from '../app/js/osm.js';
import { buildTowns, recommendSelection, RECOMMEND_MAX } from '../app/js/heritage.js';
import { profileOf } from '../app/js/geo.js';

const raw = fs.readFileSync(new URL('../app/samples/Arevalo_circular.gpx', import.meta.url), 'utf8');
const catalog = JSON.parse(fs.readFileSync(new URL('../app/data/catalogo-patrimonio.json', import.meta.url), 'utf8')).entradas;
const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/overpass-arevalo.json', import.meta.url), 'utf8'));

// Ruta recta de 200 km hacia el norte con una aldea cada 500 m junto al camino.
function denseTowns() {
  const towns = [];
  for (let i = 0; i <= 400; i++) {
    const along = i * 500;
    towns.push({ id: 'n' + i, name: 'Aldea ' + i, place: i % 100 === 50 ? 'city' : 'village', lat: 41 + along / 111320, lon: -8.7,
      dist: 300, along, crossed: true, heritage: [], catalog: null });
  }
  return towns;
}

test('en una ruta poco densa se recomiendan todas las cercanas, como antes', () => {
  const m = parseGPX(raw);
  const towns = buildTowns(classify(fixture.elements), profileOf(m.lines.flatMap((l) => l.segments)), catalog);
  const sel = towns.filter((t) => t.selected).map((t) => t.name);
  assert.equal(sel.length, 8);
  for (const n of ['Arévalo', 'Coca', 'Almenara de Adaja', 'Puras']) assert.ok(sel.includes(n), n);
});

test('en una ruta larga y densa se aclaran sin pasar del límite, repartidas y con las ciudades', () => {
  const towns = denseTowns();
  const n = recommendSelection(towns, 200000);
  const sel = towns.filter((t) => t.selected);
  assert.equal(n, sel.length);
  assert.ok(sel.length <= RECOMMEND_MAX, `${sel.length} seleccionadas`);
  assert.ok(sel.length >= RECOMMEND_MAX / 2, `${sel.length} seleccionadas`);
  for (const t of towns.filter((x) => x.place === 'city')) assert.ok(t.selected, t.name);
  // repartidas por toda la ruta: ningún hueco de más de 20 km sin población
  const along = sel.map((t) => t.along).sort((a, b) => a - b);
  for (let i = 1; i < along.length; i++) assert.ok(along[i] - along[i - 1] <= 20000);
});

test('los finales de etapa se mantienen aunque estén pegados a otra', () => {
  const towns = denseTowns();
  towns[201].stageEnd = true;
  recommendSelection(towns, 200000);
  assert.ok(towns[201].selected);
});

test('lo que no cabe se omite y se avisa; desactivado, se dibuja todo', async () => {
  const m = parseGPX(raw);
  const osm = classify(fixture.elements);
  const towns = buildTowns(osm, profileOf(m.lines.flatMap((l) => l.segments)), catalog);
  // el mismo pueblo repetido diez veces en el mismo sitio: no caben todos
  const crowd = [...towns, ...Array.from({ length: 10 }, (_, i) => ({ ...towns[0], id: 'copia' + i, label: 'Copia ' + i, selected: true, stageEnd: false }))];
  const r = renderMap(m, { osm, towns: crowd, opts: { format: 'a3v' } });
  assert.ok(r.hidden.length >= 1, `${r.hidden.length} omitidas`);
  assert.ok(r.hidden.every((h) => h.id.startsWith('copia')));
  const mapLabels = r.svg.match(/<g id="capa-rotulos">.*?<\/g>/s)[0];
  for (const h of r.hidden) assert.doesNotMatch(mapLabels, new RegExp(`>${h.name}<`));
  assert.ok((await validate(m, raw, r.svg, r.projection)).ok);
  const all = renderMap(m, { osm, towns: crowd, opts: { format: 'a3v', declutter: false } });
  assert.equal(all.hidden.length, 0);
  const plain = renderMap(m, { osm, towns, opts: { format: 'a3v' } });
  assert.equal(plain.hidden.length, 0);     // el ejemplo de siempre cabe entero
});
