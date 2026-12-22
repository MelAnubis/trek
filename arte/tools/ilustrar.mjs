#!/usr/bin/env node
// Arte (Trek) — ilustrador automático.
//
// Atiende las peticiones de dibujo (issues con la etiqueta «dibujo») sin intervención:
//   1. Identifica el monumento en Wikipedia/Wikidata y comprueba que está donde dice la
//      petición (≤ 5 km). Si no se puede confirmar, no se inventa nada.
//   2. Toma su foto de Wikimedia Commons como referencia (con autor y licencia).
//   3. Pide a un modelo de imagen (Gemini) una viñeta de tinta y acuarela fiel a la foto.
//   4. Guarda el PNG en app/data/monumentos/, crea o actualiza la entrada del catálogo con
//      la atribución, y deja el issue comentado y cerrado.
// Si falta la clave o algo falla, comenta el motivo y deja el issue abierto: la tarea
// nocturna lo dibujará en vectorial.
//
// En Trek (flujo .github/workflows/arte-ilustrar.yml) los dibujos se guardan en arte/app/data
// de este repositorio, pero las peticiones siguen siendo issues del repositorio privado
// (ARTE_PETICION_REPO): Trek es público y las peticiones llevan rutas y lugares.
//
// Uso (GitHub Actions, desde arte/): ARTE_ISSUES_TOKEN (issues del repositorio de peticiones),
//   GEMINI_API_KEY o CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN, [ARTE_PETICION_REPO], [ISSUE_NUMBER]
//   node tools/ilustrar.mjs            → todas las peticiones abiertas
//   node tools/ilustrar.mjs --dry-run  → solo investiga y genera, sin tocar GitHub
//   node tools/ilustrar.mjs --publish  → comenta, etiqueta y cierra (después del push)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.env.ILUSTRAR_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG = path.join(ROOT, 'app/data/catalogo-patrimonio.json');
const OUT_DIR = path.join(ROOT, 'app/data/monumentos');
const UA = 'ESTODOBAJADA-arte/1.0 (https://github.com/MelAnubis/trek; ilustraciones de mapas)';
const REQUESTS_REPO = 'MelAnubis/deprecated_estodobajada-arte';
// Dónde quedan las imágenes (para enlazarlas en el comentario): este repositorio, carpeta arte/app/data.
const DATA_REPO = 'MelAnubis/trek';
const DATA_PATH = 'arte/app/data';
export const DEFAULT_MODEL = 'gemini-2.5-flash-image';
export const DEFAULT_CF_MODEL = '@cf/black-forest-labs/flux-2-klein-4b';
const LABEL_DONE = 'ilustrado-ia';

