import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ilustrar-'));
fs.mkdirSync(path.join(tmp, 'app/data'), { recursive: true });
fs.copyFileSync(new URL('../app/data/catalogo-patrimonio.json', import.meta.url), path.join(tmp, 'app/data/catalogo-patrimonio.json'));
process.env.ILUSTRAR_ROOT = tmp;
const { parseRequest, processIssue, makeResearcher, buildPrompt, km } = await import('../tools/ilustrar.mjs');
const { requestUrl } = await import('../app/js/request.js');

const PNG = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex');
const town = { name: 'Rabé de las Calzadas', place: 'village', along: 12000, lat: 42.34, lon: -3.83, choice: 'n77', catalog: null,
  heritage: [{ id: 'n77', name: 'Iglesia de Santa Marina', kind: 'iglesia', lat: 42.3405, lon: -3.8301, tags: {} }] };

function mockFetch(calls, { coordOff = 0, withPhoto = true } = {}) {
  return async (url, opts = {}) => {
    calls.push(url);
    const json = (o) => ({ ok: true, status: 200, json: async () => o, headers: new Map([['content-type', 'image/jpeg']]), arrayBuffer: async () => new ArrayBuffer(8) });
    if (url.includes('list=search')) return json({ query: { search: [{ title: 'Iglesia de Santa Marina (Rabé de las Calzadas)' }] } });
    if (url.includes('prop=pageprops')) return json({ query: { pages: { 1: { title: 'Iglesia de Santa Marina', pageprops: { wikibase_item: 'Q123' }, extract: 'Iglesia gótica del siglo XIII. Tiene una portada notable.' } } } });
    if (url.includes('Special:EntityData/Q123')) return json({ entities: { Q123: { labels: { es: { value: 'Iglesia de Santa Marina' } }, claims: {
      P625: [{ mainsnak: { datavalue: { value: { latitude: 42.3404 + coordOff, longitude: -3.8302 } } } }],
      ...(withPhoto ? { P18: [{ mainsnak: { datavalue: { value: 'Rabe iglesia.jpg' } } }] } : {}) }, sitelinks: {} } } });
    if (url.includes('commons.wikimedia.org/w/api.php')) return json({ query: { pages: { 9: { imageinfo: [{ thumburl: 'https://upload.wikimedia.org/x.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Rabe_iglesia.jpg', extmetadata: { Artist: { value: '<a>Fulano</a>' }, LicenseShortName: { value: 'CC BY-SA 4.0' } } }] } } } });
    if (url.startsWith('https://upload.wikimedia.org/')) return json({});
    if (url.includes('generativelanguage.googleapis.com')) {
      const body = JSON.parse(opts.body);
      assert.ok(body.contents[0].parts.some((p) => p.inline_data), 'manda la foto de referencia');
      assert.match(body.contents[0].parts[0].text, /Iglesia de Santa Marina/);
      return json({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: PNG.toString('base64') } }] } }] });
    }
    throw new Error('URL inesperada ' + url);
  };
}

test('ilustrador: de la petición de la app a PNG + catálogo con atribución', async () => {
  const body = new URL(requestUrl(town, 'Camino de prueba')).searchParams.get('body');
  const reqs = parseRequest(body);
  assert.equal(reqs.length, 1);
  assert.equal(reqs[0].poblacion, 'Rabé de las Calzadas');
  const calls = [];
  const f = mockFetch(calls);
  const res = await processIssue({ body }, { apiKey: 'k', model: 'm', researcher: makeResearcher(f), fetchFn: f, log: () => {} });
  assert.ok(res.ok, JSON.stringify(res));
  const d = res.done[0];
  assert.ok(fs.existsSync(path.join(tmp, 'app/data', d.file)));
  const cat = JSON.parse(fs.readFileSync(path.join(tmp, 'app/data/catalogo-patrimonio.json'), 'utf8'));
  const e = cat.entradas.find((x) => x.id === d.entry);
  assert.equal(e.poblacion, 'Rabé de las Calzadas');
  assert.equal(e.imagen, d.file);
  assert.equal(e.ilustracion, 'iglesia');            // dibujo de reserva si la imagen falta
  assert.equal(e.ilustracion_ia.referencia.autor, 'Fulano');
  assert.equal(e.ilustracion_ia.referencia.licencia, 'CC BY-SA 4.0');
});

test('ilustrador: no inventa (monumento lejos de la petición o sin foto)', async () => {
  const body = new URL(requestUrl(town, 'Camino de prueba')).searchParams.get('body');
  const far = await processIssue({ body }, { apiKey: 'k', researcher: makeResearcher(mockFetch([], { coordOff: 0.2 })), fetchFn: mockFetch([]), log: () => {} });
  assert.equal(far.ok, false);
  assert.match(far.skipped[0], /no lo he podido identificar/);
  const nophoto = await processIssue({ body }, { apiKey: 'k', researcher: makeResearcher(mockFetch([], { withPhoto: false })), fetchFn: mockFetch([]), log: () => {} });
  assert.equal(nophoto.ok, false);
  assert.match(nophoto.skipped[0], /sin foto/);
  const nokey = await processIssue({ body }, { apiKey: '', researcher: makeResearcher(mockFetch([])), log: () => {} });
  assert.match(nokey.reason, /GEMINI_API_KEY/);
});

