#!/usr/bin/env bash
# =============================================================================
#  Mantenimiento mensual del VPS de Trek (Ubuntu + Docker), como root.
#  Lo lanza el temporizador systemd "trek-mantenimiento.timer"
#  (primer domingo de cada mes, 05:00).
#
#  0. Pausa trek-autodespliegue.timer mientras dura.
#  1. Actualiza el sistema con apt (incluye Docker Engine si viene del repo de Docker).
#  2. Limpia Docker: caché de compilación de más de 7 días, imágenes y redes sin uso.
#     NO borra volúmenes ni contenedores parados.
#  3. Limpia apt (autoremove/clean) y el journal (deja 200 MB).
#  4. Comprueba que Trek y el puente de Immich respondan.
#  5. Si el sistema pide reinicio (kernel, libc...), reinicia y, al volver,
#     el servicio trek-mantenimiento-check.service repite las comprobaciones.
#  Registro en /var/log/trek-mantenimiento/ (se guardan los 12 últimos).
#
#  Uso manual:  bash mantenimiento-vps.sh [--simulacion] [--sin-reinicio] [--solo-comprobar]
# =============================================================================
set -uo pipefail

DIR=/opt/trek
LOGDIR=/var/log/trek-mantenimiento
SIMULACION=0; REINICIAR=1; SOLO_COMPROBAR=0
for a in "$@"; do
  case "$a" in
    --simulacion)     SIMULACION=1 ;;
    --sin-reinicio)   REINICIAR=0 ;;
    --solo-comprobar) SOLO_COMPROBAR=1 ;;
    *) echo "Opción desconocida: $a" >&2; exit 2 ;;
  esac
done

mkdir -p "$LOGDIR"
LOG="$LOGDIR/mantenimiento-$(date +%F_%H%M).log"
[[ $SOLO_COMPROBAR -eq 1 ]] && LOG="$LOGDIR/comprobacion-$(date +%F_%H%M).log"
exec > >(tee -a "$LOG") 2>&1
log() { echo "[$(date +%T)] $*"; }
errores=0
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a

