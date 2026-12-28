# Plan de mejora (tarea nocturna)

Proyecto de varias noches para cuando no hay peticiones de dibujo abiertas. Cada noche, la
siguiente entrega entera; al terminar, actualizar este fichero.

## Migración a Trek (2026-12-21, Arte 1.10.1)
- `app/data` de estodobajada-arte (último commit 4636ba3, v1.8.27 de datos) copiado a
  `arte/app/data`; este plan y CLAUDE.md, adaptados a `arte/`. La versión de Arte sigue la de Trek
  (1.10.x); la serie 1.8.x del repo antiguo se cierra.
- Servidor: variable `ARTE_SYNC_PREFIX`; `docker-compose.yml` apunta por defecto a
  `MelAnubis/trek` + `arte/app/data/`. Al cambiar de origen se descarta la copia sincronizada antigua.
- Peticiones: siguen en el repo privado (renombrado a `deprecated_estodobajada-arte`) (Trek es público y en Trek los issues están desactivados).
  `docker-compose.yml` pone `ARTE_PETICION_REPO=MelAnubis/deprecated_estodobajada-arte`.
- Última importación del ilustrador automático: commit a109daf del repo antiguo (22-12-2026: Fuentidueña, Sacramenia y nueva acuarela de Pedraza). Revisado el 23-12, el 24-12, el 25-12 y el 28-12-2026: sin commits nuevos allí (su último flujo, el 22-12 a las 11:49 UTC; el de Trek ya funciona, último el 22-12 a las 20:43 UTC).
- Ilustrador automático pasado a Trek (2026-12-22, Arte 1.11.0): `.github/workflows/arte-ilustrar.yml`.
  **Pendiente de Juanma**: (1) en Trek → Settings → Secrets and variables → Actions, crear
  `ARTE_ISSUES_TOKEN`, `GEMINI_API_KEY` y/o `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`;
  (2) desactivar el flujo «Ilustrar peticiones de dibujo» del repo antiguo (Actions → ese flujo →
  «Disable workflow»); (3) opcional, `ARTE_DISPATCH_TOKEN` en el `.env` del VPS. Hasta que el antiguo
  esté desactivado, seguir importando lo que suba allí; después, quitar este paso de la importación.
- **Pendiente de Juanma** (recordarlo cada noche hasta que lo confirme aquí): en el VPS,
  `git pull && docker compose up -d --build` (si el `.env` tiene `ARTE_REPO`, quitarlo). Decidir si
  el flujo «Ilustrar peticiones de dibujo» se queda en el repo antiguo (hoy sigue subiendo allí sus
  acuarelas, que la tarea importa cada noche) o se apaga.
- Peticiones atendidas el 22-12-2026 (Arte 1.10.3), en vectorial: #16 Puerta de la Fuerza
  (Sepúlveda) y #21 Puerta de Alfonso VIII (Fuentidueña); el ilustrador automático no las había
  identificado. Fotos reales de referencia: castillosnet.org (accesible; Commons dio 429).

## Inventario (2026-12-19, v1.8.24; tres entregas hechas a 2026-12-21)
- Catálogo: 25 entradas. 19 con dibujo vectorial propio; 6 con dibujo tipológico
  (`ilustracion` = `tipo`), todas resueltas por el ilustrador automático con una acuarela PNG de IA:
  Girona (catedral), Frías (castillo), Oña (monasterio), Córdoba (mezquita-catedral),
  ermita de San Bernabé (suelta, Ojo Guareña), Daroca (castillo Mayor).
- Rutas GPX en el repo: solo `arte/app/samples/Arevalo_circular.gpx` (muestra).
- Los dibujos genéricos (iglesia, ermita, castillo…) viven en `arte/app/js/illustrations.js`.
  Desde la migración a Trek se pueden tocar desde esta misma tarea (exige reconstruir Trek).
- Hasta el 18-12 hubo diez noches seguidas de retoques mínimos de dibujos ya hechos.