// ——————————————————————————————————————————— utilidades ——
export const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
export const slug = (s) => norm(s).replace(/ /g, '-').slice(0, 60) || 'monumento';
export function km(a, b) {
  const r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r;
  const s = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
}
const strip = (html) => String(html || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

/** Extrae las peticiones del cuerpo del issue (comentario oculto que escribe la app). */
export function parseRequest(body) {
  const m = /<!--\s*datos-peticion\s*(\[[\s\S]*?\])\s*-->/.exec(body || '');
  if (!m) return [];
  let items;
  try { items = JSON.parse(m[1]); } catch { return []; }
  const qids = [...(body.matchAll(/wikidata\.org\/wiki\/(Q\d+)/g))].map((x) => x[1]);
  const notes = (/### Rasgos que no pueden faltar\s*\n([\s\S]*?)(\n### |\n<!--|$)/.exec(body) || [])[1] || '';
  const cleanNotes = notes.replace(/_\(opcional[^)]*\)_/g, '').trim();
  return items.filter((it) => it && (it.monumento || it.poblacion)).map((it, i) => ({
    ...it, wikidata: it.wikidata || (items.length === 1 ? qids[0] || null : null), notas: cleanNotes || null, index: i,
  }));
}

// ———————————————————————————————————————— investigación ——
export function makeResearcher(fetchFn = fetch) {
  const get = async (url) => {
    const r = await fetchFn(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
    if (!r.ok) throw new Error(`HTTP ${r.status} ${url.slice(0, 80)}`);
    return r.json();
  };
  const wd = async (qid) => (await get(`https://www.wikidata.org/wiki/Special:EntityData/${qid}.json`)).entities[qid];
  const claim = (ent, p) => ent && ent.claims && ent.claims[p] && ent.claims[p][0] && ent.claims[p][0].mainsnak.datavalue && ent.claims[p][0].mainsnak.datavalue.value;

  /** Busca el monumento y confirma su posición. Devuelve null si no hay certeza. */
  // Clases de Wikidata que son poblaciones, nunca monumentos (municipio, villa, ciudad…).
  const SETTLEMENT = new Set(['Q486972', 'Q2074737', 'Q515', 'Q3957', 'Q532', 'Q1549591', 'Q15284', 'Q5119',
    'Q484170', 'Q747074', 'Q1637706', 'Q123705', 'Q5084', 'Q7930989', 'Q15078955', 'Q3184121', 'Q1115575', 'Q21507948']);
  const STOP = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'en', 'a', 'san', 'santa', 'santo', 'nuestra', 'senora', 'ntra', 'sra']);
  const words = (x) => norm(x).split(' ').filter((w) => w.length > 2 && !STOP.has(w));

  /** Código de Wikidata del elemento de OSM de la petición (la fuente más fiable). */
  async function osmWikidata(osmId) {
    const m = /^([nwr])(\d+)$/.exec(osmId || '');
    if (!m) return null;
    const type = { n: 'node', w: 'way', r: 'relation' }[m[1]];
    try {
      const j = await get(`https://api.openstreetmap.org/api/0.6/${type}/${m[2]}.json`);
      const t = (j.elements && j.elements[0] && j.elements[0].tags) || {};
      return /^Q\d+$/.test(t.wikidata || '') ? t.wikidata : null;
    } catch { return null; }
  }

  /** ¿El resultado es el monumento pedido? (no un pueblo, y con su palabra clave en el nombre) */
  function matches(req, ent, label, trusted) {
    const p31 = ((ent.claims && ent.claims.P31) || []).map((c) => c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value && c.mainsnak.datavalue.value.id);
    if (p31.some((q) => SETTLEMENT.has(q))) return false;
    if (trusted) return true;                                    // código de Wikidata dado por OSM o por la petición
    const town = new Set(words(req.poblacion));
    const key = words(req.monumento).filter((w) => !town.has(w));
    if (!key.length) return norm(label) !== norm(req.poblacion);
    const lab = new Set(words(label));
    return key.some((w) => lab.has(w)) && norm(label) !== norm(req.poblacion);
  }

  /** Busca el monumento y confirma posición, tipo y nombre. Devuelve null si no hay certeza. */
  async function identify(req) {
    const where = { lat: req.lat, lon: req.lon };
    const candidates = [];
    const fromOsm = await osmWikidata(req.osm);
    if (fromOsm) candidates.push({ qid: fromOsm, trusted: true });
    if (req.wikidata && req.wikidata !== fromOsm) candidates.push({ qid: req.wikidata, trusted: true });
    // primero el nombre exacto del monumento; después, con el pueblo como contexto
    const queries = [`"${req.monumento || ''}"`, `${req.monumento || ''} ${req.poblacion || ''}`.trim()];
    for (const lang of ['es', 'en']) {
      for (const q of queries) {
        if (!req.monumento) continue;
        const s = await get(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=5&srsearch=${encodeURIComponent(q)}`).catch(() => null);
        for (const hit of (s && s.query && s.query.search) || []) {
          if (!candidates.some((c) => c.title === hit.title && c.lang === lang)) candidates.push({ lang, title: hit.title });
        }
      }
    }
    const seen = new Set();
    for (const c of candidates) {
      try {
        let qid = c.qid, extract = '', title = c.title, lang = c.lang || 'es';
        if (!qid) {
          const p = await get(`https://${lang}.wikipedia.org/w/api.php?action=query&format=json&prop=pageprops|extracts&exintro=1&explaintext=1&redirects=1&titles=${encodeURIComponent(title)}`);
          const page = Object.values(p.query.pages)[0];
          qid = page.pageprops && page.pageprops.wikibase_item;
          extract = page.extract || '';
          title = page.title;
        }
        if (!qid || seen.has(qid)) continue;
        seen.add(qid);
        const ent = await wd(qid);
        const coord = claim(ent, 'P625');
        if (!coord) continue;
        const dist = km(where, { lat: coord.latitude, lon: coord.longitude });
        if (dist > 5) continue;                                   // otro monumento con el mismo nombre
        const label = (ent.labels.es || ent.labels.en || {}).value || title || req.monumento;
        if (!matches(req, ent, label, c.trusted)) continue;       // p. ej. el artículo del pueblo
        if (!extract) {
          const sitelink = ent.sitelinks && (ent.sitelinks.eswiki || ent.sitelinks.enwiki);
          if (sitelink) {
            const l = ent.sitelinks.eswiki ? 'es' : 'en';
            const p = await get(`https://${l}.wikipedia.org/w/api.php?action=query&format=json&prop=extracts&exintro=1&explaintext=1&titles=${encodeURIComponent(sitelink.title)}`).catch(() => null);
            extract = p ? (Object.values(p.query.pages)[0].extract || '') : '';
          }
        }
        return { qid, label, extract: extract.slice(0, 900), dist, image: claim(ent, 'P18') || null, coord: { lat: coord.latitude, lon: coord.longitude }, via: c.trusted ? 'osm' : 'busqueda' };
      } catch { /* siguiente candidato */ }
    }
    return null;
  }

  /** Foto de Commons con autor y licencia. */
  async function photo(file, width = 1024) {
    const j = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=${width}&titles=${encodeURIComponent('File:' + file)}`);
    const page = Object.values(j.query.pages)[0];
    const ii = page.imageinfo && page.imageinfo[0];
    if (!ii) return null;
    const md = ii.extmetadata || {};
    const r = await fetchFn(ii.thumburl || ii.url, { headers: { 'User-Agent': UA } });
    if (!r.ok) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    return {
      data: buf.toString('base64'), mime: r.headers.get('content-type') || ii.mime || 'image/jpeg',
      credit: {
        fichero: file,
        autor: strip(md.Artist && md.Artist.value) || 'desconocido',
        licencia: strip(md.LicenseShortName && md.LicenseShortName.value) || 'ver Commons',
        url: ii.descriptionurl || `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`,
      },
    };
  }
  return { identify, photo };
}

// ——————————————————————————————————————————— generación ——
export function buildPrompt(req, info) {
  return [
    `Hand-drawn ink and watercolour illustration of "${info.label}" in ${req.poblacion || 'Spain'} (Spain), for an illustrated bikepacking adventure map.`,
    'Be architecturally faithful to the reference photograph: same silhouette, proportions, number and shape of towers, roofs, openings, battlements and building materials and colours. Do not add or remove parts.',
    'Style: loose transparent watercolour washes with soft blooms and granulation, fine sepia-brown ink outlines with slight hand tremor, warm earthy palette, gentle light from the upper left, a little grass and ground patch at the base.',
    'Composition: the monument alone, centred, three-quarter view, filling about 80% of the width, on a plain pure white background. No text, no letters, no people, no cars, no frame, no sky, no border.',
    info.extract ? `Context: ${info.extract.replace(/\s+/g, ' ').slice(0, 500)}` : '',
    req.notas ? `Must include: ${req.notas.slice(0, 300)}` : '',
  ].filter(Boolean).join('\n');
}

export async function generate(prompt, ref, { apiKey, model = DEFAULT_MODEL, fetchFn = fetch }) {
  const parts = [{ text: prompt }];
  if (ref) parts.push({ inline_data: { mime_type: ref.mime, data: ref.data } });
  const r = await fetchFn(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Gemini ${r.status}: ${(j.error && j.error.message) || 'sin detalle'}`);
  for (const c of j.candidates || []) for (const p of (c.content && c.content.parts) || []) {
    const d = p.inlineData || p.inline_data;
    if (d && d.data) return Buffer.from(d.data, 'base64');
  }
  throw new Error('El modelo no devolvió ninguna imagen');
}

