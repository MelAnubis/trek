# Mapas ilustrados (Arte)

Convierte una ruta GPX real en un mapa ilustrado de tinta y acuarela, con el monumento
característico de cada población. Era una app independiente (`estodobajada-arte`, contenedor
nginx en el puerto 8088); ahora es un módulo de Trek.

## Cómo encaja en Trek

- `arte/app/` es la app tal cual: HTML + módulos JS, sin compilación ni dependencias. El
  Dockerfile la copia a `/app/arte` y el servidor la sirve bajo `/api/arte/`
  (`server/src/routes/arte.ts`), siempre con sesión y con el permiso `arte_use`.
- La página `/arte` de Trek (`client/src/pages/ArtePage.tsx`) la muestra en un iframe del mismo
  origen y le pasa los colores del tema activo. El render y la validación de integridad del GPX
  no se han tocado.
- Lo que hacía su nginx lo hace el servidor (`server/src/services/arteService.ts`): caché de
  Overpass (30 días) y de teselas de elevación (90 días) en `data/arte/`, peticiones de dibujo y
  sincronización del catálogo y las ilustraciones.
- `server/src/services/arteTrekService.ts`: rutas del usuario como GPX y composiciones guardadas
  (tabla `arte_compositions`).

## Quién lo ve

Admin → Permisos → **Mapas ilustrados → Usar los mapas ilustrados**: «Solo administrador» (por
defecto) o «Todos».

## Ilustraciones y catálogo

Viven aquí, en `arte/app/data` (catálogo, dibujos vectoriales y PNG). Hasta el 21-12-2026
estaban en el repositorio privado `MelAnubis/deprecated_estodobajada-arte`; ahora la tarea nocturna los
hace en Trek. Las **peticiones de dibujo** siguen siendo issues con la etiqueta `dibujo` de ese
repositorio privado, porque Trek es público y las peticiones llevan rutas y lugares de Juanma. La
imagen de Docker incluye la copia de `arte/app/data`, y con `ARTE_SYNC_TOKEN` el servidor trae
cada 10 minutos lo que cambie en `main`, sin reconstruir.

| Variable | Para qué |
|---|---|
| `ARTE_SYNC_TOKEN` | Token de GitHub (Trek es público: vale uno que solo pueda leer). Activa la sincronización. |
| `ARTE_PETICION_TOKEN` | Token con «Issues: Read and write» del repositorio de peticiones. Permite pedir dibujos sin salir de la app; sin él, el botón abre GitHub. |
| `ARTE_PETICION_REPO` | Repositorio de las peticiones. `docker-compose.yml` pone `MelAnubis/deprecated_estodobajada-arte` (privado); si falta, el de `ARTE_REPO`. |
| `ARTE_DISPATCH_TOKEN` | Opcional. Token con «Actions: Read and write» de `MelAnubis/trek`: al crear una petición lanza ya el ilustrador automático (si no, la atiende en su turno de 10 minutos). |
| `ARTE_REPO` | Repositorio de los dibujos. `docker-compose.yml` pone `MelAnubis/trek` (el código, si falta, `MelAnubis/deprecated_estodobajada-arte`). |
| `ARTE_SYNC_PREFIX` | Carpeta de ese repositorio que se sincroniza. `docker-compose.yml` pone `arte/app/data/` (el código, si falta, `app/data/`). |
| `ARTE_SYNC_BRANCH` | Rama (por defecto `main`). |
| `ARTE_SYNC_MINUTES` | Cada cuántos minutos sincroniza (por defecto 10). |

El **ilustrador automático** (`.github/workflows/arte-ilustrar.yml` + `arte/tools/ilustrar.mjs`)
convierte las peticiones en acuarelas a partir de fotos de Wikimedia Commons y las sube a
`arte/app/data`. Necesita en los secretos de Actions de Trek `ARTE_ISSUES_TOKEN` («Issues: Read and
write» del repositorio de peticiones) y `GEMINI_API_KEY` y/o `CLOUDFLARE_ACCOUNT_ID` +
`CLOUDFLARE_API_TOKEN`.

Al cambiar de repositorio o de carpeta, el servidor descarta la copia sincronizada anterior y
sirve la incluida en la imagen hasta que la nueva sincronización funcione.

Los dibujos vectoriales (`app/data/dibujos/*.js`) son código que se ejecuta en el navegador
dentro de Trek: solo se aceptan de este repositorio. Cómo se hacen: `arte/CLAUDE.md`.

## Reglas que no cambian

- El GPX no se modifica nunca (ni simplificar, ni suavizar, ni unir segmentos).
- No se inventa patrimonio: si OSM no lo registra, no se dibuja.
- `npm test` (en esta carpeta) debe pasar entero. Versión: `app/js/version.js`, `package.json`
  y `CHANGELOG.md` siempre iguales.