## Proyectos valorados
1. **Hecho (19-12 a 25-12-2026) — Dibujo vectorial propio para los seis monumentos que solo tenían acuarela IA.**
   Son monumentos que Juanma pidió (salen en sus mapas reales). La acuarela PNG no cambia con los
   estilos (en los contemporáneos se ve fuera de paleta) y es una interpretación de IA de una foto;
   el respaldo actual es el castillo/catedral/monasterio genérico. Con dibujo propio, el monumento
   tiene versión fiel en los ocho estilos y aparece en el selector. Seis entregas, una por noche.
2. Familia de iglesias mudéjares de ladrillo (ábsides con arquerías ciegas) para los pueblos de
   la Tierra de Arévalo, Olmedo, Cuéllar…: mucho impacto. Es código de los genéricos
   (`illustrations.js`); ahora que la tarea trabaja en Trek ya se puede hacer (pide reconstruir).
   Buen candidato para el siguiente proyecto.
3. Dibujos propios de los monumentos de los pueblos de la ruta de muestra Arévalo circular: poco
   impacto (es una muestra, no una ruta reciente de Juanma).

## Entregas del proyecto 1
Regla: la acuarela sigue siendo la ilustración automática (`imagen`); se cambia `ilustracion`
del catálogo al id nuevo y se añade al índice. Al menos dos fuentes; lo no confirmado, de
composición y anotado en la cabecera del módulo.

| # | Monumento | Estado |
|---|-----------|--------|
| 1 | Castillo de Frías | **Hecho** 2026-12-19 (v1.8.25) — `castillo-frias.js` |
| 2 | Monasterio de San Salvador de Oña | **Hecho** 2026-12-20 (v1.8.26) — `monasterio-ona.js` |
| 3 | Castillo Mayor de Daroca | **Hecho** 2026-12-21 (v1.8.27) — `castillo-mayor-daroca.js` |
| 4 | Ermita de San Bernabé (Ojo Guareña) | **Hecho** 2026-12-23 (v1.11.2) — `ermita-san-bernabe-ojo-guarena.js` |
| 5 | Catedral de Girona | **Hecho** 2026-12-24 (v1.11.3) — `catedral-girona.js` |
| 6 | Mezquita-catedral de Córdoba | **Hecho** 2026-12-25 (v1.11.4) — `mezquita-cordoba.js` |

**Proyecto 1 terminado** (2026-12-25): los 25 primeros monumentos del catálogo tienen dibujo propio.

## Notas y pendientes
- Frías: las torrecillas sobre modillones de la torre solo las da terranostrum.es (y se ven en
  fotos). Queda sin dibujar el puente medieval fortificado sobre el Ebro (está lejos del castillo).
  La es.wikipedia no se pudo leer (permiso de WebFetch); si otra noche se puede, contrastar.
- Oña (hecho, 2026-12-20): ninguna fuente textual describe la arquitectura de la portada (arco,
  columnas, cuerpos, frontón); sí, con dos o más fuentes, la fachada del XVII con hornacinas y las
  cuatro estatuas (nombres), la heráldica de los cuatro reinos, la torre o cubo de Adán a la
  izquierda y la escalinata. La forma de la portada y la torre cuadrada siguen la composición de la
  foto de Commons (vista a través de la acuarela IA, que es una interpretación): **pendiente de
  contrastar** con fotos reales si otra noche se puede (Commons y uvadoc.uva.es, TFM sobre el
  monasterio, no eran accesibles: proxy y antibots). Sin dibujar: espadaña de 1856 en la fachada
  occidental de la iglesia (solo romanicodigital) y el «cubo del reloj» de la esquina (turismo CyL),
  que quizá sea la propia torre de Adán (hipótesis).