/** La referencia para FLUX.2 klein debe ser menor de 512×512. */
async function smallRef(ref) {
  try {
    const sharp = (await import('sharp')).default;
    const buf = await sharp(Buffer.from(ref.data, 'base64')).resize({ width: 500, height: 500, fit: 'inside' }).jpeg({ quality: 88 }).toBuffer();
    return { data: buf.toString('base64'), mime: 'image/jpeg' };
  } catch { return ref; }
}

/**
 * Cloudflare Workers AI (cupo gratuito diario, sin tarjeta): FLUX.2 [klein] con la foto
 * de Commons como imagen de referencia (input_image_0).
 */
export async function generateCloudflare(prompt, ref, { accountId, token, model = DEFAULT_CF_MODEL, fetchFn = fetch }) {
  const form = new FormData();
  form.append('prompt', ref ? `${prompt}\nUse image 0 as the architectural reference: same building, redrawn as an ink and watercolour vignette on white paper.` : prompt);
  form.append('width', '1024');
  form.append('height', '768');
  if (ref) {
    const r = await smallRef(ref);
    form.append('input_image_0', new Blob([Buffer.from(r.data, 'base64')], { type: r.mime }), 'referencia.jpg');
  }
  const res = await fetchFn(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form,
  });
  const ct = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
  if (ct.startsWith('image/')) return Buffer.from(await res.arrayBuffer());
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.success === false) {
    const msg = (j.errors && j.errors[0] && j.errors[0].message) || `HTTP ${res.status}`;
    const e = new Error(`Cloudflare ${res.status}: ${msg}`);
    e.status = res.status;
    throw e;
  }
  const b64 = (j.result && (j.result.image || j.result.images && j.result.images[0])) || j.image;
  if (!b64) throw new Error('Cloudflare no devolvió ninguna imagen');
  return Buffer.from(b64, 'base64');
}

