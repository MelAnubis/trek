# Arte (mapas ilustrados) — notas para Claude

Módulo «Mapas ilustrados» de Trek (`/arte`). App web estática (HTML + módulos JS, sin
compilación) en `arte/app/`, servida por el servidor de Trek bajo `/api/arte/` (ver
`arte/README.md`). Desde el 21-12-2026 los datos (`arte/app/data`: catálogo, dibujos vectoriales
y acuarelas) también viven aquí. En el repositorio antiguo y privado `MelAnubis/deprecated_estodobajada-arte`
no se hace ningún commit ni push: solo se leen y se cierran sus issues de petición (ver abajo).

Responder en español, conciso. Commits como Juanma (nombre y correo: los que indique la tarea
nocturna; este repositorio es público), en `main` de Trek; antes del push, `git pull --rebase
origin main` (el bot sube la versión de Trek en `main`; esa versión no se toca a mano).

Despliegue: los cambios de `arte/app/data` llegan solos al servidor por la sincronización (con
`ARTE_SYNC_TOKEN`); los de código (`arte/app/js`, CSS, HTML, `server/`, `client/`) necesitan
`git pull && docker compose up -d --build`.

## Reglas
- El GPX no se modifica nunca (ni simplificar, ni suavizar, ni unir segmentos). `npm test` en
  `arte/` debe pasar entero antes de cualquier push (y los tests de `server/` o `client/` si se
  tocan). Revisar visualmente los cambios con Playwright.
- Fidelidad: no se inventa patrimonio ni arquitectura. Si no se puede confirmar qué es y cómo es
  un monumento, se dice y se deja pendiente.
- **No pedir fotos a Juanma.** Toda la información se investiga en internet (WebSearch/WebFetch:
  Wikipedia, Wikidata, webs de turismo y patrimonio). Las fotos que él adjunte son un extra.
- Versión de Arte: `arte/app/js/version.js`, `arte/package.json` y `arte/CHANGELOG.md` siempre
  iguales (hay test). Arreglos y dibujos nuevos = parche (1.x.y); funciones nuevas = menor (1.x.0).

## Cómo se generan las ilustraciones
1. **Automático (GitHub Actions, en Trek)**: el flujo «Arte · ilustrar peticiones de dibujo»
   (`.github/workflows/arte-ilustrar.yml` + `arte/tools/ilustrar.mjs`, con Gemini o Cloudflare
   Workers AI) se lanza cada 10 minutos y, si el servidor tiene `ARTE_DISPATCH_TOKEN`, al momento
   de crear la petición. Identifica el monumento en Wikipedia/Wikidata, genera una acuarela a
   partir de su foto de Commons, la sube a `arte/app/data` de Trek con su entrada del catálogo, y
   en el repositorio de peticiones comenta, etiqueta `ilustrado-ia` y cierra el issue. Lo que deja
   abierto (sin foto, sin certeza, sin cupo) es para Claude.
   Mientras el flujo antiguo del repositorio de peticiones siga activo (ver `arte/PLAN_MEJORA.md`),
   la tarea nocturna importa además lo que ese flujo haya subido allí.
2. **Vectorial (Claude)**: las peticiones y la mejora continua. Los dibujos vectoriales cambian
   con los ocho estilos (en los cuatro contemporáneos se recolorean solos a la paleta del estilo).

## «Atiende las peticiones de dibujo»
Issues abiertos con la etiqueta `dibujo` del repositorio privado `MelAnubis/deprecated_estodobajada-arte`
(los que ya tienen `ilustrado-ia` están resueltos). Trek es público: no copiar a Trek (commits,
CHANGELOG, comentarios de código) los datos personales de las peticiones (rutas, km, notas);
basta con el monumento, la población y las fuentes. Cada issue trae población, monumento, enlace OSM, coordenadas, notas y fotos
opcionales, y al final un comentario `<!-- datos-peticion [...] -->` con JSON.

1. Listar: `gh api "repos/MelAnubis/deprecated_estodobajada-arte/issues?labels=dibujo&state=open"`.
2. Por cada monumento:
   - Investigar en internet: qué es, época, materiales, número y forma de torres, cubiertas,
     vanos, rasgos que lo hacen reconocible. Usar al menos dos fuentes; si se contradicen o no
     se encuentra, comentar en el issue qué falta y dejarlo abierto.
   - Entrada en `arte/app/data/catalogo-patrimonio.json`: `poblacion`, `lat`/`lon` (del issue),
     `radio_km`, `monumento`, `tipo`, `ilustracion` (id nuevo), `buscar_osm` (fragmentos del
     nombre OSM), `nota`. Si está fuera de un casco urbano: `"suelto": true` (sin `poblacion`).
   - Dibujo como **módulo propio** en `arte/app/data/dibujos/<id>.js` (no en el código de la
     app: así llega al servidor con la sincronización, sin reconstruir Docker):
     `export default function dibujo({ wash, ink, inkFill, rect, shade, courses, squareTower,
     roundTower, curtain, archDoor, windowSlit, ground, crenels, gableHouse, pineTree, roundTree,
     PAL, R, j, f, HINT }) { …; return { body, w, h }; }` — suelo en y = 0, centrado en x = 0,
     ~150 unidades de ancho. Copiar la forma de uno existente (p. ej. `castillo-arevalo.js`).
   - Entrada en `arte/app/data/dibujos/indice.json`: `id`, `nombre` (legible), `tipo`,
     `poblacion`, `lat`, `lon`, `archivo`. El selector de la app usa tipo y posición para sugerirlo.
3. Comprobar: `npm test` en `arte/` y una captura del dibujo en los estilos acuarela y sepia.
4. Commit en Trek (con «Petición MelAnubis/deprecated_estodobajada-arte#N»), subir versión de parche y
   CHANGELOG, push a `main` de Trek.
5. En cada issue atendido: comentar con una línea (versión de Arte y commit de Trek) y cerrarlo
   (`gh api -X PATCH repos/MelAnubis/deprecated_estodobajada-arte/issues/N -f state=closed`).

Si un issue pide «usa mi PNG», solo se añade `"imagen": "monumentos/<fichero>"` a la entrada.

## Mejora continua (tarea nocturna, si no hay peticiones)
Proyecto de varias noches en `arte/PLAN_MEJORA.md`: cada noche la siguiente entrega, entera, y
el plan actualizado. Retoques de detalle de un dibujo concreto, como mucho uno por semana y solo
si corrigen un error visible. Dibujos en `arte/app/data/dibujos/`, nunca en
`arte/app/js/illustrations.js`. Nunca tocar el GPX, la validación de integridad ni la
configuración del servidor en esta tarea (salvo lo imprescindible para Arte, y avisando).

## Captura de dibujos
En Node, importar Playwright desde el que haya instalado (`require('playwright')`), importar
`arte/app/js/illustrations.js` y `render.js`, cargar los dibujos, aplicar
`setDrawStyle(STYLES[st].draw)` y `thumbDefs(st)` y capturar acuarela, sepia y tinta en una fila.
La captura no se guarda en el repo.
