#!/usr/bin/env bash
# =============================================================================
#  Paso 4 de la migración de Trek (en el VPS, como root), después de 2-instalar-ubuntu.sh.
#
#  - nginx en 443 y además 446 (URL antiguas) y 8088 (antigua web de Arte -> redirección)
#  - puente a casa para Immich (:423), que sigue en junglebook (Bikepack va dentro de Trek)
#  - ALLOWED_ORIGINS con las variantes :446
#  - URL de Immich de los usuarios: la IP de la red de casa (192.168.x.x) no se ve
#    desde el VPS -> https://www.trekwanderer.info:423
#  - cortafuegos
#
#  Uso: bash 4-ajustes-vps.sh [--paquete DIR] [--dir /opt/trek] [--immich-url URL] [--sin-immich]
#  Es seguro relanzarlo.
# =============================================================================
set -euo pipefail

PAQUETE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIR=/opt/trek
IMMICH_URL=https://www.trekwanderer.info:423
TOCAR_IMMICH=1

while [[ $# -gt 0 ]]; do
  case "$1" in
    --paquete)    PAQUETE="$(realpath "$2")"; shift 2 ;;
    --dir)        DIR="$2"; shift 2 ;;
    --immich-url) IMMICH_URL="$2"; shift 2 ;;
    --sin-immich) TOCAR_IMMICH=0; shift ;;
    -h|--help)    sed -n '2,15p' "$0"; exit 0 ;;
    *) echo "Opción desconocida: $1" >&2; exit 1 ;;
  esac
done