/**
 * Proveedores en orden: Gemini (si hay clave) y, si falla por cupo/facturación o no hay clave,
 * Cloudflare (si hay cuenta). Devuelve { png, provider, model }.
 */
export async function generateAny(prompt, ref, cfg) {
  const errors = [];
  if (cfg.apiKey) {
    try { return { png: await generate(prompt, ref, { apiKey: cfg.apiKey, model: cfg.model, fetchFn: cfg.fetchFn }), provider: 'gemini', model: cfg.model || DEFAULT_MODEL }; }
    catch (e) { errors.push(e.message.split('\n')[0].slice(0, 160)); }
  }
  if (cfg.cfAccount && cfg.cfToken) {
    try { return { png: await generateCloudflare(prompt, ref, { accountId: cfg.cfAccount, token: cfg.cfToken, model: cfg.cfModel, fetchFn: cfg.fetchFn }), provider: 'cloudflare', model: cfg.cfModel || DEFAULT_CF_MODEL }; }
    catch (e) { errors.push(e.message.slice(0, 160)); }
  }
  throw new Error(errors.length ? errors.join(' · ') : 'Sin generador configurado');
}

/** Recorta márgenes blancos y limita a 1400 px (si sharp está disponible). */
async function polish(png) {
  try {
    const sharp = (await import('sharp')).default;
    return await sharp(png).trim({ background: '#ffffff', threshold: 18 }).resize({ width: 1400, withoutEnlargement: true }).png({ compressionLevel: 9 }).toBuffer();
  } catch { return png; }
}

