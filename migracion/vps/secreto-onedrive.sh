#!/usr/bin/env bash
# Cambia ONEDRIVE_CLIENT_SECRET en /opt/trek/.env con el valor que llega por la entrada
# estándar (no aparece en la línea de órdenes ni en el historial) y reinicia Trek.
set -euo pipefail
cd /opt/trek
IFS= read -r S
S="${S%$'\r'}"
[[ -n "$S" ]] || { echo "Secreto vacío: no cambio nada." >&2; exit 1; }
cp .env ".env.antes-secreto.$(date +%Y%m%d%H%M%S)" && chmod 600 .env.antes-secreto.*
esc=$(printf '%s' "$S" | sed 's/[&|\\]/\\&/g')
if grep -qE '^ONEDRIVE_CLIENT_SECRET=' .env; then
  sed -i "s|^ONEDRIVE_CLIENT_SECRET=.*|ONEDRIVE_CLIENT_SECRET=${esc}|" .env
else
  printf 'ONEDRIVE_CLIENT_SECRET=%s\n' "$S" >> .env
fi
grep -q "^ONEDRIVE_CLIENT_SECRET=${S:0:3}" .env && echo "Secreto actualizado (empieza por ${S:0:3}…)."
echo "ONEDRIVE_REDIRECT_URI en el VPS: $(grep -E '^ONEDRIVE_REDIRECT_URI=' .env | cut -d= -f2-)"
docker compose up -d trek >/dev/null && echo "Trek reiniciado con el secreto nuevo."