paso()  { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
aviso() { printf '\033[1;33mAVISO: %s\033[0m\n' "$*"; }
error() { printf '\033[1;31mERROR: %s\033[0m\n' "$*" >&2; exit 1; }

[[ $EUID -eq 0 ]] || error "Ejecútalo como root."
[[ -f "$DIR/docker-compose.yml" ]] || error "No está Trek en $DIR (lanza antes 2-instalar-ubuntu.sh)."
for f in vps/nginx-vps.conf vps/puente-casa.conf vps/docker-compose.override.yml; do
  [[ -f "$PAQUETE/$f" ]] || error "Falta $PAQUETE/$f"
done
cd "$DIR"

paso "Copiando configuración del VPS (nginx, puente a casa, override de compose)"
install -m 644 "$PAQUETE/vps/nginx-vps.conf"              nginx/nginx-vps.conf
install -m 644 "$PAQUETE/vps/puente-casa.conf"            nginx/puente-casa.conf
install -m 644 "$PAQUETE/vps/docker-compose.override.yml" docker-compose.override.yml
# Que git no los vea como cambios pendientes
grep -qxF 'docker-compose.override.yml' .git/info/exclude 2>/dev/null || \
  printf '%s\n' docker-compose.override.yml nginx/nginx-vps.conf nginx/puente-casa.conf >> .git/info/exclude

paso "Bikepack va dentro de Trek: comento las variables BIKEPACK_* (sin uso)"
sed -i -E 's/^(BIKEPACK_[A-Z_]+=)/# sin uso (Bikepack integrado en Trek): \1/' .env

paso "ALLOWED_ORIGINS: estándar + variantes :446"
ORIG=""
for d in trekwanderer.info www.trekwanderer.info go.trekwanderer.info estodobajada.com www.estodobajada.com; do
  ORIG+="https://$d,https://$d:446,"
done
ORIG+="https://localhost"
if grep -qE '^TREK_ALLOWED_ORIGINS=' .env; then
  sed -i "s|^TREK_ALLOWED_ORIGINS=.*|TREK_ALLOWED_ORIGINS=${ORIG}|" .env
else
  echo "TREK_ALLOWED_ORIGINS=${ORIG}" >> .env
fi

paso "Valhalla: propio si está corriendo; si no, el navegador usa el público"
if docker ps --format '{{.Names}}' | grep -qx trek_valhalla; then V=http://valhalla:8002; else V=""; fi
if grep -qE '^VALHALLA_URL_VPS=' .env; then sed -i "s|^VALHALLA_URL_VPS=.*|VALHALLA_URL_VPS=${V}|" .env; else echo "VALHALLA_URL_VPS=${V}" >> .env; fi
echo "  VALHALLA_URL=${V:-(vacía: público)}"

paso "Renovación del certificado: reiniciar también el puente de Immich"
install -d /etc/letsencrypt/renewal-hooks/post
cat > /etc/letsencrypt/renewal-hooks/post/trek-puente-reinicio.sh <<EOF
#!/bin/sh
docker restart trek_puente_casa >/dev/null 2>&1 || true
EOF
chmod +x /etc/letsencrypt/renewal-hooks/post/trek-puente-reinicio.sh

paso "Cortafuegos: 80, 443, 446, 8088, 423"
if command -v ufw >/dev/null; then
  ufw allow OpenSSH >/dev/null
  SSHP=$( { sshd -T 2>/dev/null || true; } | awk '/^port /{print $2; exit}' ); ufw allow "${SSHP:-22}/tcp" >/dev/null
  ufw delete allow 448/tcp >/dev/null 2>&1 || true
  for p in 80 443 446 8088 423; do ufw allow "$p/tcp" >/dev/null; done
  ufw --force enable >/dev/null
  ufw status | sed -n '1,20p'
fi
aviso "Si el proveedor tiene un firewall propio en su panel, abre allí también 80, 443, 446, 8088 y 423."

paso "Validando la configuración de nginx"
docker run --rm -v "$DIR/nginx/nginx-vps.conf:/etc/nginx/nginx.conf:ro" -v "$DIR/certs:/certs:ro" \
  --add-host trek_app:127.0.0.1 nginx:alpine nginx -t
docker run --rm -v "$DIR/nginx/puente-casa.conf:/etc/nginx/nginx.conf:ro" -v "$DIR/certs:/certs:ro" nginx:alpine nginx -t

paso "Aplicando (trek, nginx y puente)"
docker compose up -d --force-recreate trek nginx puente_casa

paso "Esperando a que Trek esté sano"
estado="?"
for _ in $(seq 1 40); do
  estado=$(docker inspect -f '{{.State.Health.Status}}' trek_app 2>/dev/null || echo "?")
  [[ "$estado" == healthy ]] && break
  sleep 5
done
[[ "$estado" == healthy ]] || { docker compose logs --tail 60 trek; error "Trek no está sano ($estado)."; }

if [[ $TOCAR_IMMICH -eq 1 ]]; then
  paso "URL de Immich de los usuarios: 192.168.x.x -> $IMMICH_URL"
  docker exec -u node -w /app trek_app node -e '
    const D = require("better-sqlite3");
    const db = new D("/app/data/travel.db");
    const antes = db.prepare("select id, immich_url from users where immich_url like ?").all("http://192.168.%");
    const r = db.prepare("update users set immich_url = ? where immich_url like ?").run(process.argv[1], "http://192.168.%");
    console.log("  usuarios cambiados:", r.changes, antes.map(u => "#" + u.id + " " + u.immich_url).join(", "));
  ' "$IMMICH_URL" || aviso "No pude cambiar la URL de Immich; cámbiala en Trek > Ajustes > Immich."
fi

paso "Comprobaciones locales"
for p in 443 446; do
  c=$(curl -sk -o /dev/null -w '%{http_code}' --resolve "www.trekwanderer.info:$p:127.0.0.1" "https://www.trekwanderer.info:$p/api/health" || true)
  echo "  https :$p/api/health -> $c"
done
c=$(curl -sk -o /dev/null -w '%{http_code} -> %{redirect_url}' --resolve "www.estodobajada.com:8088:127.0.0.1" "https://www.estodobajada.com:8088/" || true)
echo "  https :8088 -> $c"
c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 --resolve "www.trekwanderer.info:423:127.0.0.1" "https://www.trekwanderer.info:423/api/server/ping" || true)
echo "  Immich por el puente (:423, certificado verificado) -> ${c:-sin respuesta}  (200 = bien)"
echo -n "  Immich visto desde Trek -> "
docker exec -u node trek_app node -e 'fetch("https://www.trekwanderer.info:423/api/server/ping",{signal:AbortSignal.timeout(15000)}).then(async r=>console.log(r.status, await r.text())).catch(e=>console.log("ERROR", e.cause ? e.cause.code : e.message))'
docker compose ps
echo -e "\n\033[1;32mAjustes del VPS aplicados.\033[0m"