comprobar() {
  log "Esperando a que Trek esté sano..."
  local estado="?"
  for _ in $(seq 1 60); do
    estado=$(docker inspect -f '{{.State.Health.Status}}' trek_app 2>/dev/null || echo "?")
    [[ "$estado" == healthy ]] && break
    sleep 10
  done
  if [[ "$estado" == healthy ]]; then log "Trek: sano"; else log "ERROR: Trek no está sano ($estado)"; errores=$((errores+1)); fi

  local c
  c=$(curl -sk -o /dev/null -w '%{http_code}' --max-time 15 --resolve "www.trekwanderer.info:443:127.0.0.1" https://www.trekwanderer.info/api/health || true)
  if [[ "$c" == 200 ]]; then log "Trek https :443 -> 200"; else log "ERROR: Trek https :443 -> ${c:-sin respuesta}"; errores=$((errores+1)); fi

  # Immich está en casa: si falla puede ser junglebook (p. ej. su propio mantenimiento), solo aviso.
  c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 --resolve "www.trekwanderer.info:423:127.0.0.1" https://www.trekwanderer.info:423/api/server/ping || true)
  log "Immich por el puente :423 -> ${c:-sin respuesta} (si no es 200, revisar junglebook)"

  log "Contenedores que no están en marcha:"
  docker ps -a --filter status=exited --filter status=restarting --filter status=dead --format '    {{.Names}} {{.Status}}'
}

terminar() {
  log "Final: disco $(df -h / | awk 'NR==2{print $4" libres de "$2}')"
  if [[ $errores -eq 0 ]]; then log "=== Terminado sin errores"; else log "=== Terminado CON $errores ERROR(ES)"; fi
  ls -1t "$LOGDIR"/mantenimiento-*.log 2>/dev/null | tail -n +13 | xargs -r rm -f
  ls -1t "$LOGDIR"/comprobacion-*.log 2>/dev/null | tail -n +13 | xargs -r rm -f
  exit $errores
}

if [[ $SOLO_COMPROBAR -eq 1 ]]; then
  log "=== Comprobación tras reinicio ($(hostname))"
  sleep 60   # dar margen a Docker para levantar los contenedores
  comprobar
  terminar
fi

log "=== Mantenimiento VPS $([[ $SIMULACION -eq 1 ]] && echo '(SIMULACIÓN) ')en $(hostname)"

# Pausar el autodespliegue (cada 5 min) para que no construya Trek a mitad de una
# actualización de Docker; se reanuda al terminar (y tras un reinicio, solo).
if [[ $SIMULACION -eq 0 ]] && systemctl is-active -q trek-autodespliegue.timer; then
  log "Pausando trek-autodespliegue.timer"
  systemctl stop trek-autodespliegue.timer
  while systemctl is-active -q trek-autodespliegue.service; do sleep 10; done
  trap 'systemctl start trek-autodespliegue.timer; echo "[$(date +%T)] trek-autodespliegue.timer reanudado"' EXIT
fi
. /etc/os-release; log "$PRETTY_NAME, kernel $(uname -r), Docker $(docker version --format '{{.Server.Version}}' 2>/dev/null)"
log "Antes: disco $(df -h / | awk 'NR==2{print $4" libres de "$2}')"

# --- 1. Actualizaciones del sistema -----------------------------------------
log "apt update..."
apt-get update -q >/dev/null || { log "ERROR: apt update falló"; errores=$((errores+1)); }
log "Paquetes por actualizar:"
apt list --upgradable 2>/dev/null | tail -n +2 | sed 's/^/    /'
if [[ $SIMULACION -eq 0 ]]; then
  log "apt full-upgrade..."
  salida=$(mktemp)
  apt-get -y -q -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold full-upgrade > "$salida" 2>&1
  rc=$?
  grep -E '^(Setting up|Configurando|E:)' "$salida" | sed 's/^/    /'
  [[ $rc -eq 0 ]] || { log "ERROR: apt full-upgrade falló (código $rc)"; tail -20 "$salida" | sed 's/^/    /'; errores=$((errores+1)); }
  rm -f "$salida"
  log "Docker ahora: $(docker version --format '{{.Server.Version}}' 2>/dev/null)"
fi

# --- 2. Limpieza de Docker -----------------------------------------------------
log "Uso de Docker antes:"; docker system df | sed 's/^/    /'
if [[ $SIMULACION -eq 0 ]]; then
  # Se conserva la caché usada en la última semana: el autodespliegue la aprovecha.
  docker builder prune -af --filter until=168h | tail -1 | sed 's/^/    caché: /'
  docker image prune -af   | tail -1 | sed 's/^/    imágenes: /'
  docker network prune -f  >/dev/null
  log "Uso de Docker después:"; docker system df | sed 's/^/    /'
fi
log "Volúmenes sin usar (NO se borran):"; docker volume ls -qf dangling=true | sed 's/^/    /'

# --- 3. Limpieza del sistema ----------------------------------------------------
if [[ $SIMULACION -eq 0 ]]; then
  apt-get -y -q autoremove --purge >/dev/null && apt-get -q clean
  journalctl --vacuum-size=200M 2>&1 | tail -1 | sed 's/^/    journal: /'
fi

# --- 4. Comprobaciones ------------------------------------------------------------
comprobar

# --- 5. Reinicio si hace falta ----------------------------------------------------
if [[ -f /var/run/reboot-required ]]; then
  log "El sistema pide reinicio: $(tr '\n' ' ' < /var/run/reboot-required.pkgs 2>/dev/null)"
  if [[ $SIMULACION -eq 0 && $REINICIAR -eq 1 && $errores -eq 0 ]]; then
    log "Reiniciando en 1 minuto (al volver se comprueba todo en comprobacion-*.log)."
    touch "$LOGDIR/.comprobar-tras-reinicio"
    shutdown -r +1 "Mantenimiento mensual de Trek" >/dev/null 2>&1
  elif [[ $errores -ne 0 ]]; then
    log "No reinicio porque ha habido errores: revisar a mano."
  fi
fi
terminar
