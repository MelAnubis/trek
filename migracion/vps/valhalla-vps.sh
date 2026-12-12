#!/usr/bin/env bash
# Valhalla propio en el VPS con el mapa YA CONSTRUIDO en casa (valhalla.tar, sin .pbf).
# Servir rutas necesita poca memoria; construir no se hace aquí.
# Uso: bash valhalla-vps.sh [--paquete DIR] [--forzar]
set -euo pipefail
PAQUETE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FORZAR=0
MODO=tar      # tar: desde valhalla.tar · preparar: deja ./valhalla vacía para recibirlo por ssh · arrancar: ya está copiado
while [[ $# -gt 0 ]]; do
  case "$1" in
    --paquete) PAQUETE="$(realpath "$2")"; shift 2 ;;
    --forzar)  FORZAR=1; shift ;;
    --modo)    MODO="$2"; shift 2 ;;
    *) echo "Opción desconocida: $1" >&2; exit 1 ;;
  esac
done
paso()  { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
error() { printf '\033[1;31mERROR: %s\033[0m\n' "$*" >&2; exit 1; }

cd /opt/trek
[[ $MODO != tar || -f "$PAQUETE/valhalla.tar" ]] || error "No está $PAQUETE/valhalla.tar"

if [[ $MODO == preparar ]]; then
  paso "Preparando ./valhalla para recibir el mapa"
  docker compose stop valhalla >/dev/null 2>&1 || true
  bash "$PAQUETE/vps/swap.sh"
  mkdir -p valhalla && find valhalla -mindepth 1 -delete
  df -h / | tail -1
  exit 0
fi

if [[ $MODO == tar ]]; then
  paso "Swap de 4 GB (margen para Valhalla con 7 GB de RAM)"
  bash "$PAQUETE/vps/swap.sh"
fi

paso "Restaurando el mapa en /opt/trek/valhalla"
docker compose stop valhalla >/dev/null 2>&1 || true
mkdir -p valhalla
if [[ $MODO == arrancar ]]; then
  [[ -n "$(ls -A valhalla 2>/dev/null)" ]] || error "./valhalla está vacía: no llegó el mapa."
elif [[ -n "$(ls -A valhalla 2>/dev/null)" && $FORZAR -eq 0 ]]; then
  echo "  ./valhalla ya tiene contenido: lo dejo (usa --forzar para reemplazarlo)."
else
  find valhalla -mindepth 1 -delete
  tar xf "$PAQUETE/valhalla.tar" -C valhalla
fi
# La imagen valhalla-scripted corre con el usuario valhalla (uid 59999) y escribe en /custom_files
chown -R 59999:59999 valhalla
du -sh valhalla

paso "Arrancando Valhalla"
docker compose up -d valhalla
echo -n "  Esperando a que responda (hasta 15 min)"
ok=0
for _ in $(seq 1 90); do
  if docker exec trek_app wget -qO- --timeout=5 http://valhalla:8002/status >/dev/null 2>&1; then ok=1; break; fi
  echo -n "."; sleep 10
done
echo
if [[ $ok -ne 1 ]]; then
  docker compose logs --tail 40 valhalla
  error "Valhalla no responde todavía. Trek sigue con el público. Mira los logs de arriba (si está construyendo, el mapa no se copió bien)."
fi
docker exec trek_app wget -qO- http://valhalla:8002/status | head -c 300; echo
docker stats --no-stream --format '  memoria de Valhalla: {{.MemUsage}}' trek_valhalla
echo -e "\n\033[1;32mValhalla propio funcionando.\033[0m Ahora los ajustes pasan Trek a usarlo."