test('ilustrador: prompt fiel y distancias', () => {
  const p = buildPrompt({ poblacion: 'Coca', notas: 'garitas colgadas' }, { label: 'Castillo de Coca', extract: 'Castillo mudéjar.' });
  assert.match(p, /faithful to the reference photograph/);
  assert.match(p, /white background/);
  assert.match(p, /garitas colgadas/);
  assert.ok(Math.abs(km({ lat: 41, lon: -4 }, { lat: 41.1, lon: -4 }) - 11.1) < 0.2);
});

test('ilustrador: si Gemini no tiene cupo (429) usa Cloudflare gratis con la foto de referencia', async () => {
  const { generateAny } = await import('../tools/ilustrar.mjs');
  const seen = {};
  const f = async (url, o = {}) => {
    if (url.includes('generativelanguage')) return { ok: false, status: 429, json: async () => ({ error: { message: 'You exceeded your current quota\nmore' } }) };
    if (url.includes('api.cloudflare.com')) {
      seen.url = url; seen.auth = o.headers.Authorization; seen.form = o.body;
      return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ success: true, result: { image: PNG.toString('base64') } }) };
    }
    throw new Error(url);
  };
  const ref = { data: Buffer.from('jpg').toString('base64'), mime: 'image/jpeg' };
  const r = await generateAny('Castle', ref, { apiKey: 'g', cfAccount: 'acc1', cfToken: 'cft', fetchFn: f });
  assert.equal(r.provider, 'cloudflare');
  assert.equal(r.model, '@cf/black-forest-labs/flux-2-klein-4b');
  assert.ok(r.png.equals(PNG));
  assert.match(seen.url, /accounts\/acc1\/ai\/run\/@cf\/black-forest-labs\/flux-2-klein-4b$/);
  assert.equal(seen.auth, 'Bearer cft');
  assert.ok(seen.form.get('input_image_0'), 'manda la referencia');
  assert.match(seen.form.get('prompt'), /reference/);
  // sin ninguno configurado: motivo claro
  await assert.rejects(generateAny('x', ref, { fetchFn: f }), /Sin generador/);
  // los dos fallan: se informan ambos motivos
  const bad = async (url) => (url.includes('cloudflare') ? { ok: false, status: 429, headers: { get: () => 'application/json' }, json: async () => ({ success: false, errors: [{ message: 'daily limit' }] }) } : f(url));
  await assert.rejects(generateAny('x', ref, { apiKey: 'g', cfAccount: 'a', cfToken: 't', fetchFn: bad }), /quota.*daily limit/s);
});

test('ilustrador: «Castillo de Arévalo» no se confunde con el pueblo de Arévalo', async () => {
  const req = { poblacion: 'Arévalo', lugar: 'town', monumento: 'Castillo de Arévalo', tipo: 'castillo', osm: 'w1419238322', lat: 41.06973, lon: -4.72073 };
  const ent = (label, p31, lat, lon, img) => ({ labels: { es: { value: label } }, sitelinks: {}, claims: {
    P31: [{ mainsnak: { datavalue: { value: { id: p31 } } } }],
    P625: [{ mainsnak: { datavalue: { value: { latitude: lat, longitude: lon } } } }],
    P18: [{ mainsnak: { datavalue: { value: img } } }] } });
  const ENT = { Q476793: ent('Arévalo', 'Q2074737', 41.0626, -4.7206, 'Arevalo 01 by-dpc.jpg'), Q5751223: ent('Castillo de Arévalo', 'Q23413', 41.0697, -4.7207, 'Castillo de Arevalo.jpg') };
  const mk = (osmTags) => async (url) => {
    const json = (o) => ({ ok: true, status: 200, json: async () => o });
    if (url.includes('api.openstreetmap.org')) return json({ elements: [{ tags: osmTags }] });
    if (url.includes('list=search')) return json({ query: { search: [{ title: 'Arévalo' }, { title: 'Castillo de Arévalo' }] } });
    if (url.includes('prop=pageprops')) {
      const t = decodeURIComponent(url.split('titles=')[1]);
      return json({ query: { pages: { 1: { title: t, pageprops: { wikibase_item: t === 'Arévalo' ? 'Q476793' : 'Q5751223' }, extract: '' } } } });
    }
    const q = /EntityData\/(Q\d+)/.exec(url);
    if (q) return json({ entities: { [q[1]]: ENT[q[1]] } });
    if (url.includes('prop=extracts')) return json({ query: { pages: { 1: { extract: '' } } } });
    throw new Error('URL inesperada ' + url);
  };
  // sin wikidata en OSM: la búsqueda devuelve antes el pueblo, que se descarta
  const a = await makeResearcher(mk({})).identify(req);
  assert.equal(a.qid, 'Q5751223');
  assert.equal(a.label, 'Castillo de Arévalo');
  assert.equal(a.image, 'Castillo de Arevalo.jpg');
  // con wikidata en OSM: se usa directamente
  const b = await makeResearcher(mk({ wikidata: 'Q5751223' })).identify(req);
  assert.equal(b.qid, 'Q5751223');
  assert.equal(b.via, 'osm');
  // aunque OSM apuntara (mal) a un pueblo, un municipio nunca se acepta como monumento
  const c = await makeResearcher(mk({ wikidata: 'Q476793' })).identify(req);
  assert.equal(c.qid, 'Q5751223');
});
