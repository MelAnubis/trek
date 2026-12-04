#!/usr/bin/env bash
# =============================================================================
#  Instala el autodespliegue de Trek en el VPS: un temporizador de systemd que
#  cada 5 minutos lanza despliegue/autodespliegue.sh.
#
#  Uso:  sudo bash /opt/trek/despliegue/instalar-autodespliegue-ubuntu.sh [opciones]
#    --dir DIR          repo de Trek (por defecto: el que contiene este script)
#    --rama NOMBRE      rama a seguir (main)
#    --aviso URL        avisos de despliegue/fallo con un POST (p. ej. https://ntfy.sh/tu-tema-secreto)
#    --cada MIN         minutos entre comprobaciones (5)
#    --desinstalar      quita el temporizador
# =============================================================================
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RAMA=main
AVISO=""
CADA=5
QUITAR=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --dir)   DIR="$(realpath "$2")"; shift 2 ;;
    --rama)  RAMA="$2"; shift 2 ;;
    --aviso) AVISO="$2"; shift 2 ;;
    --cada)  CADA="$2"; shift 2 ;;
    --desinstalar) QUITAR=1; shift ;;
    -h|--help) sed -n '2,13p' "$0"; exit 0 ;;
    *) echo "Opción desconocida: $1" >&2; exit 1 ;;
  esac
done
[[ $EUID -eq 0 ]] || { echo "Ejecútalo con sudo." >&2; exit 1; }

if [[ $QUITAR -eq 1 ]]; then
  systemctl disable --now trek-autodespliegue.timer 2>/dev/null || true
  rm -f /etc/systemd/system/trek-autodespliegue.{service,timer}
  systemctl daemon-reload
  echo "Autodespliegue quitado (se conserva /etc/default/trek-autodespliegue)."
  exit 0
fi

[[ -f "$DIR/docker-compose.yml" && -d "$DIR/.git" ]] || { echo "$DIR no es el repo de Trek" >&2; exit 1; }
[[ "$CADA" =~ ^[0-9]+$ && "$CADA" -ge 1 ]] || { echo "--cada tiene que ser un número de minutos" >&2; exit 1; }

# root hace git en un repo que puede ser de otro usuario
git config --system --get-all safe.directory 2>/dev/null | grep -qx "$DIR" || git config --system --add safe.directory "$DIR"

actual=$(git -C "$DIR" rev-parse --abbrev-ref HEAD)
if [[ "$actual" != "$RAMA" ]]; then
  echo "AVISO: $DIR está en la rama '$actual'. Cambiando a '$RAMA'…"
  git -C "$DIR" fetch --quiet origin "$RAMA"
  git -C "$DIR" checkout --quiet "$RAMA" 2>/dev/null || git -C "$DIR" checkout --quiet -b "$RAMA" --track "origin/$RAMA"
fi

cat > /etc/default/trek-autodespliegue <<EOF
# Configuración del autodespliegue de Trek (la lee despliegue/autodespliegue.sh)
TREK_DIR=$DIR
TREK_RAMA=$RAMA
TREK_ESPERA_MIN=2
TREK_NOMBRE=VPS
TREK_AVISO_URL=$AVISO
EOF
chmod 600 /etc/default/trek-autodespliegue

cat > /etc/systemd/system/trek-autodespliegue.service <<EOF
[Unit]
Description=Trek: despliega los commits nuevos de origin/$RAMA
After=docker.service network-online.target
Wants=network-online.target

[Service]
Type=oneshot
ExecStart=/bin/bash $DIR/despliegue/autodespliegue.sh
TimeoutStartSec=45min
Nice=5
EOF

cat > /etc/systemd/system/trek-autodespliegue.timer <<EOF
[Unit]
Description=Trek: comprobar despliegue cada $CADA min

[Timer]
OnBootSec=3min
OnUnitInactiveSec=${CADA}min
RandomizedDelaySec=30

[Install]
WantedBy=timers.target
EOF

systemctl daemon-reload
systemctl enable --now trek-autodespliegue.timer
echo
echo "Listo. Comprueba commits nuevos de origin/$RAMA cada $CADA min y los despliega."
echo "  Desplegar ya:     sudo systemctl start trek-autodespliegue.service"
echo "  Forzar rebuild:   sudo bash $DIR/despliegue/autodespliegue.sh --forzar"
echo "  Ver qué hace:     tail -f $DIR/.autodespliegue/autodespliegue.log"
echo "                    journalctl -u trek-autodespliegue -n 50"
echo "  Próxima vez:      systemctl list-timers trek-autodespliegue.timer"
