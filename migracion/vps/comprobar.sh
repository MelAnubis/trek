#!/usr/bin/env bash
# Estado de Trek en el VPS (lo lanza migrar-vps.ps1 -Fase Comprobar)
cd /opt/trek 2>/dev/null || { echo "Trek aún no está instalado en /opt/trek"; exit 0; }
docker compose ps
for p in 443 446; do
  printf '  https :%s/api/health -> ' "$p"
  curl -sk -o /dev/null -w '%{http_code}\n' --resolve "www.trekwanderer.info:$p:127.0.0.1" "https://www.trekwanderer.info:$p/api/health"
done
printf '  Immich por el puente :423 -> '
curl -sk -o /dev/null -w '%{http_code}\n' --max-time 15 --resolve "www.trekwanderer.info:423:127.0.0.1" "https://www.trekwanderer.info:423/api/server/ping"
printf '  Certificado: '
openssl x509 -in certs/fullchain.pem -noout -enddate -ext subjectAltName 2>/dev/null | tr '\n' ' '; echo