// ——————————————————————————————————————————— catálogo ——
export function upsertCatalog(catalog, req, info, file, credit, model) {
  const entries = catalog.entradas;
  const nm = norm(info.label), np = norm(req.poblacion);
  let e = entries.find((x) => (x.suelto ? true : norm(x.poblacion) === np) && (norm(x.monumento) === nm || norm(x.monumento) === norm(req.monumento)) && km(x, req) <= (x.radio_km || 6));
  const ia = { modelo: model, fecha: new Date().toISOString().slice(0, 10), wikidata: info.qid, referencia: credit };
  if (e) {
    e.imagen = file;
    e.ilustracion_ia = ia;
    return { entry: e, created: false };
  }
  const suelto = req.lugar === 'poi';
  e = {
    id: slug(`${req.poblacion || ''} ${info.label}`),
    ...(suelto ? { suelto: true } : { poblacion: req.poblacion }),
    lat: +(req.lat).toFixed(5), lon: +(req.lon).toFixed(5), radio_km: suelto ? 3 : 6,
    monumento: info.label,
    tipo: req.tipo || 'monumento',
    ilustracion: req.tipo || 'monumento',
    imagen: file,
    ancho: 1.1,
    buscar_osm: [...new Set([norm(req.monumento), norm(info.label)].filter(Boolean))],
    nota: info.extract ? info.extract.split(/(?<=\.)\s/)[0].slice(0, 220) : undefined,
    ilustracion_ia: ia,
  };
  entries.push(e);
  return { entry: e, created: true };
}

// ——————————————————————————————————————————— GitHub ——
function github(token, repo, fetchFn = fetch) {
  const api = async (p, opts = {}) => {
    const r = await fetchFn(`https://api.github.com/repos/${repo}${p}`, {
      ...opts, headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': UA, ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
    });
    if (!r.ok) throw new Error(`GitHub ${r.status} ${p}`);
    return r.status === 204 ? null : r.json();
  };
  return {
    openRequests: () => api('/issues?labels=dibujo&state=open&per_page=50'),
    issue: (n) => api(`/issues/${n}`),
    comment: (n, body) => api(`/issues/${n}/comments`, { method: 'POST', body: JSON.stringify({ body }) }),
    close: (n) => api(`/issues/${n}`, { method: 'PATCH', body: JSON.stringify({ state: 'closed', state_reason: 'completed' }) }),
    label: (n, l) => api(`/issues/${n}/labels`, { method: 'POST', body: JSON.stringify({ labels: [l] }) }),
  };
}

// ——————————————————————————————————————————— principal ——
export async function processIssue(issue, { apiKey, model, cfAccount, cfToken, cfModel, researcher, fetchFn = fetch, dry = false, log = console.log }) {
  const reqs = parseRequest(issue.body);
  if (!reqs.length) return { ok: false, reason: 'La petición no trae datos legibles.' };
  if (!apiKey && !(cfAccount && cfToken)) return { ok: false, reason: 'No hay generador de imágenes configurado: falta GEMINI_API_KEY (de pago) o CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN (gratis).' };
  const catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8'));
  const done = [], skipped = [];
  for (const req of reqs) {
    const name = req.monumento || `monumento de ${req.poblacion}`;
    try {
      const info = await researcher.identify(req);
      if (!info) { skipped.push(`${name}: no lo he podido identificar con certeza en Wikipedia/Wikidata cerca de ${req.lat}, ${req.lon}.`); continue; }
      const ref = info.image ? await researcher.photo(info.image) : null;
      if (!ref) { skipped.push(`${info.label}: Wikidata no tiene foto de referencia; sin foto no genero para no inventar la arquitectura.`); continue; }
      log(`→ ${info.label} (${info.qid}, a ${info.dist.toFixed(1)} km) con foto ${info.image}`);
      const gen = await generateAny(buildPrompt(req, info), ref, { apiKey, model, cfAccount, cfToken, cfModel, fetchFn });
      log(`  generada con ${gen.provider} (${gen.model})`);
      const png = await polish(gen.png);
      const file = `monumentos/${slug(`${req.poblacion || ''} ${info.label}`)}.png`;
      fs.mkdirSync(OUT_DIR, { recursive: true });
      fs.writeFileSync(path.join(ROOT, 'app/data', file), png);
      const { entry, created } = upsertCatalog(catalog, req, info, file, ref.credit, `${gen.provider}:${gen.model}`);
      done.push({ label: info.label, file, entry: entry.id, created, credit: ref.credit, qid: info.qid });
    } catch (e) {
      skipped.push(`${name}: ${e.message}`);
    }
  }
  if (done.length) fs.writeFileSync(CATALOG, JSON.stringify(catalog, null, 2) + '\n');
  return { ok: done.length > 0, done, skipped };
}

