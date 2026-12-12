#!/usr/bin/env bash
# Diagnóstico de Immich y mapas ilustrados en el VPS (no cambia nada)
cd /opt/trek || exit 1
echo "### 1. Immich: certificado que sirve casa en www.trekwanderer.info:423"
echo | timeout 15 openssl s_client -connect www.trekwanderer.info:423 -servername www.trekwanderer.info 2>/dev/null \
  | openssl x509 -noout -subject -enddate -ext subjectAltName 2>/dev/null || echo "  (sin respuesta)"
echo -n "  verificación TLS: "
echo | timeout 15 openssl s_client -connect www.trekwanderer.info:423 -servername www.trekwanderer.info -verify_return_error 2>&1 | grep -m1 -E "Verify return code|verify error" || echo "?"

echo; echo "### 2. Immich visto desde Trek (Node, con verificación TLS)"
docker exec -u node -w /app trek_app node -e '
  const D = require("better-sqlite3"); const db = new D("/app/data/travel.db", { readonly: true });
  const urls = db.prepare("select * from users where immich_url is not null and immich_url != ?").all("")
    .map(u => ({ id: u.id, immich_url: u.immich_url, clave: Object.keys(u).some(k => /immich/i.test(k) && /key/i.test(k) && u[k]) }));
  (async () => { for (const u of urls) {
    try { const r = await fetch(u.immich_url.replace(/\/$/, "") + "/api/server/ping", { signal: AbortSignal.timeout(10000) });
          console.log("  usuario #" + u.id, u.immich_url, "clave:", u.clave ? "sí" : "NO", "->", r.status, await r.text()); }
    catch (e) { console.log("  usuario #" + u.id, u.immich_url, "-> ERROR", e.cause ? (e.cause.code + " " + e.cause.message) : e.message); }
  } })();
' 2>&1 | head -20

echo; echo "### 3. Variables (solo nombres) de Arte / Valhalla / Overpass"
docker exec trek_app sh -c 'env | cut -d= -f1 | grep -E "ARTE|SYNC|PETICION|VALHALLA|OVERPASS|ELEVATION" | sort'
echo -n "  VALHALLA_URL: "; docker exec trek_app sh -c 'echo ${VALHALLA_URL:-(vacía)}'
echo -n "  ¿resuelve 'valhalla'?: "; docker exec trek_app sh -c 'getent hosts valhalla >/dev/null && echo sí || echo no'

echo; echo "### 4. Datos de Arte en el volumen"
docker exec trek_app sh -c 'ls -la /app/data/arte 2>&1 | head -15; du -sh /app/data/arte/* 2>/dev/null | head; ls /app/arte 2>&1 | head'

echo; echo "### 5. Errores recientes de Trek (Immich, Arte, Valhalla, Overpass)"
docker logs --since 2h trek_app 2>&1 | grep -iE "immich|arte|valhalla|overpass|error|fail|ECONN|ENOTFOUND|certificate|timeout" | tail -60

echo; echo "### 6. Errores de nginx (últimas 2 h)"
docker logs --since 2h trek_nginx 2>&1 | grep -vE '" (200|204|301|304) ' | tail -25

echo; echo "### 7. Overpass (OpenStreetMap) desde el VPS: lo que usan los mapas ilustrados"
docker exec -u node trek_app node -e '
  const q = "data=" + encodeURIComponent("[out:json][timeout:25];node[\"place\"=\"town\"](37.8,-4.9,37.9,-4.7);out 3;");
  const eps = ["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter", ...(process.env.OVERPASS_URLS||"").split(",").filter(Boolean)];
  (async () => { for (const u of eps) { const t = Date.now();
    try { const r = await fetch(u, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: q, signal: AbortSignal.timeout(40000) });
          const txt = await r.text(); console.log("  " + u.replace(/nextgis\.com\/[^/]+/, "nextgis.com/<clave>"), "->", r.status, (Date.now()-t) + " ms", txt.slice(0, 80).replace(/\s+/g, " ")); }
    catch (e) { console.log("  " + u.replace(/nextgis\.com\/[^/]+/, "nextgis.com/<clave>"), "-> ERROR", (Date.now()-t) + " ms", e.cause ? e.cause.code : e.message); } } })();
'
echo "  Ficheros en la caché de Overpass: $(docker exec trek_app sh -c 'ls /app/data/arte/overpass | wc -l')"
echo; echo "### 8. Puente de Immich (contenedor)"
docker logs --tail 15 trek_puente_casa 2>&1 | grep -vE "docker-entrypoint|10-listen|20-envsubst|30-tune|15-local"

echo; echo "### 9. Búsqueda de lugares: Google Places (clave de Trek) y Nominatim, desde el VPS"
docker exec -u node -w /app trek_app node --import tsx -e '
(async () => {
  const { decrypt_api_key } = await import("/app/src/services/apiKeyCrypto.ts");
  const D = require("better-sqlite3"); const db = new D("/app/data/travel.db", { readonly: true });
  const rows = db.prepare("select id, role, maps_api_key from users where maps_api_key is not null and maps_api_key != ?").all("");
  if (!rows.length) console.log("  Ningún usuario tiene clave de Google Maps guardada (se usa Nominatim).");
  for (const r of rows) {
    const k = decrypt_api_key(r.maps_api_key);
    if (!k) { console.log("  usuario #" + r.id, r.role, "-> la clave NO se puede descifrar"); continue; }
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", { method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": k, "X-Goog-FieldMask": "places.displayName" },
      body: JSON.stringify({ textQuery: "Mezquita de Cordoba" }), signal: AbortSignal.timeout(15000) });
    console.log("  usuario #" + r.id, r.role, "-> Google", res.status, (await res.text()).slice(0, 300).replace(/\s+/g, " "));
  }
  const n = await fetch("https://nominatim.openstreetmap.org/search?q=Cordoba&format=json&limit=1",
    { headers: { "User-Agent": "TrekApp/1.0 (https://trekwanderer.info)" }, signal: AbortSignal.timeout(15000) });
  console.log("  Nominatim ->", n.status, (await n.text()).slice(0, 100).replace(/\s+/g, " "));
})().catch(e => console.log("  ERROR", e.message));
' 2>&1 | head -20
echo "  Errores de mapas en el registro (última hora):"
docker logs --since 1h trek_app 2>&1 | grep -iE "maps|places|nominatim|google|autocomplete|/search" | tail -15