- Daroca (hecho, 2026-12-21): ruina consolidada. Con dos o más fuentes: edificio central
  rectangular muy alterado con torreones cuadrangulares, mampostería, aljibe de planta cuadrada,
  restos del edificio carlista, torre de Zoma algo apartada. Una sola fuente (caminodelcid): la torre
  de base cuadrada con arco apuntado que preside, y muros de tapial. **Pendiente de contrastar**: si
  la torre que preside es la de Zoma (se dibujan aparte), el alzado del aljibe y el perfil real de la
  ruina; Commons y es.wikipedia no accesibles (url_not_found / permisos). No hubo fotos reales.
- San Bernabé (hecho, 2026-12-23): con dos o más fuentes, cerramiento de sillería en varias
  «pequeñas fachadas» bajo un alto risco, escalinata, espadaña con campanas y cruz, púlpito en la
  explanada (domuspucelae 2016, acampamos, spain.info, Junta CyL). La composición concreta
  (pórtico de arco grande con portón, espadaña de dos troneras, cuerpo bajo a un agua, fachada en
  la boca de la cueva con tronera y óculo) sale de dos fotos reales de domuspucelae (blogger
  googleusercontent, accesibles). es.wikipedia (404 con ese título) y el PDF de la Merindad (403)
  no se pudieron leer. Dibujo más alto de lo habitual (176 × 100) porque el abrigo de roca es lo
  que lo hace reconocible; si en el mapa resulta grande, bajar con `scale(.9)` como otros.
- Girona (hecho, 2026-12-24): con dos o más fuentes (ca/es.wikipedia, enciclopedia.cat), escalinata
  de 90 peldaños en tres tramos con balaustradas, fachada de 41 × 19 m con retablo de tres cuerpos y
  tres calles (estatuas por cuerpo, columnas pareadas), rosetón de 1733 con frontón peraltado y la
  Esperanza y la Caridad, galería de siete vanos, cornisa doble, balcones laterales; campanario
  octogonal a la **derecha** de la fachada (ca.wikipedia), unos 67 m, ángel giratorio; cupulino solo
  por campaners.com. Los datos «de memoria» anteriores eran en parte erróneos: la torre de
  Carlomagno es la románica del lado de la nave (no se ve desde la escalinata; no se dibuja).
  **Pendiente de contrastar** con foto real: número de cuerpos y vanos del campanario, perfil del
  cupulino, forma de columnas y remates (Commons/upload.wikimedia siguen bloqueados: error de
  Wikimedia por curl; la composición sigue la acuarela IA hecha de su foto). Tamaño 130 × 173.
- Córdoba (hecho, 2026-12-25): vista desde la calle Cardenal Herrero: torre campanario en el
  centro con la Puerta del Perdón en su base y los muros con contrafuertes y almenas escalonadas a
  los lados (cipreses y palmeras del patio asomando). Con dos o más fuentes: 54 m, cuerpo de
  campanas de Hernán Ruiz III con serliana por cara, cuerpo del reloj de Sequero (1616-17),
  linterna y san Rafael de 1664, portada mudéjar de 1377 con arco apuntado ligeramente de
  herradura, cornisa con triglifos y Padre Eterno de Vidal (1650), almenas escalonadas y
  contrafuertes. Proporciones de los cuerpos y forma de la portada, de dos fotos reales de
  homepages.bluffton.edu (accesibles; Commons sigue sin responder a la API). **Pendiente de
  contrastar**: número de vanos y pináculos por cuerpo, ventanas y escudos del segundo cuerpo,
  esferas del reloj (no se dibujan) y ritmo real de contrafuertes y almenas junto a la portada.
  Tamaño 150 × 142. La acuarela IA parte de una foto aérea: el dibujo no la sigue.
- Herramienta de captura usada (en Node: importar playwright desde
  /opt/node-tools/node_modules/playwright/index.mjs): script que importa `illustrations.js` y `render.js`, carga los
  dibujos, aplica `setDrawStyle(STYLES[st].draw)` y `thumbDefs(st)` y captura con Playwright
  acuarela, sepia y tinta en una fila (no se guarda en el repo).