async function main() {
  const dry = process.argv.includes('--dry-run');
  const { ARTE_ISSUES_TOKEN, GEMINI_API_KEY, ARTE_PETICION_REPO, ISSUE_NUMBER, GEMINI_IMAGE_MODEL, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, CF_IMAGE_MODEL } = process.env;
  const gh = github(ARTE_ISSUES_TOKEN, ARTE_PETICION_REPO || REQUESTS_REPO);
  const issues = ISSUE_NUMBER ? [await gh.issue(ISSUE_NUMBER)] : await gh.openRequests();
  const researcher = makeResearcher();
  const summary = [];
  for (const issue of issues) {
    if (issue.state !== 'open' || (issue.labels || []).some((l) => (l.name || l) === LABEL_DONE)) continue;
    console.log(`#${issue.number} ${issue.title}`);
    if (!dry && !(issue.labels || []).some((l) => (l.name || l) === 'dibujo') && /datos-peticion/.test(issue.body || '')) await gh.label(issue.number, 'dibujo').catch(() => {});
    const res = await processIssue(issue, { apiKey: GEMINI_API_KEY, model: GEMINI_IMAGE_MODEL || DEFAULT_MODEL, cfAccount: CLOUDFLARE_ACCOUNT_ID, cfToken: CLOUDFLARE_API_TOKEN, cfModel: CF_IMAGE_MODEL || DEFAULT_CF_MODEL, researcher, dry });
    summary.push({ n: issue.number, ...res });
    if (dry) { console.log(JSON.stringify(res, null, 2)); continue; }
    const lines = [];
    for (const d of res.done || []) {
      lines.push(`🎨 **${d.label}**: ilustración generada (\`${DATA_PATH}/${d.file}\` en ${DATA_REPO})${d.created ? ', entrada nueva en el catálogo' : ''}.`);
      lines.push(`![${d.label}](https://github.com/${DATA_REPO}/blob/main/${DATA_PATH}/${d.file}?raw=true)`);
      lines.push(`<sub>Referencia: [${d.credit.fichero}](${d.credit.url}) · ${d.credit.autor} · ${d.credit.licencia} · [${d.qid}](https://www.wikidata.org/wiki/${d.qid})</sub>`);
    }
    for (const s of res.skipped || []) lines.push(`⚠️ ${s}`);
    if (!res.ok && res.reason) lines.push(`⚠️ ${res.reason}`);
    if (!res.ok) lines.push('Queda abierta: la tarea nocturna lo dibujará en vectorial.');
    fs.appendFileSync(path.join(ROOT, '.ilustrar-resumen.json'), JSON.stringify({ n: issue.number, comment: lines.join('\n\n'), close: res.ok && !(res.skipped || []).length, label: res.ok }) + '\n');
  }
  console.log(`Hecho: ${summary.filter((s) => s.ok).length} petición(es) ilustrada(s).`);
}

// Publica comentarios y cierra issues (después del push, para que las imágenes ya existan).
async function publish() {
  const { ARTE_ISSUES_TOKEN, ARTE_PETICION_REPO } = process.env;
  const f = path.join(ROOT, '.ilustrar-resumen.json');
  if (!fs.existsSync(f)) return;
  const gh = github(ARTE_ISSUES_TOKEN, ARTE_PETICION_REPO || REQUESTS_REPO);
  for (const line of fs.readFileSync(f, 'utf8').split('\n').filter(Boolean)) {
    const r = JSON.parse(line);
    await gh.comment(r.n, r.comment);
    if (r.label) await gh.label(r.n, LABEL_DONE);
    if (r.close) await gh.close(r.n);
  }
  fs.unlinkSync(f);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  (process.argv.includes('--publish') ? publish() : main()).catch((e) => { console.error(e); process.exit(1); });
}
