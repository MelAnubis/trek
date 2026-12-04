#!/usr/bin/env bash
# =============================================================================
#  Autodespliegue de Trek (Linux / VPS).
#
#  Mira si hay commits nuevos en origin/main y, si los hay, los trae y
#  reconstruye Trek. Si Trek no queda sano, vuelve a la versión anterior.
#  Lo lanza un temporizador de systemd cada 5 minutos (instalar-autodespliegue-ubuntu.sh);
#  también se puede lanzar a mano:  sudo /opt/trek/despliegue/autodespliegue.sh
#
#  Es el gemelo de autodespliegue.ps1 (Windows): las dos máquinas siguen la
#  misma rama y hacen lo mismo, cada una con su base de datos.
#
#  Variables (opcionales, en /etc/default/trek-autodespliegue):
#    TREK_DIR           carpeta del repo                     (por defecto: la de este script/..)
#    TREK_RAMA          rama a seguir                        (main)
#    TREK_ESPERA_MIN    minutos que tiene que tener el último commit antes de desplegar,
#                       para no desplegar a medias una tanda de push seguidos (2)
#    TREK_AVISO_URL     URL a la que avisar con un POST de texto (p. ej. https://ntfy.sh/mi-tema)
#    TREK_NOMBRE        nombre de esta máquina en los avisos  (hostname)
#  Opciones:  --forzar  despliega aunque no haya commits nuevos (reconstruye)
# =============================================================================
set -uo pipefail

[[ -f /etc/default/trek-autodespliegue ]] && . /etc/default/trek-autodespliegue
DIR="${TREK_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
RAMA="${TREK_RAMA:-main}"
ESPERA_MIN="${TREK_ESPERA_MIN:-2}"
NOMBRE="${TREK_NOMBRE:-$(hostname)}"
FORZAR=0; [[ "${1:-}" == "--forzar" ]] && FORZAR=1

ESTADO="$DIR/.autodespliegue"
LOG="$ESTADO/autodespliegue.log"
mkdir -p "$ESTADO"

log()   { printf '%s %s\n' "$(date '+%F %T')" "$*" | tee -a "$LOG"; }
# Aviso de un bloqueo (cambios sin commit, rama separada) solo la primera vez para cada commit
# pendiente; las vueltas siguientes salen sin decir nada hasta que cambie el commit o el motivo.
bloqueo() {
  local clave="$NUEVO $1"
  [[ "$(cat "$ESTADO/bloqueado" 2>/dev/null)" == "$clave" ]] && exit 1
  echo "$clave" > "$ESTADO/bloqueado"
  aviso "$2"; exit 1
}
aviso() {
  log "$*"
  [[ -n "${TREK_AVISO_URL:-}" ]] && curl -fsS -m 10 -H "Title: Trek ($NOMBRE)" -d "$*" "$TREK_AVISO_URL" >/dev/null 2>&1 || true
}

# Una sola ejecución a la vez
exec 9>"$ESTADO/lock"
flock -n 9 || exit 0

cd "$DIR" || { echo "No existe $DIR" >&2; exit 1; }
# El log no crece sin fin
if [[ -f "$LOG" && $(stat -c %s "$LOG") -gt 1048576 ]]; then tail -n 2000 "$LOG" > "$LOG.tmp" && mv "$LOG.tmp" "$LOG"; fi

docker info >/dev/null 2>&1 || { log "Docker no responde; lo intento en la próxima"; exit 1; }

actual_rama=$(git rev-parse --abbrev-ref HEAD)
[[ "$actual_rama" == "$RAMA" ]] || { log "El repo está en la rama '$actual_rama', no en '$RAMA': no despliego"; exit 1; }

git fetch --quiet origin "$RAMA" || { log "git fetch falló (¿sin red?)"; exit 1; }
ANTES=$(git rev-parse HEAD)
NUEVO=$(git rev-parse "origin/$RAMA")

if [[ "$ANTES" == "$NUEVO" && $FORZAR -eq 0 ]]; then exit 0; fi