## Proyecto 2 (elegido el 25-12-2026): dibujo propio para las acuarelas IA de Segovia
Inventario del catálogo a 25-12-2026 (34 entradas): 26 con dibujo propio; 7 con dibujo tipológico
de respaldo y acuarela IA, todas de las peticiones de noviembre-diciembre en el nordeste de
Segovia (Sotosalbos, Pedraza, Castilnovo, Cantalejo, Santa María la Real de Nieva, Fuentidueña,
Sacramenia). Rutas GPX en el repo: solo la muestra de Arévalo.

Propuestas valoradas:
1. **Elegido — dibujo vectorial propio para esas 7 acuarelas IA.** Son los pueblos de las rutas
   que Juanma está haciendo ahora (las últimas peticiones); con dibujo propio salen fieles en los
   ocho estilos y en el selector. Solo datos (`app/data`): llega sin reconstruir. Una por noche.
2. Familia de iglesias románicas/mudéjares genéricas en `illustrations.js` (ábside semicircular,
   espadaña o torre, galería porticada segoviana): mejoraría muchos pueblos a la vez, pero pide
   reconstruir Trek. Buen proyecto 3; lo que se aprenda dibujando Sotosalbos, Sacramenia y
   Fuentidueña (románico segoviano con galería) sirve de base.
3. Contrastar con fotos reales los pendientes de Oña, Daroca y Girona (calidad, poco impacto nuevo).

Entregas (castillosnet.org y homepages.bluffton.edu sirven fotos reales; Commons no responde):

| # | Monumento | Estado |
|---|-----------|--------|
| 1 | Iglesia de San Miguel (Sotosalbos): románica con galería porticada | **Hecho** 2026-12-28 (v1.11.5) — `iglesia-san-miguel-sotosalbos.js` |
| 2 | Castillo de Pedraza | Siguiente (0 noches) |
| 3 | Castillo de Castilnovo (suelto) | Pendiente |
| 4 | Iglesia de San Miguel (Fuentidueña) | Pendiente |
| 5 | Iglesia de Santa Marina (Sacramenia) | Pendiente |
| 6 | Iglesia de San Andrés (Cantalejo) | Pendiente |
| 7 | Claustro e iglesia de la Soterraña (Santa María la Real de Nieva) | Pendiente |

Regla como en el proyecto 1: la acuarela sigue siendo la `imagen`; se cambia `ilustracion` al id
nuevo y se añade al índice. Ojo: la Soterraña tiene `ilustracion` = `iglesia` pero `tipo` =
`monasterio`.

### Notas del proyecto 2
- Sotosalbos (hecho, 2026-12-28): con dos o más fuentes (terranostrum.es, es.wikipedia,
  turismocastillayleon.com, spain.info, guiarepsol.com): galería sur de sillería con entrada al sur
  y otra al este; arquería oeste de tres arcos (dos ligeramente apuntados, uno de medio punto) y
  este de cuatro de medio punto, columnas pareadas con capiteles dobles, cornisa de canecillos con
  metopas; torre maciza casi cuadrada junto al muro norte de la cabecera, con arquerías. La
  composición (portada saliente de varias arquivoltas, tejado de la nave a cuatro aguas, torre con
  dos arcos sobre columna y dos vanos adintelados por cara y tejado bajo) sale de una **foto real**
  de turismocastillayleon.com (`…/iglesia-san-miguel-644f.ficheros/39299-40612_SX_0_bic.jpg`,
  accesible con curl; buena vía para los demás monumentos de Segovia). En la foto el cuarto arco
  del este queda tapado por un ciprés: se dibuja según el texto. **De composición**: qué dos arcos
  del oeste son los apuntados y el número de arquivoltas. Ancho 176 (con el pino); el catálogo ya
  tenía `ancho` 1.1.
- Commons sigue devolviendo «too many requests» a la API (28-12).