if [[ "$ANTES" != "$NUEVO" ]]; then
  # Un commit que ya falló no se reintenta hasta que llegue otro
  if [[ "$(cat "$ESTADO/fallido" 2>/dev/null)" == "$NUEVO" && $FORZAR -eq 0 ]]; then exit 0; fi
  # Si el último commit es muy reciente, espera: puede venir otro detrás
  edad=$(( $(date +%s) - $(git log -1 --format=%ct "$NUEVO") ))
  if (( edad < ESPERA_MIN * 60 )) && [[ $FORZAR -eq 0 ]]; then exit 0; fi
  if ! git diff --quiet HEAD; then
    bloqueo sin-commit "Hay cambios sin commit en $DIR: no despliego ${NUEVO:0:7} (git status para verlos)"
  fi
  if ! git merge --quiet --ff-only "origin/$RAMA"; then
    bloqueo separada "La rama local se ha separado de origin/$RAMA: no despliego ${NUEVO:0:7} (arréglalo a mano)"
  fi
  rm -f "$ESTADO/bloqueado"
fi

CAMBIOS=$(git diff --name-only "$ANTES" HEAD)
log "Desplegando ${ANTES:0:7} -> ${NUEVO:0:7}: $(git log --format=%s -1 HEAD)"

# ¿Hace falta reconstruir? No si solo cambió documentación, la app Android o estos scripts.
necesita_build() {
  [[ $FORZAR -eq 1 ]] && return 0
  grep -vE '^(docs/|wiki/|mobile/|migracion/|despliegue/|\.github/)|^[^/]+\.(md|txt|patch)$|^(arte|server)/.*\.md$' <<<"$CAMBIOS" | grep -q .
}

ip_trek() { docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' trek_app 2>/dev/null; }

esperar_sano() {
  local estado=""
  for _ in $(seq 1 60); do   # hasta 5 minutos
    estado=$(docker inspect -f '{{.State.Health.Status}}' trek_app 2>/dev/null || echo "?")
    [[ "$estado" == healthy ]] && return 0
    sleep 5
  done
  log "Trek no queda sano (estado: $estado)"
  return 1
}

desplegar() {
  local ip_antes; ip_antes=$(ip_trek)
  if grep -qx 'docker-compose.yml' <<<"$CAMBIOS"; then
    # Cambió el compose: se aplican a los servicios que ya estaban en marcha (sin arrancar otros, p. ej. Valhalla)
    mapfile -t servicios < <(docker compose ps --services --status running)
    [[ ${#servicios[@]} -gt 0 ]] || servicios=(trek nginx)
    docker compose up -d --build "${servicios[@]}" >>"$LOG" 2>&1 || return 1
  else
    docker compose up -d --build trek >>"$LOG" 2>&1 || return 1
  fi
  esperar_sano || return 1
  # nginx resuelve trek_app al arrancar: si el contenedor cambió de IP, o cambió su config, reinicia nginx
  if [[ "$(ip_trek)" != "$ip_antes" ]] || grep -q '^nginx/' <<<"$CAMBIOS"; then
    docker compose restart nginx >>"$LOG" 2>&1 || return 1
  fi
  return 0
}

if ! necesita_build; then
  if grep -q '^nginx/' <<<"$CAMBIOS"; then docker compose restart nginx >>"$LOG" 2>&1; fi
  log "Sin cambios que afecten a la imagen: código actualizado, sin reconstruir"
  rm -f "$ESTADO/fallido"
  exit 0
fi

if desplegar; then
  rm -f "$ESTADO/fallido"
  docker image prune -f >/dev/null 2>&1 || true
  aviso "Desplegado ${NUEVO:0:7}: $(git log --format=%s -1 HEAD)"
  exit 0
fi

# ——— Falló: vuelta a la versión anterior ———
docker compose logs --tail 60 trek >>"$LOG" 2>&1
echo "$NUEVO" > "$ESTADO/fallido"
if [[ "$ANTES" != "$NUEVO" ]]; then
  git reset --quiet --keep "$ANTES"
  CAMBIOS=$(git diff --name-only "$NUEVO" "$ANTES")
  if desplegar; then
    aviso "FALLÓ el despliegue de ${NUEVO:0:7}; vuelto a ${ANTES:0:7}, que funciona. Log: $LOG"
  else
    aviso "FALLÓ el despliegue de ${NUEVO:0:7} y TAMPOCO arranca ${ANTES:0:7}. ¡Revisa ya! Log: $LOG"
  fi
else
  aviso "FALLÓ la reconstrucción forzada de ${NUEVO:0:7}. Log: $LOG"
fi
exit 1
